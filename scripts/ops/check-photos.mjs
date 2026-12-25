import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Checks the photographs handed over for a release against the sha256 lists its content scripts
 * carry, before those scripts run on production (docs/OPERATIONS.md §12). It reads the lists from
 * the scripts as committed at the given commit, hashes every file it names in the two folders, and
 * writes nothing.
 *
 *   node scripts/ops/check-photos.mjs . <release SHA> <site photos folder> <report photos folder>
 *
 * The site folder is the one `content-2026-12-24-workshops-and-copy.ts --pictures` reads, which also
 * holds the workshop covers of the research network and the craft pages' pictures; the report folder
 * is the one `content-2026-12-25-research-network.ts --pictures` reads. Each list prints how many of
 * its files match and names every file that is missing or differs. It exits 1 on any problem, and also
 * when a list comes back empty, since that means its format changed and the check no longer covers it.
 */

const [, , repo, ref, siteFolder, reportFolder] = process.argv;
if (!repo || !ref || !siteFolder || !reportFolder) {
  console.error("usage: node scripts/ops/check-photos.mjs <repository> <commit> <site photos folder> <report photos folder>");
  process.exit(2);
}

const source = (file) => execFileSync("git", ["-C", repo, "show", `${ref}:${file}`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const sha = execFileSync("git", ["-C", repo, "rev-parse", ref], { encoding: "utf8" }).trim();

const lists = [];
const flat = /\{ file: "([^"]+)", sha256: "([0-9a-f]{64})", bytes: (\d+),/g;
const workshops = source("scripts/content-2026-12-24-workshops-and-copy.ts");
lists.push({ name: "workshops script", folder: siteFolder, entries: [...workshops.matchAll(flat)].map(([, file, sha256, bytes]) => ({ file, sha256, bytes: Number(bytes) })) });
const network = source("scripts/content-2026-12-25-research-network.ts");
lists.push({ name: "research network script, report photographs", folder: reportFolder, entries: [...network.matchAll(flat)].map(([, file, sha256, bytes]) => ({ file, sha256, bytes: Number(bytes) })) });
const library = /file: "([^"]+)",\s*\n\s*sha256: "([0-9a-f]{64})",\s*\n\s*source:/g;
lists.push({ name: "research network script, workshop covers", folder: siteFolder, entries: [...network.matchAll(library)].map(([, file, sha256]) => ({ file, sha256, bytes: null })) });
const crafts = source("scripts/craft-pages.ts");
const craftPicture = /"file": "([^"]+)",\s*\n\s*"sha256": "([0-9a-f]{64})"/g;
const seen = new Set();
const craftEntries = [];
for (const [, file, sha256] of crafts.matchAll(craftPicture)) {
  if (seen.has(`${file} ${sha256}`)) continue;
  seen.add(`${file} ${sha256}`);
  craftEntries.push({ file, sha256, bytes: null });
}
lists.push({ name: "craft pages (scripts/craft-pages.ts)", folder: siteFolder, entries: craftEntries });

console.log(`Checking the photographs against the lists committed at ${sha}. Nothing is written.\n`);
let bad = 0;
for (const list of lists) {
  if (list.entries.length === 0) {
    console.log(`✘ ${list.name}: no entries found; the list's format has changed, so this check does not cover it`);
    bad++;
    continue;
  }
  let ok = 0;
  const problems = [];
  for (const entry of list.entries) {
    const file = path.join(list.folder, entry.file);
    if (!existsSync(file) || !statSync(file).isFile()) {
      problems.push(`  MISSING   ${entry.file}: not in ${list.folder}`);
      continue;
    }
    const bytes = readFileSync(file);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== entry.sha256) problems.push(`  MISMATCH  ${entry.file}: sha256 ${sha256.slice(0, 12)}…, the list says ${entry.sha256.slice(0, 12)}…`);
    else if (entry.bytes !== null && bytes.byteLength !== entry.bytes) problems.push(`  MISMATCH  ${entry.file}: ${bytes.byteLength} bytes, the list says ${entry.bytes}`);
    else ok++;
  }
  console.log(`${problems.length === 0 ? "✓" : "✘"} ${list.name}: ${ok} of ${list.entries.length} match, in ${list.folder}`);
  for (const line of problems) console.log(line);
  bad += problems.length;
}
console.log(bad === 0 ? "\nEvery photograph matches." : `\n${bad} problem(s): fix them before running the content scripts on production.`);
process.exitCode = bad === 0 ? 0 : 1;
