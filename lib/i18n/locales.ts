/**
 * The site's languages and the one rule for their addresses.
 *
 * English stays at the bare paths, so no existing URL changes; every other language lives under its
 * code (`/hi`, `/bn`). Safe to import anywhere, client components and next.config.ts included: it holds
 * no dictionary and no data, and it imports nothing. docs/ARCHITECTURE.md §8 is the design.
 */

export interface LocaleMeta {
  /**
   * The BCP 47 tag for `<html lang>`, `hreflang` and Intl. The bare code, except where Intl would
   * guess a different script from the one the site writes (`new Intl.Locale("mni-IN").maximize()` is
   * Bengali script, `sd-IN` Devanagari), which is where the script subtag is added.
   */
  tag: string;
  /** The language's name in its own script, as the language picker shows it. */
  nativeName: string;
  /** The name in English, for the studio and for a screen reader announcing the option. */
  englishName: string;
  /** Open Graph's `og:locale`. */
  ogLocale: string;
  /** The direction its text runs, for `dir` beside `lang`. */
  dir: "ltr" | "rtl";
  /** Its ISO 15924 script, for `<html data-script>` and the script's fonts. */
  script: string;
}

/**
 * English and the 22 languages of the Eighth Schedule, by URL code. Listed here is not the same as
 * served: a language is routed only once it is in `LOCALES` below.
 */
