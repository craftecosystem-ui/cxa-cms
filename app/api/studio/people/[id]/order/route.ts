import { z } from "@/lib/zod";

import { assertSameOrigin, conflict, notFound, ok, route } from "@/lib/api";
import { mutateWithHistory } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { personProjectOrder, personPublicationOrder } from "@/lib/people/profile-order";
import { canManageContent } from "@/lib/permissions";
import { buildAuditContext, fieldProblem, parseStudioJson } from "@/lib/studio/crud";
import { unique } from "@/lib/utils";

/**
 * The order of one person's projects or publications on their profile: ONE request carrying the whole list,
 * renumbered 0…n-1 by one statement, as the people and project boards save theirs
 * (app/api/studio/projects/reorder/route.ts). It touches only this person's link rows, so it changes no
 * other profile, no team, no author line and not the Projects or Publications page.
 */

export const dynamic = "force-dynamic";

const MAX_IDS = 400;

const orderBody = z.object({
  list: z.enum(["projects", "publications"]),
  ids: z
    .array(z.string().trim().min(1, "An empty reference cannot be saved.").max(40))
    .min(1, "The new order arrived empty, so nothing has been changed.")
    .max(MAX_IDS, `At most ${MAX_IDS} rows can be re-ordered in one request.`)
});

const LIST_NAME = { projects: "projects", publications: "publications" } as const;

export const POST = route(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(request);

  const user = await requireCapability(
    canManageContent,
    "Changing the order on a profile needs editor access or higher. An administrator can raise yours."
  );

  const { id: personId } = await params;
  const { list, ids } = await parseStudioJson(request, orderBody);
  const name = LIST_NAME[list];

  if (unique(ids).length !== ids.length) {
    throw fieldProblem("ids", "The new order lists the same row more than once. Reload the page and try the move again — nothing has been moved.");
  }

  const person = await db.orm.public.Person.where({ id: personId, deletedAt: null }).select("id", "name").first();
  if (!person) throw notFound("That profile is no longer here. It may have been moved to the recycle bin.");

  const stored =
    list === "projects"
      ? await db.orm.public.Project.where({ deletedAt: null })
          .where((project) => project.members.some({ personId }))
          .with(personProjectOrder(personId))
          .select("id", "title")
          .all()
      : await db.orm.public.Publication.where({ deletedAt: null })
          .where((publication) => publication.authors.some({ personId }))
          .with(personPublicationOrder(personId))
          .select("id", "title")
          .all();

  const sent = new Set(ids);
  if (ids.length !== stored.length || stored.some((row) => !sent.has(row.id))) {
    throw conflict(
      `The ${name} on this profile changed while your screen was open, so nothing has been moved. Reload the page and try the move again.`
    );
  }

  await mutateWithHistory<{ id: string }>(
    buildAuditContext(request, user),
    {
      action: "UPDATE",
      entityType: "Person",
      entityLabel: `${person.name}: the order of ${name}`,
      before: { order: stored.map((row) => ({ id: row.id, title: row.title })) },
      revise: false
    },
    async (tx) => {
      const order = JSON.stringify(ids);
      const statement =
        list === "projects"
          ? tx.raw.sql`
              UPDATE "project_members" AS l
                 SET "personOrder" = (v."ordinal" - 1)::int
                FROM jsonb_array_elements_text(${order}::jsonb) WITH ORDINALITY AS v("id", "ordinal")
               WHERE l."projectId" = v."id"
                 AND l."personId" = ${personId}
            `
          : tx.raw.sql`
              UPDATE "publication_authors" AS l
                 SET "personOrder" = (v."ordinal" - 1)::int
                FROM jsonb_array_elements_text(${order}::jsonb) WITH ORDINALITY AS v("id", "ordinal")
               WHERE l."publicationId" = v."id"
                 AND l."personId" = ${personId}
            `;
      const { affectedRows } = await tx.execute(statement.affectedCount().build());
      if (affectedRows !== ids.length) {
        throw conflict("Somebody else changed this profile while the order was being saved. Reload the page and try again — nothing has been moved.");
      }
      return { id: personId, order: ids };
    }
  );

  return ok({ order: ids, message: `The order of ${name} on this profile has been saved.` });
});
