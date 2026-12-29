# Operations

What a deployment needs that the code cannot arrange for itself. Everything here is a thing that will
otherwise be discovered as a failure — most of them at the worst possible moment, part-way through
somebody's upload.

---

## 1. Object storage CORS — the one that bites hardest

**Uploads go browser → storage directly**, using a presigned PUT (`lib/storage/client.ts`). The
application never sees the bytes, which is what makes a 400 MB video possible at all. It also means the
bucket, not the app, decides whether the browser is allowed to talk to it.

Set this on the bucket before anybody tries to upload:

```json
[
  {
    "AllowedOrigins": ["https://your-site.example"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

**If `AllowedHeaders` is narrowed from `"*"`, it must still list `content-type` and
`x-amz-checksum-sha256`** (and `x-amz-server-side-encryption` when `S3_SSE_ALGORITHM` is set). Every
upload signs its SHA-256 into the PUT and the browser sends it as that header (`presignUpload` in
`lib/storage/client.ts`); a preflight that refuses it fails every upload at the PUT, with nothing in the
application's logs. The storage must also support `x-amz-checksum-sha256` and return it from
`HEAD … x-amz-checksum-mode: ENABLED` — AWS S3 (including ap-south-1) and the silo/MinIO image in
`docker-compose.yml` both do; a gateway that ignores it is refused at finalize rather than trusted.

**`ExposeHeaders: ["ETag"]` is the load-bearing line.** A browser cannot read a response header that is
not exposed, and a multipart upload identifies each part by its `ETag` — so without it multipart is
impossible from a browser and every large transfer silently falls back to single PUTs. The symptom is
not an error: it is large uploads becoming slow and fragile, which reads as a network problem.

`AllowedOrigins` must list the **exact** origin including scheme and port. A wildcard works and is worth
avoiding: any page on the internet can then read from the bucket with the visitor's credentials.

**`GET` in `AllowedMethods` is also what makes SUBTITLES work**, and that one fails silently in a way
uploads do not. A `<track>` on a `<video>` is fetched as a CORS request, and the media is served from
`NEXT_PUBLIC_CDN_URL` — a different origin from the page by construction. Without the grant the browser
refuses the track: no error a reader can see, no captions, and a subtitles menu that appears and does
nothing. `components/site/VideoPlayer.tsx` sets `crossOrigin="anonymous"` on the element **only when a
caption file is present**, precisely so a bucket that has never allowed cross-origin reads keeps playing
the videos it plays today; captions are the new capability, and they are the only thing that needs the
header.

## 2. Environment

Every variable is documented inline in [`.env.example`](../.env.example). The ones whose absence is
silent rather than loud:

| Variable | If unset |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | **Throws at boot in production**, deliberately. Without it, canonical URLs, Open Graph tags and `sitemap.xml` all publish pointing at `localhost` while every signal stays green. A Vercel **preview** without it uses its own address instead (`VERCEL_BRANCH_URL`, else `VERCEL_URL`), so links minted there stay there. |
| `CRON_SECRET` | Cron endpoints **refuse every request** and log why. That is the safe direction: an unauthenticated purge endpoint on the public internet is worse than a purge that never runs. |
| `DIRECT_DATABASE_URL` | Migrations run through the pooled connection, which fails against a transaction-mode pooler. Reported by the studio's diagnostics panel. |
| `S3_*` | Uploads are disabled and the studio **says so** on the settings screen, rather than failing at 90% of a transfer. |
| `NEXT_PUBLIC_CDN_URL` | **Every photograph on the public site renders as an "Image unavailable" placeholder.** There is no signed-URL fallback for images — signing exists for document downloads only — so this is the one storage variable whose absence is visible to readers. `lib/env.ts` warns at boot. ⚠ It is inlined at build time, so setting it needs a **rebuild**, not a restart. |
| `LOG_ARCHIVE_DESTINATION_IS_PRIVATE` | **The nightly log archive writes nothing, and a log drain would be refused too.** It defaults to refusing on purpose — archive keys are derived from the date, so writing under a prefix the bucket policy lets anyone read would publish the audit trail. Anonymous `GetObject` is limited to the policy's listed public prefixes (production: `media/*`, `models/*`, `craft/*`; local MinIO: the whole bucket), and setting the flag attests that `files/logs/` is outside them and that no lifecycle rule under 90 days applies to it. While it is unset, Clause 4 is being met by Postgres alone, with no object-storage evidence at all. Reported on the diagnostics panel; read §9 and the entry in `.env.example` before setting it, because it is an assertion about the **bucket policy**, not a feature switch. **Set in production on 2026-10-10** — see §3 for how to re-verify. |
| `ACCESS_LOG_ENABLED` | Set to `false`, **no `access_logs` row is written for anything** — the studio, the authentication routes, the cron endpoints. It defaults on; its being off is reported on the diagnostics panel, because while it is off there is nothing to produce to CIC. |

`JWT_SECRET` is validated for strength at boot: shorter than 32 characters, a known placeholder, or
fewer than 8 distinct characters and the application **refuses to start**. A signing key an attacker can
guess is indistinguishable from having no authentication at all.

```bash
openssl rand -base64 48
```

## 3. Scheduled jobs

**There are four cron routes, all four in `vercel.json` once a day, and two of them also every five
minutes from Supabase `pg_cron` (§3b).** The Hobby plan **refuses any cron that fires more than once a
day**, and the deploy is rejected outright with `Hobby accounts are limited to daily cron jobs`, so the
five-minute triggers live in the database and the daily entries are their fallbacks. The newsletter
drain is in three places: `pg_cron`, its own GitHub workflow as a second fallback, and `vercel.json`.
Check the table against `vercel.json`, `.github/workflows/newsletter-drain.yml` and the jobs the
`Ops - Supabase cron` workflow reports, because it goes stale the moment any of them is edited. On another platform, call each with
`Authorization: Bearer $CRON_SECRET` (the drain also accepts `NEWSLETTER_DRAIN_SECRET`).

| Job | Scheduled by | Schedule | What it does |
|---|---|---|---|
| `/api/cron/purge` | `vercel.json` | `17 3 * * *` | Deletes the bytes of assets soft-deleted longer than `MEDIA_PURGE_AFTER_DAYS`, then their rows. Prunes expired sessions and expired `rate_limit_buckets` rows. |
| `/api/cron/logs-archive` | `vercel.json` | `41 3 * * *` | Copies closed days of `audit_logs` and `access_logs` into `files/logs/<source>/<YYYY>/<MM>/<DD>/`, one manifest per day. **Deletes nothing.** |
| `/api/cron/newsletter-drain` | **Supabase `pg_cron` job `cxa-newsletter-drain`** (§3b), `.github/workflows/newsletter-drain.yml`, and `vercel.json` | `*/5 * * * *` from `pg_cron` (POST, `NEWSLETTER_DRAIN_SECRET` from Vault); `*/5 * * * *` requested from GitHub (POST, `NEWSLETTER_DRAIN_SECRET`); `53 3 * * *` fallback (`CRON_SECRET`) | Queues scheduled issues that are due, then sends queued newsletter mail through Amazon SES, spaced at SES's per-second rate, and stops starting new sends after 40 seconds. A scheduled issue with no subject, or missing what its design needs, is held: it stays scheduled, the studio says why, and the response notes count it. A 401 or 403 means a copy of `NEWSLETTER_DRAIN_SECRET` (repository secret, Vault, Vercel) disagrees with Vercel's. |
| `/api/cron/publish` | **Supabase `pg_cron` job `cxa-publish`** (§3b) and `vercel.json` | `*/5 * * * *` from `pg_cron` (GET, `CRON_SECRET` from Vault); `29 3 * * *` fallback | Flips `SCHEDULED → PUBLISHED` and `PUBLISHED → ARCHIVED` at their dates, re-syncs the search index's `isPublished` flag, and re-indexes up to 500 records a category or tag rename left queued (`search_reindex_queue`). A 401 in `check`'s answers means the Vault copy of `CRON_SECRET` and Vercel's disagree. It ran from `.github/workflows/keep-warm.yml` until December 2026, which GitHub ran a median of 263 minutes apart; that workflow now only checks that the database answers. `ARCHITECTURE.md` §3.2. |

⚠ **`logs-archive` has two preconditions this repository cannot satisfy for you, and it is not
compliant without them.** Both are in §2 and in `.env.example`, and both are infrastructure:

1. **`LOG_ARCHIVE_DESTINATION_IS_PRIVATE=true`** — and the bucket policy that makes it a true
   statement: anonymous `GetObject` only on public prefixes that do not include `files/logs/`. Until it is set the job runs nightly, returns 200, and archives **nothing**. It says so
   in its response and on the studio's diagnostics panel, and it writes an `audit_logs` row each
   night recording that it did nothing, so the silence is discoverable later than the hour Vercel
   keeps the console line.
2. **A lifecycle rule of at least 90 days on `files/logs/`** — and, more precisely, *no* expiry rule
   shorter than that. Code puts the objects there; only the bucket decides how long they survive, and
   a 30-day expiry inherited from a bucket-wide rule would quietly undo the whole obligation with the
   job still reporting success every night.

**Production state of both, verified 2026-10-10 against `cxa-media-prod`.** The bucket policy allows
anonymous `s3:GetObject` **only** on `media/*`, `models/*` and `craft/*`, beside a
`DenyInsecureTransport` statement; BlockPublicAcls and IgnorePublicAcls are on, so no object ACL can
widen it. `files/logs/` is in none of those prefixes and is **not** anonymously readable. The
lifecycle configuration has **no expiry on current objects under `files/logs/`** — its rules are
`tmp/` after 7 days, noncurrent versions after 30 days, expired delete markers, and incomplete
multipart uploads after 7 days. On that evidence **`LOG_ARCHIVE_DESTINATION_IS_PRIVATE=true` was set in
production on 2026-10-10.** The flag is the operator's attestation of those two facts — the code
cannot check them — so re-verify after any change to the bucket's policy or lifecycle, and before
setting it on any other bucket:

```bash
aws s3api get-bucket-policy --bucket cxa-media-prod --query Policy --output text | jq .
# Every Allow for s3:GetObject to Principal "*" must name only media/*, models/*, craft/* (never <bucket>/* or files/*).

aws s3api get-public-access-block --bucket cxa-media-prod
# BlockPublicAcls and IgnorePublicAcls: true.

aws s3api get-bucket-lifecycle-configuration --bucket cxa-media-prod
# No rule whose filter covers files/logs/ (or the whole bucket) may expire CURRENT objects in under 90 days.
```

If any check fails, unset the flag first — the job then refuses again and archives nothing, which loses
nothing because no log row is ever deleted — and fix the bucket before setting it back.

**On Pro**, `"*/5 * * * *"` on the `publish` and `newsletter-drain` entries in `vercel.json` would
keep time too, and `remove` would then take the `pg_cron` jobs away (`DEPLOYMENT.md` §1.7).

