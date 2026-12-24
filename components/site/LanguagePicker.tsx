"use client";

import { useContext, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, Search } from "lucide-react";

import { AccessibilityMenuClose } from "@/components/ui/AccessibilityMenu";
import { Button } from "@/components/ui/Button";
import { fillNodes } from "@/components/site/text-nodes";
import { fill, formatCount, intlLocales, plural } from "@/lib/i18n/format";
import {
  DEFAULT_LOCALE,
  LANGUAGE_STORAGE_KEY,
  LOCALES,
  LOCALE_META,
  isLocale,
  isRtl,
  localeOfPath,
  localeScript,
  localeTag,
  localizeHref,
  stripLocale,
  type LanguageCode,
  type Locale
} from "@/lib/i18n/locales";
import { en as commonEn } from "@/lib/i18n/messages/common/en";
import { cn } from "@/lib/utils";

/**
 * The site's language picker: every served language, found by typing its name in any script.
 *
 * Rendered inside the accessibility menu's panel, only while it is open (components/ui/AccessibilityMenu.tsx,
 * `language`), and on the Accessibility page. A combobox over a listbox: the search box keeps focus and
 * names the active option with `aria-activedescendant`, so the arrow keys, Home and End move through the
 * list, Enter chooses, and Escape clears the search before it closes the menu around it.
 *
 * Choosing writes the choice to this browser (no cookie, no prompt) and opens this page in that language;
 * the boot script then sends a later visit to an English address to the same page in it
 * (lib/i18n/boot.ts). Choosing English writes "en", which ends that.
 *
 * A search matches a language's own name, its English name, its code, its name in the page's language
 * and its script's name, so "Devanagari" lists every language written in it.
 */

export type LanguagePickerStrings = (typeof commonEn)["languagePicker"];

export interface LanguagePickerProps {
  /**
   * The words in the page's language. English when absent, and then counts are written in English too:
   * the Accessibility page in another language is still the English page, marked `lang="en"`.
   */
  strings?: LanguagePickerStrings;
  /** Show `strings.title` above the search box, as the menu's section label. */
  heading?: boolean;
  /** Called once a language is chosen, before the page changes. Inside the accessibility menu, it closes by itself. */
  onChosen?: () => void;
  className?: string;
}

/** Shown first, after the current language, as the design board orders them. */
const SUGGESTED: readonly LanguageCode[] = ["en", "hi", "bn"];

interface Entry {
  code: Locale;
  tag: string;
  native: string;
  english: string;
  /** Everything a search may match, folded. */
  terms: string[];
}

function fold(value: string): string {
  return value.normalize("NFC").toLowerCase();
}

function displayNames(locale: Locale, type: "language" | "script"): Intl.DisplayNames | null {
  try {
    return new Intl.DisplayNames(intlLocales(locale), { type, fallback: "none" });
  } catch {
    return null;
  }
}

function entriesFor(page: Locale): Entry[] {
  const languages = displayNames(page, "language");
  const scripts = displayNames(page, "script");
  const englishScripts = displayNames(DEFAULT_LOCALE, "script");
  return LOCALES.map((code) => {
    const meta = LOCALE_META[code];
    const tag = localeTag(code);
    const script = localeScript(code);
    const terms = [meta.nativeName, meta.englishName, code, tag, script, languages?.of(tag), scripts?.of(script), englishScripts?.of(script)]
      .filter((term): term is string => typeof term === "string" && term.length > 0)
      .map(fold);
    return { code, tag, native: meta.nativeName, english: meta.englishName, terms };
  });
}

interface Group {
  key: string;
  /** None for a search's results, which are one list. */
  label: string | null;
  entries: Entry[];
}

const byEnglishName = (a: Entry, b: Entry) => a.english.localeCompare(b.english, "en");

/** The languages a folded search matches, A to Z by English name. */
function matching(entries: readonly Entry[], search: string): Entry[] {
  return entries.filter((entry) => entry.terms.some((term) => term.includes(search))).sort(byEnglishName);
}

/** The part of `text` the search matched, marked. The text as it was when it did not match. */
function marked(text: string, query: string): ReactNode {
  if (!query) return text;
  const folded = fold(text);
  const at = folded.indexOf(query);
  if (at < 0 || folded.length !== text.length) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-sm bg-purple-700/15 text-inherit">{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}

function remember(locale: Locale) {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, locale);
  } catch {
    // Private browsing can refuse storage; the page still opens in that language.
  }
}

const idOf = (base: string, code: Locale) => `${base}-${code}`;

/** Keeps the active option in view inside the list, without scrolling anything around it. */
function reveal(list: HTMLElement | null, id: string) {
  const option = list ? document.getElementById(id) : null;
  if (!list || !option) return;
  if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
  else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
    list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
  }
}

