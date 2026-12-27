import type { NextRequest } from "next/server";
import type { JsonValue } from "@prisma/orm-framework/contract";
import type { CollectionRowOf } from "@prisma/orm-postgres/orm-client";
import { z } from "@/lib/zod";
import { richTextLinksAreSafe, UNSAFE_RICH_TEXT_LINK_MESSAGE } from "@/lib/safe-href";
import { db } from "@/lib/db";
import { projectProfileOrders } from "@/lib/people/profile-order";
import type { ContentStatus } from "@/lib/enums";
import type { Project } from "@/lib/models";
import {
  assertSameOrigin,
  badRequest,
  clientIp,
  conflict,
  forbidden,
  notFound,
  ok,
  route,
  userAgent
} from "@/lib/api";
import { mutateWithHistory, type AuditContext, type TxClient } from "@/lib/audit";
import { requireUser, type SessionUser } from "@/lib/auth/current-user";
import { isLive } from "@/lib/content";
import { MEDIA_IMAGE_COLUMNS, MEDIA_VARIANTS } from "@/lib/media/select";
import { canPublish, holdsLiveEditForReview } from "@/lib/permissions";
import { holdLiveEdit } from "@/lib/pending-edits";
import { indexDocument, removeDocument, searchDocFromProject, searchUrlFor } from "@/lib/search/index";
import { parseStudioJson, screenFramingField } from "@/lib/studio/crud";
import { clamp } from "@/lib/utils";
import {
  assertInScope,
  assertPublicationsInScope,
  assertScopedRemoval,
  assertVerticalWrite,
  attachedFileIds,
  openFilesOnPublish,
  requireVerticalScope
} from "@/lib/verticals";

