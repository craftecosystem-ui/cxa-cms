"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Languages } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  LANGUAGE_STORAGE_KEY,
  LOCALES,
  LOCALE_META,
  localeOfPath,
  localizeHref,
  stripLocale,
  type Locale
} from "@/lib/i18n/locales";
import type { en as commonEn } from "@/lib/i18n/messages/common/en";

/**
 * The header's language switcher: English, हिन्दी, বাংলা.
 *
 * Each option is a link to THIS page in that language, so it works with no script, can be opened in a
 * new tab, and is announced as what it is. Choosing one writes the choice to this browser (no cookie,
 * no prompt), and the boot script in the site layout sends a later visit to an English address to the
 * same page in that language (lib/i18n/boot.ts). Choosing English writes "en", which ends that.
 *
 * The options are rendered only while the menu is open: their names are in Devanagari and Bengali
 * script, and drawing them would make every English page download those fonts.
 */

export interface LanguageMenuProps {
  strings: (typeof commonEn)["languageMenu"];
  betaLabel: string;
  showBeta: boolean;
}

const CODE: Record<Locale, string> = { en: "EN", hi: "HI", bn: "BN" };

export function LanguageMenu({ strings, betaLabel, showBeta }: LanguageMenuProps) {
  const pathname = usePathname() || "/";
  const current = localeOfPath(pathname);
  const english = stripLocale(pathname);

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const panelId = useId();
  const titleId = useId();

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  const [shownPath, setShownPath] = useState(pathname);
  if (pathname !== shownPath) {
    setShownPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>("a")?.focus();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && rootRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!open || event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    close(true);
  };

  const remember = (locale: Locale) => {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, locale);
    } catch {
      // Private browsing can refuse storage; the link still goes to the page in that language.
    }
  };

  return (
    <div ref={rootRef} className="relative inline-block" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => (open ? close(false) : setOpen(true))}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-ink-700 transition hover:bg-surface-100 hover:text-ink-900"
      >
        <Languages aria-hidden="true" className="h-4 w-4" />
        <span aria-hidden="true" className="text-xs font-semibold tracking-wide">
          {CODE[current]}
        </span>
        <span className="sr-only">
          {strings.trigger}: <span lang={current}>{LOCALE_META[current].nativeName}</span>
        </span>
      </button>

      {open ? (
        <div
          id={panelId}
          role="group"
          aria-labelledby={titleId}
          className="absolute left-1/2 top-full z-70 mt-2 w-64 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg border border-line-200 bg-card p-2 shadow-panel"
        >
          <p id={titleId} className="px-2 pb-1.5 pt-1 text-xs font-semibold text-ink-500">
            {strings.title}
          </p>
          <ul ref={listRef} className="flex flex-col gap-0.5">
            {LOCALES.map((locale) => {
              const active = locale === current;
              const meta = LOCALE_META[locale];
              return (
                <li key={locale}>
                  <Link
                    href={localizeHref(english, locale)}
                    hrefLang={locale}
                    lang={locale}
                    aria-current={active ? "true" : undefined}
                    onClick={() => remember(locale)}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-md px-2.5 py-2 text-sm transition",
                      active ? "bg-purple-700/10 text-ink-900" : "text-ink-700 hover:bg-surface-100 hover:text-ink-900"
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{meta.nativeName}</span>
                      {locale !== "en" ? (
                        <span lang="en" className="block text-xs text-ink-500">
                          {meta.englishName}
                        </span>
                      ) : null}
                    </span>
                    {showBeta && locale !== "en" ? (
                      <span className="rounded-full border border-gold-500/40 bg-gold-500/10 px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide text-ink-700">
                        {betaLabel}
                      </span>
                    ) : null}
                    {active ? <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-purple-700" /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="border-t border-line-200 px-2 pb-1 pt-2 text-xs leading-relaxed text-ink-500">
            {showBeta ? `${strings.betaNote} ` : ""}
            {strings.remembered}
          </p>
        </div>
      ) : null}
    </div>
  );
}
