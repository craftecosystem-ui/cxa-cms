import { z } from "@/lib/zod";
import { all, or, type Condition, type Orderable } from "@prisma/orm-postgres/orm-client";

import { badRequest, ok, parseQuery, route } from "@/lib/api";
import { requireCapability } from "@/lib/auth/current-user";
import { livePublishable } from "@/lib/content-live";
import { db } from "@/lib/db";
import type { MediaKind } from "@/lib/enums";
import { MEDIA_IMAGE, MEDIA_IMAGE_COLUMNS, MEDIA_VARIANTS } from "@/lib/media/select";
import type { Page } from "@/lib/models";
import {
  canAuthor,
  canDraftContent,
  canManageResearch,
  verticalScope,
  type PermissionSubject,
  type VerticalScope
} from "@/lib/permissions";
import { searchUrlFor } from "@/lib/search/index";
import { contains } from "@/lib/sql";
import { textSearch } from "@/lib/studio/crud";
import { formatBytes, truncateWords, unique } from "@/lib/utils";
import { verticalFilter } from "@/lib/verticals";
import type { Contract } from "@/prisma/contract.d";
import type {
  LookupItem,
  LookupKind,
  LookupResponse
} from "@/components/studio/fields/EntityPicker";

/**
 * `/api/studio/lookup` — the read side of every relation control in the studio.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHAT DEPENDS ON THIS FILE. `components/studio/fields/EntityPicker.tsx` is the control that answers
 * "which records?" for the people in a project, the speakers at an event, the authors of a
 * publication, the related articles under a news item, the albums in a gallery block and the single
 * photograph behind a hero. `components/studio/fields/LinkField.tsx` uses it to suggest pages and to
 * warn about a link that goes nowhere. Between them that is every hand-picked list in the CMS, so
 * this one handler being absent means not one relation can be set anywhere.
 *
 * THE TYPES COME FROM THE CLIENT, ON PURPOSE. `LookupItem`, `LookupResponse` and `LookupKind` are
 * imported from EntityPicker rather than restated here, so the two halves of the contract cannot
 * drift into two different ideas of what a row looks like. EntityPicker is a `"use client"` module,
 * which is safe for a TYPE-ONLY import — the import is erased at compile time and nothing from that
 * module reaches this file at runtime. Its runtime exports (`LOOKUP_KINDS`, `LOOKUP_NOUNS`) are
 * deliberately NOT imported: on the server a client module is replaced by a reference stub, so
 * reading a value out of one would fail at request time. The 13 kinds are therefore listed once here,
 * as the keys of `LOOKUPS`, and `satisfies Record<LookupKind, Lookup>` makes a missing or misspelled
 * kind a compile error rather than a picker that 422s.
 *
 * THREE QUESTIONS, ALL `GET`. A read needs no same-origin assertion (lib/api.ts):
 *
 *   ?type=person&q=anita&limit=20    search by name
 *   ?type=person&limit=200           the same question with nothing to search for — BROWSE, which is
 *                                    the one form capped by MAX_BROWSE_LIMIT rather than by the fifty
 *   ?type=person&ids=a,b,c           resolve chosen ids to their titles
 *   ?type=page&path=%2Fabout         is anything published at this address?
 *
 * FIVE RULES THE CLIENT DEPENDS ON, each of which is a bug if it is broken:
 *
 *  1. **`total` is the count BEFORE the limit.** The picker prints "showing the first 20 of 312" from
 *     it. Answering `items.length` would make that notice permanently say nothing was left out —
 *     a list that quietly stops is indistinguishable from a place with no records (contract §1.6).
 *
 *  2. **Drafts are included and every row carries its REAL status.** A draft that is chosen produces
 *     a block that renders nothing to the public, which is the most confusing possible outcome of a
 *     curation choice, so the picker shows a status chip and counts unpublished picks in a sentence.
 *     It can only do that if the answer tells the truth about them.
 *
 *  3. **Soft-deleted rows are excluded.** A record thrown away since it was chosen must FAIL to
 *     resolve, so the picker can show that row as missing and offer to take it out. Filtering it in
 *     would leave the list looking complete while the page rendered one item short.
 *
 *  4. **The ids form answers in the order the ids were given.** An `in` comes back in whatever order
 *     the query is sorted by, not argument order, so an unsorted answer silently rearranges an editor's manual
 *     ordering — the single most confusing possible bug in a curation control. (The client SORTS the
 *     ids to build its cache key and keeps the true order itself, so answering in the requested
 *     sequence is correct as well as deterministic.)
 *
 *  5. **`title` is never empty, `subtitle` is never `undefined`, `status` is `null` where the record
 *     has none, `path` is `""` where there is no public address.** The picker renders all four
 *     without guarding them, because the shape promises they are there.
 *
 * WHY THIS IS A TABLE AND NOT A 13-BRANCH SWITCH. Thirteen near-identical queries hide an
 * omission: one of them forgets the soft-delete filter, or the status column, or a fallback title,
 * and nothing says so. As one table of descriptors, a missing kind is a compile error and a missing
 * field is visible by reading down a column.
 *
 * THE PERMISSION FLOOR IS `canAuthor`, AND IT IS A FLOOR RATHER THAN A CEILING. A picker lives inside
 * editors, so anybody who may draft anything must be able to use one — requiring editor here would
 * make the people field unusable for the author whose article it is. It is NOT public, though: the
 * answer includes the titles of unpublished work, which is not public information, so an anonymous
 * request is a 401.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

// ─────────────────────────────────────────────────────────────────────────────
// Caps
// ─────────────────────────────────────────────────────────────────────────────

/** How many search results one panel shows when it does not ask. Matches EntityPicker's own default. */
const DEFAULT_LIMIT = 20;

