import "server-only";

import { badRequest, forbidden } from "@/lib/api";
import { writeAuditMany, type AuditContext, type TxClient } from "@/lib/audit";
import { db } from "@/lib/db";
import { all, and, or, type Condition, type ModelAccessor } from "@prisma/orm-postgres/orm-client";
import type { Contract } from "@/prisma/contract.d";
import type { ContentStatus } from "@/lib/enums";
import { indexDocument, searchDocFromFile } from "@/lib/search/index";
import { textList } from "@/lib/sql";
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
  const { inScope } = await db.orm.public.Publication.where((publication) => publication.id.in(added))
    .where((publication) => publication.researchAreaId.in([...areaIds]))
    .aggregate((publications) => ({ inScope: publications.count() }));
  if (inScope !== added.length) {
    throw forbidden("A project can only link publications from the research areas you contribute to.");
  }
}

export async function assertResearchAreaExists(areaId: string | null | undefined): Promise<void> {
  if (!areaId) return;
  const area = await db.orm.public.ResearchArea.where({ id: areaId, deletedAt: null }).select("id").first();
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
  return db.orm.public.ResearchArea.where({ deletedAt: null })
    .where((area) => area.id.in([...areaIds]))
    .orderBy([(area) => area.sortOrder.asc(), (area) => area.title.asc()])
    .select("id", "title", "slug")
    .all();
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
  const invites = await tx.orm.public.ResearchAreaContributorInvite.where({ email })
    .where((invite) => invite.researchArea.some((area) => area.deletedAt.isNull()))
    .select("id", "researchAreaId", "addedById")
    .include("researchArea", (area) => area.select("title"))
    .all();
  if (invites.length === 0) return 0;

  await tx.orm.public.ResearchAreaContributor.createAndCount(
    invites.map((invite) => ({
      researchAreaId: invite.researchAreaId,
      userId: account.id,
      addedById: invite.addedById
    })),
    { onConflict: "skip" }
  );
  await tx.orm.public.ResearchAreaContributorInvite.where({ email }).deleteAndCount();

  await writeAuditMany(
    tx,
    context,
    invites.map((invite) => ({
      action: "PERMISSION_CHANGE" as const,
      entityType: CONTRIBUTOR_ENTITY,
      entityId: invite.researchAreaId,
      // Typed nullable as a refined to-one include; the filter above read only invites whose area is there.
      entityLabel: `${account.name} <${email}> on ${invite.researchArea?.title ?? ""}`,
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
    db.orm.public.ResearchAreaContributor.where({ researchAreaId })
      .where((contributor) => contributor.user.some((user) => and(user.deletedAt.isNull(), user.erasedAt.isNull())))
      .orderBy((contributor) => contributor.addedAt.asc())
      .select("id", "addedAt")
      .include("addedBy", (addedBy) => addedBy.select("name"))
      .include("user", (user) => user.select("name", "email", "role", "isActive"))
      .all(),
    db.orm.public.ResearchAreaContributorInvite.where({ researchAreaId })
      .orderBy((invite) => invite.addedAt.asc())
      .select("id", "email", "addedAt")
      .include("addedBy", (addedBy) => addedBy.select("name"))
      .all()
  ]);

  return [
    // A refined to-one include is typed nullable; the filter above read only rows whose account is there.
    ...contributors.flatMap(({ user, ...row }) =>
      user
        ? [
            {
              id: row.id,
              kind: "contributor" as const,
              name: user.name,
              email: user.email,
              roleLabel: ROLE_LABELS[user.role],
              active: user.isActive,
              addedAt: row.addedAt.toISOString(),
              addedBy: row.addedBy?.name ?? null
            }
          ]
        : []
    ),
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

type AreaRow = ModelAccessor<Contract, "ResearchArea", "public">;

/** A research area that is not in the recycle bin and has at least one contributor. */
const contributedArea = (area: AreaRow) => and(area.deletedAt.isNull(), area.contributors.some());

export async function contributorReviewQueues(): Promise<AreaReviewQueue[]> {
  const inReview = { deletedAt: null, status: "IN_REVIEW" } as const;
  const [areas, projects, publications, posts, events] = await Promise.all([
    db.orm.public.ResearchArea.where(contributedArea)
      .orderBy([(area) => area.sortOrder.asc(), (area) => area.title.asc()])
      .select("id", "slug", "title")
      .all(),
    db.orm.public.Project.where(inReview)
      .where((row) => row.researchArea.some(contributedArea))
      .groupBy("researchAreaId")
      .aggregate((rows) => ({ count: rows.count() })),
    db.orm.public.Publication.where(inReview)
      .where((row) => row.researchArea.some(contributedArea))
      .groupBy("researchAreaId")
      .aggregate((rows) => ({ count: rows.count() })),
    db.orm.public.Post.where(inReview)
      .where((row) => row.researchArea.some(contributedArea))
      .groupBy("researchAreaId")
      .aggregate((rows) => ({ count: rows.count() })),
    db.orm.public.CoeEvent.where(inReview)
      .where((row) => row.researchArea.some(contributedArea))
      .groupBy("researchAreaId")
      .aggregate((rows) => ({ count: rows.count() }))
  ]);
  const tally = (rows: readonly { researchAreaId: string | null; count: number }[], id: string) =>
    rows.find((row) => row.researchAreaId === id)?.count ?? 0;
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
  const areas = await db.orm.public.ResearchArea.where({ deletedAt: null })
    .where((area) => (scope.all ? all() : area.id.in([...scope.areaIds])))
    .orderBy([(area) => area.sortOrder.asc(), (area) => area.title.asc()])
    .select("slug", "title")
    .limit(100)
    .all();
  return areas.map((area) => ({ value: area.slug, label: area.title }));
}

const LIVE_STATUSES: ContentStatus[] = ["PUBLISHED", "SCHEDULED"];

/** The columns `beyondOwnDrafts` reads, which a project, an article, an event and a publication all have. */
interface AreaRecordColumns {
  readonly researchAreaId: { isNull(): Condition<Contract>; notIn(values: string[]): Condition<Contract> };
  readonly status: { in(values: ContentStatus[]): Condition<Contract> };
}

function beyondOwnDrafts(subject: PermissionSubject) {
  const areas = [...(subject.verticalAreaIds ?? [])];
  const mayPublish = canPublish(subject);
  return (row: AreaRecordColumns) =>
    or(
      row.researchAreaId.isNull(),
      row.researchAreaId.notIn(areas),
      ...(mayPublish ? [] : [row.status.in(LIVE_STATUSES)])
    );
}

/**
 * Documents, screen framings, page sections, settings and sent newsletters name a picture or a file by
 * its id inside JSON rather than through a relation, so they are searched as text. A mention in one of
 * the subject's own unpublished projects, articles or events is theirs; every other mention holds it.
 *
 * Every table and JSON column searched is written out in the statement: an interpolated value is always a
 * parameter, and a table or a column name cannot be one.
 */
async function mentionedBeyondOwnDrafts(subject: PermissionSubject, ids: readonly string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const areas = [...(subject.verticalAreaIds ?? [])];
  const mayPublish = canPublish(subject);
  // Built anew for each of the three places it stands, so none depends on how a reused fragment's
  // parameters are numbered.
  const ownDraft = () =>
    mayPublish
      ? db.raw.sql`COALESCE("researchAreaId" = ANY(${textList(areas)}), false)`.returns("pg/bool@1")
      : db.raw.sql`COALESCE("researchAreaId" = ANY(${textList(areas)}) AND "status" NOT IN ('PUBLISHED', 'SCHEDULED'), false)`.returns(
          "pg/bool@1"
        );
  const rows = await db.query(
    db.raw.sql`SELECT "candidate" FROM unnest(${textList([...ids])}) AS "candidate"
               WHERE EXISTS (
                 SELECT 1 FROM "projects" WHERE ("body"::text LIKE '%' || "candidate" || '%' OR "coverScreens"::text LIKE '%' || "candidate" || '%') AND NOT ${ownDraft()}
                 UNION ALL
                 SELECT 1 FROM "posts" WHERE ("body"::text LIKE '%' || "candidate" || '%' OR "coverScreens"::text LIKE '%' || "candidate" || '%') AND NOT ${ownDraft()}
                 UNION ALL
                 SELECT 1 FROM "events" WHERE ("body"::text LIKE '%' || "candidate" || '%' OR "coverScreens"::text LIKE '%' || "candidate" || '%') AND NOT ${ownDraft()}
                 UNION ALL
                 SELECT 1 FROM "research_areas" WHERE "body"::text LIKE '%' || "candidate" || '%' OR "coverScreens"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "people" WHERE "bioRich"::text LIKE '%' || "candidate" || '%' OR "photoScreens"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "crafts" WHERE "body"::text LIKE '%' || "candidate" || '%' OR "coverScreens"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "craft_media" WHERE "assetScreens"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "project_media" WHERE "assetScreens"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "event_media" WHERE "assetScreens"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "gallery_albums" WHERE "coverScreens"::text LIKE '%' || "candidate" || '%' OR "spineScreens"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "gallery_items" WHERE "assetScreens"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "partners" WHERE "logoScreens"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "page_sections" WHERE "data"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "page_templates" WHERE "blocks"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "newsletter_issues" WHERE "body"::text LIKE '%' || "candidate" || '%' OR "templateData"::text LIKE '%' || "candidate" || '%' OR "emailMediaIds"::text LIKE '%' || "candidate" || '%'
                 UNION ALL
                 SELECT 1 FROM "settings" WHERE "value"::text LIKE '%' || "candidate" || '%'
               )`
      .returnsRow({ candidate: "pg/text@1" })
      .build()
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
  const rows = await db.orm.public.MediaAsset.where({ deletedAt: null })
    .where((asset) => asset.id.in([...ids]))
    .select("id", "uploaderId")
    .include("userAvatars", (uses) => uses.count())
    .include("pageSeoImages", (uses) => uses.count())
    .include("personPhotos", (uses) => uses.count())
    .include("partnerLogos", (uses) => uses.count())
    .include("craftImages", (uses) => uses.count())
    .include("craftCovers", (uses) => uses.count())
    .include("albumCovers", (uses) => uses.count())
    .include("albumSpines", (uses) => uses.count())
    .include("albumItems", (uses) => uses.count())
    .include("researchAreaCovers", (uses) => uses.count())
    .include("collections", (uses) => uses.count())
    .include("projectCovers", (uses) => uses.where(beyond).count())
    .include("postCovers", (uses) => uses.where(beyond).count())
    .include("eventCovers", (uses) => uses.where(beyond).count())
    .include("projectGallery", (uses) => uses.where((entry) => entry.project.some(beyond)).count())
    .include("eventGallery", (uses) => uses.where((entry) => entry.event.some(beyond)).count())
    .all();
  const unused: string[] = [];
  // Each relation's count sits on the row beside the two columns read with it.
  for (const { id, uploaderId, ...uses } of rows) {
    if (uploaderId !== subject.id) locks.set(id, ASSET_LOCK_REASONS.notYours);
    else if (Object.values(uses).some((count) => count > 0)) locks.set(id, ASSET_LOCK_REASONS.heldElsewhere);
    else unused.push(id);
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
    db.orm.public.FileAsset.where({ deletedAt: null })
      .where((file) => file.id.in([...ids]))
      .select("id", "uploaderId", "isPublic")
      .include("projects", (projects) => projects.where((entry) => entry.project.some(beyond)).count())
      .all(),
    db.orm.public.Publication.where((publication) => publication.pdfFileId.in([...ids]))
      .where(beyond)
      .select("pdfFileId")
      .all()
  ]);
  const attached = new Set(papers.map((paper) => paper.pdfFileId));
  const unused: string[] = [];
  for (const row of rows) {
    if (row.uploaderId !== subject.id) locks.set(row.id, ASSET_LOCK_REASONS.notYours);
    else if (row.projects > 0 || attached.has(row.id) || (row.isPublic && !canPublish(subject))) {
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

const OPENED_FILE = db.orm.public.FileAsset.fragment((files) =>
  files
    .select("id", "slug", "title", "description", "category", "isPublic", "expiresAt", "deletedAt")
    .include("uploader", (uploader) => uploader.select("id", "role", "canPublish", "canManageMedia"))
);

export async function attachedFileIds(kind: VerticalKind, recordId: string, client: TxClient = db): Promise<string[]> {
  if (kind === "project") {
    return (await client.orm.public.ProjectFile.where({ projectId: recordId }).select("fileId").all()).map(
      (entry) => entry.fileId
    );
  }
  if (kind === "publication") {
    const paper = await client.orm.public.Publication.where({ id: recordId }).select("pdfFileId").first();
    return paper?.pdfFileId ? [paper.pdfFileId] : [];
  }
  return [];
}

export async function filesOpenedOnPublish(ids: readonly string[], client: TxClient = db) {
  const unique = [...new Set(ids)].filter((id) => id.length > 0);
  if (unique.length === 0) return [];
  const rows = await client.orm.public.FileAsset.where({ deletedAt: null, isPublic: false })
    .where((file) => file.id.in(unique))
    .where((file) => file.uploaderId.isNotNull())
    .with(OPENED_FILE)
    .orderBy((file) => file.title.asc())
    .all();
  return rows.filter((row) => row.uploader !== null && !canSetFileVisibility(row.uploader));
}

export async function openFilesOnPublish(
  tx: TxClient,
  context: AuditContext,
  ids: readonly string[]
): Promise<number> {
  const rows = await filesOpenedOnPublish(ids, tx);
  for (const row of rows) {
    const opened = await tx.orm.public.FileAsset.where({ id: row.id }).updateAndCount({ isPublic: true });
    // Read a moment ago in this same transaction, so only a concurrent removal leaves nothing to open. The
    // save fails and rolls back rather than indexing and logging a file that is not there.
    if (opened === 0) throw new Error(`The file ${row.id} was removed while it was being made public.`);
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
