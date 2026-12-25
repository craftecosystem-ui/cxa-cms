/**
 * The four Toolkit Workshops as the Field Repository records them, their photographs, the Dabu craft, and
 * a grammar and copy pass over the site's published text, recorded here so they are reviewable and can be
 * read back later.
 *
 *   npx tsx scripts/content-2026-12-24-workshops-and-copy.ts --pictures <folder>            # preview: writes nothing
 *   npx tsx scripts/content-2026-12-24-workshops-and-copy.ts --pictures <folder> --apply    # writes, then rebuilds the search index
 *
 * Reads DATABASE_URL, and the media library's storage (S3_*), from the environment. ⚠ `.env` here is the
 * LOCAL database; pass production's URL on the command line to write there. Public pages pick the
 * changes up on their five-minute refresh; nothing here can mark Next's cache stale from outside the app,
 * which is also all scripts/fix-content-2026-12-24.ts does.
 *
 * THE PHOTOGRAPHS ARE NOT IN THIS REPOSITORY. `--pictures` names the folder they were handed over in;
 * every file is checked against the hash below before the first is stored, and an apply that cannot read
 * all of them writes nothing at all. Once they are in the library, later runs do not need the folder.
 *
 * RUN scripts/fix-content-2026-12-24.ts FIRST. This builds on what it leaves: the fourth workshop's event
 * without its "Upcoming event" subtitle. Run before it, the event is reported as edited and left alone.
 *
 * What it changes, and why:
 *
 *  0. The workshops' photographs, chosen from each workshop's APPROVED photographs in the Field Repository,
 *     are imported into the media library as the studio's importers do: probed, the smaller versions made,
 *     alt text and a caption written, credited to the "Field Repository, IIT Kharagpur", and an UPLOAD
 *     entry in the audit log. A caption names an artisan only where the record links the photograph to
 *     them. No photograph shows an identity document, a phone number or a screen.
 *  1. The albums. The 1st and 2nd workshops' albums held pictures cut from the 1st workshop's report
 *     (Picture4 to Picture14): small, two of them collages. They leave the albums (not the library) for
 *     the workshops' own photographs. The 3rd workshop's poster, filed in the 1st workshop's album, moves
 *     to a new album for the 3rd workshop, and the 4th workshop gets one too.
 *  2. The 3rd workshop's event, which the site never had: 14–23 September 2026, at the Rajendra Mishra
 *     School of Engineering Entrepreneurship, as the workshop record states.
 *  3. The Dabu craft, a draft with no text, is completed from the 2nd workshop's records (the process Om
 *     Prakash Chhipa demonstrated, his tools and his words) and published, which brings up its link to
 *     the craft's science page on KalaVigyan. Its pictures' captions follow the process record's steps.
 *  4. Four articles, PUBLISHED, one for each Toolkit Workshop. The site had one article, the third
 *     workshop's announcement, written before the workshop; it gains a link to the new report. Every figure
 *     is read from the workshops' APPROVED records on 2026-12-24. Artisans are named with their craft and
 *     their district or state, as the records give them, and nothing closer. The quotations are from
 *     APPROVED interview sessions, in the words of the session's approved translation, attributed to the
 *     artisan the session records; no artisan's consent on file refuses sharing. `publishedAt` is the
 *     moment the script applies, a second apart in workshop order so the fourth leads the newsroom.
 *  5. The fourth workshop's event says what happened, with its dates and venue as the workshop record
 *     states them, the map point the first workshop's event gives for the same building, and a cover from
 *     its album.
 *  6. Event details nobody entered. All three events show "Capacity: 0 places", and the second's map link
 *     opens at 0, 0. Neither is a fact: the capacity is cleared on all three, and the second's map point
 *     is cleared, which removes the link.
 *  7. The grammar and copy pass (FIXES below): plain errors in grammar, spelling, punctuation, agreement,
 *     tense and consistency, in British/Indian English, with each author's wording otherwise kept. Names
 *     are spelt as their owners spell them: the Centre's as its site settings give it, the Rajendra Mishra
 *     School of Engineering Entrepreneurship as IIT Kharagpur does, the workshop series as the Centre's
 *     posters do (Shristi O Anusandhan) and Muse India as the journal does. Five people's biographies
 *     carried ten links the editor made by itself from degree names ("B.Sc" linked to http://B.Sc); the
 *     links are removed and the words kept. Two research-area summaries were cut off mid-word by an import;
 *     one is completed, the other ends at the last word before the cut. One biography summary was cut off
 *     the same way; it is finished in the words of the full biography. One biography opened with a note
 *     pasted in by whoever rewrote it; that paragraph is removed. One was a pasted CV; it becomes a short
 *     biography in the third person, keeping the CV's facts. Research interests that an import had split
 *     on commas are joined back into the items they were written as. The posters' alt text gives their
 *     dates as the rest of the site writes dates.
 *  8. The journal publication, the Muse India feature "Craft as Art, Knowledge and Livelihood", is
 *     checked against the journal's own pages (museindia.com, Issue 130, Nov-Dec 2026). Its author line
 *     lists every contributor the feature prints, in the order of its contents and spelt as each piece's
 *     byline gives the name; it gains its issue number; an abstract that repeated the title and keywords
 *     that were the title cut at its commas are cleared, since the journal prints neither; and the
 *     Centre authors linked to their profiles are put in the printed order.
 *
 * EVERY CHANGE NAMES WHAT IT EXPECTS TO FIND. A record already in its new state is skipped, so a second
 * run does nothing; a record holding anything else has been edited since this was written, and it is
 * left alone and reported rather than overwritten. An address already taken by anything other than the
 * record itself is reported and not written. Each record's change and its audit entry (before and after)
 * share one transaction.
 */

// First: loads .env before anything below reads the environment (see scripts/db.ts).
import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { or, type MutationUpdateInput } from "@prisma/orm-postgres/orm-client";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import type { Contract } from "../prisma/contract.d";
import { mutateWithHistory } from "../lib/audit";
import type { DbClient } from "../lib/database";
import { storageConfigured } from "../lib/env";
import { parseRichText, richTextToPlainText } from "../lib/richtext";
import { deleteObjects, putObject } from "../lib/storage/client";
import { generateDerivatives, probeImage } from "../lib/storage/derivatives";
import { buildObjectKey } from "../lib/storage/keys";
import { readingMinutes } from "../lib/utils";
import { reindexAll } from "../lib/search/index";
// The index is rebuilt through the app's own client (lib/db), a second pool to close at the end.
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-24-workshops-and-copy.ts (operator script)";

type Outcome = "changed" | "done" | "conflict" | "missing";

function show(value: unknown): string {
  return value === null || value === undefined ? "(empty)" : JSON.stringify(value);
}

/**
 * A row as the studio's audit writer stores it (`redact` in lib/audit.ts): empty columns left out, so the
 * entry reads, and rolls back from the audit page, as the studio's own entries do.
 */
function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

/**
 * The row an update wrote. Prisma 7's `update` threw (P2025) for a row that had gone, which rolled the
 * record's transaction back and stopped the run; Prisma 8's `updateFirst` answers null, so this throws in
 * its place.
 */
