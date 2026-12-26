import { CENTRE, DCH, DECEMBER, NOVEMBER, OWN, PICTURES as REPORT_PICTURES, link, type Paragraphs, type Picture } from "./report-content-2026-12";

const CAPTURED = "26 December 2026";

export const PICTURES: readonly Picture[] = [
  {
    file: "capture-field-repository-data.jpg",
    tag: "site-picture-2026-12",
    sha256: "0c14cfdf278ff5874316896b0026505f856fc68f160cdca67f081545c507c4ed",
    bytes: 142624,
    alt: "The Field Repository's Data screen: totals for all its workshops, more than 6,610 files in 126 GB with 7,584 transcripts, split into images, videos, audio, documents and text, beside the list of workshops and field visits recorded in it",
    caption: "The Field Repository's Data screen, where each workshop's recordings, photographs and transcripts are browsed and downloaded",
    credit: `Field Repository (Shilpa Sangraha), ${OWN}`,
    source:
      "Screen capture of https://field-repository.vercel.app/data at 1920×1080, made by the Field Repository's release check of 25 December 2026 (craftecosystem-ui/documentation-portal, Actions run 51738460048), cropped to the screen's content and scaled to 1600×1000"
  },
  {
    file: "capture-design-repository-dashboard.jpg",
    tag: "site-picture-2026-12",
    sha256: "e838cf28e185481c20d17c565936ad252e9bdfe14850ae1e6334fd063174bbce",
    bytes: 136882,
    alt: "The Design Repository's dashboard, headed “What would you like to do?”: the ministry desk's screens, from the ministry dashboard and annual plan to sanction orders and reports to approve, above the groups for designers, records, miscellaneous and admin",
    caption: "The Design Repository's dashboard, with the ministry desk's screens in the order a workshop reaches them",
    credit: `Design Repository (Shilpa Sutra), ${OWN}`,
    source:
      "Screen capture of https://designer-repository.vercel.app/dashboard at 1920×1080, made by the Design Repository's release check of 25 December 2026 (craftecosystem-ui/designer-portal, Actions run 51748238479), cropped above its record counts and scaled to 1600×1000"
  },
  {
    file: "capture-kalavigyan-map.jpg",
    tag: "site-picture-2026-12",
    sha256: "0426494148a45f7b93f28052121b395387ff1e428b26c01ab02a7320d55c9547",
    bytes: 150819,
    alt: "KalaVigyan's map of India with a circle on each state sized by the crafts practised there, Uttar Pradesh the largest at 64, beside a bar chart of the crafts practised in each state",
    caption: "KalaVigyan's atlas map: 384 crafts placed in 33 states",
    credit: `KalaVigyan, ${OWN}. Map: external boundaries of India as depicted by Survey of India; Natural Earth; DataMeet; © OpenStreetMap contributors`,
    source: `Screen capture of https://kalavigyan.vercel.app/map at 1600×1000, ${CAPTURED}`
  },
  {
    file: "capture-hand-block-museum.jpg",
    tag: "site-picture-2026-12",
    sha256: "c7bf6394d1947679d03e9a922401c75566de771394c0376691b493d869ae7678",
    bytes: 208600,
    alt: "The opening of Hand Block Printing, a virtual exhibition: a 3D gallery with a block-printed frieze, framed panels and a glass case of carved blocks, behind the title and the buttons Enter the virtual gallery and Take the guided tour",
    caption: "Hand Block Printing, a virtual exhibition of carved wood, natural dye and cloth in the browser",
    credit: `Hand Block Printing — A Virtual Exhibition, ${OWN}`,
    source: `Screen capture of https://hand-block-museum.vercel.app/ at 1600×1000, ${CAPTURED}`
  },
  {
    file: "capture-immersive-episteme-about.jpg",
    tag: "site-picture-2026-12",
    sha256: "4ffade50e9bc82c553c31067e05d88f5ebbbe7759882b69fb06d6c49b39ebf56",
    bytes: 106592,
    alt: "Immersive Episteme's About page: its purpose, to study how people learn the stages of Indian hand-block printing from one cited body of knowledge, its method, and a figure of a study's steps from consent to after learning",
    caption: "Immersive Episteme's About page, with the steps of a study from consent to after learning",
    credit: `Immersive Episteme, ${OWN}`,
    source: `Screen capture of https://immersive-episteme.vercel.app/about at 1600×1000, ${CAPTURED}, cropped to its text and figure`
  },
  {
    file: "capture-pottery-shape-maker.jpg",
    tag: "site-picture-2026-12",
    sha256: "0d2998757a81f7a16fdc5a1f3e9565de655f5d4d49b948a221e22a39babd7537",
    bytes: 64688,
    alt: "The Pottery Shape Maker's start page: 3D studies of a black Longpi pot, a white Jaipur blue pottery bottle and a red Khavda pot, above Create New Pot, Create from Reference and Explore a Tradition",
    caption: "The Pottery Shape Maker, one of the Centre's design co-creation tools",
    credit: `Pottery Shape Maker, ${OWN}`,
    source: `Screen capture of https://pottery-shape-maker-v32.vercel.app/ at 1600×1000, ${CAPTURED}, cropped to its three starting points`
  },
  {
    file: "report-2026-12-p05-bending-belt-at-work.jpg",
    tag: "report-photograph-2026-12",
    sha256: "fbd35a58ceb04bab5a2cf4cdaf0ce6a04e374f2e59dae4cb319dc0b1a84ad2f5",
    bytes: 84338,
    alt: "An artisan in a light blue shirt sits on a patterned rug and bends over a stone slab, striking a chisel with a hammer, with black shoulder straps over his shirt",
    caption: "The Passive Elastic Bending Belt in a bent working posture at the 4th Toolkit Workshop",
    credit: OWN,
    source: `${DECEMBER}, page 5: the right of the three photographs captioned “The Passive Elastic Bending Belt at Workshop 4: worn, in use, and in a bent working posture”`
  }
];

