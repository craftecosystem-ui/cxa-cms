/**
 * The publication month of the first two Toolkit Workshop reports, read from the start of the workshop
 * each one reports on, in the Centre's zone. Both had a year and no month, so within the year they fell
 * back to their titles and "The First…" sat above "The Second…" wherever publications are listed newest
 * first. With a month each, the later workshop's report comes first. The year is compulsory and already
 * the workshop's own; one that is not is reported and left alone rather than overwritten.
 *
 *   npx tsx scripts/content-2026-12-27-workshop-report-dates.ts           # preview
 *   npx tsx scripts/content-2026-12-27-workshop-report-dates.ts --apply   # writes
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { CENTRE_TIME_ZONE } from "../components/site/EventDateBlock";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-workshop-report-dates.ts (operator script)";

const REPORTS = [
  {
    report: "the-first-craft-toolkit-workshop-srishti-o-anusandhan",
    event: "the-first-craft-toolkit-workshop-on-wood-carving-traditions-of-india"
  },
  {
    report: "the-second-craft-toolkit-workshop-srishti-o-anusandhan",
    event: "bamboo-cane-craft-and-hand-block-printing-sristi-o-anusandhan"
  }
] as const;

type Outcome = "changed" | "done" | "conflict" | "missing";

const zoned = new Intl.DateTimeFormat("en-GB", { timeZone: CENTRE_TIME_ZONE, year: "numeric", month: "numeric", day: "numeric" });
const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" });

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function centreDate(instant: Date): { year: number; month: number; label: string } {
  const parts = zoned.formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  const year = read("year");
  const month = read("month");
  return { year, month, label: `${read("day")} ${monthName.format(new Date(Date.UTC(year, month - 1, 1)))} ${year}` };
}

function said(month: number | null): string {
  return month === null ? "no month" : monthName.format(new Date(Date.UTC(2000, month - 1, 1)));
}

async function reportDates(): Promise<Outcome[]> {
  return db.transaction(async (tx) => {
    const outcomes: Outcome[] = [];
    for (const { report: reportSlug, event: eventSlug } of REPORTS) {
      const event = await tx.orm.public.CoeEvent.where({ slug: eventSlug, deletedAt: null }).select("id", "title", "startsAt").first();
      const report = await tx.orm.public.Publication.where({ slug: reportSlug, deletedAt: null })
        .select("id", "slug", "title", "year", "month", "status")
        .first();
      if (!event || !report) {
        console.log(`  MISSING   ${reportSlug}: ${!report ? "no such publication" : `no such event ${eventSlug}`}`);
        outcomes.push("missing");
        continue;
      }

      const began = centreDate(event.startsAt);
      console.log(`\n  ${report.title} [${report.status.toLowerCase()}]: ${report.year}, ${said(report.month)}`);
      console.log(`    reports on ${event.title}, which began on ${began.label} (${CENTRE_TIME_ZONE})`);
      if (report.year !== began.year) {
        console.log(`  SKIPPED   ${reportSlug}: its year is ${report.year} and the workshop began in ${began.year}; left alone`);
        outcomes.push("conflict");
        continue;
      }
      if (report.month === began.month) {
        outcomes.push("done");
        continue;
      }
      if (report.month !== null) {
        console.log(`  SKIPPED   ${reportSlug}: its month is ${said(report.month)}, set since; left alone`);
        outcomes.push("conflict");
        continue;
      }

      console.log(`  ${APPLY ? "CHANGED" : "WOULD SET"} ${reportSlug}: month none -> ${began.month} (${said(began.month)}), year ${report.year} kept`);
      outcomes.push("changed");
      if (!APPLY) continue;
      const after = await tx.orm.public.Publication.where({ id: report.id, month: null })
        .select("id", "slug", "title", "year", "month", "status")
        .updateFirst({ month: began.month });
      if (after === null) throw new Error(`${reportSlug} changed while this ran; nothing is written.`);
      await tx.orm.public.AuditLog.create({
        action: "UPDATE",
        entityType: "Publication",
        entityId: report.id,
        entityLabel: report.title,
        before: snapshot(report),
        after: snapshot(after),
        userAgent: USER_AGENT
      });
    }
    return outcomes;
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const outcomes = await reportDates();
  const tally: Partial<Record<Outcome, number>> = {};
  for (const outcome of outcomes) tally[outcome] = (tally[outcome] ?? 0) + 1;
  console.log(`\nrecords: ${JSON.stringify(tally)}`);
  if (tally.missing || tally.conflict) process.exitCode = 2;
  if (APPLY && tally.changed) {
    console.log("Publications shows the new order at once; the project page and each report's page within five minutes (their revalidate window).");
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
