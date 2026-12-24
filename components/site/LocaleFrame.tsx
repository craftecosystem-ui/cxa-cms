"use client";

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { localeTag, localizeHref, type PrefixedLocale } from "@/lib/i18n/locales";
import { en as errorsEn } from "@/lib/i18n/messages/errors/en";

/**
 * The frame of a page in any language but English: the element that carries `lang`, and the one place
 * that keeps a reader inside the language they chose.
 *
 * Hundreds of links across the site are written as English paths (`/people/${slug}`), and threading
 * a locale through every one of them would touch every component. Instead, inside this frame, every
 * internal page link is rewritten to its `/hi` (or other language's) address once it is on screen — so hovering,
 * copying and opening in a new tab all give the localized URL — and a plain click is routed there
 * too, because `next/link` navigates to the href it was given rather than the one in the DOM. A link
 * carrying `hreflang` (the language switcher) is left exactly as written. The navigation, footer and
 * key pages are rendered with localized hrefs on the server already; this is the safety net under
 * everything else.
 *
 * `<html lang>` is rendered by the language root layout (app/locale/[lang]/layout.tsx); this keeps it
 * right across client-side navigation, and puts it back to English when the reader leaves.
 *
 * It also hands the error boundary its words. `app/locale/[lang]/error.tsx` is a Client Component that
 * receives no params, and importing every language's catalogue into it would ship them all to every
 * reader; it reads the frame's slice instead, which the server already rendered in the language.
 */

export type ErrorStrings = typeof errorsEn.error;

const ErrorStringsContext = createContext<ErrorStrings>(errorsEn.error);

/** The error panel's words in the page's language; English outside a language frame. */
export function useFrameErrorStrings(): ErrorStrings {
  return useContext(ErrorStringsContext);
}

const REWRITTEN = "data-locale-href";

function eligible(anchor: HTMLAnchorElement): boolean {
  if (anchor.hasAttribute("hreflang") || anchor.hasAttribute("download")) return false;
  const target = anchor.getAttribute("target");
  return !target || target === "_self";
}

export function LocaleFrame({
  locale,
  errorStrings,
  className,
  children
}: {
  locale: PrefixedLocale;
  errorStrings: ErrorStrings;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const router = useRouter();

  useEffect(() => {
    document.documentElement.lang = localeTag(locale);
    return () => {
      document.documentElement.lang = "en";
    };
  }, [locale]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const rewrite = () => {
      for (const anchor of root.querySelectorAll<HTMLAnchorElement>("a[href]")) {
        if (!eligible(anchor)) continue;
        const raw = anchor.getAttribute("href") ?? "";
        const next = localizeHref(raw, locale);
        if (next === raw) continue;
        anchor.setAttribute("href", next);
        anchor.setAttribute(REWRITTEN, "");
      }
    };

    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        rewrite();
      });
    };

    const anchorOf = (event: Event): HTMLAnchorElement | null => {
      const target = event.target;
      if (!(target instanceof Element)) return null;
      const anchor = target.closest("a[href]");
      return anchor instanceof HTMLAnchorElement && root.contains(anchor) && eligible(anchor) ? anchor : null;
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = anchorOf(event);
      if (!anchor) return;
      const raw = anchor.getAttribute("href") ?? "";
      const next = localizeHref(raw, locale);
      if (!anchor.hasAttribute(REWRITTEN) && next === raw) return;
      event.preventDefault();
      router.push(next);
    };

    const onIntent = (event: Event) => {
      const anchor = anchorOf(event);
      if (anchor?.hasAttribute(REWRITTEN)) router.prefetch(anchor.getAttribute("href") ?? "");
    };

    rewrite();
    const observer = new MutationObserver(schedule);
    observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["href"] });
    root.addEventListener("click", onClick, true);
    root.addEventListener("pointerover", onIntent, { passive: true });
    root.addEventListener("focusin", onIntent);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      root.removeEventListener("click", onClick, true);
      root.removeEventListener("pointerover", onIntent);
      root.removeEventListener("focusin", onIntent);
    };
  }, [locale, router]);

  return (
    <div ref={ref} lang={localeTag(locale)} className={className}>
      <ErrorStringsContext.Provider value={errorStrings}>{children}</ErrorStringsContext.Provider>
    </div>
  );
}
