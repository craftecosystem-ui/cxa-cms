import type { Metadata } from "next";

import { prisma } from "@/lib/db";
import { requireStudioCapability } from "@/lib/auth/current-user";
import { canManageStructure } from "@/lib/permissions";
import { livePublishableWhere, liveStatusWhere } from "@/lib/content";
import { pagePath } from "@/lib/pages";
import { docText, isRichDoc, needsTranslation, sourceKey, type SourceKind } from "@/lib/i18n/content";
import { PREFIXED_LOCALES, TRANSLATED_ROUTES, languageList } from "@/lib/i18n/locales";
import { sectionStrings } from "@/lib/i18n/sections";
import { parseSectionData } from "@/lib/sections/schema";
import { sectionLabel } from "@/lib/sections/registry";
import { getSettings } from "@/lib/settings/service";
import { HelpText } from "@/components/studio/HelpText";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import {
  TranslationsEditor,
  type SavedTranslations,
  type TranslationEntry,
  type TranslationGroup,
  type TranslationRow
} from "./TranslationsEditor";

/**
 * The Translations screen: every piece of the site's English that the pages in the other served
 * languages (`PREFIXED_LOCALES`) can show, beside its translation in each language.
 *
 * It lists what the public renderer would look up — the menu labels, the announcements, the footer
 * and tagline from the settings, the blocks of the translated pages (`TRANSLATED_ROUTES`), people's
 * role titles, research areas, crafts and craft regions — keyed exactly as the renderer keys them (`sourceKey`), so a row
 * marked translated here is translated on the site. A block on any other page is shown in English in
 * every other language, which is why only the translated pages are listed.
 *
 * Server-rendered from Prisma; edits go one row at a time to `PUT /api/studio/translations`.
 */

export const dynamic = "force-dynamic";

/** The served languages, named in a sentence: "Hindi or Bengali", "Hindi and Bengali". */
const IN_EITHER = languageList(PREFIXED_LOCALES, "or");
const IN_EACH = languageList(PREFIXED_LOCALES);

export const metadata: Metadata = {
  title: "Translations"
};

const ROUTE_TITLES: Record<string, string> = {
  "/": "Home page",
  "/about": "About",
  "/research": "Research",
  "/people": "People",
  "/contact": "Contact",
  "/craft-explorer": "Craft Explorer",
  "/newsletter": "Newsletter"
};

function entryFor(kind: SourceKind, value: unknown): TranslationEntry | null {
  if (kind === "TEXT") {
    if (typeof value !== "string" || !needsTranslation(value)) return null;
    const key = sourceKey("TEXT", value);
    return { kind, hash: key.hash, english: value.trim(), preview: value.trim() };
  }
  if (!isRichDoc(value) || !needsTranslation(docText(value))) return null;
  return { kind, hash: sourceKey("DOC", value).hash, english: value, preview: docText(value).replace(/\s+/g, " ").trim() };
}

