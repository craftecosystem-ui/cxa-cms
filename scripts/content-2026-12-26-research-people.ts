import { createScriptDatabase } from "./db";
import type { AuditContext } from "../lib/audit";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { MAX_AREA_MEMBERS, replaceAreaMembers } from "../lib/research-members";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-research-people.ts (operator script)";
const CONTEXT: AuditContext = { actor: null, userAgent: USER_AGENT };

type Outcome = "changed" | "done" | "conflict" | "missing";
type AreaKey = "documentation" | "science" | "toolkits";

const AREAS: Record<AreaKey, string> = {
  documentation: "craft-process-and-traditional-knowledge-documentation",
  science: "science-and-technology-behind-craft",
  toolkits: "toolkit-research-assessment-and-augmentation"
};

const FACULTY = [
  "priyadarshi-patnaik",
  "dr-manoj-kumar-mondal",
  "prof-sudip-misra",
  "prof-jenia-mukherjee",
  "prof-sourangshu-bhattacharya",
  "dr-bhaskar-bhowmick",
  "prof-ram-babu-roy",
  "titas-bhattacharjee-rudra",
  "dr-arjun-mukherjee",
  "prof-mamoni-banerjee",
  "jibesh-patra",
  "prof-jitendra-mahakud",
  "prof-anandaroop-bhattacharya"
] as const;
const ANKIT = "ankit-kumar";
const DEEPIKA = "n-c-deepika";
const DEEPIKA_AREA: AreaKey = "science";

const WANTED: Record<AreaKey, readonly string[]> = {
  documentation: [...FACULTY, ANKIT],
  science: [...FACULTY, ANKIT, DEEPIKA],
  toolkits: [...FACULTY, ANKIT]
};

interface PersonRow {
  id: string;
  slug: string;
  name: string;
  kind: string;
  status: string;
  isVisible: boolean;
  deletedAt: Date | null;
}

interface MemberRow {
  personId: string;
  role: string | null;
}

async function loadPeople(): Promise<Map<string, PersonRow>> {
  const wanted = [...new Set(Object.values(WANTED).flat())];
  const rows = (await db.orm.public.Person.where((person) => person.slug.in(wanted))
    .select("id", "slug", "name", "kind", "status", "isVisible", "deletedAt")
    .all()) as PersonRow[];
  const people = new Map(rows.map((row) => [row.slug, row]));
  const unknown = wanted.filter((slug) => !people.has(slug));
  if (unknown.length > 0) {
    throw new Error(`No person with the slug ${unknown.join(", ")}: the plan names someone the database does not hold. Nothing was written.`);
  }
  const notFaculty = FACULTY.filter((slug) => people.get(slug)!.kind !== "FACULTY");
  if (notFaculty.length > 0) {
    throw new Error(
      `${notFaculty.map((slug) => `${slug} is ${people.get(slug)!.kind}`).join(", ")}, not FACULTY: the plan's faculty list no longer matches the people page. Nothing was written.`
    );
  }
  return people;
}

async function unlistedFaculty(): Promise<number> {
  const rows = await db.orm.public.Person.where({ kind: "FACULTY", deletedAt: null, status: "PUBLISHED", isVisible: true })
    .select("slug", "name")
    .all();
  const listed = new Set<string>(FACULTY);
  const unlisted = rows.filter((row) => !listed.has(row.slug));
  for (const row of unlisted) {
    console.log(`  SKIPPED   faculty ${row.name} (${row.slug}) is not in this script's list, so is on no area; add them to each area's list in the studio`);
  }
  return unlisted.length;
}

function sameList(a: readonly MemberRow[], b: readonly MemberRow[]): boolean {
  return a.length === b.length && a.every((row, index) => row.personId === b[index]!.personId && row.role === b[index]!.role);
}

