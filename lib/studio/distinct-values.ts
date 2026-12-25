import { db } from "@/lib/db";

/**
 * The distinct values a studio filter offers — entity types in the audit log, enquiry forms, file and album
 * categories, publication years — as `GROUP BY … ORDER BY … LIMIT`.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ⚠ NOT A `distinct` READ, which is what these were under Prisma 7: its `findMany({ distinct })` did not
 * send `distinct` to the database. It read EVERY matching row, de-duplicated in memory and only then
 * applied `take`. For the audit log that was
 * `SELECT id, "entityType" FROM audit_logs ORDER BY "entityType"` with no LIMIT — every row the
 * installation has ever logged, on every open of the audit screen, growing for as long as the site runs.
 * `groupBy` is real SQL: the database returns one row per value and stops at the cap, and for the audit log
 * it can answer from the leading column of the `(entityType, entityId)` index.
 *
 * Same rows, same order, same cap as the `distinct` reads they replace: a NULL value is one group, sorted
 * where `ORDER BY` puts it, exactly as it was one distinct value before.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * Each returns the query unawaited, so it can sit inside the callers' `Promise.all([...])` batches.
 *
 * ⚠ `aggregate()` needs one selector, so each counts its groups and the count is dropped: the callers read
 * `{ <field> }[]`, which is what the `groupBy` with no aggregate gave them before.
 */

/** The audit log's entity types, alphabetically, at most `take`. */
export async function auditEntityTypeOptions(take: number): Promise<{ entityType: string }[]> {
  const groups = await db.orm.public.AuditLog.groupBy("entityType")
    .orderBy((group) => group.entityType.asc())
    .limit(take)
    .aggregate((rows) => ({ n: rows.count() }));
  return groups.map(({ entityType }) => ({ entityType }));
}

/** The forms enquiries in the inbox arrived through, alphabetically, at most `take`. */
export async function inquiryFormKeyOptions(take: number): Promise<{ formKey: string }[]> {
  const groups = await db.orm.public.ContactSubmission.where({ deletedAt: null })
    .groupBy("formKey")
    .orderBy((group) => group.formKey.asc())
    .limit(take)
    .aggregate((rows) => ({ n: rows.count() }));
  return groups.map(({ formKey }) => ({ formKey }));
}

/** Categories used by files outside the recycle bin, alphabetically, at most `take`. */
export async function fileCategoryOptions(take: number): Promise<{ category: string | null }[]> {
  const groups = await db.orm.public.FileAsset.where({ deletedAt: null })
    .where((file) => file.category.isNotNull())
    .groupBy("category")
    .orderBy((group) => group.category.asc())
    .limit(take)
    .aggregate((rows) => ({ n: rows.count() }));
  return groups.map(({ category }) => ({ category }));
}

/** Categories used by albums outside the recycle bin, alphabetically, at most `take`. */
export async function albumCategoryOptions(take: number): Promise<{ category: string | null }[]> {
  const groups = await db.orm.public.GalleryAlbum.where({ deletedAt: null })
    .where((album) => album.category.isNotNull())
    .groupBy("category")
    .orderBy((group) => group.category.asc())
    .limit(take)
    .aggregate((rows) => ({ n: rows.count() }));
  return groups.map(({ category }) => ({ category }));
}

/** The years publications outside the recycle bin carry, newest first, at most `take`. */
export async function publicationYearOptions(take: number): Promise<{ year: number }[]> {
  const groups = await db.orm.public.Publication.where({ deletedAt: null })
    .groupBy("year")
    .orderBy((group) => group.year.desc())
    .limit(take)
    .aggregate((rows) => ({ n: rows.count() }));
  return groups.map(({ year }) => ({ year }));
}
