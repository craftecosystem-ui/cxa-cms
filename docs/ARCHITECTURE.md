# Architecture

How this application is put together, and **why** each seam is where it is. It is the map you want
before your first change; it is not a tutorial and it is not a substitute for the header comment on
the file you are about to edit — every module here carries one, and where this document and that
comment disagree, **the comment is right**, because it lives next to the code.

Five documents already exist and this one deliberately does not repeat them:

| Read that instead | For |
|---|---|
| [`CONTRACT.md`](./CONTRACT.md) | The rules a file must obey — colour, motion, accessibility, z-index, `cn()`, permissions. Non-negotiable. |
| [`DEPLOYMENT.md`](./DEPLOYMENT.md) | Getting it running on Vercel or in a container; every `vercel.json` key; the two database URLs. |
| [`OPERATIONS.md`](./OPERATIONS.md) | Bucket CORS, environment variables whose absence is *silent*, backups, the verification suite. |
| [`SIGN-IN.md`](./SIGN-IN.md) | The studio access list as an administrator experiences it — adding, revoking, the master-admin rule. |
| [`OUTSTANDING.md`](./OUTSTANDING.md) | What is still open (its *Open* section), what was once broken, and what now prevents each class of it recurring. The *shape* of the failures is why the checks in §6.5 exist. |

Two companions sit beside this one: [`DATA-MODEL.md`](./DATA-MODEL.md) for the entities and their
relationships, and [`REQUEST-LIFECYCLE.md`](./REQUEST-LIFECYCLE.md) for what happens between a
keystroke and a row.

---

## 1. System context

One Next.js 16 application (App Router, React 19), one PostgreSQL database reached through Prisma,
one S3-compatible object store, and Amazon SES for the mail it sends (newsletter issues and password
links). There is no second application service, no queue broker, no cache tier and no search engine —
and every one of those absences is a decision recorded below rather than a gap. The newsletter's
outbox is a table, drained by a cron route. One page reads another of the Centre's sites: About asks
KalaVigyan's public API how many crafts it holds in each family, keeps the answer for an hour and shows
the last known counts when it cannot be reached (`lib/crafts/kalavigyan-counts.ts`).

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart LR
    subgraph clients["Who talks to it"]
        reader["Reader<br/>public site"]
        editor["Editor<br/>the studio"]
        crawler["Crawler<br/>sitemap, feeds, OG"]
        sched["Scheduler<br/>pg_cron, GitHub Actions, Vercel Cron"]
    end

    app["Next.js application<br/>app/(site) · app/studio · app/api"]

    subgraph stores["State"]
        pg[("PostgreSQL 17<br/>Prisma 8 on node-postgres")]
        s3[("S3-compatible object store<br/>originals + derivatives")]
    end

    ses["Amazon SES<br/>newsletter + password links"]

    cdn["Public object base<br/>NEXT_PUBLIC_CDN_URL"]

    reader --> app
    editor --> app
    crawler --> app
    sched -->|"Bearer CRON_SECRET or<br/>NEWSLETTER_DRAIN_SECRET"| app

    app -->|"Prisma, pooled"| pg
    app -->|"SigV4: presign, HEAD, PUT, DELETE"| s3
    reader -.->|"image bytes, never through the app"| cdn
    editor -.->|"presigned PUT, bytes never touch the app"| cdn
    cdn --- s3
    app -->|"SendEmail, from the verified domain"| ses
```

**Two arrows are dotted, and they are the load-bearing ones.** Image bytes and upload bytes never
pass through the application server. A reader's `<img>` resolves to `NEXT_PUBLIC_CDN_URL/<object
key>` (`publicObjectUrl` in `lib/media/url.ts`) and an editor's upload is a signed `PUT` straight at
the store (`lib/client/upload.ts`). That is what makes a 200 MB video upload possible at all inside a
serverless function, and it is also why the bucket's CORS policy — not the application — decides
whether uploads work (`OPERATIONS.md` §1).

### 1.1 The two live deployment targets

Both are supported, both are documented in `DEPLOYMENT.md`, and the code is identical on both. What
differs is how many copies of the process exist, and therefore what in-process state means.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart TB
    subgraph vercel["Vercel — serverless"]
        vfn["N short-lived function instances, bom1 (Mumbai)<br/>N changes with traffic"]
        vcron["vercel.json crons<br/>/api/cron/purge, 03:17 UTC daily<br/>/api/cron/publish, 03:29 UTC daily<br/>/api/cron/logs-archive, 03:41 UTC daily<br/>/api/cron/newsletter-drain, 03:53 UTC daily"]
        pgc["Supabase pg_cron + pg_net, */5 * * * *<br/>→ /api/cron/publish<br/>→ /api/cron/newsletter-drain"]
        gha["GitHub Actions 'Heartbeat'<br/>psql select 1, a health check only"]
        ghn["GitHub Actions 'Newsletter drain'<br/>*/5 * * * * requested<br/>→ /api/cron/newsletter-drain"]
        vdb[("Supabase Postgres 17, ap-south-1<br/>DATABASE_URL: transaction pooler :6543<br/>DIRECT_DATABASE_URL: session pooler :5432, migrations")]
        vs3[("S3 / R2 / B2")]
        vfn --> vdb
        vfn --> vs3
        vcron --> vfn
        pgc --> vfn
        ghn --> vfn
        gha -.->|"select 1"| vdb
    end

    subgraph docker["Docker Compose — one long-lived process"]
        dapp["app<br/>next start, standalone output"]
        dmig["migrate<br/>one-shot: migrate-database.ts + seed"]
        dpg[("postgres:17-alpine<br/>host port 55432")]
        dminio[("minio (silo, a MinIO fork)<br/>:9000 API, :9001 console")]
        dinit["minio-init<br/>creates bucket + GetObject-only policy"]
        dmig --> dpg
        dinit --> dminio
        dapp --> dpg
        dapp --> dminio
    end
```

Three consequences of that split are worth carrying in your head, because each has bitten:

- **In-process state is per instance on Vercel and global in the container.** Two features rely on a
  `Map` on `globalThis` and both say so in their own headers: the live-preview draft store
  (`lib/pages/preview-draft.ts`) and the rate limiter's default bucket (`lib/ratelimit.ts`; the
  newsletter sign-up limit counts in Postgres instead, `lib/ratelimit-postgres.ts`). On
  Vercel the builder's `PUT` and the preview's `GET` can land on different instances, so the preview
  falls back to the last saved page **and renders `PREVIEW_DRAFT_FALLBACK_NOTICE` saying so**. A
  degradation that is announced is acceptable; a silent one is not. `lib/runtime.ts` computes which
  world it is in (`runtimeKind()`) and prints the warnings into Studio → Settings → Diagnostics.
- **The two MinIO addresses are not a mistake.** The server reaches storage at `http://minio:9000`
  over the compose network; the browser must be given `http://localhost:9000`. SigV4 signs the `Host`
  header, so a URL cannot be rewritten after signing — `signer()` in `lib/storage/client.ts` builds a
  *second* `S3Client` configured with `S3_PUBLIC_ENDPOINT` so the signature covers the host the
  browser will actually send. Rewriting instead yields `SignatureDoesNotMatch`, which reads as a
  credentials problem and costs an afternoon in IAM.
- **`output: "standalone"` is switched on only in the container build** (`Dockerfile`, builder
  stage). Vercel does its own output handling; see `DEPLOYMENT.md` §2.2.

### 1.2 Route groups, and the one place a request is intercepted

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart LR
    req(["Request"]) --> mw{"proxy.ts<br/>matcher: /studio, /studio/*, /api/studio/*"}
    mw -->|"no match — the whole public site"| site["app/(site)/**<br/>ISR, mostly 300s"]
    mw -->|"match"| door["The studio door<br/>verify access token with jose, no database"]
    door -->|"valid"| studio["app/studio/**<br/>force-dynamic"]
    door -->|"no token, refresh cookie, real navigation"| refresh["307 → /api/auth/refresh?next=…"]
    door -->|"no token, /api/studio/*"| json401["401 JSON in ApiErrorBody shape"]
    door -->|"nothing left"| login["307 → /studio/login?next=…"]
```

**The proxy stays off the database, and that decides what it may import.** `proxy.ts` is Next 16's
name for what was `middleware.ts`, and its runtime is Node.js (the Edge runtime is not offered to a
proxy). `jose` verifies the access token with WebCrypto. Prisma could run there now and still must
not: the door stands in front of every studio request, prefetches included, and a database round
trip there would be paid on each of them for a question the signed token already answers. So
`proxy.ts` never imports `lib/db.ts` — nor `lib/api.ts`, `lib/audit.ts` or `lib/auth/current-user.ts`,
which pull it in transitively. That is why its 401 body is written out by hand and must stay
byte-compatible with `ApiErrorBody`.

**The token's `role` claim is for routing only.** A token minted before a demotion stays valid for up
to its 30-minute TTL, so every read and every write inside the studio re-reads the authoritative role
from the database through `requireUser()` / `requireRole()` / `requireCapability()` in
`lib/auth/current-user.ts`. Gating a capability on `claims.role` in the proxy would build a
permission that is up to half an hour out of date.

**Publishing is immediate.** Public pages are cached snapshots with a five-minute `revalidate` window,
and every successful studio write that a visitor could see marks them all stale, so the next request
renders each one fresh (docs/REQUEST-LIFECYCLE.md §1.6). The window remains only for what changes with
the clock.

**A page downloads only the client code of the blocks it renders:** each block's interactive pieces
are code-split through `components/sections/lazy-islands.tsx` (contract §9).

**The public site is never touched by the proxy**, and that is what makes ISR work at all — and also
why `next.config.ts` ships a deliberately partial Content-Security-Policy with no `script-src`: a
meaningful one needs per-request nonces, and getting a nonce to the pre-paint theme boot
(`lib/preferences.ts`, a blocking inline script that is the first child of `<body>`) would mean
routing every public request through the proxy. An honest gap beats a decorative header with
`'unsafe-inline'` in it.

---

## 2. The section rendering pipeline

This is the heart of the CMS and it deserves the most space. **A page is not a file.** A `Page` row
owns routing, SEO and publication state; its content is an ordered list of `PageSection` rows, each
one a `SectionType` plus a JSON payload. `app/(site)/[...slug]/page.tsx` serves every studio page no
code route owns, such as `/privacy`, out of the same builder, and `app/(site)/page.tsx` —
the homepage — is a `Page` row whose slug is the empty string.

Adding a block type is **five files and no migration**: a value in the Prisma `SectionType` enum, a
Zod schema in `lib/sections/schema.ts`, a palette entry in `lib/sections/registry.ts`, a renderer in
`components/sections/`, and an editor form in `components/studio/sections/`. There are 33 of them
today.

### 2.1 The pipeline, end to end

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart TB
    db[("page_sections<br/>type · position · data JSON · isVisible")]
    db --> read["getPublishedPage(slug)<br/>lib/pages.ts — React cache()"]

    read --> resolve["resolveSectionData(sections)<br/>lib/sections/resolve.ts"]
    read --> render["#lt;SectionRenderer sections resolved /#gt;"]

    subgraph resolvebox["ONE batched pass — the only module that turns a curation mode into SQL"]
        direction TB
        r1["parseSectionData(type, data) per block<br/>a block that fails to parse is skipped here"]
        r2["plan: per-type Plan lists + a Set of media ids + a Set of census metrics"]
        r3["dedupe by groupKey = mode + auxiliary filters<br/>take the largest limit, slice per block"]
        r4["one Promise.all over the batch<br/>one `now` for every statement"]
        r5["ResolvedSectionData:<br/>11 Maps keyed by section id + media Record + census"]
        r1 --> r2 --> r3 --> r4 --> r5
    end
    resolve --> resolvebox

    subgraph renderbox["Dispatch — components/sections/SectionRenderer.tsx"]
        direction TB
        s1["parseSectionData(type, data) again, per block"]
        s2{"parses?"}
        s3["RENDERERS[type] — a typed map, not a switch"]
        s4["EXTRAS[type] — which resolved Map this type reads"]
        s5["dev: outlined error card naming section, type, id, message<br/>prod: renders NOTHING, logs server-side"]
        s1 --> s2
        s2 -->|yes| s3 --> s4
        s2 -->|no, or type unknown to this deployment| s5
    end
    render --> renderbox
    r5 -.->|"rows, total, droppedIds"| s4
    s4 --> html(["HTML"])
```

