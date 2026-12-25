import "server-only";
import { SqlConnectionError, SqlQueryError } from "@prisma/orm-family-sql/errors";
import { isStructuredError } from "@prisma/orm-postgres/runtime";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { generateId } from "@prisma/orm-framework/ids/runtime";

import { ApiError } from "@/lib/api";
import { hashAuditIp } from "@/lib/audit-ip";
import { normaliseIp } from "@/lib/request-ip";
import { db, type DbClient } from "@/lib/db";
import type { AuditAction } from "@/lib/enums";
import type { SessionUser } from "@/lib/auth/current-user";
import { notePublicReach, saveReach } from "@/lib/public-reach";

/**
 * The record types whose drafts are on no public page, and so whose draft saves may stand the public
 * site's refresh down (lib/public-reach.ts). NOT every type with a status: a research area's TITLE is
 * printed on live project, publication and people pages whatever the area's own status, so a draft
 * area's edit can change a live page. Articles and pages are read only by their own filtered queries —
 * no public page reaches them through a relation — which is what makes their drafts truly private. Every
 * other type counts as "unknown" and refreshes; widening this set needs the same check.
 */
const CAN_BE_PRIVATE: ReadonlySet<string> = new Set(["Post", "Page"]);

/**
 * The audit trail and the revision history.
 *
 * ONE RULE: **the log entry and the change it describes are written in the SAME transaction.** A log
 * that can exist without the change (or a change without the log) is a log nobody can trust during
 * an incident, which is the only time anybody reads it. Every helper here therefore either takes a
 * transaction client or opens one.
 *
 * `before` and `after` hold the FULL serialised entity rather than a diff. A diff computed at write
 * time is only as good as the differ that produced it, and a rollback needs the whole prior state
 * anyway — "restore version 4" reads `after` from version 4 and writes it back.
 */

export type TxClient = DbClient;

/**
 * The subset of a request an audit entry needs. Assembled once per route.
 *
 * `actor.email` and `ipAddress` are STORED as given (owner decision, 2026-10-10 — docs/AUDIT-PRIVACY.md):
 * the row records `actorId` and `actorEmail` (the actor's address at the time), and `ipAddress` (the
 * client address) together with `ipHash`, a keyed fingerprint of it (lib/audit-ip.ts) that keeps a
 * whole-address search working across rows that carry only the fingerprint.
 *
 * ⚠ `ipAddress` MUST come from lib/request-ip.ts (`clientIp()` / `clientIpFromHeaders`) — never from
 * the leftmost `x-forwarded-for` entry, which the client writes. See `auditRowIdentity`.
 */
export interface AuditContext {
  actor: Pick<SessionUser, "id" | "email"> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * The identifying columns of an audit row, from a context: who (`actorId`, and `actorEmail` — their
 * address at the time, so the trail survives a hard-deleted account) and from where (`ipAddress`, and
 * its keyed fingerprint `ipHash`). Exported so the tests can pin exactly what is stored.
 *
 * The address is stored in its canonical spelling (`normaliseIp`: RFC 5952, IPv4-mapped → IPv4), the
 * same string the fingerprint is computed from, so an exact search matches either column. Anything that
 * is not a valid address stores null in both.
 */
export function auditRowIdentity(context: AuditContext): {
  actorId: string | null;
  actorEmail: string | null;
  ipAddress: string | null;
  ipHash: string | null;
} {
  return {
    actorId: context.actor?.id ?? null,
    actorEmail: context.actor?.email ?? null,
    ipAddress: normaliseIp(context.ipAddress),
    ipHash: hashAuditIp(context.ipAddress)
  };
}

/**
 * Strip values that must never reach the audit log.
 *
 * Password hashes, TOTP secrets and recovery codes are removed by NAME, recursively. An audit log is
 * read by more people than the users table is, and it is exported; a hash that leaks into it has
 * escaped every control the users table has.
 */
const REDACTED_KEYS = new Set([
  "passwordHash",
  "password",
  "twoFactorSecret",
  "twoFactorRecoveryCodes",
  "refreshTokenHash",
  "secretAccessKey",
  "accessKeyId"
]);

export function redact(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return undefined;
  if (depth > 8) return "[truncated]";
  if (Array.isArray(value)) return value.map((entry) => redact(entry, depth + 1));
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out[key] = REDACTED_KEYS.has(key) ? "[redacted]" : redact(entry, depth + 1);
    }
    return out;
  }
  return value;
}