**The publish job is a convenience, not the mechanism.** `livePublishable(now)` compares against
`now` on every read, so a scheduled article goes live at its minute even if the job has not run since
yesterday, and a stalled job cannot leave an expired embargo readable. What the job buys is honesty in
the studio (the status column matching reality) and an audit entry recording the transition.

The **index re-sync inside it is not optional**, though. `isPublished` is computed at write time while
publication state resolves at read time, so without the job a page past its `unpublishAt` 404s at its own
URL while its title keeps coming back from `/search` — a withdrawn page still findable by name.

**The purge job's ordering is the whole design: bytes first, row second.** A failure to delete bytes
aborts that row's deletion. The reasoning is in the route's header and worth reading before changing it:
an orphaned *row* is visible, reported and fixable; an orphaned *object* is invisible, unbilled to any
feature, and accumulates forever.

### The GitHub workflows beside them

| Workflow | Runs | What it does |
|---|---|---|
| `Heartbeat` (`keep-warm.yml`) | every five minutes requested; GitHub delivers far fewer | `select 1` over the pooled `DATABASE_URL`, so a rotated credential or a paused project turns it red |
| `DB certificate watch` (`db-ca-watch.yml`) | 02:41 UTC daily, and on a pull request that touches the database adapter or the check | Checks that the CA bundle still verifies the database's certificate (`DEPLOYMENT.md` §1.4) |
| `Newsletter drain` (`newsletter-drain.yml`) | every five minutes requested | The drain's second fallback (above) |
| `Ops - Supabase cron` | by hand | Schedules, checks or removes the `pg_cron` jobs (§3b) |
| `Ops - erase account` | by hand | Deletes an account permanently (§10) |
| `Ops - Prisma 8 handover` | by hand | Backs production up and signs it (§12) |
| `Newsletter images` | by hand | Builds the site and proves every newsletter picture and font loads from a second origin |

GitHub stops scheduled workflows in a repository with no activity for 60 days, without notice; running
one by hand starts it again.

## 3b. Publishing and the newsletter drain from Supabase `pg_cron`

GitHub's schedule ran the drain a median of 6.5 hours apart (200 runs, 2026-10-25 to 2026-12-24), and
the publish call a median of 263 minutes apart, so both five-minute triggers are `pg_cron` jobs in the
production database. Every five minutes each calls its endpoint through `pg_net`, with its bearer read
from Supabase Vault at run time:

| Job | Request | Bearer (Vault secret ← repository secret) |
|---|---|---|
| `cxa-newsletter-drain` | `POST /api/cron/newsletter-drain` | `cxa_newsletter_drain_secret` ← `NEWSLETTER_DRAIN_SECRET` |
| `cxa-publish` | `GET /api/cron/publish` | `cxa_cron_secret` ← `CRON_SECRET` |
| `cxa-cron-history` | none; `17 4 * * *` | deletes both jobs' run history older than seven days |

A job's command names its Vault secret; it never holds the value, so `cron.job` and
`cron.job_run_details` carry no secret. The origin is the repository variable `NEWSLETTER_SITE_URL`.

**Live since 2026-12-25**, when `apply` created all three jobs on production and both test calls
answered 200. `check` on 2026-12-26 showed both HTTP jobs running every five minutes and answering 200.

The `Ops - Supabase cron` workflow (`.github/workflows/ops-newsletter-drain-cron.yml`, script
`scripts/ops/newsletter-drain-cron.ts`) manages all three. Run it from the Actions tab:

| Mode | What it does |
|---|---|
| `check` | Read-only. Prints the two extensions' versions, which Vault secrets are set and when (never a value), the jobs and their schedules, each HTTP job's last runs, and the last HTTP answers with the job each came from. Run it first after a merge: it reads everything `apply` will touch and changes nothing. |
| `apply` | Checks that both repository secrets are set, creates `pg_cron` and `pg_net` if missing, creates or updates both Vault secrets, creates or updates the three jobs (and unschedules `cxa-newsletter-drain-history`, which `cxa-cron-history` replaces), then makes one test call per endpoint through `pg_net` and fails unless each answers 2xx, and waits for each job's first scheduled run. Safe to run again. |
| `remove` | Unschedules the jobs and deletes both Vault secrets. The extensions stay installed. Publishing falls back to the daily Vercel cron; the drain to its GitHub workflow and the daily Vercel cron. |

- **A `pg_cron` "succeeded" means only that the request was queued.** `pg_net` sends it from a background
  worker, so the drain's answer is in `net._http_response`, which `check` prints. A 401 there means a
  Vault copy and Vercel's disagree.
- **Rotating `NEWSLETTER_DRAIN_SECRET` or `CRON_SECRET`** means setting the new value on Vercel and in
  the repository secrets, then running `apply` again, which updates Vault.
- **RLS.** The `enable_rls_on_new_tables` event trigger acts only on `CREATE TABLE` in schema `public`,
  so the tables `pg_cron` and `pg_net` create in schemas `cron` and `net` are untouched, and Vault is in
  schema `vault`. Supabase's own `grant_pg_cron_access` hook grants `cron` to `postgres` only. Its
  `grant_pg_net_access` hook grants `USAGE` on schema `net` to `anon` and `authenticated` too. `apply`
  tries to revoke it, which only takes if `postgres` may (the hook runs as `supabase_admin`), and
  `check` prints whether `anon` still has it. On production it does: the revoke does not take. Schema
  `net` is not exposed through the Data API, and `anon` cannot log in.
- **The drain's GitHub schedule stays as a fallback.** Overlapping runs are safe: rows are claimed with
  `FOR UPDATE SKIP LOCKED`, so two drains never claim the same copy and nothing is sent twice. Each run
  paces itself at the full SES rate, so two at once can briefly ask for more than the account allows;
  SES answers the excess with throttling, which the drain treats as a retry, and those copies go on a
  later run.

## 3a. The container images

