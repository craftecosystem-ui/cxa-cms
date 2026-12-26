import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { isDeepStrictEqual } from "node:util";
import { reindexAll } from "../lib/search/index";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import {
  DECEMBER,
  NOVEMBER,
  briefDocument,
  count,
  coverAsset,
  coverLabel,
  described,
  internalLinkProblems,
  link,
  linksOf,
  paragraphProblems,
  plainText,
  sameDocument,
  sentenceProblems,
  show,
  snapshot,
  textProblems,
  wordCount,
  plainParagraphs,
  written,
  type CoverRef,
  type Outcome,
  type Paragraphs,
  type Tally
} from "./report-content-2026-12";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-report-projects.ts (operator script)";

const DOCUMENTATION = "craft-process-and-traditional-knowledge-documentation";
const SCIENCE = "science-and-technology-behind-craft";
const AREAS = [DOCUMENTATION, SCIENCE] as const;
type Area = (typeof AREAS)[number];

interface Member {
  person: string;
  role: string;
}

interface ProjectPlan {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  body: Paragraphs;
  area: Area;
  status: "PUBLISHED" | "DRAFT";
  state: "ACTIVE" | "COMPLETED";
  sortOrder: number;
  cover: CoverRef;
  members: readonly Member[];
  sources: string;
}

const MUSEUM_ROLE = "Design and build";

