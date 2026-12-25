import "server-only";

import type { NextResponse } from "next/server";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { badRequest, forbidden, ok } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import type { SessionUser } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import type { VerticalKind } from "@/lib/permissions";
import { declarePublicReach } from "@/lib/public-reach";
import { richTextToPlainText } from "@/lib/richtext";
import { buildAuditContext } from "@/lib/studio/crud";
import { truncateWords } from "@/lib/utils";
import { attachedFileIds, fileOpeningNote, filesOpenedOnPublish } from "@/lib/verticals";

/**
 * A contributor's change to a live record, held until an editor publishes it.
 *
 * The owner's rule is that an editor publishes. A contributor may edit a live project, publication,
 * article or event in their own research area, but the save does not touch the row the site reads: it
 * is kept here, one per record, and a second save merges into it. An editor sees it on the record's
 * screen and on the dashboard, and publishing replays the stored request body through the record's own
 * PATCH route as the editor (app/api/studio/pending-edits/[id]/route.ts), so every check, side table,
 * search update, revision and audit entry is the one an editor's own save would make.
 *
 * The address and featuring are refused outright rather than held: both are editor decisions, and a
 * rename also writes redirects. Status and the publication dates are refused for the same reason
 * `publishTransition` refuses them.
 */

export const PENDING_KINDS: Record<VerticalKind, { entityType: string; path: string; noun: string }> = {
  project: { entityType: "Project", path: "projects", noun: "project" },
  publication: { entityType: "Publication", path: "publications", noun: "publication" },
  post: { entityType: "Post", path: "news", noun: "article" },
  event: { entityType: "CoeEvent", path: "events", noun: "event" }
};

export function kindOfEntity(entityType: string): VerticalKind | null {
  for (const [kind, meta] of Object.entries(PENDING_KINDS) as [VerticalKind, (typeof PENDING_KINDS)[VerticalKind]][]) {
    if (meta.entityType === entityType) return kind;
  }
  return null;
}

type LiveRow = Record<string, unknown> & { id: string; title: string; updatedAt: Date; researchAreaId: string | null };

export async function liveRecord(kind: VerticalKind, id: string): Promise<LiveRow | null> {
  switch (kind) {
    case "project":
      return db.orm.public.Project.where({ id, deletedAt: null }).first();
    case "publication":
      return db.orm.public.Publication.where({ id, deletedAt: null }).first();
    case "post":
      return db.orm.public.Post.where({ id, deletedAt: null }).first();
    case "event":
      return db.orm.public.CoeEvent.where({ id, deletedAt: null }).first();
  }
}

function stable(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value as Record<string, unknown>)
        .sort()
        .map((key) => [key, stable((value as Record<string, unknown>)[key])])
    );
  }
  return value ?? null;
}

function comparable(value: unknown): string {
  return JSON.stringify(stable(value));
}

const EDITOR_ONLY: Record<string, (noun: string) => string> = {
  slug: (noun) => `Changing the web address of a live ${noun} is for an editor. Ask one to rename it.`,
  isFeatured: (noun) => `Featuring a live ${noun}, or taking it off the featured list, is for an editor.`,
  status: (noun) =>
    `Publishing, scheduling or taking a live ${noun} off the site is for an editor. Your other changes can still be saved for review.`,
  publishAt: (noun) => `Rescheduling a live ${noun} is for an editor.`,
  unpublishAt: (noun) => `Setting when a live ${noun} comes off the site is for an editor.`
};

/**
 * Hold a contributor's save of a live record. Called by the four PATCH routes after every check of
 * their own has passed and before they write, so what is held is a change the route would accept.
 * `rawRequest` is a clone taken before the body was parsed: the held body is exactly what was sent.
 */