`Dockerfile` builds four stages, every one `FROM node:26-trixie-slim` (Node 26 LTS on Debian 13, the
version `package.json`'s `engines.node` and Vercel run); two of them are runnable and the reasons are
worth knowing.

| Stage | Why it exists |
|---|---|
| `deps` | `node_modules`, cached against the lockfile alone. |
| `builder` | `prisma contract emit` then `next build` (`npm run build`). |
| **`migrator`** | A **separate runnable image** that keeps the Prisma CLIs, the schema, the migrations and `tsx`, and runs `scripts/ops/migrate-database.ts` then the seed. The runtime image cannot run migrations: standalone output contains only what the *server* reaches, and all three are build-time tools it deliberately excludes. |
| **`runtime`** | The standalone server and nothing else. |

**Debian slim, not Alpine, and that is deliberate.** Two native dependencies — `sharp` (libvips) and
Prisma 7's schema engine (the binary behind `prisma7 migrate deploy`, which brings a new database up from
the SQL history; the application's client has no engine) — need builds matching the C library. On Alpine that means a musl engine and a musl sharp build; each fails at *run*
time, and each fails with a message about an ELF header that says nothing about musl. Debian costs ~40 MB
and removes both problems. `openssl` is installed explicitly in every stage: the schema engine links
against it, it is absent from slim, and without it the engine cannot start and every migration fails.

**A copy in the runtime stage looks redundant and is not:** `.next/static` and `public/` are emitted
**outside** the traced bundle. Miss them and every page returns 200 with no CSS and no JavaScript —
which reads as a broken stylesheet, not a missing step. (There is no generated Prisma client to copy any
more: Prisma 8 reads `prisma/contract.json`, which the bundle carries.)

CI's `container` job (`.github/workflows/ci.yml`) builds both runnable stages whenever something they are
made from changes: the Dockerfile, the compose file, the package files, `vendor`, the configs, the schema,
the migrations or the deploy step. It runs the migrator twice on an empty database (unsigned, then
signed) and checks that the runtime image serves four pages with their stylesheets. Locally, after such a
change, `docker compose build` (or `up -d --build`) rebuilds both.

**`output: "standalone"` is not committed.** The Dockerfile generates a wrapper that re-exports the real
config with that one field added, so every header, redirect and image host stays in force and is
maintained in one place. A second full config would drift the first time somebody added a security header
to only one of them.

## 4. First deployment

```bash
npx tsx scripts/ops/migrate-database.ts   # Prisma 7's history (search indexes included), then Prisma 8 signs and verifies
npm run seed                   # structural pages, settings, navigation, one administrator
```

The seed is **idempotent and non-destructive** — safe to re-run after adding a structural page. It
creates **no default credential**: without `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` it creates no
account and says so. A seeded `admin/admin123` reaches production more often than anyone admits.

**One manual step after any change to `searchUrlFor`:** run *Rebuild index* in
Studio → Settings, or call `POST /api/studio/reindex`. Public URLs are **stored** on each
`SearchDocument` row, so a change to how they are built does not reach rows already written.

## 5. Database notes

- `prisma/migrations/*_search_indexes/` is **hand-written** and must stay in step with the query in
  `lib/search/query.ts`. Prisma cannot express an expression index. If the two expressions differ by so
  much as a `coalesce`, Postgres silently declines to use the index and every search becomes a
  sequential scan — fast on a hundred rows, a timeout on a hundred thousand.
- Nothing in the schema uses `Decimal`, on purpose: Prisma serialises it to a **string** over JSON, and
  a field typed as `number` on the client empties a dropdown the first time it is read. Keep it that way.
- Content models are **soft-deleted**. Every read path must filter through `livePublishable(now)` from
  `lib/content-live.ts` or `liveStatusWhere()` from `lib/content.ts`. They are two rather than one
  because `publishAt`/`unpublishAt` do not exist on every model, and a filter must name only columns its
  model has.

## 6. Backups

Two stores, and **both are needed**; either alone is not a restore.

1. **Postgres** — everything except bytes. Point-in-time recovery is **off** on this project: Supabase
   keeps a daily backup (Dashboard → Database → Backups), and nothing finer. A step that cannot be
   undone in place takes its own backup first, as the Prisma 8 handover does (§12).
2. **The bucket** — the bytes. Enable versioning: the purge job is designed to be recoverable up to
   `MEDIA_PURGE_AFTER_DAYS`, but a bucket-level mistake is outside anything the application controls.

**Production, checked 2026-11-04 (read-only `aws s3api`):** `cxa-media-prod` has versioning
**Enabled**; its lifecycle expires noncurrent versions after 30 days, clears expired delete markers,
aborts incomplete multipart uploads and expires `tmp/` after 7 days. A deleted or overwritten object can
therefore be recovered for 30 days.

A database restored to a point *before* an upload leaves the object orphaned (harmless, invisible). A
bucket restored *behind* the database leaves rows pointing at absent objects — broken images with a
perfectly healthy-looking database. **If you must restore one, restore the bucket to at or after the
database's point.**

## 7. Reaching the studio

There is no visible link, by design. Four equivalent doors:

- `/studio`
- `/console` (redirects)
- <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd> on any public page
- the footer wordmark, clicked seven times

`proxy.ts` refuses every `/studio/*` path but the login screen without a live session, and sends
`X-Robots-Tag: noindex` on all of them. `robots.txt` disallows `/studio`, `/console`, `/api/`, `/search`
(in every language) and `/preview`, but robots.txt is a **request, not an access control**, and none of
it substitutes for the proxy.

## 8. Before every deploy

```bash
npm run check                                   # typecheck + lint + route coverage + thirteen static checks
npm test                                        # tests/**; the *.db.test.ts files need a migrated database
npm run build && npx next start -p 3000 &
npm run smoke      -- http://127.0.0.1:3000     # signed in: screens, endpoints, refusals, lifecycle
npm run leak-check -- http://127.0.0.1:3000     # nothing unpublished is publicly reachable
```

`.github/workflows/ci.yml` runs all of `npm run check`, `npm test`, the build, `smoke`, `leak-check` and
the language pages against a throwaway Postgres, and, when asked, the Prisma 8 handover rehearsal (§12).
What each layer proves and what it is blind to is in `ARCHITECTURE.md` §6.5.

## 9. Platform log drains — the traffic the application never sees

**Nothing in this section is switched on, and nothing can be until the team is on Pro.** The receiver
exists so that the day the plan changes, the work is a dashboard form and two environment variables
rather than a design decision taken in a hurry.

### Why it is needed at all

The audit trail and the access log cover what the *application* does. They structurally cannot cover
traffic that never wakes the application:

| Invisible to the app | Why |
|---|---|
| A cached public page | Answered by the CDN. The function is never invoked, so nothing in `route()` runs. |
| `/_next/*` chunks, fonts, images | Served as static assets or from `NEXT_PUBLIC_CDN_URL`. Never routed through the app. |
| A request `proxy.ts` refused | The 401 JSON and the 307 to login are answered by the proxy, in front of `route()` — the only place an access row is written — and the proxy is kept off the database on purpose. |
| A function that timed out, ran out of memory, or was killed | The process is gone before it can write anything. `vercel.json` raises `maxDuration` on exactly the media routes most likely to hit this. |
| A failed build or migration | `buildCommand` runs `scripts/ops/migrate-database.ts` on production builds only (preview builds skip it, so a branch can never migrate the shared database); a failure there is a build-log event. |

Vercel sees all of it. On Hobby it keeps it for **one hour**. A Log Drain is the only way to get it
out, and it is the only thing that closes the gap between what we can honestly tell CIC we retain and
"all website-related logs".

### Plan and cost — read before switching it on

**Drains are Pro and Enterprise only.** Hobby and Pro Trial cannot create one.

Billing is **$0.50 per GB** of drain volume, and *how* it is measured is the part that surprises
people: Vercel bills the **uncompressed JSON serialisation of each record**, regardless of the format
or encoding used to deliver it. Compressing the delivery, or choosing a compact format, does **not**
reduce the bill — the number your destination reports receiving will be lower than the number you are
charged for, and the two are not comparable. The lever that actually reduces cost is the drain's own
**sampling rules** and **source selection**, both set when the drain is configured.

⚠ **Sampling and clause 4 are in tension, and the choice has to be deliberate.** A drain sampled at
10% retains one request in ten, which is a perfectly good cost control and a poor answer to "show us
the logs for this address on this date". If cost forces sampling, sample the `static` source and leave
`lambda`, `edge` and `firewall` at 100% — those are the sources an incident is actually reconstructed
from.

### Configuring the drain

⚠ **Step 1 is about the bucket, not about the drain, and the receiver will refuse every delivery
until it is done.** Without it, the drain would write every visitor IP and every request URL the CDN
served into a bucket not confirmed private, while `logs-archive` refuses to write there for the same
reason.

1. **Make sure `files/logs/*` is non-public, then say so.** The bucket policy must grant anonymous
   `GetObject` only on public prefixes that do not include it — in production that is already so
   (`media/*`, `models/*`, `craft/*`; §3 has the check and the commands) — or the archive needs a
   private bucket of its own; then `LOG_ARCHIVE_DESTINATION_IS_PRIVATE=true` (set in production on
   2026-10-10). Drain deliveries land under the same
   `files/logs/` root the archive cron uses, so this gate covers both, and `/api/drains/logs` answers
   `503 archive_destination_public` while it is unset. `Cache-Control` is **not** what protects these
   objects (see *Where the lines land*); the bucket policy is. While you are in there, give the
   prefix a lifecycle rule of at least 90 days and make sure no shorter bucket-wide rule applies.
2. Set `VERCEL_LOG_DRAIN_SECRET` in the project's environment and re-deploy. Until it is set the
   endpoint refuses every request and logs why, the same way the cron endpoints do without
   `CRON_SECRET`. That is the safe direction: an unauthenticated endpoint that appends to the
   compliance archive lets a stranger forge or flood the evidence trail, which is worse than having
   no endpoint at all.
3. Team Settings → **Drains** → **Add Drain**, data type **Logs**.
4. Select the projects, the sources (`lambda`, `edge`, `static`, `build`, `external`, `firewall`,
   `redirect`) and the environments (`production`, `preview`).
5. Destination **Custom Endpoint**:
   - **Endpoint URL** — `https://aicraft.iitkgp.ac.in/api/drains/logs`
   - **Format** — **NDJSON**, a mild preference: the receiver accepts either and stores one record
     per line. NDJSON is what the archive stores, so the records are re-emitted rather than
     restructured, and a body that cannot be parsed at all is still kept line by line instead of being
     filed whole as `.raw`. The stored lines are not the delivered bytes: see *What is scrubbed before
     anything is stored* below.
   - **Signature Verification Secret** — must be the same string as `VERCEL_LOG_DRAIN_SECRET`.
6. **Create Drain.** Vercel tests the endpoint automatically, and there is a **Test** button
   afterwards.

### Environment

| Variable | Effect |
|---|---|
| `LOG_ARCHIVE_DESTINATION_IS_PRIVATE` | **Unset ⇒ the endpoint refuses every delivery** with `503 archive_destination_public`, exactly as the archive cron refuses to write. It is an assertion about the bucket policy, not a feature switch — see step 1 above. Shared with the archive cron deliberately: one gate for one prefix. |
| `VERCEL_LOG_DRAIN_SECRET` | The drain's signature secret. **Unset ⇒ the endpoint refuses every delivery** and logs why. Empty string counts as unset — HMAC-ing with an empty key is a signature anybody can compute. |
| `VERCEL_LOG_DRAIN_VERIFY` | Optional. Only needed if a drain-creation flow demands an `x-vercel-verify` challenge. The current custom-endpoint flow does not; the handler exists so registration can never be blocked by one. |

All three are in `.env.example`. The studio's diagnostics panel reports two related states: the
privacy flag being unset or malformed, and `VERCEL_LOG_DRAIN_SECRET` being set on a deployment with no
object storage (every delivery would 503). It deliberately does **not** warn that the drain secret is
absent — on Hobby a drain cannot exist, so that would be a permanent red line nobody could clear, and
a panel like that is one operators stop reading.

### Where the lines land

Drain deliveries use the same key layout as everything else the site retains — `lib/logArchive.ts`
owns it, and the receiver imports `dayPrefix` from it rather than keeping its own copy:

    files/logs/vercel/<YYYY>/<MM>/<DD>/delivery-<HHMMSSmmm>-<16 hex>.ndjson

UTC, one object per delivery, day-level prefix so that "what happened on this date" is one prefix per
source. `files/logs`, not `logs`, because `isSafeObjectKey` only accepts keys whose first segment is
one of `media`, `files`, `models`, `tmp` — reusing `files` means that allowlist never has to change,
and there is no collision with real file assets because `buildObjectKey` always emits
`files/<YYYY>/…` and a four-digit year is never the literal `logs`.

**The sixteen hex characters are the first 64 bits of the SHA-256 of the delivery as it arrived**, not
random bytes. They do the same collision job — two deliveries in the same millisecond with the same
digest are the same delivery twice — and they are also the only durable record of *which* delivery an
object came from, now that the stored bytes are not the delivered bytes. A listing of a day therefore
carries the provenance of everything in it without anyone opening a file.

⚠ **`private, no-store` is a caching directive and NOT the access control**, and this paragraph used
to read as though it were. Objects are written with it, overriding `putObject`'s year-long immutable
default, because these bytes record who visited the site, are never served to a browser, and a cached
copy of them in an intermediary is a disclosure with no upside. What decides whether a stranger can
*fetch* them is the bucket policy, which is step 1 of *Configuring the drain* and the thing
`LOG_ARCHIVE_DESTINATION_IS_PRIVATE` asserts. A policy whose anonymous `GetObject` covered
`files/logs/` — as local MinIO's whole-bucket grant does — would serve these objects to anyone who can
name one, `no-store` or not.

### What is scrubbed before anything is stored

⚠ **Drain records carry credentials in URLs, and the receiver redacts them before the PUT.** A drain
record's `proxy.path` is documented by Vercel as "Request path with query parameters" — so a
deployment still pointing an old scheduler at the retired `?secret=` cron form (now refused with a 401
by `assertCronAuthorised`, but the request line is logged before the refusal) would otherwise file `GET /api/cron/purge?secret=<CRON_SECRET>` verbatim into a
90-day archive, readable by every operator and by the CIC recipient of any range export. The same
applies to every invitation and password-reset link: `/studio/set-password?token=<live credential>`
in cleartext is account takeover for the life of the token.

So `frameDelivery` parses each record and runs three fields — top-level `path`, `proxy.path` and
`proxy.referer` — through **the same `scrubPath`/`scrubQuery` pair the access log uses**, imported
from `lib/requestLog.ts` rather than reimplemented. Query parameter *names* are kept and *values* are
redacted, so "a request carried `token`" stays visible while the token does not. A key added to
`SECRET_QUERY_KEYS` or to `lib/audit.ts`'s `REDACTED_KEYS` covers the drain on the day it is added.

Two consequences worth knowing rather than rediscovering:

- **`message` is not scrubbed.** It is up to 256 KB of the application's own console output per
  record, and it has no structure to scrub; a matcher loose enough to find a credential in arbitrary
  prose is loose enough to destroy evidence in it. The obligation is on the writer — nothing in this
  application may `console.log` a credential — and that is a rule about our code, not about the
  receiver.
- **A line that is not valid JSON is stored as it arrived, unredacted, and counted.** Refusing it
  would mean a non-2xx, which Vercel retries, so the evidence would be discarded on every attempt and
  the drain would eventually be flagged. The count appears in the `[drain] vercel` log line as
  `unscrubbedLines`; it should always be zero, and if it is not, the format being sent is not the one
  this receiver was written against.

**One object per delivery, never an append**, because S3 has no append: "add to today's object" means
read-modify-write, which silently loses one of two concurrent deliveries. An archive that drops lines
under load — exactly when the lines matter — is worse than one with many small objects.

⚠ **The drain source has no `manifest.json`, and that breaks the normal retrieval route.** The
archival cron seals each closed day with a manifest naming its parts, so a reader answers a date range
by computing keys — never by listing the bucket, which matters because the bucket policy denies
`s3:ListBucket` and `listObjectKeys` throws above 200 keys. A receiver cannot write that manifest: a
day is never "complete" while deliveries are still arriving, and rewriting a shared index per delivery
is the read-modify-write race again. So **drain objects are today discoverable only by listing their
day prefix**, and a reader following the manifest protocol will not see them. The `delivery-` prefix
in the filename (rather than `part-NNNN`) marks them as unsealed. Closing this properly means a
scheduled job that seals yesterday's drain prefix into a manifest — see *Unfinished* below.

### What each refusal means

| Response | Meaning | Vercel's behaviour |
|---|---|---|
| `503 drain_unconfigured` | `VERCEL_LOG_DRAIN_SECRET` is not set. | Retries; the drain errors. |
| `503 storage_unconfigured` | No `S3_*` configuration, so there is nowhere to put the bytes. | Retries; the drain errors. |
| `503 archive_destination_public` | `LOG_ARCHIVE_DESTINATION_IS_PRIVATE` is unset or not a yes, so the destination has not been confirmed non-public. Step 1 of *Configuring the drain*. | Retries — which is the point: nothing is published while an operator fixes the bucket policy, and nothing is lost. |
| `503 log_archive_unavailable` | The archive key was refused by `isSafeObjectKey` — the archive root has moved out from under `files/`. Should never happen. | Retries; the drain errors. |
| `503 archive_write_failed` | The bucket refused or could not be reached. The delivery was **not** retained. | Retries — which is the point: the retry is what turns a transient blip into a delay rather than a hole. |
| `403 invalid_signature` | Not from Vercel, **or** the two secrets disagree. The response deliberately does not say which; the server log does. | Retries; the drain errors. |
| `413 too_large` | Body above the receiver's 8 MB memory guard. Vercel's own request limit is lower, so this should be unreachable from a genuine delivery. | Retries. |

Vercel emails and flags the drain when more than 80% of deliveries fail, or more than 50 fail, in an
hour. **A drain that has errored is retaining nothing**, so that email is the monitoring signal clause
4 asks for — treat it as an incident, not a notification.

### Two settings that are easy to get wrong

- **IP Address Visibility** (Team Settings → Security & Privacy) can hide client IPs in drain data. It
  must stay **on** for this purpose: "which address requested what, when" is precisely the question
  clause 4 exists to make answerable, and a drain with the addresses stripped answers it with
  "somebody". Note the trade — those addresses are personal data and the archive is subject to
  whatever retention and access rules that implies.
- **The receiver is not behind `proxy.ts`.** Its matcher is `/studio`, `/studio/*` and
  `/api/studio/*`, so `/api/drains/*` is not matched and must not be added — the signature is the
  authentication, verified by the route itself (`lib/drains.ts`), and the proxy knows nothing of it.

### Unfinished

Two things are deliberately not done, and each would be a separate change:

1. **Nothing seals the drain prefix into a manifest**, so drain objects are not reachable by the
   manifest-driven reader the rest of the archive uses (above). A daily job that lists yesterday's
   `files/logs/vercel/<date>/` prefix and writes a `manifest.json` naming what it found would close
   this; it belongs next to the existing archive cron, not in the receiver. ⚠ **That manifest key is
   a pure function of the date**, so it converts the whole drain archive into a single fetch for
   anyone who can type a date. It is safe to write only because the privacy gate above is now
   enforced on this prefix; do not add the sealing job on a deployment where that gate is being
   worked around.
2. **Nothing applies retention to drain objects.** They are subject to no expiry at all, which errs
   in the safe direction for clause 4 but means the bucket grows without bound and without a stated
   policy (the same is true of the archive cron's objects and the log tables: `OUTSTANDING.md`).

## 10. Deleting an account permanently

Users → open the account → **Delete permanently**. Master administrators only, never their own
account, never the last active master administrator or administrator, never the last master-admin
entry on the access list; the dialog makes them type the address. `lib/auth/erase-account.ts` holds
every rule.

The account row becomes a **tombstone** rather than being removed: every table that points at
`users` keeps its foreign key, so posts, revisions, media, files and announcements stay credited to
"Deleted admin" instead of to nobody. Name, address (`erased+<id>@erased.invalid`), password, second
factor, avatar and title are cleared and `erasedAt` is set; sessions, linked sign-ins, edit locks and
the address's own access-list entry are deleted. One `DELETE` audit row records who, when and which
account. A tombstone cannot be restored. A DOMAIN entry that still covers the address is reported in
the answer, not changed.

From an operator's seat, against production: **Actions → Ops - erase account**, `check` first (read
only, counts only), then `erase` with the address repeated in `confirm`. `erase` copies the affected
rows into `_bak_<yyyymmdd>_erase_*` tables in the same database, calls the same function, and also
removes the address from the newsletter. It stops by itself for a master administrator or the only
administrator. Drop the `_bak_` tables once nobody needs them.

## 11. Adding a contributor to a research area

A contributor drafts and edits one research area's projects, publications, news and events, and
sends them for review. An editor publishes them. Their own role is left as it is (normally Viewer or
Author); the grant only widens it, inside that area.

1. Research areas → open the area → **Studio contributors** (editors and above see this panel).
2. Type the address they sign in with and choose **Add contributor**.
   - An existing account is added at once.
   - An address with no account yet is listed as **Invited**. It becomes a contributor the moment
     their account is made, at first sign-in or when an administrator creates it under Users.
     Signing in still needs a place on the studio access list, which only a master administrator
     can give.
3. **Remove** takes the grant away on their next request. Nothing they wrote changes.

Every add and remove is in the audit log as a permission change on a research area contributor.
Their drafts waiting for review show on an editor's dashboard under **From research area
contributors**, and every list screen filters by research area.

**A contributor's change to something already live waits for an editor.** The site keeps showing the
published version. The record's screen shows **Changes waiting for you** to an editor, field by field
with the published value beside the new one, with **Publish changes** and **Discard**; the dashboard
lists every record with changes waiting. The contributor who made the changes sees them in the form
when they reopen the record, with one line saying they are waiting for an editor and a **Withdraw**
button; saving again adds to the same changes. Renaming a live record's address, featuring it, and publishing or taking it down stay with
an editor.

Contributors can upload pictures and files for their area's records. They can change or remove only
what they uploaded themselves, and only while it is used by nothing but their own unpublished work:
once a live record shows it, anything outside their areas uses it, or a file can be downloaded from
the public site, it stays with a media manager.
The library and the file store show such a file read-only, with the reason, and bulk actions stay
off while one is selected. They see the whole library, cannot create or move folders, and cannot
change who may download a file or until when: an editor or a media manager decides that. Publishing
decides it for the files a contributor attached: when an editor publishes a contributor's project or
publication, or publishes their held changes, the private files the contributor uploaded and attached
become downloadable in the same act. The screen names them in one line before **Publish**.

**People shown on this vertical** (the area's own editor screen) is a different list: the people its
public page shows, with an optional role. It grants nothing in the studio.

## 12. The Prisma 8 handover

Prisma 8 keeps its own record of a database in a schema called `prisma`. Prisma 7's record,
`_prisma_migrations`, stays where it is. **Signing** is the step that creates the `prisma` schema
(`prisma db sign`). Once a database is signed, deploys apply only Prisma 8's planned migrations.
Before that, Prisma 7 applies its own. `scripts/ops/migrate-database.ts` is the deploy step, and it
reads which case it is in:

- **Unsigned:** `prisma7 migrate deploy`, which ends at the baseline contract (`9324a551…`,
  `migrations/app/20261224T2333_baseline`); then `prisma db sign` at that baseline contract; then
  `prisma db migrate`, which applies every Prisma 8 migration planned since, in order:

  | Migration | What it adds | Contract after it |
  |---|---|---|
  | `20261225T0405_craft_family` | the nullable column `crafts.family` | `a34a5684…` |
  | `20261226T1814_post_sort_order` | `posts.sortOrder`, 0 on every row | `87339c9a…` |
  | `20261227T0703_person_profile_order` | the nullable `personOrder` on `project_members` and `publication_authors` | `bb982fbb…`, the current contract |

- **Signed:** `prisma db migrate` only. It refuses if Prisma 7 migrations exist that were never
  applied.

Either way it then runs `prisma db verify` and closes the `prisma` schema to the Data API roles.

Production was signed **once, by hand**, on 25 December 2026, from a workflow that backed it up first; each
production build since takes the second path. Production is never signed from
a Vercel build: a production build that finds the database unsigned refuses to sign it and stops.
Preview builds never migrate at all.

### Where production stands

| Step of *The order* | State |
|---|---|
| 1 and 2. The handover, and `main` | Done 2026-12-25: the handover ran on `main` at `a21df49`, backed production up, checked the restore, and signed and migrated it |
| 3.1 to 3.9, the release's content | Applied with that release; the live site shows each |
| 3.10 | No step: the translations moved to 3.15 |
| 3.11, 3.13, 3.14 and 3.16 | Applied 2026-12-26 |
| 3.17 to 3.36 and 3.38 | Applied by 2026-12-28; step 3.38 ran that day and changed 4 records |
| 3.37 | No step: the number was not used |
| 3.12, the Supabase cron check | 2026-12-26: both jobs run every five minutes and answer 200 |
| 3.15, the translations | Applied 2026-12-26 and run again as each language's tables were completed; last on 2026-12-28, after step 3.38, when it wrote that step's 88 translations |

Every page, picture caption, menu item and record with translated fields is stored in all 22 languages;
publications and files have no translated fields (docs/ARCHITECTURE.md §8.8). English written after that
shows in English, marked `lang="en"`, until it is translated in the studio or by step 3.15.

### What exists for it

| Resource | What it is |
|---|---|
| Bucket `cxa-cms-db-backups` (ap-south-1) | Holds the sealed backups. **Encryption:** SSE-S3 (AES256) by default, and the bucket policy refuses any upload without it. **Access:** all four public-access blocks are on; object ownership is bucket-owner-enforced, so no ACLs; only TLS 1.2 or later is accepted. **Lifecycle:** every object expires 30 days after upload and `rehearsal/` after 1 day; unfinished multipart uploads are aborted after 1 day. Versioning is off. Tagged `project=cxa-cms`, `purpose=database-backups`. |
| Role `cxa-cms-db-backup-production` | **Assumed** through GitHub's OIDC, only by `.github/workflows/ops-prisma8-handover.yml` running on `refs/heads/release/site-2026-12-24` or `refs/heads/main` of this repository. **Allowed:** `s3:PutObject` and `s3:GetObject` on `cxa-cms-db-backups/production/*`, and nothing else. **Sessions:** one hour. **ARN:** repository variable `DB_BACKUP_ROLE_PRODUCTION_ARN`. |
| Role `cxa-cms-db-backup-rehearsal` | **Assumed** the same way, only by `.github/workflows/ci.yml`, on any branch. **Allowed:** the same two actions on `cxa-cms-db-backups/rehearsal/*`. **ARN:** `DB_BACKUP_ROLE_REHEARSAL_ARN`. |
| Secret `DB_BACKUP_KEY` | GitHub Actions secret: 32 random bytes in base64, the AES-256-GCM key every backup is sealed with. Its fingerprint is `3071d8c59701`, the first 12 hex digits of the sha256 of its text. Every backup run prints it, and nothing prints the key. |
| SSM parameter `/cxa-cms/db-backup-key` (ap-south-1) | SecureString holding the same key: the copy to open a backup with outside Actions. |
| Repository variables | `DB_BACKUP_BUCKET`, `DB_BACKUP_REGION`, `DB_BACKUP_ROLE_PRODUCTION_ARN`, `DB_BACKUP_ROLE_REHEARSAL_ARN`. |

The trust policies match the OIDC subject `repo:craftecosystem-ui@368204334/cxa-cms@1335480070:ref:refs/heads/<branch>`
(the repository's immutable subject) and the `job_workflow_ref` claim. **A release branch with
another name** needs the production role's trust policy changed first. **An `environment:`** on the
job changes the subject, and the role then refuses it.

### Before the handover

1. The release branch is green on CI, **including the handover rehearsal**, both on the commit that will
   be released. To run it: Actions → CI → Run workflow → the release branch → tick *Rehearse the Prisma 8
   migration handover*.
2. **The release branch does not move again until `main` has moved to it.** The handover signs
   production at the baseline contract and migrates it to the contract of the commit it runs from,
   through the planned migrations in that commit, and Vercel's build of `main` checks the database
   against the contract of the commit it builds. Write down the release branch's head SHA now.
   The handover in step 1 below and `main` in step 2 must both be that SHA. If they differ in the
   contract, the build fails at `prisma db migrate` (`MIGRATION.SIGNATURE_NOT_IN_GRAPH`) or at
   `prisma db verify`, and the site keeps serving the previous deployment. A commit that changes no
   schema still has the same contract, but take the same SHA anyway rather than reason about it.
3. Supabase's daily backup of the day has completed: Dashboard → Database → Backups. Point-in-time
   recovery is **off** on this project, which is why the handover takes a backup of its own.
4. The photographs handed over match the release. Run
   `node scripts/ops/check-photos.mjs . <release SHA> <site photos folder> <report photos folder>`
   with the folders steps 2 and 5 of *The order* pass to `--pictures`: every file must match, each list
   printing ✓ and the run ending *Every photograph matches.* Any MISSING or MISMATCH line stops the release.

### The order

1. **Run the handover.** Actions → *Ops - Prisma 8 handover* → Run workflow, from
   `release/site-2026-12-24` at the SHA written down above (the run's page shows the commit it ran; check
   it), with action `handover` and confirm `postgres`. Leave the bucket and role
   blank to use the variables. It runs these steps in order, and each one must pass before the next:
   1. **Back production up.** A full logical dump of schema `public`, schema and data, in pg_dump's
      custom format. It is read in one exported snapshot, and every table's rows are counted in that
      same snapshot. The dump is sealed with `DB_BACKUP_KEY` on the runner and uploaded with SSE-S3 to
      `s3://cxa-cms-db-backups/production/YYYY/MM/DD/<time>-<sha256 prefix>.dump.sealed`. The plain dump
      is deleted as soon as it is sealed. The log shows the object's name, its two sha256s, its size and
      the number of tables, and never a row. The row counts stay in a receipt on the runner.
   2. **Check the restore.** It downloads that object again and checks its sha256, then opens it,
      which proves it was neither altered nor sealed under another key. It restores it into an empty
      Postgres 17 on the runner and compares every table's row count with the receipt, and only then
      marks the receipt verified.
   3. **Sign and migrate.** `migrate-database.ts` refuses to sign unless the verified receipt is for
      this same database (host, port, name and oid) and is under an hour old. Then it runs:
      1. this release's last Prisma 7 migrations;
      2. `prisma db sign` at the baseline contract;
      3. `prisma db migrate`: `20261225T0405_craft_family` (`ALTER TABLE crafts ADD COLUMN family text`,
         no default, no backfill; a metadata-only change, so it takes no time on a table of any size);
      4. `prisma db verify` against this release's contract;
      5. it closes the `prisma` schema.
2. **Then move `main` to the release**, to that same SHA. Vercel's production build runs
   `migrate-database.ts` again.
   It finds the database signed and applies Prisma 8's planned migrations only, which is none: the
   handover applied them.
3. **Then write the release's content, in this order.** Run each script first as a preview, without
   `--apply`, and read it through, then run it again with `--apply`. Run them from a checkout of `main`,
   with production's `DATABASE_URL` (and, for each step that takes `--pictures`, the media library's `S3_*`)
   passed on the command line, never from `.env`. They run on Prisma 8, so they come after signing, and each one
   builds on what the one before it leaves.
   1. `npx tsx scripts/fix-content-2026-12-24.ts`: the album, event-subtitle and About FAQ fixes.
   2. `npx tsx scripts/content-2026-12-24-workshops-and-copy.ts --pictures <folder>`: the four Toolkit
      Workshops, their photographs, the Dabu craft and the copy pass. The photographs are not in the
      repository; `<folder>` is where they were handed over.
   3. `npx tsx scripts/content-2026-12-25-about-copy.ts`: the About page's copy.
   4. `npx tsx scripts/content-2026-12-25-research-areas.ts`: each research area's shorter summary and
      its "At a glance" section, which the area page draws as a card. It accepts each summary as it
      stands today or as the workshops script leaves it.
   5. `npx tsx scripts/content-2026-12-25-research-network.ts --pictures <folder>`: the seventeen
      projects behind the Research page's network, each in its research area with its team and their
      roles, and seventeen framed portraits. `<folder>` holds the two photographs cut from the December
      2026 monthly report; two other covers are Workshop 4 photographs, so it comes after step 2. A
      person it names that the database does not hold stops it before anything is written.
   6. `npx tsx scripts/content-2026-12-26-crafts.ts`: the Craft Explorer's crafts. It creates the
      regions they sit in (India › 13 states › 18 districts, each pinned at its headquarters), publishes
      25 crafts with their pictures, and gives Dabu, which step 2 publishes, its region. Every value and
      its source is in `scripts/craft-pages.ts`; the preview prints them craft by craft. Its pictures are
      Toolkit Workshop photographs step 2 imports, found as step 2 finds them, so it comes after step 2:
      a craft whose photographs are not in the media library yet, or Dabu before step 2 has published it,
      is counted as `waits` and nothing of it is written.
   7. `npx tsx scripts/content-2026-12-26-craft-families.ts`: each craft's family, the category plate the
      Craft Explorer groups it under, from the category the Field Repository's live catalogue files it
      under (`lib/crafts/craft-catalogue.ts`, generated from a dated read of it). The preview lists every
      craft with its family and the catalogue craft it matched, and counts any it leaves unset. It needs
      the release's `family` column, and it comes after step 6 so that step 6's crafts get theirs.
      From here on, rolling the handover back needed `--discard N`, where N is every craft with a
      family: 26 once this step had run on production's crafts (Dabu and step 6's 25). The migrations
      applied since have closed that way back altogether. See *The way back*.
   8. `npx tsx scripts/content-2026-12-26-privacy-page.ts`: the Privacy page at `/privacy`, which the
      footer's reference row links to. It publishes the page as a system page, editable in the studio;
      an existing page at that address, or a redirect from it, is reported and left alone. The footer
      link shows a missing page until this has run.
   9. `npx tsx scripts/content-2026-12-26-footer-menu.ts`: the footer menu in the two groups the
      redesigned footer shows, *The Centre* (About, Research areas, Projects, People, Publications) and
      *Archive and news* (Craft Explorer, Gallery, Newsroom, Events, Newsletter). Contact leaves the menu,
      since the footer's contact column and its reference row both link it. It changes the footer only
      while the menu still reads as production's six links; a menu edited in the studio since is reported
      and left alone. It writes one audit entry, *Site menus*, as a studio save does. It comes before
      step 15, which translates the two group titles.
  10. The translations moved to step 15, after the briefs and the pictures, which write English of
      their own. Nothing runs here.
  11. `npx tsx scripts/content-2026-12-26-research-people.ts`: the people on each research area, as the
      owner set them on 26 December 2026. It puts the thirteen Faculty of the People page and Ankit Kumar
      on all three areas, and N C Deepika on *Science and Technology Behind Craft* only, in the list the
      studio's area editor keeps (`ResearchAreaMember`), with one *People shown on …* audit entry per
      area it changes. It adds to each list and keeps whoever is on it already, in their order and with
      their roles; it takes Deepika off any other area's list, and reports, without changing it, a
      project team of Deepika's in another area. It writes no English, so it may run before or after
      step 15, and it changes no search document, so the index is not rebuilt. The Research page's
      drawing and each area's page read the lists; both refresh within five minutes. Run it only once the
      release that threads area lists in the drawing is live: before it, the area pages show the new
      names while the drawing still rings the Faculty. A slug it names that the database does not hold,
      or a Faculty slug that is no longer FACULTY, stops it before anything is written. While no area's
      list holds anyone, as production's area pages suggest, it previews `records: {"changed":3}` and
      `links: {"add":43,"remove":0}`; a second run is `records: {"done":3}`.
  12. Actions → *Ops - Supabase cron* → Run workflow with mode `check` (§3b). It is read-only, and it
      shows both jobs scheduled and answering 2xx.
  13. `npx tsx scripts/content-2026-12-26-project-briefs.ts`: a brief for each of the seventeen projects
      step 5 publishes, written as the project's description below its summary: 90 to 160 words on what
      the project is, why it matters, what it has done and where it stands, with its public link where it
      has one. The preview prints every brief with the sources it is drawn from. It also corrects the
      Toolkit Workshops summary, which gives the fourth workshop as 12–20 November with 10 artisans, to
      12–23 November and thirteen artisans, as the workshop's event and News article have them; it
      changes the summary only while it still reads as step 5 wrote it. It writes no title, tagline or
      picture, and no other summary. Step 15 translates the briefs and the corrected summary; until it
      has run, they show in English in the other languages, and with that summary the whole Toolkit
      Workshops record. A description that is no longer empty is reported and
      left alone, and a project deleted or unpublished since is counted as `missing`. It writes one audit
      entry per change and rebuilds the search index. On production as released, the preview reads
      `records: {"changed":18}`.
  14. `npx tsx scripts/content-2026-12-26-pictures.ts --pictures <folder>`: a cover for every record that
      has none, so no card shows an empty frame: the three research areas, thirteen projects, six crafts
      and two albums. Library photographs are used where the archive holds one; the rest are the
      Centre's own product captures and openly licensed photographs, each with its credit in
      `SOURCES.md`. It also adds one gallery picture to the Mughal and Kangra project, links the two
      workshop booklets to *Toolkit Workshops* and places the Dabu booklet in the documentation area.
      Step 0 of its preview must list every library photograph as `IN LIBRARY`; on production as
      released, the preview ends `Covers to set: 24`. It writes English captions and alt text, so it runs
      after step 13 and before step 15.
  15. `npx tsx scripts/translate-content-2026-12-24.ts`: the translations. **Always the last content
      script that changes translated words**: it translates the English every step above leaves, steps
      13 and 14 included, and run earlier it would translate English that is about to change, rows that
      would never be shown. Step 11 may come before or after it. It translates from the tables it holds,
      which hold every string in all 22 languages: it stops before reading the database if a string it
      holds in Hindi and Bengali lacks any other language. A later release of the same script, with a new
      step's words in its tables, is run again here: it adds only what is new and counts the rest `done`. The preview prints `strings: {…}`, the outcomes in Hindi and Bengali, then
      `of which text blocks: {…}`, the paragraphs of the pages' text blocks among them, and closes each
      language with one line counting what it adds, revises, has done, skips and misses. Read the
      `MISSING` lines through before `--apply`: each is English that changed after the tables were
      written (an edit since, or a step above that has not run), and it shows in English until it is
      translated. It is the one step that rewrites a stored
      translation: one that holds, word for word, a wording an earlier run of it wrote and its
      `REVISIONS` list has since corrected is `REVISE`d, with an UPDATE audit entry, but only while
      every audit entry of the row is the script's own and the row is still as the run read it. Any
      other difference, a studio save back to the earlier words included, is `SKIPPED` and left alone;
      a row that holds the earlier words and is still left alone says why on its `SKIPPED` line.
      `--needed <file>` runs the preview and also writes to `<file>` every English string no table
      holds, with where each shows, for the translators.
  16. `npx tsx scripts/content-2026-12-26-home-showcases.ts`: the two home page blocks that showed an
      empty box. *What is on* lists events still to come only, and production has none, so it said "No
      upcoming events at the moment"; it now lists every event (`when: "all"`), still to come first, and
      the latest workshops while nothing is on. *Working with* shows partner records, and production has
      none (the Office of the Development Commissioner (Handicrafts) is in the footer instead), so it said
      "No partners to show yet"; it is hidden while no partner is shown, and an editor shows it again in
      the studio once partners are added. It writes no English, so it needs no translation, and one audit
      entry per block. On production as released, the preview reads `records: {"changed":2}`.
  17. `npx tsx scripts/project-order-2026-12-26.ts --first <slug>,<slug>,…`: the order of projects on the
      public site, as the owner sets it. The projects named in `--first` go to the top in that order, and
      every other project follows in the order the site shows now; all of them are numbered from 0 in one
      statement, with one *The order of projects* audit entry, as a drag on *Projects › Order on the site*
      does. The preview prints the order now and the order it would write. A slug that names no project,
      or one in the recycle bin, stops it before anything is written. It writes no English and no search
      document. Until it runs, the Projects page follows the numbers step 5 gave its seventeen projects,
      0 to 16 in that script's own order, and any other project's number is 0 unless an editor set one.
      A second run is `records: {"done":1}`.
  18. `npx tsx scripts/content-2026-12-26-report-pictures.ts --pictures <folder>`: the ten pictures the
      records of steps 19 and 20 open on, for what the two reports to the Office of the Development
      Commissioner (Handicrafts) of November and December 2026 add to the site. One is cut from the
      November report, five are captures of the Centre's public tools, three come from the museums'
      own repositories and one is the Commons photograph of the Bishnupur temples the site already
      bundles. Each picture's alt text, caption, credit and source is in
      `scripts/report-content-2026-12.ts`, and each is checked against its sha256 before it is imported.
      It only imports: steps 19 and 20 set the covers. `<folder>` is where the pictures were handed
      over. Without it, or with a picture missing or altered, nothing is imported and each such picture
      counts as `missing`. It writes English alt text and captions, so step 15 runs again after it. On
      production as released, the preview reads `records: {"changed":10}`.
  19. `npx tsx scripts/content-2026-12-26-report-projects.ts`: four new projects, published with their
      cover and team (*Craft repository*, *The Centre's website*, *Immersive Episteme* and *Design
      co-creation tools*), the three new virtual museums as drafts (*The Carved Mountain*, *The Great
      Bell* and *Sutradhar*) with everything a published project has, so that publishing one later is a
      single switch in the studio, and seven changes to published projects' summaries and descriptions
      (*Craft Setu*, *Virtual galleries* twice, *Digital learning platform*, *Market and trend signals*,
      *Artform classifier and image validator* and *Kala Vigyan*). Each change is written only while the
      field still reads as production held it on 26 December 2026; one edited since is reported and left
      alone. A project whose new cover step 18 has not yet imported is counted as `waits` and not
      written. No published text links a draft. The new projects take the numbers 17 to 23, after the
      seventeen that step 17 numbers 0 to 16; running step 17 again places them as the owner sets. It
      writes English, so step 15 runs again after it. On production as released, the preview reads
      `records: {"changed":14}`.
  20. `npx tsx scripts/content-2026-12-26-report-events-and-news.ts`: the 3rd Field Visit to Bankura
      (3–4 October 2026) as a past event, a paragraph in the 4th Toolkit Workshop's event on the NIFT
      expert, the designers who joined online, the two-day interaction and the exhibition, and five News
      articles: QalaConnect on the web, the first two prototypes sent to artisans, the stone toolkit and
      process documents, Craft Setu in December, and the craft market across the three verticals. The
      workshop's dates and its thirteen artisans stay as the Field Repository's records give them. It
      comes after steps 18 and 19, since the articles link the projects step 19 changes and open on
      pictures step 18 imports. It writes English, so step 15 runs again after it. On production as
      released, the preview reads `records: {"changed":7}`.
  21. `npx tsx scripts/content-2026-12-26-report-people.ts`: Bikramjit Das, Subham Mondal and Nandini
      Talukder on the lists of *Toolkit Research, Assessment and Augmentation* and *Craft Process and
      Traditional Knowledge Documentation*, after the people already there and with no role, as every
      member of an area list has; and Ankit Kumar's *Immersive Episteme* credit moved off *Digital
      learning platform* once step 19 has published *Immersive Episteme* with him on it. Until then
      the move is counted as `waits`, and nothing else waits on it. It writes no English. Before step
      19 has run, the preview reads `records: {"changed":2,"waits":1}`; after it, `{"changed":3}`.
  22. `npx tsx scripts/content-2026-12-26-home-projects.ts`: the home page's *Work in progress* block
      shows Kala Vigyan, Field Repository and Design Repository, in that order, as the owner set on 26
      December 2026. It turns the block from "The most recent" (`mode: "latest"`) to "Exactly these, in
      this order" (`mode: "manual"`) with the three projects' ids, found by slug, and keeps its limit
      of 3. The preview lists the three with the cover each card shows. A project that is not
      published stops it, since a hand-picked block leaves such a project out (`missing`); a block
      edited since, anything but `latest` with nothing chosen, is reported and left alone. It writes no
      English and one audit entry. From then on an editor changes which projects show, and their
      order, on the home page's *Current projects* block in *Pages*, and a card's picture is the
      project's cover, set on the project's screen under *Cover picture and placement*. On production
      as released, the preview reads `records: {"changed":1}`; a second run is `records: {"done":1}`.
  23. `npx tsx scripts/news-order-2026-12-26.ts --last the-1st-toolkit-workshop-documented-six-wood-carving-traditions`:
      the order of the News page. The release adds `posts.sortOrder` (Prisma 8 migration
      `20261226T1814_post_sort_order`, `ADD COLUMN "sortOrder" int4 DEFAULT 0 NOT NULL`, applied by the
      production build), and every article starts at 0, so until this runs the page reads exactly as
      before. It numbers every article from 0 in the order the page shows now, with the 1st Toolkit
      Workshop's article moved to the bottom, below the 2nd, 3rd and 4th workshops' articles and the
      September announcement of the 3rd, as the owner asked. No date changes. It writes one *The order
      of news* audit entry, as a drag on *News › Order on the site* does, where an editor sets the
      order from then on. `--first slug,…` puts articles at the top the same way. Before the release
      is live it counts `waits` and writes nothing; a slug that names no article stops it. It writes no
      English and no search document. Production's articles of 26 December 2026 lead to a preview that
      renumbers 10 articles, 2 of which change place, and reads `records: {"changed":1}`; this is worked
      out from those rows, since the column does not exist until the release does. A second run is
      `records: {"done":1}`.
  24. `npx tsx scripts/content-2026-12-27-workshop-report-dates.ts`: the publication month of the first
      two Toolkit Workshop reports, so the Second's report sits above the First's on *Publications* and
      on the *Toolkit Workshops* project page, as the owner asked on 27 December 2026. Both had a year
      and no month, so within 2026 they fell back to their titles. Each month is read from the start of
      the workshop the report covers, in the Centre's zone: the 1st, on wood carving (event
      `the-first-craft-toolkit-workshop-on-wood-carving-traditions-of-india`), began on 25 March 2026
      and the 2nd, on cane, bamboo and hand block printing (event
      `bamboo-cane-craft-and-hand-block-printing-sristi-o-anusandhan`), on 17 June 2026. The year is
      compulsory and both already carry 2026; a year that differs from its workshop's is reported and
      left alone, as is a month set since. The release also makes *Publications*, a person's page and a
      publication's list of others from its year order by month within a year, as the project page and a
      publications block already did, so on *Publications* the step has its effect only once the release
      is live. The two other 2026 publications have no month, so they now follow the two reports. Each
      report's own page then gives its month, March and June 2026, and its generated BibTeX gains
      `month`. It writes one audit entry per report, no English and no search document, since the search
      summary carries only the year. On production as released, the preview reads
      `records: {"changed":2}`; a second run is `records: {"done":2}`.
  25. `npx tsx scripts/content-2026-12-27-pictures.ts --pictures <folder>`: the six pictures step 27
      opens projects on. Two are the Field Repository's *Data* screen and the Design Repository's
      dashboard, taken from the screen captures each portal's release check made on 25 December 2026 and
      cropped so that no record, name or count of a person shows; four are captures of KalaVigyan's atlas
      map, the Hand Block Printing exhibition, Immersive Episteme's *Method* and the Pottery Shape Maker's
      studio. Each picture's alt text, caption, credit and source is in `scripts/content-2026-12-27.ts`,
      and each is checked against its sha256 before it is imported, through the import step 18 uses
      (`scripts/picture-import.ts`). It only imports. Without `<folder>`, or with a picture missing or
      altered, nothing is imported and each such picture counts as `missing`. It writes English alt text
      and captions, so step 15 runs again after it. On production as released, the preview reads
      `records: {"changed":6}`.
  26. `npx tsx scripts/content-2026-12-27-second-workshop.ts`: the 2nd Toolkit Workshop's event,
      rebuilt in place to the pattern of the 3rd and 4th: the title *Shristi O Anusandhan: 2nd Toolkit
      Workshop on Cane, Bamboo and Hand Block Printing*, a two-sentence summary, the ABIF Building as its
      venue with the map point the Contact page uses, and a five-paragraph description (organisers,
      artisans, interviews and exhibition, the Field Repository app and the workshop's two prototypes,
      then links to its article, album and report). Its address stays
      `/events/bamboo-cane-craft-and-hand-block-printing-sristi-o-anusandhan`, which the Dabu craft and
      the workshop's article link, and so do its dates and cover. It writes only while the title,
      summary, venue, address and description still read as production held them on 25 December 2026
      and no map point is set; an event edited since is reported and left alone. The preview prints every
      field before and after, and the source of every fact. It writes English, so step 15 runs again
      after it. On production as released, the preview reads `records: {"changed":1}`.
  27. `npx tsx scripts/content-2026-12-27-covers.ts`: nine project covers replaced by a picture of the
      work itself: *Field Repository*, *Design Repository*, *Kala Vigyan*, *Virtual galleries*,
      *Immersive Episteme*, *Market and trend signals*, *QalaConnect*, *Craft Setu* and *Design
      co-creation tools*. Three use captures step 18 imported; six use step 25's. A cover is changed only
      while it is still the picture the script names, by checksum, and has no per-screen framing; one
      changed since is reported and left alone. A cover whose new picture is not in the media library yet
      is counted as `waits` and not changed. The pictures it replaces stay in the media library. It writes
      no English. Before step 25 has run, the preview reads `records: {"waits":6,"changed":3}`; after it,
      `{"changed":9}`.
  28. `npx tsx scripts/content-2026-12-27-about-faq.ts`: the About page's questions and answers, from
      five to twenty-nine. The five stay word for word, the first opening the list and the last three
      closing it; the twenty-four new ones cover the Centre's start, sponsor and leadership, its verticals,
      the Toolkit Workshops, their crafts, artisans and records, the field visits, the prototypes and the
      stone toolkit, each project a visitor meets, privacy, the Gallery, the Craft Explorer and the
      site's languages. Each answer comes from the site or the two reports, and the preview prints its
      source. It writes only while the block still holds the five questions as production held them on
      25 December 2026. It writes English, so step 15 runs again after it. On production as released, the
      preview reads `records: {"changed":1}`.
  29. `npx tsx scripts/content-2026-12-27-map-directions.ts`: the Google Maps link to the Centre
      (`https://maps.app.goo.gl/X8r34kjNdGZS3bD87`, A B I F, IIT Kharagpur) as the Contact page's
      directions link, in the contact settings (`contact.mapLink`, *Link to directions* in the studio). It
      fills only an empty link, and only while the pin is within about 200 m of 22.3132798, 87.3136668;
      anything else is reported and left alone. It writes no English.
  30. `npx tsx scripts/content-2026-12-27-faq-open-several.ts`: every questions-and-answers block keeps
      several answers open at once, as the owner asked on 27 December 2026: the list starts closed and a
      reader keeps adding to what is open. It turns on the block's *Let several answers stay open at
      once* switch (`allowMultipleOpen`) on every FAQ block of a page that is not deleted, and changes nothing
      else in the payload; a block whose payload does not parse is reported and left alone. It writes no
      English. On production as released there is one such block, the About page's, and the preview
      reads `records: {"changed":1}`.
  31. `npx tsx scripts/content-2026-12-27-workshop-2-traditions.ts`: the 2nd Toolkit Workshop's article
      says its sixteen artisans came from nine traditions, the figure the owner chose on 27 December 2026.
      It changes that one sentence and leaves an edited one alone. It writes English, so step 15 runs
      again after it. On production as released, the preview reads `records: {"changed":1}`.
  32. `npx tsx scripts/content-2026-12-27-workshop-2-list.ts`: the same article's list names its nine
      traditions, as the owner asked on 27 December 2026. Its last entry, which joined Uttarakhand's cane
      and bamboo craft with Jammu's, becomes two entries worded as their neighbours are; no artisan, place
      or fact changes. It writes only while the list holds that entry once, as production held it on
      27 December 2026, and leaves an edited list alone. It writes English, so step 15 runs again after
      it: the article's English changes, so step 15 adds its translations afresh (`ADD`) and the rows
      stored for the joined list are no longer read. On production as released, the preview reads
      `records: {"changed":1}`.
  33. `npx tsx scripts/content-2026-12-27-walkthroughs.ts --pictures <folder>`: every virtual walkthrough
      becomes a project of its own, as the owner asked on 27 December 2026. It imports four captures,
      publishes six projects and *The Carved Mountain* (a draft until now), then archives the shared
      *Virtual galleries* project and redirects its address to the Projects page. *The Great Bell* stays a
      draft, because it has no public site. The shared project stays until every new page is written. It
      writes English, so step 15 runs again after it.
  34. `npx tsx scripts/project-order-2026-12-26.ts --first kala-vigyan,field-repository,design-repository,craft-repository,hand-block-printing-gallery,clay-traditions-pavilion,the-carved-mountain,3d-heritage-gallery,indian-handicrafts-gallery,indian-heritage-virtual-gallery,kallakurichi-wood-carving-walkthrough`:
      the order the owner chose on 27 December 2026, KalaVigyan first, then the Field Repository and the
      Design Repository, with the walkthroughs together after the craft repository. From then on an editor
      keeps the order, in the studio's Settings or under Projects.
  35. `npx tsx scripts/content-2026-12-27-faq-walkthroughs.ts`: the About page's answer on walking through a
      gallery online points at the walkthroughs' own pages. One sentence changes, so step 15 runs again
      after it.
  36. `npx tsx scripts/content-2026-12-27-vectorisation.ts --pictures <folder>`: Image vectorisation as a
      project of its own, by Ankit Kumar and N C Deepika, under Science and Technology Behind Craft, with a
      carved block and its traced drawing as the cover. Then step 34 again with `image-vectorisation` after
      the walkthroughs, and step 15 once its translations are in the script.
  37. No step: the number was not used. Nothing runs here.
  38. `npx tsx scripts/content-2026-12-28-workshop-venues.ts`: the 2nd Toolkit Workshop's two places, as
      the owner said on 28 December 2026: the inauguration and the exhibition at RMSoEE, the workshop
      itself in the ABIF Building. The album's place names both, and the event and the article each gain one
      paragraph; the event's venue and map point stay. The 1st workshop's event no longer opens with the
      same paragraph twice: its summary becomes one sentence. It writes English, so step 15 runs again
      after it. On production as released, the preview reads `records: {"changed":4}`.
  39. The Great Bell, public since its museum opened at https://great-bell.vercel.app on 29 December 2026.
      `npx tsx scripts/content-2026-12-29-great-bell.ts --pictures <folder>` imports its cover and brings the
      draft's summary and text up to the museum as it opened; the order script of step 34 puts it after
      *The Carved Mountain*; step 15 with `--draft the-great-bell` translates it while it is still a draft;
      then the same script with `--publish` makes it public.
  40. `npx tsx scripts/content-2026-12-29-walkthrough-covers.ts --pictures <folder>`: the covers the owner asked
      for on 29 December 2026, The Great Bell at evening and the stepwell of *The Carved Mountain*, and a link
      from the stone museum's page to the metal one's. Then the order script of step 34 with
      `--first kala-vigyan,field-repository,design-repository,craft-repository,the-great-bell,the-carved-mountain,clay-traditions-pavilion,hand-block-printing-gallery`,
      the newest walkthrough first, and step 15. After it, step 39 reports the bell's cover as edited and
      leaves it alone.

   Every one of these scripts previews every change it would make (`WOULD …`) and writes nothing
   without `--apply`. A record already in its new state is counted as `done` in the closing tally
   (`records: {…}`, or `strings: {…}` for the translations), so a second run, or an `--apply` after an
   interrupted one, writes nothing it already wrote. A record edited since a script was written is
   reported (`SKIPPED`, counted as `conflict`) and left alone; step 15's `REVISE` rewrites only its own
   earlier words, never an edit. A script added to this list must behave the same way.

