import type { JsonValue } from "@prisma/orm-framework/contract";
import { isDeepStrictEqual } from "node:util";
import { or } from "@prisma/orm-postgres/orm-client";
import type { DbClient } from "../lib/database";
import { parseRichText, richTextToPlainText, type RichTextDoc } from "../lib/richtext";
import { richTextLinksAreSafe } from "../lib/safe-href";

export const CENTRE = "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform";
export const OWN = `${CENTRE}, IIT Kharagpur`;
export const DCH = "Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India";
export const NOVEMBER = "Third Quarterly Report (Version 2), September–November 2026, submitted to the Office of the Development Commissioner (Handicrafts)";
export const DECEMBER = "Monthly Progress Report, December 2026, submitted to the Office of the Development Commissioner (Handicrafts)";

export type Outcome = "changed" | "done" | "conflict" | "waits" | "missing";

export type Tally = Partial<Record<Outcome, number>>;

export function count(tally: Tally, outcome: Outcome): Outcome {
  tally[outcome] = (tally[outcome] ?? 0) + 1;
  return outcome;
}

export function show(value: unknown): string {
  return value === null || value === undefined ? "(empty)" : JSON.stringify(value);
}

export function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

export function written<Row>(what: string, row: Row | null): Row {
  if (row === null) throw new Error(`${what} is no longer there to update.`);
  return row;
}

export interface Picture {
  file: string;
  tag: "report-photograph-2026-12" | "site-picture-2026-12";
  sha256: string;
  bytes: number;
  alt: string;
  caption: string;
  credit: string;
  source: string;
}

const STONE = "https://github.com/craftecosystem-ui/virtual-walkthrough-stone/blob/5aa1f2c09d536b4221802e7b04a03cb923280b76";
const METAL = "https://github.com/craftecosystem-ui/virtual-walkthrough-metal/blob/34db2879643e5f656f8e873a42d32ec20f7d17d9";
const SUTRADHAR = "https://github.com/craftecosystem-ui/sutradhar/blob/f6ab88c590cbb4f0b05b595eb3c8dc861cfec810";

