"use client";

/**
 * SiteBrand — the institutional mark plus the wordmark, and (in the footer) the studio door.
 *
 * ONE COMPONENT, TWO PLACEMENTS. The header wants a compact lockup that survives a 360px phone; the
 * footer wants the same lockup inverted onto the deep purple band, with the tagline under it. Two
 * copies would drift the first time the mark changed, so the difference is a `variant` and nothing
 * else.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE SEVEN-CLICK DOOR (`asStudioDoor`, footer only)
 *
 * Contract §0: no visible link ever points from the public site to the studio. The three ways in are
 * typing the address, `Ctrl+Shift+A` (see StudioDoorway) and clicking the footer wordmark seven times
 * in quick succession. This is the third.
 *
 * IT STAYS A REAL `<Link href="/">`. The tempting shape is a `<div onClick>` counting clicks, and it
 * is wrong twice over: it removes the site's own home link from the tab order, and it gives a screen
 * reader a clickable nothing where the masthead should be. So the element is an ordinary anchor, the
 * counter rides on top of it, and everyone who is not looking for a door simply gets the home link.
 *
 * TWO DETAILS THAT ARE NOT ARBITRARY:
 *
 *  1. **The counter is a pair of refs and a timestamp, not a timer.** The window is evaluated at the
 *     only moment it matters — the next click. There is no interval to leak, nothing to clean up on
 *     unmount, and no state change, so counting to six never re-renders the footer.
 *  2. **On "/" the click is swallowed.** The wordmark already points at the page the reader is on, so
 *     the anchor has nowhere to go and nothing is lost — whereas letting seven navigations to "/"
 *     through would scroll the page to the top seven times and take the footer out from under the
 *     pointer after the first one, making the door unopenable. Anywhere else on the site the first
 *     click behaves exactly like the home link it is; the header's wordmark (which is not a door) is
 *     always on screen and always navigates, so no reader is ever left without a working way home.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * `"use client"` covers the whole file because the door needs a router and two refs. The mark below
 * is pure markup and would happily render on the server, but splitting it into a sixth file to save a
 * few hundred bytes of an SVG that both client trees already pull in is not a trade worth making.
 *
 * ⚠ THE MARK IS NOW EXPORTED, AND ITS THIRD CONSUMER IS A SERVER COMPONENT — the landing page's two
 * corner marks (app/(site)/page.tsx). That does not overturn the paragraph above. Importing a client
 * module from a server component makes the mark a client REFERENCE, not a second copy, and this
 * module is already in every public page's bundle through `SiteHeader` in the site layout — so the
 * corner marks cost no new JavaScript, and splitting the SVG into a file of its own would still only
 * move the same bytes between two modules.
 */

