import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { isDeepStrictEqual } from "node:util";
import { sectionAnchor } from "../lib/sections/anchor";
import { parseSectionData } from "../lib/sections/schema";
import type { SectionType } from "../lib/enums";
import { reindexAll } from "../lib/search/index";
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-25-about-copy.ts (operator script)";
const PAGE_SLUG = "about";

const CENTRE = "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform";
const CENTRE_WITH_ARTICLE = "Centre of Excellence for a Unified AI-Enabled Craft Ecosystem Platform";
const OFFICE = "Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India";

type Outcome = "changed" | "done" | "conflict" | "missing";
type Data = Record<string, unknown>;

interface Section {
  id: string;
  type: string;
  position: number;
  label: string | null;
  data: JsonValue;
  isVisible: boolean;
}

interface Change {
  field: string;
  from: readonly unknown[];
  to: unknown;
}

interface Block {
  name: string;
  type: SectionType;
  find: (section: Section, data: Data) => boolean;
  changes: readonly Change[];
  anchor?: { from: null; to: string };
}

function show(value: unknown): string {
  return value === null || value === undefined ? "(empty)" : JSON.stringify(value);
}

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function written<Row>(what: string, row: Row | null): Row {
  if (row === null) throw new Error(`${what} is no longer there to update.`);
  return row;
}

function asObject(value: unknown): Data {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Data) : {};
}

function doc(...paragraphs: string[]): Data {
  return {
    type: "doc",
    content: paragraphs.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] }))
  };
}

function body(...paragraphs: string[]): unknown {
  const parsed = parseSectionData("RICH_TEXT", { body: doc(...paragraphs) });
  if (!parsed.ok) throw new Error(`A body this script writes does not parse: ${parsed.message}`);
  return parsed.data.body;
}

function heading(data: Data): string {
  return typeof data.heading === "string" ? data.heading.trim() : "";
}

function eyebrow(data: Data): string {
  return typeof data.eyebrow === "string" ? data.eyebrow.trim() : "";
}

const NO_BUTTON = { label: "", href: "" };

const HERO_BODY_BEFORE =
  "How does a practice that was never written down survive contact with the present? Everything here — the archive, the fieldwork, the teaching and the tools — is an attempt to answer that in a way somebody can use.";
const HERO_BODY_AFTER = "How does a practice that was never written down survive contact with the present?";

const OVERVIEW_HEADING_AFTER = "Research, design and traditional knowledge, in one place.";
const overviewBefore = (name: string) =>
  `The ${name} at IIT Kharagpur, supported by the ${OFFICE}, brings together research, technology, design and traditional knowledge to strengthen India's handicraft ecosystem through documentation, improved tools and processes, digital repositories, AI-enabled learning, design support and market-linked innovation under a unified AI-assisted Digital Portal. The Centre was initiated in March 2026.`;
const OVERVIEW_AFTER = [
  `Supported by the ${OFFICE}, the ${CENTRE} at IIT Kharagpur brings together research, technology, design and traditional knowledge to strengthen India's handicraft ecosystem.`,
  "Its work runs from documentation, improved tools and processes and digital repositories to AI-enabled learning, design support and market-linked innovation, joined in a unified AI-assisted Digital Portal. The Centre was initiated in March 2026."
];

const VISION =
  "To create an inclusive, future-ready handicraft ecosystem in which traditional knowledge, design, research, technology and stakeholders are connected through a unified AI-assisted Digital Portal, enabling preservation, innovation, stronger artisan capabilities and wider access to knowledge, opportunities and support.";
const MISSION =
  "To develop and integrate craft documentation, improved tools and processes, digital repositories, AI-enabled learning, design support, institutional knowledge and market linkages within a unified digital platform that strengthens artisans, sustains craft traditions and supports responsible, scalable innovation across India's handicraft sector.";

