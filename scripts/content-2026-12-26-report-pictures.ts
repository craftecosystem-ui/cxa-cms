import { createScriptDatabase } from "./db";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { mutateWithHistory } from "../lib/audit";
import { storageConfigured } from "../lib/env";
import { deleteObjects, putObject } from "../lib/storage/client";
import { generateDerivatives, probeImage } from "../lib/storage/derivatives";
import { buildObjectKey } from "../lib/storage/keys";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { PICTURES, assetByTagOrChecksum, count, pictureTag, textProblems, type Picture, type Tally } from "./report-content-2026-12";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-report-pictures.ts (operator script)";
const PROBED_MIME_TYPES: Readonly<Record<string, string>> = { jpeg: "image/jpeg", jpg: "image/jpeg" };

const PICTURES_DIR = (() => {
  const at = process.argv.indexOf("--pictures");
  return at === -1 ? null : (process.argv[at + 1] ?? null);
})();

function checkData(): void {
  const problems: string[] = [];
  const files = new Set<string>();
  for (const picture of PICTURES) {
    if (files.has(picture.file)) problems.push(`${picture.file}: listed twice`);
    files.add(picture.file);
    if (!/^[a-z0-9-]+\.jpg$/.test(picture.file)) problems.push(`${picture.file}: not a plain .jpg file name`);
    if (!/^[0-9a-f]{64}$/.test(picture.sha256)) problems.push(`${picture.file}: not a sha256`);
    for (const [field, text] of [["alt", picture.alt], ["caption", picture.caption], ["credit", picture.credit]] as const) {
      problems.push(...textProblems(`${picture.file} ${field}`, text));
    }
  }
  if (problems.length > 0) throw new Error(`The picture list has problems:\n${problems.join("\n")}`);
}

interface Checked {
  picture: Picture;
  bytes: Buffer;
  mimeType: string;
  width: number;
  height: number;
}

async function readPicture(picture: Picture): Promise<Checked | string> {
  if (!PICTURES_DIR) return "pass --pictures <folder> to read it";
  const file = path.join(PICTURES_DIR, picture.file);
  if (!existsSync(file)) return `not in ${PICTURES_DIR}`;
  const bytes = readFileSync(file);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (sha256 !== picture.sha256 || bytes.byteLength !== picture.bytes) return "not the file this script was written for (its hash differs)";
  const probe = await probeImage(bytes);
  const mimeType = probe?.format ? PROBED_MIME_TYPES[probe.format] : undefined;
  if (!probe || !mimeType) return "not a JPEG picture";
  return { picture, bytes, mimeType, width: probe.width, height: probe.height };
}

async function importPicture({ picture, bytes, mimeType, width, height }: Checked): Promise<string> {
  const objectKey = buildObjectKey({ namespace: "media", fileName: picture.file });
  await putObject({ key: objectKey, body: bytes, contentType: mimeType });
  const derived = await generateDerivatives({ originalKey: objectKey, bytes });
  try {
    const created = await mutateWithHistory<{ id: string }>(
      { actor: null, userAgent: USER_AGENT },
      { action: "UPLOAD", entityType: "MediaAsset", entityLabel: picture.file, summary: `Imported as a site picture: ${picture.source}` },
      async (tx) => {
        const asset = await tx.orm.public.MediaAsset.create({
          kind: "IMAGE",
          objectKey,
          fileName: picture.file,
          mimeType,
          byteSize: bytes.byteLength,
          width: derived.width > 0 ? derived.width : width,
          height: derived.height > 0 ? derived.height : height,
          checksum: picture.sha256,
          blurDataUrl: derived.blurDataUrl,
          altText: picture.alt,
          caption: picture.caption,
          credit: picture.credit,
          tags: [pictureTag(picture)],
          folderId: null,
          uploaderId: null
        });
        if (derived.variants.length > 0) {
          await tx.orm.public.MediaVariant.createAndCount(derived.variants.map((variant) => ({ assetId: asset.id, ...variant })));
        }
        return asset;
      }
    );
    return created.id;
  } catch (error) {
    const cleanup = await deleteObjects([objectKey, ...derived.variants.map((variant) => variant.objectKey)]);
    if (cleanup.failed.length > 0) console.error(`  ${cleanup.failed.length} stored file(s) of ${picture.file} could not be removed`, cleanup.failed);
    throw error;
  }
}

async function main(): Promise<void> {
  checkData();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  console.log(`${PICTURES.length} pictures for the records the December 2026 reports add: report photographs, captures of the Centre's public tools, museum pictures from their repositories and one openly licensed photograph\n`);

  const tally: Tally = {};
  const ready: Checked[] = [];
  for (const picture of PICTURES) {
    const id = await assetByTagOrChecksum(db, pictureTag(picture), picture.sha256);
    if (id) {
      console.log(`  DONE      ${picture.file} → ${id}`);
      count(tally, "done");
      continue;
    }
    const read = await readPicture(picture);
    if (typeof read === "string") {
      console.log(`  MISSING   ${picture.file}: ${read}`);
      count(tally, "missing");
      continue;
    }
    ready.push(read);
  }

  if (APPLY && (tally.missing ?? 0) > 0) {
    console.log("\nNothing was imported: every picture has to be in place first.");
  } else if (APPLY && ready.length > 0 && !storageConfigured()) {
    console.log("\nNothing was imported: the media library's storage is not configured (S3_* in the environment).");
    for (let left = ready.length; left > 0; left--) count(tally, "missing");
  } else {
    for (const checked of ready) {
      const { picture, bytes, width, height } = checked;
      const line = `${picture.file} (${width}×${height}, ${(bytes.byteLength / 1e3).toFixed(0)} kB): ${picture.caption}\n      alt: ${picture.alt}\n      credit: ${picture.credit}\n      source: ${picture.source}`;
      if (!APPLY) {
        console.log(`  WOULD IMPORT ${line}`);
      } else {
        const id = await importPicture(checked);
        console.log(`  IMPORTED  ${line}\n      → ${id}`);
      }
      count(tally, "changed");
    }
  }

  const audited = await db.orm.public.AuditLog.where({ userAgent: USER_AGENT }).aggregate((rows) => ({ n: rows.count() }));
  console.log(`\naudit entries written by this script so far: ${audited.n}`);
  console.log(`records: ${JSON.stringify(tally)}`);
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
