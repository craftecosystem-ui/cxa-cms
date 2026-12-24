/**
 * The four Toolkit Workshops as the Field Repository records them, and a grammar and copy pass over the
 * site's published text, recorded here so they are reviewable and can be read back later.
 *
 *   npx tsx scripts/content-2026-12-24-workshops-and-copy.ts            # preview: prints every change, writes nothing
 *   npx tsx scripts/content-2026-12-24-workshops-and-copy.ts --apply    # writes, then rebuilds the search index
 *
 * Reads DATABASE_URL from the environment. ⚠ `.env` here is the LOCAL database; pass production's URL
 * on the command line to write there. Public pages pick the changes up on their five-minute refresh;
 * nothing here can mark Next's cache stale from outside the app, which is also all
 * scripts/fix-content-2026-12-24.ts does.
 *
 * RUN scripts/fix-content-2026-12-24.ts FIRST. This builds on what it leaves: the fourth workshop's event
 * without its "Upcoming event" subtitle. Run before it, the event is reported as edited and left alone.
 *
 * What it changes, and why:
 *
 *  1. Four articles, PUBLISHED, one for each Toolkit Workshop. The site had one article, the third
 *     workshop's announcement, written in the future tense before the workshop; it is left as it is, and
 *     the new third-workshop article links back to it. Every figure in the articles is read from the
 *     workshops' APPROVED records in the Centre's Field Repository on 2026-12-24: the artisans on each
 *     workshop's roster, counted by state; the crafts filed on it; its interview sessions, their dates and
 *     languages; and its tools, objects, process records, photographs, videos and audio recordings. The
 *     dates, venues, organisers and the craft traditions named are as the workshop records state them.
 *     No artisan is named, quoted or shown: no artisan's consent on file covers publication. Places are
 *     given by state or district. Each article links to its workshop's event, album and report where they
 *     exist. `publishedAt` is the moment the script applies, as the studio stamps it, a second apart in
 *     workshop order so the fourth leads the newsroom.
 *  2. The fourth workshop's event says what happened. Its title, summary and body announced a November
 *     workshop "on a yet-to-be-specified craft tradition"; they now describe the workshop on stone craft
 *     traditions that took place. Its dates move from 16–25 November to 12–23 November, and its venue from
 *     the ABIF Building to the Rajendra Mishra School of Engineering Entrepreneurship, as the workshop
 *     record states both. The map point it lacked (0, 0, a point in the sea off West Africa) is the one
 *     the first workshop's event gives for the same building.
 *  3. Event details nobody entered. All three events show "Capacity: 0 places", and the second's map link
 *     opens at 0, 0. Neither is a fact: the capacity is cleared on all three, and the second's map point
 *     is cleared, which removes the link.
 *  4. The grammar and copy pass (FIXES below): plain errors in grammar, spelling, punctuation, agreement,
 *     tense and consistency, in British/Indian English, with each author's wording otherwise kept. Names,
 *     quotations, publication records and the legal statements are left alone. The Centre's own name is
 *     written as its site settings give it, "Centre of Excellence for Unified AI-Enabled Craft Ecosystem
 *     Platform", where a record wrote it with "a", "the", "Art and", "Ecosystems" or "Al". Five people's
 *     biographies carried ten links the editor made by itself from degree names ("B.Sc" linked to
 *     http://B.Sc); the links are removed and the words kept. Two research-area summaries were cut off
 *     mid-word at 320 characters by an import: one is completed ("journe" → "journey."), the other ends at
 *     the last word before the cut. One biography summary was cut off the same way at 600 characters; it
 *     is finished in the words of the full biography. One biography opened with a note from whoever had
 *     rewritten it ("I have converted it into third person…"); that paragraph is removed. Research
 *     interests that an import had split on commas, leaving chips such as "and Responsible AI." or
 *     "processing", are joined back into the items they were written as.
 *
 * EVERY CHANGE NAMES WHAT IT EXPECTS TO FIND. A record already in its new state is skipped, so a second
 * run does nothing; a record holding anything else has been edited since this was written, and it is
 * left alone and reported rather than overwritten. An article whose address is already taken by anything
 * other than the article itself is reported and not written. Each record's change and its audit entry
 * (before and after) share one transaction.
 */

// First: loads .env before anything below reads the environment (see scripts/db.ts).
import { createScriptClient } from "./db";
import { Prisma } from "@prisma/client";
import { isDeepStrictEqual } from "node:util";
import { parseRichText, richTextToPlainText } from "../lib/richtext";
import { readingMinutes } from "../lib/utils";
import { reindexAll } from "../lib/search/index";
// The index is rebuilt through the app's own client (lib/db), a second pool to close at the end.
import { prisma as appPrisma } from "../lib/db";

const prisma = createScriptClient();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-24-workshops-and-copy.ts (operator script)";

type Tx = Prisma.TransactionClient;
type Outcome = "changed" | "done" | "conflict" | "missing";

function show(value: unknown): string {
  return value === null || value === undefined ? "(empty)" : JSON.stringify(value);
}

/**
 * A row as the studio's audit writer stores it (`redact` in lib/audit.ts): empty columns left out, so a
 * rollback from the audit page never hands Prisma a bare null for a `Json?` column.
 */
function snapshot(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as Prisma.InputJsonValue;
}

// ─────────────────────────────────────────────────────────────────────────────
// Rich text, written the way the studio's editor stores it
// ─────────────────────────────────────────────────────────────────────────────

interface Mark {
  type: string;
  attrs?: Record<string, unknown>;
}
interface DocNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNode[];
  text?: string;
  marks?: Mark[];
}
type Inline = string | DocNode;

function inline(parts: readonly Inline[]): DocNode[] {
  return parts.map((part) => (typeof part === "string" ? { type: "text", text: part } : part));
}
function link(text: string, href: string): DocNode {
  return {
    type: "text",
    text,
    marks: [{ type: "link", attrs: { rel: null, href, class: null, title: null, target: null } }]
  };
}
function p(...parts: Inline[]): DocNode {
  return { type: "paragraph", attrs: { textAlign: null }, content: inline(parts) };
}
function h2(text: string): DocNode {
  return { type: "heading", attrs: { textAlign: null, level: 2 }, content: [{ type: "text", text }] };
}
function ul(...items: Inline[][]): DocNode {
  return { type: "bulletList", content: items.map((item) => ({ type: "listItem", content: [p(...item)] })) };
}
function doc(...content: DocNode[]): DocNode {
  return { type: "doc", content };
}

const CENTRE = "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform";
const DCH = "Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India";
const RMSOEE = "Rajendra Mishra School of Engineering Entrepreneurship (RMSoEE), IIT Kharagpur";

// Where the articles link. Each is checked before anything is written; see `linkProblems`.
const EVENT_1 = "/events/the-first-craft-toolkit-workshop-on-wood-carving-traditions-of-india";
const EVENT_2 = "/events/bamboo-cane-craft-and-hand-block-printing-sristi-o-anusandhan";
const EVENT_4 = "/events/the-4th-toolkit-workshop";
const ALBUM_1 = "/gallery/the-first-craft-toolkit-workshop-srishti-o-anusandhan";
const FILM_1 = "/gallery/first-workshop-shrishti-o-anusandhan";
const ALBUM_2 = "/gallery/second-workshop-on-cane-bamboo-craft-and-hand-block-printing";
const REPORT_1 = "/publications/the-first-craft-toolkit-workshop-srishti-o-anusandhan";
const REPORT_2 = "/publications/the-second-craft-toolkit-workshop-srishti-o-anusandhan";
const ANNOUNCEMENT_3 = "/news/shristi-o-anusandhan-3rd-toolkit-workshop-on-mud-based-craft-traditions";

const ARTICLE_4_SLUG = "the-4th-toolkit-workshop-documented-stone-crafts-from-seven-states";
const ARTICLE_4 = `/news/${ARTICLE_4_SLUG}`;

