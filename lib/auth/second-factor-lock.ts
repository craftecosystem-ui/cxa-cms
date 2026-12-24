import "server-only";
import { db, type DbClient } from "@/lib/db";
import { writeAudit, type AuditContext, type AuditInput, type TxClient } from "@/lib/audit";

export const SECOND_FACTOR_ACCOUNT_LIMIT = 10;
export const SECOND_FACTOR_ACCOUNT_WINDOW_MINUTES = 15;

export type FailureCounter = (userId: string, since: Date) => Promise<number>;

/**
 * The second-factor failures recorded against one account since `since`, on `db` or on a transaction's
 * `tx`: the count outside the transaction and the one inside it are this one query, so they cannot drift.
 * The JSON path test is written in SQL, because Prisma 8 has no filter inside a JSON value; it is the
 * comparison Prisma 7's `after: { path: ["reason"], equals: "second-factor" }` made.
 */
async function countFailures(client: DbClient, userId: string, since: Date): Promise<number> {
  const { n } = await client.orm.public.AuditLog.where({ action: "LOGIN_FAILED", entityType: "User", entityId: userId })
    .where((log) => log.createdAt.gte(since))
    .where((log, { fns }) => fns.raw`${log.after} -> 'reason' = '"second-factor"'::jsonb`.returns("pg/bool@1"))
    .aggregate((count) => ({ n: count.count() }));
  return n;
}

const countFromAuditLog: FailureCounter = (userId, since) => countFailures(db, userId, since);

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
  return db.transaction(
    async (tx) => {
      await tx.execute(tx.raw.sql`SELECT pg_advisory_xact_lock(hashtext(${userId}))`.affectedCount().build());
      const failures = await countFailures(tx, userId, windowStart(new Date()));
      if (failures >= SECOND_FACTOR_ACCOUNT_LIMIT) return "locked";
      if (await verify(tx)) return "verified";
      await writeAudit(tx, context, failureRow);
      return "failed";
    },
    { timeout: 30_000 }
  );
}
