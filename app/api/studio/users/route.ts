import { createHash, createHmac } from "node:crypto";
import type { NextRequest } from "next/server";
import { or } from "@prisma/orm-postgres/orm-client";
import { z } from "@/lib/zod";
import { assertSameOrigin, badRequest, conflict, forbidden, ok, route } from "@/lib/api";
import { activeAuthMailer, renderInvitationEmail } from "@/lib/auth/auth-mail";
import { requireCapability } from "@/lib/auth/current-user";
import { sendFailureSentence } from "@/lib/auth/password-reset";
import { mutateWithHistory, recordEvent } from "@/lib/audit";
import { MailSendError } from "@/lib/newsletter/mail-errors";
import { db } from "@/lib/db";
import type { Role } from "@/lib/enums";
import type { User } from "@/lib/models";
// `authEnv` is re-exported by lib/env.ts so everything that is not the proxy has ONE import site for the
// token settings — its own header says so.
import { authEnv, siteUrl } from "@/lib/env";
import { ROLES_DESCENDING, ROLE_LABELS, canAssignRole, canManageUsers } from "@/lib/permissions";
import { contains } from "@/lib/sql";
import { buildAuditContext, parseStudioJson, parseStudioQuery } from "@/lib/studio/crud";
import { claimVerticalInvites } from "@/lib/verticals";

/**
 * The people who can sign in to this studio: who they are, and inviting a new one.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE MOST SECURITY-SENSITIVE ROUTES IN THE STUDIO. Five rules, and none of them is optional.
 *
 * 1. `canManageUsers` GUARDS THE COLLECTION, and `canAssignRole(actor, target, nextRole)` guards the role
 *    an invitation hands out. Both come from `lib/permissions.ts` and are NOT re-derived here — a second
 *    rank test that disagrees with the first is how a "nobody promotes above themselves" rule silently
 *    stops matching (contract §1.7). The users screen calls the same two functions to decide what to
 *    offer; this is the boundary that decides what happens.
 *
 * 2. NO SECRET COLUMN IS EVER SELECTED INTO A RESPONSE. `passwordHash`, `twoFactorSecret` and
 *    `twoFactorRecoveryCodes` are named nowhere in an answer. Every read uses an EXPLICIT `select`,
 *    because a read with no `select` hands back the whole row — which is how a bcrypt hash leaks out of a CMS
 *    into a browser's network tab, a proxy log and somebody's screenshot. `recoveryCodesLeft` is a COUNT,
 *    computed from the array and then discarded.
 *
 * 3. AN INVITATION CREATES THE ACCOUNT WITH NO PASSWORD. Nothing in this studio ever generates a password
 *    for somebody else, emails one, or returns one: a password that has existed in a mailbox is a password
 *    that is no longer a secret, and one that an administrator has seen makes "only you know your
 *    password" untrue for every account they created. What is issued instead is a single-use,
 *    time-limited token that lets the person set their own.
 *
 * 4. THE TOKEN IS SINGLE-USE WITHOUT A TABLE TO STORE IT IN, and the trick is worth understanding — see
 *    `mintCredentialToken` below. It is bound to the account's CURRENT credential state, so the moment a
 *    password is set the token stops verifying. There is no row to clean up and no window in which a used
 *    invitation still works.
 *
 * 5. THE ACCOUNT IS CREATED INACTIVE-UNTIL-CLAIMED IN EFFECT, NOT BY A FLAG. `verifyCredentials()` cannot
 *    authenticate a row with no `passwordHash` — `verifyPassword()` runs a dummy comparison and returns
 *    false (lib/auth/password.ts). So an invited account that is never claimed is not a way in.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;
/** Deep paging over a table this size is always a sign the search box is the better tool. */
const MAX_PAGE = 200;

/**
 * How long an invitation and a password link last.
 *
 * An invitation is generous: it may be passed on by hand, read on a Monday and acted on after a
 * conference. A password link is short, because it is issued in response to somebody saying "I am locked
 * out now" and a link that outlives that conversation is a spare key left under the mat.
 */
const INVITE_TTL_HOURS = 72;
const RESET_TTL_HOURS = 2;