function written<Row>(what: string, row: Row | null): Row {
  if (row === null) throw new Error(`${what} is no longer there to update.`);
  return row;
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
const EVENT_3 = "/events/the-3rd-toolkit-workshop";
const EVENT_4 = "/events/the-4th-toolkit-workshop";
const ALBUM_1 = "/gallery/the-first-craft-toolkit-workshop-srishti-o-anusandhan";
const FILM_1 = "/gallery/first-workshop-shrishti-o-anusandhan";
const ALBUM_2 = "/gallery/second-workshop-on-cane-bamboo-craft-and-hand-block-printing";
const ALBUM_3 = "/gallery/third-workshop-on-mud-based-craft-traditions";
const ALBUM_4 = "/gallery/fourth-workshop-on-stone-craft-traditions";
const REPORT_1 = "/publications/the-first-craft-toolkit-workshop-srishti-o-anusandhan";
const REPORT_2 = "/publications/the-second-craft-toolkit-workshop-srishti-o-anusandhan";
const ANNOUNCEMENT_3 = "/news/shristi-o-anusandhan-3rd-toolkit-workshop-on-mud-based-craft-traditions";
const DABU = "/craft-explorer/dabu-hand-block-printing";

const ARTICLE_3_SLUG = "the-3rd-toolkit-workshop-documented-five-mud-based-craft-traditions";
const ARTICLE_3_TITLE = "The 3rd Toolkit Workshop documented five mud-based craft traditions";
const ARTICLE_3 = `/news/${ARTICLE_3_SLUG}`;
const ARTICLE_4_SLUG = "the-4th-toolkit-workshop-documented-stone-carving-and-inlay-traditions";
const ARTICLE_4_TITLE = "The 4th Toolkit Workshop documented stone carving and inlay traditions";
const ARTICLE_4 = `/news/${ARTICLE_4_SLUG}`;

/** Words an artisan said in a recorded interview session, as the session's approved translation gives them. */
function quote(words: string, speaker: string): DocNode {
  return {
    type: "blockquote",
    content: [p(words), { type: "attribution", content: [{ type: "text", text: speaker }] }]
  };
}

/**
 * A picture in the media library: one already there, by id, or one of the workshops' photographs this
 * script imports (section 0), by its file name, resolved when the script runs.
 */
type CoverRef = { asset: string; name: string } | { picture: string; name: string } | null;

// ─────────────────────────────────────────────────────────────────────────────
// 4. The four articles
// ─────────────────────────────────────────────────────────────────────────────

interface Article {
  slug: string;
  title: string;
  excerpt: string;
  cover: CoverRef;
  body: DocNode;
}

const ARTICLES: readonly Article[] = [
  {
    slug: "the-1st-toolkit-workshop-documented-six-wood-carving-traditions",
    title: "The 1st Toolkit Workshop documented six wood carving traditions",
    excerpt:
      "From 25 March to 2 April 2026, fourteen artisans of six wood carving traditions worked at IIT Kharagpur while the Centre recorded their tools, materials and processes. This is what the record now holds.",
    cover: { asset: "cmtk298l00001ig047z84u4f2", name: "1ST TOOLKIT WORKSHOP.jpg (the workshop's poster)" },
    body: doc(
      p(
        "The first Toolkit Workshop of Shristi O Anusandhan, on the wood carving traditions of India, was held at IIT Kharagpur from 25 March to 2 April 2026. It was organised by the ",
        `${CENTRE}, IIT Kharagpur, and sponsored by the ${DCH}.`
      ),
      h2("The artisans"),
      p("Fourteen artisans of six traditions took part:"),
      ul(
        ["Khatamband, the geometric wooden ceilings of Srinagar, Jammu and Kashmir: Dildar Ahmad Najar, Umar Fayaz Shah and Umer Rasheed Sofi;"],
        ["Kallakurichi wood carving, from Kallakurichi in Tamil Nadu: R Sakthivel, Rajkumar M and Suriyaprakash B;"],
        ["Udayagiri wooden cutlery, from SPSR Nellore in Andhra Pradesh: Shaik Aliya, Shaik Ghousiya Begum and Shaik Rahimummisa;"],
        ["Delhi wood carving: Bidyut Bhaskar, of Delhi;"],
        ["Odisha wood carving: Pradyumna Moharana of Cuttack and Ashok Kumar Mohapatra of Puri;"],
        ["bamboo root carving, from West Tripura: Arjun Das and Kartik Shil."]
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
          "six step-by-step process records, one for each tradition: Bidyut Bhaskar carving a decorated elephant figure, Dildar Ahmad Najar making a Khatamband ceiling panel, Pradyumna Moharana carving a Ganesha idol, Suriyaprakash B carving a murti, Kartik Shil carving a bamboo root figure, and Shaik Aliya making a carved spoon with nakshi openwork;"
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
    cover: { asset: "cmtk2xkq40001ik04e838awct", name: "2ND WORKSHOP WORKSHOP.jpg (the workshop's flyer)" },
    body: doc(
      p(
        "The second Toolkit Workshop of Shristi O Anusandhan, on cane and bamboo craft and hand block printing, was held from 17 to 27 June 2026 in the ABIF Building, IIT Kharagpur, where the Centre is based. It was organised by the ",
        `${CENTRE}, IIT Kharagpur, in collaboration with the ${DCH}.`
      ),
      h2("The artisans"),
      p("Sixteen artisans came from six states:"),
      ul(
        ["Dabu hand block printing: Om Prakash Chhipa of Chittorgarh and Ramjan of Balotra, Rajasthan;"],
        ["Bagru hand block printing: Giriraj Prasad Chhipa and Sanjay Chhipa, of Jaipur, Rajasthan;"],
        ["Sanganeri hand block printing: Madan Mohan Choudhry, of Jaipur;"],
        ["Kutch Ajrakh: Khatri Ibrahim Isha, of Kachchh, Gujarat;"],
        ["Machilipatnam Kalamkari: Karocharla Vamsi, of Krishna district, Andhra Pradesh;"],
        ["Bareilly cane and bamboo craft: Md. Nadeem, Md. Zubair Akhtar and Rajesh Kumar, of Bareilly, Uttar Pradesh;"],
        ["Uttarakhand Ringal craft: Heera Singh of Bageshwar and Ankit Shah of Rudraprayag;"],
        [
          "cane and bamboo craft: Manoj Ram and Vikram Lal of Almora and Kavindra S. H. Bisht of Dehradun, in Uttarakhand, and Rashpal Singh Billoria of Jammu, Jammu and Kashmir."
        ]
      ),
      p(
        "Researchers held 36 recorded interview sessions with the artisans, most of them in Hindi, and documented their tools, materials and processes in photographs and video. Three of the artisans, in their own words, translated from Hindi:"
      ),
      quote(
        "Among them, the main things are making dabu, the printing, and the indigo that we do. These three processes are important. Without them, there is nothing in these things.",
        "Om Prakash Chhipa, Dabu hand block printing"
      ),
      quote(
        "No matter how much they copy, there will always be a clear differentiation between screen and hand block.",
        "Madan Mohan Choudhry, Sanganeri hand block printing"
      ),
      quote(
        "My dranti (sickle) is the main thing. … This has been handed down from grandfathers and great-grandfathers.",
        "Heera Singh, Uttarakhand Ringal craft"
      ),
      h2("What the record holds"),
      p("As of December 2026, the workshop’s records in the Field Repository hold:"),
      ul(
        ["323 audio recordings from the interview sessions;"],
        ["74 documented tools;"],
        ["17 documented objects, from raw materials and samples to finished pieces;"],
        [
          "four step-by-step process records: preparing the bamboo, building the structure of a basket, fanti making, and making the soil paste for ",
          link("Dabu printing", DABU),
          ";"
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
        " are in the Gallery. The Craft Explorer has a page on ",
        link("Dabu hand block printing", DABU),
        ", as Om Prakash Chhipa demonstrated it."
      )
    )
  },
  {
    slug: ARTICLE_3_SLUG,
    title: ARTICLE_3_TITLE,
    excerpt:
      "Fifteen artisans of terracotta, clay dolls, blue pottery, black pottery and Lippan mud-and-mirror work were at IIT Kharagpur from 14 to 23 September 2026. This is what the Centre recorded.",
    cover: { asset: "cmtskvfxl0001jr04ioj3tpf5", name: "the third workshop's poster" },
    body: doc(
      p(
        `The third Toolkit Workshop of Shristi O Anusandhan, on the mud-based craft traditions of India, was held from 14 to 23 September 2026 at the ${RMSOEE}. It was organised by the `,
        `${CENTRE}, IIT Kharagpur, in collaboration with the ${DCH}.`
      ),
      h2("The artisans"),
      p("Fifteen artisans of five traditions came from four states:"),
      ul(
        ["Krishnanagar terracotta: Dhiren Chandra Pal of Bankura, and Biplab Pal, Dipankar Kundu and Shantu Roy of Nadia, West Bengal;"],
        ["Ghurni clay doll craft: Satyajit Pal and Shibu Biswas, of Nadia;"],
        ["Jaipur blue pottery: Manisha Verma, Nandkishor Kumawat and Reena Parajapati, of Jaipur, Rajasthan;"],
        ["Nizamabad black pottery: Deepak Prajapati, Vikash Prajapati and Vivek Kumar Prajapati, of Azamgarh, Uttar Pradesh;"],
        ["Lippan mud-and-mirror work: Monika Thacker and Priya Jethwa of Kachchh, and Nayanaben Rajendrabhai Bamaniya of Gir Somnath, Gujarat."]
      ),
      p(
        "Researchers held 19 recorded interview sessions with the artisans between 16 and 23 September, in Hindi and Bengali, and documented the crafts’ tools, objects and processes in photographs and video. Asked whether meeting so many other artists at the workshop had helped him, Shantu Roy spoke of the potter’s wheel, in words translated from Bengali:"
      ),
      quote(
        "Certainly, so many people, so many artisans have come here. Even though I have come here with an art background, … I am learning a great deal from them about their techniques. … I didn’t know the chak [the potter’s wheel] before, now I have mastered the chak work a bit. I learnt it from them. Who else besides a potter could have taught me this?",
        "Shantu Roy, Krishnanagar terracotta"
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
      p(
        "The workshop’s ",
        link("event page", EVENT_3),
        " gives its dates and venue, and its ",
        link("photographs", ALBUM_3),
        " are in the Gallery. It was announced on this site in September; ",
        link("that article", ANNOUNCEMENT_3),
        " has the original call."
      )
    )
  },
  {
    slug: ARTICLE_4_SLUG,
    title: ARTICLE_4_TITLE,
    excerpt:
      "From 12 to 23 November 2026, thirteen artisans of India’s stone carving and inlay traditions worked at IIT Kharagpur while the Centre recorded their tools, materials and processes.",
    cover: { picture: "w4-01.jpg", name: "the fourth workshop's album cover" },
    body: doc(
      p(
        `The fourth Toolkit Workshop of Shristi O Anusandhan, on the stone craft traditions of India, was held from 12 to 23 November 2026 at the ${RMSOEE}. It was organised by the `,
        `${CENTRE}, IIT Kharagpur, in collaboration with the ${DCH}.`
      ),
      h2("The artisans"),
      p(
        "Thirteen artisans took part. The workshop brought together master artisans of Varanasi soft stone jali work and Agra marble inlay from Uttar Pradesh, Mahabalipuram stone sculpture from Tamil Nadu, Konark stone carving from Odisha, the agates of Cambay from Gujarat, and the stone carving traditions of Meghalaya and of Mysuru in Karnataka."
      ),
      p("The Centre’s records document the work of ten of them:"),
      ul(
        ["Agra marble inlay: Fahim and Moin Khan, of Agra, Uttar Pradesh;"],
        ["Varanasi soft stone jali work: Aadarsh Kr. Maurya, Rajesh Yadav and Uday Pratap Maurya, of Varanasi, Uttar Pradesh;"],
        ["Konark stone carving: Draupadi Gedi of Baleshwar and Jambeswar Behera of Puri, Odisha;"],
        ["Puri soft stone carving: Ashok Kumar Mohapatra, of Puri;"],
        ["Mahabalipuram stone sculpture: Mathivanan, of Kanchipuram, Tamil Nadu;"],
        ["Mysuru stone carving: Sandesh P, of Mysuru, Karnataka."]
      ),
      p("Khargeswar, Mansuri Mohammad Yaasin and Jamesdonald Kharsyntiew also took part."),
      p(
        "Researchers held 17 recorded interview sessions between 13 and 16 November, in Hindi, English and Odia. Alongside the interviews, the artisans’ tools, finished pieces and methods were documented in photographs and video. Two of the artisans, in their own words:"
      ),
      quote(
        "No matter how advanced the latest machine you bring in, handwork remains handwork.",
        "Fahim, Agra marble inlay (translated from Hindi)"
      ),
      quote(
        "The youth are not learning the craft; and those who do learn give up because of stone dust inhalation, stone procurement crises, and similar problems.",
        "Draupadi Gedi, Konark stone carving (translated from Odia)"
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
      p(
        "The workshop’s dates and venue are on its ",
        link("event page", EVENT_4),
        ", and its ",
        link("photographs", ALBUM_4),
        " are in the Gallery."
      )
    )
  }
];

// ─────────────────────────────────────────────────────────────────────────────
// Links between the records this script creates
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Pages this run creates, as `section/slug`. A preview writes none of them, so a later section's link
 * to one counts as live once the section that creates it has said it would; an apply has written each
 * by the time a later section links to it.
 */
const PLANNED = new Set<string>();

/** Every internal link an article or the event body carries, so none is written pointing nowhere. */
function linksOf(node: DocNode, into: string[] = []): string[] {
  for (const mark of node.marks ?? []) {
    const href = mark.attrs?.href;
    if (mark.type === "link" && typeof href === "string") into.push(href);
  }
  for (const child of node.content ?? []) linksOf(child, into);
  return into;
}

async function linkProblems(tx: DbClient, hrefs: readonly string[]): Promise<string[]> {
  const problems: string[] = [];
  for (const href of hrefs) {
    const [, section, slug] = href.split("/");
    if (!slug) {
      problems.push(href);
      continue;
    }
    if (PLANNED.has(`${section}/${slug}`)) continue;
    const live = { slug, status: "PUBLISHED" as const, deletedAt: null };
    const orm = tx.orm.public;
    const found =
      section === "events"
        ? (await orm.CoeEvent.where(live).aggregate((rows) => ({ n: rows.count() }))).n
        : section === "gallery"
          ? (await orm.GalleryAlbum.where(live).aggregate((rows) => ({ n: rows.count() }))).n
          : section === "publications"
            ? (await orm.Publication.where(live).aggregate((rows) => ({ n: rows.count() }))).n
            : section === "news"
              ? (await orm.Post.where(live).aggregate((rows) => ({ n: rows.count() }))).n
              : section === "craft-explorer"
                ? (await orm.Craft.where(live).aggregate((rows) => ({ n: rows.count() }))).n
                : 0;
    if (found !== 1) problems.push(href);
  }
  return problems;
}

function plainText(body: DocNode): string {
  return richTextToPlainText(parseRichText(body));
}

// ─────────────────────────────────────────────────────────────────────────────
// 0. The workshops' photographs
// ─────────────────────────────────────────────────────────────────────────────

type AlbumKey = "w1" | "w2" | "w3" | "w4";

interface Picture {
  /** Its name in the folder passed with --pictures, and the last part of its identity tag. */
  file: string;
  /** Of the file's bytes, which is also the checksum the media library stores. */
  sha256: string;
  bytes: number;
  album: AlbumKey;
  caption: string;
  alt: string;
}

/**
 * The photographs chosen from each workshop's APPROVED records in the Field Repository, in album order.
 * The files are not in this repository: they are handed to the script with --pictures, and each is
 * checked against its hash before anything is stored. EXIF is stripped, so no camera position or device
 * travels with them. A caption names an artisan only where the record links the photograph to them,
 * and places go no closer than the district.
 */
const PICTURES: readonly Picture[] = [
  { file: "w1-01.jpg", sha256: "5ffaf89eb9f155d3ad61cf932cb123352ceec7884d543fb1a9049c9f2c66283c", bytes: 264354, album: "w1", caption: "Khatamband artisans at work, smoothing joint pieces with a jari ka randa plane", alt: "A bearded man sits cross-legged on a patterned rug, running a hand plane along a strip of pale wood; star-shaped wooden pieces lie at his feet" },
  { file: "w1-02.jpg", sha256: "1f04957789683736669a50df86dd209486446b30eb3aa911a3e51ce083c8627e", bytes: 682689, album: "w1", caption: "A star rosette Khatamband medallion, by Dildar Ahmad Najar", alt: "A pale wooden medallion of six carved floral tiles framed by moulded strips round a central star, propped against a pink wall beside a lawn" },
  { file: "w1-03.jpg", sha256: "c1061b89e1e40f9423a0544e43755d23f2aef95ad0800c6c9645f3d6480c3bc5", bytes: 241633, album: "w1", caption: "Angle cutting with a zaaban bari saw, on planks marked out for Khatamband pieces", alt: "Hands draw a broad handsaw across a pencil-marked plank, with carved hexagonal tiles and offcuts spread over a rug beside it" },
  { file: "w1-04.jpg", sha256: "0f26515a1013cd6b4d85d6c047562c91d4ac2200ed7a547c31c095ac71a6d5f0", bytes: 614465, album: "w1", caption: "A goddess face carved in bamboo root, by Arjun Das", alt: "A serene face carved into a pale bamboo root, its wiry root fibres left standing like a crown of hair, laid on a dark table by grass" },
  { file: "w1-05.jpg", sha256: "db2455a3194867b4c0bafe0f191e442494152632eb6ccb5f884b32077314fce1", bytes: 468443, album: "w1", caption: "A Buddha head on a turned pedestal, an Odisha wood carving by Ashok Kumar Mohapatra", alt: "A carved wooden Buddha head with tight curls, half-closed eyes and long ears, on a turned round base in bright sunlight" },
  { file: "w1-06.jpg", sha256: "0817065e330c21b7f7616e0ee28504422f176065c2cdc54dc0bfd3f6216eaf0d", bytes: 679291, album: "w1", caption: "A pair of Kallakurichi peacock brackets, by Suriyaprakash B", alt: "Two dark wooden brackets carved as mirror-image peacocks with sweeping plumed tails, laid face to face on a stone floor" },
  { file: "w1-07.jpg", sha256: "3beb82b1e400a6cc0e14ffed0bfe599878d2598c8b12544b2bb64ba977891fab", bytes: 603172, album: "w1", caption: "An elephant with a pierced jali caparison, a Delhi wood carving by Bidyut Bhaskar", alt: "A carved wooden elephant with white tusks, its back draped in a deep openwork cloth of leaves and vines, on a worn table" },
  { file: "w1-08.jpg", sha256: "06e4ed5b5b2a7193fd8df374eff2f91a9c46c3728aea3279df7db86391191b79", bytes: 546804, album: "w1", caption: "A fish-shaped wooden dish from Udayagiri, by Shaik Ghousiya Begum", alt: "A smooth, light wooden dish shaped like a fish, with a hole for an eye and a forked tail, on a dark scratched tabletop" },
  { file: "w1-09.jpg", sha256: "678828ee3b1d2eefa8a4b8500fbdb5c39bc87a5edf1a7798e7f0ea941e63e414", bytes: 420098, album: "w1", caption: "A stylised musician with a cymbal, by Pradyumna Moharana", alt: "A slender, simplified wooden figure bending over a large round cymbal, standing on a black base outdoors against a lawn and blue sky" },
  { file: "w1-10.jpg", sha256: "47eff5d6b6d147ee4f4c37f58cff952e2be273e6544e3f9f332622584a3c9cb8", bytes: 672556, album: "w1", caption: "Radha and Krishna in polished bamboo root, by Kartik Shil", alt: "Radha and Krishna carved side by side in glossy golden bamboo root, Krishna playing a flute, framed by a halo of rough root fibres" },
  { file: "w1-11.jpg", sha256: "e48eee0b4afe85eed73b5f73a13dd1af09217e31d83702a1351713198b684e10", bytes: 523711, album: "w1", caption: "Hexagonal Khatamband tiles with jointing strips, by Umar Fayaz Shah", alt: "Five pale hexagonal wooden tiles, each carved with a six-petal flower, fitted round grooved jointing strips on a dark table" },
  { file: "w1-12.jpg", sha256: "75b6ec8ac09918539f0a31310a63321ccf39145783a6ce40a4b8c594d5179f01", bytes: 974025, album: "w1", caption: "A Kallakurichi bracket panel of Vinayaki on a hamsa, by Suriyaprakash B", alt: "An unpolished pale wooden panel carved with an elephant-headed goddess whose lower body forms a swan with a curling tail, on a table" },
  { file: "w1-13.jpg", sha256: "1b712a4d1bf77ba3f1d779b8d234551f5417c59f98fddec12a049967d04ff9b1", bytes: 453280, album: "w1", caption: "A bone-inlaid oval trinket box, by Bidyut Bhaskar", alt: "An oval box covered in cream bone panels with fine metal lines radiating from a central disc, closed by a decorative metal clasp" },
  { file: "w1-15.jpg", sha256: "bb79c7d80878f52a6c1a754fa311688f83c31215139af9b071a80cc40e576763", bytes: 607924, album: "w1", caption: "A Shiva face bust in bamboo root, by Arjun Das", alt: "A calm face of Shiva with a snake by one ear and markings on the brow, carved in pale bamboo root fringed with root fibres" },
  { file: "w1-16.jpg", sha256: "c9216d852b130b3c6820446486335da3c122b735912c8969476a6123b376b0ec", bytes: 609678, album: "w1", caption: "A four-armed seated Ganesha, an Odisha wood carving by Pradyumna Moharana", alt: "A pale, finely carved four-armed Ganesha seated on a carved base before a leafy halo, lit by bright sun on a wooden table" },
  { file: "w1-17.jpg", sha256: "5fc34145ff922f33754459635190198f61ad65f0711b7f4ea47194ef623af66d", bytes: 1203074, album: "w1", caption: "A four-piece wooden cutlery set from Udayagiri, by Shaik Rahimummisa", alt: "A pale wooden knife, fork, butter knife and spoon with carved twisted handles, laid in a row on a wood-grain surface" },
  { file: "w1-18.jpg", sha256: "0fe7bfcf24a3966fad0466253bb38a2fef47f7078570976d2460aee07f1b14fc", bytes: 393776, album: "w1", caption: "Thiruvalluvar seated, a Kallakurichi carving by Rajkumar M", alt: "A polished brown wooden figure of a bearded sage with his hair in a knot, seated cross-legged holding a stylus and palm-leaf book" },
  { file: "w1-19.jpg", sha256: "82634f75737f05211b78e5ec8f117cf698de28680f9dbdb02dccd92631b0ec2d", bytes: 469205, album: "w1", caption: "A crouching, roaring lion on an oval base, by Bidyut Bhaskar", alt: "A carved wooden lion with a deeply cut mane and bared teeth, crouching low on an oval wooden base on a worn table" },
  { file: "w1-20.jpg", sha256: "f34c8c16ccc84173ac0f4559133ab0c660e3041c3125ed4bd276afb6bb09e81b", bytes: 662146, album: "w1", caption: "A bamboo wall mask with a side knot, by Kartik Shil", alt: "A long golden face carved from a section of bamboo, with almond eyes, a long curved nose and a knot of root at one side" },
  { file: "w1-21.jpg", sha256: "ec860233565f17ac8f4fdc2f231e56e0d5e0cdab5b5ae870cdef329fd5805ce2", bytes: 572816, album: "w1", caption: "A Khatamband panel with grape-bunch and tulip motifs, by Umer Rasheed Sofi", alt: "A large panel of pale interlocking wooden pieces in a lattice of squares, with carved grape bunches and tulips, laid on a red rug" },
  { file: "w1-22.jpg", sha256: "9e6ee28c1dbe907d2acf1ca938a9bf5f0c96f30571f30bc9a53d1eb24162e49c", bytes: 361725, album: "w1", caption: "A four-petal flower snack dish from Udayagiri, by Shaik Ghousiya Begum", alt: "A brown wooden dish carved as four rounded petals, each a shallow hollow, on a dark table in daylight" },
  { file: "w1-23.jpg", sha256: "0a19921f53de9c631e0fb2b2328cd2045c4a90438c21c0dba272d1ebb0552157", bytes: 756727, album: "w1", caption: "A Kallakurichi relief panel of Ganesha playing the mridangam, by R Sakthivel", alt: "A golden-brown wooden panel carved in deep relief with Ganesha seated and drumming, under a decorated canopy, on a stone floor" },
  { file: "w1-24.jpg", sha256: "163e851b47ec3c2ca567fb6620814977aa02510b08850c64ab0a026d1f21320f", bytes: 565566, album: "w1", caption: "An elephant with a double-domed pavilion howdah, by Bidyut Bhaskar", alt: "A tall wooden elephant carrying a pavilion of two arched domes, its sides and howdah covered in fine openwork leaf carving" },
  { file: "w1-25.jpg", sha256: "61d130cc1c9d14bd44aa405fcfdefd2a2a688aa07c4235d9d7c96a9759a06262", bytes: 717360, album: "w1", caption: "Buddha Leela: the life of the Buddha in 15 carved scenes, by Ashok Kumar Mohapatra", alt: "A wooden shrine panel of fifteen niches in three rows, each carved with a scene from the Buddha's life, on turned feet under small domes" },
  { file: "w2-01.jpg", sha256: "6694089295e4fb6c5f1ee258e9ee24b87bb3e3722c02c909030eae8097db664f", bytes: 798650, album: "w2", caption: "Laying the base of Md. Nadeem’s Bareilly cane basket", alt: "Two men in checked shirts and lanyards kneel over a board, pressing rows of cane sticks across a cane ring to form a basket base" },
  { file: "w2-02.jpg", sha256: "2c89b7f31d77060326f426dfd309de21b7346b19abd8f1e3216645a5e84f1609", bytes: 676381, album: "w2", caption: "Natural gum and coarse powder for Giriraj Prasad Chhipa’s Bagru hand block printing, with carved blocks behind", alt: "Open palms hold amber gum pieces and pale granular powder over a plastic bag, with clay-coated carved wooden blocks on a rug behind" },
  { file: "w2-03.jpg", sha256: "5d56438b7a2ffd905d976af8591094e16fd1a61d6a80ee783baf07c5aa5d991a", bytes: 1010647, album: "w2", caption: "Md. Nadeem’s cane basket: stripping the canes", alt: "A man sits cross-legged on a rug, drawing a long cane through his hands, with bamboo poles, cane coils and tools around him" },
  { file: "w2-04.jpg", sha256: "25ff2db4653ef8a59fe25d5e2569c8da158c4f72b219b841d932476190527580", bytes: 246045, album: "w2", caption: "A carved wooden block from Om Prakash Chhipa’s Dabu hand block printing set", alt: "A dark wooden printing block carved with a large flower and a smaller leaf motif, standing on a measuring grid" },
  { file: "w2-05.jpg", sha256: "77dba7ff92f4cb3b049f095aa1d754b8314cf87db1f616c7f517e9c08adbf671", bytes: 674625, album: "w2", caption: "Md. Nadeem’s cane basket: the round cane ring, bound in thin strips", alt: "A circle of cane tightly bound with pale cane strips lies on a green plastic sheet beside secateurs and a bamboo tube" },
  { file: "w2-06.jpg", sha256: "c23b1df9180912bde926d48371a0c06b6b00a10b85cda442007d1c42f6108642", bytes: 804285, album: "w2", caption: "Gums, bark and other raw materials for Madan Mohan Choudhry’s Sanganeri hand block printing", alt: "Amber resin lumps, pale bark, two wrinkled brown nuts and clear crystals on a green sheet, beside a tub of dried roots" },
  { file: "w2-07.jpg", sha256: "a94f52e1e38b44d8dbc86a33437160c11ee94cfbf4d609f1e723b10284f1156d", bytes: 808666, album: "w2", caption: "Md. Nadeem’s cane basket: thin cane strips wound over the ring to hide the nails", alt: "Two hands wind a thin cane strip around a cane ring, with knives, pliers and loose strips on a green sheet below" },
  { file: "w2-08.jpg", sha256: "b926709b0848bc182704655174e1f7ca046ad29986625c16b5b70b65c82b4856", bytes: 553867, album: "w2", caption: "Hands at work over buckets for Sanjay Chhipa’s Bagru hand block printing", alt: "Seen from above, people crouch by red and pink buckets of milky white and dark brown liquid, their hands stirring one bucket" },
  { file: "w2-09.jpg", sha256: "8a391a8a8b6d305d9f8a7e32d1527583889d5bf032f7e25cc665a76b00cd1e65", bytes: 529916, album: "w2", caption: "Split bamboo strips for Rashpal Singh Billoria’s bamboo art", alt: "Long, flat strips of split bamboo, pale and finely grained, lie fanned out on a green sheet" },
  { file: "w2-10.jpg", sha256: "64ee3a0bde6e588933fce1f271f94a490fc49cb16da0aff13eb0ac0c2096337a", bytes: 690627, album: "w2", caption: "Md. Nadeem’s cane basket: cane sticks fixed across the ring for rigidity", alt: "A cane ring with parallel cane sticks nailed across it lies on a board beside a hammer and secateurs, a man seated behind" },
  { file: "w2-11.jpg", sha256: "a4297a31798ccb1114da82cbe2c9830d5b0cbc597d200958f86c19e07ab7c89c", bytes: 261775, album: "w2", caption: "Manjistha, or Indian madder root, among Khatri Ibrahim Isha’s Kutch Ajrakh materials", alt: "A clear jar of reddish-brown root pieces with a handwritten label reading Manjistha, standing on a green sheet" },
  { file: "w2-12.jpg", sha256: "069510578e7ae95090d20629656ce55482ed7f29b5a4b3d7d445ed02efec5055", bytes: 598673, album: "w2", caption: "Md. Nadeem’s cane basket: adding height", alt: "A man in a striped shirt sits cross-legged on a rug, fitting upright cane sticks around the ring of a basket on a board" },
  { file: "w2-13.jpg", sha256: "ce013627530610fa2b67d3d19b01d8c3173f210bcc6ec3e9169eb67b724c47a6", bytes: 482982, album: "w2", caption: "Dried flowers among Madan Mohan Choudhry’s Sanganeri dye materials", alt: "A clear tub full of dried, fuzzy flowers in cream, yellow and brown, beside a bag of orange powder" },
  { file: "w2-14.jpg", sha256: "92f8d4124e5006aeb21982b3dff40cada3d7900adac766444f97845e09143a23", bytes: 766530, album: "w2", caption: "A ringal stem and fine split strips for Ankit Shah’s Uttarakhand Ringal products", alt: "A slim olive-green ringal stem lies over a bundle of thin, pale split strips on a pink floral cushion" },
  { file: "w2-15.jpg", sha256: "5c3072200360702c83f5f831bc6e6254a1aaf4adee47f56ebeeb4535f184100e", bytes: 556255, album: "w2", caption: "A jar of indigo, labelled neel, for Ramjan’s Dabu hand block printing", alt: "A clear jar of dark blue indigo powder with a cream lid and a handwritten Hindi label, on a wooden table" },
  { file: "w2-16.jpg", sha256: "808ed3ef5e574f6562e53c2020b2582d2fca6cf410cf730112a9c65d3f0a8691", bytes: 708938, album: "w2", caption: "Two bags of raw materials, brown and bright yellow, for Sanjay Chhipa’s Bagru hand block printing", alt: "Two knotted plastic bags, one of brown powder and one of yellow-orange lumps, on cream cloth and a woven rug" },
  { file: "w2-17.jpg", sha256: "2ce09975b300571ff195c44d8e3a0ad582581e396e65a4941f39b47d9b3acdbd", bytes: 641186, album: "w2", caption: "Red-brown powder and dried roots among Madan Mohan Choudhry’s Sanganeri materials", alt: "A tub of fine red-brown powder in front of a tub of dried roots and lumps of resin, on a green sheet" },
  { file: "w2-18.jpg", sha256: "1f3c2c3dea215b8cc771e9f894607efa6fd1f63b7dd34f9462e26a52ce3ffc65", bytes: 874471, album: "w2", caption: "Md. Nadeem’s cane basket: weaving half-split cane round the sides", alt: "A man’s hands weave a thin cane strip between upright sticks around a basket on a green-covered table, tools beside it" },
  { file: "w2-19.jpg", sha256: "6a6c85137e985207626cfc425363623ba1ff2399323551cf56e98b9e6d9b45df", bytes: 865767, album: "w2", caption: "Md. Nadeem’s cane basket, almost complete, with half-split cane woven round the sides", alt: "A man seated at a table holds up a round cane basket with woven sides; a cane sunburst frame hangs on the wall behind" },
  { file: "w3-01.jpg", sha256: "1ebe0158578f4f7cd6f0f6cf0667c13515136b875df0fb14e80037064681bb44", bytes: 547977, album: "w3", caption: "Shaping the head of a clay figure set on an animal-head base", alt: "A grey-haired artisan in a white shirt holds an unfired clay figure with a ridged halo, smoothing its neck; tools stand in a jar behind" },
  { file: "w3-02.jpg", sha256: "7bb8aa9081bd64baf14a08051e40a59b691b8689d31edc864d84a206fb620e2a", bytes: 558521, album: "w3", caption: "Pressing rolled clay coils together to form part of a figure", alt: "Clay-dusted hands press rolled coils into a curved form; a figure's head, clay balls and tools stand on the bench behind" },
  { file: "w3-03.jpg", sha256: "1d83243cd6c30cef908b738fa1232fdbaf46e3cba9c156b265946c7470d73786", bytes: 605828, album: "w3", caption: "A Jaipur blue pottery mug, by Reena Parajapati", alt: "A turquoise mug painted with a large blue and yellow flower and green leaves, on a blue marbled cloth" },
  { file: "w3-04.jpg", sha256: "ea3f022c30863dfc8780f8039c3220adc2f1a486b2dc72caf129b099b24eec28", bytes: 781197, album: "w3", caption: "Nayanaben Rajendrabhai Bamaniya rolls a fine clay coil for Lippan work", alt: "A woman in a teal kurta rolls a long white clay coil on a board, beside a sketched MDF disc and a finished mirror piece" },
  { file: "w3-05.jpg", sha256: "7b42640b390aa9747f3416abf3be5f8ad7f22f56ef44f24fc2e2aa3e2267e06e", bytes: 572416, album: "w3", caption: "Adding a beaded necklace to a clay figure before firing", alt: "Clay-stained hands press small beads of clay onto a standing figure with a halo of ridged hair; wooden tools lie on the bench" },
  { file: "w3-06.jpg", sha256: "fc9ed778699f1da1f378a5445778a432006b9504ec2b72847d916ec15aaa0e0d", bytes: 950379, album: "w3", caption: "Freshly thrown pots drying before firing, for Nizamabad black pottery", alt: "Rows of unfired grey clay vases, pots and a pierced lamp dry on a ledge and on the ground outside a building" },
  { file: "w3-07.jpg", sha256: "383bc968ab32ffa098511a139ae4ad1ab62a519f0e79bba60f28706b6f4000a0", bytes: 737385, album: "w3", caption: "Throwing a pot on an electric potter's wheel", alt: "A potter sits at an electric wheel shaping a tall pot with wet hands, beside red buckets of slurry and rows of small pots" },
  { file: "w3-08.jpg", sha256: "997f39b5e6983919b99f280743f6b243e4b4220fd5b433bad464b9acc9c3a1d3", bytes: 896109, album: "w3", caption: "A Lippan mud-and-mirror wall hanging, by Priya Jethwa", alt: "A square red wall hanging with a central star in orange, pink and green relief, set with rows of small round mirrors" },
  { file: "w3-09.jpg", sha256: "69fd89cd0c594b3b637d0c357685a9bbfbac4ab1303a218e3446536dc7404e3c", bytes: 410124, album: "w3", caption: "Fitting a clay head onto the neck of a figure", alt: "Close-up of clay-stained fingers cupping a round clay head on a long tapered neck, with wire and tools behind" },
  { file: "w3-10.jpg", sha256: "9a89850aebd410b1e059e78daf4589857a104a46d5f82a1c668283ab25f63681", bytes: 599621, album: "w3", caption: "A Ghurni clay doll of a woman in a red sari", alt: "A painted clay doll of a woman in a red sari with a gold border and a green blouse, standing on a small green base" },
  { file: "w3-11.jpg", sha256: "d8ea48e352db9ecfed544bc34b373e30daa1f1d6b74f9417f6f7c041b656a937", bytes: 395291, album: "w3", caption: "Rolling clay into tapered rolls on a wooden board", alt: "Seen from above, an artisan sitting cross-legged rolls clay on a board, beside a bag of clay, wooden tools and a jug of water" },
  { file: "w3-12.jpg", sha256: "877844ab1c0b1c8c9bd5e3c6b1af7651194ec5085ba0bb7f188196f813fcbc37", bytes: 489232, album: "w3", caption: "An owl money box (gullak) in Nizamabad black pottery, by Vivek Kumar Prajapati", alt: "A glossy black egg-shaped money box painted as an owl, with orange eyes and ears and a yellow belly with a dotted spiral" },
  { file: "w3-13.jpg", sha256: "2b56724577da38aa09ef80b236f659791d26d681cf14829cffbb8f0a22d3ea8b", bytes: 697634, album: "w3", caption: "A Jaipur blue pottery pen stand, by Nandkishor Kumawat", alt: "A turquoise cylindrical pen stand painted with green and white leaves and a pink bud, on a blue marbled cloth" },
  { file: "w3-14.jpg", sha256: "17f91f22629652ce3cf9070eaff5ed2e921fed27bd446e21b71e2269afb7840c", bytes: 332359, album: "w3", caption: "Smoothing a slab of clay by hand", alt: "Seen from above, an artisan sitting cross-legged presses a round slab of grey clay flat on a plywood board" },
  { file: "w3-15.jpg", sha256: "26f9df1d535265533e864a4483acb3b19cc2807fad0b8f816f6c6f232b5b6672", bytes: 682215, album: "w3", caption: "Monika Thacker's Lippan plaque of a beach at sunset", alt: "A round relief plaque of a blue sea, sand, green hills and an orange sun, framed by a ring of small mirror triangles" },
  { file: "w3-16.jpg", sha256: "7cf0165f8eb47069f9bb1e09edcd0ae2a2b1eca197c67215913eda7ae131d76f", bytes: 550380, album: "w3", caption: "Working beside an electric potter's wheel among freshly thrown pots", alt: "An older potter sits by an electric wheel while a young man arranges small unfired pots on the floor, red buckets of water in front" },
  { file: "w3-17.jpg", sha256: "91df6c1f09e244eed75c9a972a22269e5fad7069b2528255d7e70c3e395f3dfe", bytes: 658150, album: "w3", caption: "Two artisans rolling and pinching clay", alt: "Close-up of two artisans' clay-dusted hands, one rolling a small coil in his palm, the other pinching clay, beside a bucket" },
  { file: "w3-18.jpg", sha256: "2effac443e19f59fa0c4c3c5e406f31975b1d3ad57f32b28c0eb41d3dfcc8bcb", bytes: 682227, album: "w3", caption: "A Jaipur blue pottery wall plate painted with a peacock, by Nandkishor Kumawat", alt: "A white plate painted in cobalt blue with a peacock on a branch among tall grasses and leaves, on a green sheet" },
  { file: "w3-19.jpg", sha256: "c24aacfc5486420d4075557ee9c3d475d4e25ba588dfc3b21399affceb233af1", bytes: 753422, album: "w3", caption: "Modelling a reclining figure in clay relief", alt: "An artisan in an olive shirt cuts detail into a clay relief of a reclining figure on a wooden board, using a flat tool" },
  { file: "w3-20.jpg", sha256: "44a914b7117a38b0da49646469a6cbaa627c3399b04cf5f3c3e64f1a7d657544", bytes: 495433, album: "w3", caption: "A Nizamabad black pottery figure of a musician, by Vivek Kumar Prajapati", alt: "A glossy black clay figure of a seated man in a tall turban and earrings, playing a wind instrument, on a green sheet" },
  { file: "w3-21.jpg", sha256: "4d0529e94008240cf134756ca0246eb230f345940d8bae1c1aa69e04b50bd054", bytes: 716023, album: "w3", caption: "Monika Thacker's Lippan peacock hangings, reading Shubh and Labh", alt: "Two blue peacock-shaped relief hangings set with tiny mirrors, with the words Shubh and Labh in raised gold Gujarati letters" },
  { file: "w3-22.jpg", sha256: "3eaf33ac7d8d0bbe23093c08e7fb4ec654c5feca7c25fd7738d7f31ad4e2a072", bytes: 591219, album: "w3", caption: "Shaping a small clay horse", alt: "An older artisan with a lanyard sits on the floor, smoothing the neck of a small unfired clay horse on a wooden board" },
  { file: "w3-23.jpg", sha256: "7e700649aea2760d34ed478c9286d3a7a5e143bde226a82838308cfac68bf238", bytes: 438314, album: "w3", caption: "A clay mask with a crown and textured cheeks", alt: "A long unfired clay mask with closed eyes, a narrow nose and a crown with a leaf motif, lying on a grey board" },
  { file: "w3-24.jpg", sha256: "5fa5c28447157218eb0f04398fcc113c6b694829e6a91cb6f6ba358986f8217c", bytes: 734882, album: "w3", caption: "A Jaipur blue pottery candle stand, by Manisha Verma", alt: "A yellow glazed candle holder painted with blue lotus flowers, in low sunlight on a blue cloth with other pottery behind" },
  { file: "w3-25.jpg", sha256: "bfdd4e1c29669c9baf2e67e06392779794ac27a61f7089c4accaffe903119eeb", bytes: 306374, album: "w3", caption: "Silver-white flowers on a small Nizamabad black pottery pot, by Vivek Kumar Prajapati", alt: "A small glossy black pot with a band of silver-white flowers and leaves around its shoulder, on a green sheet" },
  { file: "w3-26.jpg", sha256: "86f481567e85b80d2f9a124546fb8ceacc7f4be1cd21c7f075905c910ff9ebf5", bytes: 654483, album: "w3", caption: "A clay figure with a beaded halo and outstretched arms, set on an animal's head", alt: "An unfired grey clay figure with closed eyes, a halo of clay balls, large earrings and ribbed outstretched arms, rising from an animal's head" },
  { file: "w3-27.jpg", sha256: "ffd9ab670239f3b8949658c882826cdc8d9bf66c107ddf29b902f7bf6431032d", bytes: 961504, album: "w3", caption: "Priya Jethwa's Lippan plaque of the Centre of Excellence emblem", alt: "A round white relief plaque edged with small mirrors, showing the Centre's emblem of leaves and a hand, and the words IIT Kharagpur" },
  { file: "w3-28.jpg", sha256: "a4935ff962bfa824065bf7125d5b6a8c62738f5a0577d34cc9e37e29df858d41", bytes: 540670, album: "w3", caption: "Artisans and researchers together on the IIT Kharagpur campus", alt: "About thirty people pose in two rows before a white colonial building with arched windows and a red roof, flowering shrubs either side" },
  { file: "w4-01.jpg", sha256: "2e78fac915fb60148b1dd24874a59d9936aa43fb57c27299d71319ec73113c57", bytes: 815571, album: "w4", caption: "Soft stone jali work under an outdoor shelter: one artisan saws a block while two others shape small pieces", alt: "Three men sit on rugs under an outdoor shelter working stone; the nearest cuts a pale block with a red hacksaw beside a fan and tool boxes" },
  { file: "w4-02.jpg", sha256: "298ea3049619b3d10caabff77651634f78c8e7b737dc54a83b3009163049ebf4", bytes: 508677, album: "w4", caption: "Chisel to stone: hands guide a slim blade into a rough, pale block", alt: "Close-up of dusty hands holding a slim chisel against a rough-cut pale stone block resting on a red patterned rug" },
  { file: "w4-03.jpg", sha256: "10933113628f708cd62b15dbe46d7b7a448e2ae902965eb29e8b00233491a476", bytes: 384001, album: "w4", caption: "Fine work on the trunk and crown of a soft grey stone Ganesha", alt: "A woman's bangled hands hold a grey stone Ganesha in her lap and work its detail with a thin steel point, an orange scarf behind" },
  { file: "w4-04.jpg", sha256: "35ea8c4dcaa9ce92daa0fadf5e74d984195b7c7961dd59b1d57d3ab2f77393ff", bytes: 622387, album: "w4", caption: "Working outdoors, an artisan drives a power grinder into a small green stone slab", alt: "A man in a light blue cap and olive shirt sits cross-legged on a carpet outdoors, pressing an electric grinder into a green stone slab" },
  { file: "w4-05.jpg", sha256: "32c38bb3cf0d98d8ed70ce87ba0736b2d00d89b09bfe5bb843fb630ea25918f1", bytes: 375358, album: "w4", caption: "A dancing Ganesha emerges from grey stone, its guide lines still inked on the surface", alt: "A partly carved grey stone figure of a dancing Ganesha, with dark ink guide lines marking the areas still to be cut away" },
  { file: "w4-06.jpg", sha256: "1c14f7668c4e0bc4d2b971de6e5cdb5c252e25e4e16d2dee9082e4183bbbd46d", bytes: 578740, album: "w4", caption: "Marble inlay: a floral design cut into a red-coated marble plate, with mother-of-pearl ready to set", alt: "Hands work over a round white marble plate coated red, a floral pattern cut into it, with pieces of mother-of-pearl and shell beside" },
  { file: "w4-07.jpg", sha256: "b96a10d3d869a61ed88f46435eeef580201edf02fc1471213b25962a0c071090", bytes: 494780, album: "w4", caption: "A finished marble inlay plate: a mother-of-pearl and abalone flower framed by fine blue lines", alt: "A white marble plate inlaid with a flower in shimmering mother-of-pearl and abalone, ringed with fine lines of blue stone" },
  { file: "w4-08.jpg", sha256: "f995c2f6195230b07e2b3f6b47bc62b96daa9c8cef4debdee6df1428f1ba84be", bytes: 307677, album: "w4", caption: "Shaping a tiny inlay piece against a spinning bench wheel", alt: "Close-up of fingers holding a small sliver of stone to a fast-spinning white grinding wheel on a bench motor" },
  { file: "w4-09.jpg", sha256: "bd4289d4d8b60306bc1ace178ef07c1c7d3c9a61530993f5f54fdf6fe976a2b7", bytes: 320515, album: "w4", caption: "Three small black stone pieces, cut and shaped for inlay", alt: "An open palm holding three small, carefully shaped pieces of black stone for inlay work" },
  { file: "w4-10.jpg", sha256: "aa41467ccf535abde8ee43977e1ef415ba969274ca93a11755d940f81bfa1b77", bytes: 656784, album: "w4", caption: "Carving a small soft stone Ganesha, mallet and chisels laid out on the rug", alt: "A woman in a pink and white ikat kurta sits cross-legged on patterned rugs, working a small grey stone Ganesha with a thin chisel" },
  { file: "w4-11.jpg", sha256: "e8319d13e72d2713bada7dce88230cb16247d03f43d00ba960174b8320a33c70", bytes: 390361, album: "w4", caption: "Sawing a block of grey soft stone to size before carving begins", alt: "Hands steady a grey soft stone block and draw a red-handled saw through it" },
  { file: "w4-12.jpg", sha256: "64c4b53e48b20fc5792b2144c02da817b7d585cc6aeb7aab92c012a22913b80f", bytes: 411452, album: "w4", caption: "Cutting the openings of a jali, the pierced lattice of soft stone work", alt: "Close-up of hands cutting small holes into a piece of soft stone to form a pierced lattice pattern" },
  { file: "w4-13.jpg", sha256: "b4913627fa4b20b1c7d2c26047c8d7f942622f8cf53dc11051227ea4187faabe", bytes: 733317, album: "w4", caption: "Soft stone jali work: a micro-grinder shapes a small piece in a haze of stone dust", alt: "A man wrapped in a white cloth against the dust bends over a small stone piece, shaping it with a handheld micro-grinder" },
  { file: "w4-14.jpg", sha256: "822352706799def48fd291ebfcb5abe6d7ba2a7edf0fe10e965d751fe1ae40c5", bytes: 293438, album: "w4", caption: "A micro-grinder rounds the shell of a small stone tortoise", alt: "Dust-covered fingers hold a small pale stone tortoise while a handheld micro-grinder shapes its shell" },
  { file: "w4-15.jpg", sha256: "4820c99daa71d2bb7e73fc19f309ec4b407d34973c14b80f67d3df3d33babb7a", bytes: 313412, album: "w4", caption: "An elephant within an elephant, its outer body pierced into a fine jali lattice", alt: "A small grey soft stone elephant with a pierced lattice body, through which a smaller elephant can be seen inside" },
  { file: "w4-16.jpg", sha256: "44467077730044dde11170a52090fd70e586e39e6f5418ce35cbac89861c4f9b", bytes: 454453, album: "w4", caption: "Shaping a small stone piece with a flexible-shaft grinder hung from a rope", alt: "A man in an orange check shirt sits cross-legged on a cushion, shaping a small stone piece in his hand with a flexible-shaft grinder" },
  { file: "w4-17.jpg", sha256: "34d618340b67d8b11603b29bc4d6fede96186aa4498f4c8c2bd2ba6e9e918d3b", bytes: 441329, album: "w4", caption: "Keeping an edge: sharpening a chisel on a whetstone, the mallet close by", alt: "Bangled hands draw a chisel across a whetstone, with a wooden mallet lying beside it" },
  { file: "w4-18.jpg", sha256: "0853485028bbe7df686b6b8febaa46c67edc464d1f660c6d03151d14e52725e7", bytes: 896403, album: "w4", caption: "Sandesh P carves a Ganesha relief, Mysuru stone carving", alt: "Seen from above, a man in a check shirt holds a grey stone Ganesha relief on the rug and works it by hand, chisels spread around" },
  { file: "w4-19.jpg", sha256: "8d345a2bfd472bf78369d76b04ac0b02405d95d6e6a0964665172b8578f1980b", bytes: 584093, album: "w4", caption: "Sandesh P holds up his Ganesha relief in grey stone, Mysuru stone carving", alt: "A dusty hand holds up a grey stone relief of a seated four-armed Ganesha, with chisels lying on the carpet below" },
  { file: "w4-20.jpg", sha256: "b3f63c3d826495ae283dfc86f441aa72c981817fecb1b668dff108dec2ce77d3", bytes: 403066, album: "w4", caption: "A fine chisel at work on a small reclining Ganesha", alt: "Close-up of a fine chisel working a small carved stone figure of a reclining Ganesha against a yellow printed cloth" },
  { file: "w4-21.jpg", sha256: "3a94563349da8eb3b7592eb012612cf62a75af2bddc25e43eefdb76db28dbb1d", bytes: 806786, album: "w4", caption: "Odisha stone carving: mallet and chisel on a soft stone relief", alt: "A woman in a red and teal sari strikes a long chisel with a wooden mallet, carving a grey soft stone relief on a green sheet" },
  { file: "w4-22.jpg", sha256: "ccf627dad79bd10c8ef9240329dadf290b31b9656449dc83dfec67a86e9f5159", bytes: 755848, album: "w4", caption: "Filing the edge of a small stone relief, seated on the floor", alt: "A woman in a red floral sari and glasses sits on a patterned rug, filing the edge of a small grey stone relief" },
  { file: "w4-23.jpg", sha256: "f1e07b0e8092a15236076836743f63d3e00037864d7224a8d7f1162ced043b52", bytes: 520079, album: "w4", caption: "Piercing an egg-shaped jali piece, one opening at a time", alt: "Hands hold a pale egg-shaped stone piece with a pierced lattice and work a fine tool into one of its openings" },
  { file: "w4-24.jpg", sha256: "9f7b13c34cd85716adac619cb36071eb86f1ff575c298a2e56cf9407c12023f4", bytes: 733214, album: "w4", caption: "Magnifying goggles on, an artisan picks out fine detail on a tiny piece of stone", alt: "A woman in a yellow and green suit wearing magnifying goggles works a small grey stone with a fine tool, seated on a red rug" },
  { file: "w4-25.jpg", sha256: "52743d9511aa70d4603e245d95a7837e06fe1f4b14c35105526d414653f9778a", bytes: 668688, album: "w4", caption: "Jali elephants, tortoises and a lattice box among drill bits, spanners and adhesive tubs", alt: "Small pierced soft stone elephants, tortoises and a lattice box on a dusty sheet beside drill bits, spanners and two plastic tubs" },
  { file: "w4-26.jpg", sha256: "710440051a5511f7c4be18623e7c69524a3bf6cc813ddc329d9fa5b6a3c5c3c3", bytes: 590347, album: "w4", caption: "An artisan holds up a finished soft stone relief of a dancing deity", alt: "A smiling woman in a red and teal sari holds up a pale carved relief of a dancing figure framed by a dark stone border" },
  { file: "w4-27.jpg", sha256: "55b606a57f58ef2ee85e5a4e4e5c8e03515faf175b67c01973f679f30c57c734", bytes: 537354, album: "w4", caption: "Carving outdoors: a round stone takes a fine pattern while others saw and chisel nearby", alt: "A man in a yellow polo carves a patterned round stone in his hands; a woman saws stone in the foreground and a man chisels behind" },
  { file: "w4-28.jpg", sha256: "0bd24aed18909969ab95a9f6e32175b24f82ec7f492bf2a7df8c697b15c05590", bytes: 365140, album: "w4", caption: "Incising the features of a stone Buddha head", alt: "Close-up of hands working a fine tool across the face of a pale stone Buddha head" },
  { file: "w4-29.jpg", sha256: "6cf2967e36003be38970d640d0cd4c2bd9ac0568c8655ce71f5fa61229b9daf9", bytes: 374299, album: "w4", caption: "A reclining deity in pink soft stone, refined with a fine chisel", alt: "Hands hold a pink stone relief of a reclining crowned deity holding a conch, while a fine chisel refines the detail" },
  { file: "w4-30.jpg", sha256: "77117a2b9446a0947802b58504a819c6fbf147f8f94ec11b8bce8579cd8e1bc8", bytes: 474484, album: "w4", caption: "A finished Buddha head on an octagonal base, the artisan's hands beside it", alt: "A pale carved stone Buddha head with curled hair rests on a stepped octagonal base, an artisan's dusty hands at its side" },
  { file: "w4-31.jpg", sha256: "8a0c40a6e4bda29cc7677a1fb1ef78264ef44334002c5ef68fdf64b8c510c4d3", bytes: 571353, album: "w4", caption: "The exhibition hall, with artisans' tables of stone work laid out for visitors", alt: "A wide hall hung with banners, tables of stone carvings dressed in cream and maroon cloth, and visitors browsing between them" },
  { file: "w4-32.jpg", sha256: "290bff39a19321c51d73d35bc88b3d838fec5020ce1c97d02e56cb639ae70d00", bytes: 763800, album: "w4", caption: "Participants and the workshop team gather for a group photograph on a campus visit", alt: "About twenty people stand and crouch in two rows before a white colonial building with an arched entrance" }
];

const PICTURE_CREDIT = "Field Repository, IIT Kharagpur";

const PICTURES_DIR = (() => {
  const at = process.argv.indexOf("--pictures");
  return at === -1 ? null : (process.argv[at + 1] ?? null);
})();

function pictureTag(file: string): string {
  return `toolkit-workshop-photograph:${file}`;
}

function pictureNamed(file: string): Picture {
  const picture = PICTURES.find((entry) => entry.file === file);
  if (!picture) throw new Error(`No photograph named ${file} in PICTURES`);
  return picture;
}

/** The library's copy of a photograph: by its identity tag, or by its bytes if it reached the library another way. */
async function pictureAsset(client: DbClient, picture: Picture): Promise<string | null> {
  const found = await client.orm.public.MediaAsset.where({ deletedAt: null })
    .where((asset, { fns }) =>
      or(fns.raw`${pictureTag(picture.file)} = ANY(${asset.tags})`.returns("pg/bool@1"), asset.checksum.eq(picture.sha256))
    )
    .select("id")
    .orderBy((asset) => asset.createdAt.asc())
    .first();
  return found?.id ?? null;
}

/** A cover, resolved: its id, or null for a photograph a preview has not imported yet. */
async function coverId(client: DbClient, cover: CoverRef): Promise<{ id: string | null; problem: string | null }> {
  if (cover === null) return { id: null, problem: null };
  if ("asset" in cover) {
    const { n: found } = await client.orm.public.MediaAsset.where({ id: cover.asset, deletedAt: null }).aggregate((rows) => ({
      n: rows.count()
    }));
    return found === 1 ? { id: cover.asset, problem: null } : { id: null, problem: `its cover ${cover.asset} is not in the media library` };
  }
  const id = await pictureAsset(client, pictureNamed(cover.picture));
  if (id === null && APPLY) return { id: null, problem: `its cover ${cover.picture} has not been imported` };
  return { id, problem: null };
}

const PROBED_MIME_TYPES: Readonly<Record<string, string>> = { jpeg: "image/jpeg", jpg: "image/jpeg" };

/**
 * Imports the photographs not yet in the library, the way the studio's importers do: probed, stored,
 * the smaller versions made, and the record, its revision and its UPLOAD audit entry written in one
 * transaction, with the stored files removed again if that transaction fails. Every file is checked
 * against its hash before the first one is stored.
 *
 * Returns false when an apply cannot go ahead, in which case nothing at all is written.
 */
async function importPictures(record: (outcome: Outcome) => void): Promise<boolean> {
  const missing: Picture[] = [];
  for (const picture of PICTURES) {
    if (await pictureAsset(db, picture)) record("done");
    else missing.push(picture);
  }
  console.log(`  ${PICTURES.length - missing.length} of ${PICTURES.length} photographs are already in the media library`);
  if (missing.length === 0) return true;

  if (!PICTURES_DIR) {
    console.log(`  ${missing.length} photographs to import: pass --pictures <folder> to read them`);
    for (let left = missing.length; left > 0; left--) record("missing");
    return !APPLY;
  }

  const checked: { picture: Picture; bytes: Buffer; mimeType: string; width: number; height: number }[] = [];
  const problems: string[] = [];
  for (const picture of missing) {
    const file = path.join(PICTURES_DIR, picture.file);
    if (!existsSync(file)) {
      problems.push(`${picture.file}: not in ${PICTURES_DIR}`);
      continue;
    }
    const bytes = readFileSync(file);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== picture.sha256 || bytes.byteLength !== picture.bytes) {
      problems.push(`${picture.file}: not the file this script was written for (its hash differs)`);
      continue;
    }
    const probe = await probeImage(bytes);
    const mimeType = probe?.format ? PROBED_MIME_TYPES[probe.format] : undefined;
    if (!probe || !mimeType) {
      problems.push(`${picture.file}: not a JPEG photograph`);
      continue;
    }
    checked.push({ picture, bytes, mimeType, width: probe.width, height: probe.height });
  }
  if (problems.length > 0) {
    for (const problem of problems) console.log(`  PROBLEM   ${problem}`);
    for (let left = missing.length; left > 0; left--) record("missing");
    return false;
  }
  if (APPLY && !storageConfigured()) {
    console.log("  PROBLEM   the media library's storage is not configured (S3_* in the environment)");
    return false;
  }

  for (const { picture, bytes, mimeType, width, height } of checked) {
    const line = `${picture.file} (${width}×${height}, ${(bytes.byteLength / 1e6).toFixed(1)} MB): ${picture.caption}`;
    if (!APPLY) {
      console.log(`  WOULD IMPORT ${line}`);
      record("changed");
      continue;
    }
    const objectKey = buildObjectKey({ namespace: "media", fileName: picture.file });
    await putObject({ key: objectKey, body: bytes, contentType: mimeType });
    const derived = await generateDerivatives({ originalKey: objectKey, bytes });
    try {
      const created = await mutateWithHistory<{ id: string }>(
        { actor: null, userAgent: USER_AGENT },
        { action: "UPLOAD", entityType: "MediaAsset", entityLabel: picture.file, summary: "Imported from the Field Repository" },
        async (tx) => {
          const asset = await tx.orm.public.MediaAsset.create({
            kind: "IMAGE",
            objectKey,
            fileName: picture.file,
            mimeType,
            byteSize: bytes.byteLength,
            width: derived.width > 0 ? derived.width : width,
            height: derived.height > 0 ? derived.height : height,
            checksum: picture.sha256,
            blurDataUrl: derived.blurDataUrl,
            altText: picture.alt,
            caption: picture.caption,
            credit: PICTURE_CREDIT,
            tags: [pictureTag(picture.file)],
            folderId: null,
            uploaderId: null
          });
          if (derived.variants.length > 0) {
            await tx.orm.public.MediaVariant.createAndCount(derived.variants.map((variant) => ({ assetId: asset.id, ...variant })));
          }
          return asset;
        }
      );
      console.log(`  IMPORTED  ${line} → ${created.id}${derived.variants.length === 0 ? " (no smaller versions could be made)" : ""}`);
      record("changed");
    } catch (error) {
      const cleanup = await deleteObjects([objectKey, ...derived.variants.map((variant) => variant.objectKey)]);
      if (cleanup.failed.length > 0) console.error(`  ${cleanup.failed.length} stored file(s) of ${picture.file} could not be removed`, cleanup.failed);
      throw error;
    }
  }
  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. The workshops' albums
// ─────────────────────────────────────────────────────────────────────────────

interface AlbumPlan {
  key: AlbumKey;
  slug: string;
  /** The album to create, or null for one that exists. */
  create: null | {
    title: string;
    description: string;
    category: string;
    location: string;
    happenedOn: string;
  };
  /** Its pictures as production held them on 2026-12-24, by asset id; empty for a new album. An album holding only some of
   *  them (scripts/fix-content-2026-12-24.ts takes four out) is still this album; one holding any other picture is not. */
  before: readonly string[];
  /** Pictures already in the library that the album keeps or gains, in order, before the new photographs. */
  keep: readonly string[];
  /** A photograph from PICTURES to set as the album's cover, or null to leave its cover alone. */
  cover: string | null;
  /** The album's credit line, set only where it has none; null to leave it alone. */
  credit: string | null;
  why: string;
}

const POSTER_1 = "cmtk298l00001ig047z84u4f2";
const POSTER_3 = "cmtskvfxl0001jr04ioj3tpf5";
const PICTURE_11 = "cmtk3vua8000ji504j1k0j7cu";

const ALBUMS: readonly AlbumPlan[] = [
  {
    key: "w1",
    slug: "the-first-craft-toolkit-workshop-srishti-o-anusandhan",
    create: null,
    before: [
      POSTER_1,
      "cmtk3wx7g0047i5045t1kw55y",
      "cmtk3wt9u003pi504mu4o91je",
      "cmtk3wowa0037i504si8y53zg",
      "cmtk3wdds002xi504r9b1hriz",
      "cmtk3w93t002bi504ftvokouc",
      "cmtk3vdya0001i504buz493qa",
      PICTURE_11,
      "cmtk3vujp000li50425tevtky",
      "cmtk3w2w5001hi504j9tbx985",
      "cmtk3w7r2001xi504r3bbmhs3",
      "cmtk3vcgg0001ju04vbihs95p",
      POSTER_3
    ],
    keep: [POSTER_1],
    cover: "w1-01.jpg",
    credit: PICTURE_CREDIT,
    why: "Picture4 to Picture14 were cut from a report: small, and two of them (Picture5, Picture10) collages of several photographs. They leave the album, not the library, for the workshop's own photographs from the Field Repository. The 3rd workshop's poster moves to that workshop's album."
  },
  {
    key: "w2",
    slug: "second-workshop-on-cane-bamboo-craft-and-hand-block-printing",
    create: null,
    before: [
      "cmtrb2met0001jt04o3j409c2",
      "cmtrb5mzl000jjt04wqzu4la7",
      "cmtra8eng0001ji042b8kq06n",
      "cmtrabz9t000jji04x0z9nek4",
      "cmtraef730011ji04ujb1nllk",
      "cmtraharj001jji04gvg7puv0",
      PICTURE_11,
      "cmtrbc5ok0001ji04xoavrck4"
    ],
    keep: [
      "cmtrb2met0001jt04o3j409c2",
      "cmtrb5mzl000jjt04wqzu4la7",
      "cmtra8eng0001ji042b8kq06n",
      "cmtrabz9t000jji04x0z9nek4",
      "cmtraef730011ji04ujb1nllk",
      "cmtraharj001jji04gvg7puv0",
      "cmtrbc5ok0001ji04xoavrck4"
    ],
    cover: null,
    credit: null,
    why: "Picture11, a small cut from the 1st workshop's report, was in this album too; it leaves for the workshop's own photographs from the Field Repository"
  },
  {
    key: "w3",
    slug: "third-workshop-on-mud-based-craft-traditions",
    create: {
      title: "Third Workshop on Mud-Based Craft Traditions",
      description:
        "Photographs from the 3rd Toolkit Workshop of Shristi O Anusandhan, held at IIT Kharagpur from 14 to 23 September 2026, where artisans of Krishnanagar terracotta, Ghurni clay dolls, Jaipur blue pottery, Nizamabad black pottery and Lippan mud-and-mirror work demonstrated their crafts.",
      category: "Workshop",
      location: "Rajendra Mishra School of Engineering Entrepreneurship",
      happenedOn: "2026-09-14T00:00:00.000Z"
    },
    before: [],
    keep: [POSTER_3],
    cover: "w3-06.jpg",
    credit: PICTURE_CREDIT,
    why: "the 3rd workshop had no album"
  },
  {
    key: "w4",
    slug: "fourth-workshop-on-stone-craft-traditions",
    create: {
      title: "Fourth Workshop on Stone Craft Traditions",
      description:
        "Photographs from the 4th Toolkit Workshop of Shristi O Anusandhan, on the stone craft traditions of India, held at IIT Kharagpur from 12 to 23 November 2026.",
      category: "Workshop",
      location: "Rajendra Mishra School of Engineering Entrepreneurship",
      happenedOn: "2026-11-12T00:00:00.000Z"
    },
    before: [],
    keep: [],
    cover: "w4-01.jpg",
    credit: PICTURE_CREDIT,
    why: "the 4th workshop had no album"
  }
];

/** What the album will hold: asset ids, or `picture:<file>` for a photograph a preview has not imported. */
async function albumAfter(tx: DbClient, plan: AlbumPlan): Promise<string[]> {
  const after = [...plan.keep];
  for (const picture of PICTURES.filter((entry) => entry.album === plan.key)) {
    after.push((await pictureAsset(tx, picture)) ?? `picture:${picture.file}`);
  }
  return after;
}

async function albumCover(tx: DbClient, plan: AlbumPlan): Promise<string | null> {
  if (plan.cover === null) return null;
  return (await pictureAsset(tx, pictureNamed(plan.cover))) ?? `picture:${plan.cover}`;
}

async function applyAlbum(plan: AlbumPlan): Promise<Outcome> {
  return db.transaction(
    async (tx) => {
      const after = await albumAfter(tx, plan);
      const cover = await albumCover(tx, plan);
      const unimported = after.filter((id) => id.startsWith("picture:")).length;
      const album = await tx.orm.public.GalleryAlbum.where({ slug: plan.slug })
        .include("items", (items) => items.orderBy((item) => item.position.asc()).select("id", "assetId", "caption"))
        .first();

      if (plan.create) {
        if (album) {
          const same =
            album.deletedAt === null &&
            album.status === "PUBLISHED" &&
            isDeepStrictEqual(album.items.map((item) => item.assetId), after) &&
            (cover === null || album.coverId === cover);
          if (same) return "done";
          console.log(`  SKIPPED   album ${plan.slug}: the address is taken by an album that differs from this one; left alone`);
          return "conflict";
        }
        if (APPLY && unimported > 0) {
          console.log(`  SKIPPED   album ${plan.slug}: ${unimported} of its photographs have not been imported`);
          return "missing";
        }
        console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} album /gallery/${plan.slug} — ${plan.why}`);
        console.log(`      ${plan.create.title}: ${after.length} pictures, cover ${cover ?? "(the first picture)"}`);
        PLANNED.add(`gallery/${plan.slug}`);
        if (!APPLY) return "changed";
        const created = await tx.orm.public.GalleryAlbum.include("items", (items) => items.orderBy((item) => item.position.asc())).create({
          slug: plan.slug,
          title: plan.create.title,
          description: plan.create.description,
          category: plan.create.category,
          location: plan.create.location,
          credit: plan.credit,
          happenedOn: new Date(plan.create.happenedOn),
          coverId: cover,
          status: "PUBLISHED",
          publishedAt: new Date(),
          items: (items) => items.create(after.map((assetId, position) => ({ assetId, position, presentation: "image" })))
        });
        await tx.orm.public.AuditLog.create({
          action: "PUBLISH",
          entityType: "GalleryAlbum",
          entityId: created.id,
          entityLabel: created.title,
          after: snapshot(created),
          userAgent: USER_AGENT
        });
        return "changed";
      }

      if (!album || album.deletedAt !== null) {
        console.log(`  MISSING   album ${plan.slug}`);
        return "missing";
      }
      const current = album.items.map((item) => item.assetId);
      const creditDone = plan.credit === null || album.credit !== null;
      if (isDeepStrictEqual(current, after) && (cover === null || album.coverId === cover) && creditDone) return "done";
      if (!current.every((id) => plan.before.includes(id) || after.includes(id))) {
        console.log(`  SKIPPED   album ${plan.slug}: its pictures have been changed since this was written; left alone`);
        return "conflict";
      }
      if (APPLY && unimported > 0) {
        console.log(`  SKIPPED   album ${plan.slug}: ${unimported} of its photographs have not been imported`);
        return "missing";
      }
      const leaving = current.filter((id) => !after.includes(id));
      const arriving = after.filter((id) => !current.includes(id));
      console.log(`  ${APPLY ? "CHANGED" : "WOULD CHANGE"} album /gallery/${plan.slug} — ${plan.why}`);
      console.log(`      ${current.length} pictures → ${after.length}: ${leaving.length} leave the album, ${arriving.length} arrive`);
      if (cover !== null) console.log(`      cover → ${cover}`);
      if (!creditDone && album.credit === null) console.log(`      credit → ${show(plan.credit)}`);
      if (!APPLY) return "changed";
      const beforeRow = { ...album, items: album.items };
      await tx.orm.public.GalleryItem.where({ albumId: album.id })
        .where((item) => item.assetId.in(leaving))
        .deleteAndCount();
      for (const [position, assetId] of after.entries()) {
        await tx.orm.public.GalleryItem.upsert({
          create: { albumId: album.id, assetId, position, presentation: "image" },
          update: { position },
          conflictOn: ["albumId", "assetId"]
        });
      }
      // The second album keeps its cover and credit, so this update has nothing to write to the album's own
      // row and only reads it back with its pictures: as under Prisma 7, whose `@updatedAt` was set only when
      // an update had data, its `updatedAt` stays where it was.
      const updated = written(
        `album ${plan.slug}`,
        await tx.orm.public.GalleryAlbum.where({ id: album.id })
          .include("items", (items) => items.orderBy((item) => item.position.asc()).select("id", "assetId", "caption"))
          .updateFirst({
            ...(cover === null ? {} : { coverId: cover }),
            ...(plan.credit !== null && album.credit === null ? { credit: plan.credit } : {})
          })
      );
      await tx.orm.public.AuditLog.create({
        action: "UPDATE",
        entityType: "GalleryAlbum",
        entityId: album.id,
        entityLabel: album.title,
        before: snapshot(beforeRow),
        after: snapshot(updated),
        userAgent: USER_AGENT
      });
      return "changed";
    },
    { timeout: 60_000 }
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. The third workshop's event
// ─────────────────────────────────────────────────────────────────────────────

const THIRD_WORKSHOP = "the-3rd-toolkit-workshop";

const EVENT_3_ROW = {
  slug: THIRD_WORKSHOP,
  title: "Shristi O Anusandhan: 3rd Toolkit Workshop on Mud-Based Craft Traditions",
  subtitle: null,
  summary:
    "The 3rd Toolkit Workshop under Shristi O Anusandhan, on the mud-based craft traditions of India, was held from 14 to 23 September 2026 at IIT Kharagpur. It brought together 15 artisans from four states, whose tools, materials and processes the Centre documented.",
  body: doc(
    p(
      `The 3rd Toolkit Workshop under Shristi O Anusandhan, on the mud-based craft traditions of India, was held from 14 to 23 September 2026 at the ${RMSOEE}. It was organised by the `,
      `${CENTRE}, IIT Kharagpur, in collaboration with the ${DCH}.`
    ),
    p(
      "Fifteen artisans came from Gujarat, Rajasthan, Uttar Pradesh and West Bengal, practising Krishnanagar terracotta, Ghurni clay dolls, Jaipur blue pottery, Nizamabad black pottery and Lippan mud-and-mirror work."
    ),
    p(
      "Researchers held 19 recorded interview sessions with the artisans, in Hindi and Bengali, and documented their tools, objects and processes in photographs and video."
    ),
    p(
      "Who took part, and what the workshop recorded, is set out in the article ",
      link(ARTICLE_3_TITLE, ARTICLE_3),
      ". Its ",
      link("photographs", ALBUM_3),
      " are in the Gallery."
    )
  ),
  mode: "IN_PERSON" as const,
  venue: "Rajendra Mishra School of Engineering Entrepreneurship",
  address:
    "Rajendra Mishra School of Engineering Entrepreneurship (RMSoEE), Indian Institute of Technology Kharagpur, Kharagpur, West Bengal – 721302",
  latitude: 22.3205337,
  longitude: 87.3078992,
  startsAt: "2026-09-13T18:30:00.000Z",
  endsAt: "2026-09-22T18:30:00.000Z",
  coverId: POSTER_3
};

async function createThirdEvent(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.CoeEvent.where({ slug: THIRD_WORKSHOP }).first();
    if (existing) {
      const same =
        existing.deletedAt === null &&
        existing.status === "PUBLISHED" &&
        existing.title === EVENT_3_ROW.title &&
        existing.summary === EVENT_3_ROW.summary &&
        isDeepStrictEqual(existing.body, EVENT_3_ROW.body) &&
        existing.startsAt.toISOString() === EVENT_3_ROW.startsAt &&
        existing.endsAt?.toISOString() === EVENT_3_ROW.endsAt;
      if (same) return "done";
      console.log(`  SKIPPED   event ${THIRD_WORKSHOP}: the address is taken by an event that differs from this one; left alone`);
      return "conflict";
    }
    const broken = await linkProblems(tx, linksOf(EVENT_3_ROW.body));
    if (broken.length > 0) {
      console.log(`  SKIPPED   event ${THIRD_WORKSHOP}: it would link to ${broken.join(", ")}, which is not live`);
      return "missing";
    }
    const { n: covers } = await tx.orm.public.MediaAsset.where({ id: EVENT_3_ROW.coverId, deletedAt: null }).aggregate((rows) => ({
      n: rows.count()
    }));
    if (covers !== 1) {
      console.log(`  SKIPPED   event ${THIRD_WORKSHOP}: its cover, the workshop's poster, is not in the media library`);
      return "missing";
    }
    console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} event /events/${THIRD_WORKSHOP} — the 3rd workshop had no event`);
    console.log(`      title:   ${show(EVENT_3_ROW.title)}`);
    console.log(`      dates:   14–23 September 2026 (past); venue: ${EVENT_3_ROW.venue}; cover: the workshop's poster`);
    for (const line of plainText(EVENT_3_ROW.body).split("\n").filter((entry) => entry.trim().length > 0)) console.log(`        | ${line}`);
    PLANNED.add(`events/${THIRD_WORKSHOP}`);
    if (!APPLY) return "changed";
    const { body, startsAt, endsAt, ...columns } = EVENT_3_ROW;
    const created = await tx.orm.public.CoeEvent.create({
      ...columns,
      body: body as unknown as JsonValue,
      startsAt: new Date(startsAt),
      endsAt: new Date(endsAt),
      capacity: null,
      isRegistrationOpen: false,
      status: "PUBLISHED",
      publishedAt: new Date()
    });
    await tx.orm.public.AuditLog.create({
      action: "PUBLISH",
      entityType: "CoeEvent",
      entityId: created.id,
      entityLabel: created.title,
      after: snapshot(created),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. The Dabu craft
// ─────────────────────────────────────────────────────────────────────────────

const DABU_SLUG = "dabu-hand-block-printing";

const DABU_BEFORE = {
  name: "Dabu Hand Block Printing",
  localName: "Dabu print",
  localNameLang: "gu",
  summary: null,
  body: null,
  materials: [] as string[],
  techniques: [] as string[],
  coverId: null,
  status: "DRAFT"
};

const DABU_AFTER = {
  name: "Dabu Hand Block Printing",
  localName: "दाबू",
  localNameLang: "hi",
  summary:
    "A mud-resist hand block printing craft of Rajasthan. A paste of black clay, slaked lime and gum, the dabu, is printed onto cloth with carved wooden blocks; when the cloth is dyed in indigo, the printed pattern resists the dye and stays pale.",
  body: doc(
    p(
      "Dabu takes its name from the Hindi word dabana, to press. The printer charges a carved wooden block from a tray of dabu paste and presses it onto the cloth; the paste dries on the cloth and resists the dye, so that when the cloth is dyed in indigo the printed pattern stays pale."
    ),
    p(
      "Two Dabu printers from Rajasthan took part in the ",
      link("2nd Toolkit Workshop", EVENT_2),
      " at IIT Kharagpur in June 2026: Om Prakash Chhipa of Chittorgarh and Ramjan of Balotra. The Centre recorded Om Prakash Chhipa’s process step by step, as he printed a length of running fabric:"
    ),
    {
      type: "orderedList",
      attrs: { start: 1, type: null },
      content: [
        ["Preparing the dabu: the black clay (kali mitti) is soaked, mixed with slaked lime and tree-sap gum, sieved to remove stones, and filtered twice."],
        ["The first printing: the washed cloth is printed with the paste from a tray, and dried in the air and the sun."],
        ["The first dyeing: indigo is prepared with lime, and the cloth is dipped in it and dried in the sun."],
        ["The second printing, with another block, the datta, over the dyed cloth."],
        ["The second dyeing: the cloth is dipped in indigo again, and once more to deepen the colour."],
        ["Washing: after a few minutes’ drying, before it is fully dry, the cloth is washed, which takes the paste off and shows the pattern."]
      ].map((item) => ({ type: "listItem", content: [p(...item)] }))
    },
    p(
      "His tools, as the Field Repository records them, are wooden blocks of teak (sagwan) and sheesham; the tray that holds the paste; a tatari of fine bamboo sticks, which stops too much paste leaving the tray; a leveller of mica or plastic; a filter net; and a brush that cleans the dabu from the blocks."
    ),
    quote(
      "Among them, the main things are making dabu, the printing, and the indigo that we do. These three processes are important. Without them, there is nothing in these things.",
      "Om Prakash Chhipa, at the 2nd Toolkit Workshop (translated from Hindi)"
    ),
    p("The workshop’s ", link("photographs", ALBUM_2), " are in the Gallery.")
  ),
  materials: ["Black clay", "Slaked lime", "Gum", "Indigo"],
  techniques: ["Hand block printing", "Mud resist", "Indigo dyeing"],
  coverId: "cmtsjvayb0031ji04olb2p3yr",
  status: "PUBLISHED"
};

/** The craft's pictures: the caption it shows under each (CraftMedia) and the alt text of the picture itself. */
const DABU_MEDIA: readonly { assetId: string; from: string | null; caption: string; alt: string }[] = [
  { assetId: "cmtsjcq620001ju04e4rk1ack", from: "First printing _Borik", caption: "The first printing: the block, charged with dabu paste, is pressed onto the cloth", alt: "A hand presses a carved wooden block onto white cloth already printed with grey flower motifs and a zigzag border" },
  { assetId: "cmtsjcbap0001ji04uz9lxjpq", from: "printing tray", caption: "The tray of dabu paste that the block is charged from", alt: "Two men at a table covered in green plastic; one holds a carved block beside a black tray of grey dabu paste on white cloth" },
  { assetId: "cmtsjdd4o000jji043rlwyhwn", from: "First printing _Borik", caption: "The first printing", alt: "A man in a grey T-shirt presses a large carved block onto white cloth, beside a band of printed zigzags" },
  { assetId: "cmtsjeuci001jju04tmlqo2xh", from: null, caption: "Charging the block from the tray of dabu paste", alt: "A carved wooden block lifted from a black tray of grey dabu paste" },
  { assetId: "cmtsjepyw0011ju04ep5hrl08", from: "First printing _Borik", caption: "The first printing", alt: "A man presses a carved block onto the cloth beside the black tray of dabu paste" },
  { assetId: "cmtsjfgss0021ju040rkunurv", from: "First printing _Borik", caption: "The first printing", alt: "A hand presses a carved block onto cloth, continuing a printed band of grey zigzags" },
  { assetId: "cmtsjh4px002jju043fhhapy4", from: "First printing _Borik", caption: "Charging the block from the tray of dabu paste", alt: "A man dips a carved block into a black tray of grey dabu paste, with a printed sample beside it" },
  { assetId: "cmtsjhcvr0031ju04buc745uz", from: "First printing _Borik", caption: "Charging the block from the tray of dabu paste", alt: "A carved block tilted over a black tray of grey dabu paste on a green table" },
  { assetId: "cmtsjhpjb003jju04kwyjbrn7", from: null, caption: "The first printing", alt: "Hands press a carved block onto white cloth beside a printed band of zigzags" },
  { assetId: "cmtsjjk1s0041ju04kyqqtlnr", from: "First printing _Borik", caption: "The first printing, repeated across the cloth", alt: "A man presses a carved block onto cloth covered in rows of grey zigzags" },
  { assetId: "cmtsjk04o004jju04mo8h97dj", from: "First printing _Borik", caption: "The first printing, repeated across the cloth", alt: "Two hands steady a carved block on cloth printed with rows of zigzags, the tray of paste behind" },
  { assetId: "cmtsjk8dv0051ju048ytbc3p3", from: "First printing _Borik", caption: "Lining the block up with the rows already printed", alt: "Fingers guide the edge of a carved block against rows already printed on the cloth" },
  { assetId: "cmtsjlum0005jju040jjtsp0l", from: "First printing _Borik", caption: "The cloth after the first printing", alt: "A length of white cloth printed all over with grey zigzags and dots, on a green table" },
  { assetId: "cmtsjmutw0061ju04zwsh6epf", from: "Indigo dyeing", caption: "After the first dyeing in indigo: the printed pattern has resisted the dye", alt: "A dark indigo cloth with pale leaf motifs and a patterned border, on a white sheet" },
  { assetId: "cmtsjmyd4006jju04ai8ehd9q", from: "Second printing — Datta", caption: "The second printing, with the datta block", alt: "Hands press a narrow block along the border of an indigo-dyed cloth, printing a row of diamonds" },
  { assetId: "cmtsjozrx0071ju04j0y5tzvc", from: "Second printing — Datta", caption: "The second printing, with the datta block", alt: "An indigo-dyed cloth with a fresh row of grey diamonds printed down its border" },
  { assetId: "cmtsjpj54007jju041lewqa5x", from: "Second printing — Datta", caption: "The second printing, with the datta block", alt: "A hand prints diamonds along the border of an indigo cloth while another points to the next place" },
  { assetId: "cmtsjpmtv0081ju04nn9xghk7", from: "Indigo preparation", caption: "Back into the indigo after the second printing", alt: "Seen from above, hands work in a blue bucket of dark indigo on a green sheet, beside a small bowl" },
  { assetId: "cmtsjr9100011ji04smj7y6t6", from: "Indigo dyeing", caption: "After the second dyeing", alt: "A wet cloth, dyed a deeper indigo, with pale leaf motifs and a patterned border" },
  { assetId: "cmtsjsa6k001jji04ingnfs0f", from: "Indigo dyeing", caption: "After the second dyeing", alt: "A crumpled indigo cloth, still wet, its leaf pattern showing pale" },
  { assetId: "cmtsjsjo50021ji04uoa4utgx", from: "Indigo dyeing", caption: "After the second dyeing", alt: "A long indigo cloth with pale flower and leaf motifs, on a green sheet" },
  { assetId: "cmtsjtwi5002jji04ib3u7qcc", from: "Indigo dyeing", caption: "After the second dyeing", alt: "A close view of a wet indigo cloth with faint pale leaf motifs" },
  { assetId: "cmtsjvqxm003jji04vmih4bk9", from: "Finished Product", caption: "The finished cloth, washed", alt: "A folded indigo cloth with pale leaf motifs and a patterned border, laid on grass" },
  { assetId: "cmtsjvayb0031ji04olb2p3yr", from: "Finished Product", caption: "The finished cloth, with the blocks that printed it", alt: "An indigo cloth printed with pale flowers and leaves, with four carved wooden blocks resting on it" }
];

function dabuState(row: Record<string, unknown>) {
  return {
    name: row.name,
    localName: row.localName,
    localNameLang: row.localNameLang,
    summary: row.summary,
    body: row.body,
    materials: row.materials,
    techniques: row.techniques,
    coverId: row.coverId,
    status: row.status
  };
}

async function publishDabu(): Promise<Outcome> {
  return db.transaction(
    async (tx) => {
      const craft = await tx.orm.public.Craft.where({ slug: DABU_SLUG, deletedAt: null })
        .include("media", (media) => media.select("assetId", "caption", "position"))
        .first();
      if (!craft) {
        console.log(`  MISSING   craft ${DABU_SLUG}`);
        return "missing";
      }
      const assets = await tx.orm.public.MediaAsset.where({ deletedAt: null })
        .where((asset) => asset.id.in(DABU_MEDIA.map((entry) => entry.assetId)))
        .select("id", "altText", "credit", "fileName")
        .all();
      const state = dabuState(craft);
      const craftDone = isDeepStrictEqual(state, dabuState(DABU_AFTER));
      const craftFrom = isDeepStrictEqual(state, dabuState(DABU_BEFORE));
      const media = DABU_MEDIA.map((entry) => {
        const row = craft.media.find((item) => item.assetId === entry.assetId);
        const asset = assets.find((item) => item.id === entry.assetId);
        const captionDone = row?.caption === entry.caption;
        const altDone = asset?.altText === entry.alt && asset?.credit === PICTURE_CREDIT;
        const captionFrom = row !== undefined && (row.caption === entry.from || captionDone);
        const altFrom = asset !== undefined && (asset.altText === null || altDone) && (asset.credit === null || asset.credit === PICTURE_CREDIT);
        return { entry, row, asset, done: captionDone && altDone, ok: captionFrom && altFrom };
      });
      if (craftDone && media.every((item) => item.done)) return "done";
      const stale = media.filter((item) => !item.ok);
      if (!(craftDone || craftFrom) || stale.length > 0) {
        const what = !(craftDone || craftFrom) ? "the craft has been edited" : `${stale.length} of its pictures have been edited`;
        console.log(`  SKIPPED   craft ${DABU_SLUG}: ${what} since this was written; left alone`);
        return "conflict";
      }
      const broken = await linkProblems(tx, linksOf(DABU_AFTER.body));
      if (broken.length > 0) {
        console.log(`  SKIPPED   craft ${DABU_SLUG}: it would link to ${broken.join(", ")}, which is not live`);
        return "missing";
      }
      console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} craft /craft-explorer/${DABU_SLUG} — a draft with no summary, text, materials or cover`);
      if (!craftDone) {
        for (const key of Object.keys(DABU_BEFORE) as (keyof typeof DABU_BEFORE)[]) {
          const from = state[key];
          const to = DABU_AFTER[key];
          if (isDeepStrictEqual(from, to)) continue;
          const shownTo = key === "body" ? plainText(to as DocNode) : to;
          console.log(`      ${key}\n        ${show(from)}\n     -> ${show(shownTo)}`);
        }
      }
      const changing = media.filter((item) => !item.done);
      console.log(`      ${changing.length} of its ${media.length} pictures: caption put right, alt text written, credited to the ${PICTURE_CREDIT}`);
      for (const { entry, row } of changing) {
        if (row?.caption !== entry.caption) console.log(`        #${row?.position} ${show(row?.caption ?? null)} -> ${show(entry.caption)}`);
      }
      PLANNED.add(`craft-explorer/${DABU_SLUG}`);
      if (!APPLY) return "changed";
      const before = { ...craft };
      const updated = written(
        `craft ${DABU_SLUG}`,
        await tx.orm.public.Craft.where({ id: craft.id }).updateFirst({
          localName: DABU_AFTER.localName,
          localNameLang: DABU_AFTER.localNameLang,
          summary: DABU_AFTER.summary,
          body: DABU_AFTER.body as unknown as JsonValue,
          materials: DABU_AFTER.materials,
          techniques: DABU_AFTER.techniques,
          coverId: DABU_AFTER.coverId,
          status: "PUBLISHED",
          publishedAt: craft.publishedAt ?? new Date()
        })
      );
      for (const { entry, asset } of changing) {
        written(
          `the Dabu picture ${entry.assetId}`,
          await tx.orm.public.CraftMedia.where({ craftId: craft.id, assetId: entry.assetId }).updateFirst({ caption: entry.caption })
        );
        if (asset && (asset.altText !== entry.alt || asset.credit !== PICTURE_CREDIT)) {
          const after = written(
            `picture ${entry.assetId}`,
            await tx.orm.public.MediaAsset.where({ id: entry.assetId })
              .select("id", "altText", "credit", "fileName")
              .updateFirst({ altText: entry.alt, credit: PICTURE_CREDIT })
          );
          await tx.orm.public.AuditLog.create({
            action: "UPDATE",
            entityType: "MediaAsset",
            entityId: entry.assetId,
            entityLabel: asset.fileName,
            before: snapshot(asset),
            after: snapshot(after),
            userAgent: USER_AGENT
          });
        }
      }
      const media2 = await tx.orm.public.CraftMedia.where({ craftId: craft.id }).select("assetId", "caption", "position").all();
      await tx.orm.public.AuditLog.create({
        action: "PUBLISH",
        entityType: "Craft",
        entityId: craft.id,
        entityLabel: craft.name,
        before: snapshot(before),
        after: snapshot({ ...updated, media: media2 }),
        userAgent: USER_AGENT
      });
      return "changed";
    },
    { timeout: 60_000 }
  );
}

async function publishArticle(article: Article, publishedAt: Date): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.Post.where({ slug: article.slug }).first();
    if (existing) {
      const same =
        existing.deletedAt === null &&
        existing.status === "PUBLISHED" &&
        existing.title === article.title &&
        existing.excerpt === article.excerpt &&
        existing.coverId === (await coverId(tx, article.cover)).id &&
        isDeepStrictEqual(existing.body, article.body);
      if (same) return "done";
      console.log(`  SKIPPED   article ${article.slug}: the address is taken by a record that differs from this article; left alone`);
      return "conflict";
    }
    const broken = await linkProblems(tx, linksOf(article.body));
    if (broken.length > 0) {
      console.log(`  SKIPPED   article ${article.slug}: it links to ${broken.join(", ")}, which is not live`);
      return "missing";
    }
    const cover = await coverId(tx, article.cover);
    if (cover.problem) {
      console.log(`  SKIPPED   article ${article.slug}: ${cover.problem}`);
      return "missing";
    }
    const text = plainText(article.body);
    console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} article /news/${article.slug}`);
    console.log(`      title:   ${show(article.title)}`);
    console.log(`      excerpt: ${show(article.excerpt)}`);
    console.log(`      cover:   ${article.cover ? `${article.cover.name}${"picture" in article.cover ? ` (${article.cover.picture})` : ""}` : "(none)"}`);
    console.log(`      links:   ${linksOf(article.body).join(", ")}`);
    console.log(`      body (${text.split(/\s+/).filter(Boolean).length} words):`);
    for (const line of text.split("\n").filter((entry) => entry.trim().length > 0)) console.log(`        | ${line}`);
    PLANNED.add(`news/${article.slug}`);
    if (!APPLY) return "changed";
    const created = await tx.orm.public.Post.create({
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt,
      body: article.body as unknown as JsonValue,
      coverId: cover.id,
      status: "PUBLISHED",
      publishedAt,
      readingMinutes: readingMinutes(text)
    });
    await tx.orm.public.AuditLog.create({
      action: "PUBLISH",
      entityType: "Post",
      entityId: created.id,
      entityLabel: created.title,
      after: snapshot(created),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. The fourth workshop's event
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
    "The 4th Toolkit Workshop under Shristi O Anusandhan, on the stone craft traditions of India, was held from 12 to 23 November 2026 at IIT Kharagpur. Thirteen artisans of India’s stone carving and inlay traditions demonstrated their tools, materials and processes, which the Centre documented.",
  body: doc(
    p(
      `The 4th Toolkit Workshop under Shristi O Anusandhan, on the stone craft traditions of India, was held from 12 to 23 November 2026 at the ${RMSOEE}. It was organised by the `,
      `${CENTRE}, IIT Kharagpur, in collaboration with the ${DCH}.`
    ),
    p(
      "Thirteen artisans took part, master artisans of Varanasi soft stone jali work and Agra marble inlay from Uttar Pradesh, Mahabalipuram stone sculpture from Tamil Nadu, Konark stone carving from Odisha, the agates of Cambay from Gujarat, and the stone carving traditions of Meghalaya and of Mysuru in Karnataka."
    ),
    p(
      "Researchers held 17 recorded interview sessions, in Hindi, English and Odia, and documented the artisans’ tools, finished pieces and methods in photographs and video."
    ),
    p(
      "Who took part, and what the workshop recorded, from 62 tools and 21 objects to six step-by-step process records, is set out in the article ",
      link(ARTICLE_4_TITLE, ARTICLE_4),
      ". Its ",
      link("photographs", ALBUM_4),
      " are in the Gallery."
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

/** The event's new cover: the photograph that leads the fourth workshop's album. */
const EVENT_4_COVER: CoverRef = { picture: "w4-01.jpg", name: "the fourth workshop's album cover" };

type EventState = typeof EVENT_4_BEFORE;

function eventState(row: {
  title: string;
  subtitle: string | null;
  summary: string | null;
  body: JsonValue | null;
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
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.CoeEvent.where({ slug: FOURTH_WORKSHOP, deletedAt: null }).first();
    if (!row) {
      console.log(`  MISSING   event ${FOURTH_WORKSHOP}`);
      return "missing";
    }
    const current = eventState(row);
    const cover = await coverId(tx, EVENT_4_COVER);
    const textDone = isDeepStrictEqual(current, EVENT_4_AFTER);
    if (textDone && cover.id !== null && row.coverId === cover.id) return "done";
    if (row.coverId !== null && row.coverId !== cover.id) {
      console.log(`  SKIPPED   event ${FOURTH_WORKSHOP}: it has been given a cover since this was written; left alone`);
      return "conflict";
    }
    if (cover.problem) {
      console.log(`  SKIPPED   event ${FOURTH_WORKSHOP}: ${cover.problem}`);
      return "missing";
    }
    if (!textDone && !isDeepStrictEqual(current, EVENT_4_BEFORE)) {
      const differs = (Object.keys(EVENT_4_BEFORE) as (keyof EventState)[]).filter(
        (key) => !isDeepStrictEqual(current[key], EVENT_4_BEFORE[key])
      );
      const hint = differs.includes("subtitle") && row.subtitle === "Upcoming event" ? " — run scripts/fix-content-2026-12-24.ts first" : "";
      console.log(`  SKIPPED   event ${FOURTH_WORKSHOP}: ${differs.join(", ")} edited since${hint}; left alone`);
      return "conflict";
    }
    const broken = await linkProblems(tx, linksOf(EVENT_4_AFTER.body));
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
    if (row.coverId === null) console.log(`      coverId\n        (empty)\n     -> ${cover.id ?? `${EVENT_4_COVER?.name}, once imported`}`);
    if (!APPLY) return "changed";
    const after = written(
      `event ${FOURTH_WORKSHOP}`,
      await tx.orm.public.CoeEvent.where({ id: row.id }).updateFirst({
        title: EVENT_4_AFTER.title,
        summary: EVENT_4_AFTER.summary,
        body: EVENT_4_AFTER.body as unknown as JsonValue,
        venue: EVENT_4_AFTER.venue,
        address: EVENT_4_AFTER.address,
        latitude: EVENT_4_AFTER.latitude,
        longitude: EVENT_4_AFTER.longitude,
        startsAt: new Date(EVENT_4_AFTER.startsAt),
        endsAt: new Date(EVENT_4_AFTER.endsAt),
        capacity: EVENT_4_AFTER.capacity,
        coverId: cover.id
      })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "CoeEvent",
      entityId: row.id,
      entityLabel: after.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 6 and 7. Field fixes: event details, and the grammar and copy pass
// ─────────────────────────────────────────────────────────────────────────────

type Scalar = string | number | null | readonly string[] | DocNode;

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
  entityType: "CoeEvent" | "Person" | "ResearchArea" | "PageSection" | "Setting" | "GalleryAlbum" | "Post" | "Publication" | "MediaAsset";
  /** The slug, the section's id, or the setting's key. */
  key: string;
  changes: readonly Change[];
}

type Row = Record<string, unknown>;

/** An update's data, cast the way the audit page's rollback casts a snapshot (app/studio/audit/page.tsx). */
type UpdateOf<Model extends string> = MutationUpdateInput<Contract, Model, "public">;

const MODELS = {
  CoeEvent: {
    find: (tx: DbClient, key: string) => tx.orm.public.CoeEvent.where({ slug: key, deletedAt: null }).first(),
    update: async (tx: DbClient, row: Row, data: Row) =>
      written(`CoeEvent ${row.id as string}`, await tx.orm.public.CoeEvent.where({ id: row.id as string }).updateFirst(data as UpdateOf<"CoeEvent">)),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.title as string
  },
  Person: {
    find: (tx: DbClient, key: string) => tx.orm.public.Person.where({ slug: key, deletedAt: null }).first(),
    update: async (tx: DbClient, row: Row, data: Row) =>
      written(`Person ${row.id as string}`, await tx.orm.public.Person.where({ id: row.id as string }).updateFirst(data as UpdateOf<"Person">)),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.name as string
  },
  ResearchArea: {
    find: (tx: DbClient, key: string) => tx.orm.public.ResearchArea.where({ slug: key, deletedAt: null }).first(),
    update: async (tx: DbClient, row: Row, data: Row) =>
      written(
        `ResearchArea ${row.id as string}`,
        await tx.orm.public.ResearchArea.where({ id: row.id as string }).updateFirst(data as UpdateOf<"ResearchArea">)
      ),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.title as string
  },
  PageSection: {
    find: (tx: DbClient, key: string) => tx.orm.public.PageSection.where({ id: key }).first(),
    update: async (tx: DbClient, row: Row, data: Row) =>
      written(
        `PageSection ${row.id as string}`,
        await tx.orm.public.PageSection.where({ id: row.id as string }).updateFirst(data as UpdateOf<"PageSection">)
      ),
    id: (row: Row) => row.id as string,
    label: (row: Row) => (row.label as string | null) ?? (row.type as string)
  },
  Setting: {
    find: (tx: DbClient, key: string) => tx.orm.public.Setting.where({ key }).first(),
    update: async (tx: DbClient, row: Row, data: Row) =>
      written(`Setting ${row.key as string}`, await tx.orm.public.Setting.where({ key: row.key as string }).updateFirst(data as UpdateOf<"Setting">)),
    id: (row: Row) => row.key as string,
    label: (row: Row) => `Settings — ${row.key as string}`
  },
  GalleryAlbum: {
    find: (tx: DbClient, key: string) => tx.orm.public.GalleryAlbum.where({ slug: key, deletedAt: null }).first(),
    update: async (tx: DbClient, row: Row, data: Row) =>
      written(
        `GalleryAlbum ${row.id as string}`,
        await tx.orm.public.GalleryAlbum.where({ id: row.id as string }).updateFirst(data as UpdateOf<"GalleryAlbum">)
      ),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.title as string
  },
  Post: {
    find: (tx: DbClient, key: string) => tx.orm.public.Post.where({ slug: key, deletedAt: null }).first(),
    update: async (tx: DbClient, row: Row, data: Row) =>
      written(`Post ${row.id as string}`, await tx.orm.public.Post.where({ id: row.id as string }).updateFirst(data as UpdateOf<"Post">)),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.title as string
  },
  Publication: {
    find: (tx: DbClient, key: string) => tx.orm.public.Publication.where({ slug: key, deletedAt: null }).first(),
    update: async (tx: DbClient, row: Row, data: Row) =>
      written(
        `Publication ${row.id as string}`,
        await tx.orm.public.Publication.where({ id: row.id as string }).updateFirst(data as UpdateOf<"Publication">)
      ),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.title as string
  },
  MediaAsset: {
    find: (tx: DbClient, key: string) => tx.orm.public.MediaAsset.where({ id: key, deletedAt: null }).first(),
    update: async (tx: DbClient, row: Row, data: Row) =>
      written(
        `MediaAsset ${row.id as string}`,
        await tx.orm.public.MediaAsset.where({ id: row.id as string }).updateFirst(data as UpdateOf<"MediaAsset">)
      ),
    id: (row: Row) => row.id as string,
    label: (row: Row) => row.fileName as string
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

function shown(value: unknown): string {
  return value && typeof value === "object" && (value as DocNode).type === "doc" ? show(plainText(value as DocNode)) : show(value);
}

function describe(change: Change): string {
  const where = `${change.field}${"path" in change && change.path ? "." + change.path.join(".") : ""}`;
  if (change.kind === "unlink") return `${where}: unlink ${show(change.text)} (was ${change.href}) — ${change.why}`;
  if (change.kind === "drop") return `${where}: remove the paragraph ${show(change.text)} — ${change.why}`;
  return `${where} — ${change.why}\n        ${shown(change.from)}\n     -> ${shown(change.to)}`;
}

async function applyFix(fix: Fix): Promise<Outcome> {
  const model = MODELS[fix.entityType];
  return db.transaction(async (tx) => {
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
    const authors = fix.entityType === "Publication" ? await publicationAuthorOrder(tx, fix.key, model.id(row)) : null;
    if (authors?.problem) {
      console.log(`  SKIPPED   ${fix.entityType} ${fix.key}: ${authors.problem} — edited since; record left alone`);
      return "conflict";
    }
    if (pending.length === 0 && !authors?.moves.length) return "done";
    const added = pending.flatMap((change) => {
      if (change.kind !== "set" || !change.to || typeof change.to !== "object" || !("type" in change.to)) return [];
      const before = new Set(change.from && typeof change.from === "object" && "type" in change.from ? linksOf(change.from as DocNode) : []);
      return linksOf(change.to as DocNode).filter((href) => href.startsWith("/") && !before.has(href));
    });
    const broken = await linkProblems(tx, added);
    if (broken.length > 0) {
      console.log(`  SKIPPED   ${fix.entityType} ${fix.key}: it would link to ${broken.join(", ")}, which is not live`);
      return "missing";
    }
    console.log(`  ${APPLY ? "CHANGED" : "WOULD CHANGE"} ${fix.entityType} ${fix.key} (${model.label(row)}):`);
    for (const change of pending) console.log(`      ${describe(change)}`);
    if (authors?.moves.length) {
      console.log(`      Centre authors, in the order the feature prints them\n        ${authors.before.join(", ")}\n     -> ${PUBLICATION_AUTHORS.join(", ")}`);
    }
    if (!APPLY) return "changed";
    // The values go as they are. Prisma 7 needed its JSON-null marker to empty a Json column; Prisma 8 has
    // one null. No fix below empties a Json column: the five that set a field to null set a number or a
    // text column, which both versions write as SQL NULL.
    const data: Row = { ...values };
    const after = pending.length > 0 ? ((await model.update(tx, row, data)) as Row) : row;
    for (const move of authors?.moves ?? []) {
      written(
        `the author ${move.personId} of ${fix.key}`,
        await tx.orm.public.PublicationAuthor.where({ publicationId: model.id(row), personId: move.personId }).updateFirst({
          position: move.position
        })
      );
    }
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: fix.entityType,
      entityId: model.id(row),
      entityLabel: model.label(after),
      before: snapshot(authors ? { ...row, centreAuthors: authors.before } : row),
      after: snapshot(authors ? { ...after, centreAuthors: PUBLICATION_AUTHORS } : after),
      userAgent: USER_AGENT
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
      { kind: "set", field: "body", from: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The Second Craft Toolkit Workshop on Bamboo and Cane Craft and Hand Block Printing was organised from 17 to 27 June 2026 at the SHRISTI and ANUSANDHAN centres of IIT Kharagpur. It was conducted under the Centre of Excellence for Unified AI-Enabled Art and Craft Ecosystem Platform in collaboration with the Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The workshop brought together 16 artisans from Rajasthan, Gujarat, Andhra Pradesh, Uttar Pradesh, Uttarakhand, and Jammu and Kashmir. They represented several traditions, including Bagru printing, Sanganeri printing, Dabu printing, Kalamkari, Ajrakh, cane craft, bamboo craft, and Ringal craft.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The main purpose of the workshop was to document traditional craft knowledge directly from artisans. Particular attention was given to their tools, raw materials, production processes, inherited skills, cultural practices, and everyday challenges.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"During the morning sessions, designers and researchers interacted individually with the artisans. These discussions helped the team understand each artisan’s background, working methods, material knowledge, tool requirements, and possibilities for product improvement.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The artisans also demonstrated their craft processes. Photographs, videos, audio recordings, interviews, and field notes were collected to document the different stages of production and the practical knowledge involved in each craft.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"In hand block printing, the workshop documented fabric preparation, dye preparation, block printing, drying, washing, colour fixing, and finishing. The artisans demonstrated how precision, pressure, colour distribution, and block alignment influence the quality of the printed fabric.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"For bamboo and cane crafts, the documentation covered material selection, cutting, cleaning, splitting, sizing, treatment, weaving, shaping, assembly, polishing, and finishing. The discussions highlighted how artisans use experience-based knowledge to select appropriate materials and produce strong, functional, and attractive objects.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The afternoon sessions encouraged collective interaction among artisans, designers, experts, researchers, and project members. These discussions explored design development, improved tools, sustainability, innovation, market opportunities, and the future development of traditional crafts.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"A public exhibition was organised during the final three evenings of the workshop. Artisans displayed their products and conducted live demonstrations, allowing campus residents and outside visitors to interact with them and understand the technical and cultural value of handmade products.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"One of the workshop’s major achievements was the development and use of the Field Repository App. The app made it possible to systematically collect, categorise, and store artisan profiles, interviews, photographs, process videos, audio recordings, tools, materials, products, and field observations.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The workshop resulted in a detailed craft toolkit report and a structured digital collection of craft-related information. It also strengthened knowledge exchange among artisans, designers, researchers, experts, and members of the public.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"Overall, the workshop demonstrated that traditional crafts are not merely finished products. They represent interconnected systems of technical skill, cultural memory, material knowledge, ecological understanding, and community practice. The collected information will support future research, craft preservation, innovation, education, and the sustainable development of artisan communities.","type":"text"}]}]}, to: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The Second Craft Toolkit Workshop on Bamboo and Cane Craft and Hand Block Printing was organised under Shristi O Anusandhan from 17 to 27 June 2026 at IIT Kharagpur. It was conducted under the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform in collaboration with the Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The workshop brought together 16 artisans from Rajasthan, Gujarat, Andhra Pradesh, Uttar Pradesh, Uttarakhand, and Jammu and Kashmir. They represented several traditions, including Bagru printing, Sanganeri printing, Dabu printing, Kalamkari, Ajrakh, cane craft, bamboo craft, and Ringal craft.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The main purpose of the workshop was to document traditional craft knowledge directly from artisans. Particular attention was given to their tools, raw materials, production processes, inherited skills, cultural practices, and everyday challenges.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"During the morning sessions, designers and researchers interacted individually with the artisans. These discussions helped the team understand each artisan’s background, working methods, material knowledge, tool requirements, and possibilities for product improvement.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The artisans also demonstrated their craft processes. Photographs, videos, audio recordings, interviews, and field notes were collected to document the different stages of production and the practical knowledge involved in each craft.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"In hand block printing, the workshop documented fabric preparation, dye preparation, block printing, drying, washing, colour fixing, and finishing. The artisans demonstrated how precision, pressure, colour distribution, and block alignment influence the quality of the printed fabric.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"For bamboo and cane crafts, the documentation covered material selection, cutting, cleaning, splitting, sizing, treatment, weaving, shaping, assembly, polishing, and finishing. The discussions highlighted how artisans use experience-based knowledge to select appropriate materials and produce strong, functional, and attractive objects.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The afternoon sessions encouraged collective interaction among artisans, designers, experts, researchers, and project members. These discussions explored design development, improved tools, sustainability, innovation, market opportunities, and the future development of traditional crafts.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"A public exhibition was organised during the final three evenings of the workshop. Artisans displayed their products and conducted live demonstrations, allowing campus residents and outside visitors to interact with them and understand the technical and cultural value of handmade products.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"One of the workshop’s major achievements was the development and use of the Field Repository App. The app made it possible to systematically collect, categorise, and store artisan profiles, interviews, photographs, process videos, audio recordings, tools, materials, products, and field observations.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The workshop resulted in a detailed craft toolkit report and a structured digital collection of craft-related information. It also strengthened knowledge exchange among artisans, designers, researchers, experts, and members of the public.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"Overall, the workshop demonstrated that traditional crafts are not merely finished products. They represent interconnected systems of technical skill, cultural memory, material knowledge, ecological understanding, and community practice. The collected information will support future research, craft preservation, innovation, education, and the sustainable development of artisan communities.","type":"text"}]}]}, why: "the Centre's name, as the site settings give it; Shristi O Anusandhan is the name of the workshop series, as the Centre's posters give it, not two centres of IIT Kharagpur; also the Centre's name, as the site settings give it" }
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
      { kind: "text", field: "bio", from: "IIT  Kharagpur", to: "IIT Kharagpur", why: "punctuation" },
      { kind: "set", field: "department", from: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform at IIT Kharagpur, Faculty, Rajendra Misra School of Engineering Entrepreneurship", to: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform at IIT Kharagpur, Faculty, Rajendra Mishra School of Engineering Entrepreneurship", why: "the school's name as IIT Kharagpur gives it (see.iitkgp.ac.in): Rajendra Mishra School of Engineering Entrepreneurship" }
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
      { kind: "rich", field: "bioRich", from: "Currently, I am associated", to: "Currently, he is associated", why: "the biography is in the third person; this sentence slipped into the first" },
      { kind: "set", field: "department", from: "Rajendra Mishra School of Engineering and Entrepreneurship", to: "Rajendra Mishra School of Engineering Entrepreneurship", why: "the school's name as IIT Kharagpur gives it (see.iitkgp.ac.in): Rajendra Mishra School of Engineering Entrepreneurship" },
      { kind: "set", field: "bio", from: "Suvadeep Swain Acharya is a postgraduate gold medallist and GATE-qualified research scholar at Rajendra Mishra School of Engineering and Entrepreneurship, IIT Kharagpur. Associated with the AI-enabled Craft Ecosystem Centre of Excellence, his research interests include developing prototypes and innovation tools for empowering artisans, craft digitisation, and sustainable livelihoods. He has paper publications and foundational AI training.", to: "Suvadeep Swain Acharya is a postgraduate gold medallist and GATE-qualified research scholar at the Rajendra Mishra School of Engineering Entrepreneurship, IIT Kharagpur. Associated with the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, his research interests include developing prototypes and innovation tools for empowering artisans, craft digitisation, and sustainable livelihoods. He has published papers and has foundational training in AI.", why: "the school's name as IIT Kharagpur gives it (see.iitkgp.ac.in): Rajendra Mishra School of Engineering Entrepreneurship; the Centre's name, as the site settings give it; a clumsy last sentence" }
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
      { kind: "set", field: "bio", from: "Subhrima Bandyopadhyay is currently working as a Research Assistant in the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform. She completed her postgraduate degree in Sociology from Presidency University, Kolkata in 2026. Her primary interest is in the intersection of body, mobility and materiality. In her postgraduate dissertation she worked on the intersection of human-machine relationship and pious labour in the factory-scape of Howrah. She has gained experience in skills like fieldwork, archiving, translating and transcribing and have also assisted in various ongoing res", to: "Subhrima Bandyopadhyay is currently working as a Research Assistant in the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform. She completed her postgraduate degree in Sociology from Presidency University, Kolkata in 2026. Her primary interest is in the intersection of body, mobility and materiality. In her postgraduate dissertation she worked on the intersection of human-machine relationship and pious labour in the factory-scape of Howrah. She has gained experience in skills like fieldwork, archiving, translating and transcribing and has also assisted in various ongoing research and projects.", why: "cut off mid-word at 600 characters by an import; finished in the words of her full biography; \"research\" is uncountable" },
      { kind: "set", field: "bioRich", from: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"Subhrima Bandyopadhyay is currently working as a Research Assistant in the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform. She completed her postgraduate degree in Sociology from Presidency University, Kolkata in 2026. Her primary interest is in the intersection of body, mobility and materiality. In her postgraduate dissertation she worked on the intersection of human-machine relationship and pious labour in the factory-scape of Howrah. She has gained experience in skills like fieldwork, archiving, translating and transcribing and have also assisted in various ongoing researches and projects. She has previously presented her papers in multiple conferences, workshops and summer schools. Her recent co-published work deals with the politics of translation of the Miya Poetries of Assam. She also engaged in a project of archiving the soundscapes of factories in Howrah granted by Learning Labs South Asia.","type":"text"}]}]}, to: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"Subhrima Bandyopadhyay is currently working as a Research Assistant in the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform. She completed her postgraduate degree in Sociology from Presidency University, Kolkata in 2026. Her primary interest is in the intersection of body, mobility and materiality. In her postgraduate dissertation she worked on the intersection of human-machine relationship and pious labour in the factory-scape of Howrah. She has gained experience in skills like fieldwork, archiving, translating and transcribing and has also assisted in various ongoing research and projects. She has previously presented her papers at multiple conferences, workshops and summer schools. Her recent co-published work deals with the politics of translation of the Miya Poetries of Assam. She also engaged in a project of archiving the soundscapes of factories in Howrah granted by Learning Labs South Asia.","type":"text"}]}]}, why: "agreement; \"research\" is uncountable; papers are presented at conferences" }
    ]
  },
  {
    entityType: "Person",
    key: "jibesh-patra",
    changes: [
      { kind: "set", field: "bio", from: "Assistant Professor,  Computer Science and Engineering,  IIT KGP", to: "Assistant Professor, Computer Science and Engineering, IIT Kharagpur", why: "punctuation; the Institute's name in full, as everywhere else on the site" }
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
      { kind: "set", field: "bio", from: "Arindom is a researcher working at the intersection of AI/ML and intelligent information systems. He has over two years of experience in software development and has built and shipped end-to-end software products across diverse domains, including fashion technology, real estate, personal wellbeing, and quick commerce.", to: "Arindom Aich is a researcher working at the intersection of AI/ML and intelligent information systems. He has over two years of experience in software development and has built and shipped end-to-end software products across diverse domains, including fashion technology, real estate, personal wellbeing, and quick commerce.", why: "his full name, as the biography below gives it" },
      { kind: "set", field: "bioRich", from: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"ARINDOM AICH","type":"text"},{"type":"hardBreak"},{"text":"Researcher | AI/ML & Intelligent Information Systems | Software Engineer","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"PROFESSIONAL SUMMARY:","type":"text"},{"type":"hardBreak"},{"text":"Arindom Aich is a researcher working at the intersection of Artificial Intelligence/Machine Learning and intelligent information systems. He has over two years of experience in software development and has built and shipped end-to-end software products across diverse domains, including fashion technology, real estate, personal wellbeing, and quick commerce. His experience combines practical software engineering with research and development in AI-enabled systems.","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"PROFESSIONAL EXPERIENCE:","type":"text"},{"type":"hardBreak"},{"text":"1. Project Research Assistant","type":"text"},{"type":"hardBreak"},{"text":"Centre of Excellence for the Unified AI-Enabled Craft Ecosystem Platform, IIT Kharagpur","type":"text"},{"type":"hardBreak"},{"text":"June 2026 – Present","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"- Contributing to research and development activities for the Unified AI-Enabled Craft Ecosystem Platform.","type":"text"},{"type":"hardBreak"},{"text":"- Working on AI-enabled information systems and knowledge-intensive applications within the craft ecosystem.","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"2. Software Development Engineer – 1","type":"text"},{"type":"hardBreak"},{"text":"Octopi Labs India Pvt. Ltd., Bengaluru","type":"text"},{"type":"hardBreak"},{"text":"September 2024 – June, 2026","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"- Collaborated with cross-functional teams to develop scalable software solutions and improve software performance.","type":"text"},{"type":"hardBreak"},{"text":"- Designed and implemented end-to-end software solutions with a focus on backend development.","type":"text"},{"type":"hardBreak"},{"text":"- Technologies: Java, Spring Boot, Hibernate, MySQL, Docker, React.","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"Selected Projects:","type":"text"},{"type":"hardBreak"},{"text":"- AiRen Style: AI assisted fashion platform where users can virtually try on the cloths as personalised by AI stylists as per the users request and facilitate the buying link for the same.","type":"text"},{"type":"hardBreak"},{"text":"- Coremax: Designed and implemented a comprehensive medical platform integrating data management and billing systems, reducing administrative overhead by 40%.","type":"text"},{"type":"hardBreak"},{"text":"- Gasolina: Developed a wallet-payment solution for gas stations featuring multi-level user management and secure QR-based payments.","type":"text"},{"type":"hardBreak"},{"text":"- Marola: Developed the backend for a bio-field stress-relief application with multi-tier subscriptions, sound-based features, and an MLM structure.","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"3. Software Development Intern","type":"text"},{"type":"hardBreak"},{"text":"Octopi Labs India Pvt. Ltd.","type":"text"},{"type":"hardBreak"},{"text":"March 2024 – August 2024","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"- Worked with Java, Spring Boot, Hibernate, MySQL, Docker, and React.","type":"text"},{"type":"hardBreak"},{"text":"- Rent-savvy: Developed a platform connecting brokers, financial institutions, and tenants to streamline financing processes.","type":"text"},{"type":"hardBreak"},{"text":"- Integrated DocuSign for digital tenancy agreements involving multiple parties.","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"4. Intern","type":"text"},{"type":"hardBreak"},{"text":"C-DAC Pune","type":"text"},{"type":"hardBreak"},{"text":"July 2023 – August 2023","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"- Worked with Open5GS, UERANSIM, Python, and Ubuntu.","type":"text"},{"type":"hardBreak"},{"text":"- Worked on advancements in 5G simulation testbed integration, leveraging UERANSIM and Open5GS for network performance evaluation.","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"5. Web Development Intern","type":"text"},{"type":"hardBreak"},{"text":"Navalogy Club, Tezpur University","type":"text"},{"type":"hardBreak"},{"text":"April 2023 – June 2023","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"- Worked with React and Redux Toolkit.","type":"text"},{"type":"hardBreak"},{"text":"- Contributed to the Ensuring QoS in Internet of Medical Things (IoMT) using Software-Defined Networking (SDN) project, funded by the Ministry of Electronics and Information Technology, Government of India.","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"TECHNICAL SKILLS:","type":"text"},{"type":"hardBreak"},{"text":"Programming Languages:","type":"text"},{"type":"hardBreak"},{"text":"Java, JavaScript, TypeScript, Python, C, C++, MATLAB, SQL","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"Frameworks & Libraries:","type":"text"},{"type":"hardBreak"},{"text":"Spring Boot, Hibernate, React, Redux Toolkit, Flask, LangChain","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"Databases & Data Systems:","type":"text"},{"type":"hardBreak"},{"text":"MySQL, SQLite, Apache Cassandra, ChromaDB","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"Infrastructure & Tools:","type":"text"},{"type":"hardBreak"},{"text":"Docker, Open5GS, UERANSIM, Ubuntu, Streamlit","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"AI/ML & Intelligent Systems:","type":"text"},{"type":"hardBreak"},{"text":"Machine Learning, Retrieval-Augmented Generation (RAG), Semantic Search, Information Retrieval, Knowledge Management","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"EDUCATION:","type":"text"},{"type":"hardBreak"},{"text":"1. Bachelor of Technology – Computer Science and Engineering","type":"text"},{"type":"hardBreak"},{"text":"Tezpur University, Tezpur, Assam","type":"text"},{"type":"hardBreak"},{"text":"November 2020 – June 2024","type":"text"},{"type":"hardBreak"},{"text":"CGPA: 8.04/10","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"2. Higher Secondary","type":"text"},{"type":"hardBreak"},{"text":"Ramanujan Junior College, Nagaon, Assam","type":"text"},{"type":"hardBreak"},{"text":"June 2017 – June 2019","type":"text"},{"type":"hardBreak"},{"text":"Percentage: 79.20%","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"3. HSLC","type":"text"},{"type":"hardBreak"},{"text":"Sankardev Shishu/Vidya Niketan, Biswanath Chariali, Assam","type":"text"},{"type":"hardBreak"},{"text":"January 2005 – May 2017","type":"text"},{"type":"hardBreak"},{"text":"Percentage: 88.83%","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"ACHIEVEMENTS","type":"text"},{"type":"hardBreak"},{"text":"- Qualified GATE CS 2024.","type":"text"},{"type":"hardBreak"},{"text":"- Patent published for “IoMT based hospital network system with OpenFlow QoS support and Cloud/FOG offloading.”","type":"text"},{"type":"hardBreak"},{"text":"- Secured 2nd position in BrainBox, an idea-presentation competition organized by Tezpur University Robotics Society.","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"PROFESSIONAL STRENGTHS","type":"text"},{"type":"hardBreak"},{"text":"- Cross-functional collaboration","type":"text"},{"type":"hardBreak"},{"text":"- Problem-solving and analytical thinking","type":"text"},{"type":"hardBreak"},{"text":"- Clear technical communication","type":"text"},{"type":"hardBreak"},{"text":"- Adaptability to new technologies and workflows","type":"text"},{"type":"hardBreak"},{"text":"- Leadership and mentorship","type":"text"}]}]}, to: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"type":"text","text":"Arindom Aich is a Project Research Assistant at the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, IIT Kharagpur, which he joined in June 2026. He works where artificial intelligence and machine learning meet intelligent information systems, on AI-enabled information systems and knowledge-intensive applications for the craft ecosystem."}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"type":"text","text":"Before joining the Centre, he spent more than two years at Octopi Labs India Pvt. Ltd., Bengaluru: as a software development intern from March 2024, and as a Software Development Engineer from September 2024 to June 2026. There he designed and built end-to-end software with a focus on the backend, using Java, Spring Boot, Hibernate, MySQL, Docker and React. His projects included an AI-assisted fashion platform on which users virtually try on clothes chosen by AI stylists, a medical platform integrating data management and billing, a wallet-payment system for gas stations with QR-based payments, and a platform connecting brokers, financial institutions and tenants, with DocuSign for digital tenancy agreements."}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"type":"text","text":"Earlier, he interned at C-DAC Pune, integrating a 5G simulation testbed with UERANSIM and Open5GS, and was a web development intern at the Navalogy Club of Tezpur University, on a project funded by the Ministry of Electronics and Information Technology to ensure quality of service in the Internet of Medical Things using software-defined networking."}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"type":"text","text":"He holds a B.Tech. in Computer Science and Engineering from Tezpur University (2024) and qualified GATE CS in 2024. He has a published patent for an IoMT-based hospital network system with OpenFlow QoS support and cloud and fog offloading, and won second place in BrainBox, an idea-presentation competition of the Tezpur University Robotics Society. His technical work spans Java, Python, TypeScript and SQL, retrieval-augmented generation, semantic search, information retrieval and knowledge management."}]}]}, why: "consistency within the record; punctuation; British spelling, as the rest of the site; the Centre's name, as the site settings give it; a pasted CV (headings, school marks, a skills list) turned into a short third-person biography, keeping the CV's facts about his work, education and achievements; also British spelling and the Centre's name" }
    ]
  },
  {
    entityType: "Person",
    key: "jishan-aich",
    changes: [
      { kind: "set", field: "bio", from: "Exploring LLMs and Generative AI with a great affinity towards theoretical computer science", to: "Jishan Aich is exploring LLMs and generative AI, with a great affinity for theoretical computer science.", why: "a fragment made into a third-person sentence, as the other biographies are" },
      { kind: "set", field: "bioRich", from: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"Hi! I am Jishan currently a research scholar under Prof. Sudip Misra and Prof. Priyadarshi Patnaik working in SWAN Lab and Centre Of Excellence for AI-Enabled Craft Ecosystem","type":"text"}]}]}, to: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"Jishan Aich is a research scholar working under Prof. Sudip Misra and Prof. Priyadarshi Patnaik in the SWAN Lab and at the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform.","type":"text"}]}]}, why: "punctuation; the Centre's name, as the site settings give it; third person, as the other biographies are" }
    ]
  },
  {
    entityType: "Person",
    key: "subham-mondal",
    changes: [
      { kind: "rich", field: "bioRich", from: "a practicing visual artist", to: "a practising visual artist", why: "British spelling, as the rest of the site" },
      { kind: "rich", field: "bioRich", from: "has been practicing art", to: "has been practising art", why: "British spelling, as the rest of the site" },
      { kind: "drop", field: "bioRich", text: "Certainly. I have converted it into third person while keeping all the information and meaning intact.", why: "a note from whoever rewrote the biography, pasted in above it by mistake" },
      { kind: "set", field: "bio", from: "Subham Mondal is a visual artist and PhD scholar at IIT Kharagpur, exploring the intersections of painting, new media, and aesthetic experience. He holds a BFA from the Government College of Art & Craft, Calcutta, and an MFA from the University of Hyderabad. His practice engages with traditional and contemporary, new media art.", to: "Subham Mondal is a visual artist and PhD scholar at IIT Kharagpur, exploring the intersections of painting, new media, and aesthetic experience. He holds a BFA from the Government College of Art & Craft, Calcutta, and an MFA from the University of Hyderabad. His practice spans traditional mediums and new media art.", why: "\"traditional and contemporary, new media art\" did not parse; the full biography says painting and other traditional mediums, and new media art" }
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
      { kind: "set", field: "researchInterests", from: ["Artificial Intelligence","Machine Learning","Deep Learning","Large Language Models (LLMs)","Natural Language Processing (NLP)","Retrieval-Augmented Generation (RAG)","Intelligent Tutoring Systems","and AI-driven Digital Learning."], to: ["Artificial Intelligence","Machine Learning","Deep Learning","Large Language Models (LLMs)","Natural Language Processing (NLP)","Retrieval-Augmented Generation (RAG)","Intelligent Tutoring Systems","AI-driven Digital Learning"], why: "research interests split on commas or carrying a sentence's \"and\" and full stop, so a chip read \"and Responsible AI.\"" },
      { kind: "set", field: "bio", from: "He is a Computer Science enthusiast with an interest in Artificial Intelligence, Machine Learning and Large Language Models. Currently working as a Project Research Assistant at IIT Kharagpur, he is involved in developing AI-driven solutions for knowledge sharing, digital learning and the preservation of India's traditional crafts.", to: "Subhadeep Ghosh is a Computer Science enthusiast with an interest in Artificial Intelligence, Machine Learning and Large Language Models. Currently working as a Project Research Assistant at IIT Kharagpur, he is involved in developing AI-driven solutions for knowledge sharing, digital learning and the preservation of India's traditional crafts.", why: "the biography never named him" },
      { kind: "set", field: "bioRich", from: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"He is a Computer Science enthusiast with a strong interest in Artificial Intelligence, Machine Learning, Deep Learning and Large Language Models. His technical interests include developing intelligent systems, exploring emerging AI technologies and building practical solutions to real-world challenges. He is particularly interested in LLM-based applications, Retrieval-Augmented Generation (RAG).","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"Currently, he is working as a Project Research Assistant at the Indian Institute of Technology Kharagpur under the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform (CXA), an initiative supported by the Ministry of Textiles, Government of India. As a member of the AI-LLM team, he contributes to developing AI-driven solutions for knowledge sharing, digital learning and the preservation of India's traditional art and craft heritage.","type":"text"}]}]}, to: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"Subhadeep Ghosh is a Computer Science enthusiast with a strong interest in Artificial Intelligence, Machine Learning, Deep Learning and Large Language Models. His technical interests include developing intelligent systems, exploring emerging AI technologies and building practical solutions to real-world challenges. He is particularly interested in LLM-based applications and Retrieval-Augmented Generation (RAG).","type":"text"},{"type":"hardBreak"},{"type":"hardBreak"},{"text":"Currently, he is working as a Project Research Assistant at the Indian Institute of Technology Kharagpur under the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, an initiative supported by the Ministry of Textiles, Government of India. As a member of the AI-LLM team, he contributes to developing AI-driven solutions for knowledge sharing, digital learning and the preservation of India's traditional art and craft heritage.","type":"text"}]}]}, why: "the biography never named him; a list missing its \"and\"; \"(CXA)\" after the Centre's name, which the site does not use" }
    ]
  },
  {
    entityType: "Post",
    key: "shristi-o-anusandhan-3rd-toolkit-workshop-on-mud-based-craft-traditions",
    changes: [
      { kind: "set", field: "body", from: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"Shristi O Anusandhan: 3rd Toolkit Workshop on Mud-Based Craft Traditions","type":"text","marks":[{"type":"bold"}]}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The ","type":"text"},{"text":"Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, IIT Kharagpur","type":"text","marks":[{"type":"bold"}]},{"text":", an initiative of the ","type":"text"},{"text":"Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India","type":"text","marks":[{"type":"bold"}]},{"text":", is organising the ","type":"text"},{"text":"3rd Toolkit Workshop under Shristi O Anusandhan","type":"text","marks":[{"type":"bold"}]},{"text":", dedicated to ","type":"text"},{"text":"Mud-Based Craft Traditions of India","type":"text","marks":[{"type":"bold"}]},{"text":", from ","type":"text"},{"text":"14th to 23rd September 2026","type":"text","marks":[{"type":"bold"}]},{"text":".","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The workshop will be hosted at the ","type":"text"},{"text":"Rajendra Misra School of Engineering Entrepreneurship & CoE at ABIF Building, IIT Kharagpur","type":"text","marks":[{"type":"bold"}]},{"text":" and will bring together artisans, researchers, designers, academicians and other stakeholders to explore the rich material, technical, cultural and scientific knowledge embedded within India’s mud-based craft traditions.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"As part of the Centre’s ongoing efforts towards the ","type":"text"},{"text":"documentation and development of a unified AI-enabled craft ecosystem","type":"text","marks":[{"type":"bold"}]},{"text":", the workshop will focus on understanding craft materials, tools, processes, techniques and practitioner knowledge through direct engagement and interdisciplinary inquiry. Particular emphasis will be placed on exploring the ","type":"text"},{"text":"science behind craft","type":"text","marks":[{"type":"bold"}]},{"text":"—including material behaviour, traditional techniques, process dependencies and the experiential knowledge developed by artisans over generations.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The workshop will provide a platform for ","type":"text"},{"text":"knowledge exchange, hands-on learning, systematic documentation and interdisciplinary collaboration","type":"text","marks":[{"type":"bold"}]},{"text":", while contributing to the preservation and contemporary understanding of India’s diverse craft heritage.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"Dates:","type":"text","marks":[{"type":"bold"}]},{"text":" 14th–23rd September 2026","type":"text"},{"type":"hardBreak"},{"text":"Venue:","type":"text","marks":[{"type":"bold"}]},{"text":" Rajendra Misra School of Engineering Entrepreneurship & CoE at ABIF Building, IIT Kharagpur","type":"text"},{"type":"hardBreak"},{"text":"Theme:","type":"text","marks":[{"type":"bold"}]},{"text":" Mud-Based Craft Traditions","type":"text"},{"type":"hardBreak"},{"text":"Organised by:","type":"text","marks":[{"type":"bold"}]},{"text":" Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, IIT Kharagpur","type":"text"},{"type":"hardBreak"},{"text":"An Initiative of:","type":"text","marks":[{"type":"bold"}]},{"text":" Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India","type":"text"}]}]}, to: {"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"Shristi O Anusandhan: 3rd Toolkit Workshop on Mud-Based Craft Traditions","type":"text","marks":[{"type":"bold"}]}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The ","type":"text"},{"text":"Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, IIT Kharagpur","type":"text","marks":[{"type":"bold"}]},{"text":", an initiative of the ","type":"text"},{"text":"Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India","type":"text","marks":[{"type":"bold"}]},{"text":", is organising the ","type":"text"},{"text":"3rd Toolkit Workshop under Shristi O Anusandhan","type":"text","marks":[{"type":"bold"}]},{"text":", dedicated to ","type":"text"},{"text":"Mud-Based Craft Traditions of India","type":"text","marks":[{"type":"bold"}]},{"text":", from ","type":"text"},{"text":"14th to 23rd September 2026","type":"text","marks":[{"type":"bold"}]},{"text":".","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The workshop will be hosted at the ","type":"text"},{"text":"Rajendra Mishra School of Engineering Entrepreneurship & CoE at ABIF Building, IIT Kharagpur","type":"text","marks":[{"type":"bold"}]},{"text":" and will bring together artisans, researchers, designers, academicians and other stakeholders to explore the rich material, technical, cultural and scientific knowledge embedded within India’s mud-based craft traditions.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"As part of the Centre’s ongoing efforts towards the ","type":"text"},{"text":"documentation and development of a unified AI-enabled craft ecosystem","type":"text","marks":[{"type":"bold"}]},{"text":", the workshop will focus on understanding craft materials, tools, processes, techniques and practitioner knowledge through direct engagement and interdisciplinary inquiry. Particular emphasis will be placed on exploring the ","type":"text"},{"text":"science behind craft","type":"text","marks":[{"type":"bold"}]},{"text":"—including material behaviour, traditional techniques, process dependencies and the experiential knowledge developed by artisans over generations.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"The workshop will provide a platform for ","type":"text"},{"text":"knowledge exchange, hands-on learning, systematic documentation and interdisciplinary collaboration","type":"text","marks":[{"type":"bold"}]},{"text":", while contributing to the preservation and contemporary understanding of India’s diverse craft heritage.","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"text":"Dates:","type":"text","marks":[{"type":"bold"}]},{"text":" 14th–23rd September 2026","type":"text"},{"type":"hardBreak"},{"text":"Venue:","type":"text","marks":[{"type":"bold"}]},{"text":" Rajendra Mishra School of Engineering Entrepreneurship & CoE at ABIF Building, IIT Kharagpur","type":"text"},{"type":"hardBreak"},{"text":"Theme:","type":"text","marks":[{"type":"bold"}]},{"text":" Mud-Based Craft Traditions","type":"text"},{"type":"hardBreak"},{"text":"Organised by:","type":"text","marks":[{"type":"bold"}]},{"text":" Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, IIT Kharagpur","type":"text"},{"type":"hardBreak"},{"text":"An Initiative of:","type":"text","marks":[{"type":"bold"}]},{"text":" Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India","type":"text"}]},{"type":"paragraph","attrs":{"textAlign":null},"content":[{"type":"text","text":"The workshop has since taken place. "},{"type":"text","text":"Read the report","marks":[{"type":"link","attrs":{"rel":null,"href":"/news/the-3rd-toolkit-workshop-documented-five-mud-based-craft-traditions","class":null,"title":null,"target":null}}]},{"type":"text","text":"."}]}]}, why: "the school's name as IIT Kharagpur gives it (see.iitkgp.ac.in): Rajendra Mishra School of Engineering Entrepreneurship; and a link to the report of the workshop, now that it has been held" }
    ]
  },
  {
    entityType: "Publication",
    key: "craft-as-art-knowledge-and-livelihood-a-collection-of-essays-interviews-and-photo-features",
    changes: [
      { kind: "set", field: "venue", from: "museindia the literary ejournal", to: "Muse India", why: "the journal's name as it styles itself (museindia.com)" },
      { kind: "set", field: "authorLine", from: "Priyadarshi Patnaik and Pinaki Gayen, Ankit Kumar and Saurav Kumar, G. Manojit Rao and Ankur Das, Sayoni Mondal and Madhur Singh Pradhan, Meenakshi Samanta, Debajyoti Swain Acharya, Suvadeep Swain Acharya, Nandini Talukdar and Subham Mondal", to: "Priyadarshi Patnaik, Pinaki Gayen, Ankit Kumar, Saurav Kumar, Debajyoti Swain Acharya, Suvadeep Swain Acharya, G Manojit Rao, Ankur Kumar Das, Subham Mondal, Nandini Talukder, Madhur Singh Pradhan, Sayoni Mondal, Pritha Banerjee, Mahashweta Mondal, Meenakshi Samanta, Arundhati Patnaik, Ishita Mondal, Sugandhaa Pandey, Rahul Pandit and Rinke de Haan", why: "every contributor the feature prints, in the order of its contents and spelt as each piece's byline gives the name (museindia.com, Issue 130): seven contributors were missing, and Ankur Kumar Das, Nandini Talukder, G Manojit Rao and the order of Madhur Singh Pradhan and Sayoni Mondal were not as printed" },
      { kind: "set", field: "issue", from: null, to: "130", why: "the issue the feature appeared in: Issue 130 (Nov-Dec 2026)" },
      { kind: "set", field: "abstract", from: "Craft as Art, Knowledge and Livelihood: A Collection of Essays, Interviews and Photo-Features", to: null, why: "it repeated the title; the journal prints no abstract" },
      { kind: "set", field: "keywords", from: ["Craft as Art","Knowledge and Livelihood: A Collection of Essays","Interviews and Photo-Features"], to: [], why: "the title cut at its commas, not keywords; the journal gives none" }
    ]
  },
  {
    entityType: "MediaAsset",
    key: "cmtk298l00001ig047z84u4f2",
    changes: [
      { kind: "set", field: "altText", from: "Poster for The First Craft Toolkit Workshop (Shristi O Anusandhan), 25 March – 2nd April 2026, IIT Kharagpur, showing two woodcarvers at work.", to: "Poster for The First Craft Toolkit Workshop (Shristi O Anusandhan), 25 March – 2 April 2026, IIT Kharagpur, showing two woodcarvers at work.", why: "dates written as the rest of the site writes them" }
    ]
  },
  {
    entityType: "MediaAsset",
    key: "cmtk2xkq40001ik04e838awct",
    changes: [
      { kind: "set", field: "altText", from: "Flyer for Shristi O Anusandhan, 2nd Toolkit Workshop for Cane, Bamboo and Block Printing, 17 – 27 June 2026, Centre of Excellence, IIT Kharagpur.", to: "Flyer for Shristi O Anusandhan, 2nd Toolkit Workshop for Cane, Bamboo and Block Printing, 17–27 June 2026, Centre of Excellence, IIT Kharagpur.", why: "dates written as the rest of the site writes them" }
    ]
  },
  {
    entityType: "MediaAsset",
    key: "cmtskvfxl0001jr04ioj3tpf5",
    changes: [
      { kind: "set", field: "altText", from: "Poster for Shristi O Anusandhan, 3rd Toolkit Workshop for Mud Based Craft Traditions, 14th – 23rd September 2026, IIT Kharagpur, showing two potters.", to: "Poster for Shristi O Anusandhan, 3rd Toolkit Workshop for Mud-Based Craft Traditions, 14–23 September 2026, IIT Kharagpur, showing two potters.", why: "dates written as the rest of the site writes them" }
    ]
  }
];

// ─────────────────────────────────────────────────────────────────────────────
// 8. The publication's Centre authors, in the order the feature prints them
// ─────────────────────────────────────────────────────────────────────────────

const PUBLICATION = "craft-as-art-knowledge-and-livelihood-a-collection-of-essays-interviews-and-photo-features";

/** The contributors with a profile on this site, in the order of the feature's contents (museindia.com, Issue 130). */
const PUBLICATION_AUTHORS: readonly string[] = [
  "priyadarshi-patnaik",
  "ankit-kumar",
  "saurav-kumar",
  "debajyoti-swain-acharya",
  "suvadeep-swain-acharya",
  "g-manojit-rao",
  "ankur-kumar-das",
  "subham-mondal",
  "nandini-talukder",
  "madhur-singh-pradhan",
  "sayoni-mondal",
  "meenakshi-samanta"
];

interface AuthorOrder {
  problem: string | null;
  before: string[];
  moves: { personId: string; position: number }[];
}

/**
 * Where the publication's linked Centre authors stand against the printed order. Applied with the
 * publication's own fields, in its transaction and under its one audit entry; any other set of links
 * means they were edited since this was written, and the record is left alone.
 */
async function publicationAuthorOrder(tx: DbClient, key: string, publicationId: string): Promise<AuthorOrder | null> {
  if (key !== PUBLICATION) return null;
  // The relation is required, so every link has its person; Prisma 8 types a to-one include as nullable.
  const links = (
    await tx.orm.public.PublicationAuthor.where({ publicationId })
      .select("personId", "position")
      .include("person", (person) => person.select("slug"))
      .orderBy((link) => link.position.asc())
      .all()
  ).flatMap((link) => (link.person ? [{ ...link, person: link.person }] : []));
  const before = links.map((link) => link.person.slug);
  if (before.length !== PUBLICATION_AUTHORS.length || !PUBLICATION_AUTHORS.every((slug) => before.includes(slug))) {
    return { problem: `its Centre authors are ${before.join(", ") || "none"}, not the twelve the feature prints`, before, moves: [] };
  }
  const moves = links
    .filter((link) => link.position !== PUBLICATION_AUTHORS.indexOf(link.person.slug))
    .map((link) => ({ personId: link.personId, position: PUBLICATION_AUTHORS.indexOf(link.person.slug) }));
  return { problem: null, before, moves };
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Record<string, number> = {};
  const record = (outcome: Outcome) => {
    tally[outcome] = (tally[outcome] ?? 0) + 1;
  };

  console.log("\n0. The workshops' photographs");
  if (!(await importPictures(record))) {
    console.log("\nNothing else was written: the photographs have to be in place first.");
    process.exitCode = 1;
    return;
  }

  // The 3rd workshop's event and its article link to each other, so the articles' addresses are claimed
  // before either is written: free, or already holding the article itself.
  for (const article of ARTICLES) {
    const taken = await db.orm.public.Post.where({ slug: article.slug }).select("id").first();
    if (!taken) PLANNED.add(`news/${article.slug}`);
  }

  console.log("\n1. The workshops' albums");
  for (const plan of ALBUMS) record(await applyAlbum(plan));

  console.log("\n2. The third workshop's event");
  record(await createThirdEvent());

  console.log("\n3. The Dabu craft");
  record(await publishDabu());

  console.log("\n4. Articles");
  const base = Date.now();
  for (const [index, article] of ARTICLES.entries()) record(await publishArticle(article, new Date(base + index * 1000)));

  console.log("\n5. The fourth workshop's event");
  record(await rewriteFourthEvent());

  console.log("\n6 and 7. Event details, and the grammar and copy pass");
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
  .finally(() => Promise.all([close(), closeAppDatabase()]));
