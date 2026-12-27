import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";

import { rootMetadata, rootViewport } from "@/app/root-document";
import { scriptFallbackStyle } from "@/app/script-fallbacks";
import { scriptFontClass } from "@/app/script-fonts";
import SiteLayout from "@/app/(site)/layout";
import { isPrefixedLocale, localeDir, localeScript } from "@/lib/i18n/locales";
import { setFrameLocale } from "@/lib/i18n/request";

/**
 * Every language but English: the same frame as the English site, in the language the address names
 * (docs/ARCHITECTURE.md §8). A root layout of its own, so the server renders `<html lang dir
 * data-script>` in that language.
 *
 * `/hi/about` reaches this tree as `/locale/hi/about` through the rewrite in next.config.ts, which
 * only ever names a served language; a code that is not one is a 404 here all the same.
 *
 * Nothing is prerendered per language: `generateStaticParams` returns no params, so each language's
 * page is rendered on its first request and then cached under ISR on its English page's `revalidate`.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return rootMetadata(isPrefixedLocale(lang) ? lang : undefined);
}

export const viewport: Viewport = rootViewport;

export default async function LanguageLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isPrefixedLocale(lang)) notFound();
  // The frame's language only: each page sets the language of its own content (lib/i18n/route.tsx),
  // because a layout and its page may render in either order.
  setFrameLocale(lang);
  // The script, for the faces the language is set in (docs/ARCHITECTURE.md §8); Latin is the default.
  const script = localeScript(lang);
  const fallback = scriptFallbackStyle(script, lang);
  return (
    <SiteLayout
      locale={lang}
      dir={localeDir(lang)}
      script={script === "Latn" ? undefined : script}
      htmlClassName={scriptFontClass(script)}
    >
      {fallback ? (
        <style href={`script-fallback-${fallback.key}`} precedence="medium">
          {fallback.css}
        </style>
      ) : null}
      {children}
    </SiteLayout>
  );
}
