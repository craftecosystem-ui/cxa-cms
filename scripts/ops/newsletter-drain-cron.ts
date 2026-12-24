import { prisma } from "@/lib/db";

interface HttpJob {
  name: string;
  schedule: string;
  method: "GET" | "POST";
  path: string;
  secretName: string;
  secretDescription: string;
  secretEnv: "DRAIN_SECRET" | "CRON_SECRET";
  repositorySecret: string;
}

const HTTP_JOBS: readonly HttpJob[] = [
  {
    name: "cxa-newsletter-drain",
    schedule: "*/5 * * * *",
    method: "POST",
    path: "/api/cron/newsletter-drain",
    secretName: "cxa_newsletter_drain_secret",
    secretDescription: "Bearer for /api/cron/newsletter-drain, read by the cxa-newsletter-drain cron job",
    secretEnv: "DRAIN_SECRET",
    repositorySecret: "NEWSLETTER_DRAIN_SECRET"
  },
  {
    name: "cxa-publish",
    schedule: "*/5 * * * *",
    method: "GET",
    path: "/api/cron/publish",
    secretName: "cxa_cron_secret",
    secretDescription: "Bearer for /api/cron/publish, read by the cxa-publish cron job",
    secretEnv: "CRON_SECRET",
    repositorySecret: "CRON_SECRET"
  }
];

const HISTORY_JOB = "cxa-cron-history";
const LEGACY_HISTORY_JOB = "cxa-newsletter-drain-history";
const HISTORY_SCHEDULE = "17 4 * * *";
const ALL_JOBS = [...HTTP_JOBS.map((job) => job.name), HISTORY_JOB, LEGACY_HISTORY_JOB];
const TIMEOUT_MS = 55_000;
const ANSWER_WAIT_MS = 90_000;
const FIRST_RUN_WAIT_MS = 7 * 60_000;
const POLL_MS = 15_000;

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

const mode = arg("mode");
if (mode !== "check" && mode !== "apply" && mode !== "remove") {
  console.error(
    "usage: newsletter-drain-cron.ts --mode check|apply|remove   (apply reads SITE_URL, DRAIN_SECRET and CRON_SECRET from the environment)"
  );
  process.exit(2);
}

