import "@/components/site/ds/design-system.css";

import Link from "next/link";
import { Search } from "lucide-react";

import { NightStage } from "@/components/site/ds/NightStage";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import { en } from "@/lib/i18n/messages/errors/en";

export function NotFoundStage({
  locale = DEFAULT_LOCALE,
  strings = en.notFound,
  pageLang
}: {
  locale?: Locale;
  strings?: typeof en.notFound;
  pageLang?: "en";
}) {
  return (
    <div className="ds-page">
      <NightStage mandala="page" labelledBy="not-found-title" className="ds-errp">
        <div className="ds-wrap ds-rel ds-stack ds-g24 ds-err-in">
          <span className="ds-bignum" aria-hidden="true">
            404
          </span>
          <h1 id="not-found-title" className="ds-h1" lang={pageLang} dir={pageLang ? "ltr" : undefined}>
            {strings.page.title}
          </h1>
          <p className="ds-deck" lang={pageLang} dir={pageLang ? "ltr" : undefined}>
            {strings.page.deck}
          </p>
          <form className="ds-search-box is-night" role="search" action={localizeHref("/search", locale)} method="get">
            <Search aria-hidden="true" className="ds-ic" />
            <label className="ds-sr" htmlFor="not-found-q">
              {strings.search}
            </label>
            <input id="not-found-q" type="search" name="q" placeholder={strings.search} autoComplete="off" enterKeyHint="search" />
            <button className="ds-btn is-pri" type="submit" lang={pageLang}>
              {strings.page.submit}
            </button>
          </form>
          <div className="ds-btn-row">
            <Link className="ds-btn is-pri" href={localizeHref("/", locale)} lang={pageLang}>
              {strings.page.home}
            </Link>
            <Link className="ds-btn is-gho" href={localizeHref("/craft-explorer", locale)}>
              {strings.places.craftExplorer}
            </Link>
          </div>
        </div>
      </NightStage>
    </div>
  );
}
