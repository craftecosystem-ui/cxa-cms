import "server-only";

import { createHash } from "node:crypto";

import type { JsonValue } from "@prisma/orm-framework/contract";

import { db } from "@/lib/db";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";

/**
 * The translation memory: the site's English as stored in every served language, looked up by what
 * the English says (prisma/contract.prisma, `ContentTranslation`).
 *
 * A localized render collects every English string it is about to show, asks for all of them in ONE
 * query, and swaps in what it finds. An English render never calls this and costs nothing extra. A
 * miss is never a blank: the caller shows the English and marks it `lang="en"` (docs/ARCHITECTURE.md
 * §8). The studio and the data script hash with the same two functions, so they always agree.
 */

export type SourceKind = "TEXT" | "DOC";

export interface RichDoc {
  type: "doc";
  content: unknown[];
  [key: string]: unknown;
}

export function isRichDoc(value: unknown): value is RichDoc {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { type?: unknown }).type === "doc" &&
    Array.isArray((value as { content?: unknown }).content)
  );
}

/** Whitespace runs collapsed and Unicode composed, so a stray double space never orphans a translation. */
export function normaliseText(text: string): string {
  return text.normalize("NFC").replace(/\s+/g, " ").trim();
}

/** JSON with every object's keys sorted, so the same document always hashes the same. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, entry]) => entry !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${canonicalJson(entry)}`).join(",")}}`;
  }
  return JSON.stringify(typeof value === "string" ? value.normalize("NFC") : value) ?? "null";
}

/** The English as it is stored in `source`, and the key it is looked up by. */
export function sourceKey(kind: SourceKind, source: string | RichDoc): { source: string; hash: string } {
  const normalised = kind === "TEXT" ? normaliseText(String(source)) : canonicalJson(source);
  return { source: normalised, hash: createHash("sha256").update(`${kind}\n${normalised}`).digest("hex") };
}

/** Plain text worth translating: it has a letter in it. "2026", "1,200+" and "—" are the same in every language. */
export function needsTranslation(text: string): boolean {
  return /\p{L}/u.test(text);
}

/** Text of a rich-text document, for deciding whether it holds anything to translate. */
export function docText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const own = typeof (node as { text?: unknown }).text === "string" ? (node as { text: string }).text : "";
  const content = (node as { content?: unknown }).content;
  return Array.isArray(content) ? own + content.map(docText).join(" ") : own;
}

export interface SourceRef {
  kind: SourceKind;
  value: string | RichDoc;
}

/** What one lookup found. Every getter answers null for a miss; the caller keeps the English. */
export class TranslationBook {
  constructor(
    readonly locale: Locale,
    private readonly found: ReadonlyMap<string, { text: string | null; doc: unknown }>
  ) {}

  text(english: string | null | undefined): string | null {
    if (!english || !needsTranslation(english)) return null;
    const hit = this.found.get(sourceKey("TEXT", english).hash)?.text?.trim();
    return hit ? hit : null;
  }

  doc(english: unknown): RichDoc | null {
    if (!isRichDoc(english) || !needsTranslation(docText(english))) return null;
    const hit = this.found.get(sourceKey("DOC", english).hash)?.doc;
    return isRichDoc(hit) && docText(hit).trim().length > 0 ? hit : null;
  }

  /** The translation, or the English when there is none. */
  textOr(english: string): string {
    return this.text(english) ?? english;
  }
}

export const EMPTY_BOOK = new TranslationBook(DEFAULT_LOCALE, new Map());

/**
 * Every translation of `sources` into `locale`, in one query. English, or nothing to look up, costs no
 * query at all. A failed read is logged and treated as "nothing translated": the page still renders,
 * in English, rather than failing.
 */
export async function loadTranslations(locale: Locale, sources: readonly SourceRef[]): Promise<TranslationBook> {
  if (locale === DEFAULT_LOCALE) return EMPTY_BOOK;

  const hashes = new Set<string>();
  for (const ref of sources) {
    if (ref.kind === "TEXT" && (typeof ref.value !== "string" || !needsTranslation(ref.value))) continue;
    if (ref.kind === "DOC" && (!isRichDoc(ref.value) || !needsTranslation(docText(ref.value)))) continue;
    hashes.add(sourceKey(ref.kind, ref.value).hash);
  }
  if (hashes.size === 0) return new TranslationBook(locale, new Map());

  const rows = await db.orm.public.ContentTranslation.where({ locale })
    .where((row) => row.sourceHash.in([...hashes]))
    .select("sourceHash", "text", "doc")
    .all()
    .toArray()
    .catch((error: unknown) => {
      console.error(
        `[i18n] the ${locale} translations could not be read, so this page is shown in English. ` +
          `Reason: ${error instanceof Error ? error.message : String(error)}`
      );
      return [] as { sourceHash: string; text: string | null; doc: JsonValue | null }[];
    });

  return new TranslationBook(locale, new Map(rows.map((row) => [row.sourceHash, { text: row.text, doc: row.doc }])));
}

