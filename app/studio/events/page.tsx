import type { Metadata } from "next";
import { CalendarPlus } from "lucide-react";
import { and, or, type ModelAccessor } from "@prisma/orm-postgres/orm-client";

import { requireStudioCapability } from "@/lib/auth/current-user";
import { isLive } from "@/lib/content";
import { db } from "@/lib/db";
import type { ContentStatus, EventMode, RegistrationStatus } from "@/lib/enums";
import { requestSiteUrl } from "@/lib/request-origin";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { MEDIA_IMAGE } from "@/lib/media/select";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { canManageContent, canPublish, canWorkOnEvents, canWriteVerticalRecord, verticalScope } from "@/lib/permissions";
import { contains } from "@/lib/sql";
import { areaFilterOptions } from "@/lib/verticals";
import type { Contract } from "@/prisma/contract.d";
import { LinkButton } from "@/components/ui/Button";
import { CENTRE_TIME_ZONE, centreZoneName, describeEventDates, eventPhase } from "@/components/site/EventDateBlock";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { EventsTable, type StudioEventRow } from "./EventsTable";

/**
 * The events list.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * `requireStudioCapability(canManageContent)` — the same predicate `StudioNav` hides the sidebar entry with and
 * the `/api/studio/events/*` handlers enforce. A sidebar offering a screen the screen then refuses is the
 * failure contract §1.7 exists to prevent.
 *
 * THE DATES ARE FORMATTED HERE, WITH THE SAME FUNCTION THE PUBLIC EVENT PAGES USE. `describeEventDates`
 * lives in `components/site/EventDateBlock` and reads every instant in the CENTRE's zone; formatting in
 * the browser instead would mean the studio and the site disagreeing about what day an event is on, and
 * a hydration mismatch on top.
 *
 * "STILL TO COME" MEANS NOT YET FINISHED, and it is the same rule in the filter and in the badge:
 * `(endsAt ?? startsAt) >= now`. Using `startsAt` alone would file a three-day conference as finished on
 * its first evening, which is the point at which most people are still deciding whether to attend the rest.
 *
 * THE REGISTRATION NUMBERS ARE ONE `groupBy`, NOT ONE QUERY PER ROW. Three different counts are needed per
 * event — everybody, the people holding a place, and the waiting list — and asking per event would be
 * seventy-five round trips for a page of twenty-five.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Events"
};

const PAGE_SIZE = 25;

const STATUSES: readonly ContentStatus[] = [
  "DRAFT",
  "IN_REVIEW",
  "SCHEDULED",
  "PUBLISHED",
  "ARCHIVED"
];

const MODES: readonly EventMode[] = ["IN_PERSON", "ONLINE", "HYBRID"];

type EventFields = ModelAccessor<Contract, "CoeEvent", "public">;

const SORT_COLUMNS: Record<string, "title" | "status" | "startsAt"> = {
  title: "title",
  status: "status",
  starts: "startsAt"
};

/** The states that hold a place. A cancelled registration frees one; a pending one has not claimed one. */
const HOLDING_STATES: readonly RegistrationStatus[] = ["CONFIRMED", "ATTENDED"];

function firstValue(raw: string | string[] | undefined): string {
  if (Array.isArray(raw)) return raw[0] ?? "";
  return raw ?? "";
}