export const PICTURES: readonly Picture[] = [
  {
    file: "report-2026-11-p06-agra-design-transfer.jpg",
    tag: "report-photograph-2026-12",
    sha256: "10a5e8185d8d1b6d014c6fdef4f75743b8528aec8b200328b0a42b51565810ab",
    bytes: 82477,
    alt: "An artisan's hands trace a floral inlay design through paper onto a dark stone plate, with cut pieces of shell and stone on the table around it",
    caption: "Design transfer for Agra pachchikari, marble inlay, at the 4th Toolkit Workshop",
    credit: OWN,
    source: `${NOVEMBER}, page 6: the left of the two photographs captioned “Workshop 4: Agra pachchikari design transfer (left) and finished soft-stone and black-stone pieces (right)”`
  },
  {
    file: "capture-centre-website.jpg",
    tag: "site-picture-2026-12",
    sha256: "66df3ac23867a5eeaff5736ac360ab2491ff395db60b3428378cfc79d69c765e",
    bytes: 263415,
    alt: "The home page of the Centre's website: the Centre's name in large type on a deep purple ground, beside two framed collages of textile and terracotta crafts",
    caption: "The home page of the Centre's website",
    credit: OWN,
    source: "Screen capture of https://aicraft.iitkgp.ac.in/ at 1600×1000, 26 December 2026"
  },
  {
    file: "capture-patta-chitra-composer.jpg",
    tag: "site-picture-2026-12",
    sha256: "ddd8e460ab93d3a37ba6508b52afcd36a5da21f38ac2be9fc3f1aa058f74d1fc",
    bytes: 287619,
    alt: "The Odishan Patta Chitra Composer: a motif library on the left, and on the sheet a tree of life between two peacocks inside a two-band border",
    caption: "A composition in the Odishan Patta Chitra Composer: a tree of life between two peacocks, inside a border",
    credit: `Odishan Patta Chitra Composer, ${OWN}`,
    source: "Screen capture of https://odishan-patta-chitra-composer-v53.vercel.app/ with its sample composition, at 1600×1000, 26 December 2026"
  },
  {
    file: "capture-indian-handicrafts-gallery.jpg",
    tag: "site-picture-2026-12",
    sha256: "5ae94b1d5fd0fd50767067d230a01c1118d3bb12f10c0b3cff2837e3f9bfada4",
    bytes: 161113,
    alt: "A 3D courtyard under bunting and trees: a terracotta path with a painted floor design leads visitors to the door of the Indian Handicrafts Gallery",
    caption: "The courtyard of the Indian Handicrafts Gallery, a 3D haat in the browser",
    credit: "Indian Handicrafts Gallery, © 2026 Priyadarshi Patnaik, IIT Kharagpur",
    source: "Screen capture of https://handicrafts-gallery-live.vercel.app/ after Enter the gallery, 26 December 2026, cropped to the scene"
  },
  {
    file: "capture-craft-setu-toolkits.jpg",
    tag: "site-picture-2026-12",
    sha256: "9e94eaaddfe7c277c7fab06468c5c44f37536874e0dc044ff0cff5eeddd62eb6",
    bytes: 163513,
    alt: "Craft Setu's toolkit repository: cards for Nizamabad black pottery, Ghurni clay dolls, Jaipur blue pottery and six hand block printing traditions, each with photographs of its tools",
    caption: "Craft Setu's toolkit repository: each workshop craft with the tools it uses",
    credit: `Craft Setu, ${OWN}`,
    source: "Screen capture of https://ai-craftkgp.in/bharat-craft/toolkits at 1600×1000, 26 December 2026"
  },
  {
    file: "capture-qalaconnect.jpg",
    tag: "site-picture-2026-12",
    sha256: "c400e6aae42ee4a453de658187fb6c597d6c24dcea1672b02295f375771e0cb6",
    bytes: 126834,
    alt: "QalaConnect's front page on a deep purple ground: its logo and the line “Preserving artisan heritage through grounded intelligence”",
    caption: "QalaConnect on the web",
    credit: `QalaConnect, ${OWN}`,
    source: "Screen capture of https://qalaconnect.pages.dev/ at 1600×1000 and twice the pixel density, 26 December 2026, cropped to its left panel"
  },
  {
    file: "repo-carved-mountain-court.jpg",
    tag: "site-picture-2026-12",
    sha256: "694ededd3bad966dc85442b4d182ee8dfe72b3dcf4454c87b8e03b82e172b542",
    bytes: 409722,
    alt: "A court cut into sandstone under a blue sky, its walls lined with balconies and domed kiosks, and a stepped tower standing alone in the middle",
    caption: "The court of The Carved Mountain, with the tower that was left standing when the court was cut away",
    credit: `The Carved Mountain, ${OWN}`,
    source: `${STONE}/public/brand/landing/hero-day.webp, the picture the museum's home page opens on, saved as JPEG`
  },
  {
    file: "repo-great-bell-section.jpg",
    tag: "site-picture-2026-12",
    sha256: "3d859c72b4f961db40c3b4deacc510e54886ffc9edebf8c77a14f821d1e2c546",
    bytes: 277691,
    alt: "A drawn section through a bell-shaped building above the clouds: bells for each metal under its lip, seven rings round a central shaft, and the Dancer's hall at the top",
    caption: "Section through The Great Bell, the first drawing from the plan's own data",
    credit: `The Great Bell, ${OWN}`,
    source: `${METAL}/docs/images/section.jpg`
  },
  {
    file: "repo-sutradhar-museums.jpg",
    tag: "site-picture-2026-12",
    sha256: "a938bc04ac6b3d0104e63382f84d5fd5bd963b8c92847f74d42490f2b4a7ba32",
    bytes: 121560,
    alt: "Sutradhar's list of museums, The Carved Mountain, Clay Traditions, Hand Block Printing and The Great Bell, beside a view of the hand block printing gallery",
    caption: "Sutradhar's list of museums, shown with example data",
    credit: `Sutradhar, ${OWN}`,
    source: `${SUTRADHAR}/docs/pictures/museums.webp, which shows the running program with example data, cropped to its upper part and saved as JPEG`
  },
  {
    file: "commons-bishnupur-jor-temples.jpg",
    tag: "site-picture-2026-12",
    sha256: "66003ff93de00f9e517bf6ada39db2908997e269b9ff1cfbf6d3452aa2760bfb",
    bytes: 262334,
    alt: "Two brick temples with curved roofs and small domed towers, their walls covered in terracotta panels, on a lawn under a pale sky",
    caption: "The Jor group of temples at Bishnupur, in Bankura district",
    credit: "SuvadipSanyal, CC BY-SA 4.0, via Wikimedia Commons",
    source: "https://commons.wikimedia.org/wiki/File:Jor_group_of_temples_in_Bishnupur_50.jpg (CC BY-SA 4.0), as public/craft/terracotta.jpg"
  }
];