/**
 * A record's translatable fields swapped for their translation — all of them or none.
 *
 * A card half in Hindi and half in English reads as a fault, so the unit is the record: when any field
 * that has English is missing a translation the record comes back untouched with `translated: false`,
 * and the caller marks it `lang="en"`. A record with nothing to translate counts as translated.
 */
export function translateRecord<T extends object>(
  book: TranslationBook,
  record: T,
  fields: readonly (keyof T)[]
): { value: T; translated: boolean } {
  if (book.locale === DEFAULT_LOCALE) return { value: record, translated: true };
  const patch: Partial<Record<keyof T, string>> = {};
  for (const field of fields) {
    const english = record[field];
    if (typeof english !== "string" || !needsTranslation(english)) continue;
    const translated = book.text(english);
    if (translated === null) return { value: record, translated: false };
    patch[field] = translated;
  }
  return { value: { ...record, ...patch }, translated: true };
}

/** The English strings of `fields` across `records`, ready for `loadTranslations`. */
export function recordSources<T extends object>(records: readonly T[], fields: readonly (keyof T)[]): SourceRef[] {
  const out: SourceRef[] = [];
  for (const record of records) {
    for (const field of fields) {
      const value = record[field];
      if (typeof value === "string" && value.trim()) out.push({ kind: "TEXT", value });
    }
  }
  return out;
}

/** Load and apply in one step, for a list on a page: one query, each record whole or English. */
export async function translateRecords<T extends object>(
  locale: Locale,
  records: readonly T[],
  fields: readonly (keyof T)[]
): Promise<{ value: T; translated: boolean }[]> {
  if (locale === DEFAULT_LOCALE) return records.map((value) => ({ value, translated: true }));
  const book = await loadTranslations(locale, recordSources(records, fields));
  return records.map((record) => translateRecord(book, record, fields));
}

/**
 * A list a record holds, such as a person's research interests, in the book's language: every entry or
 * none, for the reason `translateRecord` gives. An entry with nothing to translate is kept as written.
 */
export function translateList(book: TranslationBook, values: readonly string[]): { value: string[]; translated: boolean } {
  if (book.locale === DEFAULT_LOCALE) return { value: [...values], translated: true };
  const out: string[] = [];
  for (const english of values) {
    if (!needsTranslation(english)) {
      out.push(english);
      continue;
    }
    const translated = book.text(english);
    if (translated === null) return { value: [...values], translated: false };
    out.push(translated);
  }
  return { value: out, translated: true };
}

/** Every entry of `lists`, ready for `loadTranslations`. */
export function listSources(lists: readonly (readonly string[])[]): SourceRef[] {
  return lists.flatMap((list) => list.filter((value) => value.trim()).map((value) => ({ kind: "TEXT" as const, value })));
}

/** Whether a record has any field a language page would show translated: a person may have none. */
export function hasTranslatableFields<T extends object>(record: T, fields: readonly (keyof T)[]): boolean {
  return recordSources([record], fields).some((ref) => needsTranslation(String(ref.value)));
}

/**
 * The translations of `sources` into each of `locales` but English, in one query for all of them. A
 * failed read throws: the sitemap, its one reader, says so and lists the English pages alone.
 */
export async function loadBooks(locales: readonly Locale[], sources: readonly SourceRef[]): Promise<TranslationBook[]> {
  const wanted = locales.filter((locale) => locale !== DEFAULT_LOCALE);
  const hashes = new Set<string>();
  for (const ref of sources) {
    if (ref.kind === "TEXT" && (typeof ref.value !== "string" || !needsTranslation(ref.value))) continue;
    if (ref.kind === "DOC" && (!isRichDoc(ref.value) || !needsTranslation(docText(ref.value)))) continue;
    hashes.add(sourceKey(ref.kind, ref.value).hash);
  }
  const found = new Map<Locale, Map<string, { text: string | null; doc: unknown }>>(wanted.map((locale) => [locale, new Map()]));
  if (wanted.length > 0 && hashes.size > 0) {
    const rows = await db.orm.public.ContentTranslation.where((row) => row.sourceHash.in([...hashes]))
      .select("locale", "sourceHash", "text", "doc")
      .all()
      .toArray();
    for (const row of rows) found.get(row.locale as Locale)?.set(row.sourceHash, { text: row.text, doc: row.doc });
  }
  return wanted.map((locale) => new TranslationBook(locale, found.get(locale) ?? new Map()));
}

/**
 * For each record, the languages it reads whole in: one query for every language at once, then the
 * same test a page applies (`translateRecord`). A record with nothing to translate reads in none, as
 * its page says (`recordInLanguage`). The sitemap lists a record's language pages from this.
 */
export async function translatedLocales<T extends object>(
  locales: readonly Locale[],
  records: readonly T[],
  fields: readonly (keyof T)[]
): Promise<Locale[][]> {
  if (records.length === 0) return [];
  const books = await loadBooks(locales, recordSources(records, fields));
  return records.map((record) =>
    hasTranslatableFields(record, fields)
      ? books.filter((book) => translateRecord(book, record, fields).translated).map((book) => book.locale)
      : []
  );
}
