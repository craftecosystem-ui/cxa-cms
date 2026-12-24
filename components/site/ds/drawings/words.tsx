import "server-only";

import type { CentreRingsWords } from "@/components/site/ds/drawings/CentreRings";
import type { CraftKolamWords } from "@/components/site/ds/drawings/CraftKolam";
import type { CraftLoomWords } from "@/components/site/ds/drawings/CraftLoom";
import type { DrawingWord } from "@/components/site/ds/drawings/Word";
import { fillNodes } from "@/components/site/text-nodes";
import { fill } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, isRtl, localeTag, type Locale } from "@/lib/i18n/locales";
import { englishFallback, messagesFor, type MessageKey, type Messages } from "@/lib/i18n/messages";

export interface DrawingLabel {
  label: string;
  labelLang?: string;
}

function inEnglish(locale: Locale, key: MessageKey): boolean {
  return locale === DEFAULT_LOCALE || englishFallback(locale, key) === "en";
}

function textAt(messages: Messages, key: MessageKey): string {
  let node: unknown = messages;
  for (const part of key.split(".")) node = (node as Record<string, unknown>)[part];
  return typeof node === "string" ? node : "";
}

function shown(locale: Locale, key: MessageKey) {
  const english = inEnglish(locale, key);
  return {
    english,
    messages: messagesFor(english ? DEFAULT_LOCALE : locale),
    lang: english ? "en" : localeTag(locale),
    rtl: !english && isRtl(locale)
  };
}

function word(locale: Locale, key: MessageKey): DrawingWord {
  const { messages, lang, rtl } = shown(locale, key);
  const text = textAt(messages, key);
  return { text, plain: text, lang, rtl };
}

function named(locale: Locale, key: MessageKey, values: { name: string }): DrawingWord {
  const { english, messages, lang, rtl } = shown(locale, key);
  const template = textAt(messages, key);
  const institute = messages.home.iitName;
  const { name } = values;
  return {
    text: english ? fill(template, { name, institute }) : fillNodes(template, { name: <tspan lang="en">{name}</tspan>, institute }),
    plain: fill(template, { name: name.toUpperCase(), institute }),
    lang,
    rtl
  };
}

function labelOf(locale: Locale, key: MessageKey): DrawingLabel {
  const { english, messages } = shown(locale, key);
  return { label: textAt(messages, key), labelLang: english && locale !== DEFAULT_LOCALE ? "en" : undefined };
}

export function ringsDrawing(locale: Locale, name: string): DrawingLabel & { words: CentreRingsWords } {
  return {
    ...labelOf(locale, "drawings.rings.label"),
    words: {
      inscription: named(locale, "drawings.rings.inscription", { name }),
      artisans: word(locale, "drawings.rings.artisans"),
      designers: word(locale, "drawings.rings.designers"),
      researchers: word(locale, "drawings.rings.researchers"),
      archive: word(locale, "drawings.rings.archive")
    }
  };
}

export function loomDrawing(locale: Locale, name: string): DrawingLabel & { words: CraftLoomWords } {
  return {
    ...labelOf(locale, "drawings.loom.label"),
    words: {
      textile: word(locale, "drawings.loom.textile"),
      mud: word(locale, "drawings.loom.mud"),
      metal: word(locale, "drawings.loom.metal"),
      wood: word(locale, "drawings.loom.wood"),
      fibre: word(locale, "drawings.loom.fibre"),
      leather: word(locale, "drawings.loom.leather"),
      stone: word(locale, "drawings.loom.stone"),
      paper: word(locale, "drawings.loom.paper"),
      misc: word(locale, "drawings.loom.misc"),
      selvedge: named(locale, "drawings.loom.selvedge", { name }),
      archive: word(locale, "drawings.loom.archive"),
      documentation: word(locale, "drawings.loom.documentation"),
      research: word(locale, "drawings.loom.research"),
      design: word(locale, "drawings.loom.design"),
      ai: word(locale, "drawings.loom.ai")
    }
  };
}

export function kolamDrawing(locale: Locale): DrawingLabel & { words: CraftKolamWords } {
  return {
    ...labelOf(locale, "drawings.kolam.label"),
    words: {
      title: word(locale, "drawings.kolam.title"),
      caption: word(locale, "drawings.kolam.caption")
    }
  };
}
