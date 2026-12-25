import { spawnSync, type SpawnSyncOptions } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { DATABASE_TRUST } from "../../lib/prisma-adapter";

/**
 * What the operator scripts under scripts/ops/ that change or copy a whole database share: which URL
 * they connect with, how they hand it to the Postgres client tools, and how they report a refusal.
 *
 * Used by migrate-database.ts (the deploy step), backup-database.ts (the backup taken before the
 * Prisma 8 handover) and roll-back-handover.ts (the way back from it). docs/OPERATIONS.md §12.
 */

/** The session advisory lock the deploy step and the roll-back hold, so neither runs beside the other. */
export const MIGRATION_LOCK_KEY = "cxa-cms:migrate-database";

/**
 * The Prisma 8 migration whose end contract is the schema Prisma 7's migrations leave: the baseline,
 * planned from the empty database to the contract production is signed at.
 *
 * A database Prisma 8 has not signed is signed at THIS contract, never at the emitted one. After
 * `prisma7 migrate deploy` its schema is exactly the baseline's, so signing at the emitted contract
 * fails verification as soon as one migration has been planned since; signed here, `prisma db migrate`
 * takes it the rest of the way along the planned migrations (scripts/ops/migrate-database.ts). It is
 * never applied: every database reaches the baseline through Prisma 7's SQL history, which carries what
 * the contract cannot (`pg_trgm`, the search indexes, row-level security).
 */
export const BASELINE_MIGRATION = "20261224T2333_baseline";

/** The baseline's end contract hash, read from its migration.json so that it is written down once. */
export function baselineContract(): string {
  const file = path.join(process.cwd(), "migrations", "app", BASELINE_MIGRATION, "migration.json");
  const { from, to } = JSON.parse(readFileSync(file, "utf8")) as { from: string | null; to: string };
  if (from !== null) refuse(`${BASELINE_MIGRATION} is not a baseline: it starts at contract ${from}, not the empty one.`);
  return to;
}

export class Refused extends Error {}

export function refuse(message: string): never {
  throw new Refused(message);
}

/** A GitHub Actions error annotation, with the characters a workflow command cannot carry escaped. */
export function annotate(title: string, message: string): string {
  return `::error title=${title}::${message.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A")}`;
}

const SUPABASE_POOLER = /\.pooler\.supabase\.com$/i;

/**
 * The URL a whole-database operation connects with: one continuous session.
 *
 * `DIRECT_DATABASE_URL`, else `DATABASE_URL`. A transaction pooler's URL (`pgbouncer=true`, or port
 * 6543) is refused: advisory locks, exported snapshots and the CLI's own migration lock all assume one
 * session (docs/DEPLOYMENT.md §1.4) — UNLESS `SESSION_FROM_POOLER=1` and the host is Supabase's pooler,
 * in which case the same host's session mode is used instead (port 5432, the pooler parameter dropped).
 * That is how a workflow that holds only the site's pooled `DATABASE_URL` secret reaches the session
 * pooler without a second secret. The URL chosen is also set as `DIRECT_DATABASE_URL`, which both Prisma
 * CLIs' configs read, so a command this process starts connects the same way.
 */
export function sessionUrl(): string {
  const raw = process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL;
  if (!raw) refuse("Neither DIRECT_DATABASE_URL nor DATABASE_URL is set.");
  const url = new URL(raw);
  const pooled = url.searchParams.get("pgbouncer") === "true" || url.port === "6543";
  if (pooled) {
    if (process.env.SESSION_FROM_POOLER === "1" && SUPABASE_POOLER.test(url.hostname)) {
      url.port = "5432";
      url.searchParams.delete("pgbouncer");
    } else {
      refuse(
        "The URL is a transaction pooler's (pgbouncer=true, or port 6543). This needs one continuous session: set " +
          "DIRECT_DATABASE_URL to the session pooler (port 5432 of the same host; docs/DEPLOYMENT.md §1.4)."
      );
    }
  }
  const chosen = url.toString();
  process.env.DIRECT_DATABASE_URL = chosen;
  return chosen;
}

