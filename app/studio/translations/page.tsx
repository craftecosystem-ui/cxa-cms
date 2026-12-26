import type { Metadata } from "next";

import { or } from "@prisma/orm-postgres/orm-client";

import { db } from "@/lib/db";
import { requireStudioCapability } from "@/lib/auth/current-user";
import { canManageStructure } from "@/lib/permissions";
import { liveStatusWhere } from "@/lib/content";
import { livePublishable } from "@/lib/content-live";
import { pagePath } from "@/lib/pages";
import { docText, isRichDoc, needsTranslation, sourceKey, type SourceKind } from "@/lib/i18n/content";
import { descriptionSources, readDescription } from "@/lib/i18n/descriptions";
import { PREFIXED_LOCALES, TRANSLATED_PAGES } from "@/lib/i18n/locales";
import { sectionStrings } from "@/lib/i18n/sections";
import { parseSectionData } from "@/lib/sections/schema";
import { sectionLabel } from "@/lib/sections/registry";
import { getSettings } from "@/lib/settings/service";
import { ARTICLE_ORDER } from "@/components/site/ArticleMeta";
import { HelpText } from "@/components/studio/HelpText";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import {
  TranslationsEditor,
  type SavedTranslations,
  type TranslationEntry,
  type TranslationGroup,
  type TranslationRow
} from "./TranslationsEditor";

/**
 * The Translations screen: every piece of the site's English that the pages in the other served
 * languages (`PREFIXED_LOCALES`) can show, beside its translation in each language.
 *
 * It lists what the public renderer would look up — the menu labels, the announcements, the footer
 * and tagline from the settings, the blocks of the translated pages (`TRANSLATED_PAGES`), people's
 * role titles, research areas, crafts and craft regions — keyed exactly as the renderer keys them (`sourceKey`), so a row
 * marked translated here is translated on the site. A block on any other page is shown in English in
 * every other language, which is why only the translated pages are listed.
 *
 * Server-rendered from the database; edits go one row at a time to `PUT /api/studio/translations`.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Translations"
};

const ROUTE_TITLES: Record<string, string> = {
  "/": "Home page",
  "/about": "About",
  "/research": "Research",
  "/people": "People",
  "/contact": "Contact",
  "/craft-explorer": "Craft Explorer",
  "/newsletter": "Newsletter",
  "/privacy": "Privacy"
};

function entryFor(kind: SourceKind, value: unknown): TranslationEntry | null {
  if (kind === "TEXT") {
    if (typeof value !== "string" || !needsTranslation(value)) return null;
    const key = sourceKey("TEXT", value);
    return { kind, hash: key.hash, english: value.trim(), preview: value.trim() };
  }
  if (!isRichDoc(value) || !needsTranslation(docText(value))) return null;
  return { kind, hash: sourceKey("DOC", value).hash, english: value, preview: docText(value).replace(/\s+/g, " ").trim() };
}

function words(segment: string | number): string {
  if (typeof segment === "number") return String(segment + 1);
  const spaced = segment.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** `["items", 0, "title"]` → "Items 1 › Title". */
function fieldLabel(path: readonly (string | number)[]): string {
  return path.map(words).join(" › ");
}

class RowCollector {
  readonly rows: TranslationRow[] = [];
  private readonly seen = new Set<string>();

  constructor(private readonly prefix: string, private readonly dedupe: boolean) {}

  add(label: string, kind: SourceKind, value: unknown): void {
    const entry = entryFor(kind, value);
    if (!entry) return;
    if (this.dedupe) {
      if (this.seen.has(entry.hash)) return;
      this.seen.add(entry.hash);
    }
    this.rows.push({ key: `${this.prefix}-${this.rows.length}`, label, entry });
  }

  /** A record's description as its page looks it up: the text, and an area's At a glance lines. */
  addDescription(name: string, value: unknown, card = false): void {
    for (const ref of descriptionSources(readDescription(value, card))) {
      this.add(`${name} · ${ref.kind === "DOC" ? "Description" : "At a glance"}`, ref.kind, ref.value);
    }
  }
}

