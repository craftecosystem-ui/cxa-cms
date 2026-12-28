<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/hero-dark.svg">
  <img src="docs/readme-kit/assets/hero-light.svg" width="100%" alt="Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform: the public site and the invisible studio that publishes it">
</picture>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://readme-typing-svg.demolab.com?font=Plus+Jakarta+Sans&weight=600&size=20&duration=2800&pause=900&color=C090F5&center=true&vCenter=true&width=760&lines=A+living+archive+of+Indian+craft;In+English+and+the+22+languages+of+the+Eighth+Schedule;A+public+site+in+front%2C+an+invisible+studio+behind;Drafts+never+leak%3A+checked+on+every+push;Served+from+Mumbai+on+Vercel">
    <img src="https://readme-typing-svg.demolab.com?font=Plus+Jakarta+Sans&weight=600&size=20&duration=2800&pause=900&color=762CB1&center=true&vCenter=true&width=760&lines=A+living+archive+of+Indian+craft;In+English+and+the+22+languages+of+the+Eighth+Schedule;A+public+site+in+front%2C+an+invisible+studio+behind;Drafts+never+leak%3A+checked+on+every+push;Served+from+Mumbai+on+Vercel" alt="A living archive of Indian craft. In English and the 22 languages of the Eighth Schedule. A public site in front, an invisible studio behind. Drafts never leak: checked on every push. Served from Mumbai on Vercel.">
  </picture>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Web-Next.js_16-1E1B2E?style=for-the-badge&labelColor=762CB1" alt="Web: Next.js 16">
  <img src="https://img.shields.io/badge/UI-React_19-1E1B2E?style=for-the-badge&labelColor=762CB1" alt="UI: React 19">
  <img src="https://img.shields.io/badge/ORM-Prisma_8-1E1B2E?style=for-the-badge&labelColor=762CB1" alt="ORM: Prisma 8">
  <img src="https://img.shields.io/badge/DB-Postgres_17-1E1B2E?style=for-the-badge&labelColor=762CB1" alt="Database: Postgres 17">
  <img src="https://img.shields.io/badge/Runtime-Node_26-1E1B2E?style=for-the-badge&labelColor=762CB1" alt="Runtime: Node 26">
  <a href="https://github.com/craftecosystem-ui/cxa-cms/actions/workflows/ci.yml"><img src="https://github.com/craftecosystem-ui/cxa-cms/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
</p>