export default async function StudioEventsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireStudioCapability(
    canWorkOnEvents,
    "Events need editor access or higher, or a research area you contribute to."
  );
  const scope = verticalScope(user, "event") ?? { all: false, areaIds: [] };

  const raw = await searchParams;
  const query = firstValue(raw.q).trim();
  const statusRaw = firstValue(raw.status);
  const status = STATUSES.find((value) => value === statusRaw) ?? null;
  const modeRaw = firstValue(raw.mode);
  const mode = MODES.find((value) => value === modeRaw) ?? null;
  const when = firstValue(raw.when);
  const areaFilter = firstValue(raw.area);
  const sortKey = firstValue(raw.sort);
  const direction = firstValue(raw.dir) === "asc" ? "asc" : "desc";
  const requestedPage = Number.parseInt(firstValue(raw.page), 10);
  const currentPage = Number.isFinite(requestedPage) && requestedPage > 1 ? requestedPage : 1;

  const now = new Date();

  /**
   * "Not yet finished" and its exact negation, spelled out rather than written as a `not()`.
   *
   * An event with no `endsAt` finishes when it starts, so both halves need the null case. Writing one of
   * them as `not()` of the other would leave rows with a null `endsAt` matching neither filter, and an event
   * would vanish from both lists with nothing on screen to explain it.
   */
  const unfinished = (event: EventFields) =>
    or(event.endsAt.gte(now), and(event.endsAt.isNull(), event.startsAt.gte(now)));
  const finished = (event: EventFields) =>
    or(event.endsAt.lt(now), and(event.endsAt.isNull(), event.startsAt.lt(now)));

  const scopedAreaIds = scope.all ? null : [...scope.areaIds];

  /**
   * ⚠ THE PERIOD FILTER STANDS DOWN WHILE A SEARCH IS TYPED. Under Prisma 7 both were an `OR` key of one
   * spread `where` object, so the search's `OR` replaced the period's and a search covered both periods.
   * That is kept as it was here, and reported rather than changed in the move.
   */
  const matching = db.orm.public.CoeEvent.where({ deletedAt: null })
    // `verticalWhere(scope)` (lib/verticals.ts): a contributor sees only the events of their own research
    // areas, and an empty list of areas matches nothing.
    .with((events) => scopedAreaIds !== null && events.where((event) => event.researchAreaId.in(scopedAreaIds)))
    .with((events) => status !== null && events.where({ status }))
    .with((events) => mode !== null && events.where({ mode }))
    .with(
      (events) =>
        query.length === 0 &&
        (when === "upcoming" ? events.where(unfinished) : when === "past" && events.where(finished))
    )
    .with(
      (events) =>
        areaFilter.length > 0 && events.where((event) => event.researchArea.some({ slug: areaFilter }))
    )
    .with(
      (events) =>
        query.length > 0 &&
        events.where((event) =>
          or(
            event.title.ilike(contains(query)),
            event.subtitle.ilike(contains(query)),
            event.venue.ilike(contains(query)),
            event.address.ilike(contains(query)),
            event.slug.ilike(contains(query))
          )
        )
    );

  const column = SORT_COLUMNS[sortKey] ?? "startsAt";

  const [{ total }, eventRows] = await Promise.all([
    matching.aggregate((a) => ({ total: a.count() })),
    matching
      // A second key so the order is total — two events on the same day would otherwise come back in
      // whatever order the planner chose, and a list that reshuffles between requests looks like data
      // changing.
      .orderBy([(event) => event[column][direction](), (event) => event.title.asc()])
      .offset((currentPage - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .select(
        "id",
        "title",
        "slug",
        "researchAreaId",
        "status",
        "publishedAt",
        "deletedAt",
        "isFeatured",
        "mode",
        "venue",
        "startsAt",
        "endsAt",
        "capacity",
        "isRegistrationOpen",
        // The cover's id and its framing beside the photograph. `coverId` because a framing resolves the
        // base picture BY ID (lib/media/screens.ts), and `coverScreens` because a list that fetched the
        // picture without its framing would show every framed cover unframed on this screen alone.
        "coverId",
        "coverScreens"
      )
      .include("cover", (cover) => cover.with(MEDIA_IMAGE))
      .all()
  ]);

  const eventIds = eventRows.map((row) => row.id);

  const registrationCounts =
    eventIds.length === 0
      ? []
      : await db.orm.public.EventRegistration.where((registration) => registration.eventId.in(eventIds))
          .groupBy("eventId", "state")
          .aggregate((a) => ({ count: a.count() }));

  const tally = new Map<string, { all: number; holding: number; waiting: number }>();
  for (const entry of registrationCounts) {
    const current = tally.get(entry.eventId) ?? { all: 0, holding: 0, waiting: 0 };
    const count = entry.count;
    current.all += count;
    if (HOLDING_STATES.includes(entry.state)) current.holding += count;
    if (entry.state === "WAITLISTED") current.waiting += count;
    tally.set(entry.eventId, current);
  }

  const mayPublish = canPublish(user);

  /**
   * The alternate covers the shown framings name, in ONE query.
   *
   * Unconditional, because it costs NO query at all when nobody has framed a cover, which is the common
   * case — guarding it per row is how one row ends up guarded wrongly (lib/media/framing.ts). The cast is
   * deliberate: a `Json` column's value carries no shape, this studio's own route validates the value with
   * `screenFramingField()` on the way in, and the resolver reads every bucket defensively.
   */
  const framings = eventRows.map((row) => (row.coverScreens ?? null) as unknown as ScreenFraming | null);
  const framingMedia = await framingAssets(...framings);

  const rows: StudioEventRow[] = eventRows.map((row, index) => {
    const dates = describeEventDates(row.startsAt, row.endsAt);
    const counts = tally.get(row.id) ?? { all: 0, holding: 0, waiting: 0 };
    const live = isLive(row, now);

    return {
      id: row.id,
      title: row.title,
      path: `/events/${row.slug}`,
      status: row.status,
      isLive: live,
      isFeatured: row.isFeatured,
      mode: row.mode,
      whenLabel: dates.sentence,
      timeLabel: dates.time,
      phase: eventPhase(row.startsAt, row.endsAt, now),
      place:
        row.mode === "ONLINE"
          ? "Online only"
          : (row.venue?.trim().length ?? 0) > 0
            ? (row.venue ?? "")
            : "No venue set yet",
      cover: row.cover,
      // One band when nobody framed this cover, which `MediaImage` ignores — so an unframed thumbnail
      // draws exactly as it did before the column existed.
      picture: pictureFromMap(
        row.coverId,
        framings[index],
        withBaseAsset(framingMedia, row.coverId, row.cover)
      ),
      registrationCount: counts.all,
      placesTaken: counts.holding,
      waitlistCount: counts.waiting,
      capacity: row.capacity,
      isRegistrationOpen: row.isRegistrationOpen,
      // Deleting is stricter than editing, and taking a live event off the site is a publishing act.
      canDelete: canWriteVerticalRecord(user, "event", row) && (!live || mayPublish)
    };
  });

  return (
    <div className="mx-auto w-full max-w-360 space-y-6">
      <StudioPageHeader
        title="Events"
        description="Seminars, workshops and conferences, their programmes, their speakers and the people who have registered. Every time on these screens is the Centre's own time."
        meta={
          <span className="text-xs tabular-nums text-ink-500">
            {total === 1 ? "1 event" : `${total} events`}
          </span>
        }
        actions={
          <LinkButton href="/studio/events/new" icon={CalendarPlus}>
            New event
          </LinkButton>
        }
      />

      <EventsTable
        rows={rows}
        total={total}
        page={currentPage}
        pageSize={PAGE_SIZE}
        siteOrigin={(await requestSiteUrl()).replace(/\/+$/, "")}
        filtersActive={
          query.length > 0 || status !== null || mode !== null || when.length > 0 || areaFilter.length > 0
        }
        timeZoneLabel={centreZoneName(now, "long") || CENTRE_TIME_ZONE}
        canSeeRegistrations={canManageContent(user)}
        areaOptions={await areaFilterOptions(scope)}
      />
    </div>
  );
}