/**
 * The most rows a SEARCH will return, whatever was asked for.
 *
 * Nobody reads past fifty rows in a picker, and an unbounded page size from a client is a denial of
 * service with a database bill attached. The cap is applied silently rather than refused because
 * `total` reports the truth alongside it, so the screen prints "showing the first 50 of 312" and the
 * reader can see exactly what was left out (contract §1.6).
 */
const MAX_SEARCH_LIMIT = 50;

/**
 * The most rows a BROWSE will return — a request that carries no `q` at all.
 *
 * ⚠ A SEPARATE AND HIGHER NUMBER FROM `MAX_SEARCH_LIMIT`, BECAUSE THE REASON FOR THE FIFTY DOES NOT
 * REACH THIS FORM. Fifty is where a SEARCH stops being read: somebody typing a name wants one row and
 * will type another letter long before they scroll past fifty near-misses. A tick list is the opposite
 * job — EntityPicker's `browse` panel exists so that an editor can work down a whole roster ticking as
 * they go — and a tick list that stops at fifty is indistinguishable from a studio that holds fifty
 * records (contract §1.6).
 *
 * It is a different shape of query as well, which is what makes the higher number affordable. An empty
 * term produces no search condition at all (`textSearch` matches every row), so this is a bounded ordered
 * read with a `limit` on `RECENT_FIRST` — not the `contains` scan across several columns that a text
 * search is, and that scan is the thing the fifty was protecting the database from in the first place.
 *
 * `total` is still counted before either cap (rule 1), so whichever one applied, the panel can still
 * print how much was left out.
 */
const MAX_BROWSE_LIMIT = 200;

/**
 * The most ids one request may ask to resolve.
 *
 * Exceeding it is REFUSED rather than truncated, which is the opposite of the search cap and for a
 * concrete reason: an id that comes back unresolved is displayed as "deleted, take it out", so
 * quietly dropping the tail of the list would invite an editor to tidy away twenty perfectly good
 * picks. A refusal is shown by the picker as a sentence saying nothing has been lost.
 *
 * ⚠ IT WAS 100, AND IT MOVED TO 200 BECAUSE A CHOSEN LIST MAY NOW HOLD 200 — the leadership list and
 * the showcase blocks, whose `ids` cap in lib/sections/schema.ts is this same number. THE TWO MUST MOVE
 * TOGETHER, IN BOTH DIRECTIONS. A stored list longer than this cap fails nowhere a reader can see it:
 * the tail simply never resolves, and the picker draws every id past the cap as "deleted, take it out"
 * — precisely the invitation to throw away good picks that the refusal above was written to prevent.
 * Letting the schema run ahead of this number makes the endpoint the trap rather than the guard.
 *
 * THE QUERY STRING HAS THE ROOM FOR IT. A cuid is 25 characters and its separating comma makes 26, so
 * 200 of them is about 5.2 KB — comfortably inside the 16 KB request line that Node and Vercel both
 * allow — and `MAX_IDS_CHARS` below is the schema-level guard that keeps it there, rather than a sum in
 * a comment that nobody re-does the next time this cap moves.
 */
const MAX_IDS = 200;

/**
 * A cuid is 25 characters; 40 each is generous and stops a pasted document becoming a query string.
 *
 * At a `MAX_IDS` of 200 that is an 8 KB ceiling on the `ids` parameter alone — half the request line.
 * The headroom is what keeps the COUNT refinement below the thing that refuses an over-long list, with
 * a sentence about how many items were sent that an editor can act on, rather than a web server
 * dropping the request on its length and answering something nobody can read.
 */
const MAX_IDS_CHARS = MAX_IDS * 40;

/** Subtitles are one truncated line on screen, so there is nothing to gain from sending more. */
const MAX_SUBTITLE_CHARS = 140;

// ─────────────────────────────────────────────────────────────────────────────
// The query
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A bounded whole number from a query string, VALIDATED AS A STRING and converted at the call site.
 *
 * The house pattern, for the reason app/api/studio/media/route.ts sets out: a string with a `.refine()`
 * produces a better message than coercion, which answers `?limit=abc` with "Expected number, received
 * nan" — a sentence about JavaScript, shown to somebody who edited a URL.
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

