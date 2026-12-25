import { CATALOGUE, FOLDED } from "@/lib/crafts/craft-catalogue";
import { KALAVIGYAN_ORIGIN } from "@/lib/kalavigyan-pages";

const SCIENCE = new Map(
  CATALOGUE.flatMap((craft) => (craft.kalaVigyan ? [[craft.slug.toLowerCase(), craft.kalaVigyan] as const] : []))
);

const FOLDED_INTO = new Map(Object.entries(FOLDED).map(([from, into]) => [from.toLowerCase(), into.toLowerCase()]));

export function kalaVigyanHref(page: string): string {
  return `${KALAVIGYAN_ORIGIN}/crafts/${encodeURIComponent(page)}`;
}

export function kalaVigyanScienceHref(craftSlug: string): string | null {
  const key = craftSlug.toLowerCase();
  const page = SCIENCE.get(FOLDED_INTO.get(key) ?? key);
  return page ? kalaVigyanHref(page) : null;
}
