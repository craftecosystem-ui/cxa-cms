import { param } from "@prisma/orm-postgres/runtime";

import { queryParts } from "@/lib/database";

/**
 * The pieces of Prisma 7's query language that Prisma 8 leaves to the caller, written once.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * SUBSTRING MATCHES ESCAPE THEIR WILDCARDS. Prisma 7's `contains`, `startsWith` and `endsWith` escaped
 * `%`, `_` and `\` in what the reader typed; Prisma 8's `like()` and `ilike()` take a pattern as written.
 * A search for "100%" or "file_name" through a bare `ilike(`%${q}%`)` would match far more than it says,
 * so every substring match goes through `contains()`, `startsWith()` or `endsWith()` here.
 *
 * LISTS IN RAW SQL TRAVEL AS ONE JSON PARAMETER. Prisma 8's raw tag binds strings, numbers, booleans and
 * bytes; a list has no codec of its own. `textList()` sends the list as a single JSON text parameter and
 * unpacks it in SQL, so `${textList(ids)}` stands where Prisma 7 wrote `${ids}` or `Prisma.join(ids)`:
 *
 *   db.raw.sql`… WHERE id = ANY(${textList(ids)})`
 *   db.raw.sql`… WHERE ${tag} = ANY(tags)`             (one value against a list column: no helper)
 *   db.raw.sql`… WHERE tags && ${textList(wanted)}`    (`hasSome`)
 *   db.raw.sql`… WHERE tags @> ${textList(wanted)}`    (`hasEvery`)
 *
 * A POINT IN TIME IS A PARAMETER WITH A CODEC. The raw tag refuses a bare `Date`; `timestamp(d)` binds it
 * the way the contract binds this schema's DateTime columns (`timestamp(3)`, no zone, UTC by convention).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const LIKE_SPECIALS = /[\\%_]/g;

/** `text` with LIKE's wildcards and its escape character escaped, matching only itself. */
export function likeLiteral(text: string): string {
  return text.replace(LIKE_SPECIALS, (special) => `\\${special}`);
}

/** The pattern that matches any value containing `text` — Prisma 7's `contains`. */
export function contains(text: string): string {
  return `%${likeLiteral(text)}%`;
}

/** The pattern that matches any value starting with `text` — Prisma 7's `startsWith`. */
export function startsWith(text: string): string {
  return `${likeLiteral(text)}%`;
}

/** The pattern that matches any value ending with `text` — Prisma 7's `endsWith`. */
export function endsWith(text: string): string {
  return `%${likeLiteral(text)}`;
}

/** A `text[]` for raw SQL, from one JSON parameter. */
export function textList(values: readonly string[]) {
  return queryParts.raw.sql`ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(values)}::jsonb))`.returns("pg/text@1");
}

/** A point in time for raw SQL, bound as this schema's DateTime columns are. */
export function timestamp(value: Date) {
  return param(value, { codecId: "pg/timestamp-date@1" });
}