The site stays up and unchanged the whole time before step 2. The previous release runs on Prisma 7,
which never reads the `prisma` schema and selects the columns it knows by name, so `crafts.family` is
invisible to it; this release's Prisma 7 migrations and its Prisma 8 migration only add to the
database. The rehearsal proves it: the previous release deploys (`prisma migrate deploy`, seed, build)
and passes `smoke` and `leak-check` on the handed-over database, column and schema `prisma` included,
and again after the roll-back.

### What signing creates

Schema `prisma`, holding four tables:

- `signatures`: the contract's storage hash the database was signed with;
- `config`;
- `ledger`: one row for each migration Prisma 8 applies. Signing writes one in Prisma's own space
  `_prisma`: `20261126T1200_create_prisma_tables`, which created these four tables. The handover's
  `prisma db migrate` wrote one in the application's space, `app`: `20261225T0405_craft_family`. The
  production builds of 27 December 2026 added `20261226T1814_post_sort_order` and
  `20261227T0703_person_profile_order`;
- `contract`: the signed contract, keyed by its storage hash.

Every one of these tables has row-level security. `anon`, `authenticated` and PUBLIC have no
privilege on the schema or on anything in it. In schema `public` the handover's only change was its planned
migration's, the column `crafts.family`, and `_prisma_migrations` is kept as it was.

