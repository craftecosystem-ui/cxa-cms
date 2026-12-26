import "server-only";

import { cache } from "react";

import type { SectionType } from "@/lib/enums";
import type { Page, PageSection } from "@/lib/models";

import { loadBooks, loadTranslations, recordSources, translateRecord, translateRecords, type SourceRef, type TranslationBook } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { pictureIn, pictureSources } from "@/lib/i18n/lines";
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
 * translatable fields (lib/i18n/fields.ts) and are planned here, row by row. A project, news, events or
 * gallery block translates its own cards and pictures, each whole or marked English
 * (ProjectShowcaseSection, NewsShowcaseSection, EventShowcaseSection, GallerySection), as its listing page
 * does, so it follows its own strings alone. A block listing publications or files stays English while it
 * has rows to show. Three blocks stay English
 * whole: the craft explorer block (its cards carry schools, materials and dates with no translation)
 * and the form and document embeds, whose own notices are not translated yet.
 *
 * The same lookup carries every picture's description: each photograph a block names (`resolved.media`)
 * and each card's cover. A translated block reads them in the language; a block left in English keeps
 * its pictures' English with it.
 */

export interface LocalizedBlock {
  data: unknown;
  resolved: ResolvedSectionData;
  translated: boolean;
}

type TranslatableRows = "research" | "people";
type EnglishRows = "publications" | "files";

const TRANSLATABLE_ROWS: Partial<Record<SectionType, { key: TranslatableRows; fields: readonly string[] }>> = {
  RESEARCH_SHOWCASE: { key: "research", fields: RECORD_FIELDS.researchArea },
  PEOPLE_SHOWCASE: { key: "people", fields: RECORD_FIELDS.person }
};

const ENGLISH_BLOCKS: ReadonlySet<SectionType> = new Set<SectionType>(["CRAFT_EXPLORER", "FORM_EMBED", "DOCUMENT_EMBED"]);

const ENGLISH_ROWS: Partial<Record<SectionType, readonly EnglishRows[]>> = {
  PUBLICATION_LIST: ["publications"],
  DOWNLOADS: ["files"]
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
  const book = await loadTranslations(locale, [...sectionSources(parsed, resolved), ...pictureSourcesOf(resolved)]);
  return planSections(book, parsed, resolved, picturedIn(book, resolved));
}

type Described = { altText?: string | null } | null | undefined;

/** The picture each card of one block type shows. */
function picturesOf<R>(map: ReadonlyMap<string, ResolvedShowcase<R>>, picture: (row: R) => Described): Described[] {
  return [...map.values()].flatMap((showcase) => showcase.rows.map(picture));
}

/** Every picture a page's blocks show, ready for `loadTranslations`. */
function pictureSourcesOf(resolved: ResolvedSectionData): SourceRef[] {
  return pictureSources([
    ...Object.values(resolved.media),
    ...picturesOf(resolved.research, (row) => row.cover),
    ...picturesOf(resolved.projects, (row) => row.cover),
    ...picturesOf(resolved.news, (row) => row.cover),
    ...picturesOf(resolved.events, (row) => row.cover),
    ...picturesOf(resolved.albums, (row) => row.cover),
    ...picturesOf(resolved.crafts, (row) => row.cover),
    ...picturesOf(resolved.people, (row) => row.photo),
    ...picturesOf(resolved.partners, (row) => row.logo)
  ]);
}

/** One block type's cards, each rewritten by `shown`. */
function withPictures<R>(map: ReadonlyMap<string, ResolvedShowcase<R>>, shown: (row: R) => R): Map<string, ResolvedShowcase<R>> {
  return new Map([...map].map(([id, showcase]) => [id, { ...showcase, rows: showcase.rows.map(shown) }]));
}

/** The page's block data with every picture's description in the book's language. */
function picturedIn(book: TranslationBook, resolved: ResolvedSectionData): ResolvedSectionData {
  return {
    ...resolved,
    media: Object.fromEntries(Object.entries(resolved.media).map(([id, row]) => [id, pictureIn(book, row)])),
    research: withPictures(resolved.research, (row) => ({ ...row, cover: pictureIn(book, row.cover) })),
    projects: withPictures(resolved.projects, (row) => ({ ...row, cover: pictureIn(book, row.cover) })),
    news: withPictures(resolved.news, (row) => ({ ...row, cover: pictureIn(book, row.cover) })),
    events: withPictures(resolved.events, (row) => ({ ...row, cover: pictureIn(book, row.cover) })),
    albums: withPictures(resolved.albums, (row) => ({ ...row, cover: pictureIn(book, row.cover) })),
    crafts: withPictures(resolved.crafts, (row) => ({ ...row, cover: pictureIn(book, row.cover) })),
    people: withPictures(resolved.people, (row) => ({ ...row, photo: pictureIn(book, row.photo) })),
    partners: withPictures(resolved.partners, (row) => ({ ...row, logo: pictureIn(book, row.logo) }))
  };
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

function planSections(
  book: TranslationBook,
  parsed: readonly ParsedSection[],
  resolved: ResolvedSectionData,
  pictured: ResolvedSectionData = resolved
): Map<string, LocalizedBlock> {
  const plans = new Map<string, LocalizedBlock>();
  for (const { section, result } of parsed) {
    if (!result.ok) continue;
    plans.set(section.id, planBlock(book, section, localizeSectionLinks(section.type, result.data, book.locale), resolved, pictured));
  }
  return plans;
}

/** `localizeSections` once per request, for a page's body and its language status alike. */
export const localizedBlocks = cache(localizeSections);

function planBlock(
  book: TranslationBook,
  section: PageSection,
  data: unknown,
  asWritten: ResolvedSectionData,
  resolved: ResolvedSectionData
): LocalizedBlock {
  const english: LocalizedBlock = { data, resolved: asWritten, translated: false };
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
