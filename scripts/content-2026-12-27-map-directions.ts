import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { contactSettingsSchema } from "../lib/settings/schema";
import { closeDatabase as closeAppDatabase } from "../lib/db";

/*
 * The owner's Google Maps link to the Centre (27 December 2026), as the Contact page's directions
 * link. The page reads its place from the contact settings, whose pin already sits where the link
 * resolves (A B I F, IIT Kharagpur, 22.3132798, 87.3136668), so only the empty `mapLink` is filled.
 */

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-map-directions.ts (operator script)";
const DIRECTIONS = "https://maps.app.goo.gl/X8r34kjNdGZS3bD87";
const CENTRE = { latitude: 22.3132798, longitude: 87.3136668 };
const NEAR = 0.002;

type Outcome = "changed" | "done" | "conflict";

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function near(value: unknown, centre: number): boolean {
  return typeof value === "number" && Math.abs(value - centre) <= NEAR;
}

async function mapDirections(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const setting = await tx.orm.public.Setting.where({ key: "contact" }).first();
    if (!setting) throw new Error("The contact settings are not in the database.");
    const raw = setting.value as Record<string, unknown>;
    const current = typeof raw.mapLink === "string" ? raw.mapLink.trim() : "";
    if (current === DIRECTIONS) {
      console.log("  already set");
      return "done";
    }
    if (current) {
      console.log(`  SKIPPED   the contact settings already link to ${current}; left alone`);
      return "conflict";
    }
    if (!near(raw.mapLatitude, CENTRE.latitude) || !near(raw.mapLongitude, CENTRE.longitude)) {
      console.log(`  SKIPPED   the pin (${String(raw.mapLatitude)}, ${String(raw.mapLongitude)}) is not the Centre; left alone`);
      return "conflict";
    }
    const next = { ...raw, mapLink: DIRECTIONS };
    contactSettingsSchema.parse(next);
    console.log(`  ${APPLY ? "SET" : "WOULD SET"} contact settings: directions -> ${DIRECTIONS}`);
    if (!APPLY) return "changed";
    const after = await tx.orm.public.Setting.where({ key: "contact" }).updateFirst({
      value: next as JsonValue,
      updatedAt: new Date()
    });
    if (after === null) throw new Error("The contact settings are no longer there to update.");
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "Setting",
      entityId: "contact",
      entityLabel: "Contact settings",
      before: snapshot({ mapLink: current }),
      after: snapshot({ mapLink: DIRECTIONS }),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const outcome = await mapDirections();
  console.log(`\nrecords: ${JSON.stringify({ [outcome]: 1 })}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
