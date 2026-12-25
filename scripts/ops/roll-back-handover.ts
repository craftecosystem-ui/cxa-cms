import type pg from "pg";

import { databasePool } from "../../lib/prisma-adapter";
import { annotate, MIGRATION_LOCK_KEY as LOCK_KEY, Refused, refuse, sessionUrl } from "./database-ops";

/**
 * The way back from the Prisma 8 handover, while it is still open (docs/OPERATIONS.md §12).
 *
 *   npx tsx scripts/ops/roll-back-handover.ts --confirm <database name> [--discard <count>]
 *
 * Run by .github/workflows/ops-prisma8-handover.yml (action `roll-back`) and rehearsed by CI's
 * rehearse-handover job.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE HANDOVER ADDS SCHEMA `prisma` (the signature, Prisma 8's config, its ledger of applied migrations
 * and the contracts it has seen) AND THE RELEASE'S PLANNED MIGRATIONS (below). Everything else in the
 * database is exactly as Prisma 7 left it — the rehearsal proves that object by object. So the way back
 * is to take those migrations back, newest first, drop that schema, and serve the previous deployment
 * again: Prisma 7 ignores a schema it does not know, and `_prisma_migrations` was never touched.
 *
 * ONLY THE MIGRATIONS IN `REVERSIBLE`. Each applied Prisma 8 migration is a row in `prisma.ledger` for
 * space `app`, matched here by its hash. One this list does not hold is a change this script cannot
 * take back, and dropping `prisma` would leave it there unrecorded: the script refuses, and the way back
 * from that point is the backup. A migration planned into the release adds its entry here, and the
 * rehearsal proves the pair. Signing itself leaves one ledger row, in Prisma's own space `_prisma`: the
 * migration that created schema `prisma`'s tables, which go with the schema.
 *
 * TAKING A MIGRATION BACK CAN LOSE WHAT WAS WRITTEN INTO IT SINCE, and the backup cannot give it back:
 * the backup predates the handover. So the script counts it first (an editor's family on a craft, say)
 * and refuses unless `--discard` names that exact count: nobody loses data by running this twice from
 * habit.
 *
 * It takes the deploy step's advisory lock, so it never runs beside a migration, and it checks that
 * `_prisma_migrations` is the same after as before, row for row.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

function argument(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

interface Reversible {
  /** The migration's directory under migrations/app, for the log. */
  name: string;
  /** Its `migrationHash` (migration.json), which `prisma.ledger.migration_hash` records. */
  hash: string;
  /** The tables it changed, locked against writes while it is counted and taken back. */
  tables: readonly string[];
  /** The statements that take it back, in order. */
  undo: readonly string[];
  /** What taking it back loses: a count of the values written into it since it was applied. */
  loses: { what: string; count: string };
}

/** The release's planned Prisma 8 migrations, with the way back from each. */
const REVERSIBLE: readonly Reversible[] = [
  {
    name: "20261225T0405_craft_family",
    hash: "3106f50d007723dd4fdd51daaaa4f1c3a628f833ae582f8ee42fb364ab808fce",
    tables: [`"public"."crafts"`],
    undo: [`ALTER TABLE "public"."crafts" DROP COLUMN "family"`],
    loses: { what: "craft(s) with a family", count: `SELECT count(*)::int AS n FROM "public"."crafts" WHERE "family" IS NOT NULL` }
  }
];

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
    const applied = ledger
      ? (
          await client.query<{ name: string; hash: string }>(
            "SELECT migration_name AS name, migration_hash AS hash FROM prisma.ledger WHERE space <> '_prisma' ORDER BY id DESC"
          )
        ).rows
      : [];
    const unknown = applied.filter((row) => !REVERSIBLE.some((migration) => migration.hash === row.hash));
    if (unknown.length > 0) {
      refuse(
        `Prisma 8 has applied ${unknown.map((row) => row.name).join(", ")} to this database (prisma.ledger), and this ` +
          "script holds no way back from it. Dropping schema prisma now would leave its changes behind, unrecorded. " +
          "The way back from here is the backup (docs/OPERATIONS.md §12)."
      );
    }
    const undoing = applied.map((row) => REVERSIBLE.find((migration) => migration.hash === row.hash) as Reversible);

    const count = async (): Promise<{ lost: number; losses: string[] }> => {
      let total = 0;
      const lines: string[] = [];
      for (const migration of undoing) {
        const { n } = await value<{ n: number }>(client, migration.loses.count);
        total += n;
        if (n > 0) lines.push(`${n} ${migration.loses.what} (${migration.name})`);
      }
      return { lost: total, losses: lines };
    };
    const { lost, losses } = await count();
    if (lost > 0 && argument("discard") !== String(lost)) {
      refuse(
        `Taking the release's migrations back drops ${losses.join(", ")}, written since the handover; the backup ` +
          `predates them. Pass --discard ${lost} to drop them with the columns.`
      );
    }
    if (lost > 0) console.log(`Dropping, as --discard ${lost} confirms: ${losses.join(", ")}.`);

    const tables = (
      await client.query<{ name: string }>(
        "SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'prisma' AND c.relkind IN ('r', 'p') ORDER BY 1"
      )
    ).rows.map((row) => row.name);
    const before = await prisma7Ledger(client);

    await client.query("BEGIN");
    for (const table of new Set(undoing.flatMap((migration) => migration.tables))) {
      await client.query(`LOCK TABLE ${table} IN EXCLUSIVE MODE`);
    }
    if ((await count()).lost !== lost) refuse("Values were written into the release's migrations while the roll-back counted them. Run it again.");
    for (const migration of undoing) {
      for (const statement of migration.undo) await client.query(statement);
      console.log(`↩ ${migration.name} taken back.`);
    }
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