async function joinArea(
  key: AreaKey,
  area: { id: string; title: string },
  people: Map<string, PersonRow>,
  links: { add: number; remove: number }
): Promise<Outcome> {
  const slugOf = new Map([...people.values()].map((person) => [person.id, person.slug]));
  const nameOf = (id: string) => [...people.values()].find((person) => person.id === id)?.name ?? id;
  return db.transaction(async (tx) => {
    const before = (await tx.orm.public.ResearchAreaMember.where({ researchAreaId: area.id })
      .orderBy([(member) => member.position.asc(), (member) => member.personId.asc()])
      .select("personId", "role")
      .all()) as MemberRow[];

    const deepika = people.get(DEEPIKA)!;
    const kept = before.filter((row) => key === DEEPIKA_AREA || row.personId !== deepika.id);
    const removed = before.filter((row) => !kept.includes(row));
    const present = new Set(kept.map((row) => row.personId));
    const added: MemberRow[] = [];
    for (const slug of WANTED[key]) {
      const person = people.get(slug)!;
      if (person.deletedAt !== null || present.has(person.id)) continue;
      present.add(person.id);
      added.push({ personId: person.id, role: null });
    }
    const next = [...kept, ...added];

    if (sameList(before, next)) {
      console.log(`  DONE      ${area.title}: all ${WANTED[key].length} people already on it`);
      return "done";
    }
    if (next.length > MAX_AREA_MEMBERS) {
      console.log(`  SKIPPED   ${area.title}: ${next.length} people would pass the studio's limit of ${MAX_AREA_MEMBERS}; left alone`);
      return "conflict";
    }

    const verb = APPLY ? "ADDED" : "WOULD ADD";
    if (added.length > 0) console.log(`  ${verb} to ${area.title} (${added.length}): ${added.map((row) => nameOf(row.personId)).join(", ")}`);
    if (removed.length > 0) {
      console.log(
        `  ${APPLY ? "TOOK OFF" : "WOULD TAKE OFF"} ${area.title} (${removed.length}): ${removed.map((row) => `${nameOf(row.personId)} (${slugOf.get(row.personId) ?? row.personId}), who belongs on ${AREAS[DEEPIKA_AREA]} only`).join(", ")}`
      );
    }
    links.add += added.length;
    links.remove += removed.length;
    if (!APPLY) return "changed";

    await replaceAreaMembers(tx, CONTEXT, area, next);
    return "changed";
  });
}

async function deepikaElsewhere(person: PersonRow, home: string): Promise<number> {
  const rows = await db.orm.public.ProjectMember.where({ personId: person.id })
    .where((member) => member.project.some({ deletedAt: null }))
    .select("projectId")
    .include("project", (project) => project.select("slug", "researchAreaId"))
    .all();
  let elsewhere = 0;
  for (const row of rows) {
    const project = row.project;
    if (!project || project.researchAreaId === home) continue;
    elsewhere += 1;
    console.log(`  SKIPPED   ${person.name} on the project ${project.slug}, which sits in another area: a project's team is left as it is; take them off it in the studio if they have left it`);
  }
  return elsewhere;
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Record<string, number> = {};
  const record = (outcome: Outcome, count = 1) => {
    tally[outcome] = (tally[outcome] ?? 0) + count;
  };

  const people = await loadPeople();
  const areas = new Map<AreaKey, { id: string; title: string }>();
  for (const [key, slug] of Object.entries(AREAS) as [AreaKey, string][]) {
    const area = await db.orm.public.ResearchArea.where({ slug, deletedAt: null, status: "PUBLISHED" }).select("id", "title").first();
    if (!area) throw new Error(`The research area ${slug} is not live. Nothing was written.`);
    areas.set(key, area);
  }

  console.log("\n0. The people it places");
  console.log(`  faculty (${FACULTY.length}): ${FACULTY.map((slug) => `${people.get(slug)!.name} (${slug})`).join(", ")}`);
  console.log(`  on all three areas: ${people.get(ANKIT)!.name} (${ANKIT})`);
  console.log(`  on ${areas.get(DEEPIKA_AREA)!.title} only: ${people.get(DEEPIKA)!.name} (${DEEPIKA})`);
  for (const person of people.values()) {
    if (person.deletedAt !== null) {
      console.log(`  NOT LINKED ${person.slug}: in the recycle bin`);
      record("missing");
    } else if (person.status !== "PUBLISHED" || !person.isVisible) {
      console.log(`  NOT SHOWN ${person.slug}: ${person.status !== "PUBLISHED" ? `not published (${person.status})` : "hidden from the site"}; linked, and shown once their profile is`);
    }
  }
  const unlisted = await unlistedFaculty();
  if (unlisted > 0) record("conflict", unlisted);

  console.log("\n1. The people on each research area");
  const links = { add: 0, remove: 0 };
  for (const key of Object.keys(AREAS) as AreaKey[]) record(await joinArea(key, areas.get(key)!, people, links));

  console.log(`\n2. ${people.get(DEEPIKA)!.name}'s projects`);
  const elsewhere = await deepikaElsewhere(people.get(DEEPIKA)!, areas.get(DEEPIKA_AREA)!.id);
  if (elsewhere === 0) console.log(`  DONE      on no project outside ${areas.get(DEEPIKA_AREA)!.title}`);
  else record("conflict", elsewhere);

  console.log(`\nrecords: ${JSON.stringify(tally)}`);
  console.log(`links: ${JSON.stringify(links)}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
