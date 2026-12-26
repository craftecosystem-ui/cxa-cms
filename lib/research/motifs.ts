import type { AreaMotifKind } from "@/components/site/ds/drawings/AreaMotif";

const MOTIFS: readonly AreaMotifKind[] = ["book", "lab", "workshop"];

const MOTIF_BY_SLUG: Readonly<Record<string, AreaMotifKind>> = {
  "craft-process-and-traditional-knowledge-documentation": "book",
  "science-and-technology-behind-craft": "lab",
  "toolkit-research-assessment-and-augmentation": "workshop"
};

export function areaMotifKind(slug: string, index: number): AreaMotifKind {
  return MOTIF_BY_SLUG[slug] ?? MOTIFS[index % MOTIFS.length]!;
}
