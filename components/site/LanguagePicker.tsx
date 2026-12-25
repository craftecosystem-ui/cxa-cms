"use client";

import { useContext, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, Search, X } from "lucide-react";

import { AccessibilityMenuClose } from "@/components/ui/AccessibilityMenu";
import { Button } from "@/components/ui/Button";
import { fillNodes } from "@/components/site/text-nodes";
import { fill, formatCount, plural } from "@/lib/i18n/format";
import {
  DEFAULT_LOCALE,
  LANGUAGE_COOKIE,
  LANGUAGE_STORAGE_KEY,
  LOCALES,
  LOCALE_META,
  isRtl,
  localeOfPath,
  localeTag,
  localizeHref,
  stripLocale,
  type LanguageCode,
  type Locale
} from "@/lib/i18n/locales";
import { en as commonEn } from "@/lib/i18n/messages/common/en";
import { en as sharedEn } from "@/lib/i18n/messages/shared/en";
import { cn } from "@/lib/utils";

/**
 * The site's language picker, as the approved board draws it ("Accessibility menu, with Language"):
 * every served language in one list, each named in its own script with its English name beside it,
 * the current one tinted and ticked, and a search that matches the start of either name or the code.
 *
 * Rendered inside the accessibility menu's panel, only while it is open (components/ui/AccessibilityMenu.tsx,
 * `language`), and on the Accessibility page. A combobox over a listbox: the search box keeps focus and
 * names the active option with `aria-activedescendant`, so the arrow keys, Home and End move through the
 * list, Enter chooses, and Escape clears the search before it closes the menu around it.
 *
 * Choosing applies at once. It is kept in this browser, like the menu's other settings, and in the
 * `cxa_language` cookie, which next.config.ts reads to send a later request for an English address to
 * the same page in that language before any page is rendered. Choosing English writes "en", which ends that.
 */

export type LanguagePickerStrings = (typeof commonEn)["languagePicker"] & { clear: string };

const ENGLISH_STRINGS: LanguagePickerStrings = { ...commonEn.languagePicker, clear: sharedEn.select.clearSearch };

export interface LanguagePickerProps {
  /**
   * The words in the page's language. English when absent, and then counts are written in English too:
   * the Accessibility page in another language is still the English page, marked `lang="en"`.
   */
  strings?: LanguagePickerStrings;
  /** Show the section label and its help line above the search box, as the menu does. */
  heading?: boolean;
  /** Add the line that says untranslated pages stay in English, as the Accessibility page does. */
  note?: boolean;
  /** Called once a language is chosen, before the page changes. Inside the accessibility menu, it closes by itself. */
  onChosen?: () => void;
  className?: string;
}

/** Listed first, in this order; the rest follow A to Z by English name. */
const FIRST: readonly LanguageCode[] = ["en", "hi", "bn"];

const YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

export interface LanguageEntry {
  code: Locale;
  tag: string;
  native: string;
  english: string;
  /** What a search matches the start of, folded: the two names and the code. */
  terms: string[];
}

export function fold(value: string): string {
  return value.normalize("NFC").toLowerCase();
}

export const LANGUAGE_ENTRIES: readonly LanguageEntry[] = (() => {
  const all = LOCALES.map((code): LanguageEntry => {
    const meta = LOCALE_META[code];
    return {
      code,
      tag: localeTag(code),
      native: meta.nativeName,
      english: meta.englishName,
      terms: [meta.nativeName, meta.englishName, code].map(fold)
    };
  });
  const first = FIRST.flatMap((code) => all.filter((entry) => entry.code === code));
  const rest = all.filter((entry) => !first.includes(entry)).sort((a, b) => a.english.localeCompare(b.english, "en"));
  return [...first, ...rest];
})();

export function matching(search: string): readonly LanguageEntry[] {
  if (!search) return LANGUAGE_ENTRIES;
  return LANGUAGE_ENTRIES.filter((entry) => entry.terms.some((term) => term.startsWith(search)));
}

