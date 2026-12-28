# Data model

67 models and 20 enums in `prisma/contract.prisma`, Prisma 8's schema and the authoritative document.
Two of the models, `ProjectPublications` and `RelatedPosts`, are the join tables Prisma 7 kept
implicit, and every table has row-level security (`@@rls`). The schema's comments explain the fields;
this file shows the **shape between the models** and argues the decisions that no single model shows.
Where the two disagree, the schema is right.

**Baseline and migrations.** `9324a551…` is the **baseline** contract
(`migrations/app/20261224T2333_baseline`): what a database holds once Prisma 7's SQL history in
`prisma/migrations` has run, and what production was signed with at its handover. Each change since is a
Prisma 8 planned migration under `migrations/app`, from one storage hash to the next. Three so far:
`20261225T0405_craft_family` adds `Craft.family` (storage `a34a5684…`), `20261226T1814_post_sort_order`
adds `Post.sortOrder` (`87339c9a…`), and `20261227T0703_person_profile_order` adds
`ProjectMember.personOrder` and `PublicationAuthor.personOrder` (`bb982fbb…`, the current contract).
`prisma/schema.prisma` is a stub holding only the datasource `prisma7 migrate deploy` reads
(docs/DEPLOYMENT.md §1.3).

For how the data is *used* see [`ARCHITECTURE.md`](./ARCHITECTURE.md); for the request path see
[`REQUEST-LIFECYCLE.md`](./REQUEST-LIFECYCLE.md).

---

## 0. The two conventions that run through every table

**1. Soft delete.** Content models carry `deletedAt`, and the CMS deletes a record by setting it: the
recycle bin *is* `deletedAt IS NOT NULL`. What has no `deletedAt` is deleted outright: a page's blocks,
menu entries, redirects, news tags and categories, and the rows that link one record to another. Every
read path must filter on `deletedAt`, and must do so through `livePublishable(now)` from
`lib/content-live.ts` or `liveStatusWhere()` from `lib/content.ts` rather than by hand — they exist so
no call site hand-rolls the filter and forgets it once. ⚠ **They are
two and not one clever generic on purpose:** only the scheduled models have `publishAt` and
`unpublishAt`, and a filter must name only columns its model has. `Announcement` needs a third rule,
`isAnnouncementActive()` in `lib/announcements.ts`, read in `components/site/AnnouncementBar.tsx`,
because its window is `isActive` / `startsAt` / `endsAt` and not a `ContentStatus` at all.

**Where a model gates on a PAIR of conditions, the pair gets a name too.** `Person` is the one that
does: publication is one switch and `isVisible` — the editor's "show this person in the directory" — is
a second, independent one. A published person with `isVisible` off is kept off every roster and off
their own page, which 404s rather than staying reachable by its address. The pair is
`listablePersonWhere()` in `lib/people/roster.ts`, and it is `{ ...liveStatusWhere(), isVisible: true }`
— read it from there rather than writing it out. A roster page and the header menu's per-group count
taken with two different predicates produce a menu entry that leads to an empty page, or hide a group
that has people in it, and neither is visible to anybody who is not comparing the two.

⚠ **Several reads still spell that pair out inline** — `app/(site)/people/[slug]/page.tsx`, its
`opengraph-image.tsx` and the people branches of `lib/sections/resolve.ts` among them. They agree with
the function today. Each is a conversion waiting for the next time somebody is in that file; not one of
them is a licence to write another.

A record with `deletedAt` is hard-deleted in three places only:

| Delete | What goes | Where |
|---|---|---|
| The nightly purge | Media and stored files soft-deleted longer than `MEDIA_PURGE_AFTER_DAYS` (30 by default), bytes first | `/api/cron/purge` |
| **Delete for good** in the recycle bin | One record at a time, master administrators only, refused while anything else refers to it | `app/api/studio/recycle-bin/purge-record.ts` |
| **Delete permanently** on an account | The `User` row stays as a tombstone with `erasedAt` set, so every foreign key that points at it survives; its `Session`, `OAuthAccount` and `ContentLock` rows and the address's own `StudioAccess` entry are deleted | `lib/auth/erase-account.ts` (`OPERATIONS.md` §10) |

**2. Audited mutation.** Every write goes through `lib/audit.ts`, which writes the row, a `Revision`
and an `AuditLog` entry **inside one transaction**. A log that can exist without the change — or the
reverse — is a log nobody can trust during an incident, which is the only time anybody reads it.

**A note on `Decimal`:** nothing in this schema uses it. Prisma's `Decimal` arrives over JSON as a
*string*, which is a trap the sibling product fell into; money and coordinates are `Float`/`Int`, and
where precision matters the value is stored as a string with its unit alongside
(`Project.fundingAmount`, `Publication.pages`).

---

