import "server-only";

import { needsTranslation, type SourceRef, type TranslationBook } from "@/lib/i18n/content";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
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