/**
 * Redact, then coerce to something a nullable Json column accepts.
 *
 * Nothing to record is SQL NULL. (Under Prisma 7 it was the JSON value `null`, `Prisma.JsonNull`; Prisma 8
 * has one null, and the audit views read both as "nothing".)
 */
function toJsonColumn(value: unknown): JsonValue | null {
  const redacted = redact(value);
  if (redacted === undefined) return null;
  return redacted as JsonValue;
}

export interface AuditInput {
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  /** A human handle — a title, a name, an email. Denormalised so a purged row still reads sensibly. */
  entityLabel?: string | null;
  before?: unknown;
  after?: unknown;
}

/** The whole insert for one entry — the ONE place a row is assembled, for both writers below. */
export function auditRowData(context: AuditContext, input: AuditInput) {
  return {
    ...auditRowIdentity(context),
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    entityLabel: input.entityLabel ?? null,
    before: toJsonColumn(input.before),
    after: toJsonColumn(input.after),
    userAgent: context.userAgent?.slice(0, 512) ?? null
  };
}

/** Write an audit entry on an existing transaction. Prefer this — see the rule at the top. */
export async function writeAudit(
  tx: TxClient,
  context: AuditContext,
  input: AuditInput
): Promise<void> {
  await tx.orm.public.AuditLog.create(auditRowData(context, input));
}

/** Four base-36 digits of place in a batch: see writeAuditMany. */
const AUDIT_BATCH_LIMIT = 36 ** 4;

/**
 * Write several audit entries on an existing transaction, in ONE statement.
 *
 * For a batch that changes many rows at once: one entry per row is still written, because "who changed MY
 * record" is the question the log is read for, but as one multi-row INSERT rather than a round trip per
 * row inside a transaction that is holding locks. The entries keep the order given, which is the order
 * the audit screen's `createdAt, id` tiebreak shows them in: they share one `createdAt`, so their ids
 * must sort in that order. Prisma 8 mints a random cuid2 for each row, which does not, so the ids are
 * minted here: one cuid2's first 21 characters for the batch, then the entry's place in four base-36
 * digits. Twenty-five lower-case characters starting with a letter, as every id in this table is.
 */
export async function writeAuditMany(
  tx: TxClient,
  context: AuditContext,
  inputs: readonly AuditInput[]
): Promise<void> {
  if (inputs.length === 0) return;
  if (inputs.length > AUDIT_BATCH_LIMIT) throw new Error(`An audit batch holds at most ${AUDIT_BATCH_LIMIT} entries.`);
  const batch = generateId({ id: "cuid2" }).slice(0, 21);
  await tx.orm.public.AuditLog.createAndCount(
    inputs.map((input, index) => ({ id: `${batch}${index.toString(36).padStart(4, "0")}`, ...auditRowData(context, input) }))
  );
}

/**
 * Write an audit entry OUTSIDE a transaction.
 *
 * For events with no row to pair with — a sign-in, a failed sign-in, a sign-out. Deliberately does
 * NOT throw: a login that succeeded must not be reported as failed because the audit insert hit a
 * constraint. The failure is logged to the server console instead, where an operator will see it.
 */
export async function recordEvent(context: AuditContext, input: AuditInput): Promise<void> {
  try {
    await db.orm.public.AuditLog.create(auditRowData(context, input));
  } catch (error) {
    console.error("[audit] could not record event", input.action, input.entityType, error);
  }
}

/**
 * Append a revision.
 *
 * The version number is computed INSIDE the transaction with a `max` read, not by counting rows:
 * counting is wrong the moment a revision is ever pruned, and two concurrent saves would compute the
 * same count. The unique index on (entityType, entityId, version) is the backstop — a genuine race
 * fails the insert rather than silently overwriting version 7.
 */
export async function writeRevision(
  tx: TxClient,
  input: {
    entityType: string;
    entityId: string;
    data: unknown;
    summary?: string | null;
    authorId?: string | null;
  }
): Promise<number> {
  const latest = await tx.orm.public.Revision.where({
    entityType: input.entityType,
    entityId: input.entityId
  }).aggregate((revisions) => ({ version: revisions.max("version") }));
  const version = (latest.version ?? 0) + 1;

  await tx.orm.public.Revision.create({
    entityType: input.entityType,
    entityId: input.entityId,
    version,
    data: (redact(input.data) ?? {}) as JsonValue,
    summary: input.summary ?? null,
    authorId: input.authorId ?? null
  });

  return version;
}