import { useRef, type MouseEvent as ReactMouseEvent, type ReactNode, type Ref } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { DEFAULT_LOCALE, localizeHref, publicPathname, type Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";
import type { BrandingSettings } from "@/lib/settings/schema";

/** Kept as a literal here and in StudioDoorway; the two are separate files and share no constant. */
const STUDIO_PATH = "/studio";

/** How many clicks open the door. Seven is enough that it cannot be reached by fidgeting. */
const STUDIO_DOOR_CLICKS = 7;

/**
 * How long a click stays "part of the same burst".
 *
 * Three seconds from the PREVIOUS click, not from the first: the count resets after three quiet
 * seconds, so an ordinary double-click reaches two and is forgotten long before it can reach seven.
 */
const STUDIO_DOOR_WINDOW_MS = 3000;

export type SiteBrandVariant = "header" | "footer";

export interface SiteBrandProps {
  branding: BrandingSettings;
  variant: SiteBrandVariant;
  /** Footer only. Turns the wordmark into the seven-click studio door described above. */
  asStudioDoor?: boolean;
  className?: string;
  /** The page's language: the link goes to that language's home, and a name still in English is marked. */
  locale?: Locale;
  /** `lang` for the name when it is still the English one on another language's page. */
  nameLang?: string;
  /** What a phone's header shows in place of a name too long for it. */
  phoneName?: string;
  /** `lang` for the tagline when it is still the English wording on another language's page. */
  taglineLang?: string;
  label?: string;
  children?: ReactNode;
  ref?: Ref<HTMLAnchorElement>;
}

/**
 * The mark: `app/icon.svg`'s geometry, inline.
 *
 * An eight-point terracotta star with a near-black core on a cream tile — the Centre's existing mark,
 * carried over verbatim from the Portal_Development_Web project so the two properties share one
 * identity. Proportions are that file's: a 108-unit box, a 24-unit corner radius, a star spanning
 * 14→94, and a core at r=15.
 *
 * ⚠ LITERAL HEX HERE, NOT TAILWIND CLASSES, AND THAT IS THE CHANGE FROM THE MARK THIS REPLACED. The
 * old reticle drew its colours from `fill-purple-700` / `stroke-logo-cream` so the tile could be the
 * true oklch purple rather than `icon.svg`'s sRGB approximation. These three colours are brand-native
 * — they are not in the site's palette, they do not invert, and there is no theme in which they
 * should — so routing them through utilities would only create a second place for them to drift from
 * the SVG and the launcher icon they came from.
 *
 * ⚠ THE CREAM TILE IS KEPT ON THE FOOTER TOO, which reverses what the old mark did there. That one
 * inverted because its tile was purple and the footer band is `purple-950`, so the tile vanished. A
 * terracotta star has the opposite problem: floated on purple-950 without its cream ground it loses
 * most of its contrast and reads as a smudge. The tile IS the logo here, not a backing plate.
 *
 * ⚠ `variant` IS ACCEPTED AND IGNORED, and it is left that way rather than tidied. The mark is
 * identical in both placements — only the size class the caller passes differs — so every call site
 * already hands this a value the body never reads. Dropping the parameter is the right cleanup and is
 * not this change's to make: it would edit `SiteBrand` below, a component on every page of the site,
 * in the name of a landing-page feature.
 */
export function BrandMark({ className }: { variant: SiteBrandVariant; className?: string }) {
  return (
    <svg
      viewBox="0 0 108 108"
      // Decorative: the wordmark beside it is the link's accessible name, and a second name here
      // would have a screen reader read the Centre twice on one link.
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <rect width="108" height="108" rx="24" fill="#FAF9F5" />
      <path
        d="M54 14l7 27 27-7-20 20 20 20-27-7-7 27-7-27-27 7 20-20-20-20 27 7z"
        fill="#CC785C"
      />
      <circle cx="54" cy="54" r="15" fill="#181715" />
    </svg>
  );
}

function wordmark(name: string) {
  return name.split(/(\S+-\S+)/).map((part, index) =>
    // A Sanskrit compound runs to half the name, wider than a phone has room for: it may break at its hyphens.
    index % 2 === 1 && part.length <= 16 ? (
      <span key={index} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    )
  );
}

export function SiteBrand({
  branding,
  variant,
  asStudioDoor = false,
  className,
  locale = DEFAULT_LOCALE,
  nameLang,
  phoneName,
  taglineLang,
  label,
  children,
  ref
}: SiteBrandProps) {
  const home = localizeHref("/", locale);
  const router = useRouter();
  const pathname = publicPathname(usePathname());

  // Refs, not state: the count is read and written inside one event handler and rendered nowhere, so
  // storing it in state would re-render the footer six times on the way to opening a door.
  const clicks = useRef(0);
  const lastClickAt = useRef(0);

  const onDark = variant === "footer";

  const handleClick = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (!asStudioDoor) return;

    // A modified or non-primary click means "open in a new tab", "save this link", "paste-and-go" —
    // the browser's business. Counting it would let a stray middle-click contribute to a total the
    // reader cannot see, and swallowing it would break a perfectly ordinary browser gesture.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }

    const now = Date.now();
    const continuesBurst = now - lastClickAt.current <= STUDIO_DOOR_WINDOW_MS;
    lastClickAt.current = now;
    clicks.current = continuesBurst ? clicks.current + 1 : 1;

    // See the header: on the homepage the anchor has nowhere to go, so swallowing the click costs
    // nothing and is the only thing that lets a burst accumulate at all.
    if (pathname === home) event.preventDefault();

    if (clicks.current < STUDIO_DOOR_CLICKS) return;

    clicks.current = 0;
    lastClickAt.current = 0;
    event.preventDefault();
    router.push(STUDIO_PATH);
  };

  if (children) {
    return (
      <Link ref={ref} href={home} onClick={asStudioDoor ? handleClick : undefined} aria-label={label} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <Link
      ref={ref}
      href={home}
      onClick={asStudioDoor ? handleClick : undefined}
      className={cn(
        "inline-flex min-w-0 max-w-full shrink-[100] items-center gap-2.5 rounded-full",
        onDark ? "text-white" : "text-ink-900",
        className
      )}
    >
      <BrandMark variant={variant} className={onDark ? "h-11 w-11 shrink-0" : "h-9 w-9 shrink-0"} />

      <span className="flex min-w-0 flex-col">
        {variant === "header" ? (
          <span lang={nameLang} className="brand-name font-display text-[clamp(0.65625rem,calc(8.7vw_-_20.2px),0.84375rem)] font-semibold leading-[1.1] tracking-tight [text-wrap:balance] sm:text-[0.9375rem] sm:leading-tight">
            {phoneName ? (
              <>
                <span aria-hidden="true" className="sm:hidden">
                  {phoneName}
                </span>
                <span className="max-sm:sr-only">{wordmark(branding.siteName)}</span>
              </>
            ) : (
              wordmark(branding.siteName)
            )}
          </span>
        ) : (
          <>
            <span lang={nameLang} className="font-display text-lg font-semibold leading-tight tracking-tight">
              {branding.siteName}
            </span>
            {branding.tagline ? (
              <span lang={taglineLang} className="mt-1 text-sm leading-snug text-white/60">
                {branding.tagline}
              </span>
            ) : null}
          </>
        )}
      </span>
    </Link>
  );
}
