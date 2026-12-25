/**
 * The end-to-end smoke test.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHY THIS EXISTS, AND WHAT IT CATCHES THAT NOTHING ELSE DOES.
 *
 * Three checks already guard this codebase, and each has a blind spot the others do not cover:
 *
 *   • `tsc` proves the code is internally consistent. It cannot see that a `fetch` string names a route
 *     that does not exist, because a path is a string.
 *   • `route-check` proves every path literal resolves to a handler exporting that method. It cannot see
 *     whether the handler WORKS — a route can exist, resolve, and 500 on every call.
 *   • `leak-check` proves nothing unpublished is publicly reachable. It never signs in, so it says
 *     nothing at all about the studio.
 *
 * What was missing is the obvious one: **does a request actually succeed?** Twenty-odd studio routes
 * shipped unreachable, and every single check above was green. The only thing that would have caught it
 * is asking the running application.
 *
 * So this drives the real HTTP surface, signed in, and asserts on what comes back — status codes
 * throughout, and for the public pages the BODY as well, because a page can answer 200 with the
 * studio's own "Add a heading" still in it and every check above stays green (see the header on
 * `PLACEHOLDER_PROMPTS` below — the only assertion anywhere that reads a visitor's HTML for the
 * studio's PROMPT TEXT; `scripts/leak-check.ts` also reads served bodies, for unpublished content):
 *
 *   1. every public route answers 200 AND serves none of the studio's own placeholder prompts, and a
 *      missing record answers 404 (never a soft-404);
 *   2. the studio is shut to an anonymous caller — pages redirect, API routes answer 401 JSON;
 *   3. every studio screen renders for an administrator;
 *   4. a lower tier is REFUSED with 403, not 500 — a refusal must not look like a fault;
 *   5. every studio GET endpoint answers rather than 404/405/500;
 *   6. a full content lifecycle works: create, read back, publish, appear publicly, soft-delete, 404.
 *
 * It creates its own fixtures and removes them in a `finally`, so a failed run leaves nothing behind.
 *
 * USAGE
 *   npm run build && npx next start -p 3000 &
 *   npm run smoke -- http://127.0.0.1:3000
 *
 * ⚠ IT WRITES TO THE DATABASE and it signs in as the seeded administrator, so it needs
 * SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in the environment. It refuses to run with
 * NODE_ENV=production.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

// First: loads .env before anything below reads the environment (see scripts/db.ts).
import { createScriptDatabase } from "./db";
import bcrypt from "bcryptjs";

import type { DbClient } from "../lib/database";
import type { ContentStatus } from "../lib/enums";
import { LOCALES, LOCALE_SEGMENT, PREFIXED_LOCALES, localeDir, localeTag } from "../lib/i18n/locales";
import { pagePreviewToken } from "../lib/pages";
import { allPlaceholderPrompts } from "../lib/sections/schema";
import { contains, startsWith } from "../lib/sql";
// lib/pages imports the application's own client (lib/db), a second pool to close at the end.
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();

const base = (process.argv[2] ?? "http://127.0.0.1:3000").replace(/\/$/, "");

const MARKER = "ZZSMOKE4KJ";

/** A lower-privilege account, created and removed by this script, to prove a refusal is a 403. */
const LOW_EMAIL = `${MARKER.toLowerCase()}-author@cxa.local`;
const LOW_PASSWORD = "correct-horse-battery-staple-smoke";
/** A second master administrator, created here and then deleted permanently through the studio's own route. */
const ERASE_EMAIL = `${MARKER.toLowerCase()}-erase@cxa.local`;
const VERTICAL_EMAIL = `${MARKER.toLowerCase()}-contributor@cxa.local`;
const VIEWER_EMAIL = `${MARKER.toLowerCase()}-viewer@cxa.local`;
const INVITE_EMAIL = `${MARKER.toLowerCase()}-invited@cxa.local`;
const CLAIM_EMAIL = `${MARKER.toLowerCase()}-claimed@cxa.local`;
const PICTURES = `${MARKER.toLowerCase()}-pictures`;
const PICTURE_EMAILS = [`${PICTURES}-hidden@cxa.local`, `${PICTURES}-live@cxa.local`] as const;

/** The newsletter-picture fixtures (section 1n), removed before the check, after it, and in `finally`. */
async function removePictureFixtures(): Promise<void> {
  await db.orm.public.Post.where((post) => post.slug.like(startsWith(PICTURES))).deleteAndCount();
  await db.orm.public.User.where((user) => user.email.in([...PICTURE_EMAILS])).deleteAndCount();
  await db.orm.public.MediaAsset.where((asset) => asset.objectKey.like(startsWith(`${MARKER.toLowerCase()}/pictures-`))).deleteAndCount();
}

/**
 * Prisma 7's `update` threw when its row had gone, which stopped the run ("could not complete"). Prisma 8's
 * `updateFirst` answers `null` instead, so the fixture writes below stop the run here, as they did.
 */
async function updated<Row>(write: Promise<Row | null>, what: string): Promise<Row> {
  const row = await write;
  if (row === null) throw new Error(`Record to update not found: ${what}`);
  return row;
}

interface Failure {
  what: string;
  detail: string;
}

const failures: Failure[] = [];
let checks = 0;

function check(ok: boolean, what: string, detail: string): void {
  checks += 1;
  if (!ok) failures.push({ what, detail });
}

/** A tiny cookie jar. `fetch` does not keep cookies, and the session is three of them. */
class Jar {
  private readonly cookies = new Map<string, string>();

  absorb(response: Response): void {
    // `getSetCookie` is the only correct reader: several cookies arrive in separate headers and
    // `get("set-cookie")` collapses them into one comma-joined string that cannot be split safely,
    // because an Expires date contains a comma.
    for (const raw of response.headers.getSetCookie()) {
      const pair = raw.split(";")[0] ?? "";
      const index = pair.indexOf("=");
      if (index <= 0) continue;
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      if (value === "" ) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }

  header(): string {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
  }

  has(name: string): boolean {
    return this.cookies.has(name);
  }
}

async function request(
  path: string,
  options: { method?: string; jar?: Jar; body?: unknown; expectRedirect?: boolean } = {}
): Promise<{ status: number; text: string; json: unknown }> {
  const headers: Record<string, string> = { Origin: base };
  if (options.jar) {
    const cookie = options.jar.header();
    if (cookie) headers.Cookie = cookie;
  }
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${base}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    // `manual` so a 307 is observable rather than followed — "the studio redirects an anonymous
    // caller" is the assertion, and following it would turn a correct refusal into a 200.
    redirect: "manual"
  });

  if (options.jar) options.jar.absorb(response);

  const text = await response.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: response.status, text, json };
}

const PUBLIC_OK = [
  "/",
  "/about",
  "/contact",
  "/research",
  "/projects",
  "/publications",
  "/people",
  /*
   * One of the eight per-group roster pages, because `/people` renders without ever touching them.
   * `app/(site)/people/group/[group]/page.tsx` is a dynamic segment, reached from the header submenu
   * and from one group page to the next, so the whole family could 404 while the directory above it
   * went on serving happily — the same shape of failure as the preview route in §1b, which was a
   * working front end aimed at a 404 for an entire release.
   *
   * ⚠ FACULTY BECAUSE IT IS THE ONE GROUP CERTAIN TO BE OCCUPIED: thirteen of the thirty profiles in
   * the production database are faculty, and §7b below re-orders that same group for exactly that
   * reason. Any other slug would be a check whose subject could legitimately be empty tomorrow.
   *
   * ⚠ AND A PASS HERE IS NOT EVIDENCE THAT ANYBODY IS LISTED. An empty group is a REAL page: it
   * answers 200 with an `EmptyState` and `noIndex` metadata rather than a 404, deliberately, because
   * the grade exists whether or not somebody holds it. So this line proves the route resolves and the
   * page renders, and nothing whatever about the roster. If a change to the roster ever empties the
   * faculty, this check stays green over a page with no one behind it — do not read it as a headcount,
   * and do not "strengthen" it into one here, where the fix for an empty group is an editor's work and
   * not a test's.
   */
  "/people/group/faculty",
  "/craft-explorer",
  "/gallery",
  "/news",
  "/events",
  "/search",
  "/robots.txt",
  "/sitemap.xml",
  "/manifest.webmanifest",
  // The translated routes in every served language (app/locale/[lang]; docs/ARCHITECTURE.md §8), plus
  // one route whose content stays English, so the frame around English content is exercised too. Eight
  // paths per language, so 16 checks here for each. With its missing record in `PUBLIC_404` and its two
  // checks in §1a, every language switched on adds 19 to the run, none of them in the totals quoted in
  // the notes above, which were counted before there were languages. Measured on CI: 190 checks with
  // Hindi and Bengali, 494 with eighteen languages besides English, 551 with twenty-one; 570 with all
  // twenty-two.
  ...PREFIXED_LOCALES.flatMap((locale) =>
    ["", "/about", "/research", "/people", "/contact", "/craft-explorer", "/newsletter", "/news"].map(
      (path) => `/${locale}${path}`
    )
  )
];

