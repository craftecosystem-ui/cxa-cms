import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { createReadStream, createWriteStream, mkdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { open } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { Readable } from "node:stream";

import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type pg from "pg";

import { databasePool } from "../../lib/prisma-adapter";
import { RECEIPT_FORMAT, readReceipt, type BackupReceipt } from "./backup-receipt";
import { annotate, identityOf, libpqEnvFile, pgTool, pgToolOutput, refuse, sessionUrl } from "./database-ops";

/**
 * The backup taken immediately before the Prisma 8 handover signs a database (docs/OPERATIONS.md §12).
 *
 *   npx tsx scripts/ops/backup-database.ts take   --prefix production --receipt <file>
 *   npx tsx scripts/ops/backup-database.ts verify --receipt <file> --scratch <url of an empty local database>
 *   npx tsx scripts/ops/backup-database.ts open   --sealed <downloaded file> --out <dump file>
 *
 * Run by .github/workflows/ops-prisma8-handover.yml against production, and by CI's rehearse-handover
 * job against its copy, with the same commands.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * TAKE: a full logical dump of schema `public` (every table of the site, `_prisma_migrations` included,
 * with its data; pg_dump's custom format), read inside ONE exported snapshot, so the row counts taken
 * in that snapshot are exactly the dump's. It is sealed with AES-256-GCM under `DB_BACKUP_KEY` on the
 * runner, before it leaves it, and uploaded to `s3://$DB_BACKUP_BUCKET/<prefix>/…` with SSE-S3. The
 * plain dump never leaves the runner and is deleted as soon as it is sealed. The log names the object
 * and its sha256, never a row; the row counts stay in the receipt, a file on the runner.
 *
 * VERIFY: downloads that object again, checks its sha256, opens it (GCM checks it was not altered),
 * restores it into an EMPTY database on the runner (never anywhere else), and compares the count of
 * every table with the receipt's. Only then does it mark the receipt verified — and
 * scripts/ops/migrate-database.ts signs an existing database only with a verified receipt for it, taken
 * within the hour.
 *
 * OPEN: turns a downloaded sealed file back into the pg_dump file, for a real restore (docs/OPERATIONS.md
 * §12 says how, and where). It refuses a file that was altered or sealed under another key.
 *
 * Schema `public` is the whole of the site: it uses Supabase only as Postgres (no auth, storage or
 * realtime schema of Supabase's holds anything of it). Restoring the backup: docs/OPERATIONS.md §12.
 *
 * THE KEY IS `DB_BACKUP_KEY`, 32 random bytes in base64: a GitHub Actions secret, with a copy in SSM
 * (`/cxa-cms/db-backup-key`, SecureString, ap-south-1). The sealed file is the 7 bytes `CXADB1\n`, a
 * 12-byte IV, the ciphertext and the 16-byte GCM tag; the 7 bytes are its additional authenticated data.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const MAGIC = Buffer.from("CXADB1\n", "latin1");
const IV_BYTES = 12;
const TAG_BYTES = 16;

function argument(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

function required(name: string): string {
  const value = argument(name);
  if (!value) refuse(`--${name} is required.`);
  return value;
}

function setting(name: string): string {
  const value = process.env[name];
  if (!value) refuse(`${name} is not set.`);
  return value;
}

function backupKey(): { key: Buffer; fingerprint: string } {
  const text = setting("DB_BACKUP_KEY").trim();
  const key = Buffer.from(text, "base64");
  if (key.length !== 32) refuse("DB_BACKUP_KEY is not 32 bytes of base64.");
  return { key, fingerprint: createHash("sha256").update(text).digest("hex").slice(0, 12) };
}

function workDir(): string {
  const dir = path.join(process.env.RUNNER_TEMP || tmpdir(), "cxa-backup");
  mkdirSync(dir, { recursive: true });
  return dir;
}

async function sha256Of(file: string): Promise<string> {
  const hash = createHash("sha256");
  await pipeline(createReadStream(file), hash);
  return hash.digest("hex");
}

function hashing(hash: ReturnType<typeof createHash>): Transform {
  return new Transform({
    transform(chunk: Buffer, _encoding, done) {
      hash.update(chunk);
      done(null, chunk);
    }
  });
}

/** Seals `plain` into `sealed`; returns the plain file's sha256. */
async function seal(plain: string, sealed: string, key: Buffer): Promise<string> {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(MAGIC);
  const plainHash = createHash("sha256");
  const out = createWriteStream(sealed, { mode: 0o600 });
  out.write(MAGIC);
  out.write(iv);
  await pipeline(createReadStream(plain), hashing(plainHash), cipher, out);
  writeFileSync(sealed, cipher.getAuthTag(), { flag: "a" });
  return plainHash.digest("hex");
}

/** Opens `sealed` into `plain`, which exists only if the GCM tag checked; returns its sha256. */
async function unseal(sealed: string, plain: string, key: Buffer): Promise<string> {
  const size = statSync(sealed).size;
  if (size < MAGIC.length + IV_BYTES + TAG_BYTES) refuse("The backup is too short to be a sealed dump.");
  const handle = await open(sealed, "r");
  const head = Buffer.alloc(MAGIC.length + IV_BYTES);
  const tag = Buffer.alloc(TAG_BYTES);
  try {
    await handle.read(head, 0, head.length, 0);
    await handle.read(tag, 0, TAG_BYTES, size - TAG_BYTES);
  } finally {
    await handle.close();
  }
  if (!head.subarray(0, MAGIC.length).equals(MAGIC)) refuse("The backup does not start with CXADB1: not a sealed dump.");
  const decipher = createDecipheriv("aes-256-gcm", key, head.subarray(MAGIC.length));
  decipher.setAAD(MAGIC);
  decipher.setAuthTag(tag);
  const plainHash = createHash("sha256");
  const partial = `${plain}.partial`;
  try {
    await pipeline(
      createReadStream(sealed, { start: head.length, end: size - TAG_BYTES - 1 }),
      decipher,
      hashing(plainHash),
      createWriteStream(partial, { mode: 0o600 })
    );
  } catch (error) {
    rmSync(partial, { force: true });
    refuse(`The backup does not open with DB_BACKUP_KEY, or was altered: ${error instanceof Error ? error.message : String(error)}`);
  }
  renameSync(partial, plain);
  return plainHash.digest("hex");
}

const TABLES_SQL = `
  SELECT c.oid::regclass::text AS name
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
     AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e')
   ORDER BY 1`;

async function countTables(client: pg.PoolClient): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const { name } of (await client.query<{ name: string }>(TABLES_SQL)).rows) {
    const { rows } = await client.query<{ n: string }>(`SELECT count(*)::text AS n FROM ${name}`);
    counts[name] = Number(rows[0]?.n ?? 0);
  }
  return counts;
}