/** The chosen ids, de-duplicated, in the order they were sent. Order is the whole point — see rule 4. */
function readIdList(raw: string): string[] {
  return unique(
    raw
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part.length > 0)
  );
}

const LookupQuery = z.object({
  /**
   * Validated as a plain string and checked against `LOOKUPS` below, rather than as a `z.enum`.
   * The table is the only list of kinds in this file, and deriving the enum from it would need a cast
   * that could disagree with it. The refusal names what was asked for, so a mistyped `type` in a
   * client is obvious from the response alone.
   */
  type: z.string().trim().min(1, "Say which kind of record to look for.").max(40),
  q: z.string().trim().max(160, "That search is too long. Try fewer words.").optional(),
  ids: z
    .string()
    .trim()
    .max(MAX_IDS_CHARS, "That list of chosen items is longer than this can look up at once.")
    .refine(
      (value) => readIdList(value).length <= MAX_IDS,
      `Only ${MAX_IDS} chosen items can be looked up at once. Take some out of this list, or split it between two blocks.`
    )
    .optional(),
  path: z.string().trim().max(512, "That address is too long to look up.").optional(),
  /**
   * The ceiling is the LARGER of the two caps that legitimately reach it: `MAX_IDS`, because the
   * resolve form sends `limit=<ids.length>`, and `MAX_BROWSE_LIMIT`, because a browse panel asks for a
   * whole roster. Pinning it to either one alone means that the day the other is raised, a picker asks
   * for a number this schema refuses and a panel that was working answers 400 for a reason nothing on
   * screen can explain. The two are equal today; the `Math.max` is what keeps that a coincidence
   * instead of a dependency.
   */
  limit: boundedInt("The number of results", 1, Math.max(MAX_IDS, MAX_BROWSE_LIMIT))
});

// ─────────────────────────────────────────────────────────────────────────────
// Shared pieces of a row
// ─────────────────────────────────────────────────────────────────────────────

/*
 * A search is `textSearch` (lib/studio/crud.ts): a case-insensitive "contains" across the named columns,
 * and NO condition at all for an empty term. Not "match nothing", which would report that the studio
 * contains no records the moment a search box is cleared; and not `ILIKE '%%'`, which matches every row
 * through a scan that no index can serve.
 */

/** `id IN (…)` for the resolve form; no id filter at all for a search. */
function idIn(ids: readonly string[] | null) {
  return (row: { readonly id: { in(values: string[]): Condition<Contract> } }) =>
    ids === null ? all() : row.id.in([...ids]);
}

type RecentRow = { readonly updatedAt: Orderable; readonly id: Orderable };

/**
 * Most recently changed first, with `id` as a tiebreaker.
 *
 * The tiebreaker is not decoration: two rows saved in the same millisecond have no defined order, so
 * without it the "most recent twenty" can differ between two identical requests and read as data
 * changing under the reader.
 */
const RECENT_FIRST = [(row: RecentRow) => row.updatedAt.desc(), (row: RecentRow) => row.id.desc()] as const;

/** The first candidate with any text in it. `title` is never empty (LookupItem), so the id is last. */
function firstText(...candidates: Array<string | null | undefined>): string {
  for (const candidate of candidates) {
    const text = candidate?.trim() ?? "";
    if (text.length > 0) return text;
  }
  return "";
}

/**
 * A subtitle from the parts that exist, or `""`.
 *
 * `""` and never `undefined`: the picker renders `item.subtitle.length > 0` without guarding it.
 * Truncated because it is drawn as one clipped line — sending a 2000-character summary fifty times
 * over would be fifty times the bytes for text nobody can read.
 */
function line(...parts: Array<string | null | undefined>): string {
  const joined = parts
    .map((part) => part?.trim() ?? "")
    .filter((part) => part.length > 0)
    .join(" · ");
  return truncateWords(joined, MAX_SUBTITLE_CHARS);
}

/**
 * A record that is switched off is a record that will not appear, and nothing else on the row says so.
 *
 * `Person.isVisible` and `Partner.isVisible` hide a row from every public listing regardless of its
 * publication state, so a published-but-hidden person chosen for a people block is the same
 * disappointment as a draft one. The picker's status chip cannot express it, so it is said in words in
 * the second line instead.
 */
function hiddenNote(isVisible: boolean): string | null {
  return isVisible ? null : "Hidden from the site";
}

/** Why a chosen file may not be downloadable. At most one phrase, worst first. */
function fileAccessNote(
  file: { isPublic: boolean; expiresAt: Date | null },
  now: Date
): string | null {
  if (file.expiresAt && file.expiresAt.getTime() <= now.getTime()) return "The download has expired";
  if (!file.isPublic) return "Not public yet";
  return null;
}

/**
 * A day, in UTC.
 *
 * The Centre's timezone is a SETTING (prisma/contract.prisma, `CoeEvent`) and the site renders event
 * times through it. This is only a caption telling one event apart from another, so it is formatted
 * against UTC rather than reading a setting on every lookup — the authoritative time is on the
 * event's own screen, and a subtitle is not a source of truth.
 */
