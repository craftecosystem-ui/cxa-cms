import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { reindexAll } from "../lib/search/index";
import { readingMinutes } from "../lib/utils";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import {
  CENTRE,
  DCH,
  DECEMBER,
  NOVEMBER,
  count,
  coverAsset,
  coverLabel,
  described,
  editorDocument,
  internalLinkProblems,
  link,
  linksOf,
  paragraphProblems,
  plainParagraphs,
  sameDocument,
  sentenceProblems,
  snapshot,
  textProblems,
  wordCount,
  written,
  type CoverRef,
  type Outcome,
  type Paragraphs,
  type Tally
} from "./report-content-2026-12";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-report-events-and-news.ts (operator script)";
const NOTHING_PLANNED: ReadonlySet<string> = new Set();

interface EventPlan {
  slug: string;
  title: string;
  summary: string;
  body: Paragraphs;
  venue: string;
  address: string;
  startsAt: string;
  endsAt: string;
  cover: CoverRef;
  sources: string;
}

const BANKURA: EventPlan = {
  slug: "3rd-field-visit-to-bankura",
  title: "3rd Field Visit to Bankura: Bishnupur, Panchmura and Bikna",
  summary:
    "On 3 and 4 October 2026 the Centre made its third field visit to Bankura district in West Bengal, to the terracotta temples of Bishnupur, the terracotta makers of Panchmura and the Dokra casters of Bikna.",
  body: [
    [
      `The third field visit of the ${CENTRE}, IIT Kharagpur, to Bankura district in West Bengal, on 3 and 4 October 2026, went to the terracotta temples of Bishnupur, to Panchmura, known for its terracotta, and to Bikna, where Dokra metal is cast. Two earlier visits had documented the Panchmura and Bikna processes.`
    ],
    [
      "This time the team photographed about 200 terracotta tiles on 12 temples, tested the ",
      link("clay base former", "/projects/low-cost-toolkit-prototypes"),
      " in the field, made a set of 3D scans and recorded the stories behind the work. Like the Toolkit Workshops, the visit was recorded in the ",
      link("Field Repository", "/projects/field-repository"),
      ", from which the Centre's toolkit, AI and portal teams all draw."
    ]
  ],
  venue: "Bishnupur, Panchmura and Bikna",
  address: "Bankura district, West Bengal",
  startsAt: "2026-10-02T18:30:00.000Z",
  endsAt: "2026-10-03T18:30:00.000Z",
  cover: { picture: "commons-bishnupur-jor-temples.jpg" },
  sources: `${NOVEMBER}, section 3: “Bankura visit 3 | 3-4 Oct | Terracotta, Dokra | About 200 tile images from 12 temples; clay former tested; 3D scan set; stories”, “two earlier Bankura visits documented the Panchmura and Bikna processes” and “Each was recorded in the Field Repository app (Shilpa Sangraha) and then used by the toolkit, AI and portal teams”; the field visits row “Bankura -3: Bishnupur temples, Panchmura, Bikna”`
};

const FOURTH = "the-4th-toolkit-workshop";
const RMSOEE = "Rajendra Mishra School of Engineering Entrepreneurship (RMSoEE), IIT Kharagpur";
const ARTICLE_4 = "/news/the-4th-toolkit-workshop-documented-stone-carving-and-inlay-traditions";
const ALBUM_4 = "/gallery/fourth-workshop-on-stone-craft-traditions";

const FOURTH_FROM: Paragraphs = [
  [
    `The 4th Toolkit Workshop under Shristi O Anusandhan, on the stone craft traditions of India, was held from 12 to 23 November 2026 at the ${RMSOEE}. It was organised by the `,
    `${CENTRE}, IIT Kharagpur, in collaboration with the ${DCH}.`
  ],
  [
    "Thirteen artisans took part, master artisans of Varanasi soft stone jali work and Agra marble inlay from Uttar Pradesh, Mahabalipuram stone sculpture from Tamil Nadu, Konark stone carving from Odisha, the agates of Cambay from Gujarat, and the stone carving traditions of Meghalaya and of Mysuru in Karnataka."
  ],
  [
    "Researchers held 17 recorded interview sessions, in Hindi, English and Odia, and documented the artisans’ tools, finished pieces and methods in photographs and video."
  ],
  [
    "Who took part, and what the workshop recorded, from 62 tools and 21 objects to six step-by-step process records, is set out in the article ",
    link("The 4th Toolkit Workshop documented stone carving and inlay traditions", ARTICLE_4),
    ". Its ",
    link("photographs", ALBUM_4),
    " are in the Gallery."
  ]
];