export function LanguagePicker({ strings, heading = false, onChosen, className }: LanguagePickerProps) {
  const router = useRouter();
  const closeMenu = useContext(AccessibilityMenuClose);
  const pathname = usePathname() || "/";
  const current = localeOfPath(pathname);
  const englishPath = stripLocale(pathname);
  const words = strings ?? commonEn.languagePicker;
  const wordsLocale: Locale = strings ? current : DEFAULT_LOCALE;

  const baseId = useId();
  const inputId = `${baseId}-q`;
  const listId = `${baseId}-list`;

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Locale | null>(current);

  const entries = useMemo(() => entriesFor(current), [current]);
  const search = fold(query.trim());

  const groups = useMemo((): Group[] => {
    if (search) return [{ key: "found", label: null, entries: matching(entries, search) }];
    const first = [current, ...SUGGESTED.filter((code) => code !== current && isLocale(code))];
    const suggested = first.flatMap((code) => entries.filter((entry) => entry.code === code));
    const rest = entries.filter((entry) => !first.includes(entry.code)).sort(byEnglishName);
    return [
      { key: "suggested", label: words.suggested, entries: suggested },
      { key: "all", label: words.all, entries: rest }
    ].filter((group) => group.entries.length > 0);
  }, [search, entries, current, words.suggested, words.all]);

  const order = groups.flatMap((group) => group.entries.map((entry) => entry.code));
  const shown = order.length;

  const choose = (code: Locale) => {
    remember(code);
    onChosen?.();
    closeMenu?.();
    if (code !== current) router.push(localizeHref(englishPath, code));
  };

  const searchFor = (value: string) => {
    setQuery(value);
    // A new search lists from its first match, which is the active one.
    if (listRef.current) listRef.current.scrollTop = 0;
    const folded = fold(value.trim());
    if (!folded) {
      setActive(current);
      return;
    }
    setActive(matching(entries, folded)[0]?.code ?? null);
  };

  const showAll = () => {
    searchFor("");
    inputRef.current?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    // While a name is being composed in an input method, Enter and the arrows belong to it.
    if (event.nativeEvent.isComposing) return;
    const at = active ? order.indexOf(active) : -1;
    const last = order.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowDown") next = at < 0 || at === last ? 0 : at + 1;
    else if (event.key === "ArrowUp") next = at <= 0 ? last : at - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else if (event.key === "Enter") {
      if (!active || at < 0) return;
      event.preventDefault();
      choose(active);
      return;
    } else if (event.key === "Escape") {
      // A search is cleared first; with none, Escape reaches the menu around the picker and closes it.
      if (!query) return;
      event.preventDefault();
      event.stopPropagation();
      searchFor("");
      return;
    }
    const target = next === null ? undefined : order[next];
    if (target === undefined) return;
    event.preventDefault();
    setActive(target);
    // Only a key moves the list to the option; a finger or pointer passing over one leaves it where it is.
    reveal(listRef.current, idOf(baseId, target));
  };

  const count = search
    ? shown === 0
      ? words.noMatches
      : plural(wordsLocale, words.count, shown)
    : plural(wordsLocale, words.count, LOCALES.length);

  const option = (entry: Entry) => {
    const selected = entry.code === current;
    return (
      <li
        key={entry.code}
        id={idOf(baseId, entry.code)}
        role="option"
        aria-selected={selected}
        onClick={() => choose(entry.code)}
        // The search box keeps focus while an option is pressed, as a listbox popup's options are not stops.
        onMouseDown={(event) => event.preventDefault()}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse") setActive(entry.code);
        }}
        className={cn(
          "flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 text-sm",
          entry.code === active && "bg-surface-100",
          selected ? "text-ink-900" : "text-ink-700"
        )}
      >
        <span
          lang={entry.tag}
          dir={isRtl(entry.code) ? "rtl" : undefined}
          data-language-name=""
          className="min-w-0 flex-1 truncate font-medium"
        >
          {marked(entry.native, search)}
        </span>
        {entry.code !== DEFAULT_LOCALE ? (
          <span lang="en" className="shrink-0 text-xs text-ink-500">
            {marked(entry.english, search)}
          </span>
        ) : null}
        {selected ? <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-purple-700" /> : null}
      </li>
    );
  };

  return (
    <div className={className}>
      {/* The count sits over the box rather than in it, so a narrow panel keeps the whole placeholder. */}
      <div className="flex items-baseline justify-between gap-3">
        {heading ? <p className="field-label">{words.title}</p> : null}
        <span aria-live="polite" className="ml-auto text-xs text-ink-500">
          {count}
        </span>
      </div>

      <div className="relative mt-2">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
        <label htmlFor={inputId} className="sr-only">
          {words.find}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={shown > 0}
          aria-controls={shown > 0 ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={active && order.includes(active) ? idOf(baseId, active) : undefined}
          autoComplete="off"
          spellCheck={false}
          value={query}
          placeholder={words.placeholder}
          onChange={(event) => searchFor(event.target.value)}
          onKeyDown={onKeyDown}
          className="field-input min-h-11 pl-9"
        />
      </div>

      {shown > 0 ? (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={words.list}
          className="relative mt-2 max-h-[min(50vh,18rem)] overflow-y-auto overscroll-contain"
        >
          {search
            ? (groups[0]?.entries ?? []).map(option)
            : groups.map((group) => (
                <li key={group.key} role="presentation">
                  <p id={`${baseId}-${group.key}`} className="px-2.5 pb-1 pt-2 text-xs font-semibold text-ink-500">
                    {group.label}
                  </p>
                  <ul role="group" aria-labelledby={`${baseId}-${group.key}`}>
                    {group.entries.map(option)}
                  </ul>
                </li>
              ))}
        </ul>
      ) : (
        <div className="mt-2 rounded-md bg-surface-50 px-4 py-5 text-center">
          <p className="text-sm text-ink-700">
            {fillNodes(words.noLanguageMatches, { query: <b className="font-semibold text-ink-900">{query.trim()}</b> })}
          </p>
          <Button variant="ghost" className="mt-3" onClick={showAll}>
            {fill(words.showAll, { count: formatCount(wordsLocale, LOCALES.length) })}
          </Button>
        </div>
      )}

      <p className="mt-3 text-xs leading-relaxed text-ink-500">{words.untranslated}</p>
    </div>
  );
}
