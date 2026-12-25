import "server-only";

import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { EnglishNotice } from "@/components/site/EnglishNotice";
import {
  CATCH_ALL_ROUTE,
  DEFAULT_LOCALE,
  isPrefixedLocale,
  isRtl,
  isTranslatedContent,
  type PrefixedLocale
} from "@/lib/i18n/locales";
import { setFrameLocale, setRequestLocale } from "@/lib/i18n/request";
import { withLanguageAlternates } from "@/lib/seo";

/**
 * What every file under app/locale/[lang] is made of: the English page, rendered in the language the
 * address names (`params.lang`).
 *
 * Each English route has ONE language page that imports it and wraps it with these two functions — a
 * few lines, with the English file's segment config copied as literals because Next reads those
 * statically. One file per route rather than one catch-all dispatcher is deliberate: a dispatcher
 * importing every page would put every page's client components on every language page (contract §9).
 * tests/site/site-languages.test.ts holds the tree in step with app/(site).
 *
 * Every route renders its content in the language: the interface in the language's words, and each
 * record field without a translation in English under its own `lang="en"` (lib/i18n/voice.ts). The
 * one exception is a studio page served by the catch-all and not in `TRANSLATED_PAGES`: it is the
 * English page, marked `lang="en"` as a whole, with its request locale left English, so nothing inside
 * that frame prints another language under an English `lang`. Whether a language page is a page of
 * its own for search engines is lib/seo.ts's decision (`withLanguageAlternates`).
 *
 * Every language page opens with one quiet line saying that its text is in English (the English
 * studio page), or, shown only when part of it is, that some of it is (components/site/EnglishNotice.tsx).
 * The routes built from page blocks leave that line to SectionRenderer, which places it after a
 * full-bleed hero rather than in front of it.
 */

type PageComponent<P> = (props: P) => ReactNode | Promise<ReactNode>;

type ParamsOf<P> = P extends { params: Promise<infer R> } ? R : Record<never, never>;

/** The English page's props, with the language added to its params. */
export type LocalizedProps<P> = Omit<P, "params"> & { params: Promise<ParamsOf<P> & { lang: string }> };

interface EnglishPageModule<P> {
  generateMetadata?: (props: P, parent: ResolvingMetadata) => Metadata | Promise<Metadata>;
  metadata?: Metadata;
}

/** The routes whose body is a list of page blocks, where SectionRenderer writes the English line. */
const BUILT_FROM_BLOCKS: ReadonlySet<string> = new Set(["/", "/about", "/[...slug]"]);

/**
 * The language from the params, set for the request, and the params the English page expects. A code
 * that is not served is a 404, though the rewrite in next.config.ts never sends one here.
 */
async function enter<P>(
  props: LocalizedProps<P>,
  englishPath: string
): Promise<{ locale: PrefixedLocale; english: P; translated: boolean }> {
  const { lang, ...params } = await props.params;
  if (!isPrefixedLocale(lang)) notFound();
  const slug = (params as { slug?: unknown }).slug;
  const path = englishPath === CATCH_ALL_ROUTE && Array.isArray(slug) ? `/${slug.join("/")}` : englishPath;
  const translated = isTranslatedContent(englishPath, path);
  setFrameLocale(lang);
  setRequestLocale(translated ? lang : DEFAULT_LOCALE);
  return { locale: lang, english: { ...props, params: Promise.resolve(params) } as unknown as P, translated };
}

export function localizedPage<P>(englishPath: string, Page: PageComponent<P>) {
  const noticeHere = !BUILT_FROM_BLOCKS.has(englishPath);
  return async function LocalizedPage(props: LocalizedProps<P>) {
    const { locale, english, translated } = await enter(props, englishPath);
    const content = await Page(english);
    const notice = noticeHere ? <EnglishNotice locale={locale} whole={!translated} /> : null;
    if (translated) {
      return (
        <>
          {notice}
          {content}
        </>
      );
    }
    return (
      <>
        {notice}
        <div lang="en" dir={isRtl(locale) ? "ltr" : undefined} data-lang-frame="" className="contents">
          {content}
        </div>
      </>
    );
  };
}

export function localizedMetadata<P>(englishPath: string, english: EnglishPageModule<P>) {
  const concrete = !englishPath.includes("[");
  return async function generateMetadata(props: LocalizedProps<P>, parent: ResolvingMetadata): Promise<Metadata> {
    const { locale, english: englishProps } = await enter(props, englishPath);
    const base = english.generateMetadata ? await english.generateMetadata(englishProps, parent) : (english.metadata ?? {});
    return concrete ? withLanguageAlternates(base, englishPath, locale) : base;
  };
}
