import type { CitationStyleEntry } from "@/components/site/ds/CitationStyles";
import {
  formatCitation,
  isStandaloneWork,
  resolveBibtex,
  type CitablePublication,
  type CitationStyle
} from "@/lib/citation";

const STYLES: readonly { id: CitationStyle; label: string }[] = [
  { id: "apa", label: "APA" },
  { id: "mla", label: "MLA" },
  { id: "chicago", label: "Chicago" },
  { id: "harvard", label: "Harvard" },
  { id: "ieee", label: "IEEE" }
];

function italicPart(publication: CitablePublication, style: CitationStyle): string | null {
  if (isStandaloneWork(publication.kind, style)) return publication.title.trim() || null;
  return publication.venue?.trim() || null;
}

export function citationEntries(publication: CitablePublication): CitationStyleEntry[] {
  return [
    ...STYLES.map(({ id, label }) => ({
      id,
      label,
      text: formatCitation(publication, id, { allAuthors: true }),
      italic: italicPart(publication, id)
    })),
    { id: "bibtex", label: "BibTeX", text: resolveBibtex(publication), code: true }
  ];
}
