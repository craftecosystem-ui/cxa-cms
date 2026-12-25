import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { isDeepStrictEqual } from "node:util";
import { parseRichText, richTextToPlainText, type RichTextDoc, type RichTextNode } from "../lib/richtext";
import { richTextLinksAreSafe } from "../lib/safe-href";
import { reindexAll } from "../lib/search/index";
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-project-briefs.ts (operator script)";
const MIN_WORDS = 90;
const MAX_WORDS = 160;
const CENTRE = "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform";

type Outcome = "changed" | "done" | "conflict" | "missing";

interface Link {
  text: string;
  href: string;
}

type Segment = string | Link;

interface Brief {
  slug: string;
  sources: string;
  paragraphs: readonly (readonly Segment[])[];
}

interface Correction {
  slug: string;
  field: "summary";
  what: string;
  sources: string;
  from: string;
  to: string;
}

function link(text: string, href: string): Link {
  return { text, href };
}

const BRIEFS: readonly Brief[] = [
  {
    slug: "toolkit-workshops",
    sources: "the Centre's News articles on the 1st to 4th Toolkit Workshops (dates, more than a week each, method, and the tools their records hold: 131, 74, 46 and 62); the Events page; Monthly Progress Report, December 2026, p. 4 (nine prototypes from Workshops 1-4)",
    paragraphs: [
      ["Each Toolkit Workshop brings artisans of related craft traditions to IIT Kharagpur for more than a week. Through live demonstrations, recorded interviews, process mapping, photography and video, the Centre documents each tradition's tools, raw materials and stages of production, and assesses the tools for ergonomics and function. The problems artisans describe with their tools have so far led to ", link("nine low-cost prototypes", "/projects/low-cost-toolkit-prototypes"), "."],
      ["The first four workshops took up wood carving (March and April 2026), cane, bamboo and hand block printing (June), mud-based crafts (September) and stone (November). Their records, more than 300 documented tools among them, are kept in the ", link("Field Repository", "/projects/field-repository"), ". Each workshop's account is in the ", link("Newsroom", "/news"), ", its dates are on the ", link("Events", "/events"), " page and its photographs are in the ", link("Gallery", "/gallery"), ". The series is active."]
    ]
  },
  {
    slug: "low-cost-toolkit-prototypes",
    sources: "Monthly Progress Report, December 2026, pp. 3-4 (the nine prototypes, what each does and the workshop it came from; the two sent to artisans; next steps)",
    paragraphs: [
      ["Each prototype answers a problem artisans raised about their own tools at a Toolkit Workshop. The elevated, angled work table corrects the hunched floor posture of carvers and eases strain on the neck, spine and joints. The clay base former turns three to five minutes of shaping into five to ten seconds a base. The OctaSplit cutter replaces slow chiselling of bamboo with one cut into even strips, and the FormaCut saw cuts small parts cleanly and more safely."],
      ["Four of the nine came from the workshop on wood carving, two from cane, bamboo and hand block printing, two from mud-based crafts and one, the ", link("Passive Elastic Bending Belt", "/projects/passive-elastic-bending-belt"), ", from stone. The two sent to artisans are for use in their own workshops, and their feedback leads the refinement that follows. The project is active."]
    ]
  },
  {
    slug: "passive-elastic-bending-belt",
    sources: "Monthly Progress Report, December 2026, pp. 4-5 (what the belt does, the photographs of it worn and in use at Workshop 4, and the assessment still to come); the alt text of the report photograph the Research network script imports",
    paragraphs: [
      ["Many artisans work seated on the floor, bent over the piece through long tasks, and the strain falls on the lower back and the waist. The belt leaves that posture as it is. Worn with shoulder straps, it carries a band of elastic across the lower back, designed to take up part of the load as the artisan bends forward and to give it back as they straighten."],
      ["It came out of the fourth Toolkit Workshop, on stone crafts, and was tried there in use and in a bent working posture. It is the ninth of the Centre's ", link("low-cost toolkit prototypes", "/projects/low-cost-toolkit-prototypes"), ". What it does for the back is still to be measured, by an ergonomic assessment and by trials with artisans at their own work. The project is active."]
    ]
  },
  {
    slug: "stone-toolkit-recommendations",
    sources: "Monthly Progress Report, December 2026, pp. 2-3 (each tradition's main tool problem, what Sets A, B and C and the safety kit hold, the revised advice on burrs) and p. 9 (one catalogue across all sets, field trials); the Centre's News article on the 4th Toolkit Workshop (Draupadi Gedi on stone dust)",
    paragraphs: [
      ["Most of the problems the stone carvers named came from tools not up to the stone: hand chisels that wear quickly, fine chisels that lose their edge, mallets too light and a grinder motor too weak for granite. Set A, for carving soft stone by hand, holds an eight-piece tungsten carbide chisel set, diamond needle files and a sharpening stone. Set B, for hard stone, has carbide-tipped chisels brazed rather than welded, so there is no weld to snap, and diamond blades for granite and marble. Set C adds an angle grinder, a die grinder with cooling vents and a bench grinder."],
      ["Stone dust is one reason young people give up the craft, Draupadi Gedi, a Konark stone carver, said at the workshop. The safety kit, a respirator with goggles, impact gloves, an apron and rubber gloves, goes to every tradition. The recommendation is complete; one catalogue across all of the Centre's tool sets, and field trials, come next."]
    ]
  },
  {
    slug: "market-and-trend-signals",
    sources: "Monthly Progress Report, December 2026, p. 8 (the three verticals; Craft Connect; the signals), p. 9 (the trend dashboard; trend prediction tool v1) and p. 14 (the Indian Handicrafts Gallery and its sales dashboard); the Indian Handicrafts Gallery at handicrafts-gallery-live.vercel.app (the haat, 50 textiles and 30 objects, story, price and purchase request)",
    paragraphs: [
      ["Better tools and documented processes help artisans most when what they make finds buyers. This strand reads the market for all three of the Centre's verticals, Toolkits, AI-LLM and the Unified Portal, from what DCH's design workshops record and from a gallery in which every piece is for sale."],
      ["That gallery is the ", link("Indian Handicrafts Gallery", "https://handicrafts-gallery-live.vercel.app/"), ", a 3D haat with a hall of 50 hand block-printed textiles and 30 crafted objects. A visitor reads each piece's story and price, adds it to a cart and sends a purchase request, and a sales dashboard follows what the gallery sells. Beside it, Craft Connect on ", link("Craft Setu", "/projects/craft-setu"), " takes artisans' work to India Handmade and other marketplaces. The work is active and builds towards the Centre's first trend prediction tool."]
    ]
  },
  {
    slug: "stone-process-documentation",
    sources: "Monthly Progress Report, December 2026, p. 3 (what each of the five process documents records); the research area's own summary (tacit knowledge: material selection, tool control, process timing); the Centre's News article on the 4th Toolkit Workshop (the records the Field Repository holds)",
    paragraphs: [
      ["Much of what a carver knows, how to choose the stone, control a tool and time each stage, is rarely written down. Each document follows one tradition from the block to the finished piece. Agra's records design transfer, motif engraving, inlay placement, fixing and finishing. Mysuru's runs from design marking and rough carving to form refinement and sculptural detail. Odisha's follows three artisans carving a Buddha head, a seated Ganesha and a four-armed Narayana in five stages. Mahabalipuram's follows a sculpture of Murugan from preparing the stone and marking its proportions to chiselling, machine refinement and the final detail, and Varanasi's records the undercut elephant, a smaller elephant carved inside a lattice from a single block of soft stone."],
      ["The five documents are complete. The workshop's records in the ", link("Field Repository", "/projects/field-repository"), " now hold more than 1,700 photographs, 600 videos and 160 audio recordings, and the Centre's ", link("account of the workshop", "/news/the-4th-toolkit-workshop-documented-stone-carving-and-inlay-traditions"), " is in the Newsroom."]
    ]
  },
  {
    slug: "field-repository",
    sources: "the documentation-portal repository's README (records and links, interviews transcribed and translated, the Ministry of Textiles master list, the six-tier review ladder, the dataset export, Android offline); field-repository.vercel.app; the Centre's News articles on the 1st to 4th Toolkit Workshops (their records are kept in it)",
    paragraphs: [
      ["Shilpa Sangraha is where the Centre's field documentation lives. Researchers record artisans, crafts, workshops, products, tools and processes, each linked to the others as it is saved, and run structured interviews that are transcribed and translated into English. Crafts are filed under the Ministry of Textiles' master list of nine categories."],
      ["It runs on the web and on an Android app that keeps working in a village with no signal, and it holds the records of every Toolkit Workshop. Work moves up a six-tier review ladder, each tier checking the one below, and the archive can be exported as a research-ready dataset. The repository is active; its front page, ", link("field-repository.vercel.app", "https://field-repository.vercel.app/"), ", shows how it works, and the records sit behind a sign-in."]
    ]
  },
  {
    slug: "design-repository",
    sources: "the designer-portal repository's README (22 stages, Basic, Standard and Advanced, transcripts translated into English, the Word or PDF report written on the phone, the ministry's sanction orders, annual plan and inspections); designer-repository.vercel.app; Monthly Progress Report, December 2026, p. 8 (awaits the onboarding of DCH's designers)",
    paragraphs: [
      ["Shilpa Sutra, the Design Prototype Workshop app, is the Ministry of Textiles' record of a craft design and prototype workshop. A designer captures each of the workshop's 22 stages on a phone or in the browser, at the Basic, Standard or Advanced tier: photographs, costings and interviews, which are transcribed and translated into English."],
      ["The workshop ends with a finished Word or PDF report, which the phone can write even with no signal. For the Office of the Development Commissioner (Handicrafts) it also keeps sanction orders, the annual plan and inspections. The repository is ready and awaits the onboarding of DCH's designers; its front page is ", link("designer-repository.vercel.app", "https://designer-repository.vercel.app/"), "."]
    ]
  },
  {
    slug: "qalaconnect",
    sources: "Monthly Progress Report, December 2026, p. 7 (QalaConnect in brief: what the library holds and the crafts it covers, upload locked in the public build) and p. 9 (next: a larger server, release on Craft Setu, searchable DCH books); qalaconnect.pages.dev",
    paragraphs: [
      ["Much of what is known about India's crafts sits in reports and surveys that are hard to search: DCH design and technology workshop reports, designer documentation and market surveys. QalaConnect reads them, finds the passages that bear on a question and answers from those passages, a method called retrieval-augmented generation, with the pictures from the source pages beside the answer."],
      ["Its library covers crafts such as hand knitting, Aipan, Moonj grass, woollen carpets, Madhubani, Phulkari, Sujani, Zari and Sholapith. The live prototype is at ", link("qalaconnect.pages.dev", "https://qalaconnect.pages.dev/"), ", with document upload switched off. A faster server, a release on Craft Setu and searchable DCH books are the next steps. The project is active."]
    ]
  },
  {
    slug: "img2mesh",
    sources: "Monthly Progress Report, December 2026, pp. 7 and 11 (working demo; the live demo runs on a lab machine; the demo video); the img2mesh demo video, \"img2mesh - Image to 3D Model (Phase 1 Prototype)\"; the Centre's News articles on the Toolkit Workshops (the photographs their records hold)",
    paragraphs: [
      ["The Centre's field records hold thousands of photographs, but a photograph shows a piece from one side. A 3D scan shows every side, but it needs the object itself, the equipment and the time. img2mesh starts from an image instead and builds a three-dimensional model of the object in it, one that can be turned, examined and looked at from any side, as the works in the Centre's ", link("virtual galleries", "/projects/virtual-galleries"), " can."],
      ["Its first-phase prototype runs on a lab machine, and a ", link("demo video", "https://youtu.be/ofGqQMGI5eI"), " shows it at work. The project is active."]
    ]
  },
  {
    slug: "craft-setu",
    sources: "Monthly Progress Report, December 2026, p. 5 (each craft page's contents in 8 languages; artisan portfolio pages by voice and photo; WhatsApp; the three walkthroughs) and p. 6 (next: the Android app tested on ordinary phones with artisans; the Bareilly and Ringal toolkits); ai-craftkgp.in",
    paragraphs: [
      ["Craft Setu is the Unified Portal of the Centre's work for the Office of the Development Commissioner (Handicrafts): one place where documented craft knowledge meets the artisans, designers, agencies and buyers it serves. Each workshop craft has a page with its process step by step, the tools in use and those recommended, its history and photographs, in eight languages."],
      ["An artisan's portfolio page is filled by voice and photograph in the artisan's own language, and a buyer reaches the artisan directly on WhatsApp. The portal also carries the Centre's three ", link("virtual walkthroughs", "/projects/virtual-galleries"), ". Its Android app is next to be tested on ordinary phones and shared with artisans, and the Bareilly cane and bamboo and the Uttarakhand Ringal toolkits are to be added. Craft Setu is open at ", link("ai-craftkgp.in", "https://ai-craftkgp.in/"), "."]
    ]
  },
  {
    slug: "virtual-galleries",
    sources: "the READMEs of virtual-walkthrough (hand-block-museum.vercel.app: textiles with makers and captions, open-access museum textiles, printing one's own cloth), virtual-walkthrough-clay (clay-traditions.vercel.app: three galleries under a terracotta dome 32 m across) and virtual-walkthrough-stone (carved-mountain.vercel.app: a palace cut from one mountain); Craft Setu's walkthrough page (the three it carries; no download or sign-up) and virtual-studio-gules.vercel.app (fifteen temple sculptures, audio guides)",
    paragraphs: [
      ["Each gallery is a 3D space that opens in an ordinary browser, with nothing to install, so a craft and its objects can be visited from anywhere. The ", link("Hand Block Printing gallery", "https://hand-block-museum.vercel.app/"), " hangs printed textiles with their makers and captions beside open-access textiles from museum collections, and lets a visitor print their own cloth. The ", link("Clay Traditions pavilion", "https://clay-traditions.vercel.app/"), " gives Bankura terracotta, the votive plaques of Molela and Longpi black pottery a gallery each, under a terracotta dome 32 metres across. The ", link("3D Heritage Gallery", "https://virtual-studio-gules.vercel.app/"), " sets fifteen temple sculptures in a courtyard, to turn and inspect with an audio guide."],
      [link("The Carved Mountain", "https://carved-mountain.vercel.app/"), ", a museum of stone in a palace cut from one mountain, has since opened as well. The galleries are active: works and captions are added as each tradition's pieces are confirmed."]
    ]
  },
  {
    slug: "kala-vigyan",
    sources: "the KalaVigyan repository's README (monographs of cited facts; answers in English and twelve Indian languages at three depths with a source under every sentence; knowledge contributed over MCP with every quote checked; reading public, asking signed in); kalavigyan.vercel.app; Monthly Progress Report, December 2026, p. 8 (field voices shared only with consent)",
    paragraphs: [
      ["Kala Vigyan, built by the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, is a research platform on Indian crafts and the science behind them. Each craft reads as a monograph of cited facts, from its materials, process stages and the chemistry at each stage to its places, people and pictures. A reader can also ask a question, in English or one of twelve Indian languages and at basic, detailed or expert depth, and every sentence of the answer carries its source."],
      ["Contributors add knowledge through Kala Vigyan's own connector, and every quote is checked against its source before it is kept; artisans' voices from the ", link("Field Repository", "/projects/field-repository"), " appear only with their consent. Reading is open to all at ", link("kalavigyan.vercel.app", "https://kalavigyan.vercel.app/"), ", and asking needs a sign-in. The platform is live and active."]
    ]
  },
  {
    slug: "digital-learning-platform",
    sources: "the immersive-episteme repository's README (two ways of learning a hand-block-printed textile, the same cited content and time limit); Monthly Progress Report, December 2026, p. 8 (the Udayagiri lesson pack in Kala Vigyan; the grounded craft Q&A tutor, ready to prototype) and p. 9 (Immersive Episteme part of the first version; the grounded Q&A tutor next)",
    paragraphs: [
      ["The platform turns what the Centre records into ways to learn a craft. Immersive Episteme, one of its first parts, is a research study of two ways of learning how a hand-block-printed textile is made: a visual course, or a walk through the working yards in 3D. Both are drawn from the same cited content, with the same tools, materials and cloth, under the same time limit, so the study can tell what each way teaches."],
      [link("Kala Vigyan", "/projects/kala-vigyan"), " has added a lesson pack on Udayagiri wooden cutlery, and the grounded tutor is the next part to be built. The project is active."]
    ]
  },
  {
    slug: "bordergen",
    sources: "Monthly Progress Report, December 2026, p. 7 (BorderGen in brief: 9 traced terracotta tiles and 26 traced Pattachitra frame crops; 40 random frames with no loose stroke ends among 22,484 checked; next: a larger corpus and a faster demo); the demo at bordergen-demo.onrender.com (Fourier shape codes, corner continuity by construction, mirror, corner tiles, varied repeats, SVG download)",
    paragraphs: [
      ["A border of Bishnupur temple tiles or an Odia Pattachitra frame repeats its motifs around the frame and has to turn each corner without a break. BorderGen learned those shapes from nine traced terracotta tiles and 26 traced Pattachitra frame crops, describing each stroke by its Fourier shape code, and builds the continuity at the corners in by design. In tests, 40 random Pattachitra frames joined with no loose stroke ends among 22,484 checked."],
      ["A user can mirror the pattern, add corner tiles and vary every repeat before downloading the border. The alpha demo is online at ", link("bordergen-demo.onrender.com", "https://bordergen-demo.onrender.com/"), "; a larger corpus and a faster demo come next. The project is active."]
    ]
  },
  {
    slug: "mughal-and-kangra-art-generator",
    sources: "the image-generation-gateway repository's README (the two styles; FLUX.1-dev with a Kangra and a Mughal LoRA; the style phrase added to a prompt, without which the LoRAs barely change the image; 10 to 15 seconds an image; the example paintings); Monthly Progress Report, December 2026, p. 9 (art generator live)",
    paragraphs: [
      ["The generator paints a written prompt as a Kangra or a Mughal miniature. It is built on the FLUX.1-dev image model, fine-tuned with two LoRAs, small add-ons that teach it the Kangra and the Mughal style. A prompt need not name its style: the generator adds it, because without it the fine-tuned models barely change the image. A painting usually takes 10 to 15 seconds."],
      ["Paintings it has made include a shepherd boy resting under a tree with his flock on a Himalayan hillside, in the Kangra style, and a royal hunting party on horseback in a forest, in the Mughal. The project is live and active, a study of how far a model can learn the style of a painting tradition."]
    ]
  },
  {
    slug: "artform-classifier-and-image-validator",
    sources: "the classifier's demo video, \"Increamentally Learning Artform Classifier\"; Monthly Progress Report, December 2026, p. 9 (validation: Style Workbench v3, the second classifier, the image validator; five art forms and a consolidation report to come) and p. 13 (the Patta art validator is Style Workbench v3)",
    paragraphs: [
      ["An image of a craft can be judged only once its art form is known, and naming the art form is the classifier's work. It is built to learn incrementally, taking on a new art form without being trained again from the start, so the forms it knows can grow one at a time."],
      ["It belongs to the Centre's validation work, beside the Style Workbench, a validator for Pattachitra now in its third version, and the image validator still being built. That work is to close its first year with five art forms and a consolidation report. A ", link("demo video", "https://youtu.be/u4Qz6Jqdy24"), " shows the classifier at work. The project is active."]
    ]
  }
];

