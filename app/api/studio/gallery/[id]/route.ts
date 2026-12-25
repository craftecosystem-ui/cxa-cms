import { patchOf, z } from "@/lib/zod";
import type { JsonValue } from "@prisma/orm-framework/contract";
import type { CollectionRowOf } from "@prisma/orm-postgres/orm-client";

import { assertSameOrigin, noContent, ok, route } from "@/lib/api";
import { mutateWithHistory } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { MEDIA_FIGURE_COLUMNS, MEDIA_VARIANTS } from "@/lib/media/select";
import { replaceGalleryItems } from "@/lib/studio/ordered-links";
import { canAccessStudio, canManageContent } from "@/lib/permissions";
import {
  assertMediaAvailable,
  assertSlugAvailable,
  boundedInt,
  buildAuditContext,
  dropSearchDocument,
  found,
  isUniqueViolation,
  optionalDateTime,
  optionalId,
  optionalText,
  parseStudioJson,
  publishTransition,
  requiredText,
  screenFramingField,
  slugSchema,
  statusSchema,
  syncSearchDocument
} from "@/lib/studio/crud";

/**
 * One gallery album: read it, save it, put it in the recycle bin.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE PICTURES ARE REPLACED BY UPSERT, NOT BY DELETE-AND-RECREATE.
 *
 * A `GalleryItem` row is identified by (albumId, assetId), and the editor uses that row's id as the React
 * key for the tile on screen. Recreating every row on every save would hand every tile a new key, so a
 * picture that had simply moved would be treated as a different picture: focus would jump off whatever the
 * editor had selected, and any column the payload does not carry would be lost. Upserting keeps the row,
 * its id and anything else on it, and writes only what the editor sent.
 *
 * Pictures no longer in the payload are deleted FIRST, so a re-ordering that also removes one cannot leave
 * two rows claiming the same position — `GalleryItem.position` is not unique, but a list with holes reads
 * as a bug in the gallery.
 *
 * A SOFT-DELETED ALBUM KEEPS ITS PICTURES. `GalleryItem` cascades on a REAL delete only, so an album
 * restored from the recycle bin comes back whole.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

const TAG_LIMIT = 20;
const ITEM_LIMIT = 300;
const PRESENTATIONS = ["image", "video", "panorama", "tour"] as const;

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
  slug: z.union([z.literal(""), slugSchema()]),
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
  status: statusSchema,
  tags: z
    .array(z.string().trim().max(40))
    .max(TAG_LIMIT, `Use at most ${TAG_LIMIT} tags. A longer list stops describing anything.`),
  items: z
    .array(itemSchema)
    .max(ITEM_LIMIT, `An album holds at most ${ITEM_LIMIT} pictures. Start a second album for the rest.`)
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
    /**
     * `coverScreens` IS IN THE SNAPSHOT, and the note that used to say it could not be was wrong.
     *
     * ══════════════════════════════════════════════════════════════════════════════════════════════
     * ⚠ THE CLAIM WAS "a null for a nullable `Json` column is refused, so `ownColumns` would hand the
     * client a bare null on rollback". That cannot happen, in two places independently:
     *
     *   • `redact()` in lib/audit.ts opens with `if (value === null || value === undefined) return
     *     undefined` — every null is already `undefined` before the snapshot is stored, and
     *     `JSON.stringify` then drops the key entirely.
     *   • `ownColumns()` in app/studio/audit/page.tsx skips `undefined` explicitly, so even a null that did
     *     survive would never reach `update()`.
     *
     * And the shape was never novel: `Post.body` and `CoeEvent.body` are `Json?` and have always sat in
     * their own routes' snapshot selects.
     *
     * WHAT THE OMISSION ACTUALLY COST was worse than the risk it was avoiding. An album cover's framing
     * appeared in no audit diff, so changing it looked like changing nothing; and a rollback wrote every
     * other column back while silently LEAVING the current framing in place — under a message reading "The
     * earlier version has been written back", which is the one sentence that must not be approximately
     * true. `news/[id]` and `events/[id]` record it; this file was the sibling that disagreed.
     * ══════════════════════════════════════════════════════════════════════════════════════════════
     */
    "coverScreens",
    /** Both spine columns, in the snapshot for every reason the block above gives about `coverScreens`. */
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
 * A nullable `Json` column's value: `null` for nothing, which is stored as SQL NULL. Clearing a framing has
 * to be expressible, so this is the difference between a cleared panel that saves and one that fails
 * silently.
 *
 * ⚠ Prisma 7 wrote the JSON value `null` here and this writes SQL NULL. Both read back as `null` through
 * the client; only SQL that tests `IS NULL` on the column tells them apart.
 */
