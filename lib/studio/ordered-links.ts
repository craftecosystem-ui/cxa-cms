import type { JsonValue } from "@prisma/orm-framework/contract";

import type { TxClient } from "@/lib/audit";

/**
 * Ordered link rows — an album's pictures, an event's speakers and pictures — written as a SET.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHY THESE ARE NOT A LOOP OF `upsert`s. Each one used to delete what had gone and then upsert every
 * remaining row in turn: one statement per row, inside a transaction that holds the parent's row lock for
 * as long as it runs. Twenty-five pictures were twenty-five round trips to the pooler before the save could
 * commit, which is exactly the shape lib/db.ts warns about ("neither replaces keeping the work inside a
 * transaction small").
 *
 * Now every list is THREE statements whatever its length:
 *
 *   1. delete the rows no longer listed (unchanged);
 *   2. `createAndCount(rows, { onConflict: "skip" })` — `INSERT … ON CONFLICT DO NOTHING` — adds the rows
 *      that are new, with the same values the upsert's `create` branch wrote;
 *   3. one `UPDATE … FROM` a JSON list of the rows writes the upsert's `update` branch onto every listed row.
 *
 * Step 3 also touches the rows step 2 has just inserted, writing the values they already hold, so the end
 * state is the one the upsert loop produced row for row. The list travels as ONE JSON parameter, unpacked
 * with `jsonb_array_elements … WITH ORDINALITY`, the form `rewriteSectionPositions` (lib/studio/crud.ts)
 * renumbers a page's blocks with; the ordinal, counted from 1, is each row's position plus one.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * Every function takes ids that are already unique and already checked to exist; the callers do both.
 */

/**
 * A nullable `Json` column's value for the insert: `null` for nothing, which Prisma 8 stores as SQL NULL.
 *
 * ⚠ A CLEARED FRAMING STILL ENDS UP JSON `null`, NOT SQL NULL, AS IT ALWAYS HAS FROM THESE LISTS. The UPDATE
 * in step 3 rewrites every listed row whose framing was supplied, the rows just inserted included, and takes
 * the framing out of the JSON list with `->`, which keeps a JSON `null` as the jsonb value `null` (`->>`, or
 * a record-set function, would make it SQL NULL). So the stored value is the JSON null Prisma 7 wrote here,
 * which tests/perf/query-counts.db.test.ts checks. Both read back as `null` through the ORM; only SQL that
 * tests `IS NULL` on the column tells them apart.
 */
function jsonColumn(value: unknown): JsonValue | null {
  if (value === null || value === undefined) return null;
  return value as JsonValue;
}

// ─────────────────────────────────────────────────────────────────────────────
// Gallery album pictures
// ─────────────────────────────────────────────────────────────────────────────

export interface GalleryItemWrite {
  assetId: string;
  caption: string | null;
  presentation: string;
  tourEntry: string | null;
  /**
   * ⚠ ABSENT AND NULL ARE DIFFERENT. `undefined` leaves a stored framing exactly as it is; `null` clears it
   * ("the panel was cleared"). `assetScreens` is `.nullable().optional()` on the route's item schema, so a
   * caller that sends `items` without the key — a script, a bulk re-order, an older client — must not wipe
   * the per-screen framing off every row in the album while appearing to save a re-order. The events route
   * guards the identical write the same way (`replaceEventMedia`).
   */
  assetScreens?: unknown;
}