const CORRECTIONS: readonly Correction[] = [
  {
    slug: "toolkit-workshops",
    field: "summary",
    what: "the fourth workshop's dates and artisans, as its event and News article give them",
    sources: "the 4th Toolkit Workshop's event and News article (12 to 23 November 2026; thirteen artisans of India's stone carving and inlay traditions), written from the Field Repository's records",
    from: "The Toolkit Workshops, Shristi O Anusandhan, bring artisans to IIT Kharagpur to work through their tools with the Centre's researchers; four have been held. The fourth, on stone crafts (12–20 November 2026), brought 10 artisans from 5 traditions to discuss tools and challenges, tool improvements, ecology and waste, and livelihoods and markets, followed by an exhibition. In December it was written up for every tradition and turned into a toolkit recommendation; the fifth workshop follows in February 2027.",
    to: "The Toolkit Workshops, Shristi O Anusandhan, bring artisans to IIT Kharagpur to work through their tools with the Centre's researchers; four have been held. The fourth, on stone crafts (12–23 November 2026), brought thirteen artisans of India's stone carving and inlay traditions to discuss tools and challenges, tool improvements, ecology and waste, and livelihoods and markets, followed by an exhibition. In December it was written up for every tradition and turned into a toolkit recommendation; the fifth workshop follows in February 2027."
  }
];

