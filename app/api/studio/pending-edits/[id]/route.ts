import { NextRequest } from "next/server";

import { assertSameOrigin, forbidden, notFound, ok, route } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { canPublish, canWriteVerticalRecord, type VerticalKind } from "@/lib/permissions";
import { PENDING_KINDS, kindOfEntity, liveRecord } from "@/lib/pending-edits";
import { declarePublicReach } from "@/lib/public-reach";
import { buildAuditContext } from "@/lib/studio/crud";
import { attachedFileIds, openFilesOnPublish } from "@/lib/verticals";
import { PATCH as patchProject } from "@/app/api/studio/projects/[id]/route";
import { PATCH as patchPublication } from "@/app/api/studio/publications/[id]/route";
import { PATCH as patchPost } from "@/app/api/studio/news/[id]/route";
import { PATCH as patchEvent } from "@/app/api/studio/events/[id]/route";

/**
 * Publish or discard a contributor's held changes to a live record (lib/pending-edits.ts).
 *
 * POST publishes: the stored body is replayed through the record's own PATCH route as the editor making
 * this request, so it is validated, written, indexed, versioned and audited exactly as the editor's own
 * save would be, and a refusal there (an address taken since, a deleted picture) comes back as it is.
 * The held row goes only once that save has succeeded. DELETE discards, for an editor, or withdraws, for
 * the contributor who made the changes.
 */

export const dynamic = "force-dynamic";

const PATCH_ROUTES: Record<VerticalKind, (request: NextRequest, context: { params: Promise<{ id: string }> }) => Promise<Response>> = {
  project: patchProject,
  publication: patchPublication,
  post: patchPost,
  event: patchEvent
};

async function loadHeld(id: string) {
  const pending = await db.orm.public.PendingEdit.where({ id })
    .include("author", (author) => author.select("name"))
    .first();
  if (!pending) throw notFound("Those changes");
  const kind = kindOfEntity(pending.entityType);
  if (!kind) throw notFound("Those changes");
  return { pending, kind, meta: PENDING_KINDS[kind] };
}

export const POST = route(async (request: NextRequest, context: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const { id } = await context.params;
  const { pending, kind, meta } = await loadHeld(id);

  const live = await liveRecord(kind, pending.entityId);
  if (!live) {
    await db.orm.public.PendingEdit.where({ id }).deleteAndCount();
    throw notFound(`That ${meta.noun}`);
  }
  if (!canPublish(user) || !canWriteVerticalRecord(user, kind, { researchAreaId: live.researchAreaId, authorId: (live.authorId as string | null | undefined) ?? null })) {
    throw forbidden(`Publishing changes to a ${meta.noun} needs an editor who may edit it.`);
  }

  const filesBefore = await attachedFileIds(kind, pending.entityId);
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  headers.delete("content-length");
  const replay = new NextRequest(new URL(`/api/studio/${meta.path}/${pending.entityId}`, request.url), {
    method: "PATCH",
    headers,
    body: JSON.stringify(pending.changes)
  });
  const response = await PATCH_ROUTES[kind](replay, { params: Promise.resolve({ id: pending.entityId }) });
  if (!response.ok) return response as ReturnType<typeof ok>;

  const fields = Object.keys((pending.changes as Record<string, unknown> | null) ?? {});
  const audit = buildAuditContext(request, user);
  const published = (await liveRecord(kind, pending.entityId))?.status === "PUBLISHED";
  const added = published
    ? (await attachedFileIds(kind, pending.entityId)).filter((fileId) => !filesBefore.includes(fileId))
    : [];
  const opened = await db.transaction(async (tx) => {
    await tx.orm.public.PendingEdit.where({ id, updatedAt: pending.updatedAt }).deleteAndCount();
    const count = await openFilesOnPublish(tx, audit, added);
    await writeAudit(tx, audit, {
      action: "PUBLISH",
      entityType: meta.entityType,
      entityId: pending.entityId,
      entityLabel: `${live.title} — changes by ${pending.author?.name ?? "a contributor"} published`,
      before: null,
      after: { fields }
    });
    return count;
  });
  declarePublicReach(opened > 0);

  return ok({
    published: true,
    message: `Published. The ${meta.noun} on the site now carries ${pending.author?.name ?? "the contributor"}'s changes.`
  });
});

export const DELETE = route(async (request: NextRequest, context: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const { id } = await context.params;
  const { pending, kind, meta } = await loadHeld(id);

  const live = await liveRecord(kind, pending.entityId);
  const decides =
    canPublish(user) &&
    (!live || canWriteVerticalRecord(user, kind, { researchAreaId: live.researchAreaId, authorId: (live.authorId as string | null | undefined) ?? null }));
  const withdraws = pending.authorId === user.id;
  if (!decides && !withdraws) {
    throw forbidden(`Only an editor, or the person who made these changes, can discard them.`);
  }

  declarePublicReach(false);
  await db.transaction(async (tx) => {
    // Published or discarded by somebody else since it was read: nothing is discarded twice, or logged.
    if (!(await tx.orm.public.PendingEdit.where({ id }).deleteFirst())) {
      throw new Error(`The held changes ${id} were removed while they were being discarded.`);
    }
    await writeAudit(tx, buildAuditContext(request, user), {
      action: "UPDATE",
      entityType: meta.entityType,
      entityId: pending.entityId,
      entityLabel: `${live?.title ?? `A ${meta.noun}`} — held changes ${withdraws && !decides ? "withdrawn" : "discarded"}`,
      before: { pendingChanges: pending.changes },
      after: null
    });
  });

  return ok({
    discarded: true,
    message: withdraws && !decides ? "Your changes have been withdrawn." : `Discarded. The ${meta.noun} stays as it is published.`
  });
});
