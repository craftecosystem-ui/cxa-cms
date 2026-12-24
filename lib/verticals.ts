import "server-only";

import { badRequest, forbidden } from "@/lib/api";
import { writeAuditMany, type AuditContext, type TxClient } from "@/lib/audit";
import { prisma } from "@/lib/db";
import type { ContentStatus } from "@prisma/client";
import {
  ROLE_LABELS,
  belongsToVertical,
  canPublish,
  canWriteVerticalRecord,
  contributesToVertical,
  inVertical,
  verticalScope,
  type PermissionSubject,
  type VerticalKind,
  type VerticalRecord,
  type VerticalScope
} from "@/lib/permissions";

export const CONTRIBUTOR_ENTITY = "ResearchAreaContributor";

const KIND_NOUNS: Record<VerticalKind, { plural: string; base: string }> = {
  project: { plural: "Projects", base: "researcher" },
  publication: { plural: "Publications", base: "researcher" },
  post: { plural: "News articles", base: "author" },
  event: { plural: "Events", base: "editor" }
};

export function verticalWhere(scope: VerticalScope): { researchAreaId?: { in: string[] } } {
  return scope.all ? {} : { researchAreaId: { in: [...scope.areaIds] } };
}

export function requireVerticalScope(subject: PermissionSubject, kind: VerticalKind): VerticalScope {
  const scope = verticalScope(subject, kind);
  if (!scope) {
    const noun = KIND_NOUNS[kind];
    throw forbidden(
      `${noun.plural} need ${noun.base} access or higher, or a research area you contribute to. An editor can add you to one.`
    );
  }
  return scope;
}

export function assertVerticalWrite(
  subject: PermissionSubject,
  kind: VerticalKind,
  before: VerticalRecord | null,
  nextAreaId?: string | null
): void {
  if (canWriteVerticalRecord(subject, kind, before, nextAreaId)) return;
  if (before && !inVertical(subject, before.researchAreaId)) {
    throw forbidden(
      "This belongs to a research area you do not contribute to. An editor can add you to it, or make the change for you."
    );
  }
  throw forbidden("Choose one of the research areas you contribute to. Work outside them is added by an editor.");
}

export function assertInScope(scope: VerticalScope, record: { researchAreaId: string | null }): void {
  if (scope.all || belongsToVertical(record, scope.areaIds)) return;
  throw forbidden("This belongs to a research area you do not contribute to. An editor can add you to it.");
}

export function assertScopedRemoval(
  subject: PermissionSubject,
  scope: VerticalScope,
  record: { status: ContentStatus }
): void {
  if (scope.all || canPublish(subject)) return;
  if (record.status === "PUBLISHED" || record.status === "SCHEDULED") {
    throw forbidden("This is on the public site. Taking it off needs publishing rights, so ask an editor.");
  }
}

export async function assertPublicationsInScope(
  ids: readonly string[],
  areaIds: readonly string[],
  alreadyLinked: readonly string[]
): Promise<void> {
  const added = [...new Set(ids)].filter((id) => !alreadyLinked.includes(id));
  if (added.length === 0) return;
  const inScope = await prisma.publication.count({
    where: { id: { in: added }, researchAreaId: { in: [...areaIds] } }
  });
  if (inScope !== added.length) {
    throw forbidden("A project can only link publications from the research areas you contribute to.");
  }
}

export async function assertResearchAreaExists(areaId: string | null | undefined): Promise<void> {
  if (!areaId) return;
  const area = await prisma.researchArea.findFirst({ where: { id: areaId, deletedAt: null }, select: { id: true } });
  if (!area) throw badRequest("The research area this was filed under no longer exists. Choose another.");
}

export function assertPostWrite(
  subject: PermissionSubject,
  before: VerticalRecord | null,
  nextAreaId: string | null | undefined,
  fallback: () => void
): void {
  if (canWriteVerticalRecord(subject, "post", before, nextAreaId)) return;
  if (!contributesToVertical(subject)) fallback();
  assertVerticalWrite(subject, "post", before, nextAreaId);
}

