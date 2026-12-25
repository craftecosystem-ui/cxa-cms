/**
 * Generates `scripts/craft-pages.ts`: what the Craft Explorer shows for each craft the Centre has
 * documented, field by field, each with the source it was taken from, and the regions those crafts sit in.
 * scripts/content-2026-12-26-crafts.ts writes it.
 *
 *   npx tsx scripts/build-craft-pages.ts --fr-survey <file> --fr-text <file> --geonames <IN.txt>
 *
 * WHICH CRAFTS. The 26 in CRAFTS: every craft for which the Field Repository holds approved artisans,
 * products or recordings and which a Toolkit Workshop covered, less Bengal Patachitra (one artisan and
 * nothing else), the two catch-alls ("Others", "Other Stone Carving") and Bishnupur Terracotta (a field
 * visit only).
 *
 * THE INPUTS, none of them in this repository:
 *   --fr-survey  a read-only export of the Field Repository: every craft, and per craft the home state and
 *                district of its APPROVED artisans, counted (no artisan is named or located beyond that);
 *   --fr-text    a read-only export of the raw materials of the APPROVED products and the step names of
 *                the APPROVED processes of the crafts whose materials and techniques come from it, with
 *                how many products and processes each has in all;
 *   --geonames   GeoNames' gazetteer of India, https://download.geonames.org/export/dump/IN.zip (IN.txt),
 *                for the states' and the district seats' coordinates;
 *   KalaVigyan's public API (https://kalavigyan.vercel.app/api/crafts/<slug>/page) and its monographs'
 *   masthead ledes, fetched when this runs;
 *   scripts/content-2026-12-24-workshops-and-copy.ts, for the Toolkit Workshop photographs' captions and
 *   checksums.
 *
 * FIELD BY FIELD:
 *   summary     KalaVigyan's curated lede, verbatim, sentence by sentence, but for one editorial change
 *               recorded with its reason (EDITS); for Bamboo Root Carving and Udayagiri Wooden Cutlery,
 *               whose curated page is a monograph, the monograph's masthead lede. REPORT_LINES appends what
 *               the Centre's December 2026 monthly report adds to five of them. Without a curated page,
 *               the line the site's own Workshop 1 copy gives the craft (DESCRIPTORS). Delhi and Odisha
 *               Wood Carving have none; Krishnanagar Terracotta's lede tells the Ghurni clay dolls' story,
 *               which is Ghurni Clay Doll Craft's, so it has none either. Each says why (`noSummary`).
 *   region      from the approved artisans' home districts, never an address: the district when they all
 *               share one, the state when they span districts of one state, none when they span states.
 *               A district is pinned at its seat (SEATS), a state at its own point (STATE_POINTS).
 *   origin      ORIGINS: five crafts whose KalaVigyan lede places them in time, in its words, and no year:
 *               none of the five says when the craft was first recorded.
 *   materials   KalaVigyan's process materials; for the seven without, FR_MATERIALS maps the Field
 *               Repository's raw materials. Both through chip(), SPELLINGS and SINGULAR.
 *               Krishnanagar Terracotta's KalaVigyan process is the clay dolls', so it takes the Field
 *               Repository's too, which holds no product or process for it: it has none.
 *   techniques  KalaVigyan's process stage names; for the seven without, the approved process's step names
 *               through STEP_NAMES.
 *   cover and   PICTURES: Toolkit Workshop photographs whose caption names the craft, or names an artisan
 *   pictures    the workshop's own copy lists under it. Nothing else; a craft without one keeps the text cover.
 *   local name  LOCAL_NAMES: Kutch Ajrakh's, as KalaVigyan gives it.
 *   school      none: no source names a lineage.
 *
 * Dabu Hand Block Printing is published by the workshops script with its own summary, text, materials,
 * techniques, local name and pictures; here it gets only its region.
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { matchKalaVigyan } from "../lib/kalavigyan";
import { slugify } from "../lib/utils";
import { CATALOGUE, FOLDED } from "../lib/crafts/craft-catalogue";

const OUTPUT = path.join(process.cwd(), "scripts", "craft-pages.ts");
const WORKSHOPS_SCRIPT = path.join(process.cwd(), "scripts", "content-2026-12-24-workshops-and-copy.ts");
const KALAVIGYAN = "https://kalavigyan.vercel.app";
const REPORT = "the Centre's monthly report for December 2026 (Year 1, Month 10)";
const MAX_LIST = 60;

interface CraftPlan {
  fr: string;
  summary: "lede" | "monograph" | "descriptor" | "none";
  noSummary?: string;
  monograph?: string;
  stepsFrom?: "kalavigyan" | "field-repository";
  regionOnly?: true;
}

const CRAFTS: readonly CraftPlan[] = [
  { fr: "Dabu-Hand-Block-Printing", summary: "none", regionOnly: true },
  { fr: "Bagru-Hand-Block-Print", summary: "lede" },
  { fr: "Sanganeri-Hand-Block-Printing", summary: "lede" },
  { fr: "Kutch-Ajrakh", summary: "lede" },
  { fr: "Machilipatnam-Kalamkari", summary: "lede" },
  { fr: "Cane-Bamboo-Craft", summary: "lede" },
  { fr: "Bareilly-Cane-Bamboo-Craft", summary: "lede" },
  { fr: "Uttarakhand-Ringal-Craft", summary: "lede" },
  { fr: "Bamboo-Root-Carving", summary: "monograph", monograph: "bamboo-root-carving", stepsFrom: "field-repository" },
  { fr: "Blue-Pottery-Of-Jaipur", summary: "lede" },
  { fr: "Nizamabad-Black-Pottery", summary: "lede" },
  {
    fr: "Krishnanagar-Terracotta",
    summary: "none",
    stepsFrom: "field-repository",
    noSummary:
      "KalaVigyan's lede for it tells the Ghurni clay dolls' story, the Ghurni Clay Doll Craft's, with no sentence about the terracotta itself, and the site's own copy gives it no descriptor"
  },
  { fr: "Ghurni-Clay-Doll-Craft", summary: "lede" },
  { fr: "Mud-Mirror-Work-Lippon-Painting", summary: "lede" },
  { fr: "Agra-Marble-Inlay", summary: "lede" },
  { fr: "Varanasi-Soft-Stone-Jali-Work", summary: "lede" },
  { fr: "Konark-Stone-Carving", summary: "lede" },
  { fr: "Mahabalipuram-Stone-Sculpture", summary: "lede" },
  { fr: "Mysuru-Stone-Carving", summary: "lede" },
  { fr: "Meghalaya-Stone-Carving", summary: "lede" },
  { fr: "Agates-Of-Cambay", summary: "lede" },
  { fr: "Kallakurichi-Wood-Carving", summary: "descriptor", stepsFrom: "field-repository" },
  { fr: "Khatamband", summary: "descriptor", stepsFrom: "field-repository" },
  { fr: "Udayagiri-Wooden-Cutlery", summary: "monograph", monograph: "udayagiri-wooden-cutlery", stepsFrom: "field-repository" },
  {
    fr: "Delhi-Wood-Carving",
    summary: "none",
    stepsFrom: "field-repository",
    noSummary: "KalaVigyan has no curated page for it, and the site's own copy names its artisan but gives it no descriptor"
  },
  {
    fr: "Odisha-Wood-Carving",
    summary: "none",
    stepsFrom: "field-repository",
    noSummary: "KalaVigyan has no curated page for it, and the site's own copy names its artisans but gives it no descriptor"
  }
];

const DESCRIPTORS: Readonly<Record<string, { text: string; source: string }>> = {
  "Kallakurichi-Wood-Carving": {
    text: "Kallakurichi wood carving, from Kallakurichi in Tamil Nadu.",
    source: "the site's own copy: the 1st Toolkit Workshop's event page, its list of the artisans"
  },
  Khatamband: {
    text: "Khatamband, the geometric wooden ceilings of Srinagar, Jammu and Kashmir.",
    source: "the site's own copy: the 1st Toolkit Workshop's event page, its list of the artisans"
  }
};

const EDITS: Readonly<Record<string, readonly { from: string; to: string; reason: string }[]>> = {
  "Varanasi-Soft-Stone-Jali-Work": [
    {
      from: "Its pieces are made",
      to: "Varanasi soft-stone jali pieces are made",
      reason:
        "KalaVigyan's lede opens on \"Its\", which on KalaVigyan follows the craft's title; on a card, in search and in a page description the summary stands alone, so the craft is named"
    },
    {
      from: "and its very popular",
      to: "and the very popular",
      reason: "after the first change the sentence's subject is the pieces, so \"its\" no longer has a noun to stand for"
    }
  ]
};

const REPORT_LINES: Readonly<Record<string, { text: string; source: string }>> = {
  "Agra-Marble-Inlay": {
    text: "The Centre's process document for Agra pachchikari records design transfer, motif engraving, inlay placement, fixing and finishing.",
    source: `${REPORT}, page 3, "Process documentation"`
  },
  "Mahabalipuram-Stone-Sculpture": {
    text: "The Centre's process document for Mahabalipuram stone sculpture records a sculpture of Lord Murugan: stone preparation, proportion marking, chiselling, machine refinement and final detailing.",
    source: `${REPORT}, page 3, "Process documentation"`
  },
  "Mysuru-Stone-Carving": {
    text: "The Centre's December 2026 report gives soapstone and granite as the stone of Mysuru stone carving, and its process document records design marking, rough carving, form refinement and sculptural detailing.",
    source: `${REPORT}, page 3, the tradition table ("Stone") and "Process documentation"`
  },
  "Varanasi-Soft-Stone-Jali-Work": {
    text: "The Centre's December 2026 report gives pyrophyllite as the stone of Varanasi soft-stone jali, and its process document records the undercut elephant, a smaller elephant carved inside a lattice from a single block, and the craft community of Ramnagar.",
    source: `${REPORT}, page 3, the tradition table ("Stone") and "Process documentation"`
  },
  "Ghurni-Clay-Doll-Craft": {
    text: "The Centre's December 2026 report records a prototype from its Toolkit Workshops, a mechanical guided-plunger clay base former in four sizes, as delivered to artisans in Ghurni.",
    source: `${REPORT}, page 1 and page 4, "Prototypes with artisans" (status DELIVERED)`
  }
};

const ORIGINS: Readonly<Record<string, { year: number | null; note: string; source: string }>> = {
  "Agra-Marble-Inlay": {
    year: null,
    note: "A technique that dates back to the Mughal era.",
    source: "KalaVigyan's lede, sentence 1: \"…a technique that dates back to the Mughal era.\""
  },
  "Ghurni-Clay-Doll-Craft": {
    year: null,
    note: "In 1728 Maharaja Krishnachandra brought potters to Krishnanagar from Dacca and Natore, and doll making at Ghurni gained momentum under his patronage.",
    source: "KalaVigyan's lede, sentence 3, verbatim"
  },
  "Krishnanagar-Terracotta": {
    year: null,
    note: "Museums Victoria, the RCCH brochure and the Deccan Herald say Maharaja Krishnachandra of Krishnanagar brought families of potters from Dhaka and Natore in 1728 and settled them in Ghurni, while other sources say only that the artisans are said or believed to have been brought or invited.",
    source: "KalaVigyan's lede, verbatim; it says its sources differ, and so does the note"
  },
  "Konark-Stone-Carving": {
    year: null,
    note: "The GI application dates the art back to the late 6th or early 7th century AD.",
    source: "KalaVigyan's lede, sentence 2: \"The GI application … dates the art back to the late 6th or early 7th century AD.\""
  },
  "Blue-Pottery-Of-Jaipur": {
    year: null,
    note: "Turko-Persian in origin, the blue glaze technique travelled to India in the 14th century, and in Jaipur blue glaze pottery thrived under the School of Art founded in 1866.",
    source: "KalaVigyan's lede, verbatim"
  }
};

const LOCAL_NAMES: Readonly<Record<string, { language: string; script: string; lang: string }>> = {
  "Kutch-Ajrakh": { language: "sd", script: "Arab", lang: "sd-Arab" }
};

const FR_MATERIALS: Readonly<Record<string, readonly { from: string; chips: readonly string[] }[]>> = {
  "Bamboo-Root-Carving": [
    { from: "Mature Barak bamboo root; Fevicol-and-water sealing coat; sandpaper (150 and 320 grit)", chips: ["Bamboo root", "Fevicol", "Sandpaper"] },
    { from: "Bamboo culm (stem) section; sandpaper", chips: ["Bamboo culm", "Sandpaper"] }
  ],
  "Delhi-Wood-Carving": [
    { from: "Camel-bone plates (the artisan's substitute for ivory) with brass bands, studs and hasp", chips: ["Camel bone", "Brass"] },
    {
      from: "Carving wood (species not recorded for this piece; the artisan works in Lo-wood, Kadam, rosewood, ebony and sandalwood); sandpaper; Mansion polish",
      chips: ["Wood", "Lo-wood", "Kadam wood", "Rosewood", "Ebony", "Sandalwood", "Sandpaper", "Polish"]
    },
    {
      from: "Carving wood (species not recorded for this piece; the artisan works in Lo-wood, Kadam, rosewood, ebony and sandalwood); sandpaper; Mansion polish; carved white bells and tassels",
      chips: ["Wood", "Lo-wood", "Kadam wood", "Rosewood", "Ebony", "Sandalwood", "Sandpaper", "Polish"]
    }
  ],
  "Kallakurichi-Wood-Carving": [
    { from: "Carving wood (species not recorded for this piece); sandpaper (100-140 grit); polish", chips: ["Wood", "Sandpaper", "Polish"] },
    { from: "Carving wood (species not recorded for this piece); sandpaper; black finish", chips: ["Wood", "Sandpaper"] },
    { from: "Carving wood (species not recorded for this piece); sandpaper; dark stain and polish", chips: ["Wood", "Sandpaper", "Stain", "Polish"] },
    { from: "Carving wood (species not recorded for this piece); sandpaper; unpolished", chips: ["Wood", "Sandpaper"] },
    { from: "Carving wood (species not recorded for this piece); sandpaper; yellow colour finish", chips: ["Wood", "Sandpaper", "Colour"] },
    { from: "Carving wood (species not recorded for this piece); sandpaper; dark polish", chips: ["Wood", "Sandpaper", "Polish"] },
    { from: "Carving wood (species not recorded for this piece); unpolished", chips: ["Wood"] },
    { from: "Carving wood (species not recorded for this piece); sandpaper; dark finish", chips: ["Wood", "Sandpaper"] }
  ],
  Khatamband: [
    { from: "Seasoned pale softwood the artisans call Budlu (deodar or walnut on order); pieces joined with moulded jointing strips", chips: ["Budlu wood", "Deodar", "Walnut"] }
  ],
  "Odisha-Wood-Carving": [
    {
      from: "Carving wood (species not recorded for this piece; the artisan mostly uses Gamhari, teak, neem and sheesham); sandpaper; polish",
      chips: ["Wood", "Gamhari wood", "Teak wood", "Neem wood", "Shisham wood", "Sandpaper", "Polish"]
    },
    { from: "A single piece of wood (species not recorded); sandpaper; polish", chips: ["Wood", "Sandpaper", "Polish"] },
    {
      from: "Gamari (Gamhari) wood is the artisan's main carving wood (species not recorded for this piece); sandpaper; Mansion polish",
      chips: ["Gamhari wood", "Sandpaper", "Polish"]
    }
  ],
  "Udayagiri-Wooden-Cutlery": [
    { from: "Locally sourced cutlery wood (species not recorded for this piece); sandpaper; coconut oil for an optional sheen", chips: ["Wood", "Sandpaper", "Coconut oil"] }
  ]
};

const STEP_NAMES: Readonly<Record<string, string>> = {
  Polish: "Polishing",
  Drawing: "Draw the design",
  "Optional oil finish": "Oil finish"
};

const SPELLINGS: Readonly<Record<string, string>> = {
  "Sand paper": "Sandpaper",
  "Saw dust": "Sawdust",
  "Syahi, the iron-black mordant paste": "Syahi"
};

const SINGULAR: Readonly<Record<string, string>> = {
  Colours: "Colour"
};

const PICTURES: Readonly<Record<string, { cover: string; files: readonly string[] }>> = {
  "Bagru-Hand-Block-Print": { cover: "w2-02.jpg", files: ["w2-02.jpg", "w2-08.jpg", "w2-16.jpg"] },
  "Sanganeri-Hand-Block-Printing": { cover: "w2-06.jpg", files: ["w2-06.jpg", "w2-13.jpg", "w2-17.jpg"] },
  "Kutch-Ajrakh": { cover: "w2-11.jpg", files: ["w2-11.jpg"] },
  "Cane-Bamboo-Craft": { cover: "w2-09.jpg", files: ["w2-09.jpg"] },
  "Bareilly-Cane-Bamboo-Craft": {
    cover: "w2-19.jpg",
    files: ["w2-19.jpg", "w2-01.jpg", "w2-03.jpg", "w2-05.jpg", "w2-07.jpg", "w2-10.jpg", "w2-12.jpg", "w2-18.jpg"]
  },
  "Uttarakhand-Ringal-Craft": { cover: "w2-14.jpg", files: ["w2-14.jpg"] },
  "Bamboo-Root-Carving": { cover: "w1-10.jpg", files: ["w1-10.jpg", "w1-04.jpg", "w1-15.jpg", "w1-20.jpg"] },
  "Blue-Pottery-Of-Jaipur": { cover: "w3-18.jpg", files: ["w3-18.jpg", "w3-03.jpg", "w3-13.jpg", "w3-24.jpg"] },
  "Nizamabad-Black-Pottery": { cover: "w3-12.jpg", files: ["w3-12.jpg", "w3-06.jpg", "w3-20.jpg", "w3-25.jpg"] },
  "Ghurni-Clay-Doll-Craft": { cover: "w3-10.jpg", files: ["w3-10.jpg"] },
  "Mud-Mirror-Work-Lippon-Painting": { cover: "w3-08.jpg", files: ["w3-08.jpg", "w3-04.jpg", "w3-15.jpg", "w3-21.jpg", "w3-27.jpg"] },
  "Agra-Marble-Inlay": { cover: "w4-07.jpg", files: ["w4-07.jpg", "w4-06.jpg"] },
  "Varanasi-Soft-Stone-Jali-Work": { cover: "w4-15.jpg", files: ["w4-15.jpg", "w4-01.jpg", "w4-12.jpg", "w4-13.jpg", "w4-23.jpg", "w4-25.jpg"] },
  "Mysuru-Stone-Carving": { cover: "w4-19.jpg", files: ["w4-19.jpg", "w4-18.jpg"] },
  "Kallakurichi-Wood-Carving": { cover: "w1-06.jpg", files: ["w1-06.jpg", "w1-12.jpg", "w1-18.jpg", "w1-23.jpg"] },
  Khatamband: { cover: "w1-02.jpg", files: ["w1-02.jpg", "w1-01.jpg", "w1-03.jpg", "w1-11.jpg", "w1-21.jpg"] },
  "Udayagiri-Wooden-Cutlery": { cover: "w1-17.jpg", files: ["w1-17.jpg", "w1-08.jpg", "w1-22.jpg"] },
  "Delhi-Wood-Carving": { cover: "w1-07.jpg", files: ["w1-07.jpg", "w1-13.jpg", "w1-19.jpg", "w1-24.jpg"] },
  "Odisha-Wood-Carving": { cover: "w1-16.jpg", files: ["w1-16.jpg", "w1-05.jpg", "w1-09.jpg", "w1-25.jpg"] }
};

/**
 * Where each STATE is pinned: the state's own point in GeoNames, its first-order administrative division
 * (feature code ADM1), not its capital, so that a state and the district of its capital never share a pin.
 */
