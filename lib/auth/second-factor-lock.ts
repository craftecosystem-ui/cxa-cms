import "server-only";
import { db, prisma } from "@/lib/db";
import { writeAudit, type AuditContext, type AuditInput, type TxClient } from "@/lib/audit";

export const SECOND_FACTOR_ACCOUNT_LIMIT = 10;
export const SECOND_FACTOR_ACCOUNT_WINDOW_MINUTES = 15;

export type FailureCounter = (userId: string, since: Date) => Promise<number>;

function failureWhere(userId: string, since: Date) {
  return {
    action: "LOGIN_FAILED" as const,
    entityType: "User",
    entityId: userId,
    createdAt: { gte: since },
    after: { path: ["reason"], equals: "second-factor" }
  };
}

/**
 * `failureWhere` on Prisma 8, for the count outside the transaction. The same five conditions; the JSON
 * path test is written in SQL, because Prisma 8 has no filter inside a JSON value.
 */
const countFromAuditLog: FailureCounter = async (userId, since) =>
  (
    await db.orm.public.AuditLog.where({ action: "LOGIN_FAILED", entityType: "User", entityId: userId })
      .where((log) => log.createdAt.gte(since))
      .where((log, { fns }) => fns.raw`${log.after} -> 'reason' = '"second-factor"'::jsonb`.returns("pg/bool@1"))
      .aggregate((count) => ({ n: count.count() }))
  ).n;

function windowStart(now: Date): Date {
  return new Date(now.getTime() - SECOND_FACTOR_ACCOUNT_WINDOW_MINUTES * 60_000);
}

export async function secondFactorLocked(
  userId: string,
  now: Date = new Date(),
  count: FailureCounter = countFromAuditLog
): Promise<boolean> {
  return (await count(userId, windowStart(now))) >= SECOND_FACTOR_ACCOUNT_LIMIT;
}

export type SecondFactorOutcome = "locked" | "verified" | "failed";

export async function attemptSecondFactor(
  userId: string,
  context: AuditContext,
  failureRow: AuditInput,
  verify: (tx: TxClient) => Promise<boolean>
): Promise<SecondFactorOutcome> {
  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
      const failures = await tx.auditLog.count({ where: failureWhere(userId, windowStart(new Date())) });
      if (failures >= SECOND_FACTOR_ACCOUNT_LIMIT) return "locked";
      if (await verify(tx)) return "verified";
      await writeAudit(tx, context, failureRow);
      return "failed";
    },
    { maxWait: 10_000, timeout: 30_000 }
  );
}
