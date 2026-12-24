import type { Metadata } from "next";
import { forbidden, notFound } from "next/navigation";
import { cache } from "react";
import { ExternalLink } from "lucide-react";

import { requireStudioCapability } from "@/lib/auth/current-user";
import { isLive } from "@/lib/content";
import { db } from "@/lib/db";
import { storageConfigured } from "@/lib/env";
import { requestSiteUrl } from "@/lib/request-origin";
import type { ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import { belongsToVertical, canPublish, canWorkOnEvents, holdsLiveEditForReview, verticalScope } from "@/lib/permissions";
import { PendingEditPanel } from "@/components/studio/PendingEditPanel";
import { ownHeldChanges, pendingEditFor, withHeldValues } from "@/lib/pending-edits";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CENTRE_TIME_ZONE, centreZoneName } from "@/components/site/EventDateBlock";
import { HelpText } from "@/components/studio/HelpText";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { EventEditor, type AgendaItemValue, type EventValue } from "./EventEditor";

/**
 * The event editor — and, when the address is `/studio/events/new`, the new-event screen.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ⚠ `new` IS HANDLED BY THIS ROUTE RATHER THAN BY A SEGMENT OF ITS OWN.
 *
 * The form is identical either way — an event has no child records that must exist before it does, unlike
 * a page and its blocks — so a second route file would be a second copy of every prop, and the copy that
 * gets forgotten is always the one somebody is using. A cuid can never be the word "new", so the two cases
 * can never collide. (`/studio/pages/new` and `/studio/news/new` DO have their own segments, because those
 * screens differ from their editors: a page cannot have blocks until it exists.)
 *
 * TWO GUARDS' WORTH OF WORK IN ONE: `requireStudioCapability(canManageContent)` is the first statement and the
 * same predicate the sidebar and the `/api/studio/events/*` handlers use. It throws rather than rendering
 * a screen of controls that would be refused (contract §1.8).
 *
 * EVERY INSTANT IS HANDED DOWN AS AN ISO STRING, and the zone is handed down beside it. The editor reads
 * and writes every time in the Centre's zone; the LABEL for that zone is built here, on the server,
 * because `Intl`'s zone names depend on the runtime's ICU data and a label computed in the browser could
 * differ from the one rendered into the HTML.
 *
 * `notFound()` IS CALLED HERE, so no `loading.tsx` may be added to this segment or above it: it would
 * flush the status line as `200 OK` before the body is decided (contract §13a).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

/** How many tag names the editor offers as suggestions. The cap is stated on screen. */
const TAG_SUGGESTION_LIMIT = 60;

/** The address that means "make a new one". See the header. */
const NEW_SEGMENT = "new";

/** `cache()` so `generateMetadata` and the page body cost one query rather than two. */
const loadEvent = cache(async (id: string) => {
  if (id === NEW_SEGMENT) return null;
  return db.orm.public.CoeEvent.where({ id, deletedAt: null })
    .select(
      "id",
      "title",
      "slug",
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
      // The framing is fetched with the cover it frames: the editor's panel opens on what is stored, and a
      // form handed nothing would silently offer to overwrite a framing already in force.
      "coverScreens",
      "researchAreaId",
      "status",
      "publishedAt",
      "deletedAt",
      "isFeatured"
    )
    .include("cover", (cover) => cover.with(MEDIA_IMAGE))
    .include("agenda", (agenda) =>
      agenda
        .orderBy((item) => item.position.asc())
        .select("title", "detail", "speaker", "startsAt", "endsAt")
    )
    // `EventSpeaker` carries a `role` and a `position`; the picker only orders people, so the position is
    // what is read back and the role is left to whatever set it. Stated on screen beside the field.
    .include("speakers", (speakers) => speakers.orderBy((entry) => entry.position.asc()).select("personId"))
    // Each row's own framing beside the picture it names, for the same reason `coverScreens` is above: a
    // form handed nothing would post null back and clear a framing nobody touched.
    .include("media", (media) => media.orderBy((entry) => entry.position.asc()).select("assetId", "assetScreens"))
    .include("tags", (tags) => tags.select("tagId").include("tag", (tag) => tag.select("name")))
    .include("registrations", (registrations) => registrations.count())
    .first();
});

