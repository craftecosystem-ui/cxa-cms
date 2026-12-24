import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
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
  const area = await prisma.researchArea.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, title: true }
  });
  if (!area) throw notFound("That research area");
  const audit = buildAuditContext(request, actor);

  const contributor = await prisma.researchAreaContributor.findFirst({
    where: { id: entryId, researchAreaId: area.id },
    select: { id: true, researchAreaId: true, userId: true, addedAt: true, user: { select: { name: true, email: true } } }
  });

  if (contributor) {
    await prisma.$transaction(async (tx) => {
      await tx.researchAreaContributor.delete({ where: { id: contributor.id } });
      await writeAudit(tx, audit, {
        action: "PERMISSION_CHANGE",
        entityType: CONTRIBUTOR_ENTITY,
        entityId: area.id,
        entityLabel: `${contributor.user.name} <${contributor.user.email}> on ${area.title}`,
        before: {
          id: contributor.id,
          researchAreaId: contributor.researchAreaId,
          userId: contributor.userId,
          email: contributor.user.email,
          addedAt: contributor.addedAt,
          state: "contributor"
        },
        after: null
      });
    });
    return ok({
      items: await listContributors(area.id),
      message: `${contributor.user.name} no longer contributes to ${area.title}.`
    });
  }

  const invite = await prisma.researchAreaContributorInvite.findFirst({
    where: { id: entryId, researchAreaId: area.id },
    select: { id: true, researchAreaId: true, email: true, addedAt: true }
  });
  if (!invite) throw notFound("That contributor");

  await prisma.$transaction(async (tx) => {
    await tx.researchAreaContributorInvite.delete({ where: { id: invite.id } });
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
