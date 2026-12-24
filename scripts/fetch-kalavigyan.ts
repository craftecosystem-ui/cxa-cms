/**
 * Rebuilds lib/kalavigyan-pages.ts, the list of KalaVigyan craft pages that carry a monograph, from
 * KalaVigyan's own public data, and says which crafts in this archive link to one.
 *
 *   npx tsx scripts/fetch-kalavigyan.ts              # fetch, write the list, report the corpus
 *   npx tsx scripts/fetch-kalavigyan.ts --database   # also report every craft in DATABASE_URL (read only)
 *   npx tsx scripts/fetch-kalavigyan.ts --check      # fetch and report; write nothing, exit 1 on drift
 *
 * WHERE THE FACTS COME FROM. `/api/crafts/catalogue` names every craft KalaVigyan holds, and
 * `/api/site/pages` lists the ones with a page. Neither says whether the page has its science written:
 * the catalogue's claim counts do not predict it (a craft with 169 stored claims still opens on
 * "Start the research", one with no curated coverage is a full monograph). So every listed page is
 * read once, and a page counts only when it is not KalaVigyan's record-only view, which it marks with
 * `data-testid="craft-without-monograph"`. If no page carries that mark the check cannot be trusted
 * and the script stops without writing.
 *
 * Not part of the build: it reaches the public internet and its output is committed. Run it when
 * KalaVigyan publishes new monographs.
 */

import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { CRAFTS } from "../prisma/corpus/crafts";
import { KALAVIGYAN_CRAFT_MAP, matchKalaVigyan } from "../lib/kalavigyan";
import { KALAVIGYAN_ORIGIN, type KalaVigyanPage } from "../lib/kalavigyan-pages";

const OUTPUT = path.join(process.cwd(), "lib", "kalavigyan-pages.ts");
const USER_AGENT = "CxA-Portal-KalaVigyan-Links/1.0";
const RECORD_ONLY_MARK = 'data-testid="craft-without-monograph"';
const CONCURRENCY = 4;
const CHECK = process.argv.includes("--check");
const WITH_DATABASE = process.argv.includes("--database");

interface CatalogueCraft {
  slug: string;
  name: string;
  displayName: string;
  isCatchAll: boolean;
  status?: string;
}

async function getJson(pathname: string): Promise<unknown> {
  const response = await fetch(`${KALAVIGYAN_ORIGIN}${pathname}`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" }
  });
  if (!response.ok) throw new Error(`${pathname} answered ${response.status}`);
  return response.json();
}

function readCatalogue(body: unknown): CatalogueCraft[] {
  const crafts = (body as { crafts?: unknown }).crafts;
  if (!Array.isArray(crafts) || crafts.length === 0) throw new Error("the catalogue lists no crafts");
  return crafts.map((entry) => {
    const craft = entry as Record<string, unknown>;
    if (typeof craft.slug !== "string" || typeof craft.name !== "string") {
      throw new Error("a catalogue entry has no slug or name");
    }
    return {
      slug: craft.slug,
      name: craft.name,
      displayName: typeof craft.displayName === "string" ? craft.displayName : craft.name,
      isCatchAll: craft.isCatchAll === true,
      status: typeof craft.status === "string" ? craft.status : undefined
    };
  });
}

function readPageSlugs(body: unknown): Set<string> {
  const crafts = (body as { crafts?: unknown }).crafts;
  if (!Array.isArray(crafts)) throw new Error("/api/site/pages lists no crafts");
  return new Set(crafts.filter((slug): slug is string => typeof slug === "string"));
}

async function hasMonograph(slug: string): Promise<boolean> {
  const response = await fetch(`${KALAVIGYAN_ORIGIN}/crafts/${encodeURIComponent(slug)}`, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html" }
  });
  if (!response.ok) throw new Error(`/crafts/${slug} answered ${response.status}`);
  return !(await response.text()).includes(RECORD_ONLY_MARK);
}