function words(segment: string | number): string {
  if (typeof segment === "number") return String(segment + 1);
  const spaced = segment.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** `["items", 0, "title"]` → "Items 1 › Title". */
function fieldLabel(path: readonly (string | number)[]): string {
  return path.map(words).join(" › ");
}

class RowCollector {
  readonly rows: TranslationRow[] = [];
  private readonly seen = new Set<string>();

  constructor(private readonly prefix: string, private readonly dedupe: boolean) {}

  add(label: string, kind: SourceKind, value: unknown): void {
    const entry = entryFor(kind, value);
    if (!entry) return;
    if (this.dedupe) {
      if (this.seen.has(entry.hash)) return;
      this.seen.add(entry.hash);
    }
    this.rows.push({ key: `${this.prefix}-${this.rows.length}`, label, entry });
  }
}

export default async function StudioTranslationsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireStudioCapability(
    canManageStructure,
    "Translating the site needs editor access or higher. An administrator can raise yours."
  );

  const params = await searchParams;
  const focusBlock = typeof params.block === "string" ? params.block.trim().slice(0, 64) : "";

  const translatedSlugs = TRANSLATED_ROUTES.map((path) => (path === "/" ? "" : path.slice(1)));

  const [settings, navigation, announcements, pages, people, areas, crafts, regions, focus] = await Promise.all([
    getSettings(),
    prisma.navigationItem.findMany({
      where: { isVisible: true },
      select: { label: true, location: true },
      orderBy: [{ location: "asc" }, { position: "asc" }, { label: "asc" }]
    }),
    prisma.announcement.findMany({
      where: { deletedAt: null, isActive: true, OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }] },
      select: { message: true, linkLabel: true },
      orderBy: [{ startsAt: "asc" }, { createdAt: "desc" }]
    }),
    prisma.page.findMany({
      where: { ...livePublishableWhere(), slug: { in: translatedSlugs } },
      select: {
        id: true,
        slug: true,
        title: true,
        seoTitle: true,
        seoDescription: true,
        sections: {
          where: { isVisible: true },
          orderBy: { position: "asc" },
          select: { id: true, type: true, position: true, label: true, data: true }
        }
      }
    }),
    prisma.person.findMany({
      where: { ...liveStatusWhere(), isVisible: true },
      select: { designation: true, department: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }]
    }),
    prisma.researchArea.findMany({
      where: liveStatusWhere(),
      select: { title: true, summary: true },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }]
    }),
    prisma.craft.findMany({
      where: liveStatusWhere(),
      select: { name: true, summary: true },
      orderBy: { name: "asc" }
    }),
    prisma.craftRegion.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
    focusBlock
      ? prisma.pageSection.findUnique({
          where: { id: focusBlock },
          select: { id: true, page: { select: { id: true, title: true, slug: true, deletedAt: true } } }
        })
      : Promise.resolve(null)
  ]);

  const groups: TranslationGroup[] = [];

  const nav = new RowCollector("nav", true);
  for (const item of navigation) nav.add(`Menu label · ${item.location}`, "TEXT", item.label);
  groups.push({
    id: "navigation",
    title: "Navigation",
    description: "The labels in the header, the footer menu and the strip above the header.",
    sections: [{ heading: null, anchor: null, rows: nav.rows }]
  });

  const site = new RowCollector("settings", true);
  site.add("Tagline", "TEXT", settings.branding.tagline);
  for (const column of settings.footer.columns) {
    site.add("Footer column heading", "TEXT", column.heading);
    for (const link of column.links) site.add(`Footer link · ${column.heading}`, "TEXT", link.label);
  }
  site.add("Footer legal note", "TEXT", settings.footer.legalNote);
  groups.push({
    id: "settings",
    title: "Site settings",
    description: "The tagline and the footer's own columns, as they are written in Settings.",
    sections: [{ heading: null, anchor: null, rows: site.rows }]
  });

  const notices = new RowCollector("announcements", true);
  for (const notice of announcements) {
    notices.add("Announcement", "TEXT", notice.message);
    notices.add("Announcement link", "TEXT", notice.linkLabel);
  }
  groups.push({
    id: "announcements",
    title: "Announcements",
    description: "The strip above the header, for announcements that are showing now or are scheduled to.",
    sections: [{ heading: null, anchor: null, rows: notices.rows }]
  });

  const byRoute = new Map(pages.map((page) => [pagePath(page.slug), page]));
  const anchored = new Set<string>();
  for (const route of TRANSLATED_ROUTES) {
    const page = byRoute.get(route);
    if (!page) continue;

    const head = new RowCollector(`page-${page.id}`, false);
    head.add("Page title", "TEXT", page.title);
    head.add("Title for search engines", "TEXT", page.seoTitle);
    head.add("Description for search engines", "TEXT", page.seoDescription);

    const sections: TranslationGroup["sections"] = [{ heading: null, anchor: null, rows: head.rows }];
    for (const section of page.sections) {
      const parsed = parseSectionData(section.type, section.data);
      if (!parsed.ok) continue;
      const block = new RowCollector(`block-${section.id}`, false);
      for (const entry of sectionStrings(section.type, parsed.data)) {
        block.add(fieldLabel(entry.path), entry.kind, entry.value);
      }
      if (block.rows.length === 0) continue;
      const name = section.label?.trim() || sectionLabel(section.type);
      sections.push({ heading: `Block ${section.position + 1} · ${name}`, anchor: `block-${section.id}`, rows: block.rows });
      anchored.add(section.id);
    }

    groups.push({
      id: `page-${page.id}`,
      title: `${ROUTE_TITLES[route] ?? page.title} · ${route}`,
      description:
        `A block shows in ${IN_EITHER} only once every line in it is translated; until then the whole block is shown in English.`,
      sections
    });
  }

  const roles = new RowCollector("people", true);
  for (const person of people) {
    roles.add("Designation", "TEXT", person.designation);
    roles.add("Department", "TEXT", person.department);
  }
  groups.push({
    id: "people",
    title: "People · role titles",
    description:
      `Each designation and department once, however many people share it. Names are never translated. A profile card shows in ${IN_EITHER} once both of its lines are translated.`,
    sections: [{ heading: null, anchor: null, rows: roles.rows }]
  });

  const research = new RowCollector("research", false);
  for (const area of areas) {
    research.add(`${area.title} · Title`, "TEXT", area.title);
    research.add(`${area.title} · Summary`, "TEXT", area.summary);
  }
  groups.push({
    id: "research",
    title: "Research areas",
    description: `An area's card shows in ${IN_EITHER} once its title and summary are both translated.`,
    sections: [{ heading: null, anchor: null, rows: research.rows }]
  });

  const craftRows = new RowCollector("crafts", false);
  for (const craft of crafts) {
    craftRows.add(`${craft.name} · Name`, "TEXT", craft.name);
    craftRows.add(`${craft.name} · Summary`, "TEXT", craft.summary);
  }
  groups.push({
    id: "crafts",
    title: "Crafts",
    description:
      `Use the craft's established name in ${IN_EITHER} where it has one, rather than a word-for-word translation.`,
    sections: [{ heading: null, anchor: null, rows: craftRows.rows }]
  });

  const regionRows = new RowCollector("regions", true);
  for (const region of regions) regionRows.add("Region", "TEXT", region.name);
  groups.push({
    id: "regions",
    title: "Craft regions",
    description: "States and regions as the Craft Explorer names them.",
    sections: [{ heading: null, anchor: null, rows: regionRows.rows }]
  });

  const hashes = new Set<string>();
  for (const group of groups) {
    for (const section of group.sections) for (const row of section.rows) hashes.add(row.entry.hash);
  }
  const stored =
    hashes.size > 0
      ? await prisma.contentTranslation.findMany({
          where: { locale: { in: [...PREFIXED_LOCALES] }, sourceHash: { in: [...hashes] } },
          select: { locale: true, sourceHash: true, text: true, doc: true }
        })
      : [];
  const saved: SavedTranslations = {};
  for (const row of stored) saved[`${row.locale}:${row.sourceHash}`] = { text: row.text, doc: row.doc };

  const focusNote = focusBlock ? describeFocus(focus, byRoute, anchored) : null;

  return (
    <div className="mx-auto w-full max-w-336">
      <StudioPageHeader
        title="Translations"
        description={`The ${IN_EACH} for every piece of English the translated pages show, written beside the English. A translation is matched to its English word for word: when the English changes, that line goes back to English on the ${IN_EACH} pages until it is translated again.`}
      />
      {focusNote ? (
        <HelpText className="mt-5" tone={focusNote.tone}>
          {focusNote.text}
        </HelpText>
      ) : null}
      <TranslationsEditor groups={groups} saved={saved} />
    </div>
  );
}