const STATE_POINTS: Readonly<Record<string, number>> = {
  "West Bengal": 1252881,
  Rajasthan: 1258899,
  "Uttar Pradesh": 1253626,
  Tripura: 1254169,
  Gujarat: 1270770,
  "Tamil Nadu": 1255053,
  Meghalaya: 1263207,
  Karnataka: 1267701,
  "Andhra Pradesh": 1278629,
  Delhi: 1273293,
  "Jammu and Kashmir": 1269320,
  Odisha: 1261029,
  Uttarakhand: 1444366
};

/**
 * Where each DISTRICT is pinned: the town it is administered from, as GeoNames records it. `code` is
 * GeoNames' feature code: PPLA and PPLA2 are GeoNames' own "seat of a first- / second-order division"; for
 * the rest GeoNames gives the town without marking it a seat, and `seat` says which town is the seat.
 */
const SEATS: Readonly<Record<string, { geonameId: number; seat?: string }>> = {
  "district:West Bengal:Nadia": { geonameId: 1265859, seat: "Krishnanagar, the district headquarters of Nadia" },
  "district:Rajasthan:Jaipur": { geonameId: 1269515 },
  "district:Uttar Pradesh:Azamgarh": { geonameId: 1278083 },
  "district:Tripura:West Tripura": { geonameId: 1279290 },
  "district:Uttar Pradesh:Bareilly": { geonameId: 1277013, seat: "Bareilly, the district headquarters" },
  "district:Gujarat:Anand": { geonameId: 1278685 },
  "district:Uttar Pradesh:Agra": { geonameId: 1279259 },
  "district:Tamil Nadu:Kanchipuram": { geonameId: 1268159, seat: "Kanchipuram, the district headquarters" },
  "district:Meghalaya:West Khasi Hills": { geonameId: 1261205, seat: "Nongstoin, the district headquarters of West Khasi Hills" },
  "district:Karnataka:Mysuru": { geonameId: 1262321 },
  "district:Uttar Pradesh:Varanasi": { geonameId: 1253405, seat: "Varanasi, the district headquarters" },
  "district:Gujarat:Kachchh": { geonameId: 1275812 },
  "district:Andhra Pradesh:Krishna": { geonameId: 1264637, seat: "Machilipatnam, the district headquarters of Krishna" },
  "district:Delhi:Central": { geonameId: 1273435, seat: "Darya Ganj, the headquarters of the Central Delhi district" },
  "district:Tamil Nadu:Kallakurichi": { geonameId: 12165956 },
  "district:Jammu and Kashmir:Srinagar": { geonameId: 1255634 },
  "district:Odisha:Cuttack": { geonameId: 1273780, seat: "Cuttack, the district headquarters" },
  "district:Andhra Pradesh:SPSR Nellore": { geonameId: 1261529 }
};