function show(value: unknown): string {
  return value === null || value === undefined ? "(empty)" : JSON.stringify(value);
}

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function written<Row>(what: string, row: Row | null): Row {
  if (row === null) throw new Error(`${what} is no longer there to update.`);
  return row;
}

function textNode(segment: Segment): RichTextNode {
  if (typeof segment === "string") return { type: "text", text: segment };
  return { type: "text", text: segment.text, marks: [{ type: "link", attrs: { href: segment.href } }] };
}

function documentOf(brief: Brief): RichTextDoc {
  return {
    type: "doc",
    content: brief.paragraphs.map((paragraph) => ({ type: "paragraph", content: paragraph.map(textNode) }))
  };
}

function plain(brief: Brief): string[] {
  return brief.paragraphs.map((paragraph) =>
    paragraph.map((segment) => (typeof segment === "string" ? segment : segment.text)).join("")
  );
}

function words(brief: Brief): number {
  return plain(brief).join(" ").split(/\s+/).filter(Boolean).length;
}

function describe(brief: Brief): string[] {
  return brief.paragraphs.map((paragraph) =>
    paragraph.map((segment) => (typeof segment === "string" ? segment : `[${segment.text}](${segment.href})`)).join("")
  );
}

function clip(text: string): string {
  return text.length > 100 ? `${text.slice(0, 100)}…` : text;
}