export async function holdLiveEdit(input: {
  request: Request;
  rawRequest: Request;
  user: SessionUser;
  kind: VerticalKind;
  recordId: string;
  parsed: Record<string, unknown>;
}): Promise<NextResponse> {
  const { kind, user, recordId, parsed } = input;
  const meta = PENDING_KINDS[kind];
  const live = await liveRecord(kind, recordId);
  if (!live) throw badRequest(`That ${meta.noun} no longer exists.`);

  for (const [key, message] of Object.entries(EDITOR_ONLY)) {
    if (parsed[key] === undefined) continue;
    if (comparable(parsed[key]) !== comparable(live[key])) throw forbidden(message(meta.noun));
  }

  const raw = (await input.rawRequest.json().catch(() => null)) as Record<string, unknown> | null;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw badRequest("The changes could not be read.");

  const current = await db.orm.public.PendingEdit.where({ entityType: meta.entityType, entityId: recordId }).first();
  const merged: Record<string, unknown> = { ...((current?.changes as Record<string, unknown> | null) ?? {}) };
  for (const key of Object.keys(parsed)) {
    if (parsed[key] === undefined || !(key in raw)) continue;
    if (key in live && comparable(parsed[key]) === comparable(live[key])) {
      delete merged[key];
      continue;
    }
    merged[key] = raw[key];
  }
  for (const key of Object.keys(EDITOR_ONLY)) delete merged[key];

  declarePublicReach(false);
  const audit = buildAuditContext(input.request, user);
  const fields = Object.keys(merged);

  if (fields.length === 0) {
    if (current) {
      await db.transaction(async (tx) => {
        // Gone since it was read: somebody published or discarded it meanwhile. The withdrawal fails rather
        // than logging one that did not happen.
        if (!(await tx.orm.public.PendingEdit.where({ id: current.id }).deleteFirst())) {
          throw new Error(`The held changes ${current.id} were removed while they were being withdrawn.`);
        }
        await writeAudit(tx, audit, {
          action: "UPDATE",
          entityType: meta.entityType,
          entityId: recordId,
          entityLabel: `${live.title} — held changes withdrawn`,
          before: { pendingChanges: current.changes },
          after: null
        });
      });
    }
    return ok({
      pending: false,
      id: null,
      fields: [],
      message: `Nothing here differs from the published ${meta.noun}, so there is nothing for an editor to publish.`
    });
  }

  const saved = await db.transaction(async (tx) => {
    const row = await tx.orm.public.PendingEdit.select("id").upsert({
      create: {
        entityType: meta.entityType,
        entityId: recordId,
        researchAreaId: live.researchAreaId,
        changes: merged as JsonValue,
        authorId: user.id,
        baseUpdatedAt: live.updatedAt
      },
      update: {
        changes: merged as JsonValue,
        authorId: user.id,
        researchAreaId: live.researchAreaId,
        // Stated, not left to the column's update default: the publish route deletes the held row only at
        // the `updatedAt` it replayed, so a later save must move it.
        updatedAt: new Date()
      },
      conflictOn: ["entityType", "entityId"]
    });
    await writeAudit(tx, audit, {
      action: "UPDATE",
      entityType: meta.entityType,
      entityId: recordId,
      entityLabel: `${live.title} — changes held for an editor`,
      before: current ? { pendingChanges: current.changes } : null,
      after: { pendingChanges: merged }
    });
    return row;
  });

  return ok(
    {
      pending: true,
      id: saved.id,
      fields,
      message: `Saved for review. The site keeps showing the published ${meta.noun} until an editor publishes your changes.`
    },
    { status: 202 }
  );
}

const FIELD_LABELS: Record<string, string> = {
  title: "Title",
  subtitle: "Subtitle",
  tagline: "Tagline",
  summary: "Summary",
  excerpt: "Excerpt",
  abstract: "Abstract",
  body: "Body",
  mdx: "Body (MDX)",
  coverId: "Cover picture",
  coverScreens: "Cover framing",
  researchAreaId: "Research area",
  categoryId: "Category",
  authorId: "By-line",
  tags: "Tags",
  relatedIds: "Read next",
  galleryIds: "Gallery",
  galleryScreens: "Gallery framing",
  seoTitle: "Search title",
  seoDescription: "Search description",
  seoNoIndex: "Hidden from search engines",
  startsAt: "Starts",
  endsAt: "Ends",
  venue: "Venue",
  address: "Address",
  onlineUrl: "Joining link",
  registrationUrl: "Registration link",
  capacity: "Capacity"
};