**Why the payload is parsed twice.** The resolver parses to decide what to fetch; the renderer parses
to decide what to draw. They are two different questions asked at two different moments, and both
must fail closed. Zod strips unknown keys and fills every default on the way through, so the second
parse is cheap and its result is the value the renderer is typed against.

### 2.2 The four corners, and why none of them can drift

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart LR
    enum["SectionType<br/>prisma/contract.prisma"]
    schemas["SECTION_SCHEMAS<br/>lib/sections/schema.ts<br/>satisfies Record#lt;SectionType, ZodTypeAny#gt;"]
    registry["SECTION_REGISTRY<br/>lib/sections/registry.ts<br/>satisfies Record#lt;SectionType, SectionMeta#gt;"]
    renderers["RENDERERS<br/>SectionRenderer.tsx<br/>{ [K in SectionType]: Renderer#lt;K#gt; }"]
    forms["Editor forms<br/>components/studio/sections/"]

    enum -->|"compile error until an entry exists"| schemas
    enum -->|"compile error until an entry exists"| registry
    enum -->|"compile error until an entry exists"| renderers
    schemas -->|"SectionPayloads#lt;K#gt; types both"| renderers
    schemas --> forms
```

⚠ **`satisfies`, never a type annotation.** An annotation would flatten every value to `ZodTypeAny`
and lose the per-type inference `SectionPayloads` is built from; `satisfies` keeps the inference *and*
still fails the build the moment a value is added to the enum without an entry. A `switch` with a
`default` would have compiled happily and shipped a gap — which is exactly the bug class
`docs/OUTSTANDING.md` was written about.

### 2.3 Six rules that run through `lib/sections/schema.ts`

Each is a bug it prevents, and they are why a five-year-old payload still renders:

1. **No `server-only`.** The studio's editor forms validate with these same schemas in the browser,
   so the module must be isomorphic. That is also why the Zod-error flattening is duplicated here
   rather than imported from `lib/api.ts` — the *shape* it produces is deliberately identical to
   `ApiErrorBody.fieldErrors`, so a section failure renders through the same form-error components as
   any other API failure.
2. **Every field has a default.** A payload written before a field existed still parses, gaining the
   new field's default. Without this, adding a property would turn every block already in the
   database into an error card — a silent, delayed, site-wide break.
3. **Optional text is `""`, never `undefined`.** Studio forms are controlled React state; `undefined`
   flips an input to uncontrolled and warns.
4. **Almost nothing is conditionally required.** Autosave fires every few seconds, so a rule that
   bites mid-edit refuses the save while the editor is still working. Where a value is genuinely
   missing, the **renderer** says so on screen (contract §1.6). The exceptions are all of ONE KIND
   rather than a list to memorise: every conditionally required field is a frame's accessible name —
   the `EMBED`, `FORM_EMBED` and `DOCUMENT_EMBED` titles — and each is an accessibility requirement,
   because a screen reader announces an untitled `<iframe>` as "frame" and an untitled `<video>` as
   "video". Each binds only once there is something to name: a URL or a chosen film for the first, a
   URL for the second, a chosen document for the third. `FORM_EMBED` carries one more, a host
   allow-list, which is a security requirement.
5. **Every on-screen string carries a `.max()` and a `.describe()`.** The max is a length a human
   would choose; the description is the inline help the editor form renders beneath the field.
6. **Payloads are JSON-serialisable.** No `Date`, no `Map`, no class instances — the value
   lands in a Postgres `Json` column. Nesting is allowed and common (`cta()`, `screenFraming()`,
   `videoSettings`, and the six blocks that store arrays of rows); what a nested value must have is
   rule 2 one level down — a default on every field AND on the object itself. ⚠ A date is stored as the string `<input type="date">`
   produces, and it is validated by counting the day against the real length of that month:
   `Date.parse` accepts `2026-02-31` and rolls it silently to 3 March, so a closing date typed one
   digit wrong would save and then display as a different day with nothing anywhere saying so.

### 2.4 The resolver: three curation modes, and the one that is easy to get wrong

Showcase blocks (`PROJECT_SHOWCASE`, `NEWS_SHOWCASE`, `PUBLICATION_LIST`, `CRAFT_EXPLORER`, …) pull
records from elsewhere in the CMS and keep themselves current.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart TB
    block["One showcase block's payload"] --> mode{"data.mode"}

    mode -->|latest| latest["The record type's OWN newest ordering.<br/>Projects: most recently started.<br/>People: the order set on the people page.<br/>⚠ Not a uniform publishedAt desc — the schema's<br/>help text is a promise the editor already read."]
    mode -->|featured| feat["isFeatured, same ordering, but projects<br/>and news take the order editors<br/>set by dragging first.<br/>A record type with no such column<br/>says so at its call site."]
    mode -->|manual| man["where id in ids<br/>+ orderByIds re-sort"]

    latest --> filt["+ livePublishable(now) or liveStatusWhere()<br/>+ auxiliary filters: state, kind, when, category, region"]
    feat --> filt
    man --> manf["Publication filters ALWAYS apply.<br/>Auxiliary filters do NOT — an editor who hand-picked<br/>a completed project into an 'Active work' block<br/>meant it. Publication state is not theirs to override."]

    filt --> count["rows + count, both in the batch"]
    manf --> count
    count --> out["ResolvedShowcase: rows · total · droppedIds"]
```

⚠ **`orderByIds` is not tidiness.** Postgres returns rows from an `IN` list in index order, never in
the order of the list. Without the re-sort, a hand-curated block would silently ignore the
arrangement the editor dragged into place — the single most confusing bug possible in a page builder,
because everything looks saved and nothing looks broken.

Three fields come back per block, and each answers a question a renderer cannot answer alone:

- **`rows`** — already limited, already in the right order.
- **`total`** — how many matched *ignoring* `limit`. Every showcase's `limit` help text promises
  "where there are more, the block says how many, so a shortened list never reads as the whole list"
  (contract §1.6), and a renderer cannot keep that promise without the count. So every automatic
  group runs a `count` beside its read.
- **`droppedIds`** — hand-picked ids that no longer resolve, so the studio's preview can say "2 of
  the items you picked are no longer published" instead of quietly rendering a shorter row.

Two more properties of the batched pass:

- **One `now` for the whole page.** Computed per query, a post published in the millisecond between
  two statements could appear in one block and not in another on the same render.
- **An unreachable database resolves to EMPTY rather than throwing**, and the guard sits at the
  boundary of `resolveSectionData` rather than around each of the dozen queries inside — one `catch`
  cannot be forgotten when a showcase type is added; a dozen can. Every showcase renderer
  already handles an empty row set, because it is the same state as a curation that matches nothing.
  It has to degrade this way: `next build` renders the pages that call this, and a throw would fail
  the whole deploy for a reason unrelated to the change being shipped (`lib/prerender.ts` argues the
  same case at length).

### 2.5 What a broken block does

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
stateDiagram-v2
    [*] --> Parsing
    Parsing --> Rendered: payload parses
    Parsing --> Broken: does not parse, or type unknown here
    Rendered --> Empty: parses, but the editor has filled nothing in

    Empty: Says so on screen, under the block's own heading
    Broken: dev — an outlined card naming the label, the type, the id and the Zod sentence
    Broken: prod — nothing at all, logged server-side
    Rendered: The block, with its resolved rows

    note right of Broken
        A row written by a NEWER deployment and seen after a
        rollback lands here too. A renderer that threw on an
        unrecognised block would make every bad release
        forward-only.
    end note

    note right of Empty
        Deliberately asymmetric with Broken. "You have not filled
        this in" is for the editor and belongs on screen;
        "this block is misconfigured" is for the Centre and a
        visitor can do nothing with it.
    end note
```

### 2.6 Where a page's `<h1>` comes from

`app/(site)/[...slug]/page.tsx` has no hero of its own, so the only heading it can have is one a
block draws — and the only block that draws an `<h1>` is a `HERO` **with a headline in it**
(`sectionsOwnPageTitle`). A page that opens with a text block would otherwise have no title in the
document at all and every heading on it would start at level 2. The route supplies the page title as
a **visually hidden** `<h1>` in exactly that case: a visible band would change the design of every
page that opens with text, and where that text repeats the title it would print it twice.

---

## 3. The studio's publishing lifecycle

`ContentStatus` has five values and they mean five different things. **Publication is resolved at
READ time, not by a job** — `livePublishable(now)` (`lib/content-live.ts`) and `liveStatusWhere()` (`lib/content.ts`)
compare `publishAt` / `unpublishAt` against `now` on every query. The cron is a convenience; the
filters are the mechanism.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
stateDiagram-v2
    [*] --> DRAFT: created

    DRAFT --> IN_REVIEW: author sends it up
    IN_REVIEW --> DRAFT: sent back
    DRAFT --> PUBLISHED: canPublish + no placeholder text
    IN_REVIEW --> PUBLISHED: canPublish + no placeholder text
    DRAFT --> SCHEDULED: canPublish + a FUTURE publishAt
    IN_REVIEW --> SCHEDULED: canPublish + a FUTURE publishAt
    SCHEDULED --> PUBLISHED: /api/cron/publish, at publishAt
    SCHEDULED --> PUBLISHED: or an editor, publishing early
    PUBLISHED --> ARCHIVED: /api/cron/publish, at unpublishAt
    PUBLISHED --> DRAFT: canPublish, withdrawn
    PUBLISHED --> ARCHIVED: canPublish, retired by hand
    ARCHIVED --> DRAFT: canPublish
    ARCHIVED --> PUBLISHED: canPublish

    DRAFT: Only visible in the studio. Autosaved.
    IN_REVIEW: Waiting for an editor. Still private.
    SCHEDULED: NOT live yet. Chip is info-blue, never green.
    PUBLISHED: Live. NOT autosaved — Save goes straight to the site.
    ARCHIVED: Kept, not public. Its history says it WAS published.
```

