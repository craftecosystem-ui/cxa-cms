/**
 * Which KalaVigyan page explains the science of a craft in this archive, if any.
 *
 * KalaVigyan (https://kalavigyan.vercel.app) is the Centre's other site: one page per craft, each fact
 * cited to a verbatim quote. A craft here links to its page there only when two things are true, and
 * both are decided by data rather than by hope:
 *
 *  1. The page has the science written. Every craft on KalaVigyan has a page, but most of them still
 *     open on "Start the research", which is no answer to "The science of this craft".
 *     `KALAVIGYAN_SCIENCE_PAGES` lists only the pages that carry a monograph, as
 *     scripts/fetch-kalavigyan.ts found them by reading each page.
 *  2. It is the same craft. Matching is exact: an entry in `KALAVIGYAN_CRAFT_MAP` below, or this
 *     craft's slug or name equal (after `slugify`) to that page's slug or name. Nothing fuzzy, because a
 *     near match links "Srikalahasti kalamkari" to Machilipatnam's page and that is a wrong citation.
 *     A name that matches two pages links to neither.
 *
 * Pure and dependency-free apart from the generated list, so the fetch script can run the same
 * matching over freshly fetched pages before it writes anything.
 */

import { KALAVIGYAN_ORIGIN, KALAVIGYAN_SCIENCE_PAGES, type KalaVigyanPage } from "@/lib/kalavigyan-pages";
import { slugify } from "@/lib/utils";

/**
 * Crafts whose name here differs from their name there, keyed by this archive's craft slug.
 *
 * Each entry was checked by reading both records: the same tradition from the same place. Anything
 * that could be one of several KalaVigyan pages is left out on purpose ("Bagru and Sanganer hand block
 * printing" is two pages there), and so is any target without a monograph yet, since it would not be
 * linked anyway. scripts/fetch-kalavigyan.ts reports an entry whose target has gone.
 */
export const KALAVIGYAN_CRAFT_MAP: Readonly<Record<string, string>> = {
  ajrakh: "Kutch-Ajrakh",
  bandhani: "Kutch-Bandhani",
  "blue-pottery": "Blue-Pottery-Of-Jaipur",
  "channapatna-toys": "Channapatna-Toys-Dolls",
  dhokra: "Bastar-Dhokra",
  madhubani: "Madhubani-Paintings",
  "mamallapuram-stone-carving": "Mahabalipuram-Stone-Sculpture",
  pattachitra: "Orissa-Pattachitra"
};

export type KalaVigyanMatch =
  | { linked: true; slug: string; href: string; via: "map" | "slug" | "name" }
  | { linked: false; reason: string };

interface CraftIdentity {
  slug: string;
  name: string;
}

export function kalaVigyanHref(pageSlug: string): string {
  return `${KALAVIGYAN_ORIGIN}/crafts/${encodeURIComponent(pageSlug)}`;
}

export function matchKalaVigyan(
  craft: CraftIdentity,
  pages: readonly KalaVigyanPage[] = KALAVIGYAN_SCIENCE_PAGES,
  map: Readonly<Record<string, string>> = KALAVIGYAN_CRAFT_MAP
): KalaVigyanMatch {
  const mapped = map[craft.slug];
  if (mapped !== undefined) {
    const page = pages.find((candidate) => candidate.slug === mapped);
    return page
      ? { linked: true, slug: page.slug, href: kalaVigyanHref(page.slug), via: "map" }
      : { linked: false, reason: `mapped to ${mapped}, which has no monograph on KalaVigyan yet` };
  }

  const ordinary = pages.filter((page) => !page.catchAll);
  const bySlug = ordinary.filter((page) => slugify(page.slug) === slugify(craft.slug));
  const [slugHit] = bySlug;
  if (bySlug.length === 1 && slugHit) {
    return { linked: true, slug: slugHit.slug, href: kalaVigyanHref(slugHit.slug), via: "slug" };
  }

  const name = slugify(craft.name);
  const byName = ordinary.filter((page) => slugify(page.name) === name);
  const [nameHit] = byName;
  if (byName.length === 1 && nameHit) {
    return { linked: true, slug: nameHit.slug, href: kalaVigyanHref(nameHit.slug), via: "name" };
  }
  if (bySlug.length > 1 || byName.length > 1) {
    return { linked: false, reason: "its name matches more than one KalaVigyan page" };
  }
  return { linked: false, reason: "no KalaVigyan page with a monograph has this slug or name" };
}

/** The link the public pages draw, or null for no link at all. */
export function kalaVigyanScienceHref(craft: CraftIdentity): string | null {
  const match = matchKalaVigyan(craft);
  return match.linked ? match.href : null;
}