const DISTRICT_NAMES: Readonly<Record<string, string>> = {
  "Delhi:Central": "Central Delhi"
};

interface Region {
  slug: string;
  name: string;
  level: "NATION" | "STATE" | "DISTRICT";
  parent: string | null;
  latitude: number | null;
  longitude: number | null;
  source: string;
}

interface Picture {
  file: string;
  sha256: string;
  caption: string;
}

interface SummaryEdit {
  from: string;
  to: string;
  reason: string;
}

interface Page {
  slug: string;
  catalogue: string;
  name: string;
  regionOnly: boolean;
  summary: string | null;
  summarySources: string[];
  summaryLevel: string | null;
  summaryEdits: SummaryEdit[];
  noSummary: string | null;
  region: string | null;
  regionSource: string;
  originYear: number | null;
  originNote: string | null;
  originSource: string | null;
  materials: string[];
  materialsSource: string;
  techniques: string[];
  techniquesSource: string;
  cover: string | null;
  pictures: Picture[];
  localName: string | null;
  localNameLang: string | null;
  localNameSource: string | null;
}

function argument(flag: string): string {
  const index = process.argv.indexOf(flag);
  const value = index >= 0 ? process.argv[index + 1] : undefined;
  if (!value) throw new Error(`Give ${flag} <file>.`);
  return value;
}

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { headers: { accept: "application/json, text/html" } });
  if (!response.ok) throw new Error(`${url} answered ${response.status}.`);
  return response.text();
}

