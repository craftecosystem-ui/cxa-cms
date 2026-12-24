import { craftSheet, type CraftSheet } from "@/lib/media/craft-sheets";

export const HERO_PLATES = {
  principal: ["textile", "metal", "wood"],
  inset: ["mud-terracotta", "textile-embroidery", "metal-brass", "fibre-cane-bamboo"]
} as const;

export function pickHeroPlates(): CraftSheet[] {
  const taken = new Set<string>();
  const first = (slugs: readonly string[]) => {
    for (const slug of slugs) {
      const sheet = taken.has(slug) ? null : craftSheet(slug);
      if (sheet) {
        taken.add(slug);
        return [sheet];
      }
    }
    return [];
  };
  return [...first(HERO_PLATES.principal), ...first(HERO_PLATES.inset)];
}
