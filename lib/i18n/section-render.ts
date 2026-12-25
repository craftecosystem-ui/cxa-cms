import "server-only";

import { cache } from "react";

import type { SectionType } from "@/lib/enums";
import type { Page, PageSection } from "@/lib/models";

import { loadBooks, loadTranslations, recordSources, translateRecord, translateRecords, type SourceRef, type TranslationBook } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";
import { localizeSectionLinks, sectionStrings, translateSectionData } from "@/lib/i18n/sections";
import { resolveSectionData, type ResolvedSectionData, type ResolvedShowcase } from "@/lib/sections/resolve";
import { parseSectionData } from "@/lib/sections/schema";

/**
 * Page blocks in another language: one translation lookup for the whole page, then each block whole
 * or in English.
 *
 * A block that shows records is translated only when its records are too, because a Hindi heading
 * over English cards is a page that cannot decide its language. Research areas and people have
 * translatable fields (lib/i18n/fields.ts) and are planned here, row by row. A project showcase translates
 * its own cards, each whole or marked English (ProjectShowcaseSection), as the projects page does, so it
 * follows its own strings alone. A block listing anything else — news, events, publications, files,
 * albums — stays English while it has rows to show. Three blocks stay English
 * whole: the craft explorer block (its cards carry schools, materials and dates with no translation)
 * and the form and document embeds, whose own notices are not translated yet.
 */

export interface LocalizedBlock {
  data: unknown;
  resolved: ResolvedSectionData;
  translated: boolean;
}

type TranslatableRows = "research" | "people";
type EnglishRows = "publications" | "news" | "events" | "files" | "albums" | "galleryImages";

const TRANSLATABLE_ROWS: Partial<Record<SectionType, { key: TranslatableRows; fields: readonly string[] }>> = {
  RESEARCH_SHOWCASE: { key: "research", fields: RECORD_FIELDS.researchArea },
  PEOPLE_SHOWCASE: { key: "people", fields: RECORD_FIELDS.person }
};

const ENGLISH_BLOCKS: ReadonlySet<SectionType> = new Set<SectionType>(["CRAFT_EXPLORER", "FORM_EMBED", "DOCUMENT_EMBED"]);

const ENGLISH_ROWS: Partial<Record<SectionType, readonly EnglishRows[]>> = {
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
  const parsed = parseVisible(sections);
  return planSections(await loadTranslations(locale, sectionSources(parsed, resolved)), parsed, resolved);
}

type ParsedSection = { section: PageSection; result: ReturnType<typeof parseSectionData> };

function parseVisible(sections: readonly PageSection[]): ParsedSection[] {
  return sections
    .filter((section) => section.isVisible)
    .map((section) => ({ section, result: parseSectionData(section.type, section.data) }));
}

function sectionSources(parsed: readonly ParsedSection[], resolved: ResolvedSectionData): SourceRef[] {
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

  return sources;
}

function planSections(book: TranslationBook, parsed: readonly ParsedSection[], resolved: ResolvedSectionData): Map<string, LocalizedBlock> {
  const plans = new Map<string, LocalizedBlock>();
  for (const { section, result } of parsed) {
    if (!result.ok) continue;
    plans.set(section.id, planBlock(book, section, localizeSectionLinks(section.type, result.data, book.locale), resolved));
  }
  return plans;
}

/** `localizeSections` once per request, for a page's body and its language status alike. */
export const localizedBlocks = cache(localizeSections);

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

/** One batched block read per page and request, shared by its metadata and its body. */
/** One batched block read per page and request, shared by its metadata and its body. */
export const resolvedSectionsOf = cache((sections: readonly PageSection[]) => resolveSectionData(sections));

const wholeBlocks = (plans: ReadonlyMap<string, LocalizedBlock> | null): boolean =>
  [...(plans?.values() ?? [])].every((plan) => plan.translated);

/**
 * Whether a studio page's main content is in `locale` (docs/ARCHITECTURE.md §8.2): its title fields and
 * every block came back translated. A block shown in English — untranslated words, English records,
 * an embed — leaves the page English for search engines, whatever its title says. Once per request,
 * for the page's metadata and its body; the blocks are the ones its body renders.
 */
export const studioPageLanguage = cache(
  async <P extends Page>(
    locale: Locale,
    page: P,
    sections: readonly PageSection[]
  ): Promise<{ row: { value: P; translated: boolean } | undefined; inLanguage: boolean }> => {
    const [row] = await translateRecords(locale, [page], RECORD_FIELDS.page);
    if (locale === DEFAULT_LOCALE || !row?.translated) return { row, inLanguage: locale === DEFAULT_LOCALE };
    return { row, inLanguage: wholeBlocks(await localizedBlocks(locale, sections, await resolvedSectionsOf(sections))) };
  }
);

/** The languages, of `locales`, a studio page reads whole in by the same test, in one query: for the sitemap. */
export async function studioPageLocales(
  locales: readonly Locale[],
  page: Page,
  sections: readonly PageSection[],
  resolved: ResolvedSectionData
): Promise<Locale[]> {
  const parsed = parseVisible(sections);
  const books = await loadBooks(locales, [...recordSources([page], RECORD_FIELDS.page), ...sectionSources(parsed, resolved)]);
  return books
    .filter((book) => translateRecord(book, page, RECORD_FIELDS.page).translated && wholeBlocks(planSections(book, parsed, resolved)))
    .map((book) => book.locale);
}
