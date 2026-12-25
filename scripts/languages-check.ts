/**
 * The language pages against the rule in docs/ARCHITECTURE.md §8.2, read from the built site.
 *
 *   npx tsx scripts/languages-check.ts --prepare               # before the build: fixture translations
 *   npx tsx scripts/languages-check.ts http://127.0.0.1:3000   # after the start: the check, then cleanup
 *
 * For one page of each route type, in Hindi, Bengali, Urdu, Santali and English, it fetches the page
 * and the sitemap and checks that
 *   • the page's interface words are the language's, or English under `lang="en"` while still pending;
 *   • a record's text without a translation sits under `lang="en"`, and a translated one under the
 *     page's language;
 *   • a page whose main content is in the language is its own canonical and is in the sitemap, with
 *     the hreflang alternates on interface pages, and every other one names the English page and is
 *     not listed.
 *
 * The expected translation status of each record is read from `content_translations` here, with the
 * same keys the site uses (`sourceKey`), not taken from the site. `--prepare` writes the only
 * translations CI's seeded database has: one project in Hindi and Urdu and a privacy page whose title
 * is in Hindi, plus a studio page outside `TRANSLATED_PAGES`. It runs before the build so the sitemap
 * and the prerendered pages include them, and the check removes them when it is done.
 */
import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { or } from "@prisma/orm-postgres/orm-client";

import { liveStatusWhere } from "../lib/content";
import { livePublishable } from "../lib/content-live";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { needsTranslation, sourceKey } from "../lib/i18n/content";
import { DEFAULT_LOCALE, LOCALES, localeTag, type Locale } from "../lib/i18n/locales";
import { englishFallback, messagesFor, type MessageKey } from "../lib/i18n/messages";
import { PERSON_GROUP_SLUGS } from "../lib/people/groups";
import { listablePersonWhere } from "../lib/people/roster";
import { defaultSectionData, parseSectionData } from "../lib/sections/schema";
import { startsWith } from "../lib/sql";

const { db, close } = createScriptDatabase();
const orm = db.orm.public;

const PREPARE = process.argv.includes("--prepare");
const base = (process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? "http://127.0.0.1:3000").replace(/\/$/, "");

const CHECKED: readonly Locale[] = ["hi", "bn", "ur", "sat", "en"];
const MARKS: Partial<Record<Locale, string>> = { hi: "भाषा-जाँच:", ur: "زبان-جانچ:" };
const FIXTURE_TITLE = "Languages check";
const ENGLISH_PAGE = "language-check-english";
const TRANSLATED_PAGE = "privacy";
const BODY_TEXT = "This paragraph is English in every language, because no block on this page is translated.";

type Kind = "interface" | "record" | "private";

interface Probe {
  type: string;
  kind: Kind;
  path: string;
  keys: MessageKey[];
  fields?: readonly (string | null | undefined)[];
  shown?: string | null;
  inEnglish?: boolean;
  englishName?: string | null;
}

interface Expectation {
  translatedIn: Set<Locale>;
  shownIn: Map<Locale, string>;
}

const failures: string[] = [];

async function main(): Promise<void> {
  if (PREPARE) {
    await prepare();
    return;
  }
  try {
    await check();
  } finally {
    await cleanup();
  }
  if (failures.length > 0) {
    console.error(`\n${failures.length} failure(s):`);
    for (const failure of failures) console.error(`  ✗ ${failure}`);
    process.exitCode = 1;
  } else {
    console.log("\nEvery language page follows the rule.");
  }
}

async function fixtureProject() {
  return orm.Project.where(liveStatusWhere())
    .where((row) => row.tagline.isNotNull())
    .where((row) => row.summary.isNotNull())
    .select("id", "slug", "title", "tagline", "summary")
    .orderBy((row) => row.slug.asc())
    .first();
}

async function addTranslations(locale: Locale, values: readonly (string | null | undefined)[]): Promise<number> {
  const mark = MARKS[locale];
  if (!mark) throw new Error(`no fixture mark for ${locale}`);
  let added = 0;
  for (const value of values) {
    if (typeof value !== "string" || !value.trim() || !needsTranslation(value)) continue;
    const key = sourceKey("TEXT", value);
    const present = await orm.ContentTranslation.where({ locale, sourceHash: key.hash }).select("id").first();
    if (present) continue;
    await orm.ContentTranslation.create({ locale, kind: "TEXT", sourceHash: key.hash, source: key.source, text: `${mark} ${value.trim()}` });
    added += 1;
  }
  return added;
}