// ─────────────────────────────────────────────────────────────────────────────
// 1. The four articles
// ─────────────────────────────────────────────────────────────────────────────

interface Article {
  slug: string;
  title: string;
  excerpt: string;
  /** A picture already in the media library: the workshop's own poster or flyer. */
  coverId: string | null;
  coverName: string | null;
  body: DocNode;
}

const ARTICLES: readonly Article[] = [
  {
    slug: "the-1st-toolkit-workshop-documented-six-wood-carving-traditions",
    title: "The 1st Toolkit Workshop documented six wood carving traditions",
    excerpt:
      "From 25 March to 2 April 2026, artisans of six wood carving traditions worked at IIT Kharagpur while the Centre recorded their tools, materials and processes. This is what the record now holds.",
    coverId: "cmtk298l00001ig047z84u4f2",
    coverName: "1ST TOOLKIT WORKSHOP.jpg (the workshop's poster)",
    body: doc(
      p(
        "The first Toolkit Workshop of Shristi O Anusandhan, on the wood carving traditions of India, was held at IIT Kharagpur from 25 March to 2 April 2026. It was organised by the ",
        `${CENTRE}, IIT Kharagpur, and sponsored by the ${DCH}.`
      ),
      p(
        "Fourteen artisans took part, from six traditions: Khatamband from Srinagar in Jammu and Kashmir, Kallakurichi wood carving from Tamil Nadu, Udayagiri wooden cutlery from SPSR Nellore in Andhra Pradesh, Delhi wood carving, Odisha wood carving from Puri and Cuttack, and bamboo root carving from West Tripura."
      ),
      p(
        "Through live demonstrations, structured interviews, process mapping, photography and video, the Centre documented each tradition’s tools, raw materials and stages of production, and assessed the traditional toolkits for ergonomics and function. The last three evenings were a public exhibition of the artisans’ finished work."
      ),
      h2("What the record holds"),
      p("The workshop’s records are kept in the Centre’s Field Repository. As of December 2026 they hold:"),
      ul(
        ["131 documented tools;"],
        ["77 documented objects, from finished pieces to samples and components;"],
        [
          "six step-by-step process records, one for each tradition, from carving a Ganesha idol in Odisha to making a Khatamband ceiling panel in Srinagar and a carved spoon with nakshi openwork in Udayagiri;"
        ],
        ["273 photographs and 58 documents."]
      ),
      p("The workshop also set the documentation method that the workshops after it have followed."),
      p(
        "The ",
        link("event page", EVENT_1),
        " gives a full account of the nine days. The ",
        link("workshop report", REPORT_1),
        " is on the Publications page, and the Gallery holds its ",
        link("photographs", ALBUM_1),
        " and a ",
        link("film", FILM_1),
        "."
      )
    )
  },
  {
    slug: "the-2nd-toolkit-workshop-documented-cane-bamboo-and-hand-block-printing",
    title: "The 2nd Toolkit Workshop documented cane, bamboo and hand block printing",
    excerpt:
      "Sixteen artisans of cane, bamboo and hand block printing traditions spent 17 to 27 June 2026 at IIT Kharagpur, and the Centre recorded 36 interview sessions with them.",
    coverId: "cmtk2xkq40001ik04e838awct",
    coverName: "2ND WORKSHOP WORKSHOP.jpg (the workshop's flyer)",
    body: doc(
      p(
        "The second Toolkit Workshop of Shristi O Anusandhan, on cane and bamboo craft and hand block printing, was held from 17 to 27 June 2026 in the ABIF Building, IIT Kharagpur, where the Centre is based. It was organised by the ",
        `${CENTRE}, IIT Kharagpur, in collaboration with the ${DCH}.`
      ),
      p(
        "Sixteen artisans came from Andhra Pradesh, Gujarat, Jammu and Kashmir, Rajasthan, Uttar Pradesh and Uttarakhand. Between them they practise Bagru, Sanganeri and Dabu hand block printing, Kutch Ajrakh, Machilipatnam Kalamkari, Bareilly cane and bamboo craft, Uttarakhand Ringal craft and other cane and bamboo work."
      ),
      p(
        "Researchers held 36 recorded interview sessions with the artisans, most of them in Hindi, and documented their tools, materials and processes in photographs and video."
      ),
      h2("What the record holds"),
      p("As of December 2026, the workshop’s records in the Field Repository hold:"),
      ul(
        ["323 audio recordings from the interview sessions;"],
        ["74 documented tools;"],
        ["17 documented objects, from raw materials and samples to finished pieces;"],
        [
          "four step-by-step process records: preparing the bamboo, building the structure of a basket, fanti making, and making the soil paste for Dabu printing;"
        ],
        ["98 photographs and 12 videos."]
      ),
      p(
        "The ",
        link("event page", EVENT_2),
        " gives a full account of the workshop. The ",
        link("workshop report", REPORT_2),
        " is on the Publications page, and ",
        link("photographs", ALBUM_2),
        " are in the Gallery."
      )
    )
  },
  {
    slug: "the-3rd-toolkit-workshop-documented-five-mud-based-craft-traditions",
    title: "The 3rd Toolkit Workshop documented five mud-based craft traditions",
    excerpt:
      "Fourteen artisans of terracotta, clay dolls, blue pottery, black pottery and Lippan mud-and-mirror work were at IIT Kharagpur from 14 to 23 September 2026. This is what the Centre recorded.",
    coverId: "cmtskvfxl0001jr04ioj3tpf5",
    coverName: "the third workshop's poster",
    body: doc(
      p(
        `The third Toolkit Workshop of Shristi O Anusandhan, on the mud-based craft traditions of India, was held from 14 to 23 September 2026 at the ${RMSOEE}. It was organised by the `,
        `${CENTRE}, IIT Kharagpur, in collaboration with the ${DCH}.`
      ),
      p(
        "Fourteen artisans came from Gujarat, Rajasthan, Uttar Pradesh and West Bengal: terracotta and clay doll makers from the Bankura and Nadia districts of West Bengal, whose crafts include Krishnanagar terracotta and the Ghurni clay dolls of Krishnanagar; makers of Jaipur blue pottery; makers of Nizamabad black pottery from Azamgarh in Uttar Pradesh; and artisans of Lippan mud-and-mirror work from Gujarat."
      ),
      p(
        "Researchers held 19 recorded interview sessions with the artisans between 16 and 23 September, in Hindi and Bengali, and documented the crafts’ tools, objects and processes in photographs and video."
      ),
      h2("What the record holds"),
      p("As of December 2026, the workshop’s records in the Centre’s Field Repository hold:"),
      ul(
        ["46 documented tools;"],
        [
          "33 finished pieces, from Ghurni clay figures and Jaipur blue pottery plates and coasters to Nizamabad black pottery vases;"
        ],
        [
          "three step-by-step process records for Nizamabad black pottery: making the pottery, and firing it in a natural furnace and in an electric furnace;"
        ],
        ["556 photographs, 185 videos and 102 audio recordings."]
      ),
      p("The workshop was announced on this site in September; ", link("that article", ANNOUNCEMENT_3), " has the original call.")
    )
  },
  {
    slug: ARTICLE_4_SLUG,
    title: "The 4th Toolkit Workshop documented stone crafts from seven states",
    excerpt:
      "From 12 to 23 November 2026, thirteen artisans of India’s stone carving and inlay traditions worked at IIT Kharagpur while the Centre recorded their tools, materials and processes.",
    coverId: null,
    coverName: null,
    body: doc(
      p(
        `The fourth Toolkit Workshop of Shristi O Anusandhan, on the stone craft traditions of India, was held from 12 to 23 November 2026 at the ${RMSOEE}. It was organised by the `,
        `${CENTRE}, IIT Kharagpur, in collaboration with the ${DCH}.`
      ),
      p(
        "Thirteen artisans came from Assam, Gujarat, Karnataka, Meghalaya, Odisha, Tamil Nadu and Uttar Pradesh. The traditions they brought included Varanasi soft stone jali work and Agra marble inlay from Uttar Pradesh, Mahabalipuram stone sculpture from Tamil Nadu, Konark stone carving from Odisha, the agates of Cambay from Gujarat, and the stone carving of Meghalaya and of Mysuru in Karnataka."
      ),
      p(
        "Researchers held 17 recorded interview sessions with the artisans between 13 and 16 November, in Hindi, English and Odia. Alongside the interviews, the artisans’ tools, finished pieces and methods were documented in photographs and video."
      ),
      h2("What the record holds"),
      p("As of December 2026, the workshop’s records in the Centre’s Field Repository hold:"),
      ul(
        ["62 documented tools, from chisels, mallets and hand saws to diamond bits and grinders;"],
        [
          "21 documented objects, among them marble inlay table tops and tableware, granite idols and temple pillars, and soft stone jali carvings;"
        ],
        [
          "six step-by-step process records: Varanasi soft stone jali carving, Mahabalipuram granite idol carving, Agra marble inlay (pachikari), Odisha marble sculpture, Mysuru Krishna Shila idol carving and Puri soft stone idol carving;"
        ],
        ["more than 1,700 photographs, 600 videos and 160 audio recordings."]
      ),
      p("The workshop’s dates and venue are on its ", link("event page", EVENT_4), ".")
    )
  }
];

