import type { MetadataRoute } from "next";
import { personGroupPath } from "@/lib/people/groups";
import { listablePeopleByGroup, listablePersonWhere } from "@/lib/people/roster";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/env";
import { liveStatusWhere } from "@/lib/content";
import { livePublishable } from "@/lib/content-live";
import type { FeatureFlag } from "@/lib/settings/schema";
import { getSetting } from "@/lib/settings/service";
import { translatedLocales } from "@/lib/i18n/content";
import { POST_PAGE_FIELDS, RECORD_FIELDS } from "@/lib/i18n/fields";
import { studioPageLocales } from "@/lib/i18n/section-render";
import { getPublishedPage } from "@/lib/pages";
import { resolveSectionData } from "@/lib/sections/resolve";
import { DEFAULT_LOCALE, PREFIXED_LOCALES, isTranslatedPage, localeTag, localizeHref, type Locale } from "@/lib/i18n/locales";

/**
 * sitemap.xml.
 *
 * Everything a crawler should know about, with an honest `lastModified` taken from the row rather
 * than from "now" — a sitemap that claims every page changed today teaches a crawler to ignore the
 * field entirely.
 *
 * FIVE DECISIONS WORTH KNOWING:
 *
 *   1. **It reuses the SAME publish filters the pages use** (`livePublishable` /
 *      `liveStatusWhere`). A sitemap built from its own idea of "published" is how an embargoed
 *      dataset gets announced to Google the day before its release.
 *   2. **It respects the editor's indexing switch**, and returns only the homepage when indexing is
 *      off. An empty sitemap is a malformed document; a one-entry sitemap is a valid statement.
 *   3. **Pages marked `seoNoIndex` are excluded — the code routes included.** A page carrying
 *      `noindex` in its metadata but listed in the sitemap is a contradiction, and the resolution is
 *      crawler-specific. `/`, `/about` and `/contact` are code routes whose metadata comes from a
 *      `Page` row, so the row's switch has to reach this file or those three URLs are advertised
 *      while asking not to be indexed.
 *   4. **It respects the feature flags, which are the pages' SECOND publish condition.**
 *      `features.craftExplorer`, `.gallery`, `.events` and `.publications` each make a listing and
 *      every one of its detail pages call `notFound()`. Listing a URL that answers 404 by
 *      configuration teaches Search Console to report a deliberate administrative decision as a
 *      broken deployment.
 *   5. **It is capped and the cap is enforced honestly.** The specification's limit is 50,000 URLs.
 *      If the Centre ever exceeds it this must become a sitemap index; the guard below makes that a
 *      loud server-log line rather than a silently truncated file.
 */

/**
 * Refreshed hourly rather than pinned at build time.
 *
 * A sitemap is a claim about what exists NOW. Generated once at build and never again, it stops
 * mentioning everything published since the last deploy — which on a site whose whole point is that
 * editors publish without a deploy is most of it.
 */
export const revalidate = 3600;

const SITEMAP_URL_LIMIT = 50_000;

type Entry = MetadataRoute.Sitemap[number];

/** One row of a listable collection: the two columns every sitemap entry is built from. */
type SlugRow = { slug: string; updatedAt: Date };

/**
 * Every database read this file makes, in one place so ONE guard can wrap all ten.
 *
 * Split out rather than inlined because of what a failure here costs: `sitemap.ts` is evaluated during
 * `next build`, so an unreachable database at that moment does not produce a smaller sitemap — it FAILS
 * THE WHOLE BUILD, and with it the deploy, for a reason that has nothing to do with the change being
 * deployed. That is not hypothetical; it is what happened the first time this application was built
 * inside a container, where by design no database is reachable:
 *
 *     Export encountered an error on /sitemap.xml/route: /sitemap.xml, exiting the build.
 *
 * `lib/prerender.ts` already makes this argument for `generateStaticParams`, but its guard cannot reach
 * here — this is a metadata route, not a page.
 */