const FOURTH_ADDED: readonly string[] = [
  "Prof. Anamika Debnath of NIFT Kolkata joined the workshop, and three DCH-empanelled designers, Gopal Yadav, Vandana Rathore and Mohini Chauhan, took part online. A two-day interaction on 14 and 15 November covered tools and challenges, tool improvements, ecology and waste, and livelihoods and markets, and an exhibition of the artisans’ work ran from 17 to 19 November."
];

const FOURTH_TO: Paragraphs = [FOURTH_FROM[0]!, FOURTH_FROM[1]!, FOURTH_ADDED, FOURTH_FROM[2]!, FOURTH_FROM[3]!];

const FOURTH_SOURCES = `${DECEMBER}, section 2: “with Prof. Anamika Debnath (NIFT Kolkata) and three DCH-empanelled designers online (Gopal Yadav, Vandana Rathore, Mohini Chauhan). The two-day interaction (14-15 November) covered tools and challenges, tool improvements, ecology and waste, and livelihoods and markets; the exhibition ran on 17-19 November”. The dates (12–23 November) and the thirteen artisans stay as the Field Repository's records give them; the reports' 12–20 November and ten artisans are not written`;

interface PostPlan {
  slug: string;
  title: string;
  excerpt: string;
  body: Paragraphs;
  cover: CoverRef;
  sources: string;
}

