import type { CraftImage } from "@/lib/media/craft-imagery";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";
import { englishFallback, messagesFor, type MessageKey } from "@/lib/i18n/messages";

/** A bundled photograph as a page in `locale` shows it. */
export interface ShownCraftImage extends CraftImage {
  /** `"en"` while its title and region are still in English on another language's page. */
  lang: "en" | undefined;
}

/**
 * A bundled photograph's title (its default alt text) and region in the language, from the catalogue
 * (`shared.craftImages`, keyed by slug). Its author, licence and source stay as the licence states them.
 */
export function craftImageIn(locale: Locale, image: CraftImage): ShownCraftImage {
  const words = (messagesFor(locale).shared.craftImages as Record<string, { title: string; region: string } | undefined>)[image.slug];
  if (!words) return { ...image, lang: locale === DEFAULT_LOCALE ? undefined : "en" };
  return { ...image, title: words.title, region: words.region, lang: englishFallback(locale, `shared.craftImages.${image.slug}.title` as MessageKey) };
}