/**
 * One project: read it, save it, or move it to the recycle bin.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * `PATCH` IS PARTIAL, AND EACH REPEATED SET IS ALL-OR-NOTHING. A key that is absent is left alone; a key
 * that is present REPLACES the whole set. That is what lets the list screen's "Archive" button send
 * `{ status: "ARCHIVED" }` without emptying the project's team, and lets the editor send the whole team
 * and have the removals actually happen.
 *
 * ⚠ THE HELPERS BELOW ARE DUPLICATED FROM THE SIBLING COLLECTION ROUTE, DELIBERATELY. A `route.ts` is
 * validated by Next against the shape of a route module, so importing shared code out of one is a
 * dependency on behaviour Next does not promise. The two copies are the same rules written twice: if a
 * validation rule changes in one, change it in the other in the same commit.
 *
 * RENAMING A LIVE PROJECT LEAVES A REDIRECT BEHIND, and re-points any redirect that already aimed at the
 * old address so a second rename does not build a chain. A draft is not redirected — nothing outside the
 * studio ever had that address.
 *
 * PUBLISHING AND UNPUBLISHING ARE THE SAME PERMISSION, checked on the TRANSITION. Editing the prose of a
 * published project needs no publish right; taking it off the site does.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

const MAX_MEMBERS = 100;
const MAX_MILESTONES = 100;
const MAX_GALLERY = 200;
const MAX_LINKS = 200;
const MAX_FAQS = 50;

const CONTENT_STATUSES = ["DRAFT", "IN_REVIEW", "SCHEDULED", "PUBLISHED", "ARCHIVED"] as const;

const slugField = z
  .string()
  .trim()
  .min(1, "The web address is empty. It is the part after /projects/ and it cannot be blank.")
  .max(96, "Keep the web address to 96 characters or fewer.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "A web address can only use lower-case letters, numbers and single hyphens — “bagru-block-printing”, not “Bagru Block Printing”."
  );

// Every link mark is checked against lib/safe-href.ts on SAVE, not only when rendering: a stored
// `javascript:` or `//evil.example` href is refused here, in front of whoever sent it.
const richTextField = z
  .union([
    z.object({ type: z.literal("doc"), content: z.array(z.unknown()).optional() }).loose(),
    z.null()
  ])
  .refine(richTextLinksAreSafe, { message: UNSAFE_RICH_TEXT_LINK_MESSAGE });

const idField = z.string().trim().min(1).max(64);

const PatchBody = z.object({
  title: z.string().trim().min(1, "The project needs a title.").max(300).optional(),
  slug: slugField.optional(),
  tagline: z.string().trim().max(300).nullable().optional(),
  summary: z.string().trim().max(3000).nullable().optional(),
  body: richTextField.optional(),
  state: z.enum(["PROPOSED", "ACTIVE", "COMPLETED", "ON_HOLD"]).optional(),
  researchAreaId: idField.nullable().optional(),
  fundingBody: z.string().trim().max(300).nullable().optional(),
  fundingAmount: z.string().trim().max(80).nullable().optional(),
  fundingCurrency: z.string().trim().max(12).nullable().optional(),
  startedOn: z.coerce.date().nullable().optional(),
  endedOn: z.coerce.date().nullable().optional(),
  progress: z.number().int().nullable().optional(),
  coverId: idField.nullable().optional(),
  /**
   * Per-screen framing for the cover. `.nullable().optional()` — the two are different statements and
   * both are needed: absent means "the form did not send it, leave the column alone", null means "the
   * editor cleared it". See `screenFramingField` in lib/studio/crud.ts.
   */
  coverScreens: screenFramingField(),
  members: z
    .array(z.object({ personId: idField, role: z.string().trim().max(160).nullable().optional() }))
    .max(MAX_MEMBERS, `A project can name up to ${MAX_MEMBERS} people.`)
    .optional(),
  milestones: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(300),
        detail: z.string().trim().max(2000).nullable().optional(),
        dueOn: z.coerce.date().nullable().optional(),
        completedOn: z.coerce.date().nullable().optional()
      })
    )
    .max(MAX_MILESTONES, `A project can have up to ${MAX_MILESTONES} milestones.`)
    .optional(),
  media: z
    .array(
      z.object({
        assetId: idField,
        caption: z.string().trim().max(600).nullable().optional(),
        /**
         * The row's per-screen framing, accepted beside the id it frames. Without it here the panel in the
         * editor would be a control that saves successfully and changes nothing — see `coverScreens` above.
         */
        assetScreens: screenFramingField()
      })
    )
    .max(MAX_GALLERY, `A project gallery can hold up to ${MAX_GALLERY} pictures.`)
    .optional(),
  fileIds: z.array(idField).max(MAX_LINKS).optional(),
  publicationIds: z.array(idField).max(MAX_LINKS).optional(),
  partnerIds: z.array(idField).max(MAX_LINKS).optional(),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(500),
        answer: z.string().trim().min(1).max(4000)
      })
    )
    .max(MAX_FAQS, `A project can have up to ${MAX_FAQS} questions and answers.`)
    .optional(),
  isFeatured: z.boolean().optional(),
  sortOrder: z.number().int().min(-9999).max(9999).optional(),
  status: z.enum(CONTENT_STATUSES).optional(),
  /** Defaults to true where it applies: leaving a link broken is never the safer default. */
  createRedirect: z.boolean().optional()
});

type ProjectInput = z.infer<typeof PatchBody>;

const PROJECT_INDEX = db.orm.public.Project.fragment((projects) =>
  projects
    .select("id", "slug", "title", "tagline", "summary", "body", "state", "fundingBody", "status", "publishedAt", "deletedAt")
    .include("researchArea", (area) => area.select("title"))
);

type ProjectIndexRow = CollectionRowOf<ReturnType<typeof PROJECT_INDEX>>;

/**
 * A nullable `Json` column: nothing to store is SQL NULL. (Prisma 7 wrote the JSON value `null` here,
 * `Prisma.JsonNull`; Prisma 8 has one null, and both read back as `null`.)
 */
function jsonColumn(value: unknown): JsonValue | null {
  if (value === null || value === undefined) return null;
  return value as JsonValue;
}

