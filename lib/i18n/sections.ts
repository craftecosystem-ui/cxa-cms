import type { SectionType } from "@prisma/client";
import type { z } from "@/lib/zod";

import { isLinkField, SECTION_SCHEMAS, translatableKind } from "@/lib/sections/schema";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import {
  docText,
  isRichDoc,
  needsTranslation,
  type RichDoc,
  type SourceKind,
  type TranslationBook
} from "@/lib/i18n/content";

/**
 * The words a reader sees in a page block, found by walking the block's schema beside its data.
 *
 * `text()` and the rich-text document tag themselves in lib/sections/schema.ts, so this needs no list
 * of fields per block and a block added later is covered the day it ships. Used by the public renderer
 * (to swap in translations) and by the studio (to list what there is to translate). Never import it
 * into a public client component: it pulls in the section schemas, which contract §9 keeps server-side.
 */

export interface SectionString {
  path: readonly (string | number)[];
  kind: SourceKind;
  value: string | RichDoc;
}

interface ZodDef {
  type: string;
  shape?: Record<string, z.ZodType>;
  element?: z.ZodType;
  innerType?: z.ZodType;
  in?: z.ZodType;
  options?: readonly z.ZodType[];
}

function defOf(schema: z.ZodType): ZodDef {
  return (schema as unknown as { _zod: { def: ZodDef } })._zod.def;
}

/** `leaf` sees every field first; when it returns true the walk does not descend into that field. */
type Leaf = (schema: z.ZodType, value: unknown, path: (string | number)[]) => boolean;

function walk(schema: z.ZodType, value: unknown, path: (string | number)[], leaf: Leaf): void {
  if (leaf(schema, value, path)) return;

  const def = defOf(schema);
  switch (def.type) {
    case "object":
      if (value && typeof value === "object" && def.shape) {
        for (const [key, child] of Object.entries(def.shape)) {
          walk(child, (value as Record<string, unknown>)[key], [...path, key], leaf);
        }
      }
      return;
    case "array":
      if (Array.isArray(value) && def.element) {
        value.forEach((item, index) => walk(def.element as z.ZodType, item, [...path, index], leaf));
      }
      return;
    case "default":
    case "prefault":
    case "optional":
    case "nullable":
    case "readonly":
    case "catch":
    case "nonoptional":
      if (def.innerType) walk(def.innerType, value, path, leaf);
      return;
    case "pipe":
      if (def.in) walk(def.in, value, path, leaf);
      return;
    case "union":
      for (const option of def.options ?? []) walk(option, value, path, leaf);
      return;
    default:
      return;
  }
}

/** Every translatable string in a block's PARSED data, in reading order, each with its path. */
export function sectionStrings(type: SectionType, data: unknown): SectionString[] {
  const schema: z.ZodType | undefined = SECTION_SCHEMAS[type];
  if (!schema) return [];
  const out: SectionString[] = [];
  walk(schema, data, [], (node, value, path) => {
    const kind = translatableKind(node);
    if (kind === "TEXT") {
      if (typeof value === "string" && needsTranslation(value)) out.push({ path, kind, value });
      return true;
    }
    if (kind === "DOC") {
      if (isRichDoc(value) && needsTranslation(docText(value))) out.push({ path, kind, value });
      return true;
    }
    return false;
  });
  const seen = new Set<string>();
  return out.filter((entry) => {
    const key = entry.path.join(".");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function setAt(target: unknown, path: readonly (string | number)[], value: unknown): unknown {
  if (path.length === 0) return value;
  const [head, ...rest] = path;
  if (Array.isArray(target)) {
    const copy = [...target];
    copy[head as number] = setAt(copy[head as number], rest, value);
    return copy;
  }
  const record = (target ?? {}) as Record<string, unknown>;
  return { ...record, [head as string]: setAt(record[head as string], rest, value) };
}

/**
 * The block's data in the book's language — every string, or none of them.
 *
 * Half a hero in Hindi is worse than all of it in English, so the block is the unit: one missing
 * translation and the data comes back as it was, `translated: false`, for the renderer to mark
 * `lang="en"`. A block with no words in it counts as translated.
 */
export function translateSectionData<T>(
  type: SectionType,
  data: T,
  book: TranslationBook
): { data: T; translated: boolean } {
  let next: unknown = data;
  for (const entry of sectionStrings(type, data)) {
    const translated = entry.kind === "TEXT" ? book.text(entry.value as string) : book.doc(entry.value);
    if (translated === null) return { data, translated: false };
    next = setAt(next, entry.path, translated);
  }
  return { data: next as T, translated: true };
}

/**
 * The block's site links pointed at `locale`: `/about` becomes `/hi/about`. External links, anchors,
 * files and non-page routes are left as typed (lib/i18n/locales.ts `localizeHref`). Run on every block
 * of a page in another language, translated or not, so a reader who follows a link stays in the language.
 */
export function localizeSectionLinks<T>(type: SectionType, data: T, locale: Locale): T {
  const schema: z.ZodType | undefined = SECTION_SCHEMAS[type];
  if (!schema || locale === DEFAULT_LOCALE) return data;
  let next: unknown = data;
  walk(schema, data, [], (node, value, path) => {
    if (!isLinkField(node)) return false;
    if (typeof value === "string" && value !== "") {
      const localized = localizeHref(value, locale);
      if (localized !== value) next = setAt(next, path, localized);
    }
    return true;
  });
  return next as T;
}