const PROJECTS: readonly ProjectPlan[] = [
  {
    slug: "craft-repository",
    title: "Craft repository",
    tagline: "Everything the Centre gathers on a craft, in one place to search and check.",
    summary:
      "The craft repository gathers what the Centre learns about India's crafts into one knowledge base of 658 items, from 420 craft profiles to 65 artisan transcripts. The DCH Research Workbench makes it searchable with questions and answers, and the Craft Corpus Desk shows where the record of each craft is thin.",
    body: [
      [
        "Knowledge about a craft arrives from many places: workshop recordings, the Field and Design Repository apps, designer reports, partners' material and research on the web. The craft repository takes it all in, removes duplicates and files each item under the DCH classification of 9 categories, 36 sub-categories and 455 crafts."
      ],
      [
        "The DCH Research Workbench is its working engine: artisan transcripts, designer reports, expert interactions and web research, searchable with questions and answers, with research on demand at light, moderate or thorough depth. The Craft Corpus Desk indexes 420 crafts, flags the gaps in each, and holds culture, process and story files for 13 traditions. Scholars review entries in queues, and every statement carries an evidence label, from documented to inferred. The repository is active."
      ]
    ],
    area: DOCUMENTATION,
    status: "PUBLISHED",
    state: "ACTIVE",
    sortOrder: 17,
    cover: { library: "w1-25.jpg" },
    members: [{ person: "ankit-kumar", role: "Craft repository" }],
    sources: `${NOVEMBER}: the knowledge pipeline figure (658 items, 420 craft profiles, 65 artisan transcripts; DCH classification; scholar review queues; evidence labels; research on demand) and the annex entries for the DCH Research Workbench and the Craft Corpus Desk; ${DECEMBER}, credits: “Craft repository | Ankit and team”`
  },
  {
    slug: "centre-website",
    title: "The Centre's website",
    tagline: "Where the Centre's research, people and archive meet the public.",
    summary:
      "The official website of the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, at aicraft.iitkgp.ac.in, sets out the Centre's research areas and projects, the people behind them, and an archive of crafts, photographs, publications, news and events.",
    body: [
      [
        "The website is the public account of what the Centre records and why. Each of the three research areas has its page, with its projects and its team. The Craft Explorer maps the crafts the Centre has documented, the Gallery holds the photographs and films of its workshops, and the Newsroom, the events calendar and the publications follow its work as it happens."
      ],
      [
        "The site is built and run by the Centre's own team. Its pages are written and edited in a studio within the site, where every change is recorded, and a newsletter carries its news to readers who sign up. The website is live at ",
        link("aicraft.iitkgp.ac.in", "https://aicraft.iitkgp.ac.in/"),
        "."
      ]
    ],
    area: DOCUMENTATION,
    status: "PUBLISHED",
    state: "ACTIVE",
    sortOrder: 18,
    cover: { picture: "capture-centre-website.jpg" },
    members: [{ person: "ankit-kumar", role: "Centre website" }],
    sources: `${NOVEMBER}, annex: “CoE website: The official website of the CoE at IIT Kharagpur”; credits in both reports: “CoE website | Ankit and team”; the site itself`
  },
  {
    slug: "immersive-episteme",
    title: "Immersive Episteme",
    tagline: "Two ways to learn one craft process, and a study of what each teaches.",
    summary:
      "Immersive Episteme is a research platform from IIT Kharagpur that compares two ways of learning how an Indian hand-block-printed textile is made: a visual course, or a walk through its working yards in 3D. Both are drawn from the same stage template, with the same cited captions, tools, materials and cloth, under the same time limit, so the study can measure what each way teaches.",
    body: [
      [
        "Knowing how a cloth is printed means knowing the yard, the tools and the order of the work as well as the steps. Immersive Episteme asks whether walking through that space teaches more than reading about it. Each participant learns one tradition through one of two doors, a visual course or a walk through the yards in 3D. Six traditions have been curated for it, three of them in the study."
      ],
      [
        "Behind both doors sit one knowledge model, one study engine and one research console. Curators accept content only on its recorded evidence, a door opens only when every stage it teaches is verified, and consent, tests and a delayed test run in the same engine. Staff sign in, and participants join through study links. The platform is active, as part of the Centre's ",
        link("digital learning platform", "/projects/digital-learning-platform"),
        "."
      ]
    ],
    area: SCIENCE,
    status: "PUBLISHED",
    state: "ACTIVE",
    sortOrder: 19,
    cover: { library: "w2-02.jpg" },
    members: [
      { person: "saurav-kumar", role: "Immersive Episteme" },
      { person: "ankit-kumar", role: "Immersive Episteme" }
    ],
    sources: `The README of craftecosystem-ui/immersive-episteme (two doors from one stage template, six curated traditions, three in the study, one tradition per participant; evidence, verification, consent and a delayed test); ${NOVEMBER}, annex: “A research platform for studying how people learn craft knowledge. Staff sign in; participants join through study links”; credits in both reports: “Immersive Episteme | Saurav, Ankit and team”`
  },
  {
    slug: "design-co-creation-tools",
    title: "Design co-creation tools",
    tagline: "Tools for composing new work in the visual grammar of a tradition.",
    summary:
      "Browser tools let artisans, designers and learners compose new work within the rules of a tradition. The Odishan Patta Chitra Composer builds an Odisha Pattachitra from a motif library, border sets and layers, the Pottery Shape Maker draws vessel forms for about 17 Indian pottery traditions, and the Patta border generator builds Pattachitra borders from the tradition's visual grammar.",
    body: [
      [
        "A tradition's visual language has rules: which motifs belong together, how a border turns a corner, which proportions make a vessel recognisably of its place. These tools let a person work inside those rules, so that new work still belongs to its tradition."
      ],
      [
        "The ",
        link("Odishan Patta Chitra Composer", "https://odishan-patta-chitra-composer-v53.vercel.app/"),
        ", now at version 5.3, composes an Odisha Pattachitra from a motif library, border sets and layers, and exports it as PNG, SVG or PDF. The ",
        link("Pottery Shape Maker", "https://pottery-shape-maker-v32.vercel.app/"),
        ", at version 3.2, draws vessel forms for about 17 Indian pottery traditions, each with its region, technique and sources. The Patta border generator, the Craft Design Grammar Engine, builds Pattachitra borders from the rules of the tradition's visual grammar, and the team has also built an Odishan sculpture maker. The composer and the shape maker are open to all, and the project is active."
      ]
    ],
    area: SCIENCE,
    status: "PUBLISHED",
    state: "ACTIVE",
    sortOrder: 20,
    cover: { picture: "capture-patta-chitra-composer.jpg" },
    members: [],
    sources: `${NOVEMBER}: the design aids in the AI-LLM figure (Patta border generator, Odishan Patta Chitra Composer V5.3, Pottery Shape Maker v3.2) and their annex entries, marked Public for the composer and the shape maker; credits in both reports: “CoE team” for the Patta border generator, the composer, the Odishan sculpture maker and the Pottery Shape Maker`
  },
  {
    slug: "the-carved-mountain",
    title: "The Carved Mountain",
    tagline: "A virtual museum of stone, in a palace cut from one mountain.",
    summary:
      "The Carved Mountain is a museum of stone to walk through in the browser: a palace cut out of one mountain, with a tower in its court, a hall of sixty-four pillars, a white marble gallery and a stepwell under a waterfall. It shows 186 scanned works from India and the world, each to be opened and turned in the light of its own room.",
    body: [
      [
        "Nothing in the museum was built; everything was cut. Visitors come in through a winding canyon to a gallery bent round the court, a star 84 metres from point to point with walls 36 metres high. The tower in its middle was never raised: it is what was left when the court was cut away. Every hall opens on that gallery, and there is no dead end."
      ],
      [
        "Visitors can watch six ways of working stone, play five games, swim, and see the night under a large moon or a monsoon storm. In the Bazaar they can enquire about a piece or commission one. The museum speaks English and the twenty-two languages of the Eighth Schedule, and is open at ",
        link("carved-mountain.vercel.app", "https://carved-mountain.vercel.app/"),
        "."
      ]
    ],
    area: DOCUMENTATION,
    status: "DRAFT",
    state: "ACTIVE",
    sortOrder: 21,
    cover: { picture: "repo-carved-mountain-court.jpg" },
    members: [{ person: "ankit-kumar", role: MUSEUM_ROLE }],
    sources: "The README of craftecosystem-ui/virtual-walkthrough-stone (the palace, 186 scanned works, six ways of working stone, five games, swimming, the moon and the storm, the Bazaar, English and the twenty-two languages, the court of 84 m with walls of 36 m, the Cleft and the Ambulatory); its only contributor is ankits1802"
  },
  {
    slug: "the-great-bell",
    title: "The Great Bell",
    tagline: "A virtual museum of metal: one bell as tall as a tower, hung above the clouds.",
    summary:
      "The Great Bell is a virtual museum of metal: one bell as tall as a tower, hung above the clouds, with a hall for each metal under its lip and a ring for each use of metal inside its wall. Eight bells, for copper, bronze, brass, Dhokra, iron, Bidri, silver and gold, say what metal is; seven rings above them say what it is for.",
    body: [
      [
        "A post of lamps joins the bells and the rings. It begins in the fire where metal is melted and ends under the feet of the Dancer, a bronze Nataraja in the crown hall 65 metres up, and a gong as wide as the shaft rises along the post and stops at every ring."
      ],
      [
        "In the Gold Bell no work stands on a post: each group hangs from a collar of twisted gold wire, so the furniture is itself goldsmith's work, and in the Brass Bell armillary spheres carry the works. The collection holds 245 works from 66 named holders, among them the Cleveland Museum of Art, the Minneapolis Institute of Art and the Hunt Museum, Limerick, all openly licensed. Its rooms are lit and checked one by one, the Gold and Brass Bells first."
      ]
    ],
    area: DOCUMENTATION,
    status: "DRAFT",
    state: "ACTIVE",
    sortOrder: 22,
    cover: { picture: "repo-great-bell-section.jpg" },
    members: [{ person: "ankit-kumar", role: MUSEUM_ROLE }],
    sources: "The README of craftecosystem-ui/virtual-walkthrough-metal (the bell above the clouds, eight bells and seven rings, the post of lamps, the gong, the Dancer 65 m up, the Gold and Brass Bells, 245 works from 66 named holders, 160 under CC0 1.0 and 85 under CC BY 4.0); its only contributor is ankits1802"
  },
  {
    slug: "sutradhar",
    title: "Sutradhar",
    tagline: "One curators' office for every virtual museum of the family.",
    summary:
      "Sutradhar is one content system for the Centre's virtual museums of stone, clay, hand block printing and metal. Curators change works, words, rooms, light, sound and languages in one place, by hand or with an agent of their own, and every change is a draft until a person publishes it.",
    body: [
      [
        "Sutradhar knows each museum by two files made from that museum's own repository: a manifest, which says what the museum is, its kinds of works, fields, rooms and stands, and a gate, which holds the museum's own checks. A new museum needs only these files, with no new screens."
      ],
      [
        "Every change is checked by the museum's gate before it reaches visitors. An agent works through the same interface as the screens, with the rights of the person who connected it, and the acts that decide what visitors see are always left to people. The museums' words are kept in English and the 22 scheduled languages of India. The Carved Mountain, the clay pavilion and the hand block printing museum are published through it."
      ]
    ],
    area: DOCUMENTATION,
    status: "DRAFT",
    state: "ACTIVE",
    sortOrder: 23,
    cover: { picture: "repo-sutradhar-museums.jpg" },
    members: [{ person: "ankit-kumar", role: MUSEUM_ROLE }],
    sources: "The README of craftecosystem-ui/sutradhar (one CMS for every virtual museum of the family; manifest, gate and ledger; agents with the rights of the person who connected them; English and the 22 scheduled languages; stone, clay and hand block open); its footer gives it as “DC Handicrafts, IIT Kharagpur”, as the museums' footers do; its only contributor is ankits1802; its address asks for a sign-in, so the record links none"
  }
];

