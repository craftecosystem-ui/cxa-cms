import "server-only";

import type { CentreRingsProps, RingPart, RingScript, RingWord } from "@/components/site/ds/drawings/CentreRings";
import { ENGLISH_CENTRE_NAME, siteNameLang } from "@/lib/i18n/centre-name";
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
  const local = messagesFor(locale).home.iitName;
  if (!translated(locale, "drawings.rings.institute") && local !== messagesFor(DEFAULT_LOCALE).home.iitName) {
    const speaker = own(locale);
    return { text: local, lang: speaker.lang, script: speaker.script };
  }
  const speaker = voice(locale, "drawings.rings.institute");
  const text = messagesFor(speaker.locale).drawings.rings.institute;
  return { text: shown(text, speaker.script), lang: speaker.lang, script: speaker.script };
}

function aim(locale: Locale, index: number): RingWord {
  const key = AIMS[index] ?? "preserve";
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
      if (piece === "{name}") {
        const speaker = own(siteNameLang(locale, name) ? DEFAULT_LOCALE : locale);
        // Set along the ring, Arabic letters come apart where they should join, and most of a name this long
        // hangs upside down: there the ring keeps the English lettering.
        if (speaker.script === "arabic") return { text: shown(ENGLISH_CENTRE_NAME, "latin"), lang: "en", script: "latin" };
        return { text: shown(name, speaker.script), lang: speaker.lang, script: speaker.script };
      }
      if (piece === "{institute}") return institute(locale);
      return { text: piece, lang: "en", script: "latin" };
    });
  return {
    label: messagesFor(label.locale).drawings.rings.label,
    labelLang: label.lang === "en" && locale !== DEFAULT_LOCALE ? "en" : undefined,
    inscription,
    nodes: AIMS.map((_, index) => aim(locale, index))
  };
}
