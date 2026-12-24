import type { NextRequest } from "next/server";
import { z } from "@/lib/zod";
import { prisma } from "@/lib/db";
import { assertSameOrigin, badRequest, conflict, notFound, ok, route } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import { canManageVerticalContributors } from "@/lib/permissions";
import { buildAuditContext, parseStudioJson } from "@/lib/studio/crud";
import { CONTRIBUTOR_ENTITY, listContributors, normaliseEmail } from "@/lib/verticals";

export const dynamic = "force-dynamic";

const REFUSAL = "Adding people to a research area needs editor access or higher.";

const AddBody = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Type the email address they sign in with.")
    .max(320, "That address is too long.")
    .email("That is not an email address. Check it and try again.")
});

type RouteContext = { params: Promise<{ id: string }> };

async function loadArea(id: string) {
  const area = await prisma.researchArea.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, title: true }
  });
  if (!area) throw notFound("That research area");
  return area;
}

export const GET = route(async (_request: NextRequest, context: RouteContext) => {
  await requireCapability(canManageVerticalContributors, REFUSAL);
  const { id } = await context.params;
  const area = await loadArea(id);
  return ok({ items: await listContributors(area.id) }, { headers: { "cache-control": "private, no-store" } });
});

export const POST = route(async (request: NextRequest, context: RouteContext) => {
  assertSameOrigin(request);
  const actor = await requireCapability(canManageVerticalContributors, REFUSAL);
  const { id } = await context.params;
  const area = await loadArea(id);
  const body = await parseStudioJson(request, AddBody);
  const email = normaliseEmail(body.email);
  const audit = buildAuditContext(request, actor);

  const account = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, deletedAt: true, erasedAt: true }
  });

  if (account && (account.deletedAt || account.erasedAt)) {
    throw badRequest(
      "The studio account at that address has been deleted. An administrator can bring it back before it is added here."
    );
  }

  if (account) {
    const existing = await prisma.researchAreaContributor.findUnique({
      where: { researchAreaId_userId: { researchAreaId: area.id, userId: account.id } },
      select: { id: true }
    });
    if (existing) throw conflict(`${account.name} already contributes to ${area.title}.`);

    await prisma.$transaction(async (tx) => {
      const row = await tx.researchAreaContributor.create({
        data: { researchAreaId: area.id, userId: account.id, addedById: actor.id },
        select: { id: true, researchAreaId: true, userId: true, addedAt: true }
      });
      await writeAudit(tx, audit, {
        action: "PERMISSION_CHANGE",
        entityType: CONTRIBUTOR_ENTITY,
        entityId: area.id,
        entityLabel: `${account.name} <${account.email}> on ${area.title}`,
        before: null,
        after: { ...row, email: account.email, state: "contributor" }
      });
    });

    return ok(
      {
        kind: "contributor",
        items: await listContributors(area.id),
        message: `${account.name} can now draft and edit ${area.title}'s projects, publications, news and events. An editor still publishes them.`
      },
      { status: 201 }
    );
  }

  const pending = await prisma.researchAreaContributorInvite.findUnique({
    where: { researchAreaId_email: { researchAreaId: area.id, email } },
    select: { id: true }
  });
  if (pending) throw conflict(`${email} is already waiting to join ${area.title}.`);

  await prisma.$transaction(async (tx) => {
    const row = await tx.researchAreaContributorInvite.create({
      data: { researchAreaId: area.id, email, addedById: actor.id },
      select: { id: true, researchAreaId: true, email: true, addedAt: true }
    });
    await writeAudit(tx, audit, {
      action: "PERMISSION_CHANGE",
      entityType: CONTRIBUTOR_ENTITY,
      entityId: area.id,
      entityLabel: `${email} on ${area.title}`,
      before: null,
      after: { ...row, state: "invited" }
    });
  });

  return ok(
    {
      kind: "invite",
      items: await listContributors(area.id),
      message: `${email} has no studio account yet. They join ${area.title} the moment their account is made. Signing in still needs a place on the studio access list.`
    },
    { status: 201 }
  );
});