const POSTS: readonly PostPlan[] = [
  {
    slug: "qalaconnect-is-now-on-the-web",
    title: "QalaConnect is now on the web",
    excerpt:
      "Since 20 December, QalaConnect has answered questions about Indian craft on the web, from a library of 16 documents, with the pictures from the source pages beside each answer.",
    body: [
      [
        "On 20 December 2026 QalaConnect moved from a laptop to the web. It answers questions about Indian craft from a shared library of workshop reports, design documents and market surveys: it finds the passages that bear on a question, answers from them, and shows the images from the source pages beside the answer."
      ],
      [
        "The library holds 16 documents, among them DCH design and technology workshop reports, designer documentation and market surveys on crafts such as hand knitting, Aipan, Moonj grass, woollen carpets, Madhubani, Phulkari, Sujani, Zari and Sholapith. They are split into 598 passages with 962 images, and scanned pages are read by OCR."
      ],
      [
        "The prototype is at ",
        link("qalaconnect.pages.dev", "https://qalaconnect.pages.dev/"),
        ", with document upload switched off. A faster server, a release on Craft Setu and searchable DCH books come next, as the ",
        link("QalaConnect", "/projects/qalaconnect"),
        " project page sets out."
      ]
    ],
    cover: { picture: "capture-qalaconnect.jpg" },
    sources: `${DECEMBER}, section 5: “QalaConnect (PDF search with RAG) in brief”`
  },
  {
    slug: "two-toolkit-prototypes-have-been-sent-to-artisans",
    title: "Two toolkit prototypes have been sent to artisans",
    excerpt:
      "A clay base former has been delivered to artisans in Ghurni, and a bamboo cutter has been posted to Bageshwar: the first of the Toolkit Workshops' nine prototypes to leave IIT Kharagpur.",
    body: [
      [
        "Nine low-cost prototypes have come out of the Toolkit Workshops so far, each answering a problem artisans raised about their own tools. The first two have now left IIT Kharagpur for artisans' own workshops, both by India Post."
      ],
      [
        "The mechanical guided-plunger clay base former, in four sizes, has been delivered to Satyajit Pal and Shibu Biswas in Ghurni, Krishnanagar, in Nadia district, West Bengal. It makes uniform clay bases with little effort, in five to ten seconds a base instead of three to five minutes. The OctaSplit bamboo cutter, also in four sizes, was posted to Heera Singh in Bageshwar, Uttarakhand, and was on its way on 20 December. It replaces slow chiselling with one cut into even strips."
      ],
      [
        "Field testing led by the artisans comes next, and their feedback will shape the refinement of each tool. All nine are described on the ",
        link("Low-cost toolkit prototypes", "/projects/low-cost-toolkit-prototypes"),
        " page."
      ]
    ],
    cover: { library: "w3-10.jpg" },
    sources: `${DECEMBER}, section 3: the prototypes table and “Prototypes with artisans” (the clay base former DELIVERED to Satyajit Pal and Shibu Biswas, Ghurni, Krishnanagar, Nadia; the OctaSplit cutter IN TRANSIT to Heera Singh, Bageshwar; both by India Post)`
  },
  {
    slug: "the-4th-toolkit-workshop-became-a-stone-toolkit-and-five-process-documents",
    title: "The 4th Toolkit Workshop became a stone toolkit and five process documents",
    excerpt:
      "In December each stone tradition of the 4th Toolkit Workshop was written up step by step, and three tool sets and a safety kit were recommended for the carvers.",
    body: [
      [
        "In December the 4th Toolkit Workshop, on stone crafts, was written up for each of its traditions and turned into a toolkit recommendation."
      ],
      [
        "Each tradition now has its own process document: the artisans, the stone and its source, the tools, and the making process step by step with photographs. Agra pachchikari runs from design transfer and motif engraving to inlay placement, fixing and finishing; Mysuru stone carving from design marking to sculptural detail. Odisha stone carving follows a Buddha head, a seated Ganesha and a four-armed Narayana in five stages, Mahabalipuram a sculpture of Murugan, and Varanasi soft-stone jali the undercut elephant, a smaller elephant carved inside a lattice from a single block."
      ],
      [
        "The toolkit answers the problems the carvers named, from blades that chip in Agra to a rotary tool that overheats within an hour in Varanasi. Set A, for soft stone by hand, costs ₹4,820; Set B, for hard stone, ₹5,270; and Set C, power tools bought by module, ₹24,049. A safety kit of a respirator with goggles, impact gloves, an apron and rubber gloves goes to every tradition."
      ],
      [
        "Both are set out on the ",
        link("process documentation", "/projects/stone-process-documentation"),
        " and ",
        link("stone toolkit", "/projects/stone-toolkit-recommendations"),
        " pages."
      ]
    ],
    cover: { picture: "report-2026-11-p06-agra-design-transfer.jpg" },
    sources: `${DECEMBER}, section 2: the traditions table, the recommended sets and the process documentation table`
  },
  {
    slug: "craft-setu-now-carries-18-workshop-crafts-and-55-artisan-webpages",
    title: "Craft Setu now carries 18 workshop crafts and 55 artisan webpages",
    excerpt:
      "The umbrella portal grew through December: workshop crafts with their toolkits and processes, artisan webpages, a register behind an official login, and help to sell.",
    body: [
      [
        link("Craft Setu", "/projects/craft-setu"),
        ", the umbrella portal for the Office of the Development Commissioner (Handicrafts), now carries the Toolkit Workshops' crafts and the artisan data. By 19 December it held 18 workshop crafts with 17 toolkits, 22 processes, 174 process steps and 297 tools, each craft page in eight languages."
      ],
      [
        "There are 55 artisan webpages from the first three workshops, filled by voice and photograph in the artisan's own language, and a directory of 2,075 NGOs and agencies from the DCH empanelled list. The national artisan register, about 29.7 lakh records so far, sits behind an official login, with mobile numbers masked and no bulk download."
      ],
      [
        "Through Craft Connect, artisans reach India Handmade, featured first since 10 December, Amazon Karigar, Flipkart and Meesho, with help on GST and a courier finder, and Craft Setu takes no commission. During the month the home and craft pages were redesigned, the first Android builds were made, and the Workshop 4 artisans joined the directory. The portal is open at ",
        link("ai-craftkgp.in", "https://ai-craftkgp.in/"),
        "."
      ]
    ],
    cover: { picture: "capture-craft-setu-toolkits.jpg" },
    sources: `${DECEMBER}, section 4: the figures to 19 December, the artisan register's access and “Work in December”`
  },
  {
    slug: "the-centre-is-exploring-the-craft-market-across-all-three-verticals",
    title: "The Centre is exploring the craft market across all three verticals",
    excerpt:
      "Talks by Prof. Priyadarshi Patnaik have opened a joint look at the market from Toolkits, AI-LLM and the Unified Portal, and two linked projects take the work into the field.",
    body: [
      [
        "Better tools and documented processes help an artisan most when the work finds buyers. The Centre now explores the market from all three of its verticals together, Toolkits, AI-LLM and the Unified Portal, through talks by Prof. Priyadarshi Patnaik at the Department of Computer Science and Engineering and at the Rajendra Mishra School of Engineering Entrepreneurship."
      ],
      [
        "The first signals come from 25 DCH design-workshop reports and from the ",
        link("Indian Handicrafts Gallery", "https://handicrafts-gallery-live.vercel.app/"),
        ", a 3D haat where every piece is for sale and a dashboard follows what visitors look at, choose and request. Craft Connect on Craft Setu takes artisans' work to India Handmade and other marketplaces, and 55 artisan webpages take enquiries on WhatsApp."
      ],
      [
        "Two linked projects outside the DCH framework carry the work into the field. Matir, the IoE project Ecologies of Craft, surveys the market through December and January, and a tribal youth project led by Prof. Sudip Misra trains directly over the internet in low-bandwidth settings. The strand is followed on the ",
        link("Market and trend signals", "/projects/market-and-trend-signals"),
        " page."
      ]
    ],
    cover: { picture: "capture-indian-handicrafts-gallery.jpg" },
    sources: `${DECEMBER}, section 7: “Market and pedagogy: completing the mandate across the three verticals”; ${NOVEMBER}, annex: the Indian Handicrafts Gallery and its sales and trend dashboard`
  }
];

