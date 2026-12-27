import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { parseSectionData } from "../lib/sections/schema";
import { closeDatabase as closeAppDatabase } from "../lib/db";

/*
 * The owner's Google Maps link to the Centre (27 December 2026), as the "Directions" button on every
 * map block that pins the Centre. The pin already sits where the link resolves (A B I F, IIT
 * Kharagpur, 22.3132798, 87.3136668), so only the empty `directionsHref` is filled: a block whose
 * pin is elsewhere, or that already links somewhere, is reported and left alone.
 */

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-map-directions.ts (operator script)";
const DIRECTIONS = "https://maps.app.goo.gl/X8r34kjNdGZS3bD87";
const CENTRE = { latitude: 22.3132798, longitude: 87.3136668 };
const NEAR = 0.002;

type Outcome = "changed" | "done" | "conflict";
type Data = Record<string, unknown>;

interface Section {
  id: string;
  type: string;
  label: string | null;
  data: JsonValue;
  pageId: string;
}

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function asObject(value: unknown): Data {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Data) : {};
}

function pinsTheCentre(data: Data): boolean {
  const latitude = Number(data.latitude);
  const longitude = Number(data.longitude);
  return Math.abs(latitude - CENTRE.latitude) <= NEAR && Math.abs(longitude - CENTRE.longitude) <= NEAR;
}

async function mapDirections(): Promise<Outcome[]> {
  return db.transaction(async (tx) => {
    const sections = (await tx.orm.public.PageSection.where({ type: "MAP" })
      .select("id", "type", "label", "data", "pageId")
      .all()) as Section[];
    const pages = new Map(
      (
        await tx.orm.public.Page.where((page) => page.id.in([...new Set(sections.map((section) => section.pageId))]))
          .select("id", "slug", "title", "deletedAt")
          .all()
      ).map((page) => [page.id, page])
    );
    const outcomes: Outcome[] = [];
    for (const section of sections) {
      const page = pages.get(section.pageId);
      if (!page || page.deletedAt) continue;
      const where = `/${page.slug} — ${section.label ?? "map"} (${section.id})`;
      const raw = asObject(section.data);
      const current = typeof raw.directionsHref === "string" ? raw.directionsHref.trim() : "";
      if (current === DIRECTIONS) {
        outcomes.push("done");
        continue;
      }
      if (!pinsTheCentre(raw)) {
        console.log(`  SKIPPED   ${where}: its pin (${String(raw.latitude)}, ${String(raw.longitude)}) is not the Centre; left alone`);
        outcomes.push("conflict");
        continue;
      }
      if (current) {
        console.log(`  SKIPPED   ${where}: already links to ${current}; left alone`);
        outcomes.push("conflict");
        continue;
      }
      const next: Data = { ...raw, directionsHref: DIRECTIONS };
      const check = parseSectionData("MAP", next);
      if (!check.ok) throw new Error(`${where}: the new payload does not parse: ${check.message}`);
      console.log(`  ${APPLY ? "SET" : "WOULD SET"} ${where}: directions -> ${DIRECTIONS}`);
      outcomes.push("changed");
      if (!APPLY) continue;
      const after = await tx.orm.public.PageSection.where({ id: section.id }).updateFirst({ data: next as JsonValue });
      if (after === null) throw new Error(`${where} is no longer there to update.`);
      await tx.orm.public.AuditLog.create({
        action: "UPDATE",
        entityType: "PageSection",
        entityId: section.id,
        entityLabel: `${page.title} — ${section.label ?? "Map"}`,
        before: snapshot(section),
        after: snapshot(after),
        userAgent: USER_AGENT
      });
    }
    return outcomes;
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const outcomes = await mapDirections();
  const tally: Record<string, number> = {};
  for (const outcome of outcomes) tally[outcome] = (tally[outcome] ?? 0) + 1;
  console.log(`\nrecords: ${JSON.stringify(tally)}`);
  if (outcomes.length === 0) {
    console.log("  MISSING   no map block on a live page");
    process.exitCode = 2;
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
