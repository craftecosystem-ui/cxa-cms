import { existsSync, readFileSync } from "node:fs";

import { identityOf, refuse, type DatabaseIdentity } from "./database-ops";

/**
 * The receipt scripts/ops/backup-database.ts writes beside a backup it took (on the runner, never
 * uploaded: it holds the row counts), and the check scripts/ops/migrate-database.ts makes of it before
 * it signs a database that holds anything (docs/OPERATIONS.md §12).
 */

export const RECEIPT_FORMAT = "cxa-cms/backup-receipt@1";

export interface BackupReceipt {
  format: typeof RECEIPT_FORMAT;
  bucket: string;
  key: string;
  region: string;
  sealedSha256: string;
  dumpSha256: string;
  sealedBytes: number;
  keyFingerprint: string;
  database: DatabaseIdentity & { oid: number };
  takenAt: string;
  extensions: { name: string; schema: string }[];
  tables: Record<string, number>;
  verifiedAt?: string;
}

export function readReceipt(file: string): BackupReceipt {
  if (!existsSync(file)) refuse(`No backup receipt at ${file}: the backup step did not finish.`);
  const receipt = JSON.parse(readFileSync(file, "utf8")) as BackupReceipt;
  if (receipt.format !== RECEIPT_FORMAT) refuse(`${file} is not a backup receipt.`);
  return receipt;
}

/**
 * The receipt migrate-database.ts requires before it signs an existing database: this database's,
 * verified, and taken within the hour.
 */
export function checkReceipt(file: string | undefined, databaseUrl: string, databaseOid: number): BackupReceipt {
  if (!file) refuse("HANDOVER_BACKUP_RECEIPT is not set: no backup was taken in this run.");
  const receipt = readReceipt(file);
  if (!receipt.verifiedAt) refuse("The backup receipt is not verified: its restore check did not pass.");
  const here = identityOf(databaseUrl);
  const there = receipt.database;
  if (here.host !== there.host || here.port !== there.port || here.database !== there.database || databaseOid !== there.oid) {
    refuse("The backup receipt is for another database.");
  }
  const age = Date.now() - Date.parse(receipt.takenAt);
  if (!(age >= 0 && age <= 60 * 60 * 1000)) refuse(`The backup was taken at ${receipt.takenAt}, not within the last hour.`);
  return receipt;
}