function checkData(): void {
  const problems: string[] = [];
  problems.push(...textProblems(`${BANKURA.slug} title`, BANKURA.title));
  problems.push(...sentenceProblems(`${BANKURA.slug} summary`, BANKURA.summary));
  problems.push(...paragraphProblems(`${BANKURA.slug} body`, BANKURA.body, 60, 200));
  problems.push(...paragraphProblems(`${FOURTH} body`, FOURTH_TO, 60, 260));
  const slugs = new Set<string>();
  for (const post of POSTS) {
    if (slugs.has(post.slug)) problems.push(`${post.slug}: listed twice`);
    slugs.add(post.slug);
    problems.push(...textProblems(`${post.slug} title`, post.title));
    if (/[.!?]$/.test(post.title)) problems.push(`${post.slug} title: ends with a full stop`);
    problems.push(...sentenceProblems(`${post.slug} excerpt`, post.excerpt));
    if (post.excerpt.length > 200) problems.push(`${post.slug} excerpt: ${post.excerpt.length} characters, over 200`);
    problems.push(...paragraphProblems(`${post.slug} body`, post.body, 80, 260));
  }
  if (problems.length > 0) throw new Error(`The events and news data has problems:\n${problems.join("\n")}`);
}

async function createBankura(): Promise<Outcome> {
  const plan = BANKURA;
  const body = editorDocument(plan.body);
  return db.transaction(async (tx) => {
    const cover = await coverAsset(tx, plan.cover);
    const existing = await tx.orm.public.CoeEvent.where({ slug: plan.slug }).first();
    if (existing) {
      const same =
        existing.deletedAt === null &&
        existing.status === "PUBLISHED" &&
        existing.title === plan.title &&
        existing.summary === plan.summary &&
        sameDocument(existing.body, body) &&
        existing.startsAt.toISOString() === plan.startsAt &&
        existing.endsAt?.toISOString() === plan.endsAt &&
        cover !== null &&
        existing.coverId === cover;
      if (same) return "done";
      console.log(`  SKIPPED   event ${plan.slug}: the address is taken by an event that differs from this one; left alone`);
      return "conflict";
    }
    const broken = await internalLinkProblems(tx, linksOf(plan.body), NOTHING_PLANNED);
    if (broken.length > 0) {
      console.log(`  SKIPPED   event ${plan.slug}: it would link to ${broken.join(", ")}, which is not live`);
      return "missing";
    }
    console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} event /events/${plan.slug} (past)`);
    console.log(`      title:   ${plan.title}`);
    console.log(`      summary: ${plan.summary}`);
    console.log(`      dates:   3–4 October 2026; venue: ${plan.venue}; address: ${plan.address}`);
    console.log(`      cover:   ${coverLabel(plan.cover)}${cover === null ? " (imported by step 18 first)" : ""}`);
    console.log(`      body (${wordCount(plainParagraphs(plan.body).join(" "))} words):`);
    for (const line of described(plan.body)) console.log(`        ¶ ${line}`);
    console.log(`      sources: ${plan.sources}`);
    if (cover === null) return APPLY ? "waits" : "changed";
    if (!APPLY) return "changed";
    const created = await tx.orm.public.CoeEvent.create({
      slug: plan.slug,
      title: plan.title,
      subtitle: null,
      summary: plan.summary,
      body: body as unknown as JsonValue,
      mode: "IN_PERSON",
      venue: plan.venue,
      address: plan.address,
      startsAt: new Date(plan.startsAt),
      endsAt: new Date(plan.endsAt),
      capacity: null,
      isRegistrationOpen: false,
      coverId: cover,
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

async function extendFourth(): Promise<Outcome> {
  const from = editorDocument(FOURTH_FROM);
  const to = editorDocument(FOURTH_TO);
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.CoeEvent.where({ slug: FOURTH }).first();
    if (!row || row.deletedAt !== null || row.status !== "PUBLISHED") {
      console.log(`  MISSING   event ${FOURTH}: ${row ? `not live (${row.status}${row.deletedAt ? ", deleted" : ""})` : "no event has this address"}`);
      return "missing";
    }
    if (sameDocument(row.body, to)) return "done";
    if (!sameDocument(row.body, from)) {
      console.log(`  SKIPPED   event ${FOURTH}: its description was edited since it was written on 24 December; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "UPDATED     " : "WOULD UPDATE"} event /events/${FOURTH} "${row.title}": a paragraph on the expert, the designers online, the interaction and the exhibition, after the artisans`);
    for (const line of FOURTH_ADDED) console.log(`      + ¶ ${line}`);
    console.log(`      sources: ${FOURTH_SOURCES}`);
    if (!APPLY) return "changed";
    const after = written(`CoeEvent ${row.id}`, await tx.orm.public.CoeEvent.where({ id: row.id }).updateFirst({ body: to as unknown as JsonValue }));
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "CoeEvent",
      entityId: row.id,
      entityLabel: row.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function publishPost(post: PostPlan, publishedAt: Date): Promise<Outcome> {
  const body = editorDocument(post.body);
  return db.transaction(async (tx) => {
    const cover = await coverAsset(tx, post.cover);
    const existing = await tx.orm.public.Post.where({ slug: post.slug }).first();
    if (existing) {
      const same =
        existing.deletedAt === null &&
        existing.status === "PUBLISHED" &&
        existing.title === post.title &&
        existing.excerpt === post.excerpt &&
        sameDocument(existing.body, body) &&
        cover !== null &&
        existing.coverId === cover;
      if (same) return "done";
      console.log(`  SKIPPED   article ${post.slug}: the address is taken by a record that differs from this article; left alone`);
      return "conflict";
    }
    const broken = await internalLinkProblems(tx, linksOf(post.body), NOTHING_PLANNED);
    if (broken.length > 0) {
      console.log(`  SKIPPED   article ${post.slug}: it links to ${broken.join(", ")}, which is not live`);
      return "missing";
    }
    const text = plainParagraphs(post.body).join("\n");
    console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} article /news/${post.slug}`);
    console.log(`      title:   ${post.title}`);
    console.log(`      excerpt: ${post.excerpt}`);
    console.log(`      cover:   ${coverLabel(post.cover)}${cover === null ? " (imported by step 18 first)" : ""}`);
    console.log(`      body (${wordCount(text)} words):`);
    for (const line of described(post.body)) console.log(`        ¶ ${line}`);
    console.log(`      sources: ${post.sources}`);
    if (cover === null) return APPLY ? "waits" : "changed";
    if (!APPLY) return "changed";
    const created = await tx.orm.public.Post.create({
      slug: post.slug,
      title: post.title,
      excerpt: post.excerpt,
      body: body as unknown as JsonValue,
      coverId: cover,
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

async function main(): Promise<void> {
  checkData();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  console.log(`1 new event, 1 event description extended and ${POSTS.length} News articles, from the reports of November and December 2026\n`);

  const tally: Tally = {};
  console.log("1. Events");
  count(tally, await createBankura());
  count(tally, await extendFourth());

  console.log("\n2. News");
  const base = Date.now();
  for (const [index, post] of POSTS.entries()) count(tally, await publishPost(post, new Date(base + index * 1000)));

  const audited = await db.orm.public.AuditLog.where({ userAgent: USER_AGENT }).aggregate((rows) => ({ n: rows.count() }));
  console.log(`\naudit entries written by this script so far: ${audited.n}`);
  console.log(`records: ${JSON.stringify(tally)}`);
  if (APPLY && (tally.changed ?? 0) > 0) {
    const result = await reindexAll();
    console.log(`search index rebuilt: ${result.indexed} documents ${JSON.stringify(result.byType)}`);
  }
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0 || (APPLY && (tally.waits ?? 0) > 0)) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
