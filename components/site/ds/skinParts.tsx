import type { ReactNode } from "react";

import { blockFrame, type SkinBlock } from "@/components/sections/SectionRenderer";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { safeHref } from "@/lib/safe-href";
import { parseSectionData, type SectionPayloads } from "@/lib/sections/schema";

export function dataOf<T extends keyof SectionPayloads>(block: SkinBlock, type: T): SectionPayloads[T] | null {
  if (block.localized) return block.localized as SectionPayloads[T];
  const parsed = parseSectionData(type, block.section.data);
  return parsed.ok ? (parsed.data as SectionPayloads[T]) : null;
}

export function linkHref(raw: string, locale: Locale): string | null {
  const safe = safeHref(raw);
  if (!safe) return null;
  return safe.startsWith("/") ? localizeHref(safe, locale) : safe;
}

export function words(block: SkinBlock, text: string): ReactNode {
  const trimmed = text.trim();
  if (!trimmed) return null;
  return block.english ? <span {...blockFrame(block)}>{trimmed}</span> : trimmed;
}