### 3.1 What advances each transition

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart TB
    subgraph human["A person, through PATCH /api/studio/pages/[id]"]
        h1["publishTransition() — lib/studio/crud.ts"]
        h2["Rule 1: crossing the live line needs canPublish.<br/>Editing an already-published row does NOT —<br/>an author fixing a typo on their own live article<br/>must not be told they need publishing rights."]
        h3["Rule 2: SCHEDULED needs a date, and a NEW<br/>schedule needs a FUTURE one. A row scheduled for<br/>yesterday is already live, so refusing to save it<br/>would strand a page in front of readers."]
        h4["Rule 3: publishedAt is set on the FIRST publish<br/>only, and never cleared. A re-publish must not<br/>rewrite the article's claim about when it appeared."]
        h5["Rule 4: a model with no publishAt column<br/>cannot be SCHEDULED. Only Page and Post have it."]
        h6["pagePublishBlockers() — lib/pages.ts<br/>⚠ going public is REFUSED while a VISIBLE block<br/>still holds one of the studio's own prompts.<br/>The refusal QUOTES the words, so the editor can<br/>find them with the browser's own search."]
        h1 --> h2 --> h3 --> h4 --> h5 --> h6
    end

    subgraph robot["The scheduler, through GET /api/cron/publish"]
        c1["assertCronAuthorised() — constant-time bearer,<br/>and REFUSES when CRON_SECRET is unset"]
        c2["SCHEDULED → PUBLISHED where publishAt ≤ now.<br/>publishedAt is stamped with the SCHEDULED time,<br/>not with now — the article's own claim must not<br/>drift by however late the job ran."]
        c3["PUBLISHED → ARCHIVED where unpublishAt ≤ now.<br/>ARCHIVED, not DRAFT: it WAS published and its<br/>history should say so."]
        c4["resyncPublishedFlags() — recompute the search<br/>index's isPublished from the source rows"]
        c5["Events that have ENDED are left alone, on purpose.<br/>A past event is part of the record."]
        c1 --> c2 --> c3 --> c4 --> c5
    end

    subgraph reader["Every public query, on every request"]
        r1["livePublishable(now) / liveStatusWhere()<br/>compare against now"]
        r2["So: a stalled cron cannot leave an expired embargo<br/>readable, a scheduled piece goes live at its minute<br/>with nothing running, and a deployment with NO cron<br/>configured still behaves correctly."]
        r1 --> r2
    end
```

**What the job actually buys is honesty in the studio.** Without it the status column would read
"Scheduled" for a piece that has been public for a week, and the audit log would have no record of
the moment it changed — both of which matter to whoever has to answer "when did this go up?".

`resyncPublishedFlags` is not an afterthought. `SearchDocument.isPublished` is computed at *write*
time while publication is resolved at *read* time, so it goes stale with nothing more than the clock
advancing: a page past its `unpublishAt` 404s at its own URL while its title keeps coming back from
`/search`, and a scheduled article goes live but stays missing from the site's own search until
somebody re-saves it.

**When the job changes anything it also marks the public site's cached pages stale**
(`refreshPublicSite()`, lib/public-refresh.ts), the same call a studio save makes. The gain is small:
publication is resolved when a page renders, and a cached page re-renders on the first visit after its
five-minute window (that one visit is served the previous render, then the page is current), so a due
article reaches the site whether or not the job runs. The call only makes the next visit fresh rather
than the one after. docs/REQUEST-LIFECYCLE.md §1.6 has the rule.

### 3.2 Where the publish cron runs

**`/api/cron/publish` runs from Supabase Cron, every five minutes, with a daily `vercel.json` entry as
its fallback.**

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart LR
    subgraph pc["Supabase pg_cron, */5 * * * *, bearers read from Vault"]
        p1["cxa-publish<br/>pg_net GET SITE_URL/api/cron/publish<br/>Bearer CRON_SECRET"]
        p2["cxa-newsletter-drain<br/>pg_net POST SITE_URL/api/cron/newsletter-drain<br/>Bearer NEWSLETTER_DRAIN_SECRET"]
    end
    subgraph nd[".github/workflows/newsletter-drain.yml — */5 * * * * requested, the drain's fallback"]
        n1["POST SITE_URL/api/cron/newsletter-drain<br/>Bearer NEWSLETTER_DRAIN_SECRET"]
    end
    subgraph vj["vercel.json — crons, daily"]
        v1["/api/cron/purge — '17 3 * * *'"]
        v4["/api/cron/publish — '29 3 * * *', the fallback"]
        v2["/api/cron/logs-archive — '41 3 * * *'"]
        v3["/api/cron/newsletter-drain — '53 3 * * *', the last fallback"]
    end
    subgraph gh[".github/workflows/keep-warm.yml — 'Heartbeat'"]
        w2["psql 'select 1' — a health check<br/>gates nothing"]
    end
    pc --> app["The deployment"]
    nd --> app
    vj --> app
    gh -.-> db[("Supabase Postgres")]
```

The reason is blunt: **the Vercel Hobby plan refuses any cron that fires more than once a day** — the
deploy is rejected outright with `Hobby accounts are limited to daily cron jobs` — so a page an
editor scheduled for 10:00 would not appear until the following night if `vercel.json` were the only
scheduler. `/api/cron/purge` and `/api/cron/logs-archive` stay there because daily is all they want.

GitHub's scheduler was tried first and is best-effort: it ran the publish call a median of 263 minutes
apart (100 runs, 2026-09-20 to 2026-10-08), and it disables scheduled workflows in a repository idle
for 60 days. So the five-minute triggers are `pg_cron` jobs in the project's own database. Each calls
its endpoint through `pg_net` with a bearer read from Supabase Vault at call time, so no secret is
written into a job's command or its run history. The `Ops - Supabase cron` workflow creates, checks
and removes both jobs and their secrets (`OPERATIONS.md` §3b). The Heartbeat workflow only
runs `select 1` over the pooled URL. The newsletter drain keeps its GitHub schedule as a second
fallback, since a missed drain holds mail.

A scheduled page is served at its time even when a run is late: the public pages read the time
window, not the status (§3.1), and the cron moves only the status column, the search index and the
cached pages.
`logs-archive`'s two preconditions, a bucket policy and a lifecycle rule, are infrastructure no
`crons` entry can set (`OPERATIONS.md` §3).

### 3.3 The editing loop, and why a published page is treated differently

`components/studio/builder/PageBuilder.tsx` holds the working copy of every block and is the only
thing that does. Four kinds of write leave it:

| Change | Shape | Why |
|---|---|---|
| Content — the words, the label, the on/off switch | `useAutosave`, ~4 s after the last keystroke, sending **only the blocks that differ** | A page of forty blocks must not re-send forty payloads because one word changed. |
| Structural — add, copy, delete | Its own immediate request | Somebody who has just pressed Delete expects it gone, not gone in four seconds. |
| Reorder | **One** request carrying the whole new order | `@@unique([pageId, position])` plus a dense 0-based ordering means N updates can interleave; two blocks then claim one position and the constraint refuses one *after* some of the others have landed. |
| Live preview draft | `PUT /api/studio/pages/[id]/preview-draft`, 400 ms after the last change | Writes nothing down. See §6.3. |

**A published page is not autosaved.** A page's blocks have only one copy, so there is no draft to
put the change in — Save goes straight to the live site, and the screen says so by name. A block
added to a live page is therefore created **hidden** by the server, and the row's eye toggle is how
the editor turns it on once the words are real.

**An optimistic reorder rolls back to what the server last confirmed**, not to what was on screen a
moment ago. If two reorders were made quickly and the second failed, "a moment ago" is the first one
— which the server may or may not have.

`ContentLock` is **advisory** and `/api/studio/locks` always answers 200. A lock that blocked editing
would strand content: the tab that took it crashes, the editor goes on leave, and a page nobody can
open is a page nobody can fix. TTL is 5 minutes, refreshed by a 60-second heartbeat, and a heartbeat
is deliberately **not** audited — sixty entries an hour per open editor would bury a log that is only
ever read during an incident. A take-over *is* audited, and filed against the content rather than the
lock row.

---

## 4. Media

### 4.1 Upload → presign → derivatives → delivery

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
sequenceDiagram
    autonumber
    participant B as Browser<br/>lib/client/upload.ts
    participant A as App
    participant S as Object store
    participant D as Postgres

    B->>B: sha256Base64(file) — WebCrypto, lib/client/checksum.ts
    B->>A: POST /api/studio/media/presign<br/>{ fileName, contentType, byteSize, kind, sha256 }
    Note over A: requireCapability(canManageMedia)<br/>ALLOW-LIST of content types, never a deny-list<br/>per-kind caps from lib/storage/upload-limits.ts<br/>buildObjectKey: media/YYYY/MM/#lt;16 hex#gt;-slug.ext<br/>signs Content-Type, Content-Length and x-amz-checksum-sha256<br/>NOTHING is written to the database here
    A-->>B: { uploadUrl, headers, objectKey, expiresInSeconds: 900, uploadTicket }

    B->>S: PUT uploadUrl — the raw File, headers replayed VERBATIM
    Note over B,S: Storage itself refuses a body of another size, type or digest.<br/>XMLHttpRequest, not fetch — fetch still cannot report upload progress.<br/>Stall watchdog: 60 s idle, then 5 min grace after the last byte.<br/>3 uploads at a time.
    S-->>B: 200

    B->>A: POST /api/studio/media/complete<br/>{ objectKey, fileName, contentType, byteSize, uploadTicket, folderId? }
    Note over A: 1. verify the uploadTicket — HMAC, bound to key, user, size, type, digest, 24 h<br/>2. confirmUploadedObject: HEAD with checksum mode, any mismatch DELETES the object<br/>3. the key must match ISSUED_MEDIA_KEY exactly<br/>4. SHA-256 duplicate check — never the filename<br/>5. generateDerivatives, sequentially<br/>6. row + variants + revision + audit in ONE transaction
    A->>S: GET the object, then PUT thumb/sm/md/lg/xl/og × avif,webp
    A->>D: MediaAsset + MediaVariant[] + Revision + AuditLog
    A-->>B: the created MediaAsset, whole — it goes straight into the grid

    Note over B,S: LATER, on the public site:<br/>#lt;MediaImage#gt; → mediaSrc() → pickVariant() → publicObjectUrl()<br/>= NEXT_PUBLIC_CDN_URL/#lt;variant key#gt;. Bytes never touch the app.