interface TextUpdate {
  slug: string;
  field: "summary";
  what: string;
  sources: string;
  from: string;
  to: string;
}

interface BodyUpdate {
  slug: string;
  field: "body";
  what: string;
  sources: string;
  from: Paragraphs;
  to: Paragraphs;
}

type Update = TextUpdate | BodyUpdate;

const UPDATES: readonly Update[] = [
  {
    slug: "craft-setu",
    field: "body",
    what: "the Karigar AI sign-in in eight languages and the Artisan Portfolio Generator",
    sources: `${NOVEMBER}: “Karigar AI login in 8 languages; portfolio …” and the credit “Karigar AI artisan login and Artisan Portfolio Generator | CoE team”`,
    from: [
      [
        "Craft Setu is the Unified Portal of the Centre's work for the Office of the Development Commissioner (Handicrafts): one place where documented craft knowledge meets the artisans, designers, agencies and buyers it serves. Each workshop craft has a page with its process step by step, the tools in use and those recommended, its history and photographs, in eight languages."
      ],
      [
        "An artisan's portfolio page is filled by voice and photograph in the artisan's own language, and a buyer reaches the artisan directly on WhatsApp. The portal also carries the Centre's three ",
        link("virtual walkthroughs", "/projects/virtual-galleries"),
        ". Its Android app is next to be tested on ordinary phones and shared with artisans, and the Bareilly cane and bamboo and the Uttarakhand Ringal toolkits are to be added. Craft Setu is open at ",
        link("ai-craftkgp.in", "https://ai-craftkgp.in/"),
        "."
      ]
    ],
    to: [
      [
        "Craft Setu is the Unified Portal of the Centre's work for the Office of the Development Commissioner (Handicrafts): one place where documented craft knowledge meets the artisans, designers, agencies and buyers it serves. Each workshop craft has a page with its process step by step, the tools in use and those recommended, its history and photographs, in eight languages."
      ],
      [
        "Artisans sign in to Karigar AI in any of eight languages, and the Artisan Portfolio Generator fills a portfolio page by voice and photograph in the artisan's own language; a buyer then reaches the artisan directly on WhatsApp. The portal also carries the Centre's three ",
        link("virtual walkthroughs", "/projects/virtual-galleries"),
        ". Its Android app is next to be tested on ordinary phones and shared with artisans, and the Bareilly cane and bamboo and the Uttarakhand Ringal toolkits are to be added. Craft Setu is open at ",
        link("ai-craftkgp.in", "https://ai-craftkgp.in/"),
        "."
      ]
    ]
  },
  {
    slug: "virtual-galleries",
    field: "summary",
    what: "the Indian heritage virtual gallery",
    sources: `${NOVEMBER}, annex: “Indian heritage virtual gallery: A virtual gallery of Indian heritage crafts”, marked Public; credits: “Kallakurichi walkthrough and Indian heritage virtual gallery | CoE team”`,
    from:
      "Craft Setu carries three virtual walkthroughs: the Hand Block Printing gallery, the Clay Traditions pavilion and the 3D Heritage Gallery with its Sculpture Court. The Centre has also built a Kallakurichi walkthrough and the Indian Handicrafts Gallery, a market game with a sales dashboard.",
    to: "Craft Setu carries three virtual walkthroughs: the Hand Block Printing gallery, the Clay Traditions pavilion and the 3D Heritage Gallery with its Sculpture Court. The Centre has also built a Kallakurichi wood carving walkthrough, an Indian heritage virtual gallery and the Indian Handicrafts Gallery, a market game with a sales dashboard."
  },
  {
    slug: "virtual-galleries",
    field: "body",
    what: "links to the Kallakurichi walkthrough and the Indian heritage virtual gallery",
    sources: `${NOVEMBER}, annex: “From a block of wood to a murti: the Kallakurichi carving process, with tools, woods, a map and a quiz” and “A virtual gallery of Indian heritage crafts”, both marked Public`,
    from: [
      [
        "Each gallery is a 3D space that opens in an ordinary browser, with nothing to install, so a craft and its objects can be visited from anywhere. The ",
        link("Hand Block Printing gallery", "https://hand-block-museum.vercel.app/"),
        " hangs printed textiles with their makers and captions beside open-access textiles from museum collections, and lets a visitor print their own cloth. The ",
        link("Clay Traditions pavilion", "https://clay-traditions.vercel.app/"),
        " gives Bankura terracotta, the votive plaques of Molela and Longpi black pottery a gallery each, under a terracotta dome 32 metres across. The ",
        link("3D Heritage Gallery", "https://virtual-studio-gules.vercel.app/"),
        " sets fifteen temple sculptures in a courtyard, to turn and inspect with an audio guide."
      ],
      [
        link("The Carved Mountain", "https://carved-mountain.vercel.app/"),
        ", a museum of stone in a palace cut from one mountain, has since opened as well. The galleries are active: works and captions are added as each tradition's pieces are confirmed."
      ]
    ],
    to: [
      [
        "Each gallery is a 3D space that opens in an ordinary browser, with nothing to install, so a craft and its objects can be visited from anywhere. The ",
        link("Hand Block Printing gallery", "https://hand-block-museum.vercel.app/"),
        " hangs printed textiles with their makers and captions beside open-access textiles from museum collections, and lets a visitor print their own cloth. The ",
        link("Clay Traditions pavilion", "https://clay-traditions.vercel.app/"),
        " gives Bankura terracotta, the votive plaques of Molela and Longpi black pottery a gallery each, under a terracotta dome 32 metres across. The ",
        link("3D Heritage Gallery", "https://virtual-studio-gules.vercel.app/"),
        " sets fifteen temple sculptures in a courtyard, to turn and inspect with an audio guide."
      ],
      [
        "The ",
        link("Kallakurichi walkthrough", "https://kallakurichi-walkthrough.vercel.app/"),
        " follows a block of wood to a murti, and the ",
        link("Indian heritage virtual gallery", "https://indian-heritage-virtual-gallery.vercel.app/museum"),
        " brings India's heritage crafts together. ",
        link("The Carved Mountain", "https://carved-mountain.vercel.app/"),
        ", a museum of stone in a palace cut from one mountain, has since opened as well. The galleries are active: works and captions are added as each tradition's pieces are confirmed."
      ]
    ]
  },
  {
    slug: "digital-learning-platform",
    field: "body",
    what: "the tutorials, the model course and the Udayagiri spoon story, Immersive Episteme as its own project, and the tribal youth project",
    sources: `${NOVEMBER}, annex: Learning Indian Art Traditions (“A tutorial on 7 painting and 4 puppet traditions: learn to look, trace and compose, with slides, trace sheets and a shadow-puppet kit”), One Tale, Many Paths (“A course page that follows one story through painting, scroll, shadow puppetry and oral telling. The model for our tutorials”) and the Udayagiri spoon story (“A children's story about the Udayagiri wooden spoon craft”), all marked Public; ${DECEMBER}, section 7: “Tribal youth project: Led by Prof. Sudip Misra: training directly, over the internet in low-bandwidth settings”, not a DCH project`,
    from: [
      [
        "The platform turns what the Centre records into ways to learn a craft. Immersive Episteme, one of its first parts, is a research study of two ways of learning how a hand-block-printed textile is made: a visual course, or a walk through the working yards in 3D. Both are drawn from the same cited content, with the same tools, materials and cloth, under the same time limit, so the study can tell what each way teaches."
      ],
      [link("Kala Vigyan", "/projects/kala-vigyan"), " has added a lesson pack on Udayagiri wooden cutlery, and the grounded tutor is the next part to be built. The project is active."]
    ],
    to: [
      [
        "The platform turns what the Centre records into ways to learn a craft. ",
        link("Learning Indian Art Traditions", "https://learning-indian-art-traditions.vercel.app/"),
        ", a tutorial on seven painting and four puppet traditions, teaches how to look, trace and compose, with slides, trace sheets and a shadow-puppet kit. ",
        link("One Tale, Many Paths", "https://ik526-one-tale-many-paths.vercel.app/"),
        ", the model for the Centre's tutorials, follows one story through painting, scroll, shadow puppetry and oral telling, and the ",
        link("Udayagiri spoon story", "https://udayagiri-spoon-storymdxxam.vercel.app/"),
        " tells children the story of Udayagiri's wooden spoons."
      ],
      [
        link("Immersive Episteme", "/projects/immersive-episteme"),
        " studies what a visual course and a walk in 3D each teach, and ",
        link("Kala Vigyan", "/projects/kala-vigyan"),
        " has added a lesson pack on Udayagiri wooden cutlery. Outside the DCH framework, a tribal youth project led by Prof. Sudip Misra takes training directly to learners over the internet in low-bandwidth settings. The grounded tutor is the next part to be built. The project is active."
      ]
    ]
  },
  {
    slug: "market-and-trend-signals",
    field: "summary",
    what: "the two linked projects outside the DCH framework, Matir and the tribal youth project",
    sources: `${DECEMBER}, section 7: “Matir: the market from the field. The IoE ‘Ecologies of Craft’ project surveys the market in the field through December and January” and “Tribal youth project: Led by Prof. Sudip Misra: training directly, over the internet in low-bandwidth settings”, both not DCH projects`,
    from:
      "The market is now explored from all three verticals together, through talks by Prof. Priyadarshi Patnaik at the Department of Computer Science and Engineering and at the Rajendra Mishra School of Engineering Entrepreneurship. The signals so far come from 25 DCH design-workshop reports and from the 3D gallery-cum-marketplace with its trend dashboard; designer and partner data from DCH come next.",
    to: "The market is now explored from all three verticals together, through talks by Prof. Priyadarshi Patnaik at the Department of Computer Science and Engineering and at the Rajendra Mishra School of Engineering Entrepreneurship. The signals so far come from 25 DCH design-workshop reports and from the 3D gallery-cum-marketplace with its trend dashboard; designer and partner data from DCH come next. Two linked projects outside the DCH framework take the work into the field: Matir, the IoE project Ecologies of Craft, surveys the market through December and January, and a tribal youth project led by Prof. Sudip Misra trains directly over the internet."
  },
  {
    slug: "artform-classifier-and-image-validator",
    field: "summary",
    what: "the image validator's due date",
    sources: `${DECEMBER}: “the image validator is due on 1 January”`,
    from: "The artform classifier recognises art forms in images and has a demo video; a second classifier has been added. The image validator is in progress.",
    to: "The artform classifier recognises art forms in images and has a demo video; a second classifier has been added. The image validator is due on 1 January 2027."
  },
  {
    slug: "kala-vigyan",
    field: "summary",
    what: "the December grading of GI filings and the security and privacy review",
    sources: `${DECEMBER}, section 6: “Sources held once with one grade; GI registry filings graded as top sources (13 December)” and “Security and privacy review: session limits; photo metadata stripped; phone numbers, e-mails and ID numbers removed from shared text (19-20 December)”`,
    from:
      "Kala Vigyan sets out the science behind craft for the workshop traditions. Every craft page is built to the Kutch Ajrakh standard: open-licence pictures found and credited, maps from the craft's own places, interactive figures from cited facts, and PDF and Word downloads. Every figure, unit and date in an answer must match a quoted source, or the sentence is held back; expert validation comes next.",
    to: "Kala Vigyan sets out the science behind craft for the workshop traditions. Every craft page is built to the Kutch Ajrakh standard: open-licence pictures found and credited, maps from the craft's own places, interactive figures from cited facts, and PDF and Word downloads. Every figure, unit and date in an answer must match a quoted source, or the sentence is held back; expert validation comes next. In December GI registry filings were graded among its top sources, and a security and privacy review stripped photo metadata and removed phone numbers, e-mail addresses and ID numbers from shared text."
  }
];

