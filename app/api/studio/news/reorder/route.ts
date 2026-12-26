import { z } from "@/lib/zod";

import { assertSameOrigin, conflict, ok, route } from "@/lib/api";
import { mutateWithHistory } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { newsListOrder } from "@/lib/news/order";
import { canManageContent } from "@/lib/permissions";
import { buildAuditContext, fieldProblem, parseStudioJson } from "@/lib/studio/crud";
import { unique } from "@/lib/utils";

/**
 * The order of every news article: ONE request carrying the whole order, renumbered 0…n-1 by one
 * statement, exactly as app/api/studio/projects/reorder/route.ts does for projects. This static segment is
 * what keeps `POST /api/studio/news/reorder` from reaching `[id]/route.ts`.
 *
 * `updatedAt` is left alone. A drag rewrites every article's number, and stamping them all would make every
 * article read as changed just now in the studio's list, the feeds and the sitemap.
 */

export const dynamic = "force-dynamic";

/** The studio's order screen reads at most this many and turns dragging off above it. */
const MAX_IDS = 400;

const ENTITY_ID = "news";

const orderBody = z.object({
  ids: z
    .array(z.string().trim().min(1, "An empty reference to an article cannot be saved.").max(40))
    .min(1, "The new order arrived empty, so nothing has been changed.")
    .max(MAX_IDS, `At most ${MAX_IDS} articles can be re-ordered in one request.`)
});

function articles(count: number): string {
  return count === 1 ? "1 article" : `${count} articles`;
}

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);

  const user = await requireCapability(
    canManageContent,
    "Changing the order news appears in needs editor access or higher. An administrator can raise yours."
  );

  const body = await parseStudioJson(request, orderBody);

  const ids = unique(body.ids);
  if (ids.length !== body.ids.length) {
    throw fieldProblem(
      "ids",
      "The new order lists the same article more than once. Reload the page and try the move again — nothing has been moved."
    );
  }

  const stored = await db.orm.public.Post.where({ deletedAt: null })
    .with(newsListOrder)
    .select("id", "title", "sortOrder")
    .all();

  const here = new Set(stored.map((row) => row.id));
  if (ids.some((candidate) => !here.has(candidate))) {
    throw conflict(
      "One of the articles in that order is no longer here — it may have been moved to the recycle bin while your screen was open. Reload the page and try the move again. Nothing has been moved."
    );
  }

  if (ids.length !== stored.length) {
    const sent = new Set(ids);
    const missing = stored.filter((row) => !sent.has(row.id));
    const named = missing
      .slice(0, 3)
      .map((row) => `“${row.title}”`)
      .join(", ");
    throw conflict(
      `There ${stored.length === 1 ? "is" : "are"} ${articles(stored.length)} and ${articles(ids.length)} ${ids.length === 1 ? "was" : "were"} sent, so nothing has been moved. Missing: ${named}${missing.length > 3 ? ` and ${missing.length - 3} more` : ""}. Somebody has probably added or removed an article in another tab — reload the page and try again.`
    );
  }

  const currentIds = stored.map((row) => row.id);
  const alreadyInOrder =
    ids.every((candidate, index) => candidate === currentIds[index]) &&
    stored.every((row, index) => row.sortOrder === index);

  if (alreadyInOrder) {
    return ok({
      order: currentIds,
      moved: 0,
      changed: false,
      message: "That is already the order of news, so nothing has been changed."
    });
  }

  await mutateWithHistory<{ id: string }>(
    buildAuditContext(request, user),
    {
      action: "UPDATE",
      entityType: "News",
      entityLabel: "The order of news",
      before: {
        order: stored.map((row) => ({ id: row.id, title: row.title, sortOrder: row.sortOrder }))
      },
      revise: false
    },
    async (tx) => {
      const { affectedRows: renumbered } = await tx.execute(
        tx.raw.sql`
          UPDATE "posts" AS p
             SET "sortOrder" = (v."ordinal" - 1)::int
            FROM jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb) WITH ORDINALITY AS v("id", "ordinal")
           WHERE p."id" = v."id"
             AND p."deletedAt" IS NULL
        `
          .affectedCount()
          .build()
      );

      if (renumbered !== ids.length) {
        throw conflict(
          "One of these articles was changed by somebody else while the order was being saved. Reload the page and try the move again — nothing has been moved."
        );
      }

      return { id: ENTITY_ID, order: ids };
    }
  );

  return ok({
    order: ids,
    moved: ids.length,
    changed: true,
    message: "The order of news has been saved. The public site shows it straight away."
  });
});
