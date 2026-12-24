import "server-only";

import type { SectionType } from "@/lib/enums";
import type { PageSection } from "@/lib/models";

import { loadTranslations, translateRecord, type SourceRef, type TranslationBook } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";
import { localizeSectionLinks, sectionStrings, translateSectionData } from "@/lib/i18n/sections";
import type { ResolvedSectionData, ResolvedShowcase } from "@/lib/sections/resolve";
import { parseSectionData } from "@/lib/sections/schema";

/**
 * Page blocks in Hindi or Bengali: one translation lookup for the whole page, then each block whole
 * or in English.
 *
 * A block that shows records is translated only when its records are too, because a Hindi heading
 * over English cards is a page that cannot decide its language. Research areas and people
 * have translatable fields (lib/i18n/fields.ts); a block listing anything else — news, events,
 * publications, files, albums — stays English while it has rows to show. Three blocks stay English
 * whole: the craft explorer block (its cards carry schools, materials and dates with no translation)
 * and the form and document embeds, whose own notices are not translated yet.
 */

export interface LocalizedBlock {
  data: unknown;
  resolved: ResolvedSectionData;
  translated: boolean;
}

type TranslatableRows = "research" | "people";
type EnglishRows = "projects" | "publications" | "news" | "events" | "files" | "albums" | "galleryImages";

const TRANSLATABLE_ROWS: Partial<Record<SectionType, { key: TranslatableRows; fields: readonly string[] }>> = {
  RESEARCH_SHOWCASE: { key: "research", fields: RECORD_FIELDS.researchArea },
  PEOPLE_SHOWCASE: { key: "people", fields: RECORD_FIELDS.person }
};

const ENGLISH_BLOCKS: ReadonlySet<SectionType> = new Set<SectionType>(["CRAFT_EXPLORER", "FORM_EMBED", "DOCUMENT_EMBED"]);

const ENGLISH_ROWS: Partial<Record<SectionType, readonly EnglishRows[]>> = {
  PROJECT_SHOWCASE: ["projects"],
  PUBLICATION_LIST: ["publications"],
  NEWS_SHOWCASE: ["news"],
  EVENT_SHOWCASE: ["events"],
  DOWNLOADS: ["files"],
  GALLERY: ["albums", "galleryImages"]
};

function rowsOf(resolved: ResolvedSectionData, key: TranslatableRows, sectionId: string): object[] {
  const showcase = (resolved[key] as ReadonlyMap<string, ResolvedShowcase<object>>).get(sectionId);
  return showcase?.rows ?? [];
}

/** The plan for every visible block, keyed by id, or null on an English render (which changes nothing). */
export async function localizeSections(
  locale: Locale,
  sections: readonly PageSection[],
  resolved: ResolvedSectionData
): Promise<Map<string, LocalizedBlock> | null> {
  if (locale === DEFAULT_LOCALE) return null;

  const parsed = sections
    .filter((section) => section.isVisible)
    .map((section) => ({ section, result: parseSectionData(section.type, section.data) }));

  const sources: SourceRef[] = [];
  for (const { section, result } of parsed) {
    if (!result.ok || ENGLISH_BLOCKS.has(section.type)) continue;
    for (const entry of sectionStrings(section.type, result.data)) sources.push({ kind: entry.kind, value: entry.value });
    const rows = TRANSLATABLE_ROWS[section.type];
    if (rows) {
      for (const row of rowsOf(resolved, rows.key, section.id)) {
        for (const field of rows.fields) {
          const value = (row as Record<string, unknown>)[field];
          if (typeof value === "string" && value.trim()) sources.push({ kind: "TEXT", value });
        }
      }
    }
  }

  const book = await loadTranslations(locale, sources);
  const plans = new Map<string, LocalizedBlock>();
  for (const { section, result } of parsed) {
    if (!result.ok) continue;
    plans.set(section.id, planBlock(book, section, localizeSectionLinks(section.type, result.data, locale), resolved));
  }
  return plans;
}

function planBlock(
  book: TranslationBook,
  section: PageSection,
  data: unknown,
  resolved: ResolvedSectionData
): LocalizedBlock {
  const english: LocalizedBlock = { data, resolved, translated: false };
  if (ENGLISH_BLOCKS.has(section.type)) return english;

  for (const key of ENGLISH_ROWS[section.type] ?? []) {
    const showcase = (resolved[key] as ReadonlyMap<string, ResolvedShowcase<unknown>>).get(section.id);
    if ((showcase?.rows.length ?? 0) > 0) return english;
  }

  const block = translateSectionData(section.type, data, book);
  if (!block.translated) return english;

  const rows = TRANSLATABLE_ROWS[section.type];
  if (!rows) return { data: block.data, resolved, translated: true };

  const original = (resolved[rows.key] as ReadonlyMap<string, ResolvedShowcase<object>>).get(section.id);
  if (!original || original.rows.length === 0) return { data: block.data, resolved, translated: true };

  const translatedRows: object[] = [];
  for (const row of original.rows) {
    const result = translateRecord(book, row as Record<string, unknown>, rows.fields);
    if (!result.translated) return english;
    translatedRows.push(result.value);
  }

  const map = new Map(resolved[rows.key] as ReadonlyMap<string, ResolvedShowcase<object>>);
  map.set(section.id, { ...original, rows: translatedRows });
  return { data: block.data, resolved: { ...resolved, [rows.key]: map }, translated: true };
}
