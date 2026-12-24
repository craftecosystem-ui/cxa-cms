import type { NextRequest } from "next/server";
import { z } from "@/lib/zod";
import { db } from "@/lib/db";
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
  const area = await db.orm.public.ResearchArea.where({ id, deletedAt: null }).select("id", "title").first();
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

  const account = await db.orm.public.User.where({ email })
    .select("id", "name", "email", "deletedAt", "erasedAt")
    .first();

  if (account && (account.deletedAt || account.erasedAt)) {
    throw badRequest(
      "The studio account at that address has been deleted. An administrator can bring it back before it is added here."
    );
  }

  if (account) {
    const existing = await db.orm.public.ResearchAreaContributor.where({ researchAreaId: area.id, userId: account.id })
      .select("id")
      .first();
    if (existing) throw conflict(`${account.name} already contributes to ${area.title}.`);

    await db.transaction(async (tx) => {
      const row = await tx.orm.public.ResearchAreaContributor.select("id", "researchAreaId", "userId", "addedAt").create({
        researchAreaId: area.id,
        userId: account.id,
        addedById: actor.id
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

  const pending = await db.orm.public.ResearchAreaContributorInvite.where({ researchAreaId: area.id, email })
    .select("id")
    .first();
  if (pending) throw conflict(`${email} is already waiting to join ${area.title}.`);

  await db.transaction(async (tx) => {
    const row = await tx.orm.public.ResearchAreaContributorInvite.select("id", "researchAreaId", "email", "addedAt").create({
      researchAreaId: area.id,
      email,
      addedById: actor.id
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
