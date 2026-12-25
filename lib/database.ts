import postgres from "@prisma/orm-postgres/runtime";
import type { PostgresQueryMembers, PostgresTransactionContext } from "@prisma/orm-postgres/runtime";
import postgresStatic, { contractFromJson } from "@prisma/orm-postgres/static";
import type pg from "pg";

import type { Contract } from "@/prisma/contract.d";
import contractJson from "@/prisma/contract.json" with { type: "json" };

/**
 * The Prisma 8 client and its contract: `db.orm.public.<Model>` for queries, `db.transaction(...)` for
 * writes that must land together, `db.raw.sql` for SQL the builder cannot express.
 *
 * The contract is `prisma/contract.json`, emitted from `prisma/contract.prisma` by `prisma contract emit`
 * (prisma.config.ts). It is 0.5 MB, which is why only server code imports it: a client component that
 * imported this module, or the JSON, would ship it to every browser. No `server-only` here, because the
 * scripts build their clients from it under plain Node; lib/db.ts, which carries it, is what the
 * application imports.
 *
 * THE POOL IS THE CALLER'S (lib/prisma-adapter.ts `databasePool`): lib/db.ts builds the application's,
 * scripts/db.ts a script's, so the TLS verification, `connection_limit` and `pool_timeout` read from
 * `DATABASE_URL` apply exactly as they did under Prisma 7. `pool_timeout` is also the wait for a
 * connection that Prisma 7 called `maxWait`; Prisma 8 has no `maxWait` of its own. `close()` on the
 * client leaves a pool it was given open, so whoever built the pool ends it.
 *
 * NO NAMED PREPARED STATEMENTS. Production connects through Supabase's transaction pooler, which hands a
 * connection to another session after every transaction, so a statement prepared on one server
 * connection is not there on the next. Prisma 8 names a statement only for `db.prepare(...)`, which this
 * application does not use; every other query is sent unnamed.
 *
 * ONE SESSION SETTING. On the first use of each pool connection Prisma 8 sends
 * `SELECT set_config('DateStyle', 'ISO', false)`, because it decodes dates from ISO text. Through the
 * transaction pooler that setting lands on whichever server connection served it and is not guaranteed on
 * the next one. That is harmless because Postgres's default, and Supabase's, is already `ISO, MDY`, whose
 * output is the ISO form. A database whose DateStyle was changed away from ISO would misread dates.
 *
 * THE CONTRACT SIGNATURE IS CHECKED ON FIRST USE. The client reads `prisma.signatures` once per process,
 * before its first statement, and logs a `CONTRACT.*` warning when the database was not signed with this
 * contract: a deployment running against a schema it was not built for. scripts/ops/migrate-database.ts
 * signs every database the site migrates (production's build, CI, the container), so the warning means
 * something is wrong. CI's Server errors step fails on it. The check reads; it never blocks a query.
 */
const contract = contractFromJson<Contract>(contractJson);

export function createDatabase(pool: pg.Pool) {
  return postgres({
    contract,
    pg: pool,
    /**
     * ⚠ THE DEFAULT TIME LIMIT IS SIZED FOR A DATABASE ON THE SAME MACHINE, AND THIS ONE IS NOT.
     *
     * Every write in this application is a transaction, because they all go through `mutateWithHistory`
     * (lib/audit.ts). Production's database is Supabase Postgres in Mumbai (`ap-south-1`), reached through
     * its transaction pooler, with the functions pinned beside it (`regions: ["bom1"]` in vercel.json,
     * 2026-10-09) — so a warm round trip is short, and the compute does not scale to zero, so nothing
     * waits for a database to wake. A short limit is still too tight, for reasons that did not move with
     * the region:
     *
     *  - a function copy that has just started holds no connection yet, so its first transaction waits
     *    while one is opened through the pooler (TCP, TLS, the pooler's own authentication) — that wait is
     *    `pool_timeout` (lib/prisma-adapter.ts), what Prisma 7 called `maxWait`;
     *  - under Fluid compute one copy serves several requests at once through one pool of
     *    `connection_limit` connections (docs/DEPLOYMENT.md §1.4), so a burst of saves queues for a free
     *    one — and the pooler itself queues once every server connection it has is lent out;
     *  - a function that runs away from Mumbai pays a long round trip per statement: a deployment that
     *    loses the region pin falls back to the project's default, Washington (`iad1`), where a
     *    transaction holding a handful of statements can spend the whole limit on round trips alone
     *    (docs/DEPLOYMENT.md §1.6 has the measurements).
     *
     * When it runs out the client raises `RUNTIME.TRANSACTION_TIMEOUT`, which `asWriteFailure`
     * (lib/audit.ts) tells an editor is a slow save rather than "Something went wrong on our side". This
     * number is the first half of that and the translation is the second; neither replaces keeping the
     * work inside a transaction small, which is why `app/api/studio/people/reorder/route.ts` renumbers a
     * whole group in one statement rather than one per profile.
     *
     * It is still bounded. A transaction holds its row locks for as long as it runs, so "wait longer" is
     * not free and this is not a licence to put slow work inside one. A script that must hold a longer
     * one passes its own `timeout` to `transaction(...)`.
     */
    transactionOptions: { timeout: 20_000 },
    verifyContractSignature: "onFirstUse"
  });
}

export type Database = ReturnType<typeof createDatabase>;

/**
 * The query surfaces without a connection — `raw.sql`, `sql`, `fragment` — for helpers that build a piece
 * of a query and send nothing (lib/sql.ts).
 */
export const queryParts = postgresStatic({ contract });

/** What `db` and a transaction's `tx` share: a helper that takes either accepts this. */
export type DbClient = PostgresQueryMembers<Contract>;

/** The `tx` that `db.transaction(async (tx) => …)` hands its callback. */
export type DbTransaction = PostgresTransactionContext<Contract>;