const PUBLISHED_NEW = new Set<string>();

function checkData(): void {
  const problems: string[] = [];
  const slugs = new Set<string>();
  for (const plan of PROJECTS) {
    if (slugs.has(plan.slug)) problems.push(`${plan.slug}: listed twice`);
    slugs.add(plan.slug);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(plan.slug)) problems.push(`${plan.slug}: not a plain address`);
    problems.push(...textProblems(`${plan.slug} title`, plan.title));
    problems.push(...sentenceProblems(`${plan.slug} tagline`, plan.tagline));
    if (/[.!?]\s/.test(plan.tagline)) problems.push(`${plan.slug} tagline: more than one sentence`);
    problems.push(...sentenceProblems(`${plan.slug} summary`, plan.summary));
    problems.push(...paragraphProblems(`${plan.slug} body`, plan.body, 90, 160));
    for (const member of plan.members) {
      const words = wordCount(member.role);
      if (words < 2 || words > 6) problems.push(`${plan.slug}: the role ${show(member.role)} is not 2 to 6 words`);
      if (/[.]$/.test(member.role) || member.role[0] !== member.role[0]?.toUpperCase()) problems.push(`${plan.slug}: the role ${show(member.role)} is not in sentence case without a full stop`);
      if (/^(member|lead|pi|intern|head|staff)$/i.test(member.role)) problems.push(`${plan.slug}: the role ${show(member.role)} is a rank`);
    }
    if (plan.status === "PUBLISHED") {
      for (const href of linksOf(plan.body)) {
        const target = PROJECTS.find((other) => href === `/projects/${other.slug}`);
        if (target && target.status !== "PUBLISHED") problems.push(`${plan.slug}: links to the draft ${target.slug}`);
      }
    }
  }
  for (const update of UPDATES) {
    if (update.field === "summary") {
      problems.push(...sentenceProblems(`${update.slug} summary`, update.to));
      if (update.from === update.to) problems.push(`${update.slug} summary: from and to are the same`);
    } else {
      problems.push(...paragraphProblems(`${update.slug} body`, update.to, 90, 160));
      for (const href of linksOf(update.to)) {
        const target = PROJECTS.find((other) => href === `/projects/${other.slug}`);
        if (target && target.status !== "PUBLISHED") problems.push(`${update.slug}: links to the draft ${target.slug}`);
      }
    }
  }
  if (problems.length > 0) throw new Error(`The project data has problems:\n${problems.join("\n")}`);
}

