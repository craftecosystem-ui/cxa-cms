import { createScriptDatabase } from "./db";
import { storageConfigured } from "../lib/env";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { importPicture, pictureListProblems, picturesDir, readPicture, type CheckedPicture } from "./picture-import";
import { PICTURES, assetByTagOrChecksum, count, pictureTag, type Tally } from "./report-content-2026-12";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-report-pictures.ts (operator script)";
const PICTURES_DIR = picturesDir(process.argv);

function checkData(): void {
  const problems = pictureListProblems(PICTURES);
  if (problems.length > 0) throw new Error(`The picture list has problems:\n${problems.join("\n")}`);
}

async function main(): Promise<void> {
  checkData();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  console.log(`${PICTURES.length} pictures for the records the December 2026 reports add: report photographs, captures of the Centre's public tools, museum pictures from their repositories and one openly licensed photograph\n`);

  const tally: Tally = {};
  const ready: CheckedPicture[] = [];
  for (const picture of PICTURES) {
    const id = await assetByTagOrChecksum(db, pictureTag(picture), picture.sha256);
    if (id) {
      console.log(`  DONE      ${picture.file} → ${id}`);
      count(tally, "done");
      continue;
    }
    const read = await readPicture(PICTURES_DIR, picture);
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
        const id = await importPicture(checked, USER_AGENT);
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
