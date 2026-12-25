import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { assertSameOrigin, notFound, ok, route } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import { canManageVerticalContributors } from "@/lib/permissions";
import { buildAuditContext } from "@/lib/studio/crud";
import { CONTRIBUTOR_ENTITY, listContributors } from "@/lib/verticals";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string; entryId: string }> };

export const DELETE = route(async (request: NextRequest, context: RouteContext) => {
  assertSameOrigin(request);
  const actor = await requireCapability(
    canManageVerticalContributors,
    "Removing people from a research area needs editor access or higher."
  );
  const { id, entryId } = await context.params;
  const area = await db.orm.public.ResearchArea.where({ id, deletedAt: null }).select("id", "title").first();
  if (!area) throw notFound("That research area");
  const audit = buildAuditContext(request, actor);

  const contributor = await db.orm.public.ResearchAreaContributor.where({ id: entryId, researchAreaId: area.id })
    .select("id", "researchAreaId", "userId", "addedAt")
    .include("user", (user) => user.select("name", "email"))
    .first();

  if (contributor) {
    // A refined to-one include is typed nullable; the account is always there (a required foreign key).
    const user = { name: contributor.user?.name ?? "", email: contributor.user?.email ?? "" };
    await db.transaction(async (tx) => {
      // Gone since it was read: the removal fails and rolls back rather than logging one that did not
      // happen, as Prisma 7's delete did on a missing row.
      if (!(await tx.orm.public.ResearchAreaContributor.where({ id: contributor.id }).deleteFirst())) {
        throw new Error(`The contributor ${contributor.id} was taken off the area while this removal was running.`);
      }
      await writeAudit(tx, audit, {
        action: "PERMISSION_CHANGE",
        entityType: CONTRIBUTOR_ENTITY,
        entityId: area.id,
        entityLabel: `${user.name} <${user.email}> on ${area.title}`,
        before: {
          id: contributor.id,
          researchAreaId: contributor.researchAreaId,
          userId: contributor.userId,
          email: user.email,
          addedAt: contributor.addedAt,
          state: "contributor"
        },
        after: null
      });
    });
    return ok({
      items: await listContributors(area.id),
      message: `${user.name} no longer contributes to ${area.title}.`
    });
  }

  const invite = await db.orm.public.ResearchAreaContributorInvite.where({ id: entryId, researchAreaId: area.id })
    .select("id", "researchAreaId", "email", "addedAt")
    .first();
  if (!invite) throw notFound("That contributor");

  await db.transaction(async (tx) => {
    // Gone since it was read: as above.
    if (!(await tx.orm.public.ResearchAreaContributorInvite.where({ id: invite.id }).deleteFirst())) {
      throw new Error(`The invitation ${invite.id} was removed while it was being withdrawn.`);
    }
    await writeAudit(tx, audit, {
      action: "PERMISSION_CHANGE",
      entityType: CONTRIBUTOR_ENTITY,
      entityId: area.id,
      entityLabel: `${invite.email} on ${area.title}`,
      before: { ...invite, state: "invited" },
      after: null
    });
  });
  return ok({
    items: await listContributors(area.id),
    message: `${invite.email} will not join ${area.title}.`
  });
});