The public face of the **Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform** at
IIT Kharagpur, live at **[aicraft.iitkgp.ac.in](https://aicraft.iitkgp.ac.in)**, and the CMS that
writes it. One Next.js application serves both: a cinematic, prerendered public site in English and
the 22 languages of the Eighth Schedule, and a studio at `/studio` that no public link points to.
Every write is audited, nothing is hard-deleted by an editor, and what is live is decided when a page
is read, not when a cron last ran.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/stats-dark.svg">
  <img src="docs/readme-kit/assets/stats-light.svg" width="100%" alt="At a glance: twenty-three languages, five publication states, four ways to sign in, four verification layers">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/divider-dark.svg">
  <img src="docs/readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

## <img src="docs/readme-kit/assets/icons/sparkles.svg" width="32" align="top" alt="">&nbsp; What it does

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/cards-dark.svg">
  <img src="docs/readme-kit/assets/cards-light.svg" width="100%" alt="What the portal does: public site, studio, typed sections, publishing, media, access, audit, newsletter and verification">
</picture>

| Surface | Route | What it is |
|---|---|---|
| **Public site** | `/` and `app/(site)/**` | Research areas, people, projects, publications, news, events, the Craft Explorer and India map, the gallery, the A–Z index, search, feeds and the newsletter. Every other language is served under its code (`/hi`, `/ta`, `/ur` …) from one route tree, `app/locale/[lang]/**`. Theme, reduced motion, larger text and high contrast are reader preferences set on `<html>` before first paint; the statement is at `/accessibility`. |
| **Studio** | `/studio` and `app/studio/**` | Pages and their blocks, every content type, media and files, navigation, redirects, templates, announcements, inquiries, subscribers and newsletter issues, translations, users and the access list, the audit trail, the recycle bin, analytics and health. |
| **Preview** | `/preview/[[...slug]]` | A page as it will look before publication, in the real site layout, gated by an HMAC of its slug so the link can be forwarded. |
| **Syndication** | `/news/feed.xml`, `/news/atom.xml`, `/events/calendar.ics` | RSS 2.0, Atom 1.0 and iCalendar, from published records only. |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/divider-dark.svg">
  <img src="docs/readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

## <img src="docs/readme-kit/assets/icons/workflow.svg" width="32" align="top" alt="">&nbsp; How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/pipeline-dark.svg">
  <img src="docs/readme-kit/assets/pipeline-light.svg" width="100%" alt="How a page goes live: draft, review, schedule, publish, archive">
</picture>

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart LR
  subgraph Visitors
    V["Reader<br/>public site"]
    E["Editor<br/>/studio"]
  end
  subgraph Vercel["Vercel · bom1 Mumbai"]
    RSC["Server Components<br/>prerender + revalidate"]
    API["Route handlers<br/>/api/studio, /api/public"]
    CRON["vercel.json crons<br/>purge · publish · logs-archive · newsletter-drain"]
  end
  subgraph GitHub["GitHub Actions"]
    ND["Newsletter drain<br/>/api/cron/newsletter-drain"]
  end
  PGC["Supabase pg_cron<br/>publish · newsletter-drain, every 5 minutes"]
  PG[("Supabase Postgres 17<br/>pooler :6543 · session :5432")]
  S3[("S3 media bucket<br/>through the CDN")]
  SES["Amazon SES<br/>newsletter and password links"]
  V --> RSC
  E --> API
  RSC --> PG
  API --> PG
  E -.->|"signed PUT"| S3
  V -.->|"images"| S3
  CRON --> API
  PGC --> API
  ND --> API
  API --> SES
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  classDef gold fill:#FAEECD,stroke:#CD9200,color:#1E1B2E
  class API accent
  class PG,S3,SES gold
```

The dotted arrows carry the bytes. A reader's image resolves to `NEXT_PUBLIC_CDN_URL` plus its object
key, and an editor's upload is a signed `PUT` straight at the bucket, bound to a declared size and
checksum, so a large video never passes through a function.

| Invariant | Where it is enforced | Why |
|---|---|---|
| **Soft delete everywhere** | Every read path filters through `livePublishable(now)` (`lib/content-live.ts`) or `liveStatusWhere()` (`lib/content.ts`) | An editor's delete goes to the recycle bin and can be restored. Only a master administrator's *Delete for good*, or the nightly purge of media binned for 30 days, removes a record. |
| **Audited mutation** | `lib/audit.ts` writes the row, its revision and the audit entry in one transaction | A log that can exist without its change cannot be trusted during an incident. |
| **Publication resolved at read time** | The same filters compare `publishAt` and `unpublishAt` with the clock | The publish cron only tidies the status column, so a stalled cron cannot leave an embargo readable or hold back a page that is due. |

**Pages are typed blocks.** A `Page` owns its route, SEO and publication state; its `PageSection` rows
are ordered blocks whose JSON payload is validated by a Zod schema, so a new kind of block is a
`SectionType` value, a schema, a renderer and an editor form, never a migration. Everything that is
queried, filtered or cited (people, projects, publications, crafts, events) is a table of its own
([docs/DATA-MODEL.md](docs/DATA-MODEL.md)).

**Publishing is immediate.** Authors draft, editors publish anything, and a researcher publishes their
own research, projects and publications. A save that a visitor could see marks the cached public pages
stale, so the next visit renders them fresh ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) §3).

**Every page in every language.** The interface is translated in all 22 languages, and stored content
comes from a translation memory the studio's Translations screen edits; a record with no translation
shows in English, marked `lang="en"`. Urdu, Kashmiri and Sindhi read right to left
([docs/ARCHITECTURE.md §8](docs/ARCHITECTURE.md#8-languages)).

**An access list decides who gets in.** A password, Google, Microsoft or Yahoo proves who someone is;
no session or account exists until the master administrator's studio access list names the address.
Roles run from `VIEWER` to `MASTER_ADMIN`, and a research-area grant lets a contributor draft for one
area without publishing ([docs/SIGN-IN.md](docs/SIGN-IN.md)). There is no admin link for visitors:
the studio is at `/studio` or `/console`, behind <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>, or seven
clicks on the footer wordmark.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/divider-dark.svg">
  <img src="docs/readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

## <img src="docs/readme-kit/assets/icons/code.svg" width="32" align="top" alt="">&nbsp; Built with

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,threejs,prisma,postgres,supabase,aws,vercel,docker,githubactions&theme=dark&perline=12">
    <img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,threejs,prisma,postgres,supabase,aws,vercel,docker,githubactions&theme=light&perline=12" alt="Next.js, React, TypeScript, Tailwind, three.js, Prisma, Postgres, Supabase, AWS, Vercel, Docker, GitHub Actions">
  </picture>
</p>

| Layer | What runs |
|---|---|
| Runtime | Node 26 LTS (`engines.node` `26.x`, on Vercel and in CI), npm 12 under an `allowScripts` policy |
| Web | Next.js 16 App Router, React 19 Server Components, TypeScript 7 for `tsc` (TypeScript 6 for the tools that need its API), ESLint 10, Tailwind 4 configured in CSS |
| Motion | framer-motion, GSAP, Lenis, React Three Fiber for the 3D surfaces, MapLibre for the maps |
| Editing | Tiptap 3 rich text, dnd-kit for ordering |
| Data | Prisma 8 (`@prisma/orm-postgres`) on node-postgres; Postgres 17 on Supabase in `ap-south-1`; the schema is `prisma/contract.prisma` |
| Storage and mail | S3 with presigned uploads; Amazon SES for the newsletter and password links |
| Hosting | Vercel functions in `bom1` (Mumbai), or one long-lived container from the `Dockerfile` |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/divider-dark.svg">
  <img src="docs/readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

## <img src="docs/readme-kit/assets/icons/terminal.svg" width="32" align="top" alt="">&nbsp; Quick start

### With Docker

```bash
docker compose up -d --build
```

| Service | Where | What |
|---|---|---|
| **app** | http://localhost:3000 | the site; the studio is at `/studio` |
| **postgres** | `localhost:55432` | `postgres:17-alpine`, production's major |
| **minio** | http://localhost:9001 | silo, the maintained MinIO fork; console `minioadmin` / `minioadmin` |
| *migrate* | one-shot | applies migrations and seeds, then exits; `app` waits for it |
| *minio-init* | one-shot | creates the `cxa-media` bucket and its read policy, then exits |

Sign in at http://localhost:3000/studio with `admin@cxa.local` / `docker-development-administrator`,
the development-only credentials in `docker-compose.yml`.

> [!WARNING]
> - **A `postgres-data` volume from before the Prisma 8 release (December 2026) stops `migrate`**, and
>   one from before October 2026 holds a PostgreSQL 16 cluster that will not start. Run
>   `docker compose down -v` once (after a `pg_dump` if the data matters); `up -d --build` re-seeds.
> - **After a schema change, rebuild both images.** `app` and `migrate` each carry their own copy of the
>   contract and the migrations, so use `docker compose build` or `up -d --build`.
> - **`NEXT_PUBLIC_*` values are inlined at build time**, so a change needs `--build`.

### Without Docker

```bash
cp .env.example .env                       # then fill it in; every variable is described there
npm install -g npm@12                      # once: allowScripts is an npm 12 feature
npm install
npx tsx scripts/ops/migrate-database.ts    # Prisma 7's history, then Prisma 8 signs and migrates
npm run seed                               # structural pages, settings and one administrator
npm run dev
```

A deployment must set `DATABASE_URL` (Supabase's transaction pooler, port 6543),
`DIRECT_DATABASE_URL` (the session pooler, port 5432, for migrations), a `JWT_SECRET` of at least 32
characters of real entropy (`openssl rand -base64 48`; the app refuses to start on a weak one) and
`NEXT_PUBLIC_SITE_URL`. Object storage (`S3_*`) is needed the moment anybody uploads
([docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).

`npx tsx prisma/seed.ts --with-corpus` adds a demonstration corpus about real Indian craft traditions
(58 regions, 42 crafts, 6 research areas, 24 people, 14 projects, 30 publications, 18 articles,
13 events and 13 partners) with no real person, DOI or grant number in it; `--purge-corpus` takes it
out again.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | `prisma contract emit`, then a production build |
| `npm run check` | Typecheck, lint, `route-check` and thirteen static checks (media selection, screens, media rendering, framing selection, video, fonts, interface text, the About ring, dates and lists in each script, theme, the site URL, row-level security, transaction scope). Run before every commit. |
| `npm test` | The Node test runner over `tests/**`; the `*.db.test.ts` files need a migrated database |
| `npm run smoke -- http://127.0.0.1:3000` | Drives the real HTTP surface signed in: every screen, every studio endpoint, a refusal and a full content lifecycle |
| `npm run leak-check -- http://127.0.0.1:3000` | Proves no draft or deleted record is reachable from the public site |
| `ADMIN_PASSWORD='…' npx tsx scripts/dev/grant-master-admin.ts <email> "<name>"` | Creates or promotes a master administrator; without `ADMIN_PASSWORD`, a provider-only account |
| `npx tsx prisma/seed.ts --replace-pages` | Re-applies the seeded page content over existing pages; refuses under `NODE_ENV=production` |
| `npx tsx scripts/fetch-craft-imagery.ts` | Re-fetches the bundled craft photography from Wikimedia Commons with its licence manifest |
| `npx tsx scripts/fetch-kalavigyan.ts` | Rewrites `lib/kalavigyan-pages.ts`, the KalaVigyan craft pages with a monograph; `--check` writes nothing and fails on drift |
| `node scripts/dev/shoot.mjs <url> <out.png> [w] [h]` | Screenshots the running site over the DevTools protocol |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/divider-dark.svg">
  <img src="docs/readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

## <img src="docs/readme-kit/assets/icons/book-open.svg" width="32" align="top" alt="">&nbsp; Documentation

| Question | Read |
|---|---|
| What are the design rules, tokens, motion and traps for UI work? | [docs/CONTRACT.md](docs/CONTRACT.md) |
| How does the system fit together, and where do I change what? | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| How do the pages in other languages work, and where are they translated? | [docs/ARCHITECTURE.md §8](docs/ARCHITECTURE.md#8-languages) |
| What happens on a page request, a studio save and an upload? | [docs/REQUEST-LIFECYCLE.md](docs/REQUEST-LIFECYCLE.md) |
| What is stored, and why is it shaped that way? | [docs/DATA-MODEL.md](docs/DATA-MODEL.md) |
| Who can sign in, with which roles, and how is a provider set up? | [docs/SIGN-IN.md](docs/SIGN-IN.md) |
| How do I deploy to Vercel or a server? | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| What runs on a schedule, and how are storage, backups, accounts and releases handled? | [docs/OPERATIONS.md](docs/OPERATIONS.md) |
| What does the audit log keep, and who sees it? | [docs/AUDIT-PRIVACY.md](docs/AUDIT-PRIVACY.md) |
| What was fixed in the October 2026 hardening? | [docs/security/2026-10-hardening.md](docs/security/2026-10-hardening.md) |
| Which decisions were taken, and why? | [docs/DECISIONS.md](docs/DECISIONS.md) |
| What is still open, and what went wrong before? | [docs/OUTSTANDING.md](docs/OUTSTANDING.md) |
| How is this README built? | [docs/readme-kit/README_STYLE.md](docs/readme-kit/README_STYLE.md) |

`.github/workflows/ci.yml` runs every check above against a `postgres:17-alpine` service on each pull
request and each push to `main`, then the build, `smoke`, `leak-check` and the language pages, with
object storage unset to prove the app runs without it. `readme-check.yml` checks this README and every
document under `docs/`.

| Claim here | Kept true by |
|---|---|
| The images | `docs/readme-kit/kit.json`, regenerated by `node docs/readme-kit/tools/build.mjs`; `readme-check.yml` fails if `assets/` drifts |
| The diagram | `readme-check.yml` renders it with mermaid-cli and on github.com |
| Scripts and checks | `package.json` `scripts` and `.github/workflows/ci.yml` |
| Cron schedules | `vercel.json` `crons`, `newsletter-drain.yml` and the `pg_cron` jobs in `scripts/ops/newsletter-drain-cron.ts` |
| Versions | `package.json` (`engines.node`, dependencies) and `docker-compose.yml` |
| Status | `git log --first-parent main`; change it with each release to `main` |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/divider-dark.svg">
  <img src="docs/readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

## <img src="docs/readme-kit/assets/icons/git-branch.svg" width="32" align="top" alt="">&nbsp; Status

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/timeline-dark.svg">
  <img src="docs/readme-kit/assets/timeline-light.svg" width="100%" alt="Release history: from the first release on 16 August to the release of 28 December 2026">
</picture>

| Date | Change |
|---|---|
| 16 Aug 2026 | First release: the site, the studio, typed sections and the media pipeline |
| 17 Aug 2026 | Pictures framed per screen size, end to end |
| 16 Sep 2026 | Access logs kept for the institute, and guarded |
| 9 Oct 2026 | Next 16.4, ESLint 10, TypeScript 7; functions moved to Mumbai; previews get their own origin |
| 10 Oct 2026 | Newsletter through SES; five security gaps closed; Prisma 7.10, Zod 4, Tailwind 4; npm 12 |
| 11 Oct 2026 | Two-step setup by QR code; password links by email |
| 14 Oct 2026 | Supabase Data API locked down: RLS on every table, `anon` revoked |
| 16 Oct 2026 | SES domain `aicraft.iitkgp.ac.in` verified |
| 22 Oct 2026 | Batched per-row writes and studio filters pushed into SQL, pinned by query-count tests |
| 1 Nov 2026 | Node 26 LTS and the latest stable dependencies; a master administrator can delete an account permanently |
| 23 Nov 2026 | Publishing immediate and drafts off the cache; each page loads only its own blocks' code (homepage 415 → 271 KB of JavaScript); sitemap, structured-data and alt-text fixes; Google Search Console verified |
| 25 Dec 2026 | Prisma 8, with production signed and migrated by the handover; the public site in all 22 languages of the Eighth Schedule, with a language picker, a Noto face for each script, right-to-left Urdu, Kashmiri and Sindhi and a Translations screen; the public pages redrawn to their design boards; a Privacy page; research-area contributors in the studio |
| 26 Dec 2026 | The home hero's stone jaali and the original gold gradient return; the Edit in studio pill is gone; the India map's pins carry their list numbers; the film's speed is the site's own pills; the language section of the accessibility menu opens on request with a searchable picker; English blocks mirror on right-to-left pages; every project, research area, craft and album has a cover and every project a brief; the Research page threads each area's people; the interface is translated in all 22 languages; the header's gold ring fills as the page is read; people's photographs fill their frames |
| 27 Dec 2026 | Projects, News and each profile's projects and publications are put in order by dragging in the studio; list filters are one line with a month and year range; emblems for the research areas and audiences, moving diagrams for the platform, events drawn as tickets; the About page's craft families follow a path with KalaVigyan's live craft counts, above twenty-nine questions; every virtual walkthrough and image vectorisation is a project of its own; every page, and every record with translated fields, reads in all 22 languages, and the Centre's name is translated in each |
| 28 Dec 2026 | The 2nd Toolkit Workshop's event, article and album name both its places |

Production runs `main` at the head of this history. What is still open is in
[docs/OUTSTANDING.md](docs/OUTSTANDING.md).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/footer-dark.svg">
  <img src="docs/readme-kit/assets/footer-light.svg" width="100%" alt="A living archive of Indian craft. Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, IIT Kharagpur, with the Office of the Development Commissioner (Handicrafts).">
</picture>
