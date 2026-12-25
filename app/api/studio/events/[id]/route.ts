import type { JsonValue } from "@prisma/orm-framework/contract";
import { patchOf, z } from "@/lib/zod";
import { isExternalHref, richTextLinksAreSafe, UNSAFE_RICH_TEXT_LINK_MESSAGE } from "@/lib/safe-href";

import { assertSameOrigin, noContent, ok, route } from "@/lib/api";
import { mutateWithHistory } from "@/lib/audit";
import { requireCapability, requireUser } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { MEDIA_IMAGE_COLUMNS, MEDIA_VARIANTS } from "@/lib/media/select";
import type { CoeEvent } from "@/lib/models";
import { replaceEventMedia, replaceEventSpeakers } from "@/lib/studio/ordered-links";
import { canAccessStudio, holdsLiveEditForReview } from "@/lib/permissions";
import { holdLiveEdit } from "@/lib/pending-edits";
import { EVENT_INDEX } from "@/lib/search/reindex-queue";
import {
  assertResearchAreaExists,
  assertScopedRemoval,
  assertVerticalWrite,
  requireVerticalScope
} from "@/lib/verticals";
import { parseRichText } from "@/lib/richtext";
import {
  assertMediaAvailable,
  assertSlugAvailable,
  buildAuditContext,
  dropSearchDocument,
  fieldProblem,
  found,
  isUniqueViolation,
  optionalDateTime,
  optionalId,
  optionalText,
  parseStudioJson,
  publishTransition,
  requiredDateTime,
  requiredText,
  resolveTagIds,
  screenFramingField,
  slugSchema,
  statusSchema,
  syncSearchDocument
} from "@/lib/studio/crud";

/**
 * One event: read it, save it, put it in the recycle bin.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * REPLACING A LIST MUST NOT THROW AWAY WHAT THE LIST DOES NOT CARRY.
 *
 * The editor sends speakers and pictures as plain arrays of ids — the order is the order — but the rows
 * behind them hold more than an id: `EventSpeaker.role` and `EventMedia.caption` are edited elsewhere. A
 * "delete everything and re-create it" replacement would therefore quietly wipe every speaker's role and
 * every caption each time somebody re-ordered the list.
 *
 * So the replacement is: delete the rows that are no longer wanted, then insert the new ones and write the
 * position onto every one that is listed (lib/studio/ordered-links.ts). A row that survives keeps its other
 * columns.
 *
 * THE AGENDA IS THE EXCEPTION, and it is deliberate: agenda lines have no identity of their own in the
 * editor (no id crosses the wire), so there is nothing to match an existing row against. They are replaced
 * outright, which is correct precisely because the row holds nothing the editor did not send.
 *
 * DELETING AN EVENT LEAVES ITS REGISTRATIONS ALONE. `EventRegistration` cascades on a REAL delete only, and
 * this is a soft delete — so an event restored from the recycle bin still has its attendance list, and the
 * people who registered have not been silently dropped from a record they are part of.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

const TAG_LIMIT = 12;
const SPEAKER_LIMIT = 40;
const GALLERY_LIMIT = 120;
const AGENDA_LIMIT = 60;

const agendaItemSchema = z.object({
  title: requiredText(200, "An agenda line needs a title."),
  detail: optionalText(1000),
  speaker: optionalText(160),
  startsAt: optionalDateTime("The start of an agenda line"),
  endsAt: optionalDateTime("The end of an agenda line")
});

/** One gallery row's framing, naming the picture it belongs to. See `galleryScreens` below. */
const galleryFramingSchema = z.object({
  assetId: z.string().trim().max(40),
  screens: screenFramingField()
});

