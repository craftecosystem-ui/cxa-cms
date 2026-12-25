import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { isDeepStrictEqual } from "node:util";
import { writeMenus, type MenuItemWrite } from "../lib/studio/ordered-links";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-footer-menu.ts (operator script)";
const LOCATION = "footer";

type Outcome = "changed" | "done" | "conflict";

interface MenuItem {
  label: string;
  href: string;
  isExternal: boolean;
  isVisible: boolean;
  children: MenuItem[];
}

function item(label: string, href: string, children: MenuItem[] = []): MenuItem {
  return { label, href, isExternal: false, isVisible: true, children };
}

const BEFORE: readonly MenuItem[] = [
  item("About", "/about"),
  item("Research", "/research"),
  item("People", "/people"),
  item("Publications", "/publications"),
  item("Craft Explorer", "/craft-explorer"),
  item("Contact", "/contact")
];

const AFTER: readonly MenuItem[] = [
  item("The Centre", "/about", [
    item("About", "/about"),
    item("Research areas", "/research"),
    item("Projects", "/projects"),
    item("People", "/people"),
    item("Publications", "/publications")
  ]),
  item("Archive and news", "/craft-explorer", [
    item("Craft Explorer", "/craft-explorer"),
    item("Gallery", "/gallery"),
    item("Newsroom", "/news"),
    item("Events", "/events"),
    item("Newsletter", "/newsletter")
  ])
];

interface Row {
  id: string;
  label: string;
  href: string;
  parentId: string | null;
  position: number;
  isExternal: boolean;
  isVisible: boolean;
}

function tree(rows: readonly Row[], parentId: string | null): MenuItem[] {
  return rows
    .filter((row) => row.parentId === parentId)
    .sort((a, b) => a.position - b.position)
    .map((row) => ({
      label: row.label,
      href: row.href,
      isExternal: row.isExternal,
      isVisible: row.isVisible,
      children: tree(rows, row.id)
    }));
}

function describe(items: readonly MenuItem[]): string {
  if (items.length === 0) return "(empty)";
  return items
    .map((entry) => {
      const flags = [entry.isExternal ? "external" : "", entry.isVisible ? "" : "hidden"].filter(Boolean);
      const own = `${entry.label} → ${entry.href}${flags.length > 0 ? ` (${flags.join(", ")})` : ""}`;
      return entry.children.length > 0 ? `${own} [${describe(entry.children)}]` : own;
    })
    .join("; ");
}

function writes(items: readonly MenuItem[]): MenuItemWrite[] {
  return items.map((entry) => ({
    label: entry.label,
    href: entry.href,
    isExternal: entry.isExternal,
    isVisible: entry.isVisible,
    children: entry.children.map(({ label, href, isExternal, isVisible }) => ({ label, href, isExternal, isVisible }))
  }));
}

function snapshot(items: readonly MenuItem[]): JsonValue {
  return { locations: { [LOCATION]: JSON.parse(JSON.stringify(items)) as JsonValue } };
}

async function regroupFooter(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const rows: Row[] = await tx.orm.public.NavigationItem.where({ location: LOCATION })
      .select("id", "label", "href", "parentId", "position", "isExternal", "isVisible")
      .all()
      .toArray();
    const current = tree(rows, null);
    const stranded = rows.length - countItems(current);

    if (stranded === 0 && isDeepStrictEqual(current, AFTER)) return "done";
    if (stranded > 0 || !isDeepStrictEqual(current, BEFORE)) {
      const extra = stranded > 0 ? `, and ${stranded} item${stranded === 1 ? "" : "s"} under a missing parent` : "";
      console.log(`  SKIPPED   footer menu: edited since (it reads ${describe(current)}${extra}); left alone`);
      return "conflict";
    }

    console.log(`  ${APPLY ? "REGROUPED" : "WOULD REGROUP"} footer menu: ${BEFORE.length} links into ${AFTER.length} groups`);
    console.log(`      now:   ${describe(current)}`);
    for (const group of AFTER) console.log(`      ${group.label}: ${group.children.map((entry) => `${entry.label} → ${entry.href}`).join(", ")}`);
    console.log(`      Contact leaves the menu: the footer's contact column and its reference row both link /contact`);
    if (!APPLY) return "changed";

    await tx.orm.public.NavigationItem.where({ location: LOCATION }).deleteAndCount();
    const written = await writeMenus(tx, { [LOCATION]: writes(AFTER) });
    if (written !== countItems(AFTER)) throw new Error(`The footer menu was written as ${written} rows, not ${countItems(AFTER)}.`);
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "Navigation",
      entityId: "navigation",
      entityLabel: "Site menus",
      before: snapshot(current),
      after: snapshot(AFTER),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

function countItems(items: readonly MenuItem[]): number {
  return items.reduce((total, entry) => total + 1 + countItems(entry.children), 0);
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Record<string, number> = {};
  const outcome = await regroupFooter();
  tally[outcome] = (tally[outcome] ?? 0) + 1;
  console.log(`\nrecords: ${JSON.stringify(tally)}`);

  const audited = await db.orm.public.AuditLog.where({ userAgent: USER_AGENT }).aggregate((rows) => ({ n: rows.count() }));
  console.log(`audit entries written by this script so far: ${audited.n}`);

  if ((tally.conflict ?? 0) > 0) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => close());
