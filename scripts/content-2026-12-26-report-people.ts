import { createScriptDatabase } from "./db";
import type { AuditContext } from "../lib/audit";
import { writeAudit } from "../lib/audit";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { reindexAll } from "../lib/search/index";
import { MAX_AREA_MEMBERS, replaceAreaMembers } from "../lib/research-members";
import { count, type Outcome, type Tally } from "./report-content-2026-12";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-report-people.ts (operator script)";
const CONTEXT: AuditContext = { actor: null, userAgent: USER_AGENT };

const AREAS = ["toolkit-research-assessment-and-augmentation", "craft-process-and-traditional-knowledge-documentation"] as const;
const NEWCOMERS = ["bikramjit-das", "subham-mondal", "nandini-talukder"] as const;

const MOVE = {
  person: "ankit-kumar",
  role: "Immersive Episteme",
  from: "digital-learning-platform",
  to: "immersive-episteme"
} as const;

interface PersonRow {
  id: string;
  slug: string;
  name: string;
  status: string;
  isVisible: boolean;
  photoId: string | null;
  deletedAt: Date | null;
}

function unlinkable(person: PersonRow): string | null {
  if (person.deletedAt !== null) return "deleted";
  if (person.status !== "PUBLISHED") return `not published (${person.status})`;
  if (!person.isVisible) return "hidden from the site";
  if (person.photoId === null) return "no photograph";
  return null;
}

async function loadPeople(): Promise<Map<string, PersonRow> | null> {
  const wanted = [...NEWCOMERS, MOVE.person];
  const rows = (await db.orm.public.Person.where((person) => person.slug.in(wanted))
    .select("id", "slug", "name", "status", "isVisible", "photoId", "deletedAt")
    .all()) as PersonRow[];
  const people = new Map(rows.map((row) => [row.slug, row]));
  let ok = true;
  for (const slug of wanted) {
    const person = people.get(slug);
    const reason = person ? unlinkable(person) : "no such person";
    if (reason) {
      console.log(`  MISSING   person ${slug}: ${reason}`);
      ok = false;
    }
  }
  return ok ? people : null;
}

async function addToArea(slug: string, people: ReadonlyMap<string, PersonRow>): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const area = await tx.orm.public.ResearchArea.where({ slug, deletedAt: null, status: "PUBLISHED" }).select("id", "title").first();
    if (!area) {
      console.log(`  MISSING   research area ${slug}: not live`);
      return "missing";
    }
    const before = await tx.orm.public.ResearchAreaMember.where({ researchAreaId: area.id })
      .orderBy([(member) => member.position.asc(), (member) => member.personId.asc()])
      .select("personId", "role")
      .all();
    const present = new Set(before.map((row) => row.personId));
    const added = NEWCOMERS.map((person) => people.get(person)!).filter((person) => !present.has(person.id));
    if (added.length === 0) {
      console.log(`  DONE      ${area.title}: ${NEWCOMERS.length} people already on it`);
      return "done";
    }
    const next = [...before.map((row) => ({ personId: row.personId, role: row.role })), ...added.map((person) => ({ personId: person.id, role: null }))];
    if (next.length > MAX_AREA_MEMBERS) {
      console.log(`  SKIPPED   ${area.title}: ${next.length} people would pass the studio's limit of ${MAX_AREA_MEMBERS}; left alone`);
      return "conflict";
    }
    console.log(
      `  ${APPLY ? "ADDED" : "WOULD ADD"} to ${area.title} (${added.length}), after the ${before.length} already on it and with no role, as every member of an area list has: ${added.map((person) => person.name).join(", ")}`
    );
    if (!APPLY) return "changed";
    await replaceAreaMembers(tx, CONTEXT, area, next);
    return "changed";
  });
}

async function moveCredit(people: ReadonlyMap<string, PersonRow>): Promise<Outcome> {
  const person = people.get(MOVE.person)!;
  return db.transaction(async (tx) => {
    const from = await tx.orm.public.Project.where({ slug: MOVE.from, deletedAt: null }).select("id", "title").first();
    if (!from) {
      console.log(`  MISSING   project ${MOVE.from}`);
      return "missing";
    }
    const rows = await tx.orm.public.ProjectMember.where({ projectId: from.id })
      .orderBy([(member) => member.position.asc(), (member) => member.personId.asc()])
      .select("personId", "role", "position")
      .all();
    const credit = rows.find((row) => row.personId === person.id);
    if (!credit) {
      console.log(`  DONE      ${person.name} is no longer on ${from.title}`);
      return "done";
    }
    if (credit.role !== MOVE.role) {
      console.log(`  SKIPPED   ${person.name} on ${from.title}: the role reads ${JSON.stringify(credit.role)}, not "${MOVE.role}"; left alone`);
      return "conflict";
    }
    const to = await tx.orm.public.Project.where({ slug: MOVE.to, deletedAt: null, status: "PUBLISHED" }).select("id", "title").first();
    const carried = to ? await tx.orm.public.ProjectMember.where({ projectId: to.id, personId: person.id }).select("role").first() : null;
    if (!to || carried?.role !== MOVE.role) {
      console.log(
        `  WAITS     ${person.name}'s "${MOVE.role}" credit stays on ${from.title} until /projects/${MOVE.to} is published with ${person.name} on it as "${MOVE.role}" (step 19)`
      );
      return "waits";
    }
    const next = rows.filter((row) => row.personId !== person.id).map((row, position) => ({ personId: row.personId, role: row.role, position }));
    console.log(
      `  ${APPLY ? "MOVED" : "WOULD MOVE"} ${person.name}'s "${MOVE.role}" credit: off ${from.title}, which keeps ${next.length} people, now that ${to.title} carries it`
    );
    if (!APPLY) return "changed";
    await tx.orm.public.ProjectMember.where({ projectId: from.id }).deleteAndCount();
    await tx.orm.public.ProjectMember.createAndCount(next.map((row) => ({ projectId: from.id, ...row })));
    await writeAudit(tx, CONTEXT, {
      action: "UPDATE",
      entityType: "Project",
      entityId: from.id,
      entityLabel: `Team of ${from.title}`,
      before: { members: rows.map((row) => ({ personId: row.personId, role: row.role, position: row.position })) },
      after: { members: next }
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  console.log(`${NEWCOMERS.length} people onto ${AREAS.length} research areas, and one Immersive Episteme credit moved to its own project\n`);
  const tally: Tally = {};
  const people = await loadPeople();
  if (!people) {
    console.log("\nNothing was written: a person this needs is not on the site.");
    count(tally, "missing");
  } else {
    console.log("1. Research areas");
    for (const area of AREAS) count(tally, await addToArea(area, people));
    console.log("\n2. Project teams");
    count(tally, await moveCredit(people));
  }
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
