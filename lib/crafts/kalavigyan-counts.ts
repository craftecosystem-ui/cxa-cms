import "server-only";

import { KALAVIGYAN_CATEGORIES } from "@/lib/craft-family";
import { KALAVIGYAN_ORIGIN } from "@/lib/kalavigyan-pages";
import { z } from "@/lib/zod";

const REFRESH_SECONDS = 3600;
const TIMEOUT_MS = 5000;

const answer = z.object({
  categories: z.array(z.object({ slug: z.string(), craftCount: z.number().int().nonnegative() }))
});

/** KalaVigyan's own counts on 27 December 2026, shown only while KalaVigyan cannot be reached. */
const LAST_KNOWN: Readonly<Record<string, number>> = {
  textile: 93,
  metal: 43,
  stone: 17,
  wood: 41,
  leather: 6,
  "natural-fibre": 35,
  mud: 21,
  paper: 10,
  miscellaneous: 163
};

/**
 * How many crafts KalaVigyan holds in each of the nine families, read from its public category list and
 * read again every hour, so a craft added there is counted here without a release. It never throws: a
 * picture of a craft family must not lose its page to another site's outage.
 */
export async function kalaVigyanCraftCounts(): Promise<Readonly<Record<string, number>>> {
  try {
    const response = await fetch(`${KALAVIGYAN_ORIGIN}/api/categories`, {
      next: { revalidate: REFRESH_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    if (!response.ok) throw new Error(`KalaVigyan answered ${response.status}`);
    const { categories } = answer.parse(await response.json());
    const bySlug = new Map(categories.map((category) => [category.slug, category.craftCount]));
    return Object.fromEntries(
      Object.entries(KALAVIGYAN_CATEGORIES).map(([family, slug]) => [family, bySlug.get(slug) ?? LAST_KNOWN[family] ?? 0])
    );
  } catch (error) {
    console.warn("[kalavigyan] the craft counts could not be read; showing the last known ones", error);
    return LAST_KNOWN;
  }
}