function chip(text: string): string {
  const trimmed = text.replace(/\s+/g, " ").trim().replace(/\s*\([^()]*\)$/, "").trim();
  const cased = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  const spelt = SPELLINGS[cased] ?? cased;
  return SINGULAR[spelt] ?? spelt;
}

function unique(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const key = value.toLowerCase();
    if (seen.has(key) || value.length === 0) continue;
    seen.add(key);
    out.push(value);
  }
  return out;
}

function plainHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<sup[\s\S]*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;|&#x27;/g, "’")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

async function monographLede(name: string): Promise<string> {
  const html = await fetchText(`${KALAVIGYAN}/monographs/${name}/chapters/masthead-lede.html`);
  const lede = html.match(/<p[^>]*class="[^"]*t-lede[^"]*"[^>]*>([\s\S]*?)<\/p>/);
  if (!lede?.[1]) throw new Error(`The ${name} monograph's masthead has no lede paragraph.`);
  return plainHtml(lede[1]).replace(/\s+([.,;:])/g, "$1");
}

interface KalaVigyanPage {
  lede: { text: string; level: string }[];
  craft: { slug: string; localNames?: { name: string; language: string; script: string }[] };
  process?: { stages?: { name: string; materials?: { name: string }[] }[] };
}

interface Geo {
  name: string;
  latitude: number;
  longitude: number;
  code: string;
}