function labelFor(key: string): string {
  const known = FIELD_LABELS[key];
  if (known) return known;
  const words = key.replace(/Ids?$/, "").replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

function describe(key: string, value: unknown, names: ReadonlyMap<string, string>): string {
  if (value === null || value === undefined || value === "") return "Empty";
  if (value instanceof Date) return dateFormat.format(value);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") {
    const named = names.get(value);
    if (named) return named;
    if (/^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(Date.parse(value))) return dateFormat.format(new Date(value));
    return truncateWords(value, 240);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return "None";
    if (value.every((item) => typeof item === "string" && names.has(item))) {
      return value.map((item) => names.get(item as string)).join(", ");
    }
    if (key === "tags" && value.every((item) => typeof item === "string")) return value.join(", ");
    return value.length === 1 ? "1 chosen" : `${value.length} chosen`;
  }
  if (typeof value === "object" && (value as { type?: unknown }).type === "doc") {
    const text = richTextToPlainText(value as Parameters<typeof richTextToPlainText>[0]).trim();
    return text.length > 0 ? truncateWords(text, 240) : "Empty";
  }
  return "Changed";
}

export interface PendingEditField {
  key: string;
  label: string;
  published: string;
  proposed: string;
}

export interface PendingEditView {
  id: string;
  noun: string;
  fields: PendingEditField[];
  authorName: string | null;
  authorIsViewer: boolean;
  updatedAt: string;
  liveMovedOn: boolean;
  fileNote: string | null;
}

function filesInChanges(kind: VerticalKind, changes: Record<string, unknown>): string[] {
  if (kind === "publication") return typeof changes.pdfFileId === "string" ? [changes.pdfFileId] : [];
  if (kind === "project" && Array.isArray(changes.fileIds)) {
    return changes.fileIds.filter((id): id is string => typeof id === "string");
  }
  return [];
}

async function namesFor(ids: readonly string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids)].filter((id) => id.length > 0 && id.length <= 40);
  if (unique.length === 0) return new Map();
  const [areas, categories, users, media] = await Promise.all([
    db.orm.public.ResearchArea.where((area) => area.id.in(unique)).select("id", "title").all(),
    db.orm.public.Category.where((category) => category.id.in(unique)).select("id", "name").all(),
    db.orm.public.User.where((user) => user.id.in(unique)).select("id", "name").all(),
    db.orm.public.MediaAsset.where((asset) => asset.id.in(unique)).select("id", "fileName").all()
  ]);
  return new Map<string, string>([
    ...areas.map((row) => [row.id, row.title] as const),
    ...categories.map((row) => [row.id, row.name] as const),
    ...users.map((row) => [row.id, row.name] as const),
    ...media.map((row) => [row.id, row.fileName] as const)
  ]);
}

/** What the record's screen shows about its held changes, or null when there are none. */
/** The held changes, as sent, when the viewer is the contributor who made them; otherwise null. */
export async function ownHeldChanges(
  kind: VerticalKind,
  recordId: string,
  viewerId: string
): Promise<Record<string, unknown> | null> {
  const pending = await db.orm.public.PendingEdit.where({ entityType: PENDING_KINDS[kind].entityType, entityId: recordId })
    .select("authorId", "changes")
    .first();
  if (!pending || pending.authorId !== viewerId) return null;
  return (pending.changes as Record<string, unknown> | null) ?? null;
}

/** A held value for a form field that edits text: null becomes empty, a number its digits. */
export function heldText<K extends string>(key: K) {
  return (sent: unknown) => ({ [key]: sent === null || sent === undefined ? "" : String(sent) }) as { [P in K]: string };
}

/**
 * The form value with the held changes laid over it, so a contributor reopening their record sees what
 * they sent. A key the form holds under the same name is copied; `fields` converts the rest from the
 * shape the API takes back into the shape the form edits. Anything else is left at its published value.
 */
export function withHeldValues<T extends object>(
  value: T,
  held: Record<string, unknown> | null,
  fields: Partial<Record<string, (sent: unknown) => Partial<T>>> = {}
): T {
  if (!held) return value;
  let next: T = { ...value };
  for (const [key, sent] of Object.entries(held)) {
    if (key in EDITOR_ONLY) continue;
    const convert = fields[key];
    if (convert) next = { ...next, ...convert(sent) };
    else if (key in value) next = { ...next, [key]: sent };
  }
  return next;
}

