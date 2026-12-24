import { existsSync } from "node:fs";

import { PrismaClient } from "@prisma/client";

import { createDatabase, type Database } from "../lib/database";
import { databasePool, prismaAdapter } from "../lib/prisma-adapter";

/**
 * The database client for everything that runs under plain Node rather than inside Next: the seed, the
 * smoke test, the leak check and the maintenance scripts.
 *
 * ⚠ IMPORT THIS FIRST in a script, because importing it loads `.env`. Prisma 6's client read `.env` the
 * moment `@prisma/client` was imported; Prisma 7's does not, and the scripts' headers ("reads
 * DATABASE_URL from the environment — point it at the right database") were written against that. A
 * variable already set in the environment wins over the file, as it always did.
 */
if (existsSync(".env")) process.loadEnvFile(".env");

export function createScriptClient(): PrismaClient {
  return new PrismaClient({ adapter: prismaAdapter(process.env.DATABASE_URL) });
}

/**
 * The Prisma 8 client for a script, on its own pool, and the one call that ends both.
 *
 *   const { db, close } = createScriptDatabase();
 *   try { … } finally { await close(); }
 *
 * ⚠ CALL `close()`. A script that does not leaves the pool's connections open and Node waits on them: the
 * seed would never exit, and CI would sit on it until the job's timeout. The client does not end a pool
 * it was given (lib/database.ts), so `close()` ends the pool after the client.
 */
export function createScriptDatabase(): { db: Database; close: () => Promise<void> } {
  const pool = databasePool(process.env.DATABASE_URL);
  const db = createDatabase(pool);
  return {
    db,
    close: async () => {
      await db.close();
      await pool.end();
    }
  };
}