function siteOrigin(): string {
  const site = (process.env.SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (!/^https:\/\/[a-z0-9.-]+(:\d{1,5})?$/.test(site)) {
    throw new Error("SITE_URL must be the production origin, https:// and a host name only, e.g. https://cxa.example.org.");
  }
  return site;
}

function secretFor(job: HttpJob): string {
  const secret = process.env[job.secretEnv] ?? "";
  if (secret.trim().length < 16) {
    throw new Error(`${job.secretEnv} (the repository secret ${job.repositorySecret}) is missing or too short.`);
  }
  return secret;
}

function requestExpression(job: HttpJob, origin: string): string {
  const headers = [
    "jsonb_build_object(",
    `    'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = '${job.secretName}'),`,
    "    'Content-Type', 'application/json'",
    "  )"
  ].join("\n");
  const call = job.method === "POST" ? "net.http_post" : "net.http_get";
  return [
    `${call}(`,
    `  url := '${origin}${job.path}',`,
    `  headers := ${headers},`,
    ...(job.method === "POST" ? ["  body := '{}'::jsonb,"] : []),
    `  timeout_milliseconds := ${TIMEOUT_MS}`,
    ")"
  ].join("\n");
}

function historyCommand(): string {
  const names = ALL_JOBS.map((name) => `'${name}'`).join(", ");
  return [
    "DELETE FROM cron.job_run_details",
    "WHERE end_time < now() - interval '7 days'",
    `  AND jobid IN (SELECT jobid FROM cron.job WHERE jobname IN (${names}))`
  ].join("\n");
}

function firstLine(error: unknown): string {
  return error instanceof Error ? (error.message.split("\n")[0] ?? "") : String(error);
}

function jobOfAnswer(content: string | null): string {
  if (!content) return "?";
  try {
    const parsed: unknown = JSON.parse(content);
    if (parsed && typeof parsed === "object" && "job" in parsed && typeof parsed.job === "string") return parsed.job;
  } catch {
    return "?";
  }
  return "?";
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
    console.log(`${label}: could not be read (${firstLine(error)})`);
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

  const secretNames = HTTP_JOBS.map((job) => job.secretName);
  await report("Vault secrets", async () => {
    const rows = await prisma.$queryRaw<{ name: string; updated: Date }[]>`
      SELECT name, updated_at AS updated FROM vault.secrets WHERE name = ANY(${secretNames}) ORDER BY name`;
    return rows.map((row) => `${row.name}, last set ${row.updated.toISOString()}`);
  });

  if (cron) {
    await report("Jobs", async () => {
      const rows = await prisma.$queryRaw<{ jobname: string; schedule: string; active: boolean }[]>`
        SELECT jobname, schedule, active FROM cron.job WHERE jobname = ANY(${ALL_JOBS}) ORDER BY jobname`;
      return rows.map((row) => `${row.jobname}  "${row.schedule}"  ${row.active ? "active" : "INACTIVE"}`);
    });
    for (const job of HTTP_JOBS) {
      await report(`Last runs of ${job.name} (queued only; the HTTP answers are below)`, async () => {
        const rows = await prisma.$queryRaw<{ status: string; started: Date | null }[]>`
          SELECT d.status, d.start_time AS started
          FROM cron.job_run_details d JOIN cron.job j ON j.jobid = d.jobid
          WHERE j.jobname = ${job.name}
          ORDER BY d.start_time DESC NULLS LAST LIMIT 6`;
        return rows.map((row) => `${row.started?.toISOString() ?? "not started"}  ${row.status}`);
      });
    }
  }

  if (net) {
    await report("Last HTTP answers (the job each came from, as the endpoint names itself)", async () => {
      const rows = await prisma.$queryRaw<
        { status: number | null; timedOut: boolean | null; error: string | null; content: string | null; created: Date }[]
      >`
        SELECT status_code AS status, timed_out AS "timedOut", error_msg AS error, content, created
        FROM net._http_response ORDER BY created DESC LIMIT 12`;
      return rows.map(
        (row) =>
          `${row.created.toISOString()}  ${row.status ?? "no answer"}  ${jobOfAnswer(row.content)}` +
          `${row.timedOut ? "  timed out" : ""}${row.error ? `  ${row.error.slice(0, 160)}` : ""}`
      );
    });
    const anon = await anonCanUseNet();
    if (anon !== null) console.log(`anon can use schema net: ${anon ? "yes" : "no"}`);
  }
}

async function upsertSecret(job: HttpJob, secret: string): Promise<"created" | "updated"> {
  const rows = await prisma.$queryRaw<{ id: string }[]>`SELECT id::text AS id FROM vault.secrets WHERE name = ${job.secretName}`;
  const existing = rows[0];
  if (existing) {
    await prisma.$executeRaw`SELECT vault.update_secret(${existing.id}::uuid, ${secret}::text)`;
    return "updated";
  }
  await prisma.$executeRaw`SELECT vault.create_secret(${secret}::text, ${job.secretName}::text, ${job.secretDescription}::text)`;
  return "created";
}

async function callOnce(job: HttpJob, origin: string): Promise<number> {
  const rows = await prisma.$queryRawUnsafe<{ id: bigint }[]>(`SELECT ${requestExpression(job, origin)} AS id`);
  const id = rows[0]?.id;
  if (id === undefined) throw new Error(`pg_net did not queue the test call to ${job.path}.`);

  const deadline = Date.now() + ANSWER_WAIT_MS;
  while (Date.now() < deadline) {
    const answers = await prisma.$queryRaw<{ status: number | null; timedOut: boolean | null; error: string | null }[]>`
      SELECT status_code AS status, timed_out AS "timedOut", error_msg AS error FROM net._http_response WHERE id = ${id}`;
    const answer = answers[0];
    if (answer) {
      if (answer.status === null) {
        throw new Error(
          `The test call to ${job.path} got no HTTP answer${answer.timedOut ? " (timed out)" : ""}: ${answer.error?.slice(0, 160) ?? "no error text"}`
        );
      }
      if (answer.status === 401 || answer.status === 403) {
        throw new Error(`${job.path} refused the bearer: ${job.repositorySecret} here and on Vercel disagree.`);
      }
      if (answer.status < 200 || answer.status >= 300) throw new Error(`${job.path} answered ${answer.status}.`);
      return answer.status;
    }
    await new Promise((resolve) => setTimeout(resolve, 3_000));
  }
  throw new Error(`No answer from ${job.path} within ${ANSWER_WAIT_MS / 1000} seconds.`);
}

async function waitForScheduledRuns(since: Date): Promise<void> {
  const pending = new Set(HTTP_JOBS.map((job) => job.name));
  const deadline = Date.now() + FIRST_RUN_WAIT_MS;
  while (pending.size > 0 && Date.now() < deadline) {
    const rows = await prisma.$queryRaw<{ jobname: string; status: string }[]>`
      SELECT DISTINCT ON (j.jobname) j.jobname, d.status
      FROM cron.job_run_details d JOIN cron.job j ON j.jobid = d.jobid
      WHERE j.jobname = ANY(${[...pending]}) AND d.start_time >= ${since}
      ORDER BY j.jobname, d.start_time DESC`;
    for (const row of rows) {
      if (row.status === "failed") throw new Error(`The first scheduled run of ${row.jobname} failed.`);
      if (row.status !== "succeeded") continue;
      console.log(`The first scheduled run of ${row.jobname} queued its call.`);
      pending.delete(row.jobname);
    }
    if (pending.size > 0) await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  if (pending.size > 0) {
    throw new Error(`No scheduled run of ${[...pending].join(", ")} within seven minutes. Run this workflow with mode check to see the jobs.`);
  }
}

async function apply(): Promise<void> {
  const origin = siteOrigin();
  const secrets = new Map(HTTP_JOBS.map((job) => [job.name, secretFor(job)]));

  await prisma.$executeRawUnsafe("CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog");
  await prisma.$executeRawUnsafe("CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions");
  console.log(`pg_cron ${await installed("pg_cron")}, pg_net ${await installed("pg_net")}`);

  try {
    await prisma.$executeRawUnsafe("REVOKE USAGE ON SCHEMA net FROM anon, authenticated");
  } catch (error) {
    console.log(`The revoke on schema net was refused: ${firstLine(error)}`);
  }
  if (await anonCanUseNet()) {
    console.log("::warning::anon still has USAGE on schema net (granted by Supabase's own pg_net hook, which this role cannot revoke). net is not exposed through the Data API.");
  }

  for (const job of HTTP_JOBS) {
    console.log(`Vault secret ${job.secretName}: ${await upsertSecret(job, secrets.get(job.name) ?? "")}`);
  }

  const legacy = await prisma.$queryRaw<{ jobname: string }[]>`SELECT jobname FROM cron.job WHERE jobname = ${LEGACY_HISTORY_JOB}`;
  if (legacy.length > 0) {
    await prisma.$executeRaw`SELECT cron.unschedule(${LEGACY_HISTORY_JOB}::text)`;
    console.log(`Unscheduled ${LEGACY_HISTORY_JOB}; ${HISTORY_JOB} replaces it`);
  }

  const [{ now: since } = { now: new Date() }] = await prisma.$queryRaw<{ now: Date }[]>`SELECT now() AS now`;
  for (const job of HTTP_JOBS) {
    const command = `SELECT ${requestExpression(job, origin)}`;
    await prisma.$executeRaw`SELECT cron.schedule(${job.name}::text, ${job.schedule}::text, ${command}::text)`;
    console.log(`Scheduled ${job.name} "${job.schedule}" -> ${job.method} ${origin}${job.path}`);
  }
  await prisma.$executeRaw`SELECT cron.schedule(${HISTORY_JOB}::text, ${HISTORY_SCHEDULE}::text, ${historyCommand()}::text)`;
  console.log(`Scheduled ${HISTORY_JOB} "${HISTORY_SCHEDULE}"`);

  for (const job of HTTP_JOBS) {
    console.log(`A test call through pg_net to ${job.path} answered HTTP ${await callOnce(job, origin)}.`);
  }

  console.log("Waiting for each job's first scheduled run…");
  await waitForScheduledRuns(since);
}

async function remove(): Promise<void> {
  if (await installed("pg_cron")) {
    const removed = await prisma.$queryRaw<{ jobname: string }[]>`
      SELECT jobname FROM cron.job WHERE jobname = ANY(${ALL_JOBS}) ORDER BY jobname`;
    for (const job of removed) {
      await prisma.$executeRaw`SELECT cron.unschedule(${job.jobname}::text)`;
      console.log(`Unscheduled ${job.jobname}`);
    }
    if (removed.length === 0) console.log("No job to unschedule.");
  } else {
    console.log("pg_cron is not installed, so there is no job to unschedule.");
  }
  for (const job of HTTP_JOBS) {
    const deleted = await prisma.$executeRaw`DELETE FROM vault.secrets WHERE name = ${job.secretName}`;
    console.log(deleted > 0 ? `Deleted the Vault secret ${job.secretName}` : `No Vault secret ${job.secretName} to delete.`);
  }
  console.log(
    "pg_cron and pg_net stay installed. The newsletter drain falls back to its GitHub schedule and the daily Vercel cron; publishing falls back to the daily Vercel cron."
  );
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