/**
 * The database failures that mean "the database did not get to it", not "the change was rejected".
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHY THIS EXISTS. `toErrorResponse` (lib/api.ts) treats anything that is not an `ApiError` as a BUG
 * and answers "Something went wrong on our side. The change was not saved." — deliberately, because
 * an unexpected error's message leaks table names and connection strings. But a transaction that ran
 * out of time is not a bug in this application and it is not a sentence anybody can act on: it sent
 * an editor whose only fault was a slow database hunting for a fault that did not exist, and it hid a
 * real, reproducible failure of the people board behind a shrug.
 *
 * So the handful of failures that mean "transient infrastructure" are translated by KIND into sentences
 * that say what happened and what to do. Everything else is left exactly as it was and still becomes
 * the generic 500 — this widens what the reader is told, never what a stranger can learn.
 *
 * EVERY ONE OF THESE IS SAFE TO PROMISE "NOTHING HAS BEEN CHANGED". They all abort the transaction
 * before it commits, and Postgres rolls back what was already issued inside it (a transaction that ran
 * out of time has its connection destroyed, which rolls it back the same way).
 *
 * The kinds are read STRUCTURALLY — Prisma 8's error `code`, the SQLSTATE of a `SqlQueryError`, the
 * `SqlConnectionError` class's own `is()` — not by `instanceof`, which fails silently when two copies of
 * the runtime are resolved. Prisma 7's codes are kept beside each kind, since the logs and the incident
 * notes before Prisma 8 name them.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
type TransientKind = "timeout" | "busy" | "conflict" | "unreachable" | "slow" | "closed";

const TRANSIENT_WRITE_FAILURES: Record<TransientKind, { status: number; message: string }> = {
  // The transaction outlived its window, or was already closed when a statement reached it. (P2028)
  timeout: {
    status: 503,
    message:
      "The database took too long to answer, so nothing has been changed. This usually clears within a moment — try again."
  },
  // No connection could be taken from the pool in time. (P2024)
  busy: {
    status: 503,
    message:
      "The database was busy and this change never reached it, so nothing has been changed. Try again in a moment."
  },
  // Two writes touched the same rows at once and Postgres broke the tie. (P2034)
  conflict: {
    status: 409,
    message:
      "Somebody else was saving at the same moment, so nothing has been changed. Try again — it should go through this time."
  },
  // The connection died mid-flight: unreachable, timed out, or closed by the server. (P1001, P1002, P1008, P1017)
  unreachable: {
    status: 503,
    message: "The database could not be reached, so nothing has been changed. Try again in a moment."
  },
  slow: {
    status: 503,
    message: "The database did not answer in time, so nothing has been changed. Try again in a moment."
  },
  closed: {
    status: 503,
    message:
      "The connection to the database closed while this was being saved, so nothing has been changed. Try again in a moment."
  }
};

/**
 * "No connection could be taken from the pool in time". The pool is node-postgres's (lib/prisma-adapter.ts),
 * and it rejects with a plain `Error` carrying no code, only this message, which Prisma 8 keeps when it
 * wraps it in a `SqlConnectionError` — matched here so the reader still gets the "busy" sentence.
 */
function poolTimeout(error: object): boolean {
  return error instanceof Error && error.message.includes("timeout exceeded when trying to connect");
}