const eventBodySchema = z.object({
  title: requiredText(200, "An event needs a title. It appears in every listing and in search results."),
  slug: z.union([z.literal(""), slugSchema()]),
  subtitle: optionalText(240),
  summary: optionalText(600),
  body: z.unknown().refine(richTextLinksAreSafe, { message: UNSAFE_RICH_TEXT_LINK_MESSAGE }).optional(),
  mode: z.enum(["IN_PERSON", "ONLINE", "HYBRID"]),
  venue: optionalText(240),
  address: optionalText(400),
  // ⚠ `z.null()` COMES FIRST in this union and in `longitude` and `capacity`. A union answers with the first
  // option that accepts, and `z.coerce.number()` accepts null as Number(null), which is 0: with null second,
  // the editor clearing the capacity box (it sends null, "no limit") stored a capacity of 0, and clearing the
  // coordinates put the venue at 0°, 0°.
  latitude: z
    .union([
      z.null(),
      z.coerce
        .number()
        .min(-90, "A latitude is between -90 and 90. Check the two numbers are not swapped.")
        .max(90, "A latitude is between -90 and 90. Check the two numbers are not swapped.")
    ])
    .default(null),
  longitude: z
    .union([
      z.null(),
      z.coerce.number().min(-180, "A longitude is between -180 and 180.").max(180, "A longitude is between -180 and 180.")
    ])
    .default(null),
  onlineUrl: optionalText(500).refine(
    (value) => value === null || isExternalHref(value),
    "A joining link must be a full address beginning with https://."
  ),
  startsAt: requiredDateTime("The start", "An event needs a date and time to start."),
  endsAt: optionalDateTime("The end"),
  registrationUrl: optionalText(500).refine(
    (value) => value === null || isExternalHref(value),
    "A registration link must be a full address beginning with https://."
  ),
  registrationOpensAt: optionalDateTime("The date registration opens"),
  registrationClosesAt: optionalDateTime("The date registration closes"),
  capacity: z
    .union([
      z.null(),
      z.coerce
        .number()
        .int("A capacity is a whole number of people.")
        .min(0, "A capacity cannot be negative. Leave it empty for no limit.")
        .max(1_000_000, "That capacity is larger than any real room. Leave it empty for no limit.")
    ])
    .default(null),
  isRegistrationOpen: z.boolean(),
  coverId: optionalId(),
  researchAreaId: optionalId(),
  /**
   * The cover's per-screen framing. Accepted here because a form that sends a field the route strips is a
   * control that silently does nothing — which is the whole of the bug the single crop shipped with.
   */
  coverScreens: screenFramingField(),
  galleryIds: z
    .array(z.string().trim().max(40))
    .max(GALLERY_LIMIT, `An event holds at most ${GALLERY_LIMIT} pictures. Put the rest in a gallery album.`),
  /**
   * The gallery ROWS' per-screen framings, and each entry NAMES ITS PICTURE.
   *
   * ⚠ NOT A PARALLEL ARRAY ALONGSIDE `galleryIds`. That list is written by an id picker and stays a list of
   * ids; a second array matched to it by index would have to be kept in step by hand, and the first
   * re-order would frame the wrong photograph. Naming the asset in each entry means the two cannot drift.
   *
   * `.optional()`, so a caller that says nothing about framing leaves every stored framing alone — an empty
   * list is the different, deliberate answer that nobody has framed anything.
   */
  galleryScreens: z.array(galleryFramingSchema).max(GALLERY_LIMIT).optional(),
  speakerIds: z
    .array(z.string().trim().max(40))
    .max(SPEAKER_LIMIT, `An event lists at most ${SPEAKER_LIMIT} speakers.`),
  tags: z.array(z.string().trim().max(40)).max(TAG_LIMIT, `Use at most ${TAG_LIMIT} tags.`),
  agenda: z
    .array(agendaItemSchema)
    .max(AGENDA_LIMIT, `An agenda holds at most ${AGENDA_LIMIT} lines. Split a longer programme by day.`),
  status: statusSchema,
  isFeatured: z.boolean()
});

