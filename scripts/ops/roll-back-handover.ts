import type pg from "pg";

import { databasePool } from "../../lib/prisma-adapter";
import { annotate, MIGRATION_LOCK_KEY as LOCK_KEY, Refused, refuse, sessionUrl } from "./database-ops";

/**
 * The way back from the Prisma 8 handover, while it is still open (docs/OPERATIONS.md §12).
 *
 *   npx tsx scripts/ops/roll-back-handover.ts --confirm <database name>
 *
 * Run by .github/workflows/ops-prisma8-handover.yml (action `roll-back`) and rehearsed by CI's
 * rehearse-handover job.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * SIGNING ADDS ONE THING: SCHEMA `prisma` (the signature, Prisma 8's config, its ledger of applied
 * migrations and the contracts it has seen). Everything else in the database is exactly as Prisma 7
 * left it — the rehearsal proves that object by object. So the way back is to drop that schema and
 * serve the previous deployment again: Prisma 7 ignores a schema it does not know, and
 * `_prisma_migrations` was never touched.
 *
 * ONLY UNTIL THE FIRST PRISMA 8 MIGRATION. Once `prisma db migrate` has applied one (a row in
 * `prisma.ledger` for space `app`), the schema holds a change Prisma 7 knows nothing about, and dropping
 * `prisma` would leave it there unrecorded. The script refuses then; the way back from that point is the
 * backup. Signing itself leaves one ledger row, in Prisma's own space `_prisma`: the migration that
 * created schema `prisma`'s tables, which go with the schema.
 *
 * It takes the deploy step's advisory lock, so it never runs beside a migration, and it checks that
 * `_prisma_migrations` is the same after as before, row for row.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

function argument(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function value<T>(client: pg.PoolClient, sql: string, params: unknown[] = []): Promise<T> {
  return (await client.query(sql, params)).rows[0] as T;
}

/** `_prisma_migrations`, row for row, as one hash. */
async function prisma7Ledger(client: pg.PoolClient): Promise<{ rows: number; hash: string }> {
  return value(
    client,
    `SELECT count(*)::int AS rows,
            md5(coalesce(string_agg(row_to_json(m)::text, E'\\n' ORDER BY m.id), '')) AS hash
       FROM public._prisma_migrations m`
  );
}

async function main(): Promise<void> {
  const url = sessionUrl();
  const pool = databasePool(url);
  const client = await pool.connect();
  try {
    const { database } = await value<{ database: string }>(client, "SELECT current_database() AS database");
    if (argument("confirm") !== database) {
      refuse(`Pass --confirm ${database} to drop schema prisma from database "${database}".`);
    }
    await client.query("SELECT pg_advisory_lock(hashtext($1))", [LOCK_KEY]);

    const { present } = await value<{ present: boolean }>(client, "SELECT to_regnamespace('prisma') IS NOT NULL AS present");
    if (!present) {
      console.log("Schema prisma does not exist: this database was never signed, or was rolled back already. Nothing to do.");
      return;
    }

    const { ledger } = await value<{ ledger: boolean }>(client, "SELECT to_regclass('prisma.ledger') IS NOT NULL AS ledger");
    if (ledger) {
      const { applied } = await value<{ applied: number }>(
        client,
        "SELECT count(*)::int AS applied FROM prisma.ledger WHERE space <> '_prisma'"
      );
      if (applied > 0) {
        refuse(
          `Prisma 8 has applied ${applied} migration(s) to this database (prisma.ledger). Dropping schema prisma now ` +
            "would leave their changes behind, unrecorded. The way back from here is the backup (docs/OPERATIONS.md §12)."
        );
      }
    }

    const tables = (
      await client.query<{ name: string }>(
        "SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'prisma' AND c.relkind IN ('r', 'p') ORDER BY 1"
      )
    ).rows.map((row) => row.name);
    const before = await prisma7Ledger(client);

    await client.query("BEGIN");
    await client.query("DROP SCHEMA prisma CASCADE");
    await client.query("COMMIT");

    const after = await prisma7Ledger(client);
    const { gone } = await value<{ gone: boolean }>(client, "SELECT to_regnamespace('prisma') IS NULL AS gone");
    if (!gone) refuse("Schema prisma is still there after DROP SCHEMA.");
    if (before.rows !== after.rows || before.hash !== after.hash) refuse("_prisma_migrations changed while schema prisma was dropped.");

    console.log(`✓ schema prisma dropped (tables: ${tables.join(", ") || "none"}).`);
    console.log(`✓ _prisma_migrations unchanged: ${after.rows} rows, md5 ${after.hash}.`);
    console.log("  Now promote the previous production deployment (docs/OPERATIONS.md §12): Prisma 7 serves the database again.");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    await client.query("SELECT pg_advisory_unlock(hashtext($1))", [LOCK_KEY]).catch(() => undefined);
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n${annotate(error instanceof Refused ? "Roll-back refused" : "Roll-back stopped", message)}`);
  process.exitCode = 1;
});