export default async function StudioTranslationsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireStudioCapability(
    canManageStructure,
    "Translating the site needs editor access or higher. An administrator can raise yours."
  );

  const params = await searchParams;
  const focusBlock = typeof params.block === "string" ? params.block.trim().slice(0, 64) : "";

  const translatedSlugs = TRANSLATED_PAGES.map((path) => (path === "/" ? "" : path.slice(1)));

  const now = new Date();
  const [settings, navigation, announcements, pages, people, areas, projects, posts, events, crafts, albums, regions, focusRow] = await Promise.all([
    getSettings(),
    db.orm.public.NavigationItem.where({ isVisible: true })
      .orderBy([(item) => item.location.asc(), (item) => item.position.asc(), (item) => item.label.asc()])
      .select("label", "location")
      .all(),
    db.orm.public.Announcement.where({ deletedAt: null, isActive: true })
      .where((row) => or(row.endsAt.isNull(), row.endsAt.gt(now)))
      .orderBy([(row) => row.startsAt.asc(), (row) => row.createdAt.desc()])
      .select("message", "linkLabel")
      .all(),
    db.orm.public.Page.where(livePublishable(now))
      .where((page) => page.slug.in(translatedSlugs))
      .select("id", "slug", "title", "seoTitle", "seoDescription")
      .include("sections", (sections) =>
        sections
          .where({ isVisible: true })
          .orderBy((section) => section.position.asc())
          .select("id", "type", "position", "label", "data")
      )
      .all(),
    db.orm.public.Person.where({ ...liveStatusWhere(), isVisible: true })
      .orderBy([(person) => person.sortOrder.asc(), (person) => person.name.asc()])
      .select("name", "designation", "department", "bio", "bioRich", "researchInterests")
      .all(),
    db.orm.public.ResearchArea.where(liveStatusWhere())
      .orderBy([(area) => area.sortOrder.asc(), (area) => area.title.asc()])
      .select("title", "summary", "body", "coverId", "coverScreens")
      .include("cover", (cover) => cover.select("altText"))
      .all(),
    db.orm.public.Project.where(liveStatusWhere())
      .orderBy([(project) => project.sortOrder.asc(), (project) => project.title.asc()])
      .select("title", "tagline", "summary", "body", "coverId", "coverScreens")
      .include("cover", (cover) => cover.select("altText"))
      .include("media", (media) =>
        media
          .orderBy((item) => item.position.asc())
          .select("assetId", "caption", "assetScreens")
          .include("asset", (asset) => asset.select("caption", "altText"))
      )
      .all(),
    db.orm.public.Post.where(livePublishable(now))
      .orderBy(ARTICLE_ORDER)
      .select("title", "subtitle", "excerpt", "seoTitle", "seoDescription", "body", "mdx", "coverId", "coverScreens")
      .include("cover", (cover) => cover.select("caption", "altText"))
      .all(),
    db.orm.public.CoeEvent.where(liveStatusWhere())
      .orderBy((event) => event.startsAt.desc())
      .select("title", "subtitle", "summary", "body", "coverId", "coverScreens")
      .include("cover", (cover) => cover.select("altText"))
      .include("agenda", (agenda) =>
        agenda.orderBy([(item) => item.position.asc(), (item) => item.startsAt.asc()]).select("title", "detail")
      )
      .include("speakers", (speakers) => speakers.orderBy((entry) => entry.position.asc()).select("role"))
      .include("media", (media) =>
        media
          .orderBy((item) => item.position.asc())
          .select("assetId", "caption", "assetScreens")
          .include("asset", (asset) => asset.select("caption", "altText"))
      )
      .all(),
    db.orm.public.Craft.where(liveStatusWhere())
      .orderBy((craft) => craft.name.asc())
      .select("name", "summary", "originNote", "body", "materials", "techniques", "coverId", "coverScreens")
      .include("cover", (cover) => cover.select("altText"))
      .include("media", (media) =>
        media
          .orderBy((item) => item.position.asc())
          .select("assetId", "caption", "assetScreens")
          .include("asset", (asset) => asset.select("caption", "altText"))
      )
      .all(),
    db.orm.public.GalleryAlbum.where(liveStatusWhere())
      .orderBy([(album) => album.happenedOn.desc({ nulls: "last" }), (album) => album.title.asc()])
      .select("title", "description", "category", "location", "credit", "tags", "coverId", "coverScreens")
      .include("cover", (cover) => cover.select("altText"))
      .include("items", (items) =>
        items
          .orderBy((item) => item.position.asc())
          .select("assetId", "caption", "assetScreens")
          .include("asset", (asset) => asset.select("caption", "altText"))
      )
      .all(),
    db.orm.public.CraftRegion.orderBy((region) => region.name.asc()).select("name").all(),
    focusBlock
      ? db.orm.public.PageSection.where({ id: focusBlock })
          .select("id")
          .include("page", (page) => page.select("id", "title", "slug", "deletedAt"))
          .first()
      : Promise.resolve(null)
  ]);
  // A section's page is a required relation; Prisma 8 types every to-one include as nullable.
  const focus = focusRow?.page ? { id: focusRow.id, page: focusRow.page } : null;

  const groups: TranslationGroup[] = [];

  const nav = new RowCollector("nav", true);
  for (const item of navigation) nav.add(`Menu label · ${item.location}`, "TEXT", item.label);
  groups.push({
    id: "navigation",
    title: "Navigation",
    description: "The labels in the header, the footer menu and the strip above the header.",
    sections: [{ heading: null, anchor: null, rows: nav.rows }]
  });

  const site = new RowCollector("settings", true);
  site.add("Tagline", "TEXT", settings.branding.tagline);
  for (const column of settings.footer.columns) {
    site.add("Footer column heading", "TEXT", column.heading);
    for (const link of column.links) site.add(`Footer link · ${column.heading}`, "TEXT", link.label);
  }
  site.add("Footer legal note", "TEXT", settings.footer.legalNote);
  groups.push({
    id: "settings",
    title: "Site settings",
    description: "The tagline and the footer's own columns, as they are written in Settings.",
    sections: [{ heading: null, anchor: null, rows: site.rows }]
  });

  const notices = new RowCollector("announcements", true);
  for (const notice of announcements) {
    notices.add("Announcement", "TEXT", notice.message);
    notices.add("Announcement link", "TEXT", notice.linkLabel);
  }
  groups.push({
    id: "announcements",
    title: "Announcements",
    description: "The strip above the header, for announcements that are showing now or are scheduled to.",
    sections: [{ heading: null, anchor: null, rows: notices.rows }]
  });

  const byRoute = new Map(pages.map((page) => [pagePath(page.slug), page]));
  const anchored = new Set<string>();
  for (const route of TRANSLATED_PAGES) {
    const page = byRoute.get(route);
    if (!page) continue;

    const head = new RowCollector(`page-${page.id}`, false);
    head.add("Page title", "TEXT", page.title);
    head.add("Title for search engines", "TEXT", page.seoTitle);
    head.add("Description for search engines", "TEXT", page.seoDescription);

    const sections: TranslationGroup["sections"] = [{ heading: null, anchor: null, rows: head.rows }];
    for (const section of page.sections) {
      const parsed = parseSectionData(section.type, section.data);
      if (!parsed.ok) continue;
      const block = new RowCollector(`block-${section.id}`, false);
      for (const entry of sectionStrings(section.type, parsed.data)) {
        block.add(fieldLabel(entry.path), entry.kind, entry.value);
      }
      if (block.rows.length === 0) continue;
      const name = section.label?.trim() || sectionLabel(section.type);
      sections.push({ heading: `Block ${section.position + 1} · ${name}`, anchor: `block-${section.id}`, rows: block.rows });
      anchored.add(section.id);
    }

    groups.push({
      id: `page-${page.id}`,
      title: `${ROUTE_TITLES[route] ?? page.title} · ${route}`,
      description:
        "A block shows in a language only once every line in it is translated into that language; until then the whole block is shown in English.",
      sections
    });
  }

  const roles = new RowCollector("people", true);
  for (const person of people) {
    roles.add("Designation", "TEXT", person.designation);
    roles.add("Department", "TEXT", person.department);
  }
  groups.push({
    id: "people",
    title: "People · role titles",
    description:
      "Each designation and department once, however many people share it. Names are never translated. A profile card shows in a language once both of its lines are translated into it.",
    sections: [{ heading: null, anchor: null, rows: roles.rows }]
  });

  const profiles = new RowCollector("profiles", false);
  const interests = new RowCollector("interests", true);
  for (const person of people) {
    profiles.add(`${person.name} · Biography`, "TEXT", person.bio);
    profiles.addDescription(`${person.name} · Biography`, person.bioRich);
    for (const interest of person.researchInterests ?? []) interests.add("Research interest", "TEXT", interest);
  }
  groups.push({
    id: "profiles",
    title: "People · biographies and interests",
    description:
      "A profile's biography shows in a language once it is translated whole, and its research interests once every one of them is; until then each shows in English, marked as such. Each interest is listed once, however many people share it.",
    sections: [
      { heading: "Biographies", anchor: "profiles-biographies", rows: profiles.rows },
      { heading: "Research interests", anchor: "profiles-interests", rows: interests.rows }
    ]
  });

  const research = new RowCollector("research", false);
  for (const area of areas) {
    research.add(`${area.title} · Title`, "TEXT", area.title);
    research.add(`${area.title} · Summary`, "TEXT", area.summary);
    research.addDescription(area.title, area.body, true);
    research.add(`${area.title} · Cover description`, "TEXT", area.cover?.altText);
  }
  groups.push({
    id: "research",
    title: "Research areas",
    description:
      "An area's card shows in a language once its title and summary are both translated into it, and its page's description and At a glance card once every line of them is.",
    sections: [{ heading: null, anchor: null, rows: research.rows }]
  });

  const projectRows = new RowCollector("projects", false);
  for (const project of projects) {
    projectRows.add(`${project.title} · Title`, "TEXT", project.title);
    projectRows.add(`${project.title} · Tagline`, "TEXT", project.tagline);
    projectRows.add(`${project.title} · Summary`, "TEXT", project.summary);
    projectRows.addDescription(project.title, project.body);
    projectRows.add(`${project.title} · Cover description`, "TEXT", project.cover?.altText);
    for (const item of project.media) {
      projectRows.add(`${project.title} · Picture caption`, "TEXT", item.caption ?? item.asset?.caption);
      projectRows.add(`${project.title} · Picture description`, "TEXT", item.asset?.altText);
    }
  }
  groups.push({
    id: "projects",
    title: "Projects",
    description:
      "A project's card shows in a language once its title, tagline and summary are all translated into it; its page's description follows once the description is translated too.",
    sections: [{ heading: null, anchor: null, rows: projectRows.rows }]
  });

  const newsRows = new RowCollector("news", false);
  for (const post of posts) {
    newsRows.add(`${post.title} · Title`, "TEXT", post.title);
    newsRows.add(`${post.title} · Subtitle`, "TEXT", post.subtitle);
    newsRows.add(`${post.title} · Excerpt`, "TEXT", post.excerpt);
    newsRows.add(`${post.title} · Search title`, "TEXT", post.seoTitle);
    newsRows.add(`${post.title} · Search description`, "TEXT", post.seoDescription);
    if (!post.mdx?.trim()) newsRows.addDescription(post.title, post.body);
    newsRows.add(`${post.title} · Cover caption`, "TEXT", post.cover?.caption);
    newsRows.add(`${post.title} · Cover description`, "TEXT", post.cover?.altText);
  }
  groups.push({
    id: "news",
    title: "News",
    description:
      "An article's card shows in a language once its title, subtitle and excerpt are all translated into it, and its page's search and share wording once its search title and description are too. Its text follows once the text is translated. An article written in MDX stays in English.",
    sections: [{ heading: null, anchor: null, rows: newsRows.rows }]
  });

  const eventRows = new RowCollector("events", false);
  for (const event of events) {
    eventRows.add(`${event.title} · Title`, "TEXT", event.title);
    eventRows.add(`${event.title} · Subtitle`, "TEXT", event.subtitle);
    eventRows.add(`${event.title} · Summary`, "TEXT", event.summary);
    eventRows.addDescription(event.title, event.body);
    eventRows.add(`${event.title} · Cover description`, "TEXT", event.cover?.altText);
    event.agenda.forEach((item, index) => {
      eventRows.add(`${event.title} · Session ${index + 1}`, "TEXT", item.title);
      eventRows.add(`${event.title} · Session ${index + 1} detail`, "TEXT", item.detail);
    });
    for (const entry of event.speakers) eventRows.add(`${event.title} · Speaker role`, "TEXT", entry.role);
    for (const item of event.media) {
      eventRows.add(`${event.title} · Picture caption`, "TEXT", item.caption ?? item.asset?.caption);
      eventRows.add(`${event.title} · Picture description`, "TEXT", item.asset?.altText);
    }
  }
  groups.push({
    id: "events",
    title: "Events",
    description:
      "An event's card shows in a language once its title, subtitle and summary are all translated into it; its page's description, each session of its programme, each speaker's role and each picture's caption follow as each is translated. Venues, addresses and names stay as written.",
    sections: [{ heading: null, anchor: null, rows: eventRows.rows }]
  });

  const craftRows = new RowCollector("crafts", false);
  const craftWords = new RowCollector("craft-words", true);
  for (const craft of crafts) {
    craftRows.add(`${craft.name} · Name`, "TEXT", craft.name);
    craftRows.add(`${craft.name} · Summary`, "TEXT", craft.summary);
    craftRows.add(`${craft.name} · Origin`, "TEXT", craft.originNote);
    craftRows.addDescription(craft.name, craft.body);
    craftRows.add(`${craft.name} · Cover description`, "TEXT", craft.cover?.altText);
    for (const material of craft.materials ?? []) craftWords.add("Material", "TEXT", material);
    for (const technique of craft.techniques ?? []) craftWords.add("Technique", "TEXT", technique);
    for (const item of craft.media) {
      craftRows.add(`${craft.name} · Picture caption`, "TEXT", item.caption ?? item.asset?.caption);
      craftRows.add(`${craft.name} · Picture description`, "TEXT", item.asset?.altText);
    }
  }
  groups.push({
    id: "crafts",
    title: "Crafts",
    description:
      "Use the craft's established name in each language where it has one, rather than a word-for-word translation. A craft's materials, and its techniques, show in a language once every one of them is translated; each is listed once, however many crafts share it.",
    sections: [
      { heading: null, anchor: null, rows: craftRows.rows },
      { heading: "Materials and techniques", anchor: "crafts-materials", rows: craftWords.rows }
    ]
  });

  const albumRows = new RowCollector("albums", false);
  const albumWords = new RowCollector("album-words", true);
  for (const album of albums) {
    albumRows.add(`${album.title} · Title`, "TEXT", album.title);
    albumRows.add(`${album.title} · Description`, "TEXT", album.description);
    albumRows.add(`${album.title} · Credit`, "TEXT", album.credit);
    albumRows.add(`${album.title} · Cover description`, "TEXT", album.cover?.altText);
    for (const item of album.items) {
      albumRows.add(`${album.title} · Picture caption`, "TEXT", item.caption);
      albumRows.add(`${album.title} · Photograph's caption`, "TEXT", item.asset?.caption);
      albumRows.add(`${album.title} · Picture description`, "TEXT", item.asset?.altText);
    }
    albumWords.add("Collection", "TEXT", album.category);
    albumWords.add("Place", "TEXT", album.location);
    for (const tag of album.tags ?? []) albumWords.add("Tag", "TEXT", tag);
  }
  groups.push({
    id: "albums",
    title: "Gallery albums",
    description:
      "An album's card and page show in a language once its title and description are both translated into it. Its collection, place, credit, tags and each picture's caption and description follow as each is translated. Collections, places and tags are listed once, however many albums share them.",
    sections: [
      { heading: null, anchor: null, rows: albumRows.rows },
      { heading: "Collections, places and tags", anchor: "albums-words", rows: albumWords.rows }
    ]
  });

  const regionRows = new RowCollector("regions", true);
  for (const region of regions) regionRows.add("Region", "TEXT", region.name);
  groups.push({
    id: "regions",
    title: "Craft regions",
    description: "States and regions as the Craft Explorer names them.",
    sections: [{ heading: null, anchor: null, rows: regionRows.rows }]
  });

  const hashes = new Set<string>();
  for (const group of groups) {
    for (const section of group.sections) for (const row of section.rows) hashes.add(row.entry.hash);
  }
  const stored =
    hashes.size > 0
      ? await db.orm.public.ContentTranslation.where((row) => row.locale.in([...PREFIXED_LOCALES]))
          .where((row) => row.sourceHash.in([...hashes]))
          .select("locale", "sourceHash", "text", "doc")
          .all()
      : [];
  const saved: SavedTranslations = {};
  for (const row of stored) saved[`${row.locale}:${row.sourceHash}`] = { text: row.text, doc: row.doc };

  const focusNote = focusBlock ? describeFocus(focus, byRoute, anchored) : null;

  return (
    <div className="mx-auto w-full max-w-336">
      <StudioPageHeader
        title="Translations"
        description="Every piece of English the translated pages show, with its translation into the language you choose written beside it. A translation is matched to its English word for word: when the English changes, that line goes back to English in every language until it is translated again."
      />
      {focusNote ? (
        <HelpText className="mt-5" tone={focusNote.tone}>
          {focusNote.text}
        </HelpText>
      ) : null}
      <TranslationsEditor groups={groups} saved={saved} />
    </div>
  );
}

