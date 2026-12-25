import { z } from "@/lib/zod";
import type { JsonValue } from "@prisma/orm-framework/contract";
import type { CollectionRowOf } from "@prisma/orm-postgres/orm-client";

import { assertSameOrigin, ok, route } from "@/lib/api";
import { mutateWithHistory } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { MEDIA_IMAGE_WITH_ID } from "@/lib/media/select";
import { canAccessStudio, canManageContent } from "@/lib/permissions";
import {
  assertMediaAvailable,
  assertSlugAvailable,
  binFilter,
  boundedInt,
  buildAuditContext,
  fieldProblem,
  isUniqueViolation,
  listQuerySchema,
  optionalDateTime,
  optionalId,
  optionalText,
  pageWindow,
  paginated,
  parseStudioJson,
  parseStudioQuery,
  publishTransition,
  requiredText,
  screenFramingField,
  slugFromTitle,
  slugSchema,
  sortBy,
  statusSchema,
  syncSearchDocument,
  textSearch
} from "@/lib/studio/crud";

/**
 * Gallery albums — the list, and creating one.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE ORDER OF THE `items` ARRAY IS THE ORDER OF THE PICTURES. Nothing on screen carries a position
 * number, so deriving it from the array is the only reading that cannot disagree with what the editor is
 * looking at. `GalleryItem.position` is NOT unique, so this needs none of the two-pass dance the page
 * builder does — the constraint there is what makes that necessary, and its absence here is why this is
 * simply an index.
 *
 * A PICTURE THAT IS NO LONGER IN THE LIBRARY IS DROPPED, NOT REFUSED. The cause is always somebody else
 * putting a photograph in the recycle bin while this album was open, and failing the save would strand the
 * editor with no way forward from that screen. The response says how many were dropped so the screen can
 * state it rather than leaving a silently shorter album.
 *
 * `presentation` IS HOW A PICTURE IS SHOWN, NOT WHAT IT IS — a still frame can introduce a virtual tour
 * (prisma/contract.prisma). It is a closed list here because a typo would fall back to "image" silently and
 * the tour would simply never open.
 *
 * THE GALLERY FEATURE FLAG IS NOT CHECKED. The public gallery can be switched off while an editor builds the
 * first albums; a studio that refused to let them work until the surface was live would make the flag
 * impossible to use as intended.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

/** Matches `TAG_LIMIT` in the album editor. Past this many tags nothing is being described any more. */
const TAG_LIMIT = 20;

/** An album longer than this is a whole archive. The refusal says so and suggests a second album. */
const ITEM_LIMIT = 300;

const PRESENTATIONS = ["image", "video", "panorama", "tour"] as const;

const SORTABLE = {
  updatedAt: "updatedAt",
  createdAt: "createdAt",
  publishedAt: "publishedAt",
  happenedOn: "happenedOn",
  title: "title",
  order: "sortOrder"
} as const;

const listSchema = listQuerySchema.extend({
  category: z.string().trim().max(80).default("")
});

const itemSchema = z.object({
  assetId: z.string().trim().min(1, "A picture reference cannot be empty.").max(40),
  caption: optionalText(300),
  presentation: z.enum(PRESENTATIONS).default("image"),
  tourEntry: optionalText(120),
  /**
   * This row's per-screen framing. Accepted for the same reason the cover's is, one field down: a schema
   * that stripped it would leave the panel in the editor reporting a successful save and changing nothing.
   */
  assetScreens: screenFramingField()
});

const albumBodySchema = z.object({
  title: requiredText(140, "An album needs a title. It is what appears on the gallery page."),
  /** May arrive empty — the editor trims it — in which case it is taken from the title. */
  slug: z.union([z.literal(""), slugSchema()]).default(""),
  description: optionalText(600),
  category: optionalText(80),
  location: optionalText(160),
  credit: optionalText(160),
  happenedOn: optionalDateTime("The date this happened"),
  coverId: optionalId(),
  /**
   * The cover's per-screen framing. Beside the id it belongs to, and it has to be accepted here or the
   * panel in the editor is a control that silently does nothing — the field would be stripped by this
   * schema and the save would report success.
   */
  coverScreens: screenFramingField(),
  /**
   * The SPINE and its framing — the picture the gallery listing draws on a CLOSED card.
   *
   * Accepted here for the same reason the cover's framing is: a field this schema does not name is
   * stripped, and the save then reports success while the editor's choice never reaches the database.
   */
  spineId: optionalId(),
  spineScreens: screenFramingField(),
  sortOrder: boundedInt({ min: -9999, max: 9999, fallback: 0 }),
  status: statusSchema.default("DRAFT"),
  tags: z
    .array(z.string().trim().max(40))
    .max(TAG_LIMIT, `Use at most ${TAG_LIMIT} tags. A longer list stops describing anything.`)
    .default([]),
  items: z
    .array(itemSchema)
    .max(ITEM_LIMIT, `An album holds at most ${ITEM_LIMIT} pictures. Start a second album for the rest.`)
    .default([])
});

