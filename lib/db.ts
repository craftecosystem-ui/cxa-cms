import "server-only";

import { createDatabase, type Database } from "@/lib/database";
import { databasePool } from "@/lib/prisma-adapter";

export type { Database, DbClient, DbTransaction } from "@/lib/database";

/**
 * The application's database client: one Prisma 8 client on one node-postgres pool, both built once.
 *
 * Next.js's dev server re-evaluates modules on every hot reload. A pool built at module scope therefore
 * opens a fresh set of connections per reload and exhausts the database's connection limit within a few
 * minutes of editing — the classic symptom being "too many clients already" on a machine nobody is
 * load-testing. Stashing the pool and the client on `globalThis` is the documented fix.
 *
 * In production the module is evaluated once, so the global is simply unused.
 *
 * The pool is built from `DATABASE_URL` by lib/prisma-adapter.ts, which also says how the URL's
 * Prisma-era parameters and its TLS settings are honoured; lib/database.ts says how the client is
 * configured, transaction time limit included.
 */
const globalForDatabase = globalThis as unknown as { db?: Database; pool?: ReturnType<typeof databasePool> };

const pool = globalForDatabase.pool ?? databasePool(process.env.DATABASE_URL);

export const db: Database = globalForDatabase.db ?? createDatabase(pool);

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.db = db;
  globalForDatabase.pool = pool;
}

/**
 * Ends `db` and then the pool under it, for an operator script that used the application's client (itself,
 * or through a lib function such as `reindexAll` or `mutateWithHistory`) and must exit once it is done:
 * `db.close()` leaves a pool it was given open (lib/database.ts), and Node waits on an open pool. The
 * application never calls this. Call it once, at the very end.
 */
export async function closeDatabase(): Promise<void> {
  await db.close();
  await pool.end();
}