export async function contributedAreas(areaIds: readonly string[]) {
  if (areaIds.length === 0) return [];
  return prisma.researchArea.findMany({
    where: { id: { in: [...areaIds] }, deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    select: { id: true, title: true, slug: true }
  });
}

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function claimVerticalInvites(
  tx: TxClient,
  context: AuditContext,
  account: { id: string; email: string; name: string }
): Promise<number> {
  const email = normaliseEmail(account.email);
  const invites = await tx.researchAreaContributorInvite.findMany({
    where: { email, researchArea: { deletedAt: null } },
    select: { id: true, researchAreaId: true, addedById: true, researchArea: { select: { title: true } } }
  });
  if (invites.length === 0) return 0;

  await tx.researchAreaContributor.createMany({
    data: invites.map((invite) => ({
      researchAreaId: invite.researchAreaId,
      userId: account.id,
      addedById: invite.addedById
    })),
    skipDuplicates: true
  });
  await tx.researchAreaContributorInvite.deleteMany({ where: { email } });

  await writeAuditMany(
    tx,
    context,
    invites.map((invite) => ({
      action: "PERMISSION_CHANGE" as const,
      entityType: CONTRIBUTOR_ENTITY,
      entityId: invite.researchAreaId,
      entityLabel: `${account.name} <${email}> on ${invite.researchArea.title}`,
      before: { researchAreaId: invite.researchAreaId, email, state: "invited" },
      after: { researchAreaId: invite.researchAreaId, userId: account.id, email, state: "contributor" }
    }))
  );
  return invites.length;
}

export interface ContributorRow {
  id: string;
  kind: "contributor" | "invite";
  name: string | null;
  email: string;
  roleLabel: string | null;
  active: boolean;
  addedAt: string;
  addedBy: string | null;
}

export async function listContributors(researchAreaId: string): Promise<ContributorRow[]> {
  const [contributors, invites] = await Promise.all([
    prisma.researchAreaContributor.findMany({
      where: { researchAreaId, user: { deletedAt: null, erasedAt: null } },
      orderBy: { addedAt: "asc" },
      select: {
        id: true,
        addedAt: true,
        addedBy: { select: { name: true } },
        user: { select: { name: true, email: true, role: true, isActive: true } }
      }
    }),
    prisma.researchAreaContributorInvite.findMany({
      where: { researchAreaId },
      orderBy: { addedAt: "asc" },
      select: { id: true, email: true, addedAt: true, addedBy: { select: { name: true } } }
    })
  ]);

  return [
    ...contributors.map((row) => ({
      id: row.id,
      kind: "contributor" as const,
      name: row.user.name,
      email: row.user.email,
      roleLabel: ROLE_LABELS[row.user.role],
      active: row.user.isActive,
      addedAt: row.addedAt.toISOString(),
      addedBy: row.addedBy?.name ?? null
    })),
    ...invites.map((row) => ({
      id: row.id,
      kind: "invite" as const,
      name: null,
      email: row.email,
      roleLabel: null,
      active: true,
      addedAt: row.addedAt.toISOString(),
      addedBy: row.addedBy?.name ?? null
    }))
  ];
}

export interface AreaReviewQueue {
  slug: string;
  title: string;
  projects: number;
  publications: number;
  posts: number;
  events: number;
}

export async function contributorReviewQueues(): Promise<AreaReviewQueue[]> {
  const where = {
    deletedAt: null,
    status: "IN_REVIEW" as const,
    researchArea: { deletedAt: null, contributors: { some: {} } }
  };
  const [areas, projects, publications, posts, events] = await Promise.all([
    prisma.researchArea.findMany({
      where: { deletedAt: null, contributors: { some: {} } },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      select: { id: true, slug: true, title: true }
    }),
    prisma.project.groupBy({ by: ["researchAreaId"], where, _count: { _all: true } }),
    prisma.publication.groupBy({ by: ["researchAreaId"], where, _count: { _all: true } }),
    prisma.post.groupBy({ by: ["researchAreaId"], where, _count: { _all: true } }),
    prisma.coeEvent.groupBy({ by: ["researchAreaId"], where, _count: { _all: true } })
  ]);
  const tally = (rows: { researchAreaId: string | null; _count: { _all: number } }[], id: string) =>
    rows.find((row) => row.researchAreaId === id)?._count._all ?? 0;
  return areas
    .map((area) => ({
      slug: area.slug,
      title: area.title,
      projects: tally(projects, area.id),
      publications: tally(publications, area.id),
      posts: tally(posts, area.id),
      events: tally(events, area.id)
    }))
    .filter((queue) => queue.projects + queue.publications + queue.posts + queue.events > 0);
}

export async function areaFilterOptions(scope: VerticalScope): Promise<{ value: string; label: string }[]> {
  const areas = await prisma.researchArea.findMany({
    where: { deletedAt: null, ...(scope.all ? {} : { id: { in: [...scope.areaIds] } }) },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    select: { slug: true, title: true },
    take: 100
  });
  return areas.map((area) => ({ value: area.slug, label: area.title }));
}