interface PersonRow {
  id: string;
  slug: string;
  name: string;
  status: string;
  isVisible: boolean;
  photoId: string | null;
  deletedAt: Date | null;
}

function unlinkable(person: PersonRow): string | null {
  if (person.deletedAt !== null) return "deleted";
  if (person.status !== "PUBLISHED") return `not published (${person.status})`;
  if (!person.isVisible) return "hidden from the site";
  if (person.photoId === null) return "no photograph";
  return null;
}

async function loadPeople(): Promise<Map<string, PersonRow> | null> {
  const wanted = [...new Set(PROJECTS.flatMap((plan) => plan.members.map((member) => member.person)))];
  const rows = await db.orm.public.Person.where((person) => person.slug.in(wanted))
    .select("id", "slug", "name", "status", "isVisible", "photoId", "deletedAt")
    .all();
  const people = new Map(rows.map((row) => [row.slug, row as PersonRow]));
  const problems: string[] = [];
  for (const slug of wanted) {
    const person = people.get(slug);
    if (!person) problems.push(`${slug}: no such person`);
    else {
      const reason = unlinkable(person);
      if (reason) problems.push(`${slug}: ${reason}`);
    }
  }
  if (problems.length > 0) {
    for (const problem of problems) console.log(`  MISSING   person ${problem}`);
    return null;
  }
  return people;
}