/** Who a URL points at, without its credentials: what a backup receipt records and is checked against. */
export interface DatabaseIdentity {
  host: string;
  port: string;
  database: string;
}

export function identityOf(databaseUrl: string): DatabaseIdentity {
  const url = new URL(databaseUrl);
  return {
    host: url.hostname.toLowerCase(),
    port: url.port || "5432",
    database: decodeURIComponent(url.pathname.slice(1)) || "postgres"
  };
}

function isLoopback(host: string): boolean {
  return host === "localhost" || host === "::1" || host === "[::1]" || /^127\./.test(host);
}

/**
 * libpq's environment for `databaseUrl`, written to `<work>/<name>.env` (mode 0600) for `docker run
 * --env-file`, so the password never appears on a command line. The user and password are masked in
 * the GitHub Actions log first. A database that is not on this machine is reached over TLS that
 * verifies its certificate against DATABASE_TRUST (written to `<work>/trust.pem`), whatever the URL
 * says: a whole-database copy is not sent over a connection anybody could have intercepted.
 */
export function libpqEnvFile(databaseUrl: string, work: string, name: string): string {
  mkdirSync(work, { recursive: true });
  const url = new URL(databaseUrl);
  const user = decodeURIComponent(url.username);
  const password = decodeURIComponent(url.password);
  if (process.env.GITHUB_ACTIONS === "true") {
    if (user) console.log(`::add-mask::${user}`);
    if (password) console.log(`::add-mask::${password}`);
  }
  const { host, port, database } = identityOf(databaseUrl);
  const env: Record<string, string> = {
    PGHOST: host,
    PGPORT: port,
    PGDATABASE: database,
    PGAPPNAME: `cxa-${name}`
  };
  if (user) env.PGUSER = user;
  if (password) env.PGPASSWORD = password;
  if (isLoopback(host)) {
    env.PGSSLMODE = "disable";
  } else {
    writeFileSync(path.join(work, "trust.pem"), `${DATABASE_TRUST.join("\n")}\n`);
    env.PGSSLMODE = "verify-full";
    env.PGSSLROOTCERT = "/work/trust.pem";
  }
  const file = path.join(work, `${name}.env`);
  writeFileSync(file, `${Object.entries(env).map(([key, value]) => `${key}=${value}`).join("\n")}\n`, { mode: 0o600 });
  return file;
}

export const POSTGRES_IMAGE = "postgres:17";

/**
 * Runs a Postgres 17 client tool (`pg_dump`, `pg_restore`, `psql`) from the official image, with
 * `work` mounted at /work and the connection from `envFile`. The image's MAJOR is production's, so the
 * tools and the server agree. Runs as the calling user, so what it writes is not root's.
 */
export function pgTool(work: string, envFile: string, args: readonly string[]): void {
  runImage(work, envFile, args, "inherit");
}

/** `pgTool`, returning what the tool printed on standard output (its errors still go to the log). */
export function pgToolOutput(work: string, envFile: string, args: readonly string[]): string {
  return runImage(work, envFile, args, ["ignore", "pipe", "inherit"]);
}

function runImage(work: string, envFile: string, args: readonly string[], stdio: SpawnSyncOptions["stdio"]): string {
  const user = typeof process.getuid === "function" ? ["--user", `${process.getuid()}:${process.getgid?.() ?? 0}`] : [];
  const result = spawnSync(
    "docker",
    ["run", "--rm", "--network", "host", ...user, "--env-file", envFile, "-v", `${work}:/work`, "-w", "/work", POSTGRES_IMAGE, ...args],
    { stdio, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
  );
  if (result.error) refuse(`${args[0]} could not start: ${result.error.message}`);
  if (result.status !== 0) refuse(`${args[0]} failed (exit ${result.status ?? result.signal}).`);
  return typeof result.stdout === "string" ? result.stdout : "";
}
