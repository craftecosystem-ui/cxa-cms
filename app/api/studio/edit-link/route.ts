import { z } from "@/lib/zod";
import { prisma } from "@/lib/db";
import { ok, parseQuery, route } from "@/lib/api";
import { requireUser, type SessionUser } from "@/lib/auth/current-user";
import { normalisePageSlug } from "@/lib/pages";
import {
  canAccessStudio,
  canManageContent,
  canManageResearch,
  canManageStructure,
  canWriteVerticalRecord
} from "@/lib/permissions";

export const dynamic = "force-dynamic";

const Query = z.object({ path: z.string().trim().min(1).max(512) });

interface EditLink {
  href: string | null;
  label: string | null;
}

type Resolver = (slug: string, user: SessionUser) => Promise<string | null>;

const editor = (base: string, id: string) => `/studio/${base}/${encodeURIComponent(id)}`;

const DETAIL_ROUTES: Record<string, Resolver> = {
  news: async (slug, user) => {
    const row = await prisma.post.findFirst({
      where: { slug, deletedAt: null },
      select: { id: true, authorId: true, researchAreaId: true }
    });
    return row && canWriteVerticalRecord(user, "post", row) ? editor("news", row.id) : null;
  },
  events: async (slug, user) => {
    const row = await prisma.coeEvent.findFirst({
      where: { slug, deletedAt: null },
      select: { id: true, researchAreaId: true }
    });
    return row && canWriteVerticalRecord(user, "event", row) ? editor("events", row.id) : null;
  },
  projects: async (slug, user) => {
    const row = await prisma.project.findFirst({
      where: { slug, deletedAt: null },
      select: { id: true, researchAreaId: true }
    });
    return row && canWriteVerticalRecord(user, "project", row) ? editor("projects", row.id) : null;
  },
  publications: async (slug, user) => {
    const row = await prisma.publication.findFirst({
      where: { slug, deletedAt: null },
      select: { id: true, researchAreaId: true }
    });
    return row && canWriteVerticalRecord(user, "publication", row) ? editor("publications", row.id) : null;
  },
  people: async (slug, user) => {
    if (!canManageContent(user)) return null;
    const row = await prisma.person.findFirst({ where: { slug, deletedAt: null }, select: { id: true } });
    return row ? editor("people", row.id) : null;
  },
  gallery: async (slug, user) => {
    if (!canManageContent(user)) return null;
    const row = await prisma.galleryAlbum.findFirst({ where: { slug, deletedAt: null }, select: { id: true } });
    return row ? editor("gallery", row.id) : null;
  },
  research: async (slug, user) => {
    if (!canManageResearch(user)) return null;
    const row = await prisma.researchArea.findFirst({ where: { slug, deletedAt: null }, select: { id: true } });
    return row ? editor("research", row.id) : null;
  },
  "craft-explorer": async (slug, user) => {
    if (!canManageResearch(user)) return null;
    const row = await prisma.craft.findFirst({ where: { slug, deletedAt: null }, select: { id: true } });
    return row ? editor("crafts", row.id) : null;
  }
};

async function pageEditor(slug: string, user: SessionUser): Promise<string | null | undefined> {
  const row = await prisma.page.findFirst({ where: { slug, deletedAt: null }, select: { id: true } });
  if (!row) return undefined;
  return canManageStructure(user) ? editor("pages", row.id) : null;
}

function segmentsOf(path: string): string[] | null {
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  const bare = path.split(/[?#]/)[0] ?? "";
  try {
    return bare
      .split("/")
      .filter(Boolean)
      .map((segment) => decodeURIComponent(segment));
  } catch {
    return null;
  }
}

async function resolve(path: string, user: SessionUser): Promise<EditLink> {
  const segments = segmentsOf(path);
  if (!segments) return { href: "/studio", label: "Open the studio" };

  const [section, slug] = segments;
  const detail = section ? DETAIL_ROUTES[section] : undefined;
  if (detail && slug && segments.length === 2) {
    const href = await detail(slug, user);
    return href ? { href, label: "Edit in studio" } : { href: null, label: null };
  }

  const page = await pageEditor(normalisePageSlug(segments.join("/")), user);
  if (page) return { href: page, label: "Edit in studio" };
  if (page === null) return { href: null, label: null };
  return { href: "/studio", label: "Open the studio" };
}

export const GET = route(async (request: Request) => {
  const user = await requireUser();
  const { path } = parseQuery(request, Query);
  const link: EditLink = canAccessStudio(user) ? await resolve(path, user) : { href: null, label: null };
  return ok(link, { headers: { "cache-control": "private, no-store" } });
});
