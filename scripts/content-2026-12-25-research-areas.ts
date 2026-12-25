import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { isDeepStrictEqual } from "node:util";
import { AT_A_GLANCE_HEADING, readAreaBody, type AtAGlance } from "../lib/research/at-a-glance";
import { parseRichText, richTextToPlainText, type RichTextNode } from "../lib/richtext";
import { reindexAll } from "../lib/search/index";
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-25-research-areas.ts (operator script)";

type Outcome = "changed" | "done" | "conflict" | "missing";

interface Summary {
  from: readonly string[];
  to: string;
}

type Body =
  | { kind: "append"; glance: AtAGlance }
  | { kind: "replace"; from: readonly (readonly string[])[]; paragraphs: readonly Paragraph[]; glance: AtAGlance };

type Paragraph = string | { heading: string };

interface Area {
  slug: string;
  summary: Summary;
  body: Body;
}

const CRAFT_SUMMARY =
  "The Centre documents diverse Indian craft traditions through interviews, demonstrations, field observations, and multimedia records. It focuses on both visible techniques and artisans’ tacit knowledge, including material selection, tool control, quality assessment, and process timing, covering the complete craft journe";
const SCIENCE_SUMMARY =
  "The “Science Behind Craft” research connects traditional artisan knowledge with science and technology. It examines materials, tools, processes, and their properties through experiments to validate traditional practices and develop safe, affordable improvements while preserving craft skills and knowledge.";
const TOOLKIT_SUMMARY =
  "The Centre studies artisan tools, equipment, and workspaces in relation to materials, techniques, ergonomics, safety, and product quality. It documents existing tools and challenges while exploring improved, low-cost prototypes and appropriate technologies to enhance efficiency, productivity, and safety without comprom";

const SCIENCE_BODY = [
  "The “Science Behind Craft” research investigates the scientific knowledge embedded in traditional craft practices. It connects artisan experience with material science, chemistry, physics, engineering, ergonomics, environmental studies and design.",
  "The research examines why artisans select particular materials, how materials are prepared, what physical and chemical changes occur during production, and how tools interact with wood, bamboo, cane, clay, metal, fabric and dyes. It also studies properties such as moisture, grain, hardness, flexibility, porosity, adhesion, colour fixation, surface roughness, heat transfer and durability.",
  "The studies do not assume that traditional practices are automatically scientific or effective. Instead, artisan claims are carefully documented and converted into research questions that can be tested through experiments. The findings can help explain traditional practices, identify evidence gaps and suggest safe and affordable improvements.",
  "Detailed work has been undertaken on wood-carving traditions, Udayagiri Wooden Cutlery and Dabu hand block printing. Future reports will gradually extend this framework to other craft and material groups"
] as const;