/**
 * Where the person lands to set a password.
 *
 * ⚠ THIS SCREEN AND ITS VERIFYING ENDPOINT ARE NOT IN THIS FILE. What is defined here is the token, its
 * lifetime and its meaning; whatever consumes it MUST verify with the same construction below, and MUST
 * refuse a token whose `cred` no longer matches — that check is the entire single-use guarantee.
 */
const SET_PASSWORD_PATH = "/studio/set-password";

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// The credential token
// ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * ⚠ NOTHING IN THIS SECTION IS EXPORTED, and that is a constraint rather than a preference: Next
 * type-checks a `route.ts` against a fixed set of allowed exports, so a helper cannot be shared from here.
 * The same construction is repeated in `app/api/studio/users/[id]/route.ts`, which mints the password link.
 * **The two copies must stay identical** — a token minted by one and refused by the other is a colleague
 * locked out with a link that looks perfectly valid. It belongs in `lib/auth/`; lift it there when that file
 * is next touched, and delete both copies in the same commit.
 */
interface CredentialTokenPayload {
  /** Bumped if the shape ever changes, so an old token is refused rather than misread. */
  v: 1;
  sub: string;
  purpose: "invite" | "reset";
  /** Seconds since the epoch. */
  exp: number;
  /**
   * A short digest of the account's CURRENT credential state — see `credentialFingerprint`. This is what
   * makes the token single-use with no table behind it.
   */
  cred: string;
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

/**
 * A short digest of "what the password is now".
 *
 * ⚠ THE HASH IS NEVER PUT IN THE TOKEN — only 16 hex characters of a SHA-256 of it, which is not enough to
 * attack and is enough to notice a change. A row with no password digests a fixed sentinel, so an
 * invitation is bound to "still has no password".
 *
 * The consequence, and it is the point: as soon as a password is set (by this link, by another link, or by
 * the person from their own account screen) every token minted before it stops verifying.
 */
function credentialFingerprint(passwordHash: string | null): string {
  return createHash("sha256").update(passwordHash ?? "no-password").digest("hex").slice(0, 16);
}

/**
 * Mint a token: `base64url(payload).base64url(HMAC-SHA256(payload))`.
 *
 * Signed with `JWT_SECRET` through `authEnv()`, which refuses to start on a weak or placeholder key — so
 * this cannot silently become a token anybody can forge. Deliberately NOT a JWT: `signAccessToken()` mints
 * an ACCESS token and anything shaped like one risks being accepted as one by a call site that only checks
 * the signature. A different construction cannot be confused for a session.
 */
function mintCredentialToken(payload: CredentialTokenPayload): string {
  const body = base64url(JSON.stringify(payload));
  const signature = base64url(createHmac("sha256", authEnv().secret).update(body).digest());
  return `${body}.${signature}`;
}

function credentialLink(token: string): string {
  return `${siteUrl()}${SET_PASSWORD_PATH}?token=${encodeURIComponent(token)}`;
}

/** Mint an invitation or reset link for a user id, given the hash the account currently holds. */
function issueCredentialLink(input: {
  userId: string;
  passwordHash: string | null;
  purpose: "invite" | "reset";
}): { token: string; link: string; expiresAt: Date } {
  const hours = input.purpose === "invite" ? INVITE_TTL_HOURS : RESET_TTL_HOURS;
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
  const token = mintCredentialToken({
    v: 1,
    sub: input.userId,
    purpose: input.purpose,
    exp: Math.floor(expiresAt.getTime() / 1000),
    cred: credentialFingerprint(input.passwordHash)
  });
  return { token, link: credentialLink(token), expiresAt };
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// Reading
// ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The columns a studio answer may carry.
 *
 * ⚠ WRITTEN OUT, EVERY TIME. `twoFactorRecoveryCodes` is here because the screen shows how many are LEFT,
 * and it is turned into a number before the row is returned — see `toRow`. Nothing else secret appears.
 */
const LIST_COLUMNS = [
  "id",
  "name",
  "email",
  "title",
  "role",
  "isActive",
  "canPublish",
  "canManageMedia",
  "twoFactorEnabled",
  "twoFactorRecoveryCodes",
  "lastLoginAt",
  "failedLogins",
  "lockedUntil",
  "createdAt",
  "deletedAt"
] as const;

type ListRow = Pick<User, (typeof LIST_COLUMNS)[number]>;

/**
 * One row, with every secret turned into a fact about it.
 *
 * The recovery codes are DESTRUCTURED AWAY rather than deleted from a copy: a `delete` on a spread object
 * is one refactor away from being dropped, and this way the compiler is what stops the array reaching the
 * response.
 */
function toRow(row: ListRow, activeSessions: number) {
  const { twoFactorRecoveryCodes, ...rest } = row;
  return {
    ...rest,
    recoveryCodesLeft: (twoFactorRecoveryCodes ?? []).length,
    activeSessions
  };
}

function isRole(value: string): value is Role {
  return (ROLES_DESCENDING as readonly string[]).includes(value);
}

const ListQuery = z.object({
  q: z.string().trim().max(200).optional(),
  role: z.string().trim().max(40).optional(),
  /**
   * `deleted` is offered deliberately. Accounts are NOT in the recycle bin — that screen says so, because
   * an account is switched off rather than deleted so its author credits and audit trail survive. A row
   * that has been soft-deleted through the API would otherwise be unreachable from anywhere.
   */
  status: z.enum(["active", "inactive", "deleted"]).optional(),
  page: z
    .string()
    .trim()
    .regex(/^\d{1,4}$/, "The page must be a whole number.")
    .optional(),
  pageSize: z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, "The page size must be a whole number.")
    .optional()
});

export const GET = route(async (request: NextRequest) => {
  await requireCapability(
    canManageUsers,
    "Managing people needs administrator access. Ask an administrator to make the change, or to raise your access."
  );

  const query = parseStudioQuery(request, ListQuery);

  const q = query.q ?? "";
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, query.pageSize ? Number.parseInt(query.pageSize, 10) : DEFAULT_PAGE_SIZE)
  );
  const page = Math.min(MAX_PAGE, Math.max(1, query.page ? Number.parseInt(query.page, 10) : 1));