const EVENT_COLUMNS = [
  "id",
  "slug",
  "title",
  "subtitle",
  "summary",
  "body",
  "mode",
  "venue",
  "address",
  "latitude",
  "longitude",
  "onlineUrl",
  "startsAt",
  "endsAt",
  "registrationUrl",
  "registrationOpensAt",
  "registrationClosesAt",
  "capacity",
  "isRegistrationOpen",
  "coverId",
  // Selected beside the cover it frames, so the editor reads back what it saved and a revision holds the
  // framing as well as the photograph.
  "coverScreens",
  "researchAreaId",
  "status",
  "publishedAt",
  "isFeatured",
  "createdAt",
  "updatedAt",
  "deletedAt"
] as const;

type EventRow = Pick<CoeEvent, (typeof EVENT_COLUMNS)[number]>;

// The shared renderable list plus the two columns the studio picker shows beside the thumbnail.
const MEDIA = db.orm.public.MediaAsset.fragment((asset) =>
  asset
    .select("id", "kind", "fileName", ...MEDIA_IMAGE_COLUMNS)
    .include("variants", (variants) => variants.with(MEDIA_VARIANTS))
);

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const GET = route(async (request: Request, context: RouteContext) => {
  await requireCapability(canAccessStudio);
  const { id } = await context.params;

  const event = found(
    await db.orm.public.CoeEvent.where({ id })
      .select(...EVENT_COLUMNS)
      .include("cover", (cover) => cover.with(MEDIA))
      .include("agenda", (agenda) =>
        agenda
          .orderBy((item) => item.position.asc())
          .select("id", "title", "detail", "speaker", "startsAt", "endsAt", "position")
      )
      .include("speakers", (speakers) =>
        speakers
          .orderBy((speaker) => speaker.position.asc())
          .select("position", "role")
          .include("person", (person) => person.select("id", "name", "slug", "designation"))
      )
      .include("media", (media) =>
        media
          .orderBy((item) => item.position.asc())
          // The framing rides in the same select as the picture it frames, and `assetId` with it — a
          // framing is resolved by id, and this row has no other reference to the photograph.
          .select("position", "caption", "assetId", "assetScreens")
          .include("asset", (asset) => asset.with(MEDIA))
      )
      .include("tags", (tags) => tags.select("tagId").include("tag", (tag) => tag.select("id", "name", "slug")))
      .include("registrations", (registrations) => registrations.count())
      .first(),
    "That event"
  );

  const { tags, registrations, ...row } = event;

  return ok({
    event: {
      ...row,
      tags: tags.map((link) => link.tag),
      registrationCount: registrations
    }
  });
});