async function ensurePage(slug: string, title: string): Promise<{ title: string; seoDescription: string | null }> {
  const existing = await orm.Page.where({ slug, deletedAt: null }).select("id", "title", "seoDescription").first();
  if (existing) return existing;
  const page = await orm.Page.create({
    slug,
    title,
    seoDescription: `${title}: a page the language check reads.`,
    status: "PUBLISHED",
    publishedAt: new Date()
  });
  const data = parseSectionData("RICH_TEXT", {
    ...(defaultSectionData("RICH_TEXT") as Record<string, unknown>),
    heading: "About this page",
    body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: BODY_TEXT }] }] }
  });
  if (!data.ok) throw new Error(`the fixture block is not valid: ${data.message}`);
  await orm.PageSection.create({ pageId: page.id, type: "RICH_TEXT", label: title, position: 0, data: data.data as JsonValue });
  return { title: page.title, seoDescription: page.seoDescription };
}

async function prepare(): Promise<void> {
  const project = await fixtureProject();
  if (!project) throw new Error("no live project with a tagline and a summary to translate");
  const projectFields = [project.title, project.tagline, project.summary];
  const hi = await addTranslations("hi", projectFields);
  const ur = await addTranslations("ur", projectFields);
  const privacy = await ensurePage(TRANSLATED_PAGE, `${FIXTURE_TITLE}: privacy`);
  const page = await addTranslations("hi", [privacy.title, privacy.seoDescription]);
  await ensurePage(ENGLISH_PAGE, `${FIXTURE_TITLE}: English page`);
  console.log(
    `Prepared: project /projects/${project.slug} in Hindi (${hi} rows) and Urdu (${ur} rows); /${TRANSLATED_PAGE} ` +
      `title in Hindi (${page} rows); /${ENGLISH_PAGE} outside the translated pages.`
  );
}

async function cleanup(): Promise<void> {
  const marks = Object.values(MARKS);
  await orm.ContentTranslation.where((row) => or(...marks.map((mark) => row.text.like(startsWith(mark))))).deleteAndCount();
  const pages = await orm.Page.where((row) => row.title.like(startsWith(FIXTURE_TITLE))).select("id").all().toArray();
  for (const page of pages) {
    await orm.PageSection.where({ pageId: page.id }).deleteAndCount();
    await orm.Page.where({ id: page.id }).deleteFirst();
  }
}

async function expectationFor(fields: readonly (string | null | undefined)[], shown: string | null | undefined): Promise<Expectation> {
  const wanted = fields.filter((value): value is string => typeof value === "string" && !!value.trim() && needsTranslation(value));
  const hashes = [...new Set(wanted.map((value) => sourceKey("TEXT", value).hash))];
  const rows =
    hashes.length > 0
      ? await orm.ContentTranslation.where((row) => row.sourceHash.in(hashes)).select("locale", "sourceHash", "text").all().toArray()
      : [];
  const translatedIn = new Set<Locale>();
  const shownIn = new Map<Locale, string>();
  const shownHash = shown ? sourceKey("TEXT", shown).hash : null;
  for (const locale of CHECKED) {
    if (locale === DEFAULT_LOCALE) continue;
    const mine = rows.filter((row) => row.locale === locale && row.text);
    if (hashes.length > 0 && hashes.every((hash) => mine.some((row) => row.sourceHash === hash))) {
      translatedIn.add(locale);
      const text = mine.find((row) => row.sourceHash === shownHash)?.text;
      if (text) shownIn.set(locale, text);
    }
  }
  return { translatedIn, shownIn };
}