const dchBefore = (name: string) =>
  `The ${OFFICE}, promotes the growth, sustainability and competitiveness of India's handicraft sector. It has sponsored the ${name} at IIT Kharagpur to develop a unified, AI-enabled ecosystem integrating research, technology, design, knowledge, artisan support and market development.`;
const DCH_AFTER = `It promotes the growth, sustainability and competitiveness of India's handicraft sector, and has sponsored the ${CENTRE} at IIT Kharagpur to develop a unified, AI-enabled ecosystem integrating research, technology, design, knowledge, artisan support and market development.`;

const LEADERSHIP_BODY_BEFORE = [
  "The people responsible for the Centre's research, its archive and its teaching. The full directory lists everybody, including research assistants, students and visiting fellows.",
  "The people responsible for the Centre's research, its archive and its teaching. The full directory lists everybody, including researchers, students and visiting fellows."
];

const BLOCKS: readonly Block[] = [
  {
    name: "Page opening",
    type: "HERO",
    find: () => true,
    changes: [
      { field: "eyebrow", from: ["About"], to: "About the Centre" },
      { field: "headline", from: ["A centre built around a question"], to: "A centre built around a question." },
      { field: "body", from: [HERO_BODY_BEFORE], to: HERO_BODY_AFTER },
      { field: "primaryCta", from: [NO_BUTTON], to: { label: "Our research", href: "/research" } },
      { field: "secondaryCta", from: [NO_BUTTON], to: { label: "Write to the Centre", href: "/contact" } }
    ]
  },
  {
    name: "Overview",
    type: "RICH_TEXT",
    find: (_section, data) => ["Overview", OVERVIEW_HEADING_AFTER].includes(heading(data)),
    changes: [
      { field: "eyebrow", from: [""], to: "Overview" },
      { field: "heading", from: ["Overview"], to: OVERVIEW_HEADING_AFTER },
      {
        field: "body",
        from: [body(overviewBefore(CENTRE_WITH_ARTICLE)), body(overviewBefore(CENTRE))],
        to: body(...OVERVIEW_AFTER)
      }
    ]
  },
  {
    name: "Vision",
    type: "RICH_TEXT",
    find: (_section, data) => sectionAnchor(data) === "vision",
    changes: [
      { field: "eyebrow", from: [""], to: "Vision" },
      { field: "heading", from: ["Vision"], to: "" },
      { field: "body", from: [body(VISION)], to: body(VISION) }
    ]
  },
  {
    name: "Mission",
    type: "RICH_TEXT",
    find: (_section, data) => heading(data) === "Mission" || (heading(data) === "" && eyebrow(data) === "Mission"),
    changes: [
      { field: "eyebrow", from: [""], to: "Mission" },
      { field: "heading", from: ["Mission"], to: "" },
      { field: "body", from: [body(MISSION)], to: body(MISSION) }
    ]
  },
  {
    name: "About DCH",
    type: "RICH_TEXT",
    find: (_section, data) => heading(data) === "About DCH" || sectionAnchor(data) === "supported-by",
    anchor: { from: null, to: "supported-by" },
    changes: [
      { field: "eyebrow", from: [""], to: "Supported by" },
      { field: "heading", from: ["About DCH"], to: OFFICE },
      { field: "body", from: [body(dchBefore(CENTRE_WITH_ARTICLE)), body(dchBefore(CENTRE))], to: body(DCH_AFTER) }
    ]
  },
  {
    name: "Leadership",
    type: "PEOPLE_SHOWCASE",
    find: (_section, data) => sectionAnchor(data) === "leadership",
    changes: [
      { field: "eyebrow", from: [""], to: "Leadership" },
      { field: "heading", from: ["Leadership"], to: "The people responsible for the Centre" },
      { field: "body", from: LEADERSHIP_BODY_BEFORE, to: "" },
      { field: "ctaLabel", from: ["Everyone at the Centre"], to: "Everyone at the Centre" },
      { field: "ctaHref", from: ["/people"], to: "/people" }
    ]
  }
];

