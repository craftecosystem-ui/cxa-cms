import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import type pg from "pg";

import { databasePool } from "../../lib/prisma-adapter";
import { checkReceipt } from "./backup-receipt";
import {
  annotate,
  BASELINE_MIGRATION,
  baselineContract,
  MIGRATION_LOCK_KEY as LOCK_KEY,
  Refused,
  refuse,
  sessionUrl
} from "./database-ops";

/**
 * Brings the database up to the schema this commit expects. The production build runs it before
 * `next build` (vercel.json), CI runs it before the seed, and the container's `migrate` stage runs it
 * before the app starts.
 *
 *   npx tsx scripts/ops/migrate-database.ts
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * PRISMA 8 OWNS THE MIGRATIONS NOW, AND THE DATABASE SAYS WHETHER IT HAS BEEN HANDED OVER. A database
 * Prisma 8 has signed carries a schema `prisma` with a `signatures` table; one it has not is still
 * Prisma 7's. The script reads that, and takes the only path that is right for each:
 *
 *   • UNSIGNED (every database before the handover, and a brand-new one):
 *       0. ONLY WITH A BACKUP, if the database holds anything: one Prisma 7 has migrated before (rows in
 *          `_prisma_migrations`) is signed only when `HANDOVER_BACKUP_RECEIPT` names this run's verified
 *          receipt for it, taken within the hour (scripts/ops/backup-database.ts). Never in a Vercel
 *          build, which has no way to take one: the handover runs from
 *          .github/workflows/ops-prisma8-handover.yml before the release is deployed (docs/OPERATIONS.md
 *          §12). A brand-new database (CI's, a fresh container's) has nothing to lose and needs none;
 *       1. `prisma7 migrate deploy` — Prisma 7 applies the last of its own migrations (prisma/migrations),
 *          so the schema is exactly the BASELINE's: the contract of migrations/app/20261224T2333_baseline,
 *          which is where Prisma 7's history ends;
 *       2. `prisma db sign --contract <baseline>` — Prisma 8 verifies that the live schema matches THAT
 *          contract and records its hash in `prisma.signatures`. Never the emitted contract: once a
 *          migration has been planned after the baseline, the schema Prisma 7 leaves no longer matches
 *          it (scripts/ops/database-ops.ts, BASELINE_MIGRATION). It changes no table of the application's;
 *       3. `prisma db migrate` — applies Prisma 8's planned migrations from the baseline to the emitted
 *          contract, in order (the first: migrations/app/20261225T0405_craft_family). Production takes
 *          them here, at its handover, after the backup; a new database takes them the same way.
 *   • SIGNED: `prisma db migrate` only. A Prisma 7 migration that was never applied is refused: Prisma 7's
 *     migrations were retired at the handover, and applying one now would change the schema behind
 *     Prisma 8's back.
 *
 * Then, on either path, `prisma db verify` — the live schema must match the contract, or the build
 * stops (exit 4 is drift) — and the `prisma` schema is shut to the Data API's roles (below).
 *
 * NOTHING HERE COMPUTES A DIFF. `migrate deploy` and `db migrate` replay migrations committed to the
 * repository and nothing else; `db sign` and `db verify` only read and compare. A schema that does not
 * match fails the step: it is never "fixed" by generating DDL, which is how a column gets dropped.
 *
 * ONE RUN AT A TIME. A session advisory lock is held for the whole sequence, so two builds that start
 * together migrate one after the other. That needs one continuous session: `DIRECT_DATABASE_URL`, the
 * session pooler (docs/DEPLOYMENT.md §1.4). A transaction pooler's URL is refused outright.
 *
 * THE `prisma` SCHEMA IS CLOSED TO THE DATA API'S ROLES. Supabase's `enable_rls_on_new_tables` event
 * trigger acts only on schema `public`, and the tables Prisma 8 creates are in `prisma`. Every run:
 * enables row-level security on each table there, and revokes every privilege on the schema and on
 * everything in it from `anon`, `authenticated` (where those roles exist: Supabase has them, CI does
 * not) and `PUBLIC`; then it checks that none of them is left with any, and fails if one is. The role
 * the CLI and the application connect as owns those tables, so row-level security does not apply to it.
 *
 * PREVIEW BUILDS NEVER RUN THIS. vercel.json runs it only when `VERCEL_ENV` is `production`, and the
 * script refuses any other Vercel environment as well, so a branch can never migrate a database.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const DATA_API_ROLES = ["anon", "authenticated"] as const;
const PRISMA7_MIGRATIONS = path.join(process.cwd(), "prisma", "migrations");

function run(label: string, command: string, args: readonly string[]): void {
  console.log(`\n▶ ${label}: ${command} ${args.join(" ")}`);
  const result = spawnSync("npx", ["--no-install", command, ...args], {
    stdio: "inherit",
    env: process.env,
    shell: process.platform === "win32"
  });
  if (result.error) refuse(`${label} could not start: ${result.error.message}`);
  if (result.status !== 0) refuse(`${label} failed (exit ${result.status ?? result.signal}).`);
}

async function one<T>(client: pg.PoolClient, sql: string, params: unknown[] = []): Promise<T> {
  const result = await client.query(sql, params);
  return result.rows[0] as T;
}

/** Rows in `_prisma_migrations`: a database Prisma 7 has migrated, and so one that holds something. */
async function prisma7History(client: pg.PoolClient): Promise<number> {
  const { present } = await one<{ present: boolean }>(client, `SELECT to_regclass('public._prisma_migrations') IS NOT NULL AS present`);
  if (!present) return 0;
  return (await one<{ rows: number }>(client, `SELECT count(*)::int AS rows FROM public._prisma_migrations`)).rows;
}

