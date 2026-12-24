/**
 * Delete one account permanently, from an operator's seat, through the studio's own code path.
 *
 *     npx tsx scripts/ops/erase-account.ts --mode check --email <target> --actor <master admin>
 *     npx tsx scripts/ops/erase-account.ts --mode erase --email <target> --actor <master admin> --via "<why/where>"
 *
 * Run by .github/workflows/ops-erase-account.yml against production (DATABASE_URL is a repository
 * secret); it can be pointed at any database the same way.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * `check` IS READ-ONLY AND PRINTS COUNTS ONLY. Every query runs inside `SET TRANSACTION READ ONLY`, and
 * nothing personal is printed: whether the account exists, its role and state, how many rows point at it,
 * and how many rows anywhere else carry the address. The address itself is printed only as it was given.
 *
 * `erase` STOPS, WITHOUT WRITING ANYTHING, when the target is a master administrator or the only active
 * administrator of any tier, when the actor is not an active master administrator, or when a backup
 * table of the same name already exists. Otherwise it:
 *   1. copies every affected row into `_bak_<yyyymmdd>_erase_<table>` tables (same database; Supabase
 *      enables RLS on new tables and the Data API is closed, so they are not readable from outside);
 *   2. calls `eraseAccount()` from lib/auth/erase-account.ts — the same function, guards and audit row
 *      as the studio's "Delete permanently", with `via` recorded in the audit row;
 *   3. removes the address from the newsletter (subscriber and its delivery rows), audited.
 * Event registrations, enquiries and people-directory entries are reported, never touched: they are
 * records the person made as a member of the public, not parts of the account.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { existsSync } from "node:fs";

import { writeAudit, type AuditContext } from "@/lib/audit";
import { domainKeyOf, normaliseEmail } from "@/lib/auth/access";
import { eraseAccount } from "@/lib/auth/erase-account";
import { closeDatabase, db, type DbClient } from "@/lib/db";
import { normaliseEmail as newsletterKey } from "@/lib/newsletter/address";
import { likeLiteral } from "@/lib/sql";

if (existsSync(".env")) process.loadEnvFile(".env");

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

const mode = arg("mode");
const rawEmail = arg("email");
const rawActor = arg("actor");
const via = arg("via") ?? "scripts/ops/erase-account.ts";

if ((mode !== "check" && mode !== "erase") || !rawEmail || !rawActor) {
  console.error("usage: erase-account.ts --mode check|erase --email <target> --actor <master admin email> [--via <text>]");
  process.exit(2);
}

const email = normaliseEmail(rawEmail);
const actorEmail = normaliseEmail(rawActor);
const subscriberKey = newsletterKey(rawEmail);
const domainKey = domainKeyOf(email);
const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");

interface Census {
  target: { id: string; role: string; isActive: boolean; deleted: boolean; erased: boolean } | null;
  references: Record<string, number>;
  activeMasterAdmins: number;
  activeAdministrators: number;
  actorIsActiveMasterAdmin: boolean;
  accessEntries: { kind: string; grantedRole: string; revoked: boolean }[];
  domainEntryCovers: string | null;
  elsewhere: Record<string, number>;
}

type Statement = ReturnType<DbClient["raw"]["sql"]>;

async function count(tx: DbClient, query: Statement): Promise<number> {
  const rows = await tx.query(query.returnsRow({ n: "pg/int8@1" }).build());
  return Number(rows[0]?.n ?? 0);
}

async function census(): Promise<Census> {
  return db.transaction(async (tx) => {
    await tx.execute(tx.raw.sql`SET TRANSACTION READ ONLY`.affectedCount().build());

    const user = await tx.orm.public.User.where((row) => row.email.ilike(likeLiteral(email)))
      .select("id", "role", "isActive", "deletedAt", "erasedAt")
      .first();

    const references: Record<string, number> = {};
    if (user) {
      const id = user.id;
      references.sessions = await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "sessions" WHERE "userId" = ${id}`);
      references.liveSessions = await count(
        tx,
        tx.raw.sql`SELECT count(*) AS n FROM "sessions" WHERE "userId" = ${id} AND "revokedAt" IS NULL AND "expiresAt" > now()`
      );
      references.oauthAccounts = await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "oauth_accounts" WHERE "userId" = ${id}`);
      references.contentLocks = await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "content_locks" WHERE "userId" = ${id}`);
      references.postsAuthored = await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "posts" WHERE "authorId" = ${id}`);
      references.revisionsAuthored = await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "revisions" WHERE "authorId" = ${id}`);
      references.mediaUploaded = await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "media_assets" WHERE "uploaderId" = ${id}`);
      references.filesUploaded = await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "file_assets" WHERE "uploaderId" = ${id}`);
      references.announcements = await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "announcements" WHERE "createdById" = ${id}`);
      references.inquiriesAssigned = await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "contact_submissions" WHERE "assigneeId" = ${id}`);
      references.auditRowsAsActor = await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "audit_logs" WHERE "actorId" = ${id}`);
      references.auditRowsAboutAccount = await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "audit_logs" WHERE "entityId" = ${id}`);
      references.accessEntriesAddedOrRevoked = await count(
        tx,
        tx.raw.sql`SELECT count(*) AS n FROM "studio_access" WHERE "addedById" = ${id} OR "revokedById" = ${id}`
      );
      references.hasAvatar = (
        await tx.orm.public.User.where({ id })
          .where((row) => row.avatarId.isNotNull())
          .aggregate((rows) => ({ n: rows.count() }))
      ).n;
    }

    const activeMasterAdmins = (
      await tx.orm.public.User.where({ role: "MASTER_ADMIN", isActive: true, deletedAt: null }).aggregate((rows) => ({ n: rows.count() }))
    ).n;
    const activeAdministrators = (
      await tx.orm.public.User.where({ role: "ADMINISTRATOR", isActive: true, deletedAt: null }).aggregate((rows) => ({ n: rows.count() }))
    ).n;
    const actorIsActiveMasterAdmin =
      (
        await tx.orm.public.User.where({ role: "MASTER_ADMIN", isActive: true, deletedAt: null, erasedAt: null })
          .where((row) => row.email.ilike(likeLiteral(actorEmail)))
          .aggregate((rows) => ({ n: rows.count() }))
      ).n === 1;

    const accessEntries = (await tx.orm.public.StudioAccess.where({ email }).select("kind", "grantedRole", "revokedAt").all()).map(
      (row) => ({ kind: row.kind, grantedRole: row.grantedRole, revoked: row.revokedAt !== null })
    );
    const domainEntry = domainKey
      ? await tx.orm.public.StudioAccess.where({ email: domainKey, kind: "DOMAIN", revokedAt: null }).select("email").first()
      : null;

    const like = `%${email}%`;
    const elsewhere: Record<string, number> = {
      newsletterSubscribers: subscriberKey
        ? await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "newsletter_subscribers" WHERE "emailKey" = ${subscriberKey}`)
        : 0,
      newsletterDeliveries: subscriberKey
        ? await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "newsletter_deliveries" WHERE "emailKey" = ${subscriberKey}`)
        : 0,
      oauthAccountsByAddress: await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "oauth_accounts" WHERE lower("email") = ${email}`),
      eventRegistrations: await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "event_registrations" WHERE lower("email") = ${email}`),
      contactSubmissions: await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "contact_submissions" WHERE lower("email") = ${email}`),
      peopleDirectory: await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "people" WHERE lower("email") = ${email}`),
      settingsMentioning: await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "settings" WHERE "value"::text ILIKE ${like}`),
      auditRowsWithActorEmail: await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "audit_logs" WHERE lower("actorEmail") = ${email}`),
      auditRowsMentioning: await count(
        tx,
        tx.raw.sql`SELECT count(*) AS n FROM "audit_logs" WHERE "entityLabel" ILIKE ${like} OR "before"::text ILIKE ${like} OR "after"::text ILIKE ${like}`
      ),
      accessLogRowsWithActorEmail: await count(tx, tx.raw.sql`SELECT count(*) AS n FROM "access_logs" WHERE lower("actorEmail") = ${email}`)
    };

    return {
      target: user
        ? { id: user.id, role: user.role, isActive: user.isActive, deleted: user.deletedAt !== null, erased: user.erasedAt !== null }
        : null,
      references,
      activeMasterAdmins,
      activeAdministrators,
      actorIsActiveMasterAdmin,
      accessEntries,
      domainEntryCovers: domainEntry?.email ?? null,
      elsewhere
    };
  });
}

function report(label: string, value: Census) {
  const { target, ...rest } = value;
  console.log(`\n── ${label} ──`);
  console.log(JSON.stringify({ accountExists: target !== null, ...(target ? { role: target.role, isActive: target.isActive, softDeleted: target.deleted, erased: target.erased } : {}), ...rest }, null, 2));
}

/** Why `erase` must not proceed, or null. */
function stopReason(value: Census): string | null {
  if (!value.target) return "the account does not exist";
  if (value.target.erased) return "the account has already been erased";
  if (value.target.role === "MASTER_ADMIN") return "the account is a master administrator";
  const countedAdmin = value.target.isActive && !value.target.deleted && value.target.role === "ADMINISTRATOR";
  if (countedAdmin && value.activeAdministrators + value.activeMasterAdmins <= 1) return "the account is the only active administrator";
  if (countedAdmin && value.activeAdministrators <= 1) return "the account is the only active administrator (role ADMINISTRATOR)";
  if (!value.actorIsActiveMasterAdmin) return "the actor is not an active master administrator";
  return null;
}

