# Signing in to the studio

Two things decide whether somebody can open the CMS, and keeping them apart is the whole design:

| | Question | Answered by |
|---|---|---|
| **Authentication** | *Who is this?* | a password, or Google / Microsoft / Yahoo |
| **Authorisation** | *Should they be here?* | the **studio access list** |

A provider only ever answers the first. Adding "Continue with Google" without the second would mean
every Google account on earth could open the CMS of a research institution — so nothing creates an
account, and no session is issued, until the address appears on the access list.

---

## The access list

**Studio → Studio access**, master administrator only.

An entry is one email address, or a whole domain written with its leading `@` (`@iitkgp.ac.in`), which
admits every address there. An exact address is consulted first and its answer is final, so one person
at a listed domain can still be revoked. Nothing else lets anybody in: not a password they were given,
not an old invitation. Removing somebody is revoking their entry.

Each entry records the role their account is created with on first sign-in, the sign-in methods it
allows (empty means any configured one; "Google only" means a password is not a second door), who added
it, why, and whether it has ever been used. **An unused grant from eight months ago is the most useful thing
on that screen** — an access list nobody can prune is one that only ever grows.

A few rules the screen enforces, and says so:

- **Revoking a grant does not sign the person out.** Their session lives until it expires; the screen
  offers to revoke their sessions at the same time.
- **You cannot revoke or delete your own entry**, and the last master-administrator entry cannot be
  revoked, deleted or lowered to another role. Both are checked inside the transaction, with those rows
  locked, because an outer check races two concurrent requests and leaves an installation nobody can
  ever add anybody to.
- **Revoking is a flag, not a delete**, so the record of who was once allowed in survives. Deleting an
  entry is a separate, deliberately harder action: the screen asks for the address to be typed.

### Why master administrator, and not administrator

An administrator runs the site. A master administrator decides who is allowed *near* it. Keeping the
two apart means the account used every day — and therefore the one most likely to be phished — cannot
widen the circle of people who can sign in. It is the difference between *somebody defaced a page* and
*somebody let themselves in*.

---

## Setting up a provider

Each is optional and independent. **A provider that is not configured is not rendered on the sign-in
page at all** — a greyed-out button invites a click that cannot succeed.

The callback URL is the same shape for all three:

```
https://your-site.example/api/auth/oauth/<google|microsoft|yahoo>/callback
```

For local Docker use `http://localhost:3000/...`. It must match what you register **exactly**,
including scheme and port.

### Google

1. Google Cloud Console → *APIs & Services* → *Credentials* → **OAuth client ID**, type *Web
   application*.
2. Add the callback URL under *Authorised redirect URIs*.
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

### Microsoft

1. Entra ID → *App registrations* → **New registration**.
2. Redirect URI, platform *Web*, the callback URL above.
3. *Certificates & secrets* → **New client secret**.
4. Set `MICROSOFT_CLIENT_ID` and `MICROSOFT_CLIENT_SECRET`.
5. **Set `MICROSOFT_TENANT_ID` to your directory (tenant) ID.** It must be the directory GUID. Without it
   Microsoft sign-in is switched off, because the issuer cannot be pinned. The account is matched on the
   tenant id and the object id in the token, never on the email claim.

> Accounts with an authenticator code enabled cannot sign in through a provider. They use their email,
> password and code.

### Yahoo

1. Yahoo Developer Network → **Create an App**, with *OpenID Connect Permissions* and the `profile` and
   `email` scopes.
2. Redirect URI: the callback URL above. **Yahoo rejects `http://` redirect URIs**, so a local test
   needs an HTTPS tunnel; Google and Microsoft both accept `http://localhost`.
3. Set `YAHOO_CLIENT_ID` and `YAHOO_CLIENT_SECRET`.

### Environment

```bash
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
MICROSOFT_CLIENT_ID=""
MICROSOFT_CLIENT_SECRET=""
MICROSOFT_TENANT_ID=""     # your directory GUID; Microsoft sign-in stays off without it
YAHOO_CLIENT_ID=""
YAHOO_CLIENT_SECRET=""
```

---

## What happens on a provider sign-in