const ALBUM = db.orm.public.GalleryAlbum.fragment((album) =>
  album.select(
    "id",
    "slug",
    "title",
    "description",
    "category",
    "location",
    "credit",
    "happenedOn",
    "coverId",
    // In the snapshot, for the reason written out at length on `ALBUM` in ./[id]/route.ts: the "a
    // rollback would hand the client a bare null" objection does not hold — `redact()` turns every null
    // into `undefined` and `ownColumns()` skips those — and leaving it out meant a cover's framing appeared
    // in no audit diff and survived a rollback that claimed to have replaced everything.
    "coverScreens",
    // Both spine columns are in the snapshot, for the reason the cover's framing is: a column absent from
    // the audit snapshot appears in no diff and survives a rollback that claimed to have replaced
    // everything.
    "spineId",
    "spineScreens",
    "sortOrder",
    "status",
    "publishedAt",
    "tags",
    "createdAt",
    "updatedAt",
    "deletedAt"
  )
);

type AlbumRow = CollectionRowOf<ReturnType<typeof ALBUM>>;

/**
 * A nullable `Json` column's value: `null` for nothing, which is stored as SQL NULL. An album created
 * with nothing framed is the ordinary case, so this is the path almost every create takes.
 *
 * ⚠ Prisma 7 wrote the JSON value `null` here and this writes SQL NULL. Both read back as `null` through
 * the client; only SQL that tests `IS NULL` on the column tells them apart.
 */
function jsonColumn(value: unknown): JsonValue | null {
  if (value === null || value === undefined) return null;
  return value as JsonValue;
}