export const PATCH = route(async (request: Request, context: RouteContext) => {
  assertSameOrigin(request);
  const user = await requireUser();
  requireVerticalScope(user, "event");
  const { id } = await context.params;

  const rawRequest = request.clone();
  const body = await parseStudioJson(request, patchOf(eventBodySchema));

  const existing = found(
    await db.orm.public.CoeEvent.where({ id, deletedAt: null }).select(...EVENT_COLUMNS).first(),
    "That event"
  );
  assertVerticalWrite(user, "event", existing, body.researchAreaId);
  await assertResearchAreaExists(body.researchAreaId);

  // An empty address arrives when somebody clears the field. Read as "leave it alone".
  const slug = body.slug && body.slug.length > 0 ? body.slug : existing.slug;
  if (slug !== existing.slug) await assertSlugAvailable("event", slug, id);

  if (body.coverId !== undefined) {
    await assertMediaAvailable(db, body.coverId, { field: "coverId", what: "cover picture" });
  }

  // Merged with what is stored: a PATCH that moves only the finishing time must still be checked against
  // the start it is not carrying.
  const startsAt = body.startsAt ?? existing.startsAt;
  const endsAt = body.endsAt !== undefined ? body.endsAt : existing.endsAt;
  if (endsAt && endsAt <= startsAt) {
    throw fieldProblem("endsAt", "An event cannot end before it starts. Check the finishing time.");
  }

  const opensAt =
    body.registrationOpensAt !== undefined ? body.registrationOpensAt : existing.registrationOpensAt;
  const closesAt =
    body.registrationClosesAt !== undefined ? body.registrationClosesAt : existing.registrationClosesAt;
  if (opensAt && closesAt && closesAt <= opensAt) {
    throw fieldProblem(
      "registrationClosesAt",
      "Registration cannot close before it opens. Check the two registration dates."
    );
  }

  // No `schedulable`: `CoeEvent` has no publishAt column, so SCHEDULED is refused with an explanation.
  const transition = publishTransition(existing, { status: body.status }, user);

  if (holdsLiveEditForReview(user, "event", existing)) {
    return holdLiveEdit({ request, rawRequest, user, kind: "event", recordId: id, parsed: body });
  }

  const doc = body.body !== undefined ? parseRichText(body.body ?? null) : undefined;

  const speakerIds = body.speakerIds === undefined ? null : await livePersonIds(body.speakerIds);
  const assetIds = body.galleryIds === undefined ? null : await liveAssetIds(body.galleryIds);

  try {
    const updated = await mutateWithHistory<EventRow>(
      buildAuditContext(request, user),
      {
        action: transition.action,
        entityType: "CoeEvent",
        entityLabel: body.title ?? existing.title,
        before: existing,
        summary: slug !== existing.slug ? `Address changed from /${existing.slug}` : null
      },
      async (tx) => {
        const row = await tx.orm.public.CoeEvent.where({ id })
          .select(...EVENT_COLUMNS)
          .updateFirst({
            ...(body.title !== undefined ? { title: body.title } : {}),
            ...(body.subtitle !== undefined ? { subtitle: body.subtitle } : {}),
            ...(body.summary !== undefined ? { summary: body.summary } : {}),
            ...(doc !== undefined ? { body: doc === null ? null : (doc as unknown as JsonValue) } : {}),
            ...(body.mode !== undefined ? { mode: body.mode } : {}),
            ...(body.venue !== undefined ? { venue: body.venue } : {}),
            ...(body.address !== undefined ? { address: body.address } : {}),
            ...(body.latitude !== undefined ? { latitude: body.latitude } : {}),
            ...(body.longitude !== undefined ? { longitude: body.longitude } : {}),
            ...(body.onlineUrl !== undefined ? { onlineUrl: body.onlineUrl } : {}),
            ...(body.startsAt !== undefined ? { startsAt: body.startsAt } : {}),
            ...(body.endsAt !== undefined ? { endsAt: body.endsAt } : {}),
            ...(body.registrationUrl !== undefined ? { registrationUrl: body.registrationUrl } : {}),
            ...(body.registrationOpensAt !== undefined
              ? { registrationOpensAt: body.registrationOpensAt }
              : {}),
            ...(body.registrationClosesAt !== undefined
              ? { registrationClosesAt: body.registrationClosesAt }
              : {}),
            ...(body.capacity !== undefined ? { capacity: body.capacity } : {}),
            ...(body.isRegistrationOpen !== undefined
              ? { isRegistrationOpen: body.isRegistrationOpen }
              : {}),
            ...(body.coverId !== undefined ? { coverId: body.coverId } : {}),
            ...(body.researchAreaId !== undefined ? { researchAreaId: body.researchAreaId } : {}),
            /**
             * Written through exactly like the picture id beside it. `undefined` is "the form did not send
             * it, leave the column alone" and `null` is "the editor cleared it", stored as SQL NULL.
             */
            ...(body.coverScreens !== undefined
              ? { coverScreens: body.coverScreens === null ? null : (body.coverScreens as unknown as JsonValue) }
              : {}),
            ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
            slug,
            status: transition.status,
            ...(transition.publishedAt ? { publishedAt: transition.publishedAt } : {})
          });
        if (!row) throw new Error(`The event ${id} disappeared while it was being saved.`);

        if (body.agenda !== undefined) {
          // Replaced outright: an agenda line carries no id, so there is nothing to match against — and it
          // holds nothing the editor did not send. See the header.
          await tx.orm.public.EventAgendaItem.where({ eventId: id }).deleteAndCount();
          if (body.agenda.length > 0) {
            await tx.orm.public.EventAgendaItem.createAndCount(
              body.agenda.map((item, index) => ({
                eventId: id,
                title: item.title,
                detail: item.detail,
                speaker: item.speaker,
                startsAt: item.startsAt,
                endsAt: item.endsAt,
                position: index
              }))
            );
          }
        }

        if (speakerIds !== null) await replaceEventSpeakers(tx, id, speakerIds);
        if (assetIds !== null) await replaceEventMedia(tx, id, assetIds, body.galleryScreens);

        if (body.tags !== undefined) {
          const tagIds = await resolveTagIds(tx, body.tags);
          await tx.orm.public.EventTag.where({ eventId: id }).deleteAndCount();
          if (tagIds.length > 0) {
            await tx.orm.public.EventTag.createAndCount(
              tagIds.map((tagId) => ({ eventId: id, tagId })),
              { onConflict: "skip" }
            );
          }
        }

        const indexable = await tx.orm.public.CoeEvent.where({ id }).with(EVENT_INDEX).first();
        if (indexable) await syncSearchDocument(tx, "event", indexable);

        return row;
      }
    );

    return ok({ event: updated });
  } catch (error) {
    if (isUniqueViolation(error)) await assertSlugAvailable("event", slug, id);
    throw error;
  }
});