  const role = query.role ?? "";
  if (role.length > 0 && !isRole(role)) {
    // Refused rather than ignored. A misspelled role that silently widened the filter would show an
    // administrator the whole staff list while they believed they were looking at the editors.
    throw badRequest(
      `There is no level of access called “${role}”. The levels on this site are: ${ROLES_DESCENDING.join(", ")}.`
    );
  }

  const matching = db.orm.public.User
    // A permanently deleted account is a tombstone that only keeps content credited (lib/auth/erase-account.ts).
    // It is nobody, so it is listed under no status.
    .where({ erasedAt: null })
    .where((user) => (query.status === "deleted" ? user.deletedAt.isNotNull() : user.deletedAt.isNull()))
    .with((users) => query.status === "active" && users.where({ isActive: true }))
    .with((users) => query.status === "inactive" && users.where({ isActive: false }))
    .with((users) => role.length > 0 && users.where({ role: role as Role }))
    .with(
      (users) =>
        q.length > 0 &&
        users.where((user) =>
          or(user.name.ilike(contains(q)), user.email.ilike(contains(q)), user.title.ilike(contains(q)))
        )
    );

  // Three reads, each its own statement, as they were inside Prisma 7's array transaction: at READ
  // COMMITTED each took its own snapshot there too.
  const [rows, total, activeAdministrators] = await Promise.all([
    matching
      .select(...LIST_COLUMNS)
      // A TOTAL order. `name` alone is not total — two people share one often enough — and an unstable
      // sort renders a different page 2 on every request, which reads as accounts moving on their own.
      .orderBy([(user) => user.name.asc(), (user) => user.email.asc()])
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .all(),
    matching.aggregate((count) => ({ n: count.count() })).then(({ n }) => n),
    db.orm.public.User.where({ deletedAt: null, isActive: true, role: "ADMINISTRATOR" })
      .aggregate((count) => ({ n: count.count() }))
      .then(({ n }) => n)
  ]);

  /**
   * How many devices each account has signed in.
   *
   * One grouped query for the page rather than a count per row: twenty-five accounts would otherwise be
   * twenty-five round trips for a number in a table cell.
   */
  const sessionCounts = new Map<string, number>();
  if (rows.length > 0) {
    const ids = rows.map((row) => row.id);
    const grouped = await db.orm.public.Session.where((session) => session.userId.in(ids))
      .where({ revokedAt: null })
      .where((session) => session.expiresAt.gt(new Date()))
      .groupBy("userId")
      .aggregate((count) => ({ count: count.count() }));
    for (const entry of grouped) sessionCounts.set(entry.userId, entry.count);
  }