function excerpt(value: unknown): string {
  const text = richTextToPlainText(parseRichText(value)).replace(/\s+/g, " ").trim();
  return clip(text.length > 0 ? text : show(value));
}

function unavailable(row: { deletedAt: unknown; status: string } | null | undefined): string | null {
  if (!row) return "no project has this address";
  if (row.deletedAt !== null) return "in the recycle bin; left there";
  if (row.status !== "PUBLISHED") return `not published (${row.status}); left alone`;
  return null;
}

function strayText(text: string): string[] {
  const problems: string[] = [];
  if (text !== text.trim() || /\s{2}/.test(text)) problems.push("stray spaces");
  if (text.normalize("NFC") !== text) problems.push("Unicode that is not in composed form, so its translations would be keyed to other text");
  if (/\b(CxA|CoE)\b/i.test(text)) problems.push("the Centre named by an abbreviation");
  if (text.includes("Centre of Excellence") && !text.includes(CENTRE)) problems.push(`the Centre not named in full as the ${CENTRE}`);
  return problems;
}

function blank(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  const parsed = parseRichText(value);
  if (parsed === null) return false;
  return parsed.content.every(
    (node) =>
      node.type === "paragraph" &&
      (node.content ?? []).every(
        (child) => child.type === "hardBreak" || (child.type === "text" && (child.text ?? "").trim() === "")
      )
  );
}