```

⚠ **Order matters in step 2 and in the purge.** Bytes first, row second, in both directions. On
upload: a size, type or checksum mismatch against the ticket deletes the object, because it is a key
this endpoint issued and nothing references it (`docs/security/2026-10-hardening.md` §2). On purge (`/api/cron/purge`): a failure to delete the bytes **aborts** that asset's
row deletion — an orphan *row* pointing at nothing is visible, reported by the next run and fixable;
an orphan *object* nothing references is invisible, unbilled to any feature, and accumulates forever.

**The derivative pipeline** (`lib/storage/derivatives.ts`) runs once, at upload, server-side, and
writes every size the site will ever ask for. Four rules, each a visible defect before it was a rule:
never upscale (`withoutEnlargement`); the original is retained untouched, because a pipeline that has
thrown its source away can never be re-run with better settings; EXIF orientation is **applied then
stripped** — `rotate()` bakes it into the pixels, and stripping the rest removes the GPS coordinates
a field photograph carries; and a failed derivative is **reported**, never silently skipped, because
a variant row for an object that does not exist is a broken image with a healthy database. Sizes are
generated **sequentially**: sharp holds the decoded bitmap in memory, and twelve concurrent decodes
of a 40-megapixel scan is how a function meets its memory limit. AVIF is emitted before WebP because
the browser takes the first format it accepts, and AVIF quality 50 is visually equivalent to WebP 78
at roughly 30% smaller.

**Variant keys are derived from the original, not random** (`buildVariantKey`), so "delete every
derivative" is a prefix operation and a regeneration lands on the same keys — the CDN then serves the
improved bytes at the URL already embedded in published pages, with no cache-busting query string.

**SVG is deliberately absent from the derivable set.** An SVG is a document, not a bitmap: it can
carry `<script>`, external references and XXE payloads, so serving one inline from this origin is a
stored-XSS primitive. The upload is accepted — refusing an editor's perfectly ordinary logo with no
way forward is worse — and `complete` files it as a `DOCUMENT`, which keeps it out of every picture
picker and out of the pipeline.

### 4.2 ⚠ CraftPhoto and MediaImage are two components for two sources, and must not be merged

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart TB
    subgraph craft["CraftPhoto — components/site/CraftPhoto.tsx"]
        c1["Source: a file COMMITTED to public/,<br/>described by lib/media/craft-imagery.ts"]
        c2["Dimensions and attribution known at BUILD time"]
        c3["Can never be absent — so there is no null case"]
        c4["Alt text defaults to the manifest title.<br/>alt='' is MEANINGFUL: decorative."]
        c5["⚠ Renders ImageCredit AUTOMATICALLY.<br/>The credit is a LICENCE OBLIGATION, and a component<br/>that renders it is the only version of that rule which<br/>survives a hurried afternoon. A hand-composed<br/>#lt;Image src='/craft/warli.jpg'#gt; is one line and a breach."]
        c6["creditOnCreditsPage: discharge the attribution through<br/>/credits instead — lawful under CC BY 4.0 §3(a)(2),<br/>and ONLY where /credits genuinely covers the image."]
        c1 --> c2 --> c3 --> c4 --> c5 --> c6
    end

    subgraph media["MediaImage — components/ui/MediaImage.tsx"]
        m1["Source: a MediaAsset an EDITOR uploaded"]
        m2["Addressed through NEXT_PUBLIC_CDN_URL"]
        m3["⚠ MAY LEGITIMATELY BE MISSING: no CDN configured,<br/>no variants generated yet, asset deleted since"]
        m4["mediaSrc() returns null → a LABELLED PLACEHOLDER.<br/>Passing null through to #lt;Image#gt; gives #lt;img src=''#gt;,<br/>which every browser resolves to the CURRENT PAGE and<br/>re-downloads the whole document as an image."]
        m5["Alt text lives in the database.<br/>mediaAlt() returns '' rather than undefined — '' marks<br/>the image decorative; undefined makes a screen reader<br/>announce the filename, which is worse than silence."]
        m6["Space reserved before the bytes arrive, from the stored<br/>width/height, so nothing below it moves."]
        m1 --> m2 --> m3 --> m4 --> m5 --> m6
    end
```

Their null cases, their alt-text rules and their legal obligations are all different. **The
placeholder is not decoration**: it is how an editor finds out that storage is not wired up, instead
of staring at an empty rectangle while every signal stays green.

Neither component is `"use client"`. Marking either would push `next/image` into the client bundle of
every page that shows a photograph.

`next.config.ts` derives `images.remotePatterns` from the same environment variables the storage
layer reads, **including the bucket path**. A pattern that kept only the host and allowed `/**` would
authorise `/_next/image` — which is unauthenticated, because the proxy matches `/studio` and
`/api/studio` only — to transcode *any* object on that host, so a stranger could push somebody else's
bucket through this deployment's optimiser and hotlink it from the Centre's domain at the Centre's
cost.

---

## 5. Auth

Two questions, kept apart, answered in this order. **Authentication** — *who is this?* — by a
password or a provider's signed token. **Authorisation** — *should they be here?* — by
`lib/auth/access.ts`, and nothing creates an account or issues a session before it passes.

### 5.1 Both sign-in paths converge on one gate

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart TB
    subgraph pw["Password — POST /api/auth/login"]
        p1["assertSameOrigin + rate limit"]
        p2["verifyCredentials(email, password)<br/>ONE message for a wrong address and a wrong password;<br/>the hashing cost is paid for an unknown address too,<br/>so the two also take the same time"]
        p3["Throttle: 8 failures → 15-minute lockedUntil"]
        p4["2FA? answer 200 { twoFactorRequired: true }, not 401 —<br/>the password was right and the form needs one more thing"]
        p1 --> p2 --> p3 --> p4
    end

    subgraph oa["OAuth — /api/auth/oauth/[provider]/start → /callback"]
        o1["start: mint state + PKCE verifier + nonce into one<br/>short-lived cookie. NO database read at all."]
        o2["callback 1: clear the handshake — one that survives<br/>its own use is replayable"]
        o3["callback 2: an 'error' param is somebody pressing Cancel"]
        o4["callback 3: compare state in CONSTANT TIME"]
        o5["callback 4: exchange the code, then VERIFY the id_token<br/>against the provider's JWKS — signature, issuer,<br/>audience, nonce"]
        o6["callback 5: email_verified must be true"]
        o7["callback 6: find the link by sub, NEVER by email —<br/>an address is reassignable inside an organisation"]
        o1 --> o2 --> o3 --> o4 --> o5 --> o6 --> o7
    end

    gate{"resolveAccess(email, provider)<br/>lib/auth/access.ts"}
    p4 --> gate
    o7 --> gate

    gate -->|"1. exact address, kind=EMAIL — FINAL either way"| dec["decideOnGrant:<br/>revoked? allowedProviders?"]
    gate -->|"2. domainKeyOf(email) → '@iitkgp.ac.in', kind=DOMAIN"| dec
    gate -->|"3. grace, ONLY while the table is completely empty<br/>AND the account already exists and is active"| grace["admitted, logged loudly"]
    gate -->|"no match"| refuse["ACCESS_REFUSED_MESSAGE<br/>one sentence for every refusal"]

    dec --> ok["createSession + applySession<br/>markGrantUsed + markSignedIn + AuditLog"]
    grace --> ok
```

**Why the allow-list exists at all.** A password login is self-limiting — an account has to be
created first. An OAuth login is not: "Continue with Google" means every Google account on earth can
reach the callback, and a naive implementation creates a user for whoever arrives. `StudioAccess` is
consulted by *both* paths, and both refuse identically.

⚠ **The grace path is conditional on the list not being in use yet, and that condition is what makes
it safe.** An earlier version admitted any already-active account whose grant was missing, which made
the list mean two different things: *revoking* a grant refused the person (the row is found and
`revokedAt` is set) while *deleting* it admitted them again. A master admin who removes somebody and
watches them sign in has been handed a control that does not control anything. The condition is a
`count()`, so it is derived from the data and stops being permissive the moment somebody adds the
first person.

⚠ **Every refusal shows the same sentence**, whether the address is absent, revoked, or using a
provider that grant does not allow. Distinguishing them would turn the sign-in page into a directory
of who works at the Centre — precisely what an attacker wants before a phishing attempt. The real
reason goes to the audit log.

⚠ **A domain grant is the widest thing anybody can write in this product.** `@iitkgp.ac.in` admits
every present and future holder of an address there, at `grantedRole`, without a master admin ever
seeing their name. That is the point of it, and it is why an exact address is consulted first and its
answer is final, and why one typed at a public mail provider would open the CMS to the world.

`assertSameOrigin()` is deliberately **not** called on the OAuth callback: that request is by
construction a cross-site top-level navigation, so refusing a foreign origin would refuse every real
sign-in. The constant-time `state` check takes its place and is the stronger control — it proves the
callback belongs to a handshake *this server opened for this browser*, which an `Origin` header
cannot.

### 5.2 Sessions: two cookies, one hint, and single-use refresh

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
stateDiagram-v2
    [*] --> Live: createSession — familyId = 16 random bytes
    Live --> Rotated: rotateSession — a NEW token, old row marked rotatedTo
    Rotated --> Live: the new row is now the live one
    Rotated --> Compromised: the SAME token presented again
    Compromised --> [*]: revokeFamily — every descendant revoked, all devices signed out
    Live --> [*]: logout, expiry, or an administrator revoking sessions

    note right of Compromised
        A legitimate client retrying after a lost response and an
        attacker replaying a stolen token are INDISTINGUISHABLE.
        The safe reading is theft. A refresh chain that tolerates
        reuse provides no more security than a permanent token.
    end note
```

| Cookie | httpOnly | Holds | TTL |
|---|---|---|---|
| `cxa_access` | yes | A `jose` JWT: `sub`, `role`, `email`, `name`, `sid`, `typ:"access"`, issuer `cxa-portal`, audience `cxa-studio` | `ACCESS_TOKEN_TTL_MINUTES`, 30 by default |
| `cxa_refresh` | yes | 32 bytes of CSPRNG, base64url. **The token is never stored — only its SHA-256** | `REFRESH_TOKEN_TTL_DAYS`, 30 by default |
| `cxa_session_hint` | **no** | An expiry timestamp and nothing else — no token, no role | same as refresh |

`SameSite=Lax` is the CSRF control for the whole CMS, and it is not `Strict` on purpose: Strict also
withholds cookies from an ordinary top-level link, so an administrator following "review this draft"
from an email would land on the login screen despite holding a valid session. `secure` follows
`NODE_ENV` rather than being hardcoded, because a `Secure` cookie is silently dropped over plain http
and local development would look like a broken login with no error. The clear-options object repeats
path, domain, `secure` and `sameSite` exactly, because a clear that differs in any attribute creates
a *second* cookie instead of deleting the first — a "log out" that logs nobody out.

⚠ **The proxy refuses to spend a refresh token on a speculative request.** Next prefetches studio
links on hover and several prefetches can be in flight at once; two of them racing through the
refresh route would trip the reuse detector and sign the editor out of every device *while they were
moving the mouse*. `isSpeculative()` checks `next-router-prefetch`, `purpose` and `sec-purpose`, and
answers a bare 401 instead.

⚠ **An `/api/studio/*` caller is never redirected**, even when a refresh could succeed. `fetch`
follows a redirect transparently and would arrive at the refresh route having lost the method and the
body of a `POST`; the caller would then receive the redirected `GET`'s answer and report a save as
successful. So the API branch answers 401 JSON, and `lib/client/fetcher.ts` refreshes **once, through
a single shared promise** and replays the original request.

`verifyAccessToken` returns `null` for *every* failure — expired, forged, wrong audience, wrong
`typ` — so there is exactly one branch at every call site and no way for one kind of bad token to
fall through. `algorithms` is pinned to the single configured algorithm; leaving it open is what
makes algorithm-confusion attacks possible.

### 5.3 Roles

Six tiers on the editorial ladder plus a seventh above them, strictly ordered, with the numeric ranks
in `lib/permissions.ts` as the **single** source of comparison — adding a tier means adding it there
and nowhere else, because a second hand-rolled rank test that disagrees with the first is how a
"professor may edit anyone below" rule silently stops matching:

`VIEWER 10 · AUTHOR 20 · MEDIA_MANAGER 30 · RESEARCHER 40 · EDITOR 50 · ADMINISTRATOR 60 ·
MASTER_ADMIN 70`

`MASTER_ADMIN` sits *above* administrator rather than beside it, deliberately: an administrator
manages the site, a master admin manages who is allowed near it. Keeping them apart means the
day-to-day account — the one actually used, and therefore the one most likely to be compromised —
cannot widen the circle of people who can sign in.

`User.canPublish` and `User.canManageMedia` are per-user grants that **widen** a role and never
narrow it: `lib/permissions.ts` ORs them into the rank test, so a grant is additive and a demotion
always takes effect immediately.

