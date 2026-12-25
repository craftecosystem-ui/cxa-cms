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
 *     not listed; a studio page's main content is its title fields and every block, so a translated
 *     title over English blocks is still an English page.
 *
 * The expected translation status of each record is read from `content_translations` here, with the
 * same keys the site uses (`sourceKey`), not taken from the site. `--prepare` adds a published record
 * of each type the database has none of (CI's seed has none), and writes the only translations CI's
 * seeded database has: one project in Hindi and Urdu, a privacy page whole in Hindi and with only its
 * title in Urdu, and a studio page outside `TRANSLATED_PAGES`. It runs before the build so the sitemap
 * and the prerendered pages include them, and the check removes all of it when it is done.
 *
 * ⚠ It publishes records and deletes rows, so both modes refuse to run anywhere but CI's throwaway
 * database (`scripts/throwaway-database.ts`), before anything opens a connection.
 */
import { createScriptDatabase } from "./db";
import "./throwaway-database";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { or } from "@prisma/orm-postgres/orm-client";

import { liveStatusWhere } from "../lib/content";
import { livePublishable } from "../lib/content-live";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { docText, isRichDoc, needsTranslation, sourceKey, type RichDoc, type SourceRef } from "../lib/i18n/content";
import { DEFAULT_LOCALE, LOCALES, localeTag, type Locale } from "../lib/i18n/locales";
import { englishFallback, messagesFor, type MessageKey } from "../lib/i18n/messages";
import { sectionStrings } from "../lib/i18n/sections";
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
const RECORD_SLUG = "language-check-record";
const TRANSLATED_PAGE = "privacy";
const BODY_TEXT = "The language check reads this paragraph on each of its pages.";

type Kind = "interface" | "record" | "private";

interface Probe {
  type: string;
  kind: Kind;
  path: string;
  keys: MessageKey[];
  fields?: readonly (string | null | undefined)[];
  blocks?: readonly SourceRef[];
  body?: boolean;
  shown?: string | null;
  inEnglish?: boolean;
  englishName?: string | null;
}

interface Expectation {
  translatedIn: Set<Locale>;
  recordIn: Set<Locale>;
  blocksIn: Set<Locale>;
  shownIn: Map<Locale, string>;
}

const NONE: Expectation = { translatedIn: new Set(), recordIn: new Set(), blocksIn: new Set(), shownIn: new Map() };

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

function markDoc(node: unknown, mark: string): unknown {
  if (!node || typeof node !== "object") return node;
  const own = node as { text?: unknown; content?: unknown };
  return {
    ...own,
    ...(typeof own.text === "string" ? { text: `${mark} ${own.text}` } : {}),
    ...(Array.isArray(own.content) ? { content: own.content.map((child) => markDoc(child, mark)) } : {})
  };
}

async function addBlockTranslations(locale: Locale, pageId: string): Promise<number> {
  const mark = MARKS[locale];
  if (!mark) throw new Error(`no fixture mark for ${locale}`);
  let added = 0;
  for (const ref of await blockSources(pageId)) {
    if (ref.kind === "TEXT") {
      added += await addTranslations(locale, [String(ref.value)]);
      continue;
    }
    const key = sourceKey("DOC", ref.value);
    const present = await orm.ContentTranslation.where({ locale, sourceHash: key.hash }).select("id").first();
    if (present) continue;
    const doc = markDoc(ref.value, mark) as JsonValue;
    await orm.ContentTranslation.create({ locale, kind: "DOC", sourceHash: key.hash, source: key.source, text: `${mark} ${docText(ref.value).trim()}`, doc });
    added += 1;
  }
  return added;
}

async function blockSources(pageId: string): Promise<SourceRef[]> {
  const sections = await orm.PageSection.where({ pageId, isVisible: true }).select("type", "data").all().toArray();
  const out: SourceRef[] = [];
  for (const section of sections) {
    const parsed = parseSectionData(section.type, section.data);
    if (!parsed.ok) continue;
    for (const entry of sectionStrings(section.type, parsed.data)) {
      const text = entry.kind === "TEXT" ? String(entry.value) : isRichDoc(entry.value) ? docText(entry.value) : "";
      if (needsTranslation(text)) out.push({ kind: entry.kind, value: entry.value as string | RichDoc });
    }
  }
  return out;
}

async function ensurePage(slug: string, title: string): Promise<{ id: string; title: string; seoDescription: string | null }> {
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
  return { id: page.id, title: page.title, seoDescription: page.seoDescription };
}

async function ensureRecords(): Promise<string[]> {
  const now = new Date();
  const live = { status: "PUBLISHED" as const, publishedAt: now };
  const slug = RECORD_SLUG;
  const named = (what: string) => `${FIXTURE_TITLE}: ${what}`;
  const made: string[] = [];
  const need = async (what: string, present: Promise<unknown>, create: () => Promise<unknown>) => {
    if (await present) return;
    await create();
    made.push(what);
  };
  await need("project", fixtureProject(), () =>
    orm.Project.create({ slug, title: named("project"), tagline: "A project the language check reads.", summary: "Its summary, in Hindi and Urdu for the check.", ...live })
  );
  await need("research area", orm.ResearchArea.where(liveStatusWhere()).select("id").first(), () =>
    orm.ResearchArea.create({ slug, title: named("research area"), summary: "A research area the language check reads.", ...live })
  );
  await need("person", orm.Person.where(listablePersonWhere()).where((row) => row.designation.isNotNull()).select("id").first(), () =>
    orm.Person.create({ slug, name: named("person"), kind: "FACULTY", designation: "Language check fellow", ...live })
  );
  await need("craft", orm.Craft.where(liveStatusWhere()).select("id").first(), () =>
    orm.Craft.create({ slug, name: named("craft"), summary: "A craft the language check reads.", ...live })
  );
  await need("category", orm.Category.select("id").first(), () => orm.Category.create({ slug, name: named("category") }));
  await need("tag", orm.Tag.select("id").first(), () => orm.Tag.create({ slug, name: named("tag") }));
  await need("article", orm.Post.where(livePublishable(now)).where({ seoNoIndex: false }).select("id").first(), () =>
    orm.Post.create({ slug, title: named("article"), excerpt: "An article the language check reads.", ...live })
  );
  await need("event", orm.CoeEvent.where(liveStatusWhere()).select("id").first(), () =>
    orm.CoeEvent.create({ slug, title: named("event"), startsAt: new Date(now.getTime() + 7 * 86_400_000), ...live })
  );
  await need("album", orm.GalleryAlbum.where(liveStatusWhere()).select("id").first(), () =>
    orm.GalleryAlbum.create({ slug, title: named("album"), ...live })
  );
  await need("publication", orm.Publication.where(liveStatusWhere()).select("id").first(), () =>
    orm.Publication.create({ slug, kind: "JOURNAL_ARTICLE", title: named("publication"), authorLine: "Languages Check", year: now.getFullYear(), ...live })
  );
  return made;
}

async function removeRecords(): Promise<void> {
  const where = { slug: RECORD_SLUG };
  await orm.Post.where(where).deleteAndCount();
  await Promise.all([
    orm.Project.where(where).deleteAndCount(),
    orm.ResearchArea.where(where).deleteAndCount(),
    orm.Person.where(where).deleteAndCount(),
    orm.Craft.where(where).deleteAndCount(),
    orm.CoeEvent.where(where).deleteAndCount(),
    orm.GalleryAlbum.where(where).deleteAndCount(),
    orm.Publication.where(where).deleteAndCount()
  ]);
  await Promise.all([orm.Category.where(where).deleteAndCount(), orm.Tag.where(where).deleteAndCount()]);
}

async function prepare(): Promise<void> {
  const made = await ensureRecords();
  const project = await fixtureProject();
  if (!project) throw new Error("no live project with a tagline and a summary to translate");
  const projectFields = [project.title, project.tagline, project.summary];
  const hi = await addTranslations("hi", projectFields);
  const ur = await addTranslations("ur", projectFields);
  const privacy = await ensurePage(TRANSLATED_PAGE, `${FIXTURE_TITLE}: privacy`);
  const titleFields = [privacy.title, privacy.seoDescription];
  const whole = (await addTranslations("hi", titleFields)) + (await addBlockTranslations("hi", privacy.id));
  const titleOnly = await addTranslations("ur", titleFields);
  await ensurePage(ENGLISH_PAGE, `${FIXTURE_TITLE}: English page`);
  console.log(
    `Prepared: ${made.length > 0 ? `a published ${made.join(", ")}; ` : ""}project /projects/${project.slug} in Hindi (${hi} rows) and Urdu (${ur} rows); /${TRANSLATED_PAGE} ` +
      `whole in Hindi (${whole} rows) and its title alone in Urdu (${titleOnly} rows); /${ENGLISH_PAGE} outside the translated pages.`
  );
}

async function cleanup(): Promise<void> {
  await removeRecords();
  const marks = Object.values(MARKS);
  await orm.ContentTranslation.where((row) => or(...marks.map((mark) => row.text.like(startsWith(mark))))).deleteAndCount();
  const pages = await orm.Page.where((row) => row.title.like(startsWith(FIXTURE_TITLE))).select("id").all().toArray();
  for (const page of pages) {
    await orm.PageSection.where({ pageId: page.id }).deleteAndCount();
    await orm.Page.where({ id: page.id }).deleteFirst();
  }
}

async function expectationFor(
  fields: readonly (string | null | undefined)[],
  shown: string | null | undefined,
  blocks: readonly SourceRef[] = []
): Promise<Expectation> {
  const wanted = fields.filter((value): value is string => typeof value === "string" && !!value.trim() && needsTranslation(value));
  const recordHashes = [...new Set(wanted.map((value) => sourceKey("TEXT", value).hash))];
  const blockHashes = [...new Set(blocks.map((ref) => sourceKey(ref.kind, ref.value).hash))];
  const hashes = [...new Set([...recordHashes, ...blockHashes])];
  const rows =
    hashes.length > 0
      ? await orm.ContentTranslation.where((row) => row.sourceHash.in(hashes)).select("locale", "sourceHash", "text", "doc").all().toArray()
      : [];
  const expected: Expectation = { translatedIn: new Set(), recordIn: new Set(), blocksIn: new Set(), shownIn: new Map() };
  const shownHash = shown ? sourceKey("TEXT", shown).hash : null;
  for (const locale of CHECKED) {
    if (locale === DEFAULT_LOCALE) continue;
    const mine = rows.filter((row) => row.locale === locale && (row.text || row.doc));
    const has = (list: readonly string[]) => list.every((hash) => mine.some((row) => row.sourceHash === hash));
    const record = recordHashes.length > 0 && has(recordHashes);
    const blocksWhole = has(blockHashes);
    if (blocksWhole) expected.blocksIn.add(locale);
    if (!record) continue;
    expected.recordIn.add(locale);
    if (blocksWhole) expected.translatedIn.add(locale);
    const text = mine.find((row) => row.sourceHash === shownHash)?.text;
    if (text) expected.shownIn.set(locale, text);
  }
  return expected;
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
    orm.Page.where({ slug: TRANSLATED_PAGE, deletedAt: null }).select("id", "title", "seoTitle", "seoDescription").first(),
    orm.Page.where({ slug: ENGLISH_PAGE, deletedAt: null }).select("title").first(),
    orm.Category.select("slug", "name").orderBy((row) => row.slug.asc()).first(),
    orm.Tag.select("slug", "name").orderBy((row) => row.slug.asc()).first()
  ]);
  const missing = Object.entries({ project, area, person, craft, post, event, album, publication, privacy, english, category, tag })
    .filter(([, row]) => !row)
    .map(([name]) => name);
  if (missing.length > 0) throw new Error(`no record to check for: ${missing.join(", ")} (was --prepare run before the build?)`);

  const group = person ? PERSON_GROUP_SLUGS[person.kind] : "faculty";
  const privacyBlocks = privacy ? await blockSources(privacy.id) : [];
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
      blocks: privacyBlocks,
      body: privacy?.title.startsWith(FIXTURE_TITLE) ?? false,
      shown: privacy?.title
    },
    { type: "studio page, English", kind: "record", path: `/${ENGLISH_PAGE}`, keys: [], inEnglish: true, body: true },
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
    const expected = probe.kind === "record" && !probe.inEnglish ? await expectationFor(probe.fields ?? [], probe.shown, probe.blocks) : NONE;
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
      const recordTranslated = expected.recordIn.has(locale);
      if (probe.kind === "record" && probe.shown) {
        const text = recordTranslated ? (expected.shownIn.get(locale) ?? probe.shown) : probe.shown;
        const lang = textLang(doc, text);
        const want = locale === DEFAULT_LOCALE || !recordTranslated ? "en" : locale;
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
      if (probe.body) {
        const blockTranslated = locale !== DEFAULT_LOCALE && expected.blocksIn.has(locale);
        const mark = MARKS[locale];
        const text = blockTranslated && mark ? `${mark} ${BODY_TEXT}` : BODY_TEXT;
        const want = blockTranslated ? locale : "en";
        const lang = textLang(doc, text);
        if (lang === null) fail(`its block text "${text.slice(0, 40)}" is not in <main>`);
        else if (lang !== want) fail(`its block is under lang="${lang}", expected ${want}`);
        notes.push(`body ${lang ?? "missing"}`);
      } else if (probe.blocks) {
        notes.push("body (studio copy)");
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