1. `/api/auth/oauth/<provider>/start` mints `state`, `nonce` and a PKCE verifier, stores them in one
   short-lived cookie, and redirects.
2. The provider returns to the callback with a code.
3. The callback clears the handshake cookie **first**, then checks `state` in constant time, exchanges
   the code with the verifier, and verifies the ID token's **signature, issuer, audience and nonce**
   against the provider's JWKS.
4. It refuses an address the provider has not verified.
5. It looks the account up by the provider's `sub` — **never by email**, because an address is
   reassignable inside an organisation and a subject identifier is not.
6. **It consults the access list.** A refusal creates nothing and is audited with the real reason.
7. It links or creates the account, issues the session, and stamps the grant as used.

Every refusal shows the reader the **same** sentence, whatever the cause. Distinguishing "no such
address" from "revoked" from "wrong button" would turn the sign-in page into a directory of who works
at the Centre. The specific reason goes to the audit log, where the people who can act on it will see
it.

---

## Two-factor authentication

Independent of all of the above and set up per account in **Studio → Account**. Recovery codes are
shown once, stored as hashes, and are single-use — enforced by a compare-and-swap, so two requests
presenting the same code cannot both succeed.

An administrator can *disable* somebody's second factor as an account-recovery measure. Nobody can ever
*read* one: the secret is encrypted at rest with a key derived from `JWT_SECRET`, and no endpoint
returns it.

Setup on **Studio → Account** shows a QR code, drawn on the server, beside the typed setup key.

Provider sign-in refuses an account that has a second factor, because a provider does not ask for the
code. So the studio will not switch a second factor on for an account with no password. An account
created through a provider that already has one is sent a password link by an administrator, and signs
in with its address, password and code.

---

## Forgotten passwords

**"Forgot your password?"** on the sign-in screen (`/studio/login/forgot`) emails a one-time link to an
active account that signs in with a password — the same 2-hour, single-use set-password link an
administrator can make, sent immediately through Amazon SES (docs/DEPLOYMENT.md §1.9). The screen gives
**the same answer at the same speed for every address**, so it cannot be used to find out who has an
account; the work happens after the response is sent. It is rate-limited per connection and, silently,
per address, and every request — unknown addresses included — is in the audit log with the address and IP,
as **"Created · a password-link request for …"** (an anonymous request, like a contact enquiry — never
as a permission change, because asking changes nobody's access; the account that matched, if any, is
`accountId` in the row's details).

**Known limitation of the per-address limit.** It allows three emails an hour to one address, counted only
for an active account with a password. Because anybody can type anybody's address, a stranger can use up a
colleague's three every hour, and the colleague's own request is then not mailed — silently, since the
screen must give every address the same answer. This is inherent to any limit on the *target*; without it,
one inbox could be flooded from many connections. The way round it is an administrator: **Make a password
link** or **Email them a password link** (below) are not counted against it. The audit log shows such
requests with outcome `address-rate-limited` and the IP addresses they came from.

Asking revokes nothing (anyone can type anyone's address). Using the link sets the password and signs out
every device, and **two-step verification is still required** to sign in afterwards.

On **Studio → Users → Help them back in**, an administrator can **Make a password link** (copy it and pass
it on) or, when email is set up, **Email them a password link** to the account's own address — same
permission, same link, and if the email cannot be sent the screen says so and nothing changes.

---

## If you are locked out

The seed creates the first master administrator and its access entry together, and backfills an entry
for every account that already existed, so an upgrade cannot lock an institution out of its own CMS. An
installation with no active master administrator gets one: the seed promotes the administrator named in
`SEED_ADMIN_EMAIL`, or one whose entry says master administrator, and says so in its output.

```bash
# Docker
docker compose run --rm migrate

# Local
npm run seed
```

It is idempotent: an existing account is never given a new password, and an existing entry is never
overwritten or reinstated. To create or promote a named master administrator from a shell instead:

```bash
ADMIN_PASSWORD='…' npx tsx scripts/dev/grant-master-admin.ts someone@example.com "Their Name"
```

Leave out `ADMIN_PASSWORD` for an account that signs in only through a provider.
