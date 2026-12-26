import "server-only";

import { loadTranslations, needsTranslation, type SourceRef, type TranslationBook } from "@/lib/i18n/content";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";
import { voiceOf, type Voice } from "@/lib/i18n/voice";

/** A line a record holds on its own, such as a caption, a place or a speaker's role, as a page shows it. */
export interface Line {
  text: string;
  /** The line is still in English on another language's page. */
  english: boolean;
  voice: Voice;
}

/** A line in the book's language, or its English marked so. */
export function lineIn(book: TranslationBook, english: string): Line {
  const text = needsTranslation(english) ? book.text(english) : english;
  const untranslated = book.locale !== DEFAULT_LOCALE && text === null;
  return { text: text ?? english, english: untranslated, voice: voiceOf(book.locale, untranslated) };
}

/** `lineIn` for a line a record may leave empty, which shows nothing. */
export function maybeLine(book: TranslationBook, english: string | null | undefined): Line | null {
  const value = english?.trim();
  return value ? lineIn(book, value) : null;
}

/** The lines, ready for `loadTranslations`. */
export function lineSources(values: readonly (string | null | undefined)[]): SourceRef[] {
  return values.flatMap((value) => (value?.trim() ? [{ kind: "TEXT" as const, value: value.trim() }] : []));
}

/** What a card or a hero reads from a picture: its description, which a screen reader announces. */
interface Described {
  altText?: string | null;
}

/**
 * A picture with its description in the book's language, where it is translated.
 *
 * An alt text has no `lang` of its own, so an untranslated one is left as written. A photograph an
 * editor framed in its place for one screen is a picture of its own: `picturesIn` translates those.
 */
export function pictureIn<T extends Described | null | undefined>(book: TranslationBook, picture: T): T {
  if (!picture || book.locale === DEFAULT_LOCALE) return picture;
  const altText = maybeLine(book, picture.altText);
  return altText && !altText.english ? ({ ...picture, altText: altText.text } as T) : picture;
}

/** The pictures' descriptions, ready for `loadTranslations`. */
export function pictureSources(pictures: readonly (Described | null | undefined)[]): SourceRef[] {
  return lineSources(pictures.map((picture) => picture?.altText));
}

/**
 * The photographs a page's framings name for other screens (`framingAssets`), each with its
 * description in the language. One lookup, and none on English or when nothing is framed.
 */
export async function picturesIn<M extends Record<string, Described | undefined>>(locale: Locale, pictures: M): Promise<M> {
  const values = Object.values(pictures);
  if (locale === DEFAULT_LOCALE || values.length === 0) return pictures;
  const book = await loadTranslations(locale, pictureSources(values));
  return Object.fromEntries(Object.entries(pictures).map(([id, picture]) => [id, pictureIn(book, picture)])) as M;
}