function describe(value: unknown): string {
  if (value && typeof value === "object" && (value as Data).type === "doc") {
    const paragraphs = ((value as Data).content as Data[] | undefined) ?? [];
    return paragraphs
      .map((paragraph) => ((paragraph.content as Data[] | undefined) ?? []).map((node) => String(node.text ?? "")).join(""))
      .map((text) => JSON.stringify(text))
      .join(" / ");
  }
  return show(value);
}

async function rewrite(block: Block): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const page = await tx.orm.public.Page.where({ slug: PAGE_SLUG, deletedAt: null })
      .select("id", "title")
      .include("sections", (sections) => sections.where({ type: block.type }).orderBy((section) => section.position.asc()))
      .first();
    if (!page) {
      console.log(`  MISSING   page ${PAGE_SLUG}`);
      return "missing";
    }

    const matches = (page.sections as Section[]).filter((section) => block.find(section, asObject(section.data)));
    const [section] = matches;
    if (matches.length !== 1 || section === undefined) {
      console.log(`  MISSING   ${block.name}: expected one ${block.type} block, found ${matches.length}`);
      return "missing";
    }

    const raw = asObject(section.data);
    const parsed = parseSectionData(block.type, raw);
    if (!parsed.ok) {
      console.log(`  SKIPPED   ${block.name} (${section.id}): its payload does not parse (${parsed.message}); left alone`);
      return "conflict";
    }
    const current = parsed.data as Data;

    const next: Data = { ...raw };
    const lines: string[] = [];
    for (const change of block.changes) {
      const stored = current[change.field];
      if (isDeepStrictEqual(stored, change.to)) continue;
      if (!change.from.some((value) => isDeepStrictEqual(stored, value))) {
        console.log(`  SKIPPED   ${block.name} (${section.id}): ${change.field} holds ${describe(stored)}, edited since; left alone`);
        return "conflict";
      }
      next[change.field] = change.to;
      lines.push(`      ${change.field}: ${describe(stored)}\n   -> ${describe(change.to)}`);
    }
    if (block.anchor) {
      const anchor = sectionAnchor(raw);
      if (anchor !== block.anchor.to) {
        if (anchor !== block.anchor.from) {
          console.log(`  SKIPPED   ${block.name} (${section.id}): anchor is ${show(anchor)}, edited since; left alone`);
          return "conflict";
        }
        next.anchor = block.anchor.to;
        lines.push(`      anchor: ${show(anchor)} -> ${show(block.anchor.to)}`);
      }
    }
    if (lines.length === 0) return "done";

    const check = parseSectionData(block.type, next);
    if (!check.ok) throw new Error(`${block.name}: the new payload does not parse: ${check.message}`);

    console.log(`  ${APPLY ? "CHANGED" : "WOULD SET"} ${block.name} (${section.id}):`);
    for (const line of lines) console.log(line);
    if (!APPLY) return "changed";

    const after = written(
      `${block.name} ${section.id}`,
      await tx.orm.public.PageSection.where({ id: section.id }).updateFirst({ data: next as JsonValue })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "PageSection",
      entityId: section.id,
      entityLabel: `${page.title} — ${section.label ?? block.name}`,
      before: snapshot(section),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Record<string, number> = {};
  for (const block of BLOCKS) {
    const outcome = await rewrite(block);
    tally[outcome] = (tally[outcome] ?? 0) + 1;
  }
  console.log(`\nrecords: ${JSON.stringify(tally)}`);

  const audited = await db.orm.public.AuditLog.where({ userAgent: USER_AGENT }).aggregate((rows) => ({ n: rows.count() }));
  console.log(`audit entries written by this script so far: ${audited.n}`);

  if (APPLY && (tally.changed ?? 0) > 0) {
    const result = await reindexAll();
    console.log(`search index rebuilt: ${result.indexed} documents ${JSON.stringify(result.byType)}`);
  }
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
