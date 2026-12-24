import "server-only";

import { localeDir, localeTag, type Locale } from "@/lib/i18n/locales";
import { messagesFor } from "@/lib/i18n/messages";

/**
 * The one quiet line at the top of a language page whose text is partly or wholly English.
 *
 * `whole`: a route whose content is not translated, so the line always shows. Otherwise it is in the
 * HTML but hidden, and shown by CSS alone when anything inside `<main>` is an English fallback — every
 * block, record or page shown in English instead of the reader's language carries `data-lang-frame`
 * (lib/i18n/route.tsx, SectionRenderer, PersonCard, the research cards). No script, so it is right in
 * the first paint and on a page cached under ISR.
 *
 * Its own `lang` and `dir`, because it may sit inside a `lang="en"` frame. Never rendered on an
 * English page. Its caller keeps it from standing in front of a full-bleed hero: `:first-child` is a
 * DOM test, hidden or not (globals.css, `.page-top`).
 */
export function EnglishNotice({ locale, whole }: { locale: Locale; whole: boolean }) {
  const text = messagesFor(locale).common.inEnglish;
  return (
    <p
      lang={localeTag(locale)}
      dir={localeDir(locale)}
      data-english-notice=""
      className={
        whole
          ? "shell pt-4 text-xs leading-relaxed text-ink-500"
          : "shell hidden pt-4 text-xs leading-relaxed text-ink-500 [main:has([data-lang-frame])_&]:block"
      }
    >
      {whole ? text.all : text.some}
    </p>
  );
}
