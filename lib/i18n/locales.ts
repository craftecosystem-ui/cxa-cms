/**
 * The site's languages and the one rule for their addresses.
 *
 * English stays at the bare paths, so no existing URL changes; Hindi and Bengali live under `/hi` and
 * `/bn`. Safe to import anywhere, client components included: it holds no dictionary and no data.
 * docs/ARCHITECTURE.md §8 is the design.
 */

export const LOCALES = ["en", "hi", "bn"] as const;
export type Locale = (typeof LOCALES)[number];

export const PREFIXED_LOCALES = ["hi", "bn"] as const;
export type PrefixedLocale = (typeof PREFIXED_LOCALES)[number];

export const DEFAULT_LOCALE = "en" satisfies Locale;

export interface LocaleMeta {
  /** The language's name in its own script, as the switcher shows it. */
  nativeName: string;
  /** The name in English, for the studio and for a screen reader announcing the option. */
  englishName: string;
  /** Open Graph's `og:locale`. */
  ogLocale: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: { nativeName: "English", englishName: "English", ogLocale: "en_IN" },
  hi: { nativeName: "हिन्दी", englishName: "Hindi", ogLocale: "hi_IN" },
  bn: { nativeName: "বাংলা", englishName: "Bengali", ogLocale: "bn_IN" }
};

/** The visitor's saved choice. Its own key, because `parsePreferences` drops keys it does not know. */
export const LANGUAGE_STORAGE_KEY = "cxa_language";

/**
 * Routes whose page content is translated as well as the frame around it. Only these carry their own
 * canonical URL, hreflang alternates and sitemap entries in Hindi and Bengali; every other localized
 * page shows its content in English under `lang="en"` and names the English page as canonical.
 */
export const TRANSLATED_ROUTES = [
  "/",
  "/about",
  "/research",
  "/people",
  "/contact",
  "/craft-explorer",
  "/newsletter"
] as const;

/**
 * Routes whose content is translated but which are never offered to a search engine: the newsletter's
 * confirm and unsubscribe pages, reached from a message written in the subscriber's language. Their
 * address carries a token, so they keep their `noIndex`, the English canonical and no sitemap entry or
 * alternates; only the page itself follows the language.
 */
export const PRIVATE_TRANSLATED_ROUTES = ["/newsletter/confirm", "/newsletter/unsubscribe"] as const;

/**
 * First path segments that are never a page: a link to one of them is left exactly as written.
 * `/newsletter/media` is a file route under a page path, so it is matched by prefix below.
 */
const NON_PAGE_SEGMENTS = new Set([
  "api",
  "studio",
  "console",
  "preview",
  "_next",
  "email-fonts",
  "craft",
  "logos",
  "feed.xml",
  "sitemap.xml",
  "robots.txt",
  "manifest.webmanifest",
  "opengraph-image",
  "icon.svg",
  "apple-icon",
  "edge-thread.svg",
  "mandala.svg"
]);

const NON_PAGE_PREFIXES = ["/newsletter/media"];

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function isPrefixedLocale(value: unknown): value is PrefixedLocale {
  return typeof value === "string" && (PREFIXED_LOCALES as readonly string[]).includes(value);
}

/** The locale a path is in: its first segment when that is `hi` or `bn`, English otherwise. */
// Both take `null`, which is what `usePathname()` gives outside the App Router (a component rendered
// on its own, as the tests do), and read it as the English home page.
export function localeOfPath(pathname: string | null): Locale {
  const first = (pathname ?? "/").split("/")[1] ?? "";
  return isPrefixedLocale(first) ? first : DEFAULT_LOCALE;
}

/** `/hi/about` → `/about`, `/bn` → `/`. An English path comes back unchanged. */
export function stripLocale(pathname: string | null): string {
  const path = pathname ?? "/";
  const first = path.split("/")[1] ?? "";
  if (!isPrefixedLocale(first)) return path || "/";
  const rest = path.slice(first.length + 1);
  return rest.length > 0 ? rest : "/";
}

function isPagePath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  const base = path.split(/[?#]/)[0] ?? "";
  if (NON_PAGE_PREFIXES.some((prefix) => base === prefix || base.startsWith(`${prefix}/`))) return false;
  const first = base.split("/")[1] ?? "";
  if (NON_PAGE_SEGMENTS.has(first)) return false;
  const last = base.split("/").pop() ?? "";
  return !/\.[a-z0-9]{2,5}$/i.test(last);
}

/**
 * An internal page link in another language. External links, anchors, `mailto:`, files and every
 * non-page route come back unchanged, so this is safe to run over any href an editor typed.
 */
export function localizeHref(href: string, locale: Locale): string {
  if (!isPagePath(href)) return href;
  const english = stripLocale(href.split(/[?#]/)[0] ?? "/");
  const tail = href.slice((href.split(/[?#]/)[0] ?? "").length);
  if (locale === DEFAULT_LOCALE) return `${english}${tail}`;
  return `${english === "/" ? `/${locale}` : `/${locale}${english}`}${tail}`;
}

/** Whether a page's content (not only its frame) is translated, by its English path. */
export function isTranslatedRoute(englishPath: string): boolean {
  return (TRANSLATED_ROUTES as readonly string[]).includes(englishPath);
}

/** Whether a page's content renders in the reader's language: a translated route or a private one. */
export function isTranslatedContent(englishPath: string): boolean {
  return isTranslatedRoute(englishPath) || (PRIVATE_TRANSLATED_ROUTES as readonly string[]).includes(englishPath);
}

/** Languages written right to left, by code, so the list holds before they join `LOCALES`. */
const RIGHT_TO_LEFT: ReadonlySet<string> = new Set(["ur", "ks", "sd"]);

/** The `dir` a language's markup carries, beside its `lang`: `"rtl"` for Urdu, Kashmiri and Sindhi. */
export function localeDir(locale: Locale): "ltr" | "rtl" {
  return RIGHT_TO_LEFT.has(locale) ? "rtl" : "ltr";
}
