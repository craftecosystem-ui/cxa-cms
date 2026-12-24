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
 * The contract is `prisma/contract.json`, emitted from `prisma/schema.prisma` by `prisma contract emit`
 * (prisma.config.ts). It is 0.5 MB, which is why only server code imports it: a client component that
 * imported this module, or the JSON, would ship it to every browser. No `server-only` here, because the
 * scripts build their clients from it under plain Node; lib/db.ts, which carries it, is what the
 * application imports.
 *
 * THE POOL IS THE CALLER'S (lib/prisma-adapter.ts `databasePool`): lib/db.ts builds the application's,
 * scripts/db.ts a script's, so the TLS verification, `connection_limit` and `pool_timeout` read from
 * `DATABASE_URL` apply to Prisma 8 exactly as they did to Prisma 7. `pool_timeout` is also the wait for
 * a connection that Prisma 7 called `maxWait`; Prisma 8 has no `maxWait` of its own. `close()` on the
 * client leaves a pool it was given open, so whoever built the pool ends it.
 *
 * NO NAMED PREPARED STATEMENTS. Production connects through Supabase's transaction pooler, which hands a
 * connection to another session after every transaction, so a statement prepared on one server
 * connection is not there on the next. Prisma 8 names a statement only for `db.prepare(...)`, which this
 * application does not use; every other query is sent unnamed, as Prisma 7's adapter sent them.
 *
 * ONE SESSION SETTING. On the first use of each pool connection Prisma 8 sends
 * `SELECT set_config('DateStyle', 'ISO', false)`, because it decodes dates from ISO text. Through the
 * transaction pooler that setting lands on whichever server connection served it and is not guaranteed on
 * the next one. That is harmless because Postgres's default, and Supabase's, is already `ISO, MDY`, whose
 * output is the ISO form. A database whose DateStyle was changed away from ISO would misread dates.
 *
 * THE CONTRACT SIGNATURE IS NOT CHECKED YET. By default the client reads `prisma.signatures` on first
 * use and warns when the database was not signed with this contract. The databases are still migrated
 * by Prisma 7 (`prisma7 migrate deploy`) and carry no signature until migrations move to Prisma 8
 * (`prisma db sign`, then `prisma db migrate`; docs/DEPLOYMENT.md), so every cold start would log
 * `CONTRACT.SIGNATURE_MISSING` about an expected state. `verifyContractSignature` comes back on at that
 * handover; docs/OUTSTANDING.md tracks it.
 */
const contract = contractFromJson<Contract>(contractJson);

export function createDatabase(pool: pg.Pool) {
  return postgres({
    contract,
    pg: pool,
    transactionOptions: { timeout: 20_000 },
    verifyContractSignature: false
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