function s3(region: string): S3Client {
  return new S3Client({ region });
}

async function take(): Promise<void> {
  const prefix = required("prefix");
  if (!/^(production|rehearsal)$/.test(prefix)) refuse("--prefix is production or rehearsal.");
  const receiptPath = required("receipt");
  const bucket = setting("DB_BACKUP_BUCKET");
  const region = setting("DB_BACKUP_REGION");
  const { key, fingerprint } = backupKey();
  const url = sessionUrl();
  const work = workDir();
  const plain = path.join(work, "database.dump");
  const sealed = path.join(work, "database.dump.sealed");

  const pool = databasePool(url);
  const client = await pool.connect();
  let receipt: BackupReceipt;
  try {
    // One snapshot for the counts and the dump: pg_dump imports it, so both see the same rows.
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const { snapshot } = (await client.query<{ snapshot: string }>("SELECT pg_export_snapshot() AS snapshot")).rows[0]!;
    const { oid } = (await client.query<{ oid: number }>("SELECT oid::int AS oid FROM pg_database WHERE datname = current_database()")).rows[0]!;
    const extensions = (
      await client.query<{ name: string; schema: string }>(
        "SELECT extname AS name, extnamespace::regnamespace::text AS schema FROM pg_extension WHERE extname <> 'plpgsql' ORDER BY 1"
      )
    ).rows;
    const tables = await countTables(client);

    const envFile = libpqEnvFile(url, work, "backup-source");
    const startedAt = new Date();
    try {
      pgTool(work, envFile, ["pg_dump", "--format=custom", "--schema=public", `--snapshot=${snapshot}`, "--file=/work/database.dump"]);
    } finally {
      rmSync(envFile, { force: true });
    }
    await client.query("COMMIT");

    const dumpSha256 = await seal(plain, sealed, key);
    rmSync(plain, { force: true });
    const sealedSha256 = await sha256Of(sealed);
    const sealedBytes = statSync(sealed).size;
    const stamp = startedAt.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    const objectKey = `${prefix}/${startedAt.toISOString().slice(0, 10).replace(/-/g, "/")}/${stamp}-${sealedSha256.slice(0, 12)}.dump.sealed`;

    const put = await s3(region).send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        Body: createReadStream(sealed),
        ContentLength: sealedBytes,
        ContentType: "application/octet-stream",
        ServerSideEncryption: "AES256",
        ChecksumAlgorithm: "SHA256",
        ChecksumSHA256: Buffer.from(sealedSha256, "hex").toString("base64"),
        Metadata: { "dump-sha256": dumpSha256, "key-fingerprint": fingerprint, format: "CXADB1" }
      })
    );
    if (put.ServerSideEncryption !== "AES256") refuse(`S3 stored the backup with server-side encryption "${put.ServerSideEncryption ?? "none"}", not AES256.`);

    receipt = {
      format: RECEIPT_FORMAT,
      bucket,
      key: objectKey,
      region,
      sealedSha256,
      dumpSha256,
      sealedBytes,
      keyFingerprint: fingerprint,
      database: { ...identityOf(url), oid },
      takenAt: startedAt.toISOString(),
      extensions,
      tables
    };
    writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`, { mode: 0o600 });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
    await pool.end();
    rmSync(plain, { force: true });
    rmSync(sealed, { force: true });
  }

  console.log(`✓ backup taken: s3://${receipt.bucket}/${receipt.key}`);
  console.log(`  sealed sha256 ${receipt.sealedSha256}, ${receipt.sealedBytes} bytes; dump sha256 ${receipt.dumpSha256}`);
  console.log(`  ${Object.keys(receipt.tables).length} tables counted in the dump's snapshot; key fingerprint ${receipt.keyFingerprint}`);
}