export function remember(locale: Locale) {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, locale);
  } catch {
    // Private browsing can refuse storage; the cookie and the page still carry the choice.
  }
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${LANGUAGE_COOKIE}=${locale}; Path=/; Max-Age=${YEAR_IN_SECONDS}; SameSite=Lax${secure}`;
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

export function LanguagePicker({ strings, heading = false, note = false, onChosen, className }: LanguagePickerProps) {
  const router = useRouter();
  const closeMenu = useContext(AccessibilityMenuClose);
  const pathname = usePathname() || "/";
  const current = localeOfPath(pathname);
  const englishPath = stripLocale(pathname);
  const words = strings ?? ENGLISH_STRINGS;
  const wordsLocale: Locale = strings ? current : DEFAULT_LOCALE;

  const baseId = useId();
  const inputId = `${baseId}-q`;
  const listId = `${baseId}-list`;
  const labelId = `${baseId}-label`;
  const hintId = `${baseId}-hint`;
  const sectionId = `${baseId}-section`;

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Locale | null>(current);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const currentEntry = LANGUAGE_ENTRIES.find((entry) => entry.code === current) ?? LANGUAGE_ENTRIES[0];

  const search = fold(query.trim());
  const shown = useMemo(() => matching(search), [search]);
  const order = shown.map((entry) => entry.code);

  const choose = (code: Locale) => {
    remember(code);
    onChosen?.();
    closeMenu?.();
    if (code !== current) router.push(localizeHref(englishPath, code));
  };

  const openList = () => {
    if (open) return;
    setOpen(true);
    setQuery("");
    setActive(current);
  };

  const closeList = () => {
    setOpen(false);
    setQuery("");
    setActive(current);
  };

  const searchFor = (value: string) => {
    setOpen(true);
    setQuery(value);
    // A new search lists from its first match, which is the active one.
    if (listRef.current) listRef.current.scrollTop = 0;
    const folded = fold(value.trim());
    setActive(folded ? (matching(folded)[0]?.code ?? null) : current);
  };

  const clear = () => {
    searchFor("");
    inputRef.current?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    // While a name is being composed in an input method, Enter and the arrows belong to it.
    if (event.nativeEvent.isComposing) return;
    if (!open) {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      openList();
      return;
    }
    if (event.key === "Tab") {
      closeList();
      return;
    }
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
      event.preventDefault();
      event.stopPropagation();
      closeList();
      return;
    }
    const target = next === null ? undefined : order[next];
    if (target === undefined) return;
    event.preventDefault();
    setActive(target);
    // Only a key moves the list to the option; a finger or pointer passing over one leaves it where it is.
    reveal(listRef.current, idOf(baseId, target));
  };

  const total = formatCount(wordsLocale, LOCALES.length);
  const count = !search
    ? plural(wordsLocale, words.count, LOCALES.length)
    : shown.length === 0
      ? words.noMatches
      : fill(words.found, { count: formatCount(wordsLocale, shown.length), total });

  const picker = (
    <div
      ref={wrapRef}
      className="relative"
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        closeList();
      }}
    >
      <Search aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
      <label htmlFor={inputId} className="sr-only">
        {words.find}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        role="combobox"
        aria-expanded={open && shown.length > 0}
        aria-controls={open && shown.length > 0 ? listId : undefined}
        aria-autocomplete="list"
        aria-describedby={heading ? hintId : undefined}
        aria-activedescendant={open && active && order.includes(active) ? idOf(baseId, active) : undefined}
        autoComplete="off"
        spellCheck={false}
        data-language-search=""
        lang={open ? undefined : currentEntry?.tag}
        value={open ? query : (currentEntry?.native ?? "")}
        placeholder={words.find}
        onFocus={(event) => event.currentTarget.select()}
        onClick={openList}
        onChange={(event) => searchFor(event.target.value)}
        onKeyDown={onKeyDown}
        className={cn("field-input ps-10 pe-11", open && "border-purple-600 ring-4 ring-purple-600/15")}
      />
      {open && query ? (
        <button
          type="button"
          onClick={clear}
          aria-label={words.clear}
          className="absolute end-1 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-ink-500 transition hover:bg-surface-100 hover:text-ink-900"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      ) : (
        <ChevronDown
          aria-hidden="true"
          className={cn("pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500 transition", open && "rotate-180")}
        />
      )}

      <p aria-live="polite" className="sr-only">
        {open ? count : ""}
      </p>

      {open ? (
        shown.length > 0 ? (
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-labelledby={heading ? labelId : undefined}
            aria-label={heading ? undefined : words.list}
            className="absolute inset-x-0 top-full z-10 mt-1 flex max-h-[12.125rem] flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-md border border-line-200 bg-card p-1 shadow-panel [scrollbar-width:thin]"
          >
            {shown.map((entry) => {
              const selected = entry.code === current;
              return (
                <li
                  key={entry.code}
                  id={idOf(baseId, entry.code)}
                  role="option"
                  aria-selected={selected}
                  onClick={() => choose(entry.code)}
                  onMouseDown={(event) => event.preventDefault()}
                  onPointerMove={(event) => {
                    if (event.pointerType === "mouse") setActive(entry.code);
                  }}
                  className={cn(
                    "flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-sm font-medium",
                    selected ? "bg-purple-700/10 text-ink-900 dark:bg-purple-300/10" : "text-ink-700",
                    entry.code === active && (selected ? "bg-purple-700/15 dark:bg-purple-300/15" : "bg-surface-200")
                  )}
                >
                  <span
                    lang={entry.tag}
                    dir={isRtl(entry.code) ? "rtl" : undefined}
                    data-language-name=""
                    className="min-w-0 flex-1 overflow-x-clip text-ellipsis whitespace-nowrap"
                  >
                    {entry.native}
                  </span>
                  {entry.code !== DEFAULT_LOCALE ? (
                    <span lang="en" className="shrink-0 whitespace-nowrap text-xs font-normal text-ink-500">
                      {entry.english}
                    </span>
                  ) : null}
                  {selected ? (
                    <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-purple-700 dark:text-purple-300" />
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="absolute inset-x-0 top-full z-10 mt-1 rounded-md border border-line-200 bg-card px-4 py-5 text-center shadow-panel">
            <p className="text-sm text-ink-700">
              {fillNodes(words.noLanguageMatches, { query: <b className="font-semibold text-ink-900">{query.trim()}</b> })}
            </p>
            <Button variant="ghost" className="mt-3" onClick={clear}>
              {fill(words.showAll, { count: total })}
            </Button>
          </div>
        )
      ) : null}
    </div>
  );

  if (!heading) {
    return (
      <div className={className}>
        {picker}
        {note ? <p className="mt-3 text-xs leading-relaxed text-ink-500">{words.untranslated}</p> : null}
      </div>
    );
  }

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={expanded ? sectionId : undefined}
        onClick={() => setExpanded((value) => !value)}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md py-1.5 text-start"
      >
        <span id={labelId} className="field-label">
          {words.title}
        </span>
        <span className="flex min-w-0 items-center gap-2">
          <span lang={currentEntry?.tag} dir={isRtl(current) ? "rtl" : undefined} className="truncate text-sm font-medium text-ink-700">
            {currentEntry?.native}
          </span>
          <ChevronDown aria-hidden="true" className={cn("h-4 w-4 shrink-0 text-ink-500 transition", expanded && "rotate-180")} />
        </span>
      </button>
      {expanded ? (
        <div id={sectionId} className="mt-1">
          <p id={hintId} className="text-xs leading-relaxed text-ink-500">
            {words.hint}
          </p>
          <div className="mt-2">{picker}</div>
          {note ? <p className="mt-3 text-xs leading-relaxed text-ink-500">{words.untranslated}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