/** Refuses to sign a database that holds anything without this run's verified backup of it. */
async function requireBackup(client: pg.PoolClient, url: string): Promise<void> {
  if (process.env.VERCEL === "1") {
    refuse(
      "This database is not signed by Prisma 8, and a Vercel build cannot back it up first. Run the handover " +
        "(Actions → Ops - Prisma 8 handover, docs/OPERATIONS.md §12), then deploy again."
    );
  }
  const history = await prisma7History(client);
  if (history === 0) {
    console.log("A brand-new database (no Prisma 7 migration applied yet): nothing to back up before signing.");
    return;
  }
  const { oid } = await one<{ oid: number }>(client, `SELECT oid::int AS oid FROM pg_database WHERE datname = current_database()`);
  const receipt = checkReceipt(process.env.HANDOVER_BACKUP_RECEIPT, url, oid);
  console.log(`Backup before signing: s3://${receipt.bucket}/${receipt.key} (sha256 ${receipt.sealedSha256}), verified ${receipt.verifiedAt}.`);
}

async function isSigned(client: pg.PoolClient): Promise<boolean> {
  const { present } = await one<{ present: boolean }>(client, `SELECT to_regclass('prisma.signatures') IS NOT NULL AS present`);
  if (!present) return false;
  const { rows } = await one<{ rows: number }>(client, `SELECT count(*)::int AS rows FROM prisma.signatures`);
  return rows > 0;
}

