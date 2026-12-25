const LEAD_ROLE = /^(?:project\s+)?(?:principal\s+investigator|lead(?:\s+investigator)?|pi)\b/i;

export function isLeadRole(role: string | null | undefined): boolean {
  return LEAD_ROLE.test(role?.trim() ?? "");
}

export function leadOf<M extends { role: string | null }>(members: readonly M[]): M | null {
  return members.find((member) => isLeadRole(member.role)) ?? null;
}