function checkData(): void {
  const problems: string[] = [];
  const slugs = new Set<string>();
  for (const brief of BRIEFS) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(brief.slug)) problems.push(`${brief.slug}: not a project address`);
    if (slugs.has(brief.slug)) problems.push(`${brief.slug}: listed twice`);
    slugs.add(brief.slug);
    const count = words(brief);
    if (count < MIN_WORDS || count > MAX_WORDS) problems.push(`${brief.slug}: ${count} words, not ${MIN_WORDS} to ${MAX_WORDS}`);
    if (brief.sources.trim().length === 0) problems.push(`${brief.slug}: no sources named`);
    for (const text of plain(brief)) {
      for (const problem of strayText(text)) problems.push(`${brief.slug}: a paragraph with ${problem}`);
      if (!/[.!?]$/.test(text)) problems.push(`${brief.slug}: a paragraph that does not end a sentence`);
    }
    for (const paragraph of brief.paragraphs) {
      for (const segment of paragraph) {
        if (typeof segment === "string") continue;
        if (segment.href.normalize("NFC") !== segment.href) problems.push(`${brief.slug}: a link in Unicode that is not in composed form`);
        if (!/^(https:\/\/[a-z0-9.-]+\/|\/[a-z])/.test(segment.href)) problems.push(`${brief.slug}: ${segment.href} is neither a page here nor an https address`);
        if (segment.text.trim() !== segment.text || segment.text.length === 0) problems.push(`${brief.slug}: a link with stray spaces`);
      }
    }
    const doc = documentOf(brief);
    if (!richTextLinksAreSafe(doc)) problems.push(`${brief.slug}: a link the studio would refuse`);
    if (!isDeepStrictEqual(parseRichText(doc), doc)) problems.push(`${brief.slug}: the description does not read back as written`);
  }
  for (const item of CORRECTIONS) {
    if (item.from === item.to) problems.push(`${item.slug}: a correction that changes nothing`);
    for (const problem of strayText(item.to)) problems.push(`${item.slug}: its corrected ${item.field} has ${problem}`);
    if (item.to.length > 3000) problems.push(`${item.slug}: its corrected ${item.field} is longer than the studio accepts`);
  }
  if (problems.length > 0) throw new Error(`The briefs break their rules; nothing was written:\n  ${problems.join("\n  ")}`);
}

