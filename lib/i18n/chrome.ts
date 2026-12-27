import "server-only";

import { siteNameIn } from "@/lib/i18n/centre-name";
import { loadTranslations, type SourceRef, type TranslationBook } from "@/lib/i18n/content";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import type { NavNode, SiteNavigation } from "@/lib/navigation";
import type { BrandingSettings, FooterSettings } from "@/lib/settings/schema";

/**
 * The editor-written words in the site's frame — menu labels, footer columns, the tagline, the Centre's name — in the
 * page's language, with every internal link pointing at the same language.
 *
 * One translation lookup for all of it. A label with no translation keeps its English and is marked
 * `lang: "en"` for the header and footer to render. English renders return their input untouched.
 */

export interface LocalizedChrome {
  navigation: SiteNavigation;
  footer: FooterSettings;
  branding: BrandingSettings;
  /** Footer link labels and column headings that have no translation, to mark `lang="en"`. */
  englishLabels: ReadonlySet<string>;
  taglineTranslated: boolean;
  legalNoteTranslated: boolean;
}

function navSources(nodes: readonly NavNode[], out: SourceRef[]): void {
  for (const node of nodes) {
    out.push({ kind: "TEXT", value: node.label });
    navSources(node.children, out);
  }
}

function localizeNodes(nodes: readonly NavNode[], locale: Locale, book: TranslationBook): NavNode[] {
  return nodes.map((node) => {
    const label = book.text(node.label);
    return {
      ...node,
      label: label ?? node.label,
      ...(label === null ? { lang: "en" } : {}),
      href: node.isExternal ? node.href : localizeHref(node.href, locale),
      children: localizeNodes(node.children, locale, book)
    };
  });
}

export async function localizeChrome(
  locale: Locale,
  navigation: SiteNavigation,
  footer: FooterSettings,
  branding: BrandingSettings
): Promise<LocalizedChrome> {
  if (locale === DEFAULT_LOCALE) {
    return {
      navigation,
      footer,
      branding,
      englishLabels: new Set(),
      taglineTranslated: true,
      legalNoteTranslated: true
    };
  }

  const sources: SourceRef[] = [];
  navSources(navigation.header, sources);
  navSources(navigation.footer, sources);
  navSources(navigation.utility, sources);
  for (const column of footer.columns) {
    sources.push({ kind: "TEXT", value: column.heading });
    for (const link of column.links) sources.push({ kind: "TEXT", value: link.label });
  }
  sources.push({ kind: "TEXT", value: footer.legalNote }, { kind: "TEXT", value: branding.tagline });

  const book = await loadTranslations(locale, sources);
  const englishLabels = new Set<string>();
  const translate = (english: string): string => {
    const hit = book.text(english);
    if (hit === null) englishLabels.add(english);
    return hit ?? english;
  };

  const tagline = book.text(branding.tagline);
  const legalNote = book.text(footer.legalNote);

  return {
    navigation: {
      header: localizeNodes(navigation.header, locale, book),
      footer: localizeNodes(navigation.footer, locale, book),
      utility: localizeNodes(navigation.utility, locale, book)
    },
    footer: {
      ...footer,
      legalNote: legalNote ?? footer.legalNote,
      columns: footer.columns.map((column) => ({
        ...column,
        heading: translate(column.heading),
        links: column.links.map((link) => ({
          ...link,
          label: translate(link.label),
          href: localizeHref(link.href, locale)
        }))
      }))
    },
    branding: { ...branding, siteName: siteNameIn(locale, branding.siteName), tagline: tagline ?? branding.tagline },
    englishLabels,
    taglineTranslated: tagline !== null || branding.tagline.trim().length === 0,
    legalNoteTranslated: legalNote !== null || footer.legalNote.trim().length === 0
  };
}