A refusal inside a **Server Component** calls `requireStudioCapability` → Next's `forbidden()` →
`app/studio/forbidden.tsx` with a real 403, enabled by `experimental.authInterrupts` in
`next.config.ts`. Throwing an `ApiError` there instead becomes an unhandled server error and a 500
telling an editor "something went wrong on our side" — which is false, and `error.tsx` cannot repair
it because Next redacts a server error's message in production.

---

## 6. Cross-cutting mechanisms

### 6.1 Every write is audited, most are versioned

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart LR
    call["A studio route handler"] --> mwh["mutateWithHistory(context, input, mutate)"]
    subgraph tx["ONE db.transaction"]
        m["mutate(tx) → the row"]
        rev["Revision: entityType, entityId, version, data"]
        aud["AuditLog: actorId, actorEmail, action, before, after, ipAddress, ipHash, ua"]
        m --> rev --> aud
    end
    mwh --> tx
    tx --> out["the row, returned"]
```

**The log entry and the change it describes are written in the same transaction.** A log that can
exist without the change — or the reverse — is a log nobody can trust during an incident, which is
the only time anybody reads it. `before` and `after` hold the **full serialised entity** rather than
a diff: a diff is only as good as the differ that produced it, and "restore version 4" needs the
whole prior state anyway. `redact()` strips `passwordHash`, `twoFactorSecret`,
`twoFactorRecoveryCodes`, `refreshTokenHash` and the storage keys by name, recursively — an audit log
is read by more people than the users table is, and it is exported.

`revise: false` marks a mutation that should be logged but not versioned: a delete, a reorder.

### 6.2 Soft delete, everywhere, and the one thing that hard-deletes

Content models carry `deletedAt`; the recycle bin is `deletedAt IS NOT NULL`. **Every read path must
filter on it** — use `livePublishable(now)` or `liveStatusWhere()` rather than hand-rolling it,
because a hand-rolled filter is one somebody forgets once. They are two and not one clever generic on
purpose: only the scheduled models have `publishAt`, and a filter must name only columns its model has.
There is a third rule, `isAnnouncementActive()` in `lib/announcements.ts`, kept apart for the same
reason.

`npm run leak-check` exists because a draft leaking to the public site is an omission across ninety-odd
queries, which review misses structurally.

Content is only ever hard-deleted by `/api/cron/purge`, and only for media soft-deleted longer than
`MEDIA_PURGE_AFTER_DAYS` (30). A window shorter than a working fortnight turns "restore the
photograph we deleted before the holidays" into a permanent loss.

The one other real `DELETE` is a master administrator's **Delete permanently** on an account
(`lib/auth/erase-account.ts`, since 2026-11-01). The `users` row is kept as a **tombstone** — every
foreign key that points at it survives, so content stays credited to "Deleted admin" — while its
sessions, linked sign-ins, edit locks and the address's own access-list entry are deleted. It cannot
be restored, and one `DELETE` audit row records it (`OPERATIONS.md` §10).

### 6.3 Preview

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart LR
    ed["PageBuilder"] -->|"PUT every 400 ms of quiet"| pd["/api/studio/pages/[id]/preview-draft<br/>validates EVERY block, refuses the draft WHOLE"]
    pd --> store["globalThis Map<br/>key = pageId + editorId<br/>TTL 10 min · ≤256 KB · ≤60 blocks · ≤32 entries"]
    frame["PreviewFrame iframe"] -->|"GET /preview/#lt;slug#gt;?preview=#lt;token#gt;#amp;live=1"| route["app/(site)/preview — an OPTIONAL catch-all<br/>force-dynamic"]
    store -.-> route
    route --> out["The REAL page: same route, same renderers,<br/>same media resolution, fully interactive"]
```

Two gates, and neither alone is enough: a valid `pagePreviewToken` for the slug — an HMAC over the
slug with the server secret, so rotating `JWT_SECRET` invalidates every outstanding link at once —
**and** a signed-in user whose own id is the `editorId`. The token is stable and shareable by design,
so a forwarded link must not carry somebody's unsaved work with it; and a session alone is not
authority to read a preview.

⚠ **The route lives under `(site)`, not under `/studio`, and the placement is the design.** It
renders inside the real site layout, so the preview is the design being reviewed rather than an
approximation of it; and it is outside the proxy's matcher, so the signed token is genuinely the
gate. Putting it under `/studio` would wrap every preview in the CMS chrome, because a route group
cannot escape a parent layout. It is an **optional** catch-all, `[[...slug]]`, because the homepage's
slug is the empty string — and the homepage is the page most likely to be previewed before
publication.

The 400 ms debounce is the whole design: ordinary prose is typed at roughly 150–250 ms between
keystrokes, so anything at or below 250 fires mid-word; above about 500 a person stops attributing
what appears on screen to what they just typed.

### 6.4 Search, settings, feeds

- **`SearchDocument`** is one denormalised row per publishable entity, rebuilt on write inside the
  same transaction as the content (`lib/search/index.ts`). `body` is **plain text**, markup stripped,
  so a query never matches a JSON key name out of a Tiptap document.
- **`Setting`** is `key → Json`, one row per *group*, each group validated by a Zod schema in
  `lib/settings/schema.ts`. `getSettingsCached` / `getSettingCached` are `cache()`-wrapped so a
  layout and a page share one read per request.
- **Feeds and calendars are code, not content**: `app/(site)/news/feed.xml`,
  `app/(site)/news/atom.xml`, `app/(site)/events/calendar.ics`, `app/sitemap.ts`, `app/robots.ts`,
  and a per-entity `opengraph-image.tsx` on each detail route.

### 6.5 The verification layers

`npm run check` = `typecheck` + `lint` + `route-check` + `media-select-check` +
`screens-check` + `media-render-check` + `framing-select-check` + `video-check` + `font-check` +
`messages-check` + `rings-check` + `formats-check` + `theme-check` + `site-url-check` + `rls-check` + `transaction-scope-check`. CI
(`.github/workflows/ci.yml`) runs all of them ahead of everything else, because they fail in about two minutes with no database and no build, and only then
pays for a migrate, a seed, `npm test` (the Node test runner over `tests/**`, the `*.db.test.ts`
files against the migrated database), a build, a server and the two runtime checks:

- **`npm run smoke`** exists because typecheck, lint and route-check were **all green** while
  twenty-odd studio routes were unreachable. Nothing but a real request against a real server catches
  that.
- **`npm run leak-check`** exists because a draft leaking to the public site is an omission across
  ninety-odd queries.

Every one of the offline checks after `route-check` closes a blind spot the other gates have **by
construction**, and each header says which. Most of them exist because a whole feature once shipped
NON-FUNCTIONAL with every gate green:

| Check | Blind spot it closes |
|---|---|
| `media-select-check` | A media column added to `MediaAsset` and fetched by none of the queries that draw it — `MediaLike` makes every field optional, so "not selected" and "not set" are one shape. |
| `screens-check` | The per-screen framing resolver's own cascade, collapse and degradation. |
| `media-render-check` | What `MediaImage` actually *emits* — a resolver with no consumer looks identical to a consumer with no resolver from every other gate. |
| `framing-select-check` | A framed picture fetched without the framing column beside it, across twelve models where no shared fragment can carry it. |
| `video-check` | The embed resolvers — facts about somebody else's product that no type can carry: Drive's `/view` refuses to be framed, its account segment moves between two products, YouTube's `loop` needs a playlist of itself, Vimeo's start time is a fragment. |
| `rls-check` | A model without `@@rls` in `prisma/contract.prisma`. CI's database has no trigger that turns row-level security on, so the model would pass there and stop the next production deploy at `prisma db verify`. |
| `transaction-scope-check` | A query sent on `db` from inside a transaction's callback: it runs on another connection, outside the transaction, and `db` and `tx` have the same type, so `tsc` cannot see it. |

⚠ **Run `npm run check` before every commit** even though CI runs it too, so a failure is found before
a push rather than after one. `site-url-check` proves `siteUrl()` names the deployment it runs
on: a configured `NEXT_PUBLIC_SITE_URL` always wins, a Vercel preview without one answers with its own
address, and production without one still throws, because every password link, invitation and
newsletter confirmation is `siteUrl()` plus a token. `font-check` and `theme-check` catch a class of
defect every other gate is blind to *by construction*:
`theme-check` finds a themed ink token used as a **scrim** under unconditionally-coloured text —
`bg-ink-900/55` with `text-white` is near-black in the light theme and near-*white* in the dark one,
so it shipped five times, including on the CC BY attribution chip whose entire job is to satisfy a
licence. `font-check` compares the generated manifest in `lib/typography/fonts.ts` against the bytes
actually on disk: a deleted `.woff2` compiles, lints and builds perfectly, and the first person to
notice is a reader who gets Georgia where Lora was specified.

Object storage is deliberately **unset** in CI: the application must run without it and report that
uploads are disabled (`configurationWarnings()` in `lib/env.ts`), and CI is the right place to prove
that holds. `JWT_SECRET` is not, and cannot be, a placeholder even there — `lib/auth/config.ts`
refuses to start on a secret that is short, placeholder-shaped, or built from too few distinct
characters, so the CI value is genuine entropy.

---

## 7. Where to change what

| You want to | Touch | Do **not** touch |
|---|---|---|
| Add a block type | `SectionType` enum · `lib/sections/schema.ts` · `lib/sections/registry.ts` · `components/sections/` · `components/studio/sections/` | Any migration beyond the enum value — the payload is JSON by design |
| Give a block an interactive piece | The piece's own file, imported by the block from `components/sections/lazy-islands.tsx` (a Client Component block: `client-sections.tsx`), wrapped in `island()`, and named for its block in `lib/sections/block-islands.ts` | A direct import from the block — it would ship on every page built from blocks (contract §9) |
| Change the craft motifs or the stitched page edge | `components/craft/motifs.ts` / `components/site/embroidery-edge-tile.ts`, then `npx tsx scripts/build-edge-thread.ts` and commit `public/edge-thread.svg` | Inlining the tile again — the file is cached once instead of riding in every page (`tests/site/edge-thread.test.ts` fails on a stale file) |
| Make a write outside the studio API visible at once | Call `refreshPublicSite()` (`lib/public-refresh.ts`) after it succeeds | The route segments' `revalidate` windows — they are the clock's safety net, not the publish path |
| Change what a showcase fetches | `lib/sections/resolve.ts` **only** | The renderer — renderers are pure and never query |
| Change how a block looks | `components/sections/<X>Section.tsx` | The schema, unless the data genuinely changed |
| Add a content type | `prisma/contract.prisma` (with `@@rls`) and a planned migration (`docs/DEPLOYMENT.md` §1.3) · `lib/studio/crud.ts` helpers · a studio route pair · `lib/search/index.ts` | `lib/sections/*` — a content type is not a block |
| Change the order projects, news or one profile's work are listed in | `lib/projects/order.ts` · `lib/news/order.ts` · `lib/people/profile-order.ts` | The page's or the studio board's own query — both read the one definition, so a drag never moves rows nobody touched |
| Change publication rules | `lib/content.ts` (read time) **and** `publishTransition` in `lib/studio/crud.ts` (write time) | The cron alone — it is a convenience, not the mechanism |
| Change who may sign in | `lib/auth/access.ts` · Studio → Studio access | `proxy.ts` — it decides routing, never authorisation |
| Change a permission | `lib/permissions.ts` **only**, then use it on the client *and* in the handler (contract §7) | Any second hand-rolled rank test |
| Add an upload type | The allow-list in **all three** of `lib/client/upload.ts`, `media/presign/route.ts`, `media/complete/route.ts` | Nothing — they are restated rather than imported because the client module is `"use client"` |
| Add a public page, or translate one | Its English page, then its language page in `app/locale/[lang]/` (§8.1); its interface words go in `lib/i18n/messages/`, its record fields through `translateRecords` with `recordInLanguage` passed to `pageMetadata` (§8.2); a studio page whose blocks are translated joins `TRANSLATED_PAGES` in `lib/i18n/locales.ts` | A `[lang]` segment at the top of `app/` or a rewrite in `proxy.ts` — English must keep its routes exactly as they are |
| Switch a language on | Its code in `LOCALES` (`lib/i18n/locales.ts`) and its catalogue files in `lib/i18n/messages/index.ts`, once `npm run messages-check` lists them as complete | Any list of languages elsewhere — the routes, hreflang, sitemap, robots, language picker and studio all read `LOCALES` |

