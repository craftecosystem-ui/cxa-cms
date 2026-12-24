import "server-only";

import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { EnglishNotice } from "@/components/site/EnglishNotice";
import {
  DEFAULT_LOCALE,
  isPrefixedLocale,
  isRtl,
  isTranslatedContent,
  isTranslatedRoute,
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
 * A route outside `TRANSLATED_ROUTES` is still served in the language — the header, footer and menus
 * are translated — but its content is the English page, marked `lang="en"` as a whole, and its
 * metadata names the English page as canonical. Its request locale stays English, so nothing inside
 * that frame (a hero, a breadcrumb, a block) prints another language under an English `lang`.
 *
 * A route in `PRIVATE_TRANSLATED_ROUTES` renders its content in the language like a translated route,
 * but its metadata keeps the English canonical and gains no alternates, as an untranslated route's does.
 *
 * Every language page opens with one quiet line saying that its text is in English (an untranslated
 * route), or, shown only when part of it is, that some of it is (components/site/EnglishNotice.tsx).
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
async function enter<P>(props: LocalizedProps<P>, englishPath: string): Promise<{ locale: PrefixedLocale; english: P }> {
  const { lang, ...params } = await props.params;
  if (!isPrefixedLocale(lang)) notFound();
  setFrameLocale(lang);
  setRequestLocale(isTranslatedContent(englishPath) ? lang : DEFAULT_LOCALE);
  return { locale: lang, english: { ...props, params: Promise.resolve(params) } as unknown as P };
}

export function localizedPage<P>(englishPath: string, Page: PageComponent<P>) {
  const translated = isTranslatedContent(englishPath);
  const noticeHere = !BUILT_FROM_BLOCKS.has(englishPath);
  return async function LocalizedPage(props: LocalizedProps<P>) {
    const { locale, english } = await enter(props, englishPath);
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
  const translated = isTranslatedRoute(englishPath);
  return async function generateMetadata(props: LocalizedProps<P>, parent: ResolvingMetadata): Promise<Metadata> {
    const { locale, english: englishProps } = await enter(props, englishPath);
    const base = english.generateMetadata ? await english.generateMetadata(englishProps, parent) : (english.metadata ?? {});
    return translated ? withLanguageAlternates(base, englishPath, locale) : base;
  };
}