export const LIBRARY = {
  "w1-25.jpg": "61d130cc1c9d14bd44aa405fcfdefd2a2a688aa07c4235d9d7c96a9759a06262",
  "w2-02.jpg": "2c89b7f31d77060326f426dfd309de21b7346b19abd8f1e3216645a5e84f1609",
  "w3-10.jpg": "9a89850aebd410b1e059e78daf4589857a104a46d5f82a1c668283ab25f63681"
} as const;

export type CoverRef = { library: keyof typeof LIBRARY } | { picture: string };

export function pictureTag(picture: Picture): string {
  return `${picture.tag}:${picture.file}`;
}

export function pictureNamed(file: string): Picture {
  const picture = PICTURES.find((entry) => entry.file === file);
  if (!picture) throw new Error(`No picture named ${file}`);
  return picture;
}

export async function assetByTagOrChecksum(client: DbClient, tag: string, sha256: string): Promise<string | null> {
  const found = await client.orm.public.MediaAsset.where({ deletedAt: null })
    .where((asset, { fns }) => or(fns.raw`${tag} = ANY(${asset.tags})`.returns("pg/bool@1"), asset.checksum.eq(sha256)))
    .select("id")
    .orderBy((asset) => asset.createdAt.asc())
    .first();
  return found?.id ?? null;
}

export async function coverAsset(client: DbClient, cover: CoverRef): Promise<string | null> {
  if ("library" in cover) return assetByTagOrChecksum(client, `toolkit-workshop-photograph:${cover.library}`, LIBRARY[cover.library]);
  const picture = pictureNamed(cover.picture);
  return assetByTagOrChecksum(client, pictureTag(picture), picture.sha256);
}

export function coverLabel(cover: CoverRef): string {
  if ("library" in cover) return `Toolkit Workshop photograph ${cover.library}, in the media library`;
  const picture = pictureNamed(cover.picture);
  return `${picture.file}: ${picture.caption} (${picture.credit})`;
}

export interface Link {
  text: string;
  href: string;
}

export type Segment = string | Link;

export type Paragraphs = readonly (readonly Segment[])[];

export function link(text: string, href: string): Link {
  return { text, href };
}

export function briefDocument(paragraphs: Paragraphs): RichTextDoc {
  return {
    type: "doc",
    content: paragraphs.map((paragraph) => ({
      type: "paragraph",
      content: paragraph.map((segment) =>
        typeof segment === "string"
          ? { type: "text", text: segment }
          : { type: "text", text: segment.text, marks: [{ type: "link", attrs: { href: segment.href } }] }
      )
    }))
  };
}

export function editorDocument(paragraphs: Paragraphs): RichTextDoc {
  return {
    type: "doc",
    content: paragraphs.map((paragraph) => ({
      type: "paragraph",
      attrs: { textAlign: null },
      content: paragraph.map((segment) =>
        typeof segment === "string"
          ? { type: "text", text: segment }
          : {
              type: "text",
              text: segment.text,
              marks: [{ type: "link", attrs: { rel: null, href: segment.href, class: null, title: null, target: null } }]
            }
      )
    }))
  };
}