async function readCollections(): Promise<{
  pages: SlugRow[];
  noIndexPages: { slug: string }[];
  people: SlugRow[];
  areas: SlugRow[];
  projects: SlugRow[];
  publications: SlugRow[];
  posts: SlugRow[];
  events: SlugRow[];
  crafts: SlugRow[];
  albums: SlugRow[];
}> {
  const [pages, noIndexPages, people, areas, projects, publications, posts, events, crafts, albums] =
    await Promise.all([
      db.orm.public.Page.where(livePublishable()).where({ seoNoIndex: false }).select("slug", "updatedAt").all(),
      /**
       * The other half of the same question, and the reason it has to be asked.
       *
       * `/`, `/about` and `/contact` are CODE routes that are listed unconditionally below, but their
       * metadata is rendered from a `Page` row — so an editor who ticks "hide from search engines"
       * makes those pages emit `noindex` while the loop below goes on advertising them. A row missing
       * from `pages` is not evidence of anything on its own (it may simply be a draft, in which case
       * the route renders its documented defaults and is genuinely indexable), so the suppression has
       * to be read positively: rows that are LIVE and marked `seoNoIndex`.
       */
      db.orm.public.Page.where(livePublishable()).where({ seoNoIndex: true }).select("slug").all(),
      /*
       * `listablePersonWhere()` rather than the pair written out, which is what this line used to hold —
       * and the comment on app/(site)/people/page.tsx used to say "app/sitemap.ts applies the identical
       * pair", which is a promise kept by hand until somebody edits one of them. It is one function now
       * (lib/people/roster.ts), and the group counts above read the same one.
       */
      db.orm.public.Person.where(listablePersonWhere()).select("slug", "updatedAt").all(),
      db.orm.public.ResearchArea.where(liveStatusWhere()).select("slug", "updatedAt").all(),
      db.orm.public.Project.where(liveStatusWhere()).select("slug", "updatedAt").all(),
      db.orm.public.Publication.where(liveStatusWhere()).select("slug", "updatedAt").all(),
      db.orm.public.Post.where(livePublishable()).where({ seoNoIndex: false }).select("slug", "updatedAt").all(),
      db.orm.public.CoeEvent.where(liveStatusWhere()).select("slug", "updatedAt").all(),
      db.orm.public.Craft.where(liveStatusWhere()).select("slug", "updatedAt").all(),
      db.orm.public.GalleryAlbum.where(liveStatusWhere()).select("slug", "updatedAt").all()
    ]);

  return {
    pages,
    noIndexPages,
    people,
    areas,
    projects,
    publications,
    posts,
    events,
    crafts,
    albums
  };
}