export async function generateMetadata({
  params
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (id === NEW_SEGMENT) return { title: "New event" };
  const event = await loadEvent(id);
  return { title: event ? event.title : "Event not found" };
}

/** A blank event. Every optional string is `""`, and nothing is guessed — see the note on `startsAt`. */
function blankEvent(): EventValue {
  return {
    title: "",
    slug: "",
    subtitle: "",
    summary: "",
    body: null,
    mode: "IN_PERSON",
    venue: "",
    address: "",
    latitude: null,
    longitude: null,
    onlineUrl: "",
    /**
     * Deliberately empty rather than "tomorrow at ten".
     *
     * A guessed date is a date somebody publishes without reading, and an event announced at the wrong
     * hour is worse than one that refuses to save until the hour is known. The save bar says exactly that.
     */
    startsAt: null,
    endsAt: null,
    registrationUrl: "",
    registrationOpensAt: null,
    registrationClosesAt: null,
    capacity: null,
    isRegistrationOpen: false,
    coverId: null,
    /** Null, never an empty framing: six blank buckets would be a decision nobody made (screens.ts). */
    coverScreens: null,
    galleryIds: [],
    galleryScreens: [],
    speakerIds: [],
    tags: [],
    agenda: [],
    researchAreaId: null,
    status: "DRAFT",
    publishedAt: null,
    isFeatured: false
  };
}

export default async function StudioEventPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStudioCapability(
    canWorkOnEvents,
    "Editing an event needs editor access or higher, or a research area you contribute to."
  );
  const scope = verticalScope(user, "event") ?? { all: false, areaIds: [] };

  const { id } = await params;
  const creating = id === NEW_SEGMENT;
  const event = await loadEvent(id);
  if (!creating && !event) notFound();
  if (event && !scope.all && !belongsToVertical(event, scope.areaIds)) forbidden();
  const holdForReview = event ? holdsLiveEditForReview(user, "event", event) : false;
  const pending = event ? await pendingEditFor("event", event.id, user.id) : null;
  const held = event && holdForReview ? await ownHeldChanges("event", event.id, user.id) : null;

  const tagRows = await db.orm.public.Tag
    // Most used first, so the suggestions are the labels the site actually files under.
    .orderBy([(tag) => tag.events.count().desc(), (tag) => tag.name.asc()])
    .limit(TAG_SUGGESTION_LIMIT + 1)
    .select("name")
    .all();

  const initial: EventValue = event
    ? withHeldValues<EventValue>({
        title: event.title,
        slug: event.slug,
        // Nullable columns arrive as `""`: a controlled input handed null switches to uncontrolled, and it
        // then stops tracking what is typed into it.
        subtitle: event.subtitle ?? "",
        summary: event.summary ?? "",
        body: event.body as unknown,
        mode: event.mode,
        venue: event.venue ?? "",
        address: event.address ?? "",
        latitude: event.latitude,
        longitude: event.longitude,
        onlineUrl: event.onlineUrl ?? "",
        startsAt: event.startsAt.toISOString(),
        endsAt: event.endsAt?.toISOString() ?? null,
        registrationUrl: event.registrationUrl ?? "",
        registrationOpensAt: event.registrationOpensAt?.toISOString() ?? null,
        registrationClosesAt: event.registrationClosesAt?.toISOString() ?? null,
        capacity: event.capacity,
        isRegistrationOpen: event.isRegistrationOpen,
        coverId: event.coverId,
        // Prisma answers a JSONB column as `JsonValue`; the shape belongs to lib/media/screens.ts, and the
        // route validates it with the same Zod schema on the way back in.
        coverScreens: (event.coverScreens ?? null) as unknown as ScreenFraming | null,
        galleryIds: event.media.map((entry) => entry.assetId),
        /**
         * Each row's framing, NAMING its picture rather than riding a second array in step with the one
         * above. The order the pictures appear in lives in `galleryIds`; a framing belongs to a photograph,
         * and matching the two by index is what breaks the first time somebody re-orders them.
         */
        galleryScreens: event.media.map((entry) => ({
          assetId: entry.assetId,
          screens: (entry.assetScreens ?? null) as unknown as ScreenFraming | null
        })),
        speakerIds: event.speakers.map((entry) => entry.personId),
        // A join row's tag is never missing (its foreign key is required and cascades); the guard is for
        // the type, because a to-one include is typed nullable.
        tags: event.tags.flatMap((entry) => (entry.tag ? [entry.tag.name] : [])),
        agenda: event.agenda.map(
          (item): AgendaItemValue => ({
            title: item.title,
            detail: item.detail ?? "",
            speaker: item.speaker ?? "",
            startsAt: item.startsAt?.toISOString() ?? null,
            endsAt: item.endsAt?.toISOString() ?? null
          })
        ),
        researchAreaId: event.researchAreaId,
        status: event.status,
        publishedAt: event.publishedAt?.toISOString() ?? null,
        isFeatured: event.isFeatured
      }, held)
    : { ...blankEvent(), researchAreaId: scope.all ? null : (scope.areaIds[0] ?? null) };

  const origin = (await requestSiteUrl()).replace(/\/+$/, "");
  const live = event ? isLive(event) : false;
  const now = new Date();
  /**
   * The zone's own name, built here rather than in the browser.
   *
   * `Intl`'s `timeZoneName` depends on the runtime's ICU data, so a label computed on both sides of
   * hydration can differ — and this label is load-bearing: it is the sentence that tells an administrator
   * which clock the date boxes belong to.
   */
  const zoneShort = centreZoneName(now);
  const timeZoneLabel = `${centreZoneName(now, "long") || CENTRE_TIME_ZONE}${zoneShort ? ` (${zoneShort})` : ""}`;

  return (
    <div className="mx-auto w-full max-w-384 space-y-6">
      <StudioPageHeader
        title={creating ? "New event" : event ? event.title : "Event"}
        back={{ href: "/studio/events", label: "Events" }}
        breadcrumb={[
          { label: "Events", href: "/studio/events" },
          { label: creating ? "New event" : (event?.title ?? "Event") }
        ]}
        description={
          creating
            ? `Give the event a title, a date and a place. Every time you type is read as ${timeZoneLabel}, whatever time zone your own computer is in.`
            : undefined
        }
        meta={event ? <StatusBadge status={event.status} size="sm" /> : undefined}
        actions={
          live && event ? (
            <a
              href={`${origin}/events/${event.slug}`}
              target="_blank"
              rel="noreferrer"
              // Opted out of the unsaved-changes guard: a new tab takes neither the reader nor their
              // typing off this screen.
              data-allow-unsaved=""
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-line-200 bg-card px-3.5 py-2 text-sm font-medium text-ink-700 transition hover:border-purple-300 hover:text-purple-700"
            >
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
              View on the site
            </a>
          ) : null
        }
      />

      {creating ? (
        <HelpText>
          Nothing is created until you choose &ldquo;Create this event&rdquo;. It starts as a draft, so it
          will not appear on the public site until it is published.
        </HelpText>
      ) : null}

      {pending ? (
        <PendingEditPanel
          view={held ? { ...pending, fields: [] } : pending}
          canDecide={canPublish(user)}
          formShowsHeld={held !== null}
        />
      ) : null}

      <EventEditor
        holdForReview={holdForReview}
        mode={creating ? "create" : "edit"}
        eventId={event?.id ?? null}
        initial={initial}
        initialCover={event?.cover ?? null}
        tagSuggestions={tagRows.slice(0, TAG_SUGGESTION_LIMIT).map((tag) => tag.name)}
        tagSuggestionsTruncated={tagRows.length > TAG_SUGGESTION_LIMIT}
        timeZone={CENTRE_TIME_ZONE}
        timeZoneLabel={timeZoneLabel}
        registrationCount={event?.registrations ?? 0}
        user={user}
        storageReady={storageConfigured()}
        siteOrigin={origin}
      />
    </div>
  );
}
