import { z } from "@/lib/zod";
import {
  and,
  or,
  type Condition,
  type ModelAccessor,
  type ModelCallbackTools
} from "@prisma/orm-postgres/orm-client";
import type { Contract } from "@/prisma/contract.d";
import { db } from "@/lib/db";
import { ok, parseQuery, route } from "@/lib/api";
import { requireCapability } from "@/lib/auth/current-user";
import { withMediaLocks } from "@/lib/verticals";
import { MEDIA_VARIANTS } from "@/lib/media/select";
import { canUseMediaLibrary } from "@/lib/permissions";
import { contains } from "@/lib/sql";

/**
 * The media library's list.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ⚠ THE ANSWER SHAPE IS `MediaListResponse` from components/studio/media/MediaGrid.tsx, and the query
 * string it reads is built by `buildMediaListPath` in the same file. Both the library and the picker
 * call it. The seeded first page in `app/studio/media/page.tsx` builds the identical shape from Prisma
 * directly, so a field added here has to be added there too or the first paint and every paint after
 * it will disagree.
 *
 * TWO FILTERS CANNOT BE DONE ANYWHERE BUT HERE, and that is why they exist as query parameters rather
 * than as something the grid works out:
 *
 *   • `alt` — "needs a description" is `altText IS NULL`, and "decorative" is `altText = ''`. They are
 *     SEPARATE QUERIES because they are separate facts: nobody has written one, versus somebody decided
 *     the picture is decorative and screen readers should skip it. Collapsing them into one number is
 *     what makes an accessibility backlog impossible to clear.
 *   • `unused` — "referenced by nothing" needs a check across every relation that can point at an
 *     asset. A browser holding one page of 48 rows cannot know whether the other four thousand use a
 *     file.
 *
 * ⚠ WHAT `unused` CANNOT SEE, and it is worth knowing before anybody deletes on the strength of it.
 * The check covers every RELATION (covers, galleries, profiles, page SEO images, craft photographs,
 * avatars, partner logos, collections). It cannot cover the two places an asset is referenced by a
 * value rather than by a foreign key: an id embedded in a rich-text document or in a `PageSection.data`
 * payload, and `Craft.modelObjectKey`, which stores a storage key rather than an asset id. So "not used
 * anywhere" means "no record points at it", not "no page mentions it". Deletion is a SOFT delete with a
 * recovery window, which is what makes that residual risk survivable.
 *
 * `altBacklog` IS DELIBERATELY UNFILTERED. It counts the whole library on every page of results,
 * because the banner it feeds is a backlog for the institution rather than a fact about the current
 * search — a count that shrank when somebody typed in the search box would be useless.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 48;

/**
 * Where the count for the `unused` filter stops.
 *
 * That filter is a dozen `NOT EXISTS` subqueries, and counting every matching row across a large
 * library is the one query on this screen that can genuinely be slow. Past the cap the answer carries
 * `totalIsLowerBound`, and `Pagination` renders "of at least N" — a capped count that says so is
 * honest; one that does not is a lie the reader cannot detect (contract §1.6).
 */
const UNUSED_COUNT_CAP = 500;

const MEDIA_KINDS = ["IMAGE", "VIDEO", "AUDIO", "DOCUMENT", "MODEL_3D", "PANORAMA"] as const;

/** The reserved word for "filed in no folder at all" — `buildQuery` drops empty strings, so `folder=` cannot be sent. */
const NO_FOLDER = "none";

/**
 * A bounded whole number from a query string, VALIDATED AS A STRING and converted at the call site.
 *
 * The house pattern, for the reason app/api/public/search/route.ts sets out: a string with a `.refine()`
 * gives a better message than coercion, which answers "?page=abc" with "Expected number, received nan"
 * — a sentence about JavaScript, shown to somebody who edited a URL.
 */
const boundedInt = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,6}$/, `${label} has to be a whole number.`)
    .refine((value) => {
      const parsed = Number.parseInt(value, 10);
      return parsed >= min && parsed <= max;
    }, `${label} has to be between ${min} and ${max}.`)
    .optional();