export function anyPicture(file: string): Picture {
  const picture = [...PICTURES, ...REPORT_PICTURES].find((entry) => entry.file === file);
  if (!picture) throw new Error(`No picture named ${file}`);
  return picture;
}

export interface CoverPlan {
  slug: string;
  from: { file: string; sha256: string };
  to: string;
  why: string;
}

export const COVERS: readonly CoverPlan[] = [
  {
    slug: "field-repository",
    from: { file: "w4-10.jpg", sha256: "aa41467ccf535abde8ee43977e1ef415ba969274ca93a11755d940f81bfa1b77" },
    to: "capture-field-repository-data.jpg",
    why: "a stone carving photograph, for the application itself"
  },
  {
    slug: "design-repository",
    from: { file: "w2-04.jpg", sha256: "25ff2db4653ef8a59fe25d5e2569c8da158c4f72b219b841d932476190527580" },
    to: "capture-design-repository-dashboard.jpg",
    why: "a Dabu printing block, for the application itself"
  },
  {
    slug: "kala-vigyan",
    from: { file: "kala-vigyan-kutch-ajrakh.jpg", sha256: "6b056aaa1ce456aff410ea8902eeb9a394688f8bbf193ab8aa1edc6a4011c9ad" },
    to: "capture-kalavigyan-map.jpg",
    why: "a capture filled by one photograph of a cloth, for a screen of KalaVigyan's own atlas"
  },
  {
    slug: "virtual-galleries",
    from: { file: "w4-25.jpg", sha256: "52743d9511aa70d4603e245d95a7837e06fe1f4b14c35105526d414653f9778a" },
    to: "capture-hand-block-museum.jpg",
    why: "stone elephants with drill bits, for the Hand Block Printing gallery"
  },
  {
    slug: "immersive-episteme",
    from: { file: "w2-02.jpg", sha256: "2c89b7f31d77060326f426dfd309de21b7346b19abd8f1e3216645a5e84f1609" },
    to: "capture-immersive-episteme-about.jpg",
    why: "gum and powder over a bag, for the platform's own About page"
  },
  {
    slug: "market-and-trend-signals",
    from: { file: "JEP07681.jpg.jpeg", sha256: "523717a2600b04b787e9d6fff31d527ab0e005ead9e70f37884c21002d244faa" },
    to: "capture-indian-handicrafts-gallery.jpg",
    why: "an uncredited photograph of an artisan and visitors, for the gallery-cum-marketplace the summary names"
  },
  {
    slug: "qalaconnect",
    from: { file: "JEP07324.jpg.jpeg", sha256: "10de4435d21190608719cfc753d4d1d193eb331368ce4520ccd558bfc160d9bc" },
    to: "capture-qalaconnect.jpg",
    why: "an uncredited photograph of a seated group, for QalaConnect itself"
  },
  {
    slug: "craft-setu",
    from: { file: "w4-31.jpg", sha256: "8a0c40a6e4bda29cc7677a1fb1ef78264ef44334002c5ef68fdf64b8c510c4d3" },
    to: "capture-craft-setu-toolkits.jpg",
    why: "an exhibition hall, for Craft Setu's toolkit repository"
  },
  {
    slug: "design-co-creation-tools",
    from: { file: "capture-patta-chitra-composer.jpg", sha256: "ddd8e460ab93d3a37ba6508b52afcd36a5da21f38ac2be9fc3f1aa058f74d1fc" },
    to: "capture-pottery-shape-maker.jpg",
    why: "an uncoloured line drawing in a crowded editor, for the Pottery Shape Maker's three 3D pots"
  },
  {
    slug: "low-cost-toolkit-prototypes",
    from: { file: "w4-04.jpg", sha256: "35ea8c4dcaa9ce92daa0fadf5e74d984195b7c7961dd59b1d57d3ab2f77393ff" },
    to: "report-2026-12-p05-bending-belt-at-work.jpg",
    why: "a power grinder on stone, for one of the nine prototypes at work"
  }
];

