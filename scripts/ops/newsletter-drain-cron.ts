import { prisma } from "@/lib/db";

const DRAIN_JOB = "cxa-newsletter-drain";
const HISTORY_JOB = "cxa-newsletter-drain-history";
const SECRET_NAME = "cxa_newsletter_drain_secret";
const SECRET_DESCRIPTION = "Bearer for /api/cron/newsletter-drain, read by the cxa-newsletter-drain cron job";
const DRAIN_SCHEDULE = "*/5 * * * *";
const HISTORY_SCHEDULE = "17 4 * * *";
const DRAIN_PATH = "/api/cron/newsletter-drain";
const TIMEOUT_MS = 55_000;
const FIRST_RUN_WAIT_MS = 7 * 60_000;
const POLL_MS = 15_000;

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

const mode = arg("mode");
if (mode !== "check" && mode !== "apply" && mode !== "remove") {
  console.error("usage: newsletter-drain-cron.ts --mode check|apply|remove   (apply reads SITE_URL and DRAIN_SECRET from the environment)");
  process.exit(2);
}

function drainUrl(): string {
  const site = (process.env.SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (!/^https:\/\/[a-z0-9.-]+(:\d{1,5})?$/.test(site)) {
    throw new Error("SITE_URL must be the production origin, https:// and a host name only, e.g. https://cxa.example.org.");
  }
  return `${site}${DRAIN_PATH}`;
}

function drainSecret(): string {
  const secret = process.env.DRAIN_SECRET ?? "";
  if (secret.trim().length < 16) throw new Error("DRAIN_SECRET is missing or too short.");
  return secret;
}

function drainCommand(url: string): string {
  return [
    "SELECT net.http_post(",
    `  url := '${url}',`,
    "  headers := jsonb_build_object(",
    `    'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = '${SECRET_NAME}'),`,
    "    'Content-Type', 'application/json'",
    "  ),",
    "  body := '{}'::jsonb,",
    `  timeout_milliseconds := ${TIMEOUT_MS}`,
    ")"
  ].join("\n");
}

function historyCommand(): string {
  return [
    "DELETE FROM cron.job_run_details",
    "WHERE end_time < now() - interval '7 days'",
    `  AND jobid IN (SELECT jobid FROM cron.job WHERE jobname IN ('${DRAIN_JOB}', '${HISTORY_JOB}'))`
  ].join("\n");
}

async function installed(extension: string): Promise<string | null> {
  const rows = await prisma.$queryRaw<{ extversion: string }[]>`SELECT extversion FROM pg_extension WHERE extname = ${extension}`;
  return rows[0]?.extversion ?? null;
}

async function report(label: string, read: () => Promise<string[]>): Promise<void> {
  try {
    const lines = await read();
    console.log(`${label}:${lines.length === 0 ? " none" : ""}`);
    for (const line of lines) console.log(`  ${line}`);
  } catch (error) {
    console.log(`${label}: could not be read (${error instanceof Error ? error.message.split("\n")[0] : String(error)})`);
  }
}

async function anonCanUseNet(): Promise<boolean | null> {
  const rows = await prisma.$queryRaw<{ allowed: boolean | null }[]>`
    SELECT CASE WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
                THEN has_schema_privilege('anon', 'net', 'USAGE') END AS allowed`;
  return rows[0]?.allowed ?? null;
}

async function check(): Promise<void> {
  const cron = await installed("pg_cron");
  const net = await installed("pg_net");
  console.log(`pg_cron: ${cron ?? "not installed"}`);
  console.log(`pg_net: ${net ?? "not installed"}`);

  await report("Vault secret", async () => {
    const rows = await prisma.$queryRaw<{ updated: Date }[]>`SELECT updated_at AS updated FROM vault.secrets WHERE name = ${SECRET_NAME}`;
    return rows.map((row) => `${SECRET_NAME}, last set ${row.updated.toISOString()}`);
  });

  if (cron) {
    await report("Jobs", async () => {
      const rows = await prisma.$queryRaw<{ jobname: string; schedule: string; active: boolean }[]>`
        SELECT jobname, schedule, active FROM cron.job WHERE jobname IN (${DRAIN_JOB}, ${HISTORY_JOB}) ORDER BY jobname`;
      return rows.map((row) => `${row.jobname}  "${row.schedule}"  ${row.active ? "active" : "INACTIVE"}`);
    });
    await report("Last runs of the drain job (queued only; the HTTP answer is below)", async () => {
      const rows = await prisma.$queryRaw<{ status: string; started: Date | null }[]>`
        SELECT d.status, d.start_time AS started
        FROM cron.job_run_details d JOIN cron.job j ON j.jobid = d.jobid
        WHERE j.jobname = ${DRAIN_JOB}
        ORDER BY d.start_time DESC NULLS LAST LIMIT 6`;
      return rows.map((row) => `${row.started?.toISOString() ?? "not started"}  ${row.status}`);
    });
  }

  if (net) {
    await report("Last HTTP answers from the drain", async () => {
      const rows = await prisma.$queryRaw<{ status: number | null; timedOut: boolean | null; error: string | null; created: Date }[]>`
        SELECT status_code AS status, timed_out AS "timedOut", error_msg AS error, created
        FROM net._http_response ORDER BY created DESC LIMIT 6`;
      return rows.map(
        (row) => `${row.created.toISOString()}  ${row.status ?? "no answer"}${row.timedOut ? "  timed out" : ""}${row.error ? `  ${row.error.slice(0, 160)}` : ""}`
      );
    });
    const anon = await anonCanUseNet();
    if (anon !== null) console.log(`anon can use schema net: ${anon ? "yes" : "no"}`);
  }
}

async function upsertSecret(secret: string): Promise<"created" | "updated"> {
  const rows = await prisma.$queryRaw<{ id: string }[]>`SELECT id::text AS id FROM vault.secrets WHERE name = ${SECRET_NAME}`;
  const existing = rows[0];
  if (existing) {
    await prisma.$executeRaw`SELECT vault.update_secret(${existing.id}::uuid, ${secret}::text)`;
    return "updated";
  }
  await prisma.$executeRaw`SELECT vault.create_secret(${secret}::text, ${SECRET_NAME}::text, ${SECRET_DESCRIPTION}::text)`;
  return "created";
}

async function waitForFirstAnswer(since: Date): Promise<number | null> {
  const deadline = Date.now() + FIRST_RUN_WAIT_MS;
  while (Date.now() < deadline) {
    const rows = await prisma.$queryRaw<{ status: number | null; timedOut: boolean | null; error: string | null }[]>`
      SELECT status_code AS status, timed_out AS "timedOut", error_msg AS error
      FROM net._http_response WHERE created >= ${since} ORDER BY created DESC LIMIT 1`;
    const answer = rows[0];
    if (answer) {
      if (answer.status === null) {
        console.log(`The first call got no HTTP answer${answer.timedOut ? " (timed out)" : ""}: ${answer.error?.slice(0, 160) ?? "no error text"}`);
      }
      return answer.status;
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return null;
}

async function apply(): Promise<void> {
  const url = drainUrl();
  const secret = drainSecret();

  await prisma.$executeRawUnsafe("CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog");
  await prisma.$executeRawUnsafe("CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions");
  console.log(`pg_cron ${await installed("pg_cron")}, pg_net ${await installed("pg_net")}`);

  try {
    await prisma.$executeRawUnsafe("REVOKE USAGE ON SCHEMA net FROM anon, authenticated");
  } catch (error) {
    console.log(`The revoke on schema net was refused: ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`);
  }
  const anon = await anonCanUseNet();
  if (anon) {
    console.log("::warning::anon still has USAGE on schema net (granted by Supabase's own pg_net hook, which this role cannot revoke). net is not exposed through the Data API.");
  }

  console.log(`Vault secret ${SECRET_NAME}: ${await upsertSecret(secret)}`);

  const [{ now: since } = { now: new Date() }] = await prisma.$queryRaw<{ now: Date }[]>`SELECT now() AS now`;
  await prisma.$executeRaw`SELECT cron.schedule(${DRAIN_JOB}::text, ${DRAIN_SCHEDULE}::text, ${drainCommand(url)}::text)`;
  await prisma.$executeRaw`SELECT cron.schedule(${HISTORY_JOB}::text, ${HISTORY_SCHEDULE}::text, ${historyCommand()}::text)`;
  console.log(`Scheduled ${DRAIN_JOB} "${DRAIN_SCHEDULE}" -> ${url}`);
  console.log(`Scheduled ${HISTORY_JOB} "${HISTORY_SCHEDULE}"`);

  console.log("Waiting for the first scheduled call to answer…");
  const status = await waitForFirstAnswer(since);
  if (status === null) throw new Error("No answer from the drain within seven minutes. Run this workflow with mode check to see the job's runs.");
  console.log(`The first scheduled call answered HTTP ${status}.`);
  if (status === 401 || status === 403) {
    throw new Error("The drain refused the bearer: NEWSLETTER_DRAIN_SECRET here and on Vercel disagree.");
  }
  if (status < 200 || status >= 300) throw new Error(`The drain answered ${status}.`);
}

async function remove(): Promise<void> {
  const cron = await installed("pg_cron");
  if (cron) {
    const removed = await prisma.$queryRaw<{ jobname: string }[]>`
      SELECT jobname FROM cron.job WHERE jobname IN (${DRAIN_JOB}, ${HISTORY_JOB}) ORDER BY jobname`;
    for (const job of removed) {
      await prisma.$executeRaw`SELECT cron.unschedule(${job.jobname}::text)`;
      console.log(`Unscheduled ${job.jobname}`);
    }
    if (removed.length === 0) console.log("No job to unschedule.");
  } else {
    console.log("pg_cron is not installed, so there is no job to unschedule.");
  }
  const deleted = await prisma.$executeRaw`DELETE FROM vault.secrets WHERE name = ${SECRET_NAME}`;
  console.log(deleted > 0 ? `Deleted the Vault secret ${SECRET_NAME}` : "No Vault secret to delete.");
  console.log("pg_cron and pg_net stay installed. The GitHub schedule and the daily Vercel cron keep draining.");
}

async function main(): Promise<void> {
  if (mode === "apply") await apply();
  else if (mode === "remove") await remove();
  await check();
}

main()
  .catch((error: unknown) => {
    console.error(`::error::${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
