"use client";

/**
 * FaqList — the interactive half of the questions block.
 *
 * It exists as its own module for one reason: `FaqSection` emits FAQPage structured data through
 * `serializeJsonLd`, which lives in `lib/seo.ts` and is `server-only`, so that component cannot carry
 * a `"use client"` directive. The open set is shared BETWEEN the items (with the block's switch off,
 * opening one answer closes the last), so it lives here, in the smallest client component that can
 * hold it.
 *
 * EVERY QUESTION STARTS CLOSED, and a reader keeps adding as they explore. The owner asked for exactly
 * that on 27 December 2026; the block's `allowMultipleOpen` switch is what lets several stay open.
 *
 * TWO COLUMNS ON A WIDE SCREEN, SPLIT IN DOM ORDER. The first half of the questions is the first column
 * and the rest the second, so the reading order, the tab order and the numbers all run the same way.
 * Two separate stacks rather than one grid: in a grid an opened answer would push its row neighbour
 * down with it, and CSS `columns` would rebalance the whole list every time an answer opened.
 *
 * THE HEIGHT IS A CSS TRANSITION ON `grid-template-rows` (0fr → 1fr), so nothing is measured and both
 * reduced-motion switches are honoured by the global rule in app/globals.css, which collapses every
 * transition to 0.01ms. A shut panel carries `hidden`, so it is out of the accessibility tree and the
 * tab order; it is removed one frame before the panel opens and put back when the closing transition
 * ends (or after `CLOSE_FALLBACK_MS`, if that event never comes).
 *
 * ⚠ `data-accordion-trigger` AND `data-accordion-panel` ARE THE PAPER EDITION'S HOOKS, not styling. The
 * print block in app/globals.css deletes every other `button[type="button"]` and reveals a shut panel
 * through `[data-accordion-panel][hidden]`, so a printed page of questions carries every answer.
 *
 * A DEEP LINK OPENS ITS QUESTION. Each item's id is in the server markup (FaqSection makes it from the
 * question), so `/about#who-leads-the-centre` lands on it before this hydrates; the hash is then read
 * once on mount and again on every `hashchange`, and the matching answer is opened.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

import { formatCount } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";

export interface FaqListItem {
  question: string;
  answer: string;
  /** The item's anchor, unique on the page. */
  id: string;
}

export interface FaqListProps {
  items: readonly FaqListItem[];
  /** With this off, opening one answer closes the last. */
  allowMultipleOpen: boolean;
  locale?: Locale;
}

const CLOSE_FALLBACK_MS = 600;

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function FaqItem({
  item,
  number,
  open,
  onToggle
}: {
  item: FaqListItem;
  number: string;
  open: boolean;
  onToggle: () => void;
}) {
  // Whether the panel is displayed. It follows `open` at once when opening, and only once the closing
  // transition has ended when closing, so the answer is seen to fold away before `hidden` takes it.
  const [shown, setShown] = useState(open);
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    if (open) setShown(true);
  }
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerId = `${item.id}-q`;
  const panelId = `${item.id}-a`;

  // `data-state` is written here rather than rendered, because an opening needs two styles in one
  // frame: the panel is first displayed at 0fr, its height is read so the browser computes that, and
  // only then does it go to 1fr, which is therefore a transition rather than a jump.
  useIsomorphicLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (open && shown) {
      void panel.offsetHeight;
      panel.dataset.state = "open";
    } else if (!open) {
      panel.dataset.state = "closed";
    }
  }, [open, shown]);

  useEffect(() => {
    if (open || !shown) return;
    const handle = window.setTimeout(() => setShown(false), CLOSE_FALLBACK_MS);
    return () => window.clearTimeout(handle);
  }, [open, shown]);

  return (
    <div id={item.id} className="faq-item" data-open={open ? "" : undefined}>
      <h3 className="faq-q">
        <button
          type="button"
          data-accordion-trigger=""
          id={triggerId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span className="faq-n" aria-hidden="true">
            {number}
          </span>
          <span className="faq-t">{item.question}</span>
          <span className="faq-ic" aria-hidden="true">
            <ChevronDown />
          </span>
        </button>
      </h3>
      <div
        ref={panelRef}
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        data-accordion-panel=""
        hidden={!shown}
        className="faq-panel"
        onTransitionEnd={(event) => {
          if (event.target !== panelRef.current || event.propertyName !== "grid-template-rows") return;
          if (!open) setShown(false);
        }}
      >
        <div className="faq-a">
          {/*
            `whitespace-pre-line` (in faq.css) so the blank lines an editor typed between paragraphs
            survive. The field is plain text by design — an answer is read as often as the page it sits
            on, and a second rich-text surface here would be a second thing to keep in step.
          */}
          <p>{item.answer}</p>
        </div>
      </div>
    </div>
  );
}

export function FaqList({ items, allowMultipleOpen, locale = DEFAULT_LOCALE }: FaqListProps) {
  const [open, setOpen] = useState<number[]>([]);

  const change = useCallback(
    (index: number, next: boolean) => {
      setOpen((current) => {
        if (!next) return current.filter((value) => value !== index);
        if (!allowMultipleOpen) return [index];
        return current.includes(index) ? current : [...current, index];
      });
    },
    [allowMultipleOpen]
  );

  useEffect(() => {
    const follow = () => {
      let target = "";
      try {
        target = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        return;
      }
      const index = items.findIndex((item) => item.id === target);
      if (index >= 0) change(index, true);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [items, change]);

  const digits = String(items.length).length < 2 ? 2 : String(items.length).length;
  const half = items.length > 6 ? Math.ceil(items.length / 2) : items.length;
  const columns = [items.slice(0, half), items.slice(half)].filter((column) => column.length > 0);

  return (
    <div className="faq-cols" data-columns={columns.length}>
      {columns.map((column, columnIndex) => (
        <div key={columnIndex} className="faq-col">
          {column.map((item, offset) => {
            const index = columnIndex === 0 ? offset : half + offset;
            return (
              <FaqItem
                key={item.id}
                item={item}
                number={formatCount(locale, index + 1).padStart(digits, "0")}
                open={open.includes(index)}
                onToggle={() => change(index, !open.includes(index))}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