type BackedUp =
  | "users"
  | "sessions"
  | "oauth_accounts"
  | "content_locks"
  | "studio_access"
  | "newsletter_subscribers"
  | "newsletter_deliveries";

/**
 * A backup table's name, as SQL text spliced into the statement. A table name cannot be a bind
 * parameter, and the raw tag binds every string interpolated into it, so the name reaches the tag as the
 * text of a template instead (the tag reads only `strings[i]`). Prisma 7 did the same with `Prisma.raw`.
 * The name is made only of a table from the fixed list above and today's date, checked to be eight digits.
 */
function table(name: BackedUp) {
  if (!/^\d{8}$/.test(stamp)) throw new Error(`The backup date stamp ${stamp} is not eight digits.`);
  const identifier = `"_bak_${stamp}_erase_${name}"`;
  return db.raw.sql(Object.assign([identifier], { raw: [identifier] })).returns("pg/text@1");
}

function backupStatements(tx: DbClient, targetId: string): [BackedUp, Statement][] {
  return [
    ["users", tx.raw.sql`CREATE TABLE ${table("users")} AS SELECT * FROM "users" WHERE "id" = ${targetId}`],
    ["sessions", tx.raw.sql`CREATE TABLE ${table("sessions")} AS SELECT * FROM "sessions" WHERE "userId" = ${targetId}`],
    ["oauth_accounts", tx.raw.sql`CREATE TABLE ${table("oauth_accounts")} AS SELECT * FROM "oauth_accounts" WHERE "userId" = ${targetId}`],
    ["content_locks", tx.raw.sql`CREATE TABLE ${table("content_locks")} AS SELECT * FROM "content_locks" WHERE "userId" = ${targetId}`],
    ["studio_access", tx.raw.sql`CREATE TABLE ${table("studio_access")} AS SELECT * FROM "studio_access" WHERE "email" = ${email}`],
    [
      "newsletter_subscribers",
      tx.raw.sql`CREATE TABLE ${table("newsletter_subscribers")} AS SELECT * FROM "newsletter_subscribers" WHERE "emailKey" = ${subscriberKey ?? ""}`
    ],
    [
      "newsletter_deliveries",
      tx.raw.sql`CREATE TABLE ${table("newsletter_deliveries")} AS SELECT * FROM "newsletter_deliveries" WHERE "emailKey" = ${subscriberKey ?? ""}`
    ]
  ];
}

