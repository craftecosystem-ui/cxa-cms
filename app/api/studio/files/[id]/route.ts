import type { NextRequest } from "next/server";
import { z } from "@/lib/zod";
import type { CollectionRowOf } from "@prisma/orm-postgres/orm-client";
import { db } from "@/lib/db";
import {
  assertSameOrigin,
  clientIp,
  forbidden,
  notFound,
  ok,
  parseJson,
  route,
  userAgent
} from "@/lib/api";
import { mutateWithHistory, type AuditContext } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import { assertOwnFileChange, withFileLocks } from "@/lib/verticals";
import { canUseMediaLibrary, FILE_VISIBILITY_REASON, canSetFileVisibility } from "@/lib/permissions";
import { indexDocument, removeDocument, searchDocFromFile } from "@/lib/search/index";

/**
 * One file-store entry: read it, change its details, or move it to the recycle bin.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * `GET` AND `PATCH` BOTH ANSWER `StudioFileDetail` (app/studio/files/FileManager.tsx) — the entry plus
 * every version, newest first.
 *
 * ⚠ THE SLUG IS NEVER CHANGED HERE, AND THAT IS DELIBERATE. It is the public download address, so it is
 * the string a citation, a reading list or a printed report records. Renaming the title renames the
 * label; it does not move the file. There is no redirect table for downloads, so a slug change would
 * break every existing link with nothing to catch it.
 *
 * `isPublic` AND `expiresAt` ARE RECORDED HERE AND ENFORCED SOMEWHERE ELSE — at
 * `app/api/public/files/[slug]/route.ts`, which answers 404 for a private file (never 403, which would
 * confirm that an embargoed file exists) and 410 with the date for an expired one. Nothing in this
 * handler is an access control, and nothing here may be mistaken for one.
 *
 * BOTH FLAGS ALSO MOVE THE SEARCH INDEX, in the same transaction as the write. `searchDocFromFile`
 * computes `isPublished` through `fileIsPublished` — public, not deleted, and not past its expiry — so the
 * title of an embargoed dataset never appears in a search result, which would itself be a disclosure.
 *
 * ⚠ AN EXPIRY THAT LAPSES IS NOT A WRITE, so nothing here can catch it. A file that was public and is now
 * past its `expiresAt` correctly refuses at the download route, but its index row was computed when it was
 * still current and no request touches this handler when the clock passes the date. That gap is closed by
 * `resyncPublishedFlags()` in lib/search/index.ts, which the publish cron calls on every pass and which
 * recomputes the flag for files from the SAME predicate this route writes with. The index is therefore
 * correct at every write and correct again within one cron interval of an embargo lapsing. Removing files
 * from that sweep would leave a withdrawn dataset findable by name indefinitely.
 *
 * `DELETE` IS A SOFT DELETE. The row gets `deletedAt`, the index row is dropped, and the BYTES SURVIVE
 * every version until the purge cron passes the recovery window. Nothing here touches storage.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

const VERSION_COLUMNS = [
  "id",
  "version",
  "fileName",
  "mimeType",
  "byteSize",
  "checksum",
  "notes",
  "createdAt",
  /**
   * The PDF rendition, so the studio can say whether this document will be SHOWN on a page or only
   * offered as a download — and, when the last attempt failed, why.
   *
   * ⚠ THE KEY ITSELF IS NOT SENT, only whether there is one. It is an internal storage address; the
   * public route that serves the preview looks it up server-side, and a studio screen has no use for
   * it. `previewByteSize` is sent because it is what the frame actually fetches.
   */
  "previewByteSize",
  "previewAttemptedAt",
  "previewFailedReason"
] as const;

/** The entry, who added it, and every version, newest first. */
const DETAIL = db.orm.public.FileAsset.fragment((file) =>
  file
    .select(
      "id",
      "title",
      "slug",
      "description",
      "category",
      "isPublic",
      "expiresAt",
      "downloadCount",
      "createdAt",
      "updatedAt",
      "deletedAt"
    )
    .include("uploader", (uploader) => uploader.select("id", "name"))
    .include("versions", (versions) =>
      versions.select(...VERSION_COLUMNS).orderBy((version) => version.version.desc())
    )
);