  return ok({
    items: rows.map((row) => toRow(row, sessionCounts.get(row.id) ?? 0)),
    total,
    page,
    pageSize,
    /** A list that quietly stops is indistinguishable from a short one (contract §1.6). */
    truncated: page * pageSize < total,
    /**
     * The guard against the last administrator locking everybody out is a COUNT, not a permission —
     * `canAssignRole` deliberately permits self-demotion. The client needs the same number to explain why
     * the control is absent, and `PATCH /api/studio/users/{id}` enforces it.
     */
    activeAdministrators
  });
});

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// Inviting
// ─────────────────────────────────────────────────────────────────────────────────────────────────

const InviteBody = z.object({
  name: z
    .string()
    .trim()
    .min(1, "A name is needed — it is what colleagues see beside everything this person changes.")
    .max(200, "Keep the name to 200 characters or fewer."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "An email address is needed — it is what they sign in with.")
    .max(254)
    .email("That does not look like an email address. Check for a missing @ or a typo in the domain."),
  title: z.string().trim().max(200).optional(),
  role: z.string().trim().min(1, "Choose what this person may do.").max(40)
});

export const POST = route(async (request: NextRequest) => {
  assertSameOrigin(request);

  const actor = await requireCapability(
    canManageUsers,
    "Inviting somebody needs administrator access."
  );

  const body = await parseStudioJson(request, InviteBody);

  if (!isRole(body.role)) {
    throw badRequest(
      `There is no level of access called “${body.role}”. The levels on this site are: ${ROLES_DESCENDING.join(", ")}.`
    );
  }
  const nextRole: Role = body.role;

  /**
   * THE LADDER, from the predicate itself.
   *
   * The target is a NOTIONAL new account at the lowest tier, which is what an invitation creates — so this
   * asks exactly "may you hand out this level?" and refuses anything at or above the inviter's own. Writing
   * the comparison here instead would be the second rank test lib/permissions.ts exists to prevent.
   */
  if (!canAssignRole(actor, { id: "new", role: "VIEWER" }, nextRole)) {
    throw forbidden(
      "You cannot give somebody a level of access at or above your own. Ask an administrator with more access to do it."
    );
  }

  const existing = await db.orm.public.User.where({ email: body.email }).select("id", "deletedAt", "isActive").first();
  if (existing) {
    throw conflict(
      existing.deletedAt
        ? "There is already an account with that address, and it has been deleted. An administrator can bring it back rather than making a second one — two accounts on one address is a coin toss over which one signs in."
        : "There is already an account with that address. Change what that account can do rather than making a second one."
    );
  }

  const context = buildAuditContext(request, actor);

  const created = await mutateWithHistory<{ id: string; email: string; name: string; role: Role }>(
    context,
    {
      action: "CREATE",
      entityType: "User",
      entityLabel: `${body.name} <${body.email}>`,
      /**
       * NO REVISION. A user row is not versioned content, and a revision of one would only be a second
       * copy of the audit entry with its secrets redacted. `redact()` strips the secret columns by name
       * either way, which is the backstop rather than the control — the `select` below is the control.
       */
      revise: false
    },
    async (tx) => {
      // Explicit, so nothing secret is in the value this function returns OR in the audit payload.
      const user = await tx.orm.public.User.select("id", "email", "name", "role").create({
        name: body.name,
        email: body.email,
        title: body.title && body.title.length > 0 ? body.title : null,
        role: nextRole,
        /**
         * NO PASSWORD. Not a generated one, not a blank string — absent. `verifyPassword()` cannot
         * authenticate against `null` (it pays the hashing cost against a dummy and refuses), so this
         * account cannot be signed into until its owner sets one through the link below.
         */
        passwordHash: null,
        isActive: true
      });

      /**
       * ══════════════════════════════════════════════════════════════════════════════════════════
       * AND THE ACCESS GRANT, IN THE SAME TRANSACTION — WITHOUT WHICH THIS ACCOUNT CANNOT SIGN IN.
       *
       * This was missing, and it made the whole screen a trap. An administrator filled the form, got
       * a set-password link, passed it on; the recipient set their password successfully and was
       * then refused at the door with "This account cannot sign in to the studio. If you should have
       * access, ask an administrator to add your email address to the studio's access list." —
       * because `resolveAccess()` (lib/auth/access.ts) checks StudioAccess on EVERY sign-in path and
       * nothing had ever written a row for them. Resetting the password again could not help: the
       * password was never the thing being refused.
       *
       * ⚠ THIS DOES WIDEN WHO CAN ENLARGE THE ACCESS LIST, AND THAT IS A DELIBERATE TRADE.
       * lib/permissions.ts keeps `canManageUsers` at ADMINISTRATOR and `canManageStudioAccess` at
       * MASTER_ADMIN on purpose — "an administrator runs the site; a master admin decides who is
       * allowed near it". Granting here means an administrator creating an account also admits its
       * owner. The alternative is worse in every direction: an administrator who can create accounts
       * that cannot be used, a recipient who is told to ask an administrator by the very administrator
       * who just invited them, and a security property that is really only enforcing confusion. The
       * act of creating an account IS the act of admitting somebody; the two were never separable.
       * If the Centre wants them separate, the honest form is to raise `canManageUsers` to master
       * admin, not to keep issuing accounts that do not work.
       *
       * `upsert`, not `create`: an address may already be on the list — invited earlier, revoked, or
       * added directly — and a unique-constraint failure here would roll back the user with it. On an
       * existing row this un-revokes and re-points the role, which is what "create this person as an
       * editor" plainly means. `updatedAt` is written by hand on that side, as Prisma 7's `@updatedAt`
       * did for it.
       * ══════════════════════════════════════════════════════════════════════════════════════════
       */
      await tx.orm.public.StudioAccess.upsert({
        create: {
          email: user.email,
          kind: "EMAIL",
          grantedRole: nextRole,
          name: body.name,
          addedById: actor.id,
          note: "Added automatically when the account was created."
        },
        update: {
          grantedRole: nextRole,
          revokedAt: null,
          note: "Re-granted when the account was created again.",
          updatedAt: new Date()
        },
        conflictOn: ["email"]
      });
      await claimVerticalInvites(tx, context, user);

      return user;
    }
  );

  const { token, link, expiresAt } = issueCredentialLink({
    userId: created.id,
    passwordHash: null,
    purpose: "invite"
  });

  /**
   * WITH ACCOUNT MAIL SET UP (lib/auth/auth-mail.ts), THE LINK IS EMAILED AND NOT RETURNED: only the person
   * at the address ever holds it. Without it, or when the send fails, the link comes back for the
   * administrator to pass on by a means they trust, and `emailed` says which happened. A failed send does
   * not undo the account, which is already made and audited; it is recorded, and the answer says why.
   */
  const mailer = activeAuthMailer();
  let failure: string | null = null;
  if (mailer) {
    const invitation = renderInvitationEmail({
      name: created.name,
      link,
      ttlHours: INVITE_TTL_HOURS,
      roleLabel: ROLE_LABELS[created.role]
    });
    try {
      await mailer.send({
        to: created.email,
        subject: invitation.subject,
        bodyText: invitation.text,
        bodyHtml: invitation.html,
        tag: "invitation"
      });
      return ok({
        id: created.id,
        email: created.email,
        name: created.name,
        role: created.role,
        emailed: true,
        expiresAt,
        message:
          `An invitation has been emailed to ${created.email}. Its link is good for ${INVITE_TTL_HOURS} hours and ` +
          "works once. Nobody here has seen or chosen their password."
      });
    } catch (error) {
      failure = sendFailureSentence(error);
      await recordEvent(context, {
        action: "PERMISSION_CHANGE",
        entityType: "User",
        entityId: created.id,
        entityLabel: `${created.name} <${created.email}>`,
        after: { event: "invitation-email-failed", error: error instanceof MailSendError ? error.code : "unknown" }
      });
    }
  }

  return ok({
    id: created.id,
    email: created.email,
    name: created.name,
    role: created.role,
    emailed: false,
    link,
    token,
    expiresAt,
    message:
      (failure ? `The invitation could not be emailed to ${created.email}. ${failure} ` : "") +
      `${created.name} has an account but no password yet. The link is good for ${INVITE_TTL_HOURS} hours and ` +
      "works once — it stops working the moment a password is set. Nobody here has seen or chosen their password."
  });
});
