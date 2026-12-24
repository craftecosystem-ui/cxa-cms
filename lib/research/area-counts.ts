export type AreaListKind = "projects" | "publications";

export interface AreaCount {
  count: number;
  href: string | null;
}

export interface AreaCounts {
  projects: AreaCount;
  publications: AreaCount;
}

export function areaListHref(kind: AreaListKind, slug: string): string {
  return `/${kind}?${new URLSearchParams({ area: slug }).toString()}`;
}

function entry(kind: AreaListKind, slug: string, count: number): AreaCount {
  return { count, href: count > 0 ? areaListHref(kind, slug) : null };
}

export function areaCounts(slug: string, counted: { projects: number; publications: number }): AreaCounts {
  return {
    projects: entry("projects", slug, counted.projects),
    publications: entry("publications", slug, counted.publications)
  };
}