### How to tell it worked

The handover run's log shows, in order:

- `✓ backup taken: s3://cxa-cms-db-backups/production/…`, with the key fingerprint `3071d8c59701`;
- `✓ backup verified: … all N tables hold exactly the rows counted in the dump's snapshot`;
- `Database: not signed by Prisma 8 yet. … signs at the baseline contract (20261224T2333_baseline, 9324a551) …`;
- `Backup before signing: s3://… (sha256 …), verified …`;
- the four Prisma steps, each successful: `db sign --contract 9324a551…`, then `db migrate` applying
  `20261225T0405_craft_family`, then `db verify`;
- `✓ schema prisma: row-level security on all 4 table(s); no privilege for anon, authenticated, PUBLIC.`

The next production build's log shows `Database: signed by Prisma 8. Applying Prisma 8's planned
migrations only.`, followed by a successful `prisma db verify`.

### The way back

⚠ **On production this way back is closed.** Prisma 8 has applied two migrations there that `REVERSIBLE`
does not list, `20261226T1814_post_sort_order` and `20261227T0703_person_profile_order`, so the
`roll-back` action refuses and changes nothing. A code fault is undone by promoting an earlier
deployment that runs on Prisma 8. One built before the newest planned migration logs a `CONTRACT.*` warning,
because the database is signed with a later contract (`lib/database.ts`); the check blocks no query. The handover itself can only be undone from its backup (*Restoring the
backup*), which the bucket deletes 30 days after its upload on 25 December 2026. What follows is how
the roll-back worked while it was open, and how it still works on a database signed at the handover's
own contract.

**While Prisma 8 has applied only the handover release's planned migrations** (every `prisma.ledger` row in
space `app` is one `scripts/ops/roll-back-handover.ts` lists in `REVERSIBLE`), going back means taking
those migrations back, newest first, and dropping the `prisma` schema. Prisma 7 then runs exactly as it
did:

1. **If the release is live** (main has moved), first take it out of service. In Vercel, go to
   Deployments, open the previous production deployment and choose Instant Rollback, or promote it.
   ⚠ After a rollback, Vercel **stops assigning the production domains to new deployments**. When the
   fixed release is ready, undo the rollback or promote its deployment, or it will build and never
   serve. If the handover failed before main moved, skip this step: the live site was never affected.
2. **Run** *Ops - Prisma 8 handover* with action `roll-back` and confirm `postgres`. It runs
   `scripts/ops/roll-back-handover.ts` under the deploy step's lock. In one transaction it drops the
   column `crafts.family` (taking `20261225T0405_craft_family` back) and the `prisma` schema
   (signatures, config, ledger, contract), and proves `_prisma_migrations` was not touched. The log
   shows `↩ 20261225T0405_craft_family taken back.`, `✓ schema prisma dropped (tables: …)` and
   `✓ _prisma_migrations unchanged: N rows, md5 …`.
   ⚠ **If any craft has a family**, the run refuses and says how many (`Pass --discard N …`): those
   values are in no backup, because the backup predates the column. After the release's content has
   run, that is every craft the families script (*The order*, 3.7) gave a family, 26 at the release,
   plus any an editor has set since. Run it again with `discard` set to that number only if losing them
   is acceptable, or write them down first; the families script gives them back when it runs again.
3. **To try again**, fix the release and run the handover again. It takes a fresh backup.

What stays after a roll-back is this release's Prisma 7 migrations, the row-level-security one
included. They only add to the database, and the previous release runs on them.

**After the rehearsal** has signed, migrated, run the release and rolled back, the database is exactly
as Prisma 7 left it. These are all compared and found identical:

- every object in the schema dump;
- every policy, index, row-level-security flag and grant;
- every default privilege, extension and event trigger;
- `_prisma_migrations`, row for row.

They are still identical after main's own `prisma migrate deploy` (main is still on Prisma 7 then),
seed, `smoke` and `leak-check` run on it.

The rehearsal also gives a craft a family after the release has run, and proves the roll-back refuses
without `--discard 1` and changes nothing when it refuses.

**Once `prisma.ledger` has a row for space `app` that `REVERSIBLE` does not list** (a migration from a
later release), the roll-back refuses: dropping the schema would leave that migration's changes
behind, unrecorded. The way back from there is the backup.

### Restoring the backup

The backup is the last resort: restoring it loses every change made since it was taken. The two
backup roles work only inside their workflows, so restoring needs an administrator's AWS
credentials for the account.

```bash
aws s3 cp s3://cxa-cms-db-backups/production/<…>.dump.sealed backup.dump.sealed --region ap-south-1
export DB_BACKUP_KEY="$(MSYS_NO_PATHCONV=1 aws ssm get-parameter --name /cxa-cms/db-backup-key \
  --with-decryption --region ap-south-1 --query Parameter.Value --output text)"