/** Keep the FIRST occurrence of each id. The editor's order is the printed order, so first wins. */
function dedupeBy<T>(rows: readonly T[], key: (row: T) => string): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const row of rows) {
    const id = key(row);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(row);
  }
  return out;
}

async function assertReferencesExist(
  ids: readonly string[],
  noun: string,
  lookup: (ids: string[]) => Promise<{ id: string; label: string; deletedAt: Date | null }[]>
): Promise<void> {
  if (ids.length === 0) return;
  const rows = await lookup([...new Set(ids)]);
  const byId = new Map(rows.map((row) => [row.id, row]));

  const missing: string[] = [];
  const binned: string[] = [];
  for (const id of new Set(ids)) {
    const row = byId.get(id);
    if (!row) missing.push(id);
    else if (row.deletedAt) binned.push(row.label);
  }

  if (binned.length > 0) {
    throw badRequest(
      `${binned.length === 1 ? `The ${noun} “${binned[0]}” is` : `${binned.length} of the ${noun}s you chose are`} ` +
        `in the recycle bin: ${binned.join(", ")}. Restore ${binned.length === 1 ? "it" : "them"} or take ` +
        `${binned.length === 1 ? "it" : "them"} off this project.`
    );
  }
  if (missing.length > 0) {
    throw badRequest(
      `${missing.length === 1 ? `One ${noun} on this project no longer exists` : `${missing.length} ${noun}s on this project no longer exist`}. ` +
        "Reload the page to see what is still there, then save again."
    );
  }
}

async function assertProjectReferences(body: ProjectInput): Promise<void> {
  if (body.researchAreaId) {
    const area = await db.orm.public.ResearchArea.where({ id: body.researchAreaId, deletedAt: null })
      .select("id")
      .first();
    if (!area) {
      throw badRequest("The research area this project was filed under no longer exists. Choose another.");
    }
  }

  if (body.coverId) {
    const cover = await db.orm.public.MediaAsset.where({ id: body.coverId, deletedAt: null }).select("id").first();
    if (!cover) throw badRequest("The cover picture no longer exists in the media library. Choose another.");
  }

  await assertReferencesExist(
    (body.members ?? []).map((member) => member.personId),
    "person",
    async (ids) =>
      (await db.orm.public.Person.where((person) => person.id.in(ids)).select("id", "name", "deletedAt").all()).map(
        (row) => ({ id: row.id, label: row.name, deletedAt: row.deletedAt })
      )
  );

  await assertReferencesExist(
    (body.media ?? []).map((entry) => entry.assetId),
    "picture",
    async (ids) =>
      (
        await db.orm.public.MediaAsset.where((asset) => asset.id.in(ids)).select("id", "fileName", "deletedAt").all()
      ).map((row) => ({ id: row.id, label: row.fileName, deletedAt: row.deletedAt }))
  );

  await assertReferencesExist(body.fileIds ?? [], "file", async (ids) =>
    (await db.orm.public.FileAsset.where((file) => file.id.in(ids)).select("id", "title", "deletedAt").all()).map(
      (row) => ({ id: row.id, label: row.title, deletedAt: row.deletedAt })
    )
  );

  await assertReferencesExist(body.publicationIds ?? [], "publication", async (ids) =>
    (
      await db.orm.public.Publication.where((publication) => publication.id.in(ids))
        .select("id", "title", "deletedAt")
        .all()
    ).map((row) => ({ id: row.id, label: row.title, deletedAt: row.deletedAt }))
  );

  await assertReferencesExist(body.partnerIds ?? [], "partner", async (ids) =>
    (await db.orm.public.Partner.where((partner) => partner.id.in(ids)).select("id", "name", "deletedAt").all()).map(
      (row) => ({ id: row.id, label: row.name, deletedAt: row.deletedAt })
    )
  );
}