## 1. Identity, access and the trail

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
erDiagram
    User ||--o{ Session : "refresh-token families"
    User ||--o{ OAuthAccount : "linked identities"
    User ||--o{ AuditLog : "acted"
    User ||--o{ Revision : "authored"
    User ||--o{ ContentLock : "holds"
    User ||--o{ StudioAccess : "added / revoked"
    User ||--o{ ResearchAreaContributor : "contributes to"
    ResearchArea ||--o{ ResearchAreaContributor : "studio contributors"
    ResearchArea ||--o{ ResearchAreaContributorInvite : "waiting for an account"
    User }o--o| MediaAsset : "avatar"

    StudioAccess {
        string email PK "an ADDRESS, or a DOMAIN carrying its leading @"
        enum   kind "EMAIL | DOMAIN"
        enum   grantedRole "the role the account is CREATED with, once"
        enum   allowedProviders "empty means any configured method"
        date   revokedAt "set, never deleted"
        date   lastSignInAt "answers: is this grant still used?"
    }

    User {
        string email PK
        enum   role "VIEWER 10 .. MASTER_ADMIN 70"
        bool   canPublish "WIDENS the role, never narrows it"
        bool   canManageMedia "same"
        string twoFactorSecret "encrypted at rest by lib/auth/totp.ts"
        int    failedLogins "8 → lockedUntil, 15 minutes"
        date   erasedAt "set by a permanent delete; the row stays as a tombstone"
    }

    Session {
        string refreshTokenHash PK "SHA-256. The token itself is NEVER stored"
        string familyId "rotation preserves it; reuse revokes the whole chain"
        string rotatedTo "set on rotation"
    }

    OAuthAccount {
        string providerAccountId "the provider's sub claim — the stable key"
        string email "for display and audit ONLY, never for lookup"
    }

    AuditLog {
        json before "the FULL prior entity, not a diff"
        json after  "the FULL new entity"
        string actorId "the actor"
        string actorEmail "the actor's address at the time, so a deleted user does not erase the trail"
        string ipAddress "the client IP, from lib/request-ip.ts only (AUDIT-PRIVACY.md)"
        string ipHash "keyed HMAC of the same address, for search across fingerprint-only rows"
    }

    Revision {
        string entityType "polymorphic"
        string entityId
        int    version
        json   data
    }

    ContentLock {
        string entityType "advisory, with a HARD 5-minute expiry"
        string entityId
        date   expiresAt "refreshed by a 60-second heartbeat"
    }
```

### `StudioAccess` — one column, two kinds of grant

`email` holds an address (`ada@example.org`) when `kind` is `EMAIL` and a domain **carrying its
leading `@`** (`@iitkgp.ac.in`) when it is `DOMAIN`. Two nullable columns were considered and are
worse in three specific ways:

- **Uniqueness.** Postgres does not compare `NULL`s, so two nullable unique columns cannot express
  "this row is listed exactly once" — a domain could be added twice as `(NULL, '@x.ac.in')` and the
  index would permit both. Which grant the sign-in path found would then be a coin toss, and so would
  the role somebody got.
- **Every reader.** The audit log's `entityLabel`, the duplicate 409, the sign-out lookup, the
  console's row label and `resolveAccess` itself all read one identity string today. A second column
  makes each of them a two-branch expression, and the branch somebody forgets is the one that logs an
  empty label against the widest grant on the list.
- **Collision.** The `@` is **stored, not stripped**, so a domain key can never equal an address key:
  a real address always has a local part in front of its `@`. It is also what makes the sign-out
  lookup an exact suffix match — `endsWith` on `@iitkgp.ac.in` cannot sweep in `evil-iitkgp.ac.in`,
  which a bare `iitkgp.ac.in` would.

`kind` is therefore the *answer*, not a duplicate of it, and `lib/auth/access.ts` requires it to
agree with the shape before honouring a domain match — a hand-edited row fails closed.

`grantedRole` applies **once**, at account creation on first sign-in. Re-reading it later would
silently undo an administrator's promotion or demotion on the user's next visit.

⚠ There is deliberately **no index on `kind`**. Every lookup that matters goes through the unique
index on `email`, because a domain is stored as a key rather than derived at query time. A two-value
enum on a table with tens of rows is the textbook case where the planner picks a sequential scan
anyway.

### `ResearchAreaContributor` — a grant that widens one research area

A row lets one studio user draft and edit one research area's projects, publications, news articles
and events. It never narrows the user's role and never confers publishing, which stays `canPublish`.
An editor or above adds and removes rows from the area's studio screen; every add and remove writes a
`PERMISSION_CHANGE` audit entry with entity type `ResearchAreaContributor`.

`ResearchAreaContributorInvite` is the same grant for an address with no account yet, keyed on the
lower-cased email. The transaction that creates the account turns each invite into a contributor row
(`claimVerticalInvites()` in `lib/verticals.ts`) and deletes it. It is a table of its own, not a column
on `StudioAccess`, for three reasons: an editor cannot write the access list (master administrator only),
an address admitted by a domain grant has no `StudioAccess` row to hang it on, and an invite must never
widen who may sign in. Signing in still needs a place on the access list.

### `PendingEdit` — a contributor's change to a live record, held for an editor

An editor publishes, so a contributor's save of a published or scheduled project, publication, article
or event does not touch the row the site reads. It is kept here, one row per record (`entityType`,
`entityId` unique, like `Revision`'s polymorphic key), and a second save merges into it; a field set
back to its published value drops out, and a row with nothing left is deleted. `changes` is the request
body as the contributor sent it, so publishing replays it through the record's own PATCH route as the
editor (`app/api/studio/pending-edits/[id]`) and every check, side table, search update, revision and
audit entry is the one that route always writes. `baseUpdatedAt` is the live row's `updatedAt` when the
changes were first held: when the record has been saved since, the editor is told that publishing
writes these fields over it. Holding, publishing, discarding and withdrawing are all audited on the
record. There is no foreign key to the record, because the key is polymorphic; the dashboard queue and
the publish route skip, and the publish route deletes, a row whose record has gone.

### `Session` — a family, not a row

The refresh token is 32 bytes of CSPRNG output and **only its SHA-256 is stored**, so a database leak
yields nothing replayable. `familyId` survives rotation, which is what makes "revoke this login and
every descendant of it, without touching the user's other devices" expressible at all. Presenting an
already-rotated token revokes the whole family: a legitimate retry after a lost response and an
attacker replaying a stolen token are indistinguishable, and the safe reading is theft.

### `Revision` — polymorphic on purpose

`(entityType, entityId, version)` rather than one revision table per model. A per-model table would
mean a migration for every new content type, which is precisely what the section model exists to
avoid. `data` is the full serialised entity, so "restore version 4" is a write of `data` and not a
replay of diffs.

---

## 2. Pages and the typed section model

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
erDiagram
    Page ||--o{ PageSection : "ordered blocks"
    Page }o--o| MediaAsset : "seoImage"
    PageTemplate }o..o{ PageSection : "shapes, at creation time only"

    Page {
        string slug PK "FULL PATH, no leading slash. '' is the homepage"
        enum   status "DRAFT IN_REVIEW SCHEDULED PUBLISHED ARCHIVED"
        date   publishedAt "set on FIRST publish only, never cleared"
        date   publishAt "SCHEDULED → PUBLISHED. Also checked at READ time"
        date   unpublishAt "PUBLISHED → ARCHIVED. Also checked at READ time"
        bool   isSystem "home, about, contact, privacy — the CMS refuses to delete these"
        bool   seoNoIndex
        date   deletedAt
    }

    PageSection {
        enum type "one of 33 SectionType values"
        int  position "dense, 0-based, UNIQUE per page"
        json data "validated against the Zod schema for `type` on every write"
        bool isVisible
        string label "editor-facing only. NEVER rendered"
    }

    PageTemplate {
        string key PK "matching a built-in id SHADOWS it everywhere"
        json   blocks "TYPES and LABELS — never payloads"
        bool   isHidden "retire an arrangement, including a built-in"
        date   deletedAt
    }
```

### `PageSection.data` is the whole hybrid

`Page` owns routing, SEO and publication state. `PageSection` owns ordered, typed content whose
payload is a `Json` column — so **a new homepage section or a new layout is a new `SectionType` value
and a renderer, never a migration.** Everything a researcher actually curates (people, projects,
publications, news, events, crafts, media) stays a first-class relational table, because those are
queried, filtered, sorted and cited: burying them in JSON would make "publications by year, by
author" a full-table scan over a document blob.

`@@unique([pageId, position])` plus a dense ordering is why a reorder is **one** request carrying the
whole new order. N independent updates can interleave, two blocks then claim one position, and the
constraint refuses one of them *after* some of the others have landed — leaving the page
half-reordered with no record of what happened.

⚠ **`PageSection` has no `deletedAt`.** A deleted block does not go to the recycle bin; the studio's
confirm dialog says so in as many words. Its `Revision` rows survive it, which is the only trace
left.

⚠ **`data.anchor` sits outside every schema**, so validation strips it. The studio merges it back on
the client *and* the server handler must put it back too (`mergeSectionData` in
`lib/sections/anchor.ts`), or the client's merge is undone one layer down.

### `PageTemplate` holds block **types**, never block **payloads**

`blocks` is an ordered list of `{ type, label, purpose, overrides }`. Every payload is built at the
moment of use by `defaultSectionData()` and then validated by `parseSectionData()`. Two properties
follow, and both are why this table is not "a page to clone":

- **A template cannot go stale.** When a block's schema gains a field or changes a default, every
  template — including one an administrator wrote eighteen months ago — follows on its next use. A
  table of stored payloads would keep handing out last release's shape forever.
- **Every payload is valid by construction**, so a template can never produce the editor-only error
  card that an unparseable `PageSection.data` renders as.

`overrides` is the narrow exception, and it is merged over the seed and **re-parsed** — so an
override naming a field that no longer exists is stripped by `z.object()` rather than failing. A
template can lose a nicety across a schema change; it can never produce an invalid page.

---

## 3. The curated content graph

These are the tables the showcase blocks read, and the reason they are relational rather than JSON.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
erDiagram
    ResearchArea ||--o{ Project : ""
    ResearchArea ||--o{ Publication : ""
    ResearchArea ||--o{ Post : "vertical"
    ResearchArea ||--o{ CoeEvent : "vertical"
    ResearchArea ||--o{ ResearchAreaMember : "people shown"
    Person ||--o{ ResearchAreaMember : ""
    Project }o--o{ Publication : "ProjectPublications"
    Project ||--o{ ProjectMember : ""
    Person   ||--o{ ProjectMember : ""
    Project  ||--o{ ProjectMilestone : ""
    Project  ||--o{ ProjectPartner : ""
    Partner  ||--o{ ProjectPartner : ""
    Project  ||--o{ ProjectFile : ""
    FileAsset ||--o{ ProjectFile : ""
    Project  ||--o{ ProjectFaq : ""

    Publication ||--o{ PublicationAuthor : ""
    Person      ||--o{ PublicationAuthor : ""

    Post }o--o| Category : ""
    Post ||--o{ PostTag : ""
    Tag  ||--o{ PostTag : ""
    Post }o--o| User : "author"
    Post }o--o{ Post : "RelatedPosts"

    CoeEvent ||--o{ EventAgendaItem : ""
    CoeEvent ||--o{ EventSpeaker : ""
    Person   ||--o{ EventSpeaker : ""
    CoeEvent ||--o{ EventTag : ""
    Tag      ||--o{ EventTag : ""
    CoeEvent ||--o{ EventRegistration : ""

    CraftRegion ||--o{ Craft : ""
    CraftSchool ||--o{ Craft : ""
    CraftRegion ||--o{ CraftRegion : "RegionTree"
    Craft ||--o{ CraftMedia : ""

    GalleryAlbum ||--o{ GalleryItem : ""
```

### A research area is a vertical

Projects and publications have always been filed under one area. `Post.researchAreaId` and
`CoeEvent.researchAreaId` (nullable, `SET NULL` when the area is removed) do the same for news and
events, so all four kinds belong to a vertical in the same way: by their own column, and nothing
inferred through a project. `ResearchAreaMember` is the ordered list of people an area's public page
shows first, each with an optional role ("Lead"); people on the area's published projects follow,
de-duplicated. The Research page's drawing threads each person on an area's list to that area, as it
threads a project's team to the project (`lib/research/network.ts`).

### The columns that decide what a showcase can do

| Model | Has `publishAt` / `unpublishAt`? | `isFeatured`? | Notes |
|---|---|---|---|
| `Page` | **yes** | no | `livePublishable(now)` |
| `Post` | **yes** | yes | `livePublishable(now)`; the News page is ordered by `sortOrder`, which editors set by dragging on *News › Order on the site*, then by publication date, newest first (`lib/news/order.ts`); every article starts at 0, so a new one starts at the top. The feeds, search and related reading stay by date (`ARTICLE_ORDER`) |
| `Person` | no | no | `listablePersonWhere()` — `liveStatusWhere()` **and** `isVisible`, see §0; ordered by `sortOrder`, which is the promise its help text makes |
| `ResearchArea` | no | no | `liveStatusWhere()`; `sortOrder` |
| `Project` | no | yes | `liveStatusWhere()`; ordered by `sortOrder`, which editors set by dragging on *Projects › Order on the site* (`lib/projects/order.ts` holds the order and its tie-breakers); also `state: PROPOSED / ACTIVE / COMPLETED / ON_HOLD`, a *different* axis from `status` |
| `Publication` | no | yes | `liveStatusWhere()`; `year` + `kind` are the indexed pair; *Publications* (newest first, its default), a project's page, a person's page until its list is arranged (below), a publications block and a publication's list of others from its year put the newer first by `year`, then `month`, then title; a record with no month counts as its year's earliest, and *Oldest first* is the mirror |
| `CoeEvent` | no | yes | `liveStatusWhere()`; `endsAt ?? startsAt` decides upcoming vs past, and every public list of events orders by `startsAt`, never by when the record was made. An events block set to upcoming is not drawn while none is |
| `Craft` | no | yes | `liveStatusWhere()`; `family`, free text and nullable, is the category the Craft Explorer filters by |
| `GalleryAlbum` | no | no | `liveStatusWhere()` |
| `Partner` | **no `status` at all** | no | Gates on `isVisible` |
| `FileAsset` | **no `status` at all** | no | Gates on `isPublic` + `expiresAt` |

⚠ The last two rows are why `lib/sections/resolve.ts` cannot apply one filter uniformly. Calling
`liveStatusWhere()` on `Partner` would name a column it does not have.

⚠ **`Project.state` and `Project.status` are two different things** and the naming is unfortunate but
deliberate: `status` is publication (is it on the site?), `state` is the project's own life cycle (is
the work running?). A project-showcase block filters on `state` and is *still* subject to `status`.

### `personOrder`: each profile's own order

A person's page lists projects and publications in the order an editor sets by dragging on that person's
studio screen. The order is a number on the link row, `ProjectMember.personOrder` and
`PublicationAuthor.personOrder`, so one project can stand first on one profile and last on another.
`null` means nobody has placed it: an unplaced project goes after the arranged ones, in the site's order,
and an unplaced publication goes before them, newest first, because it is new. `lib/people/profile-order.ts`
holds both orders for the page and the studio's board. ⚠ A team or an author list is saved by deleting its
rows and writing them again, so both routes read these numbers first and write them back; a new writer
of either table must do the same.

### Publications: `authorLine` beside `PublicationAuthor`

`Publication.authorLine` is free text and `PublicationAuthor` is a relation to `Person`. Both exist
because both are true: the citation must print the author list **exactly as published**, including
the co-authors who have never been near this CMS, while "papers by this person" needs a join. One
cannot be derived from the other.

### `Person.department` is free text, and nothing normalises it

`department` is a nullable `String` with no enum, no lookup table and no unique index, and that is a
decision rather than an omission. The units the Centre's people belong to are not the Centre's to
define: an institute department, a ministry office, a visiting artisan's own guild. That list changes
without anybody telling this CMS, and contract §10 forbids making a field mandatory where it is not
answerable — an editor filing a visitor at nine on a Monday cannot be made to wait for an
administrator to create a row first.

**The cost of that is paid in the data, and it is paid by an editor.** The directory's Department
facet lists the distinct values in the column, so two spellings of one unit are two options in the
filter and two halves of one group of people, visibly. ⚠ **The answer is to correct the profiles in
Studio → People, and it is deliberately not code.** Deciding that `CSE` and `Computer Science and
Engineering` are one department is not a string problem, and a roster of about thirty people has a
handful of units: keeping their names consistent is a few minutes of an editor's attention, where a
similarity score in every reader's browser would one day merge two real departments and hide one where
nobody would notice. A facet that quietly merged them would be a facet nobody ever fixed.

⚠ **Two things follow for anyone writing a new query against this column.**

- **`DISTINCT department` is a list of spellings**, which — the column being kept tidy by hand — is
  also a list of units. It stops being one the moment somebody types a fifth spelling, and the place
  that shows is the Department filter on `/people`.
- **Nothing rewrites the column.** The studio trims on write (`app/api/studio/people/route.ts`) and
  stores what was typed. There is no migration, no merge job and no canonical column to keep in step,
  which is what makes correcting a spelling in the studio take effect at once and lose nothing.

### `Tag` is shared; `Category` is not

`Tag` joins to both `Post` and `CoeEvent`, so "heritage textiles" means one thing across the site and
the merge endpoints (`/api/studio/news/tags/[id]/merge`) can fold duplicates. `Category` belongs to
news alone and is a single-select — a piece has one home section.

---

## 4. Media, derivatives and files

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
erDiagram
    MediaFolder ||--o{ MediaFolder : "FolderTree"
    MediaFolder ||--o{ MediaAsset : ""
    MediaAsset  ||--o{ MediaVariant : "derivatives"
    MediaAsset  ||--o{ MediaCollectionItem : ""
    MediaCollection ||--o{ MediaCollectionItem : ""
    MediaAsset  ||--o{ GalleryItem : ""
    MediaAsset  ||--o{ CraftMedia : ""
    MediaAsset  ||--o{ ProjectMedia : ""
    MediaAsset  ||--o{ EventMedia : ""
    FileAsset   ||--o{ FileVersion : ""

    MediaAsset {
        string objectKey PK "the ORIGINAL. Retained forever"
        enum   kind "IMAGE VIDEO AUDIO DOCUMENT MODEL_3D PANORAMA"
        string checksum "SHA-256 of the BYTES — the duplicate key"
        string blurDataUrl "16px WebP data URI, generated once at upload"
        string altText "'' is meaningful: decorative"
        date   deletedAt "purged by the cron after MEDIA_PURGE_AFTER_DAYS"
    }

    MediaVariant {
        string label "thumb sm md lg xl og"
        string format "avif | webp"
        string objectKey PK "DERIVED from the original's key, not random"
    }

    MediaFolder {
        string path PK "materialised '/events/2026/convocation' — one query per subtree"
    }

    FileAsset {
        string slug PK
        bool   isPublic "nobody outside the CMS may download it until this is true"
        date   expiresAt "enforced server-side at the download route"
        int    downloadCount
    }

    FileVersion {
        int    version
        string objectKey PK "old bytes stay reachable"
    }
```

### The original is never a variant row

"Delete every variant and regenerate" is therefore always safe, and it is safe *repeatedly*, because
`buildVariantKey` derives a derivative's key from the original's. A regeneration lands on the same
keys, so the CDN serves the improved bytes at URLs already embedded in published pages — no
cache-busting query string, no stale references.

### `checksum`, not `fileName`

The duplicate detector compares SHA-256 of the bytes. `IMG_0421.jpg` collides constantly; identical
bytes almost never do. A duplicate is **reported, not silently merged** — the administrator decides
whether to keep both.

### Every back-relation to `MediaAsset` is `onDelete: SetNull` at the referring side

Removing a photograph must never cascade into deleting the article that used it. The exceptions are
the join tables (`ProjectMedia`, `EventMedia`, `CraftMedia`, `GalleryItem`,
`MediaCollectionItem`), where the row *is* the association and has no meaning without both ends, and
`MediaVariant`, a derivative of the asset itself.

### `FileAsset` is versioned; `MediaAsset` is not

Replacing a dataset issues a new `FileVersion` and leaves the old bytes reachable, so a citation of
"v2 of the Bagru corpus" does not silently start resolving to v3. A photograph has no such
obligation, so replacing one re-runs the derivative pipeline in place.

---

## 5. Search, redirects, navigation, settings and analytics

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
erDiagram
    NavigationItem ||--o{ NavigationItem : "NavTree"
    NavigationItem {
        string location "header | footer | utility — a STRING, not an enum"
        string href "an address, never a page id"
        string parentId "self-relation, onDelete Cascade"
        int    position
        bool   isExternal
        bool   isVisible
    }
    SearchDocument {
        string entityType "unique with entityId"
        string entityId
        string title
        string body "PLAIN TEXT, markup stripped"
        string url
        bool   isPublished "denormalised, recomputed by the publish cron"
    }
    Redirect {
        string source PK
        string destination
        bool   permanent "308 vs 307"
        int    hits
    }
    Setting {
        string key PK "one row per GROUP, not per setting"
        json   value "validated by a Zod schema in lib/settings/schema.ts"
    }
    PageViewDaily {
        date   day
        string path
        string country
        int    views
        int    uniques
    }
    DownloadEvent {
        string entityType
        string entityId
        date   day
        int    count
    }
    SearchQueryLog {
        date   day
        string query
        int    hits
        int    count
    }
    RateLimitBucket {
        string key PK "keyed hash of route and connection, never an IP"
        float  tokens
        date   refilledAt
        date   expiresAt "the purge cron deletes rows past it"
    }
    SearchReindexQueue {
        string entityType PK "post or event"
        string entityId PK
        date   queuedAt
    }
    ContentTranslation {
        string locale "a registry language code, never en; unique with sourceHash"
        enum   kind "TEXT | DOC"
        string sourceHash "SHA-256 of kind and normalised English"
        string source "the English that was translated"
        string text "a TEXT translation"
        json   doc "a DOC translation, same shape as a block body"
    }
```

### `SearchDocument.isPublished` is the one denormalisation that needs a job

It is computed at **write** time, but publication is resolved at **read** time from `publishAt` /
`unpublishAt` — so it goes stale with nothing more than the clock advancing. Two visible symptoms: a
page past its `unpublishAt` 404s at its own URL while its title keeps coming back from `/search` and
`/api/public/suggest`, and a scheduled article goes live at its minute but stays missing from the
site's own search until somebody re-saves it. `resyncPublishedFlags()` inside `/api/cron/publish`
recomputes from the source rows rather than from what that pass happened to transition, so a
deployment whose cron has been down converges on its first run afterwards.

`body` is plain text with markup stripped (`plainTextFromSections`, `plainTextFromMdx`) so a query
never matches a JSON key name out of a Tiptap document.

### `RateLimitBucket` is the shared counter for the newsletter sign-up limit

The in-process limiter in `lib/ratelimit.ts` counts per Vercel instance, so the sign-up form's five per
quarter hour per connection could be multiplied by the instance count. `lib/ratelimit-postgres.ts` keeps
that bucket here instead: one `INSERT … ON CONFLICT DO UPDATE … WHERE` per request refills the bucket
from the database clock and takes a token only when one is there, so parallel requests from every
instance serialise on the row. `key` is an HMAC of the route and the connection under the signing
secret, so the table holds no IP address. RLS is on and there are no policies (the application connects
as the owner). `/api/cron/purge` deletes rows whose `expiresAt` has passed; a deleted row reads as a full
bucket, which is what it would have refilled to. If the query fails, that request is counted in the
in-process bucket instead and the failure is logged.

### `SearchReindexQueue` holds what a rename could not re-index in its own transaction

A category or tag rename or merge changes the words of every article and event filed under it, and
re-indexes the first 500 (`REINDEX_LIMIT` in lib/search/reindex-queue.ts) inside its own transaction so
that a large category cannot hold the write open. The rest are queued here in the same transaction, and
each run of `/api/cron/publish` indexes up to 500, oldest first, in transactions of 100 and for at most 20 seconds, until the queue is empty; a record queued twice
is held once (the key is the record). *Rebuild index* (`reindexAll`) empties the queue, because it
rewrites everything. RLS is on with no policies, like `rate_limit_buckets`.

### `ContentTranslation` is keyed by what the English says, not by where it is

The site in every language but English (ARCHITECTURE.md §8) reads its stored words from one table,
`content_translations`: `locale` (a language code from lib/i18n/locales.ts, never `en`), `kind`
(`TEXT` or `DOC`), `sourceHash`, `source` (the English as it was translated), and either `text` or `doc`
(a rich-text document of the same shape as a block's `body`). It is unique on `(locale, sourceHash)`,
and that unique index is the only index the page reads need: each lookup (`loadTranslations` in
`lib/i18n/content.ts`) asks for all its strings in one `sourceHash IN (…)` query.

There is deliberately **no foreign key** to the block, record or setting the English came from.
`sourceHash` is the SHA-256 of the kind and the normalised English (`lib/i18n/content.ts`), so:

- a row cannot go stale — when the English is edited, its hash changes, the old row stops matching and
  the page shows the new English, marked `lang="en"`, until it is translated;
- the same English in two places ("Research" in a menu and on a button) is one row, translated once;
- the content tables are untouched. Translations were added beside them, never as renamed or new
  columns on them.

The cost of that choice is that an orphaned row (its English edited away) is never deleted by itself.
It is inert — nothing looks it up — and it is what lets an editor undo a change to the English and get
the translation back. RLS is on with no policies, like every table here.

### `Redirect` exists because an institutional URL outlives an editor's filing decision

A page address is quoted in papers, syllabi and emails written years earlier. `app/(site)/[...slug]` and
every record page (a project, a person, an article …) check this table **before** they 404
(`leaveForMovedPage`, `lib/moved-page.ts`), and `permanent` decides 308 (replace the old address in caches,
bookmarks and indexes) versus 307 (do not). The visitor goes through `/moved` (`MOVED_PATH` in
`lib/pages.ts`), which counts the visit in `hits` and sends them on with the row's own status.

### `NavigationItem` — the one ordered tree with no constraint holding it up

Every menu on the site is rows in this table: `location` separates the header, the footer columns and
the utility bar, so one studio screen drives all three. `getNavigation()` in
`lib/navigation-server.ts` reads the whole table in **one** query and assembles the tree in memory —
a recursive query per level would be three round trips for a two-level menu, on every page.

Three things about it are worth knowing before you write to it:

⚠ **There is no `@@unique([location, position])`**, deliberately unlike `PageSection`'s
`@@unique([pageId, position])`. Nothing in the database would catch two rows both claiming position
3. That absence is why **both** writers rewrite an ordered set *whole, in one transaction* rather
than issuing N updates: `PUT`/`PATCH /api/studio/navigation` replaces the menus by description (every
row is created anew, so every row gets a new id), and `PATCH /api/studio/navigation/order` moves the
**existing** rows by id and touches only `position` and `parentId` — a drag that changed thirty ids
would invalidate every reference to them and rewrite thirty audit payloads to record a change of
position. The order body must name **every** item in the location; a set missing one is refused
rather than half-applied. `position` is not sent at all: it is the index among the items sharing a
`parentId`, computed on the server, because a client could otherwise send two 3s and no 4 and leave
the server deciding what that meant.

⚠ **The depth cap and the cycle check live in the route, not in the schema.** The self-relation
`NavTree` permits an item to be its own ancestor, which would make the tree builder recurse forever —
the site's *header* would hang rather than render, on every page. Two levels is the ceiling the
editor and the renderers can show; a third level in a header menu is a level nobody finds, and the
one a CMS lets an administrator create by accident. `onDelete: Cascade` here (contrast
`CraftRegion`'s `RegionTree`, which is `SetNull`) because a sub-item has no meaning without the item
it sits under.

**`location` is a plain `String`, not an enum**, so a row can hold a fourth value — and one that
does is *stranded*: `buildTrees()` drops it from every menu and reports it back to the studio as a
`stranded` count, so an item that has silently stopped appearing is named on screen instead of being
hunted for in the database.

**No rows is not emptiness.** A fresh installation has none, and a site with an empty header looks
broken rather than new, so `getNavigation()` falls back to `DEFAULT_HEADER` / `DEFAULT_FOOTER` in
`lib/navigation.ts` — which is also the path an unreachable database takes, because the site layout
calls this for every page the build renders and a throw here failed the whole build on whichever page
Next happened to prerender first. `prisma/seed.ts` writes the same defaults as real rows, so an
administrator can immediately edit what they see.

**Two child lists in the header are not rows here at all.** The Centre's social accounts hang under
Contact (`socialNavChildren`, `lib/socials.ts`) and the roster's non-empty person groups hang under
People (`peopleGroupNavChildren`, `lib/people/groups.ts`); `components/site/SiteHeader.tsx` mints both
as plain `NavNode`s and appends them to whichever entry the administrator gave that href. Neither
belongs in this table, and for the same reason: **a row an administrator can edit is a row an
administrator can be wrong about.** The socials are already one setting on one screen, and a second
copy of them as menu rows would let the header say one thing and the settings another; a group's
address is a code route with exactly eight possible values and nobody types it. Being nodes rather
than a second kind of menu is what gets them everything the existing dropdown already does — the
hover-and-focus disclosure, the phone sheet's always-expanded child list, Escape, focus restoration,
the active-page treatment, both themes and the reduced-motion branch — with nothing re-implemented.

⚠ **The two are injected on opposite sides of `resolveActiveHref`, and the order is load-bearing.**
The groups go in **before** it: they are pages on this site and must be eligible for the active-page
treatment. The socials go in **after** it: they are foreign origins, and handing an `https://` URL to
a path matcher is at best wasted work. The header's own comments say so at both call sites.

⚠ **An empty group is offered no menu entry and still has a page.** `listablePeopleByGroup()` omits
the groups nobody is in, so the submenu leads only to somebody; `app/(site)/people/group/[group]`
exists for all eight regardless, because an address that survives and a menu entry that leads
somewhere are different promises. That is not the contract §1.6 truncation rule either — nothing is
hidden, because an empty group has nothing in it to hide.

### `Setting` is one row per group

`key` is a group name, `value` is that whole group's JSON, and `lib/settings/schema.ts` holds a Zod
schema per group. `getSettingsCached` / `getSettingCached` are `cache()`-wrapped, so a layout and a
page cost one read per request rather than two.

### The analytics tables are pre-aggregated, and deliberately coarse

`PageViewDaily` is unique on `(day, path, country)` and `DownloadEvent` on
`(entityType, entityId, day, country)`. Nothing stores a per-visit row: there is no identifier to
join one to, day-and-country granularity answers every question the studio's analytics screen asks,
and the table cannot grow without bound with traffic.

---

## 6. Engagement: inquiries, registrations, announcements, newsletter

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
erDiagram
    ContactSubmission }o--o| User : "assignee"
    CoeEvent ||--o{ EventRegistration : ""
    Announcement }o--o| User : "createdBy"
    NewsletterSubscriber ||--o{ NewsletterDelivery : ""
    NewsletterIssue ||--o{ NewsletterDelivery : "one copy per subscriber"

    ContactSubmission {
        enum   state "NEW IN_PROGRESS REPLIED ARCHIVED SPAM"
        string formKey "which inbox this lands in — the CONTACT_FORM block chooses it"
        float  spamScore "lib/spam.ts — scored, never silently dropped"
        date   deletedAt
    }
    EventRegistration {
        enum   state "PENDING CONFIRMED WAITLISTED CANCELLED ATTENDED"
        string certificateCode "unique; set with certificateIssuedAt"
    }
    Announcement {
        enum   tone "INFO SUCCESS WARNING URGENT"
        date   startsAt "the window is isActive + startsAt + endsAt"
        date   endsAt   "NOT a ContentStatus — hence its own where-builder"
        bool   dismissible
    }
    NewsletterSubscriber {
        string emailKey PK "normalised; `email` keeps what was typed"
        enum   status "PENDING CONFIRMED UNSUBSCRIBED"
        string consentText "the sentence they actually read, COPIED not referenced"
        string consentVersion
        string locale "a LOCALES code; the language of its own messages, never of an issue"
        date   deletedAt "erasure. NOT the same act as unsubscribing"
        date   bouncedAt "permanent SES bounce; cleared by a fresh confirmation"
        date   complainedAt "spam complaint; also unsubscribes"
    }
    NewsletterDelivery {
        enum   kind "4 transactional kinds, ISSUE, ISSUE_TEST"
        enum   state "RECORDED SENDING SENT FAILED SUPPRESSED CANCELLED"
        string emailKey "kept even when the subscriber row is gone"
        string issueId "UNIQUE with subscriberId: one copy per reader"
        int    attempts "capped at 5"
        string claimToken "which drain run holds the row"
        date   nextAttemptAt "backoff after throttling or a 5xx"
        string providerMessageId "SES message id"
    }
    NewsletterIssue {
        string title
        string subject
        string preheader
        json   body "Tiptap JSON, as every other body"
        enum   template "CLASSIC or one of six designs"
        json   templateData "the design's record ids and short lines"
        enum   status "DRAFT SCHEDULED SENDING SENT CANCELLED"
        date   scheduledAt
        int    recipientCount "plus sent, failed and suppressed counts"
    }
```

### The newsletter's four facts, which decide its whole shape

1. **Subscribing is a double opt-in.** A `POST` creates a `PENDING` row; only a confirmation link
   that was actually clicked promotes it to `CONFIRMED`. "The row exists" and "this person asked to
   hear from us" are two different statements, and only `status` carries the second. Every read
   meaning "who would a mailing go to" must filter on `status = CONFIRMED`, never on the presence of
   a row.
2. **Unsubscribing is not deleting.** An `UNSUBSCRIBED` row is a **suppression record** — the
   evidence that this address asked to be left alone. Deleting it would leave the next import or the
   next sign-up form with no way to know. `deletedAt` is a different act entirely: an erasure
   request, where the person has asked to be *forgotten* rather than merely left alone, and it is the
   only one that loses the suppression.
3. **The consent record is evidence, and is therefore copied rather than referenced.**
   `consentText` holds the sentence the person actually read, in full, at the moment they agreed to
   it. Editing the wording next year must not silently rewrite what everybody who signed up this year
   is recorded as having agreed to. `consentVersion` is kept alongside so a whole cohort can be
   found. English is `2026-08-14`; every other language has its own wording, versioned
   `2026-12-24.<code>` (lib/newsletter/consent.ts), so the record holds the sentence in the language its
   page showed.
4. **Every message goes through an outbox.** `NewsletterDelivery` holds one row per message this
   application decided to send, written *before* the send. Transactional mail is created already
   claimed and sent inline by the request; issue copies are queued `RECORDED` and sent by the drain,
   which claims rows with `FOR UPDATE SKIP LOCKED`, settles them under its `claimToken`, releases claims
   older than ten minutes and fails a row after five attempts (`lib/newsletter/outbox-store.ts`). With no
   sender configured every row simply waits as `RECORDED`. The row holds no link and no body; the drain
   recomposes both when it sends.

`locale` (default `en`) is the language of the page they signed up on. It is written only with a fresh
confirmation link, so it matches the message they confirm from, and the four transactional messages
and their links follow it; issues are English for everybody ([ARCHITECTURE.md](./ARCHITECTURE.md) §8.10).

### A newsletter link names the subscriber's id, never the address

Confirm and unsubscribe tokens sign the row's `id` (plus, for a confirmation, the stored nonce and an
expiry) under `newsletter:v2:<purpose>:` (`lib/newsletter/tokens.ts`), and the pages look the address up
to show it masked. v1 tokens carried the address; they are still verified so a link already in a mailbox
keeps working, and none is minted. v1 can be deleted once no `WELCOME`, `ALREADY_SUBSCRIBED` or `ISSUE`
row was sent before the release that minted v2, because those carry unsubscribe links that never
expire; on 2026-12-24 there were none.

### Newsletter issues

`NewsletterIssue` is composed in Studio → Newsletter issues and sent to `mailableSubscriberWhere()` —
`CONFIRMED`, not erased, not bounced, not complained. Queueing is idempotent twice over: the issue's
status moves `DRAFT`/`SCHEDULED` → `SENDING` in a guarded update, and `(issueId, subscriberId)` is
unique in the outbox. Its counts are a snapshot the drain refreshes; the issue screen groups the outbox
live. The model has no foreign key to `users` (`createdById`/`sentById` are plain ids) so its migration
touches no existing table but the outbox. Test copies are `ISSUE_TEST` rows with no subscriber and are
never counted; their unsubscribe link points at `/newsletter` and they carry no `List-Unsubscribe`.

A `SCHEDULED` issue with no subject, or without what its design needs, is **held**. `CLASSIC` needs a
body; the other designs need the pieces `lib/newsletter/template-data.ts` names, and the lead story,
event or papers among them must still be published when the issue is due (`designedIssueProblem` in
`lib/newsletter/template-resolve.ts`). `enqueueIssue` locks the row, finds nothing to send, and leaves
it `SCHEDULED`, so the scheduler and Send never queue an empty mailing. The studio
shows the reason beside the issue (`lib/newsletter/issue-readiness.ts`), and the drain's response
counts held issues. Changing a `SCHEDULED` issue needs publishing access; an author without it can edit
only drafts.

`template` is the design the issue is sent in. `CLASSIC` is the plain layout every issue had before the
designed templates, and it is the column's default, so an older issue renders exactly as it did.
`templateData` holds the chosen design's fields, validated per design by
`lib/newsletter/template-data.ts`: record ids (news, events, publications, crafts, media) and short lines.
The ids are read when the issue is rendered, and only live records are used, so an issue never mails a
story that has since been unpublished; a missing record drops out of its block. It is null for
`CLASSIC`. Pictures are cut to each slot once, as JPEGs, and stored under the original's variant folder
(`lib/newsletter/email-images.ts`), so the purge removes them with the asset.

The email never points at storage. Each picture's address is on the site's own domain,
`/newsletter/media/<media id>/<w>x<h>-<crop>.jpg` (`app/(site)/newsletter/media/[id]/[file]/route.ts`),
which sends the stored cut with a year's cache lifetime. It sends only sizes some design draws
(`lib/newsletter/email-slots.ts`) and only pictures on a published record or in a scheduled, sending or
sent issue that is not deleted (`lib/newsletter/email-media-access.ts`). As the drain renders the copy it
sends, it adds every picture in it to `emailMediaIds`, so a sent email keeps its pictures after a story
is unpublished or a cover is swapped. A test copy's addresses, and the studio preview's, carry a 30-day
preview signature instead, because a draft's pictures are on neither list. Anything else is a 404. The faces load from
`/email-fonts/`, byte-for-byte copies of `fonts/` with their licences, which `scripts/font-check.ts`
holds to that and `next.config.ts` serves with `Access-Control-Allow-Origin: *`. The **Newsletter images**
workflow, run by hand, proves both against a production build and a private bucket.

### `ContactSubmission.spamScore` scores rather than drops

`lib/spam.ts` records a score and a reason on the row and files it as `SPAM`; nothing is discarded
silently. A false positive on an enquiry from a funder is not recoverable if the message never
existed.

---

## 7. The enums, in one place

| Enum | Values | Where the meaning lives |
|---|---|---|
| `Role` | `VIEWER` `AUTHOR` `MEDIA_MANAGER` `RESEARCHER` `EDITOR` `ADMINISTRATOR` `MASTER_ADMIN` | Ranks in `lib/permissions.ts` — the single source of comparison |
| `AuthProvider` | `PASSWORD` `GOOGLE` `MICROSOFT` `YAHOO` | `lib/auth/oauth.ts` |
| `AccessKind` | `EMAIL` `DOMAIN` | `lib/auth/access.ts` |
| `ContentStatus` | `DRAFT` `IN_REVIEW` `SCHEDULED` `PUBLISHED` `ARCHIVED` | `lib/content.ts` — labels, tones and `isLive()` |
| `AuditAction` | 14 values, from `CREATE` to `ROLLBACK` | `lib/audit.ts` |
| `SectionType` | 33 values | `lib/sections/registry.ts` for the palette, `lib/sections/schema.ts` for the payloads |
| `MediaKind` | `IMAGE` `VIDEO` `AUDIO` `DOCUMENT` `MODEL_3D` `PANORAMA` | The three upload allow-lists |
| `PersonKind` | `FACULTY` `SCIENTIST` `RESEARCHER` `STUDENT` `STAFF` `VISITOR` `ALUMNUS` `DC_HANDICRAFTS` | People showcase's `kind` filter. ⚠ Declaration order is **not** roster order — `DC_HANDICRAFTS` was appended by `ALTER TYPE … ADD VALUE` and belongs at the head; `PERSON_KIND_ORDER` in `lib/people/groups.ts` decides the order, the labels and the eight `/people/group/<slug>` addresses |
| `ProjectStatus` | `PROPOSED` `ACTIVE` `COMPLETED` `ON_HOLD` | ⚠ the project's own life cycle, **not** publication |
| `PublicationKind` | 12 values, `JOURNAL_ARTICLE` … `BOOKLET` | `lib/citation.ts` decides the citation form per kind |
| `EventMode` | `IN_PERSON` `ONLINE` `HYBRID` | |
| `RegistrationStatus` | `PENDING` `CONFIRMED` `WAITLISTED` `CANCELLED` `ATTENDED` | |
| `AnnouncementTone` | `INFO` `SUCCESS` `WARNING` `URGENT` | Colour never carries the meaning alone (contract §11) |
| `SubmissionStatus` | `NEW` `IN_PROGRESS` `REPLIED` `ARCHIVED` `SPAM` | |
| `SubscriberStatus` | `PENDING` `CONFIRMED` `UNSUBSCRIBED` | Three values, not a boolean pair — see §6 |
| `NewsletterMailKind` / `NewsletterMailState` | the outbox's two axes | `lib/newsletter/outbox-store.ts` owns every state transition |
| `NewsletterIssueStatus` | `DRAFT` `SCHEDULED` `SENDING` `SENT` `CANCELLED` | `lib/newsletter/issues.ts` |
| `NewsletterTemplate` | `CLASSIC` `DISPATCH` `FIELD_NOTES` `SPOTLIGHT` `INVITATION` `RESEARCH` `ANNOUNCEMENT` | `lib/newsletter/template-data.ts` |
| `TranslationKind` | `TEXT` `DOC` | `lib/i18n/content.ts` — how the English is normalised and hashed for each |
