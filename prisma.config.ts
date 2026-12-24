import { existsSync } from "node:fs";

import { defineConfig, postgres17, postgresDriver, prisma7Schema } from "@prisma/orm-postgres/config";
import { definePrismaConfig } from "prisma/config";

import { cliConnectionString } from "./lib/prisma-adapter";

/**
 * The Prisma 8 CLI's configuration, read by `prisma`: which schema is the contract, where the emitted
 * contract goes, and which database `prisma db …` talks to.
 *
 * THE CONTRACT IS `prisma/schema.prisma`, read through `prisma7Schema(...)`, so there is still one schema
 * file. `prisma contract emit` writes `prisma/contract.json` (what lib/db.ts hands the client) and
 * `prisma/contract.d.ts` (its types) beside it; both are committed, and the emit runs again after every
 * schema change and before every build (`npm run build`, vercel.json, CI, the Dockerfile).
 *
 * THE CAPABILITIES ARE POSTGRESQL 17's. Production is Supabase Postgres 17 and CI runs `postgres:17`; the
 * list names the features Prisma 8 may use, so it follows the oldest database the site runs on.
 *
 * `.env` is loaded the way prisma7.config.ts loads it: only if it exists, and a variable already in the
 * environment wins. The CLI connects over `DIRECT_DATABASE_URL`, falling back to `DATABASE_URL`, for the
 * reason docs/DEPLOYMENT.md §1.4 gives. `contract emit` needs no database, so the connection is left out
 * when neither is set.
 *
 * THE CLI VERIFIES THE DATABASE'S CERTIFICATE AS THE APPLICATION DOES. The URL goes through
 * `cliConnectionString` (lib/prisma-adapter.ts), which points node-postgres at a file holding the roots
 * the application trusts, so `sslmode=require` means a verified connection here too.
 */
if (existsSync(".env")) process.loadEnvFile(".env");

const url = process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL;

export default definePrismaConfig({
  orm: defineConfig({
    contract: prisma7Schema("prisma/schema.prisma", {
      requiredCapabilities: [...postgres17, ...postgresDriver]
    }),
    ...(url ? { db: { connection: cliConnectionString(url) } } : {})
  })
});