/**
 * The row in the shape it has always had, `_count.versions` included.
 *
 * ⚠ IT IS STORED, NOT ONLY SENT: the `before` of a change and the row a change returns are the audit
 * entry's two snapshots and the revision's data, so they keep the shape every earlier entry has. Every
 * version is read, so their number is the length of the list.
 */
function asDetail(row: CollectionRowOf<ReturnType<typeof DETAIL>>) {
  return { ...row, _count: { versions: row.versions.length } };
}

type FileDetail = ReturnType<typeof asDetail>;

/**
 * The row an update inside the write returned. None is the race Prisma 7's `update` threw on, and it
 * still throws, so the index write and the audit entry roll back with it and the answer is the same 500.
 */
function written<T>(row: T | null): T {
  if (row === null) throw new Error("The file disappeared while it was being changed.");
  return row;
}

function toDetail(row: FileDetail) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    category: row.category,
    isPublic: row.isPublic,
    expiresAt: row.expiresAt,
    downloadCount: row.downloadCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    latestVersion: row.versions[0] ?? null,
    versionCount: row._count.versions,
    uploader: row.uploader,
    versions: row.versions
  };
}

function auditContext(request: NextRequest, actor: { id: string; email: string }): AuditContext {
  return { actor, ipAddress: clientIp(request), userAgent: userAgent(request) };
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// GET
// ─────────────────────────────────────────────────────────────────────────────────────────────────

export const GET = route(async (request: NextRequest, context: { params: Promise<{ id: string }> }) => {
  const viewer = await requireCapability(
    canUseMediaLibrary,
    "The file store needs media manager access, or a research area you contribute to. An administrator can raise yours."
  );

  const { id } = await context.params;

  const file = await db.orm.public.FileAsset.where({ id, deletedAt: null }).with(DETAIL).first();
  if (!file) throw notFound("That file");

  const [detail] = await withFileLocks(viewer, [toDetail(asDetail(file))]);
  return ok(detail);
});

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// PATCH
// ─────────────────────────────────────────────────────────────────────────────────────────────────

const PatchBody = z.object({
  title: z
    .string()
    .trim()
    .min(1, "A file needs a title. It is what people see in the list of downloads.")
    .max(200, "Keep the title to 200 characters or fewer.")
    .optional(),
  /** `""` from an emptied box and `null` mean the same thing and both clear the column. */
  description: z.string().trim().max(2000).nullable().optional(),
  category: z.string().trim().max(80).nullable().optional(),
  isPublic: z.boolean().optional(),
  /**
   * An ISO instant, or `null` for "no expiry".
   *
   * ⚠ `null`, never `""`. A nullable `DateTime` column cannot take an empty string, and a date parsed
   * from one is Invalid Date — which Prisma refuses with a message about a value the reader never typed.
   * The panel already sends `null` for an empty box; this schema is what makes that the only spelling
   * that gets through.
   */
  expiresAt: z.coerce.date().nullable().optional()
});

export const PATCH = route(async (request: NextRequest, context: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(request);

  const user = await requireCapability(
    canUseMediaLibrary,
    "Changing a file needs media manager access, or a research area you contribute to. An administrator can raise yours."
  );

  const { id } = await context.params;
  await assertOwnFileChange(user, id);
  const body = await parseJson(request, PatchBody);

  const read = await db.orm.public.FileAsset.where({ id, deletedAt: null }).with(DETAIL).first();
  if (!read) throw notFound("That file");
  const before = asDetail(read);
  const visibilityChanged =
    (body.isPublic !== undefined && body.isPublic !== before.isPublic) ||
    ("expiresAt" in body && (body.expiresAt?.getTime() ?? null) !== (before.expiresAt?.getTime() ?? null));
  if (visibilityChanged && !canSetFileVisibility(user)) throw forbidden(FILE_VISIBILITY_REASON);

  // Built from what was SENT. `in` rather than `!== undefined`, because an explicit `null` is a real
  // value for three of these fields and `undefined` is what an absent key looks like after Zod.
  const data: {
    title?: string;
    description?: string | null;
    category?: string | null;
    isPublic?: boolean;
    expiresAt?: Date | null;
  } = {};
  if (body.title !== undefined) data.title = body.title;
  if ("description" in body) data.description = body.description?.trim() || null;
  if ("category" in body) data.category = body.category?.trim() || null;
  if (body.isPublic !== undefined) data.isPublic = body.isPublic;
  if ("expiresAt" in body) data.expiresAt = body.expiresAt ?? null;

  if (Object.keys(data).length === 0) return ok(toDetail(before));

  const updated = await mutateWithHistory<FileDetail>(
    auditContext(request, { id: user.id, email: user.email }),
    {
      action: "UPDATE",
      entityType: "FileAsset",
      entityLabel: body.title ?? before.title,
      before,
      // Named so the revision list reads as a history rather than as a column of "Updated".
      summary:
        body.isPublic === undefined
          ? "Details edited"
          : body.isPublic
            ? "Made available to the public"
            : "Taken off the public site"
    },
    async (tx) => {
      const row = asDetail(written(await tx.orm.public.FileAsset.with(DETAIL).where({ id }).updateFirst(data)));
      // The index carries `isPublic` AND the expiry — see the header.
      await indexDocument(tx, searchDocFromFile(row));
      return row;
    }
  );

  return ok(toDetail(updated));
});

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// DELETE — soft, always
// ─────────────────────────────────────────────────────────────────────────────────────────────────

export const DELETE = route(async (request: NextRequest, context: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(request);

  const user = await requireCapability(
    canUseMediaLibrary,
    "Removing a file needs media manager access, or a research area you contribute to. An administrator can raise yours."
  );

  const { id } = await context.params;
  await assertOwnFileChange(user, id);

  const read = await db.orm.public.FileAsset.where({ id, deletedAt: null })
    .select("id", "title", "slug", "downloadCount", "isPublic")
    .include("versions", (versions) => versions.count())
    .include("projects", (projects) => projects.count())
    .first();
  if (!read) throw notFound("That file");
  const { versions, projects, ...counted } = read;
  const file = { ...counted, _count: { versions, projects } };

  await mutateWithHistory<{ id: string }>(
    auditContext(request, { id: user.id, email: user.email }),
    {
      action: "DELETE",
      entityType: "FileAsset",
      entityLabel: file.title,
      before: { title: file.title, slug: file.slug, downloadCount: file.downloadCount },
      revise: false
    },
    async (tx) => {
      const row = written(
        await tx.orm.public.FileAsset.where({ id }).select("id").updateFirst({ deletedAt: new Date() })
      );
      // Out of search immediately. The bytes stay, but the entry must stop being findable the moment it
      // stops being downloadable, or a result leads to a 404.
      await removeDocument(tx, "file", id);
      return row;
    }
  );

  return ok({
    deleted: true,
    id: file.id,
    title: file.title,
    /**
     * The consequences, counted. A file cited in print has links that stop working the instant this is
     * done, and an administrator deciding whether to proceed needs the number rather than a warning in
     * the abstract.
     */
    versionsKept: file._count.versions,
    projectReferences: file._count.projects,
    message:
      `${file.title} is in the recycle bin and can no longer be downloaded. ` +
      (file.downloadCount > 0
        ? `It had been downloaded ${file.downloadCount} ${
            file.downloadCount === 1 ? "time" : "times"
          }, so any address pointing at it — including one in print — stops working now. `
        : "") +
      (file._count.projects > 0
        ? `${file._count.projects === 1 ? "1 project lists it" : `${file._count.projects} projects list it`} ` +
          "as a download and will now show one fewer. "
        : "") +
      `All ${file._count.versions === 1 ? "1 stored version is" : `${file._count.versions} stored versions are`} ` +
      "kept until the recycle bin is emptied, so it can be restored."
  });
});
