import { existsSync } from "node:fs";

import { defineConfig } from "@prisma/orm-postgres/config";
import { definePrismaConfig } from "prisma/config";

import { cliConnectionString } from "./lib/prisma-adapter";

/**
 * The Prisma 8 CLI's configuration, read by `prisma`: which schema is the contract, where the emitted
 * contract goes, and which database `prisma db …` talks to.
 *
 * THE CONTRACT IS `prisma/contract.prisma`, Prisma 8's schema language. It is GENERATED from
 * `prisma/schema.prisma`, still the file to edit, by scripts/contract-schema.ts (`npm run
 * prisma:contract-schema`), which adds `@@rls` to every model: every table has row-level security, and
 * Prisma 8 compares that with the contract when it signs and verifies a database. The Prisma 7 schema
 * reader cannot express it (the script says more). `prisma contract emit` writes `prisma/contract.json`
 * (what lib/db.ts hands the client) and `prisma/contract.d.ts` (its types) beside it; both are committed,
 * and the emit runs again after every schema change and before every build (`npm run build`,
 * vercel.json, CI, the Dockerfile).
 *
 * THE CAPABILITIES ARE POSTGRESQL 17's, in the contract's `capabilities` block. Production is Supabase
 * Postgres 17 and CI runs `postgres:17`; the list names the features Prisma 8 may use, so it follows the
 * oldest database the site runs on.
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
    contract: "prisma/contract.prisma",
    ...(url ? { db: { connection: cliConnectionString(url) } } : {})
  })
});