function jsonColumn(value: unknown): JsonValue | null {
  if (value === null || value === undefined) return null;
  return value as JsonValue;
}

// The figure list — the album editor prints the asset's own caption — plus the columns the picker
// shows beside the thumbnail.
const MEDIA = db.orm.public.MediaAsset.fragment((asset) =>
  asset
    .select("id", ...MEDIA_FIGURE_COLUMNS, "kind", "fileName")
    .include("variants", (variants) => variants.with(MEDIA_VARIANTS))
);

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const GET = route(async (request: Request, context: RouteContext) => {
  await requireCapability(canAccessStudio);
  const { id } = await context.params;

  const album = found(
    await db.orm.public.GalleryAlbum.where({ id })
      // The cover's framing is among these columns, beside the cover. A reader of this album gets the
      // picture and the way it is framed together, which is the only pairing that cannot go stale against
      // itself.
      .with(ALBUM)
      .include("cover", (cover) => cover.with(MEDIA))
      .include("items", (items) =>
        items
          .orderBy((item) => item.position.asc())
          .select(
            "id",
            "position",
            "caption",
            "presentation",
            "tourEntry",
            // Each row's framing beside the picture it frames, on the same terms as the cover's above.
            "assetId",
            "assetScreens"
          )
          .include("asset", (asset) => asset.with(MEDIA))
      )
      .first(),
    "That album"
  );

  return ok({ album });
});