export function plainParagraphs(paragraphs: Paragraphs): string[] {
  return paragraphs.map((paragraph) => paragraph.map((segment) => (typeof segment === "string" ? segment : segment.text)).join(""));
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export function described(paragraphs: Paragraphs): string[] {
  return paragraphs.map((paragraph) =>
    paragraph.map((segment) => (typeof segment === "string" ? segment : `[${segment.text}](${segment.href})`)).join("")
  );
}

export function linksOf(paragraphs: Paragraphs): string[] {
  return paragraphs.flatMap((paragraph) => paragraph.flatMap((segment) => (typeof segment === "string" ? [] : [segment.href])));
}

export function plainText(value: unknown): string {
  const doc = parseRichText(value);
  return doc ? richTextToPlainText(doc) : "";
}

export function sameDocument(stored: unknown, wanted: unknown): boolean {
  const a = parseRichText(stored);
  const b = parseRichText(wanted);
  return a !== null && b !== null && isDeepStrictEqual(a, b);
}

export function textProblems(where: string, text: string): string[] {
  const problems: string[] = [];
  if (text !== text.trim() || /\s{2}/.test(text)) problems.push(`${where}: stray spaces`);
  if (text.normalize("NFC") !== text) problems.push(`${where}: Unicode that is not in composed form`);
  if (/\b(CxA|CoE)\b/i.test(text)) problems.push(`${where}: the Centre named by an abbreviation`);
  if (text.includes("Centre of Excellence") && !text.includes(CENTRE)) problems.push(`${where}: the Centre not named in full`);
  if (/coming soon|not (yet )?built|not available yet|to be announced/i.test(text)) problems.push(`${where}: a gap admitted`);
  if (/\b(AI-generated|generated by AI|written by AI|machine-generated)\b/i.test(text)) problems.push(`${where}: a label saying the text was machine-made`);
  return problems;
}

export function paragraphProblems(where: string, paragraphs: Paragraphs, minWords: number, maxWords: number): string[] {
  const problems: string[] = [];
  const texts = plainParagraphs(paragraphs);
  const words = wordCount(texts.join(" "));
  if (words < minWords || words > maxWords) problems.push(`${where}: ${words} words, outside ${minWords}–${maxWords}`);
  for (const text of texts) {
    problems.push(...textProblems(where, text));
    if (!/[.!?]$/.test(text)) problems.push(`${where}: a paragraph that does not end a sentence`);
  }
  for (const paragraph of paragraphs) {
    for (const segment of paragraph) {
      if (typeof segment === "string") continue;
      if (!/^(https:\/\/[a-z0-9.-]+\/|\/[a-z])/.test(segment.href)) problems.push(`${where}: ${segment.href} is neither a page here nor an https address`);
      if (segment.text.trim() !== segment.text || segment.text.length === 0) problems.push(`${where}: a link with stray spaces`);
    }
  }
  if (!richTextLinksAreSafe(briefDocument(paragraphs))) problems.push(`${where}: a link the studio would refuse`);
  return problems;
}

export function sentenceProblems(where: string, text: string): string[] {
  const problems = textProblems(where, text);
  if (!/[.!?]$/.test(text)) problems.push(`${where}: does not end a sentence`);
  return problems;
}

export async function internalLinkProblems(client: DbClient, hrefs: readonly string[], planned: ReadonlySet<string>): Promise<string[]> {
  const problems: string[] = [];
  for (const href of hrefs) {
    if (href.startsWith("https://")) continue;
    const [, section, slug] = href.split("/");
    if (!section || !slug) {
      problems.push(href);
      continue;
    }
    if (planned.has(`${section}/${slug}`)) continue;
    const live = { slug, status: "PUBLISHED" as const, deletedAt: null };
    const orm = client.orm.public;
    const found =
      section === "projects"
        ? await orm.Project.where(live).select("id").first()
        : section === "events"
          ? await orm.CoeEvent.where(live).select("id").first()
          : section === "news"
            ? await orm.Post.where(live).select("id").first()
            : section === "gallery"
              ? await orm.GalleryAlbum.where(live).select("id").first()
              : null;
    if (!found) problems.push(href);
  }
  return problems;
}
