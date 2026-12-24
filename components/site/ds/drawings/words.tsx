import "server-only";

import type { CentreRingsProps, RingPart, RingScript, RingWord } from "@/components/site/ds/drawings/CentreRings";
import { DEFAULT_LOCALE, isRtl, localeTag, type Locale } from "@/lib/i18n/locales";
import { englishFallback, messagesFor, type MessageKey } from "@/lib/i18n/messages";

function inEnglish(locale: Locale, key: MessageKey): boolean {
  return locale === DEFAULT_LOCALE || englishFallback(locale, key) === "en";
}

function own(locale: Locale): { lang: string; script: RingScript; locale: Locale } {
  if (locale === DEFAULT_LOCALE) return { lang: "en", script: "latin", locale: DEFAULT_LOCALE };
  return { lang: localeTag(locale), script: isRtl(locale) ? "arabic" : "indic", locale };
}

function voice(locale: Locale, key: MessageKey): { lang: string; script: RingScript; locale: Locale } {
  return own(inEnglish(locale, key) ? DEFAULT_LOCALE : locale);
}

function shown(text: string, script: RingScript): string {
  return script === "latin" ? text.toLocaleUpperCase("en") : text;
}

export function ringsDrawing(locale: Locale, name: string): Omit<CentreRingsProps, "className"> {
  const template = voice(locale, "drawings.rings.inscription");
  const institute = voice(locale, "home.iitName");
  const nodes = own(locale);
  const label = voice(locale, "drawings.rings.label");
  const inscription: RingPart[] = messagesFor(template.locale)
    .drawings.rings.inscription.split(/(\{name\}|\{institute\})/)
    .filter((piece) => piece.length > 0)
    .map((piece): RingPart => {
      if (piece === "{name}") return { text: shown(name, "latin"), lang: "en", script: "latin" };
      if (piece === "{institute}") {
        const text = messagesFor(institute.locale).home.iitName;
        return { text: shown(text, institute.script), lang: institute.lang, script: institute.script };
      }
      return { text: piece, lang: template.lang, script: "latin" };
    });
  const words: RingWord[] = messagesFor(nodes.locale).home.story.enables.map((aim) => ({
    text: shown(aim.verb, nodes.script),
    lang: nodes.lang,
    script: nodes.script
  }));
  return {
    label: messagesFor(label.locale).drawings.rings.label,
    labelLang: label.lang === "en" && locale !== DEFAULT_LOCALE ? "en" : undefined,
    inscription,
    nodes: words
  };
}
