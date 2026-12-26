import { z } from "@/lib/zod";

import { assertSameOrigin, conflict, ok, route } from "@/lib/api";
import { mutateWithHistory } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { canManageContent } from "@/lib/permissions";
import { projectListOrder } from "@/lib/projects/order";
import { buildAuditContext, fieldProblem, parseStudioJson } from "@/lib/studio/crud";
import { unique } from "@/lib/utils";

/**
 * The order of every project: ONE request carrying the whole order, renumbered 0…n-1 by one statement.
 * The reasons are the people board's (app/api/studio/people/reorder/route.ts), and so is the trap: this
 * static segment is what keeps `POST /api/studio/projects/reorder` from reaching `[id]/route.ts`.
 *
 * `updatedAt` is left alone. A drag rewrites every project's number, and stamping them all would make every
 * project read as changed just now in the studio's list and in the sitemap.
 */

export const dynamic = "force-dynamic";

/** The studio's order screen reads at most this many and turns dragging off above it. */
const MAX_IDS = 400;

const ENTITY_ID = "projects";

const orderBody = z.object({
  ids: z
    .array(z.string().trim().min(1, "An empty reference to a project cannot be saved.").max(40))
    .min(1, "The new order arrived empty, so nothing has been changed.")
    .max(MAX_IDS, `At most ${MAX_IDS} projects can be re-ordered in one request.`)
});

function projects(count: number): string {
  return count === 1 ? "1 project" : `${count} projects`;
}

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);

  const user = await requireCapability(
    canManageContent,
    "Changing the order projects appear in needs editor access or higher. An administrator can raise yours."
  );

  const body = await parseStudioJson(request, orderBody);

  const ids = unique(body.ids);
  if (ids.length !== body.ids.length) {
    throw fieldProblem(
      "ids",
      "The new order lists the same project more than once. Reload the page and try the move again — nothing has been moved."
    );
  }

  const stored = await db.orm.public.Project.where({ deletedAt: null })
    .with(projectListOrder)
    .select("id", "title", "sortOrder")
    .all();

  const here = new Set(stored.map((row) => row.id));
  if (ids.some((candidate) => !here.has(candidate))) {
    throw conflict(
      "One of the projects in that order is no longer here — it may have been moved to the recycle bin while your screen was open. Reload the page and try the move again. Nothing has been moved."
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
      `There ${stored.length === 1 ? "is" : "are"} ${projects(stored.length)} and ${projects(ids.length)} ${ids.length === 1 ? "was" : "were"} sent, so nothing has been moved. Missing: ${named}${missing.length > 3 ? ` and ${missing.length - 3} more` : ""}. Somebody has probably added or removed a project in another tab — reload the page and try again.`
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
      message: "That is already the order of projects, so nothing has been changed."
    });
  }

  await mutateWithHistory<{ id: string }>(
    buildAuditContext(request, user),
    {
      action: "UPDATE",
      entityType: "Projects",
      entityLabel: "The order of projects",
      before: {
        order: stored.map((row) => ({ id: row.id, title: row.title, sortOrder: row.sortOrder }))
      },
      revise: false
    },
    async (tx) => {
      const { affectedRows: renumbered } = await tx.execute(
        tx.raw.sql`
          UPDATE "projects" AS p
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
          "One of these projects was changed by somebody else while the order was being saved. Reload the page and try the move again — nothing has been moved."
        );
      }

      return { id: ENTITY_ID, order: ids };
    }
  );

  return ok({
    order: ids,
    moved: ids.length,
    changed: true,
    message: "The order of projects has been saved. The public site shows it straight away."
  });
});