async function classify(slugs: readonly string[]): Promise<Map<string, boolean>> {
  const result = new Map<string, boolean>();
  let next = 0;
  const worker = async () => {
    while (next < slugs.length) {
      const slug = slugs[next++];
      if (slug === undefined) break;
      result.set(slug, await hasMonograph(slug));
      if (result.size % 50 === 0) console.log(`  read ${result.size} of ${slugs.length} pages`);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return result;
}

function source(pages: readonly KalaVigyanPage[], totals: { crafts: number; withPage: number }): string {
  const rows = pages
    .map((page) => `  { slug: ${JSON.stringify(page.slug)}, name: ${JSON.stringify(page.name)}, catchAll: ${page.catchAll} }`)
    .join(",\n");
  return `/**
 * KALAVIGYAN CRAFT PAGES THAT CARRY A MONOGRAPH — GENERATED. DO NOT EDIT BY HAND.
 *
 * Written by \`npx tsx scripts/fetch-kalavigyan.ts\` from KalaVigyan's public catalogue, after reading
 * each page. Of ${totals.crafts} crafts in the catalogue, ${totals.withPage} have a page and ${pages.length} of those have the science
 * written. lib/kalavigyan.ts decides which crafts here link to one.
 */

export interface KalaVigyanPage {
  slug: string;
  name: string;
  /** A catalogue catch-all such as "Other stone carving", never matched by name. */
  catchAll: boolean;
}

export const KALAVIGYAN_ORIGIN = "https://kalavigyan.vercel.app";

export const KALAVIGYAN_SCIENCE_PAGES: readonly KalaVigyanPage[] = [
${rows}
];
`;
}

function report(label: string, crafts: ReadonlyArray<{ slug: string; name: string }>, pages: readonly KalaVigyanPage[], all: Map<string, CatalogueCraft>) {
  let linked = 0;
  const lines: string[] = [];
  for (const craft of crafts) {
    const match = matchKalaVigyan(craft, pages);
    if (match.linked) {
      linked += 1;
      lines.push(`  LINKED     ${craft.slug} -> ${match.slug} (by ${match.via})`);
      continue;
    }
    const recordOnly = [...all.values()].find(
      (entry) => entry.slug.toLowerCase() === craft.slug.toLowerCase() || entry.name.toLowerCase() === craft.name.toLowerCase()
    );
    const reason = recordOnly
      ? `KalaVigyan has ${recordOnly.slug}, which has no monograph yet`
      : match.reason;
    lines.push(`  NOT LINKED ${craft.slug}: ${reason}`);
  }
  console.log(`\n${label}: ${linked} of ${crafts.length} linked`);
  for (const line of lines) console.log(line);
}

async function main(): Promise<void> {
  console.log(`Reading ${KALAVIGYAN_ORIGIN}`);
  const catalogue = readCatalogue(await getJson("/api/crafts/catalogue"));
  const withPage = readPageSlugs(await getJson("/api/site/pages"));
  const listed = catalogue.filter((craft) => withPage.has(craft.slug) && craft.status !== "MERGED");
  console.log(`  ${catalogue.length} crafts in the catalogue, ${listed.length} with a page`);

  const monograph = await classify(listed.map((craft) => craft.slug));
  const science = listed.filter((craft) => monograph.get(craft.slug));
  if (science.length === listed.length || science.length === 0) {
    throw new Error(
      `${science.length} of ${listed.length} pages read as monographs, so the record-only mark was not ` +
        "recognised. KalaVigyan's page structure has changed; nothing was written."
    );
  }
  const pages: KalaVigyanPage[] = science
    .map((craft) => ({ slug: craft.slug, name: craft.name, catchAll: craft.isCatchAll }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  console.log(`  ${pages.length} pages carry a monograph`);

  const all = new Map(catalogue.map((craft) => [craft.slug, craft]));
  console.log("\nThe hand-checked map:");
  for (const [ours, theirs] of Object.entries(KALAVIGYAN_CRAFT_MAP)) {
    const state = pages.some((page) => page.slug === theirs)
      ? "has a monograph"
      : all.has(theirs)
        ? "exists, no monograph yet"
        : "NOT IN THE CATALOGUE";
    console.log(`  ${ours} -> ${theirs}: ${state}`);
  }

  report("The demonstration corpus", CRAFTS, pages, all);

  if (WITH_DATABASE) {
    const { createScriptClient } = await import("./db");
    const prisma = createScriptClient();
    try {
      const rows = await prisma.craft.findMany({
        where: { deletedAt: null },
        select: { slug: true, name: true },
        orderBy: { slug: "asc" }
      });
      report("Crafts in DATABASE_URL", rows, pages, all);
    } finally {
      await prisma.$disconnect();
    }
  }

  const next = source(pages, { crafts: catalogue.length, withPage: listed.length });
  const current = existsSync(OUTPUT) ? await readFile(OUTPUT, "utf8") : "";
  if (current === next) {
    console.log("\nlib/kalavigyan-pages.ts is already up to date.");
    return;
  }
  if (CHECK) {
    console.log("\nlib/kalavigyan-pages.ts is out of date; run without --check to rewrite it.");
    process.exitCode = 1;
    return;
  }
  await writeFile(OUTPUT, next, "utf8");
  console.log(`\nWrote lib/kalavigyan-pages.ts (${pages.length} pages).`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
