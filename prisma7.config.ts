import { existsSync } from "node:fs";

import { defineConfig } from "@prisma/prisma7/config";

/**
 * The Prisma 7 CLI's configuration, read by `prisma7` (the `@prisma/prisma7` package), which is kept for
 * ONE command: `prisma7 migrate deploy`, run by scripts/ops/migrate-database.ts on a database Prisma 8 has
 * not signed — production until its handover, and every new database — to apply the SQL history in
 * prisma/migrations (docs/DEPLOYMENT.md §1.3). `schema` is prisma/schema.prisma, which holds only the
 * datasource that command reads; the data model is prisma/contract.prisma (prisma.config.ts). Prisma 8
 * took the `prisma` command and the `prisma.config.ts` name.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ⚠ THE CLI NO LONGER READS `.env`. Prisma 6 loaded it for every command; Prisma 7 does not, so a local
 * `npx prisma7 migrate dev` would otherwise find no database at all. `.env` is loaded here, only if it
 * exists, and a variable already in the environment wins over the file (Node's own rule) — CI, Vercel
 * and the container set the real values and never ship a `.env`.
 *
 * MIGRATIONS GO OVER `DIRECT_DATABASE_URL`, falling back to `DATABASE_URL`. That is the job the schema's
 * `directUrl` used to do (docs/DEPLOYMENT.md §1.4): a migration needs one continuous session, which a
 * transaction pooler cannot give it. The application never reads this file — it connects through
 * lib/prisma-adapter.ts from `DATABASE_URL`.
 *
 * NOT `env()` from prisma/config: it throws when the variable is unset, and loading this file must not
 * need a database (`prisma7 validate`, a fresh clone). A command that does need one fails with Prisma's
 * own "datasource.url is required" instead.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
if (existsSync(".env")) process.loadEnvFile(".env");

const url = process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts"
  },
  ...(url ? { datasource: { url } } : {})
});
