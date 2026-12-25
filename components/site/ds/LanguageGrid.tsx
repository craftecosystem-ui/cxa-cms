"use client";

import "@/components/site/ds/design-system.css";

import { useId, useState } from "react";
import { Check, Search } from "lucide-react";

import { LANGUAGE_ENTRIES, fold, matching, remember } from "@/components/site/LanguagePicker";
import { fill, formatCount } from "@/lib/i18n/format";
import { isRtl, localizeHref, type Locale } from "@/lib/i18n/locales";

export interface LanguageGridStrings {
  find: string;
  placeholder: string;
  list: string;
  found: string;
  noLanguageMatches: string;
}

export interface LanguageGridProps {
  current: Locale;
  path: string;
  strings: LanguageGridStrings;
  lang?: string;
}

export function LanguageGrid({ current, path, strings, lang }: LanguageGridProps) {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const search = fold(query.trim());
  const shown = matching(search);
  return (
    <>
      <div className="ds-search-box is-sm" role="search" lang={lang}>
        <Search aria-hidden="true" className="ds-ic is-sm" />
        <label className="ds-sr" htmlFor={inputId}>
          {strings.find}
        </label>
        <input
          id={inputId}
          type="search"
          autoComplete="off"
          spellCheck={false}
          placeholder={strings.placeholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <p className="ds-sr" role="status" lang={lang}>
        {search ? fill(strings.found, { count: formatCount(current, shown.length), total: formatCount(current, LANGUAGE_ENTRIES.length) }) : ""}
      </p>
      {shown.length > 0 ? (
        <ul className="ds-lang-grid" aria-label={strings.list}>
          {shown.map((entry) => {
            const on = entry.code === current;
            return (
              <li key={entry.code}>
                <a
                  href={localizeHref(path, entry.code)}
                  hrefLang={entry.tag}
                  aria-current={on ? "true" : undefined}
                  onClick={() => remember(entry.code)}
                >
                  <span className="ds-ln" lang={entry.tag} dir={isRtl(entry.code) ? "rtl" : undefined}>
                    {entry.native}
                  </span>
                  <span className="ds-le" lang="en">
                    {entry.english}
                  </span>
                  {on ? <Check aria-hidden="true" className="ds-ic is-sm" /> : null}
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="ds-help" lang={lang}>
          {fill(strings.noLanguageMatches, { query: query.trim() })}
        </p>
      )}
    </>
  );
}