/** The Prisma 7 migrations committed to the repository that this database has not applied. */
async function unappliedPrisma7Migrations(client: pg.PoolClient): Promise<string[]> {
  const onDisk = existsSync(PRISMA7_MIGRATIONS)
    ? readdirSync(PRISMA7_MIGRATIONS, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
    : [];
  const { present } = await one<{ present: boolean }>(client, `SELECT to_regclass('public._prisma_migrations') IS NOT NULL AS present`);
  if (!present) return onDisk;
  const applied = new Set(
    (
      await client.query<{ name: string }>(
        `SELECT migration_name AS name FROM public._prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`
      )
    ).rows.map((row) => row.name)
  );
  return onDisk.filter((name) => !applied.has(name)).sort();
}

async function closePrismaSchema(client: pg.PoolClient): Promise<void> {
  const existing = (
    await client.query<{ name: string }>(`SELECT rolname AS name FROM pg_roles WHERE rolname = ANY($1::text[])`, [[...DATA_API_ROLES]])
  ).rows.map((row) => row.name);
  const grantees = [...existing.map((name) => `"${name}"`), "PUBLIC"].join(", ");

  await client.query(`
    DO $$
    DECLARE t regclass;
    BEGIN
      FOR t IN
        SELECT c.oid::regclass FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'prisma' AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity
      LOOP
        EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', t);
      END LOOP;
    END $$`);
  for (const statement of [
    `REVOKE ALL ON SCHEMA prisma FROM ${grantees}`,
    `REVOKE ALL ON ALL TABLES IN SCHEMA prisma FROM ${grantees}`,
    `REVOKE ALL ON ALL SEQUENCES IN SCHEMA prisma FROM ${grantees}`,
    `REVOKE ALL ON ALL ROUTINES IN SCHEMA prisma FROM ${grantees}`,
    `ALTER DEFAULT PRIVILEGES IN SCHEMA prisma REVOKE ALL ON TABLES FROM ${grantees}`,
    `ALTER DEFAULT PRIVILEGES IN SCHEMA prisma REVOKE ALL ON SEQUENCES FROM ${grantees}`,
    `ALTER DEFAULT PRIVILEGES IN SCHEMA prisma REVOKE ALL ON ROUTINES FROM ${grantees}`
  ]) {
    await client.query(statement);
  }

  const leaks = (
    await client.query<{ leak: string }>(
      `
      WITH grantee(name) AS (SELECT unnest($1::text[]))
      SELECT format('%s has %s on schema prisma', g.name, p.privilege) AS leak
        FROM grantee g CROSS JOIN (VALUES ('USAGE'), ('CREATE')) AS p(privilege)
       WHERE has_schema_privilege(g.name, 'prisma', p.privilege)
      UNION ALL
      SELECT format('%s has %s on %s', g.name, p.privilege, c.oid::regclass)
        FROM grantee g
        CROSS JOIN pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        CROSS JOIN (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) AS p(privilege)
       WHERE n.nspname = 'prisma' AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
         AND has_table_privilege(g.name, c.oid, p.privilege)
      UNION ALL
      SELECT format('%s has %s on sequence %s', g.name, p.privilege, c.oid::regclass)
        FROM grantee g
        CROSS JOIN pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        CROSS JOIN (VALUES ('USAGE'), ('SELECT'), ('UPDATE')) AS p(privilege)
       WHERE n.nspname = 'prisma' AND c.relkind = 'S'
         AND has_sequence_privilege(g.name, c.oid, p.privilege)
      UNION ALL
      SELECT format('%s may execute %s', g.name, f.oid::regprocedure)
        FROM grantee g
        CROSS JOIN pg_proc f JOIN pg_namespace n ON n.oid = f.pronamespace
       WHERE n.nspname = 'prisma' AND has_function_privilege(g.name, f.oid, 'EXECUTE')
      UNION ALL
      SELECT format('row-level security is off on %s', c.oid::regclass)
        FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'prisma' AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity
      `,
      [[...existing, "public"]]
    )
  ).rows.map((row) => row.leak);
  if (leaks.length > 0) refuse(`The prisma schema is not closed:\n  ${leaks.join("\n  ")}`);

  const { tables } = await one<{ tables: number }>(
    client,
    `SELECT count(*)::int AS tables FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'prisma' AND c.relkind IN ('r', 'p')`
  );
  console.log(
    `\n✓ schema prisma: row-level security on all ${tables} table(s); no privilege for ${[...existing, "PUBLIC"].join(", ")}.`
  );
}

async function main(): Promise<void> {
  if (process.env.VERCEL === "1" && process.env.VERCEL_ENV !== "production") {
    refuse(`Refusing to migrate from a ${process.env.VERCEL_ENV ?? "non-production"} Vercel build: only production migrates.`);
  }

  const url = sessionUrl();
  const pool = databasePool(url);
  const client = await pool.connect();
  try {
    await client.query(`SELECT pg_advisory_lock(hashtext($1))`, [LOCK_KEY]);

    if (await isSigned(client)) {
      const unapplied = await unappliedPrisma7Migrations(client);
      if (unapplied.length > 0) {
        refuse(
          `The database is signed by Prisma 8, and these Prisma 7 migrations were never applied: ${unapplied.join(", ")}. ` +
            "Prisma 7's migrations were retired at the handover; plan the change with `prisma migration plan` instead."
        );
      }
      console.log("Database: signed by Prisma 8. Applying Prisma 8's planned migrations only.");
    } else {
      const baseline = baselineContract();
      console.log(
        "Database: not signed by Prisma 8 yet. Prisma 7 migrates, Prisma 8 signs at the baseline contract " +
          `(${BASELINE_MIGRATION}, ${baseline.slice(0, 8)}), then Prisma 8 migrates.`
      );
      await requireBackup(client, url);
      run("Prisma 7 migrations", "prisma7", ["migrate", "deploy"]);
      run("Sign the database at the baseline contract", "prisma", ["db", "sign", "--no-advance-ref", "--contract", baseline]);
      if (!(await isSigned(client))) refuse("`prisma db sign` reported success, but prisma.signatures holds no signature.");
    }

    run("Prisma 8 migrations", "prisma", ["db", "migrate", "--no-advance-ref"]);
    run("Verify the schema against the contract", "prisma", ["db", "verify"]);
    await closePrismaSchema(client);
  } finally {
    await client.query(`SELECT pg_advisory_unlock(hashtext($1))`, [LOCK_KEY]).catch(() => undefined);
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n${annotate(error instanceof Refused ? "Database migration refused" : "Database migration stopped", message)}`);
  process.exitCode = 1;
});