/** What the sitemap falls back to when the database cannot be read. See `readCollections`. */
const NO_COLLECTIONS = {
  pages: [],
  noIndexPages: [],
  people: [],
  areas: [],
  projects: [],
  publications: [],
  posts: [],
  events: [],
  crafts: [],
  albums: []
} satisfies Awaited<ReturnType<typeof readCollections>>;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();

  /**
   * The indexing switch is read with the same tolerance, and for the same reason.
   *
   * `getSetting` already falls back to the schema defaults for a MISSING or INVALID row, but a database
   * that cannot be reached at all throws — and this line runs during the build too. Defaulting to
   * "allowed" matches what `getSetting` returns for a fresh installation with no settings row, so the
   * unreachable case behaves like the empty case rather than inventing a third answer.
   */
  const allowIndexing = await getSetting("seo")
    .then((seo) => seo.robotsAllowIndexing)
    .catch(() => true);

  /**
   * The feature flags, read with the same tolerance and resolved through one helper.
   *
   * A flag that is off makes its listing AND every one of its detail pages call `notFound()`, so it is
   * a publish condition exactly as much as `liveStatusWhere()` is — decision 4 in the header. An
   * unreachable database falls back to "on", which is what a fresh installation with no settings row
   * gets from the schema defaults; the alternative would drop four whole surfaces out of the sitemap
   * because a read failed.
   */
  const features = await getSetting("features").catch(() => null);
  const enabled = (flag: FeatureFlag): boolean => features?.[flag] ?? true;

  if (!allowIndexing) {
    // A one-entry sitemap is a valid statement; an empty document is a malformed one.
    return [{ url: base, lastModified: new Date(), changeFrequency: "monthly", priority: 1 }];
  }

  /**
   * The fallback is honest rather than empty. The listing pages below are CODE routes and are always
   * correct, so a sitemap that lists them and omits the records is a TRUE statement about part of the
   * site — and `revalidate` above replaces it with the complete one within the hour.
   */
  // False when the read below fails. `datedListings` drops a listing only on a SUCCESSFUL read that
  // found nothing in it — a database outage must not take /news and /people out of the sitemap.
  let collectionsRead = true;
  const {
    pages,
    noIndexPages,
    people,
    areas,
    projects,
    publications,
    posts,
    events,
    crafts,
    albums
  } = await readCollections().catch((error: unknown) => {
    collectionsRead = false;
    console.error(
      "[sitemap] the database could not be read, so only the code routes are listed. This corrects " +
        "itself at the next revalidation. " +
        `Reason: ${error instanceof Error ? error.message : String(error)}`
    );
    return NO_COLLECTIONS;
  });

  const entries: Entry[] = [];

  /**
   * The listing pages. These are code routes, not `Page` rows, so they are listed explicitly — a sitemap
   * built only from the database would omit every index page on the site.
   *
   * `priority` is relative and only meaningful WITHIN this file. The homepage leads; the listings that
   * are the real entry points to the corpus come next.
   *
   * `flag` names the feature switch that 404s the route, where there is one. It is the second publish
   * condition these pages apply and the sitemap must apply it too (decision 4).
   */
  const staticRoutes: {
    path: string;
    priority: number;
    changeFrequency: Entry["changeFrequency"];
    flag?: FeatureFlag;
    /**
     * A listing of records at `/<path>/<slug>`. Its lastmod is the newest of those records, and it is
     * left out entirely while it lists nothing — see `datedListings` at the foot of this function.
     */
    lists?: true;
  }[] = [
    { path: "", priority: 1.0, changeFrequency: "weekly" },
    { path: "about", priority: 0.8, changeFrequency: "monthly" },
    { path: "research", priority: 0.9, changeFrequency: "weekly", lists: true },
    { path: "projects", priority: 0.9, changeFrequency: "weekly", lists: true },
    { path: "publications", priority: 0.9, changeFrequency: "weekly", flag: "publications", lists: true },
    { path: "people", priority: 0.8, changeFrequency: "weekly", lists: true },
    { path: "craft-explorer", priority: 0.9, changeFrequency: "weekly", flag: "craftExplorer", lists: true },
    { path: "gallery", priority: 0.7, changeFrequency: "weekly", flag: "gallery", lists: true },
    { path: "news", priority: 0.8, changeFrequency: "daily", lists: true },
    { path: "events", priority: 0.8, changeFrequency: "daily", flag: "events", lists: true },
    { path: "contact", priority: 0.6, changeFrequency: "yearly" },
    /*
     * The newsletter sign-up page. A real destination: it is the address a printed leaflet or an email
     * quotes, and somebody who wants to hear from the Centre searches for it by name.
     *
     * ⚠ PRIORITY 0.4, AND THE NUMBER IS ARGUED AGAINST THE LADDER BELOW RATHER THAN PICKED. It sits under
     * `a-z` (0.5) because that page is a way into the whole corpus and this one is a way into a single
     * form — it leads nowhere else on the site. It sits above `credits` and `accessibility` (0.3) because
     * those are obligations the site must carry and this is something a reader actively wants. Between
     * the two, so 0.4.
     *
     * `yearly`, with `contact`: what changes here is the consent wording, which changes when the consent
     * VERSION does and not otherwise.
     *
     * ⚠ NO `flag`. There is no `features.newsletter` — the flags are `craftExplorer`, `events`, `gallery`
     * and `publications` (lib/settings/schema.ts), so there is no switch that makes this route 404 and
     * inventing one here would hide the page for a condition that cannot arise.
     *
     * ⚠ `/newsletter/confirm` AND `/newsletter/unsubscribe` ARE DELIBERATELY ABSENT. Each is the outcome
     * of a POST, each carries a signed token in its query string, and each sends `noIndex` — advertising
     * them would contradict their own metadata and publish a credential. `app/robots.ts` disallows both
     * for the same reason.
     *
     * The path is written as a literal, without a leading slash, because that is this array's shape —
     * `route.path ? `${base}/${route.path}` : base` — and every sibling entry is a literal too.
     * `NEWSLETTER_PATH` in lib/newsletter/paths.ts is `/newsletter`, with the slash, so importing it here
     * would mean slicing a character off a shared constant to fit a local convention.
     */
    { path: "newsletter", priority: 0.4, changeFrequency: "yearly" },
    /*
     * The three reference pages. Low priority and rarely changing, but they belong here: each is a
     * real destination a reader may search for.
     *
     * ⚠ THIS NOTE USED TO ADD "and none of them is linked from every page", WHICH IS FALSE and
     * contradicted the `accessibility` bullet below, which says "rather than hunting the footer" —
     * describing the very footer link the clause denied existed. All three are in `REFERENCE_LINKS` in
     * `components/site/SiteFooter.tsx`, an unconditional `<nav aria-label="Reference">` rendered in the
     * footer of every public page precisely so an editor cannot tidy them away. Being linked from every
     * page was never the test anyway — `/`, `/about` and `/news` are in the header or footer of every
     * page and are listed here too. The test is whether the URL is a real, indexable destination.
     *
     *   • `a-z` is the index of everything, and is the page a researcher who knows a name but not
     *     where it lives actually wants. It changes whenever any record does, hence "weekly".
     *   • `credits` carries the photography attribution that the Creative Commons licences on the
     *     bundled imagery require. It changes only when the picture set does.
     *   • `accessibility` is the statement. A reader looking for it usually searches rather than
     *     hunting the footer, so it must be findable.
     *
     * ⚠ NO `flag` ON ANY OF THEM, deliberately. They are not feature-gated surfaces — `a-z` degrades
     * to a shorter list when a feature is switched off rather than 404ing, and the other two hold no
     * records at all. Giving them a flag would hide a licence obligation behind a toggle.
     */
    { path: "a-z", priority: 0.5, changeFrequency: "weekly" },
    { path: "credits", priority: 0.3, changeFrequency: "yearly" },
    { path: "accessibility", priority: 0.3, changeFrequency: "yearly" }
  ];

  // A `Page` row can OWN one of these paths (an editor built /about in the page builder). Where it does,
  // the row's real `updatedAt` is used and the static entry is dropped — two entries for one URL is a
  // duplicate a crawler reports as an error.
  const pageBySlug = new Map(pages.map((page) => [page.slug, page]));

  // The code routes an editor has marked "hide from search engines" on the `Page` row behind them. See
  // `readCollections` for why this is read positively rather than inferred from an absence.
  const noIndexed = new Set(noIndexPages.map((page) => page.slug));

  for (const route of staticRoutes) {
    // Two conditions the page itself applies, applied here as well: a URL that answers 404 because a
    // flag is off, or that asks not to be indexed, has no business being advertised.
    if (route.flag && !enabled(route.flag)) continue;
    if (noIndexed.has(route.path)) continue;

    // The page row's own date when the studio owns this route. Otherwise NO lastmod rather than "now":
    // a date that changes on every request tells a crawler the page changed when it did not, and
    // Google stops trusting the file's dates altogether. Listings get theirs below, from what they list.
    const owned = pageBySlug.get(route.path);
    entries.push({
      url: route.path ? `${base}/${route.path}` : base,
      ...(owned ? { lastModified: owned.updatedAt } : {}),
      changeFrequency: route.changeFrequency,
      priority: route.priority
    });
  }

  /**
   * The person-group pages — `/people/group/faculty` and its seven siblings.
   *
   * ══════════════════════════════════════════════════════════════════════════════════════════════
   * CODE ROUTES, LIKE THE LISTINGS ABOVE, BUT LISTED CONDITIONALLY — and the condition is the same one
   * the page's own metadata applies. All eight pages EXIST whether or not anybody is in the group (the
   * route is built from the `PersonKind` enum, not from records), but a group with nobody in it sends
   * `noIndex` rather than advertising a page of nothing. Advertising it here would contradict the page's
   * own `<head>`, which is the sitemap equivalent of listing a 404.
   *
   * ⚠ `listablePeopleByGroup` IS THE SAME READ THE HEADER MENU USES, deduped by React `cache()`, and it
   * swallows its own failure — so an unreachable database omits these entries exactly as it omits the
   * collections below, rather than throwing out of a function that has already committed to returning a
   * sitemap.
   *
   * Priority 0.7, one rung under `/people` (0.8): each is a real entry point to part of the roster, and
   * none of them is the way into all of it.
   * ══════════════════════════════════════════════════════════════════════════════════════════════
   */
  for (const group of await listablePeopleByGroup()) {
    entries.push({
      url: `${base}${personGroupPath(group.kind)}`,
      // No lastmod: the group page has no date of its own, and "now" would be invented (see above).
      changeFrequency: "weekly",
      priority: 0.7
    });
  }

  const staticPaths = new Set(staticRoutes.map((route) => route.path));

  for (const page of pages) {
    // Handled by the loop above, which used this row's own timestamp — or deliberately dropped it
    // because the flag gating that route is off. Either way it must not be emitted a second time.
    if (staticPaths.has(page.slug)) continue;
    entries.push({
      url: page.slug ? `${base}/${page.slug}` : base,
      lastModified: page.updatedAt,
      changeFrequency: "monthly",
      priority: 0.7
    });
  }

  // `flag`, again: a switched-off surface takes its detail pages down with its listing, so every album
  // or craft URL below would answer 404 too.
  const collections: {
    rows: SlugRow[];
    prefix: string;
    priority: number;
    flag?: FeatureFlag;
  }[] = [
    { rows: areas, prefix: "research", priority: 0.8 },
    { rows: projects, prefix: "projects", priority: 0.8 },
    { rows: publications, prefix: "publications", priority: 0.7, flag: "publications" },
    { rows: people, prefix: "people", priority: 0.6 },
    { rows: posts, prefix: "news", priority: 0.7 },
    { rows: events, prefix: "events", priority: 0.6, flag: "events" },
    { rows: crafts, prefix: "craft-explorer", priority: 0.8, flag: "craftExplorer" },
    { rows: albums, prefix: "gallery", priority: 0.6, flag: "gallery" }
  ];

  for (const collection of collections) {
    if (collection.flag && !enabled(collection.flag)) continue;

    for (const row of collection.rows) {
      entries.push({
        url: `${base}/${collection.prefix}/${row.slug}`,
        lastModified: row.updatedAt,
        changeFrequency: "monthly",
        priority: collection.priority
      });
    }
  }

  if (collectionsRead) {
    datedListings(entries, base, staticRoutes.filter((route) => route.lists).map((route) => route.path));
  }

  await withLanguageVersions(entries, base, staticPaths, collectionsRead);

  if (entries.length > SITEMAP_URL_LIMIT) {
    // Loud, not silent. A truncated sitemap that says nothing looks exactly like a complete one.
    console.error(
      `[sitemap] ${entries.length} URLs exceeds the ${SITEMAP_URL_LIMIT} limit — the file is being ` +
        "truncated and this must be split into a sitemap index."
    );
    return entries.slice(0, SITEMAP_URL_LIMIT);
  }

  return entries;
}