async function probes(): Promise<Probe[]> {
  const live = livePublishable();
  const [project, area, person, craft, post, event, album, publication, privacy, english, category, tag] = await Promise.all([
    fixtureProject(),
    orm.ResearchArea.where(liveStatusWhere()).select("slug", "title", "summary").orderBy((row) => row.slug.asc()).first(),
    orm.Person.where(listablePersonWhere())
      .where((row) => row.designation.isNotNull())
      .select("slug", "kind", "designation", "department")
      .orderBy((row) => row.slug.asc())
      .first(),
    orm.Craft.where(liveStatusWhere()).select("slug", "name", "summary").orderBy((row) => row.slug.asc()).first(),
    orm.Post.where(live).where({ seoNoIndex: false }).select("slug", "title").orderBy((row) => row.slug.asc()).first(),
    orm.CoeEvent.where(liveStatusWhere()).select("slug", "title").orderBy((row) => row.slug.asc()).first(),
    orm.GalleryAlbum.where(liveStatusWhere()).select("slug", "title").orderBy((row) => row.slug.asc()).first(),
    orm.Publication.where(liveStatusWhere()).select("slug", "title").orderBy((row) => row.slug.asc()).first(),
    orm.Page.where({ slug: TRANSLATED_PAGE, deletedAt: null }).select("title", "seoTitle", "seoDescription").first(),
    orm.Page.where({ slug: ENGLISH_PAGE, deletedAt: null }).select("title").first(),
    orm.Category.select("slug", "name").orderBy((row) => row.slug.asc()).first(),
    orm.Tag.select("slug", "name").orderBy((row) => row.slug.asc()).first()
  ]);
  const missing = Object.entries({ project, area, person, craft, post, event, album, publication, privacy, english, category, tag })
    .filter(([, row]) => !row)
    .map(([name]) => name);
  if (missing.length > 0) throw new Error(`no record to check for: ${missing.join(", ")} (was --prepare run before the build?)`);

  const group = person ? PERSON_GROUP_SLUGS[person.kind] : "faculty";
  return [
    { type: "key page", kind: "interface", path: "/research", keys: ["research.title"] },
    { type: "list", kind: "interface", path: "/projects", keys: ["projects.deck"] },
    { type: "list", kind: "interface", path: "/publications", keys: ["publications.deck"] },
    { type: "list", kind: "interface", path: "/news", keys: ["news.deck"] },
    { type: "list", kind: "interface", path: "/events", keys: ["events.deck"] },
    { type: "list", kind: "interface", path: "/gallery", keys: ["gallery.deck"] },
    { type: "news category", kind: "interface", path: `/news/category/${category?.slug}`, keys: ["news.crumb"], englishName: category?.name },
    { type: "news tag", kind: "interface", path: `/news/tag/${tag?.slug}`, keys: ["news.crumb"], englishName: tag?.name },
    { type: "person group", kind: "interface", path: `/people/group/${group}`, keys: ["people.eyebrow"] },
    { type: "search", kind: "interface", path: "/search", keys: ["search.deck"] },
    { type: "a-z", kind: "interface", path: "/a-z", keys: ["az.title"] },
    { type: "accessibility", kind: "interface", path: "/accessibility", keys: ["accessibility.deck"] },
    { type: "credits", kind: "interface", path: "/credits", keys: ["credits.deck"] },
    {
      type: "project",
      kind: "record",
      path: `/projects/${project?.slug}`,
      keys: ["projects.crumb"],
      fields: [project?.title, project?.tagline, project?.summary],
      shown: project?.title
    },
    {
      type: "research area",
      kind: "record",
      path: `/research/${area?.slug}`,
      keys: ["research.crumb"],
      fields: [area?.title, area?.summary],
      shown: area?.title
    },
    {
      type: "person",
      kind: "record",
      path: `/people/${person?.slug}`,
      keys: ["people.title"],
      fields: [person?.designation, person?.department],
      shown: person?.designation
    },
    {
      type: "craft",
      kind: "record",
      path: `/craft-explorer/${craft?.slug}`,
      keys: ["craftExplorer.hero.breadcrumb"],
      fields: [craft?.name, craft?.summary],
      shown: craft?.name
    },
    { type: "article", kind: "record", path: `/news/${post?.slug}`, keys: ["news.crumb"], inEnglish: true, shown: post?.title },
    { type: "event", kind: "record", path: `/events/${event?.slug}`, keys: ["events.crumb"], inEnglish: true, shown: event?.title },
    { type: "album", kind: "record", path: `/gallery/${album?.slug}`, keys: ["gallery.crumb"], inEnglish: true, shown: album?.title },
    {
      type: "publication",
      kind: "record",
      path: `/publications/${publication?.slug}`,
      keys: ["publications.crumb"],
      inEnglish: true,
      shown: publication?.title
    },
    {
      type: "studio page, translated",
      kind: "record",
      path: `/${TRANSLATED_PAGE}`,
      keys: [],
      fields: [privacy?.title, privacy?.seoTitle, privacy?.seoDescription],
      shown: privacy?.title
    },
    { type: "studio page, English", kind: "record", path: `/${ENGLISH_PAGE}`, keys: [], inEnglish: true },
    { type: "private", kind: "private", path: "/newsletter/unsubscribe", keys: ["newsletterMail.unsubscribePage.breadcrumb"] }
  ];
}

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;