async function writeBrief(brief: Brief): Promise<Outcome> {
  const wanted = documentOf(brief);
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.Project.where({ slug: brief.slug }).first();
    const reason = unavailable(row);
    if (reason !== null || !row) {
      console.log(`  MISSING   project ${brief.slug}: ${reason}`);
      return "missing";
    }
    if (isDeepStrictEqual(parseRichText(row.body), wanted)) {
      console.log(`  DONE      project ${brief.slug}`);
      return "done";
    }
    if (!blank(row.body)) {
      console.log(`  SKIPPED   project ${brief.slug}: its description reads "${excerpt(row.body)}", written since; left alone`);
      return "conflict";
    }

    console.log(`  ${APPLY ? "WROTE      " : "WOULD WRITE"} project /projects/${brief.slug} "${row.title}": its description, ${words(brief)} words`);
    for (const line of describe(brief)) console.log(`      ¶ ${line}`);
    console.log(`      sources: ${brief.sources}`);
    if (!APPLY) return "changed";

    const after = written(
      `Project ${row.id}`,
      await tx.orm.public.Project.where({ id: row.id }).updateFirst({ body: wanted as unknown as JsonValue })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "Project",
      entityId: row.id,
      entityLabel: row.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function correct(item: Correction): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.Project.where({ slug: item.slug }).first();
    const reason = unavailable(row);
    if (reason !== null || !row) {
      console.log(`  MISSING   project ${item.slug}: its ${item.field}: ${reason}`);
      return "missing";
    }
    const current = row[item.field];
    if (current === item.to) {
      console.log(`  DONE      project ${item.slug}: its ${item.field}, corrected`);
      return "done";
    }
    if (current !== item.from) {
      console.log(`  SKIPPED   project ${item.slug}: its ${item.field} reads "${clip(current ?? "(empty)")}", written since; left alone`);
      return "conflict";
    }

    console.log(`  ${APPLY ? "CORRECTED    " : "WOULD CORRECT"} project /projects/${item.slug} "${row.title}": its ${item.field}, ${item.what}`);
    console.log(`      from: ${item.from}`);
    console.log(`      to:   ${item.to}`);
    console.log(`      sources: ${item.sources}`);
    if (!APPLY) return "changed";

    const after = written(
      `Project ${row.id}`,
      await tx.orm.public.Project.where({ id: row.id }).updateFirst({ summary: item.to })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "Project",
      entityId: row.id,
      entityLabel: row.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  checkData();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const counts = BRIEFS.map(words);
  console.log(
    `${BRIEFS.length} project briefs, ${Math.min(...counts)} to ${Math.max(...counts)} words, each its project's description below the summary, and ${CORRECTIONS.length} correction\n`
  );

  const tally: Partial<Record<Outcome, number>> = {};
  for (const brief of BRIEFS) {
    const outcome = await writeBrief(brief);
    tally[outcome] = (tally[outcome] ?? 0) + 1;
  }
  for (const item of CORRECTIONS) {
    const outcome = await correct(item);
    tally[outcome] = (tally[outcome] ?? 0) + 1;
  }

  const live = await db.orm.public.Project.where({ status: "PUBLISHED", deletedAt: null }).select("slug").all();
  const briefed = new Set(BRIEFS.map((brief) => brief.slug));
  const others = live.map((row) => row.slug).filter((slug) => !briefed.has(slug)).sort();
  console.log(`\npublished projects this has no brief for: ${others.length === 0 ? "none" : others.join(", ")}`);
  console.log(`records: ${JSON.stringify(tally)}`);

  const audited = await db.orm.public.AuditLog.where({ userAgent: USER_AGENT }).aggregate((rows) => ({ n: rows.count() }));
  console.log(`audit entries written by this script so far: ${audited.n}`);

  if (APPLY && (tally.changed ?? 0) > 0) {
    const result = await reindexAll();
    console.log(`search index rebuilt: ${result.indexed} documents ${JSON.stringify(result.byType)}`);
  }
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
