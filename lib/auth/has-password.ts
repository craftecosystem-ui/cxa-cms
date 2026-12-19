import "server-only";
import { prisma } from "@/lib/db";

export async function hasPassword(userId: string): Promise<boolean> {
  const row = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  return typeof row?.passwordHash === "string" && row.passwordHash.length > 0;
}
