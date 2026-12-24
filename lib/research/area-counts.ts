import "server-only";

import { liveStatusWhere } from "@/lib/content";
import { prisma, type Prisma } from "@/lib/db";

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

export function areaCountSelect() {
  const live = liveStatusWhere();
  return {
    select: { projects: { where: live }, publications: { where: live } }
  } satisfies Prisma.ResearchAreaCountOutputTypeDefaultArgs;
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

export async function loadAreaCounts(slug: string): Promise<AreaCounts | null> {
  const area = await prisma.researchArea.findFirst({
    where: { ...liveStatusWhere(), slug },
    select: { slug: true, _count: areaCountSelect() }
  });
  return area ? areaCounts(area.slug, area._count) : null;
}
