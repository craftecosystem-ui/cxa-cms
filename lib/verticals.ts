import "server-only";

import { badRequest, forbidden } from "@/lib/api";
import { writeAuditMany, type AuditContext, type TxClient } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { all, type Condition } from "@prisma/orm-postgres/orm-client";
import type { Contract } from "@/prisma/contract.d";
import { indexDocument, searchDocFromFile } from "@/lib/search/index";
import { Prisma, type ContentStatus } from "@prisma/client";
import {
  ROLE_LABELS,
  belongsToVertical,
  canManageMedia,
  canPublish,
  canSetFileVisibility,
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

/**
 * `verticalWhere` for Prisma 8, as one condition for `.where(...)`: a contributor sees only the records
 * of their own research areas. An empty list of areas matches nothing (`in` of no values is FALSE), and
 * a record filed under no area is excluded. Everybody else matches every row.
 */
export function verticalFilter(scope: VerticalScope) {
  const areaIds = scope.all ? null : [...scope.areaIds];
  return (row: { readonly researchAreaId: { in(values: string[]): Condition<Contract> } }) =>
    areaIds === null ? all() : row.researchAreaId.in(areaIds);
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

const LIVE_STATUSES: ContentStatus[] = ["PUBLISHED", "SCHEDULED"];

function beyondOwnDrafts(subject: PermissionSubject) {
  const areas = [...(subject.verticalAreaIds ?? [])];
  return {
    OR: [
      { researchAreaId: null },
      { researchAreaId: { notIn: areas } },
      ...(canPublish(subject) ? [] : [{ status: { in: LIVE_STATUSES } }])
    ]
  };
}

const AREA_RECORD_JSON: readonly [string, readonly string[]][] = [
  ["projects", ["body", "coverScreens"]],
  ["posts", ["body", "coverScreens"]],
  ["events", ["body", "coverScreens"]]
];

const OTHER_JSON: readonly [string, readonly string[]][] = [
  ["research_areas", ["body", "coverScreens"]],
  ["people", ["bioRich", "photoScreens"]],
  ["crafts", ["body", "coverScreens"]],
  ["craft_media", ["assetScreens"]],
  ["project_media", ["assetScreens"]],
  ["event_media", ["assetScreens"]],
  ["gallery_albums", ["coverScreens", "spineScreens"]],
  ["gallery_items", ["assetScreens"]],
  ["partners", ["logoScreens"]],
  ["page_sections", ["data"]],
  ["page_templates", ["blocks"]],
  ["newsletter_issues", ["body", "templateData", "emailMediaIds"]],
  ["settings", ["value"]]
];

/**
 * Documents, screen framings, page sections, settings and sent newsletters name a picture or a file by
 * its id inside JSON rather than through a relation, so they are searched as text. A mention in one of
 * the subject's own unpublished projects, articles or events is theirs; every other mention holds it.
 */
async function mentionedBeyondOwnDrafts(subject: PermissionSubject, ids: readonly string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const areas = [...(subject.verticalAreaIds ?? [])];
  const unpublished = canPublish(subject) ? Prisma.empty : Prisma.sql` AND "status" NOT IN ('PUBLISHED', 'SCHEDULED')`;
  const ownDraft = Prisma.sql`COALESCE("researchAreaId" = ANY(${areas}::text[])${unpublished}, false)`;
  const mentions = (columns: readonly string[]) =>
    Prisma.join(
      columns.map((column) => Prisma.sql`${Prisma.raw(`"${column}"`)}::text LIKE '%' || "candidate" || '%'`),
      " OR "
    );
  const probes = [
    ...AREA_RECORD_JSON.map(
      ([table, columns]) =>
        Prisma.sql`SELECT 1 FROM ${Prisma.raw(`"${table}"`)} WHERE (${mentions(columns)}) AND NOT ${ownDraft}`
    ),
    ...OTHER_JSON.map(([table, columns]) => Prisma.sql`SELECT 1 FROM ${Prisma.raw(`"${table}"`)} WHERE ${mentions(columns)}`)
  ];
  const rows = await prisma.$queryRaw<{ candidate: string }[]>(
    Prisma.sql`SELECT "candidate" FROM unnest(${[...ids]}::text[]) AS "candidate"
               WHERE EXISTS (${Prisma.join(probes, " UNION ALL ")})`
  );
  return new Set(rows.map((row) => row.candidate));
}

export const ASSET_LOCK_REASONS = {
  notYours: "Someone else uploaded this, so only a media manager can change or remove it.",
  heldElsewhere: "This is on the public site or used outside your research areas, so only a media manager can change or remove it."
} as const;

/**
 * Which of these pictures the subject may not change or remove, and why. A contributor changes only a
 * picture they uploaded that nothing beyond their own unpublished work uses: a live record shows it to
 * the public, and a person's photograph, a page, an album, a newsletter or another area's record hold it
 * for somebody else. A media role keeps its own rule. Fails closed: a record with no area counts as
 * somebody else's. The routes refuse with these reasons and the screens show them, so one rule decides both.
 */
export async function mediaLocks(subject: PermissionSubject, ids: readonly string[]): Promise<Map<string, string>> {
  const locks = new Map<string, string>();
  if (canManageMedia(subject) || ids.length === 0) return locks;
  const beyond = beyondOwnDrafts(subject);
  const rows = await prisma.mediaAsset.findMany({
    where: { id: { in: [...ids] }, deletedAt: null },
    select: {
      id: true,
      uploaderId: true,
      _count: {
        select: {
          userAvatars: true,
          pageSeoImages: true,
          personPhotos: true,
          partnerLogos: true,
          craftImages: true,
          craftCovers: true,
          albumCovers: true,
          albumSpines: true,
          albumItems: true,
          researchAreaCovers: true,
          collections: true,
          projectCovers: { where: beyond },
          postCovers: { where: beyond },
          eventCovers: { where: beyond },
          projectGallery: { where: { project: beyond } },
          eventGallery: { where: { event: beyond } }
        }
      }
    }
  });
  const unused: string[] = [];
  for (const row of rows) {
    if (row.uploaderId !== subject.id) locks.set(row.id, ASSET_LOCK_REASONS.notYours);
    else if (Object.values(row._count).some((count) => count > 0)) locks.set(row.id, ASSET_LOCK_REASONS.heldElsewhere);
    else unused.push(row.id);
  }
  for (const id of await mentionedBeyondOwnDrafts(subject, unused)) locks.set(id, ASSET_LOCK_REASONS.heldElsewhere);
  return locks;
}

/**
 * The same rule for the file store: their own upload, attached to nothing beyond their own unpublished
 * work and not open to the public, since a public file is served on the site whatever links to it.
 */
export async function fileLocks(subject: PermissionSubject, ids: readonly string[]): Promise<Map<string, string>> {
  const locks = new Map<string, string>();
  if (canManageMedia(subject) || ids.length === 0) return locks;
  const beyond = beyondOwnDrafts(subject);
  const [rows, papers] = await Promise.all([
    prisma.fileAsset.findMany({
      where: { id: { in: [...ids] }, deletedAt: null },
      select: { id: true, uploaderId: true, isPublic: true, _count: { select: { projects: { where: { project: beyond } } } } }
    }),
    prisma.publication.findMany({
      where: { pdfFileId: { in: [...ids] }, ...beyond },
      select: { pdfFileId: true }
    })
  ]);
  const attached = new Set(papers.map((paper) => paper.pdfFileId));
  const unused: string[] = [];
  for (const row of rows) {
    if (row.uploaderId !== subject.id) locks.set(row.id, ASSET_LOCK_REASONS.notYours);
    else if (row._count.projects > 0 || attached.has(row.id) || (row.isPublic && !canPublish(subject))) {
      locks.set(row.id, ASSET_LOCK_REASONS.heldElsewhere);
    }
    else unused.push(row.id);
  }
  for (const id of await mentionedBeyondOwnDrafts(subject, unused)) locks.set(id, ASSET_LOCK_REASONS.heldElsewhere);
  return locks;
}

export async function withMediaLocks<T extends { id: string }>(
  subject: PermissionSubject,
  rows: readonly T[]
): Promise<(T & { lockedReason: string | null })[]> {
  const locks = await mediaLocks(subject, rows.map((row) => row.id));
  return rows.map((row) => ({ ...row, lockedReason: locks.get(row.id) ?? null }));
}

export async function withFileLocks<T extends { id: string }>(
  subject: PermissionSubject,
  rows: readonly T[]
): Promise<(T & { lockedReason: string | null })[]> {
  const locks = await fileLocks(subject, rows.map((row) => row.id));
  return rows.map((row) => ({ ...row, lockedReason: locks.get(row.id) ?? null }));
}

export async function assertOwnMediaChange(subject: PermissionSubject, assetId: string): Promise<void> {
  const reason = (await mediaLocks(subject, [assetId])).get(assetId);
  if (reason) throw forbidden(reason);
}

export async function assertOwnFileChange(subject: PermissionSubject, fileId: string): Promise<void> {
  const reason = (await fileLocks(subject, [fileId])).get(fileId);
  if (reason) throw forbidden(reason);
}

const OPENED_FILE_SELECT = {
  id: true,
  slug: true,
  title: true,
  description: true,
  category: true,
  isPublic: true,
  expiresAt: true,
  deletedAt: true,
  uploader: { select: { id: true, role: true, canPublish: true, canManageMedia: true } }
} as const;

export async function attachedFileIds(kind: VerticalKind, recordId: string, client: TxClient = prisma): Promise<string[]> {
  if (kind === "project") {
    return (await client.projectFile.findMany({ where: { projectId: recordId }, select: { fileId: true } })).map(
      (entry) => entry.fileId
    );
  }
  if (kind === "publication") {
    const paper = await client.publication.findUnique({ where: { id: recordId }, select: { pdfFileId: true } });
    return paper?.pdfFileId ? [paper.pdfFileId] : [];
  }
  return [];
}

export async function filesOpenedOnPublish(ids: readonly string[], client: TxClient = prisma) {
  const unique = [...new Set(ids)].filter((id) => id.length > 0);
  if (unique.length === 0) return [];
  const rows = await client.fileAsset.findMany({
    where: { id: { in: unique }, deletedAt: null, isPublic: false, uploaderId: { not: null } },
    select: OPENED_FILE_SELECT,
    orderBy: { title: "asc" }
  });
  return rows.filter((row) => row.uploader !== null && !canSetFileVisibility(row.uploader));
}

export async function openFilesOnPublish(
  tx: TxClient,
  context: AuditContext,
  ids: readonly string[]
): Promise<number> {
  const rows = await filesOpenedOnPublish(ids, tx);
  for (const row of rows) {
    await tx.fileAsset.update({ where: { id: row.id }, data: { isPublic: true } });
    await indexDocument(tx, searchDocFromFile({ ...row, isPublic: true }));
  }
  await writeAuditMany(
    tx,
    context,
    rows.map((row) => ({
      action: "UPDATE" as const,
      entityType: "FileAsset",
      entityId: row.id,
      entityLabel: row.title,
      before: { isPublic: false },
      after: { isPublic: true }
    }))
  );
  return rows.length;
}

export function fileOpeningNote(titles: readonly string[]): string | null {
  if (titles.length === 0) return null;
  const named = titles.map((title) => `“${title}”`);
  const list = named.length === 1 ? named[0] : `${named.slice(0, -1).join(", ")} and ${named[named.length - 1]}`;
  return `Publishing also makes ${list} downloadable from the site.`;
}