/**
 * Date each collection listing by the newest record it lists, and drop a listing that lists nothing.
 *
 * A listing such as /news changes exactly when one of its records does, so the newest `lastModified`
 * among the `/news/<slug>` entries IS the listing's date — derived, not invented. A listing with no
 * published records ("No projects have been published yet") is a page of nothing, and advertising it at
 * high priority is the sitemap equivalent of listing a thin page; it returns to the file the moment its
 * first record is published. The same rule the person-group pages above already follow.
 *
 * Runs after every entry is in, because the record entries are pushed after the listings.
 */
function datedListings(entries: Entry[], base: string, listingPaths: readonly string[]): void {
  for (const path of listingPaths) {
    const listingUrl = `${base}/${path}`;
    const index = entries.findIndex((entry) => entry.url === listingUrl);
    if (index === -1) continue;

    let newest: Date | null = null;
    for (const entry of entries) {
      if (!entry.url.startsWith(`${listingUrl}/`)) continue;
      const modified = entry.lastModified ? new Date(entry.lastModified) : null;
      if (modified && !Number.isNaN(modified.getTime()) && (!newest || modified > newest)) newest = modified;
    }

    const hasRecords = entries.some((entry) => entry.url.startsWith(`${listingUrl}/`));
    if (!hasRecords) {
      entries.splice(index, 1);
      continue;
    }
    // The LATER of the listing's own date (a studio page that owns the route, edited today) and its
    // newest record — taking the record's date alone could move the listing's lastmod backwards.
    const listing = entries[index];
    const own = listing?.lastModified ? new Date(listing.lastModified) : null;
    const latest = own && !Number.isNaN(own.getTime()) && (!newest || own > newest) ? own : newest;
    if (latest && listing) entries[index] = { ...listing, lastModified: latest };
  }
}