function stripped(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
}

function langAt(doc: string, at: number): string {
  const stack: { tag: string; lang: string | null }[] = [];
  TAG.lastIndex = 0;
  for (let match = TAG.exec(doc); match && match.index < at; match = TAG.exec(doc)) {
    const [, closing, rawTag = "", attrs = ""] = match;
    const tag = rawTag.toLowerCase();
    if (closing) {
      const index = stack.map((entry) => entry.tag).lastIndexOf(tag);
      if (index >= 0) stack.length = index;
      continue;
    }
    if (VOID.has(tag) || attrs.trimEnd().endsWith("/")) continue;
    stack.push({ tag, lang: /\slang="([^"]*)"/.exec(attrs)?.[1] ?? null });
  }
  for (let index = stack.length - 1; index >= 0; index -= 1) {
    const lang = stack[index]?.lang;
    if (lang !== null && lang !== undefined) return lang;
  }
  return "";
}

function escapeText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}

function primary(tag: string): string {
  return tag.split("-")[0]?.toLowerCase() ?? "";
}

function valueAt(locale: Locale, key: MessageKey): string {
  let node: unknown = messagesFor(locale);
  for (const part of key.split(".")) node = node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined;
  if (typeof node !== "string") throw new Error(`${key} is not a string in the catalogue`);
  return node;
}

function textLang(doc: string, text: string): string | null {
  const start = doc.search(/<main[\s>]/i);
  const end = doc.lastIndexOf("</main>");
  if (start < 0 || end < 0) return null;
  const at = doc.indexOf(`>${escapeText(text.trim())}<`, start);
  return at >= 0 && at < end ? primary(langAt(doc, at + 1)) : null;
}

function sitemapEntries(xml: string): Map<string, Set<string>> {
  const entries = new Map<string, Set<string>>();
  for (const block of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const body = block[1] ?? "";
    const loc = /<loc>([^<]+)<\/loc>/.exec(body)?.[1];
    if (!loc) continue;
    const tags = [...body.matchAll(/hreflang="([^"]+)"/g)].map((match) => match[1] ?? "");
    entries.set(new URL(loc, base).pathname, new Set(tags));
  }
  return entries;
}

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  return a.size === b.size && [...a].every((value) => b.has(value));
}

