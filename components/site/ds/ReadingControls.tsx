"use client";

import "@/components/site/ds/design-system.css";

import { useId } from "react";

import { usePreferences } from "@/components/providers/PreferencesProvider";
import type { en as chromeEn } from "@/lib/i18n/messages/chrome/en";
import type { ThemeChoice } from "@/lib/preferences";

const THEMES: readonly ThemeChoice[] = ["light", "dark", "system"];
const SWITCHES = ["reducedMotion", "largerText", "highContrast"] as const;

export interface ReadingControlsProps {
  id: string;
  heading: string;
  meta: string;
  lang?: string;
  strings: (typeof chromeEn)["accessibility"];
  stringsLang?: string;
}

export function ReadingControls({ id, heading, meta, lang, strings, stringsLang }: ReadingControlsProps) {
  const { preferences, setPreference, setTheme } = usePreferences();
  const base = useId();
  const headingId = `${base}-h`;
  const themeId = `${base}-theme`;
  return (
    <section id={id} data-anchor="" className="ds-card ds-pad-l ds-stack ds-g16 ds-a11y-panel" aria-labelledby={headingId}>
      <div className="ds-row ds-between ds-wrapr ds-g8">
        <h2 id={headingId} className="ds-h4" lang={lang}>
          {heading}
        </h2>
        <span className="ds-meta" lang={lang}>
          {meta}
        </span>
      </div>
      <div className="ds-stack ds-g8" lang={stringsLang}>
        <span id={themeId} className="ds-label">
          {strings.theme}
        </span>
        <div className="ds-seg" role="group" aria-labelledby={themeId}>
          {THEMES.map((theme) => (
            <button key={theme} type="button" aria-pressed={preferences.theme === theme} onClick={() => setTheme(theme)}>
              {strings.themes[theme]}
            </button>
          ))}
        </div>
      </div>
      {SWITCHES.map((key) => {
        const words = strings[key];
        return (
          <div key={key} className="ds-tgl-row" lang={stringsLang}>
            <span className="ds-stack ds-g4">
              <span id={`${base}-${key}`} className="ds-label">
                {words.label}
              </span>
              <span id={`${base}-${key}-d`} className="ds-small ds-muted">
                {words.description}
              </span>
            </span>
            <button
              type="button"
              role="switch"
              className="ds-tgl"
              aria-checked={preferences[key]}
              aria-labelledby={`${base}-${key}`}
              aria-describedby={`${base}-${key}-d`}
              onClick={() => setPreference(key, !preferences[key])}
            >
              <span />
            </button>
          </div>
        );
      })}
    </section>
  );
}