export const DELETE = route(async (request: Request, context: RouteContext) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const scope = requireVerticalScope(user, "event");
  const { id } = await context.params;

  const existing = found(
    await db.orm.public.CoeEvent.where({ id })
      .select("id", "title", "slug", "startsAt", "deletedAt", "status", "researchAreaId")
      .first(),
    "That event"
  );

  if (existing.deletedAt) return noContent();
  assertVerticalWrite(user, "event", existing);
  assertScopedRemoval(user, scope, existing);

  await mutateWithHistory<{ id: string }>(
    buildAuditContext(request, user),
    {
      action: "DELETE",
      entityType: "CoeEvent",
      entityLabel: existing.title,
      before: existing,
      revise: false
    },
    async (tx) => {
      const row = await tx.orm.public.CoeEvent.where({ id })
        .select("id", "title", "deletedAt")
        .updateFirst({ deletedAt: new Date() });
      if (!row) throw new Error(`The event ${id} disappeared while it was being moved to the recycle bin.`);

      await dropSearchDocument(tx, "event", id);
      await tx.orm.public.ContentLock.where({ entityType: "CoeEvent", entityId: id }).deleteAndCount();

      return row;
    }
  );

  return noContent();
});

async function livePersonIds(ids: readonly string[]): Promise<string[]> {
  const wanted = [...new Set(ids.filter((id) => id.length > 0))];
  if (wanted.length === 0) return [];
  const rows = await db.orm.public.Person.where((person) => person.id.in(wanted))
    .where({ deletedAt: null })
    .select("id")
    .all();
  const live = new Set(rows.map((row) => row.id));
  return wanted.filter((id) => live.has(id));
}

async function liveAssetIds(ids: readonly string[]): Promise<string[]> {
  const wanted = [...new Set(ids.filter((id) => id.length > 0))];
  if (wanted.length === 0) return [];
  const rows = await db.orm.public.MediaAsset.where((asset) => asset.id.in(wanted))
    .where({ deletedAt: null })
    .select("id")
    .all();
  const live = new Set(rows.map((row) => row.id));
  return wanted.filter((id) => live.has(id));
}