export const PATCH = route(async (request: Request, context: RouteContext) => {
  assertSameOrigin(request);
  const user = await requireCapability(
    canManageContent,
    "Changing a gallery album needs editor access. An administrator can raise yours."
  );
  const { id } = await context.params;

  const body = await parseStudioJson(request, patchOf(albumBodySchema));

  const existing = found(
    await db.orm.public.GalleryAlbum.where({ id, deletedAt: null }).with(ALBUM).first(),
    "That album"
  );

  // An empty address arrives from the editor when somebody clears the field. Read as "leave it alone": an
  // album cannot have an empty address, and refusing the whole save mid-edit would block the autosave.
  const slug = body.slug !== undefined && body.slug.length > 0 ? body.slug : existing.slug;
  if (slug !== existing.slug) await assertSlugAvailable("album", slug, id);

  if (body.coverId !== undefined) {
    await assertMediaAvailable(db, body.coverId, { field: "coverId", what: "cover picture" });
  }
  // Checked separately rather than alongside the cover: the two are different pictures, and an error
  // naming the wrong field sends an editor to the wrong control.
  if (body.spineId !== undefined) {
    await assertMediaAvailable(db, body.spineId, { field: "spineId", what: "spine picture" });
  }

  // No `schedulable`: `GalleryAlbum` has only a `status` column.
  const transition = publishTransition(existing, { status: body.status }, user);

  const requested = body.items;
  const items = requested === undefined ? null : await keepLiveItems(requested);
  const dropped = requested === undefined || items === null ? 0 : requested.length - items.length;

  try {
    const updated = await mutateWithHistory<AlbumRow>(
      buildAuditContext(request, user),
      {
        action: transition.action,
        entityType: "GalleryAlbum",
        entityLabel: body.title ?? existing.title,
        before: existing,
        summary: slug !== existing.slug ? `Address changed from /${existing.slug}` : null
      },
      async (tx) => {
        const row = await tx.orm.public.GalleryAlbum.with(ALBUM)
          .where({ id })
          .updateFirst({
            ...(body.title !== undefined ? { title: body.title } : {}),
            ...(body.description !== undefined ? { description: body.description } : {}),
            ...(body.category !== undefined ? { category: body.category } : {}),
            ...(body.location !== undefined ? { location: body.location } : {}),
            ...(body.credit !== undefined ? { credit: body.credit } : {}),
            ...(body.happenedOn !== undefined ? { happenedOn: body.happenedOn } : {}),
            ...(body.coverId !== undefined ? { coverId: body.coverId } : {}),
            // Written through like the id beside it. `undefined` is "the form did not send this"; null is
            // "the editor cleared the framing" and must reach the column as SQL's idea of nothing.
            ...(body.coverScreens !== undefined
              ? { coverScreens: jsonColumn(body.coverScreens) }
              : {}),
            ...(body.spineId !== undefined ? { spineId: body.spineId } : {}),
            ...(body.spineScreens !== undefined
              ? { spineScreens: jsonColumn(body.spineScreens) }
              : {}),
            ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
            ...(body.tags !== undefined ? { tags: cleanTags(body.tags) } : {}),
            slug,
            status: transition.status,
            ...(transition.publishedAt ? { publishedAt: transition.publishedAt } : {})
          });
        // None is the race Prisma 7's `update` threw on: the album went while it was being saved. It still
        // throws, so the pictures and the search entry roll back with it and the answer is the same 500.
        if (row === null) throw new Error("The album disappeared while it was being saved.");

        if (items !== null) await replaceGalleryItems(tx, id, items);

        const indexable = await tx.orm.public.GalleryAlbum.where({ id })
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

    return ok({ id: updated.id, album: updated, droppedPictures: dropped });
  } catch (error) {
    if (isUniqueViolation(error)) await assertSlugAvailable("album", slug, id);
    throw error;
  }
});

export const DELETE = route(async (request: Request, context: RouteContext) => {
  assertSameOrigin(request);
  const user = await requireCapability(
    canManageContent,
    "Deleting a gallery album needs editor access. An administrator can raise yours."
  );
  const { id } = await context.params;

  const existing = found(
    await db.orm.public.GalleryAlbum.where({ id }).select("id", "title", "slug", "deletedAt").first(),
    "That album"
  );

  if (existing.deletedAt) return noContent();

  await mutateWithHistory<{ id: string }>(
    buildAuditContext(request, user),
    {
      action: "DELETE",
      entityType: "GalleryAlbum",
      entityLabel: existing.title,
      before: existing,
      revise: false
    },
    async (tx) => {
      const row = await tx.orm.public.GalleryAlbum.where({ id })
        .select("id", "title", "deletedAt")
        .updateFirst({ deletedAt: new Date() });
      // None is the race Prisma 7's `update` threw on: the album went while it was being deleted. It still
      // throws, so nothing else in this write lands and the answer is the same 500.
      if (row === null) throw new Error("The album disappeared while it was being deleted.");

      await dropSearchDocument(tx, "album", id);
      await tx.orm.public.ContentLock.where({ entityType: "GalleryAlbum", entityId: id }).deleteAndCount();

      return row;
    }
  );

  return noContent();
});

type ItemInput = z.output<typeof itemSchema>;

/**
 * The pictures that are still in the library, in the order given, with duplicates removed.
 *
 * A duplicate would be refused by `@@unique([albumId, assetId])`; keeping the FIRST occurrence matches what
 * the editor shows, where the picker refuses to add a picture the album already has.
 */
async function keepLiveItems(items: readonly ItemInput[]): Promise<ItemInput[]> {
  const seen = new Set<string>();
  const wanted: ItemInput[] = [];
  for (const item of items) {
    if (item.assetId.length === 0 || seen.has(item.assetId)) continue;
    seen.add(item.assetId);
    wanted.push(item);
  }
  if (wanted.length === 0) return [];

  const rows = await db.orm.public.MediaAsset.where({ deletedAt: null })
    .where((asset) => asset.id.in(wanted.map((item) => item.assetId)))
    .select("id")
    .all();
  const live = new Set(rows.map((row) => row.id));
  return wanted.filter((item) => live.has(item.assetId));
}

function cleanTags(tags: readonly string[]): string[] {
  const seen = new Set<string>();
  for (const tag of tags) {
    const trimmed = tag.trim();
    if (trimmed.length > 0) seen.add(trimmed);
  }
  return [...seen];
}
