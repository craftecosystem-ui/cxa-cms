"use client";

import "@/components/site/ds/design-system.css";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, TriangleAlert } from "lucide-react";

import { Mandala } from "@/components/site/ds/Mandala";
import type { ErrorBoundaryProps } from "@/components/site/ErrorPanel";
import type { ErrorStrings } from "@/components/site/LocaleFrame";
import { fill } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import { en } from "@/lib/i18n/messages/errors/en";

export function ErrorStage({
  error,
  reset,
  locale = DEFAULT_LOCALE,
  strings = en.error
}: ErrorBoundaryProps & { locale?: Locale; strings?: ErrorStrings }) {
  useEffect(() => {
    console.error("[site] render failed", error);
  }, [error]);
  const pageLang = strings.pageLang;
  return (
    <div className="ds-page">
      <section aria-labelledby="error-title" data-bleed-top="" data-splash-off="" className="ds-night ds-anim ds-errp">
        <div aria-hidden="true" className="ds-glow" />
        <Mandala size="page" />
        <div className="ds-wrap ds-rel ds-stack ds-g24 ds-err-in">
          <span className="ds-ring is-night" aria-hidden="true">
            <TriangleAlert className="ds-ic is-lg" />
          </span>
          <h1 id="error-title" className="ds-h1" lang={pageLang} dir={pageLang ? "ltr" : undefined}>
            {strings.page.title}
          </h1>
          <p className="ds-deck" lang={pageLang} dir={pageLang ? "ltr" : undefined}>
            {strings.page.deck}
          </p>
          <div className="ds-btn-row">
            <button type="button" className="ds-btn is-pri" onClick={reset}>
              <RefreshCw aria-hidden="true" className="ds-ic is-sm" />
              {strings.retry}
            </button>
            <Link className="ds-btn is-gho" href={localizeHref("/", locale)} lang={pageLang}>
              {strings.page.home}
            </Link>
          </div>
          {error.digest ? <p className="ds-meta">{fill(strings.reference, { digest: error.digest })}</p> : null}
        </div>
      </section>
    </div>
  );
}
