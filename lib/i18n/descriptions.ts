import {
  docText,
  isRichDoc,
  needsTranslation,
  type RichDoc,
  type SourceRef,
  type TranslationBook
} from "@/lib/i18n/content";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { readAreaBody, type AreaBody } from "@/lib/research/at-a-glance";
import { parseRichText } from "@/lib/richtext";

/**
 * A record's description on a language page: a unit of its own, looked up by its English as the page
 * reads it (docs/ARCHITECTURE.md §8.2).
 *
 * It is never one of RECORD_FIELDS. A card is a title and a summary, and they stay translated while
 * the description, until it is translated too, shows in English marked `lang="en"`. The page, the
 * studio's Translations screen and the data script all read it through `readDescription` and take its
 * sources from that reading, so the three hash the same document. A research area's At a glance card
 * is read out of the document first and looked up line by line, its note, labels and values as text:
 * its parser finds it by an English heading, which a translated document would not have.
 */
export function readDescription(value: unknown, card = false): AreaBody {
  return card ? readAreaBody(value) : { body: parseRichText(value), glance: null };
}

function wordsOf(description: AreaBody): RichDoc | null {
  const { body } = description;
  return body && isRichDoc(body) && needsTranslation(docText(body)) ? body : null;
}

/** What a language page looks the description up by, ready for `loadTranslations`. */
export function descriptionSources(description: AreaBody): SourceRef[] {
  const out: SourceRef[] = [];
  const body = wordsOf(description);
  if (body) out.push({ kind: "DOC", value: body });
  const { glance } = description;
  if (glance) {
    for (const line of [glance.note, ...glance.facts.flatMap((fact) => [fact.label, fact.value])]) {
      if (line && needsTranslation(line)) out.push({ kind: "TEXT", value: line });
    }
  }
  return out;
}

/** The description in the book's language, whole, or the English with `translated: false`. */
export function translateDescription(
  book: TranslationBook,
  description: AreaBody
): { value: AreaBody; translated: boolean } {
  if (book.locale === DEFAULT_LOCALE) return { value: description, translated: true };
  const untouched = { value: description, translated: false };
  const english = wordsOf(description);
  let body = description.body;
  if (english) {
    body = parseRichText(book.doc(english));
    if (!body) return untouched;
  }
  const line = (text: string): string | null => (needsTranslation(text) ? book.text(text) : text);
  let glance = description.glance;
  if (glance) {
    const note = glance.note === null ? null : line(glance.note);
    if (glance.note !== null && note === null) return untouched;
    const facts = [];
    for (const fact of glance.facts) {
      const label = line(fact.label);
      const value = line(fact.value);
      if (label === null || value === null) return untouched;
      facts.push({ label, value });
    }
    glance = { note, facts };
  }
  return { value: { body, glance }, translated: true };
}