const DAY_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC"
});

/** `width` and `height` are null for audio and for anything that failed to probe. */
function dimensions(row: { width: number | null; height: number | null }): string | null {
  if (row.width === null || row.height === null) return null;
  return `${row.width} × ${row.height}`;
}

/**
 * The six media kinds in the words the media library uses.
 *
 * `satisfies Record<MediaKind, string>` rather than an annotation, so adding a kind to the schema's
 * enum without adding it here is a compile error rather than a blank subtitle. The same list lives in
 * `MEDIA_KIND_LABELS` in components/studio/media/MediaGrid.tsx; it is duplicated rather than imported
 * because that module is a client component and its runtime exports cannot be read from a route.
 */
const MEDIA_KIND_WORDS = {
  IMAGE: "Image",
  VIDEO: "Video",
  AUDIO: "Audio recording",
  DOCUMENT: "Document",
  MODEL_3D: "3D model",
  PANORAMA: "Panorama"
} satisfies Record<MediaKind, string>;

/*
 * Everything `MediaImage` needs to choose a size, and nothing else, is `MEDIA_IMAGE` (lib/media/select.ts).
 * The variants come with it because the picker draws a 56px thumbnail: without them `mediaSrc` falls back
 * to the ORIGINAL, and a 4000px original in a 56px box is several megabytes per row.
 */

// ─────────────────────────────────────────────────────────────────────────────
// The per-kind table
// ─────────────────────────────────────────────────────────────────────────────

/**
 * What one reader's lookups are confined to, in `verticalScope`'s shape: the research areas a contributor
 * works in. `null` is no narrowing at all. Only the kinds a contributor is confined in read it — projects
 * and publications by their area, research areas by their own id.
 */
type Narrowing = VerticalScope | null;

interface LookupSource<Rows> {
  /**
   * Everything that narrows the query: the soft-delete exclusion, the search term, the explicit id list
   * when one was asked for, and what this reader may see.
   *
   * ONE builder for both questions on purpose. Two — a query for searching and another for
   * resolving — is how the soft-delete filter comes to be present in one and missing from the other,
   * which would resurrect binned records in the chosen list while hiding them from the search.
   */
  rows: (term: string, ids: readonly string[] | null, narrow: Narrowing) => Rows;
  /** How many rows match, before `take`. This is what `total` is (rule 1). */
  count: (rows: Rows) => Promise<number>;
  /** One page of rows, already in the client's shape. Most recently changed first. */
  list: (rows: Rows, take: number) => Promise<LookupItem[]>;
}

interface Lookup {
  search: (term: string, take: number, narrow: Narrowing) => Promise<LookupResponse>;
  resolve: (ids: readonly string[], narrow: Narrowing) => Promise<LookupItem[]>;
}

/**
 * Turn one descriptor into the two questions, so neither is written thirteen times.
 *
 * The generic is erased here — the same trick `defineSource` uses in lib/search/index.ts — which is
 * what lets thirteen differently-typed collections live in one object without a cast.
 */
function defineLookup<Rows>(source: LookupSource<Rows>): Lookup {
  return {
    search: async (term, take, narrow) => {
      const rows = source.rows(term, null, narrow);
      // The count runs against the SAME rows as the list, so `total` cannot describe a different
      // question from the one the list answered.
      const [items, total] = await Promise.all([source.list(rows, take), source.count(rows)]);
      return { items, total };
    },
    resolve: async (ids, narrow) => {
      if (ids.length === 0) return [];
      // The window is the number of ids, and `?limit=` is deliberately ignored here. The client sends
      // `limit=<ids.length>` on this form, and honouring a smaller number would hand back fewer rows
      // than were asked about — every id left out is then drawn as "deleted, take it out", which
      // invites an editor to tidy away picks that are perfectly fine.
      const found = await source.list(source.rows("", ids, narrow), ids.length);
      const byId = new Map(found.map((item) => [item.id, item]));

      // RULE 4. Walking the requested ids rather than the rows is what preserves the editor's
      // arrangement; an id with no row is left out entirely, which is how the picker knows to show it
      // as deleted.
      const ordered: LookupItem[] = [];
      for (const id of ids) {
        const item = byId.get(id);
        if (item !== undefined) ordered.push(item);
      }
      return ordered;
    }
  };
}

/** The columns a page lookup needs. Named because the `path` question shares them with the table. */
const PAGE_COLUMNS = db.orm.public.Page.fragment((page) => page.select("id", "title", "navLabel", "slug", "status"));

type PageRow = Pick<Page, "id" | "title" | "navLabel" | "slug" | "status">;

/**
 * One page as the client sees it.
 *
 * The address is repeated in the subtitle because that is the field an editor recognises a page by —
 * two pages called "Overview" are told apart by `/research/overview` and nothing else. No thumbnail:
 * a page's only picture is its social-sharing image, which is not a picture OF the page and would
 * read as one.
 */