async function backup(targetId: string) {
  // One transaction: either every backup table exists, or none does.
  const names = await db.transaction(async (tx) => {
    const statements = backupStatements(tx, targetId);
    for (const [, statement] of statements) await tx.execute(statement.affectedCount().build());
    return statements.map(([name]) => name);
  });
  const sizes: Record<string, number> = {};
  for (const name of names) {
    sizes[`_bak_${stamp}_erase_${name}`] = await count(db, db.raw.sql`SELECT count(*) AS n FROM ${table(name)}`);
  }
  return sizes;
}

async function main() {
  const before = await census();
  report("check (read-only)", before);
  if (mode === "check") return;

  const reason = stopReason(before);
  if (reason || !before.target) {
    console.log(`\nSTOP: ${reason ?? "the account does not exist"}. Nothing has been written.`);
    process.exitCode = 3;
    return;
  }
  const targetId = before.target.id;

  const sizes = await backup(targetId);
  console.log("\n── backup ──");
  console.log(JSON.stringify(sizes, null, 2));

  const actor = await db.orm.public.User.where({ role: "MASTER_ADMIN", isActive: true, deletedAt: null, erasedAt: null })
    .where((row) => row.email.ilike(likeLiteral(actorEmail)))
    .select("id", "email", "role", "canPublish", "canManageMedia")
    .firstOrThrow();
  const context: AuditContext = { actor: { id: actor.id, email: actor.email }, ipAddress: null, userAgent: via.slice(0, 512) };

  const result = await eraseAccount({ context, actor, targetId, confirmEmail: email, via });
  console.log("\n── erase ──");
  console.log(JSON.stringify(result, null, 2));

  if (subscriberKey && (before.elsewhere.newsletterSubscribers ?? 0) + (before.elsewhere.newsletterDeliveries ?? 0) > 0) {
    const removed = await db.transaction(async (tx) => {
      const deliveries = await tx.orm.public.NewsletterDelivery.where({ emailKey: subscriberKey }).deleteAndCount();
      const subscribers = await tx.orm.public.NewsletterSubscriber.where({ emailKey: subscriberKey }).deleteAndCount();
      await writeAudit(tx, context, {
        action: "DELETE",
        entityType: "NewsletterSubscriber",
        entityLabel: email,
        before: { emailKey: subscriberKey },
        after: { subscribersRemoved: subscribers, deliveriesRemoved: deliveries, via }
      });
      return { subscribers, deliveries };
    });
    console.log("\n── newsletter ──");
    console.log(JSON.stringify(removed, null, 2));
  }

  const auditRow = await db.orm.public.AuditLog.where({ entityType: "User", entityId: targetId, action: "DELETE" })
    .orderBy((row) => row.createdAt.desc())
    .select("id", "createdAt", "actorId")
    .first();
  console.log("\n── audit row ──");
  console.log(JSON.stringify({ id: auditRow?.id, createdAt: auditRow?.createdAt, actorIsTheGivenMasterAdmin: auditRow?.actorId === actor.id }, null, 2));

  report("after", await census());
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? `${error.name}: ${error.message}` : error);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