/** Every internal link an article or the event body carries, so none is written pointing nowhere. */
function linksOf(node: DocNode, into: string[] = []): string[] {
  for (const mark of node.marks ?? []) {
    const href = mark.attrs?.href;
    if (mark.type === "link" && typeof href === "string") into.push(href);
  }
  for (const child of node.content ?? []) linksOf(child, into);
  return into;
}

async function linkProblems(tx: Tx, hrefs: readonly string[], creating: ReadonlySet<string>): Promise<string[]> {
  const problems: string[] = [];
  for (const href of hrefs) {
    const [, section, slug] = href.split("/");
    if (!slug) {
      problems.push(href);
      continue;
    }
    const live = { slug, status: "PUBLISHED" as const, deletedAt: null };
    const found =
      section === "events"
        ? await tx.coeEvent.count({ where: live })
        : section === "gallery"
          ? await tx.galleryAlbum.count({ where: live })
          : section === "publications"
            ? await tx.publication.count({ where: live })
            : section === "news"
              ? creating.has(slug)
                ? 1
                : await tx.post.count({ where: live })
              : 0;
    if (found !== 1) problems.push(href);
  }
  return problems;
}

/** A preview writes no article, so the new ones count as live; an apply has written them by the time the event links. */
const ARTICLE_SLUGS: ReadonlySet<string> = APPLY ? new Set() : new Set(ARTICLES.map((article) => article.slug));

function plainText(body: DocNode): string {
  return richTextToPlainText(parseRichText(body));
}

