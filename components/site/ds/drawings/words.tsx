import "server-only";

import type { CentreRingsProps, RingPart, RingScript, RingWord } from "@/components/site/ds/drawings/CentreRings";
import { DEFAULT_LOCALE, isRtl, localeTag, type Locale } from "@/lib/i18n/locales";
import { englishFallback, messagesFor, type MessageKey } from "@/lib/i18n/messages";

const AIMS = ["preserve", "understand", "discover", "create", "connect"] as const;

interface Voice {
  lang: string;
  script: RingScript;
  locale: Locale;
}

function translated(locale: Locale, key: MessageKey): boolean {
  return locale !== DEFAULT_LOCALE && englishFallback(locale, key) !== "en";
}

function own(locale: Locale): Voice {
  if (locale === DEFAULT_LOCALE) return { lang: "en", script: "latin", locale: DEFAULT_LOCALE };
  return { lang: localeTag(locale), script: isRtl(locale) ? "arabic" : "indic", locale };
}

function voice(locale: Locale, key: MessageKey): Voice {
  return own(translated(locale, key) ? locale : DEFAULT_LOCALE);
}

function shown(text: string, script: RingScript): string {
  return script === "latin" ? text.toLocaleUpperCase("en") : text;
}

function institute(locale: Locale): RingPart {
  if (!translated(locale, "drawings.rings.institute") && translated(locale, "home.iitName")) {
    const speaker = own(locale);
    return { text: messagesFor(locale).home.iitName, lang: speaker.lang, script: speaker.script };
  }
  const speaker = voice(locale, "drawings.rings.institute");
  const text = messagesFor(speaker.locale).drawings.rings.institute;
  return { text: shown(text, speaker.script), lang: speaker.lang, script: speaker.script };
}

function aim(locale: Locale, index: number): RingWord {
  const key = AIMS[index] ?? "preserve";
  const story = `home.story.enables.${index}.verb` as MessageKey;
  if (!translated(locale, `drawings.rings.aims.${key}`) && translated(locale, story)) {
    const speaker = own(locale);
    const verb = messagesFor(locale).home.story.enables[index]?.verb ?? "";
    return { text: verb, lang: speaker.lang, script: speaker.script };
  }
  const speaker = voice(locale, `drawings.rings.aims.${key}`);
  const text = messagesFor(speaker.locale).drawings.rings.aims[key];
  return { text: shown(text, speaker.script), lang: speaker.lang, script: speaker.script };
}

export function ringsDrawing(locale: Locale, name: string): Omit<CentreRingsProps, "className"> {
  const template = voice(locale, "drawings.rings.inscription");
  const label = voice(locale, "drawings.rings.label");
  const inscription: RingPart[] = messagesFor(template.locale)
    .drawings.rings.inscription.split(/(\{name\}|\{institute\})/)
    .filter((piece) => piece.length > 0)
    .map((piece): RingPart => {
      if (piece === "{name}") return { text: shown(name, "latin"), lang: "en", script: "latin" };
      if (piece === "{institute}") return institute(locale);
      return { text: piece, lang: template.lang, script: "latin" };
    });
  return {
    label: messagesFor(label.locale).drawings.rings.label,
    labelLang: label.lang === "en" && locale !== DEFAULT_LOCALE ? "en" : undefined,
    inscription,
    nodes: AIMS.map((_, index) => aim(locale, index))
  };
}