export const SECOND = "bamboo-cane-craft-and-hand-block-printing-sristi-o-anusandhan";
const ARTICLE_2 = "/news/the-2nd-toolkit-workshop-documented-cane-bamboo-and-hand-block-printing";
const ALBUM_2 = "/gallery/second-workshop-on-cane-bamboo-craft-and-hand-block-printing";
const REPORT_2 = "/publications/the-second-craft-toolkit-workshop-srishti-o-anusandhan";
const ABIF = "Agri Business Incubation Foundation (ABIF) Building";

export const SECOND_FROM = {
  title: "Bamboo & Cane Craft and Hand Block Printing (Shristi O Anusandhan)",
  summary:
    "The Second Craft Toolkit Workshop at IIT Kharagpur brought together 16 artisans from diverse bamboo, cane, and hand-block printing traditions. It documented traditional tools, materials, techniques, and knowledge through demonstrations, interviews, and digital records, while promoting innovation, sustainability, knowledge exchange, and future craft development.",
  venue: CENTRE,
  address: "CoE Handicrafts, Agri Business Incubation Foundation (ABIF) Building, Indian Institute of Technology Kharagpur, Kharagpur, West Bengal – 721302",
  bodyTextSha256: "d634055e53385e82d38309b662440bbc371442406e870e5725c871c8d44e3591"
} as const;

export const SECOND_TO = {
  title: "Shristi O Anusandhan: 2nd Toolkit Workshop on Cane, Bamboo and Hand Block Printing",
  summary:
    "The 2nd Toolkit Workshop under Shristi O Anusandhan, on cane and bamboo craft and hand block printing, was held from 17 to 27 June 2026 at IIT Kharagpur. Sixteen artisans from six states demonstrated their tools, materials and processes, which the Centre documented.",
  venue: ABIF,
  address: `${ABIF}, Indian Institute of Technology Kharagpur, Kharagpur, West Bengal – 721302`
} as const;

export const SECOND_BODY: Paragraphs = [
  [
    `The 2nd Toolkit Workshop under Shristi O Anusandhan, on cane and bamboo craft and hand block printing, was held from 17 to 27 June 2026 in the ${ABIF}, IIT Kharagpur, where the Centre is based. It was organised by the `,
    `${CENTRE}, IIT Kharagpur, in collaboration with the ${DCH}.`
  ],
  [
    "Sixteen artisans came from Rajasthan, Gujarat, Andhra Pradesh, Uttar Pradesh, Uttarakhand and Jammu and Kashmir, practising Dabu, Bagru and Sanganeri hand block printing, Kutch Ajrakh, Machilipatnam Kalamkari, Bareilly cane and bamboo craft, Uttarakhand Ringal craft, and the cane and bamboo craft of Uttarakhand and Jammu."
  ],
  [
    "Researchers held 36 recorded interview sessions with the artisans, most of them in Hindi, and documented their tools, materials and processes in photographs and video. On the last three evenings a public exhibition showed the artisans’ work, with live demonstrations for visitors."
  ],
  [
    "The ",
    link("Field Repository", "/projects/field-repository"),
    " app was developed and used at the workshop to keep its records. Two of the Centre’s ",
    link("low-cost prototypes", "/projects/low-cost-toolkit-prototypes"),
    " came out of it, a block printing support system and the OctaSplit bamboo cutter, which was posted to Heera Singh in Bageshwar, Uttarakhand, in December 2026."
  ],
  [
    "Who took part, and what the workshop recorded, from 323 audio recordings to 74 tools and 17 objects, is set out in the article ",
    link("The 2nd Toolkit Workshop documented cane, bamboo and hand block printing", ARTICLE_2),
    ". Its ",
    link("photographs", ALBUM_2),
    " are in the Gallery, and its ",
    link("report", REPORT_2),
    " is in Publications."
  ]
];