/** Replace only the sets the payload carried. Positions come from the array order, never from the wire. */
async function replaceProjectSets(tx: TxClient, projectId: string, body: ProjectInput): Promise<void> {
  if (body.members) {
    const members = dedupeBy(body.members, (member) => member.personId);
    const profileOrders = await projectProfileOrders(tx, projectId);
    await tx.orm.public.ProjectMember.where({ projectId }).deleteAndCount();
    if (members.length > 0) {
      await tx.orm.public.ProjectMember.createAndCount(
        members.map((member, position) => ({
          projectId,
          personId: member.personId,
          role: member.role?.trim() || null,
          position,
          personOrder: profileOrders.get(member.personId) ?? null
        }))
      );
    }
  }

  if (body.milestones) {
    await tx.orm.public.ProjectMilestone.where({ projectId }).deleteAndCount();
    if (body.milestones.length > 0) {
      await tx.orm.public.ProjectMilestone.createAndCount(
        body.milestones.map((milestone, position) => ({
          projectId,
          title: milestone.title,
          detail: milestone.detail?.trim() || null,
          dueOn: milestone.dueOn ?? null,
          completedOn: milestone.completedOn ?? null,
          position
        }))
      );
    }
  }

  if (body.media) {
    const media = dedupeBy(body.media, (entry) => entry.assetId);
    await tx.orm.public.ProjectMedia.where({ projectId }).deleteAndCount();
    if (media.length > 0) {
      await tx.orm.public.ProjectMedia.createAndCount(
        media.map((entry, position) => ({
          projectId,
          assetId: entry.assetId,
          caption: entry.caption?.trim() || null,
          // The list is replaced whole on every save, so this row is a create either way and the framing
          // has to come with it or a save would be how an editor loses one.
          assetScreens: jsonColumn(entry.assetScreens),
          position
        }))
      );
    }
  }

  if (body.fileIds) {
    const fileIds = [...new Set(body.fileIds)];
    await tx.orm.public.ProjectFile.where({ projectId }).deleteAndCount();
    if (fileIds.length > 0) {
      await tx.orm.public.ProjectFile.createAndCount(fileIds.map((fileId, position) => ({ projectId, fileId, position })));
    }
  }

  if (body.partnerIds) {
    const partnerIds = [...new Set(body.partnerIds)];
    await tx.orm.public.ProjectPartner.where({ projectId }).deleteAndCount();
    if (partnerIds.length > 0) {
      await tx.orm.public.ProjectPartner.createAndCount(
        partnerIds.map((partnerId, position) => ({ projectId, partnerId, position }))
      );
    }
  }

  if (body.faqs) {
    await tx.orm.public.ProjectFaq.where({ projectId }).deleteAndCount();
    if (body.faqs.length > 0) {
      await tx.orm.public.ProjectFaq.createAndCount(
        body.faqs.map((faq, position) => ({
          projectId,
          question: faq.question,
          answer: faq.answer,
          position
        }))
      );
    }
  }

  if (body.publicationIds) {
    // The implicit many-to-many, replaced whole as Prisma 7's `set` replaced it. Its join table
    // `_ProjectPublications` is the model `ProjectPublications`: `A` the project, `B` the publication.
    // `set` was an update of the project row, so Prisma 7's `@updatedAt` moved with it; the join-table writes
    // never touch that row, so it is written by hand, and a project gone since it was read fails the save.
    if ((await tx.orm.public.Project.where({ id: projectId }).updateAndCount({ updatedAt: new Date() })) === 0) {
      throw new Error(`The project ${projectId} was removed while its publications were being linked.`);
    }
    const publicationIds = [...new Set(body.publicationIds)];
    await tx.orm.public.ProjectPublications.where({ A: projectId }).deleteAndCount();
    if (publicationIds.length > 0) {
      await tx.orm.public.ProjectPublications.createAndCount(
        publicationIds.map((publicationId) => ({ A: projectId, B: publicationId }))
      );
    }
  }
}

function auditContext(request: NextRequest, actor: { id: string; email: string }): AuditContext {
  return { actor, ipAddress: clientIp(request), userAgent: userAgent(request) };
}

/**
 * Refuse a publication-state CHANGE the reader is not allowed to make. Only a change is governed — saving
 * a published project with its status unchanged is an ordinary edit.
 */
