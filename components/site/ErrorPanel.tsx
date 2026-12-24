"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, Home } from "lucide-react";

import { cn } from "@/lib/utils";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import { fill } from "@/lib/i18n/format";
import { en } from "@/lib/i18n/messages/errors/en";

/**
 * The route-level error boundary.
 *
 * WHAT IT DOES NOT DO: print the error. `error.message` on a server-rendered failure is either a
 * redacted digest (Next replaces the real message in production precisely so a stack trace does not
 * reach a visitor) or, in development, a message that is useful only to a developer. Showing either
 * to a member of the public is noise at best and a disclosure at worst.
 *
 * WHAT IT DOES: names the digest, which is the ONE thing a reader can usefully quote to whoever
 * maintains the site, offers a retry that actually retries (`reset()` re-renders the segment rather
 * than reloading the document), and gives a way out.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ⚠ EACH ROOT LAYOUT HAS ITS OWN BOUNDARY: `app/(site)/error.tsx`, `app/locale/[lang]/error.tsx` (every
 * language but English) and `app/studio/error.tsx`.
 *
 * Next inserts the error boundary at the SEGMENT THAT OWNS THE FILE, inside that segment's layout, so
 * each renders within its own frame. There is no app-wide root layout (app/root-document.tsx), so a
 * boundary at `app/` would render with no `<html>` at all; a failure in a root layout itself is
 * `app/global-error.tsx`'s. On the site `<main class="page-top">` above the panel has already paid
 * `--nav-clearance` (contract §7), and the studio has no floating header, so no copy adds `page-top`.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * The panel itself, without deciding whether it sits under a header.
 *
 * `className` is the ONE thing the two mount points differ by, and it only ever ADDS a class — `cn()`
 * is a plain join and a later class does not beat an earlier one (contract §5).
 */
export function ErrorPanel({
  error,
  reset,
  className,
  locale = DEFAULT_LOCALE,
  strings = en.error
}: ErrorBoundaryProps & { className?: string; locale?: Locale; strings?: typeof en.error }) {
  useEffect(() => {
    // The server has already logged this. Logging it here too is what makes a client-side failure
    // visible in a browser console during support, where there is no server log to read.
    console.error("[site] render failed", error);
  }, [error]);

  return (
    <div className={cn("shell flex min-h-[70vh] flex-col justify-center pb-24", className)}>
      <div className="max-w-2xl">
        <p className="eyebrow">{strings.eyebrow}</p>
        <h1 className="display-title mt-3 text-4xl md:text-5xl">{strings.title}</h1>
        <p className="mt-4 max-w-prose text-base leading-7 text-ink-700">
          {strings.body}
        </p>

        {error.digest ? (
          <p className="mt-6 rounded-md border border-line-200 bg-surface-50 px-4 py-3 font-mono text-sm text-ink-500">
            {fill(strings.reference, { digest: error.digest })}
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="field-button">
            <RefreshCw className="h-4 w-4" aria-hidden />
            {strings.retry}
          </button>
          <Link href={localizeHref("/", locale)} className="field-button-secondary">
            <Home className="h-4 w-4" aria-hidden />
            {strings.home}
          </Link>
        </div>
      </div>
    </div>
  );
}