/** Delete what has gone, then write what is left with its new position. See the header. */
export async function replaceGalleryItems(
  tx: TxClient,
  albumId: string,
  items: readonly GalleryItemWrite[]
): Promise<void> {
  const keep = items.map((item) => item.assetId);

  // The empty case is spelled out rather than left to `notIn: []`, whose meaning is a detail of the query
  // builder and not something a reader should have to know to see that clearing the list clears the rows.
  if (keep.length === 0) {
    await tx.orm.public.GalleryItem.where({ albumId }).deleteAndCount();
    return;
  }

  await tx.orm.public.GalleryItem.where({ albumId }).where((row) => row.assetId.notIn(keep)).deleteAndCount();

  // Every row names `assetScreens`, so the rows insert as one statement. An absent framing inserts as null,
  // which is what leaving the column out wrote, and step 3 leaves it there.
  await tx.orm.public.GalleryItem.createAndCount(
    items.map((item, index) => ({
      albumId,
      assetId: item.assetId,
      caption: item.caption,
      presentation: item.presentation,
      tourEntry: item.tourEntry,
      position: index,
      assetScreens: jsonColumn(item.assetScreens)
    })),
    { onConflict: "skip" }
  );

  const listed = items.map((item) => ({
    assetId: item.assetId,
    caption: item.caption,
    presentation: item.presentation,
    tourEntry: item.tourEntry,
    setScreens: item.assetScreens !== undefined,
    assetScreens: item.assetScreens ?? null
  }));
  await tx.execute(
    tx.raw.sql`
      UPDATE "gallery_items" AS g
         SET "caption" = v."item"->>'caption',
             "presentation" = v."item"->>'presentation',
             "tourEntry" = v."item"->>'tourEntry',
             "position" = (v."ordinal" - 1)::int,
             "assetScreens" = CASE WHEN (v."item"->>'setScreens')::boolean THEN v."item"->'assetScreens' ELSE g."assetScreens" END
        FROM jsonb_array_elements(${JSON.stringify(listed)}::jsonb) WITH ORDINALITY AS v("item", "ordinal")
       WHERE g."albumId" = ${albumId}
         AND g."assetId" = v."item"->>'assetId'
    `
      .affectedCount()
      .build()
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Site menus
// ─────────────────────────────────────────────────────────────────────────────

export interface MenuEntryWrite {
  label: string;
  href: string;
  isExternal: boolean;
  isVisible: boolean;
}

export interface MenuItemWrite extends MenuEntryWrite {
  children: readonly MenuEntryWrite[];
}

/**
 * Write the menus into an EMPTY navigation table (the caller has just deleted every row) and say how many
 * rows that was.
 *
 * Two statements whatever the size of the menus: every top-level item in one `INSERT … RETURNING`, then
 * every child in one `INSERT`, each child pointed at its parent's new id. A parent is unique by its
 * location and position, which is how the returned ids are matched back — never by the order of RETURNING.
 * It was an INSERT per item before, parents and children interleaved.
 */
export async function writeMenus(
  tx: TxClient,
  locations: Readonly<Record<string, readonly MenuItemWrite[]>>
): Promise<number> {
  const key = (location: string, position: number) => `${location}\u0000${position}`;

  const parents = Object.entries(locations).flatMap(([location, items]) =>
    items.map((item, index) => ({
      location,
      label: item.label,
      href: item.href,
      isExternal: item.isExternal,
      isVisible: item.isVisible,
      position: index,
      parentId: null
    }))
  );
  if (parents.length === 0) return 0;

  const created = await tx.orm.public.NavigationItem.select("id", "location", "position").createAll(parents);
  const parentIdOf = new Map(created.map((row) => [key(row.location, row.position), row.id]));

  const children = Object.entries(locations).flatMap(([location, items]) =>
    items.flatMap((item, index) => {
      const parentId = parentIdOf.get(key(location, index));
      if (parentId === undefined) throw new Error(`The menu item at ${location} #${index} was not written.`);
      return item.children.map((child, childIndex) => ({
        location,
        label: child.label,
        href: child.href,
        isExternal: child.isExternal,
        isVisible: child.isVisible,
        position: childIndex,
        parentId
      }));
    })
  );
  if (children.length > 0) await tx.orm.public.NavigationItem.createAndCount(children);

  return parents.length + children.length;
}

// ─────────────────────────────────────────────────────────────────────────────
// Event speakers and pictures
// ─────────────────────────────────────────────────────────────────────────────

/** Speakers, in the order given, keeping the role already recorded against anybody who stays. */
export async function replaceEventSpeakers(
  tx: TxClient,
  eventId: string,
  personIds: readonly string[]
): Promise<void> {
  // The empty case is spelled out rather than left to `notIn: []` — see `replaceGalleryItems`.
  if (personIds.length === 0) {
    await tx.orm.public.EventSpeaker.where({ eventId }).deleteAndCount();
    return;
  }

  await tx.orm.public.EventSpeaker.where({ eventId }).where((row) => row.personId.notIn([...personIds])).deleteAndCount();

  await tx.orm.public.EventSpeaker.createAndCount(
    personIds.map((personId, index) => ({ eventId, personId, position: index })),
    { onConflict: "skip" }
  );

  // Only the position: `role` is edited elsewhere and must survive a re-order.
  await tx.execute(
    tx.raw.sql`
      UPDATE "event_speakers" AS s
         SET "position" = (v."ordinal" - 1)::int
        FROM jsonb_array_elements_text(${JSON.stringify(personIds)}::jsonb) WITH ORDINALITY AS v("personId", "ordinal")
       WHERE s."eventId" = ${eventId}
         AND s."personId" = v."personId"
    `
      .affectedCount()
      .build()
  );
}

export interface EventFramingWrite {
  assetId: string;
  screens?: unknown;
}

/**
 * Pictures, in the order given, keeping each caption.
 *
 * `framings` is the list from the body or `undefined`. Undefined means the caller said nothing about
 * framing, so a stored one is left exactly as it is — the same distinction `coverScreens` draws between
 * "absent" and "cleared", one level down. A listed picture with no entry in a supplied list is cleared.
 */
export async function replaceEventMedia(
  tx: TxClient,
  eventId: string,
  assetIds: readonly string[],
  framings: readonly EventFramingWrite[] | undefined
): Promise<void> {
  if (assetIds.length === 0) {
    await tx.orm.public.EventMedia.where({ eventId }).deleteAndCount();
    return;
  }

  await tx.orm.public.EventMedia.where({ eventId }).where((row) => row.assetId.notIn([...assetIds])).deleteAndCount();

  // `as const` so each pair infers as a TUPLE rather than an array of the union of its two members,
  // which is what `new Map` needs to see.
  const byAsset = new Map(
    (framings ?? []).map((entry) => [entry.assetId, entry.screens ?? null] as const)
  );
  const screensOf = (assetId: string): unknown => byAsset.get(assetId) ?? null;
  const setScreens = framings !== undefined;

  // Every row names `assetScreens`, so the rows insert as one statement; without a framing list it inserts
  // as null, which is what leaving the column out wrote, and the UPDATE below leaves it there.
  await tx.orm.public.EventMedia.createAndCount(
    assetIds.map((assetId, index) => ({
      eventId,
      assetId,
      position: index,
      assetScreens: setScreens ? jsonColumn(screensOf(assetId)) : null
    })),
    { onConflict: "skip" }
  );

  const listed = assetIds.map((assetId) => ({ assetId, assetScreens: setScreens ? screensOf(assetId) : null }));
  await tx.execute(
    tx.raw.sql`
      UPDATE "event_media" AS m
         SET "position" = (v."ordinal" - 1)::int,
             "assetScreens" = CASE WHEN ${setScreens}::boolean THEN v."entry"->'assetScreens' ELSE m."assetScreens" END
        FROM jsonb_array_elements(${JSON.stringify(listed)}::jsonb) WITH ORDINALITY AS v("entry", "ordinal")
       WHERE m."eventId" = ${eventId}
         AND m."assetId" = v."entry"->>'assetId'
    `
      .affectedCount()
      .build()
  );
}
