import { createScriptDatabase } from "./db";
import { reindexAll } from "../lib/search/index";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { assetByTagOrChecksum, count, pictureTag, snapshot, written, type Outcome, type Tally } from "./report-content-2026-12";
import { COVERS, anyPicture, type CoverPlan } from "./content-2026-12-27";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-covers.ts (operator script)";

function checkData(): void {
  const problems: string[] = [];
  const slugs = new Set<string>();
  for (const plan of COVERS) {
    if (slugs.has(plan.slug)) problems.push(`${plan.slug}: listed twice`);
    slugs.add(plan.slug);
    if (!/^[0-9a-f]{64}$/.test(plan.from.sha256)) problems.push(`${plan.slug}: the cover it replaces has no sha256`);
    try {
      anyPicture(plan.to);
    } catch {
      problems.push(`${plan.slug}: ${plan.to} is in neither picture list`);
    }
  }
  if (problems.length > 0) throw new Error(`The cover list has problems:\n${problems.join("\n")}`);
}

async function replaceCover(plan: CoverPlan): Promise<Outcome> {
  const picture = anyPicture(plan.to);
  return db.transaction(async (tx) => {
    const project = await tx.orm.public.Project.where({ slug: plan.slug }).first();
    if (!project || project.deletedAt !== null || project.status !== "PUBLISHED") {
      console.log(`  MISSING   project ${plan.slug}: ${project ? `not live (${project.status}${project.deletedAt ? ", deleted" : ""})` : "no project has this address"}`);
      return "missing";
    }
    const target = await assetByTagOrChecksum(tx, pictureTag(picture), picture.sha256);
    if (target && project.coverId === target) return "done";
    const current = project.coverId
      ? await tx.orm.public.MediaAsset.where({ id: project.coverId }).select("id", "fileName", "checksum").first()
      : null;
    if (!current || current.checksum !== plan.from.sha256) {
      console.log(`  SKIPPED   project ${plan.slug}: its cover is ${current ? current.fileName : "(none)"}, not ${plan.from.file}; changed since, left alone`);
      return "conflict";
    }
    if (project.coverScreens !== null) {
      console.log(`  SKIPPED   project ${plan.slug}: its cover has been framed screen by screen; left alone`);
      return "conflict";
    }
    if (!target) {
      console.log(`  WAITS     project ${plan.slug}: ${plan.to} is not in the media library yet (step 25 imports it); its cover stays ${plan.from.file}`);
      return "waits";
    }

    console.log(`  ${APPLY ? "SET      " : "WOULD SET"} project /projects/${plan.slug} "${project.title}": ${plan.why}`);
    console.log(`      cover: ${plan.from.file}\n   -> ${picture.file}: ${picture.caption} (${picture.credit})`);
    if (!APPLY) return "changed";

    const after = written(`Project ${project.id}`, await tx.orm.public.Project.where({ id: project.id }).updateFirst({ coverId: target }));
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "Project",
      entityId: project.id,
      entityLabel: project.title,
      before: snapshot(project),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  checkData();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  console.log(`${COVERS.length} project covers replaced by a picture of the work itself; the pictures they replace stay in the media library\n`);

  const tally: Tally = {};
  for (const plan of COVERS) count(tally, await replaceCover(plan));

  const audited = await db.orm.public.AuditLog.where({ userAgent: USER_AGENT }).aggregate((rows) => ({ n: rows.count() }));
  console.log(`\naudit entries written by this script so far: ${audited.n}`);
  console.log(`records: ${JSON.stringify(tally)}`);
  if (APPLY && (tally.changed ?? 0) > 0) {
    const result = await reindexAll();
    console.log(`search index rebuilt: ${result.indexed} documents ${JSON.stringify(result.byType)}`);
  }
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0 || (APPLY && (tally.waits ?? 0) > 0)) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