npx tsx scripts/ops/backup-database.ts open --sealed backup.dump.sealed --out backup.dump
pg_restore --list backup.dump | head                     # a pg_dump custom-format file of schema public
```

`open` refuses a file that was altered or sealed under another key. The dump holds the site's
personal data:

- keep it on an encrypted disk;
- never attach it to an issue or an Actions run;
- delete it and the sealed copy when the restore is done.

To restore into production, use Postgres 17's `pg_restore` over the session pooler (port 5432):

1. **Stop deploys.**
2. **Drop schema `prisma`.** The backup predates signing.
3. **Run** `pg_restore --clean --if-exists --no-owner --single-transaction --dbname "<session URL>"
   backup.dump`. Keep the ACLs (no `--no-acl`), so the grants the Data API lockdown left are restored
   with the tables (§5).
4. **Run the handover again** before the next deploy.

Restoring into a new database first, and pointing `DATABASE_URL` at it once checked, is the safer
order when time allows.

## 13. Google Search Console

The URL-prefix property `https://aicraft.iitkgp.ac.in/` is verified by the file
`public/google402295109736833a.html`: **delete it and the property loses its verification**. The
sitemap is submitted there. Its owners are the owner's Google account and the service account
`search-console` in the `cxa-craftecosystem-1` Google Cloud project, which the owner's account can act
as (`roles/iam.serviceAccountTokenCreator`) to use the Search Console API from `gcloud` without a
browser sign-in.