async function publishArticle(article: Article, publishedAt: Date): Promise<Outcome> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.post.findUnique({ where: { slug: article.slug } });
    if (existing) {
      const same =
        existing.deletedAt === null &&
        existing.status === "PUBLISHED" &&
        existing.title === article.title &&
        existing.excerpt === article.excerpt &&
        existing.coverId === article.coverId &&
        isDeepStrictEqual(existing.body, article.body);
      if (same) return "done";
      console.log(`  SKIPPED   article ${article.slug}: the address is taken by a record that differs from this article; left alone`);
      return "conflict";
    }
    const broken = await linkProblems(tx, linksOf(article.body), ARTICLE_SLUGS);
    if (broken.length > 0) {
      console.log(`  SKIPPED   article ${article.slug}: it links to ${broken.join(", ")}, which is not live`);
      return "missing";
    }
    if (article.coverId !== null) {
      const cover = await tx.mediaAsset.count({ where: { id: article.coverId, deletedAt: null } });
      if (cover !== 1) {
        console.log(`  SKIPPED   article ${article.slug}: its cover ${article.coverId} is not in the media library`);
        return "missing";
      }
    }
    const text = plainText(article.body);
    console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} article /news/${article.slug}`);
    console.log(`      title:   ${show(article.title)}`);
    console.log(`      excerpt: ${show(article.excerpt)}`);
    console.log(`      cover:   ${article.coverName ?? "(none)"}`);
    console.log(`      links:   ${linksOf(article.body).join(", ")}`);
    console.log(`      body (${text.split(/\s+/).filter(Boolean).length} words):`);
    for (const line of text.split("\n").filter((entry) => entry.trim().length > 0)) console.log(`        | ${line}`);
    if (!APPLY) return "changed";
    const created = await tx.post.create({
      data: {
        slug: article.slug,
        title: article.title,
        excerpt: article.excerpt,
        body: article.body as unknown as Prisma.InputJsonValue,
        coverId: article.coverId,
        status: "PUBLISHED",
        publishedAt,
        readingMinutes: readingMinutes(text)
      }
    });
    await tx.auditLog.create({
      data: {
        action: "PUBLISH",
        entityType: "Post",
        entityId: created.id,
        entityLabel: created.title,
        after: snapshot(created),
        userAgent: USER_AGENT
      }
    });
    return "changed";
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. The fourth workshop's event
// ─────────────────────────────────────────────────────────────────────────────

const FOURTH_WORKSHOP = "the-4th-toolkit-workshop";

/** The event's columns as production held them on 2026-12-24, after fix-content-2026-12-24.ts clears the subtitle. */
const EVENT_4_BEFORE = {
  title: "The 4th Toolkit Workshop",
  subtitle: null,
  summary:
    "The 4th Toolkit Workshop under Shristi O Anusandhan is scheduled to take place in November 2026 at IIT Kharagpur. Continuing the Centre of Excellence’s ongoing engagement with India’s diverse craft traditions, the workshop will bring together artisans, researchers and designers.",
  body: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The ","type":"text"},{"text":"4th Toolkit Workshop under ","type":"text","marks":[{"type":"bold"}]},{"text":"Shristi O Anusandhan","type":"text","marks":[{"type":"bold"},{"type":"italic"}]},{"text":" is scheduled to take place in ","type":"text"},{"text":"November 2026","type":"text","marks":[{"type":"bold"}]},{"text":" at IIT Kharagpur. Continuing the Centre of Excellence’s ongoing engagement with India’s diverse craft traditions, the workshop will bring together ","type":"text"},{"text":"artisans, researchers, designers, technologists and other practitioners","type":"text","marks":[{"type":"bold"}]},{"text":" for an immersive exploration of a yet-to-be-specified craft tradition. Through hands-on interaction, documentation and interdisciplinary inquiry, the workshop will focus on understanding the ","type":"text"},{"text":"materials, tools, processes, techniques, traditional knowledge and science embedded within craft practice","type":"text","marks":[{"type":"bold"}]},{"text":", further contributing to the development of a comprehensive and AI-enabled knowledge ecosystem for Indian handicrafts.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"📅 November 2026 | 📍 IIT Kharagpur","type":"text","marks":[{"type":"bold"}]}]}]} as unknown,
  venue: "ABIF Building, IIT Kharagpur Campus, Paschim Medinipur, Kharagpur, West Bengal-721302",
  address: null,
  latitude: 0,
  longitude: 0,
  startsAt: "2026-11-15T18:30:00.000Z",
  endsAt: "2026-11-24T18:30:00.000Z",
  capacity: 0
};

const EVENT_4_AFTER = {
  title: "Shristi O Anusandhan: 4th Toolkit Workshop on Stone Craft Traditions",
  subtitle: null,
  summary:
    "The 4th Toolkit Workshop under Shristi O Anusandhan, on the stone craft traditions of India, was held from 12 to 23 November 2026 at IIT Kharagpur. It brought together 13 artisans from seven states, whose tools, materials and processes the Centre documented.",
  body: doc(
    p(
      `The 4th Toolkit Workshop under Shristi O Anusandhan, on the stone craft traditions of India, was held from 12 to 23 November 2026 at the ${RMSOEE}. It was organised by the `,
      `${CENTRE}, IIT Kharagpur, in collaboration with the ${DCH}.`
    ),
    p(
      "Thirteen artisans came from Assam, Gujarat, Karnataka, Meghalaya, Odisha, Tamil Nadu and Uttar Pradesh. The traditions they brought included Varanasi soft stone jali work and Agra marble inlay from Uttar Pradesh, Mahabalipuram stone sculpture from Tamil Nadu, Konark stone carving from Odisha, the agates of Cambay from Gujarat, and the stone carving of Meghalaya and of Mysuru in Karnataka."
    ),
    p(
      "Researchers held 17 recorded interview sessions with the artisans, in Hindi, English and Odia, and documented their tools, finished pieces and methods in photographs and video."
    ),
    p(
      "What the workshop recorded, from 62 tools and 21 objects to six step-by-step process records, is set out in the article ",
      link("The 4th Toolkit Workshop documented stone crafts from seven states", ARTICLE_4),
      "."
    )
  ),
  venue: "Rajendra Mishra School of Engineering Entrepreneurship",
  address:
    "Rajendra Mishra School of Engineering Entrepreneurship (RMSoEE), Indian Institute of Technology Kharagpur, Kharagpur, West Bengal – 721302",
  latitude: 22.3205337,
  longitude: 87.3078992,
  startsAt: "2026-11-11T18:30:00.000Z",
  endsAt: "2026-11-22T18:30:00.000Z",
  capacity: null
};

type EventState = typeof EVENT_4_BEFORE;

function eventState(row: {
  title: string;
  subtitle: string | null;
  summary: string | null;
  body: Prisma.JsonValue;
  venue: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  startsAt: Date;
  endsAt: Date | null;
  capacity: number | null;
}): EventState {
  return {
    title: row.title,
    subtitle: row.subtitle,
    summary: row.summary,
    body: row.body,
    venue: row.venue,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt?.toISOString() ?? null,
    capacity: row.capacity
  } as EventState;
}

async function rewriteFourthEvent(): Promise<Outcome> {
  return prisma.$transaction(async (tx) => {
    const row = await tx.coeEvent.findFirst({ where: { slug: FOURTH_WORKSHOP, deletedAt: null } });
    if (!row) {
      console.log(`  MISSING   event ${FOURTH_WORKSHOP}`);
      return "missing";
    }
    const current = eventState(row);
    if (isDeepStrictEqual(current, EVENT_4_AFTER)) return "done";
    if (!isDeepStrictEqual(current, EVENT_4_BEFORE)) {
      const differs = (Object.keys(EVENT_4_BEFORE) as (keyof EventState)[]).filter(
        (key) => !isDeepStrictEqual(current[key], EVENT_4_BEFORE[key])
      );
      const hint = differs.includes("subtitle") && row.subtitle === "Upcoming event" ? " — run scripts/fix-content-2026-12-24.ts first" : "";
      console.log(`  SKIPPED   event ${FOURTH_WORKSHOP}: ${differs.join(", ")} edited since${hint}; left alone`);
      return "conflict";
    }
    const broken = await linkProblems(tx, linksOf(EVENT_4_AFTER.body), ARTICLE_SLUGS);
    if (broken.length > 0) {
      console.log(`  SKIPPED   event ${FOURTH_WORKSHOP}: it would link to ${broken.join(", ")}, which is not live`);
      return "missing";
    }
    console.log(`  ${APPLY ? "CHANGED" : "WOULD SET"} event ${FOURTH_WORKSHOP}:`);
    for (const key of Object.keys(EVENT_4_BEFORE) as (keyof EventState)[]) {
      if (isDeepStrictEqual(current[key], EVENT_4_AFTER[key])) continue;
      const from = key === "body" ? plainText(current.body as DocNode) : current[key];
      const to = key === "body" ? plainText(EVENT_4_AFTER.body) : EVENT_4_AFTER[key];
      console.log(`      ${key}\n        ${show(from)}\n     -> ${show(to)}`);
    }
    if (!APPLY) return "changed";
    const after = await tx.coeEvent.update({
      where: { id: row.id },
      data: {
        title: EVENT_4_AFTER.title,
        summary: EVENT_4_AFTER.summary,
        body: EVENT_4_AFTER.body as unknown as Prisma.InputJsonValue,
        venue: EVENT_4_AFTER.venue,
        address: EVENT_4_AFTER.address,
        latitude: EVENT_4_AFTER.latitude,
        longitude: EVENT_4_AFTER.longitude,
        startsAt: new Date(EVENT_4_AFTER.startsAt),
        endsAt: new Date(EVENT_4_AFTER.endsAt),
        capacity: EVENT_4_AFTER.capacity
      }
    });
    await tx.auditLog.create({
      data: {
        action: "UPDATE",
        entityType: "CoeEvent",
        entityId: row.id,
        entityLabel: after.title,
        before: snapshot(row),
        after: snapshot(after),
        userAgent: USER_AGENT
      }
    });
    return "changed";
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 3 and 4. Field fixes: event details, and the grammar and copy pass
// ─────────────────────────────────────────────────────────────────────────────

type Scalar = string | number | null | readonly string[];

/**
 * One change to one field. `from` and `to` are written out in full; a substring change names a stretch
 * of text that occurs exactly once in the field (or, in rich text, in one text node).
 */
type Change =
  /** A whole column, string or number. */
  | { kind: "set"; field: string; from: Scalar; to: Scalar; why: string }
  /** A stretch of a string column. */
  | { kind: "text"; field: string; from: string; to: string; why: string }
  /** A stretch of one text node in a rich-text column; `path` reaches the document inside a Json column. */
  | { kind: "rich"; field: string; path?: readonly string[]; from: string; to: string; why: string }
  /** A link mark the editor made by itself, taken off the words it covers. */
  | { kind: "unlink"; field: string; path?: readonly string[]; text: string; href: string; why: string }
  /** A whole paragraph of a rich-text column, named by its text, taken out. */
  | { kind: "drop"; field: string; path?: readonly string[]; text: string; why: string }
  /** A string at a path inside a Json column. */
  | { kind: "json"; field: string; path: readonly string[]; from: string; to: string; why: string };

interface Fix {
  entityType: "CoeEvent" | "Person" | "ResearchArea" | "PageSection" | "Setting" | "GalleryAlbum" | "Post";
  /** The slug, the section's id, or the setting's key. */
  key: string;
  changes: readonly Change[];
}

type Row = Record<string, unknown>;

const MODELS = {
  CoeEvent: {
    find: (tx: Tx, key: string) => tx.coeEvent.findFirst({ where: { slug: key, deletedAt: null } }),
    update: (tx: Tx, row: Row, data: Row) => tx.coeEvent.update({ where: { id: row.id as string }, data: data as Prisma.CoeEventUpdateInput }),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.title as string
  },
  Person: {
    find: (tx: Tx, key: string) => tx.person.findFirst({ where: { slug: key, deletedAt: null } }),
    update: (tx: Tx, row: Row, data: Row) => tx.person.update({ where: { id: row.id as string }, data: data as Prisma.PersonUpdateInput }),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.name as string
  },
  ResearchArea: {
    find: (tx: Tx, key: string) => tx.researchArea.findFirst({ where: { slug: key, deletedAt: null } }),
    update: (tx: Tx, row: Row, data: Row) =>
      tx.researchArea.update({ where: { id: row.id as string }, data: data as Prisma.ResearchAreaUpdateInput }),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.title as string
  },
  PageSection: {
    find: (tx: Tx, key: string) => tx.pageSection.findUnique({ where: { id: key } }),
    update: (tx: Tx, row: Row, data: Row) =>
      tx.pageSection.update({ where: { id: row.id as string }, data: data as Prisma.PageSectionUpdateInput }),
    id: (row: Row) => row.id as string,
    label: (row: Row) => (row.label as string | null) ?? (row.type as string)
  },
  Setting: {
    find: (tx: Tx, key: string) => tx.setting.findUnique({ where: { key } }),
    update: (tx: Tx, row: Row, data: Row) => tx.setting.update({ where: { key: row.key as string }, data: data as Prisma.SettingUpdateInput }),
    id: (row: Row) => row.key as string,
    label: (row: Row) => `Settings — ${row.key as string}`
  },
  GalleryAlbum: {
    find: (tx: Tx, key: string) => tx.galleryAlbum.findFirst({ where: { slug: key, deletedAt: null } }),
    update: (tx: Tx, row: Row, data: Row) =>
      tx.galleryAlbum.update({ where: { id: row.id as string }, data: data as Prisma.GalleryAlbumUpdateInput }),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.title as string
  },
  Post: {
    find: (tx: Tx, key: string) => tx.post.findFirst({ where: { slug: key, deletedAt: null } }),
    update: (tx: Tx, row: Row, data: Row) => tx.post.update({ where: { id: row.id as string }, data: data as Prisma.PostUpdateInput }),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.title as string
  }
} as const;

function count(haystack: string, needle: string): number {
  if (needle.length === 0) return 0;
  let n = 0;
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + needle.length)) n += 1;
  return n;
}

function textNodes(node: unknown, into: DocNode[] = []): DocNode[] {
  if (!node || typeof node !== "object") return into;
  const entry = node as DocNode;
  if (entry.type === "text" && typeof entry.text === "string") into.push(entry);
  for (const child of entry.content ?? []) textNodes(child, into);
  return into;
}

function at(value: unknown, path: readonly string[]): unknown {
  return path.reduce<unknown>((current, key) => (current && typeof current === "object" ? (current as Row)[key] : undefined), value);
}

/** A deep copy with the value at `path` replaced. */
function withAt(value: unknown, path: readonly string[], next: unknown): unknown {
  if (path.length === 0) return next;
  const [head, ...rest] = path;
  const copy = { ...(value as Row) };
  copy[head as string] = withAt(copy[head as string], rest, next);
  return copy;
}

type State = "from" | "to" | "other";

/** Where one change stands against the stored value, and the value it leaves. */
function evaluate(change: Change, stored: unknown): { state: State; next: unknown; detail: string } {
  if (change.kind === "set") {
    if (isDeepStrictEqual(stored, change.to)) return { state: "to", next: stored, detail: "" };
    if (isDeepStrictEqual(stored, change.from)) return { state: "from", next: change.to, detail: "" };
    return { state: "other", next: stored, detail: `holds ${show(stored)}` };
  }
  if (change.kind === "text") {
    if (typeof stored !== "string") return { state: "other", next: stored, detail: "is empty" };
    if (count(stored, change.to) === 1 && (count(stored, change.from) === 0 || change.to.includes(change.from))) {
      return { state: "to", next: stored, detail: "" };
    }
    if (count(stored, change.from) === 1) return { state: "from", next: stored.replace(change.from, change.to), detail: "" };
    return { state: "other", next: stored, detail: `no longer holds ${show(change.from)} exactly once` };
  }
  if (change.kind === "json") {
    const current = at(stored, change.path);
    if (current === change.to) return { state: "to", next: stored, detail: "" };
    if (current === change.from) return { state: "from", next: withAt(stored, change.path, change.to), detail: "" };
    return { state: "other", next: stored, detail: `${change.path.join(".")} holds ${show(current)}` };
  }
  const docValue = change.path ? at(stored, change.path) : stored;
  const copy = JSON.parse(JSON.stringify(docValue ?? null)) as unknown;
  if (change.kind === "drop") {
    const blocks = ((copy as DocNode | null)?.content ?? []) as DocNode[];
    const matching = blocks.filter((block) => textNodes(block).map((node) => node.text).join("") === change.text);
    if (matching.length === 0) return { state: "to", next: stored, detail: "" };
    if (matching.length > 1) return { state: "other", next: stored, detail: `${matching.length} paragraphs read ${show(change.text)}` };
    (copy as DocNode).content = blocks.filter((block) => block !== matching[0]);
    return { state: "from", next: change.path ? withAt(stored, change.path, copy) : copy, detail: "" };
  }
  const nodes = textNodes(copy);
  if (change.kind === "unlink") {
    const linked = nodes.filter(
      (node) => node.text === change.text && (node.marks ?? []).some((mark) => mark.type === "link" && mark.attrs?.href === change.href)
    );
    if (linked.length === 0) {
      const plain = nodes.filter((node) => node.text === change.text && !(node.marks ?? []).some((mark) => mark.type === "link"));
      return plain.length > 0
        ? { state: "to", next: stored, detail: "" }
        : { state: "other", next: stored, detail: `no ${show(change.text)} left` };
    }
    if (linked.length > 1) return { state: "other", next: stored, detail: `${linked.length} linked ${show(change.text)}` };
    const [node] = linked as [DocNode];
    node.marks = (node.marks ?? []).filter((mark) => mark.type !== "link");
    if (node.marks.length === 0) delete node.marks;
    return { state: "from", next: change.path ? withAt(stored, change.path, copy) : copy, detail: "" };
  }
  const withTo = nodes.filter((node) => count(node.text ?? "", change.to) > 0).length;
  const withFrom = nodes.filter((node) => count(node.text ?? "", change.from) === 1);
  const fromAnywhere = nodes.reduce((total, node) => total + count(node.text ?? "", change.from), 0);
  if (withTo === 1 && (fromAnywhere === 0 || change.to.includes(change.from))) return { state: "to", next: stored, detail: "" };
  if (withFrom.length === 1 && fromAnywhere === 1) {
    const [node] = withFrom as [DocNode];
    node.text = (node.text ?? "").replace(change.from, change.to);
    return { state: "from", next: change.path ? withAt(stored, change.path, copy) : copy, detail: "" };
  }
  return { state: "other", next: stored, detail: `no longer holds ${show(change.from)} exactly once` };
}

function describe(change: Change): string {
  const where = `${change.field}${"path" in change && change.path ? "." + change.path.join(".") : ""}`;
  if (change.kind === "unlink") return `${where}: unlink ${show(change.text)} (was ${change.href}) — ${change.why}`;
  if (change.kind === "drop") return `${where}: remove the paragraph ${show(change.text)} — ${change.why}`;
  return `${where} — ${change.why}\n        ${show(change.from)}\n     -> ${show(change.to)}`;
}

async function applyFix(fix: Fix): Promise<Outcome> {
  const model = MODELS[fix.entityType];
  return prisma.$transaction(async (tx) => {
    const row = (await model.find(tx, fix.key)) as Row | null;
    if (!row) {
      console.log(`  MISSING   ${fix.entityType} ${fix.key}`);
      return "missing";
    }
    const values: Row = {};
    const pending: Change[] = [];
    for (const change of fix.changes) {
      const stored = change.field in values ? values[change.field] : row[change.field];
      const result = evaluate(change, stored);
      if (result.state === "other") {
        console.log(`  SKIPPED   ${fix.entityType} ${fix.key}: ${change.field} ${result.detail} — edited since; record left alone`);
        return "conflict";
      }
      if (result.state === "from") {
        values[change.field] = result.next;
        pending.push(change);
      }
    }
    if (pending.length === 0) return "done";
    console.log(`  ${APPLY ? "CHANGED" : "WOULD CHANGE"} ${fix.entityType} ${fix.key} (${model.label(row)}):`);
    for (const change of pending) console.log(`      ${describe(change)}`);
    if (!APPLY) return "changed";
    const data: Row = {};
    for (const [field, value] of Object.entries(values)) {
      data[field] = value === null && typeof row[field] === "object" ? Prisma.JsonNull : value;
    }
    const after = (await model.update(tx, row, data)) as Row;
    await tx.auditLog.create({
      data: {
        action: "UPDATE",
        entityType: fix.entityType,
        entityId: model.id(row),
        entityLabel: model.label(after),
        before: snapshot(row),
        after: snapshot(after),
        userAgent: USER_AGENT
      }
    });
    return "changed";
  });
}

const FIXES: readonly Fix[] = [
  {
    entityType: "CoeEvent",
    key: "the-first-craft-toolkit-workshop-on-wood-carving-traditions-of-india",
    changes: [
      { kind: "set", field: "capacity", from: 0, to: null, why: "the page shows \"0 places\"; no capacity was entered" }
    ]
  },
  {
    entityType: "CoeEvent",
    key: "bamboo-cane-craft-and-hand-block-printing-sristi-o-anusandhan",
    changes: [
      { kind: "set", field: "capacity", from: 0, to: null, why: "the page shows \"0 places\"; no capacity was entered" },
      { kind: "set", field: "latitude", from: 0, to: null, why: "0, 0 is a point in the sea off West Africa; the map link opens there" },
      { kind: "set", field: "longitude", from: 0, to: null, why: "0, 0 is a point in the sea off West Africa; the map link opens there" },
      { kind: "text", field: "venue", from: "Centre of Excellence for the Unified AI-Enabled", to: "Centre of Excellence for Unified AI-Enabled", why: "the Centre's name, as the site settings give it" },
      { kind: "rich", field: "body", from: "for Unified AI-Enabled Art and Craft Ecosystem Platform", to: "for Unified AI-Enabled Craft Ecosystem Platform", why: "the Centre's name, as the site settings give it" }
    ]
  },
  {
    entityType: "ResearchArea",
    key: "craft-process-and-traditional-knowledge-documentation",
    changes: [
      { kind: "text", field: "summary", from: "covering the complete craft journe", to: "covering the complete craft journey.", why: "cut off mid-word at 320 characters by an import" }
    ]
  },
  {
    entityType: "ResearchArea",
    key: "toolkit-research-assessment-and-augmentation",
    changes: [
      { kind: "text", field: "summary", from: "productivity, and safety without comprom", to: "productivity, and safety.", why: "cut off mid-word at 320 characters by an import; ends at the last whole word" }
    ]
  },
  {
    entityType: "ResearchArea",
    key: "science-and-technology-behind-craft",
    changes: [
      { kind: "rich", field: "body", from: "to other craft and material groups", to: "to other craft and material groups.", why: "the last sentence has no full stop" }
    ]
  },
  {
    entityType: "PageSection",
    key: "cmsvtofpb0001tys8gjw5hk58",
    changes: [
      { kind: "rich", field: "data", path: ["body"], from: "The Centre of Excellence for a Unified AI-Enabled", to: "The Centre of Excellence for Unified AI-Enabled", why: "the Centre's name, as the site settings give it" }
    ]
  },
  {
    entityType: "PageSection",
    key: "cmsvtog0i0005tys8g9gn36q4",
    changes: [
      { kind: "rich", field: "data", path: ["body"], from: "sponsored the Centre of Excellence for a Unified AI-Enabled", to: "sponsored the Centre of Excellence for Unified AI-Enabled", why: "the Centre's name, as the site settings give it" }
    ]
  },
  {
    entityType: "Setting",
    key: "branding",
    changes: [
      { kind: "json", field: "value", path: ["tagline"], from: "Documenting and disseminating Craft information and solving artisan problems using human-driven approach, grounded technology and AI-driven solutions.", to: "Documenting and disseminating craft information and solving artisan problems using a human-driven approach, grounded technology and AI-driven solutions.", why: "\"craft\" is not a name; \"approach\" needs its article" }
    ]
  },
  {
    entityType: "Person",
    key: "priyadarshi-patnaik",
    changes: [
      { kind: "rich", field: "bioRich", from: "marginalized communities", to: "marginalised communities", why: "British spelling, as the rest of the site" },
      { kind: "text", field: "bio", from: "Craft Ecosystems Platform", to: "Craft Ecosystem Platform", why: "the Centre's name, as the site settings give it" },
      { kind: "rich", field: "bioRich", from: "Craft Ecosystems Platform at IIT Kharagpur", to: "Craft Ecosystem Platform at IIT Kharagpur", why: "the Centre's name, as the site settings give it" },
      { kind: "rich", field: "bioRich", from: "Craft Ecosystems Platform, the", to: "Craft Ecosystem Platform, the", why: "the Centre's name, as the site settings give it" }
    ]
  },
  {
    entityType: "Person",
    key: "ankit-kumar",
    changes: [
      { kind: "rich", field: "bioRich", from: "can organize, preserve", to: "can organise, preserve", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "his work emphasizes the", to: "his work emphasises the", why: "British spelling, as the rest of the site" },
      { kind: "set", field: "researchInterests", from: ["Artificial Intelligence (AI)","Machine Learning (ML)","High Performance Computing (HPC)","Explainable AI (XAI)","Trustworthy AI (TAI)","Hardware Optimization and Acceleration"], to: ["Artificial Intelligence (AI)","Machine Learning (ML)","High Performance Computing (HPC)","Explainable AI (XAI)","Trustworthy AI (TAI)","Hardware Optimisation and Acceleration"], why: "British spelling, as the rest of the site" }
    ]
  },
  {
    entityType: "Person",
    key: "dr-manoj-kumar-mondal",
    changes: [
      { kind: "text", field: "bio", from: "(Grade-I),Rajendra", to: "(Grade-I), Rajendra", why: "punctuation" },
      { kind: "text", field: "bio", from: "IIT  Kharagpur", to: "IIT Kharagpur", why: "punctuation" }
    ]
  },
  {
    entityType: "Person",
    key: "sayoni-mondal",
    changes: [
      { kind: "text", field: "bio", from: "Govt.of India", to: "Govt. of India", why: "punctuation" },
      { kind: "rich", field: "bioRich", from: "with specialization in", to: "with specialisation in", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "Centre of Excellence for a Unified AI-Enabled", to: "Centre of Excellence for Unified AI-Enabled", why: "the Centre's name, as the site settings give it" },
      { kind: "set", field: "researchInterests", from: ["Geomorphology","socio-cultural landscapes","human–environment interactions","environmental sustainability","handicrafts and craft communities","sustainable livelihoods","GIS and spatial analysis","and place-based approaches to development.","Her current research particularly focuses on the intersections of craft","culture","community","spatiality","sustainability","and technology."], to: ["Geomorphology","socio-cultural landscapes","human–environment interactions","environmental sustainability","handicrafts and craft communities","sustainable livelihoods","GIS and spatial analysis","place-based approaches to development","The intersections of craft, culture, community, spatiality, sustainability, and technology"], why: "research interests split on commas or carrying a sentence's \"and\" and full stop, so a chip read \"and Responsible AI.\"" },
      { kind: "unlink", field: "bioRich", text: "B.Sc", href: "http://B.Sc", why: "a link the editor made by itself from a degree name" },
      { kind: "unlink", field: "bioRich", text: "M.Sc", href: "http://M.Sc", why: "a link the editor made by itself from a degree name" }
    ]
  },
  {
    entityType: "Person",
    key: "prof-sudip-misra",
    changes: [
      { kind: "text", field: "bio", from: "Professor ,  Department", to: "Professor, Department", why: "punctuation" },
      { kind: "text", field: "bio", from: "Engineering,  IIT  Kharagpur", to: "Engineering, IIT Kharagpur", why: "punctuation" }
    ]
  },
  {
    entityType: "Person",
    key: "debajyoti-swain-acharya",
    changes: [
      { kind: "text", field: "bio", from: "the modernization of", to: "the modernisation of", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "of specialized toolkits", to: "of specialised toolkits", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "scientific rigor,", to: "scientific rigour,", why: "British spelling, as the rest of the site" },
      { kind: "text", field: "bio", from: "Centre of Excellence for a Unified AI-Enabled", to: "Centre of Excellence for Unified AI-Enabled", why: "the Centre's name, as the site settings give it" },
      { kind: "rich", field: "bioRich", from: "Centre of Excellence for a Unified AI-Enabled", to: "Centre of Excellence for Unified AI-Enabled", why: "the Centre's name, as the site settings give it" },
      { kind: "set", field: "researchInterests", from: ["Microbiology and microbial ecology","Microbial behaviour associated with natural and traditional materials","Microbial safety and quality of handicraft products intended for food contact","Scientific investigation of traditional material selection","processing","and finishing practices","Sustainable and environmentally friendly handicraft practices","Integration of traditional artisan knowledge with modern scientific approaches","Preservation and scientific documentation of traditional crafts and indigenous knowledge","Application of microbiology in sustainable agriculture and traditional practices","Interdisciplinary research connecting microbiology","handicrafts","sustainability","innovation"], to: ["Microbiology and microbial ecology","Microbial behaviour associated with natural and traditional materials","Microbial safety and quality of handicraft products intended for food contact","Scientific investigation of traditional material selection, processing, and finishing practices","Sustainable and environmentally friendly handicraft practices","Integration of traditional artisan knowledge with modern scientific approaches","Preservation and scientific documentation of traditional crafts and indigenous knowledge","Application of microbiology in sustainable agriculture and traditional practices","Interdisciplinary research connecting microbiology, handicrafts, sustainability and innovation"], why: "research interests split on commas or carrying a sentence's \"and\" and full stop, so a chip read \"and Responsible AI.\"" },
      { kind: "unlink", field: "bioRich", text: "B.Sc", href: "http://B.Sc", why: "a link the editor made by itself from a degree name" },
      { kind: "unlink", field: "bioRich", text: "M.Sc", href: "http://M.Sc", why: "a link the editor made by itself from a degree name" }
    ]
  },
  {
    entityType: "Person",
    key: "madhur-singh-pradhan",
    changes: [
      { kind: "text", field: "bio", from: "Platform,IIT Kharagpur", to: "Platform, IIT Kharagpur", why: "punctuation" },
      { kind: "text", field: "bio", from: "Centre of Excellence for a Unified Al Enabled", to: "Centre of Excellence for Unified AI-Enabled", why: "the Centre's name, as the site settings give it (\"Al\" was written with a lower-case L)" },
      { kind: "set", field: "researchInterests", from: ["Literature & Cultural Studies","Gender Studies","Translation Studies","Craft & Traditional Knowledge Systems","Science Behind Craft","Art","Culture & Society","Interdisciplinary Humanities Research"], to: ["Literature & Cultural Studies","Gender Studies","Translation Studies","Craft & Traditional Knowledge Systems","Science Behind Craft","Art, Culture & Society","Interdisciplinary Humanities Research"], why: "research interests split on commas or carrying a sentence's \"and\" and full stop, so a chip read \"and Responsible AI.\"" }
    ]
  },
  {
    entityType: "Person",
    key: "prof-sourangshu-bhattacharya",
    changes: [
      { kind: "text", field: "bio", from: "Associate Professor , Computer", to: "Associate Professor, Computer", why: "punctuation" }
    ]
  },
  {
    entityType: "Person",
    key: "meenakshi-samanta",
    changes: [
      { kind: "text", field: "bio", from: "a first year research scholar", to: "a first-year research scholar", why: "punctuation" },
      { kind: "rich", field: "bioRich", from: "completed her Masters from", to: "completed her Master's from", why: "British spelling, as the rest of the site" },
      { kind: "set", field: "researchInterests", from: ["Narratology","Folk Literature and Children's Literature."], to: ["Narratology","Folk Literature and Children's Literature"], why: "research interests split on commas or carrying a sentence's \"and\" and full stop, so a chip read \"and Responsible AI.\"" }
    ]
  },
  {
    entityType: "Person",
    key: "prof-ram-babu-roy",
    changes: [
      { kind: "text", field: "bio", from: "Entrepreneurship , IIT", to: "Entrepreneurship, IIT", why: "punctuation" }
    ]
  },
  {
    entityType: "Person",
    key: "durba-ghosh",
    changes: [
      { kind: "text", field: "bio", from: "doing Master's of arts in Islamic History and Culture, from", to: "doing a Master of Arts in Islamic History and Culture from", why: "grammar" },
      { kind: "rich", field: "bioRich", from: "doing Master's of arts in Islamic History and Culture, from", to: "doing a Master of Arts in Islamic History and Culture from", why: "grammar" }
    ]
  },
  {
    entityType: "Person",
    key: "titas-bhattacharjee-rudra",
    changes: [
      { kind: "text", field: "bio", from: "Entrepreneurship , IIT", to: "Entrepreneurship, IIT", why: "punctuation" }
    ]
  },
  {
    entityType: "Person",
    key: "suvadeep-swain-acharya",
    changes: [
      { kind: "rich", field: "bioRich", from: "My research interests include", to: "His research interests include", why: "the biography is in the third person; this sentence slipped into the first" },
      { kind: "rich", field: "bioRich", from: "I am particularly interested", to: "He is particularly interested", why: "the biography is in the third person; this sentence slipped into the first" },
      { kind: "rich", field: "bioRich", from: "Currently, I am associated", to: "Currently, he is associated", why: "the biography is in the third person; this sentence slipped into the first" }
    ]
  },
  {
    entityType: "Person",
    key: "manash-ranjan-nayak",
    changes: [
      { kind: "text", field: "bio", from: "Technology , Kharagpur working", to: "Technology, Kharagpur, working", why: "punctuation" },
      { kind: "text", field: "bio", from: "Human-centered Technology", to: "Human-centred Technology", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "Berhampur University and building", to: "Berhampur University, building", why: "grammar" },
      { kind: "rich", field: "bioRich", from: "human-centered AI", to: "human-centred AI", why: "British spelling, as the rest of the site" },
      { kind: "unlink", field: "bioRich", text: "M.Sc", href: "http://M.Sc", why: "a link the editor made by itself from a degree name" },
      { kind: "unlink", field: "bioRich", text: "B.Sc", href: "http://B.Sc", why: "a link the editor made by itself from a degree name" }
    ]
  },
  {
    entityType: "Person",
    key: "prof-mamoni-banerjee",
    changes: [
      { kind: "text", field: "bio", from: "Grade-I , Rajendra", to: "Grade-I, Rajendra", why: "punctuation" },
      { kind: "text", field: "bio", from: "Entrepreneurship , IIT", to: "Entrepreneurship, IIT", why: "punctuation" }
    ]
  },
  {
    entityType: "Person",
    key: "ankur-kumar-das",
    changes: [
      { kind: "text", field: "bio", from: "in 3D modeling,", to: "in 3D modelling,", why: "British spelling, as the rest of the site" },
      { kind: "text", field: "bio", from: "industrial mold design", to: "industrial mould design", why: "British spelling, as the rest of the site" },
      { kind: "text", field: "bio", from: "with functional aesthetics", to: "with functional aesthetics.", why: "punctuation" },
      { kind: "rich", field: "bioRich", from: "Overseen industrial", to: "Oversaw industrial", why: "tense, to match the rest of the list" },
      { kind: "rich", field: "bioRich", from: "mold making, manufacturing", to: "mould making, manufacturing", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "executed 3D modeling", to: "executed 3D modelling", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "Industrial mold design", to: "Industrial mould design", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "Visualization & Brand", to: "Visualisation & Brand", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "3D modeling, rendering", to: "3D modelling, rendering", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "and collateral design", to: "and collateral design.", why: "consistency within the record" }
    ]
  },
  {
    entityType: "Person",
    key: "subhrima-bandyopadhyay",
    changes: [
      { kind: "rich", field: "bioRich", from: "transcribing and have also assisted", to: "transcribing and has also assisted", why: "agreement" },
      { kind: "text", field: "bio", from: "transcribing and have also assisted in various ongoing res", to: "transcribing and has also assisted in various ongoing researches and projects.", why: "cut off mid-word at 600 characters by an import; finished in the words of her full biography" }
    ]
  },
  {
    entityType: "Person",
    key: "jibesh-patra",
    changes: [
      { kind: "text", field: "bio", from: "Professor,  Computer", to: "Professor, Computer", why: "punctuation" },
      { kind: "text", field: "bio", from: "Engineering,  IIT KGP", to: "Engineering, IIT KGP", why: "punctuation" }
    ]
  },
  {
    entityType: "Person",
    key: "prof-jitendra-mahakud",
    changes: [
      { kind: "text", field: "bio", from: "Professor,  Humanities", to: "Professor, Humanities", why: "punctuation" }
    ]
  },
  {
    entityType: "Person",
    key: "prof-anandaroop-bhattacharya",
    changes: [
      { kind: "text", field: "bio", from: "Professor,  Mechanical", to: "Professor, Mechanical", why: "punctuation" }
    ]
  },
  {
    entityType: "Person",
    key: "saurav-kumar",
    changes: [
      { kind: "text", field: "bio", from: "3D rendering and visualization", to: "3D rendering and visualisation", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "represent, analyze, simulate", to: "represent, analyse, simulate", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "3D rendering and visualization", to: "3D rendering and visualisation", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "interactive visualization", to: "interactive visualisation", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "digitizing, visualizing", to: "digitising, visualising", why: "British spelling, as the rest of the site" }
    ]
  },
  {
    entityType: "Person",
    key: "arindom-aich",
    changes: [
      { kind: "rich", field: "bioRich", from: "September 2024 – June, 2026", to: "September 2024 – June 2026", why: "consistency within the record" },
      { kind: "rich", field: "bioRich", from: "AI assisted fashion", to: "AI-assisted fashion", why: "punctuation" },
      { kind: "rich", field: "bioRich", from: "try on the cloths", to: "try on the clothes", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "the users request", to: "the users’ request", why: "punctuation" },
      { kind: "rich", field: "bioRich", from: "ACHIEVEMENTS", to: "ACHIEVEMENTS:", why: "consistency within the record" },
      { kind: "rich", field: "bioRich", from: "organized by", to: "organised by", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "PROFESSIONAL STRENGTHS", to: "PROFESSIONAL STRENGTHS:", why: "consistency within the record" },
      { kind: "rich", field: "bioRich", from: "Centre of Excellence for the Unified AI-Enabled", to: "Centre of Excellence for Unified AI-Enabled", why: "the Centre's name, as the site settings give it" }
    ]
  },
  {
    entityType: "Person",
    key: "jishan-aich",
    changes: [
      { kind: "rich", field: "bioRich", from: "I am Jishan currently", to: "I am Jishan, currently", why: "punctuation" },
      { kind: "rich", field: "bioRich", from: "Craft Ecosystem", to: "Craft Ecosystem.", why: "punctuation" }
    ]
  },
  {
    entityType: "Person",
    key: "subham-mondal",
    changes: [
      { kind: "rich", field: "bioRich", from: "a practicing visual artist", to: "a practising visual artist", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "has been practicing art", to: "has been practising art", why: "British spelling, as the rest of the site" },
      { kind: "drop", field: "bioRich", text: "Certainly. I have converted it into third person while keeping all the information and meaning intact.", why: "a note from whoever rewrote the biography, pasted in above it by mistake" }
    ]
  },
  {
    entityType: "Person",
    key: "abhilash-a-b",
    changes: [
      { kind: "set", field: "researchInterests", from: ["Artificial Intelligence","Machine Learning","Deep Learning","Large Language Models (LLM)"], to: ["Artificial Intelligence","Machine Learning","Deep Learning","Large Language Models (LLMs)"], why: "agreement" }
    ]
  },
  {
    entityType: "Person",
    key: "kumarjit-ray",
    changes: [
      { kind: "set", field: "researchInterests", from: ["Software-Defined Networking (SDN)","Internet of Things (IoT)","Edge–Fog–Cloud Computing","Digital Twins","and Low-Power Wide-Area Networks (LPWAN)","particularly LoRa."], to: ["Software-Defined Networking (SDN)","Internet of Things (IoT)","Edge–Fog–Cloud Computing","Digital Twins","Low-Power Wide-Area Networks (LPWAN), particularly LoRa"], why: "research interests split on commas or carrying a sentence's \"and\" and full stop, so a chip read \"and Responsible AI.\"" },
      { kind: "unlink", field: "bioRich", text: "M.Tech", href: "http://M.Tech", why: "a link the editor made by itself from a degree name" },
      { kind: "unlink", field: "bioRich", text: "B.Tech", href: "http://B.Tech", why: "a link the editor made by itself from a degree name" }
    ]
  },
  {
    entityType: "Person",
    key: "n-c-deepika",
    changes: [
      { kind: "set", field: "researchInterests", from: ["Machine Learning","Deep Learning","Large Language Models (LLMs)","Agentic AI","and Responsible AI."], to: ["Machine Learning","Deep Learning","Large Language Models (LLMs)","Agentic AI","Responsible AI"], why: "research interests split on commas or carrying a sentence's \"and\" and full stop, so a chip read \"and Responsible AI.\"" },
      { kind: "unlink", field: "bioRich", text: "M.Tech", href: "http://M.Tech", why: "a link the editor made by itself from a degree name" },
      { kind: "unlink", field: "bioRich", text: "B.Tech", href: "http://B.Tech", why: "a link the editor made by itself from a degree name" }
    ]
  },
  {
    entityType: "Person",
    key: "subhadeep-ghosh",
    changes: [
      { kind: "set", field: "researchInterests", from: ["Artificial Intelligence","Machine Learning","Deep Learning","Large Language Models (LLMs)","Natural Language Processing (NLP)","Retrieval-Augmented Generation (RAG)","Intelligent Tutoring Systems","and AI-driven Digital Learning."], to: ["Artificial Intelligence","Machine Learning","Deep Learning","Large Language Models (LLMs)","Natural Language Processing (NLP)","Retrieval-Augmented Generation (RAG)","Intelligent Tutoring Systems","AI-driven Digital Learning"], why: "research interests split on commas or carrying a sentence's \"and\" and full stop, so a chip read \"and Responsible AI.\"" }
    ]
  }
];

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Record<string, number> = {};
  const record = (outcome: Outcome) => {
    tally[outcome] = (tally[outcome] ?? 0) + 1;
  };

  console.log("\n1. Articles");
  const base = Date.now();
  for (const [index, article] of ARTICLES.entries()) record(await publishArticle(article, new Date(base + index * 1000)));

  console.log("\n2. The fourth workshop's event");
  record(await rewriteFourthEvent());

  console.log("\n3 and 4. Event details, and the grammar and copy pass");
  for (const fix of FIXES) record(await applyFix(fix));

  console.log(`\nrecords: ${JSON.stringify(tally)}`);

  if (APPLY && (tally.changed ?? 0) > 0) {
    const result = await reindexAll();
    console.log(`search index rebuilt: ${result.indexed} documents ${JSON.stringify(result.byType)}`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([prisma.$disconnect(), appPrisma.$disconnect()]));
