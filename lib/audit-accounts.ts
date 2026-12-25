import "server-only";
import { and, or, type Condition, type ModelAccessor, type ModelCallbackTools } from "@prisma/orm-postgres/orm-client";
import { auditEmailHashCandidates, auditIpSearchConditions } from "@/lib/audit-ip";
import { describesAnAccount, lockHolderIds, type AccountRef, type AccountRowColumns } from "@/lib/audit-subject";
import { db } from "@/lib/db";
import { contains } from "@/lib/sql";
import type { Contract } from "@/prisma/contract.d";

/**
 * The database half of lib/audit-subject.ts: the joins that name the account an audit row is about by
 * its current name, and the searches that find account rows by address.
 *
 * Rows carry the address themselves again (owner decision, 2026-10-10 — docs/AUDIT-PRIVACY.md), so an
 * ordinary `entityLabel` / `actorEmail` search finds them; these joins exist for the rows written
 * between the 2026-10-10 deploy and that decision, which hold only an id and a fingerprint.
 */

/** How many accounts a text search may resolve to. A broader search is a filter problem, not a join. */
const ACCOUNT_SEARCH_LIMIT = 50;

/**
 * `entityId → account` for every account row in `rows`, in one query. Soft-deleted accounts are
 * included (history, not the studio); a hard-deleted one is simply absent, and the row's own label
 * names it.
 */
export async function accountsForAuditRows(
  rows: readonly AccountRowColumns[]
): Promise<Map<string, AccountRef>> {
  const ids = [
    ...new Set(rows.flatMap((row) => (describesAnAccount(row) && row.entityId ? [row.entityId] : [])))
  ];
  if (ids.length === 0) return new Map();
  const users = await db.orm.public.User.where((user) => user.id.in(ids)).select("id", "name", "email").all();
  return new Map(users.map((user) => [user.id, { name: user.name, email: user.email }]));
}

/** One clause of the audit text search, as a condition on `AuditLog`. */
export type AuditLogClause = (
  log: ModelAccessor<Contract, "AuditLog", "public">,
  tools: ModelCallbackTools<Contract, "AuditLog", "public">
) => Condition<Contract>;

/** The accounts whose current address contains `term`, at most `ACCOUNT_SEARCH_LIMIT`. */
async function accountIdsMatching(term: string): Promise<string[]> {
  const users = await db.orm.public.User.where((user) => user.email.ilike(contains(term)))
    .select("id")
    .limit(ACCOUNT_SEARCH_LIMIT)
    .all();
  return users.map((user) => user.id);
}

/**
 * The extra clauses that let a text search find ACCOUNT rows by address when the row itself does not
 * hold one: rows about an account whose current address contains `q`, and — when `q` is a whole
 * address — refused sign-ins whose typed address fingerprints to it under any search key.
 *
 * The fingerprint clause compares the JSON value at `after.emailHash` with the candidate as a JSON
 * string, which is what Prisma 7's `path` + `equals` sent.
 */
export async function auditAccountSearchConditions(q: string): Promise<AuditLogClause[]> {
  const term = q.trim();
  if (term.length === 0) return [];
  const clauses: AuditLogClause[] = [];

  const ids = await accountIdsMatching(term);
  if (ids.length > 0) {
    clauses.push((log) => and(log.entityType.eq("User"), log.entityId.in(ids)));
  }

  const fingerprints = term.includes("@") ? auditEmailHashCandidates(term) : [];
  for (const candidate of fingerprints) {
    clauses.push(
      (log, { fns }) => fns.raw`${log.after} #> '{emailHash}' = to_jsonb(${candidate}::text)`.returns("pg/bool@1")
    );
  }
  return clauses;
}

/**
 * The search clause for "rows by somebody whose address contains q": the recorded column, and the join
 * for the rows that do not have one.
 */
export function auditActorEmailSearchConditions(q: string): AuditLogClause[] {
  return [
    (log) => log.actorEmail.ilike(contains(q)),
    (log) => log.actor.some((actor) => actor.email.ilike(contains(q)))
  ];
}

/**
 * `account id → account` for every lock holder named in `rows` (`lockHolderIds`), in one query, for
 * `withLockHolderNames`. Soft-deleted accounts are included; a hard-deleted one reads as the address
 * recorded on the row.
 */
export async function lockHoldersForAuditRows(
  rows: readonly { before?: unknown; after?: unknown }[]
): Promise<Map<string, AccountRef>> {
  const ids = lockHolderIds(rows);
  if (ids.length === 0) return new Map();
  const users = await db.orm.public.User.where((user) => user.id.in(ids)).select("id", "name", "email").all();
  return new Map(users.map((user) => [user.id, { name: user.name, email: user.email }]));
}

/**
 * Every clause of the audit screens' free-text search (the studio page and /api/studio/audit share it),
 * OR-ed into ONE condition: the label and entity id, the actor's address (recorded, or joined), the
 * account clauses above, and — when `q` is a whole IP address — the rows from that address, exactly
 * (`auditIpSearchConditions`). `.where(await auditTextSearchCondition(q))`.
 */
export async function auditTextSearchCondition(q: string): Promise<AuditLogClause> {
  const clauses: AuditLogClause[] = [
    (log) => log.entityLabel.ilike(contains(q)),
    (log) => log.entityId.ilike(contains(q)),
    ...auditActorEmailSearchConditions(q),
    ...auditIpSearchConditions(q),
    ...(await auditAccountSearchConditions(q))
  ];
  return (log, tools) => or(...clauses.map((clause) => clause(log, tools)));
}