async function verify(): Promise<void> {
  const receiptPath = required("receipt");
  const scratchUrl = required("scratch");
  const receipt = readReceipt(receiptPath);
  const { key, fingerprint } = backupKey();
  if (fingerprint !== receipt.keyFingerprint) refuse("DB_BACKUP_KEY is not the key the backup was sealed with.");

  const scratch = identityOf(scratchUrl);
  if (!/^(localhost|127\.\d+\.\d+\.\d+|::1)$/.test(scratch.host)) {
    refuse(`The restore check restores only into a database on this runner, not ${scratch.host}.`);
  }
  const work = workDir();
  const sealed = path.join(work, "download.dump.sealed");
  const plain = path.join(work, "download.dump");

  const scratchPool = databasePool(scratchUrl);
  const scratchClient = await scratchPool.connect();
  const envFile = libpqEnvFile(scratchUrl, work, "restore-target");
  try {
    const existing = (await scratchClient.query<{ name: string }>(TABLES_SQL)).rows;
    if (existing.length > 0) refuse(`The restore check's database is not empty (${existing.length} tables in public); it restores only into an empty one.`);

    const object = await s3(receipt.region).send(new GetObjectCommand({ Bucket: receipt.bucket, Key: receipt.key }));
    if (!object.Body) refuse(`s3://${receipt.bucket}/${receipt.key} came back empty.`);
    await pipeline(object.Body as Readable, createWriteStream(sealed, { mode: 0o600 }));
    const downloaded = await sha256Of(sealed);
    if (downloaded !== receipt.sealedSha256) refuse(`The downloaded backup's sha256 is ${downloaded}, not the ${receipt.sealedSha256} uploaded.`);
    const opened = await unseal(sealed, plain, key);
    rmSync(sealed, { force: true });
    if (opened !== receipt.dumpSha256) refuse(`The opened dump's sha256 is ${opened}, not the ${receipt.dumpSha256} sealed.`);

    // Extensions outside public first (column defaults name their functions), then the tables, then the
    // extensions IN public (pg_trgm: the dump's indexes use its operator classes), then rows and indexes.
    const toc = pgToolOutput(work, envFile, ["pg_restore", "--list", "/work/download.dump"]);
    const available = new Set((await scratchClient.query<{ name: string }>("SELECT name FROM pg_available_extensions")).rows.map((row) => row.name));
    const createExtensions = async (inPublic: boolean): Promise<void> => {
      for (const { name, schema } of receipt.extensions) {
        if ((schema === "public") !== inPublic) continue;
        if (!available.has(name)) {
          console.log(`  extension ${name} (${schema}): not in the Postgres 17 image (Supabase's own); not needed by schema public`);
          continue;
        }
        await scratchClient.query(`CREATE SCHEMA IF NOT EXISTS "${schema.replace(/"/g, '""')}"`);
        await scratchClient.query(`CREATE EXTENSION IF NOT EXISTS "${name.replace(/"/g, '""')}" WITH SCHEMA "${schema.replace(/"/g, '""')}"`);
      }
    };
    if (/ SCHEMA - public /.test(toc)) await scratchClient.query("DROP SCHEMA public CASCADE");
    await createExtensions(false);
    const restore = (section: string): void =>
      pgTool(work, envFile, ["pg_restore", "--no-owner", "--no-acl", "--exit-on-error", `--section=${section}`, "--dbname", identityOf(scratchUrl).database, "/work/download.dump"]);
    restore("pre-data");
    await createExtensions(true);
    restore("data");
    restore("post-data");
    rmSync(plain, { force: true });

    const restored = await countTables(scratchClient);
    const names = new Set([...Object.keys(receipt.tables), ...Object.keys(restored)]);
    const differing = [...names].filter((name) => receipt.tables[name] !== restored[name]).sort();
    if (differing.length > 0) refuse(`The restored backup's row counts differ from the dump's on: ${differing.join(", ")}`);

    receipt.verifiedAt = new Date().toISOString();
    writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`, { mode: 0o600 });
    console.log(`✓ backup verified: downloaded, sha256 matched, opened with the key, restored into an empty database;`);
    console.log(`  all ${names.size} tables hold exactly the rows counted in the dump's snapshot.`);
  } finally {
    rmSync(envFile, { force: true });
    rmSync(sealed, { force: true });
    rmSync(plain, { force: true });
    scratchClient.release();
    await scratchPool.end();
  }
}

async function openSealed(): Promise<void> {
  const sealed = required("sealed");
  const out = required("out");
  const { key, fingerprint } = backupKey();
  const opened = await unseal(sealed, out, key);
  console.log(`✓ opened ${sealed} with the key ${fingerprint} into ${out} (sha256 ${opened}): a pg_dump custom-format file.`);
}

async function main(): Promise<void> {
  const command = process.argv[2];
  if (command === "take") return take();
  if (command === "verify") return verify();
  if (command === "open") return openSealed();
  refuse(
    "usage: backup-database.ts take --prefix production|rehearsal --receipt <file> | verify --receipt <file> --scratch <url> | open --sealed <file> --out <file>"
  );
}

main().catch((error: unknown) => {
  console.error(`\n${annotate("Database backup stopped", error instanceof Error ? error.message : String(error))}`);
  process.exitCode = 1;
});