/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 * THE STUDIO'S OWN PROMPT TEXT, AS A VISITOR ACTUALLY RECEIVES IT.
 *
 * ⚠ THIS IS THE ONLY CHECK THAT READS THE HTML A READER IS SERVED **FOR PROMPT TEXT**. Every other
 * placeholder check reads STORED DATA on its way somewhere: `pagePublishBlockers()` in lib/pages.ts
 * walks a block's raw payload at the crossing into publication, `lib/health.ts` reports on the same
 * payloads, and `seedSearchIndex()` in prisma/seed.ts reads the text flattened for the search corpus.
 * A page can be served with a prompt in it and satisfy all three, which is how the homepage published
 * `<h2>Add a heading</h2>`. Nothing mechanical saw it; somebody opened a screen.
 * (`scripts/leak-check.ts` also asserts on served bodies — for UNPUBLISHED content, not for prompts.
 * The two do not overlap, and neither should grow into the other.)
 *
 * ⚠ IT IS NOT A SUPERSET OF THE PAYLOAD CHECKS AND IT IS NOT SUBSUMED BY THEM. The pair that proves
 * it, measured on this development database:
 *
 *   • `/about` served three prompts to the public ("Write the text for this section.", "Add what
 *     happened", "Add a date") — the defect this check was written for. **Now repaired**: its blocks
 *     were restored from the seed's own copy by `--repair-placeholder-prose`, and every one of the 16
 *     paths in `PUBLIC_OK` is clean, so the suite is green rather than red.
 *   • `/contact` carries TWO prompts in its stored payload ("Add a line about how long a reply
 *     usually takes.", "Add the postal address") and its renderer prints NEITHER. Invisible here, and
 *     correctly so — this check answers "what does a reader see", and a reader sees neither.
 *
 * ⚠ AND A SERVED PAGE CAN LAG ITS PAYLOAD BY A WHOLE DEPLOY, which is the sharper reason this check
 * cannot be replaced by a payload one. `/about` is a build-time static prerender (its page declares no
 * `revalidate`), so after the repair the DATABASE was clean while the SERVER went on serving all three
 * prompts from the previous build until it was rebuilt. A payload check would have reported success
 * over a site that was still publishing the falsehood to every visitor.
 *
 * So the payload checks catch what an editor must still fill in; this one catches what the public is
 * already reading. Do not let either grow into a weaker copy of the other, and do not "fix" the
 * `/contact` gap by reading the database here — that is the question prisma/seed.ts and lib/health.ts
 * already answer, from the payload, where it can be answered properly.
 *
 * ⚠ SUBSTRING, AND SAFE FOR EXACTLY ONE REASON — the one set out at length in lib/sections/schema.ts.
 * The strings matched are WHOLE prompts, never the leading verb that selected them, so the seeded
 * homepage's finished CTA button "Write to the Centre" cannot match "Write the text for this
 * section.". A pattern test (`/^(?:add|write|replace)\b/i`) against rendered markup would report the
 * site's own front page for ever, and could not be silenced by editing any block. Never loosen this.
 *
 * ⚠ VERIFIED TO DISCRIMINATE IN BOTH DIRECTIONS, because a rule that cannot match is indistinguishable
 * from clean code and this repository has shipped one of those (a social-card probe that built a 404
 * path, matched no fixture, and reported success). ⚠ **NOW THAT EVERY PAGE IS CLEAN, THE LIVE RUN NO
 * LONGER PROVES THE RULE CAN FIRE** — an all-green scan is exactly what a broken rule produces. So it
 * was re-proved directly against this vocabulary, three ways:
 *
 *   • a synthetic body carrying one prompt verbatim → the scan REPORTS it (the rule is not vacuous);
 *   • the seeded homepage's finished CTA "Write to the Centre" → NOT reported (no false positive, and
 *     this is the case the substring rule below exists to get right);
 *   • all 16 live paths in `PUBLIC_OK` → none reported. ⚠ FIFTEEN OF THOSE WERE MEASURED against a
 *     running server; `/people/group/faculty` joined the list afterwards and nobody has yet watched it
 *     scan. It renders no section blocks at all — its prose is the group description compiled into
 *     lib/people/groups.ts, plus roster rows or an `EmptyState` — so there is nothing from this
 *     vocabulary for it to carry, but that is an argument and not a measurement. Confirm it on the
 *     next live run.
 *
 * ⚠ Re-prove the first of those whenever this vocabulary or `promptsServedIn` changes. A green suite
 * over a clean site is evidence of nothing on its own.
 *
 * ⚠ THE COUNT IS 16 ENGLISH PATHS (the language paths spread in at the list's end are counted there)
 * AND IT IS LOAD-BEARING, WHICH IS WHY EVERY CORRECTION TO IT IS MADE IN THE OPEN
 * RATHER THAN QUIETLY OVERWRITTEN — first the earlier "16" that should have been 15, and now the total
 * printed beside it. `PUBLIC_OK` contributes TWO checks per path, so adding `/people/group/faculty`
 * moved the list from 15 to 16 and the run by two. One path is two checks, and the numbers move
 * together; a reader who trusts a stale one goes hunting for a path that is not in the list.
 *
 * ⚠ AND THE "136" THAT STOOD HERE WAS ALREADY WRONG BEFORE THAT PATH WAS ADDED, which is the more
 * useful half of this note. Counted out of the source, the assertions are: 32 for `PUBLIC_OK`, 9 for
 * `PUBLIC_404`, 3 for the preview block, 5 for the shut studio (three redirects and the two on the
 * anonymous API body), 5 for sign-in and the credential oracle, 1 for the cross-origin POST, 28 studio
 * screens (30 since the newsletter screens were added), 1 parameterised screen, 33 studio endpoints (34), 8 for the author tier, 2 for the unreachable
 * slug, 9 for the content lifecycle and 2 for sign-out — 138. That is 136 + the two this path just
 * added, so 136 was the honest total for the file AS IT WAS WHEN §7b DID NOT YET EXIST. §7b, the people
 * re-order, then landed with SEVEN checks of its own and nobody moved the number.
 *
 * ⚠ SO THE TOTAL IS NOW A PAIR RATHER THAN A NUMBER, and it depends on the DATA:
 *
 *   (Both figures below gained 3 when the two newsletter screens and the issues endpoint were added:
 *   148 and 142.)
 *
 *   • **145 checks** wherever the faculty has two or more names — every real installation, and
 *     certainly this Centre's, where thirteen of the thirty profiles are faculty;
 *   • **139 checks** where §7b takes its skip branch, which spends a single `check(true, …)` where the
 *     re-order would have spent seven.
 *
 * That branch is the only thing keeping the suite from reporting one figure, and it is a §7b problem —
 * the fix is to make both of its branches assert the same number of times, not to touch this list.
 * Until somebody does it, quote the pair and say which database you counted on.
 *
 * ⚠ NO PATH IS EXCLUDED FROM THE SCAN, and that is deliberate. `/robots.txt`, `/sitemap.xml` and
 * `/manifest.webmanifest` cannot plausibly carry a section prompt, but they are cheap, they were
 * measured clean, and a second list of "pages worth scanning" is a list that drifts from `PUBLIC_OK`
 * the moment somebody adds a route. The manifest does derive from settings, so a prompt reaching a
 * site name would in fact be caught. No path here contains prompt-like prose that would have to be
 * excused, so there is no vocabulary problem to report.
 *
 * ⚠ NONE OF THE 45 STRINGS CONTAINS A CHARACTER HTML ESCAPES (measured: no `&`, `<`, `>`, `"` or `'`),
 * which is the only reason a raw substring test against markup can work at all. A prompt containing an
 * apostrophe would arrive as `&#x27;` and this check would silently stop matching it — so if one is
 * ever added to `SECTION_PLACEHOLDERS`, this comparison has to decode the body first.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */
const PLACEHOLDER_PROMPTS = allPlaceholderPrompts();

/**
 * The prompts a served body is still carrying, longest first.
 *
 * The de-duplicating `continue` is a twin of `promptsInIndexedText()` in prisma/seed.ts, and it is a
 * GUARD rather than a live path: measured over the 45 strings, no prompt is currently a substring of
 * another, so nothing reaches it. It is kept because `allPlaceholderPrompts()` sorts longest-first
 * precisely so the more specific string wins, and the day somebody writes a prompt extending an
 * existing one, a report that counted one field as two would send an editor hunting for a field that
 * does not exist.
 */
function promptsServedIn(body: string): string[] {
  const carried: string[] = [];
  for (const prompt of PLACEHOLDER_PROMPTS) {
    if (!body.includes(prompt)) continue;
    if (carried.some((longer) => longer.includes(prompt))) continue;
    carried.push(prompt);
  }
  return carried;
}

/** Missing records. Every one must be a real 404 — a 200 here is a soft-404 (contract §13a). */
const PUBLIC_404 = [
  `/${MARKER}-no-such-page`,
  `/news/${MARKER}-none`,
  `/events/${MARKER}-none`,
  `/gallery/${MARKER}-none`,
  `/people/${MARKER}-none`,
  `/projects/${MARKER}-none`,
  `/research/${MARKER}-none`,
  `/publications/${MARKER}-none`,
  `/craft-explorer/${MARKER}-none`,
  // The same two failures in the language pages, which have their own not-found boundary: a missing
  // page in the first served language and a missing record in each other one (one check per language).
  ...PREFIXED_LOCALES.map((locale, index) =>
    index === 0 ? `/${locale}/${MARKER}-no-such-page` : `/${locale}/news/${MARKER}-none`
  )
];

const STUDIO_SCREENS = [
  "/studio",
  "/studio/pages",
  "/studio/news",
  "/studio/news/taxonomy",
  "/studio/events",
  "/studio/gallery",
  "/studio/research",
  "/studio/projects",
  "/studio/publications",
  "/studio/publications/import",
  "/studio/people",
  "/studio/crafts",
  "/studio/media",
  "/studio/files",
  "/studio/inquiries",
  "/studio/navigation",
  "/studio/redirects",
  "/studio/settings",
  "/studio/users",
  "/studio/audit",
  "/studio/recycle-bin",
  "/studio/analytics",
  "/studio/account",
  // The oversight tier and the self-sustaining tools. Added when they landed: a screen that renders for
  // nobody is indistinguishable from a screen that was never wired up.
  "/studio/access",
  "/studio/provenance",
  "/studio/announcements",
  "/studio/health",
  "/studio/templates",
  // The newsletter: the issue list (added with issue sending) and the subscriber list, which had been
  // reachable only through the sidebar and was never fetched here.
  "/studio/newsletter",
  "/studio/subscribers",
  "/studio/translations"
];

/** Screens an AUTHOR must be refused. The assertion is 403 — emphatically not 500. */
const STUDIO_FORBIDDEN_FOR_AUTHOR = [
  "/studio/users",
  "/studio/settings",
  "/studio/audit",
  "/studio/recycle-bin",
  // MASTER-ADMIN ONLY, and these two matter most: the access list decides who may sign in at all, and
  // the provenance console is a record of colleagues' activity rather than of content. An author reaching
  // either would be a genuine privilege escalation, not a cosmetic leak.
  "/studio/access",
  "/studio/provenance"
];

/**
 * Studio GET endpoints.
 *
 * The assertion is deliberately weak — "not 404, 405 or 5xx" — because that is precisely the class of
 * failure that shipped: a route that does not exist, or that exists at a path a sibling's dynamic
 * segment swallows. A 400 from a handler that wanted different parameters is a route that WORKS.
 */
const STUDIO_GET_ENDPOINTS = [
  "/api/studio/pages",
  "/api/studio/news",
  "/api/studio/events",
  "/api/studio/gallery",
  "/api/studio/research",
  "/api/studio/projects",
  "/api/studio/publications",
  "/api/studio/people",
  "/api/studio/crafts",
  "/api/studio/media",
  "/api/studio/media/folders",
  "/api/studio/media/duplicates",
  "/api/studio/media/tags",
  "/api/studio/files",
  "/api/studio/inquiries",
  "/api/studio/navigation",
  "/api/studio/redirects",
  "/api/studio/settings",
  "/api/studio/users",
  "/api/studio/audit",
  "/api/studio/recycle-bin",
  "/api/studio/analytics",
  "/api/studio/account",
  "/api/studio/search?q=test",
  "/api/studio/lookup?type=person&q=a",
  "/api/studio/lookup?type=project&q=a",
  "/api/studio/lookup?type=media&q=a",
  "/api/studio/news/categories",
  "/api/studio/news/tags",
  "/api/studio/access",
  "/api/studio/announcements",
  "/api/studio/provenance?scope=installation",
  /*
   * Added with the editable page templates.
   *
   * ⚠ THIS IS THE BLIND SPOT `route-check` DOCUMENTS, CLOSED BY HAND. That script proves a path
   * RESOLVES to a handler; it cannot prove the handler works, and — where a sibling has a dynamic
   * segment — it cannot even prove the path resolves to the RIGHT one. `/api/studio/templates`
   * resolves whether or not it exists, because `templates/[id]` would swallow it. Only a request
   * settles it, which is what this line is.
   *
   * Its own header asks for exactly this: "a new one should be added to its list."
   */
  "/api/studio/templates",
  // Added with newsletter issues. `issues/[id]` would swallow a missing collection route, so only a
  // request proves this one exists.
  "/api/studio/newsletter/issues",
  "/api/studio/edit-link?path=%2F"
];

/**
 * Studio screens that are reachable ONLY through a record that has to exist first.
 *
 * They are absent from `STUDIO_PAGES` above because that list is fetched with no setup, and a
 * `[key]` or `[id]` route with a made-up parameter correctly answers 404 — which would fail an
 * assertion that is really asking "does this screen render at all".
 *
 * ⚠ THE TEMPLATE EDITOR IS THE ONE THAT MATTERS HERE. Its parameter is a template KEY, and the
 * built-in keys are compiled into `lib/page-templates.ts` rather than stored, so one of them can be
 * requested with no fixture at all — which makes it the only new dynamic studio screen this script
 * can reach without inventing state.
 */
const STUDIO_PARAMETERISED_PAGES = ["/studio/templates/programme"];

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run against production: this script writes rows and signs in.");
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error(
      "SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set — the studio half of this test signs in."
    );
  }

  console.log(`\nSmoke test against ${base}\n`);

  let lowUserId: string | null = null;
  let eraseUserId: string | null = null;
  const verticalUserIds: string[] = [];
  const created: { model: "researchArea"; id: string }[] = [];

  try {
    // ── 1. Public surfaces ───────────────────────────────────────────────────
    for (const path of PUBLIC_OK) {
      const { status, text } = await request(path);
      check(status === 200, `GET ${path}`, `expected 200, got ${status}`);

      /*
       * ⚠ BOTH ASSERTIONS RUN UNCONDITIONALLY, even when the status was not 200. Skipping the second
       * one on a bad status would make the total check count depend on whether the run PASSED, and a
       * printed total is only worth reading if the same suite over the same site always reports the
       * same number. An error body carries no prompts, so the extra assertion costs a passing check
       * and never a spurious failure.
       *
       * ⚠ THE TOTAL THIS PROTECTS IS NO LONGER THE "136" THIS NOTE USED TO QUOTE. It is 148 checks
       * where §7b can re-order the faculty and 142 where it skips — the arithmetic, and why the figure
       * was stale rather than mistyped, is written out under `PLACEHOLDER_PROMPTS` above. This loop
       * contributes 32 of them: two for each of the 16 English paths in `PUBLIC_OK` (and 16 more for each
       * served language's eight, which those totals leave out). So the promise made here
       * still holds — the count does not move with SUCCESS — and it is now the weaker half of one the
       * file no longer keeps, because the count does move with the roster.
       */
      const served = promptsServedIn(text);
      check(
        served.length === 0,
        `GET ${path} serves no studio prompt text`,
        `the body a visitor receives still contains the studio's own placeholder wording — ${served
          .map((prompt) => JSON.stringify(prompt))
          .join(", ")} — so a block was published without being filled in`
      );
    }
    for (const path of PUBLIC_404) {
      const { status } = await request(path);
      check(
        status === 404,
        `GET ${path}`,
        status === 200
          ? "returned 200 — a SOFT-404: the page renders 404 content with a success status (contract §13a)"
          : `expected 404, got ${status}`
      );
    }

    /*
     * ── 1a. Every served language's document, and its one address ───────────
     *
     * Each language's home is served with its own `<html lang>` and direction, rendered by the server
     * (English with no `dir` at all, as it always was), and the internal address a language page is
     * rendered at (`/locale/<code>/…`, next.config.ts) sends a reader to the public one rather than
     * serving the page twice. One check per language, plus one per language but English: 45 with
     * English and the twenty-two scheduled languages.
     */
    for (const locale of LOCALES) {
      const path = locale === "en" ? "/" : `/${locale}`;
      const { text } = await request(path);
      const html = /<html\b[^>]*>/.exec(text)?.[0] ?? "";
      const lang = /\slang="([^"]*)"/.exec(html)?.[1] ?? null;
      const dir = /\sdir="([^"]*)"/.exec(html)?.[1] ?? null;
      const wantDir = locale === "en" ? null : localeDir(locale);
      check(
        lang === localeTag(locale) && dir === wantDir,
        `GET ${path} is drawn as ${localeTag(locale)}`,
        `expected <html lang="${localeTag(locale)}"${wantDir ? ` dir="${wantDir}"` : ""}>, got ${html || "no <html> tag"}`
      );
    }
    for (const locale of PREFIXED_LOCALES) {
      const path = `/${LOCALE_SEGMENT}/${locale}/about`;
      const response = await fetch(`${base}${path}`, { redirect: "manual" });
      await response.body?.cancel();
      const location = response.headers.get("location") ?? "";
      check(
        response.status === 308 && new URL(location, base).pathname === `/${locale}/about`,
        `GET ${path} redirects to /${locale}/about`,
        `expected a permanent redirect to /${locale}/about, got ${response.status}${location ? ` to ${location}` : ""}`
      );
    }

    /*
     * ── 1b. The PREVIEW route, and why it has its own block ──────────────────
     *
     * ⚠ THIS ROUTE DID NOT EXIST FOR AN ENTIRE RELEASE. The page builder had always pointed its
     * preview iframe at `/studio/preview/<slug>?preview=<token>` and no route answered there, so the
     * device widths, the theme toggle and the whole live-draft mechanism were a working front end
     * aimed at a 404. Nothing caught it: a preview address is a STRING, and `route-check`
     * deliberately resolves only `/api/…` literals, so a missing PAGE route is outside what it can
     * see. These three assertions are the only mechanical guard there is.
     *
     * The token is the gate, so all three cases matter: the right one renders, a wrong one is
     * refused, and an absent one is refused identically — refusing them DIFFERENTLY would turn the
     * route into an oracle for which unpublished slugs exist.
     */
    {
      const token = pagePreviewToken("about");
      const ok = await request(`/preview/about?preview=${token}`);
      check(
        ok.status === 200,
        "GET /preview/about with a valid token",
        ok.status === 404
          ? "404 — the preview route is missing again, or the token no longer matches"
          : `expected 200, got ${ok.status}`
      );

      const wrong = await request("/preview/about?preview=0000000000000000000000000000000f");
      check(wrong.status === 404, "GET /preview/about with a wrong token", `expected 404, got ${wrong.status}`);

      const none = await request("/preview/about");
      check(none.status === 404, "GET /preview/about with no token", `expected 404, got ${none.status}`);
    }

    /*
     * ── 1n. NEWSLETTER PICTURES: A STORY THAT IS NOT LIVE KEEPS ITS PICTURES ──────────────────────
     *
     * `/newsletter/media/<id>/…` sends a picture only when lib/newsletter/email-media-access.ts allows
     * it. Until this release its story test was empty: Prisma 7's spread `OR` replaced the publication
     * filter, so the cover of a draft, scheduled or withdrawn story, and its author's avatar, were served
     * to anyone who had the id. Each of those four must be a 404.
     *
     * THE LIVE STORY IS THE CONTROL, AND WITHOUT IT THE FOUR 404s PROVE NOTHING. CI runs with no object
     * storage, so a picture the allowance passes answers 503 (the route asks for storage only after the
     * allowance), and a 404 can then only be the allowance saying no. A live story's cover and its
     * author's avatar must therefore NOT be 404s; if they are, the route refuses everything and the
     * check says so instead of passing.
     */
    {
      await removePictureFixtures();
      try {
        const asset = (name: string) =>
          db.orm.public.MediaAsset.select("id").create({
            kind: "IMAGE",
            objectKey: `${MARKER.toLowerCase()}/pictures-${name}.jpg`,
            fileName: `${PICTURES}-${name}.jpg`,
            mimeType: "image/jpeg",
            byteSize: 10
          });
        const [draftCover, scheduledCover, withdrawnCover, liveCover, hiddenAvatar, liveAvatar] = await Promise.all(
          ["draft", "scheduled", "withdrawn", "live", "hidden-avatar", "live-avatar"].map(asset)
        );
        const [hiddenAuthor, liveAuthor] = await Promise.all([
          db.orm.public.User.select("id").create({
            email: PICTURE_EMAILS[0],
            name: "Smoke Pictures Hidden",
            role: "AUTHOR",
            avatarId: hiddenAvatar!.id
          }),
          db.orm.public.User.select("id").create({
            email: PICTURE_EMAILS[1],
            name: "Smoke Pictures Live",
            role: "AUTHOR",
            avatarId: liveAvatar!.id
          })
        ]);
        const day = 86_400_000;
        const now = Date.now();
        const story = (tx: DbClient, name: string, coverId: string, authorId: string, timing: ContentStatus, dates: object) =>
          tx.orm.public.Post.select("id").create({
            slug: `${PICTURES}-${name}`,
            title: `${MARKER} pictures ${name}`,
            status: timing,
            coverId,
            authorId,
            ...dates
          });
        await db.transaction(async (tx) => {
          await story(tx, "draft", draftCover!.id, hiddenAuthor.id, "DRAFT", {});
          await story(tx, "scheduled", scheduledCover!.id, hiddenAuthor.id, "SCHEDULED", { publishAt: new Date(now + day) });
          await story(tx, "withdrawn", withdrawnCover!.id, hiddenAuthor.id, "PUBLISHED", {
            publishedAt: new Date(now - 2 * day),
            unpublishAt: new Date(now - day)
          });
          await story(tx, "live", liveCover!.id, liveAuthor.id, "PUBLISHED", { publishedAt: new Date(now - day) });
        });

        const picture = (id: string) => request(`/newsletter/media/${id}/536x400-full.jpg`);
        const controls = { "a live story's cover": liveCover!.id, "a live story's author's avatar": liveAvatar!.id };
        for (const [what, id] of Object.entries(controls)) {
          const { status } = await picture(id);
          check(
            status === 200 || status === 503,
            `newsletter picture route sends ${what}`,
            status === 404
              ? "404: the route refused a picture it may send, so the refusals below prove nothing"
              : `expected 200, or 503 with no object storage, got ${status}`
          );
        }
        const hidden = {
          "a draft story's cover": draftCover!.id,
          "a scheduled story's cover": scheduledCover!.id,
          "a withdrawn story's cover": withdrawnCover!.id,
          "the avatar of an author with no live story": hiddenAvatar!.id
        };
        for (const [what, id] of Object.entries(hidden)) {
          const { status } = await picture(id);
          check(status === 404, `newsletter picture route refuses ${what}`, `expected 404, got ${status}`);
        }
      } finally {
        await removePictureFixtures();
      }
    }

    // ── 2. The studio is shut to an anonymous caller ─────────────────────────
    for (const path of ["/studio", "/studio/pages", "/studio/users"]) {
      const { status } = await request(path);
      check(status === 307 || status === 302, `anonymous GET ${path}`, `expected a redirect, got ${status}`);
    }
    {
      const { status, json } = await request("/api/studio/pages");
      check(status === 401, "anonymous GET /api/studio/pages", `expected 401, got ${status}`);
      // An HTML login page here reports "Unexpected token '<'" in the browser, which is the least
      // useful thing a failed save can say.
      check(
        json !== null && typeof json === "object" && "code" in (json as object),
        "anonymous studio API body",
        "expected the JSON error shape from lib/api.ts, got something else (an HTML page?)"
      );
    }

    // ── 3. Sign in ───────────────────────────────────────────────────────────
    const admin = new Jar();
    {
      const { status } = await request("/api/auth/login", {
        method: "POST",
        jar: admin,
        body: { email: adminEmail, password: adminPassword }
      });
      check(status === 200, "administrator sign-in", `expected 200, got ${status}`);
      check(admin.has("cxa_access"), "access cookie", "no cxa_access cookie was set");
      check(admin.has("cxa_refresh"), "refresh cookie", "no cxa_refresh cookie was set");
      if (status !== 200) {
        throw new Error("Cannot continue: the administrator could not sign in.");
      }
    }

    // Wrong credentials must not distinguish a bad address from a bad password.
    {
      const wrongPassword = await request("/api/auth/login", {
        method: "POST",
        body: { email: adminEmail, password: `${adminPassword}-wrong` }
      });
      const wrongEmail = await request("/api/auth/login", {
        method: "POST",
        body: { email: `nobody-${MARKER}@cxa.local`, password: adminPassword }
      });
      const messageOf = (value: unknown) =>
        value && typeof value === "object" && "message" in value ? String((value as { message: unknown }).message) : "";
      check(
        wrongPassword.status === 401 && wrongEmail.status === 401,
        "failed sign-in status",
        `expected 401 for both, got ${wrongPassword.status} and ${wrongEmail.status}`
      );
      check(
        messageOf(wrongPassword.json) === messageOf(wrongEmail.json),
        "failed sign-in message",
        "a wrong address and a wrong password produce DIFFERENT messages — an account-existence oracle"
      );
    }

    // A cross-site mutation must be refused even with a valid session.
    {
      const response = await fetch(`${base}/api/studio/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://evil.example", Cookie: admin.header() },
        body: JSON.stringify({ title: "x", slug: "x" }),
        redirect: "manual"
      });
      check(response.status === 403, "cross-origin POST", `expected 403, got ${response.status}`);
    }

    // ── 4. Every studio screen renders ──────────────────────────────────────
    for (const path of STUDIO_SCREENS) {
      const { status } = await request(path, { jar: admin });
      check(status === 200, `admin GET ${path}`, `expected 200, got ${status}`);
    }

    /*
     * The dynamic studio screens that can be reached without a fixture.
     *
     * ⚠ A 404 HERE IS A FAILURE, NOT A PASS. The parameter is a built-in template key compiled into
     * `lib/page-templates.ts`, so the screen must find it; answering 404 would mean the merge between
     * the file-based built-ins and the stored rows has stopped resolving them, which is the exact
     * failure that would otherwise show up as "all my templates disappeared" and nowhere else.
     */
    for (const path of STUDIO_PARAMETERISED_PAGES) {
      const { status } = await request(path, { jar: admin });
      check(status === 200, `admin GET ${path}`, `expected 200, got ${status}`);
    }

    // ── 5. Every studio GET endpoint answers ────────────────────────────────
    for (const path of STUDIO_GET_ENDPOINTS) {
      const { status } = await request(path, { jar: admin });
      const broken = status === 404 || status === 405 || status >= 500;
      check(
        !broken,
        `admin GET ${path}`,
        status === 404
          ? "404 — no handler resolves this path"
          : status === 405
            ? "405 — the path is being swallowed by a sibling's dynamic segment"
            : `${status} — the handler threw`
      );
    }

    // ── 6. A lower tier is REFUSED, not broken ──────────────────────────────
    {
      const low = await db.orm.public.User.upsert({
        create: {
          email: LOW_EMAIL,
          name: "Smoke Author",
          role: "AUTHOR",
          passwordHash: await bcrypt.hash(LOW_PASSWORD, 12)
        },
        update: { role: "AUTHOR", isActive: true, updatedAt: new Date() },
        conflictOn: ["email"]
      });
      lowUserId = low.id;

      /**
       * ⚠ THE PROBE NEEDS A STUDIO ACCESS GRANT, or it cannot sign in at all.
       *
       * The allow-list (lib/auth/access.ts) is a real gate: an address without a grant is refused
       * whatever its password, because a provider proves an identity and never grants access. A fixture
       * inserted straight into `users` therefore has an account and no permission to use it.
       *
       * This is not the test working around the product — it is the test MODELLING it. A real colleague
       * is added to the list first and signs in second, and a fixture that skipped the list would be
       * testing a path no person can take. When this was missing, the refusal assertion below failed with
       * 401 instead of 403: the sign-in never happened, so there was no session to refuse.
       */
      await db.orm.public.StudioAccess.upsert({
        create: {
          email: LOW_EMAIL,
          name: "Smoke Author",
          grantedRole: "AUTHOR",
          allowedProviders: [],
          note: "Created by scripts/smoke.ts. Removed again when the run finishes."
        },
        update: { grantedRole: "AUTHOR", revokedAt: null, allowedProviders: [], updatedAt: new Date() },
        conflictOn: ["email"]
      });

      const author = new Jar();
      const signIn = await request("/api/auth/login", {
        method: "POST",
        jar: author,
        body: { email: LOW_EMAIL, password: LOW_PASSWORD }
      });
      check(signIn.status === 200, "author sign-in", `expected 200, got ${signIn.status}`);

      for (const path of STUDIO_FORBIDDEN_FOR_AUTHOR) {
        const { status } = await request(path, { jar: author });
        check(
          status === 403,
          `author GET ${path}`,
          status === 500
            ? "500 — a deliberate refusal is being reported as a server fault (contract §1.9)"
            : status === 200
              ? "200 — an author can open a screen restricted to administrators"
              : `expected 403, got ${status}`
        );
      }

      // And the API boundary refuses too, in JSON.
      const denied = await request("/api/studio/settings", {
        method: "PATCH",
        jar: author,
        body: { key: "branding", value: {} }
      });
      check(denied.status === 403, "author PATCH settings", `expected 403, got ${denied.status}`);

      /*
       * ── 6c. REVOKING AN ACCESS ENTRY STILL WORKS, AND AN ACCOUNT CAN BE DELETED FOR GOOD ──────
       *
       * The fixture is a second MASTER administrator, so this is the case the feature exists for: one
       * master admin removing another. Its entry is revoked first through the access console (the older
       * flow, which must keep working), then the account is deleted permanently: refused for an author,
       * refused when the typed address does not match, and done for the master admin — leaving a
       * tombstone whose personal fields are gone and whose entry is off the list.
       */
      {
        const probe = await db.orm.public.User.select("id").create({
          email: ERASE_EMAIL,
          name: "Smoke Erase",
          role: "MASTER_ADMIN"
        });
        eraseUserId = probe.id;
        const grant = await db.orm.public.StudioAccess.select("id").create({
          email: ERASE_EMAIL,
          name: "Smoke Erase",
          grantedRole: "MASTER_ADMIN",
          note: "Created by scripts/smoke.ts. Removed again when the run finishes."
        });

        const revoked = await request(`/api/studio/access/${grant.id}`, {
          method: "PATCH",
          jar: admin,
          body: { revoked: true }
        });
        check(revoked.status === 200, "master admin revokes an access entry", `expected 200, got ${revoked.status}`);
        const revokedRow = await db.orm.public.StudioAccess.where({ id: grant.id }).select("revokedAt").first();
        check(revokedRow?.revokedAt != null, "the revoked entry is marked revoked", "revokedAt is still empty");

        const eraseUrl = `/api/studio/users/${probe.id}/erase`;
        const byAuthor = await request(eraseUrl, { method: "POST", jar: author, body: { confirmEmail: ERASE_EMAIL } });
        check(byAuthor.status === 403, "author POST erase", `expected 403, got ${byAuthor.status}`);

        const mismatch = await request(eraseUrl, {
          method: "POST",
          jar: admin,
          body: { confirmEmail: "somebody-else@cxa.local" }
        });
        check(mismatch.status === 409, "erase with the wrong address typed", `expected 409, got ${mismatch.status}`);

        const erased = await request(eraseUrl, { method: "POST", jar: admin, body: { confirmEmail: ERASE_EMAIL } });
        check(erased.status === 200, "master admin erases another master admin", `expected 200, got ${erased.status}`);

        const tomb = await db.orm.public.User.where({ id: probe.id }).select("email", "name", "erasedAt", "isActive").first();
        check(
          tomb !== null && tomb.erasedAt !== null && tomb.email !== ERASE_EMAIL && tomb.name === "Deleted admin" && !tomb.isActive,
          "the erased account is a tombstone",
          `got ${JSON.stringify(tomb)}`
        );
        const leftOnList = (await db.orm.public.StudioAccess.where({ email: ERASE_EMAIL }).aggregate((rows) => ({ n: rows.count() }))).n;
        check(leftOnList === 0, "the erased address is off the access list", `${leftOnList} entries remain`);
        const audited = (
          await db.orm.public.AuditLog.where({ entityType: "User", entityId: probe.id, action: "DELETE" }).aggregate((rows) => ({
            n: rows.count()
          }))
        ).n;
        check(audited === 1, "the erasure is audited once", `${audited} DELETE rows`);
      }
    }

    /*
     * ── 6b. A PAGE ADDRESS THE ROUTER COULD NEVER SERVE IS REFUSED ───────────
     *
     * `Page.slug` is a full path, so an editor can type one the router will never reach:
     * `news/annual-review` is matched by `app/(site)/news/[slug]`, which looks for an article called
     * "annual-review", finds none, and answers 404. The row would sit in the studio marked PUBLISHED,
     * appear in every listing, and 404 for the editor who made it — and nothing downstream could tell
     * that apart from a page nobody had written yet.
     *
     * ⚠ THE SECOND ASSERTION IS THE ONE THAT MATTERS. It is easy to write a reserved-prefix rule so
     * broad that it refuses `about`, which is a SEEDED, structural page whose route deliberately reads
     * its own row — and a seed the validator rejects is an installation that cannot be re-seeded. So
     * this checks both directions: the unreachable address is refused, and the legitimate one is not.
     */
    {
      const refused = await request("/api/studio/pages", {
        method: "POST",
        jar: admin,
        body: { title: `${MARKER} nested`, slug: "news/annual-review", status: "DRAFT" }
      });
      check(
        refused.status === 422,
        "POST /api/studio/pages with an unreachable slug",
        `expected 422, got ${refused.status} — a page under a listing route's prefix can never be served`
      );

      const allowed = await request("/api/studio/pages", {
        method: "POST",
        jar: admin,
        body: { title: `${MARKER} ordinary`, slug: `${MARKER.toLowerCase()}-ordinary-page`, status: "DRAFT" }
      });
      check(
        allowed.status === 201 || allowed.status === 200,
        "POST /api/studio/pages with an ordinary slug",
        `expected a create, got ${allowed.status} — the reserved-address rule is refusing too much`
      );

      // Removed immediately: this script leaves nothing behind, and a draft page named after the
      // marker would otherwise accumulate one row per run.
      await db.orm.public.Page.where({ slug: `${MARKER.toLowerCase()}-ordinary-page` }).deleteAndCount();
    }

    // ── 6v. A vertical contributor works inside one research area and nowhere else ──
    {
      const tag = MARKER.toLowerCase();
      const [inside, outside] = await Promise.all([
        db.orm.public.ResearchArea.select("id").create({ slug: `${tag}-vertical-in`, title: `${MARKER} vertical inside` }),
        db.orm.public.ResearchArea.select("id").create({ slug: `${tag}-vertical-out`, title: `${MARKER} vertical outside` })
      ]);
      created.push({ model: "researchArea", id: inside.id }, { model: "researchArea", id: outside.id });
      const outsideProject = await db.orm.public.Project.select("id", "slug").create({
        slug: `${tag}-vertical-out-project`,
        title: `${MARKER} outside project`,
        researchAreaId: outside.id
      });

      const passwordHash = await bcrypt.hash(LOW_PASSWORD, 12);
      for (const [email, name] of [
        [VERTICAL_EMAIL, "Smoke Contributor"],
        [VIEWER_EMAIL, "Smoke Viewer"]
      ] as const) {
        const account = await db.orm.public.User.upsert({
          create: { email, name, role: "VIEWER", passwordHash },
          update: { role: "VIEWER", isActive: true, updatedAt: new Date() },
          conflictOn: ["email"]
        });
        verticalUserIds.push(account.id);
        await db.orm.public.StudioAccess.upsert({
          create: {
            email,
            name,
            grantedRole: "VIEWER",
            allowedProviders: [],
            note: "Created by scripts/smoke.ts. Removed again when the run finishes."
          },
          update: { grantedRole: "VIEWER", revokedAt: null, allowedProviders: [], updatedAt: new Date() },
          conflictOn: ["email"]
        });
      }

      const contributorsPath = `/api/studio/research/${inside.id}/contributors`;
      const added = await request(contributorsPath, { method: "POST", jar: admin, body: { email: VERTICAL_EMAIL } });
      check(added.status === 201, "admin adds a vertical contributor", `expected 201, got ${added.status}`);
      const invited = await request(contributorsPath, { method: "POST", jar: admin, body: { email: INVITE_EMAIL } });
      check(
        invited.status === 201 && (invited.json as { kind?: string } | null)?.kind === "invite",
        "admin invites an address with no account",
        `expected 201 and an invite, got ${invited.status}`
      );
      const again = await request(contributorsPath, { method: "POST", jar: admin, body: { email: VERTICAL_EMAIL } });
      check(again.status === 409, "adding the same contributor twice", `expected 409, got ${again.status}`);
      const listed = await request(contributorsPath, { jar: admin });
      const entries = ((listed.json as { items?: { id: string; email: string }[] } | null)?.items ?? []);
      check(
        listed.status === 200 && entries.length === 2,
        "admin lists contributors",
        `expected 200 with 2 entries, got ${listed.status} with ${entries.length}`
      );

      const areaScreen = await request(`/studio/research/${inside.id}`, { jar: admin });
      check(
        areaScreen.status === 200 && areaScreen.text.includes("Studio contributors"),
        "admin opens a research area with its contributors panel",
        `expected 200 with the panel, got ${areaScreen.status}`
      );

      const contributor = new Jar();
      const signIn = await request("/api/auth/login", {
        method: "POST",
        jar: contributor,
        body: { email: VERTICAL_EMAIL, password: LOW_PASSWORD }
      });
      check(signIn.status === 200, "contributor sign-in", `expected 200, got ${signIn.status}`);

      for (const path of ["/studio/projects", "/studio/publications", "/studio/news", "/studio/events", "/studio/projects/new"]) {
        const { status } = await request(path, { jar: contributor });
        check(status === 200, `contributor GET ${path}`, `expected 200, got ${status}`);
      }

      const own = await request("/api/studio/projects", {
        method: "POST",
        jar: contributor,
        body: { title: `${MARKER} contributed project`, slug: `${tag}-vertical-in-project`, researchAreaId: inside.id }
      });
      const ownId = (own.json as { id?: string } | null)?.id ?? "";
      check(own.status === 201 && ownId.length > 0, "contributor creates inside their area", `expected 201, got ${own.status}`);

      const review = await request(`/api/studio/projects/${ownId}`, {
        method: "PATCH",
        jar: contributor,
        body: { status: "IN_REVIEW" }
      });
      check(review.status === 200, "contributor sends their draft for review", `expected 200, got ${review.status}`);

      const list = await request("/api/studio/projects?pageSize=100", { jar: contributor });
      const slugs = ((list.json as { items?: { slug: string }[] } | null)?.items ?? []).map((item) => item.slug);
      check(
        list.status === 200 && slugs.includes(`${tag}-vertical-in-project`) && !slugs.includes(outsideProject.slug),
        "contributor's project list is scoped to their area",
        `expected 200 with their own project and without ${outsideProject.slug}, got ${list.status} with ${slugs.length} items`
      );

      const article = await request("/api/studio/news", {
        method: "POST",
        jar: contributor,
        body: { title: `${MARKER} contributed article`, slug: `${tag}-vertical-in-article`, researchAreaId: inside.id }
      });
      const articleId = (article.json as { post?: { id?: string } } | null)?.post?.id ?? "";
      check(article.status === 201 && articleId.length > 0, "contributor writes an article inside their area", `expected 201, got ${article.status}`);
      const articleReview = await request(`/api/studio/news/${articleId}`, {
        method: "PATCH",
        jar: contributor,
        body: { status: "IN_REVIEW" }
      });
      check(articleReview.status === 200, "contributor sends their article for review", `expected 200, got ${articleReview.status}`);

      const startsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const event = await request("/api/studio/events", {
        method: "POST",
        jar: contributor,
        body: { title: `${MARKER} contributed event`, slug: `${tag}-vertical-in-event`, startsAt, researchAreaId: inside.id }
      });
      const eventId = (event.json as { event?: { id?: string } } | null)?.event?.id ?? "";
      check(event.status === 201 && eventId.length > 0, "contributor creates an event inside their area", `expected 201, got ${event.status}`);
      const eventReview = await request(`/api/studio/events/${eventId}`, {
        method: "PATCH",
        jar: contributor,
        body: { status: "IN_REVIEW" }
      });
      check(eventReview.status === 200, "contributor sends their event for review", `expected 200, got ${eventReview.status}`);

      const refusals: [string, Promise<{ status: number }>][] = [
        [
          "contributor publishes",
          request(`/api/studio/projects/${ownId}`, { method: "PATCH", jar: contributor, body: { status: "PUBLISHED" } })
        ],
        [
          "contributor re-files their project outside their area",
          request(`/api/studio/projects/${ownId}`, { method: "PATCH", jar: contributor, body: { researchAreaId: outside.id } })
        ],
        [
          "contributor creates in another area",
          request("/api/studio/projects", {
            method: "POST",
            jar: contributor,
            body: { title: `${MARKER} stray`, slug: `${tag}-vertical-stray`, researchAreaId: outside.id }
          })
        ],
        [
          "contributor creates with no area",
          request("/api/studio/projects", {
            method: "POST",
            jar: contributor,
            body: { title: `${MARKER} unfiled`, slug: `${tag}-vertical-unfiled` }
          })
        ],
        ["contributor reads another area's project", request(`/api/studio/projects/${outsideProject.id}`, { jar: contributor })],
        [
          "contributor edits another area's project",
          request(`/api/studio/projects/${outsideProject.id}`, { method: "PATCH", jar: contributor, body: { title: "x" } })
        ],
        [
          "contributor deletes another area's project",
          request(`/api/studio/projects/${outsideProject.id}`, { method: "DELETE", jar: contributor })
        ],
        ["contributor opens another area's project screen", request(`/studio/projects/${outsideProject.id}`, { jar: contributor })],
        ["contributor lists the area's contributors", request(contributorsPath, { jar: contributor })],
        ["contributor opens the research areas screen", request("/studio/research", { jar: contributor })],
        [
          "contributor publishes an article",
          request(`/api/studio/news/${articleId}`, { method: "PATCH", jar: contributor, body: { status: "PUBLISHED" } })
        ],
        [
          "contributor writes an article in another area",
          request("/api/studio/news", {
            method: "POST",
            jar: contributor,
            body: { title: `${MARKER} stray article`, slug: `${tag}-vertical-stray-article`, researchAreaId: outside.id }
          })
        ],
        [
          "contributor publishes an event",
          request(`/api/studio/events/${eventId}`, { method: "PATCH", jar: contributor, body: { status: "PUBLISHED" } })
        ],
        [
          "contributor creates an event in another area",
          request("/api/studio/events", {
            method: "POST",
            jar: contributor,
            body: { title: `${MARKER} stray event`, slug: `${tag}-vertical-stray-event`, startsAt, researchAreaId: outside.id }
          })
        ]
      ];
      for (const [what, pending] of refusals) {
        const { status } = await pending;
        check(status === 403, what, `expected 403, got ${status}`);
      }

      const editLink = await request(`/api/studio/edit-link?path=${encodeURIComponent(`/projects/${tag}-vertical-in-project`)}`, {
        jar: contributor
      });
      check(
        editLink.status === 200 && (editLink.json as { href?: string } | null)?.href === `/studio/projects/${ownId}`,
        "edit link resolves the contributor's own project",
        `got ${editLink.status} ${editLink.text.slice(0, 120)}`
      );
      const outsideLink = await request(`/api/studio/edit-link?path=${encodeURIComponent(`/projects/${outsideProject.slug}`)}`, {
        jar: contributor
      });
      check(
        outsideLink.status === 200 && (outsideLink.json as { href?: unknown } | null)?.href === null,
        "edit link withheld outside the contributor's area",
        `got ${outsideLink.status} ${outsideLink.text.slice(0, 120)}`
      );
      const anonymousLink = await request("/api/studio/edit-link?path=%2F");
      check(anonymousLink.status === 401, "edit link needs a session", `expected 401, got ${anonymousLink.status}`);

      const viewer = new Jar();
      await request("/api/auth/login", { method: "POST", jar: viewer, body: { email: VIEWER_EMAIL, password: LOW_PASSWORD } });
      for (const [what, path, method] of [
        ["viewer opens projects", "/studio/projects", "GET"],
        ["viewer lists projects", "/api/studio/projects", "GET"],
        ["viewer creates a project", "/api/studio/projects", "POST"]
      ] as const) {
        const { status } = await request(path, {
          method,
          jar: viewer,
          body: method === "POST" ? { title: `${MARKER} viewer`, slug: `${tag}-vertical-viewer`, researchAreaId: inside.id } : undefined
        });
        check(status === 403, what, `expected 403, got ${status}`);
      }

      const paper = await request("/api/studio/publications", {
        method: "POST",
        jar: contributor,
        body: {
          title: `${MARKER} contributed paper`,
          slug: `${tag}-vertical-in-paper`,
          authorLine: "Smoke Contributor",
          year: 2026,
          researchAreaId: inside.id
        }
      });
      const paperId = (paper.json as { id?: string } | null)?.id ?? "";
      check(
        paper.status === 201 && paperId.length > 0,
        "contributor writes a publication inside their area",
        `expected 201, got ${paper.status}: ${paper.text.slice(0, 160)}`
      );
      const paperReview = await request(`/api/studio/publications/${paperId}`, {
        method: "PATCH",
        jar: contributor,
        body: { status: "IN_REVIEW" }
      });
      check(paperReview.status === 200, "contributor sends their publication for review", `expected 200, got ${paperReview.status}`);
      for (const [what, pending] of [
        [
          "contributor publishes a publication",
          request(`/api/studio/publications/${paperId}`, { method: "PATCH", jar: contributor, body: { status: "PUBLISHED" } })
        ],
        [
          "contributor writes a publication in another area",
          request("/api/studio/publications", {
            method: "POST",
            jar: contributor,
            body: { title: `${MARKER} stray paper`, slug: `${tag}-vertical-stray-paper`, authorLine: "Smoke", year: 2026, researchAreaId: outside.id }
          })
        ]
      ] as const) {
        const { status } = await pending;
        check(status === 403, what, `expected 403, got ${status}`);
      }

      const editorId = (await db.orm.public.User.where({ email: adminEmail }).select("id").first())?.id ?? null;
      const [paperPdf, heldPdf, projectDownload, editorDownload] = await Promise.all(
        (["paper", "held", "project", "editor"] as const).map((which) =>
          db.orm.public.FileAsset.select("id").create({
            title: `${MARKER} ${which} file`,
            slug: `${tag}-vertical-${which}-file`,
            isPublic: false,
            uploaderId: which === "editor" ? editorId : (verticalUserIds[0] ?? null)
          })
        )
      );
      const OPENING_NOTE = "Publishing also makes";
      const attachDownloads = await request(`/api/studio/projects/${ownId}`, {
        method: "PATCH",
        jar: contributor,
        body: { fileIds: [projectDownload?.id ?? "", editorDownload?.id ?? ""] }
      });
      const contributorScreen = await request(`/studio/projects/${ownId}`, { jar: contributor });
      const projectReview = await request(`/studio/projects/${ownId}`, { jar: admin });
      const publishProject = await request(`/api/studio/projects/${ownId}`, {
        method: "PATCH",
        jar: admin,
        body: { status: "PUBLISHED" }
      });
      const downloadsAfter = await db.orm.public.FileAsset.where((file) =>
        file.id.in([projectDownload?.id ?? "", editorDownload?.id ?? ""])
      )
        .select("id", "isPublic")
        .all();
      const opened = downloadsAfter.find((file) => file.id === projectDownload?.id)?.isPublic;
      const keptPrivate = downloadsAfter.find((file) => file.id === editorDownload?.id)?.isPublic === false;
      const noteNamesOnlyTheirs =
        projectReview.text.includes(OPENING_NOTE) &&
        projectReview.text.includes(`${MARKER} project file`) &&
        !projectReview.text.includes(`${MARKER} editor file`);
      check(
        attachDownloads.status === 200 &&
          noteNamesOnlyTheirs &&
          !contributorScreen.text.includes(OPENING_NOTE) &&
          publishProject.status === 200 &&
          opened === true &&
          keptPrivate,
        "an editor publishing a contributor's project opens their downloads and leaves the editor's own private file alone",
        `attach ${attachDownloads.status}, editor note ${noteNamesOnlyTheirs}, contributor sees note ${contributorScreen.text.includes(OPENING_NOTE)}, publish ${publishProject.status}, theirs public ${String(opened)}, editor's private ${keptPrivate}`
      );
      const closeAgain = await request(`/api/studio/files/${projectDownload?.id ?? ""}`, {
        method: "PATCH",
        jar: contributor,
        body: { isPublic: false }
      });
      check(closeAgain.status === 403, "a contributor still cannot change who may download their file once it is open", `expected 403, got ${closeAgain.status}`);
      const attachPdf = await request(`/api/studio/publications/${paperId}`, {
        method: "PATCH",
        jar: contributor,
        body: { pdfFileId: paperPdf?.id ?? null }
      });
      const reviewScreen = await request(`/studio/publications/${paperId}`, { jar: admin });
      const publishPaper = await request(`/api/studio/publications/${paperId}`, {
        method: "PATCH",
        jar: admin,
        body: { status: "PUBLISHED" }
      });
      const paperPdfAfter = await db.orm.public.FileAsset.where({ id: paperPdf?.id ?? "" }).select("isPublic").first();
      check(
        attachPdf.status === 200 &&
          reviewScreen.text.includes(OPENING_NOTE) &&
          publishPaper.status === 200 &&
          paperPdfAfter?.isPublic === true,
        "an editor publishing a contributor's publication opens the full text they attached",
        `attach ${attachPdf.status}, note shown ${reviewScreen.text.includes(OPENING_NOTE)}, publish ${publishPaper.status}, public ${String(paperPdfAfter?.isPublic)}`
      );

      const liveSlug = `${tag}-vertical-live-project`;
      const liveTitle = `${MARKER} live project`;
      const heldTitle = `${MARKER} live project, revised`;
      const liveProject = await db.orm.public.Project.select("id").create({
        slug: liveSlug,
        title: liveTitle,
        researchAreaId: inside.id,
        status: "PUBLISHED",
        publishedAt: new Date()
      });
      const held = await request(`/api/studio/projects/${liveProject.id}`, {
        method: "PATCH",
        jar: contributor,
        body: { title: heldTitle }
      });
      const heldBody = held.json as { id?: string; pending?: boolean } | null;
      const heldId = heldBody?.id ?? "";
      check(
        held.status === 202 && heldBody?.pending === true && heldId.length > 0,
        "a contributor's edit to a live project is held for an editor",
        `expected 202 and a held change, got ${held.status}: ${held.text.slice(0, 160)}`
      );
      const untouched = await db.orm.public.Project.where({ id: liveProject.id }).select("title").first();
      check(untouched?.title === liveTitle, "the live project keeps its published title", `the title is now ${untouched?.title}`);
      const publicBefore = await request(`/projects/${liveSlug}`);
      check(
        publicBefore.status === 200 && publicBefore.text.includes(liveTitle) && !publicBefore.text.includes(heldTitle),
        "the public page does not show held changes",
        `got ${publicBefore.status}`
      );
      const reopened = await request(`/studio/projects/${liveProject.id}`, { jar: contributor });
      check(
        reopened.status === 200 && reopened.text.includes(heldTitle) && reopened.text.includes("Your changes are waiting for an editor."),
        "a contributor reopening a live project sees their held values and that they wait for an editor",
        `got ${reopened.status}, held title shown ${reopened.text.includes(heldTitle)}`
      );
      for (const [what, body] of [
        ["contributor renames a live project", { slug: `${liveSlug}-renamed` }],
        ["contributor features a live project", { isFeatured: true }],
        ["contributor takes a live project off the site", { status: "DRAFT" }]
      ] as const) {
        const { status } = await request(`/api/studio/projects/${liveProject.id}`, { method: "PATCH", jar: contributor, body });
        check(status === 403, what, `expected 403, got ${status}`);
      }
      const liveDelete = await request(`/api/studio/projects/${liveProject.id}`, { method: "DELETE", jar: contributor });
      check(liveDelete.status === 403, "contributor deletes a live project", `expected 403, got ${liveDelete.status}`);
      const selfPublish = await request(`/api/studio/pending-edits/${heldId}`, { method: "POST", jar: contributor });
      check(selfPublish.status === 403, "a contributor cannot publish their own held changes", `expected 403, got ${selfPublish.status}`);
      const editorScreen = await request(`/studio/projects/${liveProject.id}`, { jar: admin });
      check(
        editorScreen.status === 200 && editorScreen.text.includes("Changes waiting for you"),
        "the editor sees the held changes on the project's screen",
        `expected 200 with the panel, got ${editorScreen.status}`
      );
      const dashboard = await request("/studio", { jar: admin });
      check(
        dashboard.status === 200 && dashboard.text.includes('aria-label="Changes to live records"') && dashboard.text.includes(liveTitle),
        "the editor's dashboard lists the held changes",
        `expected the dashboard to name ${liveTitle}`
      );
      const publishedHeld = await request(`/api/studio/pending-edits/${heldId}`, { method: "POST", jar: admin });
      check(
        publishedHeld.status === 200,
        "an editor publishes the held changes",
        `expected 200, got ${publishedHeld.status}: ${publishedHeld.text.slice(0, 160)}`
      );
      const afterPublish = await db.orm.public.Project.where({ id: liveProject.id }).select("title").first();
      const heldLeft = (
        await db.orm.public.PendingEdit.where({ entityType: "Project", entityId: liveProject.id }).aggregate((rows) => ({
          n: rows.count()
        }))
      ).n;
      check(
        afterPublish?.title === heldTitle && heldLeft === 0,
        "publishing writes the change and clears what was held",
        `title ${afterPublish?.title}, ${heldLeft} held left`
      );
      const publicAfter = await request(`/projects/${liveSlug}`);
      check(
        publicAfter.status === 200 && publicAfter.text.includes(heldTitle),
        "the public page shows the change once an editor publishes it",
        `got ${publicAfter.status}`
      );
      const second = await request(`/api/studio/projects/${liveProject.id}`, {
        method: "PATCH",
        jar: contributor,
        body: { tagline: `${MARKER} held tagline` }
      });
      const secondId = (second.json as { id?: string } | null)?.id ?? "";
      const discarded = await request(`/api/studio/pending-edits/${secondId}`, { method: "DELETE", jar: admin });
      const afterDiscard = await db.orm.public.Project.where({ id: liveProject.id }).select("tagline").first();
      check(
        second.status === 202 && discarded.status === 200 && afterDiscard?.tagline !== `${MARKER} held tagline`,
        "an editor discards held changes and the live project is untouched",
        `held ${second.status}, discard ${discarded.status}`
      );

      const liveOthers = [
        {
          noun: "publication",
          path: "publications",
          id: (
            await db.orm.public.Publication.select("id").create({
              slug: `${tag}-vertical-live-paper`,
              title: `${MARKER} live paper`,
              kind: "JOURNAL_ARTICLE",
              authorLine: "Smoke",
              year: 2026,
              researchAreaId: inside.id,
              status: "PUBLISHED",
              publishedAt: new Date()
            })
          ).id,
          title: async (id: string) => (await db.orm.public.Publication.where({ id }).select("title").first())?.title
        },
        {
          noun: "article",
          path: "news",
          id: (
            await db.orm.public.Post.select("id").create({
              slug: `${tag}-vertical-live-post`,
              title: `${MARKER} live post`,
              researchAreaId: inside.id,
              status: "PUBLISHED",
              publishedAt: new Date()
            })
          ).id,
          title: async (id: string) => (await db.orm.public.Post.where({ id }).select("title").first())?.title
        },
        {
          noun: "event",
          path: "events",
          id: (
            await db.orm.public.CoeEvent.select("id").create({
              slug: `${tag}-vertical-live-event`,
              title: `${MARKER} live event`,
              startsAt: new Date(Date.now() + 30 * 86_400_000),
              researchAreaId: inside.id,
              status: "PUBLISHED",
              publishedAt: new Date()
            })
          ).id,
          title: async (id: string) => (await db.orm.public.CoeEvent.where({ id }).select("title").first())?.title
        }
      ];
      for (const live of liveOthers) {
        const revised = `${MARKER} live ${live.noun}, revised`;
        const heldVenue = `${MARKER} held venue`;
        const hold = await request(`/api/studio/${live.path}/${live.id}`, {
          method: "PATCH",
          jar: contributor,
          body: live.noun === "publication" ? { title: revised, venue: heldVenue, pdfFileId: heldPdf?.id ?? null } : { title: revised }
        });
        const holdId = (hold.json as { id?: string } | null)?.id ?? "";
        const unchanged = (await live.title(live.id)) !== revised;
        const screen = await request(`/studio/${live.path}/${live.id}`, { jar: contributor });
        check(
          screen.status === 200 &&
            screen.text.includes(revised) &&
            screen.text.includes("Your changes are waiting for an editor.") &&
            (live.noun !== "publication" || screen.text.includes(heldVenue)),
          `a contributor reopening a live ${live.noun} sees their held values`,
          `got ${screen.status}, title shown ${screen.text.includes(revised)}`
        );
        const editorView = live.noun === "publication" ? await request(`/studio/${live.path}/${live.id}`, { jar: admin }) : null;
        const release = await request(`/api/studio/pending-edits/${holdId}`, { method: "POST", jar: admin });
        check(
          hold.status === 202 && unchanged && release.status === 200 && (await live.title(live.id)) === revised,
          `a contributor's edit to a live ${live.noun} waits for an editor, who publishes it`,
          `held ${hold.status} (${hold.text.slice(0, 120)}), live untouched ${unchanged}, publish ${release.status} (${release.text.slice(0, 120)})`
        );
        if (editorView) {
          const heldPdfAfter = await db.orm.public.FileAsset.where({ id: heldPdf?.id ?? "" }).select("isPublic").first();
          check(
            editorView.text.includes(OPENING_NOTE) && heldPdfAfter?.isPublic === true,
            "publishing a contributor's held change opens the full text it attaches",
            `note shown ${editorView.text.includes(OPENING_NOTE)}, public ${String(heldPdfAfter?.isPublic)}`
          );
        }
      }

      const contributorId = verticalUserIds[0] ?? "";
      const [ownAsset, othersAsset] = await Promise.all([
        db.orm.public.MediaAsset.select("id").create({
          kind: "IMAGE",
          objectKey: `${tag}/vertical-own.png`,
          fileName: `${tag}-own.png`,
          mimeType: "image/png",
          byteSize: 10,
          uploaderId: contributorId
        }),
        db.orm.public.MediaAsset.select("id").create({
          kind: "IMAGE",
          objectKey: `${tag}/vertical-others.png`,
          fileName: `${tag}-others.png`,
          mimeType: "image/png",
          byteSize: 10
        })
      ]);
      const library = await request("/api/studio/media", { jar: contributor });
      check(library.status === 200, "contributor opens the media library", `expected 200, got ${library.status}`);
      const viewerLibrary = await request("/api/studio/media", { jar: viewer });
      check(viewerLibrary.status === 403, "a viewer without a grant is kept out of the media library", `expected 403, got ${viewerLibrary.status}`);
      const ticket = await request("/api/studio/media/presign", {
        method: "POST",
        jar: contributor,
        body: { fileName: `${tag}-upload.png`, contentType: "image/png", byteSize: 10, kind: "IMAGE" }
      });
      check(ticket.status !== 401 && ticket.status !== 403, "contributor may upload", `got ${ticket.status}`);
      const ownEdit = await request(`/api/studio/media/${ownAsset.id}`, { method: "PATCH", jar: contributor, body: { altText: "A dye vat" } });
      check(ownEdit.status === 200, "contributor edits a picture they uploaded", `expected 200, got ${ownEdit.status}: ${ownEdit.text.slice(0, 160)}`);
      const othersEdit = await request(`/api/studio/media/${othersAsset.id}`, { method: "PATCH", jar: contributor, body: { altText: "Not mine" } });
      check(othersEdit.status === 403, "contributor cannot edit somebody else's picture", `expected 403, got ${othersEdit.status}`);
      const outsideWhat = `project ${outsideProject.id}`;
      const liveWhat = `project ${liveProject.id}`;
      await updated(db.orm.public.Project.where({ id: outsideProject.id }).updateFirst({ coverId: ownAsset.id }), outsideWhat);
      const usedElsewhere = await request(`/api/studio/media/${ownAsset.id}`, { method: "DELETE", jar: contributor });
      check(usedElsewhere.status === 403, "contributor cannot remove their picture once another area uses it", `expected 403, got ${usedElsewhere.status}`);
      await updated(db.orm.public.Project.where({ id: outsideProject.id }).updateFirst({ coverId: null }), outsideWhat);
      await updated(db.orm.public.Project.where({ id: liveProject.id }).updateFirst({ coverId: ownAsset.id }), liveWhat);
      const onLive = await request(`/api/studio/media/${ownAsset.id}`, { method: "PATCH", jar: contributor, body: { altText: "Changed on the live site" } });
      check(onLive.status === 403, "contributor cannot change their picture while a live record in their area shows it", `expected 403, got ${onLive.status}`);
      await updated(db.orm.public.Project.where({ id: liveProject.id }).updateFirst({ coverId: null }), liveWhat);
      await updated(
        db.orm.public.Project.where({ id: outsideProject.id }).updateFirst({ coverScreens: { wide: { photoId: ownAsset.id } } }),
        outsideWhat
      );
      const mentioned = await request(`/api/studio/media/${ownAsset.id}`, { method: "PATCH", jar: contributor, body: { altText: "Named in a framing" } });
      check(mentioned.status === 403, "contributor cannot change their picture while another area's record names it", `expected 403, got ${mentioned.status}`);
      // SQL NULL, which is what Prisma 7's `Prisma.DbNull` wrote: Prisma 8 has the one null.
      await updated(db.orm.public.Project.where({ id: outsideProject.id }).updateFirst({ coverScreens: null }), outsideWhat);
      const library2 = await request(`/api/studio/media?q=${encodeURIComponent(tag)}&pageSize=100`, { jar: contributor });
      const lockOf = (id: string) =>
        ((library2.json as { items?: { id: string; lockedReason?: string | null }[] } | null)?.items ?? []).find((item) => item.id === id)
          ?.lockedReason;
      const othersDetail = await request(`/api/studio/media/${othersAsset.id}`, { jar: contributor });
      check(
        library2.status === 200 &&
          typeof lockOf(othersAsset.id) === "string" &&
          lockOf(ownAsset.id) === null &&
          typeof (othersDetail.json as { lockedReason?: unknown } | null)?.lockedReason === "string",
        "the library does not offer changing a picture the contributor may not change",
        `list ${library2.status}, others ${String(lockOf(othersAsset.id))}, own ${String(lockOf(ownAsset.id))}, detail ${othersDetail.status}`
      );

      const ownRemoval = await request(`/api/studio/media/${ownAsset.id}`, { method: "DELETE", jar: contributor });
      check(ownRemoval.status === 200, "contributor removes a picture only their area used", `expected 200, got ${ownRemoval.status}`);

      const [ownFile, othersFile] = await Promise.all([
        db.orm.public.FileAsset.select("id").create({
          title: `${MARKER} own file`,
          slug: `${tag}-vertical-own-file`,
          uploaderId: contributorId
        }),
        db.orm.public.FileAsset.select("id").create({ title: `${MARKER} others file`, slug: `${tag}-vertical-others-file` })
      ]);
      const othersFileDetail = await request(`/api/studio/files/${othersFile.id}`, { jar: contributor });
      const ownFileDetail = await request(`/api/studio/files/${ownFile.id}`, { jar: contributor });
      check(
        typeof (othersFileDetail.json as { lockedReason?: unknown } | null)?.lockedReason === "string" &&
          (ownFileDetail.json as { lockedReason?: unknown } | null)?.lockedReason === null,
        "the file store does not offer changing a file the contributor may not change",
        `others ${othersFileDetail.status}, own ${ownFileDetail.status}`
      );
      for (const [what, id, body, expected] of [
        ["contributor renames a file they uploaded", ownFile.id, { title: `${MARKER} own file, renamed`, description: "", category: "" }, 200],
        ["contributor makes their file public", ownFile.id, { isPublic: true }, 403],
        ["contributor renames somebody else's file", othersFile.id, { title: `${MARKER} not mine` }, 403]
      ] as const) {
        const { status } = await request(`/api/studio/files/${id}`, { method: "PATCH", jar: contributor, body });
        check(status === expected, what, `expected ${expected}, got ${status}`);
      }
      await updated(db.orm.public.FileAsset.where({ id: ownFile.id }).updateFirst({ isPublic: true }), `file ${ownFile.id}`);
      const publicFile = await request(`/api/studio/files/${ownFile.id}`, { jar: contributor });
      const publicRename = await request(`/api/studio/files/${ownFile.id}`, {
        method: "PATCH",
        jar: contributor,
        body: { title: `${MARKER} public file, renamed`, description: "", category: "" }
      });
      check(
        typeof (publicFile.json as { lockedReason?: unknown } | null)?.lockedReason === "string" && publicRename.status === 403,
        "contributor cannot change their file once an editor makes it public",
        `lock ${String((publicFile.json as { lockedReason?: unknown } | null)?.lockedReason)}, rename ${publicRename.status}`
      );

      const claimInvite = await request(contributorsPath, { method: "POST", jar: admin, body: { email: CLAIM_EMAIL } });
      check(
        claimInvite.status === 201 && (claimInvite.json as { kind?: string } | null)?.kind === "invite",
        "admin invites an address that has no account yet",
        `expected 201 and an invite, got ${claimInvite.status}`
      );
      const account = await request("/api/studio/users", {
        method: "POST",
        jar: admin,
        body: { name: "Smoke Claimed", email: CLAIM_EMAIL, role: "VIEWER" }
      });
      check(
        account.status === 200 || account.status === 201,
        "admin creates the invited person's account",
        `expected 200/201, got ${account.status}: ${account.text.slice(0, 160)}`
      );
      const claimedAccount = await db.orm.public.User.where({ email: CLAIM_EMAIL }).select("id").first();
      if (claimedAccount) verticalUserIds.push(claimedAccount.id);
      const afterClaim = await request(contributorsPath, { jar: admin });
      const claimedRow = ((afterClaim.json as { items?: { email: string; kind: string }[] } | null)?.items ?? []).find(
        (row) => row.email === CLAIM_EMAIL
      );
      check(
        claimedRow?.kind === "contributor",
        "the invite becomes a contributor when the account is made",
        `found ${claimedRow?.kind ?? "nothing"} for ${CLAIM_EMAIL}`
      );
      const claimToken = (account.json as { token?: string } | null)?.token;
      if (claimToken) {
        const claimPassword = `Kx9!${MARKER}-claimed-vT4q-${Date.now()}`;
        const setPassword = await request("/api/auth/set-password", {
          method: "POST",
          body: { token: claimToken, password: claimPassword }
        });
        check(setPassword.status === 200, "the invited person sets a password", `expected 200, got ${setPassword.status}: ${setPassword.text.slice(0, 160)}`);
        const claimed = new Jar();
        const firstSignIn = await request("/api/auth/login", {
          method: "POST",
          jar: claimed,
          body: { email: CLAIM_EMAIL, password: claimPassword }
        });
        const claimedProjects = await request("/studio/projects", { jar: claimed });
        check(
          firstSignIn.status === 200 && claimedProjects.status === 200,
          "at first sign-in the claimed contributor works in their area",
          `sign-in ${firstSignIn.status}, projects ${claimedProjects.status}`
        );
      }

      const remaining = await request(contributorsPath, { jar: admin });
      for (const entry of (remaining.json as { items?: { id: string; email: string }[] } | null)?.items ?? []) {
        const removed = await request(`${contributorsPath}/${entry.id}`, { method: "DELETE", jar: admin });
        check(removed.status === 200, `admin removes ${entry.email}`, `expected 200, got ${removed.status}`);
      }
      const afterRemoval = await request("/api/studio/projects", { jar: contributor });
      check(afterRemoval.status === 403, "a removed contributor is refused", `expected 403, got ${afterRemoval.status}`);
    }

    // ── 7. A full content lifecycle ─────────────────────────────────────────
    const slug = `${MARKER.toLowerCase()}-area`;
    {
      const create = await request("/api/studio/research", {
        method: "POST",
        jar: admin,
        body: {
          title: `${MARKER} Research Area`,
          slug,
          summary: "Created by the smoke test.",
          status: "PUBLISHED"
        }
      });
      check(
        create.status === 200 || create.status === 201,
        "create a research area",
        `expected 200/201, got ${create.status}: ${create.text.slice(0, 200)}`
      );

      const id =
        create.json && typeof create.json === "object" && "id" in create.json
          ? String((create.json as { id: unknown }).id)
          : null;

      if (id) {
        created.push({ model: "researchArea", id });

        // The write must have produced its audit entry, its revision and its index row — the three
        // things lib/audit.ts promises are written in one transaction with the row.
        const [{ n: audit }, { n: revision }, { n: indexed }] = await Promise.all([
          db.orm.public.AuditLog.where({ entityType: "ResearchArea", entityId: id }).aggregate((rows) => ({ n: rows.count() })),
          db.orm.public.Revision.where({ entityType: "ResearchArea", entityId: id }).aggregate((rows) => ({ n: rows.count() })),
          db.orm.public.SearchDocument.where({ entityType: "research-area", entityId: id }).aggregate((rows) => ({ n: rows.count() }))
        ]);
        check(audit > 0, "audit entry written", "the create left no audit trail");
        check(revision > 0, "revision written", "the create left no revision");
        check(indexed > 0, "search index written", "the create was not indexed");

        // Published, so it must be publicly readable and publicly findable.
        const publicPage = await request(`/research/${slug}`);
        check(publicPage.status === 200, "published area is public", `got ${publicPage.status}`);

        const found = await request(`/api/public/search?q=${MARKER}`);
        const total =
          found.json && typeof found.json === "object" && "total" in found.json
            ? Number((found.json as { total: unknown }).total)
            : -1;
        check(total > 0, "published area is searchable", `public search returned total=${total}`);

        // Soft-delete, and it must vanish from the public site with an honest 404.
        const remove = await request(`/api/studio/research/${id}`, { method: "DELETE", jar: admin });
        check(remove.status === 200 || remove.status === 204, "soft-delete", `got ${remove.status}`);

        const gone = await request(`/research/${slug}`);
        check(
          gone.status === 404,
          "deleted area is gone",
          gone.status === 200 ? "still returns 200 after deletion" : `expected 404, got ${gone.status}`
        );

        const row = await db.orm.public.ResearchArea.where({ id }).select("deletedAt").first();
        check(row?.deletedAt != null, "soft delete, not hard", "the row was removed rather than flagged");
      }
    }

    /**
     * ── 7b. RE-ORDERING A GROUP OF PEOPLE ────────────────────────────────────
     *
     * ⚠ THIS BLOCK EXISTS BECAUSE THE PEOPLE BOARD SHIPPED UNABLE TO SAVE AN ORDER, and every check
     * in the repository was green while it did. `tsc` was happy, `route-check` proved the path
     * resolved, and the handler answered 500 on every single call: it renumbered a group one profile
     * at a time, each one a round trip, all inside one interactive transaction, and the transaction
     * ran out of time before the loop ran out of people. The only thing that could have caught it is
     * asking the running application to actually move somebody.
     *
     * SO THE ASSERTION THAT MATTERS IS THE FIRST ONE: **not a 500.** A re-order may legitimately be
     * refused — 409 when the roster moved underneath the request, 403 for a tier that may not — and
     * every one of those refusals is a sentence somebody can act on. A 500 is the one answer that
     * means nobody can do anything at all.
     *
     * SELF-RESTORING. The group is read, reversed, saved, and put straight back, so a run leaves the
     * roster exactly as it found it. `finally` is not enough on its own here — there is no fixture to
     * delete, only somebody's curated order to hand back — so the restore is asserted too.
     */
    {
      const group = "FACULTY" as const;
      const before = await db.orm.public.Person.where({ kind: group, deletedAt: null })
        .orderBy([(person) => person.sortOrder.asc(), (person) => person.name.asc()])
        .select("id")
        .all();
      const original = before.map((row) => row.id);

      if (original.length < 2) {
        // Nothing to prove with fewer than two names, and inventing a second profile would leave a
        // person-shaped fixture in a table that real people are in.
        check(true, "reorder skipped (fewer than two faculty)", "");
      } else {
        const reversed = [...original].reverse();

        const moved = await request("/api/studio/people/reorder", {
          method: "POST",
          jar: admin,
          body: { kind: group, ids: reversed }
        });
        check(
          moved.status !== 500,
          "reorder is not a server error",
          `POST /api/studio/people/reorder answered 500: ${moved.text.slice(0, 200)}`
        );
        check(moved.status === 200, "reorder saved", `expected 200, got ${moved.status}`);

        const stored = await db.orm.public.Person.where({ kind: group, deletedAt: null })
          .orderBy([(person) => person.sortOrder.asc(), (person) => person.name.asc()])
          .select("id")
          .all();
        check(
          stored.map((row) => row.id).join() === reversed.join(),
          "reorder actually moved the rows",
          "the endpoint answered 200 but the stored order did not change"
        );

        // The order is a change like any other, so it leaves a trail. `entityId` is the GROUP: no one
        // profile is what changed.
        const trail = (
          await db.orm.public.AuditLog.where({ entityType: "People", entityId: group }).aggregate((rows) => ({ n: rows.count() }))
        ).n;
        check(trail > 0, "reorder left an audit entry", "the re-order wrote no audit trail");

        // A partial list is a refusal with an explanation, never a fault.
        const partial = await request("/api/studio/people/reorder", {
          method: "POST",
          jar: admin,
          body: { kind: group, ids: reversed.slice(0, 1) }
        });
        check(
          partial.status === 409,
          "an incomplete order is refused",
          `expected 409, got ${partial.status}`
        );

        const restored = await request("/api/studio/people/reorder", {
          method: "POST",
          jar: admin,
          body: { kind: group, ids: original }
        });
        check(restored.status === 200, "reorder restored", `expected 200, got ${restored.status}`);

        const after = await db.orm.public.Person.where({ kind: group, deletedAt: null })
          .orderBy([(person) => person.sortOrder.asc(), (person) => person.name.asc()])
          .select("id")
          .all();
        check(
          after.map((row) => row.id).join() === original.join(),
          "the roster was handed back as it was found",
          "the smoke run left the faculty in a different order than it started in"
        );
      }
    }

    // ── 8. Sign out ─────────────────────────────────────────────────────────
    {
      const { status } = await request("/api/auth/logout", { method: "POST", jar: admin });
      check(status === 200 || status === 204, "sign out", `got ${status}`);
      const after = await request("/api/studio/pages", { jar: admin });
      check(after.status === 401, "session is dead after sign-out", `got ${after.status}`);
    }
  } finally {
    // Always. A failed run must not leave a fixture behind for the next one to trip over.
    const vertical = startsWith(`${MARKER.toLowerCase()}-vertical`);
    await db.orm.public.Project.where((project) => project.slug.like(vertical)).deleteAndCount();
    await db.orm.public.Post.where((post) => post.slug.like(vertical)).deleteAndCount();
    await db.orm.public.CoeEvent.where((event) => event.slug.like(vertical)).deleteAndCount();
    await db.orm.public.Publication.where((publication) => publication.slug.like(vertical)).deleteAndCount();
    await db.orm.public.MediaAsset.where((asset) => asset.objectKey.like(startsWith(`${MARKER.toLowerCase()}/vertical-`))).deleteAndCount();
    await db.orm.public.FileAsset.where((file) => file.slug.like(vertical)).deleteAndCount();
    await db.orm.public.PendingEdit.where((edit) => edit.authorId.in(verticalUserIds)).deleteAndCount();
    for (const entry of created) {
      try {
        await db.orm.public.ResearchArea.where({ id: entry.id }).deleteFirst();
      } catch {
        // A relation holds it: reported by the next run rather than hidden here. (A row already gone is a
        // `null` from `deleteFirst`, not an error.)
      }
    }
    await removePictureFixtures();
    await db.orm.public.SearchDocument.where((document) => document.title.like(contains(MARKER))).deleteAndCount();
    // The grant is keyed on the email rather than the id, so it is removed whether or not the user row
    // was found — a fixture left behind would make the NEXT run's refusal assertion pass for the wrong
    // reason.
    await db.orm.public.StudioAccess.where((access) =>
      access.email.in([LOW_EMAIL, ERASE_EMAIL, VERTICAL_EMAIL, VIEWER_EMAIL, CLAIM_EMAIL])
    ).deleteAndCount();
    for (const id of verticalUserIds) {
      await db.orm.public.Session.where({ userId: id }).deleteAndCount();
      await db.orm.public.AuditLog.where({ actorId: id }).deleteAndCount();
      await db.orm.public.User.where({ id }).deleteFirst().catch(() => undefined);
    }
    if (eraseUserId) {
      await db.orm.public.AuditLog.where({ entityId: eraseUserId }).deleteAndCount();
      await db.orm.public.User.where({ id: eraseUserId }).deleteFirst().catch(() => undefined);
    }
    if (lowUserId) {
      await db.orm.public.Session.where({ userId: lowUserId }).deleteAndCount();
      await db.orm.public.AuditLog.where({ actorId: lowUserId }).deleteAndCount();
      await db.orm.public.User.where({ id: lowUserId }).deleteFirst().catch(() => undefined);
    }
  }

  if (failures.length === 0) {
    console.log(`  PASS — ${checks} checks.\n`);
    return;
  }

  console.error(`  FAIL — ${failures.length} of ${checks} checks:\n`);
  for (const failure of failures) {
    console.error(`    ${failure.what}\n      ${failure.detail}\n`);
  }
  process.exitCode = 1;
}

main()
  .catch((error: unknown) => {
    console.error("\nSmoke test could not complete:\n", error, "\n");
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