export const SECOND_SOURCES = [
  `The dates, the ABIF Building, the organisers, the sixteen artisans, their six states and their crafts, the 36 interview sessions, the record's 323 audio recordings, 74 tools and 17 objects: the published article ${ARTICLE_2} and the event's own description as it stands`,
  "The exhibition on the last three evenings and the Field Repository app developed and used at the workshop: the event's own description as it stands",
  `The two prototypes from Workshop 2 and the OctaSplit cutter posted to Heera Singh in Bageshwar: ${DECEMBER}, section 3, “Prototypes with artisans”`,
  `Not written: “9 traditions” for Workshop 2 in the ${NOVEMBER}, against the eight crafts the article and this description name; the album's place, RMSoEE, against the ABIF Building of the article and the event`
] as const;

export const FAQ_FROM = [
  {
    answer:
      "A Centre of Excellence at the Indian Institute of Technology Kharagpur, set up as an initiative of the Office of the Development Commissioner (Handicrafts), Ministry of Textiles. It documents and studies India's craft traditions — how things are made, the tools artisans use and the science behind them — and brings artisans and researchers together in its workshops.",
    question: "What is the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform?"
  },
  {
    answer:
      "Its work falls into three research areas: Craft Process and Traditional Knowledge Documentation; Toolkit Research, Assessment and Augmentation; and Science and Technology Behind Craft. Each has its own page under Research, with the projects and publications that belong to it.",
    question: "What does the Centre research?"
  },
  {
    answer: "In the ABIF Building on the campus of IIT Kharagpur, Kharagpur, West Bengal 721302, India. The Contact page has a map.",
    question: "Where is the Centre?"
  },
  {
    answer: "Write to craftkgp.ai.coe@gmail.com, or use the form on the Contact page. The Centre is also on Instagram, Facebook and YouTube.",
    question: "How can I get in touch?"
  },
  {
    answer: "Under Research, on the Publications page, which lists the workshop reports, booklets and the Centre's other publications.",
    question: "Where can I read the Centre's reports?"
  }
] as const;

export interface FaqItem {
  question: string;
  answer: string;
  source: string;
}

const [WHAT_IS, WHAT_RESEARCH, WHERE, CONTACT, REPORTS] = FAQ_FROM;

const kept = (item: { question: string; answer: string }): FaqItem => ({ ...item, source: "kept as it stands" });