function pageItem(row: PageRow): LookupItem {
  const path = searchUrlFor("page", row.slug);
  return {
    id: row.id,
    title: firstText(row.title, row.navLabel, row.slug, row.id),
    subtitle: row.slug.length === 0 ? "The site's front page" : path,
    status: row.status,
    path,
    media: null
  };
}

/**
 * Every table a picker can search, and how to describe a row of it.
 *
 * `satisfies Record<LookupKind, Lookup>` is doing real work: `LookupKind` comes from EntityPicker, so
 * a kind the picker offers and this table has forgotten will not compile, and a kind here that the
 * picker does not offer will not either.
 */
const LOOKUPS = {
  person: defineLookup({
    rows: (term, ids) =>
      db.orm.public.Person.where({ deletedAt: null })
        .where(idIn(ids))
        .where(textSearch(term, ["name", "designation"])),
    count: async (people) => (await people.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (people, take) => {
      const rows = await people
        .orderBy(RECENT_FIRST)
        .limit(take)
        .select("id", "name", "designation", "department", "isVisible", "status", "slug")
        .include("photo", (photo) => photo.with(MEDIA_IMAGE))
        .all();
      return rows.map((row) => ({
        id: row.id,
        title: firstText(row.name, row.id),
        subtitle: line(row.designation, row.department, hiddenNote(row.isVisible)),
        status: row.status,
        path: searchUrlFor("person", row.slug),
        media: row.photo
      }));
    }
  }),

  project: defineLookup({
    rows: (term, ids, narrow) =>
      db.orm.public.Project.where({ deletedAt: null })
        .where(idIn(ids))
        .where(textSearch(term, ["title", "tagline"]))
        .with((projects) => narrow !== null && projects.where(verticalFilter(narrow))),
    count: async (projects) => (await projects.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (projects, take) => {
      const rows = await projects
        .orderBy(RECENT_FIRST)
        .limit(take)
        .select("id", "title", "tagline", "summary", "status", "slug")
        .include("cover", (cover) => cover.with(MEDIA_IMAGE))
        .all();
      return rows.map((row) => ({
        id: row.id,
        title: firstText(row.title, row.id),
        subtitle: line(row.tagline ?? row.summary),
        status: row.status,
        path: searchUrlFor("project", row.slug),
        media: row.cover
      }));
    }
  }),

  publication: defineLookup({
    rows: (term, ids, narrow) =>
      db.orm.public.Publication.where({ deletedAt: null })
        .where(idIn(ids))
        .where(textSearch(term, ["title", "authorLine", "venue"]))
        .with((publications) => narrow !== null && publications.where(verticalFilter(narrow))),
    count: async (publications) => (await publications.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (publications, take) => {
      const rows = await publications
        .orderBy(RECENT_FIRST)
        .limit(take)
        .select("id", "title", "venue", "publisher", "year", "status", "slug")
        .all();
      // Where and when, which is what tells two papers with similar titles apart. Publications carry
      // no cover image in the schema, so there is nothing to show beside them.
      return rows.map((row) => ({
        id: row.id,
        title: firstText(row.title, row.id),
        subtitle: line(row.venue ?? row.publisher, String(row.year)),
        status: row.status,
        path: searchUrlFor("publication", row.slug),
        media: null
      }));
    }
  }),

  news: defineLookup({
    rows: (term, ids) =>
      db.orm.public.Post.where({ deletedAt: null })
        .where(idIn(ids))
        .where(textSearch(term, ["title", "subtitle"])),
    count: async (posts) => (await posts.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (posts, take) => {
      const rows = await posts
        .orderBy(RECENT_FIRST)
        .limit(take)
        .select("id", "title", "subtitle", "excerpt", "status", "slug")
        .include("cover", (cover) => cover.with(MEDIA_IMAGE))
        .all();
      return rows.map((row) => ({
        id: row.id,
        title: firstText(row.title, row.id),
        subtitle: line(row.subtitle ?? row.excerpt),
        status: row.status,
        path: searchUrlFor("post", row.slug),
        media: row.cover
      }));
    }
  }),

  event: defineLookup({
    rows: (term, ids) =>
      db.orm.public.CoeEvent.where({ deletedAt: null })
        .where(idIn(ids))
        .where(textSearch(term, ["title", "subtitle", "venue"])),
    count: async (events) => (await events.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (events, take) => {
      const rows = await events
        .orderBy(RECENT_FIRST)
        .limit(take)
        .select("id", "title", "startsAt", "venue", "status", "slug")
        .include("cover", (cover) => cover.with(MEDIA_IMAGE))
        .all();
      // The date first: an annual seminar has the same title every year and the year is the only
      // thing that distinguishes the right one.
      return rows.map((row) => ({
        id: row.id,
        title: firstText(row.title, row.id),
        subtitle: line(DAY_FORMAT.format(row.startsAt), row.venue),
        status: row.status,
        path: searchUrlFor("event", row.slug),
        media: row.cover
      }));
    }
  }),

  craft: defineLookup({
    rows: (term, ids) =>
      db.orm.public.Craft.where({ deletedAt: null })
        .where(idIn(ids))
        .where(textSearch(term, ["name", "localName"])),
    count: async (crafts) => (await crafts.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (crafts, take) => {
      const rows = await crafts
        .orderBy(RECENT_FIRST)
        .limit(take)
        .select("id", "name", "localName", "status", "slug")
        .include("cover", (cover) => cover.with(MEDIA_IMAGE))
        .include("region", (region) => region.select("name"))
        .all();
      // The local name is searched and shown as written, in its own script: somebody who knows the
      // craft by that name has to be able to find it by typing it.
      return rows.map((row) => ({
        id: row.id,
        title: firstText(row.name, row.id),
        subtitle: line(row.localName, row.region?.name),
        status: row.status,
        path: searchUrlFor("craft", row.slug),
        media: row.cover
      }));
    }
  }),

  album: defineLookup({
    rows: (term, ids) =>
      db.orm.public.GalleryAlbum.where({ deletedAt: null })
        .where(idIn(ids))
        .where(textSearch(term, ["title", "location"])),
    count: async (albums) => (await albums.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (albums, take) => {
      const rows = await albums
        .orderBy(RECENT_FIRST)
        .limit(take)
        .select("id", "title", "category", "location", "status", "slug")
        .include("cover", (cover) => cover.with(MEDIA_IMAGE))
        .all();
      return rows.map((row) => ({
        id: row.id,
        title: firstText(row.title, row.id),
        subtitle: line(row.category, row.location),
        status: row.status,
        path: searchUrlFor("album", row.slug),
        media: row.cover
      }));
    }
  }),

  /**
   * A single picture inside an album — `GalleryItem`, not `MediaAsset`.
   *
   * Three things are unlike every other kind here, and all three follow from the same fact: the
   * picture has no life of its own.
   *
   *   • It has no `deletedAt` and no `status`. Its ALBUM has both, so the soft-delete filter and the
   *     status chip reach through the relation. A picture in a draft album will not appear on the
   *     public site, and the picker has to be able to say so.
   *   • Its public address is the album's page, because there is no page for one photograph.
   *   • Its caption is optional, so the title falls back to the file name — an editor recognises
   *     "convocation-2026-032.jpg" and recognises nothing at all in a cuid.
   */
  galleryImage: defineLookup({
    rows: (term, ids) =>
      db.orm.public.GalleryItem.where((item) => item.album.some({ deletedAt: null }))
        .where(idIn(ids))
        .with(
          (items) =>
            term.length > 0 &&
            items.where((item) =>
              or(
                item.caption.ilike(contains(term)),
                item.asset.some((asset) => asset.fileName.ilike(contains(term))),
                item.album.some((album) => album.title.ilike(contains(term)))
              )
            )
        ),
    count: async (items) => (await items.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (items, take) => {
      const rows = await items
        // `GalleryItem` has no timestamps of its own, so "most recent" is its album's, and `position`
        // keeps one album's pictures in the order an editor arranged them.
        .orderBy([(item) => item.album.updatedAt.desc(), (item) => item.position.asc(), (item) => item.id.desc()])
        .limit(take)
        .select("id", "caption")
        .include("album", (album) => album.select("title", "slug", "status"))
        .include("asset", (asset) =>
          asset
            .select("fileName", ...MEDIA_IMAGE_COLUMNS)
            .include("variants", (variants) => variants.with(MEDIA_VARIANTS))
        )
        .all();
      // A to-one include is typed as possibly null. Both are required relations (non-null foreign keys),
      // so no such row exists; one is dropped rather than asserted.
      return rows.flatMap(({ album, asset, ...row }) =>
        album && asset
          ? [
              {
                id: row.id,
                title: firstText(row.caption, asset.fileName, row.id),
                subtitle: line(album.title),
                status: album.status,
                path: searchUrlFor("album", album.slug),
                media: asset
              }
            ]
          : []
      );
    }
  }),

  research: defineLookup({
    rows: (term, ids, narrow) =>
      db.orm.public.ResearchArea.where({ deletedAt: null })
        .where(idIn(ids))
        .where(textSearch(term, ["title", "summary"]))
        .with(
          (areas) =>
            narrow !== null && !narrow.all && areas.where((area) => area.id.in([...narrow.areaIds]))
        ),
    count: async (areas) => (await areas.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (areas, take) => {
      const rows = await areas
        .orderBy(RECENT_FIRST)
        .limit(take)
        .select("id", "title", "summary", "status", "slug")
        .include("cover", (cover) => cover.with(MEDIA_IMAGE))
        .all();
      return rows.map((row) => ({
        id: row.id,
        title: firstText(row.title, row.id),
        subtitle: line(row.summary),
        status: row.status,
        path: searchUrlFor("research-area", row.slug),
        media: row.cover
      }));
    }
  }),

  /**
   * Partners have no publication state and no public page of their own.
   *
   * `status` is therefore `null` — the picker draws no chip rather than an invented one — and `path`
   * is `""`, because a partner appears inside other pages and has no address to link to. Whether a
   * partner is hidden IS said, in the second line, since that is the one thing that would otherwise
   * make a chosen partner silently fail to appear.
   */
  partner: defineLookup({
    rows: (term, ids) =>
      db.orm.public.Partner.where({ deletedAt: null })
        .where(idIn(ids))
        .where(textSearch(term, ["name", "category"])),
    count: async (partners) => (await partners.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (partners, take) => {
      const rows = await partners
        .orderBy(RECENT_FIRST)
        .limit(take)
        .select("id", "name", "category", "isVisible")
        .include("logo", (logo) => logo.with(MEDIA_IMAGE))
        .all();
      return rows.map((row) => ({
        id: row.id,
        title: firstText(row.name, row.id),
        subtitle: line(row.category, hiddenNote(row.isVisible)),
        status: null,
        path: "",
        media: row.logo
      }));
    }
  }),

  /**
   * Files carry no `ContentStatus`, so `status` is `null`; what decides whether anybody can download
   * one is `isPublic` and `expiresAt`, and both are said in words instead.
   *
   * The size comes from the LATEST version — a file is versioned (prisma/contract.prisma), and the
   * figure an editor is looking at should be the one that would be downloaded today.
   */
  file: defineLookup({
    rows: (term, ids) =>
      db.orm.public.FileAsset.where({ deletedAt: null })
        .where(idIn(ids))
        .where(textSearch(term, ["title", "description"])),
    count: async (files) => (await files.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (files, take) => {
      const now = new Date();
      const rows = await files
        .orderBy(RECENT_FIRST)
        .limit(take)
        .select("id", "title", "category", "isPublic", "expiresAt", "slug")
        .include("versions", (versions) =>
          versions
            .orderBy((version) => version.version.desc())
            .limit(1)
            .select("fileName", "byteSize")
        )
        .all();
      return rows.map((row) => {
        // A file with no version row has been created but never uploaded to. That is a real state in
        // the studio, so the size and the file name are both simply absent rather than assumed.
        const latest = row.versions[0];
        return {
          id: row.id,
          title: firstText(row.title, latest?.fileName, row.id),
          subtitle: line(
            row.category,
            latest ? formatBytes(latest.byteSize) : null,
            fileAccessNote(row, now)
          ),
          status: null,
          path: searchUrlFor("file", row.slug),
          media: null
        };
      });
    }
  }),

  /**
   * A picture or video in the media library. Here the row IS the asset, so it is its own thumbnail.
   *
   * The title is the FILE NAME rather than the alt text: the library lists file names, so that is
   * what an editor is looking for. The alt text and caption are still searched, because "the one with
   * the loom in it" is how somebody remembers a photograph they described months ago.
   */
  media: defineLookup({
    rows: (term, ids) =>
      db.orm.public.MediaAsset.where({ deletedAt: null })
        .where(idIn(ids))
        .where(textSearch(term, ["fileName", "altText", "caption"])),
    count: async (assets) => (await assets.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (assets, take) => {
      const rows = await assets
        .orderBy(RECENT_FIRST)
        .limit(take)
        .select("id", "fileName", "kind", "byteSize", ...MEDIA_IMAGE_COLUMNS)
        .include("variants", (variants) => variants.with(MEDIA_VARIANTS))
        .all();
      return rows.map((row) => ({
        id: row.id,
        title: firstText(row.fileName, row.id),
        subtitle: line(MEDIA_KIND_WORDS[row.kind], dimensions(row), formatBytes(row.byteSize)),
        // A picture is not published or unpublished; it appears wherever it has been placed.
        status: null,
        // The library is inside the studio, so there is no public address to offer.
        path: "",
        media: row
      }));
    }
  }),

  page: defineLookup({
    rows: (term, ids) =>
      db.orm.public.Page.where({ deletedAt: null })
        .where(idIn(ids))
        // The slug is searched as well as the title, because an editor looking for a link very often
        // remembers the address rather than the heading.
        .where(textSearch(term, ["title", "navLabel", "slug"])),
    count: async (pages) => (await pages.aggregate((rows) => ({ n: rows.count() }))).n,
    list: async (pages, take) => {
      const rows = await pages.orderBy(RECENT_FIRST).limit(take).with(PAGE_COLUMNS).all();
      return rows.map(pageItem);
    }
  })
} satisfies Record<LookupKind, Lookup>;

function isLookupKind(value: string): value is LookupKind {
  return Object.prototype.hasOwnProperty.call(LOOKUPS, value);
}

// ─────────────────────────────────────────────────────────────────────────────
// "Is anything published at this address?"
// ─────────────────────────────────────────────────────────────────────────────

/**
 * `Page.slug` is a full path WITHOUT a leading slash, and `""` is the homepage (prisma/contract.prisma).
 * The client sends what an editor typed into a link box, so both slashes come off here.
 */
function slugFromPath(path: string): string {
  return path.replace(/^\/+/, "").replace(/\/+$/, "");
}

/**
 * The third question, and the only one that filters by publication state.
 *
 * ⚠ IT ANSWERS "PUBLISHED", NOT "EXISTS", and that is deliberate. `LinkField` renders the answer as
 * "Goes to About the Centre on this site" in green, or as a warning that anyone following the link
 * will see a page not found. A draft page reported as a match would produce the green sentence for an
 * address that 404s for every reader — a confident wrong answer, which that file's own header calls
 * worse than an honest "not checked". So a page that is not live reads as nothing there, and the
 * warning it produces is true today: the link does not work yet.
 *
 * `livePublishable()` and not `status: "PUBLISHED"`: `Page` carries `publishAt`/`unpublishAt`,
 * publication is resolved at READ time (lib/content-live.ts), and a page whose embargo has lapsed is
 * already gone from the site whatever its status column still says.
 *
 * It always answers 200 with a possibly-empty list, never a 404. The client tells "no page there"
 * from "the check has not finished" by the presence of a body, so a 404 would be read as a broken
 * endpoint and the warning would never appear.
 */
async function publishedPageAt(path: string): Promise<LookupResponse> {
  const row = await db.orm.public.Page.where(livePublishable())
    .where({ slug: slugFromPath(path) })
    .with(PAGE_COLUMNS)
    .first();
  return row ? { items: [pageItem(row)], total: 1 } : { items: [], total: 0 };
}

// ─────────────────────────────────────────────────────────────────────────────
// GET
// ─────────────────────────────────────────────────────────────────────────────

/**
 * `private, no-store` on every answer.
 *
 * The body contains the titles of unpublished work, so no shared cache and no browser history entry
 * may keep a copy of it for the next person at this computer. The client already asks for `no-store`
 * (lib/client/fetcher.ts); this is the half the server owes, and it is the half a proxy obeys.
 */
function answer(payload: LookupResponse) {
  return ok(payload, { headers: { "cache-control": "private, no-store" } });
}

/**
 * An author and above see every record. A contributor's projects and publications are their research
 * areas' (`verticalScope`; none at all reads as no narrowing, as it always has), and a contributor who
 * cannot manage research sees only the areas they contribute to.
 */
function lookupNarrowing(user: PermissionSubject, type: LookupKind): Narrowing {
  if (canAuthor(user)) return null;
  if (type === "project" || type === "publication") return verticalScope(user, type);
  if (type === "research" && !canManageResearch(user)) {
    return { all: false, areaIds: [...(user.verticalAreaIds ?? [])] };
  }
  return null;
}

export const GET = route(async (request: Request) => {
  // No `assertSameOrigin`: this is a read, and it changes nothing (contract §9).
  const user = await requireCapability(
    canDraftContent,
    "Choosing which records to show needs author access or higher, or a research area you contribute to."
  );

  const query = parseQuery(request, LookupQuery);

  if (!isLookupKind(query.type)) {
    throw badRequest(`There is no kind of record called “${query.type}” to look up.`);
  }
  const lookup = LOOKUPS[query.type];
  const narrow = lookupNarrowing(user, query.type);

  // ── The address question ──────────────────────────────────────────────────
  // Tested on PRESENCE, not on emptiness: `""` is the homepage's own address, and `buildQuery` in
  // lib/client/fetcher.ts drops an empty value, so a request for the homepage arrives with no `path`
  // at all and is correctly read as a search instead.
  if (query.path !== undefined) {
    if (query.type !== "page") {
      throw badRequest(
        "Only pages can be looked up by their address. Everything else is found by name."
      );
    }
    return answer(await publishedPageAt(query.path));
  }

  // ── The chosen-ids question ───────────────────────────────────────────────
  if (query.ids !== undefined) {
    const ids = readIdList(query.ids);
    const items = await lookup.resolve(ids, narrow);
    // `total` is what was FOUND, which is at most what was asked for: the resolve form takes exactly
    // the ids it was given, so there is nothing beyond the answer for a truncation notice to report.
    return answer({ items, total: items.length });
  }

  // ── The search ────────────────────────────────────────────────────────────
  // An empty search is "the most recently changed", NOT the whole table: the picker opens with the
  // box empty and has to show something useful without reading every row in the database.
  const term = query.q ?? "";

  // WHICH CAP APPLIES IS DECIDED BY THE TERM, NEVER BY A FLAG THE CLIENT SENDS. A browse simply IS the
  // request with nothing to search for, so there is no second parameter for a caller to set wrongly and
  // no way at all to ask for two hundred rows of a `contains` scan. `DEFAULT_LIMIT` is untouched in
  // both branches: a panel that wants the whole roster has to ask for it by name, and one that asks for
  // nothing still gets the twenty it has always been given.
  const ceiling = term.length === 0 ? MAX_BROWSE_LIMIT : MAX_SEARCH_LIMIT;
  const take = Math.min(toInt(query.limit, DEFAULT_LIMIT), ceiling);
  return answer(await lookup.search(term, take, narrow));
});