/**
 * Every served language's version of a page whose main content is in that language, each listed beside
 * its English page with the hreflang alternates that tie them together (by BCP 47 tag;
 * docs/ARCHITECTURE.md §8.2): a page whose words are the interface's in every language, a record's page
 * and a translated studio page only in the languages its record reads whole in. Run last, so a route
 * the rules above left out — a disabled feature, an empty listing, a no-indexed page — is left out in
 * every language. Every other language page names the English page as canonical, so it is not listed.
 */
async function withLanguageVersions(
  entries: Entry[],
  base: string,
  staticPaths: ReadonlySet<string>,
  collectionsRead: boolean
): Promise<void> {
  const paths = entries.map((entry) => (entry.url === base ? "/" : entry.url.slice(base.length)));
  const records = collectionsRead
    ? await recordLanguages(paths.filter((path) => !isInterfacePage(path, staticPaths))).catch((error: unknown) => {
        console.error(
          "[sitemap] the translations could not be read, so records and studio pages are listed in English " +
            `only until the next revalidation. Reason: ${error instanceof Error ? error.message : String(error)}`
        );
        return new Map<string, readonly Locale[]>();
      })
    : new Map<string, readonly Locale[]>();
  const added: Entry[] = [];
  for (const [index, entry] of entries.entries()) {
    const path = paths[index] ?? "/";
    const versions = isInterfacePage(path, staticPaths) ? PREFIXED_LOCALES : (records.get(path) ?? []);
    if (versions.length === 0) continue;
    const languages: Record<string, string> = { [localeTag(DEFAULT_LOCALE)]: entry.url };
    for (const code of versions) languages[localeTag(code)] = `${base}${localizeHref(path, code)}`;
    languages["x-default"] = entry.url;
    entries[index] = { ...entry, alternates: { languages } };
    for (const code of versions) {
      added.push({ ...entry, url: languages[localeTag(code)] ?? entry.url, alternates: { languages } });
    }
  }
  entries.push(...added);
}

