import "server-only";

import type { Metadata, ResolvingMetadata } from "next";
import type { ReactNode } from "react";

import { DEFAULT_LOCALE, isTranslatedContent, isTranslatedRoute, type PrefixedLocale } from "@/lib/i18n/locales";
import { setRequestLocale } from "@/lib/i18n/request";
import { withLanguageAlternates } from "@/lib/seo";

/**
 * What every file under app/hi and app/bn is made of: the English page, rendered in another language.
 *
 * Each English route has a twin per language that imports it and wraps it with these two functions —
 * a few lines, with the English file's segment config copied as literals because Next reads those
 * statically. One file per route rather than one catch-all dispatcher is deliberate: a dispatcher
 * importing every page would put every page's client components on every Hindi and Bengali page
 * (contract §9). tests/site/site-languages.test.ts holds the twins in step with app/(site).
 *
 * A route outside `TRANSLATED_ROUTES` is still served in the language — the header, footer and menus
 * are translated — but its content is the English page, marked `lang="en"` as a whole, and its
 * metadata names the English page as canonical. Its request locale stays English, so nothing inside
 * that frame (a hero, a breadcrumb, a block) prints Hindi or Bengali under an English `lang`.
 *
 * A route in `PRIVATE_TRANSLATED_ROUTES` renders its content in the language like a translated route,
 * but its metadata keeps the English canonical and gains no alternates, as an untranslated route's does.
 */

type PageComponent<P> = (props: P) => ReactNode | Promise<ReactNode>;

interface EnglishPageModule<P> {
  generateMetadata?: (props: P, parent: ResolvingMetadata) => Metadata | Promise<Metadata>;
  metadata?: Metadata;
}

export function localizedPage<P>(locale: PrefixedLocale, englishPath: string, Page: PageComponent<P>) {
  const translated = isTranslatedContent(englishPath);
  return async function LocalizedPage(props: P) {
    setRequestLocale(translated ? locale : DEFAULT_LOCALE);
    const content = await Page(props);
    if (translated) return content;
    return (
      <div lang="en" data-lang-frame="" className="contents">
        {content}
      </div>
    );
  };
}

export function localizedMetadata<P>(locale: PrefixedLocale, englishPath: string, english: EnglishPageModule<P>) {
  const translated = isTranslatedRoute(englishPath);
  const content = isTranslatedContent(englishPath);
  return async function generateMetadata(props: P, parent: ResolvingMetadata): Promise<Metadata> {
    setRequestLocale(content ? locale : DEFAULT_LOCALE);
    const base = english.generateMetadata ? await english.generateMetadata(props, parent) : (english.metadata ?? {});
    return translated ? withLanguageAlternates(base, englishPath, locale) : base;
  };
}