export const GET = route(async (request: Request) => {
  await requireCapability(canAccessStudio);

  const query = parseStudioQuery(request, listSchema);
  const { page, pageSize, skip, take } = pageWindow(query);

  const status = query.status;
  const category = query.category;
  const matching = db.orm.public.GalleryAlbum.where(binFilter(query.bin))
    .with((albums) => status !== "" && albums.where({ status }))
    .with((albums) => category !== "" && albums.where({ category }))
    .where(textSearch(query.q, ["title", "description", "location", "credit"]));

  // Two reads, each its own statement, as they were inside Prisma 7's array transaction: at READ
  // COMMITTED each took its own snapshot there too.
  const [rows, { total }] = await Promise.all([
    matching
      .orderBy(sortBy(query, SORTABLE, "updatedAt"))
      .offset(skip)
      .limit(take)
      .select(
        "id",
        "slug",
        "title",
        "description",
        "category",
        "location",
        "happenedOn",
        "sortOrder",
        "status",
        "publishedAt",
        "tags",
        "createdAt",
        "updatedAt",
        "deletedAt",
        // The cover's framing travels with the cover. A caller drawing these rows without it would draw
        // every framed album unframed, which is a fault nothing about the response would reveal.
        "coverId",
        "coverScreens"
      )
      .include("cover", (cover) => cover.with(MEDIA_IMAGE_WITH_ID))
      // The number of pictures, which lands on the row as `items`.
      .include("items", (items) => items.count())
      .all(),
    matching.aggregate((count) => ({ total: count.count() }))
  ]);

  return ok(
    paginated(
      rows.map(({ items, ...row }) => ({ ...row, itemCount: items })),
      total,
      page,
      pageSize
    )
  );
});

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const user = await requireCapability(
    canManageContent,
    "Creating a gallery album needs editor access. An administrator can raise yours."
  );

  const body = await parseStudioJson(request, albumBodySchema);

  const slug = body.slug.length > 0 ? body.slug : slugFromTitle(body.title);
  if (slug.length === 0) {
    throw fieldProblem(
      "slug",
      "This album needs a web address, and one could not be made from its title. Type one — lower-case letters, numbers and hyphens."
    );
  }

  await assertSlugAvailable("album", slug);
  await assertMediaAvailable(db, body.coverId, { field: "coverId", what: "cover picture" });
  // Checked separately rather than alongside the cover: the two are different pictures, and an error
  // naming the wrong field sends an editor to the wrong control.
  await assertMediaAvailable(db, body.spineId, { field: "spineId", what: "spine picture" });

  // `GalleryAlbum` has no publishAt column, so it cannot be scheduled — `publishTransition` refuses
  // SCHEDULED and says what to choose instead.
  const transition = publishTransition({ status: "DRAFT", publishedAt: null }, { status: body.status }, user);

  const wanted = body.items;
  const live = await liveAssetIds(wanted.map((item) => item.assetId));
  const items = wanted.filter((item) => live.has(item.assetId));
  const dropped = wanted.length - items.length;

  try {
    const created = await mutateWithHistory<AlbumRow>(
      buildAuditContext(request, user),
      {
        action: transition.action,
        entityType: "GalleryAlbum",
        entityLabel: body.title,
        summary: "Created"
      },
      async (tx) => {
        const row = await tx.orm.public.GalleryAlbum.with(ALBUM).create({
          title: body.title,
          slug,
          description: body.description,
          category: body.category,
          location: body.location,
          credit: body.credit,
          happenedOn: body.happenedOn,
          coverId: body.coverId,
          // Written beside the id it frames, so an album created with a cover already framed keeps it.
          coverScreens: jsonColumn(body.coverScreens),
          spineId: body.spineId,
          spineScreens: jsonColumn(body.spineScreens),
          sortOrder: body.sortOrder,
          tags: cleanTags(body.tags),
          status: transition.status,
          ...(transition.publishedAt ? { publishedAt: transition.publishedAt } : {})
        });

        if (items.length > 0) {
          await tx.orm.public.GalleryItem.createAndCount(
            items.map((item, index) => ({
              albumId: row.id,
              assetId: item.assetId,
              caption: item.caption,
              presentation: item.presentation,
              tourEntry: item.tourEntry,
              // Beside the id it frames, so an album created with a row already framed keeps it.
              assetScreens: jsonColumn(item.assetScreens),
              position: index
            })),
            // The same picture twice in one album is a duplicate the unique index refuses; skipping
            // (`ON CONFLICT DO NOTHING`) is kinder than failing a save over a double-click in the picker.
            { onConflict: "skip" }
          );
        }

        // Captions are often the only prose an album has, so they are part of what it can be found by.
        const indexable = await tx.orm.public.GalleryAlbum.where({ id: row.id })
          .select(
            "id",
            "slug",
            "title",
            "description",
            "category",
            "location",
            "credit",
            "tags",
            "status",
            "publishedAt",
            "deletedAt"
          )
          .include("items", (rows) => rows.select("caption"))
          .first();
        if (indexable) await syncSearchDocument(tx, "album", indexable);

        return row;
      }
    );

    // `id` at the top level as well as the whole row: the album editor reads `created.id` to correct the
    // address bar, and everything else about the album is useful to whoever else calls this.
    return ok({ id: created.id, album: created, droppedPictures: dropped }, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error)) await assertSlugAvailable("album", slug);
    throw error;
  }
});

/** Trimmed, de-duplicated, empty ones dropped. A `String[]` column will happily store `["", "", ""]`. */
function cleanTags(tags: readonly string[]): string[] {
  const seen = new Set<string>();
  for (const tag of tags) {
    const trimmed = tag.trim();
    if (trimmed.length > 0) seen.add(trimmed);
  }
  return [...seen];
}

/** Which of these pictures are still in the library. */
async function liveAssetIds(ids: readonly string[]): Promise<Set<string>> {
  const wanted = [...new Set(ids.filter((id) => id.length > 0))];
  if (wanted.length === 0) return new Set();
  const rows = await db.orm.public.MediaAsset.where({ deletedAt: null })
    .where((asset) => asset.id.in(wanted))
    .select("id")
    .all();
  return new Set(rows.map((row) => row.id));
}