const RECORD_PREFIXES = ["research", "projects", "publications", "people", "news", "events", "craft-explorer", "gallery"];

function isInterfacePage(path: string, staticPaths: ReadonlySet<string>): boolean {
  const segments = path.split("/").filter(Boolean);
  if (segments.length === 0) return true;
  if (segments.length === 1 && staticPaths.has(segments[0] ?? "")) return true;
  return segments[0] === "people" && segments[1] === "group";
}

async function recordLanguages(paths: readonly string[]): Promise<Map<string, readonly Locale[]>> {
  const slugsOf = (prefix: string) =>
    paths.flatMap((path) => {
      const [first, slug, ...rest] = path.split("/").filter(Boolean);
      return first === prefix && slug && rest.length === 0 ? [slug] : [];
    });
  const pageSlugs = paths
    .filter((path) => !RECORD_PREFIXES.includes(path.split("/").filter(Boolean)[0] ?? "") && isTranslatedPage(path))
    .map((path) => path.slice(1));
  const read = <T>(slugs: string[], run: (slugs: string[]) => Promise<T[]>): Promise<T[]> =>
    slugs.length > 0 ? run(slugs) : Promise.resolve([]);
  const [areas, projects, people, crafts, posts, events, albums] = await Promise.all([
    read(slugsOf("research"), (slugs) =>
      db.orm.public.ResearchArea.where((row) => row.slug.in(slugs)).select("slug", "title", "summary").all().toArray()
    ),
    read(slugsOf("projects"), (slugs) =>
      db.orm.public.Project.where((row) => row.slug.in(slugs)).select("slug", "title", "tagline", "summary").all().toArray()
    ),
    read(slugsOf("people"), (slugs) =>
      db.orm.public.Person.where((row) => row.slug.in(slugs)).select("slug", "designation", "department").all().toArray()
    ),
    read(slugsOf("craft-explorer"), (slugs) =>
      db.orm.public.Craft.where((row) => row.slug.in(slugs)).select("slug", "name", "summary").all().toArray()
    ),
    read(slugsOf("news"), (slugs) =>
      db.orm.public.Post.where((row) => row.slug.in(slugs))
        .select("slug", "title", "subtitle", "excerpt", "seoTitle", "seoDescription")
        .all()
        .toArray()
    ),
    read(slugsOf("events"), (slugs) =>
      db.orm.public.CoeEvent.where((row) => row.slug.in(slugs)).select("slug", "title", "subtitle", "summary").all().toArray()
    ),
    read(slugsOf("gallery"), (slugs) =>
      db.orm.public.GalleryAlbum.where((row) => row.slug.in(slugs)).select("slug", "title", "description").all().toArray()
    )
  ]);
  const out = new Map<string, readonly Locale[]>();
  const add = async <T extends { slug: string }>(prefix: string, rows: readonly T[], fields: readonly (keyof T)[]) => {
    const locales = await translatedLocales(PREFIXED_LOCALES, rows, fields);
    rows.forEach((row, index) => out.set(prefix ? `/${prefix}/${row.slug}` : `/${row.slug}`, locales[index] ?? []));
  };
  await Promise.all([
    add("research", areas, RECORD_FIELDS.researchArea),
    add("projects", projects, RECORD_FIELDS.project),
    add("people", people, RECORD_FIELDS.person),
    add("craft-explorer", crafts, RECORD_FIELDS.craft),
    add("news", posts, POST_PAGE_FIELDS),
    add("events", events, RECORD_FIELDS.event),
    add("gallery", albums, RECORD_FIELDS.galleryAlbum),
    ...pageSlugs.map(async (slug) => {
      const page = await getPublishedPage(slug);
      if (page) out.set(`/${slug}`, await studioPageLocales(PREFIXED_LOCALES, page, page.sections, await resolveSectionData(page.sections)));
    })
  ]);
  return out;
}
