import { hasDatabase } from "../newsletter/setup";
import { countStatements, dataStatements } from "./query-counter";

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { all } from "@prisma/orm-postgres/orm-client";

import { writeAuditMany, type AuditInput, type TxClient } from "@/lib/audit";
import { db } from "@/lib/db";
import { applyRegistrationBatch, applyRegistrationStates } from "@/lib/events/registration-writes";
import { resolveTagIds } from "@/lib/studio/crud";
import {
  albumCategoryOptions,
  auditEntityTypeOptions,
  fileCategoryOptions,
  inquiryFormKeyOptions,
  publicationYearOptions
} from "@/lib/studio/distinct-values";
import { replaceEventMedia, replaceEventSpeakers, replaceGalleryItems, writeMenus } from "@/lib/studio/ordered-links";
import { freeFileSlug } from "@/lib/studio/slugs";
import { startsWith } from "@/lib/sql";

/**
 * QUERY-COUNT REGRESSION TESTS for the write paths that used to issue a statement per row, and for the
 * filter-option reads that used to fetch a whole table to de-duplicate it in memory.
 *
 * Each test pins the number of statements a call sends AND checks that the rows it leaves behind are the
 * ones the per-row version left — a count that dropped because the work stopped happening would be no
 * improvement. Where a count is pinned at two sizes, it is the same at both: that is what "not N+1" means.
 *
 * ⚠ THESE TESTS WRITE ROWS (and remove their own), so they refuse to run against anything but a database
 * on this machine — the same rule as tests/newsletter/outbox.db.test.ts. Writes that touch a shared table
 * (the menus) run inside a transaction that is rolled back.
 */

const LOCAL = /@(127\.0\.0\.1|localhost|\[::1\]|postgres)(:\d+)?\//.test(process.env.DATABASE_URL ?? "");
const skip = !hasDatabase ? "no DATABASE_URL" : !LOCAL ? "DATABASE_URL is not a local database" : false;

const RUN = `perf${Date.now().toString(36)}`;
const CONTEXT = { actor: null, ipAddress: "198.51.100.7", userAgent: "query-count test" };

/**
 * How a `jsonb` column is stored, row by row: SQL NULL ("never framed") and JSON `null` ("cleared") both
 * read back as `null` through Prisma, so only the database can tell them apart.
 */
async function jsonbKinds(table: "gallery_items" | "event_media", parentId: string) {
  const kind = { codecId: "pg/text@1", nullable: true } as const;
  const rows: { assetId: string; kind: string | null }[] =
    table === "gallery_items"
      ? await db.query(
          db.raw.sql`
            SELECT "assetId", CASE WHEN "assetScreens" IS NULL THEN 'SQL NULL' ELSE jsonb_typeof("assetScreens") END AS "kind"
              FROM "gallery_items"
             WHERE "albumId" = ${parentId}
          `
            .returnsRow({ assetId: db.sql.public.gallery_items.columns.assetId, kind })
            .build()
        )
      : await db.query(
          db.raw.sql`
            SELECT "assetId", CASE WHEN "assetScreens" IS NULL THEN 'SQL NULL' ELSE jsonb_typeof("assetScreens") END AS "kind"
              FROM "event_media"
             WHERE "eventId" = ${parentId}
          `
            .returnsRow({ assetId: db.sql.public.event_media.columns.assetId, kind })
            .build()
        );
  return new Map(rows.map((row) => [row.assetId, row.kind]));
}

/** Thrown to roll a transaction back once the assertions inside it are done. */
class RollBack extends Error {}

/** Run `work` inside a transaction that is always rolled back. */
async function inRolledBackTransaction(work: (tx: TxClient) => Promise<void>): Promise<void> {
  await assert.rejects(
    db.transaction(async (tx) => {
      await work(tx);
      throw new RollBack();
    }),
    RollBack
  );
}

/**
 * What Prisma 7's `findMany({ distinct, orderBy, take })` did with the rows it read: it fetched EVERY row
 * matching the filter, in order, kept the first row of each value and only then applied `take`. The rows
 * here are read in that order with one selected column, so this is that de-duplication, done the same way.
 */