export const FAQ_TO: readonly FaqItem[] = [
  kept(WHAT_IS),
  {
    question: "When did the Centre begin?",
    answer:
      "The Centre was initiated in March 2026. Its first Toolkit Workshop, on the wood carving traditions of India, was held at IIT Kharagpur from 25 March to 2 April 2026.",
    source: "About page, Overview; the 1st Toolkit Workshop's event and article"
  },
  {
    question: "Who supports the Centre?",
    answer: `The ${DCH}, which sponsored the Centre at IIT Kharagpur. The Centre reports its progress to that Office.`,
    source: `About page, Supported by; the ${DECEMBER}, cover`
  },
  {
    question: "Who leads the Centre?",
    answer:
      "Prof. Priyadarshi Patnaik is its Chairperson and Principal Investigator, and Prof. Manoj Kumar Mondal and Prof. Sudip Misra are its Co-Chairpersons. The People page lists everyone at the Centre.",
    source: "People page: the three profiles' designations"
  },
  kept(WHAT_RESEARCH),
  {
    question: "How is the Centre's work organised?",
    answer:
      "In three verticals: Toolkits, AI-LLM and the Unified Portal. The workshops and field visits feed all three: each is recorded in the Field Repository, from which the toolkit, AI and portal teams all draw.",
    source: `News, “The Centre is exploring the craft market across all three verticals”; the Bankura field visit's event; the ${NOVEMBER}, section 3`
  },
  {
    question: "What are the Toolkit Workshops?",
    answer:
      "Shristi O Anusandhan is the Centre's series of Toolkit Workshops at IIT Kharagpur. Artisans of related crafts come together to demonstrate their work and are interviewed, while researchers document their tools, materials and processes in photographs, video and audio recordings.",
    source: "Projects, Toolkit Workshops; the four workshops' events and articles"
  },
  {
    question: "Which Toolkit Workshops have been held?",
    answer:
      "Four, in 2026: the 1st, on wood carving traditions, from 25 March to 2 April; the 2nd, on cane, bamboo and hand block printing, from 17 to 27 June; the 3rd, on mud-based crafts, from 14 to 23 September; and the 4th, on stone crafts, from 12 to 23 November. Each has a page under Events and an article in the Newsroom.",
    source: "The four workshops' events and articles"
  },
  {
    question: "Which crafts have the workshops documented?",
    answer:
      "Wood: Khatamband, Kallakurichi wood carving, Udayagiri wooden cutlery, Delhi and Odisha wood carving and Tripura bamboo-root carving. Cane, bamboo and hand block printing: Dabu, Bagru and Sanganeri printing, Kutch Ajrakh, Machilipatnam Kalamkari, Bareilly cane and bamboo, the cane and bamboo craft of Uttarakhand and Jammu, and Uttarakhand Ringal craft. Clay: Krishnanagar terracotta, Ghurni clay dolls, Jaipur blue pottery, Nizamabad black pottery and Lippan mud-and-mirror work. Stone: Varanasi soft stone jali work, Agra marble inlay, Mahabalipuram stone sculpture, Konark stone carving, the agates of Cambay and the stone carving of Meghalaya and Mysuru.",
    source: "The four workshops' events and articles"
  },
  {
    question: "How many artisans have taken part?",
    answer:
      "Fourteen came to the 1st workshop, sixteen to the 2nd, fifteen to the 3rd and thirteen to the 4th. The workshops' articles in the Newsroom name them and their crafts.",
    source: "The four workshops' articles"
  },
  {
    question: "What does a workshop record?",
    answer:
      "Interview recordings and their transcripts, the artisans' tools and objects, step-by-step process records, photographs and video, all kept in the Field Repository. The 2nd workshop's records, for example, hold 323 audio recordings, 74 tools and 17 objects, and the 4th's hold 62 tools, 21 objects and six process records.",
    source: "The 2nd and 4th workshops' articles and events; Projects, Field Repository"
  },
  {
    question: "Can I see photographs from the workshops?",
    answer: "Yes. The Gallery holds an album of photographs from each Toolkit Workshop, and a video from the 1st.",
    source: "Gallery: the five published albums"
  },
  {
    question: "Does the Centre work outside IIT Kharagpur?",
    answer:
      "Yes, on field visits. Its third visit to Bankura district in West Bengal, on 3 and 4 October 2026, went to the terracotta temples of Bishnupur, the terracotta makers of Panchmura and the Dokra casters of Bikna. Like the workshops, it was recorded in the Field Repository.",
    source: "Events, 3rd Field Visit to Bankura"
  },
  {
    question: "What tools has the Centre designed?",
    answer:
      "The workshops have produced nine low-cost prototypes, each answering a problem artisans raised about their own tools. Among them are an elevated, angled wooden work table, a semi-automatic wooden spoon forming machine, the OctaSplit bamboo cutter, a guided-plunger clay base former, the FormaCut benchtop mini saw and the Passive Elastic Bending Belt.",
    source: "Projects, Low-cost toolkit prototypes; News, “Two toolkit prototypes have been sent to artisans”"
  },
  {
    question: "Have any prototypes reached artisans?",
    answer:
      "Two have, both by India Post. The guided-plunger clay base former was delivered to artisans in Ghurni, Nadia, West Bengal, and the OctaSplit bamboo cutter was posted to Bageshwar, Uttarakhand, in December 2026.",
    source: `Projects, Low-cost toolkit prototypes; ${DECEMBER}, section 3`
  },
  {
    question: "Which tools does the Centre recommend for stone crafts?",
    answer:
      "Three tool sets and a safety kit: Set A for soft stone, Set B for hard stone and Set C for power tools, each mapped to the stone traditions that need it and compared with what artisans pay for their present tools.",
    source: "Projects, Stone toolkit recommendations"
  },
  {
    question: "What is the Field Repository?",
    answer:
      "The Field Repository (Shilpa Sangraha) holds what the Centre's teams record in the field: artisans, their products and tools, interview transcripts and craft images. The Toolkit Workshops and field visits are recorded in it.",
    source: "Projects, Field Repository; the Bankura field visit's event"
  },
  {
    question: "What is the Design Repository?",
    answer:
      "The Design Repository (Shilpa Sutra) is built for the more than 400 designers empanelled with the Office of the Development Commissioner (Handicrafts): a ready workflow for design workshops, the design repository itself, trend signals and style validation, and a dashboard for the Ministry.",
    source: "Projects, Design Repository"
  },
  {
    question: "What is Kala Vigyan?",
    answer:
      "Kala Vigyan sets out the science behind craft, from materials and chemistry to ecology, history, design and policy. Every figure, unit and date in an answer must match a quoted source, or the sentence is held back. It is open to read at kalavigyan.vercel.app.",
    source: "Projects, Kala Vigyan; https://kalavigyan.vercel.app/ (“Reading is open to everyone”)"
  },
  {
    question: "What is Craft Setu?",
    answer:
      "Craft Setu, at ai-craftkgp.in, is the umbrella portal of the Office of the Development Commissioner (Handicrafts). It carries the workshop crafts with their toolkits, processes and tools, artisan webpages and a directory of NGOs and agencies. Through Craft Connect, artisans reach India Handmade, Amazon Karigar, Flipkart and Meesho, with help on GST and a courier finder, and Craft Setu takes no commission.",
    source: "Projects, Craft Setu"
  },
  {
    question: "What does an artisan's webpage on Craft Setu offer?",
    answer:
      "One public page with the artisan's craft, photos and details. Artisans fill it in by voice and photo in their own language, receive buyers' enquiries directly on WhatsApp and can claim their own record. By December 2026, 55 artisans had a webpage.",
    source: `${DECEMBER}, section 4, “Artisans: 55 portfolio webpages”; News, “Craft Setu now carries 18 workshop crafts and 55 artisan webpages”`
  },
  {
    question: "How are artisans' personal details protected?",
    answer:
      "Field voices from the Field Repository reach Kala Vigyan only after contact and ID details are removed, and with publication consent recorded. Craft Setu's national artisan register sits behind an official login, with mobile numbers masked and no bulk download.",
    source: "Projects, Field Repository and Craft Setu"
  },
  {
    question: "What is QalaConnect?",
    answer:
      "QalaConnect answers questions about Indian craft from a shared library of workshop reports, design documents and market surveys, and shows the images from the source pages beside each answer. On 20 December 2026 it moved to the web as a live prototype, at qalaconnect.pages.dev.",
    source: "Projects, QalaConnect; News, “QalaConnect is now on the web”"
  },
  {
    question: "Can I walk through a craft gallery online?",
    answer:
      "Yes. Craft Setu carries three virtual walkthroughs, the Hand Block Printing gallery, the Clay Traditions pavilion and the 3D Heritage Gallery with its Sculpture Court, and the Indian Handicrafts Gallery is a 3D haat in the browser. The Virtual galleries project page links to the walkthroughs.",
    source: "Projects, Virtual galleries; the Indian Handicrafts Gallery picture's caption"
  },
  {
    question: "What is the Craft Explorer?",
    answer:
      "A page of this site that lists the crafts the Centre has documented, by family and by state, and shows where each is practised on a map of India. Each craft has its own page.",
    source: "The Craft Explorer at /craft-explorer"
  },
  {
    question: "In which languages can I read this site?",
    answer: "In English and in each of the 22 languages of the Eighth Schedule of the Constitution of India, chosen from the site's language menu.",
    source: "The site's language menu"
  },
  kept(WHERE),
  kept(CONTACT),
  kept(REPORTS)
];
