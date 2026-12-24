import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Every table the contract declares has row-level security declared (`@@rls`).
 *
 *   npm run rls-check
 *
 * Production has row-level security on every table in schema public: Supabase's Data API is shut
 * (docs/OPERATIONS.md §5), and its `enable_rls_on_new_tables` event trigger turns it on for every table
 * created there, by Prisma or anyone else. Prisma 8 compares that flag with the contract when it signs
 * and verifies a database, so a model without `@@rls` would pass on CI, whose database has no such
 * trigger, and then stop the next production deploy at `prisma db verify`. This check stops it here.
 *
 * It reads prisma/contract.json, the contract `prisma contract emit` writes, so it holds whichever schema
 * file the contract comes from.
 */

type Entries = { table?: Record<string, unknown>; rls?: Record<string, unknown> };
type Contract = { storage: { namespaces: Record<string, { entries: Entries }> } };

const contract = JSON.parse(readFileSync(path.join(process.cwd(), "prisma", "contract.json"), "utf8")) as Contract;

const missing: string[] = [];
let tables = 0;
for (const [namespace, { entries }] of Object.entries(contract.storage.namespaces)) {
  const declared = new Set(Object.keys(entries.rls ?? {}));
  for (const table of Object.keys(entries.table ?? {})) {
    tables += 1;
    if (!declared.has(table)) missing.push(`${namespace}.${table}`);
  }
}

if (missing.length > 0) {
  for (const table of missing) {
    console.error(`::error title=Row-level security not declared::${table} has no @@rls in the schema. Production enables row-level security on every table, so its next deploy would fail verification.`);
  }
  process.exitCode = 1;
} else {
  console.log(`✓ row-level security is declared on all ${tables} tables of the contract`);
}