async function areaIds(): Promise<Map<Area, string> | null> {
  const rows = await db.orm.public.ResearchArea.where((area) => area.slug.in([...AREAS])).select("id", "slug", "deletedAt").all();
  const found = new Map<Area, string>();
  for (const row of rows) if (row.deletedAt === null) found.set(row.slug as Area, row.id);
  for (const area of AREAS) if (!found.has(area)) console.log(`  MISSING   research area ${area}`);
  return found.size === AREAS.length ? found : null;
}

async function createProject(plan: ProjectPlan, areaId: string, people: ReadonlyMap<string, PersonRow>): Promise<Outcome> {
  const body = briefDocument(plan.body);
  const members = plan.members.map((member, position) => ({ personId: people.get(member.person)!.id, role: member.role, position }));
  return db.transaction(async (tx) => {
    const cover = await coverAsset(tx, plan.cover);
    const existing = await tx.orm.public.Project.where({ slug: plan.slug })
      .include("members", (rows) => rows.orderBy((row) => row.position.asc()).select("personId", "role", "position"))
      .first();
    if (existing) {
      const differs: string[] = [];
      if (existing.deletedAt !== null) differs.push("it is deleted");
      if (existing.status !== plan.status) differs.push(`status ${existing.status}`);
      if (existing.title !== plan.title) differs.push(`title ${show(existing.title)}`);
      if (existing.tagline !== plan.tagline) differs.push(`tagline ${show(existing.tagline)}`);
      if (existing.summary !== plan.summary) differs.push(`summary ${show(existing.summary)}`);
      if (!sameDocument(existing.body, body)) differs.push("its description");
      if (existing.state !== plan.state) differs.push(`state ${existing.state}`);
      if (existing.researchAreaId !== areaId) differs.push(`research area ${show(existing.researchAreaId)}`);
      if (cover === null || existing.coverId !== cover) differs.push(`cover ${show(existing.coverId)}`);
      const stored = existing.members.map((row) => ({ personId: row.personId, role: row.role, position: row.position }));
      if (!isDeepStrictEqual(stored, members)) differs.push("its team");
      if (differs.length === 0) return "done";
      console.log(`  SKIPPED   project ${plan.slug}: the address is taken by a record that differs (${differs.join("; ")}); left alone`);
      return "conflict";
    }

    const broken = await internalLinkProblems(tx, linksOf(plan.body), PUBLISHED_NEW);
    if (broken.length > 0) {
      console.log(`  SKIPPED   project ${plan.slug}: it would link to ${broken.join(", ")}, which is not live`);
      return "missing";
    }

    const verb = plan.status === "PUBLISHED" ? (APPLY ? "PUBLISHED" : "WOULD PUBLISH") : APPLY ? "DRAFTED" : "WOULD DRAFT";
    console.log(`  ${verb} project /projects/${plan.slug} (${plan.status}, ${plan.state}, sort ${plan.sortOrder})`);
    console.log(`      title:   ${plan.title}`);
    console.log(`      tagline: ${plan.tagline}`);
    console.log(`      summary: ${plan.summary}`);
    console.log(`      body (${wordCount(plainParagraphs(plan.body).join(" "))} words):`);
    for (const line of described(plan.body)) console.log(`        ¶ ${line}`);
    console.log(`      area:    ${plan.area}`);
    console.log(`      cover:   ${coverLabel(plan.cover)}${cover === null ? " (imported by step 18 first)" : ""}`);
    if (plan.members.length === 0) console.log("      team:    (none named: the reports credit the Centre's team without names)");
    for (const member of plan.members) console.log(`      team:    ${people.get(member.person)!.name} — ${member.role}`);
    console.log(`      sources: ${plan.sources}`);
    if (cover === null) return APPLY ? "waits" : "changed";
    if (!APPLY) return "changed";

    const created = await tx.orm.public.Project.create({
      slug: plan.slug,
      title: plan.title,
      tagline: plan.tagline,
      summary: plan.summary,
      body: body as unknown as JsonValue,
      state: plan.state,
      researchAreaId: areaId,
      coverId: cover,
      status: plan.status,
      publishedAt: plan.status === "PUBLISHED" ? new Date() : null,
      sortOrder: plan.sortOrder
    });
    if (members.length > 0) {
      await tx.orm.public.ProjectMember.createAndCount(members.map((member) => ({ projectId: created.id, ...member })));
    }
    await tx.orm.public.AuditLog.create({
      action: plan.status === "PUBLISHED" ? "PUBLISH" : "CREATE",
      entityType: "Project",
      entityId: created.id,
      entityLabel: created.title,
      after: snapshot({ ...created, members }),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

function unavailable(row: { deletedAt: unknown; status: string } | null | undefined): string | null {
  if (!row) return "no project has this address";
  if (row.deletedAt !== null) return "in the recycle bin; left there";
  if (row.status !== "PUBLISHED") return `not published (${row.status}); left alone`;
  return null;
}

async function applyUpdate(update: Update): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.Project.where({ slug: update.slug }).first();
    const reason = unavailable(row);
    if (reason !== null || !row) {
      console.log(`  MISSING   project ${update.slug}: ${reason}`);
      return "missing";
    }
    const label = `project /projects/${update.slug} "${row.title}": its ${update.field === "body" ? "description" : "summary"}, ${update.what}`;
    if (update.field === "summary") {
      if (row.summary === update.to) return "done";
      if (row.summary !== update.from) {
        console.log(`  SKIPPED   ${label}: it reads ${show(row.summary)}, written since; left alone`);
        return "conflict";
      }
      console.log(`  ${APPLY ? "UPDATED     " : "WOULD UPDATE"} ${label}`);
      console.log(`      from: ${update.from}`);
      console.log(`      to:   ${update.to}`);
    } else {
      const to = briefDocument(update.to);
      if (sameDocument(row.body, to)) return "done";
      if (!sameDocument(row.body, briefDocument(update.from))) {
        console.log(`  SKIPPED   ${label}: it reads "${plainText(row.body).slice(0, 160)}…", written since; left alone`);
        return "conflict";
      }
      const broken = await internalLinkProblems(tx, linksOf(update.to), PUBLISHED_NEW);
      if (broken.length > 0) {
        console.log(`  SKIPPED   ${label}: it would link to ${broken.join(", ")}, which is not live`);
        return "missing";
      }
      console.log(`  ${APPLY ? "UPDATED     " : "WOULD UPDATE"} ${label} (${wordCount(plainParagraphs(update.to).join(" "))} words)`);
      for (const line of described(update.from)) console.log(`      from ¶ ${line}`);
      for (const line of described(update.to)) console.log(`      to   ¶ ${line}`);
    }
    console.log(`      sources: ${update.sources}`);
    if (!APPLY) return "changed";

    const after = written(
      `Project ${row.id}`,
      await tx.orm.public.Project.where({ id: row.id }).updateFirst(
        update.field === "summary" ? { summary: update.to } : { body: briefDocument(update.to) as unknown as JsonValue }
      )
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
  const published = PROJECTS.filter((plan) => plan.status === "PUBLISHED").length;
  console.log(
    `${published} new published projects, ${PROJECTS.length - published} museum projects kept as drafts, and ${UPDATES.length} changes to published projects, from the reports of November and December 2026\n`
  );

  const tally: Tally = {};
  const people = await loadPeople();
  const areas = await areaIds();
  if (!people || !areas) {
    console.log("\nNothing was written: a person or a research area the projects need is not in the database.");
    count(tally, "missing");
  } else {
    console.log("1. New projects");
    for (const plan of PROJECTS) {
      const outcome = await createProject(plan, areas.get(plan.area)!, people);
      if (plan.status === "PUBLISHED" && (outcome === "changed" || outcome === "done")) PUBLISHED_NEW.add(`projects/${plan.slug}`);
      count(tally, outcome);
    }
    console.log("\n2. Published projects");
    for (const update of UPDATES) count(tally, await applyUpdate(update));
  }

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