function inMemoryDistinct<Row extends Record<string, unknown>>(rows: readonly Row[], take: number): Row[] {
  const seen = new Set<unknown>();
  const kept: Row[] = [];
  for (const row of rows) {
    const value = Object.values(row)[0];
    if (seen.has(value)) continue;
    seen.add(value);
    kept.push(row);
    if (kept.length === take) break;
  }
  return kept;
}

const assetIds: string[] = [];
const personIds: string[] = [];
let albumId = "";
let eventId = "";

describe("query counts", { skip }, () => {
  before(async () => {
    for (let index = 0; index < 12; index += 1) {
      const asset = await db.orm.public.MediaAsset.select("id").create({
        kind: "IMAGE",
        objectKey: `${RUN}/picture-${index}.jpg`,
        fileName: `picture-${index}.jpg`,
        mimeType: "image/jpeg",
        byteSize: 1
      });
      assetIds.push(asset.id);
    }
    for (let index = 0; index < 6; index += 1) {
      const person = await db.orm.public.Person.select("id").create({
        slug: `${RUN}-person-${index}`,
        name: `Person ${index}`,
        kind: "FACULTY"
      });
      personIds.push(person.id);
    }
    albumId = (await db.orm.public.GalleryAlbum.select("id").create({ slug: `${RUN}-album`, title: "Album" })).id;
    eventId = (
      await db.orm.public.CoeEvent.select("id").create({ slug: `${RUN}-event`, title: "Event", startsAt: new Date() })
    ).id;
  });

  after(async () => {
    const registrationIds = (await db.orm.public.EventRegistration.where({ eventId }).select("id").all()).map(
      (row) => row.id
    );
    await db.orm.public.AuditLog.where({ entityType: "EventRegistration" })
      .where((log) => log.entityId.in(registrationIds))
      .deleteAndCount();
    // Cascades take the album's items, the event's speakers, pictures and registrations.
    await db.orm.public.GalleryAlbum.where({ id: albumId }).deleteAndCount();
    await db.orm.public.CoeEvent.where({ id: eventId }).deleteAndCount();
    await db.orm.public.Person.where((person) => person.id.in(personIds)).deleteAndCount();
    await db.orm.public.MediaAsset.where((asset) => asset.id.in(assetIds)).deleteAndCount();
    await db.orm.public.Tag.where((tag) => tag.slug.like(startsWith(RUN))).deleteAndCount();
    await db.orm.public.FileAsset.where((file) => file.slug.like(startsWith(RUN))).deleteAndCount();
  });

  // ── Tags ──────────────────────────────────────────────────────────────────────────────────────

  it("resolves any number of tags in two statements, keeping an existing tag's name and the order given", async () => {
    const existing = await db.orm.public.Tag.create({ slug: `${RUN}-handloom`, name: `${RUN} Handloom` });

    const names = [
      `${RUN} Zari`,
      `${RUN} handloom`, // the existing tag, spelled differently
      `${RUN} Ikat`,
      `${RUN} zari`, // a repeat of the first, by slug
      "   ",
      `${RUN} Bidri`,
      `${RUN} Kalamkari`,
      `${RUN} Phulkari`,
      `${RUN} Chikankari`,
      `${RUN} Sozni`
    ];

    const { result: ids, statements } = await countStatements(() => db.transaction((tx) => resolveTagIds(tx, names)));
    assert.equal(dataStatements(statements).length, 2, statements.join("\n"));

    const rows = await db.orm.public.Tag.where((tag) => tag.id.in(ids)).select("id", "slug", "name").all();
    const byId = new Map(rows.map((row) => [row.id, row]));
    assert.deepEqual(
      ids.map((id) => byId.get(id)?.slug),
      [`${RUN}-zari`, `${RUN}-handloom`, `${RUN}-ikat`, `${RUN}-bidri`, `${RUN}-kalamkari`, `${RUN}-phulkari`, `${RUN}-chikankari`, `${RUN}-sozni`]
    );
    assert.equal(byId.get(existing.id)?.name, `${RUN} Handloom`, "an existing tag keeps the first spelling anybody used");
    assert.equal(byId.get(ids[0] ?? "")?.name, `${RUN} Zari`, "a new tag takes the first spelling in the list");

    const single = await countStatements(() => db.transaction((tx) => resolveTagIds(tx, [`${RUN} Single`])));
    assert.equal(dataStatements(single.statements).length, 2);
    const none = await countStatements(() => db.transaction((tx) => resolveTagIds(tx, ["  ", "!!"])));
    assert.equal(dataStatements(none.statements).length, 0);
  });

  // ── Gallery album pictures ────────────────────────────────────────────────────────────────────

  it("writes an album's pictures in three statements, keeping a framing the request did not mention", async () => {
    const [first, second, ...rest] = assetIds as [string, string, ...string[]];
    await db.orm.public.GalleryItem.createAndCount([
      { albumId, assetId: first, position: 5, caption: "old", assetScreens: { sm: { x: 1 } } },
      { albumId, assetId: second, position: 6, caption: "gone" }
    ]);

    const items = [first, ...rest].map((assetId, index) => ({
      assetId,
      caption: `caption ${index}`,
      presentation: index === 1 ? "video" : "image",
      tourEntry: null,
      // The first row says nothing about framing; the rest say "none".
      ...(index === 0 ? {} : { assetScreens: null })
    }));

    const { statements } = await countStatements(() => db.transaction((tx) => replaceGalleryItems(tx, albumId, items)));
    assert.equal(dataStatements(statements).length, 3, statements.join("\n"));

    const stored = await db.orm.public.GalleryItem.where({ albumId })
      .orderBy((item) => item.position.asc())
      .all();
    assert.deepEqual(
      stored.map((row) => [row.assetId, row.position, row.caption, row.presentation]),
      items.map((item, index) => [item.assetId, index, item.caption, item.presentation])
    );
    assert.deepEqual(stored[0]?.assetScreens, { sm: { x: 1 } }, "an absent framing is left as it was");
    assert.equal(stored.some((row) => row.assetId === second), false, "a picture no longer listed is removed");

    // The same three statements for a re-order of three, with the first row's framing now cleared on purpose.
    const reordered = [rest[1], rest[0], first].map((assetId, index) => ({
      assetId: assetId as string,
      caption: null,
      presentation: "image",
      tourEntry: index === 0 ? "scene-1" : null,
      assetScreens: assetId === first ? null : { md: { y: index } }
    }));
    const again = await countStatements(() => db.transaction((tx) => replaceGalleryItems(tx, albumId, reordered)));
    assert.equal(dataStatements(again.statements).length, 3);
    const after = await db.orm.public.GalleryItem.where({ albumId })
      .orderBy((item) => item.position.asc())
      .all();
    assert.deepEqual(
      after.map((row) => [row.assetId, row.position, row.tourEntry, row.assetScreens]),
      reordered.map((item, index) => [item.assetId, index, item.tourEntry, item.assetScreens])
    );
    // The first row existed already, so its clear went through the UPDATE: JSON null, as the UPDATE also
    // leaves a cleared framing on a row it has just inserted — never SQL NULL.
    assert.equal((await jsonbKinds("gallery_items", albumId)).get(first), "null", "a cleared framing is JSON null");

    const cleared = await countStatements(() => db.transaction((tx) => replaceGalleryItems(tx, albumId, [])));
    assert.equal(dataStatements(cleared.statements).length, 1);
    const { left } = await db.orm.public.GalleryItem.where({ albumId }).aggregate((items) => ({ left: items.count() }));
    assert.equal(left, 0);
  });

  // ── Event speakers and pictures ───────────────────────────────────────────────────────────────

  it("writes an event's speakers in three statements and keeps the role of anybody who stays", async () => {
    const [kept, dropped] = personIds as [string, string];
    await db.orm.public.EventSpeaker.createAndCount([
      { eventId, personId: kept, role: "Chair", position: 0 },
      { eventId, personId: dropped, role: "Panel", position: 1 }
    ]);
    const order = [...personIds.slice(2), kept];

    const { statements } = await countStatements(() => db.transaction((tx) => replaceEventSpeakers(tx, eventId, order)));
    assert.equal(dataStatements(statements).length, 3, statements.join("\n"));

    const stored = await db.orm.public.EventSpeaker.where({ eventId })
      .orderBy((speaker) => speaker.position.asc())
      .all();
    assert.deepEqual(
      stored.map((row) => [row.personId, row.position]),
      order.map((personId, index) => [personId, index])
    );
    assert.equal(stored.find((row) => row.personId === kept)?.role, "Chair");
    assert.equal(stored.some((row) => row.personId === dropped), false);
  });

  it("writes an event's pictures in three statements, framing only when the request speaks about framing", async () => {
    const [a, b, c, d] = assetIds as [string, string, string, string];
    await db.orm.public.EventMedia.createAndCount([
      { eventId, assetId: a, position: 3, caption: "kept caption", assetScreens: { lg: { z: 1 } } }
    ]);

    // No framing list: positions only, the stored framing untouched.
    const silent = await countStatements(() => db.transaction((tx) => replaceEventMedia(tx, eventId, [b, a, c], undefined)));
    assert.equal(dataStatements(silent.statements).length, 3, silent.statements.join("\n"));
    let stored = await db.orm.public.EventMedia.where({ eventId })
      .orderBy((picture) => picture.position.asc())
      .all();
    assert.deepEqual(stored.map((row) => [row.assetId, row.position]), [[b, 0], [a, 1], [c, 2]]);
    assert.deepEqual(stored.find((row) => row.assetId === a)?.assetScreens, { lg: { z: 1 } });
    assert.equal(stored.find((row) => row.assetId === a)?.caption, "kept caption");

    // A framing list: named pictures framed, every other listed picture cleared.
    const framed = await countStatements(() =>
      db.transaction((tx) => replaceEventMedia(tx, eventId, [d, a, b], [{ assetId: d, screens: { sm: { q: 2 } } }]))
    );
    assert.equal(dataStatements(framed.statements).length, 3);
    stored = await db.orm.public.EventMedia.where({ eventId })
      .orderBy((picture) => picture.position.asc())
      .all();
    assert.deepEqual(
      stored.map((row) => [row.assetId, row.position, row.assetScreens]),
      [[d, 0, { sm: { q: 2 } }], [a, 1, null], [b, 2, null]]
    );
    // a and b were already listed, so the UPDATE cleared them: JSON null, as on a newly listed picture.
    const kinds = await jsonbKinds("event_media", eventId);
    assert.deepEqual([kinds.get(d), kinds.get(a), kinds.get(b)], ["object", "null", "null"]);
  });

  // ── Menus ─────────────────────────────────────────────────────────────────────────────────────

  it("writes the menus in two statements however many items they hold", async () => {
    const entry = (label: string) => ({ label, href: `/${label}`, isExternal: false, isVisible: true });
    const locations = {
      header: [
        { ...entry("about"), children: [entry("history"), entry("vision")] },
        { ...entry("research"), children: [entry("areas"), entry("projects"), entry("papers")] },
        { ...entry("people"), children: [] }
      ],
      footer: [{ ...entry("contact"), children: [entry("map")] }],
      utility: [{ ...entry("search"), children: [] }]
    };

    await inRolledBackTransaction(async (tx) => {
      await tx.orm.public.NavigationItem.where(all()).deleteAndCount();
      const { result: written, statements } = await countStatements(() => writeMenus(tx, locations));
      assert.equal(dataStatements(statements).length, 2, statements.join("\n"));
      assert.equal(written, 11);

      const rows = await tx.orm.public.NavigationItem.orderBy([(item) => item.location.asc(), (item) => item.position.asc()]).all();
      const byId = new Map(rows.map((row) => [row.id, row]));
      const shape = rows
        .filter((row) => row.parentId !== null)
        .map((row) => `${row.location}:${byId.get(row.parentId ?? "")?.label}>${row.label}@${row.position}`)
        .sort();
      assert.deepEqual(shape, [
        "footer:contact>map@0",
        "header:about>history@0",
        "header:about>vision@1",
        "header:research>areas@0",
        "header:research>papers@2",
        "header:research>projects@1"
      ]);
      assert.deepEqual(
        rows.filter((row) => row.parentId === null).map((row) => `${row.location}:${row.label}@${row.position}`),
        ["footer:contact@0", "header:about@0", "header:research@1", "header:people@2", "utility:search@0"]
      );
    });
  });

  // ── Audit entries ─────────────────────────────────────────────────────────────────────────────

  it("writes a batch of audit entries as one statement", async () => {
    const entries: AuditInput[] = Array.from({ length: 25 }, (_, index) => ({
      action: "UPDATE",
      entityType: `${RUN}-entity`,
      entityId: `${RUN}-${index}`,
      after: { index }
    }));
    await inRolledBackTransaction(async (tx) => {
      const { statements } = await countStatements(() => writeAuditMany(tx, CONTEXT, entries));
      assert.equal(statements.length, 1);
      const rows = await tx.orm.public.AuditLog.where({ entityType: `${RUN}-entity` })
        .orderBy([(log) => log.createdAt.asc(), (log) => log.id.asc()])
        .all();
      assert.deepEqual(rows.map((row) => row.entityId), entries.map((entry) => entry.entityId));
      assert.equal(rows[0]?.ipAddress, "198.51.100.7");
      const none = await countStatements(() => writeAuditMany(tx, CONTEXT, []));
      assert.equal(none.statements.length, 0);
    });
  });

  // ── Registrations ─────────────────────────────────────────────────────────────────────────────

  async function registrations(count: number, prefix: string, forEvent: string = eventId): Promise<string[]> {
    await db.orm.public.EventRegistration.createAndCount(
      Array.from({ length: count }, (_, index) => ({
        eventId: forEvent,
        name: `${prefix} ${index}`,
        email: `${RUN}-${prefix}-${index}@example.invalid`
      }))
    );
    return (
      await db.orm.public.EventRegistration.where({ eventId: forEvent })
        .where((registration) => registration.email.like(startsWith(`${RUN}-${prefix}-`)))
        .orderBy((registration) => registration.email.asc())
        .select("id")
        .all()
    ).map((row) => row.id);
  }

  it("moves a batch of registrations in the same number of statements at 3 rows and at 30", async () => {
    const event = { id: eventId, title: "Event", capacity: null };
    const body = { allowOverCapacity: true };
    const small = await registrations(3, "small");
    const large = await registrations(30, "large");

    const few = await countStatements(() =>
      applyRegistrationBatch({ event, ids: small, state: "CONFIRMED", body, context: CONTEXT })
    );
    const many = await countStatements(() =>
      applyRegistrationBatch({ event, ids: large, state: "CONFIRMED", body, context: CONTEXT })
    );

    // Lock, read the rows, count the places, one UPDATE, one audit INSERT.
    assert.equal(dataStatements(few.statements).length, 5, few.statements.join("\n"));
    assert.equal(dataStatements(many.statements).length, 5, many.statements.join("\n"));
    assert.equal(many.result.changed, 30);
    assert.equal(many.result.placesTaken, 33);

    const { moved } = await db.orm.public.EventRegistration.where({ state: "CONFIRMED" })
      .where((registration) => registration.id.in(large))
      .aggregate((rows) => ({ moved: rows.count() }));
    assert.equal(moved, 30);

    // One audit entry per person, in the order walked, each with the running count of places.
    const audit = await db.orm.public.AuditLog.where({ entityType: "EventRegistration" })
      .where((log) => log.entityId.in(large))
      .orderBy([(log) => log.createdAt.asc(), (log) => log.id.asc()])
      .select("entityId", "after")
      .all();
    assert.deepEqual(audit.map((row) => row.entityId), large);
    assert.deepEqual(
      audit.map((row) => (row.after as { placesTakenAfter: number }).placesTakenAfter),
      large.map((_, index) => 4 + index)
    );

    // A row already in the state asked for is reported, not written.
    const repeat = await countStatements(() =>
      applyRegistrationBatch({ event, ids: small, state: "CONFIRMED", body, context: CONTEXT })
    );
    assert.equal(repeat.result.changed, 0);
    assert.equal(repeat.result.unchanged.length, 3);
    assert.equal(dataStatements(repeat.statements).length, 3, "no UPDATE and no audit INSERT when nothing moves");
  });

  it("moves a set of registrations with one audit statement however many people it covers", async () => {
    const event = { id: eventId, title: "Event" };
    const small = await registrations(2, "set-small");
    const large = await registrations(20, "set-large");
    const input = { state: "WAITLISTED" as const, allowOverCapacity: true, expectedPlacesTaken: undefined, context: CONTEXT };

    const few = await countStatements(() => applyRegistrationStates({ ...input, event, ids: small }));
    const many = await countStatements(() => applyRegistrationStates({ ...input, event, ids: large }));
    assert.equal(dataStatements(few.statements).length, dataStatements(many.statements).length);
    assert.equal(dataStatements(many.statements).length, 6, many.statements.join("\n"));
    assert.equal(many.result.changed, 20);
    const { entries } = await db.orm.public.AuditLog.where({ entityType: "EventRegistration" })
      .where((log) => log.entityId.in(large))
      .aggregate((logs) => ({ entries: logs.count() }));
    assert.equal(entries, 20);
  });

  /** A separate event with a place limit, so the places already taken are known exactly; removed after. */
  async function withCapacityEvent(capacity: number, work: (event: { id: string; title: string; capacity: number }) => Promise<void>) {
    const created = await db.orm.public.CoeEvent.select("id", "title").create({
      slug: `${RUN}-capped-${capacity}-${Date.now().toString(36)}`,
      title: "Capped event",
      startsAt: new Date(),
      capacity
    });
    try {
      await work({ ...created, capacity });
    } finally {
      const ids = (await db.orm.public.EventRegistration.where({ eventId: created.id }).select("id").all()).map(
        (row) => row.id
      );
      await db.orm.public.AuditLog.where({ entityType: "EventRegistration" })
        .where((log) => log.entityId.in(ids))
        .deleteAndCount();
      await db.orm.public.CoeEvent.where({ id: created.id }).deleteAndCount();
    }
  }

  it("confirms a batch up to the place limit, row by row, and reports the rest without writing them", async () => {
    await withCapacityEvent(3, async (event) => {
      const ids = await registrations(5, "cap-batch", event.id);

      const refused = await countStatements(() =>
        applyRegistrationBatch({ event, ids, state: "CONFIRMED", body: { allowOverCapacity: false }, context: CONTEXT })
      );
      // The same five statements as any batch: the limit is decided in the walk, not by extra reads.
      assert.equal(dataStatements(refused.statements).length, 5, refused.statements.join("\n"));
      assert.equal(refused.result.changed, 3);
      assert.equal(refused.result.placesTaken, 3);
      assert.equal(refused.result.overCapacity, false);
      assert.deepEqual(refused.result.failed.map((row) => row.id), ids.slice(3), "the rows past the limit, in order");
      assert.match(refused.result.failed[0]?.message ?? "", /3 of the 3 places are taken/);
      assert.deepEqual(refused.result.warnings, []);
      const confirmed = await db.orm.public.EventRegistration.where({ eventId: event.id, state: "CONFIRMED" })
        .select("id")
        .all();
      assert.deepEqual(confirmed.map((row) => row.id).sort(), ids.slice(0, 3).sort());
      const { refusedEntries } = await db.orm.public.AuditLog.where({ entityType: "EventRegistration" })
        .where((log) => log.entityId.in(ids.slice(3)))
        .aggregate((logs) => ({ refusedEntries: logs.count() }));
      assert.equal(refusedEntries, 0);

      // Going over on purpose: both remaining rows move, and the result and the audit say so.
      const allowed = await countStatements(() =>
        applyRegistrationBatch({ event, ids: ids.slice(3), state: "CONFIRMED", body: { allowOverCapacity: true }, context: CONTEXT })
      );
      assert.equal(dataStatements(allowed.statements).length, 5);
      assert.equal(allowed.result.changed, 2);
      assert.equal(allowed.result.placesTaken, 5);
      assert.equal(allowed.result.overCapacity, true);
      assert.match(allowed.result.warnings.join(" "), /5 places taken against a limit of 3/);
      const audit = await db.orm.public.AuditLog.where({ entityType: "EventRegistration" })
        .where((log) => log.entityId.in(ids.slice(3)))
        .orderBy([(log) => log.createdAt.asc(), (log) => log.id.asc()])
        .select("after")
        .all();
      assert.deepEqual(
        audit.map((row) => {
          const after = row.after as { overCapacityAllowed: boolean; placesTakenAfter: number };
          return [after.placesTakenAfter, after.overCapacityAllowed];
        }),
        [
          [4, true],
          [5, true]
        ]
      );
    });
  });

  async function confirmedCount(forEvent: string): Promise<number> {
    const { confirmed } = await db.orm.public.EventRegistration.where({ eventId: forEvent, state: "CONFIRMED" })
      .aggregate((rows) => ({ confirmed: rows.count() }));
    return confirmed;
  }

  it("refuses a whole set that would go over the place limit, and moves it when going over is confirmed", async () => {
    await withCapacityEvent(2, async (event) => {
      const ids = await registrations(3, "cap-set", event.id);
      const input = { state: "CONFIRMED" as const, expectedPlacesTaken: undefined, context: CONTEXT, event, ids };

      await assert.rejects(
        applyRegistrationStates({ ...input, allowOverCapacity: false }),
        /has 2 places and 0 are taken\. This would make it 3 — 1 over the limit/
      );
      assert.equal(await confirmedCount(event.id), 0, "nothing moved");
      const { entries } = await db.orm.public.AuditLog.where({ entityType: "EventRegistration" })
        .where((log) => log.entityId.in(ids))
        .aggregate((logs) => ({ entries: logs.count() }));
      assert.equal(entries, 0);

      const over = await countStatements(() => applyRegistrationStates({ ...input, allowOverCapacity: true }));
      // The same six statements as any set move: lock, the limit, the rows, the count, one UPDATE, one audit.
      assert.equal(dataStatements(over.statements).length, 6, over.statements.join("\n"));
      assert.equal(over.result.changed, 3);
      assert.equal(over.result.placesTaken, 3);
      assert.equal(over.result.overCapacity, true);
      assert.match(over.result.warnings.join(" "), /3 places taken against a limit of 2/);
      assert.equal(await confirmedCount(event.id), 3);
    });
  });

  // ── Slugs ─────────────────────────────────────────────────────────────────────────────────────

  it("finds a free file address in one statement however many are taken", async () => {
    const base = `${RUN}-annual-report`;
    await db.orm.public.FileAsset.createAndCount([base, `${base}-2`, `${base}-3`, `${base}-5`].map((slug) => ({ slug, title: slug })));
    const { result, statements } = await countStatements(() => freeFileSlug(`${RUN} Annual Report`));
    assert.equal(result, `${base}-4`);
    assert.equal(statements.length, 1);

    const fresh = await countStatements(() => freeFileSlug(`${RUN} Unused title`));
    assert.equal(fresh.result, `${RUN}-unused-title`);
    assert.equal(fresh.statements.length, 1);
  });

  // ── Filter options ────────────────────────────────────────────────────────────────────────────

  it("reads each filter's options as one grouped, limited query that matches the old in-memory distinct", async () => {
    // Every table is given values of its own, so no case passes by comparing two empty lists. They start
    // "0000-" to sort ahead of anything else in the database, so the cap cannot push them out of view.
    const value = (name: string) => `0000-${RUN}-${name}`;
    const gone = new Date();
    await db.orm.public.AuditLog.createAndCount(
      ["Zeta", "Alpha", "Alpha", "Mid", "Mid", "Mid"].map((type, index) => ({
        action: "UPDATE" as const,
        entityType: value(type),
        entityId: `${RUN}-${index}`
      }))
    );
    await db.orm.public.ContactSubmission.createAndCount(
      [
        { formKey: value("b") },
        { formKey: value("b") },
        { formKey: value("a") },
        { formKey: value("0"), deletedAt: gone }
      ].map((row, index) => ({ ...row, name: `${RUN} ${index}`, email: `${RUN}-${index}@example.invalid`, message: "Hello" }))
    );
    await db.orm.public.FileAsset.createAndCount(
      [value("b"), value("a"), value("a"), null].map((category, index) => ({
        slug: `${RUN}-filter-file-${index}`,
        title: `File ${index}`,
        category
      }))
    );
    await db.orm.public.FileAsset.create({ slug: `${RUN}-filter-file-gone`, title: "Gone", category: value("0"), deletedAt: gone });
    await db.orm.public.GalleryAlbum.createAndCount(
      [value("b"), value("a"), value("b"), null].map((category, index) => ({
        slug: `${RUN}-filter-album-${index}`,
        title: `Album ${index}`,
        category
      }))
    );
    await db.orm.public.GalleryAlbum.create({ slug: `${RUN}-filter-album-gone`, title: "Gone", category: value("0"), deletedAt: gone });
    await db.orm.public.Publication.createAndCount(
      [
        { year: 9998 },
        { year: 9999 },
        { year: 9999 },
        { year: 10000, deletedAt: gone }
      ].map((row, index) => ({ ...row, slug: `${RUN}-filter-pub-${index}`, kind: "BOOK" as const, title: `Book ${index}`, authorLine: "A. Author" }))
    );

    // What each filter must open with: duplicates collapsed, NULL and the recycle bin left out, in order.
    const leading: Record<string, unknown[]> = {
      "audit entity types": [value("Alpha"), value("Mid"), value("Zeta")],
      "enquiry forms": [value("a"), value("b")],
      "file categories": [value("a"), value("b")],
      "album categories": [value("a"), value("b")],
      "publication years": [9999, 9998]
    };

    try {
      // `old` is each read as Prisma 7's `distinct` ran it: every matching row in order, de-duplicated after.
      const cases = [
        {
          name: "audit entity types",
          next: () => auditEntityTypeOptions(3),
          old: async () =>
            inMemoryDistinct(
              await db.orm.public.AuditLog.select("entityType")
                .orderBy((log) => log.entityType.asc())
                .all(),
              3
            )
        },
        {
          name: "enquiry forms",
          next: () => inquiryFormKeyOptions(5),
          old: async () =>
            inMemoryDistinct(
              await db.orm.public.ContactSubmission.where({ deletedAt: null })
                .select("formKey")
                .orderBy((submission) => submission.formKey.asc())
                .all(),
              5
            )
        },
        {
          name: "file categories",
          next: () => fileCategoryOptions(5),
          old: async () =>
            inMemoryDistinct(
              await db.orm.public.FileAsset.where({ deletedAt: null })
                .where((file) => file.category.isNotNull())
                .select("category")
                .orderBy((file) => file.category.asc())
                .all(),
              5
            )
        },
        {
          name: "album categories",
          next: () => albumCategoryOptions(5),
          old: async () =>
            inMemoryDistinct(
              await db.orm.public.GalleryAlbum.where({ deletedAt: null })
                .where((album) => album.category.isNotNull())
                .select("category")
                .orderBy((album) => album.category.asc())
                .all(),
              5
            )
        },
        {
          name: "publication years",
          next: () => publicationYearOptions(5),
          old: async () =>
            inMemoryDistinct(
              await db.orm.public.Publication.where({ deletedAt: null })
                .select("year")
                .orderBy((publication) => publication.year.desc())
                .all(),
              5
            )
        }
      ];

      for (const entry of cases) {
        const fresh = await countStatements(async () => entry.next());
        const legacy = await entry.old();
        assert.deepEqual(fresh.result, legacy, entry.name);
        const expected = leading[entry.name] ?? [];
        const values = (fresh.result as Record<string, unknown>[]).map((row) => Object.values(row)[0]);
        assert.deepEqual(values.slice(0, expected.length), expected, `${entry.name}: the seeded options, first`);
        assert.equal(fresh.statements.length, 1, entry.name);
        const [sql] = fresh.statements;
        assert.match(sql ?? "", /GROUP BY/i, `${entry.name}: grouped by the database`);
        assert.match(sql ?? "", /LIMIT/i, `${entry.name}: limited by the database`);
      }
    } finally {
      await db.orm.public.AuditLog.where((log) => log.entityType.like(startsWith(value("")))).deleteAndCount();
      await db.orm.public.ContactSubmission.where((submission) => submission.formKey.like(startsWith(value("")))).deleteAndCount();
      await db.orm.public.FileAsset.where((file) => file.slug.like(startsWith(`${RUN}-filter-`))).deleteAndCount();
      await db.orm.public.GalleryAlbum.where((album) => album.slug.like(startsWith(`${RUN}-filter-`))).deleteAndCount();
      await db.orm.public.Publication.where((publication) => publication.slug.like(startsWith(`${RUN}-filter-`))).deleteAndCount();
    }
  });
});
