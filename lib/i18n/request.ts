import "server-only";

import { cache } from "react";

import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";

/**
 * The language of the page being rendered, for the code that cannot be handed it as a prop.
 *
 * Each `/hi/*` and `/bn/*` page file sets it before it calls the English page, and so does its
 * `generateMetadata`, because Next may render a page, its metadata and its layout in parallel. An
 * English render never sets it and reads `en`, so English pages behave exactly as before. Layout code
 * is passed the locale explicitly rather than reading this. `cache()` scopes it to one request.
 */
const store = cache((): { locale: Locale } => ({ locale: DEFAULT_LOCALE }));

export function setRequestLocale(locale: Locale): void {
  store().locale = locale;
}

export function getRequestLocale(): Locale {
  return store().locale;
}