function assertMayChangeStatus(
  user: SessionUser,
  next: ContentStatus | undefined,
  before: { status: ContentStatus; publishedAt: Date | null }
): void {
  if (next === undefined || next === before.status) return;
  if (canPublish(user)) return;

  const goingLive = next === "PUBLISHED" || next === "SCHEDULED";
  if (!goingLive && !isLive(before)) return;

  throw forbidden(
    goingLive
      ? "Publishing needs editor access, or permission to publish granted by an administrator. Leave it as a draft and ask an editor."
      : "Taking something off the public site needs editor access, or permission to publish granted by an administrator."
  );
}

async function recordRename(tx: TxClient, fromSlug: string, toSlug: string): Promise<void> {
  const source = searchUrlFor("project", fromSlug);
  const destination = searchUrlFor("project", toSlug);
  if (source === destination) return;

  // Re-point anything that already aimed at the old address, so a second rename does not build a chain
  // browsers stop following.
  await tx.orm.public.Redirect.where({ destination: source }).updateAndCount({ destination });
  await tx.orm.public.Redirect.upsert({
    create: { source, destination, permanent: true },
    update: { destination },
    conflictOn: ["source"]
  });
  // Last, so a rename back to a previous address does not leave the page redirecting away from itself.
  await tx.orm.public.Redirect.where({ source: destination }).deleteAndCount();
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// GET
// ─────────────────────────────────────────────────────────────────────────────────────────────────

// `fileName` on top of the shared list: the editor labels the picked asset by its file name.
const EDITOR_MEDIA = db.orm.public.MediaAsset.fragment((asset) =>
  asset.select("id", "fileName", ...MEDIA_IMAGE_COLUMNS).include("variants", (variants) => variants.with(MEDIA_VARIANTS))
);

export const GET = route(async (request: NextRequest, context: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const scope = requireVerticalScope(user, "project");

  const { id } = await context.params;

  const project = await db.orm.public.Project.where({ id, deletedAt: null })
    .include("cover", (cover) => cover.with(EDITOR_MEDIA))
    .include("researchArea", (area) => area.select("id", "title"))
    // Every repeated set comes back IN ITS STORED ORDER, so the editor opens on exactly what the site
    // prints. Sorting them in the browser instead would mean the two could disagree.
    .include("members", (members) =>
      members
        .orderBy((member) => member.position.asc())
        .select("personId", "role", "position")
        .include("person", (person) => person.select("id", "name"))
    )
    .include("milestones", (milestones) => milestones.orderBy((milestone) => milestone.position.asc()))
    .include("media", (media) =>
      media
        .orderBy((entry) => entry.position.asc())
        // The framing rides in the same select as the picture it frames, wherever the row is read.
        .select("assetId", "caption", "assetScreens", "position")
        .include("asset", (asset) => asset.with(EDITOR_MEDIA))
    )
    .include("files", (files) =>
      files
        .orderBy((entry) => entry.position.asc())
        .select("fileId", "position")
        .include("file", (file) => file.select("id", "title"))
    )
    .include("partners", (partners) =>
      partners
        .orderBy((entry) => entry.position.asc())
        .select("partnerId", "position")
        .include("partner", (partner) => partner.select("id", "name"))
    )
    .include("faqs", (faqs) => faqs.orderBy((faq) => faq.position.asc()))
    .include("publications", (publications) =>
      publications.select("id", "title", "year").orderBy((publication) => publication.year.desc())
    )
    .first();

  if (!project) throw notFound("That project");
  assertInScope(scope, project);
  return ok(project);
});

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// PATCH
// ─────────────────────────────────────────────────────────────────────────────────────────────────

export const PATCH = route(async (request: NextRequest, context: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(request);

  const user = await requireUser();
  const scope = requireVerticalScope(user, "project");

  const { id } = await context.params;
  const rawRequest = request.clone();
  const body = await parseStudioJson(request, PatchBody);

  const before = await db.orm.public.Project.where({ id, deletedAt: null }).first();
  if (!before) throw notFound("That project");
  assertVerticalWrite(user, "project", before, "researchAreaId" in body ? (body.researchAreaId ?? null) : undefined);
  if (!scope.all && body.publicationIds && body.publicationIds.length > 0) {
    const linked = await db.orm.public.Publication.where((publication) =>
      publication.projects.some((project) => project.id.eq(id))
    )
      .select("id")
      .all();
    await assertPublicationsInScope(
      body.publicationIds,
      scope.areaIds,
      linked.map((row) => row.id)
    );
  }

  assertMayChangeStatus(user, body.status, before);

  // Checked against the values that will actually be stored, not only the ones that were sent: a save
  // that only moves the end date must still be compared against the start date already on the record.
  const startedOn = "startedOn" in body ? (body.startedOn ?? null) : before.startedOn;
  const endedOn = "endedOn" in body ? (body.endedOn ?? null) : before.endedOn;
  if (startedOn && endedOn && endedOn < startedOn) {
    throw badRequest("The end date is before the start date. Check both before saving.");
  }

  if (body.slug && body.slug !== before.slug) {
    const taken = await db.orm.public.Project.where({ slug: body.slug }).select("id", "title", "deletedAt").first();
    if (taken && taken.id !== id) {
      throw conflict(
        taken.deletedAt
          ? `The address /projects/${body.slug} belongs to “${taken.title}”, which is in the recycle bin.`
          : `The address /projects/${body.slug} is already used by “${taken.title}”. Choose a different one.`
      );
    }
  }

  await assertProjectReferences(body);

  if (holdsLiveEditForReview(user, "project", before)) {
    return holdLiveEdit({ request, rawRequest, user, kind: "project", recordId: id, parsed: body });
  }

  // Column values only, the raw `coverId` and `researchAreaId` included: every key set here is written.
  const data: Partial<Project> = {};
  if (body.title !== undefined) data.title = body.title;
  if (body.slug !== undefined) data.slug = body.slug;
  if ("tagline" in body) data.tagline = body.tagline?.trim() || null;
  if ("summary" in body) data.summary = body.summary?.trim() || null;
  if ("body" in body) data.body = jsonColumn(body.body);
  if (body.state !== undefined) data.state = body.state;
  if ("researchAreaId" in body) data.researchAreaId = body.researchAreaId ?? null;
  if ("fundingBody" in body) data.fundingBody = body.fundingBody?.trim() || null;
  if ("fundingAmount" in body) data.fundingAmount = body.fundingAmount?.trim() || null;
  if ("fundingCurrency" in body) data.fundingCurrency = body.fundingCurrency?.trim() || null;
  if ("startedOn" in body) data.startedOn = body.startedOn ?? null;
  if ("endedOn" in body) data.endedOn = body.endedOn ?? null;
  // Clamped on the server as well as in the editor: a bar that can read 140% is worse than no bar.
  if ("progress" in body) data.progress = clamp(body.progress ?? 0, 0, 100);
  if ("coverId" in body) data.coverId = body.coverId ?? null;
  // Written through beside the picture it frames. A framing the route accepted and then dropped would be
  // a control in the studio that silently does nothing.
  if ("coverScreens" in body) data.coverScreens = jsonColumn(body.coverScreens);
  if (body.isFeatured !== undefined) data.isFeatured = body.isFeatured;
  if (body.sortOrder !== undefined) data.sortOrder = body.sortOrder;

  if (body.status !== undefined) {
    data.status = body.status;
    // Stamped once, the first time it goes public, and never cleared: it is the publication date of the
    // work rather than a mirror of the status column.
    if (body.status === "PUBLISHED" && before.publishedAt === null) data.publishedAt = new Date();
  }

  const renamed = body.slug !== undefined && body.slug !== before.slug;
  const shouldRedirect = renamed && body.createRedirect !== false && isLive(before);

  const audit = auditContext(request, { id: user.id, email: user.email });
  const goesLive = body.status === "PUBLISHED" && before.status !== "PUBLISHED";
  const updated = await mutateWithHistory<ProjectIndexRow>(
    audit,
    {
      action:
        body.status === "PUBLISHED" && before.status !== "PUBLISHED"
          ? "PUBLISH"
          : body.status === "ARCHIVED" && before.status !== "ARCHIVED"
            ? "ARCHIVE"
            : "UPDATE",
      entityType: "Project",
      entityLabel: body.title ?? before.title,
      before,
      summary: renamed ? `Address changed from ${before.slug}` : "Edited"
    },
    async (tx) => {
      // A row that has gone since it was read fails the save and rolls it back, as the update that threw on
      // a missing row did under Prisma 7.
      if (Object.keys(data).length > 0 && !(await tx.orm.public.Project.where({ id }).select("id").updateFirst(data))) {
        throw new Error(`The project ${id} was removed while it was being saved.`);
      }
      await replaceProjectSets(tx, id, body);
      if (shouldRedirect) await recordRename(tx, before.slug, body.slug ?? before.slug);
      if (goesLive) await openFilesOnPublish(tx, audit, await attachedFileIds("project", id, tx));

      const row = await tx.orm.public.Project.where({ id }).with(PROJECT_INDEX).firstOrThrow();
      await indexDocument(tx, searchDocFromProject(row));
      return row;
    }
  );

  return ok({
    ...updated,
    ...(shouldRedirect
      ? {
          redirectCreated: {
            from: searchUrlFor("project", before.slug),
            to: searchUrlFor("project", updated.slug)
          }
        }
      : {})
  });
});

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// DELETE — soft, always
// ─────────────────────────────────────────────────────────────────────────────────────────────────

export const DELETE = route(async (request: NextRequest, context: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(request);

  const user = await requireUser();
  const scope = requireVerticalScope(user, "project");

  const { id } = await context.params;

  const found = await db.orm.public.Project.where({ id, deletedAt: null })
    .select("id", "slug", "title", "status", "researchAreaId")
    .include("members", (members) => members.count())
    .include("publications", (publications) => publications.count())
    .include("media", (media) => media.count())
    .include("files", (files) => files.count())
    .first();
  if (!found) throw notFound("That project");
  const { members, publications, media, files, ...columns } = found;
  const project = { ...columns, _count: { members, publications, media, files } };
  assertVerticalWrite(user, "project", project);
  assertScopedRemoval(user, scope, project);

  await mutateWithHistory<{ id: string }>(
    auditContext(request, { id: user.id, email: user.email }),
    {
      action: "DELETE",
      entityType: "Project",
      entityLabel: project.title,
      before: { slug: project.slug, title: project.title, status: project.status },
      revise: false
    },
    async (tx) => {
      /**
       * `deletedAt` and nothing else. The team, the milestones, the gallery and the linked publications
       * all stay attached — they cascade only on a REAL delete, which is the purge job's business — so a
       * restore puts the project back exactly as it was rather than as an empty shell.
       */
      const row = await tx.orm.public.Project.where({ id }).select("id").updateFirst({ deletedAt: new Date() });
      // Gone since it was read: the removal fails and rolls back, as Prisma 7's update did on a missing row.
      if (!row) throw new Error(`The project ${id} was removed while it was being moved to the recycle bin.`);
      await removeDocument(tx, "project", id);
      return row;
    }
  );

  return ok({
    deleted: true,
    id: project.id,
    title: project.title,
    membersAffected: project._count.members,
    publicationsAffected: project._count.publications,
    message:
      `“${project.title}” is in the recycle bin and has gone from the site. ` +
      (project._count.members > 0
        ? `${project._count.members === 1 ? "1 person" : `${project._count.members} people`} listed on it ` +
          "will no longer show it on their profile, and their own records are untouched. "
        : "") +
      (project._count.publications > 0
        ? `${project._count.publications === 1 ? "1 publication" : `${project._count.publications} publications`} ` +
          "linked to it stay on the site. "
        : "") +
      "Everything attached to it is kept, so restoring it brings the whole project back."
  });
});