---

## 8. Languages

The public site is in English and in each language switched on in `LOCALES`: all 22 languages of the
Eighth Schedule. The studio is English only; it is where the translations are edited.

`lib/i18n/locales.ts` is the one registry, and imports nothing, so client components and
`next.config.ts` read it too. `LANGUAGES` holds the 22 languages of the Eighth Schedule and English,
each with its code, its BCP 47 tag (with a script subtag where the language's likely script is not
the one used: `mni-Mtei`, `sd-Arab`), its name in its own script and in English, its Open Graph
locale, its direction and its ISO 15924 script. `LOCALES` is the explicit list of those served, and
`PREFIXED_LOCALES` is the same without English. Everything that lists languages reads it: the
routes, hreflang, the sitemap, robots, the boot script, the language picker, the studio's Translations
screen and its API, and the smoke and leak checks.

### 8.1 Routes

English stays at the bare paths, so no existing address, bookmark, search result or printed link
changes. Every other language is under its code, with the same paths after the prefix (`/hi/about`,
`/bn/people/group/faculty`).

All of them are served by **one route tree**, `app/locale/[lang]/`. `next.config.ts` rewrites
`/<code>` and `/<code>/…` to `/locale/<code>/…` as `beforeFiles` rewrites, for the served codes only
(built from `PREFIXED_LOCALES`), and sends a request for `/locale/<code>/…` itself to the public
address with a permanent redirect, so no page has two addresses. The redirect never sees a rewritten
request: Next checks redirects before `beforeFiles` rewrites, in one pass that does not go back.

Each `page.tsx` in the tree imports its English page from `app/(site)`, wraps it with `localizedPage`
and `localizedMetadata` (`lib/i18n/route.tsx`) naming the English route (`"/people/[slug]"`), and
copies the English segment config — `revalidate`, `dynamic`, `dynamicParams` — as literals, because
Next reads those statically from each file. `localizedPage` reads the language from `params.lang`,
sets the request's locale and hands the English page its params without `lang`.
`tests/site/site-languages.test.ts` fails when an English page has no language page, when one names
the wrong route or caches differently from its English page, or when the tree has a page English
does not. **Adding a page means adding one language page** (copy a neighbour; the test names the
missing file).

Why a literal `locale` folder and a rewrite: a dynamic first segment (`app/[lang]`) would outrank
`app/(site)/[...slug]` and take bare CMS addresses from it, and a rewrite in `proxy.ts` would put a
locale decision in front of every request, English included. The rewrite matches only the served
codes, so the English routes are byte-for-byte as they were and nothing is added to any client bundle
(contract §9). On the server, and in a page cached under ISR, `usePathname()` reports the internal
`/locale/<code>/…` address; anything that prints or compares a pathname reads it through
`publicPathname`, and `stripLocale` and `localeOfPath` accept both forms.

`lib/i18n/request.ts` (a `cache()` store) holds two values: the address's language, which the frame
and the 404 are drawn in, and the language of the page's content, which stays English on a studio
page whose blocks are not translated (§8.2). The layout sets only the first, because a layout and its page may
render in either order; the page and its metadata set both.

`app/locale/[lang]/layout.tsx` is a **root layout** of its own; so are `app/(site)/layout.tsx` and
`app/studio/layout.tsx`. It answers a code that is not served with `notFound()` and renders the same
`SiteLayout` in the address's language. There is no `app/layout.tsx`: each root layout renders
`RootDocument` (`app/root-document.tsx`, the fonts, the theme boot and the two global providers), so
`<html lang>` (the BCP 47 tag), `dir` (`rtl` for Urdu, Kashmiri and Sindhi) and `data-script` (the
ISO 15924 code) are right in the HTML the server sends; an English page's `<html>` has neither `dir`
nor `data-script`. How English sits inside a right-to-left page is in §8.2. Moving between
two root layouts is a full page load, which is how a change between English and another language
reaches `<html>`; it also applies between the site and the studio. The tree has its own
`not-found.tsx` and `error.tsx`, in the address's language, and the studio has its own two. Page slugs
may not start with any language code in the registry, served or not, or with `locale`
(`pageSlugConflict` in `lib/pages.ts`), and the catch-all page reserves the served codes and `locale`.

### 8.2 Every page in the language

**The interface is in the page's language on every route; content is in the language where it has been
translated, and in English where it has not.** Every public route renders under its language prefix with
its request locale set to that language: lists, search, the A–Z, the news, events, gallery and
publications pages, every record's page, the person groups, credits, accessibility, and the newsletter's
pages. Headings, labels, buttons and messages come from the catalogue (`lib/i18n/messages/`); a key
still pending in a language shows its English under `lang="en"` (`englishFallback`). Record fields go
through `translateRecords` (`lib/i18n/content.ts`): a record whose fields are not all translated
shows whole in English, its fields under `lang="en"` (`voiceOf`, the shared cards' `roleInEnglish` and
`tagLang`). A record type with no translated fields (publications) is always English inside the
translated page.

A record's description is a unit of its own (`lib/i18n/descriptions.ts`): a project's, a news
article's text, an event's, and a research area's with its At a glance card. It is never one of the record's fields, so a page keeps its translated
title and summary while the description, until it is translated too, shows in English under `lang="en"`.
The page, the studio and the data script read it through the one `readDescription` and look it up by
the document as the page renders it. An area's card is taken out of the document first and looked up
line by line, its note, labels and values as text, because `readAreaBody` finds it by its English
heading.

Pages built in the studio are translated per page. `TRANSLATED_PAGES` in `lib/i18n/locales.ts`
lists those whose blocks are translated: `/`, `/about`, `/research`, `/people`, `/contact`,
`/craft-explorer`, `/newsletter` and `/privacy`. The studio's Translations screen lists their
blocks, and the content script (`scripts/translate-content-2026-12-24.ts`) fills them. A studio page
served by the catch-all and not in the list is the **English page inside a translated frame**: header,
menus and footer in the reader's language, the body wrapped in `lang="en"` with its request locale left
English, so nothing inside the wrapper prints another language. `enter()` in `lib/i18n/route.tsx`
decides this per request from the page's path.

**A language page is a page of its own for search engines only where its main content is in that
language** (`withLanguageAlternates` in `lib/seo.ts`):

- A page whose words are the interface's (a list, search, the A–Z, credits, accessibility, a person
  group, a key page) has its own canonical URL in every language and the hreflang alternates (§8.3).
- A record's page passes `recordInLanguage` to `pageMetadata`: the status `translateRecords` returned
  for its record, computed once on the page. Where it is true the language page is its own canonical
  and is listed in the sitemap beside the English, with the alternates there. Where it is false the
  page names the English page as canonical and is not listed.
- A studio page's main content is its blocks, so it counts as in the language only when its title and
  search fields and every block came back translated; a title translated over English blocks leaves it
  an English page. `studioPageLanguage` in `lib/i18n/section-render.ts` decides this once per request
  (React `cache()`), and the page's metadata and SectionRenderer read the same answer and the same block
  plans; the sitemap applies the same test to every language in one query (`studioPageLocales`).
- A no-indexed page, a page whose canonical points elsewhere, and `PRIVATE_TRANSLATED_ROUTES` (the
  newsletter's confirm and unsubscribe pages, whose address carries a token, §8.10) keep the English
  canonical and gain no alternates and no sitemap entry.

**English on a language page is never announced.** Owner's rule: a reader is never shown a line
admitting that something is not translated. Every English block, record or frame inside a language
page is marked instead: `lang="en"`, so a screen reader switches voice, and `data-lang-frame`, which
globals.css reads to let a hero in an English frame still bleed to the top of the page. A language
page with no English fallback on it carries no `data-lang-frame` at all, which is how to confirm from
the HTML that a page is wholly translated.

On a right-to-left page an English record or frame is `dir="ltr"`, and an English block keeps the
page's mirrored layout: the blocks in `MIRRORED_IN_ENGLISH` (`components/sections/SectionRenderer.tsx`:
the hero, story, stats, platform pillars, banner, feature grid, the research, project, news and event
showcases, partner logos, calls to action and the arc rail), and every block an editorial page draws
itself (`blockFrame`), are framed `dir="rtl"`. Inside such a frame globals.css aligns the text right
and sets `unicode-bidi: plaintext`, so each English sentence still reads left to right and keeps its
full stop at its end. Every other English block is `dir="ltr"`.

`scripts/languages-check.ts` holds this in CI: against the built site it fetches one page of each route
type in Hindi, Bengali, Urdu, Santali and English and checks the interface words, the `lang="en"`
marks, the canonical, the alternates and the sitemap.

### 8.3 Discovery

- **Alternates.** `withLanguageAlternates` (`lib/seo.ts`) gives each interface page `hreflang`
  links for every served language, by BCP 47 tag, and `x-default` (the English), a self canonical in
  its own language and Open Graph `og:locale` from the registry (`en_IN`, `hi_IN`, `bn_IN`) with the
  others as alternates. A record's page in a language its record is translated into gets the self
  canonical and `og:locale`; its alternates are in the sitemap only (§8.2).
- **Sitemap.** `app/sitemap.ts` adds every served language's URL of each interface page, and of each
  record in the languages it reads whole in (`translatedLocales`) and of each translated studio page in
  the languages its title and every block read in (`studioPageLocales`), one query for every language
  each, every entry carrying the same `alternates.languages`.
- **Robots.** `/<code>/search` for every served code and the localized newsletter confirm and
  unsubscribe pages are disallowed, as their English originals are.
- **`<html lang>`.** Served as the language's tag by the page's own root layout (§8.1), with `dir` and
  `data-script` outside English, and no script involved. The language boot script (`lib/i18n/boot.ts`) is rendered on English pages only, where it
  does nothing but the remembered-language redirect (§8.4).

### 8.4 The language picker

The language is chosen in the header's accessibility menu, not a control of its own: `SiteHeader`
hands `AccessibilityMenu` a `language` section, which renders `LanguagePicker`
(components/site/LanguagePicker.tsx) as the panel's first section, above the theme. The studio's menu
(English only) passes no `language`. Like the rest of the panel, the section is drawn only while the
menu is open, so a closed menu adds nothing to a page's HTML. It is built to the approved board
("Accessibility menu, with Language"). On a desktop the panel is 288px wide under its button; on a
phone it spans the screen, 16px from either edge, and scrolls inside it
(`max-h-[calc(100dvh-6rem)]`). The panel cannot be
`fixed` there, because the header pill's `backdrop-filter` makes the pill the containing block, so
`AccessibilityMenu` sets its left and width from the button's box every frame while it is open on a
phone, following the pill as it springs between its two widths.