export async function pendingEditFor(
  kind: VerticalKind,
  recordId: string,
  viewerId: string
): Promise<PendingEditView | null> {
  const meta = PENDING_KINDS[kind];
  const pending = await db.orm.public.PendingEdit.where({ entityType: meta.entityType, entityId: recordId })
    .include("author", (author) => author.select("name"))
    .first();
  if (!pending) return null;
  const live = await liveRecord(kind, recordId);
  if (!live) return null;

  const changes = (pending.changes as Record<string, unknown> | null) ?? {};
  const referenced: string[] = [];
  for (const key of Object.keys(changes)) {
    for (const value of [changes[key], live[key]]) {
      if (typeof value === "string") referenced.push(value);
      if (Array.isArray(value)) referenced.push(...value.filter((item): item is string => typeof item === "string"));
    }
  }
  const names = await namesFor(referenced);
  const attached = await attachedFileIds(kind, recordId);
  const opening =
    live.status === "PUBLISHED"
      ? await filesOpenedOnPublish(filesInChanges(kind, changes).filter((id) => !attached.includes(id)))
      : [];

  return {
    id: pending.id,
    noun: meta.noun,
    fields: Object.keys(changes).map((key) => ({
      key,
      label: labelFor(key),
      published: key in live ? describe(key, live[key], names) : "As published",
      proposed: describe(key, changes[key], names)
    })),
    authorName: pending.author?.name ?? null,
    authorIsViewer: pending.authorId === viewerId,
    updatedAt: pending.updatedAt.toISOString(),
    liveMovedOn: live.updatedAt.getTime() > pending.baseUpdatedAt.getTime(),
    fileNote: fileOpeningNote(opening.map((file) => file.title))
  };
}

export interface PendingEditQueueRow {
  id: string;
  noun: string;
  title: string;
  href: string;
  authorName: string | null;
  updatedAt: string;
  fieldCount: number;
}

export const PENDING_QUEUE_LIMIT = 20;

/** The dashboard list of held changes, newest first, with the total so a capped list says so. */
export async function pendingEditQueue(): Promise<{ rows: PendingEditQueueRow[]; total: number }> {
  const [pending, { total }] = await Promise.all([
    db.orm.public.PendingEdit.include("author", (author) => author.select("name"))
      .orderBy((row) => row.updatedAt.desc())
      .limit(PENDING_QUEUE_LIMIT)
      .all(),
    db.orm.public.PendingEdit.aggregate((rows) => ({ total: rows.count() }))
  ]);
  const idsOf = (entityType: string) => pending.filter((row) => row.entityType === entityType).map((row) => row.entityId);
  const [projects, publications, posts, events] = await Promise.all([
    db.orm.public.Project.where({ deletedAt: null }).where((row) => row.id.in(idsOf("Project"))).select("id", "title").all(),
    db.orm.public.Publication.where({ deletedAt: null }).where((row) => row.id.in(idsOf("Publication"))).select("id", "title").all(),
    db.orm.public.Post.where({ deletedAt: null }).where((row) => row.id.in(idsOf("Post"))).select("id", "title").all(),
    db.orm.public.CoeEvent.where({ deletedAt: null }).where((row) => row.id.in(idsOf("CoeEvent"))).select("id", "title").all()
  ]);
  const titles = new Map<string, string>(
    [...projects, ...publications, ...posts, ...events].map((row) => [row.id, row.title] as const)
  );
  const rows: PendingEditQueueRow[] = [];
  for (const row of pending) {
    const kind = kindOfEntity(row.entityType);
    const title = titles.get(row.entityId);
    if (!kind || !title) continue;
    rows.push({
      id: row.id,
      noun: PENDING_KINDS[kind].noun,
      title,
      href: `/studio/${PENDING_KINDS[kind].path}/${row.entityId}`,
      authorName: row.author?.name ?? null,
      updatedAt: row.updatedAt.toISOString(),
      fieldCount: Object.keys((row.changes as Record<string, unknown> | null) ?? {}).length
    });
  }
  return { rows, total };
}
