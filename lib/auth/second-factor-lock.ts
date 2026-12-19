import "server-only";
import { prisma } from "@/lib/db";

export const SECOND_FACTOR_ACCOUNT_LIMIT = 10;
export const SECOND_FACTOR_ACCOUNT_WINDOW_MINUTES = 15;

export type FailureCounter = (userId: string, since: Date) => Promise<number>;

const countFromAuditLog: FailureCounter = (userId, since) =>
  prisma.auditLog.count({
    where: {
      action: "LOGIN_FAILED",
      entityType: "User",
      entityId: userId,
      createdAt: { gte: since },
      after: { path: ["reason"], equals: "second-factor" }
    }
  });

export async function secondFactorLocked(
  userId: string,
  now: Date = new Date(),
  count: FailureCounter = countFromAuditLog
): Promise<boolean> {
  const since = new Date(now.getTime() - SECOND_FACTOR_ACCOUNT_WINDOW_MINUTES * 60_000);
  return (await count(userId, since)) >= SECOND_FACTOR_ACCOUNT_LIMIT;
}
