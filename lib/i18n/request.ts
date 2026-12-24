import "server-only";

import { cache } from "react";

import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";

/**
 * The language of the page being rendered, for the code that cannot be handed it as a prop.
 *
 * Two values, because a language page can show English content:
 *
 *   • the REQUEST locale is the language the page's content renders in. `localizedPage` sets it before
 *     it calls the English page, and so does `localizedMetadata`, because Next may render a page, its
 *     metadata and its layout in parallel. On a route whose content is not translated it stays English,
 *     so nothing inside the `lang="en"` frame prints another language.
 *   • the FRAME locale is the language of the address, set by the language root layout and by the same
 *     two functions. The 404 reads it: a missing record under `/bn` is a Bengali 404 even on a route
 *     whose content is English.
 *
 * An English render never sets either and reads `en`, so English pages behave exactly as before.
 * Layout code is passed the locale explicitly rather than reading this. `cache()` scopes it to one
 * request.
 */
const store = cache((): { locale: Locale; frame: Locale } => ({ locale: DEFAULT_LOCALE, frame: DEFAULT_LOCALE }));

export function setRequestLocale(locale: Locale): void {
  store().locale = locale;
}

export function getRequestLocale(): Locale {
  return store().locale;
}

export function setFrameLocale(locale: Locale): void {
  store().frame = locale;
}

export function getFrameLocale(): Locale {
  return store().frame;
}