The section starts collapsed: one row (`aria-expanded`) with the label "Language", the current
language's own name and a chevron. Opening it shows a line of help and the picker, in the panel's own
type and field recipes. The picker is a field (`role="combobox"`, `aria-autocomplete="list"`,
`aria-activedescendant`) that shows the current language's name while the list is closed; focusing
it selects the name for typing over. A click, an arrow key or typing opens the list as a dropdown
under the field; while it is open the field has a search icon and, once something is typed, a clear
button. A visually hidden polite live region reads "23 languages", or "4 of 23 languages" while a
search is narrowing, only while the list is open.

- The list is one fixed order: English, Hindi and Bengali, then every other served language A to Z by
  English name. The current language keeps its place and is marked by a tint and a tick.
- A search keeps the languages whose own name, English name or code begins with what was typed, in
  either script: "ma" finds Maithili, Malayalam, Manipuri and Marathi; "தமி" finds Tamil.
- When nothing matches, the list gives way to "No language matches …" and a button that shows them
  all again.

Each option is the language's name in its own script, with `lang`, `dir` for right-to-left and
`data-language-name`, and its English name beside it in smaller type (none beside English itself).
The current option has `aria-selected="true"`. Focus stays in the box while you navigate:

- the arrow keys, Home and End move through the options;
- Enter chooses;
- Escape or Tab closes the list and clears the search; a second Escape closes the menu, which returns
  focus to its button.

Choosing stores the language and opens the same page in it (`router.push`). The picker lists
`LOCALES`, so a language appears in it the moment it is served, and nothing in it assumes a number.
The Accessibility page's Languages section is a different control, `LanguageGrid`
(components/site/ds/LanguageGrid.tsx): a search box over a grid of links, one per served language,
each to the Accessibility page in that language and stored on click like a choice in the picker.

The picker's words are `common.languagePicker`, with the clear button's label from
`shared.select.clearSearch`. On a language page the layout hands them to the header in that language.
On an English page it hands nothing, and the picker reads its English default from the English files,
so an English page's payload carries none of them.

The choice is remembered without a prompt. Choosing a language stores it in `localStorage` and in the
`cxa_language` cookie (a year, `SameSite=Lax`). A later request for an English address from a reader
whose cookie names a served language is redirected, temporarily, to the same page in that language by
a `redirects()` rule with a `has` cookie condition in next.config.ts: it is answered by the routing
layer before any page or function runs, so an English page costs nothing more and no cached page
varies by cookie. The boot script still sends a reader whose choice is only in `localStorage` there
before anything paints, and writes the cookie as it does. Search, the newsletter's confirm,
unsubscribe and media addresses, the studio, the API and file downloads are never redirected.
Choosing English stores "en", which no rule matches, so the reader then stays on English addresses.
There is no banner and no pop-up.

### 8.5 Fonts

One Noto family per script, self-hosted in `fonts/` as that script's subset alone, fetched by
`scripts/fetch-fonts.ts` like every other face, with its OFL licence in `fonts/licences/`:

| Script (`data-script`) | Languages | Face | woff2 |
|---|---|---|---|
| `Deva` | brx doi hi kok mai mr ne sa | Noto Sans Devanagari | 117 KB |
| `Beng` | as bn | Noto Sans Bengali (has Assamese's ৰ ৱ) | 105 KB |
| `Gujr` | gu | Noto Sans Gujarati | 110 KB |
| `Guru` | pa | Noto Sans Gurmukhi | 33 KB |
| `Knda` | kn | Noto Sans Kannada | 89 KB |
| `Mlym` | ml | Noto Sans Malayalam | 87 KB |
| `Mtei` | mni | Noto Sans Meetei Mayek | 21 KB |
| `Orya` | or | Noto Sans Oriya | 97 KB |
| `Olck` | sat | Noto Sans Ol Chiki | 15 KB |
| `Taml` | ta | Noto Sans Tamil | 49 KB |
| `Telu` | te | Noto Sans Telugu | 121 KB |
| `Arab` | sd | Noto Naskh Arabic | 92 KB |
| `Arab` + `:lang(ur)`, `:lang(ks)` | ur ks | Noto Nastaliq Urdu | 233 KB |

Urdu and Kashmiri are read in Nastaliq, so they get it, at more than twice the size of Naskh; it has
Kashmiri's ٲ ٳ ۄ ۆ. Sindhi cannot have it: Nastaliq lacks ڪ and ۾, and Sindhi is printed in Naskh.

They are declared in `app/script-fonts.ts`, which only the language root layout imports, with
`preload: false` and a `unicode-range` for their script, so an English page carries none of their
`@font-face` rules or classes. That layout puts `data-script` and `scriptFontClass(script)` — the
classes of all thirteen — on `<html>`, and `globals.css` rebuilds every stack on `<body>` under
`html[data-script]` with the page's own face first and the other twelve after it, so a name in another
script is drawn in its own face. A page downloads a face only once it draws a character of its script.
Under `html[data-script]`, text that is not `lang="en"` loses its tracking and its drop cap, headings
get 1.35 line height, and the Arabic-script pages get a deeper type scale (Urdu and Kashmiri, in Nastaliq, the deepest).

Until a face arrives, its text is drawn in a system face sized to match it, so the swap moves nothing
(`display: "swap"` on every face). `app/script-fallbacks.ts` lists, per script, the system faces found
on Windows (Nirmala UI), Linux (Noto, Lohit) and macOS (Kohinoor, the Sangam MN faces, Geeza Pro), each
with a `size-adjust` for 400, 600, 700 and 800 and the web face's own ascent and descent; the language
root layout writes them as `@font-face` rules over `local()` names, and each stack names them after its
web face. Fraunces does the same through `FrauncesFallback` in `globals.css`, over Times New Roman,
Liberation Serif or Tinos, which share their widths; neither Fraunces face is preloaded, and Plus
Jakarta Sans is the only face that is. The numbers come from laying the site's own text out in each face in headless Chrome on
Windows, Ubuntu and macOS runners and comparing advance widths with the web face's. Times New Roman
measured the same on all three (115.24% upright, 108.45% italic). On a throttled run where the face
arrived a second after first paint, the layout shift was 0 at 1440 and 390 with the real face painted.
A machine with none of the listed faces draws the script in whatever it has, unadjusted, until the web
face arrives.

The language picker names every language in its own script on every page, English included. Those
names are set in "CxA Language Names" (`[data-language-name]`): plain `@font-face` rules in
`globals.css` over twelve tiny files, one per script, cut by the fetcher to exactly the letters of the
names in `lib/i18n/locales.ts`, and a thirteenth, from Nastaliq, for the names of Urdu and Kashmiri,
under "CxA Language Names Nastaliq" (27 KB in all). An English page fetches one only when the open
menu paints a name. The studio's Translations screen marks its names the same way.
`npm run font-check` fails when a name changes and the files have not been cut again.

### 8.11 Right to left

Urdu, Kashmiri and Sindhi pages carry `dir="rtl"` on `<html>`. Nothing is written twice for them:
`postcss-logical-rtl.js`, registered after Tailwind in `postcss.config.js`, rewrites the compiled CSS
so every physical left and right follows `dir` —

- margin, padding, scroll-margin and scroll-padding `-left`/`-right` → `-inline-start`/`-end`; `left`
  and `right` → `inset-inline-start`/`-end`; `border-left*`/`border-right*` → `border-inline-*`; the
  four corner radii → `border-start-start-radius` and the rest; `text-align: left/right` →
  `start/end`; a four-value shorthand that differs left to right → its block and inline halves;
- what has no logical keyword at the site's browser floor (Chrome 111) onto three properties that
  `globals.css` sets on every `[dir]` element: translates (`--tw-translate-x`, `translate`, and
  `translate()`, `translateX()`, `translate3d()` in `transform`, keyframes included) are multiplied
  by `--rtl-sign`; `float` and `clear` name `--rtl-start-side`/`--rtl-end-side`; and so does a
  gradient's `to left`/`to right`, which covers `bg-linear-to-l/r`.

In a left-to-right page every rewrite computes to what was written, so English renders exactly as
before; only its stylesheet's bytes differ. A `dir="ltr"` island inside an RTL page resets the three
properties for itself. A rule that must stay physical carries `--rtl-mirror: none` (the plugin removes
it): `.cxa-crop` places a crop measured from the photograph's left edge, and the Research page's
people-and-projects drawing (`network.css`) places every face, bead, medallion and title at an x the
server has already mirrored, to match its threads, which the SVG mirrors with a transform. CSS from `node_modules`
(maplibre) is not touched. The scroll-lock gutter mirrors with everything else, on the expectation that
the browser draws an RTL document's scrollbar on the left (not checked in a browser; an engine that
keeps it on the right puts the gutter on the wrong side while an overlay is open). The two embroidered
edge strips swap their mirror in RTL.

Also under `[dir="rtl"]`: directional lucide icons are flipped (arrows, chevrons, the arrow-up-right of
a link, send, log in and out, undo and redo; never the external-link mark, quotation marks or anything
clock-like); `lang="en"` text without a `dir` of its own runs left to right in an isolated box aligned
like its surroundings; `mailto:` and `tel:` links, code, and email, phone and URL inputs run left to
right, so a phone number's groups keep their order.

**What does not mirror.** Inline styles and positions written by script are out of the plugin's reach.
Some stay LTR, which is harmless; the ones that would half-flip, because a class around them flips
while the script does not, are kept left to right:

- `dir="ltr"` on the widget on an RTL page only, with `dir="rtl"` back on the sentences inside:
  `MapHoverCard` (`style={{ left }}`), `CinematicScroll`'s shuttle bead and ring of chips (inline
  `left: 50%` / `left: x%`), `ArcCarousel` (framer `x` and `left: -CARD_WIDTH / 2`), `PigmentDrift`
  (inline `left: %`), the box maplibre draws in (`MapCanvas`, `CraftMap`) and `BeforeAfterSlider`'s
  frame (inline `translate3d`, `clientX` maths and arrow keys; its one caller is a route shown in
  English, already inside a left-to-right frame). Each reads the block's `locale`.
- `Popover` (a measured inline `left`) is not an island, because its content is the caller's: `align`
  is mirrored when the anchor reads right to left, and the panel takes the anchor's `dir` where it
  differs from that of the element it is portalled to.
- Stays LTR: inline `paddingRight: var(--scroll-gutter)` in `MediaLightbox`, `CinematicStory`, `Dialog`
  and `ToastProvider` (the gutter is on the wrong side only while an overlay is open); arrow-key
  navigation in `MediaLightbox`, `CinematicStory`, `Calendar` and `Tabs` (ArrowRight
  still means next); pointer effects (`PointerGlow`,
  `ParticleField`, `SplashCursor`), which follow the pointer and need nothing.