/** The paired conversion. Safe because `boundedInt` has already proved the shape and the range. */
function toInt(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const ListQuery = z.object({
  q: z.string().trim().max(200).optional(),
  kind: z.enum(MEDIA_KINDS).optional(),
  folder: z.string().trim().max(64).optional(),
  tag: z.string().trim().max(80).optional(),
  alt: z.enum(["missing", "decorative", "described"]).optional(),
  /** Sent as "1" by the toolbar; anything truthy counts. */
  unused: z.enum(["1", "true", "yes"]).optional(),
  sort: z.enum(["created", "name", "size"]).optional(),
  dir: z.enum(["asc", "desc"]).optional(),
  page: boundedInt("The page number", 1, 100000),
  pageSize: boundedInt("The page size", 1, MAX_PAGE_SIZE)
});

/** The query with its defaults settled, so nothing downstream repeats a `?? "created"`. */
interface MediaListFilters {
  q: string | undefined;
  kind: (typeof MEDIA_KINDS)[number] | undefined;
  folder: string | undefined;
  tag: string | undefined;
  alt: "missing" | "decorative" | "described" | undefined;
  unused: boolean;
  sort: "created" | "name" | "size";
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
}

function readFilters(request: Request): MediaListFilters {
  const raw = parseQuery(request, ListQuery);
  return {
    q: raw.q && raw.q.length > 0 ? raw.q : undefined,
    kind: raw.kind,
    folder: raw.folder,
    tag: raw.tag,
    alt: raw.alt,
    unused: raw.unused !== undefined,
    sort: raw.sort ?? "created",
    dir: raw.dir ?? "desc",
    page: toInt(raw.page, 1),
    pageSize: toInt(raw.pageSize, DEFAULT_PAGE_SIZE)
  };
}

/** One condition of the list's filter. Every one of them must hold. */
type AssetClause = (
  asset: ModelAccessor<Contract, "MediaAsset", "public">,
  tools: ModelCallbackTools<Contract, "MediaAsset", "public">
) => Condition<Contract>;

/** Every relation that can point at an asset. `none()` on all of them is "referenced by nothing". */
const UNREFERENCED: AssetClause = (asset) =>
  and(
    asset.userAvatars.none(),
    asset.pageSeoImages.none(),
    asset.personPhotos.none(),
    asset.projectCovers.none(),
    asset.projectGallery.none(),
    asset.postCovers.none(),
    asset.eventCovers.none(),
    asset.eventGallery.none(),
    asset.partnerLogos.none(),
    asset.craftImages.none(),
    asset.craftCovers.none(),
    asset.albumCovers.none(),
    asset.albumItems.none(),
    asset.researchAreaCovers.none(),
    asset.collections.none()
  );

/** The list's filter: the live library, narrowed by every condition the query asks for. */
function matchingAssets(query: MediaListFilters) {
  const clauses: AssetClause[] = [];

  const { kind, folder, tag, q } = query;

  if (kind) clauses.push((asset) => asset.kind.eq(kind));

  if (folder === NO_FOLDER) clauses.push((asset) => asset.folderId.isNull());
  else if (folder) clauses.push((asset) => asset.folderId.eq(folder));

  if (tag) clauses.push((asset, { fns }) => fns.raw`${tag} = ANY(${asset.tags})`.returns("pg/bool@1"));

  if (q && q.length > 0) {
    // The filename first, because that is what somebody who uploaded it remembers. The description and
    // caption are searched too — an editor looking for "the indigo dyeing photograph" typed the
    // description, not "IMG_0421.jpg".
    clauses.push((asset, { fns }) =>
      or(
        asset.fileName.ilike(contains(q)),
        asset.altText.ilike(contains(q)),
        asset.caption.ilike(contains(q)),
        asset.credit.ilike(contains(q)),
        fns.raw`${q} = ANY(${asset.tags})`.returns("pg/bool@1")
      )
    );
  }

  if (query.alt === "missing") {
    clauses.push((asset) => asset.altText.isNull());
  } else if (query.alt === "decorative") {
    clauses.push((asset) => asset.altText.eq(""));
  } else if (query.alt === "described") {
    // Spelled out as two conditions rather than one `not`. On a nullable column a single `<> ''`
    // comparison is NULL-unsafe, and which way it falls is a fact about the driver rather than about
    // the intent — so the intent is written down.
    clauses.push((asset) => and(asset.altText.isNotNull(), asset.altText.neq("")));
  }

  if (query.unused) clauses.push(UNREFERENCED);

  // The recycle bin is filtered out everywhere. A soft-deleted asset belongs to /studio/recycle-bin,
  // and a library that offered it would be offering a file that no longer appears on the site.
  return clauses.reduce((assets, clause) => assets.where(clause), db.orm.public.MediaAsset.where({ deletedAt: null }));
}

export const GET = route(async (request: Request) => {
  // A read, so no same-origin assertion — but the answer names unpublished work and files that are not
  // public, which is not public information. The capability is the same one the media screen calls.
  const viewer = await requireCapability(
    canUseMediaLibrary,
    "The media library needs media manager access, or a research area you contribute to. An administrator can raise yours."
  );

  const query = readFilters(request);
  const matching = matchingAssets(query);

  // The chosen column, then `id` ascending whatever the direction, so the order is total.
  const column = query.sort === "name" ? "fileName" : query.sort === "size" ? "byteSize" : "createdAt";
  const direction = query.dir;

  const items = await matching
    .orderBy([(asset) => asset[column][direction](), (asset) => asset.id.asc()])
    .offset((query.page - 1) * query.pageSize)
    .limit(query.pageSize)
    .include("variants", (variants) => variants.with(MEDIA_VARIANTS))
    .all();

  // The count. For the ordinary filters a plain `count` is cheap; for `unused` it is a dozen subqueries
  // over the whole table, so it is bounded and the bound is declared.
  let total: number;
  let totalIsLowerBound = false;
  if (query.unused) {
    const ids = await matching.select("id").limit(UNUSED_COUNT_CAP + 1).all();
    totalIsLowerBound = ids.length > UNUSED_COUNT_CAP;
    total = totalIsLowerBound ? UNUSED_COUNT_CAP : ids.length;
  } else {
    total = (await matching.aggregate((count) => ({ n: count.count() }))).n;
  }

  // Two counts, not one. See the header.
  const backlog = db.orm.public.MediaAsset.where({ deletedAt: null }).where((asset) =>
    asset.kind.in(["IMAGE", "PANORAMA"])
  );

  const [{ missing }, { decorative }] = await Promise.all([
    backlog.where({ altText: null }).aggregate((count) => ({ missing: count.count() })),
    backlog.where({ altText: "" }).aggregate((count) => ({ decorative: count.count() }))
  ]);

  return ok({
    items: await withMediaLocks(viewer, items),
    total,
    totalIsLowerBound,
    page: query.page,
    pageSize: query.pageSize,
    altBacklog: { missing, decorative }
  });
});