function head(html: string) {
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((match) => match[0]);
  const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`, "i").exec(tag)?.[1];
  const canonical = links.find((tag) => attr(tag, "rel") === "canonical");
  const alternates = links.filter((tag) => attr(tag, "rel") === "alternate" && attr(tag, "hreflang") !== undefined);
  const robots = /<meta\b[^>]*name="robots"[^>]*>/i.exec(html)?.[0] ?? "";
  return {
    canonical: canonical ? new URL(attr(canonical, "href") ?? "", base).pathname : null,
    alternates: alternates.length,
    noIndex: /content="[^"]*noindex/i.test(robots),
    htmlLang: primary(/<html\b[^>]*\slang="([^"]*)"/i.exec(html)?.[1] ?? "")
  };
}

function localized(path: string, locale: Locale): string {
  return locale === DEFAULT_LOCALE ? path : `/${locale}${path}`;
}

async function fetchText(path: string): Promise<{ status: number; body: string }> {
  const response = await fetch(`${base}${path}`, { redirect: "manual", signal: AbortSignal.timeout(90_000) });
  return { status: response.status, body: await response.text() };
}

async function check(): Promise<void> {
  const list = await probes();
  const sitemap = await fetchText("/sitemap.xml");
  if (sitemap.status !== 200) failures.push(`/sitemap.xml answered ${sitemap.status}`);
  const entries = sitemapEntries(sitemap.body);
  const listed = new Set(entries.keys());

  for (const probe of list) {
    const expected =
      probe.kind === "record" && !probe.inEnglish ? await expectationFor(probe.fields ?? [], probe.shown) : { translatedIn: new Set<Locale>(), shownIn: new Map<Locale, string>() };
    const englishListed = listed.has(probe.path);
    const wantTags = new Set<string>(
      probe.kind === "interface"
        ? [...LOCALES.map((code) => localeTag(code)), "x-default"]
        : expected.translatedIn.size > 0
          ? [localeTag(DEFAULT_LOCALE), ...[...expected.translatedIn].map((code) => localeTag(code)), "x-default"]
          : []
    );
    for (const locale of CHECKED) {
      const path = localized(probe.path, locale);
      const fail = (detail: string) => failures.push(`${probe.type} ${path}: ${detail}`);
      const response = await fetchText(path);
      if (response.status !== 200) {
        fail(`answered ${response.status}`);
        console.log(`${probe.type.padEnd(24)} ${locale.padEnd(4)} ✗ status ${response.status}`);
        continue;
      }
      const meta = head(response.body);
      const doc = stripped(response.body);
      const notes: string[] = [];

      if (meta.htmlLang !== locale) fail(`<html lang> is "${meta.htmlLang}", not ${locale}`);

      let found = 0;
      for (const key of probe.keys) {
        const text = valueAt(locale, key);
        const lang = textLang(doc, text);
        if (lang === null) continue;
        found += 1;
        const want = locale === DEFAULT_LOCALE || englishFallback(locale, key) ? "en" : locale;
        if (lang !== want) fail(`"${key}" is under lang="${lang}", expected ${want}`);
      }
      if (probe.keys.length > 0) {
        if (found === 0) fail(`none of ${probe.keys.join(", ")} is on the page in ${locale}`);
        notes.push(`ui ${found}/${probe.keys.length}`);
      }

      const translated = expected.translatedIn.has(locale);
      if (probe.kind === "record" && probe.shown) {
        const text = translated ? (expected.shownIn.get(locale) ?? probe.shown) : probe.shown;
        const lang = textLang(doc, text);
        const want = locale === DEFAULT_LOCALE || !translated ? "en" : locale;
        if (lang === null) fail(`its record text "${text.slice(0, 40)}" is not in <main>`);
        else if (lang !== want) fail(`its record text is under lang="${lang}", expected ${want}`);
        notes.push(`record ${lang ?? "missing"}`);
      }
      if (probe.englishName) {
        const lang = textLang(doc, probe.englishName);
        if (lang !== null && lang !== "en") fail(`its record name "${probe.englishName}" is under lang="${lang}", expected en`);
        notes.push(`name ${lang ?? "missing"}`);
        if (lang === null) fail(`its record name "${probe.englishName}" is not in <main>`);
      }
      if (probe.path === `/${ENGLISH_PAGE}` || probe.path === `/${TRANSLATED_PAGE}`) {
        const lang = textLang(doc, BODY_TEXT);
        if (probe.path === `/${TRANSLATED_PAGE}` && lang === null) notes.push("body (studio copy)");
        else {
          if (lang !== "en") fail(`its English block is under lang="${lang}", expected en`);
          notes.push(`body ${lang}`);
        }
      }

      const ownPage = !meta.noIndex && probe.kind !== "private" && (probe.kind === "interface" || locale === DEFAULT_LOCALE || translated);
      const wantCanonical = ownPage ? path : probe.path;
      if (meta.canonical !== wantCanonical) fail(`canonical is ${meta.canonical}, expected ${wantCanonical}`);
      const wantAlternates = probe.kind === "interface" && !meta.noIndex ? LOCALES.length + 1 : 0;
      if (meta.alternates !== wantAlternates) fail(`${meta.alternates} hreflang alternates, expected ${wantAlternates}`);
      const inSitemap = listed.has(path);
      const wantListed =
        locale === DEFAULT_LOCALE ? englishListed : englishListed && (probe.kind === "interface" || translated) && !meta.noIndex;
      if (inSitemap !== wantListed) fail(inSitemap ? "is in the sitemap and should not be" : "is missing from the sitemap");
      if (probe.kind === "record" && locale === DEFAULT_LOCALE && !englishListed) fail("the English page is missing from the sitemap");
      const tags = entries.get(path);
      if (tags && !sameSet(tags, wantTags)) {
        fail(`its sitemap alternates are [${[...tags].sort().join(" ")}], expected [${[...wantTags].sort().join(" ")}]`);
      }

      notes.push(`canonical ${meta.canonical}`, `${meta.alternates} alternates`, `sitemap ${inSitemap ? "yes" : "no"}`);
      if (meta.noIndex) notes.push("noindex");
      const ok = !failures.some((line) => line.startsWith(`${probe.type} ${path}:`));
      console.log(`${probe.type.padEnd(24)} ${locale.padEnd(4)} ${ok ? "✓" : "✗"} ${notes.join(" · ")}`);
    }
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    process.exitCode = 1;
  })
  .finally(async () => {
    await close();
    await closeAppDatabase();
  });