function describeFocus(
  focus: { id: string; page: { id: string; title: string; slug: string; deletedAt: Date | null } } | null,
  byRoute: ReadonlyMap<string, { id: string }>,
  anchored: ReadonlySet<string>
): { tone: "neutral" | "warn"; text: string } | null {
  if (!focus) {
    return {
      tone: "warn",
      text: "That block has not been saved yet, so there is nothing to translate. Save the page, then use “Translate this block” again."
    };
  }
  const path = pagePath(focus.page.slug);
  const listed = byRoute.get(path)?.id === focus.page.id;
  if (listed && anchored.has(focus.id)) return null;
  if (listed) {
    return {
      tone: "neutral",
      text: "That block has nothing to translate: it is hidden on the page, it has no words of its own, or the page editor is showing a problem with it."
    };
  }
  const pages = TRANSLATED_PAGES.map((route) => ROUTE_TITLES[route] ?? route).join(", ");
  if ((TRANSLATED_PAGES as readonly string[]).includes(path)) {
    return {
      tone: "neutral",
      text: `“${focus.page.title}” is not published, so it is not listed. Its blocks appear here once it is live.`
    };
  }
  return {
    tone: "neutral",
    text: `That block is on “${focus.page.title}” (${path}), whose blocks every language shows in English. The pages whose blocks are translated are ${pages}, and their blocks are listed below.`
  };
}