export const LANGUAGES = {
  as: { tag: "as", nativeName: "অসমীয়া", englishName: "Assamese", ogLocale: "as_IN", dir: "ltr", script: "Beng" },
  bn: { tag: "bn", nativeName: "বাংলা", englishName: "Bengali", ogLocale: "bn_IN", dir: "ltr", script: "Beng" },
  brx: { tag: "brx", nativeName: "बर’", englishName: "Bodo", ogLocale: "brx_IN", dir: "ltr", script: "Deva" },
  doi: { tag: "doi", nativeName: "डोगरी", englishName: "Dogri", ogLocale: "doi_IN", dir: "ltr", script: "Deva" },
  en: { tag: "en", nativeName: "English", englishName: "English", ogLocale: "en_IN", dir: "ltr", script: "Latn" },
  gu: { tag: "gu", nativeName: "ગુજરાતી", englishName: "Gujarati", ogLocale: "gu_IN", dir: "ltr", script: "Gujr" },
  hi: { tag: "hi", nativeName: "हिन्दी", englishName: "Hindi", ogLocale: "hi_IN", dir: "ltr", script: "Deva" },
  kn: { tag: "kn", nativeName: "ಕನ್ನಡ", englishName: "Kannada", ogLocale: "kn_IN", dir: "ltr", script: "Knda" },
  kok: { tag: "kok", nativeName: "कोंकणी", englishName: "Konkani", ogLocale: "kok_IN", dir: "ltr", script: "Deva" },
  ks: { tag: "ks", nativeName: "کٲشُر", englishName: "Kashmiri", ogLocale: "ks_IN", dir: "rtl", script: "Arab" },
  mai: { tag: "mai", nativeName: "मैथिली", englishName: "Maithili", ogLocale: "mai_IN", dir: "ltr", script: "Deva" },
  ml: { tag: "ml", nativeName: "മലയാളം", englishName: "Malayalam", ogLocale: "ml_IN", dir: "ltr", script: "Mlym" },
  mni: { tag: "mni-Mtei", nativeName: "ꯃꯤꯇꯩꯂꯣꯟ", englishName: "Manipuri", ogLocale: "mni_IN", dir: "ltr", script: "Mtei" },
  mr: { tag: "mr", nativeName: "मराठी", englishName: "Marathi", ogLocale: "mr_IN", dir: "ltr", script: "Deva" },
  ne: { tag: "ne", nativeName: "नेपाली", englishName: "Nepali", ogLocale: "ne_IN", dir: "ltr", script: "Deva" },
  or: { tag: "or", nativeName: "ଓଡ଼ିଆ", englishName: "Odia", ogLocale: "or_IN", dir: "ltr", script: "Orya" },
  pa: { tag: "pa", nativeName: "ਪੰਜਾਬੀ", englishName: "Punjabi", ogLocale: "pa_IN", dir: "ltr", script: "Guru" },
  sa: { tag: "sa", nativeName: "संस्कृत भाषा", englishName: "Sanskrit", ogLocale: "sa_IN", dir: "ltr", script: "Deva" },
  sat: { tag: "sat", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ", englishName: "Santali", ogLocale: "sat_IN", dir: "ltr", script: "Olck" },
  sd: { tag: "sd-Arab", nativeName: "سنڌي", englishName: "Sindhi", ogLocale: "sd_IN", dir: "rtl", script: "Arab" },
  ta: { tag: "ta", nativeName: "தமிழ்", englishName: "Tamil", ogLocale: "ta_IN", dir: "ltr", script: "Taml" },
  te: { tag: "te", nativeName: "తెలుగు", englishName: "Telugu", ogLocale: "te_IN", dir: "ltr", script: "Telu" },
  ur: { tag: "ur", nativeName: "اردو", englishName: "Urdu", ogLocale: "ur_IN", dir: "rtl", script: "Arab" }
} as const satisfies Record<string, LocaleMeta>;

export type LanguageCode = keyof typeof LANGUAGES;

/**
 * The languages the site serves, English first, always. hreflang, the sitemap and the studio's
 * Translations screen list them in this order; the language picker orders its own list (the page's
 * language and English, Hindi and Bengali first, then A to Z by English name).
 *
 * Switching a language on is adding its code here, once its catalogue is complete:
 * `npm run messages-check` says when it is, and the typecheck then names the one other place that
 * must list it (the catalogue registry in lib/i18n/messages/index.ts).
 */
export const LOCALES = ["en", "hi", "bn", "as", "brx", "doi", "gu", "kn", "kok", "ks", "mai", "ml", "mni", "mr", "ne", "or", "pa", "sa", "sat", "sd", "ta", "te", "ur"] as const satisfies readonly LanguageCode[];
export type Locale = (typeof LOCALES)[number];

/** Every served language but English: the ones with a URL prefix. A tuple, so `z.enum` takes it. */
export const [, ...PREFIXED_LOCALES] = LOCALES;
export type PrefixedLocale = (typeof PREFIXED_LOCALES)[number];

export const DEFAULT_LOCALE = "en" satisfies Locale;

export const LOCALE_META: Readonly<Record<Locale, LocaleMeta>> = LANGUAGES;

/** The visitor's saved choice. Its own key, because `parsePreferences` drops keys it does not know. */
export const LANGUAGE_STORAGE_KEY = "cxa_language";

/** The same choice as a cookie, which next.config.ts reads to send an English address to the chosen language. */
export const LANGUAGE_COOKIE = "cxa_language";

/**
 * The folder every prefixed language is served from: `/hi/about` is rewritten to `/locale/hi/about`
 * (next.config.ts), and a request for the `/locale/...` address itself is sent to the public one.
 */
export const LOCALE_SEGMENT = "locale";

/**
 * Every route renders its page in the address's language (docs/ARCHITECTURE.md §8.2), except a page
 * built in the studio and served by the catch-all: its blocks follow the language only on the pages
 * listed here, and every other one is the English page inside a translated frame. The key pages own a
 * studio page for their blocks, so they are listed too; the studio's Translations screen and the
 * content script read this list.
 */
export const TRANSLATED_PAGES = [
  "/",
  "/about",
  "/research",
  "/people",
  "/contact",
  "/craft-explorer",
  "/newsletter",
  "/privacy"
] as const;

/**
 * Routes whose content is translated but which are never offered to a search engine: the newsletter's
 * confirm and unsubscribe pages, reached from a message written in the subscriber's language. Their
 * address carries a token, so they keep their `noIndex`, the English canonical and no sitemap entry or
 * alternates; only the page itself follows the language.
 */
export const PRIVATE_TRANSLATED_ROUTES = ["/newsletter/confirm", "/newsletter/unsubscribe"] as const;

export const CATCH_ALL_ROUTE = "/[...slug]";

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

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === "string" && Object.hasOwn(LANGUAGES, value);
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function isPrefixedLocale(value: unknown): value is PrefixedLocale {
  return typeof value === "string" && (PREFIXED_LOCALES as readonly string[]).includes(value);
}

/** The tag for `<html lang>`, `hreflang` and every `lang` attribute: `hi`, `mni-Mtei`. */
export function localeTag(locale: LanguageCode): string {
  return LANGUAGES[locale].tag;
}

/** The `dir` a language's markup carries, beside its `lang`: `"rtl"` for Kashmiri, Sindhi and Urdu. */
export function localeDir(locale: LanguageCode): "ltr" | "rtl" {
  return LANGUAGES[locale].dir;
}

export function isRtl(locale: LanguageCode): boolean {
  return LANGUAGES[locale].dir === "rtl";
}

/** The ISO 15924 script a language is written in here. */
export function localeScript(locale: LanguageCode): string {
  return LANGUAGES[locale].script;
}

/** Languages' English names in a sentence: "Hindi", "Hindi and Bengali", "Hindi, Bengali or Tamil". */
export function languageList(locales: readonly LanguageCode[], conjunction: "and" | "or" = "and"): string {
  const names = locales.map((locale) => LANGUAGES[locale].englishName);
  const last = names.pop();
  if (last === undefined) return "";
  return names.length > 0 ? `${names.join(", ")} ${conjunction} ${last}` : last;
}

/**
 * The public form of a path: `/locale/hi/about` → `/hi/about`. On the server, and in a page cached
 * under ISR, `usePathname()` reports the internal address a language page is rendered at; anything
 * that prints or compares a pathname reads it through this, so the server and the browser agree.
 */
export function publicPathname(pathname: string): string;
export function publicPathname(pathname: string | null): string | null;
export function publicPathname(pathname: string | null): string | null {
  if (pathname === null) return null;
  const segments = pathname.split("/");
  if (segments[1] !== LOCALE_SEGMENT || !isPrefixedLocale(segments[2])) return pathname;
  return pathname.slice(LOCALE_SEGMENT.length + 1);
}

/** The locale a path is in: its first segment when that is a served language, English otherwise. */
// Both take `null`, which is what `usePathname()` gives outside the App Router (a component rendered
// on its own, as the tests do), and read it as the English home page. Both accept the internal
// `/locale/hi/...` form as well as the public one (`publicPathname`).
export function localeOfPath(pathname: string | null): Locale {
  const first = publicPathname(pathname ?? "/").split("/")[1] ?? "";
  return isPrefixedLocale(first) ? first : DEFAULT_LOCALE;
}

/** `/hi/about` → `/about`, `/bn` → `/`, `/locale/hi/about` → `/about`. An English path comes back unchanged. */
export function stripLocale(pathname: string | null): string {
  const path = publicPathname(pathname ?? "/");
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

/**
 * A link an editor wrote inside content, on a page in `locale`: an English address goes to the page in
 * that language, and one already naming a language, or any address on an English page, stays as written.
 */
export function localizeContentHref(href: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE || !isPagePath(href)) return href;
  return isPrefixedLocale(href.split(/[/?#]/)[1]) ? href : localizeHref(href, locale);
}

export function isPrivateRoute(englishPath: string): boolean {
  return (PRIVATE_TRANSLATED_ROUTES as readonly string[]).includes(englishPath);
}

export function isTranslatedPage(path: string): boolean {
  return (TRANSLATED_PAGES as readonly string[]).includes(path);
}

/**
 * Whether a language page renders its content in the language: every route does, and the catch-all
 * does for the studio pages in `TRANSLATED_PAGES`, by the concrete path it serves.
 */
export function isTranslatedContent(route: string, path: string): boolean {
  return route !== CATCH_ALL_ROUTE || isTranslatedPage(path);
}