const AREAS: readonly Area[] = [
  {
    slug: "craft-process-and-traditional-knowledge-documentation",
    summary: {
      from: [CRAFT_SUMMARY, `${CRAFT_SUMMARY}y.`],
      to: "Interviews, demonstrations, field observation and recordings of the whole craft journey, including what artisans know but may not write down."
    },
    body: {
      kind: "append",
      glance: {
        note: "Fourteen traditions documented or taken up for study, from Khatamband to Bikna Dokra.",
        facts: [
          {
            label: "Methods",
            value: "Artisan interviews, live demonstrations, field observation, questionnaires, photographs, audio recordings, videos"
          },
          {
            label: "The craft journey",
            value: "Raw-material selection and preparation, production, finishing, quality assessment, marketing"
          },
          {
            label: "Tacit knowledge",
            value: "Material quality, moisture, texture, colour, sound, pressure, temperature, tool control, timing"
          },
          {
            label: "Traditions",
            value:
              "Khatamband · Kallakurichi Wood Carving · Udayagiri Wooden Cutlery · Delhi Wood Carving · Odisha Wood Carving · Tripura Bamboo Root Carving · Bamboo and Ringal Craft · Bareilly Cane Craft · Bagru and Sanganeri printing · Dabu printing · Kalamkari hand block printing · Kutch Ajrakh · Panchmura Terracotta · Bikna Dokra"
          }
        ]
      }
    }
  },
  {
    slug: "science-and-technology-behind-craft",
    summary: {
      from: [SCIENCE_SUMMARY],
      to: "Artisan claims turned into research questions and tested, to explain old practice and find safe, affordable improvements."
    },
    body: {
      kind: "replace",
      from: [SCIENCE_BODY, [...SCIENCE_BODY.slice(0, 3), `${SCIENCE_BODY[3]}.`]],
      paragraphs: [
        "The research connects artisan experience with material science, chemistry, physics, engineering, ergonomics, environmental studies and design.",
        "It asks why artisans choose particular materials, how those materials are prepared, what changes during production, and how tools meet wood, bamboo, cane, clay, metal, fabric and dyes.",
        "Nothing is assumed to be scientific or effective because it is traditional. Each artisan claim is recorded and turned into a question that an experiment can test.",
        "The findings can help explain traditional practice, show where evidence is missing, and point to safe, affordable improvements.",
        { heading: "Where the work stands" },
        "Detailed work has been done on wood carving, Udayagiri wooden cutlery and Dabu hand block printing. Later reports will extend the same framework to other crafts and materials."
      ],
      glance: {
        note: "Detailed studies of wood carving, Udayagiri wooden cutlery and Dabu printing.",
        facts: [
          {
            label: "Disciplines",
            value: "Material science, chemistry, physics, engineering, ergonomics, environmental studies, design"
          },
          { label: "Materials", value: "Wood, bamboo, cane, clay, metal, fabric and dyes" },
          {
            label: "Properties",
            value:
              "Moisture, grain, hardness, flexibility, porosity, adhesion, colour fixation, surface roughness, heat transfer, durability"
          },
          { label: "Detailed studies", value: "Wood carving · Udayagiri wooden cutlery · Dabu hand block printing" }
        ]
      }
    }
  },
  {
    slug: "toolkit-research-assessment-and-augmentation",
    summary: {
      from: [TOOLKIT_SUMMARY, `${TOOLKIT_SUMMARY.slice(0, TOOLKIT_SUMMARY.lastIndexOf(" without comprom"))}.`],
      to: "Tools, workspaces and the artisan’s body, studied together, with low-cost prototypes proposed for testing with artisans."
    },
    body: {
      kind: "append",
      glance: {
        note: "Tools recorded by local name, material, form, use and cost.",
        facts: [
          {
            label: "Recorded for each tool",
            value: "Local name, material, form, dimensions, function, method of use, maintenance, replacement cost"
          },
          {
            label: "Studied in relation to",
            value: "The material, the production stage, the artisan’s body, the working environment, product quality"
          },
          {
            label: "Difficulties observed",
            value: "Physical effort, unsafe handling, poor tool balance, lack of precision, limited access to specialised equipment"
          },
          {
            label: "Improvements explored",
            value: "Tool design, ergonomics, safety, efficiency, low-cost prototypes for testing with artisans"
          }
        ]
      }
    }
  }
];

function fingerprint(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function written<Row>(what: string, row: Row | null): Row {
  if (row === null) throw new Error(`${what} is no longer there to update.`);
  return row;
}

function show(value: string | null): string {
  return value === null ? "(empty)" : JSON.stringify(value);
}

function paragraph(text: string): RichTextNode {
  return { type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text }] };
}

function heading(text: string): RichTextNode {
  return { type: "heading", attrs: { textAlign: null, level: 2 }, content: [{ type: "text", text }] };
}

function glanceNodes(glance: AtAGlance): RichTextNode[] {
  return [
    heading(AT_A_GLANCE_HEADING),
    ...(glance.note ? [paragraph(glance.note)] : []),
    ...glance.facts.map((fact) => paragraph(`${fact.label}: ${fact.value}`))
  ];
}

function checked(area: Area, nodes: RichTextNode[]): JsonValue {
  const doc = { type: "doc", content: nodes };
  const parsed = parseRichText(doc);
  const read = readAreaBody(parsed);
  if (!parsed || !isDeepStrictEqual(read.glance, area.body.glance)) {
    throw new Error(`${area.slug}: the description this script writes would not draw its At a glance card.`);
  }
  return doc as unknown as JsonValue;
}

