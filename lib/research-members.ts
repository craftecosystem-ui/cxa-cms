import "server-only";

import { z } from "@/lib/zod";
import { badRequest } from "@/lib/api";
import { writeAudit, type AuditContext, type TxClient } from "@/lib/audit";
import { db } from "@/lib/db";

export const AREA_MEMBER_ENTITY = "ResearchAreaMember";
export const MAX_AREA_MEMBERS = 60;

export const areaMembersField = z
  .array(
    z.object({
      personId: z.string().trim().min(1).max(64),
      role: z.string().trim().max(160).nullable().optional()
    })
  )
  .max(MAX_AREA_MEMBERS, `A research area can show up to ${MAX_AREA_MEMBERS} people.`)
  .optional();

export type AreaMemberInput = NonNullable<z.infer<typeof areaMembersField>>;

function normalised(members: AreaMemberInput): { personId: string; role: string | null }[] {
  const seen = new Set<string>();
  const rows: { personId: string; role: string | null }[] = [];
  for (const member of members) {
    if (seen.has(member.personId)) continue;
    seen.add(member.personId);
    rows.push({ personId: member.personId, role: member.role?.trim() || null });
  }
  return rows;
}

export async function assertAreaMembersExist(members: AreaMemberInput | undefined): Promise<void> {
  if (!members || members.length === 0) return;
  const ids = [...new Set(members.map((member) => member.personId))];
  const found = await db.orm.public.Person.where((person) => person.id.in(ids)).select("id", "name", "deletedAt").all();
  const missing = ids.filter((id) => !found.some((row) => row.id === id));
  if (missing.length > 0) {
    throw badRequest("One of the people chosen no longer exists. Remove them from the list and save again.");
  }
  const binned = found.find((row) => row.deletedAt !== null);
  if (binned) {
    throw badRequest(`${binned.name} is in the recycle bin. Restore their profile, or take them off the list.`);
  }
}

export async function replaceAreaMembers(
  tx: TxClient,
  context: AuditContext,
  area: { id: string; title: string },
  members: AreaMemberInput
): Promise<boolean> {
  const next = normalised(members);
  const before = await tx.orm.public.ResearchAreaMember.where({ researchAreaId: area.id })
    .orderBy((member) => member.position.asc())
    .select("personId", "role")
    .all();
  const unchanged =
    before.length === next.length &&
    before.every((row, index) => row.personId === next[index]?.personId && row.role === next[index]?.role);
  if (unchanged) return false;

  await tx.orm.public.ResearchAreaMember.where({ researchAreaId: area.id }).deleteAndCount();
  if (next.length > 0) {
    await tx.orm.public.ResearchAreaMember.createAndCount(
      next.map((member, position) => ({ researchAreaId: area.id, ...member, position }))
    );
  }
  await writeAudit(tx, context, {
    action: "UPDATE",
    entityType: AREA_MEMBER_ENTITY,
    entityId: area.id,
    entityLabel: `People shown on ${area.title}`,
    before: { members: before },
    after: { members: next }
  });
  return true;
}