function readGeonames(file: string, wanted: ReadonlyMap<number, "A" | "P">): Map<number, Geo> {
  const found = new Map<number, Geo>();
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const cells = line.split("\t");
    const id = Number(cells[0]);
    const featureClass = wanted.get(id);
    if (!featureClass) continue;
    if (cells[6] !== featureClass || (featureClass === "A" && cells[7] !== "ADM1")) {
      throw new Error(`GeoNames ${id} is ${cells[6]}.${cells[7]}, not ${featureClass === "A" ? "a first-order division (A.ADM1)" : "a populated place (P)"}.`);
    }
    found.set(id, { name: cells[1] ?? "", latitude: Number(cells[4]), longitude: Number(cells[5]), code: cells[7] ?? "" });
  }
  for (const id of wanted.keys()) if (!found.has(id)) throw new Error(`GeoNames has no place ${id}.`);
  return found;
}

function readPictures(): Map<string, Picture> {
  const text = readFileSync(WORKSHOPS_SCRIPT, "utf8");
  const pictures = new Map<string, Picture>();
  for (const match of text.matchAll(/\{ file: "([^"]+)", sha256: "([0-9a-f]{64})", bytes: \d+, album: "w\d", caption: "([^"]*)"/g)) {
    pictures.set(match[1] as string, { file: match[1] as string, sha256: match[2] as string, caption: match[3] as string });
  }
  if (pictures.size < 100) throw new Error(`${WORKSHOPS_SCRIPT} lists ${pictures.size} photographs; expected the four workshops' 103.`);
  return pictures;
}

interface Survey {
  crafts: { id: string; slug: string }[];
  districts: { craftId: string; state: string; district: string; n: number }[];
}

interface FrText {
  readAt: string;
  materials: { slug: string; text: string }[];
  steps: { slug: string; process: string; order: number; name: string }[];
  counts: { slug: string; products: number; approvedProducts: number; processes: number; approvedProcesses: number }[];
}

function frSlugs(slug: string): string[] {
  return [slug, ...Object.entries(FOLDED).filter(([, into]) => into === slug).map(([from]) => from)];
}

function stateSlug(state: string): string {
  return slugify(state);
}

function districtName(state: string, district: string): string {
  return DISTRICT_NAMES[`${state}:${district}`] ?? district;
}

async function main(): Promise<void> {
  const survey = readJson<Survey>(argument("--fr-survey"));
  const frText = readJson<FrText>(argument("--fr-text"));
  const pictures = readPictures();
  const seats = readGeonames(
    argument("--geonames"),
    new Map<number, "A" | "P">([
      ...Object.values(STATE_POINTS).map((id): [number, "A"] => [id, "A"]),
      ...Object.values(SEATS).map((seat): [number, "P"] => [seat.geonameId, "P"])
    ])
  );
  const catalogueVersion = (JSON.parse(await fetchText(`${KALAVIGYAN}/api/crafts/catalogue`)) as { version: string }).version;
  const fetchedAt = new Date().toISOString();
  for (const slug of Object.keys(EDITS)) {
    if (!CRAFTS.some((craft) => craft.fr === slug && craft.summary === "lede")) throw new Error(`EDITS names ${slug}, whose summary is not a lede.`);
  }

  const idsBySlug = new Map(survey.crafts.map((craft) => [craft.slug, craft.id]));
  const regions = new Map<string, Region>();
  const nation: Region = { slug: "india", name: "India", level: "NATION", parent: null, latitude: null, longitude: null, source: "the top of the tree; no pin, so nothing is counted at the centre of the map" };
  const pin = (key: string, geonameId: number, what: string): { latitude: number; longitude: number; source: string } => {
    const geo = seats.get(geonameId) as Geo;
    if (geo.latitude < 6 || geo.latitude > 38 || geo.longitude < 68 || geo.longitude > 98) throw new Error(`${key}: ${geo.name} is outside the map's India box.`);
    return { latitude: geo.latitude, longitude: geo.longitude, source: `GeoNames ${geonameId}, ${geo.name} (${geo.code}); ${what}` };
  };
  const place = (key: string): { latitude: number; longitude: number; source: string } => {
    if (key.startsWith("state:")) {
      const id = STATE_POINTS[key.slice("state:".length)];
      if (!id) throw new Error(`No point recorded for ${key}.`);
      return pin(key, id, "the state's own point, not its capital");
    }
    const seat = SEATS[key];
    if (!seat) throw new Error(`No headquarters recorded for ${key}.`);
    return pin(key, seat.geonameId, seat.seat ?? "the district's seat");
  };
  const addState = (state: string): string => {
    const slug = stateSlug(state);
    if (!regions.has(slug)) regions.set(slug, { slug, name: state, level: "STATE", parent: nation.slug, ...place(`state:${state}`) });
    return slug;
  };
  const addDistrict = (state: string, district: string): string => {
    const parent = addState(state);
    const name = districtName(state, district);
    const slug = slugify(name);
    const before = regions.get(slug);
    if (before && (before.level !== "DISTRICT" || before.parent !== parent)) throw new Error(`The region slug ${slug} is wanted twice.`);
    if (!before) regions.set(slug, { slug, name, level: "DISTRICT", parent, ...place(`district:${state}:${district}`) });
    return slug;
  };

  const pages: Page[] = [];
  for (const plan of CRAFTS) {
    const entry = CATALOGUE.find((item) => item.slug === plan.fr);
    if (!entry) throw new Error(`${plan.fr} is not in lib/crafts/craft-catalogue.ts.`);
    const slug = entry.slug.toLowerCase();
    const kv = matchKalaVigyan({ slug, name: entry.name });
    if ((kv.linked ? kv.slug : null) !== entry.kalaVigyan) {
      throw new Error(`${slug}: lib/kalavigyan.ts links ${kv.linked ? kv.slug : "nothing"}, the catalogue records ${entry.kalaVigyan ?? "nothing"}.`);
    }

    const ids = frSlugs(entry.slug).map((frSlug) => idsBySlug.get(frSlug)).filter((id): id is string => Boolean(id));
    const homes = survey.districts.filter((row) => ids.includes(row.craftId));
    const artisans = homes.reduce((total, row) => total + Number(row.n), 0);
    const states = [...new Set(homes.map((row) => row.state))];
    const districts = [...new Set(homes.map((row) => `${row.state}:${row.district}`))];
    let region: string | null = null;
    let regionSource: string;
    if (homes.length === 0) {
      regionSource = "no approved artisan with a home district";
    } else if (districts.length === 1) {
      const [only] = homes;
      region = addDistrict(only?.state ?? "", only?.district ?? "");
      regionSource = `the home district of all ${artisans} approved artisans in the Field Repository: ${only?.district}, ${only?.state}`;
    } else if (states.length === 1) {
      region = addState(states[0] ?? "");
      regionSource = `the state of all ${artisans} approved artisans, whose homes are in ${districts.length} districts (${homes.map((row) => row.district).join(", ")})`;
    } else {
      regionSource = `none: its ${artisans} approved artisans live in ${states.length} states (${states.join(", ")})`;
    }

    if (plan.regionOnly) {
      pages.push({
        slug, catalogue: entry.slug, name: entry.name, regionOnly: true, summary: null, summarySources: [], summaryLevel: null, summaryEdits: [], noSummary: null, region, regionSource,
        originYear: null, originNote: null, originSource: null, materials: [], materialsSource: "", techniques: [], techniquesSource: "",
        cover: null, pictures: [], localName: null, localNameLang: null, localNameSource: null
      });
      continue;
    }

    const page = plan.summary === "lede" || !plan.stepsFrom
      ? (JSON.parse(await fetchText(`${KALAVIGYAN}/api/crafts/${encodeURIComponent(entry.slug)}/page`)) as KalaVigyanPage)
      : null;
    const summaryParts: string[] = [];
    const summarySources: string[] = [];
    const summaryEdits: SummaryEdit[] = [];
    let summaryLevel: string | null = null;
    if (plan.summary === "lede") {
      const lede = page?.lede ?? [];
      if (lede.length === 0) throw new Error(`${entry.slug}: KalaVigyan's page has no lede.`);
      let text = lede.map((sentence) => sentence.text.trim()).join(" ");
      for (const edit of EDITS[entry.slug] ?? []) {
        if (text.split(edit.from).length !== 2) throw new Error(`${entry.slug}: the lede no longer has "${edit.from}" exactly once.`);
        text = text.replace(edit.from, edit.to);
        summaryEdits.push(edit);
      }
      summaryParts.push(text);
      const levels = [...new Set(lede.map((sentence) => sentence.level))];
      summaryLevel = levels.length === 1 ? (levels[0] ?? null) : levels.join(", ");
      summarySources.push(
        `KalaVigyan's curated lede, ${KALAVIGYAN}/crafts/${entry.slug}, ${lede.length} sentences, evidence level ${summaryLevel}${summaryEdits.length > 0 ? `, with ${summaryEdits.length} editorial changes (summaryEdits)` : ""}`
      );
    } else if (plan.summary === "monograph" && plan.monograph) {
      summaryParts.push(await monographLede(plan.monograph));
      summarySources.push(`KalaVigyan's monograph, its masthead lede, ${KALAVIGYAN}/crafts/${entry.slug}`);
    } else if (plan.summary === "descriptor") {
      const descriptor = DESCRIPTORS[entry.slug];
      if (!descriptor) throw new Error(`${entry.slug}: no descriptor recorded.`);
      summaryParts.push(descriptor.text);
      summarySources.push(descriptor.source);
    }
    const reportLine = REPORT_LINES[entry.slug];
    if (reportLine) {
      summaryParts.push(reportLine.text);
      summarySources.push(`its last sentence: ${reportLine.source}`);
    }
    const summary = summaryParts.length > 0 ? summaryParts.join(" ") : null;
    if ((summary === null) !== (plan.noSummary !== undefined)) throw new Error(`${entry.slug}: a craft without a summary says why, and only then.`);
    if (summary && summary.length > 3000) throw new Error(`${slug}: the summary is ${summary.length} characters; the studio allows 3000.`);

    let materials: string[];
    let techniques: string[];
    let materialsSource: string;
    let techniquesSource: string;
    if (plan.stepsFrom === "field-repository") {
      const texts = [...new Set(frText.materials.filter((row) => frSlugs(entry.slug).includes(row.slug)).map((row) => row.text))];
      const table = FR_MATERIALS[entry.slug] ?? [];
      for (const text of texts) {
        if (!table.some((row) => row.from === text)) throw new Error(`${entry.slug}: the raw materials "${text}" are not in FR_MATERIALS.`);
      }
      for (const row of table) {
        if (!texts.includes(row.from)) throw new Error(`${entry.slug}: FR_MATERIALS maps "${row.from}", which no approved product records.`);
      }
      const counted = frText.counts.filter((row) => frSlugs(entry.slug).includes(row.slug));
      if (counted.length === 0) throw new Error(`${entry.slug}: the Field Repository export does not cover it.`);
      const held = (key: "products" | "approvedProducts" | "processes" | "approvedProcesses") => counted.reduce((total, row) => total + Number(row[key]), 0);
      const holds = `the Field Repository holds ${held("products")} product records for it, ${held("approvedProducts")} approved, and ${held("processes")} process records, ${held("approvedProcesses")} approved (read at ${frText.readAt})`;
      materials = unique(table.flatMap((row) => row.chips.map(chip)));
      materialsSource =
        texts.length > 0
          ? `the raw materials of its ${frText.materials.filter((row) => frSlugs(entry.slug).includes(row.slug)).length} approved products in the Field Repository, through FR_MATERIALS`
          : `none: ${holds}`;
      const steps = frText.steps.filter((row) => frSlugs(entry.slug).includes(row.slug));
      const processes = [...new Set(steps.map((row) => row.process))];
      techniques = unique(steps.map((row) => chip(STEP_NAMES[row.name] ?? row.name)));
      techniquesSource = steps.length > 0 ? `the steps of its approved process in the Field Repository, "${processes.join('", "')}"` : `none: ${holds}`;
    } else {
      const stages = page?.process?.stages ?? [];
      if (stages.length === 0) throw new Error(`${entry.slug}: KalaVigyan's page records no process.`);
      materials = unique(stages.flatMap((stage) => (stage.materials ?? []).map((material) => chip(material.name))));
      techniques = unique(stages.map((stage) => chip(stage.name)));
      materialsSource = `the materials of KalaVigyan's ${stages.length} process stages`;
      techniquesSource = `KalaVigyan's ${stages.length} process stages, by name`;
    }
    for (const list of [materials, techniques]) {
      if (list.length > MAX_LIST) throw new Error(`${slug}: ${list.length} entries; the studio allows ${MAX_LIST}.`);
      for (const item of list) if (item.length > 120) throw new Error(`${slug}: "${item}" is longer than 120 characters.`);
    }

    const origin = ORIGINS[entry.slug] ?? null;
    if (origin && origin.note.length > 600) throw new Error(`${slug}: the origin note is longer than 600 characters.`);

    const chosen = PICTURES[entry.slug];
    const craftPictures = (chosen?.files ?? []).map((file) => {
      const picture = pictures.get(file);
      if (!picture) throw new Error(`${slug}: ${file} is not one of the workshops' photographs.`);
      return picture;
    });
    if (chosen && !chosen.files.includes(chosen.cover)) throw new Error(`${slug}: the cover ${chosen.cover} is not among its pictures.`);

    const local = LOCAL_NAMES[entry.slug];
    const localName = local ? (page?.craft.localNames ?? []).find((name) => name.language === local.language && name.script === local.script) : undefined;
    if (local && !localName) throw new Error(`${slug}: KalaVigyan gives no ${local.lang} name.`);

    pages.push({
      slug,
      catalogue: entry.slug,
      name: entry.name,
      regionOnly: false,
      summary,
      summarySources,
      summaryLevel,
      summaryEdits,
      noSummary: plan.noSummary ?? null,
      region,
      regionSource,
      originYear: origin?.year ?? null,
      originNote: origin?.note ?? null,
      originSource: origin?.source ?? null,
      materials,
      materialsSource,
      techniques,
      techniquesSource,
      cover: chosen?.cover ?? null,
      pictures: craftPictures,
      localName: localName?.name ?? null,
      localNameLang: local?.lang ?? null,
      localNameSource: local ? `KalaVigyan's page, its local names (${local.language}, ${local.script} script)` : null
    });
  }

  const ordered = [nation, ...[...regions.values()].filter((region) => region.level === "STATE"), ...[...regions.values()].filter((region) => region.level === "DISTRICT")];
  writeFileSync(OUTPUT, render(ordered, pages, { catalogueVersion, fetchedAt, frRead: frText.readAt }));
  const chips = new Map<string, number>();
  for (const page of pages) for (const material of page.materials) chips.set(material, (chips.get(material) ?? 0) + 1);
  console.log(`wrote ${path.relative(process.cwd(), OUTPUT)}: ${pages.length} crafts, ${ordered.length} regions, ${chips.size} materials`);
}

function render(regions: readonly Region[], pages: readonly Page[], meta: { catalogueVersion: string; fetchedAt: string; frRead: string }): string {
  const value = (data: unknown): string => JSON.stringify(data, null, 2).replace(/\n/g, "\n  ");
  return `/**
 * WHAT THE CRAFT EXPLORER SHOWS FOR EACH CRAFT THE CENTRE HAS DOCUMENTED — GENERATED. DO NOT EDIT BY HAND.
 *
 * Written by scripts/build-craft-pages.ts, which says where every field comes from and holds the reviewed
 * tables. KalaVigyan read at ${meta.fetchedAt} (catalogue version ${meta.catalogueVersion.slice(0, 12)});
 * the Field Repository's raw materials and process steps read at ${meta.frRead}. Each craft carries its
 * sources beside its values. scripts/content-2026-12-26-crafts.ts writes it.
 */

export type RegionLevel = "NATION" | "STATE" | "DISTRICT";

export interface CraftRegionRow {
  slug: string;
  name: string;
  level: RegionLevel;
  parent: string | null;
  latitude: number | null;
  longitude: number | null;
  source: string;
}

export interface CraftPicture {
  file: string;
  sha256: string;
  caption: string;
}

export interface SummaryEdit {
  from: string;
  to: string;
  reason: string;
}

export interface CraftPage {
  slug: string;
  catalogue: string;
  name: string;
  regionOnly: boolean;
  summary: string | null;
  summarySources: string[];
  summaryLevel: string | null;
  summaryEdits: SummaryEdit[];
  noSummary: string | null;
  region: string | null;
  regionSource: string;
  originYear: number | null;
  originNote: string | null;
  originSource: string | null;
  materials: string[];
  materialsSource: string;
  techniques: string[];
  techniquesSource: string;
  cover: string | null;
  pictures: CraftPicture[];
  localName: string | null;
  localNameLang: string | null;
  localNameSource: string | null;
}

export const KALAVIGYAN_READ_AT = ${JSON.stringify(meta.fetchedAt)};

export const CRAFT_REGIONS: readonly CraftRegionRow[] = ${value(regions)};

export const CRAFT_PAGES: readonly CraftPage[] = ${value(pages)};
`;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