type BodyPlan = { outcome: "done" } | { outcome: "conflict"; why: string } | { outcome: "change"; next: JsonValue; note: string };

function planBody(area: Area, stored: JsonValue | null): BodyPlan {
  const doc = parseRichText(stored);
  const read = readAreaBody(stored);
  const hasHeading = doc?.content.some(
    (node) => node.type === "heading" && richTextToPlainText(node).trim().toLowerCase() === AT_A_GLANCE_HEADING.toLowerCase()
  );

  if (read.glance) {
    if (area.body.kind === "append") return { outcome: "done" };
    const target = fingerprint(
      area.body.paragraphs.map((entry) => (typeof entry === "string" ? entry : entry.heading)).join(" ")
    );
    return read.body && fingerprint(richTextToPlainText(read.body)) === target
      ? { outcome: "done" }
      : { outcome: "conflict", why: "it has an At a glance section and other text than this script writes" };
  }
  if (hasHeading) return { outcome: "conflict", why: "it has an At a glance heading whose lines are not in the Label: value form" };
  if (!doc) return { outcome: "conflict", why: "it has no description to add to" };

  if (area.body.kind === "append") {
    return {
      outcome: "change",
      next: checked(area, [...doc.content, ...glanceNodes(area.body.glance)]),
      note: `adds the At a glance section (${area.body.glance.facts.length} lines)`
    };
  }

  const current = fingerprint(richTextToPlainText(doc));
  if (!area.body.from.some((paragraphs) => fingerprint(paragraphs.join(" ")) === current)) {
    return { outcome: "conflict", why: "its text is not the one this script was written against" };
  }
  const nodes = area.body.paragraphs.map((entry) => (typeof entry === "string" ? paragraph(entry) : heading(entry.heading)));
  return {
    outcome: "change",
    next: checked(area, [...nodes, ...glanceNodes(area.body.glance)]),
    note: `rewrites the text as the board sets it (${area.body.paragraphs.length} blocks) and adds the At a glance section (${area.body.glance.facts.length} lines)`
  };
}

async function rewrite(area: Area): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.ResearchArea.where({ slug: area.slug, deletedAt: null }).first();
    if (!row) {
      console.log(`  MISSING   ${area.slug}: no research area has this address`);
      return "missing";
    }

    const data: { summary?: string; body?: JsonValue } = {};
    const lines: string[] = [];

    const summary = row.summary?.trim() ?? null;
    if (summary === null || fingerprint(summary) !== fingerprint(area.summary.to)) {
      if (summary === null || !area.summary.from.some((text) => fingerprint(text) === fingerprint(summary))) {
        console.log(`  SKIPPED   ${area.slug}: summary is ${show(summary)}, edited since; left alone`);
        return "conflict";
      }
      data.summary = area.summary.to;
      lines.push(`      summary: ${show(summary)}\n   -> ${show(area.summary.to)}`);
    }

    const body = planBody(area, row.body);
    if (body.outcome === "conflict") {
      console.log(`  SKIPPED   ${area.slug}: the description was edited since (${body.why}); left alone`);
      return "conflict";
    }
    if (body.outcome === "change") {
      data.body = body.next;
      lines.push(`      body: ${body.note}`);
      const glance = area.body.glance;
      if (glance.note) lines.push(`        ${glance.note}`);
      for (const fact of glance.facts) lines.push(`        ${fact.label}: ${fact.value}`);
    }

    if (lines.length === 0) return "done";

    console.log(`  ${APPLY ? "CHANGED" : "WOULD SET"} ${row.title} (${row.id}):`);
    for (const line of lines) console.log(line);
    if (!APPLY) return "changed";

    const after = written(
      `ResearchArea ${row.id}`,
      await tx.orm.public.ResearchArea.where({ id: row.id }).updateFirst(data)
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "ResearchArea",
      entityId: row.id,
      entityLabel: row.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Record<string, number> = {};
  for (const area of AREAS) {
    const outcome = await rewrite(area);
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
