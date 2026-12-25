import type { RichTextStrings } from "@/components/RichText";
import { DEFAULT_LOCALE, isRtl, type Locale } from "@/lib/i18n/locales";
import type { Messages } from "@/lib/i18n/messages";

export interface Voice {
  lang: "en" | undefined;
  dir: "ltr" | undefined;
  "data-lang-frame": "" | undefined;
}

export function voiceOf(locale: Locale, english: boolean): Voice {
  if (!english || locale === DEFAULT_LOCALE) return { lang: undefined, dir: undefined, "data-lang-frame": undefined };
  return { lang: "en", dir: isRtl(locale) ? "ltr" : undefined, "data-lang-frame": "" };
}

export function richTextStrings(locale: Locale, messages: Messages): RichTextStrings | undefined {
  if (locale === DEFAULT_LOCALE) return undefined;
  const shared = messages.shared;
  return {
    ...shared.richText,
    opensInNewTab: shared.blocks.opensInNewTab,
    video: { ...shared.video, opensInNewTab: shared.blocks.opensInNewTab }
  };
}