- The contact form's honeypot in `ContactFormSection` sits at inline `left: -9999px`, and at `right:
  -9999px` on an RTL page, where the left is the side that scrolls. The test is the page's direction,
  not the form's: SectionRenderer hands an English form on an RTL page `pageDir`.

Avoid Tailwind's `rtl:` and `ltr:` variants for anything the plugin already mirrors: they would flip it
twice.

### 8.6 What a language costs

- **English: nothing.** Every translation helper returns before querying when the locale is `en`, so an
  English render issues exactly the queries it did before. The English HTML gains the boot script (about
  1 KB) and nothing else: the language picker renders only when the accessibility menu is opened, and
  only the Accessibility page carries `LanguageGrid`'s links.
- **Caching is the English caching.** Each language page has its English page's `revalidate`. The
  language layout and every dynamic language page return `[]` from `generateStaticParams`, so a page
  in another language is rendered on its first request and then cached under ISR; the build does not
  grow, however many languages are switched on.
- **One publish refreshes every language.** `refreshPublicSite()` calls `revalidatePath("/",
  "layout")`, which already covers the language tree. Nothing new has to be called after a write, and
  saving a translation in the studio refreshes the site like any other save. After a publish a page
  can cost one render per language instead of one — but only for the languages somebody actually
  opens.
- **One query per render site.** A render in another language adds one indexed lookup on
  `content_translations` per place that shows stored words: one for the frame (menus, footer, tagline,
  announcement), one for all of a page's blocks, and one per list of records. Never one per string.

### 8.7 The translation memory

`ContentTranslation` (`content_translations`, [DATA-MODEL.md](./DATA-MODEL.md)) holds one row per
language and English source. It is **add-only**: no existing column was renamed or dropped, and the
English stays where it always was.

The row is found by **what the English says**: `sourceHash` is the SHA-256 of the kind and the
normalised English (plain text: Unicode-composed, whitespace collapsed; a rich-text document: its JSON
with keys sorted). `lib/i18n/content.ts` is the one place that hashes, for the renderer, the studio and
the data script alike. Two consequences follow, both deliberate:

- **A translation can never describe words the page no longer says.** When an editor changes the
  English, its hash changes, the lookup misses, and the English shows (marked `lang="en"`) until
  somebody translates the new words. Nothing goes stale silently.
- **The same English is translated once.** "Research" in the menu and in a button is one row.

What is translatable is declared, not listed: every block field made with `text()` and the rich-text
document in `lib/sections/schema.ts` tag themselves, and `lib/i18n/sections.ts` walks a block's schema
beside its data to find them, so a block added later is covered the day it ships. `text(max, help,
false)` opts a field out (a download category, a region slug). Records have a short list instead,
`lib/i18n/fields.ts`: a person's designation and department (never the name), a research area's title
and summary, a project's title, tagline and summary, a news article's title, subtitle and excerpt (its
own page adds its search title and description, `POST_PAGE_FIELDS`), an event's title, subtitle and
summary, each session of its programme (title and detail) and each speaker's role, a gallery album's
title and description (its collection, place, credit and tags each looked up on their own), a craft's
name and summary, a region's name, a menu label and a page's title and description. A project's, an article's,
an event's and an area's description are looked up beside them, each as a unit of its own (§8.2), and so
is each picture's caption and description, and each record's cover's description, on its cards and its
page (`pictureIn`, `picturesIn` in lib/i18n/lines.ts, which also covers a photograph framed in its place
for one screen). A person's biography is a description too (its rich text, or
its plain column for a profile with no rich text), and their research interests are one list, whole or
in English, on their profile, on their card and in the people filter alike. A craft's description is a
description too, its origin note a text, and its materials and its techniques one list each, on its page,
in the explorer's map list and in its filter chips. An article written in MDX keeps its text in English;
news categories, tags, an event's venue and address and people's names are shown as written.

### 8.8 Whole, or in English

The unit is **a block, a record or a menu item**: it is shown wholly translated, or wholly in English
with `lang="en"` on its element. Never blank, and never half of a card in each language.

- A showcase of research areas or people is translated only when its rows are.
- The craft explorer block stays English whole, because its cards carry schools, materials and dates
  with no translated fields; so do the form and document embeds, whose notices are not translated.
  The Craft explorer page itself is translated (§8.2).
- A project, news, events or gallery block translates its own cards and pictures, each whole or marked
  `lang="en"`, as its listing page does, with its dates in the page's language. A block listing
  publications or files stays English while it has rows to show, because those records have no
  translated fields.
- The page's one lookup (`localizeSections`) carries every picture's description too: each photograph a
  block names and each card's cover, people's photographs and partners' logos. A translated block shows
  them in the language; a block left in English keeps its pictures' English. A bundled photograph
  (lib/media/craft-imagery.ts) takes its title, its default alt text, and its region from the catalogue,
  `shared.craftImages` keyed by its slug (`craftImageIn`), on every block and on the credits page; its
  author, licence and source stay as the licence states them.
- A block's site links (every `link()` field) point at the page's language, translated block or not:
  `/about` becomes `/hi/about` on a Hindi page. So does a link to a page of the site inside rich
  text or an MDX article (`localizeContentHref`); a link to another site, an address already naming
  a language, and every link on an English page are left as written.
- Interface text — buttons, labels, empty states, form messages, error pages, the newsletter sign-up —
  lives in `lib/i18n/messages/<area>/<code>.ts`. Each language's file is typed
  `Translation<typeof en>`, a deep partial of the English, so a key English does not have fails
  `npm run typecheck`, and `messagesFor` fills any gap from English. `npm run messages-check`
  (`scripts/messages-check.ts`, in CI after Lint) fails, naming the language and the key, on a missing
  key, an extra key, an empty string, placeholders that differ from English, or plural forms that are
  not the language's CLDR categories, for every served language; it lists every other language's
  files with how complete they are. A new key can wait for its translations by being listed in
  `lib/i18n/pending-keys.ts`: the check then lets it fall back to English, and the page marks that text
  `lang="en"` through `englishFallback(locale, key)`. The check fails while the list holds anything on a
  build of `main` or `release/*`, or of a pull request into `main`, so English never ships in place of a
  translation. `Plural` has a form per CLDR category (`zero`, `one`, `two`,
  `few`, `many`, `other`) and `plural()` picks one with `Intl.PluralRules` for the language's tag.
  Client components receive their slice as a prop.
- The About ring sets the Centre's five aims by its nodes, inside the innermost ring of motifs. Each aim is
  the language's `drawings.rings.aims.*` word (`components/site/ds/drawings/words.tsx`), or while it has none
  the English aim in English letters on its arc, marked `lang="en"`. `npm run rings-check`
  (`scripts/rings-check.ts`, in CI after the messages check) renders the drawing in every language and fails
  on any word, as drawn, that reaches past r 90.9 by its node or r 86.7 in the phone stack, or that sits
  closer than 8 to its pair, with no allowance; the layout leaves room for its own rounding. Its last lines
  name the widest word and the closest pair to three decimals.
- Numbers are written in Latin digits in every language (`formatCount`, `-u-nu-latn`).
- Dates, lists and distances go through `dateFormat`, `listParts` and `kilometreParts` (`lib/i18n/format.ts`), never a bare `Intl` call.
  Where the runtime has data for a language only in another script, they put the page's own script back:
  Node resolves `mni-Mtei` to Manipuri in Bengali script, so Manipuri months are Manipuri Wikipedia's
  Meetei Mayek names. Where ICU's "and" or "or" is another language's, a list ends with the catalogue's
  own word, before the last item or, in Sanskrit, after it ("A, B, C वा"); Urdu, Kashmiri and Sindhi dates
  and lists take the Arabic comma. `npm run formats-check` (`scripts/formats-check.ts`, in CI after the
  rings check) formats dates, a count and both kinds of list in every language and fails on any letter
  outside the language's script, any digit other than 0–9, or an ASCII comma in Arabic script.
- The Centre's name is translated in every language, as faithfully as the language allows
  (`lib/i18n/centre-name.ts`, decided 27 December 2026). These are the site's own translations: no
  official form was found on the Centre's or IIT Kharagpur's materials, and one the Institute approves
  replaces ours there. The name is shown translated only while Settings holds the Centre's English name;
  another name typed there is shown as typed, marked `lang="en"`. It stays in English on share cards,
  on the About ring in Urdu, Kashmiri and Sindhi, whose letters come apart along a curve,
  in feeds and calendars, in structured data, in citations, in e-mail and in the studio.

### 8.9 Editing translations

**Studio → Translations** (editor and above) lists every translatable string of the key pages, the
menus, the tagline and footer, people's roles, research areas with their descriptions and At a glance
cards, people's biographies and research interests, projects with their descriptions, news articles
with their text and cover captions, events with their descriptions, programmes, speakers' roles and
picture captions, crafts with their descriptions, origin notes, materials and techniques, gallery
albums with their collections, places, credits, tags and picture captions, the picture captions of
projects and crafts, every record's cover description, and regions, each with its English
read-only beside a field for each served language, with coverage counts per language and a "missing
only" filter. "Translate this block" in the page builder opens it at that block. Every save goes through
`route()` and is audited like any other write.

The first translations ship as a data script, `scripts/translate-content-2026-12-24.ts`, in the style of
the other content scripts: it reads the English from the database, prints its plan, writes only with
`--apply`, never overwrites a translation edited in the studio, and audits every row it adds. It holds two
tables: `ENTRIES`, in Hindi and Bengali, covering the key pages' blocks, people's roles, biographies and
research interests, the research areas with their At a glance cards, the projects with their briefs and
team roles, News, events, crafts, albums, picture captions and cover descriptions, the menus and the
tagline; and `NAVIGATION`, in the other twenty languages, every string of `ENTRIES` keyed by the same
English, generated from the translators' files between its two GENERATED NAVIGATION markers. A string
neither table covers is reported MISSING and shown in English, marked `lang="en"`, until it is
translated in the studio. The script stops before it reads the database if `NAVIGATION` lacks a string of
`ENTRIES` in any language. A paragraph with a link, a bold run or a line break in it is written whole, as
`[words](href)`, `**words**` and `<br>` (`lib/i18n/paragraphs.ts`), so each language puts them where its
grammar does; the script refuses to start if a translation marks anything other than its English does.

### 8.10 Subscriber language

`NewsletterSubscriber.locale` (a `LOCALES` code, default `en`) is the language of the page somebody
signed up on, taken from `?locale=` on the form's action. It is written only together with a fresh
confirmation link, like the consent record, so it is always the language of the message they confirm
from; a sign-up after an unsubscribe or an expired link takes the new page's language, while a repeat
sign-up for a confirmed address, or one inside the resend cooldown, changes nothing.

The consent sentence beside the sign-up's checkbox is in the page's language too. Each language has its
own versioned wording, `2026-12-24.<code>` in `lib/newsletter/consent.ts`, and the consent record
stores the version and the sentence that page showed ([DATA-MODEL.md](./DATA-MODEL.md)).

- **What follows it.** The confirmation, welcome, already-subscribed and unsubscribe-receipt messages
  (subject, body, footer address) are written in it, from `lib/i18n/messages/newsletterMail`, and link
  to that language's pages: `/hi/newsletter/confirm`, `/hi/newsletter/unsubscribe`, `/hi/newsletter`.
  A `List-Unsubscribe` URL names no language; opened in a browser, it reads the subscriber's and
  lands on that language's unsubscribe page. The messages are plain text, so there is no HTML
  `lang` or `dir` to set; `localeDir()` in lib/i18n/locales.ts gives the `dir` for any markup that
  carries a `lang`.
- **The pages.** The confirm and unsubscribe pages render wholly in the address's
  language (§8.2). Their forms post with `?locale=`, so the handler answers in that language until
  it has found the subscriber; from then on their own language decides the sentence and the page
  it redirects to, so a Hindi subscriber who unsubscribes from an English issue lands on the Hindi
  page. English subscribers keep the bare English addresses.
- **What stays English.** Newsletter issues: their content is written in English, every template
  carries `<html lang="en">`, and their unsubscribe link opens the English page (the answer after
  the button follows the subscriber's language). The studio. The Centre's name in every message.