/** The network error codes under a failed connection that mean the server was never reached. */
const UNREACHABLE_CAUSES = new Set(["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "EHOSTUNREACH", "ENETUNREACH"]);

function transientKind(error: object): TransientKind | null {
  /*
    The driver's error comes first, then whatever wraps it. A failure at COMMIT reaches the caller as
    `RUNTIME.TRANSACTION_COMMIT_FAILED` with the SqlQueryError or SqlConnectionError as its `cause`, so the
    wrapper is unwrapped before it is judged, and the SQL classes are tested before the structured
    runtime codes: an error of one kind is classified by the most specific thing it says.
  */
  for (let current: unknown = error, depth = 0; typeof current === "object" && current !== null && depth < 5; depth += 1) {
    if (poolTimeout(current)) return "busy";
    if (SqlQueryError.is(current)) {
      // serialization_failure and deadlock_detected: the database chose this write to give way.
      if (current.sqlState === "40001" || current.sqlState === "40P01") return "conflict";
      // query_canceled: a statement timeout on the server.
      if (current.sqlState === "57014") return "slow";
      return null;
    }
    if (SqlConnectionError.is(current)) {
      if (poolTimeout(current.cause ?? {})) return "busy";
      const cause = (current.cause as { code?: unknown } | undefined)?.code;
      if (typeof cause === "string" && UNREACHABLE_CAUSES.has(cause)) return "unreachable";
      if (cause === "ETIMEDOUT") return "slow";
      return "closed";
    }
    if (isStructuredError(current)) {
      if (current.code === "RUNTIME.TRANSACTION_TIMEOUT" || current.code === "RUNTIME.TRANSACTION_CLOSED") return "timeout";
      if (current.code !== "RUNTIME.TRANSACTION_COMMIT_FAILED") return null;
    }
    current = (current as { cause?: unknown }).cause;
  }
  return null;
}

/**
 * Translate a transient database failure into something the reader can act on; leave everything else
 * untouched, including the `ApiError`s a mutation callback throws on purpose.
 */
export function asWriteFailure(error: unknown): unknown {
  if (error instanceof ApiError) return error;
  if (typeof error !== "object" || error === null) return error;

  const kind = transientKind(error);
  if (!kind) return error;

  const known = TRANSIENT_WRITE_FAILURES[kind];
  // Still logged: "the database was slow" is a fact an operator wants to see accumulating, and the
  // reader's sentence deliberately carries none of the detail.
  console.error(`[audit] transient write failure ${kind}`, error);
  return new ApiError(known.status, known.message, { code: "write_failed", cause: error });
}

/**
 * The standard "save an entity" wrapper: mutate, snapshot a revision, log — atomically.
 *
 * Returns whatever the mutation returned, so a call site reads as one statement. Anything that
 * throws inside rolls back all three, which is the property the whole module exists to provide.
 *
 * A transient database failure is translated on the way out by `asWriteFailure`; see the note there
 * for why a timeout must not reach an editor as "something went wrong on our side".
 */
export async function mutateWithHistory<T>(
  context: AuditContext,
  input: {
    action: AuditAction;
    entityType: string;
    entityLabel?: string | null;
    before?: unknown;
    /** Set false for a mutation that should be logged but not versioned (a delete, a reorder). */
    revise?: boolean;
    summary?: string | null;
  },
  mutate: (tx: TxClient) => Promise<{ id: string } & Record<string, unknown>>
): Promise<T> {
  try {
    return await db.transaction(async (tx) => {
      const result = await mutate(tx);

      // Whether this save touched anything a visitor can see — a draft's autosave did not, and must not
      // mark the public site stale (lib/public-reach.ts). Recorded, not acted on: `route()` decides after
      // the whole request has succeeded, so a save that rolls back below refreshes nothing.
      notePublicReach(
        CAN_BE_PRIVATE.has(input.entityType) ? saveReach(input.action, input.before, result) : "unknown"
      );

      if (input.revise !== false) {
        await writeRevision(tx, {
          entityType: input.entityType,
          entityId: result.id,
          data: result,
          summary: input.summary ?? null,
          authorId: context.actor?.id ?? null
        });
      }

      await writeAudit(tx, context, {
        action: input.action,
        entityType: input.entityType,
        entityId: result.id,
        entityLabel: input.entityLabel ?? null,
        before: input.before,
        after: result
      });

      return result as T;
    });
  } catch (error) {
    // `await` above rather than a bare `return`, so a rejection lands in THIS catch rather than in the
    // caller's — a returned promise would leave nothing here to translate.
    throw asWriteFailure(error);
  }
}

/** The revision list for an entity, newest first. `data` is omitted — a history list does not need it. */
export async function listRevisions(entityType: string, entityId: string, take = 50) {
  return db.orm.public.Revision.where({ entityType, entityId })
    .select("id", "version", "summary", "createdAt")
    .include("author", (author) => author.select("id", "name", "email"))
    .orderBy((revision) => revision.version.desc())
    .limit(take)
    .all();
}

export async function getRevision(entityType: string, entityId: string, version: number) {
  return db.orm.public.Revision.where({ entityType, entityId, version }).first();
}