function describeFocus(
  focus: { id: string; page: { id: string; title: string; slug: string; deletedAt: Date | null } } | null,
  byRoute: ReadonlyMap<string, { id: string }>,
  anchored: ReadonlySet<string>
): { tone: "neutral" | "warn"; text: string } | null {
  if (!focus) {
    return {
      tone: "warn",
      text: "That block has not been saved yet, so there is nothing to translate. Save the page, then use “Translate this block” again."
    };
  }
  const path = pagePath(focus.page.slug);
  const listed = byRoute.get(path)?.id === focus.page.id;
  if (listed && anchored.has(focus.id)) return null;
  if (listed) {
    return {
      tone: "neutral",
      text: "That block has nothing to translate: it is hidden on the page, it has no words of its own, or the page editor is showing a problem with it."
    };
  }
  const pages = TRANSLATED_ROUTES.map((route) => ROUTE_TITLES[route] ?? route).join(", ");
  if ((TRANSLATED_ROUTES as readonly string[]).includes(path)) {
    return {
      tone: "neutral",
      text: `“${focus.page.title}” is not published, so it is not listed. Its blocks appear here once it is live.`
    };
  }
  return {
    tone: "neutral",
    text: `That block is on “${focus.page.title}” (${path}), which the ${IN_EACH} sites show in English. The pages translated so far are ${pages}, and their blocks are listed below.`
  };
}
