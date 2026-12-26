/**
 * The first translations of the site's stored words, written into the translation memory
 * (`content_translations`, docs/ARCHITECTURE.md §8) on 2026-12-24, from two tables:
 *
 *   • ENTRIES, in Hindi and Bengali: the key pages' blocks; the people's roles, biographies and research
 *     interests; the research areas, with their descriptions and "At a glance"; the projects (title,
 *     tagline, summary and brief) and their team roles; the News articles; the events; the crafts, with
 *     their origins, materials and techniques; the gallery's albums; every picture's caption and
 *     description and every record's cover description; the menus and the tagline.
 *   • NAVIGATION, in the other twenty languages: every string of ENTRIES, keyed by the same English, so
 *     each language is given what Hindi and Bengali are given. It is named for what it first held, the
 *     menus and the pages' titles. A text block is translated paragraph by paragraph from it, as ENTRIES
 *     translates one for Hindi and Bengali. It is generated from the translators' files between the two
 *     GENERATED NAVIGATION markers: regenerate it, never edit it by hand.
 *
 *   npx tsx scripts/translate-content-2026-12-24.ts            # preview: prints the plan, writes nothing
 *   npx tsx scripts/translate-content-2026-12-24.ts --apply    # writes the rows and their audit entries
 *
 * WE NEVER RUN THIS AGAINST PRODUCTION. It reads DATABASE_URL from the environment, and `.env` here is
 * the LOCAL database: run it there, or against a throwaway copy. Production is the owner's to write —
 * the preview read first, then `--apply` with production's URL passed on the command line.
 *
 * IT READS THE ENGLISH FROM THE DATABASE, NOT FROM THIS FILE. Every block on the key pages is parsed
 * and walked exactly as the public renderer walks it (lib/i18n/sections.ts), and each English string
 * found is looked up in the table below. So a string an editor has changed since this was written is
 * reported MISSING and stays English on the site, rather than being given a translation of words it no
 * longer says.
 *
 * NOTHING IS OVERWRITTEN. A translation already stored with the same words is DONE, so a second run
 * writes nothing; one stored with different words was edited in the studio and is SKIPPED. Every row
 * written gets an audit entry (before: none, after: the row), all in one transaction.
 *
 * EVERY LANGUAGE IS REPORTED ALIKE. A stored string with no translation in its language's table is
 * MISSING, in all twenty-two: the English has changed, or it is not in the table at all. Each language
 * ends with one line counting what is to add, done, skipped and missing, and the blocks, records and
 * menu items that would still show in English.
 *
 * RUN scripts/content-2026-12-26-project-briefs.ts AND scripts/content-2026-12-26-pictures.ts FIRST: the
 * projects' briefs, the Toolkit Workshops summary as the briefs script corrects it, and the descriptions of
 * the covers and the gallery picture the pictures script adds are the words they write. Run before them,
 * those are MISSING, and the summary it replaces is translated for nothing.
 *
 * RUN scripts/content-2026-12-25-research-network.ts FIRST as well: the projects and their team roles
 * are read from the projects it publishes, and run before it there are none to translate.
 *
 * RUN scripts/content-2026-12-24-workshops-and-copy.ts FIRST. Three English sources below are the words
 * that script leaves: the tagline, and two people's departments with the school's name as IIT Kharagpur
 * spells it (Rajendra Mishra School of Engineering Entrepreneurship). Run before it, those three are
 * reported MISSING. scripts/fix-content-2026-12-24.ts likewise: the About page's questions and answers
 * below are the five it shows, with its shorter "get in touch" answer.
 * scripts/content-2026-12-25-about-copy.ts and scripts/content-2026-12-25-research-areas.ts run before
 * this too: the About page's opening, overview, Office and leadership rows below translate the words
 * about-copy writes, and the three research-area summaries are the shorter ones research-areas writes.
 * The words those two replaced are not in the table, so run before them, their blocks are MISSING.
 *
 * The Centre's own name stays in English (no Hindi or Bengali form appears on the Centre's or IIT
 * Kharagpur's materials); people's names are never translated and are not in this table.
 */

// First: loads .env before anything below reads the environment (see scripts/db.ts).
import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { or } from "@prisma/orm-postgres/orm-client";
import { writeAuditMany } from "../lib/audit";
import type { DbClient } from "../lib/database";
import type { SectionType } from "../lib/enums";
import {
  canonicalJson,
  docText,
  isRichDoc,
  needsTranslation,
  normaliseText,
  sourceKey,
  type RichDoc,
  type SourceKind
} from "../lib/i18n/content";
import { descriptionSources, readDescription } from "../lib/i18n/descriptions";
import { POST_PAGE_FIELDS } from "../lib/i18n/fields";
import { LANGUAGES, TRANSLATED_PAGES, type LanguageCode, type PrefixedLocale } from "../lib/i18n/locales";
import { fromParagraphMarkup, isMarkup, paragraphMarkup, sameMarkup } from "../lib/i18n/paragraphs";
import { sectionStrings } from "../lib/i18n/sections";
import { parseSectionData } from "../lib/sections/schema";
import { brandingSettingsSchema, footerSettingsSchema } from "../lib/settings/schema";
// lib/i18n/content and lib/audit open the app's own client (lib/db): a second pool to close at the end.
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db: scriptDb, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/translate-content-2026-12-24.ts (operator script)";
const KEY_PAGES = TRANSLATED_PAGES.map((path) => path.slice(1));
/** Only what the public site lists, as the studio's Translations screen counts it. */
const LIVE = { deletedAt: null, status: "PUBLISHED" as const };
const CENTRE = "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform";

type Db = DbClient;

/**
 * The two languages ENTRIES is written in. Fixed here rather than read from `PREFIXED_LOCALES`, so
 * switching another language on neither breaks the table nor makes this script plan rows it has no
 * words for.
 */
const SCRIPT_LOCALES = ["hi", "bn"] as const satisfies readonly PrefixedLocale[];
type ScriptLocale = (typeof SCRIPT_LOCALES)[number];

const NAVIGATION_LOCALES = [
  "as",
  "brx",
  "doi",
  "gu",
  "kn",
  "kok",
  "ks",
  "mai",
  "ml",
  "mni",
  "mr",
  "ne",
  "or",
  "pa",
  "sa",
  "sat",
  "sd",
  "ta",
  "te",
  "ur"
] as const satisfies readonly Exclude<LanguageCode, "en" | ScriptLocale>[];
type NavigationLocale = (typeof NAVIGATION_LOCALES)[number];
type TableLocale = ScriptLocale | NavigationLocale;

type Entry = readonly [english: string, hi: string, bn: string];

/** A name kept in English in both languages: the Centre's own, and an institution with no official Hindi or Bengali form. */
const keep = (english: string): Entry => [english, english, english];

const ENTRIES: readonly Entry[] = [
  // ── Menus and the frame ───────────────────────────────────────────────────
  ["Home", "मुखपृष्ठ", "মূল পাতা"],
  ["About", "हमारे बारे में", "আমাদের সম্পর্কে"],
  ["Vision and mission", "दृष्टि और मिशन", "দৃষ্টিভঙ্গি ও লক্ষ্য"],
  ["Leadership", "नेतृत्व", "নেতৃত্ব"],
  ["History", "इतिहास", "ইতিহাস"],
  ["Research", "अनुसंधान", "গবেষণা"],
  ["Research areas", "अनुसंधान क्षेत्र", "গবেষণার ক্ষেত্র"],
  ["Projects", "परियोजनाएँ", "প্রকল্প"],
  ["Publications", "प्रकाशन", "প্রকাশনা"],
  ["People", "लोग", "ব্যক্তিবর্গ"],
  ["Archive", "संग्रह", "সংগ্রহ"],
  ["Craft Explorer", "शिल्प अन्वेषक", "কারুশিল্প অন্বেষণ"],
  ["Gallery", "गैलरी", "গ্যালারি"],
  ["News and events", "समाचार और कार्यक्रम", "সংবাদ ও অনুষ্ঠান"],
  ["Newsroom", "समाचार", "সংবাদ"],
  ["Events", "कार्यक्रम", "অনুষ্ঠান"],
  ["Contact", "संपर्क", "যোগাযোগ"],
  ["Accessibility", "सुगम्यता", "অভিগম্যতা"],
  ["A–Z index", "A–Z सूची", "A–Z সূচি"],
  ["Photography credits", "छायाचित्र साभार", "আলোকচিত্র-সৌজন্য"],
  ["Newsletter", "न्यूज़लेटर", "নিউজলেটার"],
  ["The Centre", "केंद्र", "কেন্দ্র"],
  ["Archive and news", "संग्रह और समाचार", "সংগ্রহ ও সংবাদ"],
  [
    "Documenting and disseminating craft information and solving artisan problems using a human-driven approach, grounded technology and AI-driven solutions.",
    "मानव-संचालित दृष्टिकोण, ज़मीनी प्रौद्योगिकी और एआई-संचालित समाधानों के माध्यम से शिल्प संबंधी जानकारी का प्रलेखन और प्रसार, तथा कारीगरों की समस्याओं का समाधान।",
    "মানবচালিত দৃষ্টিভঙ্গি, বাস্তবভিত্তিক প্রযুক্তি ও এআই-চালিত সমাধানের মাধ্যমে কারুশিল্পের তথ্য নথিভুক্ত ও প্রচার করা, এবং কারিগরদের সমস্যার সমাধান।"
  ],

  // ── Pages: titles and descriptions ────────────────────────────────────────
  [
    "The research, people, publications and living archive of the Centre of Excellence.",
    "Centre of Excellence का अनुसंधान, लोग, प्रकाशन और जीवंत संग्रह।",
    "Centre of Excellence-এর গবেষণা, ব্যক্তিবর্গ, প্রকাশনা ও জীবন্ত সংগ্রহ।"
  ],
  ["A living archive of Indian craft", "भारतीय शिल्प का जीवंत संग्रह", "ভারতীয় কারুশিল্পের জীবন্ত সংগ্রহ"],
  ["About the Centre", "केंद्र के बारे में", "কেন্দ্র সম্পর্কে"],
  [
    "The Centre's vision, mission, history, leadership and organisation.",
    "केंद्र की दृष्टि, मिशन, इतिहास, नेतृत्व और संगठन।",
    "কেন্দ্রের দৃষ্টিভঙ্গি, লক্ষ্য, ইতিহাস, নেতৃত্ব ও সংগঠন।"
  ],
  [
    "How to reach the Centre, its departments and its people.",
    "केंद्र, उसके विभागों और उसके लोगों तक कैसे पहुँचें।",
    "কেন্দ্র, তার বিভাগ ও ব্যক্তিবর্গের সঙ্গে কীভাবে যোগাযোগ করবেন।"
  ],

  // ── Home: the opening ─────────────────────────────────────────────────────
  ["IIT Kharagpur · Centre of Excellence", "आईआईटी खड़गपुर · Centre of Excellence", "আইআইটি খড়্গপুর · Centre of Excellence"],
  keep("Centre of Excellence for unified AI-enabled craft ecosystem platform"),
  keep("for unified AI-enabled craft ecosystem platform"),
  [
    "Connecting craft, knowledge, people and technology to build a living digital ecosystem for India's rich craft heritage.",
    "भारत की समृद्ध शिल्प विरासत के लिए एक जीवंत डिजिटल पारिस्थितिकी तंत्र बनाने हेतु शिल्प, ज्ञान, लोगों और प्रौद्योगिकी को जोड़ना।",
    "ভারতের সমৃদ্ধ কারুশিল্প-ঐতিহ্যের জন্য একটি জীবন্ত ডিজিটাল বাস্তুতন্ত্র গড়ে তুলতে কারুশিল্প, জ্ঞান, মানুষ ও প্রযুক্তিকে যুক্ত করা।"
  ],
  ["Explore the ecosystem", "पारिस्थितिकी तंत्र देखें", "বাস্তুতন্ত্রটি ঘুরে দেখুন"],
  ["Discover our research", "हमारा अनुसंधान जानें", "আমাদের গবেষণা জানুন"],

  // ── Home: the story ───────────────────────────────────────────────────────
  ["Why this work exists", "यह काम क्यों ज़रूरी है", "এই কাজ কেন প্রয়োজন"],
  [
    "A craft is a memory that has to be used to survive",
    "शिल्प एक ऐसी स्मृति है जो प्रयोग में रहकर ही जीवित रहती है",
    "কারুশিল্প এমন এক স্মৃতি, যা ব্যবহারের মধ্যেই বেঁচে থাকে"
  ],
  [
    "Four things have to hold at once for a tradition to reach the next generation. This is what happens when one of them gives way — and what a record can do about it.",
    "किसी परंपरा को अगली पीढ़ी तक पहुँचने के लिए चार बातों का एक साथ बने रहना ज़रूरी है। यहाँ बताया गया है कि जब इनमें से कोई एक टूटती है तो क्या होता है — और एक अभिलेख इस बारे में क्या कर सकता है।",
    "কোনও ঐতিহ্যকে পরের প্রজন্মে পৌঁছাতে হলে চারটি জিনিস একসঙ্গে টিকে থাকা দরকার। তার একটি ভেঙে পড়লে কী ঘটে — আর একটি নথি সে বিষয়ে কী করতে পারে, তা-ই এখানে বলা হয়েছে।"
  ],
  ["The hand", "हाथ", "হাত"],
  [
    "It lives in a body before it lives anywhere else",
    "यह कहीं और बसने से पहले शरीर में बसता है",
    "অন্য কোথাও থাকার আগে এটি থাকে শরীরে"
  ],
  [
    "A block printer judges the pressure of a stamp by the sound it makes on the cloth. A weaver knows a thread is wrong before their eye finds it.\n\nNone of that is written down anywhere, because it was never learnt from writing. It passed from one pair of hands to another across a shared table, over the years it takes for a movement to stop being a decision.\n\nThat is why a craft cannot be recovered from its objects alone. The finished cloth is the residue of the knowledge, not the knowledge.",
    "ब्लॉक छपाई करने वाला कारीगर कपड़े पर ठप्पे की आवाज़ से उसका दबाव परख लेता है। बुनकर को धागे की गड़बड़ी आँख से दिखने से पहले ही पता चल जाती है।\n\nइसमें से कुछ भी कहीं लिखा नहीं है, क्योंकि यह कभी लिखकर सीखा ही नहीं गया। यह एक साझा मेज़ पर एक जोड़ी हाथों से दूसरी जोड़ी तक पहुँचा — उन वर्षों में, जो किसी हरकत को सोच-समझकर किए गए निर्णय से सहज आदत बनने में लगते हैं।\n\nइसीलिए किसी शिल्प को केवल उसकी वस्तुओं से फिर से हासिल नहीं किया जा सकता। तैयार कपड़ा ज्ञान का अवशेष है, स्वयं ज्ञान नहीं।",
    "ব্লক ছাপার কারিগর কাপড়ের ওপর ছাপের শব্দ শুনেই চাপ বুঝে নেন। তাঁতি চোখে পড়ার আগেই টের পান যে সুতোয় গোলমাল হয়েছে।\n\nএর কিছুই কোথাও লেখা নেই, কারণ এ জ্ঞান কখনও লিখে শেখা হয়নি। একটি ভাগ করা টেবিলের এপার-ওপারে, এক জোড়া হাত থেকে আরেক জোড়া হাতে তা পৌঁছেছে — সেই বছরগুলি ধরে, যত দিনে একটি নড়াচড়া আর ভেবেচিন্তে নেওয়া সিদ্ধান্ত থাকে না, অভ্যাস হয়ে যায়।\n\nতাই শুধু তৈরি জিনিস দেখে কোনও কারুশিল্পকে ফিরিয়ে আনা যায় না। তৈরি কাপড় জ্ঞানের অবশেষ, জ্ঞান নিজে নয়।"
  ],
  ["Printing by hand at Halasur, Karnataka.", "हलसूर, कर्नाटक में हाथ से छपाई।", "কর্ণাটকের হালাসুরে হাতে ছাপা।"],
  ["The material", "सामग्री", "উপকরণ"],
  [
    "It depends on things that can quietly stop existing",
    "यह उन चीज़ों पर निर्भर है जो चुपचाप लुप्त हो सकती हैं",
    "এটি এমন জিনিসের ওপর নির্ভর করে, যা নিঃশব্দে হারিয়ে যেতে পারে"
  ],
  [
    "An indigo vat is a living culture that has to be fed and kept warm. A particular clay comes from one riverbank. A dye comes from a plant somebody has to still be growing.\n\nWhen a supply chain changes, the practice changes with it — and usually not by choice. A synthetic substitute arrives because the original became unobtainable, and a generation later nobody remembers what the original did differently.",
    "नील का कुंड जीवाणुओं का एक सजीव संसार है, जिसे खुराक देनी पड़ती है और गर्म रखना पड़ता है। कोई ख़ास मिट्टी किसी एक ही नदी-तट से आती है। कोई रंग ऐसे पौधे से आता है, जिसे किसी को अब भी उगाते रहना होगा।\n\nजब आपूर्ति की कड़ी बदलती है, तो उसके साथ यह परिपाटी भी बदल जाती है — और प्रायः अपनी इच्छा से नहीं। कोई कृत्रिम विकल्प इसलिए आता है क्योंकि मूल वस्तु मिलना बंद हो गई, और एक पीढ़ी बाद किसी को याद नहीं रहता कि मूल वस्तु में अलग क्या था।",
    "নীলের গামলা জীবাণুর এক জীবন্ত জগৎ, যাকে খাবার দিতে হয়, উষ্ণ রাখতে হয়। কোনও বিশেষ মাটি আসে একটিমাত্র নদীর পাড় থেকে। কোনও রং আসে এমন গাছ থেকে, যা কাউকে এখনও চাষ করে যেতে হয়।\n\nসরবরাহের ধারা বদলালে রীতিটিও তার সঙ্গে বদলায় — আর সাধারণত নিজের ইচ্ছায় নয়। আসল জিনিসটি আর না পাওয়ায় আসে কৃত্রিম বিকল্প, আর এক প্রজন্ম পরে কারও মনে থাকে না আসলটির কাজ কোথায় আলাদা ছিল।"
  ],
  [
    "Kalamkari, hand-painted with a bamboo pen and natural mordants.",
    "कलमकारी, बाँस की कलम और प्राकृतिक रंगबंधकों (mordants) से हाथ से चित्रित।",
    "কলমকারি, বাঁশের কলম ও প্রাকৃতিক রং-বন্ধক (mordant) দিয়ে হাতে আঁকা।"
  ],
  ["The pattern", "नमूना", "নকশা"],
  [
    "The design carries information nobody wrote down",
    "डिज़ाइन में ऐसी जानकारी होती है जिसे किसी ने लिखा नहीं",
    "নকশার মধ্যে থাকে এমন তথ্য, যা কেউ লিখে রাখেনি"
  ],
  [
    "A motif is rarely only decorative. It records a region, a community, a marriage, a debt, a season. A double ikat has to be planned thread by thread on both warp and weft before a single one is woven, which makes the pattern a set of instructions as much as a picture.\n\nRead carefully, a textile is a document. Read carelessly, it is a nice arrangement of colours — and the difference is whether anybody is still alive who can tell you which.",
    "कोई अलंकरण-चिह्न (motif) शायद ही केवल सजावट के लिए होता है। वह किसी क्षेत्र, किसी समुदाय, किसी विवाह, किसी ऋण, किसी ऋतु को दर्ज करता है। दोहरे इकत में एक भी धागा बुनने से पहले ताने और बाने, दोनों पर धागे-धागे की योजना बनानी पड़ती है, इसलिए नमूना जितना चित्र है, उतना ही निर्देशों का संग्रह भी।\n\nध्यान से पढ़ें, तो वस्त्र एक दस्तावेज़ है। लापरवाही से देखें, तो रंगों का एक सुंदर विन्यास भर — और अंतर इस बात का है कि क्या अब भी कोई जीवित है जो आपको बता सके कि वह इनमें से क्या है।",
    "কোনও মোটিফ কদাচিৎ নিছক অলংকার। তা ধরে রাখে একটি অঞ্চল, একটি সম্প্রদায়, একটি বিয়ে, একটি ঋণ, একটি ঋতুর কথা। ডবল ইকতে একটি সুতো বোনার আগেই টানা ও পোড়েন — দু'দিকেই সুতো ধরে ধরে পরিকল্পনা করতে হয়, ফলে নকশাটি যতটা ছবি, ততটাই নির্দেশের তালিকা।\n\nমন দিয়ে পড়লে বস্ত্র একটি দলিল। অমনোযোগে দেখলে তা রঙের একটি সুন্দর বিন্যাস মাত্র — আর তফাতটা হল, কোনটি তা বলে দেওয়ার মতো কেউ এখনও বেঁচে আছেন কি না।"
  ],
  [
    "Patola double ikat from Patan, resolved in the dye before the loom.",
    "पाटन का पटोला दोहरा इकत, जिसका नमूना करघे से पहले ही रंगाई में तय हो जाता है।",
    "পাটনের পাটোলা ডবল ইকত, যার নকশা তাঁতে ওঠার আগেই রঙে স্থির হয়ে যায়।"
  ],
  ["The break", "टूटन", "ছেদ"],
  [
    "It ends in one generation, not gradually",
    "यह धीरे-धीरे नहीं, एक ही पीढ़ी में समाप्त होता है",
    "এটি ধীরে ধীরে নয়, এক প্রজন্মেই শেষ হয়ে যায়"
  ],
  [
    "Craft traditions do not fade evenly. They end when the last person who does the difficult part stops doing it, and that is a single event with a date.\n\nBefore it, the practice looks small but alive. After it, what remains is objects, photographs and people who watched. The window in which the knowledge can still be recorded from the person who holds it is narrow, and it is almost never obvious from outside that it is closing.",
    "शिल्प परंपराएँ एक समान गति से धुँधली नहीं पड़तीं। वे तब समाप्त होती हैं जब कठिन हिस्सा करने वाला अंतिम व्यक्ति उसे करना छोड़ देता है — और वह एक तारीख़ वाली एक ही घटना होती है।\n\nउससे पहले परिपाटी छोटी पर जीवित दिखती है। उसके बाद बचती हैं वस्तुएँ, तस्वीरें और वे लोग जिन्होंने उसे होते देखा। जिस अवधि में यह ज्ञान उसे धारण करने वाले व्यक्ति से अब भी दर्ज किया जा सकता है, वह छोटी होती है, और बाहर से लगभग कभी पता नहीं चलता कि वह समाप्त हो रही है।",
    "কারুশিল্পের ঐতিহ্য সমান তালে ফিকে হয় না। কঠিন অংশটি যিনি করেন, তেমন শেষ মানুষটি যখন তা করা থামান, তখনই তা শেষ হয় — আর সেটি একটি নির্দিষ্ট তারিখের একটিমাত্র ঘটনা।\n\nতার আগে রীতিটিকে ছোট হলেও জীবন্ত দেখায়। তার পরে থেকে যায় জিনিসপত্র, আলোকচিত্র আর যাঁরা তা হতে দেখেছেন, সেই মানুষেরা। যিনি জ্ঞানটি ধরে রেখেছেন, তাঁর কাছ থেকে তা নথিভুক্ত করার সময়টুকু সংকীর্ণ, আর বাইরে থেকে প্রায় কখনওই বোঝা যায় না যে সেটি ফুরিয়ে আসছে।"
  ],
  [
    "Dhokra lost-wax casting — each mould is destroyed to release its object.",
    "ढोकरा लुप्त-मोम ढलाई (lost-wax casting) — हर साँचा अपनी वस्तु निकालने के लिए तोड़ दिया जाता है।",
    "ডোকরা লুপ্ত-মোম ঢালাই (lost-wax casting) — প্রতিটি ছাঁচ ভেঙে তবেই বস্তুটি বের করা হয়।"
  ],
  ["The record", "अभिलेख", "নথি"],
  ["What a record can and cannot do", "अभिलेख क्या कर सकता है और क्या नहीं", "একটি নথি কী পারে, আর কী পারে না"],
  [
    "A record does not preserve a craft. Only practising it does that.\n\nWhat a record can do is make the practice legible to people outside it: to a student choosing what to learn, a policymaker deciding what to fund, a designer looking for a collaborator, a historian a century from now. It can hold the process, the vocabulary, the materials and the names, at a level of detail that lets somebody rebuild an understanding rather than admire a photograph.\n\nThat is what this archive is for, and it is why the method matters as much as the material.",
    "अभिलेख किसी शिल्प को संरक्षित नहीं करता। यह केवल उसके अभ्यास से होता है।\n\nअभिलेख जो कर सकता है, वह है उस परिपाटी को उसके बाहर के लोगों के लिए बोधगम्य बनाना: उस विद्यार्थी के लिए जो तय कर रहा है कि क्या सीखे, उस नीति-निर्माता के लिए जो तय कर रहा है कि किसे वित्तीय सहायता दे, उस डिज़ाइनर के लिए जो सहयोगी खोज रहा है, और उस इतिहासकार के लिए जो एक सदी बाद आएगा। वह प्रक्रिया, शब्दावली, सामग्रियों और नामों को इतनी बारीकी से सहेज सकता है कि कोई किसी तस्वीर की प्रशंसा भर करने के बजाय उस समझ को फिर से गढ़ सके।\n\nयह संग्रह इसी के लिए है, और इसीलिए पद्धति उतनी ही महत्वपूर्ण है जितनी सामग्री।",
    "একটি নথি কোনও কারুশিল্পকে রক্ষা করে না। তা করে কেবল তার চর্চা।\n\nনথি যা পারে, তা হল রীতিটিকে তার বাইরের মানুষের কাছে বোধগম্য করে তোলা: যে শিক্ষার্থী ঠিক করছেন কী শিখবেন, যে নীতিনির্ধারক ঠিক করছেন কীসে অর্থ দেবেন, যে ডিজাইনার সহযোগী খুঁজছেন, আর এক শতাব্দী পরের কোনও ইতিহাসবিদ — সবার কাছে। এটি প্রক্রিয়া, শব্দভান্ডার, উপকরণ আর নামগুলিকে এমন খুঁটিনাটিসহ ধরে রাখতে পারে, যাতে কেউ একটি ছবির প্রশংসা করার বদলে বোঝাপড়াটি নতুন করে গড়ে নিতে পারেন।\n\nএই সংগ্রহ সেই জন্যই, আর সেই কারণেই পদ্ধতি উপকরণের মতোই গুরুত্বপূর্ণ।"
  ],
  [
    "A silk handloom at Kanchipuram, mid-warp.",
    "कांचीपुरम में बुनाई के बीच रेशम का एक हथकरघा।",
    "কাঞ্চীপুরমে বোনার মাঝপথে রেশমের একটি হস্তচালিত তাঁত।"
  ],
  ["Open the craft archive", "शिल्प संग्रह खोलें", "কারুশিল্পের সংগ্রহ খুলুন"],

  // ── Home: the corpus in numbers ───────────────────────────────────────────
  ["The corpus", "संकलन", "সংকলন"],
  ["What is in the archive today", "आज संग्रह में क्या है", "আজ সংগ্রহে কী আছে"],
  ["Crafts documented", "प्रलेखित शिल्प", "নথিভুক্ত কারুশিল্প"],
  [
    "Distinct traditions with a published record",
    "प्रकाशित अभिलेख वाली अलग-अलग परंपराएँ",
    "প্রকাশিত নথিসহ স্বতন্ত্র ঐতিহ্য"
  ],
  ["Practitioners and scholars", "शिल्पकार और विद्वान", "শিল্পী ও পণ্ডিত"],
  [
    "Named in the archive, each with their own record",
    "संग्रह में नामित, हर एक का अपना अभिलेख",
    "সংগ্রহে নাম রয়েছে, প্রত্যেকের নিজস্ব নথিসহ"
  ],
  [
    "Peer-reviewed, open access, datasets and patents",
    "सहकर्मी-समीक्षित (peer-reviewed), मुक्त अभिगम (open access), डेटासेट और पेटेंट",
    "সমকক্ষ-পর্যালোচিত (peer-reviewed), মুক্ত প্রবেশাধিকার (open access), ডেটাসেট ও পেটেন্ট"
  ],
  ["Partner institutions", "सहयोगी संस्थान", "সহযোগী প্রতিষ্ঠান"],
  [
    "Counted from the Centre's own published records each time this page is rebuilt, not entered by hand.",
    "यह पृष्ठ हर बार फिर से तैयार होने पर केंद्र के अपने प्रकाशित अभिलेखों से गिना जाता है, हाथ से दर्ज नहीं किया जाता।",
    "প্রতিবার এই পাতা নতুন করে তৈরি হওয়ার সময় কেন্দ্রের নিজস্ব প্রকাশিত নথি থেকে গোনা হয়, হাতে লেখা হয় না।"
  ],

  // ── Home: the platform, the turn, the map ────────────────────────────────
  ["The platform", "प्लेटफ़ॉर्म", "প্ল্যাটফর্ম"],
  ["Three instruments, one ecosystem", "तीन साधन, एक पारिस्थितिकी तंत्र", "তিনটি মাধ্যম, একটি বাস্তুতন্ত্র"],
  ["The archive", "संग्रह", "সংগ্রহ"],
  [
    "Every one of these was learnt from somebody",
    "इनमें से हर एक किसी से सीखा गया था",
    "এর প্রতিটিই কারও কাছ থেকে শেখা"
  ],
  [
    "Not from a manual. From a person, in a room, over years — which is the whole of why it can be lost.",
    "किसी पुस्तिका से नहीं। किसी व्यक्ति से, किसी कमरे में, वर्षों तक — और यही पूरा कारण है कि यह खो सकता है।",
    "কোনও নির্দেশিকা থেকে নয়। একজন মানুষের কাছ থেকে, একটি ঘরে, বছরের পর বছর ধরে — আর ঠিক সেই কারণেই তা হারিয়ে যেতে পারে।"
  ],
  ["Across the country", "देश भर में", "দেশ জুড়ে"],
  ["Where the work is", "काम कहाँ हो रहा है", "কাজ কোথায় হচ্ছে"],
  [
    "Every region holding published records, drawn on the official outline of India. Choose a place to open the archive there.",
    "प्रकाशित अभिलेखों वाला हर क्षेत्र, भारत की आधिकारिक रूपरेखा पर अंकित। वहाँ का संग्रह खोलने के लिए कोई स्थान चुनें।",
    "প্রকাশিত নথি থাকা প্রতিটি অঞ্চল, ভারতের সরকারি মানচিত্র-রেখায় আঁকা। সেখানকার সংগ্রহ খুলতে একটি জায়গা বেছে নিন।"
  ],

  // ── Home: who it is for ───────────────────────────────────────────────────
  ["Who it is for", "यह किसके लिए है", "এটি কাদের জন্য"],
  [
    "An ecosystem built for many perspectives",
    "अनेक दृष्टिकोणों के लिए बना एक पारिस्थितिकी तंत्र",
    "নানা দৃষ্টিকোণের জন্য গড়া একটি বাস্তুতন্ত্র"
  ],
  ["For artisans", "कारीगरों के लिए", "কারিগরদের জন্য"],
  [
    "Making knowledge more visible, connected and discoverable.",
    "ज्ञान को अधिक दृश्य, आपस में जुड़ा और खोजने योग्य बनाना।",
    "জ্ঞানকে আরও দৃশ্যমান, সংযুক্ত ও সহজে খুঁজে পাওয়ার মতো করে তোলা।"
  ],
  ["For communities", "समुदायों के लिए", "সম্প্রদায়ের জন্য"],
  [
    "Supporting the continuity of living cultural knowledge.",
    "जीवंत सांस्कृतिक ज्ञान की निरंतरता को सहारा देना।",
    "জীবন্ত সাংস্কৃতিক জ্ঞানের ধারাবাহিকতায় সহায়তা।"
  ],
  ["For researchers", "शोधकर्ताओं के लिए", "গবেষকদের জন্য"],
  [
    "Opening new avenues for interdisciplinary research.",
    "अंतर्विषयक अनुसंधान के लिए नए रास्ते खोलना।",
    "আন্তঃবিষয়ক গবেষণার নতুন পথ খুলে দেওয়া।"
  ],
  ["For designers", "डिज़ाइनरों के लिए", "ডিজাইনারদের জন্য"],
  [
    "Connecting contemporary creation with traditional knowledge.",
    "समकालीन सृजन को पारंपरिक ज्ञान से जोड़ना।",
    "সমকালীন সৃষ্টিকে প্রথাগত জ্ঞানের সঙ্গে যুক্ত করা।"
  ],
  ["For students", "विद्यार्थियों के लिए", "শিক্ষার্থীদের জন্য"],
  [
    "Creating new opportunities for learning and experimentation.",
    "सीखने और प्रयोग करने के नए अवसर बनाना।",
    "শেখা ও পরীক্ষানিরীক্ষার নতুন সুযোগ তৈরি করা।"
  ],
  ["For institutions", "संस्थानों के लिए", "প্রতিষ্ঠানের জন্য"],
  [
    "Enabling collaboration across research, culture and technology.",
    "अनुसंधान, संस्कृति और प्रौद्योगिकी के बीच सहयोग को संभव बनाना।",
    "গবেষণা, সংস্কৃতি ও প্রযুক্তির মধ্যে সহযোগিতা সম্ভব করা।"
  ],

  // ── Home: the archive fan (scripts/set-archive-rail.ts) ──────────────────
  ["In the archive", "संग्रह में", "সংগ্রহে"],
  ["Traditions currently documented", "अभी प्रलेखित परंपराएँ", "বর্তমানে নথিভুক্ত ঐতিহ্য"],
  [
    "A few of the practices held in the collection. Each has its own record: materials, technique, region, lineage and the people who work in it.",
    "संग्रह में शामिल कुछ परिपाटियाँ। हर एक का अपना अभिलेख है: सामग्री, तकनीक, क्षेत्र, परंपरा और उसमें काम करने वाले लोग।",
    "সংগ্রহে থাকা কয়েকটি রীতি। প্রত্যেকটির নিজস্ব নথি আছে: উপকরণ, কৌশল, অঞ্চল, পরম্পরা আর যাঁরা এতে কাজ করেন।"
  ],
  ["Textile-based crafts", "वस्त्र-आधारित शिल्प", "বস্ত্রভিত্তিক কারুশিল্প"],
  ["Metal crafts", "धातु शिल्प", "ধাতুশিল্প"],
  ["Stone crafts", "पत्थर शिल्प", "পাথরের কারুশিল্প"],
  ["Wood crafts", "काष्ठ शिल्प", "কাঠের কারুশিল্প"],
  ["Leather crafts", "चर्म शिल्प", "চর্মশিল্প"],
  ["Natural fibre and grass crafts", "प्राकृतिक रेशा और घास शिल्प", "প্রাকৃতিক তন্তু ও ঘাসের কারুশিল্প"],
  ["Mud-based crafts", "मिट्टी-आधारित शिल्प", "মাটিভিত্তিক কারুশিল্প"],
  ["Paper crafts", "कागज़ शिल्प", "কাগজের কারুশিল্প"],
  ["Miscellaneous crafts", "विविध शिल्प", "বিবিধ কারুশিল্প"],
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n): Entry => [`Category ${n}`, `श्रेणी ${n}`, `শ্রেণি ${n}`]),
  [
    "Weaving, dyeing, printing and embroidery — the largest branch of the archive, and the one with the most hands still in it.",
    "बुनाई, रंगाई, छपाई और कढ़ाई — संग्रह की सबसे बड़ी शाखा, और वह जिसमें आज भी सबसे अधिक हाथ लगे हैं।",
    "বোনা, রং করা, ছাপা আর সূচিকর্ম — সংগ্রহের সবচেয়ে বড় শাখা, এবং যেটিতে আজও সবচেয়ে বেশি হাত কাজ করে।"
  ],
  [
    "Silver, gold, bronze, brass, iron and copper, cast, beaten, engraved and inlaid.",
    "चाँदी, सोना, काँसा, पीतल, लोहा और ताँबा — ढाला, पीटा, उकेरा और जड़ा हुआ।",
    "রুপো, সোনা, ব্রোঞ্জ, পিতল, লোহা ও তামা — ঢালাই করা, পেটানো, খোদাই করা ও খচিত।"
  ],
  [
    "Carving, inlay and lattice, worked in marble, sandstone and soapstone.",
    "संगमरमर, बलुआ पत्थर और सेलखड़ी में नक्काशी, जड़ाई और जाली का काम।",
    "মার্বেল, বেলেপাথর ও সাবানপাথরে খোদাই, খচিত কাজ ও জালির কাজ।"
  ],
  [
    "Carving, turning, lacquer and marquetry, from toys to temple doors.",
    "खिलौनों से लेकर मंदिर के द्वारों तक — नक्काशी, खरादी, लाख का काम और काष्ठ-जड़ाई।",
    "খেলনা থেকে মন্দিরের দরজা পর্যন্ত — খোদাই, কুঁদের কাজ, গালার কাজ ও কাঠের খচিত কাজ।"
  ],
  [
    "Footwear and worked articles, tanned and finished by hand.",
    "जूते-चप्पल और गढ़ी हुई वस्तुएँ, जिनका चमड़ा हाथ से पकाया और सँवारा जाता है।",
    "জুতো ও নানা সামগ্রী, যার চামড়া হাতে পাকা ও পরিপাটি করা হয়।"
  ],
  [
    "Cane, bamboo, grass, leaf and reed — the crafts of what grows nearby.",
    "बेंत, बाँस, घास, पत्ते और सरकंडा — आसपास उगने वाली चीज़ों के शिल्प।",
    "বেত, বাঁশ, ঘাস, পাতা ও নলখাগড়া — আশেপাশে যা জন্মায়, তারই কারুশিল্প।"
  ],
  [
    "Terracotta and pottery, thrown, moulded and fired.",
    "टेराकोटा और मिट्टी के बर्तन — चाक पर गढ़े, साँचे में ढाले और पकाए हुए।",
    "পোড়ামাটি ও মৃৎপাত্র — চাকে গড়া, ছাঁচে ঢালা ও পোড়ানো।"
  ],
  [
    "Hand-made sheets, papier-mâché and the crafts built on them.",
    "हाथ से बना कागज़, पेपर-माशे और उन पर आधारित शिल्प।",
    "হাতে তৈরি কাগজ, পেপিয়ার-মাশে আর তার ওপর গড়ে ওঠা কারুশিল্প।"
  ],
  [
    "Folk painting, jewellery, bone and horn, lac, toys, instruments, glass and beads.",
    "लोक चित्रकला, आभूषण, हड्डी और सींग, लाख, खिलौने, वाद्य यंत्र, काँच और मनके।",
    "লোকচিত্র, গয়না, হাড় ও শিং, গালা, খেলনা, বাদ্যযন্ত্র, কাচ ও পুঁতি।"
  ],

  // ── Home: the showcases and the close ────────────────────────────────────
  ["What we study", "हम क्या अध्ययन करते हैं", "আমরা কী নিয়ে গবেষণা করি"],
  [
    "Each area brings a different method to the same question: how a practice survives contact with the present.",
    "हर क्षेत्र एक ही प्रश्न पर अलग पद्धति लेकर आता है: कोई परिपाटी वर्तमान के संपर्क में आकर कैसे बची रहती है।",
    "প্রতিটি ক্ষেত্র একই প্রশ্নে ভিন্ন পদ্ধতি নিয়ে আসে: বর্তমানের সংস্পর্শে এসে একটি রীতি কীভাবে টিকে থাকে।"
  ],
  ["All research areas", "सभी अनुसंधान क्षेत्र", "সব গবেষণার ক্ষেত্র"],
  ["Work in progress", "जारी कार्य", "চলমান কাজ"],
  ["All projects", "सभी परियोजनाएँ", "সব প্রকল্প"],
  ["Latest", "नवीनतम", "সাম্প্রতিক"],
  ["What is on", "क्या चल रहा है", "কী চলছে"],
  ["All events", "सभी कार्यक्रम", "সব অনুষ্ঠান"],
  [
    "There is a craft near you that nobody has recorded",
    "आपके आसपास कोई ऐसा शिल्प है जिसे किसी ने दर्ज नहीं किया",
    "আপনার কাছেই এমন একটি কারুশিল্প আছে, যা কেউ নথিভুক্ত করেননি"
  ],
  [
    "If you practise one, teach one, or know a workshop whose knowledge is not written down anywhere, we would like to hear from you. Collaboration, fieldwork and access requests all start the same way.",
    "यदि आप कोई शिल्प करते हैं, सिखाते हैं, या किसी ऐसे कार्यस्थल को जानते हैं जिसका ज्ञान कहीं लिखा नहीं है, तो हम आपसे सुनना चाहेंगे। सहयोग, क्षेत्र-कार्य और पहुँच के सभी अनुरोध इसी तरह शुरू होते हैं।",
    "আপনি যদি কোনও কারুশিল্পের চর্চা করেন, শেখান, অথবা এমন কোনও কর্মস্থলের কথা জানেন যার জ্ঞান কোথাও লেখা নেই, আমরা আপনার কথা শুনতে চাই। সহযোগিতা, ক্ষেত্রসমীক্ষা ও ব্যবহারের অনুমতির সব অনুরোধ একইভাবে শুরু হয়।"
  ],
  ["Write to the Centre", "केंद्र को लिखें", "কেন্দ্রকে লিখুন"],
  ["Read the research", "अनुसंधान पढ़ें", "গবেষণা পড়ুন"],
  ["Working with", "जिनके साथ हम काम करते हैं", "যাঁদের সঙ্গে আমরা কাজ করি"],

  // ── About ─────────────────────────────────────────────────────────────────
  ["Overview", "अवलोकन", "সংক্ষিপ্ত পরিচয়"],
  ["Vision", "दृष्टि", "দৃষ্টিভঙ্গি"],
  [
    "To create an inclusive, future-ready handicraft ecosystem in which traditional knowledge, design, research, technology and stakeholders are connected through a unified AI-assisted Digital Portal, enabling preservation, innovation, stronger artisan capabilities and wider access to knowledge, opportunities and support.",
    "एक समावेशी, भविष्य के लिए तैयार हस्तशिल्प पारिस्थितिकी तंत्र का निर्माण करना, जिसमें पारंपरिक ज्ञान, डिज़ाइन, अनुसंधान, प्रौद्योगिकी और सभी हितधारक एक एकीकृत एआई-सहायित डिजिटल पोर्टल के माध्यम से जुड़े हों, जिससे संरक्षण, नवाचार, कारीगरों की सुदृढ़ क्षमताएँ और ज्ञान, अवसरों तथा सहायता तक व्यापक पहुँच संभव हो।",
    "একটি অন্তর্ভুক্তিমূলক, ভবিষ্যতের জন্য প্রস্তুত হস্তশিল্প বাস্তুতন্ত্র গড়ে তোলা, যেখানে প্রথাগত জ্ঞান, ডিজাইন, গবেষণা, প্রযুক্তি ও সংশ্লিষ্ট সকল পক্ষ একটি সমন্বিত এআই-সহায়ক ডিজিটাল পোর্টালের মাধ্যমে যুক্ত থাকবে, এবং তার ফলে সংরক্ষণ, উদ্ভাবন, কারিগরদের বর্ধিত সক্ষমতা আর জ্ঞান, সুযোগ ও সহায়তায় বৃহত্তর প্রবেশাধিকার সম্ভব হবে।"
  ],
  ["Mission", "मिशन", "লক্ষ্য"],
  [
    "To develop and integrate craft documentation, improved tools and processes, digital repositories, AI-enabled learning, design support, institutional knowledge and market linkages within a unified digital platform that strengthens artisans, sustains craft traditions and supports responsible, scalable innovation across India's handicraft sector.",
    "शिल्प प्रलेखन, उन्नत उपकरणों और प्रक्रियाओं, डिजिटल भंडारों, एआई-सक्षम शिक्षण, डिज़ाइन सहायता, संस्थागत ज्ञान और बाज़ार संपर्कों को एक एकीकृत डिजिटल प्लेटफ़ॉर्म में विकसित और समेकित करना, जो कारीगरों को सशक्त करे, शिल्प परंपराओं को बनाए रखे और भारत के पूरे हस्तशिल्प क्षेत्र में ज़िम्मेदार, विस्तार-योग्य नवाचार को बढ़ावा दे।",
    "কারুশিল্পের নথিভুক্তি, উন্নত সরঞ্জাম ও প্রক্রিয়া, ডিজিটাল ভান্ডার, এআই-সক্ষম শিক্ষা, ডিজাইন-সহায়তা, প্রাতিষ্ঠানিক জ্ঞান ও বাজার-সংযোগকে একটি সমন্বিত ডিজিটাল প্ল্যাটফর্মে গড়ে তোলা ও একত্র করা, যা কারিগরদের শক্তিশালী করবে, কারুশিল্পের ঐতিহ্য টিকিয়ে রাখবে এবং ভারতের সমগ্র হস্তশিল্প ক্ষেত্রে দায়িত্বশীল ও সম্প্রসারণযোগ্য উদ্ভাবনে সহায়তা করবে।"
  ],
  ["Everyone at the Centre", "केंद्र के सभी लोग", "কেন্দ্রের সবাই"],
  ["How we got here", "हम यहाँ तक कैसे पहुँचे", "আমরা এখানে কীভাবে পৌঁছলাম"],
  ["A centre built around a question.", "एक प्रश्न के इर्द-गिर्द बना केंद्र।", "একটি প্রশ্নকে ঘিরে গড়ে ওঠা কেন্দ্র।"],
  [
    "How does a practice that was never written down survive contact with the present?",
    "जो परिपाटी कभी लिखी ही नहीं गई, वह वर्तमान के संपर्क में आकर कैसे बची रहे?",
    "যে রীতি কখনও লিখে রাখা হয়নি, বর্তমানের সংস্পর্শে এসে তা কীভাবে টিকে থাকবে?"
  ],
  ["Our research", "हमारा अनुसंधान", "আমাদের গবেষণা"],
  [
    "Research, design and traditional knowledge, in one place.",
    "अनुसंधान, डिज़ाइन और पारंपरिक ज्ञान, एक ही स्थान पर।",
    "গবেষণা, ডিজাইন ও প্রথাগত জ্ঞান, একই স্থানে।"
  ],
  [
    `Supported by the Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India, the ${CENTRE} at IIT Kharagpur brings together research, technology, design and traditional knowledge to strengthen India's handicraft ecosystem.`,
    `विकास आयुक्त (हस्तशिल्प) कार्यालय, वस्त्र मंत्रालय, भारत सरकार द्वारा समर्थित, आईआईटी खड़गपुर स्थित ${CENTRE} अनुसंधान, प्रौद्योगिकी, डिज़ाइन और पारंपरिक ज्ञान को एक साथ लाता है, ताकि भारत के हस्तशिल्प पारिस्थितिकी तंत्र को सुदृढ़ किया जा सके।`,
    `উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয়, বস্ত্র মন্ত্রক, ভারত সরকারের সহায়তায়, আইআইটি খড়্গপুরের ${CENTRE} গবেষণা, প্রযুক্তি, ডিজাইন ও প্রথাগত জ্ঞানকে একত্র করে, যাতে ভারতের হস্তশিল্প বাস্তুতন্ত্রকে মজবুত করা যায়।`
  ],
  [
    "Its work runs from documentation, improved tools and processes and digital repositories to AI-enabled learning, design support and market-linked innovation, joined in a unified AI-assisted Digital Portal. The Centre was initiated in March 2026.",
    "इसका कार्य प्रलेखन, उन्नत उपकरणों और प्रक्रियाओं तथा डिजिटल भंडारों से लेकर एआई-सक्षम शिक्षण, डिज़ाइन सहायता और बाज़ार से जुड़े नवाचार तक फैला है, और ये सभी एक एकीकृत एआई-सहायित डिजिटल पोर्टल में एक साथ जुड़े हैं। केंद्र की शुरुआत मार्च 2026 में हुई।",
    "এর কাজের পরিসর নথিভুক্তি, উন্নত সরঞ্জাম ও প্রক্রিয়া এবং ডিজিটাল ভান্ডার থেকে এআই-সক্ষম শিক্ষা, ডিজাইন-সহায়তা ও বাজারমুখী উদ্ভাবন পর্যন্ত বিস্তৃত, আর এই সবকিছু একটি সমন্বিত এআই-সহায়ক ডিজিটাল পোর্টালে একসঙ্গে যুক্ত। কেন্দ্রটির সূচনা হয় 2026 সালের মার্চে।"
  ],
  ["Supported by", "समर्थक संस्था", "সহায়তাকারী প্রতিষ্ঠান"],
  [
    "Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India",
    "विकास आयुक्त (हस्तशिल्प) कार्यालय, वस्त्र मंत्रालय, भारत सरकार",
    "উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয়, বস্ত্র মন্ত্রক, ভারত সরকার"
  ],
  [
    `It promotes the growth, sustainability and competitiveness of India's handicraft sector, and has sponsored the ${CENTRE} at IIT Kharagpur to develop a unified, AI-enabled ecosystem integrating research, technology, design, knowledge, artisan support and market development.`,
    `यह भारत के हस्तशिल्प क्षेत्र की वृद्धि, स्थिरता और प्रतिस्पर्धात्मकता को बढ़ावा देता है, और इसने अनुसंधान, प्रौद्योगिकी, डिज़ाइन, ज्ञान, कारीगर सहायता और बाज़ार विकास को समेकित करने वाला एक एकीकृत, एआई-सक्षम पारिस्थितिकी तंत्र विकसित करने के लिए आईआईटी खड़गपुर स्थित ${CENTRE} को प्रायोजित किया है।`,
    `এই কার্যালয় ভারতের হস্তশিল্প ক্ষেত্রের বৃদ্ধি, স্থিতিশীলতা ও প্রতিযোগিতার সক্ষমতা বাড়াতে কাজ করে, এবং গবেষণা, প্রযুক্তি, ডিজাইন, জ্ঞান, কারিগর-সহায়তা ও বাজার উন্নয়নকে একত্র করে একটি সমন্বিত, এআই-সক্ষম বাস্তুতন্ত্র গড়ে তোলার জন্য আইআইটি খড়্গপুরের ${CENTRE}-কে পৃষ্ঠপোষকতা করেছে।`
  ],
  ["The people responsible for the Centre", "केंद्र के लिए उत्तरदायी लोग", "কেন্দ্রের দায়িত্বে থাকা মানুষেরা"],

  // ── About: the questions and answers (scripts/fix-content-2026-12-24.ts shows the block) ──
  ["Questions and answers", "प्रश्न और उत्तर", "প্রশ্ন ও উত্তর"],
  [`What is the ${CENTRE}?`, `${CENTRE} क्या है?`, `${CENTRE} কী?`],
  [
    "A Centre of Excellence at the Indian Institute of Technology Kharagpur, set up as an initiative of the Office of the Development Commissioner (Handicrafts), Ministry of Textiles. It documents and studies India's craft traditions — how things are made, the tools artisans use and the science behind them — and brings artisans and researchers together in its workshops.",
    "भारतीय प्रौद्योगिकी संस्थान खड़गपुर स्थित एक Centre of Excellence, जो विकास आयुक्त (हस्तशिल्प) कार्यालय, वस्त्र मंत्रालय की पहल के रूप में स्थापित हुआ है। यह भारत की शिल्प परंपराओं का प्रलेखन और अध्ययन करता है — वस्तुएँ कैसे बनती हैं, कारीगर किन उपकरणों का उपयोग करते हैं और उनके पीछे का विज्ञान क्या है — और अपनी कार्यशालाओं में कारीगरों और शोधकर्ताओं को एक साथ लाता है।",
    "ভারতীয় প্রযুক্তিবিদ্যা প্রতিষ্ঠান খড়্গপুরের একটি Centre of Excellence, যা বস্ত্র মন্ত্রকের উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয়ের উদ্যোগে গড়ে উঠেছে। এটি ভারতের কারুশিল্পের ঐতিহ্য নথিভুক্ত করে ও অধ্যয়ন করে — জিনিস কীভাবে তৈরি হয়, কারিগরেরা কোন সরঞ্জাম ব্যবহার করেন এবং সেগুলির পেছনের বিজ্ঞান — এবং নিজের কর্মশালাগুলিতে কারিগর ও গবেষকদের একত্র করে।"
  ],
  ["What does the Centre research?", "केंद्र किस विषय पर अनुसंधान करता है?", "কেন্দ্রটি কী নিয়ে গবেষণা করে?"],
  [
    "Its work falls into three research areas: Craft Process and Traditional Knowledge Documentation; Toolkit Research, Assessment and Augmentation; and Science and Technology Behind Craft. Each has its own page under Research, with the projects and publications that belong to it.",
    "इसका काम तीन अनुसंधान क्षेत्रों में बँटा है: शिल्प प्रक्रिया और पारंपरिक ज्ञान का प्रलेखन; टूलकिट अनुसंधान, मूल्यांकन और संवर्धन; और शिल्प के पीछे का विज्ञान और प्रौद्योगिकी। ‘अनुसंधान’ के अंतर्गत हर क्षेत्र का अपना पृष्ठ है, जिसमें उससे जुड़ी परियोजनाएँ और प्रकाशन हैं।",
    "এর কাজ তিনটি গবেষণার ক্ষেত্রে বিভক্ত: কারুশিল্পের প্রক্রিয়া ও প্রথাগত জ্ঞানের নথিভুক্তি; টুলকিট গবেষণা, মূল্যায়ন ও সংবর্ধন; এবং কারুশিল্পের পেছনের বিজ্ঞান ও প্রযুক্তি। ‘গবেষণা’-র অধীনে প্রতিটি ক্ষেত্রের নিজস্ব পাতা আছে, যেখানে তার প্রকল্প ও প্রকাশনাগুলি রয়েছে।"
  ],
  ["Where is the Centre?", "केंद्र कहाँ है?", "কেন্দ্রটি কোথায়?"],
  [
    "In the ABIF Building on the campus of IIT Kharagpur, Kharagpur, West Bengal 721302, India. The Contact page has a map.",
    "आईआईटी खड़गपुर परिसर के एबीआईएफ भवन में, खड़गपुर, पश्चिम बंगाल 721302, भारत। ‘संपर्क’ पृष्ठ पर मानचित्र दिया गया है।",
    "আইআইটি খড়্গপুর ক্যাম্পাসের এবিআইএফ ভবনে, খড়্গপুর, পশ্চিমবঙ্গ 721302, ভারত। ‘যোগাযোগ’ পাতায় একটি মানচিত্র আছে।"
  ],
  ["How can I get in touch?", "संपर्क कैसे करें?", "কীভাবে যোগাযোগ করব?"],
  [
    "Write to craftkgp.ai.coe@gmail.com, or use the form on the Contact page. The Centre is also on Instagram, Facebook and YouTube.",
    "craftkgp.ai.coe@gmail.com पर लिखें, या ‘संपर्क’ पृष्ठ पर दिए गए फ़ॉर्म का उपयोग करें। केंद्र Instagram, Facebook और YouTube पर भी है।",
    "craftkgp.ai.coe@gmail.com-এ লিখুন, অথবা ‘যোগাযোগ’ পাতার ফর্মটি ব্যবহার করুন। কেন্দ্রটি Instagram, Facebook ও YouTube-এও আছে।"
  ],
  [
    "Where can I read the Centre's reports?",
    "केंद्र की रिपोर्टें कहाँ पढ़ी जा सकती हैं?",
    "কেন্দ্রের প্রতিবেদন কোথায় পড়া যাবে?"
  ],
  [
    "Under Research, on the Publications page, which lists the workshop reports, booklets and the Centre's other publications.",
    "‘अनुसंधान’ के अंतर्गत, ‘प्रकाशन’ पृष्ठ पर, जहाँ कार्यशाला रिपोर्टें, पुस्तिकाएँ और केंद्र के अन्य प्रकाशन सूचीबद्ध हैं।",
    "‘গবেষণা’-র অধীনে ‘প্রকাশনা’ পাতায়, যেখানে কর্মশালার প্রতিবেদন, পুস্তিকা ও কেন্দ্রের অন্যান্য প্রকাশনার তালিকা আছে।"
  ],

  // ── Contact (the blocks the seed gives the page) ─────────────────────────
  ["Get in touch", "संपर्क करें", "যোগাযোগ করুন"],
  [
    "General enquiries, collaboration proposals, press and admissions.",
    "सामान्य पूछताछ, सहयोग के प्रस्ताव, प्रेस और प्रवेश।",
    "সাধারণ জিজ্ঞাসা, সহযোগিতার প্রস্তাব, সংবাদমাধ্যম ও ভর্তি।"
  ],
  ["Send a message", "संदेश भेजें", "বার্তা পাঠান"],
  [
    "Enquiries about collaboration, fieldwork access, teaching and the use of archive material all begin here. Say which it is and include enough detail for us to send it to the right person.",
    "सहयोग, क्षेत्र-कार्य में भागीदारी, शिक्षण और संग्रह-सामग्री के उपयोग से जुड़ी सभी पूछताछ यहीं से शुरू होती है। बताएँ कि आपकी पूछताछ किस बारे में है, और इतना विवरण दें कि हम उसे सही व्यक्ति तक पहुँचा सकें।",
    "সহযোগিতা, ক্ষেত্রসমীক্ষায় অংশগ্রহণ, শিক্ষাদান ও সংগ্রহের উপকরণ ব্যবহার — সব জিজ্ঞাসা এখান থেকেই শুরু হয়। কোন বিষয়ে লিখছেন তা জানান, এবং যথেষ্ট বিবরণ দিন, যাতে আমরা সঠিক মানুষের কাছে পাঠাতে পারি।"
  ],
  [
    "Thank you. Your message has reached us and we will reply by email.",
    "धन्यवाद। आपका संदेश हम तक पहुँच गया है और हम ईमेल से उत्तर देंगे।",
    "ধন্যবাদ। আপনার বার্তা আমাদের কাছে পৌঁছেছে এবং আমরা ইমেলে উত্তর দেব।"
  ],
  ["Find us", "हमारा पता", "আমাদের ঠিকানা"],

  // ── The Privacy page (scripts/content-2026-12-26-privacy-page.ts runs first) ─
  ["Privacy", "निजता", "গোপনীয়তা"],
  [
    "What the Centre's website collects, why, who handles it, how long it is kept and what you can ask.",
    "केंद्र की वेबसाइट क्या एकत्र करती है, क्यों, उसे कौन सँभालता है, वह कितने समय तक रखा जाता है और आप क्या अनुरोध कर सकते हैं।",
    "কেন্দ্রের ওয়েবসাইট কী সংগ্রহ করে, কেন, কে তা পরিচালনা করে, কত দিন রাখা হয় এবং আপনি কী অনুরোধ করতে পারেন।"
  ],
  ["What this site keeps, and why", "यह साइट क्या रखती है, और क्यों", "এই সাইট কী রাখে, এবং কেন"],
  [
    "This notice covers aicraft.iitkgp.ac.in, the website of the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform at IIT Kharagpur. It sets out what the site collects, why, who handles it, how long it is kept and what you can ask.",
    "यह सूचना aicraft.iitkgp.ac.in पर लागू होती है, जो आईआईटी खड़गपुर स्थित Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform की वेबसाइट है। इसमें बताया गया है कि साइट क्या एकत्र करती है, क्यों, उसे कौन सँभालता है, वह कितने समय तक रखा जाता है और आप क्या अनुरोध कर सकते हैं।",
    "এই বিজ্ঞপ্তি aicraft.iitkgp.ac.in-এর ক্ষেত্রে প্রযোজ্য, যা আইআইটি খড়্গপুরের Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-এর ওয়েবসাইট। সাইটটি কী সংগ্রহ করে, কেন, কে তা পরিচালনা করে, কত দিন রাখা হয় এবং আপনি কী অনুরোধ করতে পারেন — তা এখানে বলা হয়েছে।"
  ],
  ["In short", "संक्षेप में", "সংক্ষেপে"],
  [
    "Reading the site needs no account, and what you read is not tied to you.",
    "साइट पढ़ने के लिए किसी खाते की आवश्यकता नहीं है, और आप जो पढ़ते हैं वह आपसे जोड़ा नहीं जाता।",
    "সাইট পড়তে কোনও অ্যাকাউন্ট লাগে না, আর আপনি যা পড়েন তা আপনার সঙ্গে যুক্ত করা হয় না।"
  ],
  [
    "There is no advertising, no tracking across sites and no outside analytics service.",
    "यहाँ कोई विज्ञापन नहीं है, एक साइट से दूसरी साइट तक कोई ट्रैकिंग नहीं है और कोई बाहरी एनालिटिक्स सेवा नहीं है।",
    "এখানে কোনও বিজ্ঞাপন নেই, এক সাইট থেকে আরেক সাইটে কোনও ট্র্যাকিং নেই, এবং বাইরের কোনও অ্যানালিটিক্স পরিষেবা নেই।"
  ],
  [
    "The site keeps what you give it — an email address for the newsletter, a message, an event registration — and, for security, a record of some of the requests made to it.",
    "साइट वह रखती है जो आप उसे देते हैं — न्यूज़लेटर के लिए ईमेल पता, कोई संदेश, किसी कार्यक्रम का पंजीकरण — और सुरक्षा के लिए, साइट पर आए कुछ अनुरोधों का अभिलेख।",
    "আপনি সাইটকে যা দেন, সাইট তা রাখে — নিউজলেটারের জন্য একটি ইমেল ঠিকানা, একটি বার্তা, কোনও অনুষ্ঠানের নিবন্ধন — এবং নিরাপত্তার জন্য, সাইটে আসা কিছু অনুরোধের নথি।"
  ],
  [
    "None of it is sold. It is shared only with the companies that run the site for the Centre, listed below, and with IIT Kharagpur or the authorities where their rules or the law require it.",
    "इसमें से कुछ भी बेचा नहीं जाता। यह केवल उन कंपनियों के साथ साझा किया जाता है जो केंद्र के लिए साइट चलाती हैं (नीचे सूचीबद्ध), और आईआईटी खड़गपुर या प्राधिकारियों के साथ, जहाँ उनके नियमों या कानून के तहत ऐसा करना आवश्यक हो।",
    "এর কিছুই বিক্রি করা হয় না। এটি কেবল সেই সংস্থাগুলির সঙ্গে ভাগ করা হয়, যেগুলি কেন্দ্রের হয়ে সাইটটি চালায় (নিচে তাদের তালিকা দেওয়া হয়েছে), এবং আইআইটি খড়্গপুর বা কর্তৃপক্ষের সঙ্গে, যেখানে তাদের নিয়ম বা আইন অনুযায়ী তা আবশ্যক।"
  ],
  ["The newsletter", "न्यूज़लेटर", "নিউজলেটার"],
  [
    "Signing up stores your email address, the language and page you signed up from, the words you agreed to and when, and the internet address and browser you used.",
    "सदस्यता लेने पर आपका ईमेल पता, जिस भाषा में और जिस पृष्ठ से आपने सदस्यता ली, जिन शब्दों पर आपने सहमति दी और कब दी, तथा आपके द्वारा उपयोग किया गया इंटरनेट पता और ब्राउज़र सहेजे जाते हैं।",
    "সদস্য হলে আপনার ইমেল ঠিকানা, যে ভাষায় ও যে পাতা থেকে সদস্য হয়েছেন, যে বয়ানে সম্মতি দিয়েছেন ও কখন দিয়েছেন, এবং আপনার ব্যবহৃত ইন্টারনেট ঠিকানা ও ব্রাউজার সংরক্ষিত হয়।"
  ],
  [
    "Nothing is sent until you confirm. You get one email with a link, which works once and expires after 72 hours.",
    "जब तक आप पुष्टि नहीं करते, कुछ नहीं भेजा जाता। आपको एक ईमेल मिलता है, जिसमें एक लिंक होता है; वह लिंक एक बार काम करता है और 72 घंटे बाद उसकी अवधि समाप्त हो जाती है।",
    "আপনি নিশ্চিত না করা পর্যন্ত কিছুই পাঠানো হয় না। আপনাকে একটি ইমেল পাঠানো হয়, তাতে একটি লিংক থাকে; লিংকটি একবার কাজ করে এবং 72 ঘণ্টা পরে তার মেয়াদ ফুরিয়ে যায়।"
  ],
  [
    "Every issue has a link that stops them in one click, without signing in. You get one email confirming that you have left.",
    "हर अंक में एक लिंक होता है, जो साइन इन किए बिना एक क्लिक में न्यूज़लेटर बंद कर देता है। आपको एक ईमेल मिलता है, जिसमें पुष्टि की जाती है कि आपके लिए न्यूज़लेटर बंद कर दिया गया है।",
    "প্রতিটি সংখ্যায় একটি লিংক থাকে, যা সাইন ইন না করেই এক ক্লিকে নিউজলেটার বন্ধ করে দেয়। আপনাকে একটি ইমেল পাঠানো হয়, যাতে নিশ্চিত করা হয় যে আপনার জন্য নিউজলেটার বন্ধ করা হয়েছে।"
  ],
  [
    "The newsletter is sent through Amazon's email service from newsletter@aicraft.iitkgp.ac.in. It carries no tracking images, and its links are not rewritten to count clicks. If mail to an address bounces for good, or is reported as spam, Amazon tells the site and nothing more is sent to it.",
    "न्यूज़लेटर Amazon की ईमेल सेवा के माध्यम से newsletter@aicraft.iitkgp.ac.in से भेजा जाता है। इसमें कोई ट्रैकिंग चित्र नहीं होते, और क्लिक गिनने के लिए इसके लिंक बदले नहीं जाते। यदि किसी पते पर भेजी गई मेल स्थायी रूप से लौट आती है, या उसे स्पैम चिह्नित किया जाता है, तो Amazon साइट को सूचित करता है और उस पते पर आगे कुछ नहीं भेजा जाता।",
    "নিউজলেটারটি Amazon-এর ইমেল পরিষেবার মাধ্যমে newsletter@aicraft.iitkgp.ac.in থেকে পাঠানো হয়। এতে কোনও ট্র্যাকিং ছবি থাকে না, এবং ক্লিক গোনার জন্য এর লিংক বদলানো হয় না। কোনও ঠিকানায় পাঠানো মেল স্থায়ীভাবে ফিরে এলে, বা সেটিকে স্প্যাম হিসেবে চিহ্নিত করা হলে, Amazon সাইটকে জানায় এবং সেই ঠিকানায় আর কিছু পাঠানো হয় না।"
  ],
  [
    "When you leave, your record is kept, marked as left, so that you are not added back by mistake. At present it still holds the details above.",
    "न्यूज़लेटर बंद करने पर आपका अभिलेख रखा जाता है और उस पर अंकित रहता है कि आपने न्यूज़लेटर बंद करने के लिए कहा था, ताकि आपको गलती से फिर सूची में न जोड़ा जाए। फ़िलहाल उसमें ऊपर बताए गए विवरण अब भी बने रहते हैं।",
    "নিউজলেটার বন্ধ করলে আপনার নথি রেখে দেওয়া হয়, তাতে চিহ্নিত থাকে যে আপনি নিউজলেটার বন্ধ করতে বলেছিলেন, যাতে ভুল করে আপনাকে আবার তালিকায় জুড়ে দেওয়া না হয়। আপাতত তাতে ওপরের বিবরণগুলি এখনও থেকে যায়।"
  ],
  ["Messages and event registrations", "संदेश और कार्यक्रम पंजीकरण", "বার্তা ও অনুষ্ঠানের নিবন্ধন"],
  [
    "The contact form stores your name, email address and message, any organisation, phone number and subject you add, and the internet address and browser you used. An automatic check scores each message for spam. Messages are read by the Centre's editors in the site's own inbox; the form sends no email.",
    "संपर्क फ़ॉर्म आपका नाम, ईमेल पता और संदेश, आपके द्वारा जोड़ी गई कोई संस्था, फ़ोन नंबर और विषय, तथा आपके द्वारा उपयोग किया गया इंटरनेट पता और ब्राउज़र सहेजता है। एक स्वचालित जाँच हर संदेश को स्पैम की दृष्टि से अंक देती है। संदेश केंद्र के संपादक साइट के अपने इनबॉक्स में पढ़ते हैं; फ़ॉर्म कोई ईमेल नहीं भेजता।",
    "যোগাযোগ ফর্মের মাধ্যমে আপনার নাম, ইমেল ঠিকানা ও বার্তা, আপনি যোগ করলে প্রতিষ্ঠান, ফোন নম্বর ও বিষয়, এবং আপনার ব্যবহৃত ইন্টারনেট ঠিকানা ও ব্রাউজার সংরক্ষিত হয়। একটি স্বয়ংক্রিয় যাচাই প্রতিটি বার্তাকে স্প্যামের সম্ভাবনা অনুযায়ী নম্বর দেয়। কেন্দ্রের সম্পাদকেরা সাইটের নিজস্ব ইনবক্সে বার্তাগুলি পড়েন; ফর্মটি কোনও ইমেল পাঠায় না।"
  ],
  [
    "Registering for an event stores your name and email address, the organisation, phone number and note the form asks for, and sends you one email confirming it. The Centre uses these to run the event and to issue certificates.",
    "किसी कार्यक्रम के लिए पंजीकरण करने पर आपका नाम और ईमेल पता, तथा फ़ॉर्म में माँगी गई संस्था, फ़ोन नंबर और टिप्पणी सहेजे जाते हैं, और आपको इसकी पुष्टि का एक ईमेल भेजा जाता है। केंद्र इनका उपयोग कार्यक्रम चलाने और प्रमाणपत्र जारी करने के लिए करता है।",
    "কোনও অনুষ্ঠানে নিবন্ধন করলে আপনার নাম ও ইমেল ঠিকানা, এবং ফর্মে চাওয়া প্রতিষ্ঠান, ফোন নম্বর ও মন্তব্য সংরক্ষিত হয়, আর আপনাকে তা নিশ্চিত করে একটি ইমেল পাঠানো হয়। কেন্দ্র এগুলি অনুষ্ঠান আয়োজন ও শংসাপত্র দেওয়ার জন্য ব্যবহার করে।"
  ],
  [
    "A note of each message and each registration, with your name, email address, internet address and browser, also goes into the site's activity record, described below.",
    "हर संदेश और हर पंजीकरण का एक नोट, आपके नाम, ईमेल पते, इंटरनेट पते और ब्राउज़र के साथ, साइट के गतिविधि अभिलेख में भी जाता है, जिसका वर्णन नीचे है।",
    "প্রতিটি বার্তা ও প্রতিটি নিবন্ধনের একটি নোট, আপনার নাম, ইমেল ঠিকানা, ইন্টারনেট ঠিকানা ও ব্রাউজারসহ, সাইটের কার্যকলাপের নথিতেও যায়, যার বিবরণ নিচে আছে।"
  ],
  [
    "If you email the Centre directly, your message is kept in its Gmail inbox, run by Google.",
    "यदि आप केंद्र को सीधे ईमेल करते हैं, तो आपका संदेश उसके Gmail इनबॉक्स में रखा जाता है, जिसे Google चलाता है।",
    "আপনি সরাসরি কেন্দ্রকে ইমেল করলে, আপনার বার্তা তার Gmail ইনবক্সে থাকে, যা Google চালায়।"
  ],
  ["Editors", "संपादक", "সম্পাদক"],
  [
    "People who edit the site sign in to its studio with a password, or with a Google, Microsoft or Yahoo account. The studio keeps their name, email address and role. A password is stored only as a one-way hash. Two-step sign-in, when turned on, keeps an encrypted secret and hashed recovery codes.",
    "साइट का संपादन करने वाले लोग उसके स्टूडियो में पासवर्ड से, या Google, Microsoft या Yahoo खाते से साइन इन करते हैं। स्टूडियो उनका नाम, ईमेल पता और भूमिका रखता है। पासवर्ड केवल एकतरफ़ा हैश के रूप में सहेजा जाता है। दो-चरणीय साइन इन चालू होने पर एक एन्क्रिप्टेड गुप्त कुंजी और हैश किए गए रिकवरी कोड रखे जाते हैं।",
    "যাঁরা সাইট সম্পাদনা করেন, তাঁরা পাসওয়ার্ড দিয়ে, অথবা Google, Microsoft বা Yahoo অ্যাকাউন্ট দিয়ে এর স্টুডিওতে সাইন ইন করেন। স্টুডিও তাঁদের নাম, ইমেল ঠিকানা ও ভূমিকা রাখে। পাসওয়ার্ড কেবল একমুখী হ্যাশ হিসেবে সংরক্ষিত হয়। দুই-ধাপের সাইন ইন চালু থাকলে একটি এনক্রিপ্ট করা গোপন চাবি এবং হ্যাশ করা পুনরুদ্ধার কোড রাখা হয়।"
  ],
  [
    "Signing in with Google, Microsoft or Yahoo gives the site the account's email address and an account number from that company.",
    "Google, Microsoft या Yahoo से साइन इन करने पर साइट को उस कंपनी से खाते का ईमेल पता और एक खाता संख्या मिलती है।",
    "Google, Microsoft বা Yahoo দিয়ে সাইন ইন করলে সাইটটি সেই সংস্থার কাছ থেকে অ্যাকাউন্টের ইমেল ঠিকানা ও একটি অ্যাকাউন্ট নম্বর পায়।"
  ],
  [
    "Each sign-in records the internet address and browser used, and is removed seven days after it ends. Every sign-in attempt, and every change an editor makes, also goes into the activity record, with the email address and internet address used.",
    "हर साइन इन में उपयोग किया गया इंटरनेट पता और ब्राउज़र दर्ज होता है, और साइन इन समाप्त होने के सात दिन बाद उसे हटा दिया जाता है। साइन इन का हर प्रयास, और संपादक का हर बदलाव, उपयोग किए गए ईमेल पते और इंटरनेट पते के साथ, गतिविधि अभिलेख में भी जाता है।",
    "প্রতিটি সাইন ইনে ব্যবহৃত ইন্টারনেট ঠিকানা ও ব্রাউজার নথিভুক্ত হয়, এবং সাইন ইন শেষ হওয়ার সাত দিন পরে তা মুছে ফেলা হয়। সাইন ইনের প্রতিটি চেষ্টা, এবং সম্পাদকের প্রতিটি পরিবর্তন, ব্যবহৃত ইমেল ঠিকানা ও ইন্টারনেট ঠিকানাসহ, কার্যকলাপের নথিতেও যায়।"
  ],
  [
    "When an editor's account is erased, its personal details are cleared and its sign-ins ended. Its entries in the activity record remain.",
    "किसी संपादक का खाता मिटाए जाने पर उसके व्यक्तिगत विवरण हटा दिए जाते हैं और उसके साइन इन समाप्त कर दिए जाते हैं। गतिविधि अभिलेख में उसकी प्रविष्टियाँ बनी रहती हैं।",
    "কোনও সম্পাদকের অ্যাকাউন্ট মুছে ফেলা হলে তার ব্যক্তিগত বিবরণ সরিয়ে দেওয়া হয় এবং তার সাইন ইনগুলি শেষ করা হয়। কার্যকলাপের নথিতে তার এন্ট্রিগুলি থেকে যায়।"
  ],
  ["Security records and counts", "सुरक्षा अभिलेख और गिनती", "নিরাপত্তার নথি ও গণনা"],
  [
    "The activity record notes who signed in or changed what, and when, with the internet address and browser used, along with each contact message and event registration. The Centre keeps it so that it can always say who did what. At present nothing in it is deleted.",
    "गतिविधि अभिलेख में दर्ज होता है कि किसने कब साइन इन किया या क्या बदला, उपयोग किए गए इंटरनेट पते और ब्राउज़र के साथ, और साथ ही हर संपर्क संदेश और कार्यक्रम पंजीकरण। केंद्र इसे इसलिए रखता है ताकि वह हमेशा बता सके कि किसने क्या किया। फ़िलहाल इसमें से कुछ भी हटाया नहीं जाता।",
    "কার্যকলাপের নথিতে লেখা থাকে কে কখন সাইন ইন করেছেন বা কী বদলেছেন, ব্যবহৃত ইন্টারনেট ঠিকানা ও ব্রাউজারসহ, এবং সঙ্গে প্রতিটি যোগাযোগ-বার্তা ও অনুষ্ঠানের নিবন্ধন। কেন্দ্র এটি রাখে, যাতে সবসময় বলা যায় কে কী করেছেন। আপাতত এর কিছুই মোছা হয় না।"
  ],
  [
    "The request log notes every request to the studio and to sign-in, and any request to the public site that fails or is refused: the time, the address requested, the result, the internet address and browser, and the account of a signed-in editor. These records are kept for at least 90 days, as IIT Kharagpur's hosting terms require. At present they are not deleted after that, and a copy is archived each night to the site's storage.",
    "अनुरोध लॉग में स्टूडियो और साइन इन से जुड़ा हर अनुरोध, और सार्वजनिक साइट का हर वह अनुरोध दर्ज होता है जो विफल होता है या अस्वीकार किया जाता है: समय, माँगा गया पता, परिणाम, इंटरनेट पता और ब्राउज़र, और साइन इन किए हुए संपादक का खाता। ये अभिलेख कम से कम 90 दिन तक रखे जाते हैं, जैसा कि आईआईटी खड़गपुर की होस्टिंग शर्तों के तहत आवश्यक है। फ़िलहाल इसके बाद भी इन्हें हटाया नहीं जाता, और हर रात इनकी एक प्रति साइट के भंडारण में संग्रहीत की जाती है।",
    "অনুরোধের লগে স্টুডিও ও সাইন ইনের প্রতিটি অনুরোধ, এবং সর্বজনীন সাইটে আসা যে কোনও অনুরোধ, যা ব্যর্থ হয় বা ফিরিয়ে দেওয়া হয়, নথিভুক্ত হয়: সময়, চাওয়া ঠিকানা, ফলাফল, ইন্টারনেট ঠিকানা ও ব্রাউজার, এবং সাইন ইন করা সম্পাদকের অ্যাকাউন্ট। আইআইটি খড়্গপুরের হোস্টিং শর্তে যেমন আবশ্যক, সেই অনুযায়ী এই নথিগুলি অন্তত 90 দিন রাখা হয়। আপাতত তার পরেও এগুলি মোছা হয় না, এবং প্রতি রাতে এগুলির একটি প্রতিলিপি সাইটের সংরক্ষণাগারে রাখা হয়।"
  ],
  [
    "To slow down floods of requests, the site counts requests from each internet address for a short time. For the newsletter form the count is kept in the database under a one-way code, and old counts are cleared each night.",
    "अनुरोधों की बाढ़ को धीमा करने के लिए साइट हर इंटरनेट पते से आए अनुरोधों को थोड़े समय तक गिनती है। न्यूज़लेटर फ़ॉर्म के लिए यह गिनती डेटाबेस में एक एकतरफ़ा कोड के अंतर्गत रखी जाती है, और पुरानी गिनतियाँ हर रात हटा दी जाती हैं।",
    "অনুরোধের ঢল কমাতে সাইটটি অল্প সময়ের জন্য প্রতিটি ইন্টারনেট ঠিকানা থেকে আসা অনুরোধ গোনে। নিউজলেটার ফর্মের ক্ষেত্রে এই গণনা ডেটাবেসে একটি একমুখী কোডের অধীনে রাখা হয়, এবং পুরোনো গণনা প্রতি রাতে মুছে ফেলা হয়।"
  ],
  [
    "The site counts views of news articles and downloads of files by day, page and country. The country comes from Vercel, which works it out from your internet address; the address itself is not kept, and no cookie is used. Searches are counted by day, with the words searched for and how many results they found, and nothing about who searched.",
    "साइट समाचार लेखों के देखे जाने और फ़ाइलों के डाउनलोड को दिन, पृष्ठ और देश के अनुसार गिनती है। देश की जानकारी Vercel से आती है, जो उसे आपके इंटरनेट पते से निकालता है; पता स्वयं नहीं रखा जाता, और किसी कुकी का उपयोग नहीं होता। खोजों को दिन के अनुसार गिना जाता है, खोजे गए शब्दों और मिले परिणामों की संख्या के साथ, और खोजने वाले के बारे में कुछ भी दर्ज नहीं किया जाता।",
    "সাইটটি সংবাদ-নিবন্ধ দেখার এবং ফাইল ডাউনলোডের সংখ্যা দিন, পাতা ও দেশ অনুযায়ী গোনে। দেশের তথ্য আসে Vercel থেকে, যা আপনার ইন্টারনেট ঠিকানা থেকে তা বের করে; ঠিকানাটি রাখা হয় না, এবং কোনও কুকি ব্যবহার করা হয় না। খোঁজগুলি দিন অনুযায়ী গোনা হয়, খোঁজা শব্দ ও কতগুলি ফল পাওয়া গেছে তার সঙ্গে, আর কে খুঁজেছেন সে বিষয়ে কিছুই রাখা হয় না।"
  ],
  ["Cookies and browser storage", "कुकी और ब्राउज़र भंडारण", "কুকি ও ব্রাউজারের সংরক্ষণ"],
  [
    "The site sets one cookie for visitors, and only if you choose a language: cxa_language, which remembers your choice for a year. Your browser sends it with each request, so that the site can show you that language.",
    "साइट आगंतुकों के लिए एक कुकी सेट करती है, और वह भी तभी जब आप कोई भाषा चुनते हैं: cxa_language, जो आपकी पसंद एक वर्ष तक याद रखती है। आपका ब्राउज़र इसे हर अनुरोध के साथ भेजता है, ताकि साइट आपको वही भाषा दिखा सके।",
    "সাইটটি দর্শকদের জন্য একটি কুকি সেট করে, তাও কেবল আপনি কোনও ভাষা বেছে নিলে: cxa_language, যা এক বছর আপনার পছন্দ মনে রাখে। আপনার ব্রাউজার প্রতিটি অনুরোধের সঙ্গে এটি পাঠায়, যাতে সাইটটি আপনাকে সেই ভাষায় দেখাতে পারে।"
  ],
  [
    "Your browser also keeps these on your device:",
    "आपका ब्राउज़र आपके उपकरण पर ये भी रखता है:",
    "আপনার ব্রাউজার আপনার ডিভাইসে এগুলিও রাখে:"
  ],
  [
    "cxa_language: the language you chose",
    "cxa_language: आपके द्वारा चुनी गई भाषा",
    "cxa_language: আপনার বেছে নেওয়া ভাষা"
  ],
  [
    "cxa_preferences: your theme, motion, text size and contrast settings",
    "cxa_preferences: आपकी थीम, एनिमेशन, टेक्स्ट के आकार और कंट्रास्ट की सेटिंग",
    "cxa_preferences: আপনার থিম, অ্যানিমেশন, লেখার আকার ও কনট্রাস্টের সেটিং"
  ],
  [
    "cxa.announcement.dismissed: that you closed the announcement bar",
    "cxa.announcement.dismissed: कि आपने घोषणा पट्टी बंद कर दी",
    "cxa.announcement.dismissed: যে আপনি ঘোষণার বারটি বন্ধ করেছেন"
  ],
  [
    "cxa:video-position: where you stopped in each video",
    "cxa:video-position: हर वीडियो में आप कहाँ रुके थे",
    "cxa:video-position: প্রতিটি ভিডিওতে আপনি কোথায় থেমেছিলেন"
  ],
  [
    "cxa:viewed: that an article was counted on this visit, until you close the tab",
    "cxa:viewed: कि इस बार आने पर कोई लेख गिना जा चुका है, टैब बंद करने तक",
    "cxa:viewed: যে এবার সাইটে আসার পর একটি নিবন্ধ গোনা হয়েছে, ট্যাব বন্ধ না করা পর্যন্ত"
  ],
  [
    "Editors who sign in get cxa_access, cxa_refresh and cxa_session_hint, which keep them signed in; cxa_oauth, for ten minutes while signing in with another account; and two ten-minute cookies while setting up two-step sign-in. The studio also remembers its layout in the browser.",
    "साइन इन करने वाले संपादकों को cxa_access, cxa_refresh और cxa_session_hint मिलती हैं, जो उन्हें साइन इन रखती हैं; किसी अन्य खाते से साइन इन करते समय दस मिनट के लिए cxa_oauth; और दो-चरणीय साइन इन सेट करते समय दस-दस मिनट की दो कुकी। स्टूडियो अपना लेआउट भी ब्राउज़र में याद रखता है।",
    "সাইন ইন করা সম্পাদকেরা পান cxa_access, cxa_refresh ও cxa_session_hint, যা তাঁদের সাইন ইন রাখে; অন্য অ্যাকাউন্ট দিয়ে সাইন ইন করার সময় দশ মিনিটের জন্য cxa_oauth; এবং দুই-ধাপের সাইন ইন চালু করার সময় দশ মিনিটের দুটি কুকি। স্টুডিও তার বিন্যাসও ব্রাউজারে মনে রাখে।"
  ],
  [
    "None of these is used for advertising or to follow you to other sites.",
    "इनमें से किसी का भी उपयोग विज्ञापन के लिए या अन्य साइटों पर आपका पीछा करने के लिए नहीं होता।",
    "এগুলির কোনওটিই বিজ্ঞাপনের জন্য বা অন্য সাইটে আপনাকে অনুসরণ করার জন্য ব্যবহার করা হয় না।"
  ],
  ["Maps, videos and the listening orb", "मानचित्र, वीडियो और सुनने वाला गोला", "মানচিত্র, ভিডিও ও শোনার গোলক"],
  [
    "Videos and embedded forms load only when you press to show them. Then the service that hosts them — YouTube in its no-cookie mode, Vimeo asked not to track, Google Drive, Google Forms, Microsoft Forms or Typeform — receives your request under its own privacy terms.",
    "वीडियो और एम्बेड किए गए फ़ॉर्म तभी लोड होते हैं जब आप उन्हें दिखाने के लिए दबाते हैं। तब उन्हें होस्ट करने वाली सेवा — अपने नो-कुकी मोड में YouTube, ट्रैक न करने के अनुरोध के साथ Vimeo, Google Drive, Google Forms, Microsoft Forms या Typeform — अपनी निजता शर्तों के तहत आपका अनुरोध प्राप्त करती है।",
    "ভিডিও ও এমবেড করা ফর্ম কেবল তখনই লোড হয়, যখন আপনি সেগুলি দেখানোর জন্য চাপ দেন। তখন যে পরিষেবা সেগুলি হোস্ট করে — নো-কুকি মোডে YouTube, ট্র্যাক না করার অনুরোধসহ Vimeo, Google Drive, Google Forms, Microsoft Forms বা Typeform — নিজের গোপনীয়তার শর্তে আপনার অনুরোধ পায়।"
  ],
  [
    "Maps fetch their images from MapTiler as soon as a map is shown, which sends MapTiler your internet address and the area on screen.",
    "कोई मानचित्र दिखाई देते ही वह अपने चित्र MapTiler से मँगाता है, जिससे MapTiler को आपका इंटरनेट पता और स्क्रीन पर दिख रहा क्षेत्र भेजा जाता है।",
    "মানচিত্র দেখানো মাত্র মানচিত্রগুলি তাদের ছবি MapTiler থেকে আনে, ফলে MapTiler আপনার ইন্টারনেট ঠিকানা ও স্ক্রিনে দেখানো এলাকাটি জানতে পারে।"
  ],
  [
    "The listening orb on the home page uses your microphone only after you press “Let it hear you” and allow it. The site sends nothing it hears anywhere; the words appear only on your screen. Some browsers, Chrome among them, turn speech into text on their maker's servers, so the sound may go to that company. Reading a page aloud also uses your browser's own voices.",
    "मुखपृष्ठ पर सुनने वाला गोला आपके माइक्रोफ़ोन का उपयोग आपके “इसे अपनी आवाज़ सुनने दें” दबाने और अनुमति देने के बाद ही करता है। साइट जो कुछ सुनती है उसे कहीं नहीं भेजती; शब्द केवल आपकी स्क्रीन पर दिखते हैं। कुछ ब्राउज़र, जिनमें Chrome भी है, बोली को अपने निर्माता के सर्वरों पर पाठ में बदलते हैं, इसलिए आवाज़ उस कंपनी तक जा सकती है। किसी पृष्ठ को पढ़कर सुनाने में भी आपके ब्राउज़र की अपनी आवाज़ों का उपयोग होता है।",
    "মূল পাতার শোনার গোলকটি আপনি “ওকে আপনার কথা শুনতে দিন” চাপার এবং অনুমতি দেওয়ার পরেই আপনার মাইক্রোফোন ব্যবহার করে। সাইটটি যা শোনে তা কোথাও পাঠায় না; শব্দগুলি কেবল আপনার স্ক্রিনে দেখা যায়। Chrome-সহ কিছু ব্রাউজার কথাকে তাদের নির্মাতার সার্ভারে লেখায় বদলায়, তাই আওয়াজ সেই সংস্থার কাছে যেতে পারে। পাতা পড়ে শোনানোর সময়ও আপনার ব্রাউজারের নিজস্ব কণ্ঠ ব্যবহার করা হয়।"
  ],
  [
    "The site's fonts are served from the site itself.",
    "साइट के फ़ॉन्ट साइट से ही आते हैं।",
    "সাইটের ফন্ট সাইট থেকেই আসে।"
  ],
  ["Who handles it, and for how long", "इसे कौन सँभालता है, और कब तक", "কে এটি পরিচালনা করে, এবং কত দিন"],
  [
    "Vercel serves the site, and runs its code on servers in Mumbai.",
    "Vercel साइट उपलब्ध कराता है, और उसका कोड मुंबई के सर्वरों पर चलाता है।",
    "Vercel সাইটটি পরিবেশন করে, এবং এর কোড মুম্বইয়ের সার্ভারে চালায়।"
  ],
  [
    "Supabase holds the database, in Mumbai, with daily backups.",
    "Supabase डेटाबेस रखता है, मुंबई में, दैनिक बैकअप के साथ।",
    "Supabase ডেটাবেস রাখে, মুম্বইয়ে, প্রতিদিনের ব্যাকআপসহ।"
  ],
  [
    "Amazon Web Services stores files, database backups and archived records, and sends the site's email, in Mumbai.",
    "Amazon Web Services मुंबई में फ़ाइलें, डेटाबेस बैकअप और संग्रहीत अभिलेख रखता है, और वहाँ से साइट के ईमेल भेजता है।",
    "Amazon Web Services মুম্বইয়ে ফাইল, ডেটাবেসের ব্যাকআপ ও সংরক্ষণাগারের নথি রাখে, এবং সেখান থেকে সাইটের ইমেল পাঠায়।"
  ],
  [
    "GitHub runs some of the site's scheduled jobs, including database backups.",
    "GitHub साइट के कुछ निर्धारित काम चलाता है, जिनमें डेटाबेस बैकअप भी शामिल हैं।",
    "GitHub সাইটের কিছু নির্ধারিত কাজ চালায়, ডেটাবেসের ব্যাকআপসহ।"
  ],
  ["MapTiler supplies the map images.", "MapTiler मानचित्र के चित्र देता है।", "MapTiler মানচিত্রের ছবি জোগায়।"],
  [
    "Google runs the Centre's email inbox. Google, Microsoft and Yahoo handle an editor's sign-in when they use one of those accounts.",
    "Google केंद्र का ईमेल इनबॉक्स चलाता है। जब कोई संपादक Google, Microsoft या Yahoo खाते का उपयोग करता है, तो उसका साइन इन वही कंपनी सँभालती है।",
    "Google কেন্দ্রের ইমেল ইনবক্স চালায়। কোনও সম্পাদক Google, Microsoft বা Yahoo অ্যাকাউন্ট ব্যবহার করলে, তাঁর সাইন ইন সেই সংস্থাই পরিচালনা করে।"
  ],
  [
    "Some of these companies are based outside India.",
    "इनमें से कुछ कंपनियाँ भारत के बाहर स्थित हैं।",
    "এই সংস্থাগুলির মধ্যে কয়েকটি ভারতের বাইরে অবস্থিত।"
  ],
  [
    "Sign-ins are removed seven days after they end. At present nothing else that identifies you is deleted on a schedule. Newsletter records stay after you leave; messages stay until the Centre deletes them; registrations stay as long as their event; and the activity record and the request log are kept. Copies can stay in backups for some time after a record is deleted.",
    "साइन इन उनके समाप्त होने के सात दिन बाद हटा दिए जाते हैं। फ़िलहाल आपकी पहचान बताने वाला और कुछ भी किसी तय समय पर नहीं हटाया जाता। आपके न्यूज़लेटर बंद करने के बाद भी न्यूज़लेटर के अभिलेख बने रहते हैं; संदेश तब तक रहते हैं जब तक केंद्र उन्हें हटा न दे; पंजीकरण तब तक रहते हैं जब तक उनका कार्यक्रम रहता है; और गतिविधि अभिलेख तथा अनुरोध लॉग रखे जाते हैं। किसी अभिलेख के हटाए जाने के बाद भी उसकी प्रतियाँ कुछ समय तक बैकअप में रह सकती हैं।",
    "সাইন ইনগুলি শেষ হওয়ার সাত দিন পরে মুছে ফেলা হয়। আপাতত আপনাকে চেনা যায় এমন আর কিছুই নির্ধারিত সময়ে মোছা হয় না। নিউজলেটার বন্ধ করার পরেও নিউজলেটারের নথি থেকে যায়; কেন্দ্র না মোছা পর্যন্ত বার্তা থাকে; অনুষ্ঠান যত দিন থাকে, নিবন্ধনও তত দিন থাকে; এবং কার্যকলাপের নথি ও অনুরোধের লগ রেখে দেওয়া হয়। কোনও নথি মোছার পরেও তার প্রতিলিপি কিছু সময় ব্যাকআপে থেকে যেতে পারে।"
  ],
  ["Your rights", "आपके अधिकार", "আপনার অধিকার"],
  [
    "The Centre handles personal data under India's Digital Personal Data Protection Act, 2023. The newsletter relies on your consent, which you can withdraw at any time with the link in any issue. Messages and registrations are used for the purpose you gave them for. Editors' details and the security records are kept for the Centre's work and to keep the site safe.",
    "केंद्र वैयक्तिक डेटा को भारत के डिजिटल वैयक्तिक डाटा संरक्षण अधिनियम, 2023 के तहत सँभालता है। न्यूज़लेटर आपकी सहमति पर आधारित है, जिसे आप किसी भी अंक के लिंक से कभी भी वापस ले सकते हैं। संदेशों और पंजीकरणों का उपयोग उस उद्देश्य के लिए होता है जिसके लिए आपने उन्हें दिया था। संपादकों के विवरण और सुरक्षा अभिलेख केंद्र के काम के लिए और साइट को सुरक्षित रखने के लिए रखे जाते हैं।",
    "কেন্দ্র ভারতের ডিজিটাল ব্যক্তিগত ডেটা সুরক্ষা আইন, 2023 (Digital Personal Data Protection Act, 2023) অনুযায়ী ব্যক্তিগত ডেটা পরিচালনা করে। নিউজলেটার আপনার সম্মতির ওপর নির্ভর করে, যা আপনি যে কোনও সংখ্যার লিংক দিয়ে যে কোনও সময় প্রত্যাহার করতে পারেন। বার্তা ও নিবন্ধন সেই উদ্দেশ্যে ব্যবহার করা হয়, যার জন্য আপনি সেগুলি দিয়েছিলেন। সম্পাদকদের বিবরণ ও নিরাপত্তার নথি কেন্দ্রের কাজের জন্য এবং সাইটটি নিরাপদ রাখতে রাখা হয়।"
  ],
  ["You can ask the Centre:", "आप केंद्र से अनुरोध कर सकते हैं:", "আপনি কেন্দ্রকে অনুরোধ করতে পারেন:"],
  [
    "for a summary of the personal data it holds about you, and what it does with it;",
    "कि वह आपके बारे में अपने पास रखे वैयक्तिक डेटा का सारांश दे, और बताए कि वह उसके साथ क्या करता है;",
    "আপনার সম্পর্কে তার কাছে থাকা ব্যক্তিগত ডেটার একটি সারাংশ দিতে, এবং কেন্দ্র তা দিয়ে কী করে, তা জানাতে;"
  ],
  [
    "to correct, complete or update it;",
    "कि वह उसे सुधारे, पूरा करे या अद्यतन करे;",
    "তা সংশোধন, সম্পূর্ণ বা হালনাগাদ করতে;"
  ],
  [
    "to erase it, where it no longer needs to be kept;",
    "कि जहाँ उसे रखना अब आवश्यक न हो, वहाँ उसे मिटा दे;",
    "যেখানে আর রাখার প্রয়োজন নেই, সেখানে তা মুছে ফেলতে;"
  ],
  [
    "to stop using it where you gave consent;",
    "कि जहाँ आपने सहमति दी थी, वहाँ उसका उपयोग बंद करे;",
    "যেখানে আপনি সম্মতি দিয়েছিলেন, সেখানে তার ব্যবহার বন্ধ করতে;"
  ],
  [
    "to let someone you name act for you if you die or can no longer act yourself.",
    "कि आपकी मृत्यु होने पर या आपके स्वयं कार्य न कर पाने पर, आपके द्वारा नामित व्यक्ति को आपकी ओर से कार्य करने दे।",
    "আপনার মৃত্যু হলে বা আপনি নিজে আর কাজ করতে না পারলে, আপনার মনোনীত কাউকে আপনার হয়ে কাজ করতে দিতে।"
  ],
  [
    "Requests are handled by hand. Write from the email address concerned, so that the Centre can tell the request is yours. Some records, such as the activity record, are not deleted at present; if something cannot be erased, the Centre will tell you why.",
    "अनुरोधों पर कार्रवाई हाथ से की जाती है। संबंधित ईमेल पते से लिखें, ताकि केंद्र जान सके कि अनुरोध आपका ही है। कुछ अभिलेख, जैसे गतिविधि अभिलेख, फ़िलहाल हटाए नहीं जाते; यदि कुछ मिटाया नहीं जा सकता, तो केंद्र आपको इसका कारण बताएगा।",
    "অনুরোধগুলি হাতে নিষ্পত্তি করা হয়। সংশ্লিষ্ট ইমেল ঠিকানা থেকে লিখুন, যাতে কেন্দ্র বুঝতে পারে অনুরোধটি আপনারই। কিছু নথি, যেমন কার্যকলাপের নথি, আপাতত মোছা হয় না; কিছু মোছা না গেলে কেন্দ্র আপনাকে তার কারণ জানাবে।"
  ],
  [
    "If you are under 18, please ask a parent or guardian before you sign up, write to the Centre or register for an event. The site does not ask anyone's age.",
    "यदि आपकी आयु 18 वर्ष से कम है, तो सदस्यता लेने, केंद्र को लिखने या किसी कार्यक्रम के लिए पंजीकरण करने से पहले कृपया माता-पिता या अभिभावक से पूछें। साइट किसी की आयु नहीं पूछती।",
    "আপনার বয়স 18 বছরের কম হলে, সদস্য হওয়ার, কেন্দ্রকে লেখার বা কোনও অনুষ্ঠানে নিবন্ধন করার আগে অনুগ্রহ করে মা-বাবা বা অভিভাবককে জিজ্ঞেস করুন। সাইটটি কারও বয়স জানতে চায় না।"
  ],
  ["Questions and complaints", "प्रश्न और शिकायतें", "প্রশ্ন ও অভিযোগ"],
  [
    "Write to the Centre with any question, request or complaint about your data:",
    "अपने डेटा से जुड़े किसी भी प्रश्न, अनुरोध या शिकायत के लिए केंद्र को लिखें:",
    "আপনার ডেটা নিয়ে যে কোনও প্রশ্ন, অনুরোধ বা অভিযোগ থাকলে কেন্দ্রকে লিখুন:"
  ],
  ["craftkgp.ai.coe@gmail.com", "craftkgp.ai.coe@gmail.com", "craftkgp.ai.coe@gmail.com"],
  ["The contact form", "संपर्क फ़ॉर्म", "যোগাযোগ ফর্ম"],
  [
    "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ABIF Building, IIT Kharagpur, Kharagpur, West Bengal 721302, India",
    "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआईएफ भवन, आईआईटी खड़गपुर, खड़गपुर, पश्चिम बंगाल 721302, भारत",
    "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, এবিআইএফ ভবন, আইআইটি খড়্গপুর, খড়্গপুর, পশ্চিমবঙ্গ 721302, ভারত"
  ],
  [
    "If you are not satisfied with the Centre's answer, you can take the matter to the Data Protection Board of India.",
    "यदि आप केंद्र के उत्तर से संतुष्ट नहीं हैं, तो आप यह मामला भारतीय डाटा संरक्षण बोर्ड के पास ले जा सकते हैं।",
    "কেন্দ্রের উত্তরে সন্তুষ্ট না হলে, আপনি বিষয়টি ভারতীয় ডেটা সুরক্ষা বোর্ডের (Data Protection Board of India) কাছে নিয়ে যেতে পারেন।"
  ],
  [
    "This page changes when the site changes what it collects. Last updated 26 December 2026.",
    "जब साइट यह बदलती है कि वह क्या एकत्र करती है, तब यह पृष्ठ बदलता है। अंतिम अद्यतन 26 दिसंबर 2026।",
    "সাইটটি কী সংগ্রহ করে তা বদলালে এই পাতা বদলায়। শেষ হালনাগাদ 26 ডিসেম্বর 2026।"
  ],
  [
    "This notice is also published in other languages. If a translation differs from this English text, the English text applies.",
    "यह सूचना अन्य भाषाओं में भी प्रकाशित है। यदि कोई अनुवाद अंग्रेज़ी पाठ से भिन्न हो, तो अंग्रेज़ी पाठ ही मान्य होगा।",
    "এই বিজ্ঞপ্তি অন্যান্য ভাষাতেও প্রকাশিত। কোনও অনুবাদ ইংরেজি পাঠ থেকে আলাদা হলে ইংরেজি পাঠই প্রযোজ্য হবে।"
  ],

  // ── Research areas ────────────────────────────────────────────────────────
  [
    "Science and Technology Behind Craft",
    "शिल्प के पीछे का विज्ञान और प्रौद्योगिकी",
    "কারুশিল্পের পেছনের বিজ্ঞান ও প্রযুক্তি"
  ],
  [
    "Toolkit Research, Assessment and Augmentation",
    "टूलकिट अनुसंधान, मूल्यांकन और संवर्धन",
    "টুলকিট গবেষণা, মূল্যায়ন ও সংবর্ধন"
  ],
  [
    "Craft Process and Traditional Knowledge Documentation",
    "शिल्प प्रक्रिया और पारंपरिक ज्ञान का प्रलेखन",
    "কারুশিল্পের প্রক্রিয়া ও প্রথাগত জ্ঞানের নথিভুক্তি"
  ],
  [
    "Interviews, demonstrations, field observation and recordings of the whole craft journey, including what artisans know but may not write down.",
    "साक्षात्कार, प्रदर्शन, क्षेत्रीय अवलोकन और शिल्प की पूरी यात्रा की रिकॉर्डिंग, जिसमें वह भी शामिल है जो कारीगर जानते हैं पर शायद लिखकर नहीं रखते।",
    "সাক্ষাৎকার, হাতে-কলমে প্রদর্শন, ক্ষেত্র-পর্যবেক্ষণ ও কারুশিল্পের সম্পূর্ণ যাত্রাপথের রেকর্ডিং, যার মধ্যে আছে কারিগররা যা জানেন অথচ হয়তো লিখে রাখেন না।"
  ],
  [
    "Artisan claims turned into research questions and tested, to explain old practice and find safe, affordable improvements.",
    "कारीगरों के दावों को अनुसंधान प्रश्नों में बदलकर उनका परीक्षण किया जाता है, ताकि पुरानी पद्धतियों की व्याख्या की जा सके और सुरक्षित, किफ़ायती सुधार खोजे जा सकें।",
    "কারিগরদের দাবিকে গবেষণার প্রশ্নে রূপান্তরিত করে পরীক্ষা করা হয়, যাতে পুরোনো রীতির ব্যাখ্যা দেওয়া যায় এবং নিরাপদ, সাশ্রয়ী উন্নতি খুঁজে পাওয়া যায়।"
  ],
  [
    "Tools, workspaces and the artisan’s body, studied together, with low-cost prototypes proposed for testing with artisans.",
    "उपकरणों, कार्यस्थलों और कारीगर के शरीर का एक साथ अध्ययन, और कारीगरों के साथ परीक्षण के लिए प्रस्तावित कम लागत वाले प्रोटोटाइप।",
    "সরঞ্জাম, কর্মক্ষেত্র ও কারিগরের শরীর নিয়ে একসঙ্গে গবেষণা, এবং কারিগরদের সঙ্গে পরীক্ষার জন্য প্রস্তাবিত স্বল্প ব্যয়ের প্রোটোটাইপ।"
  ],

  // ── Research projects: titles, taglines, summaries and team roles ─────────
  ["Toolkit Workshops", "टूलकिट कार्यशालाएँ", "টুলকিট কর্মশালা"],
  [
    "Artisans and researchers at IIT Kharagpur working through the tools of their crafts together.",
    "आईआईटी खड़गपुर में कारीगर और शोधकर्ता, साथ मिलकर अपने शिल्पों के उपकरणों को परखते हुए।",
    "আইআইটি খড়্গপুরে কারিগর ও গবেষকেরা মিলে নিজেদের কারুশিল্পের সরঞ্জাম খুঁটিয়ে দেখছেন।"
  ],
  [
    "The Toolkit Workshops, Shristi O Anusandhan, bring artisans to IIT Kharagpur to work through their tools with the Centre's researchers; four have been held. The fourth, on stone crafts (12–20 November 2026), brought 10 artisans from 5 traditions to discuss tools and challenges, tool improvements, ecology and waste, and livelihoods and markets, followed by an exhibition. In December it was written up for every tradition and turned into a toolkit recommendation; the fifth workshop follows in February 2027.",
    "Shristi O Anusandhan नाम की टूलकिट कार्यशालाएँ कारीगरों को आईआईटी खड़गपुर लाती हैं, ताकि वे केंद्र के शोधकर्ताओं के साथ अपने उपकरणों को परख सकें; अब तक चार कार्यशालाएँ हो चुकी हैं। पत्थर शिल्प पर चौथी कार्यशाला (12–20 नवंबर 2026) में 5 परंपराओं के 10 कारीगर आए, जिन्होंने उपकरणों और चुनौतियों, उपकरणों में सुधार, पारिस्थितिकी और अपशिष्ट, तथा आजीविका और बाज़ार पर चर्चा की; इसके बाद एक प्रदर्शनी लगी। दिसंबर में हर परंपरा के लिए इसका ब्योरा लिखा गया और उसे एक टूलकिट अनुशंसा का रूप दिया गया; पाँचवीं कार्यशाला फ़रवरी 2027 में होगी।",
    "Shristi O Anusandhan নামের টুলকিট কর্মশালাগুলি কারিগরদের আইআইটি খড়্গপুরে নিয়ে আসে, যাতে তাঁরা কেন্দ্রের গবেষকদের সঙ্গে নিজেদের সরঞ্জাম খুঁটিয়ে দেখতে পারেন; এ পর্যন্ত চারটি কর্মশালা হয়েছে। পাথরের কারুশিল্প নিয়ে চতুর্থটিতে (12–20 নভেম্বর 2026) 5টি ঐতিহ্যের 10 জন কারিগর এসে সরঞ্জাম ও সমস্যা, সরঞ্জামের উন্নতি, বাস্তুসংস্থান ও বর্জ্য, এবং জীবিকা ও বাজার নিয়ে আলোচনা করেন; তার পরে হয় একটি প্রদর্শনী। ডিসেম্বরে প্রতিটি ঐতিহ্যের জন্য তার বিবরণ লেখা হয় এবং তা থেকে একটি টুলকিট-সুপারিশ তৈরি হয়; পঞ্চম কর্মশালা হবে 2027 সালের ফেব্রুয়ারিতে।"
  ],
  ["Low-cost toolkit prototypes", "कम लागत वाले टूलकिट प्रोटोटाइप", "স্বল্প ব্যয়ের টুলকিট প্রোটোটাইপ"],
  [
    "Nine low-cost tools from the Toolkit Workshops, two of them now sent to artisans.",
    "टूलकिट कार्यशालाओं से निकले नौ कम लागत वाले उपकरण, जिनमें से दो अब कारीगरों को भेजे जा चुके हैं।",
    "টুলকিট কর্মশালা থেকে উঠে আসা নয়টি স্বল্প ব্যয়ের সরঞ্জাম, যার দুটি এখন কারিগরদের কাছে পাঠানো হয়েছে।"
  ],
  [
    "The workshops have produced nine prototypes, from an elevated, angled wooden work table and a semi-automatic wooden spoon forming machine to the OctaSplit bamboo cutter, a guided-plunger clay base former and the FormaCut benchtop mini saw. The clay base former has been delivered to artisans in Ghurni, Nadia, and the OctaSplit cutter has been sent to Bageshwar, Uttarakhand, both by India Post. Artisan-led field testing and feedback come next, then refinement.",
    "कार्यशालाओं से नौ प्रोटोटाइप बने हैं — लकड़ी की ऊँची, ढलवाँ कार्य-मेज़ और लकड़ी के चम्मच गढ़ने की अर्ध-स्वचालित मशीन से लेकर OctaSplit बाँस कटर, निर्देशित प्लंजर से मिट्टी का आधार ढालने वाले उपकरण और मेज़ पर रखकर चलाई जाने वाली FormaCut छोटी आरी तक। मिट्टी का आधार ढालने वाला उपकरण घूर्णी, नदिया के कारीगरों तक पहुँचा दिया गया है, और OctaSplit कटर बागेश्वर, उत्तराखंड भेजा गया है — दोनों भारतीय डाक से। आगे कारीगरों के नेतृत्व में क्षेत्र-परीक्षण और उनकी प्रतिक्रिया होगी, फिर परिष्करण।",
    "কর্মশালাগুলি থেকে নয়টি প্রোটোটাইপ তৈরি হয়েছে — কাঠের উঁচু, হেলানো কাজের টেবিল আর কাঠের চামচ গড়ার আধা-স্বয়ংক্রিয় যন্ত্র থেকে শুরু করে OctaSplit বাঁশ-কাটার যন্ত্র, নির্দেশিত প্লাঞ্জারে মাটির ভিত গড়ার সরঞ্জাম এবং টেবিলে রেখে চালানো FormaCut ছোট করাত পর্যন্ত। মাটির ভিত গড়ার সরঞ্জামটি নদিয়ার ঘূর্ণির কারিগরদের হাতে পৌঁছে গেছে, আর OctaSplit কাটার যন্ত্রটি উত্তরাখণ্ডের বাগেশ্বরে পাঠানো হয়েছে — দুটিই ভারতীয় ডাকে। এরপর কারিগরদের নেতৃত্বে ক্ষেত্র-পরীক্ষা ও তাঁদের মতামত, তারপর পরিমার্জন।"
  ],
  [
    "Passive Elastic Bending Belt",
    "झुककर काम करने के लिए बिना बिजली वाली लोचदार बेल्ट",
    "ঝুঁকে কাজ করার জন্য বিদ্যুৎহীন ইলাস্টিক বেল্ট"
  ],
  [
    "Elastic bands that ease an artisan's lower back while they keep the floor-sitting posture.",
    "लोचदार पट्टियाँ, जिनसे ज़मीन पर बैठने की मुद्रा बनाए रखने पर भी कारीगर की पीठ के निचले हिस्से को आराम मिलता है।",
    "ইলাস্টিক ব্যান্ড, যা কারিগর মেঝেতে বসার ভঙ্গি বজায় রাখলেও তাঁর পিঠের নিচের অংশকে আরাম দেয়।"
  ],
  [
    "The ninth toolkit prototype, from Workshop 4 on stone crafts: elastic bands store and release energy to ease the lower back while the artisan keeps the floor-sitting posture. Prof. Manoj Kumar Mondal conceptualised and developed it from the artisans' feedback, through problem identification, design discussion and prototype development. Less effort in bending, less strain on the back and waist and more comfort in long tasks remain design aims until ergonomic assessment and user testing.",
    "पत्थर शिल्प पर कार्यशाला 4 से निकला नौवाँ टूलकिट प्रोटोटाइप: लोचदार पट्टियाँ ऊर्जा संचित करती हैं और छोड़ती हैं, जिससे ज़मीन पर बैठने की मुद्रा बनाए रखने पर भी कारीगर की पीठ के निचले हिस्से को आराम मिलता है। Prof. Manoj Kumar Mondal ने कारीगरों की प्रतिक्रिया के आधार पर — समस्या की पहचान, डिज़ाइन पर चर्चा और प्रोटोटाइप विकास के माध्यम से — इसकी संकल्पना की और इसे विकसित किया। झुकने में कम मेहनत, पीठ और कमर पर कम ज़ोर, और लंबे कामों में अधिक आराम — श्रम-दक्षता मूल्यांकन (ergonomic assessment) और उपयोगकर्ता परीक्षण होने तक ये डिज़ाइन के लक्ष्य ही हैं।",
    "পাথরের কারুশিল্প নিয়ে কর্মশালা 4 থেকে আসা নবম টুলকিট প্রোটোটাইপ: ইলাস্টিক ব্যান্ড শক্তি সঞ্চয় করে ও ছেড়ে দেয়, ফলে কারিগর মেঝেতে বসার ভঙ্গি বজায় রাখলেও তাঁর পিঠের নিচের অংশ আরাম পায়। Prof. Manoj Kumar Mondal কারিগরদের মতামত থেকে — সমস্যা চিহ্নিতকরণ, ডিজাইন নিয়ে আলোচনা ও প্রোটোটাইপ নির্মাণের মধ্য দিয়ে — এর ধারণা তৈরি করে এটি গড়ে তুলেছেন। ঝোঁকার সময় কম পরিশ্রম, পিঠ ও কোমরে কম চাপ এবং দীর্ঘ কাজে বেশি আরাম — শ্রমদক্ষতা-বিজ্ঞানভিত্তিক মূল্যায়ন (ergonomic assessment) ও ব্যবহারকারী-পরীক্ষা না হওয়া পর্যন্ত এগুলি ডিজাইনের লক্ষ্যই থেকে যাচ্ছে।"
  ],
  ["Stone toolkit recommendations", "पत्थर शिल्प के लिए टूलकिट अनुशंसाएँ", "পাথরের কারুশিল্পের জন্য টুলকিট-সুপারিশ"],
  [
    "Three tool sets and a safety kit for five stone traditions, set against what artisans pay today.",
    "पत्थर शिल्प की पाँच परंपराओं के लिए उपकरणों के तीन सेट और एक सुरक्षा किट, जिनकी तुलना कारीगरों के आज के ख़र्च से की गई है।",
    "পাথরের কারুশিল্পের পাঁচটি ঐতিহ্যের জন্য তিন সেট সরঞ্জাম ও একটি নিরাপত্তা-কিট, কারিগরেরা আজ যা খরচ করেন তার সঙ্গে তুলনা করে।"
  ],
  [
    "Workshop 4 recorded each stone tradition's tools and its main tool problem, from blades that chip in Agra pachchikari to a rotary tool that overheats within an hour in Varanasi's soft-stone jali. The recommendation is Set A for soft stone (₹4,820), Set B for hard stone (₹5,270), Set C for power tools (₹24,049), bought by module, and a safety kit for every tradition, each mapped to the traditions that need it and compared with what artisans pay for their present tools.",
    "कार्यशाला 4 ने पत्थर शिल्प की हर परंपरा के उपकरण और उसकी मुख्य उपकरण-समस्या दर्ज की — आगरा की पच्चीकारी में किनारों से टूटने वाले ब्लेडों से लेकर वाराणसी की नरम-पत्थर जाली में एक घंटे के भीतर ज़्यादा गर्म हो जाने वाले रोटरी उपकरण तक। अनुशंसा यह है: नरम पत्थर के लिए सेट A (₹4,820), कठोर पत्थर के लिए सेट B (₹5,270) और बिजली से चलने वाले उपकरणों के लिए सेट C (₹24,049), जिन्हें मॉड्यूल के अनुसार ख़रीदा जाए, और हर परंपरा के लिए एक सुरक्षा किट; हर एक को उन परंपराओं से जोड़ा गया है जिन्हें उसकी ज़रूरत है, और उसकी तुलना कारीगरों के मौजूदा उपकरणों पर होने वाले ख़र्च से की गई है।",
    "কর্মশালা 4-এ পাথরের কারুশিল্পের প্রতিটি ঐতিহ্যের সরঞ্জাম ও তার প্রধান সরঞ্জাম-সমস্যা নথিভুক্ত হয় — আগ্রার পচ্চিকারিতে কিনারা ভেঙে যাওয়া ব্লেড থেকে বারাণসীর নরম পাথরের জালিতে এক ঘণ্টার মধ্যেই অতিরিক্ত গরম হয়ে ওঠা রোটারি যন্ত্র পর্যন্ত। সুপারিশ হল: নরম পাথরের জন্য সেট A (₹4,820), শক্ত পাথরের জন্য সেট B (₹5,270) ও বিদ্যুৎচালিত সরঞ্জামের জন্য সেট C (₹24,049), যা মডিউল ধরে কেনা হবে, এবং প্রতিটি ঐতিহ্যের জন্য একটি নিরাপত্তা-কিট; প্রত্যেকটিকে যে ঐতিহ্যগুলির তা প্রয়োজন সেগুলির সঙ্গে মেলানো হয়েছে, এবং কারিগরেরা এখনকার সরঞ্জামে যা খরচ করেন তার সঙ্গে তুলনা করা হয়েছে।"
  ],
  ["Market and trend signals", "बाज़ार और रुझान के संकेत", "বাজার ও প্রবণতার সংকেত"],
  [
    "Reading the craft market jointly from the toolkits, AI-LLM and portal work.",
    "टूलकिट, एआई-एलएलएम और पोर्टल के काम को साथ लेकर शिल्प बाज़ार को समझना।",
    "টুলকিট, এআই-এলএলএম ও পোর্টালের কাজ মিলিয়ে কারুশিল্পের বাজারকে বোঝা।"
  ],
  [
    "The market is now explored from all three verticals together, through talks by Prof. Priyadarshi Patnaik at the Department of Computer Science and Engineering and at the Rajendra Mishra School of Engineering Entrepreneurship. The signals so far come from 25 DCH design-workshop reports and from the 3D gallery-cum-marketplace with its trend dashboard; designer and partner data from DCH come next.",
    "अब तीनों कार्यधाराएँ मिलकर बाज़ार की पड़ताल करती हैं — कंप्यूटर विज्ञान एवं अभियांत्रिकी विभाग में और Rajendra Mishra School of Engineering Entrepreneurship में Prof. Priyadarshi Patnaik के व्याख्यानों के माध्यम से। अब तक के संकेत विकास आयुक्त (हस्तशिल्प) कार्यालय की 25 डिज़ाइन-कार्यशाला रिपोर्टों से और रुझान डैशबोर्ड वाले 3डी गैलरी-सह-बिक्री मंच से मिले हैं; आगे इसी कार्यालय से डिज़ाइनरों और सहयोगी संस्थाओं का डेटा आएगा।",
    "এখন তিনটি কর্মধারা একসঙ্গে বাজার খতিয়ে দেখছে — কম্পিউটার বিজ্ঞান ও প্রকৌশল বিভাগে এবং Rajendra Mishra School of Engineering Entrepreneurship-এ Prof. Priyadarshi Patnaik-এর বক্তৃতার মাধ্যমে। এ পর্যন্ত সংকেত এসেছে উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয়ের 25টি ডিজাইন-কর্মশালার প্রতিবেদন থেকে, এবং প্রবণতার ড্যাশবোর্ডসহ 3ডি গ্যালারি-তথা-বিক্রয়মঞ্চ থেকে; এরপর আসবে ওই কার্যালয়ের কাছ থেকে ডিজাইনার ও সহযোগী প্রতিষ্ঠানের তথ্য।"
  ],
  [
    "Process documentation of five stone traditions",
    "पत्थर शिल्प की पाँच परंपराओं का प्रक्रिया प्रलेखन",
    "পাথরের কারুশিল্পের পাঁচটি ঐতিহ্যের প্রক্রিয়া-নথিভুক্তি"
  ],
  [
    "Five stone traditions recorded step by step, from the block to the finished piece.",
    "पत्थर शिल्प की पाँच परंपराएँ, चरण-दर-चरण दर्ज — पत्थर के खंड से तैयार कृति तक।",
    "পাথরের কারুশিল্পের পাঁচটি ঐতিহ্য, ধাপে ধাপে নথিভুক্ত — পাথরের খণ্ড থেকে তৈরি শিল্পকর্ম পর্যন্ত।"
  ],
  [
    "Workshop 4 on stone crafts was written up as one process document for each tradition: its artisans, the stone and its source, the tools, and the making process step by step with photographs. It covers Agra pachchikari (marble inlay), Mysuru stone carving, Odisha stone carving, Mahabalipuram stone sculpture and Varanasi soft-stone jali, whose undercut elephant is carved inside a lattice from a single block. The workshop's records are being added to the Field Repository.",
    "पत्थर शिल्प पर कार्यशाला 4 का ब्योरा हर परंपरा के लिए एक प्रक्रिया-दस्तावेज़ के रूप में लिखा गया: उसके कारीगर, पत्थर और उसका स्रोत, उपकरण, और तस्वीरों सहित चरण-दर-चरण निर्माण-प्रक्रिया। इसमें आगरा की पच्चीकारी (संगमरमर पर जड़ाई), मैसूरु की पत्थर पर नक्काशी, ओडिशा की पत्थर पर नक्काशी, महाबलीपुरम की पत्थर मूर्तिकला और वाराणसी की नरम-पत्थर जाली शामिल हैं, जिसमें एक ही पत्थर-खंड से, जाली के भीतर, चारों ओर से अलग कटा (undercut) हाथी तराशा जाता है। कार्यशाला के अभिलेख क्षेत्र-अभिलेख भंडार में जोड़े जा रहे हैं।",
    "পাথরের কারুশিল্প নিয়ে কর্মশালা 4-এর বিবরণ প্রতিটি ঐতিহ্যের জন্য একটি করে প্রক্রিয়া-নথি হিসেবে লেখা হয়েছে: তার কারিগর, পাথর ও তার উৎস, সরঞ্জাম, এবং আলোকচিত্রসহ ধাপে ধাপে নির্মাণ-প্রক্রিয়া। এতে রয়েছে আগ্রার পচ্চিকারি (মার্বেলে খচিত কাজ), মাইসুরুর পাথরে খোদাই, ওড়িশার পাথরে খোদাই, মহাবলীপুরমের পাথরের ভাস্কর্য এবং বারাণসীর নরম পাথরের জালি, যেখানে একটিমাত্র খণ্ড থেকে জালির ভেতরে চারপাশ থেকে আলাদা করে কাটা (undercut) হাতি খোদাই করা হয়। কর্মশালার নথিগুলি ক্ষেত্রসমীক্ষার নথিভান্ডারে যোগ করা হচ্ছে।"
  ],
  [
    "Field Repository (Shilpa Sangraha)",
    "क्षेत्र-अभिलेख भंडार (Shilpa Sangraha)",
    "ক্ষেত্রসমীক্ষার নথিভান্ডার (Shilpa Sangraha)"
  ],
  [
    "The Centre's field records of artisans, their products, tools and voices, on the web and Android.",
    "केंद्र के क्षेत्र-अभिलेख — कारीगर, उनके उत्पाद, उपकरण और आवाज़ें — वेब और एंड्रॉयड पर।",
    "কারিগর, তাঁদের পণ্য, সরঞ্জাম ও কণ্ঠস্বর নিয়ে কেন্দ্রের ক্ষেত্রসমীক্ষার নথি, ওয়েবে ও অ্যান্ড্রয়েডে।"
  ],
  [
    "The Field Repository holds what the Centre's teams record in the field: artisans, their products and tools, interview transcripts and craft images. Its records are cleaned up with every change undoable, and its field voices reach Kala Vigyan only after contact and ID details are removed, with publication consent recorded. Workshop 4's records are being added to it.",
    "क्षेत्र-अभिलेख भंडार में वह सब रहता है जो केंद्र की टीमें क्षेत्र में दर्ज करती हैं: कारीगर, उनके उत्पाद और उपकरण, साक्षात्कारों के प्रतिलेख और शिल्प के चित्र। इसके अभिलेखों की सफ़ाई इस तरह होती है कि हर बदलाव वापस लिया जा सके, और क्षेत्र से जुटाई गई इसकी आवाज़ें Kala Vigyan तक तभी पहुँचती हैं जब संपर्क और आईडी के विवरण हटा दिए जाएँ और प्रकाशन की सहमति दर्ज हो। कार्यशाला 4 के अभिलेख इसमें जोड़े जा रहे हैं।",
    "কেন্দ্রের দলগুলি ক্ষেত্রসমীক্ষায় যা নথিভুক্ত করে, তা থাকে ক্ষেত্রসমীক্ষার নথিভান্ডারে: কারিগর, তাঁদের পণ্য ও সরঞ্জাম, সাক্ষাৎকারের প্রতিলিপি এবং কারুশিল্পের ছবি। এর নথিগুলি এমনভাবে পরিষ্কার করা হয় যাতে প্রতিটি পরিবর্তন ফিরিয়ে নেওয়া যায়, এবং ক্ষেত্রসমীক্ষায় সংগৃহীত এর কণ্ঠস্বর Kala Vigyan-এ পৌঁছায় কেবল যোগাযোগ ও আইডি-র বিবরণ সরিয়ে ফেলার পরে, প্রকাশের সম্মতি নথিভুক্ত করে। কর্মশালা 4-এর নথিগুলি এতে যোগ করা হচ্ছে।"
  ],
  ["Design Repository (Shilpa Sutra)", "डिज़ाइन भंडार (Shilpa Sutra)", "ডিজাইন ভান্ডার (Shilpa Sutra)"],
  [
    "A design workflow and repository for DCH's empanelled designers, with the ministry dashboard.",
    "विकास आयुक्त (हस्तशिल्प) कार्यालय के सूचीबद्ध डिज़ाइनरों के लिए एक डिज़ाइन कार्यप्रवाह और भंडार, मंत्रालय डैशबोर्ड के साथ।",
    "উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয়ের তালিকাভুক্ত ডিজাইনারদের জন্য একটি ডিজাইন-কর্মপ্রবাহ ও ভান্ডার, মন্ত্রকের ড্যাশবোর্ডসহ।"
  ],
  [
    "Shilpa Sutra is built for DCH's 400+ empanelled designers: a ready workshop workflow, the design repository, trend signals and style validation, with structured design and market records for DCH and the Centre from every design workshop, and the ministry dashboard. App updates are checked before install, another person's dataset can be downloaded only with a grant, and local data is cleared at sign-out.",
    "Shilpa Sutra विकास आयुक्त (हस्तशिल्प) कार्यालय के 400+ सूचीबद्ध डिज़ाइनरों के लिए बना है: तैयार कार्यशाला कार्यप्रवाह, डिज़ाइन भंडार, रुझान संकेत और शैली सत्यापन; साथ में हर डिज़ाइन कार्यशाला से कार्यालय और केंद्र के लिए संरचित डिज़ाइन और बाज़ार अभिलेख, और मंत्रालय डैशबोर्ड। ऐप के अपडेट इंस्टॉल से पहले जाँचे जाते हैं, किसी दूसरे व्यक्ति का डेटासेट केवल अनुमति मिलने पर डाउनलोड किया जा सकता है, और साइन आउट करने पर स्थानीय डेटा मिटा दिया जाता है।",
    "Shilpa Sutra তৈরি হয়েছে উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয়ের 400+ তালিকাভুক্ত ডিজাইনারের জন্য: প্রস্তুত কর্মশালা-কর্মপ্রবাহ, ডিজাইন ভান্ডার, প্রবণতার সংকেত ও শৈলী-যাচাই; সঙ্গে প্রতিটি ডিজাইন-কর্মশালা থেকে কার্যালয় ও কেন্দ্রের জন্য কাঠামোবদ্ধ ডিজাইন ও বাজারের নথি, এবং মন্ত্রকের ড্যাশবোর্ড। অ্যাপের আপডেট ইনস্টলের আগে যাচাই করা হয়, অন্য কারও ডেটাসেট কেবল অনুমতি পেলেই ডাউনলোড করা যায়, আর সাইন আউট করলে স্থানীয় তথ্য মুছে ফেলা হয়।"
  ],
  ["QalaConnect", "QalaConnect", "QalaConnect"],
  [
    "Questions about Indian craft, answered from a shared library of reports and surveys.",
    "भारतीय शिल्प से जुड़े प्रश्नों के उत्तर, रिपोर्टों और सर्वेक्षणों के एक साझा पुस्तकालय से।",
    "ভারতীয় কারুশিল্প নিয়ে প্রশ্নের উত্তর, প্রতিবেদন ও সমীক্ষার একটি যৌথ গ্রন্থাগার থেকে।"
  ],
  [
    "QalaConnect answers questions about Indian craft from a shared library of workshop reports, design documents and market surveys, and shows images from the source pages. The library holds 16 documents, split into 598 passages with 962 images, with scanned pages read by OCR. On 20 December it moved from a laptop to the web as a live prototype.",
    "QalaConnect कार्यशाला रिपोर्टों, डिज़ाइन दस्तावेज़ों और बाज़ार सर्वेक्षणों के एक साझा पुस्तकालय से भारतीय शिल्प के बारे में प्रश्नों के उत्तर देता है, और स्रोत पृष्ठों के चित्र भी दिखाता है। पुस्तकालय में 16 दस्तावेज़ हैं, जो 598 अंशों में बँटे हैं और जिनमें 962 चित्र हैं; स्कैन किए गए पृष्ठ ओसीआर से पढ़े गए हैं। 20 दिसंबर को यह लैपटॉप से वेब पर एक चालू प्रोटोटाइप के रूप में आ गया।",
    "QalaConnect কর্মশালার প্রতিবেদন, ডিজাইন-নথি ও বাজার-সমীক্ষার একটি যৌথ গ্রন্থাগার থেকে ভারতীয় কারুশিল্প নিয়ে প্রশ্নের উত্তর দেয়, এবং উৎস-পাতার ছবিও দেখায়। গ্রন্থাগারে আছে 16টি নথি, 598টি অংশে ভাগ করা, সঙ্গে 962টি ছবি; স্ক্যান করা পাতাগুলি ওসিআর দিয়ে পড়া হয়েছে। 20 ডিসেম্বর এটি ল্যাপটপ থেকে ওয়েবে এসেছে একটি চালু প্রোটোটাইপ হিসেবে।"
  ],
  ["img2mesh: image to 3D", "img2mesh: चित्र से 3डी", "img2mesh: ছবি থেকে 3ডি"],
  ["Turning an image into a 3D model.", "किसी चित्र को 3डी मॉडल में बदलना।", "একটি ছবিকে 3ডি মডেলে রূপান্তর।"],
  [
    "img2mesh is the Centre's image-to-3D maker, and it has a working demo. Next come the phone as a client, a cloud GPU and a stronger model behind the same interface.",
    "img2mesh केंद्र का वह साधन है जो चित्र से 3डी मॉडल बनाता है, और इसका एक काम करता डेमो तैयार है। आगे फ़ोन को क्लाइंट के रूप में जोड़ा जाएगा, और उसी इंटरफ़ेस के पीछे एक क्लाउड जीपीयू और एक अधिक सक्षम मॉडल आएँगे।",
    "img2mesh হল ছবি থেকে 3ডি মডেল তৈরির জন্য কেন্দ্রের ব্যবস্থা, এবং এর একটি কার্যকর ডেমো আছে। এরপর আসবে ক্লায়েন্ট হিসেবে ফোন, আর একই ইন্টারফেসের পেছনে একটি ক্লাউড জিপিইউ ও আরও শক্তিশালী একটি মডেল।"
  ],
  ["Craft Setu", "Craft Setu", "Craft Setu"],
  [
    "The DCH umbrella portal for crafts, artisans and the markets they sell in.",
    "शिल्पों, कारीगरों और उन बाज़ारों के लिए, जिनमें वे बेचते हैं, विकास आयुक्त (हस्तशिल्प) कार्यालय का छत्र पोर्टल।",
    "কারুশিল্প, কারিগর এবং তাঁরা যে বাজারে বিক্রি করেন — সবার জন্য উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয়ের সামগ্রিক পোর্টাল।"
  ],
  [
    "Craft Setu (ai-craftkgp.in), the DCH umbrella portal, carries 18 workshop crafts with 17 toolkits, 22 processes, 174 process steps and 297 tools, 55 artisan webpages and 2,075 NGOs and agencies. The national artisan register, about 29.7 lakh records so far, sits behind an official login, with mobile numbers masked and no bulk download. Through Craft Connect, artisans reach India Handmade, Amazon Karigar, Flipkart and Meesho, with GST help and a courier finder; Craft Setu takes no commission.",
    "विकास आयुक्त (हस्तशिल्प) कार्यालय के छत्र पोर्टल Craft Setu (ai-craftkgp.in) पर कार्यशालाओं के 18 शिल्प हैं — 17 टूलकिट, 22 प्रक्रियाओं, 174 प्रक्रिया-चरणों और 297 उपकरणों के साथ — और 55 कारीगर वेबपेज तथा 2,075 एनजीओ और एजेंसियाँ। राष्ट्रीय कारीगर रजिस्टर, जिसमें अब तक लगभग 29.7 लाख अभिलेख हैं, केवल आधिकारिक लॉगिन से खुलता है; इसमें मोबाइल नंबर छिपे रहते हैं और बल्क डाउनलोड की सुविधा नहीं है। Craft Connect के माध्यम से कारीगर India Handmade, Amazon Karigar, Flipkart और Meesho तक पहुँचते हैं, साथ में जीएसटी में सहायता और कूरियर खोजने की सुविधा मिलती है; Craft Setu कोई कमीशन नहीं लेता।",
    "উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয়ের সামগ্রিক পোর্টাল Craft Setu (ai-craftkgp.in)-এ রয়েছে কর্মশালার 18টি কারুশিল্প — 17টি টুলকিট, 22টি প্রক্রিয়া, 174টি প্রক্রিয়া-ধাপ ও 297টি সরঞ্জামসহ — এবং 55টি কারিগর-ওয়েবপেজ ও 2,075টি এনজিও ও সংস্থা। জাতীয় কারিগর নিবন্ধন-তালিকা, এ পর্যন্ত প্রায় 29.7 লাখ নথি, কেবল দাপ্তরিক লগইনের মাধ্যমে দেখা যায়; তাতে মোবাইল নম্বর আড়াল করা থাকে এবং বাল্ক ডাউনলোডের সুযোগ নেই। Craft Connect-এর মাধ্যমে কারিগরেরা India Handmade, Amazon Karigar, Flipkart ও Meesho-তে পৌঁছান, সঙ্গে থাকে জিএসটি-সহায়তা ও কুরিয়ার খোঁজার সুবিধা; Craft Setu কোনও কমিশন নেয় না।"
  ],
  ["Virtual galleries", "वर्चुअल गैलरियाँ", "ভার্চুয়াল গ্যালারি"],
  [
    "Three craft galleries to walk through in the browser.",
    "ब्राउज़र में ही घूमकर देखी जा सकने वाली तीन शिल्प गैलरियाँ।",
    "ব্রাউজারেই ঘুরে দেখার মতো তিনটি কারুশিল্প-গ্যালারি।"
  ],
  [
    "Craft Setu carries three virtual walkthroughs: the Hand Block Printing gallery, the Clay Traditions pavilion and the 3D Heritage Gallery with its Sculpture Court. The Centre has also built a Kallakurichi walkthrough and the Indian Handicrafts Gallery, a market game with a sales dashboard.",
    "Craft Setu पर तीन वर्चुअल भ्रमण हैं: हस्त ठप्पा छपाई गैलरी, मिट्टी की परंपराओं का मंडप, और अपने मूर्तिकला प्रांगण के साथ 3डी विरासत गैलरी। केंद्र ने कल्लाकुरिची का एक वर्चुअल भ्रमण और भारतीय हस्तशिल्प गैलरी भी बनाई है, जो बिक्री डैशबोर्ड वाला एक बाज़ार-खेल है।",
    "Craft Setu-তে রয়েছে তিনটি ভার্চুয়াল ভ্রমণ: হাতে ব্লক ছাপাইয়ের গ্যালারি, মাটির ঐতিহ্যের মণ্ডপ, এবং ভাস্কর্য-প্রাঙ্গণসহ 3ডি ঐতিহ্য গ্যালারি। কেন্দ্র কাল্লাকুরিচির একটি ভার্চুয়াল ভ্রমণ এবং ভারতীয় হস্তশিল্প গ্যালারিও তৈরি করেছে — বিক্রির ড্যাশবোর্ডসহ একটি বাজার-খেলা।"
  ],
  ["Kala Vigyan", "Kala Vigyan", "Kala Vigyan"],
  [
    "The science behind each craft, with every figure checked against a quoted source.",
    "हर शिल्प के पीछे का विज्ञान, जिसका हर आँकड़ा किसी उद्धृत स्रोत से जाँचा गया है।",
    "প্রতিটি কারুশিল্পের পেছনের বিজ্ঞান, যার প্রতিটি সংখ্যা কোনও উদ্ধৃত উৎসের সঙ্গে মিলিয়ে দেখা।"
  ],
  [
    "Kala Vigyan sets out the science behind craft for the workshop traditions. Every craft page is built to the Kutch Ajrakh standard: open-licence pictures found and credited, maps from the craft's own places, interactive figures from cited facts, and PDF and Word downloads. Every figure, unit and date in an answer must match a quoted source, or the sentence is held back; expert validation comes next.",
    "Kala Vigyan कार्यशालाओं की परंपराओं के लिए शिल्प के पीछे का विज्ञान प्रस्तुत करता है। हर शिल्प-पृष्ठ कच्छ के अजरख के मानक पर बनाया जाता है: खोजे गए और साभार दिए गए मुक्त लाइसेंस वाले चित्र, शिल्प के अपने स्थानों के मानचित्र, संदर्भ-सहित तथ्यों से बने इंटरैक्टिव आरेख, और पीडीएफ़ तथा वर्ड में डाउनलोड। किसी उत्तर का हर आँकड़ा, इकाई और तिथि किसी उद्धृत स्रोत से मेल खाना चाहिए, नहीं तो वह वाक्य रोक लिया जाता है; आगे विशेषज्ञों द्वारा सत्यापन होगा।",
    "Kala Vigyan কর্মশালার ঐতিহ্যগুলির জন্য কারুশিল্পের পেছনের বিজ্ঞান তুলে ধরে। প্রতিটি কারুশিল্পের পাতা কচ্ছের আজরখের মান অনুযায়ী তৈরি: খুঁজে বের করা ও সৌজন্য-উল্লেখসহ মুক্ত লাইসেন্সের ছবি, কারুশিল্পের নিজস্ব জায়গাগুলির মানচিত্র, সূত্র-উল্লেখিত তথ্য থেকে গড়া ইন্টারঅ্যাকটিভ রেখচিত্র, এবং পিডিএফ ও ওয়ার্ডে ডাউনলোড। কোনও উত্তরের প্রতিটি সংখ্যা, একক ও তারিখ কোনও উদ্ধৃত উৎসের সঙ্গে মিলতে হবে, নইলে সেই বাক্যটি আটকে রাখা হয়; এরপর হবে বিশেষজ্ঞদের যাচাই।"
  ],
  ["Digital learning platform", "डिजिटल शिक्षण प्लेटफ़ॉर्म", "ডিজিটাল শিক্ষা প্ল্যাটফর্ম"],
  [
    "Learning traditional crafts with AI, starting from a review of what already exists.",
    "एआई की मदद से पारंपरिक शिल्प सीखना, जो पहले से मौजूद है उसकी समीक्षा से शुरुआत करते हुए।",
    "এআই-এর সাহায্যে প্রথাগত কারুশিল্প শেখা, যা আগে থেকেই আছে তার পর্যালোচনা দিয়ে শুরু করে।"
  ],
  [
    "A state-of-the-art review found AI-supported learning for traditional crafts largely unexplored and ordered four directions by feasibility: a grounded craft Q&A tutor answering only from one craft's Science Behind Craft report, structured learning modules, multilingual and voice access, and video-based technique feedback. The tutor is ready to prototype; the first craft, the learners and the format are being chosen. Tutorials, Kala Vigyan, Immersive Episteme and short films already count towards its first version.",
    "मौजूदा शोध की एक समीक्षा में पाया गया कि पारंपरिक शिल्पों के लिए एआई-सहायित शिक्षण अब तक काफ़ी हद तक अनछुआ है, और उसने चार दिशाओं को व्यवहार्यता के क्रम में रखा: किसी एक शिल्प की “शिल्प के पीछे का विज्ञान” रिपोर्ट से ही उत्तर देने वाला, स्रोत पर टिका शिल्प प्रश्नोत्तर ट्यूटर; संरचित शिक्षण मॉड्यूल; बहुभाषी और ध्वनि-आधारित पहुँच; और वीडियो के आधार पर तकनीक पर प्रतिक्रिया। ट्यूटर का प्रोटोटाइप बनाने की तैयारी पूरी है; पहला शिल्प, शिक्षार्थी और प्रारूप चुने जा रहे हैं। ट्यूटोरियल, Kala Vigyan, Immersive Episteme और लघु फ़िल्में पहले से इसके पहले संस्करण का हिस्सा हैं।",
    "বিদ্যমান গবেষণার একটি পর্যালোচনায় দেখা গেছে, প্রথাগত কারুশিল্পের জন্য এআই-সহায়ক শিক্ষা এখনও প্রায় অনাবিষ্কৃত; পর্যালোচনাটি সম্ভাব্যতার ক্রমে চারটি দিক সাজিয়েছে: কেবল একটি কারুশিল্পের “কারুশিল্পের পেছনের বিজ্ঞান” প্রতিবেদন থেকেই উত্তর দেওয়া, উৎসে নিবদ্ধ একটি কারুশিল্প-প্রশ্নোত্তর টিউটর; কাঠামোবদ্ধ শিক্ষা-মডিউল; বহুভাষিক ও কণ্ঠস্বরে ব্যবহারের সুবিধা; এবং ভিডিও দেখে কৌশল নিয়ে মতামত। টিউটরটির প্রোটোটাইপ তৈরির প্রস্তুতি সম্পূর্ণ; প্রথম কারুশিল্প, শিক্ষার্থী ও ধরন বাছাই চলছে। টিউটোরিয়াল, Kala Vigyan, Immersive Episteme ও স্বল্পদৈর্ঘ্যের চলচ্চিত্র ইতিমধ্যেই এর প্রথম সংস্করণের অংশ।"
  ],
  ["BorderGen", "BorderGen", "BorderGen"],
  [
    "Outline borders drawn from chosen motifs, in Bishnupur terracotta and Odia Pattachitra styles.",
    "चुने गए अलंकरण-चिह्नों (motifs) से बनी, केवल रेखाओं वाली किनारियाँ, बिष्णुपुर टेराकोटा और ओड़िया पट्टचित्र शैलियों में।",
    "বেছে নেওয়া মোটিফ থেকে আঁকা, কেবল রেখায় গড়া পাড় — বিষ্ণুপুরের পোড়ামাটি ও ওড়িয়া পটচিত্রের শৈলীতে।"
  ],
  [
    "A person chooses motifs with picture buttons and BorderGen draws an outline-only border around a frame, saved as SVG, in two traditions: Bishnupur terracotta temple tiles and Odia Pattachitra paintings. It was built from very little material with one lightweight statistical shape model, not a neural network, and on material it had not seen it rebuilt strokes to within 2–4%. It is online as a demo.",
    "कोई व्यक्ति चित्र वाले बटनों से अलंकरण-चिह्न चुनता है, और BorderGen एक फ़्रेम के चारों ओर केवल रेखाओं वाली किनारी बनाता है, जो एसवीजी के रूप में सहेजी जाती है — दो परंपराओं में: बिष्णुपुर के मंदिरों की टेराकोटा टाइलें और ओड़िया पट्टचित्र चित्रकला। इसे बहुत कम सामग्री से, एक हल्के सांख्यिकीय आकृति-मॉडल से बनाया गया, न्यूरल नेटवर्क से नहीं, और जो सामग्री इसने पहले नहीं देखी थी, उस पर इसने रेखाओं को 2–4% के भीतर फिर से बनाया। यह डेमो के रूप में ऑनलाइन उपलब्ध है।",
    "কেউ ছবির বোতাম দিয়ে মোটিফ বেছে নেন, আর BorderGen একটি ফ্রেমের চারপাশে কেবল রেখায় গড়া পাড় এঁকে দেয়, যা এসভিজি হিসেবে সংরক্ষিত হয় — দুটি ঐতিহ্যে: বিষ্ণুপুরের মন্দিরের পোড়ামাটির ফলক এবং ওড়িয়া পটচিত্র। এটি তৈরি হয়েছে খুব অল্প উপকরণ থেকে, একটিমাত্র হালকা পরিসংখ্যানভিত্তিক আকৃতি-মডেল দিয়ে, নিউরাল নেটওয়ার্ক দিয়ে নয়; আর যে উপকরণ এটি আগে দেখেনি, তাতে এটি রেখাগুলি 2–4%-এর মধ্যে পুনর্গঠন করেছে। এটি ডেমো হিসেবে অনলাইনে রয়েছে।"
  ],
  [
    "Mughal and Kangra miniature art generator",
    "मुग़ल और कांगड़ा लघुचित्र कला जनरेटर",
    "মুঘল ও কাংড়া অণুচিত্র জেনারেটর"
  ],
  [
    "Generating images in the style of Mughal and Kangra miniature painting.",
    "मुग़ल और कांगड़ा लघुचित्रों की शैली में चित्र बनाना।",
    "মুঘল ও কাংড়া অণুচিত্রের শৈলীতে ছবি তৈরি।"
  ],
  [
    "An art generator app for Mughal and Kangra miniatures, now live. Its generative pipelines moved through successive model generations, from Stable Diffusion 1.5 to SDXL and FLUX.1 DEV, with LoRA fine-tuning on a curated set of over 1,000 images of Mughal, Pahari and Ragamala art.",
    "मुग़ल और कांगड़ा लघुचित्रों के लिए एक कला जनरेटर ऐप, जो अब चालू है। इसकी जनरेटिव पाइपलाइनें मॉडलों की लगातार पीढ़ियों से गुज़रीं — Stable Diffusion 1.5 से SDXL और FLUX.1 DEV तक — और मुग़ल, पहाड़ी और रागमाला कला के 1,000 से अधिक चित्रों के चुने हुए संकलन पर LoRA फ़ाइन-ट्यूनिंग की गई।",
    "মুঘল ও কাংড়া অণুচিত্রের জন্য একটি চিত্র-জেনারেটর অ্যাপ, এখন চালু। এর জেনারেটিভ পাইপলাইন পরপর কয়েক প্রজন্মের মডেলের মধ্য দিয়ে এগিয়েছে — Stable Diffusion 1.5 থেকে SDXL ও FLUX.1 DEV পর্যন্ত — মুঘল, পাহাড়ি ও রাগমালা চিত্রকলার 1,000-এর বেশি ছবির বাছাই করা সংকলনে LoRA ফাইন-টিউনিংসহ।"
  ],
  [
    "Artform classifier and image validator",
    "कला-रूप वर्गीकारक और चित्र सत्यापक",
    "শিল্পরূপ শ্রেণিবিভাজক ও ছবি-যাচাইকারী"
  ],
  [
    "Recognising art forms in images, with an image validator to follow.",
    "चित्रों में कला-रूपों की पहचान, और आगे एक चित्र सत्यापक।",
    "ছবিতে শিল্পরূপ শনাক্ত করা, সঙ্গে আসছে একটি ছবি-যাচাইকারী।"
  ],
  [
    "The artform classifier recognises art forms in images and has a demo video; a second classifier has been added. The image validator is in progress.",
    "कला-रूप वर्गीकारक चित्रों में कला-रूपों को पहचानता है और इसका एक डेमो वीडियो है; एक दूसरा वर्गीकारक भी जोड़ा गया है। चित्र सत्यापक पर काम चल रहा है।",
    "শিল্পরূপ শ্রেণিবিভাজকটি ছবিতে শিল্পরূপ শনাক্ত করে, এবং এর একটি ডেমো ভিডিও আছে; দ্বিতীয় একটি শ্রেণিবিভাজকও যোগ করা হয়েছে। ছবি-যাচাইকারীর কাজ চলছে।"
  ],
  ["Toolkit work and reports", "टूलकिट कार्य और रिपोर्टें", "টুলকিটের কাজ ও প্রতিবেদন"],
  ["Prototypes and tool documentation", "प्रोटोटाइप और उपकरण प्रलेखन", "প্রোটোটাইপ ও সরঞ্জামের নথিভুক্তি"],
  ["Prototype development", "प्रोटोटाइप विकास", "প্রোটোটাইপ নির্মাণ"],
  ["Conceptualised and developed the belt", "बेल्ट की संकल्पना और विकास", "বেল্টের ধারণা ও নির্মাণ"],
  ["Market talks across the verticals", "कार्यधाराओं में बाज़ार पर व्याख्यान", "কর্মধারা জুড়ে বাজার নিয়ে বক্তৃতা"],
  ["Field Repository app", "क्षेत्र-अभिलेख भंडार ऐप", "ক্ষেত্রসমীক্ষার নথিভান্ডার অ্যাপ"],
  [
    "Design Repository and ministry dashboard",
    "डिज़ाइन भंडार और मंत्रालय डैशबोर्ड",
    "ডিজাইন ভান্ডার ও মন্ত্রকের ড্যাশবোর্ড"
  ],
  ["QalaConnect search and RAG", "QalaConnect खोज और आरएजी", "QalaConnect অনুসন্ধান ও আরএজি"],
  ["Image-to-3D maker", "चित्र से 3डी बनाने का साधन", "ছবি থেকে 3ডি তৈরির ব্যবস্থা"],
  ["Craft Setu and Craft Connect", "Craft Setu और Craft Connect", "Craft Setu ও Craft Connect"],
  ["Virtual Galleries 1 and 2", "वर्चुअल गैलरी 1 और 2", "ভার্চুয়াল গ্যালারি 1 ও 2"],
  ["Virtual Galleries 1 to 3", "वर्चुअल गैलरी 1 से 3", "ভার্চুয়াল গ্যালারি 1 থেকে 3"],
  ["Virtual Gallery 3", "वर्चुअल गैलरी 3", "ভার্চুয়াল গ্যালারি 3"],
  [
    "Kala Vigyan, science behind craft",
    "Kala Vigyan, शिल्प के पीछे का विज्ञान",
    "Kala Vigyan, কারুশিল্পের পেছনের বিজ্ঞান"
  ],
  [
    "Digital learning state-of-the-art review",
    "डिजिटल शिक्षण पर मौजूदा शोध की समीक्षा",
    "ডিজিটাল শিক্ষা নিয়ে বিদ্যমান গবেষণার পর্যালোচনা"
  ],
  ["Pedagogy and tutorials", "शिक्षाशास्त्र और ट्यूटोरियल", "শিক্ষণবিদ্যা ও টিউটোরিয়াল"],
  ["Udayagiri spoon story", "उदयगिरि के चम्मच की कहानी", "উদয়গিরির চামচের গল্প"],
  ["Immersive Episteme", "Immersive Episteme", "Immersive Episteme"],
  [
    "BorderGen and border generator prototype",
    "BorderGen और किनारी जनरेटर प्रोटोटाइप",
    "BorderGen ও পাড়-জেনারেটরের প্রোটোটাইপ"
  ],
  ["Mughal and Kangra art generator", "मुग़ल और कांगड़ा कला जनरेटर", "মুঘল ও কাংড়া চিত্র-জেনারেটর"],

  // ── Crafts: names, summaries and regions (scripts/content-2026-12-26-crafts.ts runs first) ──
  ["Dabu Hand Block Printing", "दाबू हस्त ठप्पा छपाई", "দাবু হাতে ব্লক ছাপাই"],
  [
    "A mud-resist hand block printing craft of Rajasthan. A paste of black clay, slaked lime and gum, the dabu, is printed onto cloth with carved wooden blocks; when the cloth is dyed in indigo, the printed pattern resists the dye and stays pale.",
    "यह राजस्थान का एक हस्त ठप्पा छपाई शिल्प है, जिसमें मिट्टी रंगरोधक का काम करती है। काली मिट्टी, बुझे चूने और गोंद का लेप, यानी दाबू, नक्काशीदार लकड़ी के ठप्पों से कपड़े पर छापा जाता है; जब कपड़े को नील में रंगा जाता है, तो छपा हुआ नमूना रंग को रोकता है और हल्के रंग का बना रहता है।",
    "এটি রাজস্থানের হাতে ব্লক ছাপাইয়ের একটি কারুশিল্প, যাতে মাটি রং-রোধকের কাজ করে। কালো মাটি, কলিচুন ও আঠার একটি লেই, অর্থাৎ দাবু, খোদাই করা কাঠের ব্লক দিয়ে কাপড়ে ছাপা হয়; কাপড়টি নীলে রং করলে ছাপা নকশাটি রং আটকে দেয় এবং ফিকে থেকে যায়।"
  ],
  ["Bagru Hand Block Print", "बगरू हस्त ठप्पा छपाई", "বাগ্রুর হাতে ব্লক ছাপাই"],
  [
    "Bagru Hand Block Print is a registered geographical indication produced in Bagru, Kaladera, Jahota and Jairampura in Jaipur district, Rajasthan, with Bagru town the main production centre. Its traditional skill is described as an asset of the Chhipas of Bagru, and its designs are stamped with wooden hand blocks, mostly on cotton. The GI application describes its colours as mostly vegetable dyes, while Kathju and Kashyap reported in 2025, citing Gaatha, chemical dyes in abundance and natural dyes only for specific orders. Traditional prints are dominated by red and black on a mostly off-white or cream ground, and Bagru is known for its mastery of dabu, a resist printed with thick black mud paste.",
    "बगरू हस्त ठप्पा छपाई एक पंजीकृत भौगोलिक संकेतक है, जिसका उत्पादन राजस्थान के जयपुर ज़िले के बगरू, कालाडेरा, जाहोता और जयरामपुरा में होता है, और बगरू कस्बा इसका मुख्य उत्पादन केंद्र है। इसके पारंपरिक कौशल को बगरू के छीपों की संपत्ति बताया गया है, और इसके डिज़ाइन लकड़ी के ठप्पों से हाथ से, अधिकतर सूती कपड़े पर, छापे जाते हैं। जीआई आवेदन इसके रंगों को अधिकतर वनस्पति रंग बताता है, जबकि काठजू और कश्यप ने 2025 में गाथा का हवाला देते हुए बताया कि रासायनिक रंगों का भरपूर उपयोग होता है और प्राकृतिक रंग केवल विशेष ऑर्डरों के लिए लगाए जाते हैं। पारंपरिक छापों में अधिकतर मटमैली सफ़ेद या क्रीम रंग की ज़मीन पर लाल और काला रंग प्रधान रहता है, और बगरू दाबू में अपनी महारत के लिए जाना जाता है, जो गाढ़े काले मिट्टी के लेप से छापा जाने वाला रंगरोधक है।",
    "বাগ্রুর হাতে ব্লক ছাপাই একটি নিবন্ধিত ভৌগোলিক নির্দেশক, যা রাজস্থানের জয়পুর জেলার বাগ্রু, কালাডেরা, জাহোতা ও জয়রামপুরায় তৈরি হয়; এর প্রধান উৎপাদনকেন্দ্র বাগ্রু শহর। এর প্রথাগত দক্ষতাকে বাগ্রুর ছিপাদের সম্পদ বলে বর্ণনা করা হয়েছে, এবং এর ডিজাইন কাঠের ব্লক দিয়ে হাতে, বেশির ভাগই সুতির কাপড়ে, ছাপা হয়। জিআই আবেদনে এর রংকে মূলত উদ্ভিজ্জ রং বলা হয়েছে, অথচ কাঠজু ও কাশ্যপ 2025 সালে গাথার সূত্র উদ্ধৃত করে জানিয়েছেন যে রাসায়নিক রং প্রচুর ব্যবহার হয়, আর প্রাকৃতিক রং কেবল বিশেষ অর্ডারের জন্য। প্রথাগত ছাপে সাধারণত ঘিয়ে-সাদা বা ক্রিম রঙের জমিনে লাল ও কালোর প্রাধান্য থাকে, এবং বাগ্রু দাবুতে তার দক্ষতার জন্য পরিচিত — ঘন কালো মাটির লেই দিয়ে ছাপা একটি রং-রোধক।"
  ],
  ["Sanganeri Hand Block Printing", "सांगानेरी हस्त ठप्पा छपाई", "সাঙ্গানেরি হাতে ব্লক ছাপাই"],
  [
    "Sanganeri hand block printing stamps designs on cloth with wooden hand blocks, mainly in Sanganer town and nearby villages of Jaipur district, on a white base, as the GI application specifies, with delicate floral motifs. The GI application states that its art and skill are limited to the Chhipa community, while Kharadi turners make the blocks from dried shisham, gurjan, mango and teak wood. George Watt called Sanganer the very metropolis of India's calico-printing craft in art conceptions and technique, and Ritu Kumar named fast colours and well-proportioned lyrical motifs as its printers' main contributions. The GI application calls tapai, the sun bleaching that whitens a ground over-dyed by alizarin, the most typical part of Sanganeri production.",
    "सांगानेरी हस्त ठप्पा छपाई में, मुख्य रूप से जयपुर ज़िले के सांगानेर कस्बे और आसपास के गाँवों में, लकड़ी के ठप्पों से हाथ से कपड़े पर डिज़ाइन छापे जाते हैं — जीआई आवेदन के निर्देश के अनुसार सफ़ेद आधार पर, नाज़ुक फूलदार अलंकरण-चिह्नों के साथ। जीआई आवेदन में कहा गया है कि इसकी कला और कौशल छीपा समुदाय तक सीमित हैं, जबकि खरादी कारीगर सूखी शीशम, गर्जन, आम और सागौन की लकड़ी से ठप्पे बनाते हैं। जॉर्ज वॉट ने कला-संकल्पनाओं और तकनीक की दृष्टि से सांगानेर को भारत के कैलिको-छपाई शिल्प का असली महानगर कहा था, और रितु कुमार ने पक्के रंगों और सुडौल, लयात्मक अलंकरण-चिह्नों को यहाँ के छपाई करने वालों का मुख्य योगदान बताया। जीआई आवेदन तपाई को, यानी धूप में होने वाली उस विरंजन-क्रिया को जो एलिज़रिन की रंगाई में रंग चढ़ी ज़मीन को सफ़ेद करती है, सांगानेरी उत्पादन का सबसे विशिष्ट अंग बताता है।",
    "সাঙ্গানেরি হাতে ব্লক ছাপাইয়ে কাঠের ব্লক দিয়ে হাতে কাপড়ে ডিজাইন ছাপা হয় — প্রধানত জয়পুর জেলার সাঙ্গানের শহর ও কাছাকাছি গ্রামগুলিতে, জিআই আবেদনের নির্দেশ অনুযায়ী সাদা জমিনে, সূক্ষ্ম ফুলেল মোটিফসহ। জিআই আবেদনে বলা হয়েছে যে এর শিল্প ও দক্ষতা ছিপা সম্প্রদায়ের মধ্যেই সীমাবদ্ধ, আর খরাদি কুঁদকারেরা শুকনো শিশু, গর্জন, আম ও সেগুন কাঠ দিয়ে ব্লক তৈরি করেন। জর্জ ওয়াট শিল্পভাবনা ও কৌশলের দিক থেকে সাঙ্গানেরকে ভারতের ক্যালিকো-ছাপাই কারুশিল্পের আসল মহানগর বলেছিলেন, আর রিতু কুমার পাকা রং ও সুষম, ছন্দোময় মোটিফকে এখানকার ছাপার কারিগরদের প্রধান অবদান বলে উল্লেখ করেছেন। জিআই আবেদন তপাইকে, অর্থাৎ রোদে বিরঞ্জনের যে প্রক্রিয়া অ্যালিজারিনে রং ধরে যাওয়া জমিনকে সাদা করে, সাঙ্গানেরি উৎপাদনের সবচেয়ে বৈশিষ্ট্যপূর্ণ অংশ বলেছে।"
  ],
  ["Kutch Ajrakh", "कच्छ का अजरख", "কচ্ছের আজরখ"],
  [
    "Kutch Ajrakh is an elaborate resist block-printing technique of direct and resist printing and dyeing, made by Khatri artisans as a double-sided textile. Its tradition is kept up in the Kutch villages of Ajrakhpur, Dhamadka and Khavda, and its process and designs are common to Sindh, where it originated, and to Barmer district of Rajasthan. A traditional piece needs all four colours, blue, black, red and white, and the most highly prized cloths were printed identically on both sides.",
    "कच्छ का अजरख सीधी और रंगरोधी छपाई तथा रंगाई की एक जटिल रंगरोधी ठप्पा छपाई तकनीक है, जिससे खत्री कारीगर दोतरफ़ा वस्त्र बनाते हैं। इसकी परंपरा कच्छ के अजरखपुर, धमड़का और खावड़ा गाँवों में जीवित है, और इसकी प्रक्रिया और डिज़ाइन सिंध में, जहाँ इसका उद्गम हुआ, और राजस्थान के बाड़मेर ज़िले में एक समान हैं। पारंपरिक कृति में चारों रंग — नीला, काला, लाल और सफ़ेद — ज़रूरी होते हैं, और सबसे मूल्यवान कपड़े दोनों ओर हूबहू एक जैसे छापे जाते थे।",
    "কচ্ছের আজরখ সরাসরি ও রং-রোধী ছাপাই এবং রং করার একটি জটিল রং-রোধী ব্লক ছাপাইয়ের কৌশল, যা দিয়ে খত্রী কারিগরেরা দু-পিঠের বস্ত্র তৈরি করেন। এর ঐতিহ্য টিকে আছে কচ্ছের আজরখপুর, ধমড়কা ও খাবড়া গ্রামে, এবং এর প্রক্রিয়া ও ডিজাইন সিন্ধু প্রদেশে, যেখানে এর উৎপত্তি, আর রাজস্থানের বাড়মের জেলায় একই রকম। একটি প্রথাগত কাজে চারটি রংই — নীল, কালো, লাল ও সাদা — লাগে, আর সবচেয়ে মূল্যবান কাপড়গুলির দুই পিঠে হুবহু একই রকম ছাপা হত।"
  ],
  ["Machilipatnam Kalamkari", "मछलीपट्टनम कलमकारी", "মসুলিপত্তনম কলমকারি"],
  [
    "The GI application describes Machilipatnam Kalamkari as visually identified by all-over floral twine and Persian designs, block printed by traditional laborious methods with natural vegetable dyes. Production is centred on Pedana town and nearby Machilipatnam, Polavaram and Kappaladoddi in Krishna district, Andhra Pradesh; the GI application adds Chirala. It is one of the two main kalamkari styles: Machilipatnam designs are first block printed with carved wooden blocks, whereas Srikalahasti textiles are painted with pens. Production is carried out in karkhanas, commercial workshops where block makers, washers and printers work under the same roof.",
    "जीआई आवेदन के अनुसार मछलीपट्टनम कलमकारी देखते ही पूरे कपड़े पर फैली फूलदार बेलों और फ़ारसी डिज़ाइनों से पहचानी जाती है, जिन्हें पारंपरिक श्रमसाध्य विधियों से, प्राकृतिक वनस्पति रंगों द्वारा, ठप्पों से छापा जाता है। उत्पादन का केंद्र आंध्र प्रदेश के कृष्णा ज़िले का पेडना कस्बा और पास के मछलीपट्टनम, पोलावरम और कप्पलदोड्डी हैं; जीआई आवेदन इनमें चीराला को भी जोड़ता है। यह कलमकारी की दो मुख्य शैलियों में से एक है: मछलीपट्टनम के डिज़ाइन पहले नक्काशीदार लकड़ी के ठप्पों से छापे जाते हैं, जबकि श्रीकालहस्ती के वस्त्र कलमों से चित्रित किए जाते हैं। उत्पादन कारख़ानों में होता है — ऐसी व्यावसायिक कार्यशालाओं में, जहाँ ठप्पे बनाने वाले, धुलाई करने वाले और छपाई करने वाले एक ही छत के नीचे काम करते हैं।",
    "জিআই আবেদন অনুযায়ী মসুলিপত্তনম কলমকারি দেখামাত্র চেনা যায় সারা কাপড় জুড়ে ছড়ানো ফুলেল লতা ও পারসিক ডিজাইন দেখে, যা প্রথাগত শ্রমসাধ্য পদ্ধতিতে, প্রাকৃতিক উদ্ভিজ্জ রং দিয়ে, ব্লকে ছাপা হয়। উৎপাদনের কেন্দ্র অন্ধ্রপ্রদেশের কৃষ্ণা জেলার পেদানা শহর এবং কাছের মসুলিপত্তনম, পোলাভরম ও কাপ্পালাদোড্ডি; জিআই আবেদন এর সঙ্গে চিরালাকেও যোগ করে। এটি কলমকারির দুটি প্রধান শৈলীর একটি: মসুলিপত্তনমের ডিজাইন প্রথমে খোদাই করা কাঠের ব্লকে ছাপা হয়, অথচ শ্রীকালহস্তীর বস্ত্র কলম দিয়ে আঁকা হয়। উৎপাদন হয় কারখানায় — এমন বাণিজ্যিক কর্মশালায়, যেখানে ব্লক-নির্মাতা, ধোলাইকর্মী ও ছাপার কারিগরেরা একই ছাদের নিচে কাজ করেন।"
  ],
  ["Cane & Bamboo Craft", "बेंत और बाँस शिल्प", "বেত ও বাঁশের কারুশিল্প"],
  [
    "Cane and bamboo craft works bamboo, a woody, strong and exceptionally fast-growing grass, and cane, the solid, strong and highly flexible stem of climbing rattan palms. People have used bamboo since time immemorial to craft utilitarian, decorative and even ritualistic objects, and in North-East India bamboo craftsmanship is popular and widespread among the ethnic groups. The craft is practised in Assam, Tripura and the North Eastern States, and in Kerala, Odisha, West Bengal and Tamil Nadu. Starch makes bamboo more attractive to microorganisms and rattan liable to fungi and insects; treatments include water leaching, smoking, boron salts and, for cane, curing in a hot oil bath.",
    "बेंत और बाँस शिल्प में बाँस और बेंत पर काम होता है। बाँस एक काष्ठीय, मज़बूत और असाधारण तेज़ी से बढ़ने वाली घास है, और बेंत लता की तरह चढ़ने वाले रतन ताड़ों का ठोस, मज़बूत और अत्यंत लचीला तना है। लोग अनादि काल से बाँस से उपयोगी, सजावटी और यहाँ तक कि अनुष्ठान से जुड़ी वस्तुएँ बनाते आए हैं, और पूर्वोत्तर भारत के जातीय समूहों में बाँस का शिल्प-कौशल लोकप्रिय और व्यापक है। यह शिल्प असम, त्रिपुरा और पूर्वोत्तर राज्यों में, तथा केरल, ओडिशा, पश्चिम बंगाल और तमिलनाडु में प्रचलित है। स्टार्च के कारण बाँस सूक्ष्मजीवों को अधिक आकर्षित करता है और रतन पर कवक और कीटों का ख़तरा रहता है; इनके उपचारों में पानी से निक्षालन, धुआँ देना, बोरॉन लवण और, बेंत के लिए, गर्म तेल में डुबोकर पकाना शामिल हैं।",
    "বেত ও বাঁশের কারুশিল্পে কাজ হয় বাঁশ আর বেত নিয়ে। বাঁশ একটি কাষ্ঠল, মজবুত ও অসাধারণ দ্রুত বেড়ে ওঠা ঘাস, আর বেত হল লতানো পাম-জাতীয় বেতগাছের নিরেট, মজবুত ও অত্যন্ত নমনীয় কাণ্ড। মানুষ অনাদিকাল থেকে বাঁশ দিয়ে ব্যবহারিক, আলংকারিক, এমনকি আচার-অনুষ্ঠানের জিনিসও তৈরি করে আসছে, এবং উত্তর-পূর্ব ভারতের জাতিগোষ্ঠীগুলির মধ্যে বাঁশের কারুকাজ জনপ্রিয় ও ব্যাপক। এই কারুশিল্পের চর্চা হয় আসাম, ত্রিপুরা ও উত্তর-পূর্বের রাজ্যগুলিতে, এবং কেরল, ওড়িশা, পশ্চিমবঙ্গ ও তামিলনাড়ুতে। শ্বেতসারের কারণে বাঁশ অণুজীবদের কাছে বেশি আকর্ষণীয় হয়ে ওঠে এবং বেতগাছে ছত্রাক ও পোকার আক্রমণের আশঙ্কা থাকে; এর প্রতিকারের মধ্যে আছে জলে নিক্ষালন, ধোঁয়া দেওয়া, বোরন লবণ এবং বেতের ক্ষেত্রে গরম তেলে ডুবিয়ে পাকা করা।"
  ],
  ["Bareilly Cane & Bamboo Craft", "बरेली का बेंत और बाँस शिल्प", "বেরেলির বেত ও বাঁশের কারুশিল্প"],
  [
    "The GI application says that in Bareilly, Uttar Pradesh, cane and bamboo, and in one passage also wood, are the most commonly used materials for furniture and household items needed in daily life. The GI application makes the furniture frame of thick bamboo by heating, bending and joining (another passage says thick cane), finally rounded with thin processed cane called gola. The district administration calls Bareilly a production centre for cane (bans) furniture, and the GI journal text of December 2023 says nearly 1500 artisans are engaged in furniture work in Bareilly in bamboo, cane and wood. Bareilly Cane & Bamboo Craft, which the GI registry's record names Bareilly Furniture, is GI application 926, advertised in Geographical Indications Journal 187 and registered with certificate 639 on 16 April 2024.",
    "जीआई आवेदन के अनुसार उत्तर प्रदेश के बरेली में रोज़मर्रा के जीवन में काम आने वाले फ़र्नीचर और घरेलू सामान के लिए सबसे अधिक बेंत और बाँस का, और एक अंश के अनुसार लकड़ी का भी, उपयोग होता है। जीआई आवेदन के अनुसार फ़र्नीचर का ढाँचा मोटे बाँस को गर्म करके, मोड़कर और जोड़कर बनाया जाता है (एक अन्य अंश में मोटा बेंत कहा गया है), और अंत में उसे गोला कहलाने वाले पतले, संसाधित बेंत से गोलाई दी जाती है। ज़िला प्रशासन बरेली को बेंत (बाँस) फ़र्नीचर का उत्पादन केंद्र बताता है, और दिसंबर 2023 की जीआई पत्रिका के पाठ के अनुसार बरेली में लगभग 1500 कारीगर बाँस, बेंत और लकड़ी के फ़र्नीचर के काम में लगे हैं। बरेली का बेंत और बाँस शिल्प, जिसे जीआई रजिस्ट्री का अभिलेख बरेली फ़र्नीचर नाम देता है, जीआई आवेदन 926 है, जो भौगोलिक संकेतक पत्रिका 187 में विज्ञापित हुआ और 16 अप्रैल 2024 को प्रमाणपत्र 639 के साथ पंजीकृत हुआ।",
    "জিআই আবেদন অনুযায়ী উত্তরপ্রদেশের বেরেলিতে দৈনন্দিন জীবনে দরকারি আসবাব ও গৃহস্থালির জিনিসপত্রের জন্য সবচেয়ে বেশি ব্যবহৃত উপকরণ হল বেত ও বাঁশ, আর একটি অংশ অনুযায়ী কাঠও। জিআই আবেদন অনুযায়ী আসবাবের কাঠামো তৈরি হয় মোটা বাঁশ গরম করে, বাঁকিয়ে ও জুড়ে (আরেকটি অংশে মোটা বেতের কথা বলা হয়েছে), আর শেষে গোলা নামের সরু, প্রক্রিয়াজাত বেত দিয়ে তাকে গোলাকার করা হয়। জেলা প্রশাসন বেরেলিকে বেতের (বাঁস) আসবাবের উৎপাদনকেন্দ্র বলে, এবং ডিসেম্বর 2023-এর জিআই জার্নালের পাঠ অনুযায়ী বেরেলিতে প্রায় 1500 কারিগর বাঁশ, বেত ও কাঠের আসবাবের কাজে যুক্ত। বেরেলির বেত ও বাঁশের কারুশিল্প, জিআই রেজিস্ট্রির নথিতে যার নাম বেরেলি ফার্নিচার, জিআই আবেদন 926; এটি ভৌগোলিক নির্দেশক জার্নাল 187-এ বিজ্ঞাপিত হয় এবং 16 এপ্রিল 2024 তারিখে শংসাপত্র 639 নিয়ে নিবন্ধিত হয়।"
  ],
  ["Uttarakhand Ringal Craft", "उत्तराखंड का रिंगाल शिल्प", "উত্তরাখণ্ডের রিঙ্গাল কারুশিল্প"],
  [
    "The GI application describes ringal weaving as an age-old craft of Uttarakhand, in which a special species of dwarf ringal, a thin reed-like bamboo, is woven into baskets, bins, mats and other utility items. Its weavers are known as Rudiya or Rudia, whom Sundriyal and Sundriyal describe as mainly marginalised scheduled caste families, and the GI application names Chamoli, Bageshwar, Pithoragarh, Almora and Rudraprayag among the places where ringal weaving gives a livelihood. The GI application names four ringal species, and elsewhere five, and sources differ on which species is dev ringal and which weavers use most. Uttarakhand Ringal Craft is registered as a geographical indication under application 652, with certificate number 391 dated 14 September 2021.",
    "जीआई आवेदन रिंगाल बुनाई को उत्तराखंड का एक सदियों पुराना शिल्प बताता है, जिसमें बौने रिंगाल की एक विशेष प्रजाति से, जो सरकंडे जैसा पतला बाँस है, टोकरियाँ, डलियाँ, चटाइयाँ और उपयोग की अन्य वस्तुएँ बुनी जाती हैं। इसके बुनकर रुड़िया कहलाते हैं, जिन्हें सुंदरियाल और सुंदरियाल मुख्य रूप से हाशिये पर रहे अनुसूचित जाति के परिवार बताते हैं, और जीआई आवेदन चमोली, बागेश्वर, पिथौरागढ़, अल्मोड़ा और रुद्रप्रयाग को उन स्थानों में गिनाता है जहाँ रिंगाल बुनाई से आजीविका चलती है। जीआई आवेदन रिंगाल की चार प्रजातियों के नाम देता है, और एक अन्य स्थान पर पाँच के, और स्रोतों में इस पर मतभेद है कि कौन-सी प्रजाति देव रिंगाल है और बुनकर सबसे अधिक किसका उपयोग करते हैं। उत्तराखंड का रिंगाल शिल्प आवेदन 652 के तहत भौगोलिक संकेतक के रूप में पंजीकृत है, और इसका प्रमाणपत्र क्रमांक 391 है, जिस पर 14 सितंबर 2021 की तिथि है।",
    "জিআই আবেদন রিঙ্গাল বোনাকে উত্তরাখণ্ডের এক সুপ্রাচীন কারুশিল্প বলে বর্ণনা করে, যাতে বামন রিঙ্গালের একটি বিশেষ প্রজাতি, অর্থাৎ নলখাগড়ার মতো সরু এক ধরনের বাঁশ, দিয়ে ঝুড়ি, পাত্র, মাদুর ও ব্যবহারের অন্যান্য জিনিস বোনা হয়। এর বুননশিল্পীরা রুড়িয়া নামে পরিচিত, যাঁদের সুন্দরিয়াল ও সুন্দরিয়াল মূলত প্রান্তিক তফসিলি জাতির পরিবার বলে বর্ণনা করেছেন, এবং জিআই আবেদন চামোলি, বাগেশ্বর, পিথোরাগড়, আলমোড়া ও রুদ্রপ্রয়াগকে সেই জায়গাগুলির মধ্যে ধরে, যেখানে রিঙ্গাল বোনা জীবিকা জোগায়। জিআই আবেদনে রিঙ্গালের চারটি প্রজাতির নাম আছে, আবার অন্য জায়গায় পাঁচটির, এবং কোন প্রজাতিটি দেব রিঙ্গাল আর বুননশিল্পীরা কোনটি সবচেয়ে বেশি ব্যবহার করেন, তা নিয়ে সূত্রগুলির মধ্যে মতভেদ আছে। উত্তরাখণ্ডের রিঙ্গাল কারুশিল্প আবেদন 652-এর অধীনে ভৌগোলিক নির্দেশক হিসেবে নিবন্ধিত, যার শংসাপত্রের নম্বর 391 এবং তারিখ 14 সেপ্টেম্বর 2021।"
  ],
  ["Bamboo Root Carving", "बाँस की जड़ पर नक्काशी", "বাঁশের শিকড়ে খোদাই"],
  [
    "A bamboo is a grass: its bundles lie scattered through it in the monocotyledon’s way and run lengthwise, and most culms grow no further after their first year. Tripura’s root carvers work mostly with barak, digging the root that remains out of the soil with spades, hoes and axes once the bamboo above has been cut and sold. From it, a carver says, they carve all the gods and goddesses that exist. They use only mature bamboo, at least 3 years old, because younger bamboo may crack, decay or be damaged by insects. And roots are growing scarce, the carvers say, as bamboo forests are cleared to plant highly profitable rubber.",
    "बाँस एक घास है: एकबीजपत्री पौधों की तरह इसके बंडल पूरे तने में बिखरे रहते हैं और लंबाई में चलते हैं, और अधिकांश तने अपने पहले वर्ष के बाद और नहीं बढ़ते। त्रिपुरा में जड़ पर नक्काशी करने वाले कारीगर अधिकतर बराक पर काम करते हैं: ऊपर का बाँस काटकर बेच दिए जाने के बाद वे बची हुई जड़ को फावड़ों, कुदालों और कुल्हाड़ियों से मिट्टी से खोदकर निकालते हैं। एक कारीगर के अनुसार, इससे वे सभी देवी-देवता तराशते हैं, जितने भी हैं। वे केवल परिपक्व बाँस का उपयोग करते हैं, जो कम से कम 3 वर्ष पुराना हो, क्योंकि कम उम्र का बाँस फट सकता है, सड़ सकता है या उसे कीड़े नुकसान पहुँचा सकते हैं। और कारीगरों का कहना है कि जड़ें दुर्लभ होती जा रही हैं, क्योंकि भारी मुनाफ़े वाला रबर लगाने के लिए बाँस के जंगल साफ़ किए जा रहे हैं।",
    "বাঁশ একটি ঘাস: একবীজপত্রী উদ্ভিদের ধরনে এর গুচ্ছগুলি সারা কাণ্ডে ছড়িয়ে থাকে এবং লম্বালম্বি চলে, আর বেশির ভাগ কাণ্ড প্রথম বছরের পরে আর বাড়ে না। ত্রিপুরায় শিকড়ে খোদাইয়ের কারিগরেরা বেশির ভাগই বরাক নিয়ে কাজ করেন: ওপরের বাঁশ কেটে বিক্রি হয়ে যাওয়ার পরে তাঁরা বেলচা, কোদাল ও কুড়ুল দিয়ে মাটি খুঁড়ে রয়ে যাওয়া শিকড়টি তুলে আনেন। একজন কারিগরের কথায়, এ থেকে তাঁরা যত দেবদেবী আছেন, সবই খোদাই করেন। তাঁরা কেবল পরিণত বাঁশ ব্যবহার করেন, যার বয়স অন্তত 3 বছর, কারণ কম বয়সি বাঁশ ফেটে যেতে, পচে যেতে বা পোকার আক্রমণে নষ্ট হতে পারে। আর কারিগরেরা বলেন, শিকড় ক্রমশ দুর্লভ হয়ে উঠছে, কারণ অত্যন্ত লাভজনক রবার লাগানোর জন্য বাঁশবন সাফ করা হচ্ছে।"
  ],
  ["Blue Pottery of Jaipur", "जयपुर की ब्लू पॉटरी", "জয়পুরের নীল মৃৎশিল্প"],
  [
    "Blue pottery of Jaipur is completely hand painted, its GI documents describe it as based on ground quartz, and its blue from cobalt oxide is so dominant that it is easily recognised. The statement of case names families in Jaipur and in villages such as Neota, Muhana, Mahalan and Kot Jewar, while a Kot Jewar potter says that at other centres like Jaipur, Mahla and Nevta the units shut down with time. Turko-Persian in origin, the blue glaze technique travelled to India in the 14th century, and in Jaipur blue glaze pottery thrived under the School of Art founded in 1866.",
    "जयपुर की ब्लू पॉटरी पूरी तरह हाथ से चित्रित होती है, इसके जीआई दस्तावेज़ इसे पिसे हुए क्वार्ट्ज़ पर आधारित बताते हैं, और कोबाल्ट ऑक्साइड से आने वाला इसका नीला रंग इतना प्रधान है कि इसे आसानी से पहचाना जा सकता है। मामले के विवरण में जयपुर के और नेओटा, मुहाना, महलान और कोट जेवर जैसे गाँवों के परिवारों के नाम हैं, जबकि कोट जेवर के एक कुम्हार का कहना है कि जयपुर, महला और नेवटा जैसे अन्य केंद्रों पर इकाइयाँ समय के साथ बंद हो गईं। तुर्क-फ़ारसी मूल की नीली ग्लेज़ की तकनीक 14वीं शताब्दी में भारत पहुँची, और जयपुर में 1866 में स्थापित स्कूल ऑफ़ आर्ट के तत्वावधान में नीली ग्लेज़ वाली पॉटरी ख़ूब फली-फूली।",
    "জয়পুরের নীল মৃৎশিল্প পুরোপুরি হাতে আঁকা; এর জিআই নথিতে একে গুঁড়ো কোয়ার্টজ-ভিত্তিক বলা হয়েছে, আর কোবাল্ট অক্সাইড থেকে আসা এর নীল রং এতটাই প্রধান যে একে সহজেই চেনা যায়। ‘স্টেটমেন্ট অব কেস’-এ জয়পুরের এবং নেওটা, মুহানা, মহলান ও কোট জেওয়ারের মতো গ্রামের পরিবারগুলির নাম আছে, অথচ কোট জেওয়ারের এক কুমোর বলেন, জয়পুর, মহলা ও নেভটার মতো অন্য কেন্দ্রগুলিতে ইউনিটগুলি সময়ের সঙ্গে বন্ধ হয়ে গেছে। তুর্কো-পারসিক উৎসের নীল গ্লেজের কৌশল 14শ শতকে ভারতে আসে, এবং জয়পুরে 1866 সালে প্রতিষ্ঠিত স্কুল অব আর্টের ছত্রছায়ায় নীল গ্লেজের মৃৎশিল্প বিকশিত হয়।"
  ],
  ["Nizamabad Black Pottery", "निज़ामाबाद की ब्लैक पॉटरी", "নিজামবাদের কালো মৃৎশিল্প"],
  [
    "Nizamabad black pottery is a clay ware with a dark lustrous body and a shiny black surface engraved with silver patterns, made at Nizamabad in Azamgarh district of Uttar Pradesh. Folkartopedia notes that its black is not paint, Handmade in India credits a clay slip and reduction firing, and other sources describe smoke trapped during the firing and oxygen kept out of the kiln. The incised designs are filled with a silvery powder that sources describe as tin, as mercury and tin, as zinc and mercury, as lead, zinc and mercury, or as glass, zinc and mercury. Traditionally made by Prajapati potters, it is a registered geographical indication that received its GI tag in 2015.",
    "निज़ामाबाद की ब्लैक पॉटरी उत्तर प्रदेश के आज़मगढ़ ज़िले के निज़ामाबाद में बनने वाले मिट्टी के बर्तन हैं, जिनका ढाँचा गहरा और चमकदार होता है और जिनकी चमकीली काली सतह पर रुपहले नमूने उकेरे जाते हैं। फ़ोकआर्टोपीडिया के अनुसार इसका काला रंग पेंट नहीं है, हैंडमेड इन इंडिया इसका श्रेय मिट्टी के घोल की परत और अपचयन पकाई को देती है, और अन्य स्रोत पकाई के दौरान रोके गए धुएँ और भट्ठी से बाहर रखी गई ऑक्सीजन का वर्णन करते हैं। उकेरे गए डिज़ाइनों में एक रुपहला चूर्ण भरा जाता है, जिसे स्रोत अलग-अलग बताते हैं: टिन; पारा और टिन; जस्ता और पारा; सीसा, जस्ता और पारा; या काँच, जस्ता और पारा। पारंपरिक रूप से प्रजापति कुम्हारों द्वारा बनाई जाने वाली यह पॉटरी एक पंजीकृत भौगोलिक संकेतक है, जिसे 2015 में जीआई टैग मिला।",
    "নিজামবাদের কালো মৃৎশিল্প হল উত্তরপ্রদেশের আজমগড় জেলার নিজামবাদে তৈরি এক ধরনের মাটির পাত্র, যার গড়ন গাঢ় ও দীপ্তিময়, আর চকচকে কালো উপরিতলে রুপোলি নকশা খোদাই করা থাকে। ফোকআর্টোপিডিয়া জানায় যে এর কালো কোনও রঙের প্রলেপ নয়, হ্যান্ডমেড ইন ইন্ডিয়া এর কৃতিত্ব দেয় মাটির তরল প্রলেপ ও বিজারণ পদ্ধতিতে পোড়ানোকে, এবং অন্যান্য সূত্র পোড়ানোর সময় আটকে রাখা ধোঁয়া আর ভাটির বাইরে রাখা অক্সিজেনের কথা বলে। খোদাই করা ডিজাইনগুলিতে একটি রুপোলি গুঁড়ো ভরা হয়, যাকে বিভিন্ন সূত্র বিভিন্নভাবে বর্ণনা করেছে: টিন; পারদ ও টিন; দস্তা ও পারদ; সিসা, দস্তা ও পারদ; অথবা কাচ, দস্তা ও পারদ। প্রথাগতভাবে প্রজাপতি কুমোরদের তৈরি এই মৃৎশিল্প একটি নিবন্ধিত ভৌগোলিক নির্দেশক, যা 2015 সালে জিআই ট্যাগ পায়।"
  ],
  ["Krishnanagar Terracotta", "कृष्णनगर का टेराकोटा", "কৃষ্ণনগরের পোড়ামাটি"],
  ["Ghurni Clay Doll Craft", "घूर्णी का मिट्टी-गुड़िया शिल्प", "ঘূর্ণির মাটির পুতুলের কারুশিল্প"],
  [
    "Ghurni, a neighbourhood of Krishnanagar in Nadia district, West Bengal, is the centre for the production of clay dolls often called Krishnanagar clay dolls. The dolls are famed for realistic depictions of everyday village life, and the doll makers also make life-like models of eminent personalities and idols of deities. In 1728 Maharaja Krishnachandra brought potters to Krishnanagar from Dacca and Natore, and doll making at Ghurni gained momentum under his patronage. The Pal families are inseparable from the history of the clay dolls of Krishnanagar, a Deccan Herald feature says. The Centre's December 2026 report records a prototype from its Toolkit Workshops, a mechanical guided-plunger clay base former in four sizes, as delivered to artisans in Ghurni.",
    "पश्चिम बंगाल के नदिया ज़िले में कृष्णनगर का एक मोहल्ला, घूर्णी, मिट्टी की उन गुड़ियों के उत्पादन का केंद्र है, जिन्हें अक्सर कृष्णनगर की मिट्टी की गुड़िया कहा जाता है। ये गुड़ियाँ गाँव के रोज़मर्रा के जीवन के यथार्थ चित्रण के लिए प्रसिद्ध हैं, और इन्हें बनाने वाले जानी-मानी हस्तियों की सजीव प्रतिकृतियाँ और देवी-देवताओं की मूर्तियाँ भी बनाते हैं। 1728 में महाराजा कृष्णचंद्र ढाका और नाटोर से कुम्हारों को कृष्णनगर लाए, और उनके संरक्षण में घूर्णी में गुड़िया बनाने के काम ने गति पकड़ी। डेक्कन हेराल्ड के एक फ़ीचर के अनुसार पाल परिवार कृष्णनगर की मिट्टी की गुड़ियों के इतिहास से अभिन्न हैं। केंद्र की दिसंबर 2026 की रिपोर्ट में दर्ज है कि उसकी टूलकिट कार्यशालाओं से निकला एक प्रोटोटाइप — चार आकारों में बना, निर्देशित प्लंजर से मिट्टी का आधार ढालने वाला यांत्रिक उपकरण — घूर्णी के कारीगरों तक पहुँचा दिया गया है।",
    "পশ্চিমবঙ্গের নদিয়া জেলায় কৃষ্ণনগরের একটি পাড়া, ঘূর্ণি, মাটির পুতুল তৈরির কেন্দ্র; এই পুতুলগুলিকে প্রায়ই কৃষ্ণনগরের মাটির পুতুল বলা হয়। পুতুলগুলি গ্রামের দৈনন্দিন জীবনের বাস্তবধর্মী রূপায়ণের জন্য বিখ্যাত, এবং পুতুলের কারিগরেরা বিশিষ্ট ব্যক্তিদের জীবন্ত প্রতিমূর্তি ও দেবদেবীর প্রতিমাও গড়েন। 1728 সালে মহারাজা কৃষ্ণচন্দ্র ঢাকা ও নাটোর থেকে কুমোরদের কৃষ্ণনগরে নিয়ে আসেন, এবং তাঁর পৃষ্ঠপোষকতায় ঘূর্ণিতে পুতুল তৈরির কাজ গতি পায়। ডেকান হেরাল্ডের একটি ফিচার বলছে, কৃষ্ণনগরের মাটির পুতুলের ইতিহাস থেকে পাল পরিবারগুলিকে আলাদা করা যায় না। কেন্দ্রের ডিসেম্বর 2026-এর প্রতিবেদনে নথিভুক্ত আছে যে তার টুলকিট কর্মশালা থেকে আসা একটি প্রোটোটাইপ — চারটি মাপের, নির্দেশিত প্লাঞ্জারে মাটির ভিত গড়ার একটি যান্ত্রিক সরঞ্জাম — ঘূর্ণির কারিগরদের হাতে পৌঁছে গেছে।"
  ],
  [
    "Mud & Mirror Work (Lippon Painting)",
    "मिट्टी और शीशे का काम (लिप्पन चित्रकला)",
    "মাটি ও আয়নার কাজ (লিপ্পন চিত্রকলা)"
  ],
  [
    "Lippan kaam, or mud and mirror work, is a traditional mural craft of Kutch, also called Chittar Kaam, renowned for its intricate motifs. It embellishes the interior and exterior walls of the circular adobes known as bhungas, and is practised mainly by the Rabari, Kumbhar, Marwada Harijan and Mutwa communities. A dough of dung and clay is laid onto a pattern and mirrors are added, and the work takes days to dry before it is coloured.",
    "लिप्पन काम, यानी मिट्टी और शीशे का काम, कच्छ का एक पारंपरिक भित्ति-शिल्प है, जिसे चित्तर काम भी कहा जाता है और जो अपने बारीक अलंकरण-चिह्नों के लिए प्रसिद्ध है। यह भुंगा कहलाने वाले गोलाकार कच्चे घरों की भीतरी और बाहरी दीवारों को सजाता है, और मुख्य रूप से रबारी, कुंभार, मारवाड़ा हरिजन और मुतवा समुदायों में प्रचलित है। गोबर और मिट्टी का गूँधा हुआ मिश्रण एक नमूने पर लगाया जाता है और उसमें शीशे जड़े जाते हैं, और रंगे जाने से पहले इस काम को सूखने में कई दिन लगते हैं।",
    "লিপ্পন কাম, অর্থাৎ মাটি ও আয়নার কাজ, কচ্ছের একটি প্রথাগত দেয়ালচিত্রের কারুশিল্প, যাকে চিত্তর কামও বলা হয় এবং যা তার সূক্ষ্ম মোটিফের জন্য বিখ্যাত। এটি ভুঙ্গা নামে পরিচিত গোলাকার মাটির বাড়ির ভেতরের ও বাইরের দেয়াল সাজায়, এবং প্রধানত রাবারি, কুম্ভার, মারওয়াড়া হরিজন ও মুতওয়া সম্প্রদায় এর চর্চা করে। গোবর ও মাটির মাখা মণ্ড একটি নকশার ওপর বসানো হয় এবং তাতে আয়না যোগ করা হয়, আর রং করার আগে কাজটি শুকোতে কয়েক দিন লাগে।"
  ],
  ["Agra Marble Inlay", "आगरा की संगमरमर पर जड़ाई", "আগ্রার মার্বেলে খচিত কাজ"],
  [
    "Agra marble inlay, also called parchin kari or pachhikari, is the art of inlaying semi-precious stones into a marble base, a technique that dates back to the Mughal era. The GI application names Nai Ki Mandi, Taj Ganj and the areas around the Taj Mahal in Agra as its main areas, and Live History India and Outlook Traveller report it around Fatehpur Sikri too. Pachikars do the inlay work, with stones such as agate, turquoise, cornelian, jasper, mother of pearl, malachite and lapis lazuli, and stone items are made from Makrana marble among other stones. The craft reached its peak under the Mughals, especially after the Taj Mahal was built, and Agra Stone Inlay Craft is a registered geographical indication with a certificate dated 27 March 2025. The Centre's process document for Agra pachchikari records design transfer, motif engraving, inlay placement, fixing and finishing.",
    "आगरा की संगमरमर पर जड़ाई, जिसे परचिनकारी या पच्छीकारी भी कहा जाता है, संगमरमर के आधार में अर्ध-कीमती पत्थर जड़ने की कला है, और इसकी तकनीक मुग़ल काल से चली आ रही है। जीआई आवेदन आगरा में नाई की मंडी, ताजगंज और ताजमहल के आसपास के इलाकों को इसके मुख्य क्षेत्र बताता है, और लाइव हिस्ट्री इंडिया और आउटलुक ट्रैवलर फ़तेहपुर सीकरी के आसपास भी इसके होने की बात कहते हैं। जड़ाई का काम पचीकार करते हैं, जिसमें अकीक, फ़िरोज़ा, कार्नेलियन, जैस्पर, सीप, मैलाकाइट और लाजवर्द जैसे पत्थर लगते हैं, और पत्थर की वस्तुएँ अन्य पत्थरों के साथ-साथ मकराना संगमरमर से भी बनाई जाती हैं। यह शिल्प मुग़लों के समय, विशेषकर ताजमहल बनने के बाद, अपने चरम पर पहुँचा, और आगरा पत्थर जड़ाई शिल्प एक पंजीकृत भौगोलिक संकेतक है, जिसके प्रमाणपत्र पर 27 मार्च 2025 की तिथि है। आगरा की पच्चीकारी पर केंद्र का प्रक्रिया-दस्तावेज़ डिज़ाइन का अंतरण, अलंकरण-चिह्नों को उकेरना, जड़ाई के टुकड़ों को बिठाना, उन्हें पक्का करना और अंतिम परिष्करण दर्ज करता है।",
    "আগ্রার মার্বেলে খচিত কাজ, যাকে পারচিন কারি বা পচ্ছিকারিও বলা হয়, মার্বেলের ভিতে আধা-দামি পাথর বসানোর শিল্প, যার কৌশল মুঘল যুগ থেকে চলে আসছে। জিআই আবেদন আগ্রার নাই কি মণ্ডি, তাজগঞ্জ ও তাজমহলের আশপাশের এলাকাকে এর প্রধান অঞ্চল বলে উল্লেখ করে, আর লাইভ হিস্ট্রি ইন্ডিয়া ও আউটলুক ট্রাভেলার জানায় যে ফতেপুর সিক্রির আশপাশেও এর চর্চা আছে। খচিত কাজটি করেন পচিকারেরা, আকিক, ফিরোজা, কার্নেলিয়ান, জ্যাসপার, ঝিনুক, ম্যালাকাইট ও লাপিস লাজুলির মতো পাথর দিয়ে; আর পাথরের জিনিস তৈরি হয় অন্যান্য পাথরের পাশাপাশি মাকরানার মার্বেল দিয়েও। মুঘলদের আমলে, বিশেষত তাজমহল তৈরির পরে, এই কারুশিল্প তার শিখরে পৌঁছায়, এবং আগ্রার পাথরের খচিত কাজের কারুশিল্প একটি নিবন্ধিত ভৌগোলিক নির্দেশক, যার শংসাপত্রের তারিখ 27 মার্চ 2025। আগ্রার পচ্চিকারি নিয়ে কেন্দ্রের প্রক্রিয়া-নথিতে নথিভুক্ত আছে ডিজাইন স্থানান্তর, মোটিফ খোদাই, খচিত টুকরো বসানো, আটকানো ও চূড়ান্ত পরিমার্জন।"
  ],
  ["Varanasi Soft Stone Jali Work", "वाराणसी का नरम-पत्थर जाली काम", "বারাণসীর নরম পাথরের জালির কাজ"],
  [
    "Varanasi soft-stone jali pieces are made with an undercut technique from a single piece of stone without any joints, and the very popular 'Elephant within the Elephant' pieces carve one elephant inside another. The GI application gives soapstone as the base material, with marble and gorara used occasionally, while a NABARD listing names khoria, gorara and anguri stone. Banaras Handicraft Development Society applied in 2016 to register the craft as a geographical indication, application 556, which the registry lists as registered. The Centre's December 2026 report gives pyrophyllite as the stone of Varanasi soft-stone jali, and its process document records the undercut elephant, a smaller elephant carved inside a lattice from a single block, and the craft community of Ramnagar.",
    "वाराणसी की नरम-पत्थर जाली की कृतियाँ बिना किसी जोड़ के, पत्थर के एक ही टुकड़े से, चारों ओर से काटकर अलग करने की तकनीक से बनाई जाती हैं, और बहुत लोकप्रिय ‘हाथी के भीतर हाथी’ कृतियों में एक हाथी के भीतर दूसरा हाथी तराशा जाता है। जीआई आवेदन आधार-सामग्री के रूप में सेलखड़ी बताता है, जिसके साथ कभी-कभी संगमरमर और गोरारा का भी उपयोग होता है, जबकि नाबार्ड की एक सूची खोरिया, गोरारा और अंगूरी पत्थर के नाम देती है। बनारस हैंडीक्राफ़्ट डेवलपमेंट सोसाइटी ने 2016 में इस शिल्प को भौगोलिक संकेतक के रूप में पंजीकृत कराने के लिए आवेदन किया, जिसकी संख्या 556 है और जिसे रजिस्ट्री पंजीकृत के रूप में सूचीबद्ध करती है। केंद्र की दिसंबर 2026 की रिपोर्ट वाराणसी की नरम-पत्थर जाली का पत्थर पायरोफ़िलाइट बताती है, और उसका प्रक्रिया-दस्तावेज़ चारों ओर से अलग कटा हाथी, यानी एक ही पत्थर-खंड से जाली के भीतर तराशा गया एक छोटा हाथी, और रामनगर के शिल्पी समुदाय को दर्ज करता है।",
    "বারাণসীর নরম পাথরের জালির শিল্পকর্মগুলি কোনও জোড় ছাড়াই, একটিমাত্র পাথরের টুকরো থেকে, চারপাশ থেকে আলাদা করে কাটার কৌশলে তৈরি হয়, এবং খুবই জনপ্রিয় ‘হাতির ভেতরে হাতি’ শিল্পকর্মগুলিতে একটি হাতির ভেতরে আরেকটি হাতি খোদাই করা হয়। জিআই আবেদন মূল উপকরণ হিসেবে সাবানপাথরের কথা বলে, যার সঙ্গে মাঝে মাঝে মার্বেল ও গোরারাও ব্যবহৃত হয়, অথচ নাবার্ডের একটি তালিকায় খোরিয়া, গোরারা ও আঙুরি পাথরের নাম আছে। বেনারস হ্যান্ডিক্রাফট ডেভেলপমেন্ট সোসাইটি 2016 সালে কারুশিল্পটিকে ভৌগোলিক নির্দেশক হিসেবে নিবন্ধনের জন্য আবেদন করে, আবেদন 556, যাকে রেজিস্ট্রি নিবন্ধিত হিসেবে তালিকাভুক্ত করেছে। কেন্দ্রের ডিসেম্বর 2026-এর প্রতিবেদন বারাণসীর নরম পাথরের জালির পাথর হিসেবে পাইরোফিলাইটের কথা বলে, এবং তার প্রক্রিয়া-নথিতে নথিভুক্ত আছে চারপাশ থেকে আলাদা করে কাটা হাতি, অর্থাৎ একটিমাত্র খণ্ড থেকে জালির ভেতরে খোদাই করা একটি ছোট হাতি, এবং রামনগরের কারিগর সম্প্রদায়।"
  ],
  ["Konark Stone carving", "कोणार्क की पत्थर पर नक्काशी", "কোণার্কের পাথরে খোদাই"],
  [
    "Konark Stone Carving is a geographical indication of Odisha for stone statues of gods and goddesses, nature and human forms, Konark wheels, candle stands and other goods, produced mainly at Konark in Puri district and at Bhubaneswar. The GI application says the work is confined to the Pathuria caste, with surnames such as Das, Mistri, Nayak and Maharana, and dates the art back to the late 6th or early 7th century AD. It names serpentine stone as the craft's most important feature, and Odisha Tourism lists soapstone, chlorite, khondalite and black granite among the stones Odisha's carvers handle. Konark specialises in icons and figures carved in different dance poses, and the sculptures adorning temples, among them the 13th-century Sun Temple at Konark, provide the models for the carvers' motifs.",
    "कोणार्क की पत्थर पर नक्काशी ओडिशा का एक भौगोलिक संकेतक है, जो देवी-देवताओं की पत्थर की मूर्तियों, प्रकृति और मानव आकृतियों, कोणार्क चक्रों, मोमबत्ती-स्टैंडों और अन्य वस्तुओं के लिए है, जिनका उत्पादन मुख्य रूप से पुरी ज़िले के कोणार्क में और भुवनेश्वर में होता है। जीआई आवेदन के अनुसार यह काम दास, मिस्त्री, नायक और महाराणा जैसे उपनामों वाली पथुरिया जाति तक सीमित है, और वह इस कला का आरंभ 6ठी शताब्दी ईस्वी के अंत या 7वीं शताब्दी ईस्वी के आरंभ में बताता है। वह सर्पेंटाइन पत्थर को इस शिल्प की सबसे महत्त्वपूर्ण विशेषता बताता है, और ओडिशा पर्यटन सेलखड़ी, क्लोराइट, खोंडालाइट और काले ग्रेनाइट को उन पत्थरों में गिनाता है जिन पर ओडिशा के नक्काशी करने वाले कारीगर काम करते हैं। कोणार्क विभिन्न नृत्य-मुद्राओं में तराशी गई देव-प्रतिमाओं और आकृतियों में विशेषज्ञता रखता है, और मंदिरों को सुशोभित करने वाली मूर्तियाँ, जिनमें कोणार्क का 13वीं शताब्दी का सूर्य मंदिर भी है, कारीगरों के अलंकरण-चिह्नों के लिए आदर्श प्रस्तुत करती हैं।",
    "কোণার্কের পাথরে খোদাই ওড়িশার একটি ভৌগোলিক নির্দেশক, যা দেবদেবীর পাথরের মূর্তি, প্রকৃতি ও মানুষের অবয়ব, কোণার্ক চক্র, মোমবাতিদান ও অন্যান্য সামগ্রীর জন্য, এবং এগুলি প্রধানত পুরী জেলার কোণার্কে ও ভুবনেশ্বরে তৈরি হয়। জিআই আবেদন বলে, এই কাজ দাস, মিস্ত্রি, নায়ক ও মহারানার মতো পদবির পাথুরিয়া জাতির মধ্যেই সীমাবদ্ধ, এবং এই শিল্পের সূচনা খ্রিস্টীয় 6ষ্ঠ শতকের শেষে বা 7ম শতকের গোড়ায়। এটি সার্পেন্টাইন পাথরকে এই কারুশিল্পের সবচেয়ে গুরুত্বপূর্ণ বৈশিষ্ট্য বলে উল্লেখ করে, আর ওড়িশা পর্যটন সাবানপাথর, ক্লোরাইট, খোন্ডালাইট ও কালো গ্র্যানাইটকে সেই পাথরগুলির মধ্যে ধরে, যা নিয়ে ওড়িশার খোদাইশিল্পীরা কাজ করেন। কোণার্কের বিশেষত্ব নানা নৃত্যভঙ্গিতে খোদাই করা দেবমূর্তি ও অবয়ব, এবং মন্দিরের শোভা বাড়ানো ভাস্কর্যগুলি, যার মধ্যে আছে কোণার্কের 13শ শতকের সূর্য মন্দির, খোদাইশিল্পীদের মোটিফের আদর্শ জোগায়।"
  ],
  ["Mahabalipuram Stone Sculpture", "महाबलीपुरम की पत्थर मूर्तिकला", "মহাবলীপুরমের পাথরের ভাস্কর্য"],
  [
    "Mahabalipuram Stone Sculpture is a registered geographical indication for hand-crafted stone carving products, such as statues of gods and goddesses, human forms and animals. The Pallava monuments of Mamallapuram were carved out of rock along the Coromandel coast in the 7th and 8th centuries, and the GI application states that their techniques are still practised by the present sculptors. The GI journal describes six stages guided by the Shilpa Sastra, with machines used in stages 2 and 3 and the hammer and chisel still used on the hard granite. Mamallapuram lies in Chengalpattu district, carved out of Kancheepuram district on 29.11.2019, and the World Crafts Council named it a World Craft City for Stone Carving in 2015. The Centre's process document for Mahabalipuram stone sculpture records a sculpture of Lord Murugan: stone preparation, proportion marking, chiselling, machine refinement and final detailing.",
    "महाबलीपुरम की पत्थर मूर्तिकला हाथ से बने पत्थर पर नक्काशी के उत्पादों, जैसे देवी-देवताओं की मूर्तियों, मानव आकृतियों और पशुओं, के लिए एक पंजीकृत भौगोलिक संकेतक है। मामल्लपुरम के पल्लव स्मारक 7वीं और 8वीं शताब्दी में कोरोमंडल तट के किनारे चट्टानों को काटकर बनाए गए थे, और जीआई आवेदन के अनुसार आज के मूर्तिकार उनकी तकनीकें अब भी अपनाते हैं। जीआई पत्रिका शिल्पशास्त्र द्वारा निर्देशित छह चरणों का वर्णन करती है, जिनमें चरण 2 और 3 में मशीनों का उपयोग होता है और कठोर ग्रेनाइट पर अब भी हथौड़ा और छेनी चलाई जाती है। मामल्लपुरम चेंगलपट्टु ज़िले में है, जिसे 29.11.2019 को कांचीपुरम ज़िले से अलग करके बनाया गया था, और विश्व शिल्प परिषद ने 2015 में इसे पत्थर पर नक्काशी के लिए विश्व शिल्प नगर घोषित किया। महाबलीपुरम की पत्थर मूर्तिकला पर केंद्र का प्रक्रिया-दस्तावेज़ भगवान मुरुगन की एक मूर्ति के ये चरण दर्ज करता है: पत्थर की तैयारी, अनुपात का अंकन, छेनी से गढ़ाई, मशीन से परिष्करण और अंतिम बारीक काम।",
    "মহাবলীপুরমের পাথরের ভাস্কর্য হাতে তৈরি পাথরে খোদাইয়ের সামগ্রীর, যেমন দেবদেবীর মূর্তি, মানুষের অবয়ব ও পশুর, জন্য একটি নিবন্ধিত ভৌগোলিক নির্দেশক। মামল্লপুরমের পল্লব স্মারকগুলি 7ম ও 8ম শতকে করমণ্ডল উপকূল বরাবর পাথর কেটে তৈরি হয়েছিল, এবং জিআই আবেদন অনুযায়ী আজকের ভাস্করেরা এখনও সেই কৌশলগুলির চর্চা করেন। জিআই জার্নালে শিল্পশাস্ত্র-নির্দেশিত ছয়টি ধাপের বর্ণনা আছে, যার 2 ও 3 নম্বর ধাপে যন্ত্র ব্যবহৃত হয়, আর শক্ত গ্র্যানাইটে এখনও হাতুড়ি ও ছেনি চলে। মামল্লপুরম চেঙ্গলপট্টু জেলায়, যা 29.11.2019 তারিখে কাঞ্চীপুরম জেলা ভেঙে গঠিত হয়, এবং বিশ্ব কারুশিল্প পরিষদ 2015 সালে একে পাথরে খোদাইয়ের জন্য বিশ্ব কারুশিল্প নগরী ঘোষণা করে। মহাবলীপুরমের পাথরের ভাস্কর্য নিয়ে কেন্দ্রের প্রক্রিয়া-নথিতে ভগবান মুরুগানের একটি ভাস্কর্যের এই ধাপগুলি নথিভুক্ত আছে: পাথর প্রস্তুত করা, অনুপাত চিহ্নিত করা, ছেনি দিয়ে খোদাই, যন্ত্রে পরিমার্জন ও চূড়ান্ত সূক্ষ্ম কাজ।"
  ],
  ["Mysuru Stone Carving", "मैसूरु की पत्थर पर नक्काशी", "মাইসুরুর পাথরে খোদাই"],
  [
    "Mysuru is famous in the world for its sandalwood and rosewood artifacts, stone sculptures, incense sticks, ivory inlay work and silk sarees. Arun Yogiraj, of a family of sculptors, and his team belong to Kashyapa Shilpa Kala Nikethana, an art and sculpting centre on Chamaraja Road in Mysuru. His 51-inch Ram Lalla idol in black stone was selected for the sanctum sanctorum of the Ayodhya temple, and Mysuru sculptor Paramesh Acharya and his sons crafted a Ganesha idol from Krishna Shile, black stone. Arun Yogiraj's website describes the Mysore sculpting style he mastered as an improvisation of the methods used in Hoysala architecture. The Centre's December 2026 report gives soapstone and granite as the stone of Mysuru stone carving, and its process document records design marking, rough carving, form refinement and sculptural detailing.",
    "मैसूरु अपनी चंदन और रोज़वुड की कलाकृतियों, पत्थर की मूर्तियों, अगरबत्तियों, हाथीदाँत की जड़ाई के काम और रेशमी साड़ियों के लिए दुनिया भर में प्रसिद्ध है। मूर्तिकारों के परिवार से आने वाले अरुण योगीराज और उनकी टीम मैसूरु की चामराज रोड पर स्थित कला और मूर्तिकला केंद्र कश्यप शिल्प कला निकेतन से जुड़े हैं। काले पत्थर से बनी उनकी 51 इंच की रामलला की मूर्ति अयोध्या के मंदिर के गर्भगृह के लिए चुनी गई, और मैसूरु के मूर्तिकार परमेश आचार्य और उनके बेटों ने कृष्ण शिले, यानी काले पत्थर, से गणेश की एक मूर्ति गढ़ी। अरुण योगीराज की वेबसाइट उनकी सिद्ध की हुई मैसूर मूर्तिकला शैली को होयसल स्थापत्य में प्रयुक्त विधियों का एक सृजनात्मक रूपांतर बताती है। केंद्र की दिसंबर 2026 की रिपोर्ट मैसूरु की पत्थर पर नक्काशी का पत्थर सेलखड़ी और ग्रेनाइट बताती है, और उसका प्रक्रिया-दस्तावेज़ डिज़ाइन का अंकन, मोटी गढ़ाई, आकार का परिष्करण और मूर्ति का बारीक काम दर्ज करता है।",
    "মাইসুরু চন্দন ও রোজউডের শিল্পসামগ্রী, পাথরের ভাস্কর্য, ধূপকাঠি, হাতির দাঁতের খচিত কাজ ও রেশমি শাড়ির জন্য বিশ্বজুড়ে বিখ্যাত। ভাস্কর পরিবারের সন্তান অরুণ যোগীরাজ ও তাঁর দল মাইসুরুর চামরাজা রোডের শিল্প ও ভাস্কর্য কেন্দ্র কাশ্যপ শিল্প কলা নিকেতনের সঙ্গে যুক্ত। কালো পাথরে গড়া তাঁর 51 ইঞ্চির রামলালা মূর্তি অযোধ্যার মন্দিরের গর্ভগৃহের জন্য নির্বাচিত হয়, আর মাইসুরুর ভাস্কর পরমেশ আচার্য ও তাঁর ছেলেরা কৃষ্ণ শিলে, অর্থাৎ কালো পাথর, থেকে একটি গণেশ মূর্তি গড়েন। অরুণ যোগীরাজের ওয়েবসাইট তাঁর আয়ত্ত করা মহীশূর ভাস্কর্যশৈলীকে হৈসল স্থাপত্যে ব্যবহৃত পদ্ধতির এক সৃজনশীল রূপান্তর বলে বর্ণনা করে। কেন্দ্রের ডিসেম্বর 2026-এর প্রতিবেদন মাইসুরুর পাথরে খোদাইয়ের পাথর হিসেবে সাবানপাথর ও গ্র্যানাইটের কথা বলে, এবং তার প্রক্রিয়া-নথিতে নথিভুক্ত আছে ডিজাইন চিহ্নিত করা, প্রাথমিক মোটা খোদাই, অবয়বের পরিমার্জন ও ভাস্কর্যের সূক্ষ্ম কাজ।"
  ],
  ["Meghalaya Stone Carving", "मेघालय की पत्थर पर नक्काशी", "মেঘালয়ের পাথরে খোদাই"],
  [
    "Stone carving is one of the craft domains of Meghalaya's Updated Master Craftsmen Scheme, covering cultural artifacts and utility products crafted from stone. The Khasi and Jaintia hills hold North East India's greatest concentration of megalithic remains, and among the Khasi-Pnar the practice of stone monuments is a living tradition. Carvings on stones and sculptures on rocks are found along the stone path from Jaintiapur to Nartiang, and pools carved out of a single rock in the Syndai area carry sculpted elephant heads. A design report on a 2015 workshop names stone craft among the important crafts of rural communities around Nongstoin in West Khasi Hills, and Meghalaya Tourism describes Handum Marak's wood and stone carvings at Aminda Rangsa art village in West Garo Hills.",
    "पत्थर पर नक्काशी मेघालय की अद्यतन मास्टर शिल्पकार योजना के शिल्प-क्षेत्रों में से एक है, जिसमें पत्थर से बनी सांस्कृतिक कलाकृतियाँ और उपयोगी उत्पाद आते हैं। खासी और जयंतिया पहाड़ियों में पूर्वोत्तर भारत के महापाषाण अवशेषों का सबसे घना जमाव है, और खासी-प्नार लोगों में पत्थर के स्मारक बनाने की प्रथा एक जीवित परंपरा है। जैंतापुर से नार्तियांग तक के पत्थर के रास्ते पर पत्थरों पर नक्काशी और चट्टानों पर मूर्तियाँ मिलती हैं, और सिंदई क्षेत्र में एक ही चट्टान को काटकर बनाए गए कुंडों पर हाथियों के तराशे हुए सिर हैं। 2015 की एक कार्यशाला की डिज़ाइन रिपोर्ट पश्चिम खासी हिल्स में नोंग्स्टोइन के आसपास के ग्रामीण समुदायों के महत्त्वपूर्ण शिल्पों में पत्थर शिल्प को गिनाती है, और मेघालय पर्यटन पश्चिम गारो हिल्स के अमिंदा रांग्सा कला ग्राम में हंदुम मारक की लकड़ी और पत्थर की नक्काशी का वर्णन करता है।",
    "পাথরে খোদাই মেঘালয়ের হালনাগাদ মাস্টার কারিগর প্রকল্পের কারুশিল্প-ক্ষেত্রগুলির একটি, যার মধ্যে পড়ে পাথরে তৈরি সাংস্কৃতিক শিল্পসামগ্রী ও ব্যবহারিক পণ্য। খাসি ও জৈন্তিয়া পাহাড়ে উত্তর-পূর্ব ভারতের সবচেয়ে বেশি মহাপ্রস্তর-নিদর্শন কেন্দ্রীভূত, এবং খাসি-প্নারদের মধ্যে পাথরের স্মারক গড়ার প্রথা একটি জীবন্ত ঐতিহ্য। জৈন্তাপুর থেকে নার্তিয়াং পর্যন্ত পাথরের পথ বরাবর পাথরে খোদাই ও শিলায় ভাস্কর্য দেখা যায়, আর সিন্দাই এলাকায় একটিমাত্র শিলা কেটে তৈরি জলাশয়গুলিতে খোদাই করা হাতির মাথা আছে। 2015 সালের একটি কর্মশালা নিয়ে একটি ডিজাইন-প্রতিবেদন পশ্চিম খাসি পাহাড়ের নংস্তৈনের আশপাশের গ্রামীণ সম্প্রদায়ের গুরুত্বপূর্ণ কারুশিল্পগুলির মধ্যে পাথরের কারুশিল্পের নাম করে, আর মেঘালয় পর্যটন পশ্চিম গারো পাহাড়ের আমিন্দা রাংসা শিল্পগ্রামে হান্দুম মারাকের কাঠ ও পাথরের খোদাইয়ের বর্ণনা দেয়।"
  ],
  ["Agates of Cambay", "कैम्बे के अकीक", "ক্যাম্বের আকিক"],
  [
    "Agates of Cambay are semi-precious agates, a microcrystalline quartz of the chalcedony group, worked in Cambay, or Khambhat, in Anand district of Gujarat, a centre for lapidary craftsmanship. The main raw-material sources are mines around Ratanpur and Gori Pir Hill in Bharuch district, workings often called the Rajpipla deposits. Heating, which the GI application says Rajpipla carnelian needs, brings out the real colour of the agate, orange turning red as iron oxide spreads evenly; the stones are then chipped, ground, drilled and polished. Agates of Cambay is a registered geographical indication, and a Millennium Post writer calls Khambhat perhaps the only place in India where the Harappan craft of agate bead-making is found as a living tradition.",
    "कैम्बे के अकीक अर्ध-कीमती अकीक हैं, यानी कैल्सेडनी समूह का एक सूक्ष्म-क्रिस्टलीय क्वार्ट्ज़, जिन पर गुजरात के आणंद ज़िले में कैम्बे, यानी खंभात, में काम होता है, जो मणिकारी शिल्प का एक केंद्र है। कच्चे माल के मुख्य स्रोत भरूच ज़िले में रतनपुर और गोरी पीर पहाड़ी के आसपास की खदानें हैं, जिन्हें अक्सर राजपीपला निक्षेप कहा जाता है। गर्म करने से, जिसकी ज़रूरत जीआई आवेदन के अनुसार राजपीपला के कार्नेलियन को होती है, अकीक का असली रंग निखरता है, और लौह ऑक्साइड के समान रूप से फैलने पर नारंगी रंग लाल हो जाता है; इसके बाद पत्थरों को छीलकर आकार दिया जाता है, घिसा, छेदा और चमकाया जाता है। कैम्बे के अकीक एक पंजीकृत भौगोलिक संकेतक हैं, और मिलेनियम पोस्ट के एक लेखक के अनुसार खंभात शायद भारत का एकमात्र स्थान है जहाँ अकीक के मनके बनाने का हड़प्पाई शिल्प एक जीवित परंपरा के रूप में मिलता है।",
    "ক্যাম্বের আকিক হল আধা-দামি পাথর আকিক, অর্থাৎ ক্যালসেডনি গোষ্ঠীর একটি সূক্ষ্মকেলাসিত কোয়ার্টজ, যা নিয়ে কাজ হয় গুজরাতের আনন্দ জেলার ক্যাম্বে, অর্থাৎ খাম্বাতে, যা রত্ন কাটা ও পালিশের কারুশিল্পের একটি কেন্দ্র। কাঁচামালের প্রধান উৎস ভারুচ জেলার রতনপুর ও গোরি পির পাহাড়ের আশপাশের খনি, যেগুলিকে প্রায়ই রাজপিপলার খনিজ সঞ্চয় বলা হয়। তাপ দিলে, জিআই আবেদন অনুযায়ী রাজপিপলার কার্নেলিয়ানের যা প্রয়োজন, আকিকের আসল রং ফুটে ওঠে, আয়রন অক্সাইড সমানভাবে ছড়িয়ে পড়লে কমলা রং লাল হয়ে যায়; এরপর পাথরগুলিকে চেঁছে আকার দেওয়া, ঘষা, ছিদ্র করা ও পালিশ করা হয়। ক্যাম্বের আকিক একটি নিবন্ধিত ভৌগোলিক নির্দেশক, এবং মিলেনিয়াম পোস্টের এক লেখক খাম্বাতকে সম্ভবত ভারতের একমাত্র জায়গা বলেছেন, যেখানে আকিকের পুঁতি তৈরির হরপ্পার কারুশিল্প একটি জীবন্ত ঐতিহ্য হিসেবে দেখা যায়।"
  ],
  ["Kallakurichi Wood Carving", "कल्लाकुरिची की काष्ठ नक्काशी", "কাল্লাকুরিচির কাঠে খোদাই"],
  [
    "Kallakurichi wood carving, from Kallakurichi in Tamil Nadu.",
    "कल्लाकुरिची की काष्ठ नक्काशी तमिलनाडु के कल्लाकुरिची से आती है।",
    "কাল্লাকুরিচির কাঠে খোদাই তামিলনাড়ুর কাল্লাকুরিচির কারুশিল্প।"
  ],
  ["Khatamband", "ख़तमबंद", "খতমবন্দ"],
  [
    "Khatamband, the geometric wooden ceilings of Srinagar, Jammu and Kashmir.",
    "ख़तमबंद जम्मू और कश्मीर के श्रीनगर की लकड़ी की ज्यामितीय भीतरी छतें हैं।",
    "খতমবন্দ হল জম্মু ও কাশ্মীরের শ্রীনগরের কাঠের জ্যামিতিক সিলিং।"
  ],
  ["Udayagiri Wooden Cutlery", "उदयगिरि की लकड़ी की कटलरी", "উদয়গিরির কাঠের কাটলারি"],
  [
    "Udayagiri wooden cutlery is finely carved spoons, forks, knives and bowls, as useful as it is decorative, made from wood of the Durgampalli hills near the town. Its pieces are recognised by their Persian motifs of vines and floral designs. An Udayagiri artisan told the Centre that its carvers prepare about 200 designs. Once a craft of men, it is now designed and developed mostly by women. It is a registered geographical indication, under application number 522.",
    "उदयगिरि की लकड़ी की कटलरी में बारीकी से तराशे गए चम्मच, काँटे, छुरियाँ और कटोरे आते हैं, जो जितने उपयोगी हैं उतने ही सजावटी भी, और जो कस्बे के पास की दुर्गमपल्ली पहाड़ियों की लकड़ी से बनाए जाते हैं। इसकी कृतियाँ बेलों और फूलदार डिज़ाइनों वाले फ़ारसी अलंकरण-चिह्नों से पहचानी जाती हैं। उदयगिरि के एक कारीगर ने केंद्र को बताया कि इसे तराशने वाले कारीगर लगभग 200 डिज़ाइन तैयार करते हैं। कभी पुरुषों का शिल्प रहा यह काम अब अधिकतर महिलाएँ डिज़ाइन और विकसित करती हैं। यह आवेदन संख्या 522 के तहत एक पंजीकृत भौगोलिक संकेतक है।",
    "উদয়গিরির কাঠের কাটলারি হল সূক্ষ্মভাবে খোদাই করা চামচ, কাঁটাচামচ, ছুরি ও বাটি, যা যতটা কাজের, ততটাই শোভাবর্ধক, এবং যা শহরের কাছের দুর্গমপল্লি পাহাড়ের কাঠ দিয়ে তৈরি। এর জিনিসগুলি লতা ও ফুলেল ডিজাইনের পারসিক মোটিফ দেখে চেনা যায়। উদয়গিরির একজন কারিগর কেন্দ্রকে জানিয়েছেন যে এর খোদাইশিল্পীরা প্রায় 200টি ডিজাইন তৈরি করেন। একসময় পুরুষদের কারুশিল্প হলেও এখন এর ডিজাইন ও নির্মাণ মূলত মহিলারাই করেন। এটি আবেদন নম্বর 522-এর অধীনে একটি নিবন্ধিত ভৌগোলিক নির্দেশক।"
  ],
  ["Delhi Wood Carving", "दिल्ली की काष्ठ नक्काशी", "দিল্লির কাঠে খোদাই"],
  ["Odisha Wood Carving", "ओडिशा की काष्ठ नक्काशी", "ওড়িশার কাঠে খোদাই"],
  ["India", "भारत", "ভারত"],
  ["Rajasthan", "राजस्थान", "রাজস্থান"],
  ["Gujarat", "गुजरात", "গুজরাত"],
  ["Andhra Pradesh", "आंध्र प्रदेश", "অন্ধ্রপ্রদেশ"],
  ["Uttar Pradesh", "उत्तर प्रदेश", "উত্তরপ্রদেশ"],
  ["Uttarakhand", "उत्तराखंड", "উত্তরাখণ্ড"],
  ["Tripura", "त्रिपुरा", "ত্রিপুরা"],
  ["West Bengal", "पश्चिम बंगाल", "পশ্চিমবঙ্গ"],
  ["Odisha", "ओडिशा", "ওড়িশা"],
  ["Tamil Nadu", "तमिलनाडु", "তামিলনাড়ু"],
  ["Karnataka", "कर्नाटक", "কর্ণাটক"],
  ["Meghalaya", "मेघालय", "মেঘালয়"],
  ["Jammu and Kashmir", "जम्मू और कश्मीर", "জম্মু ও কাশ্মীর"],
  ["Delhi", "दिल्ली", "দিল্লি"],
  ["Jaipur", "जयपुर", "জয়পুর"],
  ["Kachchh", "कच्छ", "কচ্ছ"],
  ["Krishna", "कृष्णा", "কৃষ্ণা"],
  ["Bareilly", "बरेली", "বেরেলি"],
  ["West Tripura", "पश्चिम त्रिपुरा", "পশ্চিম ত্রিপুরা"],
  ["Azamgarh", "आज़मगढ़", "আজমগড়"],
  ["Nadia", "नदिया", "নদিয়া"],
  ["Agra", "आगरा", "আগ্রা"],
  ["Varanasi", "वाराणसी", "বারাণসী"],
  ["Kanchipuram", "कांचीपुरम", "কাঞ্চীপুরম"],
  ["Mysuru", "मैसूरु", "মাইসুরু"],
  ["West Khasi Hills", "पश्चिम खासी हिल्स", "পশ্চিম খাসি পাহাড়"],
  ["Anand", "आणंद", "আনন্দ"],
  ["Kallakurichi", "कल्लाकुरिची", "কাল্লাকুরিচি"],
  ["Srinagar", "श्रीनगर", "শ্রীনগর"],
  ["SPSR Nellore", "एसपीएसआर नेल्लोर", "এসপিএসআর নেল্লোর"],
  ["Central Delhi", "मध्य दिल्ली", "মধ্য দিল্লি"],
  ["Cuttack", "कटक", "কটক"],

  // ── People: roles (designation and department), never names ─────────────
  ["Research Intern", "शोध प्रशिक्षु", "গবেষণা শিক্ষানবিশ"],
  ["Researcher", "शोधकर्ता", "গবেষক"],
  ["Chairperson and Principal Investigator (PI)", "अध्यक्ष एवं प्रधान अन्वेषक (पीआई)", "সভাপতি ও প্রধান গবেষক (পিআই)"],
  ["Development Commissioner (Handicrafts)", "विकास आयुक्त (हस्तशिल्प)", "উন্নয়ন কমিশনার (হস্তশিল্প)"],
  ["Project Technical Assistant", "परियोजना तकनीकी सहायक", "প্রকল্প কারিগরি সহকারী"],
  ["Summer Intern", "ग्रीष्मकालीन प्रशिक्षु", "গ্রীষ্মকালীন শিক্ষানবিশ"],
  ["Co-Chairperson", "सह-अध्यक्ष", "যুগ্ম সভাপতি"],
  ["Member", "सदस्य", "সদস্য"],
  ["Research Assistant", "शोध सहायक", "গবেষণা সহকারী"],
  [
    `${CENTRE} at IIT Kharagpur, supported by the Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India`,
    `आईआईटी खड़गपुर स्थित ${CENTRE}, विकास आयुक्त (हस्तशिल्प) कार्यालय, वस्त्र मंत्रालय, भारत सरकार द्वारा समर्थित`,
    `আইআইটি খড়্গপুরের ${CENTRE}, ভারত সরকারের বস্ত্র মন্ত্রকের উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয়ের সহায়তায়`
  ],
  [
    "Office of Development Commissioner (Handicrafts), Ministry of Textiles",
    "विकास आयुक्त (हस्तशिल्प) कार्यालय, वस्त्र मंत्रालय",
    "উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয়, বস্ত্র মন্ত্রক"
  ],
  ["Computer Science and Engineering", "कंप्यूटर विज्ञान एवं अभियांत्रिकी", "কম্পিউটার বিজ্ঞান ও প্রকৌশল"],
  ["Computer Science and Engineering (CSE)", "कंप्यूटर विज्ञान एवं अभियांत्रिकी (सीएसई)", "কম্পিউটার বিজ্ঞান ও প্রকৌশল (সিএসই)"],
  [
    "Department of Humanities and Social Sciences (HSS)",
    "मानविकी एवं सामाजिक विज्ञान विभाग (एचएसएस)",
    "মানবিকী ও সমাজবিজ্ঞান বিভাগ (এইচএসএস)"
  ],
  keep("Rajendra Mishra School of Engineering Entrepreneurship"),
  [
    `${CENTRE} at IIT Kharagpur, Faculty, Rajendra Mishra School of Engineering Entrepreneurship`,
    `आईआईटी खड़गपुर स्थित ${CENTRE}; संकाय सदस्य, Rajendra Mishra School of Engineering Entrepreneurship`,
    `আইআইটি খড়্গপুরের ${CENTRE}; শিক্ষক, Rajendra Mishra School of Engineering Entrepreneurship`
  ],
  [
    `${CENTRE} at IIT Kharagpur and Professor, Department of Computer Science and Engineering`,
    `आईआईटी खड़गपुर स्थित ${CENTRE} तथा प्रोफ़ेसर, कंप्यूटर विज्ञान एवं अभियांत्रिकी विभाग`,
    `আইআইটি খড়্গপুরের ${CENTRE} এবং অধ্যাপক, কম্পিউটার বিজ্ঞান ও প্রকৌশল বিভাগ`
  ],
  [
    `${CENTRE} at IIT Kharagpur and Associate Professor, Department of Humanities and Social Sciences`,
    `आईआईटी खड़गपुर स्थित ${CENTRE} तथा एसोसिएट प्रोफ़ेसर, मानविकी एवं सामाजिक विज्ञान विभाग`,
    `আইআইটি খড়্গপুরের ${CENTRE} এবং সহযোগী অধ্যাপক, মানবিকী ও সমাজবিজ্ঞান বিভাগ`
  ],
  [
    `${CENTRE} at IIT Kharagpur and Associate Professor, Department of Computer Science and Engineering`,
    `आईआईटी खड़गपुर स्थित ${CENTRE} तथा एसोसिएट प्रोफ़ेसर, कंप्यूटर विज्ञान एवं अभियांत्रिकी विभाग`,
    `আইআইটি খড়্গপুরের ${CENTRE} এবং সহযোগী অধ্যাপক, কম্পিউটার বিজ্ঞান ও প্রকৌশল বিভাগ`
  ],
  keep(CENTRE)
];

// BEGIN GENERATED NAVIGATION — written by the generator from the translators' navigation files; do not edit by hand.
const NAVIGATION: Readonly<Record<string, Partial<Record<NavigationLocale, string>>>> = {
  "Home": {
    as: "মূল পৃষ্ঠা",
    brx: "गाहाय बिलाइ",
    doi: "मुक्ख सफा",
    gu: "મુખપૃષ્ઠ",
    kn: "ಮುಖಪುಟ",
    kok: "मुखेल पान",
    ks: "اہم صفہٕ",
    mai: "मुख्य पृष्ठ",
    ml: "ഹോം",
    mni: "ꯃꯔꯨꯑꯣꯏꯕ ꯂꯃꯥꯏ",
    mr: "मुख्यपृष्ठ",
    ne: "मुख्य पृष्ठ",
    or: "ମୁଖ୍ୟ ପୃଷ୍ଠା",
    pa: "ਮੁੱਖ ਪੰਨਾ",
    sa: "मुख्यपृष्ठम्",
    sat: "ᱢᱩᱬᱩᱛ ᱥᱟᱦᱴᱟ",
    sd: "مک صفحو",
    ta: "முகப்பு",
    te: "హోమ్",
    ur: "ہوم"
  },
  "About": {
    as: "আমাৰ বিষয়ে",
    brx: "जोंनि सोमोन्दै",
    doi: "साढ़े बारै",
    gu: "અમારા વિશે",
    kn: "ನಮ್ಮ ಬಗ್ಗೆ",
    kok: "आमचे विशीं",
    ks: "اسہِ متعلق",
    mai: "हमरा सभक बारेमे",
    ml: "ഞങ്ങളെക്കുറിച്ച്",
    mni: "ꯑꯩꯈꯣꯏꯒꯤ ꯃꯔꯝꯗ",
    mr: "आमच्याविषयी",
    ne: "हाम्रो बारेमा",
    or: "ଆମ ବିଷୟରେ",
    pa: "ਸਾਡੇ ਬਾਰੇ",
    sa: "अस्माकं विषये",
    sat: "ᱟᱞᱮ ᱵᱟᱵᱚᱛ",
    sd: "اسان بابت",
    ta: "எங்களைப் பற்றி",
    te: "మా గురించి",
    ur: "ہمارے بارے میں"
  },
  "Vision and mission": {
    as: "দৃষ্টিভংগী আৰু লক্ষ্য",
    brx: "नुथाय आरो थांखि",
    doi: "दृष्टि ते उद्देश",
    gu: "દૃષ્ટિ અને ધ્યેય",
    kn: "ಮುನ್ನೋಟ ಮತ್ತು ಧ್ಯೇಯ",
    kok: "दृश्टी आनी ध्येय",
    ks: "نظریہٕ تہٕ مشن",
    mai: "दृष्टि आ लक्ष्य",
    ml: "കാഴ്ചപ്പാടും ദൗത്യവും",
    mni: "ꯃꯤꯠꯌꯦꯡ ꯑꯃꯁꯨꯡ ꯄꯥꯟꯗꯝ",
    mr: "दृष्टी आणि ध्येय",
    ne: "दृष्टि र लक्ष्य",
    or: "ଦର୍ଶନ ଏବଂ ଲକ୍ଷ୍ୟ",
    pa: "ਦ੍ਰਿਸ਼ਟੀ ਅਤੇ ਮਿਸ਼ਨ",
    sa: "दृष्टिः लक्ष्यं च",
    sat: "ᱢᱟᱲᱟᱝ ᱧᱮᱞ ᱟᱨ ᱢᱤᱥᱚᱱ",
    sd: "نظريو ۽ مشن",
    ta: "தொலைநோக்கு மற்றும் நோக்கம்",
    te: "దార్శనికత మరియు లక్ష్యం",
    ur: "وژن اور مشن"
  },
  "Leadership": {
    as: "নেতৃত্ব",
    brx: "दैदेननाय",
    doi: "अगुआई",
    gu: "નેતૃત્વ",
    kn: "ನಾಯಕತ್ವ",
    kok: "फुडारपण",
    ks: "قیادت",
    mai: "नेतृत्व",
    ml: "നേതൃത്വം",
    mni: "ꯂꯨꯆꯤꯡꯕꯁꯤꯡ",
    mr: "नेतृत्व",
    ne: "नेतृत्व",
    or: "ନେତୃତ୍ୱ",
    pa: "ਅਗਵਾਈ",
    sa: "नेतृत्वम्",
    sat: "ᱟᱹᱜᱩᱣᱟᱹᱠᱚ",
    sd: "قيادت",
    ta: "தலைமை",
    te: "నాయకత్వం",
    ur: "قیادت"
  },
  "History": {
    as: "ইতিহাস",
    brx: "जारिमिन",
    doi: "इतिहास",
    gu: "ઇતિહાસ",
    kn: "ಇತಿಹಾಸ",
    kok: "इतिहास",
    ks: "توٲریخ",
    mai: "इतिहास",
    ml: "ചരിത്രം",
    mni: "ꯄꯨꯋꯥꯔꯤ",
    mr: "इतिहास",
    ne: "इतिहास",
    or: "ଇତିହାସ",
    pa: "ਇਤਿਹਾਸ",
    sa: "इतिहासः",
    sat: "ᱱᱟᱜᱟᱢ",
    sd: "تاريخ",
    ta: "வரலாறு",
    te: "చరిత్ర",
    ur: "تاریخ"
  },
  "Research": {
    as: "গৱেষণা",
    brx: "बिजिरसंनाय",
    doi: "शोध",
    gu: "સંશોધન",
    kn: "ಸಂಶೋಧನೆ",
    kok: "संशोधन",
    ks: "تحقیق",
    mai: "अनुसंधान",
    ml: "ഗവേഷണം",
    mni: "ꯊꯤꯖꯤꯟꯕ",
    mr: "संशोधन",
    ne: "अनुसन्धान",
    or: "ଗବେଷଣା",
    pa: "ਖੋਜ",
    sa: "अनुसन्धानम्",
    sat: "ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ",
    sd: "تحقيق",
    ta: "ஆராய்ச்சி",
    te: "పరిశోధన",
    ur: "تحقیق"
  },
  "Research areas": {
    as: "গৱেষণাৰ ক্ষেত্ৰ",
    brx: "बिजिरसंनायनि बिथिंफोर",
    doi: "शोध खेत्तर",
    gu: "સંશોધન ક્ષેત્રો",
    kn: "ಸಂಶೋಧನಾ ಕ್ಷೇತ್ರಗಳು",
    kok: "संशोधन क्षेत्रां",
    ks: "تحقیقی میدان",
    mai: "अनुसंधान क्षेत्र",
    ml: "ഗവേഷണ മേഖലകൾ",
    mni: "ꯊꯤꯖꯤꯟꯕꯒꯤ ꯂꯝꯁꯤꯡ",
    mr: "संशोधन क्षेत्रे",
    ne: "अनुसन्धान क्षेत्रहरू",
    or: "ଗବେଷଣା କ୍ଷେତ୍ର",
    pa: "ਖੋਜ ਖੇਤਰ",
    sa: "अनुसन्धानक्षेत्राणि",
    sat: "ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ ᱴᱚᱴᱷᱟᱠᱚ",
    sd: "تحقيقي ميدان",
    ta: "ஆராய்ச்சிப் பகுதிகள்",
    te: "పరిశోధన రంగాలు",
    ur: "تحقیقی میدان"
  },
  "Projects": {
    as: "প্ৰকল্প",
    brx: "मावथांखिफोर",
    doi: "परियोजनां",
    gu: "પરિયોજનાઓ",
    kn: "ಯೋಜನೆಗಳು",
    kok: "प्रकल्प",
    ks: "پروجیکٹ",
    mai: "परियोजना सभ",
    ml: "പദ്ധതികൾ",
    mni: "ꯄ꯭ꯔꯣꯖꯦꯛꯇꯁꯤꯡ",
    mr: "प्रकल्प",
    ne: "परियोजनाहरू",
    or: "ପ୍ରକଳ୍ପ",
    pa: "ਪ੍ਰੋਜੈਕਟ",
    sa: "परियोजनाः",
    sat: "ᱯᱨᱚᱡᱮᱠᱴᱠᱚ",
    sd: "منصوبا",
    ta: "திட்டங்கள்",
    te: "ప్రాజెక్టులు",
    ur: "پروجیکٹس"
  },
  "Publications": {
    as: "প্ৰকাশন",
    brx: "दिहुन्नायफोर",
    doi: "प्रकाशन",
    gu: "પ્રકાશનો",
    kn: "ಪ್ರಕಟಣೆಗಳು",
    kok: "प्रकाशनां",
    ks: "مطبوعات",
    mai: "प्रकाशन",
    ml: "പ്രസിദ്ധീകരണങ്ങൾ",
    mni: "ꯄꯥꯕ꯭ꯂꯤꯀꯦꯁꯟꯁꯤꯡ",
    mr: "प्रकाशने",
    ne: "प्रकाशनहरू",
    or: "ପ୍ରକାଶନ",
    pa: "ਪ੍ਰਕਾਸ਼ਨ",
    sa: "प्रकाशनानि",
    sat: "ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤᱠᱚ",
    sd: "اشاعتون",
    ta: "வெளியீடுகள்",
    te: "ప్రచురణలు",
    ur: "مطبوعات"
  },
  "People": {
    as: "ব্যক্তিসকল",
    brx: "सुबुंफोर",
    doi: "लोक",
    gu: "લોકો",
    kn: "ವ್ಯಕ್ತಿಗಳು",
    kok: "मनशां",
    ks: "افراد",
    mai: "लोक",
    ml: "വ്യക്തികൾ",
    mni: "ꯃꯤꯑꯣꯏꯁꯤꯡ",
    mr: "व्यक्ती",
    ne: "व्यक्तिहरू",
    or: "ବ୍ୟକ୍ତିବର୍ଗ",
    pa: "ਲੋਕ",
    sa: "जनाः",
    sat: "ᱦᱚᱲ",
    sd: "ماڻهو",
    ta: "நபர்கள்",
    te: "వ్యక్తులు",
    ur: "افراد"
  },
  "Archive": {
    as: "সংগ্ৰহ",
    brx: "बुथुमनाय",
    doi: "संग्रह",
    gu: "સંગ્રહ",
    kn: "ಸಂಗ್ರಹ",
    kok: "संग्रह",
    ks: "ذخیرٕ",
    mai: "संग्रह",
    ml: "ശേഖരം",
    mni: "ꯈꯣꯝꯖꯤꯟꯕ",
    mr: "संग्रह",
    ne: "संग्रह",
    or: "ସଂଗ୍ରହ",
    pa: "ਪੁਰਾਲੇਖ",
    sa: "संग्रहः",
    sat: "ᱥᱟᱧᱪᱟᱣ",
    sd: "ذخيرو",
    ta: "களஞ்சியம்",
    te: "భాండాగారం",
    ur: "ذخیرہ"
  },
  "Craft Explorer": {
    as: "কাৰুশিল্প অন্বেষণ",
    brx: "सिल्प नायसंग्रा",
    doi: "शिल्प खोजी",
    gu: "હસ્તકલા અન્વેષણ",
    kn: "ಕರಕುಶಲ ಅನ್ವೇಷಣೆ",
    kok: "हस्तकला अन्वेशक",
    ks: "دستکٲری دریافت",
    mai: "शिल्प अन्वेषक",
    ml: "കരകൗശല പര്യവേക്ഷണം",
    mni: "ꯈꯨꯠꯁꯥ ꯍꯩꯕ ꯌꯦꯡꯁꯤꯟꯕ",
    mr: "हस्तकला अन्वेषक",
    ne: "हस्तकला अन्वेषक",
    or: "କାରୁଶିଳ୍ପ ଅନ୍ୱେଷଣ",
    pa: "ਦਸਤਕਾਰੀ ਦੀ ਪੜਚੋਲ",
    sa: "हस्तकला-अन्वेषकः",
    sat: "ᱠᱟᱹᱨᱤ ᱧᱮᱞ ᱵᱩᱡᱷᱟᱹᱣ",
    sd: "دستڪاريءَ جي دريافت",
    ta: "கைவினை ஆராய்வு",
    te: "హస్తకళల అన్వేషణ",
    ur: "دستکاری کی دریافت"
  },
  "Gallery": {
    as: "গেলেৰী",
    brx: "सावगारिफोर",
    doi: "गैलरी",
    gu: "ગેલેરી",
    kn: "ಗ್ಯಾಲರಿ",
    kok: "गॅलरी",
    ks: "گیلری",
    mai: "गैलरी",
    ml: "ഗാലറി",
    mni: "ꯒꯦꯂꯔꯤ",
    mr: "दालन",
    ne: "ग्यालरी",
    or: "ଗ୍ୟାଲେରୀ",
    pa: "ਗੈਲਰੀ",
    sa: "चित्रवीथिका",
    sat: "ᱜᱮᱞᱟᱨᱤ",
    sd: "گيلري",
    ta: "படத்தொகுப்பு",
    te: "గ్యాలరీ",
    ur: "گیلری"
  },
  "News and events": {
    as: "বাতৰি আৰু অনুষ্ঠান",
    brx: "खौरां आरो हाबाफारिफोर",
    doi: "खबरां ते कार्यक्रम",
    gu: "સમાચાર અને કાર્યક્રમો",
    kn: "ಸುದ್ದಿ ಮತ್ತು ಕಾರ್ಯಕ್ರಮಗಳು",
    kok: "खबरो आनी कार्यक्रम",
    ks: "خبرہٕ تہٕ تقریبات",
    mai: "समाचार आ कार्यक्रम",
    ml: "വാർത്തകളും പരിപാടികളും",
    mni: "ꯄꯥꯎꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯊꯧꯔꯝꯁꯤꯡ",
    mr: "बातम्या आणि कार्यक्रम",
    ne: "समाचार र कार्यक्रमहरू",
    or: "ସମାଚାର ଏବଂ କାର୍ଯ୍ୟକ୍ରମ",
    pa: "ਖ਼ਬਰਾਂ ਅਤੇ ਸਮਾਗਮ",
    sa: "वार्ताः कार्यक्रमाः च",
    sat: "ᱠᱷᱚᱵᱚᱨ ᱟᱨ ᱜᱷᱚᱴᱚᱱᱟᱠᱚ",
    sd: "خبرون ۽ تقريبون",
    ta: "செய்திகள் மற்றும் நிகழ்வுகள்",
    te: "వార్తలు మరియు కార్యక్రమాలు",
    ur: "خبریں اور تقریبات"
  },
  "Newsroom": {
    as: "বাতৰি",
    brx: "खौरांफोर",
    doi: "खबरां",
    gu: "સમાચાર",
    kn: "ಸುದ್ದಿ",
    kok: "खबरो",
    ks: "خبرہٕ",
    mai: "समाचार",
    ml: "വാർത്തകൾ",
    mni: "ꯄꯥꯎꯁꯤꯡ",
    mr: "बातम्या",
    ne: "समाचार",
    or: "ସମାଚାର",
    pa: "ਖ਼ਬਰਾਂ",
    sa: "वार्ताः",
    sat: "ᱠᱷᱚᱵᱚᱨ",
    sd: "خبرون",
    ta: "செய்திகள்",
    te: "వార్తలు",
    ur: "خبریں"
  },
  "Events": {
    as: "অনুষ্ঠান",
    brx: "हाबाफारिफोर",
    doi: "कार्यक्रम",
    gu: "કાર્યક્રમો",
    kn: "ಕಾರ್ಯಕ್ರಮಗಳು",
    kok: "कार्यक्रम",
    ks: "تقریبات",
    mai: "कार्यक्रम",
    ml: "പരിപാടികൾ",
    mni: "ꯊꯧꯔꯝꯁꯤꯡ",
    mr: "कार्यक्रम",
    ne: "कार्यक्रमहरू",
    or: "କାର୍ଯ୍ୟକ୍ରମ",
    pa: "ਸਮਾਗਮ",
    sa: "कार्यक्रमाः",
    sat: "ᱜᱷᱚᱴᱚᱱᱟᱠᱚ",
    sd: "تقريبون",
    ta: "நிகழ்வுகள்",
    te: "కార్యక్రమాలు",
    ur: "تقریبات"
  },
  "Contact": {
    as: "যোগাযোগ",
    brx: "फोनांजाब",
    doi: "राबता",
    gu: "સંપર્ક",
    kn: "ಸಂಪರ್ಕ",
    kok: "संपर्क",
    ks: "رٲبطہٕ",
    mai: "संपर्क",
    ml: "ബന്ധപ്പെടുക",
    mni: "ꯄꯥꯎ ꯐꯥꯎꯅꯕ",
    mr: "संपर्क",
    ne: "सम्पर्क",
    or: "ଯୋଗାଯୋଗ",
    pa: "ਸੰਪਰਕ",
    sa: "सम्पर्कः",
    sat: "ᱡᱚᱜᱟᱡᱚᱜᱽ",
    sd: "رابطو",
    ta: "தொடர்பு கொள்ள",
    te: "సంప్రదించండి",
    ur: "رابطہ"
  },
  "Accessibility": {
    as: "সুগম্যতা",
    brx: "बाहायनो गोरलैथि",
    doi: "सुगमता",
    gu: "સુલભતા",
    kn: "ಪ್ರವೇಶಿಸುವಿಕೆ",
    kok: "सुलभताय",
    ks: "رسٲئی",
    mai: "सुगम्यता",
    ml: "ആക്സസിബിളിറ്റി",
    mni: "ꯑꯦꯛꯁꯦꯁꯤꯕꯤꯂꯤꯇꯤ",
    mr: "वापरसुलभता",
    ne: "पहुँचयोग्यता",
    or: "ସୁଗମ୍ୟତା",
    pa: "ਪਹੁੰਚਯੋਗਤਾ",
    sa: "सुगम्यता",
    sat: "ᱵᱮᱵᱷᱟᱨ ᱥᱩᱵᱤᱫᱷᱟ",
    sd: "رسائي",
    ta: "அணுகல்தன்மை",
    te: "ప్రాప్యత",
    ur: "رسائی"
  },
  "A–Z index": {
    as: "A–Z সূচী",
    brx: "A–Z फारि",
    doi: "A–Z सूची",
    gu: "A–Z સૂચિ",
    kn: "A–Z ಸೂಚಿ",
    kok: "A–Z सुची",
    ks: "A–Z فہرست",
    mai: "A–Z सूची",
    ml: "A–Z സൂചിക",
    mni: "A–Z ꯄꯔꯦꯡ",
    mr: "A–Z सूची",
    ne: "A–Z सूची",
    or: "A–Z ସୂଚୀ",
    pa: "A–Z ਸੂਚੀ",
    sa: "A–Z सूची",
    sat: "A–Z ᱥᱩᱪᱤ",
    sd: "A–Z فهرست",
    ta: "A–Z அட்டவணை",
    te: "A–Z సూచిక",
    ur: "A–Z فہرست"
  },
  "Photography credits": {
    as: "আলোকচিত্ৰৰ সৌজন্য",
    brx: "सावगारिनि साबायखर",
    doi: "फोटुएं दा आभार",
    gu: "તસવીર સૌજન્ય",
    kn: "ಛಾಯಾಚಿತ್ರ ಕೃಪೆ",
    kok: "छायाचित्र श्रेय",
    ks: "تصویرن ہُنٛد اعتراف",
    mai: "छायाचित्र साभार",
    ml: "ഫോട്ടോ കടപ്പാട്",
    mni: "ꯐꯣꯇꯣꯒꯤ ꯀ꯭ꯔꯦꯗꯤꯠ",
    mr: "छायाचित्र श्रेय",
    ne: "फोटो श्रेय",
    or: "ଆଲୋକଚିତ୍ର ସୌଜନ୍ୟ",
    pa: "ਤਸਵੀਰਾਂ ਦਾ ਸਿਹਰਾ",
    sa: "छायाचित्र-श्रेयः",
    sat: "ᱪᱤᱛᱟᱹᱨ ᱨᱮᱭᱟᱜ ᱥᱟᱨᱦᱟᱣ",
    sd: "تصويرن جو اعتراف",
    ta: "புகைப்பட நன்றி",
    te: "ఛాయాచిత్ర సౌజన్యం",
    ur: "تصاویر بشکریہ"
  },
  "Newsletter": {
    as: "নিউজলেটাৰ",
    brx: "खौरां लाइजाम",
    doi: "न्यूजलैटर",
    gu: "ન્યૂઝલેટર",
    kn: "ಸುದ್ದಿಪತ್ರ",
    kok: "न्यूजलेटर",
    ks: "نیوز لیٹر",
    mai: "न्यूजलेटर",
    ml: "വാർത്താപത്രിക",
    mni: "ꯅ꯭ꯌꯨꯖꯂꯦꯇꯔ",
    mr: "न्यूजलेटर",
    ne: "न्यूजलेटर",
    or: "ନ୍ୟୁଜଲେଟର",
    pa: "ਨਿਊਜ਼ਲੈਟਰ",
    sa: "वार्तापत्रम्",
    sat: "ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ",
    sd: "نيوز ليٽر",
    ta: "செய்தி மடல்",
    te: "వార్తాలేఖ",
    ur: "نیوز لیٹر"
  },
  "Documenting and disseminating craft information and solving artisan problems using a human-driven approach, grounded technology and AI-driven solutions.": {
    as: "মানৱ-চালিত দৃষ্টিভংগী, বাস্তৱভিত্তিক প্ৰযুক্তি আৰু এআই-চালিত সমাধানৰ জৰিয়তে কাৰুশিল্পৰ তথ্য নথিভুক্ত আৰু প্ৰচাৰ কৰা, আৰু শিল্পীসকলৰ সমস্যাৰ সমাধান কৰা।",
    brx: "मानसिजों दैदेनजानाय राहा, हानि सायाव थानाय बिरोंदामिन आरो एआइजों दैदेनजानाय बोस्त्रांनाय राहाफोरनि गेजेरजों सिल्पनि खौरांखौ रेबगान्थि खालामनाय आरो फोसावनाय, आरो सिल्पगिरिफोरनि जेंनाफोरखौ बोस्त्रांनाय।",
    doi: "मनुक्खें दी अगुआई आह्ली पहुंच, जमीन कन्नै जुड़ी दी प्रौद्योगिकी ते एआई-अधारत हल्लें दे राहें शिल्प दी जानकारी दा प्रलेखन ते प्रसार, ते कारीगरें दे मसलें दा हल।",
    gu: "માનવ-સંચાલિત અભિગમ, વાસ્તવિક ધરાતલ પર આધારિત ટેકનોલોજી અને એઆઈ-સંચાલિત ઉકેલો દ્વારા હસ્તકલાની માહિતીનું દસ્તાવેજીકરણ અને પ્રસાર, તથા કારીગરોની સમસ્યાઓનું નિરાકરણ.",
    kn: "ಮಾನವ ಚಾಲಿತ ವಿಧಾನ, ವಾಸ್ತವಕ್ಕೆ ನೆಲೆಗೊಂಡ ತಂತ್ರಜ್ಞಾನ ಮತ್ತು ಎಐ ಚಾಲಿತ ಪರಿಹಾರಗಳ ಮೂಲಕ ಕರಕುಶಲ ಮಾಹಿತಿಯನ್ನು ದಾಖಲಿಸಿ ಪ್ರಸಾರ ಮಾಡುವುದು ಮತ್ತು ಕುಶಲಕರ್ಮಿಗಳ ಸಮಸ್ಯೆಗಳನ್ನು ಪರಿಹರಿಸುವುದು.",
    kok: "मनशांनी चलयल्ली पद्दत, वास्तवाचेर आदारीत तंत्रगिन्यान आनी एआयचेर आदारीत उपाय हांचे वरवीं हस्तकलेच्या म्हायतीचें दस्तावेजीकरण आनी प्रसार, आनी कारागिरांच्या समस्यांचें निवारण.",
    ks: "انسان مرکزی طریقہٕ، زمینی حقیقتن سٟتؠ جُڑِتھ ٹیکنالوجی تہٕ اے آئی پؠٹھ مبنی حلن ہٕنٛدِ ذریعہٕ دستکٲری متعلق معلوماتن ہٕنٛز دستاویز بندی تہٕ ترسیل، تہٕ دستکارن ہٕنٛدین مسئلن ہُنٛد حل۔",
    mai: "मानव-संचालित दृष्टिकोण, जमीनसँ जुड़ल प्रौद्योगिकी आ एआई-संचालित समाधानक माध्यमसँ शिल्प संबंधी जानकारीक प्रलेखन आ प्रसार, तथा कारीगर सभक समस्याक समाधान।",
    ml: "മനുഷ്യർ നയിക്കുന്ന സമീപനം, യാഥാർഥ്യത്തിൽ വേരൂന്നിയ സാങ്കേതികവിദ്യ, എഐ അധിഷ്ഠിത പരിഹാരങ്ങൾ എന്നിവയിലൂടെ കരകൗശല വിവരങ്ങളുടെ രേഖപ്പെടുത്തലും പ്രചാരണവും, കരകൗശല കലാകാരന്മാരുടെ പ്രശ്നങ്ങൾക്കുള്ള പരിഹാരവും.",
    mni: "ꯃꯤꯑꯣꯏꯕꯅ ꯂꯝꯖꯤꯡꯕ ꯂꯝꯕꯤ, ꯑꯁꯦꯡꯕ ꯐꯤꯚꯝꯗ ꯌꯨꯝꯐꯝ ꯑꯣꯏꯕ ꯇꯦꯛꯅꯣꯂꯣꯖꯤ ꯑꯃꯁꯨꯡ ꯑꯦꯑꯥꯏꯅ ꯂꯝꯖꯤꯡꯕ ꯁꯣꯜꯌꯨꯁꯟꯁꯤꯡ ꯁꯤꯖꯤꯟꯅꯗꯨꯅ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯃꯔꯣꯜꯁꯤꯡ ꯗꯣꯀꯨꯃꯦꯟꯠ ꯇꯧꯕ ꯑꯃꯁꯨꯡ ꯁꯟꯗꯣꯛꯄ, ꯑꯃꯁꯨꯡ ꯈꯨꯠꯁꯥ ꯍꯩꯕ ꯃꯤꯑꯣꯏꯁꯤꯡꯒꯤ ꯑꯋꯥꯕꯁꯤꯡ ꯂꯣꯏꯍꯟꯕ꯫",
    mr: "मानवचालित दृष्टिकोन, वास्तवाधारित तंत्रज्ञान आणि एआय-आधारित उपाय यांच्या साहाय्याने हस्तकलेच्या माहितीचे दस्तऐवजीकरण व प्रसार, आणि कारागिरांच्या समस्यांचे निराकरण.",
    ne: "मानवचालित दृष्टिकोण, यथार्थमा आधारित प्रविधि र एआईमा आधारित समाधानमार्फत हस्तकलासम्बन्धी जानकारीको अभिलेखीकरण र प्रसार, र कारीगरहरूका समस्याको समाधान।",
    or: "ମାନବ-ଚାଳିତ ଦୃଷ୍ଟିକୋଣ, ବାସ୍ତବଭିତ୍ତିକ ପ୍ରଯୁକ୍ତି ଏବଂ ଏଆଇ-ଚାଳିତ ସମାଧାନ ମାଧ୍ୟମରେ କାରୁଶିଳ୍ପ ସମ୍ବନ୍ଧୀୟ ତଥ୍ୟର ଲିପିବଦ୍ଧକରଣ ଓ ପ୍ରସାର, ଏବଂ କାରିଗରମାନଙ୍କ ସମସ୍ୟାର ସମାଧାନ।",
    pa: "ਮਨੁੱਖ-ਸੰਚਾਲਿਤ ਪਹੁੰਚ, ਜ਼ਮੀਨੀ ਹਕੀਕਤਾਂ ਨਾਲ ਜੁੜੀ ਟੈਕਨੋਲੋਜੀ ਅਤੇ ਏਆਈ-ਆਧਾਰਿਤ ਹੱਲਾਂ ਰਾਹੀਂ ਦਸਤਕਾਰੀ ਸਬੰਧੀ ਜਾਣਕਾਰੀ ਦਾ ਦਸਤਾਵੇਜ਼ੀਕਰਨ ਅਤੇ ਪਸਾਰ, ਅਤੇ ਕਾਰੀਗਰਾਂ ਦੀਆਂ ਸਮੱਸਿਆਵਾਂ ਦਾ ਹੱਲ।",
    sa: "मानवचालितेन दृष्टिकोणेन, यथार्थाधारितया प्रौद्योगिक्या, एआई-आधारितैः समाधानैः च हस्तकला-सूचनायाः प्रलेखनं प्रसारणं च, शिल्पिनां समस्यानां समाधानं च।",
    sat: "ᱦᱚᱲ ᱛᱮ ᱪᱟᱞᱟᱜ ᱦᱚᱨᱟ, ᱥᱟᱹᱨᱤ ᱠᱟᱹᱢᱤ ᱨᱮ ᱡᱚᱲᱟᱣ ᱴᱮᱠᱱᱚᱞᱚᱡᱤ ᱟᱨ ᱮᱟᱭᱤ ᱛᱮ ᱪᱟᱞᱟᱜ ᱩᱯᱟᱹᱭ ᱦᱚᱛᱮᱛᱮ ᱠᱟᱹᱨᱤ ᱵᱟᱵᱚᱛ ᱠᱷᱚᱵᱚᱨ ᱚᱞ ᱫᱚᱦᱚ ᱟᱨ ᱯᱟᱥᱱᱟᱣ, ᱟᱨ ᱠᱟᱹᱨᱤᱜᱚᱞᱠᱚᱣᱟᱜ ᱟᱱᱟᱴ ᱥᱟᱦᱟ᱾",
    sd: "انسان مرڪزي طريقي، زميني حقيقتن سان جڙيل ٽيڪنالاجي ۽ اي آءِ تي ٻڌل حلن وسيلي دستڪاريءَ جي معلومات جي دستاويزسازي ۽ ڦهلاءُ، ۽ ڪاريگرن جي مسئلن جو حل.",
    ta: "மனிதர் வழிநடத்தும் அணுகுமுறை, நடைமுறைக்கு உகந்த தொழில்நுட்பம், செயற்கை நுண்ணறிவு சார்ந்த தீர்வுகள் ஆகியவற்றின் மூலம் கைவினைத் தகவல்களை ஆவணப்படுத்திப் பரப்புதலும், கைவினைஞர்களின் சிக்கல்களுக்குத் தீர்வு காணுதலும்.",
    te: "మానవ నేతృత్వంలోని విధానం, క్షేత్రస్థాయికి అనువైన సాంకేతికత, ఏఐ ఆధారిత పరిష్కారాల ద్వారా హస్తకళల సమాచారాన్ని డాక్యుమెంట్ చేసి వ్యాప్తి చేయడం, హస్తకళాకారుల సమస్యలను పరిష్కరించడం.",
    ur: "انسان پر مبنی نقطۂ نظر، زمینی حقائق سے جڑی ٹیکنالوجی اور اے آئی پر مبنی حل کے ذریعے دستکاری سے متعلق معلومات کی دستاویز بندی اور ترسیل، اور کاریگروں کے مسائل کا حل۔"
  },
  "The research, people, publications and living archive of the Centre of Excellence.": {
    as: "Centre of Excellence-ৰ গৱেষণা, ব্যক্তিসকল, প্ৰকাশন আৰু জীৱন্ত সংগ্ৰহ।",
    brx: "Centre of Excellence नि बिजिरसंनाय, सुबुंफोर, दिहुन्नायफोर आरो जिउ गोनां बुथुमनाय।",
    doi: "Centre of Excellence दा शोध, लोक, प्रकाशन ते जींदा संग्रह।",
    gu: "Centre of Excellence નું સંશોધન, લોકો, પ્રકાશનો અને જીવંત સંગ્રહ.",
    kn: "Centre of Excellence ಕೇಂದ್ರದ ಸಂಶೋಧನೆ, ವ್ಯಕ್ತಿಗಳು, ಪ್ರಕಟಣೆಗಳು ಮತ್ತು ಜೀವಂತ ಸಂಗ್ರಹ.",
    kok: "Centre of Excellence चें संशोधन, मनशां, प्रकाशनां आनी जिवो संग्रह.",
    ks: "Centre of Excellence: تحقیق، افراد، مطبوعات تہٕ زِندٕ ذخیرٕ۔",
    mai: "Centre of Excellence क अनुसंधान, लोक, प्रकाशन आ जीवंत संग्रह।",
    ml: "Centre of Excellence കേന്ദ്രത്തിന്റെ ഗവേഷണം, വ്യക്തികൾ, പ്രസിദ്ധീകരണങ്ങൾ, സജീവ ശേഖരം.",
    mni: "Centre of Excellence-ꯒꯤ ꯊꯤꯖꯤꯟꯕ, ꯃꯤꯑꯣꯏꯁꯤꯡ, ꯄꯥꯕ꯭ꯂꯤꯀꯦꯁꯟꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯍꯤꯡꯂꯤꯕ ꯈꯣꯝꯖꯤꯟꯕ꯫",
    mr: "Centre of Excellence चे संशोधन, व्यक्ती, प्रकाशने आणि जिवंत संग्रह.",
    ne: "Centre of Excellence को अनुसन्धान, व्यक्तिहरू, प्रकाशनहरू र जीवित संग्रह।",
    or: "Centre of Excellence-ର ଗବେଷଣା, ବ୍ୟକ୍ତିବର୍ଗ, ପ୍ରକାଶନ ଏବଂ ଜୀବନ୍ତ ସଂଗ୍ରହ।",
    pa: "Centre of Excellence ਦੀ ਖੋਜ, ਲੋਕ, ਪ੍ਰਕਾਸ਼ਨ ਅਤੇ ਜੀਵੰਤ ਪੁਰਾਲੇਖ।",
    sa: "Centre of Excellence इत्यस्य अनुसन्धानं, जनाः, प्रकाशनानि, जीवन्तः संग्रहः च।",
    sat: "Centre of Excellence ᱨᱮᱭᱟᱜ ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ, ᱦᱚᱲ, ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤ ᱟᱨ ᱡᱤᱣᱤᱫ ᱥᱟᱧᱪᱟᱣ᱾",
    sd: "Centre of Excellence: تحقيق، ماڻهو، اشاعتون ۽ جيئرو ذخيرو.",
    ta: "Centre of Excellence மையத்தின் ஆராய்ச்சி, நபர்கள், வெளியீடுகள் மற்றும் உயிர்ப்புள்ள களஞ்சியம்.",
    te: "Centre of Excellence కేంద్రం పరిశోధన, వ్యక్తులు, ప్రచురణలు మరియు సజీవ భాండాగారం.",
    ur: "Centre of Excellence کی تحقیق، افراد، مطبوعات اور زندہ ذخیرہ۔"
  },
  "A living archive of Indian craft": {
    as: "ভাৰতীয় কাৰুশিল্পৰ জীৱন্ত সংগ্ৰহ",
    brx: "भारतारि सिल्पनि जिउ गोनां बुथुमनाय",
    doi: "भारती शिल्प दा जींदा संग्रह",
    gu: "ભારતીય હસ્તકલાનો જીવંત સંગ્રહ",
    kn: "ಭಾರತೀಯ ಕರಕುಶಲ ಕಲೆಯ ಜೀವಂತ ಸಂಗ್ರಹ",
    kok: "भारतीय हस्तकलेचो जिवो संग्रह",
    ks: "ہندوستٲنؠ دستکٲری ہُنٛد زِندٕ ذخیرٕ",
    mai: "भारतीय शिल्पक जीवंत संग्रह",
    ml: "ഇന്ത്യൻ കരകൗശലത്തിന്റെ സജീവ ശേഖരം",
    mni: "ꯚꯥꯔꯠꯀꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯍꯤꯡꯂꯤꯕ ꯈꯣꯝꯖꯤꯟꯕ",
    mr: "भारतीय हस्तकलेचा जिवंत संग्रह",
    ne: "भारतीय हस्तकलाको जीवित संग्रह",
    or: "ଭାରତୀୟ କାରୁଶିଳ୍ପର ଜୀବନ୍ତ ସଂଗ୍ରହ",
    pa: "ਭਾਰਤੀ ਦਸਤਕਾਰੀ ਦਾ ਜੀਵੰਤ ਪੁਰਾਲੇਖ",
    sa: "भारतीयहस्तकलायाः जीवन्तः संग्रहः",
    sat: "ᱵᱷᱟᱨᱚᱛ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ ᱨᱮᱭᱟᱜ ᱡᱤᱣᱤᱫ ᱥᱟᱧᱪᱟᱣ",
    sd: "ڀارتي دستڪاريءَ جو جيئرو ذخيرو",
    ta: "இந்தியக் கைவினையின் உயிர்ப்புள்ள களஞ்சியம்",
    te: "భారతీయ హస్తకళల సజీవ భాండాగారం",
    ur: "ہندوستانی دستکاری کا زندہ ذخیرہ"
  },
  "About the Centre": {
    as: "কেন্দ্ৰৰ বিষয়ে",
    brx: "मिरुनि सोमोन्दै",
    doi: "केंदर बारै",
    gu: "કેન્દ્ર વિશે",
    kn: "ಕೇಂದ್ರದ ಬಗ್ಗೆ",
    kok: "केंद्रा विशीं",
    ks: "مرکزس متعلق",
    mai: "केंद्रक बारेमे",
    ml: "കേന്ദ്രത്തെക്കുറിച്ച്",
    mni: "ꯀꯦꯟꯗ꯭ꯔꯒꯤ ꯃꯔꯝꯗ",
    mr: "केंद्राविषयी",
    ne: "केन्द्रको बारेमा",
    or: "କେନ୍ଦ୍ର ବିଷୟରେ",
    pa: "ਕੇਂਦਰ ਬਾਰੇ",
    sa: "केन्द्रविषये",
    sat: "ᱥᱮᱱᱴᱟᱨ ᱵᱟᱵᱚᱛ",
    sd: "مرڪز بابت",
    ta: "மையத்தைப் பற்றி",
    te: "కేంద్రం గురించి",
    ur: "مرکز کے بارے میں"
  },
  "The Centre's vision, mission, history, leadership and organisation.": {
    as: "কেন্দ্ৰৰ দৃষ্টিভংগী, লক্ষ্য, ইতিহাস, নেতৃত্ব আৰু সাংগঠনিক গাঁথনি।",
    brx: "मिरुनि नुथाय, थांखि, जारिमिन, दैदेननाय आरो गौथुम।",
    doi: "केंदर दी दृष्टि, उद्देश, इतिहास, अगुआई ते संगठन।",
    gu: "કેન્દ્રની દૃષ્ટિ, ધ્યેય, ઇતિહાસ, નેતૃત્વ અને સંગઠન.",
    kn: "ಕೇಂದ್ರದ ಮುನ್ನೋಟ, ಧ್ಯೇಯ, ಇತಿಹಾಸ, ನಾಯಕತ್ವ ಮತ್ತು ಸಂಘಟನೆ.",
    kok: "केंद्राची दृश्टी, ध्येय, इतिहास, फुडारपण आनी संघटना.",
    ks: "مرکزُک نظریہٕ، مشن، توٲریخ، قیادت تہٕ تنظیم۔",
    mai: "केंद्रक दृष्टि, लक्ष्य, इतिहास, नेतृत्व आ संगठन।",
    ml: "കേന്ദ്രത്തിന്റെ കാഴ്ചപ്പാട്, ദൗത്യം, ചരിത്രം, നേതൃത്വം, സംഘടന.",
    mni: "ꯀꯦꯟꯗ꯭ꯔꯒꯤ ꯃꯤꯠꯌꯦꯡ, ꯄꯥꯟꯗꯝ, ꯄꯨꯋꯥꯔꯤ, ꯂꯨꯆꯤꯡꯕꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯁꯦꯝꯖꯤꯟ ꯁꯥꯖꯤꯟ꯫",
    mr: "केंद्राची दृष्टी, ध्येय, इतिहास, नेतृत्व आणि संघटना.",
    ne: "केन्द्रको दृष्टि, लक्ष्य, इतिहास, नेतृत्व र सङ्गठन।",
    or: "କେନ୍ଦ୍ରର ଦର୍ଶନ, ଲକ୍ଷ୍ୟ, ଇତିହାସ, ନେତୃତ୍ୱ ଏବଂ ସାଂଗଠନିକ ଗଠନ।",
    pa: "ਕੇਂਦਰ ਦੀ ਦ੍ਰਿਸ਼ਟੀ, ਮਿਸ਼ਨ, ਇਤਿਹਾਸ, ਅਗਵਾਈ ਅਤੇ ਸੰਗਠਨ।",
    sa: "केन्द्रस्य दृष्टिः, लक्ष्यम्, इतिहासः, नेतृत्वं, संघटनं च।",
    sat: "ᱥᱮᱱᱴᱟᱨ ᱨᱮᱭᱟᱜ ᱢᱟᱲᱟᱝ ᱧᱮᱞ, ᱢᱤᱥᱚᱱ, ᱱᱟᱜᱟᱢ, ᱟᱹᱜᱩᱣᱟᱹᱠᱚ ᱟᱨ ᱥᱟᱡᱟᱣ᱾",
    sd: "مرڪز جو نظريو، مشن، تاريخ، قيادت ۽ تنظيم.",
    ta: "மையத்தின் தொலைநோக்கு, நோக்கம், வரலாறு, தலைமை மற்றும் அமைப்பு.",
    te: "కేంద్రం దార్శనికత, లక్ష్యం, చరిత్ర, నాయకత్వం మరియు వ్యవస్థాగత నిర్మాణం.",
    ur: "مرکز کا وژن، مشن، تاریخ، قیادت اور تنظیم۔"
  },
  "How to reach the Centre, its departments and its people.": {
    as: "কেন্দ্ৰ, ইয়াৰ বিভাগসমূহ আৰু ইয়াৰ ব্যক্তিসকলৰ সৈতে কেনেকৈ যোগাযোগ কৰিব।",
    brx: "मिरु, बेनि बिफानफोर आरो बेनि सुबुंफोरनिसिम माबोरै थांफोनो।",
    doi: "केंदर, उसदे विभागें ते उसदे लोकें तगर कि’यां पुज्जो।",
    gu: "કેન્દ્ર, તેના વિભાગો અને તેના લોકો સુધી કેવી રીતે પહોંચવું.",
    kn: "ಕೇಂದ್ರವನ್ನು, ಅದರ ವಿಭಾಗಗಳನ್ನು ಮತ್ತು ಅದರ ವ್ಯಕ್ತಿಗಳನ್ನು ಸಂಪರ್ಕಿಸುವ ಮಾರ್ಗಗಳು.",
    kok: "केंद्र, ताचे विभाग आनी थंयच्या मनशां कडेन संपर्क कसो सादचो.",
    ks: "مرکز، امہِ کین شعبن تہٕ افرادن تام واتنُک طریقہٕ۔",
    mai: "केंद्र, ओकर विभाग आ ओकर लोक धरि कोना पहुँची।",
    ml: "കേന്ദ്രത്തെയും അതിന്റെ വകുപ്പുകളെയും വ്യക്തികളെയും ബന്ധപ്പെടാനുള്ള വഴികൾ.",
    mni: "ꯀꯦꯟꯗ꯭ꯔ, ꯃꯁꯤꯒꯤ ꯗꯤꯄꯥꯔꯠꯃꯦꯟꯠꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯃꯁꯤꯒꯤ ꯃꯤꯑꯣꯏꯁꯤꯡꯒ ꯀꯔꯝꯅ ꯄꯥꯎ ꯐꯥꯎꯅꯒꯗꯒꯦ꯫",
    mr: "केंद्र, त्याचे विभाग आणि तेथील व्यक्तींशी संपर्क कसा साधावा.",
    ne: "केन्द्र, यसका विभाग र यहाँका व्यक्तिहरूसँग कसरी सम्पर्क गर्ने।",
    or: "କେନ୍ଦ୍ର, ଏହାର ବିଭାଗଗୁଡ଼ିକ ଏବଂ ଏହାର ବ୍ୟକ୍ତିବର୍ଗଙ୍କ ସହିତ କିପରି ଯୋଗାଯୋଗ କରିବେ।",
    pa: "ਕੇਂਦਰ, ਇਸ ਦੇ ਵਿਭਾਗਾਂ ਅਤੇ ਇਸ ਦੇ ਲੋਕਾਂ ਤੱਕ ਕਿਵੇਂ ਪਹੁੰਚੀਏ।",
    sa: "केन्द्रेण, तस्य विभागैः, तत्रत्यैः जनैः च सह कथं सम्पर्कः करणीयः।",
    sat: "ᱥᱮᱱᱴᱟᱨ, ᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱵᱤᱵᱷᱟᱜᱽᱠᱚ ᱟᱨ ᱚᱱᱟ ᱨᱮᱱ ᱦᱚᱲ ᱴᱷᱮᱱ ᱪᱮᱫ ᱞᱮᱠᱟ ᱥᱮᱴᱮᱨ ᱫᱟᱲᱮᱭᱟᱜᱼᱟ᱾",
    sd: "مرڪز، ان جي شعبن ۽ ماڻهن تائين پهچڻ جو طريقو.",
    ta: "மையத்தையும், அதன் துறைகளையும், அதன் நபர்களையும் தொடர்பு கொள்ளும் வழிகள்.",
    te: "కేంద్రాన్ని, దాని విభాగాలను, దాని వ్యక్తులను సంప్రదించే మార్గాలు.",
    ur: "مرکز، اس کے شعبوں اور اس کے افراد تک کیسے پہنچیں۔"
  },
  "A centre built around a question.": {
    as: "এটা প্ৰশ্নক আধাৰ কৰি গঢ়ি তোলা কেন্দ্ৰ।",
    brx: "मोनसे सोंथिखौ गुदि महरै लानानै बानायनाय मिरु।",
    doi: "इक सवाल दे आले-दुआले बनाए दा केंदर।",
    gu: "એક પ્રશ્નની આસપાસ રચાયેલું કેન્દ્ર.",
    kn: "ಒಂದು ಪ್ರಶ್ನೆಯ ಸುತ್ತ ಕಟ್ಟಲಾದ ಕೇಂದ್ರ.",
    kok: "एका प्रस्ना भोंवतणी उबारिल्लें केंद्र.",
    ks: "أکِس سوالس پؠٹھ بناونہٕ آمُت اکھ مرکز۔",
    mai: "एकटा प्रश्नक चारूकात बनल केंद्र।",
    ml: "ഒരു ചോദ്യത്തെ ചുറ്റിപ്പറ്റി കെട്ടിപ്പടുത്ത കേന്ദ്രം.",
    mni: "ꯋꯥꯍꯪ ꯑꯃꯕꯨ ꯃꯌꯥꯏ ꯑꯣꯏꯅ ꯁꯦꯝꯈꯤꯕ ꯀꯦꯟꯗ꯭ꯔ ꯑꯃꯥ꯫",
    mr: "एका प्रश्नाभोवती उभारलेले केंद्र.",
    ne: "एउटा प्रश्नको वरिपरि बनाइएको केन्द्र।",
    or: "ଏକ ପ୍ରଶ୍ନକୁ ଆଧାର କରି ଗଢ଼ାଯାଇଥିବା କେନ୍ଦ୍ର।",
    pa: "ਇੱਕ ਸਵਾਲ ਦੁਆਲੇ ਉਸਰਿਆ ਕੇਂਦਰ।",
    sa: "एकं प्रश्नम् आधृत्य निर्मितं केन्द्रम्।",
    sat: "ᱢᱤᱫ ᱠᱩᱠᱞᱤ ᱛᱟᱞᱟ ᱨᱮ ᱫᱚᱦᱚ ᱠᱟᱛᱮ ᱵᱮᱱᱟᱣ ᱟᱠᱟᱱ ᱥᱮᱱᱴᱟᱨ᱾",
    sd: "هڪ سوال جي چوڌاري اڏيل مرڪز.",
    ta: "ஒரு கேள்வியைச் சுற்றிக் கட்டமைக்கப்பட்ட மையம்.",
    te: "ఒక ప్రశ్న చుట్టూ నిర్మితమైన కేంద్రం.",
    ur: "ایک سوال کے گرد بنا ہوا مرکز۔"
  },
  "How does a practice that was never written down survive contact with the present?": {
    as: "যি প্ৰথা কেতিয়াও লিখি ৰখা হোৱা নাই, বৰ্তমানৰ সংস্পৰ্শলৈ আহি সেয়া কেনেকৈ টিকি থাকে?",
    brx: "माब्लाबो लिरजायाखै मावनाय राहाआ दिनैनि समजों सोमोन्दो जानानै माबोरै थांनानै थायो?",
    doi: "जेह्ड़ी रवायत कदें बी लिखी नेईं गेई, ओह् वर्तमान दे राबते च आइयै कि’यां बची रौंह्दी ऐ?",
    gu: "જે પ્રથા ક્યારેય લખાઈ જ નથી, તે વર્તમાનના સંપર્કમાં આવીને કેવી રીતે ટકી રહે?",
    kn: "ಎಂದೂ ಬರೆದಿಡದ ಒಂದು ಆಚರಣೆ ವರ್ತಮಾನವನ್ನು ಎದುರಿಸಿದಾಗ ಹೇಗೆ ಉಳಿದುಕೊಳ್ಳುತ್ತದೆ?",
    kok: "जी प्रथा केन्नाच बरोवन दवरिल्ली ना, ती आयच्या काळाच्या संपर्कांत आयल्यार कशी तिगून उरता?",
    ks: "یُس طریقہٕ زانٛہہ لیٚکھنہٕ آو نہٕ، سُہ کِتھ کٔنؠ چھُ موجودٕ دورس منٛز زِندٕ روزان؟",
    mai: "जे प्रथा कहियो लिखल नहि गेल, से वर्तमानक संपर्कमे आबि कऽ कोना जीवित रहय?",
    ml: "ഒരിക്കലും എഴുതിവയ്ക്കാത്ത ഒരു സമ്പ്രദായം വർത്തമാനകാലത്തെ നേരിടുമ്പോൾ എങ്ങനെ അതിജീവിക്കും?",
    mni: "ꯀꯩꯗꯧꯉꯩꯗꯁꯨ ꯏꯗꯨꯅ ꯊꯝꯈꯤꯗꯕ ꯆꯠꯅꯕꯤ ꯑꯃꯅ ꯍꯧꯖꯤꯛꯀꯤ ꯃꯇꯝꯒ ꯊꯦꯡꯅꯔꯕ ꯃꯇꯨꯡꯗꯁꯨ ꯀꯔꯝꯅ ꯍꯤꯡꯗꯨꯅ ꯂꯩꯕꯒꯦ?",
    mr: "जी प्रथा कधीच लिहून ठेवली गेली नाही, ती वर्तमानाच्या संपर्कात आल्यावर कशी टिकून राहील?",
    ne: "कहिल्यै नलेखिएको अभ्यास वर्तमानको सम्पर्कमा आउँदा कसरी जीवित रहन्छ?",
    or: "ଯେଉଁ ପ୍ରଥା କେବେ ବି ଲେଖାଯାଇନାହିଁ, ବର୍ତ୍ତମାନର ସଂସ୍ପର୍ଶରେ ଆସି ତାହା କିପରି ବଞ୍ଚି ରହେ?",
    pa: "ਜੋ ਰੀਤ ਕਦੇ ਲਿਖੀ ਹੀ ਨਹੀਂ ਗਈ, ਉਹ ਵਰਤਮਾਨ ਨਾਲ ਵਾਹ ਪੈਣ ’ਤੇ ਕਿਵੇਂ ਬਚੀ ਰਹਿੰਦੀ ਹੈ?",
    sa: "या प्रथा कदापि न लिखिता, सा वर्तमानकालेन सह सम्पर्कं प्राप्य कथं जीवन्ती तिष्ठति?",
    sat: "ᱡᱟᱦᱟᱸ ᱚᱠᱛᱮ ᱦᱚᱸ ᱵᱟᱝ ᱚᱞ ᱫᱚᱦᱚ ᱟᱠᱟᱱ ᱦᱚᱨᱟ ᱫᱚ ᱱᱤᱛᱚᱜ ᱚᱠᱛᱮ ᱥᱟᱶ ᱢᱤᱞᱟᱹᱣ ᱠᱟᱛᱮ ᱪᱮᱫ ᱞᱮᱠᱟ ᱡᱤᱣᱤᱫ ᱛᱟᱦᱮᱸᱱᱟ?",
    sd: "جيڪو رواج ڪڏهن لکيو ئي نه ويو، اهو اڄوڪي دور کي منهن ڏيڻ تي ڪيئن جيئرو رهي ٿو؟",
    ta: "ஒருபோதும் எழுதி வைக்கப்படாத ஒரு நடைமுறை, நிகழ்காலத்தை எதிர்கொள்ளும்போது எவ்வாறு நிலைத்து நிற்கும்?",
    te: "ఎన్నడూ రాసి ఉంచని ఒక ఆచరణ, వర్తమానాన్ని ఎదుర్కొన్నప్పుడు ఎలా మనుగడ సాగిస్తుంది?",
    ur: "جو رواج کبھی لکھا ہی نہیں گیا، وہ زمانۂ حال سے واسطہ پڑنے پر کیسے باقی رہتا ہے؟"
  },
  "Our research": {
    as: "আমাৰ গৱেষণা",
    brx: "जोंनि बिजिरसंनाय",
    doi: "साढ़ा शोध",
    gu: "અમારું સંશોધન",
    kn: "ನಮ್ಮ ಸಂಶೋಧನೆ",
    kok: "आमचें संशोधन",
    ks: "سٲنٛز تحقیق",
    mai: "हमरा सभक अनुसंधान",
    ml: "ഞങ്ങളുടെ ഗവേഷണം",
    mni: "ꯑꯩꯈꯣꯏꯒꯤ ꯊꯤꯖꯤꯟꯕ",
    mr: "आमचे संशोधन",
    ne: "हाम्रो अनुसन्धान",
    or: "ଆମର ଗବେଷଣା",
    pa: "ਸਾਡੀ ਖੋਜ",
    sa: "अस्माकम् अनुसन्धानम्",
    sat: "ᱟᱞᱮᱭᱟᱜ ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ",
    sd: "اسان جي تحقيق",
    ta: "எங்கள் ஆராய்ச்சி",
    te: "మా పరిశోధన",
    ur: "ہماری تحقیق"
  },
  "Write to the Centre": {
    as: "কেন্দ্ৰলৈ লিখক",
    brx: "मिरुनो लिर",
    doi: "केंदर गी लिखो",
    gu: "કેન્દ્રને લખો",
    kn: "ಕೇಂದ್ರಕ್ಕೆ ಬರೆಯಿರಿ",
    kok: "केंद्राक बरयात",
    ks: "مرکزس لیٚکھِو",
    mai: "केंद्रकेँ लिखू",
    ml: "കേന്ദ്രത്തിന് എഴുതുക",
    mni: "ꯀꯦꯟꯗ꯭ꯔꯗ ꯏꯕꯤꯌꯨ",
    mr: "केंद्राला लिहा",
    ne: "केन्द्रलाई लेख्नुहोस्",
    or: "କେନ୍ଦ୍ରକୁ ଲେଖନ୍ତୁ",
    pa: "ਕੇਂਦਰ ਨੂੰ ਲਿਖੋ",
    sa: "केन्द्राय लिखतु",
    sat: "ᱥᱮᱱᱴᱟᱨ ᱴᱷᱮᱱ ᱚᱞ ᱢᱮ",
    sd: "مرڪز کي لکو",
    ta: "மையத்துக்கு எழுதுக",
    te: "కేంద్రానికి రాయండి",
    ur: "مرکز کو لکھیں"
  },
  "Overview": {
    as: "চমু পৰিচয়",
    brx: "सुंद’यै",
    doi: "संखेप जानकारी",
    gu: "ઝાંખી",
    kn: "ಅವಲೋಕನ",
    kok: "मोटवी वळख",
    ks: "خلاصہٕ",
    mai: "संक्षिप्त परिचय",
    ml: "അവലോകനം",
    mni: "ꯑꯇꯦꯟꯕ ꯃꯔꯣꯜ",
    mr: "आढावा",
    ne: "संक्षिप्त परिचय",
    or: "ସଂକ୍ଷିପ୍ତ ପରିଚୟ",
    pa: "ਸੰਖੇਪ ਜਾਣਕਾਰੀ",
    sa: "संक्षिप्त-परिचयः",
    sat: "ᱥᱟᱨ ᱠᱟᱛᱷᱟ",
    sd: "جائزو",
    ta: "கண்ணோட்டம்",
    te: "అవలోకనం",
    ur: "جائزہ"
  },
  "Research, design and traditional knowledge, in one place.": {
    as: "গৱেষণা, ডিজাইন আৰু পৰম্পৰাগত জ্ঞান, একে ঠাইতে।",
    brx: "बिजिरसंनाय, डिजाइन आरो दोरोङारि गियान, मोनसे जायगायाव।",
    doi: "शोध, डिजाइन ते रवायती ज्ञान, इक थां।",
    gu: "સંશોધન, ડિઝાઇન અને પરંપરાગત જ્ઞાન, એક જ સ્થળે.",
    kn: "ಸಂಶೋಧನೆ, ವಿನ್ಯಾಸ ಮತ್ತು ಸಾಂಪ್ರದಾಯಿಕ ಜ್ಞಾನ ಒಂದೆಡೆ.",
    kok: "संशोधन, डिझायन आनी पारंपरीक गिन्यान, एकाच सुवातेर.",
    ks: "تحقیق، ڈیزائن تہٕ روایتی علم، اکٕے جایہِ۔",
    mai: "अनुसंधान, डिजाइन आ पारंपरिक ज्ञान, एकहि ठाम।",
    ml: "ഗവേഷണവും ഡിസൈനും പരമ്പരാഗത അറിവും ഒരിടത്ത്.",
    mni: "ꯊꯤꯖꯤꯟꯕ, ꯗꯤꯖꯥꯏꯟ ꯑꯃꯁꯨꯡ ꯃꯃꯥꯡꯉꯩꯗꯒꯤ ꯂꯥꯛꯂꯤꯕ ꯂꯧꯁꯤꯡ, ꯃꯐꯝ ꯑꯃꯈꯛꯇꯗ꯫",
    mr: "संशोधन, डिझाइन आणि पारंपरिक ज्ञान, एकाच ठिकाणी.",
    ne: "अनुसन्धान, डिजाइन र परम्परागत ज्ञान, एकै ठाउँमा।",
    or: "ଗବେଷଣା, ଡିଜାଇନ୍ ଏବଂ ପାରମ୍ପରିକ ଜ୍ଞାନ, ଗୋଟିଏ ସ୍ଥାନରେ।",
    pa: "ਖੋਜ, ਡਿਜ਼ਾਈਨ ਅਤੇ ਰਵਾਇਤੀ ਗਿਆਨ, ਇੱਕੋ ਥਾਂ ’ਤੇ।",
    sa: "अनुसन्धानं, डिजाइन, पारम्परिकं ज्ञानं च, एकस्मिन् एव स्थाने।",
    sat: "ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ, ᱰᱤᱡᱟᱭᱤᱱ ᱟᱨ ᱯᱟᱨᱚᱢᱯᱚᱨᱟ ᱨᱮᱭᱟᱜ ᱜᱮᱭᱟᱱ, ᱢᱤᱫ ᱴᱷᱟᱶ ᱨᱮ᱾",
    sd: "تحقيق، ڊيزائن ۽ روايتي علم، هڪ ئي جاءِ تي.",
    ta: "ஆராய்ச்சியும் வடிவமைப்பும் பாரம்பரிய அறிவும் ஒரே இடத்தில்.",
    te: "పరిశోధన, డిజైన్, సాంప్రదాయ జ్ఞానం ఒకే చోట.",
    ur: "تحقیق، ڈیزائن اور روایتی علم، ایک ہی جگہ پر۔"
  },
  "Supported by the Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India, the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform at IIT Kharagpur brings together research, technology, design and traditional knowledge to strengthen India's handicraft ecosystem.": {
    as: "উন্নয়ন আয়ুক্ত (হস্তশিল্প)ৰ কাৰ্যালয়, বস্ত্ৰ মন্ত্ৰালয়, ভাৰত চৰকাৰৰ সহায়ত, আই আই টি খড়গপুৰৰ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-এ ভাৰতৰ হস্তশিল্প পৰিস্থিতিতন্ত্ৰক শক্তিশালী কৰিবলৈ গৱেষণা, প্ৰযুক্তি, ডিজাইন আৰু পৰম্পৰাগত জ্ঞান একত্ৰিত কৰে।",
    brx: "जौगाखांनाय कमिसनार (आखाय सिल्प)नि मावख’, जि-जोम बिफान, भारत सोरखारनि हेफाजाबजों, आइआइटि खरगपुरआव थानाय Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform आ भारतनि आखाय सिल्पनि बिखान्थिखौ गोहो गोनां खालामनो थाखाय बिजिरसंनाय, बिरोंदामिन, डिजाइन आरो दोरोङारि गियानखौ लोगोसे लाबोयो।",
    doi: "विकास आयुक्त (हस्तशिल्प) दा दफ्तर, वस्त्र मंत्रालय, भारत सरकार दे समर्थन कन्नै, आईआईटी खड़गपुर दा Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform भारत दे हस्तशिल्प पारिस्थितिकी तंत्र गी मजबूत करने लेई शोध, प्रौद्योगिकी, डिजाइन ते रवायती ज्ञान गी किट्ठा करदा ऐ।",
    gu: "ડેવલપમેન્ટ કમિશનર (હસ્તકલા)ની કચેરી, કાપડ મંત્રાલય, ભારત સરકાર દ્વારા સમર્થિત, આઈઆઈટી ખડગપુર ખાતેનું Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ભારતના હસ્તકલા નિવસનતંત્રને મજબૂત બનાવવા માટે સંશોધન, ટેકનોલોજી, ડિઝાઇન અને પરંપરાગત જ્ઞાનને એકસાથે લાવે છે.",
    kn: "ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರ (ಕರಕುಶಲ ವಸ್ತುಗಳು) ಕಚೇರಿ, ಜವಳಿ ಸಚಿವಾಲಯ, ಭಾರತ ಸರ್ಕಾರ ನೀಡುವ ಬೆಂಬಲದೊಂದಿಗೆ, ಐಐಟಿ ಖರಗ್ಪುರದಲ್ಲಿರುವ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ಕೇಂದ್ರವು ಭಾರತದ ಕರಕುಶಲ ಪರಿಸರ ವ್ಯವಸ್ಥೆಯನ್ನು ಬಲಪಡಿಸಲು ಸಂಶೋಧನೆ, ತಂತ್ರಜ್ಞಾನ, ವಿನ್ಯಾಸ ಮತ್ತು ಸಾಂಪ್ರದಾಯಿಕ ಜ್ಞಾನವನ್ನು ಒಂದೆಡೆ ಸೇರಿಸುತ್ತದೆ.",
    kok: "विकास आयुक्त (हस्तकला) कार्यालय, वस्त्रोद्योग मंत्रालय, भारत सरकार हांच्या आदारान, आयआयटी खरगपूर हांगा आशिल्लें Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform भारताची हस्तकला परिसंस्था घट करपा खातीर संशोधन, तंत्रगिन्यान, डिझायन आनी पारंपरीक गिन्यान एकठांय हाडटा.",
    ks: "آئی آئی ٹی کھڑگپورس منٛز قٲیِم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform، یتھ دفتر ترقیاتی کمشنر (دستکٲری)، وزارت ٹیکسٹائل، حکومت ہند مدد دِوان چھُ، چھُ ہندوستٲنؠ دستکٲری ہُنٛد ماحولیاتی نظام مضبوط بناونہٕ خٲطرٕ تحقیق، ٹیکنالوجی، ڈیزائن تہٕ روایتی علم اکھ جاے اَنان۔",
    mai: "विकास आयुक्त (हस्तशिल्प)क कार्यालय, वस्त्र मंत्रालय, भारत सरकार द्वारा समर्थित, आईआईटी खड़गपुर स्थित Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform भारतक हस्तशिल्प पारिस्थितिकी तंत्रकेँ सुदृढ़ करबाक लेल अनुसंधान, प्रौद्योगिकी, डिजाइन आ पारंपरिक ज्ञानकेँ एक संग अनैत अछि।",
    ml: "കരകൗശല വികസന കമ്മീഷണറുടെ ഓഫീസ്, ടെക്സ്റ്റൈൽസ് മന്ത്രാലയം, ഭാരത സർക്കാർ നൽകുന്ന പിന്തുണയോടെ, ഐഐടി ഖരഗ്പുരിലെ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform കേന്ദ്രം ഇന്ത്യയുടെ കരകൗശല ആവാസവ്യവസ്ഥയെ ശക്തിപ്പെടുത്താൻ ഗവേഷണം, സാങ്കേതികവിദ്യ, ഡിസൈൻ, പരമ്പരാഗത അറിവ് എന്നിവയെ ഒന്നിപ്പിക്കുന്നു.",
    mni: "ꯑꯣꯐꯤꯁ ꯑꯣꯐ ꯗꯤ ꯗꯤꯚꯦꯂꯞꯃꯦꯟꯠ ꯀꯃꯤꯁꯅꯔ (ꯍꯦꯟꯗꯤꯀ꯭ꯔꯥꯐ꯭ꯠꯁ), ꯇꯦꯛꯁꯇꯥꯏꯜꯁ ꯃꯟꯇ꯭ꯔꯥꯂꯌ, ꯚꯥꯔꯠ ꯁꯔꯀꯥꯔꯅ ꯃꯇꯦꯡ ꯄꯥꯡꯂꯤꯕ, ꯑꯥꯏ.ꯑꯥꯏ.ꯇꯤ. ꯈꯔꯒꯄꯨꯔꯗ ꯂꯩꯕ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-ꯅ ꯚꯥꯔꯠꯀꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯏꯀꯣꯁꯤꯁ꯭ꯇꯦꯝ ꯃꯄꯥꯉ꯭ꯒꯜ ꯀꯅꯈꯠꯍꯟꯅꯕ ꯊꯤꯖꯤꯟꯕ, ꯇꯦꯛꯅꯣꯂꯣꯖꯤ, ꯗꯤꯖꯥꯏꯟ ꯑꯃꯁꯨꯡ ꯃꯃꯥꯡꯉꯩꯗꯒꯤ ꯂꯥꯛꯂꯤꯕ ꯂꯧꯁꯤꯡ ꯄꯨꯟꯁꯤꯟꯂꯤ꯫",
    mr: "विकास आयुक्त (हस्तकला) कार्यालय, वस्त्रोद्योग मंत्रालय, भारत सरकार यांच्या पाठबळाने, आयआयटी खरगपूर येथील Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform हे भारताच्या हस्तकला परिसंस्थेला बळकट करण्यासाठी संशोधन, तंत्रज्ञान, डिझाइन आणि पारंपरिक ज्ञान एकत्र आणते.",
    ne: "विकास आयुक्त (हस्तकला) कार्यालय, कपडा मन्त्रालय, भारत सरकारको सहयोगमा, आईआईटी खड्गपुरस्थित Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ले भारतको हस्तकला पारिस्थितिक प्रणालीलाई सुदृढ बनाउन अनुसन्धान, प्रविधि, डिजाइन र परम्परागत ज्ञानलाई एकै ठाउँमा ल्याउँछ।",
    or: "ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ କାର୍ଯ୍ୟାଳୟ, ବୟନ ମନ୍ତ୍ରଣାଳୟ, ଭାରତ ସରକାରଙ୍କ ସହାୟତାରେ, ଆଇଆଇଟି ଖଡ଼ଗପୁରର Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ଭାରତର ହସ୍ତଶିଳ୍ପ ପରିସଂସ୍ଥାକୁ ସୁଦୃଢ଼ କରିବା ପାଇଁ ଗବେଷଣା, ପ୍ରଯୁକ୍ତି, ଡିଜାଇନ୍ ଏବଂ ପାରମ୍ପରିକ ଜ୍ଞାନକୁ ଏକାଠି କରେ।",
    pa: "ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦਫ਼ਤਰ, ਟੈਕਸਟਾਈਲ ਮੰਤਰਾਲਾ, ਭਾਰਤ ਸਰਕਾਰ ਦੀ ਸਹਾਇਤਾ ਨਾਲ, ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਵਿਖੇ ਸਥਿਤ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ਭਾਰਤ ਦੀ ਦਸਤਕਾਰੀ ਵਾਤਾਵਰਨ ਪ੍ਰਣਾਲੀ ਨੂੰ ਮਜ਼ਬੂਤ ਕਰਨ ਲਈ ਖੋਜ, ਟੈਕਨੋਲੋਜੀ, ਡਿਜ਼ਾਈਨ ਅਤੇ ਰਵਾਇਤੀ ਗਿਆਨ ਨੂੰ ਇਕੱਠਾ ਕਰਦਾ ਹੈ।",
    sa: "विकास-आयुक्त (हस्तशिल्प) कार्यालयस्य, वस्त्रमन्त्रालयस्य, भारतसर्वकारस्य समर्थनेन, आईआईटी खड्गपुर इत्यत्र स्थितं Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform इति केन्द्रं भारतस्य हस्तकला-पारिस्थितिकतन्त्रं सुदृढं कर्तुम् अनुसन्धानं, प्रौद्योगिकीं, डिजाइन, पारम्परिकं ज्ञानं च एकत्र आनयति।",
    sat: "ᱩᱛᱱᱟᱹᱣ ᱟᱭᱩᱠᱛ (ᱛᱤ ᱠᱟᱹᱨᱤ) ᱟᱹᱯᱷᱤᱥ, ᱠᱟᱯᱲᱟ ᱢᱚᱱᱛᱨᱟᱞᱚᱭ, ᱵᱷᱟᱨᱚᱛ ᱥᱚᱨᱠᱟᱨ ᱨᱮᱭᱟᱜ ᱜᱚᱲᱚ ᱛᱮ, ᱟᱭᱤᱟᱭᱤᱴᱤ ᱠᱷᱚᱲᱚᱜᱽᱯᱩᱨ ᱨᱮ ᱢᱮᱱᱟᱜ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ᱫᱚ ᱵᱷᱟᱨᱚᱛ ᱨᱮᱭᱟᱜ ᱛᱤ ᱠᱟᱹᱨᱤ ᱤᱠᱳᱥᱤᱥᱴᱮᱢ ᱫᱟᱲᱮᱭᱟᱱ ᱵᱮᱱᱟᱣ ᱞᱟᱹᱜᱤᱫ ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ, ᱴᱮᱠᱱᱚᱞᱚᱡᱤ, ᱰᱤᱡᱟᱭᱤᱱ ᱟᱨ ᱯᱟᱨᱚᱢᱯᱚᱨᱟ ᱨᱮᱭᱟᱜ ᱜᱮᱭᱟᱱ ᱢᱤᱫ ᱴᱷᱟᱶ ᱨᱮ ᱟᱹᱜᱩᱭᱟᱭ᱾",
    sd: "ترقياتي ڪمشنر (دستڪاري) جو دفتر، ٽيڪسٽائل جي وزارت، ڀارت جي حڪومت جي مدد سان، آءِ آءِ ٽي کڙگپور ۾ قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ڀارت جي دستڪاريءَ جي ماحولياتي نظام کي مضبوط ڪرڻ لاءِ تحقيق، ٽيڪنالاجي، ڊيزائن ۽ روايتي علم کي گڏ ڪري ٿو.",
    ta: "வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்) அலுவலகம், ஜவுளி அமைச்சகம், இந்திய அரசு அளிக்கும் ஆதரவுடன், கரக்பூர் ஐஐடியில் உள்ள Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, இந்தியாவின் கைவினைப் பொருட்கள் சுற்றுச்சூழல் அமைப்பை வலுப்படுத்த ஆராய்ச்சி, தொழில்நுட்பம், வடிவமைப்பு, பாரம்பரிய அறிவு ஆகியவற்றை ஒன்றிணைக்கிறது.",
    te: "డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు) కార్యాలయం, జౌళి మంత్రిత్వ శాఖ, భారత ప్రభుత్వం అందిస్తున్న తోడ్పాటుతో, ఐఐటీ ఖరగ్‌పూర్‌లోని Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, భారతదేశ హస్తకళల పర్యావరణ వ్యవస్థను బలోపేతం చేయడానికి పరిశోధన, సాంకేతికత, డిజైన్, సాంప్రదాయ జ్ఞానాలను ఒకచోటికి చేరుస్తుంది.",
    ur: "دفتر ترقیاتی کمشنر (دستکاری)، ٹیکسٹائل کی وزارت، حکومت ہند کی مدد سے، آئی آئی ٹی کھڑگپور میں قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ہندوستان کے دستکاری کے ماحولیاتی نظام کو مضبوط بنانے کے لیے تحقیق، ٹیکنالوجی، ڈیزائن اور روایتی علم کو یکجا کرتا ہے۔"
  },
  "Its work runs from documentation, improved tools and processes and digital repositories to AI-enabled learning, design support and market-linked innovation, joined in a unified AI-assisted Digital Portal. The Centre was initiated in March 2026.": {
    as: "ইয়াৰ কাম নথিভুক্তকৰণ, উন্নত সঁজুলি আৰু প্ৰক্ৰিয়া, আৰু ডিজিটেল ভঁৰালৰ পৰা এআই-সক্ষম শিক্ষণ, ডিজাইন সহায় আৰু বজাৰৰ সৈতে সংযুক্ত উদ্ভাৱনলৈকে বিস্তৃত, আৰু এই সকলোবোৰ এটা একীকৃত, এআইৰ সহায়ত চলা ডিজিটেল প’ৰ্টেলত একত্ৰিত হৈছে। কেন্দ্ৰটোৰ আৰম্ভণি হৈছিল 2026 চনৰ মাৰ্চ মাহত।",
    brx: "बेनि हाबायाव रेबगान्थि खालामनाय, बांसिन मोजां खालामनाय आइजें-आइला आरो मावनायनि राहाफोर, आरो डिजिटाल दोनथुमग्राफोरनिफ्राय लानानै एआइ गोनां सोलोंनाय, डिजाइनआव हेफाजाब आरो हाथाइजों सोमोन्दो गोनां गोदान बानायनायसिम गासैबो दं, आरो बेफोर मोनसे खौसे जानाय, एआइनि हेफाजाब गोनां डिजिटाल पर्टेलआव लोगोसे सोमोन्दो जानानै दं। मिरुआ मार्च 2026 आव जागायबाय।",
    doi: "इसदा कम्म प्रलेखन, सधारे दे औजारें ते प्रक्रियाएं ते डिजिटल भंडारें थमां लेइयै एआई-सक्षम सिक्खने, डिजाइन सहायता ते बजार कन्नै जुड़े दे नवाचार तगर फैले दा ऐ, ते एह् सारे इक एकीकृत एआई-सहायत डिजिटल पोर्टल च जुड़े दे न। केंदर दी शुरूआत मार्च 2026 च होई।",
    gu: "તેનું કાર્ય દસ્તાવેજીકરણ, સુધારેલાં સાધનો અને પ્રક્રિયાઓ તથા ડિજિટલ ભંડારોથી લઈને એઆઈ-સક્ષમ અધ્યયન, ડિઝાઇન સહાય અને બજાર સાથે જોડાયેલી નવીનતા સુધી ફેલાયેલું છે, અને આ બધું એક એકીકૃત એઆઈ-સહાયિત ડિજિટલ પોર્ટલમાં જોડાયેલું છે. કેન્દ્રની શરૂઆત માર્ચ 2026માં થઈ હતી.",
    kn: "ದಾಖಲೀಕರಣ, ಸುಧಾರಿತ ಉಪಕರಣಗಳು ಮತ್ತು ಪ್ರಕ್ರಿಯೆಗಳು, ಡಿಜಿಟಲ್ ಭಂಡಾರಗಳಿಂದ ಹಿಡಿದು ಎಐ ಆಧಾರಿತ ಕಲಿಕೆ, ವಿನ್ಯಾಸ ಬೆಂಬಲ ಮತ್ತು ಮಾರುಕಟ್ಟೆಯೊಂದಿಗೆ ಬೆಸೆದ ನಾವೀನ್ಯತೆಯವರೆಗೆ ಇದರ ಕೆಲಸ ವ್ಯಾಪಿಸಿದೆ; ಇವೆಲ್ಲವೂ ಎಐ ನೆರವಿನಿಂದ ಕಾರ್ಯನಿರ್ವಹಿಸುವ ಏಕೀಕೃತ ಡಿಜಿಟಲ್ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಒಂದಾಗಿವೆ. ಕೇಂದ್ರವನ್ನು 2026ರ ಮಾರ್ಚ್‌ನಲ್ಲಿ ಆರಂಭಿಸಲಾಯಿತು.",
    kok: "ताचें काम दस्तावेजीकरण, सुदारिल्लीं साधनां आनी प्रक्रिया, तशेंच डिजिटल सांठे हांचे सावन एआय-सक्षम शिकप, डिझायन आदार आनी बाजाराकडेन जोडिल्ली नवनिर्मणी हांचे मेरेन पातळ्ळां, आनी हें सगळें एका एकसंध, एआयच्या आदारान चलपी डिजिटल पोर्टलांत एकठांय जोडिल्लें आसा. केंद्राची सुरवात 2026 वर्साच्या मार्च म्हयन्यांत जाली.",
    ks: "امِچ کٲم چھےٚ دستاویز بندی، بہتر بناونہٕ آمٕتؠ اوزار تہٕ عمل، تہٕ ڈیجیٹل ذخیرن پؠٹھٕ اے آئی پؠٹھ مبنی ہیٚچھنس، ڈیزائنس منٛز مدد تہٕ بازرس سٟتؠ مربوط جدتس تام واتان، تہٕ یِم سٲری چھِ أکِس یکجا ڈیجیٹل پورٹلس منٛز شٲمل، یُس اے آئی ذریعہٕ مدد دِوان چھُ۔ مرکز آو مارچ 2026 منٛز شروع کرنہٕ۔",
    mai: "एकर काज प्रलेखन, उन्नत औजार आ प्रक्रिया तथा डिजिटल भंडार सभसँ लऽ कऽ एआई-सक्षम अध्ययन, डिजाइन सहायता आ बजारसँ जुड़ल नवाचार धरि पसरल अछि, आ ई सभ एकटा एकीकृत एआई-सहायित डिजिटल पोर्टलमे एक संग जुड़ल अछि। केंद्रक शुरुआत मार्च 2026मे भेल।",
    ml: "രേഖപ്പെടുത്തൽ, മെച്ചപ്പെട്ട പണിയായുധങ്ങളും പ്രക്രിയകളും, ഡിജിറ്റൽ കലവറകൾ എന്നിവ മുതൽ എഐ അധിഷ്ഠിത പഠനം, ഡിസൈൻ പിന്തുണ, വിപണിയുമായി ബന്ധിതമായ നവീകരണം എന്നിവ വരെ ഇതിന്റെ പ്രവർത്തനം വ്യാപിച്ചുകിടക്കുന്നു; ഇവയെല്ലാം എഐ സഹായത്തോടെ പ്രവർത്തിക്കുന്ന ഏകീകൃത ഡിജിറ്റൽ പോർട്ടലിൽ ഒന്നിപ്പിച്ചിരിക്കുന്നു. കേന്ദ്രം 2026 മാർച്ചിൽ ആരംഭിച്ചു.",
    mni: "ꯃꯁꯤꯒꯤ ꯊꯕꯛꯇ ꯗꯣꯀꯨꯃꯦꯟꯠ ꯇꯧꯕ, ꯐꯒꯠꯍꯜꯂꯕ ꯈꯨꯠꯂꯥꯏꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯄ꯭ꯔꯣꯁꯦꯁꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯗꯤꯖꯤꯇꯦꯜ ꯈꯣꯝꯖꯤꯟꯕꯁꯤꯡꯗꯒꯤ ꯍꯧꯔꯒ ꯑꯦꯑꯥꯏ ꯁꯤꯖꯤꯟꯅꯕ ꯇꯝꯕ, ꯗꯤꯖꯥꯏꯟꯗ ꯃꯇꯦꯡ ꯄꯥꯡꯕ ꯑꯃꯁꯨꯡ ꯀꯩꯊꯦꯜꯒ ꯃꯔꯤ ꯂꯩꯅꯕ ꯑꯅꯧꯕ ꯁꯦꯝꯕ ꯐꯥꯎꯕ ꯌꯥꯎꯏ, ꯑꯃꯁꯨꯡ ꯃꯁꯤ ꯄꯨꯝꯅꯃꯛ ꯑꯦꯑꯥꯏꯅ ꯃꯇꯦꯡ ꯄꯥꯡꯕ ꯑꯄꯨꯟꯕ ꯗꯤꯖꯤꯇꯦꯜ ꯄꯣꯔꯇꯦꯜ ꯑꯃꯗ ꯄꯨꯟꯅ ꯂꯩ꯫ ꯀꯦꯟꯗ꯭ꯔ ꯑꯁꯤ ꯃꯥꯔꯆ 2026ꯗ ꯍꯧꯔꯛꯈꯤ꯫",
    mr: "त्याचे कार्य दस्तऐवजीकरण, सुधारित साधने व प्रक्रिया आणि डिजिटल भांडारे यांपासून एआय-सक्षम शिक्षण, डिझाइन साहाय्य आणि बाजारपेठेशी जोडलेला नवोपक्रम यांपर्यंत विस्तारलेले आहे, आणि हे सर्व एका एकीकृत एआय-साहाय्यित डिजिटल पोर्टलमध्ये एकत्र जोडलेले आहे. केंद्राची सुरुवात मार्च 2026 मध्ये झाली.",
    ne: "यसको काम अभिलेखीकरण, सुधारिएका औजार र प्रक्रिया तथा डिजिटल भण्डारदेखि एआई-सक्षम सिकाइ, डिजाइन सहयोग र बजारसँग जोडिएको नवप्रवर्तनसम्म फैलिएको छ, र यी सबै एउटा एकीकृत, एआईको सहायतामा सञ्चालित डिजिटल पोर्टलमा एकसाथ जोडिएका छन्। केन्द्रको सुरुआत मार्च 2026 मा भएको हो।",
    or: "ଏହାର କାମ ଲିପିବଦ୍ଧକରଣ, ଉନ୍ନତ ଉପକରଣ ଓ ପ୍ରକ୍ରିୟା ଏବଂ ଡିଜିଟାଲ ଭଣ୍ଡାରଠାରୁ ଆରମ୍ଭ କରି ଏଆଇ-ସକ୍ଷମ ଶିକ୍ଷଣ, ଡିଜାଇନ୍ ସହାୟତା ଏବଂ ବଜାର ସହିତ ସଂଯୁକ୍ତ ନବସୃଜନ ପର୍ଯ୍ୟନ୍ତ ବିସ୍ତୃତ, ଏବଂ ଏ ସମସ୍ତ ଏକ ଏକୀକୃତ, ଏଆଇର ସହାୟତାରେ ଚାଳିତ ଡିଜିଟାଲ ପୋର୍ଟାଲରେ ଏକାଠି ଯୋଡ଼ାଯାଇଛି। କେନ୍ଦ୍ରର ଆରମ୍ଭ 2026 ମସିହା ମାର୍ଚ୍ଚ ମାସରେ ହୋଇଥିଲା।",
    pa: "ਇਸ ਦਾ ਕੰਮ ਦਸਤਾਵੇਜ਼ੀਕਰਨ, ਬਿਹਤਰ ਸੰਦਾਂ ਅਤੇ ਪ੍ਰਕਿਰਿਆਵਾਂ, ਡਿਜੀਟਲ ਭੰਡਾਰਾਂ ਤੋਂ ਲੈ ਕੇ ਏਆਈ-ਆਧਾਰਿਤ ਸਿੱਖਿਆ, ਡਿਜ਼ਾਈਨ ਸਹਾਇਤਾ ਅਤੇ ਬਾਜ਼ਾਰ ਨਾਲ ਜੁੜੀ ਨਵੀਨਤਾ ਤੱਕ ਫੈਲਿਆ ਹੋਇਆ ਹੈ; ਇਹ ਸਭ ਏਆਈ ਦੀ ਮਦਦ ਨਾਲ ਚੱਲਣ ਵਾਲੇ ਇੱਕ ਏਕੀਕ੍ਰਿਤ ਡਿਜੀਟਲ ਪੋਰਟਲ ਵਿੱਚ ਜੁੜੇ ਹੋਏ ਹਨ। ਕੇਂਦਰ ਦੀ ਸ਼ੁਰੂਆਤ ਮਾਰਚ 2026 ਵਿੱਚ ਹੋਈ।",
    sa: "अस्य कार्यं प्रलेखनात्, उन्नतेभ्यः उपकरणेभ्यः प्रक्रियाभ्यः च, डिजिटल्-भण्डारेभ्यः च आरभ्य एआई-सक्षम-अध्ययनं, डिजाइन-साहाय्यं, विपणि-सम्बद्ध-नवाचारं च यावत् प्रसृतम्, तत् सर्वं च एकस्मिन् एकीकृते एआई-साहाय्ययुक्ते डिजिटल्-पोर्टले संयोजितम्। केन्द्रस्य आरम्भः 2026 तमे वर्षे मार्च मासे अभवत्।",
    sat: "ᱱᱚᱣᱟ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱢᱤ ᱫᱚ ᱚᱞ ᱫᱚᱦᱚ, ᱥᱩᱫᱷᱟᱹᱨ ᱟᱠᱟᱱ ᱦᱟᱹᱛᱤᱭᱟᱹᱨ ᱟᱨ ᱵᱮᱱᱟᱣ ᱦᱚᱨᱟ, ᱟᱨ ᱰᱤᱡᱤᱴᱟᱞ ᱥᱟᱧᱪᱟᱣ ᱠᱷᱚᱱ ᱮᱟᱭᱤ ᱛᱮ ᱪᱟᱞᱟᱜ ᱥᱮᱪᱮᱫ, ᱰᱤᱡᱟᱭᱤᱱ ᱨᱮ ᱜᱚᱲᱚ ᱟᱨ ᱵᱟᱡᱟᱨ ᱥᱟᱶ ᱡᱚᱲᱟᱣ ᱟᱠᱟᱱ ᱱᱟᱣᱟ ᱵᱮᱱᱟᱣ ᱦᱟᱹᱵᱤᱡ ᱯᱟᱥᱱᱟᱣ ᱟᱠᱟᱱᱟ, ᱟᱨ ᱱᱚᱣᱟ ᱥᱟᱱᱟᱢ ᱫᱚ ᱮᱟᱭᱤ ᱨᱮᱭᱟᱜ ᱜᱚᱲᱚ ᱛᱮ ᱪᱟᱞᱟᱜ ᱢᱤᱫ ᱡᱚᱲᱟᱣ ᱟᱠᱟᱱ ᱰᱤᱡᱤᱴᱟᱞ ᱯᱚᱨᱴᱟᱞ ᱨᱮ ᱢᱤᱫ ᱥᱟᱶ ᱢᱮᱱᱟᱜᱼᱟ᱾ ᱥᱮᱱᱴᱟᱨ ᱫᱚ ᱢᱟᱨᱪ 2026 ᱨᱮ ᱮᱛᱚᱦᱚᱵ ᱮᱱᱟ᱾",
    sd: "ان جو ڪم دستاويزسازي، بهتر اوزارن ۽ عملن، ڊجيٽل ڀنڊارن کان وٺي اي آءِ تي ٻڌل سکيا، ڊيزائن ۾ مدد ۽ بازار سان ڳنڍيل جدت تائين پکڙيل آهي؛ اهو سڀ اي آءِ جي معاونت سان هلندڙ هڪ متحد ڊجيٽل پورٽل ۾ گڏ ٿيل آهي. مرڪز مارچ 2026 ۾ شروع ٿيو.",
    ta: "இதன் பணி ஆவணப்படுத்தல், மேம்படுத்தப்பட்ட கருவிகள் மற்றும் செயல்முறைகள், டிஜிட்டல் கருவூலங்கள் முதல் செயற்கை நுண்ணறிவு சார்ந்த கற்றல், வடிவமைப்பு ஆதரவு, சந்தையுடன் இணைந்த புத்தாக்கம் வரை விரிகிறது; இவை அனைத்தும் செயற்கை நுண்ணறிவு உதவியுடன் இயங்கும் ஒருங்கிணைந்த டிஜிட்டல் இணையதளத்தில் இணைக்கப்பட்டுள்ளன. மையம் 2026 மார்ச் மாதம் தொடங்கப்பட்டது.",
    te: "దీని పని డాక్యుమెంటేషన్, మెరుగైన సాధనాలు మరియు ప్రక్రియలు, డిజిటల్ రిపోజిటరీల నుండి ఏఐ ఆధారంగా నేర్చుకోవడం, డిజైన్ తోడ్పాటు, మార్కెట్‌తో అనుసంధానమైన ఆవిష్కరణల వరకు విస్తరించి ఉంది; ఇవన్నీ ఏఐ సహాయంతో పనిచేసే ఏకీకృత డిజిటల్ పోర్టల్‌లో అనుసంధానమై ఉన్నాయి. కేంద్రం 2026 మార్చిలో ప్రారంభమైంది.",
    ur: "اس کا کام دستاویز بندی، بہتر اوزار و طریقۂ کار اور ڈیجیٹل مخازن سے لے کر اے آئی پر مبنی تعلیم، ڈیزائن میں مدد اور بازار سے جڑی اختراع تک پھیلا ہوا ہے؛ یہ سب اے آئی کی معاونت سے چلنے والے ایک متحدہ ڈیجیٹل پورٹل میں یکجا ہیں۔ مرکز کا آغاز مارچ 2026 میں ہوا۔"
  },
  "Supported by": {
    as: "সহায়কাৰী প্ৰতিষ্ঠান",
    brx: "हेफाजाब होग्रा",
    doi: "समर्थक संस्था",
    gu: "સમર્થક સંસ્થા",
    kn: "ಬೆಂಬಲ ನೀಡುವ ಸಂಸ್ಥೆ",
    kok: "आदार दिवपी संस्था",
    ks: "مدد دِنہٕ وول ادارہٕ",
    mai: "समर्थक संस्था",
    ml: "പിന്തുണ നൽകുന്ന സ്ഥാപനം",
    mni: "ꯃꯇꯦꯡ ꯄꯥꯡꯕ ꯀꯥꯡꯂꯨꯞ",
    mr: "पाठबळ देणारी संस्था",
    ne: "सहयोगी संस्था",
    or: "ସହାୟତାକାରୀ ସଂସ୍ଥା",
    pa: "ਸਹਾਇਤਾ ਦੇਣ ਵਾਲੀ ਸੰਸਥਾ",
    sa: "समर्थक-संस्था",
    sat: "ᱜᱚᱲᱚᱭᱤᱡ",
    sd: "مدد ڏيندڙ ادارو",
    ta: "ஆதரவு அளிக்கும் அமைப்பு",
    te: "తోడ్పాటు అందిస్తున్న సంస్థ",
    ur: "مدد فراہم کرنے والا ادارہ"
  },
  "Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India": {
    as: "উন্নয়ন আয়ুক্ত (হস্তশিল্প)ৰ কাৰ্যালয়, বস্ত্ৰ মন্ত্ৰালয়, ভাৰত চৰকাৰ",
    brx: "जौगाखांनाय कमिसनार (आखाय सिल्प)नि मावख’, जि-जोम बिफान, भारत सोरखार",
    doi: "विकास आयुक्त (हस्तशिल्प) दा दफ्तर, वस्त्र मंत्रालय, भारत सरकार",
    gu: "ડેવલપમેન્ટ કમિશનર (હસ્તકલા)ની કચેરી, કાપડ મંત્રાલય, ભારત સરકાર",
    kn: "ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರ (ಕರಕುಶಲ ವಸ್ತುಗಳು) ಕಚೇರಿ, ಜವಳಿ ಸಚಿವಾಲಯ, ಭಾರತ ಸರ್ಕಾರ",
    kok: "विकास आयुक्त (हस्तकला) कार्यालय, वस्त्रोद्योग मंत्रालय, भारत सरकार",
    ks: "دفتر ترقیاتی کمشنر (دستکٲری)، وزارت ٹیکسٹائل، حکومت ہند",
    mai: "विकास आयुक्त (हस्तशिल्प)क कार्यालय, वस्त्र मंत्रालय, भारत सरकार",
    ml: "കരകൗശല വികസന കമ്മീഷണറുടെ ഓഫീസ്, ടെക്സ്റ്റൈൽസ് മന്ത്രാലയം, ഭാരത സർക്കാർ",
    mni: "ꯑꯣꯐꯤꯁ ꯑꯣꯐ ꯗꯤ ꯗꯤꯚꯦꯂꯞꯃꯦꯟꯠ ꯀꯃꯤꯁꯅꯔ (ꯍꯦꯟꯗꯤꯀ꯭ꯔꯥꯐ꯭ꯠꯁ), ꯇꯦꯛꯁꯇꯥꯏꯜꯁ ꯃꯟꯇ꯭ꯔꯥꯂꯌ, ꯚꯥꯔꯠ ꯁꯔꯀꯥꯔ",
    mr: "विकास आयुक्त (हस्तकला) कार्यालय, वस्त्रोद्योग मंत्रालय, भारत सरकार",
    ne: "विकास आयुक्त (हस्तकला) कार्यालय, कपडा मन्त्रालय, भारत सरकार",
    or: "ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ କାର୍ଯ୍ୟାଳୟ, ବୟନ ମନ୍ତ୍ରଣାଳୟ, ଭାରତ ସରକାର",
    pa: "ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦਫ਼ਤਰ, ਟੈਕਸਟਾਈਲ ਮੰਤਰਾਲਾ, ਭਾਰਤ ਸਰਕਾਰ",
    sa: "विकास-आयुक्त (हस्तशिल्प) कार्यालयम्, वस्त्रमन्त्रालयम्, भारतसर्वकारः",
    sat: "ᱩᱛᱱᱟᱹᱣ ᱟᱭᱩᱠᱛ (ᱛᱤ ᱠᱟᱹᱨᱤ) ᱟᱹᱯᱷᱤᱥ, ᱠᱟᱯᱲᱟ ᱢᱚᱱᱛᱨᱟᱞᱚᱭ, ᱵᱷᱟᱨᱚᱛ ᱥᱚᱨᱠᱟᱨ",
    sd: "ترقياتي ڪمشنر (دستڪاري) جو دفتر، ٽيڪسٽائل جي وزارت، ڀارت جي حڪومت",
    ta: "வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்) அலுவலகம், ஜவுளி அமைச்சகம், இந்திய அரசு",
    te: "డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు) కార్యాలయం, జౌళి మంత్రిత్వ శాఖ, భారత ప్రభుత్వం",
    ur: "دفتر ترقیاتی کمشنر (دستکاری)، ٹیکسٹائل کی وزارت، حکومت ہند"
  },
  "It promotes the growth, sustainability and competitiveness of India's handicraft sector, and has sponsored the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform at IIT Kharagpur to develop a unified, AI-enabled ecosystem integrating research, technology, design, knowledge, artisan support and market development.": {
    as: "এই কাৰ্যালয়ে ভাৰতৰ হস্তশিল্প খণ্ডৰ বিকাশ, বহনক্ষমতা আৰু প্ৰতিযোগিতামূলক ক্ষমতাক প্ৰোৎসাহিত কৰে, আৰু গৱেষণা, প্ৰযুক্তি, ডিজাইন, জ্ঞান, শিল্পী সহায় আৰু বজাৰ উন্নয়নৰ সমন্বয় সাধন কৰা এটা একীকৃত, এআই-সক্ষম পৰিস্থিতিতন্ত্ৰ গঢ়ি তুলিবলৈ আই আই টি খড়গপুৰৰ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-ক পৃষ্ঠপোষকতা কৰিছে।",
    brx: "बे मावख’आ भारतनि आखाय सिल्प बिथिंनि बारायनाय, थांनानै थानाय आरो बादायारि गोहोखौ थुलुंगा होयो, आरो बिजिरसंनाय, बिरोंदामिन, डिजाइन, गियान, सिल्पगिरिफोरनो हेफाजाब आरो हाथाइ जौगाखांनायखौ लोगोसे लाबोनाय मोनसे खौसे जानाय, एआइ गोनां बिखान्थि बानायनो थाखाय आइआइटि खरगपुरआव थानाय Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform खौ हेफाजाब होदों।",
    doi: "एह् दफ्तर भारत दे हस्तशिल्प खेत्तर दी तरक्की, स्थिरता ते मकाबले दी समर्था गी बढ़ावा दिंदा ऐ, ते इसनै शोध, प्रौद्योगिकी, डिजाइन, ज्ञान, कारीगर सहायता ते बजार विकास गी जोड़ने आह्ला इक एकीकृत, एआई-सक्षम पारिस्थितिकी तंत्र विकसत करने लेई आईआईटी खड़गपुर दे Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform गी प्रायोजत कीता ऐ।",
    gu: "આ કચેરી ભારતના હસ્તકલા ક્ષેત્રની વૃદ્ધિ, ટકાઉપણું અને સ્પર્ધાત્મકતાને પ્રોત્સાહન આપે છે, અને સંશોધન, ટેકનોલોજી, ડિઝાઇન, જ્ઞાન, કારીગર સહાય અને બજાર વિકાસને સંકલિત કરતું એક એકીકૃત, એઆઈ-સક્ષમ નિવસનતંત્ર વિકસાવવા માટે તેણે આઈઆઈટી ખડગપુર ખાતેના Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ને પ્રાયોજિત કર્યું છે.",
    kn: "ಈ ಕಚೇರಿಯು ಭಾರತದ ಕರಕುಶಲ ವಲಯದ ಬೆಳವಣಿಗೆ, ಸುಸ್ಥಿರತೆ ಮತ್ತು ಸ್ಪರ್ಧಾತ್ಮಕತೆಯನ್ನು ಉತ್ತೇಜಿಸುತ್ತದೆ; ಸಂಶೋಧನೆ, ತಂತ್ರಜ್ಞಾನ, ವಿನ್ಯಾಸ, ಜ್ಞಾನ, ಕುಶಲಕರ್ಮಿಗಳಿಗೆ ಬೆಂಬಲ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಅಭಿವೃದ್ಧಿಯನ್ನು ಸಂಯೋಜಿಸುವ ಏಕೀಕೃತ, ಎಐ ಆಧಾರಿತ ಪರಿಸರ ವ್ಯವಸ್ಥೆಯನ್ನು ರೂಪಿಸಲು ಐಐಟಿ ಖರಗ್ಪುರದಲ್ಲಿರುವ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ಕೇಂದ್ರವನ್ನು ಅದು ಪ್ರಾಯೋಜಿಸಿದೆ.",
    kok: "हें कार्यालय भारताच्या हस्तकला क्षेत्राची वाड, शाश्वतताय आनी सर्तीची क्षमताय हांकां चालना दिता, आनी संशोधन, तंत्रगिन्यान, डिझायन, गिन्यान, कारागीर आदार आनी बाजार उदरगत हांचें एकात्मीकरण करपी एकसंध, एआय-सक्षम परिसंस्था विकसीत करपा खातीर ताणें आयआयटी खरगपूर हांगा आशिल्लें Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform पुरस्कृत केलां.",
    ks: "یہِ دفتر چھُ ہندوستٲنؠ دستکٲری شعبس منٛز نشوونما، پائیداری تہٕ مسابقتی صلاحیتس فروغ دِوان، تہٕ دفترن چھُ آئی آئی ٹی کھڑگپورس منٛز قٲیِم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform سپانسر کوٚرمُت، تاکہِ تحقیق، ٹیکنالوجی، ڈیزائن، علم، دستکارن خٲطرٕ مدد تہٕ بازرٕچ ترقی مربوط کرن وول اکھ یکجا، اے آئی پؠٹھ مبنی ماحولیاتی نظام تیار گژھِ۔",
    mai: "ई कार्यालय भारतक हस्तशिल्प क्षेत्रक वृद्धि, स्थिरता आ प्रतिस्पर्धात्मकताकेँ बढ़ावा दैत अछि, आ अनुसंधान, प्रौद्योगिकी, डिजाइन, ज्ञान, कारीगर सहायता आ बजार विकासकेँ समन्वित करएवला एकटा एकीकृत, एआई-सक्षम पारिस्थितिकी तंत्र विकसित करबाक लेल आईआईटी खड़गपुर स्थित Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform केँ प्रायोजित कएने अछि।",
    ml: "ഇന്ത്യയുടെ കരകൗശല മേഖലയുടെ വളർച്ച, സുസ്ഥിരത, മത്സരക്ഷമത എന്നിവ ഈ ഓഫീസ് പ്രോത്സാഹിപ്പിക്കുന്നു; ഗവേഷണം, സാങ്കേതികവിദ്യ, ഡിസൈൻ, അറിവ്, കരകൗശല കലാകാരന്മാർക്കുള്ള പിന്തുണ, വിപണി വികസനം എന്നിവ സംയോജിപ്പിക്കുന്ന ഏകീകൃതവും എഐ അധിഷ്ഠിതവുമായ ഒരു ആവാസവ്യവസ്ഥ വികസിപ്പിക്കുന്നതിനായി ഐഐടി ഖരഗ്പുരിലെ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform കേന്ദ്രത്തെ സ്പോൺസർ ചെയ്തിട്ടുമുണ്ട്.",
    mni: "ꯑꯣꯐꯤꯁ ꯑꯁꯤꯅ ꯚꯥꯔꯠꯀꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯁꯔꯨꯛꯀꯤ ꯍꯦꯟꯒꯠꯂꯛꯄ, ꯃꯈꯥ ꯆꯠꯊꯕ ꯉꯝꯕ ꯑꯃꯁꯨꯡ ꯀꯝꯄꯤꯇꯤꯁꯟ ꯇꯧꯕ ꯉꯝꯕ ꯃꯃꯥꯡꯗ ꯄꯨꯊꯣꯀꯤ, ꯑꯃꯁꯨꯡ ꯊꯤꯖꯤꯟꯕ, ꯇꯦꯛꯅꯣꯂꯣꯖꯤ, ꯗꯤꯖꯥꯏꯟ, ꯂꯧꯁꯤꯡ, ꯈꯨꯠꯁꯥ ꯍꯩꯕ ꯃꯤꯑꯣꯏꯁꯤꯡꯗ ꯃꯇꯦꯡ ꯄꯥꯡꯕ ꯑꯃꯁꯨꯡ ꯀꯩꯊꯦꯜ ꯆꯥꯎꯈꯠꯍꯟꯕ ꯄꯨꯟꯁꯤꯟꯕ ꯑꯄꯨꯟꯕ, ꯑꯦꯑꯥꯏ ꯁꯤꯖꯤꯟꯅꯕ ꯏꯀꯣꯁꯤꯁ꯭ꯇꯦꯝ ꯑꯃꯥ ꯁꯦꯝꯒꯠꯅꯕ ꯑꯥꯏ.ꯑꯥꯏ.ꯇꯤ. ꯈꯔꯒꯄꯨꯔꯗ ꯂꯩꯕ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-ꯕꯨ ꯁ꯭ꯄꯣꯟꯁꯔ ꯇꯧꯔꯦ꯫",
    mr: "हे कार्यालय भारताच्या हस्तकला क्षेत्राची वाढ, शाश्वतता आणि स्पर्धात्मकता यांना चालना देते, आणि संशोधन, तंत्रज्ञान, डिझाइन, ज्ञान, कारागीर साहाय्य आणि बाजारपेठ विकास यांचे एकात्मीकरण करणारी एकीकृत, एआय-सक्षम परिसंस्था विकसित करण्यासाठी त्याने आयआयटी खरगपूर येथील Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform प्रायोजित केले आहे.",
    ne: "यस कार्यालयले भारतको हस्तकला क्षेत्रको वृद्धि, दिगोपन र प्रतिस्पर्धात्मक क्षमताको प्रवर्द्धन गर्छ, र अनुसन्धान, प्रविधि, डिजाइन, ज्ञान, कारीगर सहयोग र बजार विकासलाई समेट्ने एउटा एकीकृत, एआई-सक्षम पारिस्थितिक प्रणाली विकास गर्न आईआईटी खड्गपुरस्थित Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform लाई प्रायोजन गरेको छ।",
    or: "ଏହି କାର୍ଯ୍ୟାଳୟ ଭାରତର ହସ୍ତଶିଳ୍ପ କ୍ଷେତ୍ରର ଅଭିବୃଦ୍ଧି, ସ୍ଥାୟିତ୍ୱ ଏବଂ ପ୍ରତିଯୋଗିତାମୂଳକ କ୍ଷମତାକୁ ପ୍ରୋତ୍ସାହିତ କରେ, ଏବଂ ଗବେଷଣା, ପ୍ରଯୁକ୍ତି, ଡିଜାଇନ୍, ଜ୍ଞାନ, କାରିଗର ସହାୟତା ଏବଂ ବଜାର ବିକାଶକୁ ସମନ୍ୱିତ କରୁଥିବା ଏକ ଏକୀକୃତ, ଏଆଇ-ସକ୍ଷମ ପରିସଂସ୍ଥା ଗଢ଼ିବା ପାଇଁ ଆଇଆଇଟି ଖଡ଼ଗପୁରର Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-କୁ ପ୍ରାୟୋଜିତ କରିଛି।",
    pa: "ਇਹ ਦਫ਼ਤਰ ਭਾਰਤ ਦੇ ਦਸਤਕਾਰੀ ਖੇਤਰ ਦੇ ਵਾਧੇ, ਟਿਕਾਊਪਣ ਅਤੇ ਮੁਕਾਬਲੇ ਦੀ ਸਮਰੱਥਾ ਨੂੰ ਉਤਸ਼ਾਹਿਤ ਕਰਦਾ ਹੈ, ਅਤੇ ਇਸ ਨੇ ਖੋਜ, ਟੈਕਨੋਲੋਜੀ, ਡਿਜ਼ਾਈਨ, ਗਿਆਨ, ਕਾਰੀਗਰ ਸਹਾਇਤਾ ਅਤੇ ਬਾਜ਼ਾਰ ਵਿਕਾਸ ਨੂੰ ਆਪਸ ਵਿੱਚ ਜੋੜਨ ਵਾਲੀ ਇੱਕ ਏਕੀਕ੍ਰਿਤ, ਏਆਈ-ਆਧਾਰਿਤ ਵਾਤਾਵਰਨ ਪ੍ਰਣਾਲੀ ਵਿਕਸਿਤ ਕਰਨ ਲਈ ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਵਿਖੇ ਸਥਿਤ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ਨੂੰ ਪ੍ਰਾਯੋਜਿਤ ਕੀਤਾ ਹੈ।",
    sa: "इदं कार्यालयं भारतस्य हस्तकला-क्षेत्रस्य वृद्धिं, स्थायित्वं, प्रतिस्पर्धा-क्षमतां च प्रोत्साहयति, अनेन च अनुसन्धान-प्रौद्योगिकी-डिजाइन-ज्ञान-शिल्पिसाहाय्य-विपणिविकासानां समन्वयकस्य एकीकृतस्य एआई-सक्षमस्य पारिस्थितिकतन्त्रस्य विकासाय आईआईटी खड्गपुर इत्यत्र स्थितं Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform इति केन्द्रं प्रायोजितम्।",
    sat: "ᱱᱚᱣᱟ ᱟᱹᱯᱷᱤᱥ ᱫᱚ ᱵᱷᱟᱨᱚᱛ ᱨᱮᱭᱟᱜ ᱛᱤ ᱠᱟᱹᱨᱤ ᱴᱚᱴᱷᱟ ᱨᱮᱭᱟᱜ ᱵᱟᱲᱦᱟᱣ, ᱴᱤᱠᱟᱹᱣ ᱟᱨ ᱵᱟᱡᱟᱨ ᱨᱮ ᱡᱤᱛᱟᱹᱣ ᱫᱟᱲᱮ ᱢᱟᱲᱟᱝ ᱥᱮᱫ ᱟᱹᱜᱩᱭᱟᱭ, ᱟᱨ ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ, ᱴᱮᱠᱱᱚᱞᱚᱡᱤ, ᱰᱤᱡᱟᱭᱤᱱ, ᱜᱮᱭᱟᱱ, ᱠᱟᱹᱨᱤᱜᱚᱞᱠᱚ ᱞᱟᱹᱜᱤᱫ ᱜᱚᱲᱚ ᱟᱨ ᱵᱟᱡᱟᱨ ᱩᱛᱱᱟᱹᱣ ᱢᱤᱫ ᱴᱷᱟᱶ ᱨᱮ ᱟᱹᱜᱩ ᱠᱟᱛᱮ ᱢᱤᱫ ᱡᱚᱲᱟᱣ ᱟᱠᱟᱱ, ᱮᱟᱭᱤ ᱛᱮ ᱪᱟᱞᱟᱜ ᱤᱠᱳᱥᱤᱥᱴᱮᱢ ᱵᱮᱱᱟᱣ ᱞᱟᱹᱜᱤᱫ ᱟᱭᱤᱟᱭᱤᱴᱤ ᱠᱷᱚᱲᱚᱜᱽᱯᱩᱨ ᱨᱮ ᱢᱮᱱᱟᱜ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ᱴᱷᱮᱱ ᱜᱚᱲᱚ ᱮᱢ ᱟᱠᱟᱫᱟᱭ᱾",
    sd: "هي دفتر ڀارت جي دستڪاريءَ جي شعبي جي واڌ، پائيداري ۽ مقابلي جي صلاحيت کي هٿي ڏئي ٿو، ۽ هن دفتر آءِ آءِ ٽي کڙگپور ۾ قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform جي سرپرستي ڪئي آهي ته جيئن تحقيق، ٽيڪنالاجي، ڊيزائن، علم، ڪاريگرن جي مدد ۽ بازار جي ترقيءَ کي پاڻ ۾ ڳنڍيندڙ هڪ متحد، اي آءِ تي ٻڌل ماحولياتي نظام ٺاهي سگھجي.",
    ta: "இந்த அலுவலகம் இந்தியக் கைவினைப் பொருட்கள் துறையின் வளர்ச்சி, நிலைத்தன்மை, போட்டித்திறன் ஆகியவற்றை ஊக்குவிக்கிறது; மேலும், ஆராய்ச்சி, தொழில்நுட்பம், வடிவமைப்பு, அறிவு, கைவினைஞர் ஆதரவு, சந்தை மேம்பாடு ஆகியவற்றை ஒன்றிணைக்கும் ஒருங்கிணைந்த, செயற்கை நுண்ணறிவு சார்ந்த சுற்றுச்சூழல் அமைப்பை உருவாக்குவதற்காக, கரக்பூர் ஐஐடியில் உள்ள Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform மையத்துக்கு நிதியுதவி அளித்துள்ளது.",
    te: "ఈ కార్యాలయం భారతదేశ హస్తకళల రంగంలో వృద్ధిని, సుస్థిరతను, పోటీతత్వాన్ని ప్రోత్సహిస్తుంది; అలాగే పరిశోధన, సాంకేతికత, డిజైన్, జ్ఞానం, హస్తకళాకారులకు తోడ్పాటు, మార్కెట్ అభివృద్ధి అన్నింటినీ సమగ్రపరిచే ఏకీకృత, ఏఐ ఆధారిత పర్యావరణ వ్యవస్థను రూపొందించడానికి ఐఐటీ ఖరగ్‌పూర్‌లోని Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform కేంద్రానికి ప్రాయోజకత్వం వహించింది.",
    ur: "یہ دفتر ہندوستان کے دستکاری کے شعبے کی نمو، پائیداری اور مسابقتی صلاحیت کو فروغ دیتا ہے، اور اس نے تحقیق، ٹیکنالوجی، ڈیزائن، علم، کاریگروں کی مدد اور بازار کی ترقی کو مربوط کرنے والا ایک متحدہ، اے آئی پر مبنی ماحولیاتی نظام تیار کرنے کے لیے آئی آئی ٹی کھڑگپور میں قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform کی سرپرستی کی ہے۔"
  },
  "The people responsible for the Centre": {
    as: "কেন্দ্ৰৰ দায়িত্বত থকা ব্যক্তিসকল",
    brx: "मिरुनि थाखाय बिबान गोनां सुबुंफोर",
    doi: "केंदर दी जिम्मेवारी सांभने आह्ले लोक",
    gu: "કેન્દ્રની જવાબદારી સંભાળતા લોકો",
    kn: "ಕೇಂದ್ರದ ಜವಾಬ್ದಾರಿ ಹೊತ್ತ ವ್ಯಕ್ತಿಗಳು",
    kok: "केंद्राची जापसालदारकी सांबाळपी मनशां",
    ks: "مرکزٕکؠ ذمہٕ دار افراد",
    mai: "केंद्रक दायित्व सम्हारएवला लोक",
    ml: "കേന്ദ്രത്തിന്റെ ചുമതലയുള്ള വ്യക്തികൾ",
    mni: "ꯀꯦꯟꯗ꯭ꯔꯒꯤ ꯊꯧꯗꯥꯡ ꯂꯧꯔꯤꯕ ꯃꯤꯑꯣꯏꯁꯤꯡ",
    mr: "केंद्राची जबाबदारी सांभाळणाऱ्या व्यक्ती",
    ne: "केन्द्रको जिम्मेवारी सम्हाल्ने व्यक्तिहरू",
    or: "କେନ୍ଦ୍ରର ଦାୟିତ୍ୱରେ ଥିବା ବ୍ୟକ୍ତିବର୍ଗ",
    pa: "ਕੇਂਦਰ ਦੀ ਜ਼ਿੰਮੇਵਾਰੀ ਸੰਭਾਲਣ ਵਾਲੇ ਲੋਕ",
    sa: "केन्द्रस्य दायित्वं वहन्तः जनाः",
    sat: "ᱥᱮᱱᱴᱟᱨ ᱨᱮᱭᱟᱜ ᱡᱤᱢᱟᱹ ᱦᱟᱛᱟᱣ ᱟᱠᱟᱫ ᱦᱚᱲ",
    sd: "مرڪز جا ذميوار ماڻهو",
    ta: "மையத்தின் பொறுப்பாளர்கள்",
    te: "కేంద్రానికి బాధ్యత వహించే వ్యక్తులు",
    ur: "مرکز کے ذمہ دار افراد"
  },
  "Everyone at the Centre": {
    as: "কেন্দ্ৰৰ সকলো ব্যক্তি",
    brx: "मिरुनि गासै सुबुंफोर",
    doi: "केंदर दे सारे लोक",
    gu: "કેન્દ્રના બધા લોકો",
    kn: "ಕೇಂದ್ರದ ಎಲ್ಲರೂ",
    kok: "केंद्रांतलीं सगळीं मनशां",
    ks: "مرکزٕکؠ سٲری افراد",
    mai: "केंद्रक सभ लोक",
    ml: "കേന്ദ്രത്തിലെ എല്ലാവരും",
    mni: "ꯀꯦꯟꯗ꯭ꯔꯒꯤ ꯃꯤꯑꯣꯏ ꯄꯨꯝꯅꯃꯛ",
    mr: "केंद्रातील सर्व व्यक्ती",
    ne: "केन्द्रका सबै व्यक्तिहरू",
    or: "କେନ୍ଦ୍ରର ସମସ୍ତ ବ୍ୟକ୍ତି",
    pa: "ਕੇਂਦਰ ਦੇ ਸਾਰੇ ਲੋਕ",
    sa: "केन्द्रस्य सर्वे जनाः",
    sat: "ᱥᱮᱱᱴᱟᱨ ᱨᱮᱱ ᱥᱟᱱᱟᱢ ᱦᱚᱲ",
    sd: "مرڪز جا سڀ ماڻهو",
    ta: "மையத்தைச் சேர்ந்த அனைவரும்",
    te: "కేంద్రంలోని అందరూ",
    ur: "مرکز کے سب افراد"
  },
  "Vision": {
    as: "দৃষ্টিভংগী",
    brx: "नुथाय",
    doi: "दृष्टि",
    gu: "દૃષ્ટિ",
    kn: "ಮುನ್ನೋಟ",
    kok: "दृश्टी",
    ks: "نظریہٕ",
    mai: "दृष्टि",
    ml: "കാഴ്ചപ്പാട്",
    mni: "ꯃꯤꯠꯌꯦꯡ",
    mr: "दृष्टी",
    ne: "दृष्टि",
    or: "ଦର୍ଶନ",
    pa: "ਦ੍ਰਿਸ਼ਟੀ",
    sa: "दृष्टिः",
    sat: "ᱢᱟᱲᱟᱝ ᱧᱮᱞ",
    sd: "نظريو",
    ta: "தொலைநோக்கு",
    te: "దార్శనికత",
    ur: "وژن"
  },
  "To create an inclusive, future-ready handicraft ecosystem in which traditional knowledge, design, research, technology and stakeholders are connected through a unified AI-assisted Digital Portal, enabling preservation, innovation, stronger artisan capabilities and wider access to knowledge, opportunities and support.": {
    as: "য’ত পৰম্পৰাগত জ্ঞান, ডিজাইন, গৱেষণা, প্ৰযুক্তি আৰু সংশ্লিষ্ট সকলো অংশীদাৰ এটা একীকৃত, এআইৰ সহায়ত চলা ডিজিটেল প’ৰ্টেলৰ জৰিয়তে সংযুক্ত হ’ব, আৰু তাৰ ফলত সংৰক্ষণ, উদ্ভাৱন, শিল্পীসকলৰ অধিক সুদৃঢ় সক্ষমতা, তথা জ্ঞান, সুযোগ আৰু সহায়লৈ অধিক বহল প্ৰৱেশাধিকাৰ সম্ভৱ হ’ব, এনে এক অন্তৰ্ভুক্তিমূলক, ভৱিষ্যতৰ বাবে প্ৰস্তুত হস্তশিল্প পৰিস্থিতিতন্ত্ৰ গঢ়ি তোলা।",
    brx: "दोरोङारि गियान, डिजाइन, बिजिरसंनाय, बिरोंदामिन आरो सोमोन्दो गोनां गासैबो सुबुंफोरा मोनसे खौसे जानाय, एआइनि हेफाजाब गोनां डिजिटाल पर्टेलनि गेजेरजों सोमोन्दो जानाय, आरो रैखा खालामनाय, गोदान बानायनाय, सिल्पगिरिफोरनि बांसिन गोहो गोनां हानाय आरो बांसिन सुबुंनो गियान, खाबु आरो हेफाजाब मोननो गोरलैथिखौ हाथाव खालामग्रा, गासैखौबो लोगो लाग्रा आरो उननि थाखाय थियारि मोनसे आखाय सिल्पनि बिखान्थि बानायनाय।",
    doi: "इक समावेशी, भविक्ख लेई त्यार हस्तशिल्प पारिस्थितिकी तंत्र बनाना, जिस च रवायती ज्ञान, डिजाइन, शोध, प्रौद्योगिकी ते हितधारक इक एकीकृत एआई-सहायत डिजिटल पोर्टल दे राहें जुड़े दे होन, तां जे सांभ-संभाल ते नवाचार होई सकन, कारीगरें दी समर्था मजबूत होऐ ते ज्ञान, मौकें ते सहायता तगर पहुंच बधै।",
    gu: "એક એવું સર્વસમાવેશી, ભવિષ્ય માટે તૈયાર હસ્તકલા નિવસનતંત્ર રચવું, જેમાં પરંપરાગત જ્ઞાન, ડિઝાઇન, સંશોધન, ટેકનોલોજી અને હિતધારકો એક એકીકૃત એઆઈ-સહાયિત ડિજિટલ પોર્ટલ દ્વારા જોડાયેલાં હોય, અને જે સંરક્ષણ, નવીનતા, કારીગરોની વધુ મજબૂત ક્ષમતાઓ તથા જ્ઞાન, તકો અને સહાય સુધીની વધુ વ્યાપક પહોંચ શક્ય બનાવે.",
    kn: "ಎಐ ನೆರವಿನಿಂದ ಕಾರ್ಯನಿರ್ವಹಿಸುವ ಏಕೀಕೃತ ಡಿಜಿಟಲ್ ಪೋರ್ಟಲ್ ಮೂಲಕ ಸಾಂಪ್ರದಾಯಿಕ ಜ್ಞಾನ, ವಿನ್ಯಾಸ, ಸಂಶೋಧನೆ, ತಂತ್ರಜ್ಞಾನ ಮತ್ತು ಭಾಗೀದಾರರು ಪರಸ್ಪರ ಬೆಸೆದುಕೊಂಡಿರುವ, ಸಂರಕ್ಷಣೆ, ನಾವೀನ್ಯತೆ, ಕುಶಲಕರ್ಮಿಗಳ ಸಾಮರ್ಥ್ಯಗಳ ಬಲವರ್ಧನೆ ಹಾಗೂ ಜ್ಞಾನ, ಅವಕಾಶಗಳು ಮತ್ತು ಬೆಂಬಲದ ಹೆಚ್ಚು ವ್ಯಾಪಕ ಲಭ್ಯತೆಯನ್ನು ಸಾಧ್ಯವಾಗಿಸುವ, ಎಲ್ಲರನ್ನೂ ಒಳಗೊಳ್ಳುವ ಮತ್ತು ಭವಿಷ್ಯಕ್ಕೆ ಸಜ್ಜಾದ ಕರಕುಶಲ ಪರಿಸರ ವ್ಯವಸ್ಥೆಯನ್ನು ರೂಪಿಸುವುದು.",
    kok: "एक सर्वसमावेशक आनी फुडारा खातीर तयार अशी हस्तकला परिसंस्था उबारप, जातूंत पारंपरीक गिन्यान, डिझायन, संशोधन, तंत्रगिन्यान आनी सगळे संबंदीत घटक एका एकसंध, एआयच्या आदारान चलपी डिजिटल पोर्टला वरवीं जोडिल्ले आसतले, आनी जाका लागून जतन, नवनिर्मणी, कारागिरांची चड घट क्षमताय आनी गिन्यान, संदी आनी आदार मेळोवपाची चड रुंद सोय हांकां वाट मेळटली.",
    ks: "اکھ سارِنٕے شٲمل کرن وول تہٕ مستقبل خٲطرٕ تیار دستکٲری ہُنٛد ماحولیاتی نظام بناوُن، یتھ منٛز روایتی علم، ڈیزائن، تحقیق، ٹیکنالوجی تہٕ سٲری متعلقہٕ فریق أکِس یکجا ڈیجیٹل پورٹلس ذریعہٕ مربوط آسن، یُس اے آئی ذریعہٕ مدد دِوان چھُ، تاکہِ حفاظت، جدت، دستکارن ہٕنٛز زیٛادٕ مضبوط صلاحیت تہٕ علم، مدد تہٕ موقعن تام وسیع رسٲئی ممکن گژھِ۔",
    mai: "एकटा समावेशी, भविष्यक लेल तैयार हस्तशिल्प पारिस्थितिकी तंत्रक निर्माण करब, जाहिमे पारंपरिक ज्ञान, डिजाइन, अनुसंधान, प्रौद्योगिकी आ हितधारक सभ एकटा एकीकृत एआई-सहायित डिजिटल पोर्टलक माध्यमसँ जुड़ल रहय, आ जाहिसँ संरक्षण, नवाचार, कारीगर सभक सुदृढ़ क्षमता तथा ज्ञान, अवसर आ सहायता धरि व्यापक पहुँच संभव हो।",
    ml: "എഐ സഹായത്തോടെ പ്രവർത്തിക്കുന്ന ഏകീകൃത ഡിജിറ്റൽ പോർട്ടലിലൂടെ പരമ്പരാഗത അറിവും ഡിസൈനും ഗവേഷണവും സാങ്കേതികവിദ്യയും ബന്ധപ്പെട്ട എല്ലാ കക്ഷികളും പരസ്പരം ബന്ധിപ്പിക്കപ്പെടുന്ന, സംരക്ഷണവും നവീകരണവും കരകൗശല കലാകാരന്മാരുടെ കൂടുതൽ കരുത്തുറ്റ കഴിവുകളും അറിവ്, അവസരങ്ങൾ, പിന്തുണ എന്നിവ കൂടുതൽ വിപുലമായി ലഭ്യമാകുന്നതും സാധ്യമാക്കുന്ന, എല്ലാവരെയും ഉൾക്കൊള്ളുന്നതും ഭാവിക്കു സജ്ജവുമായ ഒരു കരകൗശല ആവാസവ്യവസ്ഥ സൃഷ്ടിക്കുക.",
    mni: "ꯃꯃꯥꯡꯉꯩꯗꯒꯤ ꯂꯥꯛꯂꯤꯕ ꯂꯧꯁꯤꯡ, ꯗꯤꯖꯥꯏꯟ, ꯊꯤꯖꯤꯟꯕ, ꯇꯦꯛꯅꯣꯂꯣꯖꯤ ꯑꯃꯁꯨꯡ ꯃꯔꯤ ꯂꯩꯅꯔꯤꯕ ꯃꯤꯑꯣꯏꯁꯤꯡ ꯑꯦꯑꯥꯏꯅ ꯃꯇꯦꯡ ꯄꯥꯡꯕ ꯑꯄꯨꯟꯕ ꯗꯤꯖꯤꯇꯦꯜ ꯄꯣꯔꯇꯦꯜ ꯑꯃꯒꯤ ꯈꯨꯠꯊꯥꯡꯗ ꯄꯨꯟꯁꯤꯟꯗꯨꯅ, ꯉꯥꯛꯇꯨꯅ ꯊꯝꯕ, ꯑꯅꯧꯕ ꯁꯦꯝꯕ, ꯈꯨꯠꯁꯥ ꯍꯩꯕ ꯃꯤꯑꯣꯏꯁꯤꯡꯒꯤ ꯊꯧꯅꯥ ꯍꯦꯟꯅ ꯃꯄꯥꯉ꯭ꯒꯜ ꯀꯅꯕ ꯑꯃꯁꯨꯡ ꯂꯧꯁꯤꯡ, ꯈꯨꯗꯣꯡꯆꯥꯕꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯃꯇꯦꯡ ꯍꯦꯟꯅ ꯄꯥꯛ ꯁꯟꯅ ꯐꯪꯕ ꯌꯥꯍꯟꯕ, ꯃꯤ ꯈꯨꯗꯤꯡꯃꯛ ꯌꯥꯎꯍꯟꯕ, ꯃꯊꯪꯒꯤꯗꯃꯛ ꯁꯦꯝ ꯁꯥꯔꯕ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯏꯀꯣꯁꯤꯁ꯭ꯇꯦꯝ ꯑꯃꯥ ꯁꯦꯝꯕ꯫",
    mr: "एकीकृत एआय-साहाय्यित डिजिटल पोर्टलच्या माध्यमातून पारंपरिक ज्ञान, डिझाइन, संशोधन, तंत्रज्ञान आणि सर्व संबंधित घटक एकमेकांशी जोडले जातील, आणि त्यातून जतन, नवोपक्रम, कारागिरांच्या अधिक बळकट क्षमता आणि ज्ञान, संधी व साहाय्य यांपर्यंत अधिक व्यापक पोहोच शक्य होईल, अशी सर्वसमावेशक, भविष्यासाठी सज्ज हस्तकला परिसंस्था निर्माण करणे.",
    ne: "एउटा एकीकृत, एआईको सहायतामा सञ्चालित डिजिटल पोर्टलमार्फत परम्परागत ज्ञान, डिजाइन, अनुसन्धान, प्रविधि र सबै सरोकारवालालाई जोड्ने, र यसरी संरक्षण, नवप्रवर्तन, कारीगरहरूको सुदृढ क्षमता तथा ज्ञान, अवसर र सहयोगमा व्यापक पहुँच सम्भव बनाउने एउटा समावेशी, भविष्यका लागि तयार हस्तकला पारिस्थितिक प्रणाली निर्माण गर्नु।",
    or: "ଏକ ଏଭଳି ସମାବେଶୀ, ଭବିଷ୍ୟତ ପାଇଁ ପ୍ରସ୍ତୁତ ହସ୍ତଶିଳ୍ପ ପରିସଂସ୍ଥା ଗଢ଼ିବା, ଯେଉଁଥିରେ ଏକ ଏକୀକୃତ, ଏଆଇର ସହାୟତାରେ ଚାଳିତ ଡିଜିଟାଲ ପୋର୍ଟାଲ ପାରମ୍ପରିକ ଜ୍ଞାନ, ଡିଜାଇନ୍, ଗବେଷଣା, ପ୍ରଯୁକ୍ତି ଏବଂ ସମ୍ପୃକ୍ତ ସମସ୍ତ ଅଂଶୀଦାରଙ୍କୁ ପରସ୍ପର ସହିତ ଯୋଡ଼ିବ, ଏବଂ ଯାହାଦ୍ୱାରା ସଂରକ୍ଷଣ, ନବସୃଜନ, କାରିଗରମାନଙ୍କ ଅଧିକ ସୁଦୃଢ଼ ସାମର୍ଥ୍ୟ, ତଥା ଜ୍ଞାନ, ସୁଯୋଗ ଓ ସହାୟତା ପର୍ଯ୍ୟନ୍ତ ଅଧିକ ବ୍ୟାପକ ପହଞ୍ଚ ସମ୍ଭବ ହେବ।",
    pa: "ਇੱਕ ਅਜਿਹੀ ਸਮਾਵੇਸ਼ੀ, ਭਵਿੱਖ ਲਈ ਤਿਆਰ ਦਸਤਕਾਰੀ ਵਾਤਾਵਰਨ ਪ੍ਰਣਾਲੀ ਦੀ ਸਿਰਜਣਾ ਕਰਨਾ, ਜਿਸ ਵਿੱਚ ਰਵਾਇਤੀ ਗਿਆਨ, ਡਿਜ਼ਾਈਨ, ਖੋਜ, ਟੈਕਨੋਲੋਜੀ ਅਤੇ ਸਬੰਧਤ ਧਿਰਾਂ ਏਆਈ ਦੀ ਮਦਦ ਨਾਲ ਚੱਲਣ ਵਾਲੇ ਇੱਕ ਏਕੀਕ੍ਰਿਤ ਡਿਜੀਟਲ ਪੋਰਟਲ ਰਾਹੀਂ ਆਪਸ ਵਿੱਚ ਜੁੜੇ ਹੋਣ, ਅਤੇ ਜੋ ਸੰਭਾਲ, ਨਵੀਨਤਾ, ਕਾਰੀਗਰਾਂ ਦੀਆਂ ਹੋਰ ਮਜ਼ਬੂਤ ਸਮਰੱਥਾਵਾਂ ਅਤੇ ਗਿਆਨ, ਮੌਕਿਆਂ ਅਤੇ ਸਹਾਇਤਾ ਤੱਕ ਵਧੇਰੇ ਵਿਆਪਕ ਪਹੁੰਚ ਨੂੰ ਸੰਭਵ ਬਣਾਏ।",
    sa: "एकस्य समावेशिनः भविष्याय सज्जस्य च हस्तकला-पारिस्थितिकतन्त्रस्य निर्माणम्, यस्मिन् पारम्परिकं ज्ञानं, डिजाइन, अनुसन्धानं, प्रौद्योगिकी, सर्वे सम्बद्ध-पक्षाः च एकेन एकीकृतेन एआई-साहाय्ययुक्तेन डिजिटल्-पोर्टलेन परस्परं संयुज्येरन् — येन संरक्षणं, नवाचारः, शिल्पिनां सुदृढतराः क्षमताः, ज्ञान-अवसर-साहाय्यानां व्यापकतरा प्राप्तिः च सम्भवेयुः।",
    sat: "ᱢᱤᱫ ᱡᱚᱛᱚ ᱦᱚᱲ ᱥᱮᱞᱮᱫ ᱟᱠᱟᱱ, ᱦᱤᱡᱩᱜ ᱚᱠᱛᱮ ᱞᱟᱹᱜᱤᱫ ᱛᱮᱭᱟᱨ ᱛᱤ ᱠᱟᱹᱨᱤ ᱤᱠᱳᱥᱤᱥᱴᱮᱢ ᱵᱮᱱᱟᱣ, ᱡᱟᱦᱟᱸ ᱨᱮ ᱯᱟᱨᱚᱢᱯᱚᱨᱟ ᱨᱮᱭᱟᱜ ᱜᱮᱭᱟᱱ, ᱰᱤᱡᱟᱭᱤᱱ, ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ, ᱴᱮᱠᱱᱚᱞᱚᱡᱤ ᱟᱨ ᱠᱟᱹᱨᱤ ᱥᱟᱶ ᱥᱟᱹᱜᱟᱹᱭ ᱢᱮᱱᱟᱜ ᱦᱚᱲ ᱫᱚ ᱮᱟᱭᱤ ᱨᱮᱭᱟᱜ ᱜᱚᱲᱚ ᱛᱮ ᱪᱟᱞᱟᱜ ᱢᱤᱫ ᱡᱚᱲᱟᱣ ᱟᱠᱟᱱ ᱰᱤᱡᱤᱴᱟᱞ ᱯᱚᱨᱴᱟᱞ ᱦᱚᱛᱮᱛᱮ ᱡᱚᱲᱟᱣ ᱛᱟᱦᱮᱸᱱᱟ — ᱨᱩᱠᱷᱤᱭᱟᱹ, ᱱᱟᱣᱟ ᱵᱮᱱᱟᱣ, ᱠᱟᱹᱨᱤᱜᱚᱞᱠᱚᱣᱟᱜ ᱫᱟᱲᱮ ᱵᱟᱲᱦᱟᱣ, ᱟᱨ ᱜᱮᱭᱟᱱ, ᱫᱟᱣ ᱟᱨ ᱜᱚᱲᱚ ᱧᱟᱢ ᱨᱮᱭᱟᱜ ᱟᱨᱦᱚᱸ ᱚᱥᱟᱨ ᱦᱚᱨᱟ ᱞᱟᱹᱜᱤᱫ᱾",
    sd: "دستڪاريءَ جو هڪ اهڙو سڀني کي شامل ڪندڙ ۽ مستقبل لاءِ تيار ماحولياتي نظام قائم ڪرڻ، جنهن ۾ روايتي علم، ڊيزائن، تحقيق، ٽيڪنالاجي ۽ سڀ لاڳاپيل ڌريون اي آءِ جي معاونت سان هلندڙ هڪ متحد ڊجيٽل پورٽل وسيلي پاڻ ۾ ڳنڍيل هجن، ته جيئن تحفظ، جدت، ڪاريگرن جون وڌيڪ مضبوط صلاحيتون ۽ علم، موقعن ۽ مدد تائين وڌيڪ وسيع رسائي ممڪن ٿي سگھي.",
    ta: "செயற்கை நுண்ணறிவு உதவியுடன் இயங்கும் ஒருங்கிணைந்த டிஜிட்டல் இணையதளத்தின் மூலம் பாரம்பரிய அறிவு, வடிவமைப்பு, ஆராய்ச்சி, தொழில்நுட்பம் ஆகியவையும் தொடர்புடைய அனைத்துத் தரப்பினரும் இணைக்கப்பட்டிருக்கும், அதன் வழியே பேணுகையையும் புத்தாக்கத்தையும், கைவினைஞர்களின் மேலும் வலுவான திறன்களையும், அறிவு, வாய்ப்புகள், ஆதரவு ஆகியவற்றுக்கான பரந்த அணுகலையும் சாத்தியமாக்கும், அனைவரையும் உள்ளடக்கிய, எதிர்காலத்துக்குத் தயாரான கைவினைப் பொருட்கள் சுற்றுச்சூழல் அமைப்பை உருவாக்குதல்.",
    te: "ఏఐ సహాయంతో పనిచేసే ఏకీకృత డిజిటల్ పోర్టల్ ద్వారా సాంప్రదాయ జ్ఞానం, డిజైన్, పరిశోధన, సాంకేతికత, అన్ని భాగస్వామ్య పక్షాలు అనుసంధానమై ఉండే, తద్వారా పరిరక్షణను, ఆవిష్కరణలను, హస్తకళాకారుల సామర్థ్యాల బలోపేతాన్ని, జ్ఞానం, అవకాశాలు, తోడ్పాటు మరింత విస్తృతంగా అందుబాటులోకి రావడాన్ని సాధ్యం చేసే సమ్మిళిత, భవిష్యత్తుకు సిద్ధమైన హస్తకళల పర్యావరణ వ్యవస్థను సృష్టించడం.",
    ur: "دستکاری کا ایک ایسا شمولیتی اور مستقبل کے لیے تیار ماحولیاتی نظام قائم کرنا جس میں روایتی علم، ڈیزائن، تحقیق، ٹیکنالوجی اور تمام متعلقہ فریقین اے آئی کی معاونت سے چلنے والے ایک متحدہ ڈیجیٹل پورٹل کے ذریعے باہم مربوط ہوں، تاکہ تحفظ، اختراع، کاریگروں کی مضبوط تر صلاحیتیں اور علم، مواقع اور مدد تک وسیع تر رسائی ممکن ہو سکے۔"
  },
  "How we got here": {
    as: "আমি ইয়ালৈ কেনেকৈ আহিলোঁ",
    brx: "जों माबोरै बेसिम फैबाय",
    doi: "अस इत्थै तगर कि’यां पुज्जे",
    gu: "અમે અહીં સુધી કેવી રીતે પહોંચ્યા",
    kn: "ನಾವು ಸಾಗಿ ಬಂದ ಹಾದಿ",
    kok: "आमी हांगा मेरेन कशे पावले",
    ks: "أسؠ کِتھ کٔنؠ وٲتؠ یتہِ",
    mai: "हम सभ एतय धरि कोना पहुँचलहुँ",
    ml: "ഞങ്ങൾ ഇതുവരെ പിന്നിട്ട വഴി",
    mni: "ꯑꯩꯈꯣꯏ ꯃꯐꯝ ꯑꯁꯤꯗ ꯀꯔꯝꯅ ꯌꯧꯈꯤꯕꯒꯦ",
    mr: "आम्ही येथवर कसे पोहोचलो",
    ne: "हामी यहाँसम्म कसरी आइपुग्यौं",
    or: "ଆମେ ଏଠାକୁ କିପରି ପହଞ୍ଚିଲୁ",
    pa: "ਅਸੀਂ ਇੱਥੋਂ ਤੱਕ ਕਿਵੇਂ ਪਹੁੰਚੇ",
    sa: "वयम् अत्र कथम् आगताः",
    sat: "ᱟᱞᱮ ᱱᱚᱸᱰᱮ ᱪᱮᱫ ᱞᱮᱠᱟ ᱥᱮᱴᱮᱨ ᱟᱠᱟᱱᱟᱞᱮ",
    sd: "اسين هتي تائين ڪيئن پهتاسين",
    ta: "இதுவரை நாங்கள் கடந்து வந்த பாதை",
    te: "ఇప్పటివరకు మా ప్రయాణం",
    ur: "ہم یہاں تک کیسے پہنچے"
  },
  "Mission": {
    as: "লক্ষ্য",
    brx: "थांखि",
    doi: "उद्देश",
    gu: "ધ્યેય",
    kn: "ಧ್ಯೇಯ",
    kok: "ध्येय",
    ks: "مشن",
    mai: "लक्ष्य",
    ml: "ദൗത്യം",
    mni: "ꯄꯥꯟꯗꯝ",
    mr: "ध्येय",
    ne: "लक्ष्य",
    or: "ଲକ୍ଷ୍ୟ",
    pa: "ਮਿਸ਼ਨ",
    sa: "लक्ष्यम्",
    sat: "ᱢᱤᱥᱚᱱ",
    sd: "مشن",
    ta: "நோக்கம்",
    te: "లక్ష్యం",
    ur: "مشن"
  },
  "To develop and integrate craft documentation, improved tools and processes, digital repositories, AI-enabled learning, design support, institutional knowledge and market linkages within a unified digital platform that strengthens artisans, sustains craft traditions and supports responsible, scalable innovation across India's handicraft sector.": {
    as: "যিয়ে শিল্পীসকলক শক্তিশালী কৰিব, কাৰুশিল্পৰ পৰম্পৰাসমূহ বৰ্তাই ৰাখিব আৰু ভাৰতৰ সমগ্ৰ হস্তশিল্প খণ্ডত দায়িত্বশীল আৰু সম্প্ৰসাৰণযোগ্য উদ্ভাৱনক সহায় কৰিব, এনে এক একীকৃত ডিজিটেল মঞ্চত কাৰুশিল্পৰ নথিভুক্তকৰণ, উন্নত সঁজুলি আৰু প্ৰক্ৰিয়া, ডিজিটেল ভঁৰাল, এআই-সক্ষম শিক্ষণ, ডিজাইন সহায়, প্ৰাতিষ্ঠানিক জ্ঞান আৰু বজাৰৰ সৈতে সংযোগ বিকশিত আৰু সমন্বিত কৰা।",
    brx: "सिल्पगिरिफोरखौ गोहो गोनां खालामग्रा, दोरोङारि सिल्पफोरखौ थांनानै थाहोग्रा आरो भारतनि गासै आखाय सिल्प बिथिंआव दायगोनां आरो गेदेर जानो हाग्रा गोदान बानायनायखौ हेफाजाब होग्रा मोनसे खौसे जानाय डिजिटाल प्लेटफर्मआव सिल्पनि रेबगान्थि खालामनाय, बांसिन मोजां खालामनाय आइजें-आइला आरो मावनायनि राहाफोर, डिजिटाल दोनथुमग्राफोर, एआइ गोनां सोलोंनाय, डिजाइनआव हेफाजाब, फसंथानारि गियान आरो हाथाइजों सोमोन्दोफोरखौ बानायनाय आरो लोगोसे लाबोनाय।",
    doi: "शिल्प प्रलेखन, सधारे दे औजारें ते प्रक्रियाएं, डिजिटल भंडारें, एआई-सक्षम सिक्खने, डिजाइन सहायता, संस्थागत ज्ञान ते बजार कन्नै जोड़ें गी इक ऐसे एकीकृत डिजिटल मंच च विकसत ते किट्ठा करना, जेह्ड़ा कारीगरें गी मजबूत करदा ऐ, शिल्प परंपराएं गी जींदा रखदा ऐ ते भारत दे पूरे हस्तशिल्प खेत्तर च जिम्मेवार ते विस्तार-जोग नवाचार गी बढ़ावा दिंदा ऐ।",
    gu: "હસ્તકલા દસ્તાવેજીકરણ, સુધારેલાં સાધનો અને પ્રક્રિયાઓ, ડિજિટલ ભંડારો, એઆઈ-સક્ષમ અધ્યયન, ડિઝાઇન સહાય, સંસ્થાગત જ્ઞાન અને બજાર સાથેનાં જોડાણોને એક એવા એકીકૃત ડિજિટલ મંચમાં વિકસાવવું અને સંકલિત કરવું, જે કારીગરોને મજબૂત બનાવે, હસ્તકલા પરંપરાઓને ટકાવી રાખે અને ભારતના સમગ્ર હસ્તકલા ક્ષેત્રમાં જવાબદાર અને મોટા પાયે વિસ્તારી શકાય તેવી નવીનતાને ટેકો આપે.",
    kn: "ಕುಶಲಕರ್ಮಿಗಳನ್ನು ಬಲಪಡಿಸುವ, ಕರಕುಶಲ ಸಂಪ್ರದಾಯಗಳನ್ನು ಉಳಿಸಿ ಬೆಳೆಸುವ ಮತ್ತು ಭಾರತದ ಕರಕುಶಲ ವಲಯದಾದ್ಯಂತ ಜವಾಬ್ದಾರಿಯುತ ಹಾಗೂ ವ್ಯಾಪಕವಾಗಿ ವಿಸ್ತರಿಸಬಲ್ಲ ನಾವೀನ್ಯತೆಗೆ ಬೆಂಬಲ ನೀಡುವ ಏಕೀಕೃತ ಡಿಜಿಟಲ್ ವೇದಿಕೆಯಲ್ಲಿ ಕರಕುಶಲ ದಾಖಲೀಕರಣ, ಸುಧಾರಿತ ಉಪಕರಣಗಳು ಮತ್ತು ಪ್ರಕ್ರಿಯೆಗಳು, ಡಿಜಿಟಲ್ ಭಂಡಾರಗಳು, ಎಐ ಆಧಾರಿತ ಕಲಿಕೆ, ವಿನ್ಯಾಸ ಬೆಂಬಲ, ಸಾಂಸ್ಥಿಕ ಜ್ಞಾನ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಸಂಪರ್ಕಗಳನ್ನು ಅಭಿವೃದ್ಧಿಪಡಿಸಿ ಸಂಯೋಜಿಸುವುದು.",
    kok: "हस्तकलेचें दस्तावेजीकरण, सुदारिल्लीं साधनां आनी प्रक्रिया, डिजिटल सांठे, एआय-सक्षम शिकप, डिझायन आदार, संस्थात्मक गिन्यान आनी बाजाराकडेन जोडणी हांचो एका एकसंध डिजिटल व्यासपीठाचेर विकास आनी एकात्मीकरण करप, जें व्यासपीठ कारागिरांक घट करता, हस्तकला परंपरा तिगोवन दवरता आनी भारताच्या पुराय हस्तकला क्षेत्रांत जापसालदार आनी व्हड प्रमाणार विस्तार करूं येता अशा नवनिर्मणेक आदार दिता.",
    ks: "دستکٲری ہٕنٛز دستاویز بندی، بہتر بناونہٕ آمٕتؠ اوزار تہٕ عمل، ڈیجیٹل ذخیرٕ، اے آئی پؠٹھ مبنی ہیٚچھُن، ڈیزائنس منٛز مدد، ادارن ہُنٛد علم تہٕ بازرس سٟتؠ رٲبطہٕ أکِس یکجا ڈیجیٹل پلیٹ فارمس منٛز تیار تہٕ مربوط کرُن، یُس دستکارن مضبوط بناوِ، دستکٲری روایات پائیدار بناوِ تہٕ ہندوستٲنؠ دستکٲری شعبس منٛز ذمہٕ دار تہٕ وسیع پیمانس پؠٹھ لاگوٗ گژھنہٕ لایق جدتس مدد کرِ۔",
    mai: "शिल्प प्रलेखन, उन्नत औजार आ प्रक्रिया, डिजिटल भंडार, एआई-सक्षम अध्ययन, डिजाइन सहायता, संस्थागत ज्ञान आ बजारसँ जुड़ावकेँ एकटा एहन एकीकृत डिजिटल मंचमे विकसित आ समन्वित करब, जे कारीगर सभकेँ सुदृढ़ करय, शिल्प परंपरा सभकेँ जीवंत राखय आ भारतक समस्त हस्तशिल्प क्षेत्रमे उत्तरदायी आ विस्तार-योग्य नवाचारकेँ बढ़ावा दिअय।",
    ml: "കരകൗശല കലാകാരന്മാരെ ശക്തിപ്പെടുത്തുകയും കരകൗശല പാരമ്പര്യങ്ങളെ നിലനിർത്തുകയും ഇന്ത്യയുടെ കരകൗശല മേഖലയിലുടനീളം ഉത്തരവാദിത്തമുള്ളതും വിപുലീകരിക്കാവുന്നതുമായ നവീകരണത്തെ പിന്തുണയ്ക്കുകയും ചെയ്യുന്ന ഒരു ഏകീകൃത ഡിജിറ്റൽ വേദിയിൽ കരകൗശല രേഖപ്പെടുത്തൽ, മെച്ചപ്പെട്ട പണിയായുധങ്ങളും പ്രക്രിയകളും, ഡിജിറ്റൽ കലവറകൾ, എഐ അധിഷ്ഠിത പഠനം, ഡിസൈൻ പിന്തുണ, സ്ഥാപനപരമായ അറിവ്, വിപണി ബന്ധങ്ങൾ എന്നിവ വികസിപ്പിക്കുകയും സംയോജിപ്പിക്കുകയും ചെയ്യുക.",
    mni: "ꯈꯨꯠꯁꯥ ꯍꯩꯕ ꯃꯤꯑꯣꯏꯁꯤꯡ ꯃꯄꯥꯉ꯭ꯒꯜ ꯀꯅꯈꯠꯍꯟꯕ, ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯆꯠꯅꯕꯤꯁꯤꯡ ꯃꯈꯥ ꯆꯠꯊꯍꯟꯕ ꯑꯃꯁꯨꯡ ꯚꯥꯔꯠꯀꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯁꯔꯨꯛ ꯄꯨꯝꯕꯗ ꯊꯧꯗꯥꯡ ꯂꯧꯗꯨꯅ ꯇꯧꯕ ꯑꯃꯁꯨꯡ ꯆꯥꯎꯈꯠꯍꯟꯕ ꯌꯥꯕ ꯑꯅꯧꯕ ꯁꯦꯝꯕꯗ ꯃꯇꯦꯡ ꯄꯥꯡꯕ ꯑꯄꯨꯟꯕ ꯗꯤꯖꯤꯇꯦꯜ ꯄ꯭ꯂꯦꯠꯐꯣꯔꯝ ꯑꯃꯒꯤ ꯃꯅꯨꯡꯗ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯗꯣꯀꯨꯃꯦꯟꯠ ꯇꯧꯕ, ꯐꯒꯠꯍꯜꯂꯕ ꯈꯨꯠꯂꯥꯏꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯄ꯭ꯔꯣꯁꯦꯁꯁꯤꯡ, ꯗꯤꯖꯤꯇꯦꯜ ꯈꯣꯝꯖꯤꯟꯕꯁꯤꯡ, ꯑꯦꯑꯥꯏ ꯁꯤꯖꯤꯟꯅꯕ ꯇꯝꯕ, ꯗꯤꯖꯥꯏꯟꯗ ꯃꯇꯦꯡ ꯄꯥꯡꯕ, ꯏꯟꯁ꯭ꯇꯤꯇ꯭ꯌꯨꯁꯟꯁꯤꯡꯒꯤ ꯂꯧꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯀꯩꯊꯦꯜꯒ ꯃꯔꯤ ꯂꯩꯅꯕ ꯁꯦꯝꯒꯠꯇꯨꯅ ꯄꯨꯟꯁꯤꯟꯕ꯫",
    mr: "कारागिरांना बळकट करणाऱ्या, हस्तकला परंपरा टिकवून ठेवणाऱ्या आणि भारताच्या संपूर्ण हस्तकला क्षेत्रात जबाबदार व विस्तारक्षम नवोपक्रमाला पाठबळ देणाऱ्या एकीकृत डिजिटल व्यासपीठामध्ये हस्तकलेचे दस्तऐवजीकरण, सुधारित साधने व प्रक्रिया, डिजिटल भांडारे, एआय-सक्षम शिक्षण, डिझाइन साहाय्य, संस्थात्मक ज्ञान आणि बाजारपेठेशी जोडणी यांचा विकास व एकात्मीकरण करणे.",
    ne: "कारीगरहरूलाई सुदृढ बनाउने, हस्तकला परम्परालाई दिगो बनाउने र भारतको सम्पूर्ण हस्तकला क्षेत्रमा जिम्मेवार तथा विस्तार गर्न सकिने नवप्रवर्तनलाई टेवा दिने एउटा एकीकृत डिजिटल मञ्चभित्र हस्तकलाको अभिलेखीकरण, सुधारिएका औजार र प्रक्रिया, डिजिटल भण्डार, एआई-सक्षम सिकाइ, डिजाइन सहयोग, संस्थागत ज्ञान र बजारसँगको सम्पर्कको विकास र एकीकरण गर्नु।",
    or: "କାରୁଶିଳ୍ପର ଲିପିବଦ୍ଧକରଣ, ଉନ୍ନତ ଉପକରଣ ଓ ପ୍ରକ୍ରିୟା, ଡିଜିଟାଲ ଭଣ୍ଡାର, ଏଆଇ-ସକ୍ଷମ ଶିକ୍ଷଣ, ଡିଜାଇନ୍ ସହାୟତା, ଅନୁଷ୍ଠାନିକ ଜ୍ଞାନ ଏବଂ ବଜାର ସହିତ ସଂଯୋଗକୁ ଏକ ଏଭଳି ଏକୀକୃତ ଡିଜିଟାଲ ମଞ୍ଚରେ ବିକଶିତ ଏବଂ ସମନ୍ୱିତ କରିବା, ଯାହା କାରିଗରମାନଙ୍କୁ ସଶକ୍ତ କରିବ, କାରୁଶିଳ୍ପ ପରମ୍ପରାଗୁଡ଼ିକୁ ବଞ୍ଚାଇ ରଖିବ ଏବଂ ଭାରତର ସମଗ୍ର ହସ୍ତଶିଳ୍ପ କ୍ଷେତ୍ରରେ ଦାୟିତ୍ୱଶୀଳ ଓ ବିସ୍ତାରଯୋଗ୍ୟ ନବସୃଜନକୁ ସହାୟତା କରିବ।",
    pa: "ਦਸਤਕਾਰੀ ਦੇ ਦਸਤਾਵੇਜ਼ੀਕਰਨ, ਬਿਹਤਰ ਸੰਦਾਂ ਅਤੇ ਪ੍ਰਕਿਰਿਆਵਾਂ, ਡਿਜੀਟਲ ਭੰਡਾਰਾਂ, ਏਆਈ-ਆਧਾਰਿਤ ਸਿੱਖਿਆ, ਡਿਜ਼ਾਈਨ ਸਹਾਇਤਾ, ਸੰਸਥਾਗਤ ਗਿਆਨ ਅਤੇ ਬਾਜ਼ਾਰ ਨਾਲ ਸੰਪਰਕਾਂ ਨੂੰ ਵਿਕਸਿਤ ਕਰਨਾ ਅਤੇ ਇੱਕ ਅਜਿਹੇ ਏਕੀਕ੍ਰਿਤ ਡਿਜੀਟਲ ਪਲੇਟਫ਼ਾਰਮ ਵਿੱਚ ਜੋੜਨਾ, ਜੋ ਕਾਰੀਗਰਾਂ ਨੂੰ ਮਜ਼ਬੂਤ ਕਰੇ, ਦਸਤਕਾਰੀ ਪਰੰਪਰਾਵਾਂ ਨੂੰ ਬਰਕਰਾਰ ਰੱਖੇ ਅਤੇ ਭਾਰਤ ਦੇ ਸਮੁੱਚੇ ਦਸਤਕਾਰੀ ਖੇਤਰ ਵਿੱਚ ਜ਼ਿੰਮੇਵਾਰ ਅਤੇ ਵੱਡੇ ਪੱਧਰ ’ਤੇ ਲਾਗੂ ਕੀਤੀ ਜਾ ਸਕਣ ਵਾਲੀ ਨਵੀਨਤਾ ਨੂੰ ਸਹਾਰਾ ਦੇਵੇ।",
    sa: "एकस्मिन् एकीकृते डिजिटल्-मञ्चे हस्तकला-प्रलेखनस्य, उन्नतानाम् उपकरणानां प्रक्रियाणां च, डिजिटल्-भण्डाराणाम्, एआई-सक्षम-अध्ययनस्य, डिजाइन-साहाय्यस्य, संस्थागत-ज्ञानस्य, विपणि-सम्बन्धानां च विकासः समन्वयः च — यः मञ्चः शिल्पिनः सुदृढान् करोति, हस्तकला-परम्पराः पोषयति, भारतस्य सम्पूर्णे हस्तकला-क्षेत्रे दायित्वपूर्णं विस्तारक्षमं च नवाचारं समर्थयति च।",
    sat: "ᱠᱟᱹᱨᱤ ᱚᱞ ᱫᱚᱦᱚ, ᱥᱩᱫᱷᱟᱹᱨ ᱟᱠᱟᱱ ᱦᱟᱹᱛᱤᱭᱟᱹᱨ ᱟᱨ ᱵᱮᱱᱟᱣ ᱦᱚᱨᱟ, ᱰᱤᱡᱤᱴᱟᱞ ᱥᱟᱧᱪᱟᱣ, ᱮᱟᱭᱤ ᱛᱮ ᱪᱟᱞᱟᱜ ᱥᱮᱪᱮᱫ, ᱰᱤᱡᱟᱭᱤᱱ ᱨᱮ ᱜᱚᱲᱚ, ᱥᱚᱸᱥᱛᱷᱟ ᱨᱮᱭᱟᱜ ᱜᱮᱭᱟᱱ ᱟᱨ ᱵᱟᱡᱟᱨ ᱥᱟᱶ ᱡᱚᱲᱟᱣ ᱫᱚ ᱢᱤᱫ ᱡᱚᱲᱟᱣ ᱟᱠᱟᱱ ᱰᱤᱡᱤᱴᱟᱞ ᱯᱞᱮᱴᱯᱷᱚᱨᱢ ᱵᱷᱤᱛᱤᱨ ᱨᱮ ᱩᱛᱱᱟᱹᱣ ᱟᱨ ᱢᱤᱫ ᱴᱷᱟᱶ ᱨᱮ ᱟᱹᱜᱩ, ᱡᱟᱦᱟᱸ ᱫᱚ ᱠᱟᱹᱨᱤᱜᱚᱞᱠᱚ ᱫᱟᱲᱮᱭᱟᱱ ᱵᱮᱱᱟᱣ, ᱠᱟᱹᱨᱤ ᱯᱟᱨᱚᱢᱯᱚᱨᱟᱠᱚ ᱴᱤᱠᱟᱹᱣ ᱟᱨ ᱵᱷᱟᱨᱚᱛ ᱨᱮᱭᱟᱜ ᱛᱤ ᱠᱟᱹᱨᱤ ᱴᱚᱴᱷᱟ ᱥᱟᱱᱟᱢ ᱨᱮ ᱡᱤᱢᱟᱹ ᱥᱟᱶ ᱟᱨ ᱚᱥᱟᱨ ᱦᱩᱭ ᱫᱟᱲᱮᱭᱟᱜ ᱱᱟᱣᱟ ᱵᱮᱱᱟᱣ ᱨᱮ ᱜᱚᱲᱚ ᱞᱟᱹᱜᱤᱫ ᱠᱟᱹᱢᱤᱭᱟ᱾",
    sd: "دستڪاريءَ جي دستاويزسازي، بهتر اوزارن ۽ عملن، ڊجيٽل ڀنڊارن، اي آءِ تي ٻڌل سکيا، ڊيزائن ۾ مدد، ادارن جي علم ۽ بازار سان لاڳاپن کي هڪ اهڙي متحد ڊجيٽل پليٽ فارم ۾ ترقي ڏيڻ ۽ پاڻ ۾ ڳنڍڻ، جيڪو ڪاريگرن کي مضبوط ڪري، دستڪاريءَ جي روايتن کي پائيدار بڻائي ۽ ڀارت جي سڄي دستڪاريءَ جي شعبي ۾ ذميوار ۽ وڌائڻ جوڳي جدت کي هٿي ڏئي.",
    ta: "கைவினைஞர்களை வலுப்படுத்தி, கைவினை மரபுகளை நிலைத்திருக்கச் செய்து, இந்தியக் கைவினைப் பொருட்கள் துறை முழுவதும் பொறுப்பான, விரிவாக்கக்கூடிய புத்தாக்கத்துக்கு ஆதரவளிக்கும் ஒருங்கிணைந்த டிஜிட்டல் தளத்தில், கைவினை ஆவணப்படுத்தல், மேம்படுத்தப்பட்ட கருவிகள் மற்றும் செயல்முறைகள், டிஜிட்டல் கருவூலங்கள், செயற்கை நுண்ணறிவு சார்ந்த கற்றல், வடிவமைப்பு ஆதரவு, நிறுவன அறிவு, சந்தை இணைப்புகள் ஆகியவற்றை உருவாக்கி ஒன்றிணைத்தல்.",
    te: "హస్తకళాకారులను బలోపేతం చేసే, హస్తకళా సంప్రదాయాలు కొనసాగేలా చేసే, భారతదేశ హస్తకళల రంగమంతటా బాధ్యతాయుతమైన, విస్తరించదగిన ఆవిష్కరణలకు తోడ్పడే ఏకీకృత డిజిటల్ వేదికలో హస్తకళల డాక్యుమెంటేషన్, మెరుగైన సాధనాలు మరియు ప్రక్రియలు, డిజిటల్ రిపోజిటరీలు, ఏఐ ఆధారంగా నేర్చుకోవడం, డిజైన్ తోడ్పాటు, సంస్థాగత జ్ఞానం, మార్కెట్ అనుసంధానాలను అభివృద్ధి చేసి సమగ్రపరచడం.",
    ur: "دستکاری کی دستاویز بندی، بہتر اوزار و طریقۂ کار، ڈیجیٹل مخازن، اے آئی پر مبنی تعلیم، ڈیزائن میں مدد، ادارہ جاتی علم اور بازار سے روابط کو ایک ایسے متحدہ ڈیجیٹل پلیٹ فارم میں تیار اور مربوط کرنا جو کاریگروں کو مضبوط بنائے، دستکاری کی روایات کو پائیدار بنائے اور ہندوستان کے پورے دستکاری کے شعبے میں ذمہ دارانہ اور توسیع پذیر اختراع کو فروغ دے۔"
  },
  "The Centre": {
    as: "কেন্দ্ৰ",
    brx: "मिरु",
    doi: "केंदर",
    gu: "કેન્દ્ર",
    kn: "ಕೇಂದ್ರ",
    kok: "केंद्र",
    ks: "مرکز",
    mai: "केंद्र",
    ml: "കേന്ദ്രം",
    mni: "ꯀꯦꯟꯗ꯭ꯔ",
    mr: "केंद्र",
    ne: "केन्द्र",
    or: "କେନ୍ଦ୍ର",
    pa: "ਕੇਂਦਰ",
    sa: "केन्द्रम्",
    sat: "ᱥᱮᱱᱴᱟᱨ",
    sd: "مرڪز",
    ta: "மையம்",
    te: "కేంద్రం",
    ur: "مرکز"
  },
  "Archive and news": {
    as: "সংগ্ৰহ আৰু বাতৰি",
    brx: "बुथुमनाय आरो खौरां",
    doi: "संग्रह ते खबरां",
    gu: "સંગ્રહ અને સમાચાર",
    kn: "ಸಂಗ್ರಹ ಮತ್ತು ಸುದ್ದಿ",
    kok: "संग्रह आनी खबरो",
    ks: "ذخیرٕ تہٕ خبرہٕ",
    mai: "संग्रह आ समाचार",
    ml: "ശേഖരവും വാർത്തകളും",
    mni: "ꯈꯣꯝꯖꯤꯟꯕ ꯑꯃꯁꯨꯡ ꯄꯥꯎꯁꯤꯡ",
    mr: "संग्रह आणि बातम्या",
    ne: "संग्रह र समाचार",
    or: "ସଂଗ୍ରହ ଏବଂ ସମାଚାର",
    pa: "ਪੁਰਾਲੇਖ ਅਤੇ ਖ਼ਬਰਾਂ",
    sa: "संग्रहः वार्ताः च",
    sat: "ᱥᱟᱧᱪᱟᱣ ᱟᱨ ᱠᱷᱚᱵᱚᱨ",
    sd: "ذخيرو ۽ خبرون",
    ta: "களஞ்சியம் மற்றும் செய்திகள்",
    te: "భాండాగారం మరియు వార్తలు",
    ur: "ذخیرہ اور خبریں"
  },
  "Privacy": {
    as: "গোপনীয়তা",
    brx: "प्राइभेसि",
    doi: "निजता",
    gu: "ગોપનીયતા",
    kn: "ಗೌಪ್ಯತೆ",
    kok: "गुप्तताय",
    ks: "پرائیویسی",
    mai: "गोपनीयता",
    ml: "സ്വകാര്യത",
    mni: "ꯑꯔꯣꯟꯕ",
    mr: "गोपनीयता",
    ne: "गोपनीयता",
    or: "ଗୋପନୀୟତା",
    pa: "ਗੋਪਨੀਯਤਾ",
    sa: "गोपनीयता",
    sat: "ᱩᱠᱩ ᱮᱠᱛᱤᱭᱟᱨ",
    sd: "نويڪلائي",
    ta: "தனியுரிமை",
    te: "గోప్యత",
    ur: "پرائیویسی"
  },
  "What the Centre's website collects, why, who handles it, how long it is kept and what you can ask.": {
    as: "কেন্দ্ৰৰ ৱেবছাইটে কি সংগ্ৰহ কৰে, কিয়, কোনে তাক পৰিচালনা কৰে, কিমান সময়লৈ ৰখা হয় আৰু আপুনি কি অনুৰোধ কৰিব পাৰে।",
    brx: "मिरुनि वेबसाइटआ मा बुथुमो, मानो बुथुमो, बेखौ सोर सामलायो, बेखौ बेसेबां समनि थाखाय लाखिजायो आरो नोंथांआ मा सोंनो हायो।",
    doi: "केंदर दी वैबसाइट केह् कठेरदी ऐ, की, कुन इसदा प्रबंध करदा ऐ, एह् किन्ना चिर रक्खेआ जंदा ऐ ते तुस केह् मंगी सकदे ओ।",
    gu: "કેન્દ્રની સાઇટ શું એકત્ર કરે છે, શા માટે, તેને કોણ સંભાળે છે, તે કેટલો સમય રાખવામાં આવે છે અને તમે શું માગી શકો છો.",
    kn: "ಕೇಂದ್ರದ ಜಾಲತಾಣ ಏನನ್ನು ಸಂಗ್ರಹಿಸುತ್ತದೆ, ಏಕೆ, ಅದನ್ನು ಯಾರು ನಿರ್ವಹಿಸುತ್ತಾರೆ, ಅದನ್ನು ಎಷ್ಟು ಕಾಲ ಇರಿಸಿಕೊಳ್ಳಲಾಗುತ್ತದೆ ಮತ್ತು ನೀವು ಏನನ್ನು ಕೋರಬಹುದು.",
    kok: "केंद्राचें संकेतथळ कितें जमा करता, कित्याक, तें कोण सांबाळटा, तें कितलो वेळ दवरतात आनी तुमी कसली विनंती करूंक शकतात.",
    ks: "مرکزُک ویب سایٹ کیاہ چھُ جمع کران، کیازِ، یہِ کُس چھُ سنبھالان، یہِ کوتاہ کال چھُ تھاونہٕ یِوان تہٕ تُہؠ کیاہ درخواست ہیٚکِو کٔرِتھ۔",
    mai: "केंद्रक वेबसाइट की संकलित करैत अछि, किएक, ओकरा के सम्हारैत अछि, ओ कतेक समय धरि राखल जाइत अछि आ अहाँ की अनुरोध कऽ सकैत छी।",
    ml: "കേന്ദ്രത്തിന്റെ വെബ്സൈറ്റ് എന്തെല്ലാം ശേഖരിക്കുന്നു, എന്തിന്, ആര് അത് കൈകാര്യം ചെയ്യുന്നു, എത്ര കാലം അത് സൂക്ഷിക്കുന്നു, നിങ്ങൾക്ക് എന്തെല്ലാം ആവശ്യപ്പെടാം.",
    mni: "ꯀꯦꯟꯗ꯭ꯔꯒꯤ ꯋꯦꯕꯁꯥꯏꯠꯅ ꯀꯔꯤ ꯈꯣꯝꯖꯤꯟꯕꯒꯦ, ꯀꯔꯤꯒꯤ ꯈꯣꯝꯖꯤꯟꯕꯒꯦ, ꯀꯅꯥꯅ ꯌꯦꯡꯁꯤꯟꯕꯒꯦ, ꯀꯌꯥ ꯃꯇꯝ ꯐꯥꯎꯕ ꯊꯝꯕꯒꯦ ꯑꯃꯁꯨꯡ ꯑꯗꯣꯝꯅ ꯀꯔꯤ ꯍꯥꯏꯖꯕ ꯌꯥꯕꯒꯦ꯫",
    mr: "केंद्राचे संकेतस्थळ काय गोळा करते, का, ते कोण हाताळते, ते किती काळ ठेवले जाते आणि आपण कोणती विनंती करू शकता.",
    ne: "केन्द्रको वेबसाइटले के संकलन गर्छ, किन, त्यसलाई कसले सम्हाल्छ, त्यो कति समय राखिन्छ र तपाईं के अनुरोध गर्न सक्नुहुन्छ।",
    or: "କେନ୍ଦ୍ରର ୱେବସାଇଟ କ’ଣ ସଂଗ୍ରହ କରେ, କାହିଁକି, କିଏ ତାହା ପରିଚାଳନା କରେ, ତାହା କେତେ ସମୟ ପର୍ଯ୍ୟନ୍ତ ରଖାଯାଏ ଏବଂ ଆପଣ କ’ଣ ଅନୁରୋଧ କରିପାରିବେ।",
    pa: "ਕੇਂਦਰ ਦੀ ਵੈੱਬਸਾਈਟ ਕੀ ਇਕੱਠਾ ਕਰਦੀ ਹੈ, ਕਿਉਂ, ਇਸ ਨੂੰ ਕੌਣ ਸੰਭਾਲਦਾ ਹੈ, ਇਹ ਕਿੰਨੀ ਦੇਰ ਰੱਖਿਆ ਜਾਂਦਾ ਹੈ ਅਤੇ ਤੁਸੀਂ ਕੀ ਬੇਨਤੀ ਕਰ ਸਕਦੇ ਹੋ।",
    sa: "केन्द्रस्य जालस्थानं किं सङ्गृह्णाति, किमर्थं, कः तत् व्यवहरति, तत् कियत्कालं रक्ष्यते, भवान् किं याचितुं शक्नोति च।",
    sat: "ᱥᱮᱱᱴᱟᱨ ᱨᱮᱭᱟᱜ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱪᱮᱫ ᱡᱟᱣᱨᱟᱭᱟ, ᱪᱮᱫᱟᱜ, ᱚᱱᱟ ᱚᱠᱚᱭ ᱥᱟᱢᱵᱽᱲᱟᱣᱟ, ᱚᱠᱟ ᱚᱠᱛᱮ ᱦᱟᱹᱵᱤᱡ ᱫᱚᱦᱚᱜᱼᱟ ᱟᱨ ᱟᱢ ᱪᱮᱫ ᱠᱩᱞᱤ ᱫᱟᱲᱮᱭᱟᱜᱼᱟᱢ᱾",
    sd: "مرڪز جي ويب سائيٽ ڇا گڏ ڪري ٿي، ڇو، ان کي ڪير سنڀالي ٿو، اهو ڪيترو عرصو رکيو وڃي ٿو ۽ توهان ڪهڙيون گذارشون ڪري سگھو ٿا.",
    ta: "மையத்தின் இணையதளம் எதை, ஏன் சேகரிக்கிறது, அதை யார் கையாள்கிறார்கள், அது எவ்வளவு காலம் வைத்திருக்கப்படுகிறது, நீங்கள் எதைக் கோரலாம்.",
    te: "కేంద్రం వెబ్‌సైట్ ఏమి సేకరిస్తుంది, ఎందుకు, దానిని ఎవరు నిర్వహిస్తారు, ఎంత కాలం ఉంచుతారు, మీరు ఏమి అభ్యర్థించవచ్చు.",
    ur: "مرکز کی ویب سائٹ کیا جمع کرتی ہے، کیوں، اسے کون سنبھالتا ہے، اسے کتنی دیر رکھا جاتا ہے اور آپ کیا درخواست کر سکتے ہیں۔"
  },
  "What this site keeps, and why": {
    as: "এই ৱেবছাইটে কি ৰাখে, আৰু কিয়",
    brx: "बे वेबसाइटआ मा लाखियो, आरो मानो",
    doi: "एह् साइट केह् रखदी ऐ, ते की",
    gu: "આ સાઇટ શું રાખે છે, અને શા માટે",
    kn: "ಈ ಜಾಲತಾಣ ಏನನ್ನು ಇರಿಸಿಕೊಳ್ಳುತ್ತದೆ, ಮತ್ತು ಏಕೆ",
    kok: "हें संकेतथळ कितें दवरता, आनी कित्याक",
    ks: "یہِ سایٹ کیاہ چھُ تھاوان، تہٕ کیازِ",
    mai: "ई साइट की रखैत अछि, आ किएक",
    ml: "ഈ വെബ്സൈറ്റ് എന്തെല്ലാം സൂക്ഷിക്കുന്നു, എന്തിന്",
    mni: "ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯅ ꯀꯔꯤ ꯊꯝꯕꯒꯦ, ꯑꯃꯁꯨꯡ ꯀꯔꯤꯒꯤꯅꯣ",
    mr: "हे संकेतस्थळ काय ठेवते, आणि का",
    ne: "यो वेबसाइटले के राख्छ, र किन",
    or: "ଏହି ୱେବସାଇଟ କ’ଣ ରଖେ, ଏବଂ କାହିଁକି",
    pa: "ਇਹ ਸਾਈਟ ਕੀ ਰੱਖਦੀ ਹੈ, ਅਤੇ ਕਿਉਂ",
    sa: "इदं जालस्थानं किं रक्षति, किमर्थं च",
    sat: "ᱱᱚᱣᱟ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱪᱮᱫ ᱫᱚᱦᱚᱭᱟ, ᱟᱨ ᱪᱮᱫᱟᱜ",
    sd: "هيءَ سائيٽ ڇا رکي ٿي، ۽ ڇو",
    ta: "இந்தத் தளம் எதை வைத்திருக்கிறது, ஏன்",
    te: "ఈ వెబ్‌సైట్ ఏమి ఉంచుకుంటుంది, ఎందుకు",
    ur: "یہ سائٹ کیا رکھتی ہے، اور کیوں"
  },
  "This notice covers aicraft.iitkgp.ac.in, the website of the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform at IIT Kharagpur. It sets out what the site collects, why, who handles it, how long it is kept and what you can ask.": {
    as: "এই জাননী aicraft.iitkgp.ac.in-ৰ ক্ষেত্ৰত প্ৰযোজ্য, যিটো আই আই টি খড়গপুৰৰ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-ৰ ৱেবছাইট। ইয়াত ৱেবছাইটটোৱে কি সংগ্ৰহ কৰে, কিয়, কোনে তাক পৰিচালনা কৰে, কিমান সময়লৈ ৰখা হয় আৰু আপুনি কি অনুৰোধ কৰিব পাৰে, সেই কথা উল্লেখ কৰা হৈছে।",
    brx: "बे मिथिहोनाया आइआइटि खरगपुरआव थानाय Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform नि वेबसाइट aicraft.iitkgp.ac.in आव खामानि मावो। वेबसाइटआ मा बुथुमो, मानो बुथुमो, बेखौ सोर सामलायो, बेखौ बेसेबां समनि थाखाय लाखिजायो आरो नोंथांआ मा सोंनो हायो, बेखौ बेयो फोरमायो।",
    doi: "एह् सूचना aicraft.iitkgp.ac.in पर लागू होंदी ऐ, जेह्ड़ी आईआईटी खड़गपुर दे Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform दी वैबसाइट ऐ। एह् दसदी ऐ जे साइट केह् कठेरदी ऐ, की, कुन इसदा प्रबंध करदा ऐ, एह् किन्ना चिर रक्खेआ जंदा ऐ ते तुस केह् मंगी सकदे ओ।",
    gu: "આ સૂચના aicraft.iitkgp.ac.in ને આવરી લે છે, જે આઈઆઈટી ખડગપુર ખાતેના Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ની સાઇટ છે. તે જણાવે છે કે સાઇટ શું એકત્ર કરે છે, શા માટે, તેને કોણ સંભાળે છે, તે કેટલો સમય રાખવામાં આવે છે અને તમે શું માગી શકો છો.",
    kn: "ಈ ಹೇಳಿಕೆಯು aicraft.iitkgp.ac.in ಜಾಲತಾಣಕ್ಕೆ ಅನ್ವಯಿಸುತ್ತದೆ; ಇದು ಐಐಟಿ ಖರಗ್ಪುರದಲ್ಲಿರುವ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ಕೇಂದ್ರದ ಜಾಲತಾಣ. ಜಾಲತಾಣ ಏನನ್ನು ಸಂಗ್ರಹಿಸುತ್ತದೆ, ಏಕೆ, ಅದನ್ನು ಯಾರು ನಿರ್ವಹಿಸುತ್ತಾರೆ, ಅದನ್ನು ಎಷ್ಟು ಕಾಲ ಇರಿಸಿಕೊಳ್ಳಲಾಗುತ್ತದೆ ಮತ್ತು ನೀವು ಏನನ್ನು ಕೋರಬಹುದು ಎಂಬುದನ್ನು ಇದು ವಿವರಿಸುತ್ತದೆ.",
    kok: "ही सुचोवणी aicraft.iitkgp.ac.in ह्या संकेतथळाक लागू जाता; हें आयआयटी खरगपूरांतल्या Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform चें संकेतथळ. संकेतथळ कितें जमा करता, कित्याक, तें कोण सांबाळटा, तें कितलो वेळ दवरतात आनी तुमी कसली विनंती करूंक शकतात, हें ह्या सुचोवणेंत सांगलां.",
    ks: "یہِ اطلاع چھےٚ aicraft.iitkgp.ac.in پؠٹھ لاگوٗ، یُس آئی آئی ٹی کھڑگپورس منٛز قٲیِم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ہُنٛد ویب سایٹ چھُ۔ یہِ چھےٚ واضح کران زِ سایٹ کیاہ چھُ جمع کران، کیازِ، یہِ کُس چھُ سنبھالان، یہِ کوتاہ کال چھُ تھاونہٕ یِوان تہٕ تُہؠ کیاہ درخواست ہیٚکِو کٔرِتھ۔",
    mai: "ई सूचना aicraft.iitkgp.ac.in पर लागू होइत अछि, जे आईआईटी खड़गपुर स्थित Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform क वेबसाइट अछि। एहिमे बताओल गेल अछि जे साइट की संकलित करैत अछि, किएक, ओकरा के सम्हारैत अछि, ओ कतेक समय धरि राखल जाइत अछि आ अहाँ की अनुरोध कऽ सकैत छी।",
    ml: "ഈ പ്രസ്താവന aicraft.iitkgp.ac.in എന്ന വെബ്സൈറ്റിന് ബാധകമാണ്; ഐഐടി ഖരഗ്പുരിലെ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform കേന്ദ്രത്തിന്റെ വെബ്സൈറ്റാണ് ഇത്. വെബ്സൈറ്റ് എന്തെല്ലാം ശേഖരിക്കുന്നു, എന്തിന്, ആര് അത് കൈകാര്യം ചെയ്യുന്നു, എത്ര കാലം അത് സൂക്ഷിക്കുന്നു, നിങ്ങൾക്ക് എന്തെല്ലാം ആവശ്യപ്പെടാം എന്നിവ ഈ പ്രസ്താവന വ്യക്തമാക്കുന്നു.",
    mni: "ꯈꯪꯍꯟꯕ ꯑꯁꯤ ꯑꯥꯏ.ꯑꯥꯏ.ꯇꯤ. ꯈꯔꯒꯄꯨꯔꯗ ꯂꯩꯕ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-ꯒꯤ ꯋꯦꯕꯁꯥꯏꯠ aicraft.iitkgp.ac.in-ꯒꯤꯗꯃꯛꯅꯤ꯫ ꯃꯁꯤꯅ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯅ ꯀꯔꯤ ꯈꯣꯝꯖꯤꯟꯕꯒꯦ, ꯀꯔꯤꯒꯤ ꯈꯣꯝꯖꯤꯟꯕꯒꯦ, ꯀꯅꯥꯅ ꯌꯦꯡꯁꯤꯟꯕꯒꯦ, ꯀꯌꯥ ꯃꯇꯝ ꯐꯥꯎꯕ ꯊꯝꯕꯒꯦ ꯑꯃꯁꯨꯡ ꯑꯗꯣꯝꯅ ꯀꯔꯤ ꯍꯥꯏꯖꯕ ꯌꯥꯕꯒꯦ ꯍꯥꯏꯕꯗꯨ ꯇꯥꯛꯂꯤ꯫",
    mr: "ही सूचना aicraft.iitkgp.ac.in या संकेतस्थळाला लागू होते; हे आयआयटी खरगपूर येथील Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform चे संकेतस्थळ आहे. संकेतस्थळ काय गोळा करते, का, ते कोण हाताळते, ते किती काळ ठेवले जाते आणि आपण कोणती विनंती करू शकता, हे या सूचनेत सांगितले आहे.",
    ne: "यो सूचना aicraft.iitkgp.ac.in मा लागू हुन्छ, जुन आईआईटी खड्गपुरस्थित Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform को वेबसाइट हो। वेबसाइटले के संकलन गर्छ, किन, त्यसलाई कसले सम्हाल्छ, त्यो कति समय राखिन्छ र तपाईं के अनुरोध गर्न सक्नुहुन्छ भन्ने कुरा यसमा बताइएको छ।",
    or: "ଏହି ବିଜ୍ଞପ୍ତି aicraft.iitkgp.ac.in ପାଇଁ ଲାଗୁ, ଯାହା ଆଇଆଇଟି ଖଡ଼ଗପୁରରେ ଥିବା Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-ର ୱେବସାଇଟ। ୱେବସାଇଟଟି କ’ଣ ସଂଗ୍ରହ କରେ, କାହିଁକି, କିଏ ତାହା ପରିଚାଳନା କରେ, ତାହା କେତେ ସମୟ ପର୍ଯ୍ୟନ୍ତ ରଖାଯାଏ ଏବଂ ଆପଣ କ’ଣ ଅନୁରୋଧ କରିପାରିବେ, ଏଥିରେ ସେସବୁ ବର୍ଣ୍ଣନା କରାଯାଇଛି।",
    pa: "ਇਸ ਸੂਚਨਾ ਦੇ ਘੇਰੇ ਵਿੱਚ aicraft.iitkgp.ac.in ਆਉਂਦੀ ਹੈ, ਜੋ ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਵਿਖੇ ਸਥਿਤ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ਦੀ ਵੈੱਬਸਾਈਟ ਹੈ। ਇਹ ਦੱਸਦੀ ਹੈ ਕਿ ਸਾਈਟ ਕੀ ਇਕੱਠਾ ਕਰਦੀ ਹੈ, ਕਿਉਂ, ਇਸ ਨੂੰ ਕੌਣ ਸੰਭਾਲਦਾ ਹੈ, ਇਹ ਕਿੰਨੀ ਦੇਰ ਰੱਖਿਆ ਜਾਂਦਾ ਹੈ ਅਤੇ ਤੁਸੀਂ ਕੀ ਬੇਨਤੀ ਕਰ ਸਕਦੇ ਹੋ।",
    sa: "इयं सूचना aicraft.iitkgp.ac.in इत्यस्मिन् प्रवर्तते, यत् आईआईटी खड्गपुर इत्यत्र स्थितस्य Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform इति केन्द्रस्य जालस्थानम्। जालस्थानं किं सङ्गृह्णाति, किमर्थं, कः तत् व्यवहरति, तत् कियत्कालं रक्ष्यते, भवान् किं याचितुं शक्नोति च इति अस्यां निरूप्यते।",
    sat: "ᱱᱚᱣᱟ ᱥᱩᱪᱱᱟ ᱫᱚ aicraft.iitkgp.ac.in ᱨᱮ ᱞᱟᱹᱜᱩᱜᱼᱟ, ᱡᱟᱦᱟᱸ ᱫᱚ ᱟᱭᱤᱟᱭᱤᱴᱤ ᱠᱷᱚᱲᱚᱜᱽᱯᱩᱨ ᱨᱮ ᱢᱮᱱᱟᱜ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ᱨᱮᱭᱟᱜ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱠᱟᱱᱟ᱾ ᱱᱚᱣᱟ ᱨᱮ ᱞᱟᱹᱭ ᱟᱠᱟᱱᱟ ᱡᱮ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱪᱮᱫ ᱡᱟᱣᱨᱟᱭᱟ, ᱪᱮᱫᱟᱜ, ᱚᱱᱟ ᱚᱠᱚᱭ ᱥᱟᱢᱵᱽᱲᱟᱣᱟ, ᱚᱠᱟ ᱚᱠᱛᱮ ᱦᱟᱹᱵᱤᱡ ᱫᱚᱦᱚᱜᱼᱟ ᱟᱨ ᱟᱢ ᱪᱮᱫ ᱠᱩᱞᱤ ᱫᱟᱲᱮᱭᱟᱜᱼᱟᱢ᱾",
    sd: "هيءَ اطلاع aicraft.iitkgp.ac.in جو احاطو ڪري ٿي، جيڪا آءِ آءِ ٽي کڙگپور ۾ قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform جي ويب سائيٽ آهي. ان ۾ ٻڌايل آهي ته سائيٽ ڇا گڏ ڪري ٿي، ڇو، ان کي ڪير سنڀالي ٿو، اهو ڪيترو عرصو رکيو وڃي ٿو ۽ توهان ڪهڙيون گذارشون ڪري سگھو ٿا.",
    ta: "இந்த அறிவிப்பு, கரக்பூர் ஐஐடியில் உள்ள Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform மையத்தின் இணையதளமான aicraft.iitkgp.ac.in தளத்துக்குப் பொருந்தும். தளம் எதை, ஏன் சேகரிக்கிறது, அதை யார் கையாள்கிறார்கள், அது எவ்வளவு காலம் வைத்திருக்கப்படுகிறது, நீங்கள் எதைக் கோரலாம் என்பதை இது விளக்குகிறது.",
    te: "ఈ నోటీసు aicraft.iitkgp.ac.in వెబ్‌సైట్‌కు వర్తిస్తుంది; ఇది ఐఐటీ ఖరగ్‌పూర్‌లోని Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform కేంద్రం వెబ్‌సైట్. వెబ్‌సైట్ ఏమి సేకరిస్తుంది, ఎందుకు, దానిని ఎవరు నిర్వహిస్తారు, ఎంత కాలం ఉంచుతారు, మీరు ఏమి అభ్యర్థించవచ్చు అనే విషయాలను ఇది వివరిస్తుంది.",
    ur: "یہ اطلاع aicraft.iitkgp.ac.in کا احاطہ کرتی ہے، جو آئی آئی ٹی کھڑگپور میں قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform کی ویب سائٹ ہے۔ اس میں بتایا گیا ہے کہ سائٹ کیا جمع کرتی ہے، کیوں، اسے کون سنبھالتا ہے، اسے کتنی دیر رکھا جاتا ہے اور آپ کیا درخواست کر سکتے ہیں۔"
  },
  "In short": {
    as: "চমুকৈ",
    brx: "सुंद’यै",
    doi: "संखेप च",
    gu: "ટૂંકમાં",
    kn: "ಸಂಕ್ಷಿಪ್ತವಾಗಿ",
    kok: "थोडक्यांत",
    ks: "مختصر پٲٹھؠ",
    mai: "संक्षेपमे",
    ml: "ചുരുക്കത്തിൽ",
    mni: "ꯁꯝꯂꯞꯅ",
    mr: "थोडक्यात",
    ne: "संक्षेपमा",
    or: "ସଂକ୍ଷେପରେ",
    pa: "ਸੰਖੇਪ ਵਿੱਚ",
    sa: "सङ्क्षेपेण",
    sat: "ᱠᱷᱟᱴᱚ ᱛᱮ",
    sd: "مختصر طور",
    ta: "சுருக்கமாக",
    te: "సంక్షిప్తంగా",
    ur: "مختصراً"
  },
  "Reading the site needs no account, and what you read is not tied to you.": {
    as: "ৱেবছাইটটো পঢ়িবলৈ কোনো একাউণ্টৰ প্ৰয়োজন নাই, আৰু আপুনি যি পঢ়ে, সেয়া আপোনাৰ সৈতে সংযুক্ত কৰা নহয়।",
    brx: "वेबसाइटखौ फरायनो जेबो एकाउन्ट गोनां नङा, आरो नोंथांआ मा फरायो, बेखौ नोंथांजों सोमोन्दो खालामजाया।",
    doi: "साइट पढ़ने लेई कुसै खाते दी लोड़ नेईं, ते तुस जे किश पढ़दे ओ, ओह् तुंदे कन्नै नेईं जोड़ेआ जंदा।",
    gu: "સાઇટ વાંચવા માટે કોઈ ખાતાની જરૂર નથી, અને તમે જે વાંચો છો તે તમારી સાથે જોડવામાં આવતું નથી.",
    kn: "ಜಾಲತಾಣವನ್ನು ಓದಲು ಯಾವುದೇ ಖಾತೆ ಬೇಕಿಲ್ಲ, ಮತ್ತು ನೀವು ಏನನ್ನು ಓದುತ್ತೀರಿ ಎಂಬುದನ್ನು ನಿಮ್ಮೊಂದಿಗೆ ಜೋಡಿಸಲಾಗುವುದಿಲ್ಲ.",
    kok: "संकेतथळ वाचपाक खातें जायना, आनी तुमी जें वाचतात तें तुमचे कडेन जोडनात.",
    ks: "سایٹ پرنہٕ خٲطرٕ چھُنہٕ کانٛہہ اکاؤنٹ درکار، تہٕ تُہؠ یُس کینٛہہ پران چھِو، سُہ چھُنہٕ تۄہہ سٟتؠ جوڑنہٕ یِوان۔",
    mai: "साइट पढ़बाक लेल कोनो खाताक आवश्यकता नहि अछि, आ अहाँ जे पढ़ैत छी से अहाँसँ नहि जोड़ल जाइत अछि।",
    ml: "വെബ്സൈറ്റ് വായിക്കാൻ ഒരു അക്കൗണ്ടും ആവശ്യമില്ല; നിങ്ങൾ വായിക്കുന്നത് നിങ്ങളുമായി ബന്ധിപ്പിക്കുന്നുമില്ല.",
    mni: "ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤ ꯄꯥꯅꯕ ꯑꯦꯀꯥꯎꯟꯠ ꯑꯃꯠꯇ ꯃꯊꯧ ꯇꯥꯗꯦ, ꯑꯃꯁꯨꯡ ꯑꯗꯣꯝꯅ ꯄꯥꯔꯤꯕ ꯑꯗꯨ ꯑꯗꯣꯝꯒ ꯃꯔꯤ ꯁꯝꯅꯍꯟꯗꯦ꯫",
    mr: "संकेतस्थळ वाचण्यासाठी कोणत्याही खात्याची गरज नाही, आणि आपण जे वाचता ते आपल्याशी जोडले जात नाही.",
    ne: "वेबसाइट पढ्न कुनै खाता चाहिँदैन, र तपाईंले पढ्ने कुरा तपाईंसँग जोडिँदैन।",
    or: "ୱେବସାଇଟ ପଢ଼ିବା ପାଇଁ କୌଣସି ଆକାଉଣ୍ଟ ଦରକାର ନାହିଁ, ଏବଂ ଆପଣ ଯାହା ପଢ଼ନ୍ତି, ତାହା ଆପଣଙ୍କ ସହିତ ଯୋଡ଼ାଯାଏ ନାହିଁ।",
    pa: "ਸਾਈਟ ਪੜ੍ਹਨ ਲਈ ਕਿਸੇ ਖਾਤੇ ਦੀ ਲੋੜ ਨਹੀਂ, ਅਤੇ ਤੁਸੀਂ ਜੋ ਪੜ੍ਹਦੇ ਹੋ, ਉਹ ਤੁਹਾਡੇ ਨਾਲ ਜੋੜਿਆ ਨਹੀਂ ਜਾਂਦਾ।",
    sa: "जालस्थानस्य पठनाय काऽपि लेखा न आवश्यकी, भवान् यत् पठति तत् च भवता सह न सम्बध्यते।",
    sat: "ᱣᱮᱵᱥᱟᱭᱤᱴ ᱯᱟᱲᱦᱟᱣ ᱞᱟᱹᱜᱤᱫ ᱮᱠᱟᱶᱴ ᱞᱟᱹᱠᱛᱤ ᱵᱟᱹᱱᱩᱜᱼᱟ, ᱟᱨ ᱟᱢ ᱡᱟᱦᱟᱸ ᱯᱟᱲᱦᱟᱣ ᱮᱫᱟᱢ, ᱚᱱᱟ ᱟᱢ ᱥᱟᱶ ᱵᱟᱝ ᱡᱚᱲᱟᱣᱚᱜᱼᱟ᱾",
    sd: "سائيٽ پڙهڻ لاءِ ڪنهن کاتي جي ضرورت ناهي، ۽ توهان جيڪو پڙهو ٿا، اهو توهان سان نٿو ڳنڍيو وڃي.",
    ta: "தளத்தைப் படிக்க எந்தக் கணக்கும் தேவையில்லை; நீங்கள் படிப்பவை உங்களுடன் தொடர்புபடுத்தப்படுவதில்லை.",
    te: "వెబ్‌సైట్‌ను చదవడానికి ఏ ఖాతా అవసరం లేదు; మీరు చదివేది మీతో అనుసంధానించబడదు.",
    ur: "سائٹ پڑھنے کے لیے کسی اکاؤنٹ کی ضرورت نہیں، اور آپ جو پڑھتے ہیں اسے آپ سے نہیں جوڑا جاتا۔"
  },
  "There is no advertising, no tracking across sites and no outside analytics service.": {
    as: "ইয়াত কোনো বিজ্ঞাপন নাই, এটা ৱেবছাইটৰ পৰা আন ৱেবছাইটলৈ কোনো ট্ৰেকিং নাই, আৰু বাহিৰৰ কোনো বিশ্লেষণ সেৱা নাই।",
    brx: "बेयाव जेबो फोसावदिंनाय गैया, मोनसे वेबसाइटनिफ्राय गुबुन वेबसाइटसिम जेबो नोजोर लाखिनाय गैया आरो बाहेरनि जेबो बिजिरनायनि सारभिस गैया।",
    doi: "इत्थै कोई विज्ञापन नेईं, बक्ख-बक्ख साइटें पर कोई ट्रैकिंग नेईं, ते बाह्र दी कोई विश्लेशण सेवा बी नेईं।",
    gu: "અહીં કોઈ જાહેરાત નથી, એક સાઇટથી બીજી સાઇટ સુધી કોઈ ટ્રેકિંગ નથી અને બહારની કોઈ વિશ્લેષણ સેવા નથી.",
    kn: "ಇಲ್ಲಿ ಯಾವುದೇ ಜಾಹೀರಾತು ಇಲ್ಲ, ಒಂದು ಜಾಲತಾಣದಿಂದ ಇನ್ನೊಂದು ಜಾಲತಾಣಕ್ಕೆ ಯಾವುದೇ ಟ್ರ್ಯಾಕಿಂಗ್ ಇಲ್ಲ, ಮತ್ತು ಹೊರಗಿನ ಯಾವುದೇ ವಿಶ್ಲೇಷಣಾ ಸೇವೆ ಇಲ್ಲ.",
    kok: "हांगा खंयचीच जायरात ना, एका संकेतथळावयल्यान दुसऱ्या संकेतथळा मेरेन खंयचेंच ट्रॅकिंग ना आनी खंयचीच भायली विश्लेशण सेवा ना.",
    ks: "یتھ سایٹس پؠٹھ چھُنہٕ کانٛہہ اشتہار، نہٕ اکہِ سایٹہٕ پؠٹھٕ بییہِ سایٹس تام ٹریکنگ، تہٕ نہٕ کانٛہہ بیرونی تجزیاتی خدمت۔",
    mai: "एतय कोनो विज्ञापन नहि अछि, एक साइटसँ दोसर साइट धरि कोनो ट्रैकिंग नहि अछि, आ कोनो बाहरी एनालिटिक्स सेवा नहि अछि।",
    ml: "പരസ്യങ്ങളില്ല, വെബ്സൈറ്റുകൾ കടന്നുള്ള ട്രാക്കിങ്ങില്ല, പുറമേയുള്ള വിശകലന സേവനവുമില്ല.",
    mni: "ꯑꯦꯗꯚꯔꯇꯥꯏꯖꯃꯦꯟꯠ ꯑꯃꯠꯇ ꯂꯩꯇꯦ, ꯋꯦꯕꯁꯥꯏꯠ ꯑꯃꯗꯒꯤ ꯑꯇꯣꯞꯄ ꯋꯦꯕꯁꯥꯏꯠꯇ ꯇ꯭ꯔꯦꯛ ꯇꯧꯕ ꯂꯩꯇꯦ, ꯑꯃꯁꯨꯡ ꯃꯄꯥꯟꯒꯤ ꯑꯦꯅꯥꯂꯤꯇꯤꯛꯁ ꯁꯔꯚꯤꯁ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    mr: "येथे कोणतीही जाहिरात नाही, एका संकेतस्थळावरून दुसऱ्या संकेतस्थळापर्यंत कोणतेही ट्रॅकिंग नाही आणि कोणतीही बाहेरची विश्लेषण सेवा नाही.",
    ne: "यहाँ कुनै विज्ञापन छैन, एउटा वेबसाइटबाट अर्को वेबसाइटसम्म कुनै ट्र्याकिङ छैन, र कुनै बाहिरी एनालिटिक्स सेवा छैन।",
    or: "ଏଥିରେ କୌଣସି ବିଜ୍ଞାପନ ନାହିଁ, ଗୋଟିଏ ୱେବସାଇଟରୁ ଅନ୍ୟ ୱେବସାଇଟକୁ କୌଣସି ଟ୍ରାକିଂ ନାହିଁ ଏବଂ କୌଣସି ବାହ୍ୟ ବିଶ୍ଳେଷଣ ସେବା ନାହିଁ।",
    pa: "ਇੱਥੇ ਕੋਈ ਇਸ਼ਤਿਹਾਰਬਾਜ਼ੀ ਨਹੀਂ, ਇੱਕ ਸਾਈਟ ਤੋਂ ਦੂਜੀ ਸਾਈਟ ਤੱਕ ਕੋਈ ਟਰੈਕਿੰਗ ਨਹੀਂ ਅਤੇ ਕੋਈ ਬਾਹਰੀ ਵਿਸ਼ਲੇਸ਼ਣ ਸੇਵਾ ਨਹੀਂ।",
    sa: "अत्र विज्ञापनानि न सन्ति, जालस्थानान्तरेषु अनुसरणं नास्ति, बाह्या विश्लेषण-सेवा अपि नास्ति।",
    sat: "ᱱᱚᱸᱰᱮ ᱮᱰᱵᱷᱟᱨᱴᱟᱭᱤᱡᱽᱢᱮᱱᱴ ᱵᱟᱹᱱᱩᱜᱼᱟ, ᱢᱤᱫ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱠᱷᱚᱱ ᱮᱴᱟᱜ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱦᱟᱹᱵᱤᱡ ᱴᱨᱮᱠᱤᱝ ᱵᱟᱹᱱᱩᱜᱼᱟ ᱟᱨ ᱵᱟᱦᱨᱮ ᱨᱮᱭᱟᱜ ᱡᱟᱦᱟᱸ ᱮᱱᱟᱞᱤᱴᱤᱠᱥ ᱥᱮᱵᱟ ᱦᱚᱸ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    sd: "هتي نه ڪو اشتهار آهي، نه مختلف سائيٽن جي وچ ۾ ٽريڪنگ، ۽ نه ٻاهران ڪا تجزياتي خدمت.",
    ta: "இங்கே எந்த விளம்பரமும் இல்லை, தளங்களுக்கு இடையே எந்தப் பின்தொடர்தலும் இல்லை, எந்த வெளிப் பகுப்பாய்வுச் சேவையும் இல்லை.",
    te: "ఇక్కడ ఏ వాణిజ్య ప్రకటనలూ లేవు, వెబ్‌సైట్‌ల మధ్య ట్రాకింగ్ ఏదీ లేదు, బయటి విశ్లేషణ సేవ ఏదీ లేదు.",
    ur: "یہاں نہ کوئی اشتہار ہے، نہ مختلف سائٹوں کے درمیان ٹریکنگ، اور نہ کوئی بیرونی تجزیاتی خدمت۔"
  },
  "The site keeps what you give it — an email address for the newsletter, a message, an event registration — and, for security, a record of some of the requests made to it.": {
    as: "আপুনি ৱেবছাইটটোক যি দিয়ে, ৱেবছাইটটোৱে সেয়া ৰাখে — নিউজলেটাৰৰ বাবে এটা ইমেইল ঠিকনা, এটা বাৰ্তা, কোনো অনুষ্ঠানৰ পঞ্জীয়ন — আৰু নিৰাপত্তাৰ বাবে, ইয়ালৈ অহা কিছুমান অনুৰোধৰ অভিলেখো ৰাখে।",
    brx: "वेबसाइटआ नोंथांआ होनायखौ — खौरां लाइजामनि थाखाय मोनसे इमेइल थं, मोनसे लाइजाम, मोनसे हाबाफारिनि रेबथुमनाय — आरो रैखाथिनि थाखाय, बेनिसिम फैनाय माखासे सोंनायनि मोनसे रेबगान्थि लाखियो।",
    doi: "तुस जे किश साइट गी दिंदे ओ — न्यूजलैटर लेई ई-मेल पता, कोई सनेहा, कुसै कार्यक्रम लेई पंजीकरण — साइट ओह् रखदी ऐ, ते सुरक्षा लेई उसी भेजी गेदियें किश मंगें दा रिकार्ड बी रखदी ऐ।",
    gu: "તમે સાઇટને જે આપો છો તે સાઇટ રાખે છે — ન્યૂઝલેટર માટે ઈમેલ સરનામું, સંદેશ, કાર્યક્રમ માટેની નોંધણી — અને સુરક્ષા માટે, તેને કરવામાં આવેલી કેટલીક વિનંતીઓનો અભિલેખ પણ રાખે છે.",
    kn: "ನೀವು ಜಾಲತಾಣಕ್ಕೆ ನೀಡುವುದನ್ನು — ಸುದ್ದಿಪತ್ರಕ್ಕಾಗಿ ಇಮೇಲ್ ವಿಳಾಸ, ಒಂದು ಸಂದೇಶ, ಒಂದು ಕಾರ್ಯಕ್ರಮ ನೋಂದಣಿ — ಮತ್ತು ಭದ್ರತೆಗಾಗಿ, ಜಾಲತಾಣಕ್ಕೆ ಬಂದ ಕೆಲವು ವಿನಂತಿಗಳ ದಾಖಲೆಯನ್ನು ಜಾಲತಾಣ ಇರಿಸಿಕೊಳ್ಳುತ್ತದೆ.",
    kok: "तुमी संकेतथळाक जें दितात तें — न्यूजलेटरा खातीर ईमेल पत्तो, एखादो संदेश, एखाद्या कार्यक्रमाची नोंदणी — आनी सुरक्षे खातीर, ताका केल्ल्या कांय विनंत्यांची नोंद संकेतथळ दवरता.",
    ks: "سایٹ چھُ سُہ تھاوان یُس تُہؠ اتھ دِوان چھِو — نیوز لیٹرس خٲطرٕ ای میل پتہٕ، کانٛہہ پٲغام، کُنہِ تقریبہِ خٲطرٕ رجسٹریشن — تہٕ سیکورٹی خٲطرٕ، اتھ کُن سوزنہٕ آمژن کینٛژن درخواستن ہُنٛد ریکارڈ۔",
    mai: "अहाँ साइटकेँ जे दैत छी — न्यूजलेटरक लेल ईमेल पता, कोनो संदेश, कोनो कार्यक्रमक पंजीकरण — से, आ सुरक्षाक लेल ओकरा लग आएल किछु अनुरोधक अभिलेख, साइट रखैत अछि।",
    ml: "നിങ്ങൾ വെബ്സൈറ്റിന് നൽകുന്നവയും — വാർത്താപത്രികയ്ക്കുള്ള ഇമെയിൽ വിലാസം, ഒരു സന്ദേശം, ഒരു പരിപാടി രജിസ്ട്രേഷൻ — സുരക്ഷയ്ക്കായി, വെബ്സൈറ്റിലേക്കു വരുന്ന ചില അഭ്യർഥനകളുടെ ഒരു രേഖയും വെബ്സൈറ്റ് സൂക്ഷിക്കുന്നു.",
    mni: "ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯅ ꯑꯗꯣꯝꯅ ꯄꯤꯕ ꯑꯗꯨ — ꯅ꯭ꯌꯨꯖꯂꯦꯇꯔꯒꯤꯗꯃꯛ ꯏꯃꯦꯜ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯥ, ꯄꯥꯎꯖꯦꯜ ꯑꯃꯥ, ꯊꯧꯔꯝ ꯑꯃꯒꯤ ꯔꯦꯖꯤꯁ꯭ꯇ꯭ꯔꯦꯁꯟ ꯑꯃꯥ — ꯑꯃꯁꯨꯡ ꯉꯥꯛꯁꯦꯟꯕꯒꯤꯗꯃꯛ ꯃꯁꯤꯗ ꯇꯧꯈꯤꯕ ꯍꯥꯏꯖꯕ ꯈꯔꯒꯤ ꯔꯦꯀꯣꯔꯗ ꯑꯃꯥ ꯊꯝꯃꯤ꯫",
    mr: "आपण संकेतस्थळाला जे देता ते — न्यूजलेटरसाठी ईमेल पत्ता, एखादा संदेश, कार्यक्रमाची नोंदणी — आणि सुरक्षेसाठी, त्याला केलेल्या काही विनंत्यांची नोंद संकेतस्थळ ठेवते.",
    ne: "तपाईंले वेबसाइटलाई दिएका कुरा — न्यूजलेटरका लागि इमेल ठेगाना, कुनै सन्देश, कुनै कार्यक्रमको दर्ता — र सुरक्षाका लागि, वेबसाइटमा आएका केही अनुरोधहरूको अभिलेख वेबसाइटले राख्छ।",
    or: "ଆପଣ ୱେବସାଇଟକୁ ଯାହା ଦିଅନ୍ତି, ତାହା ଏହା ରଖେ — ନ୍ୟୁଜଲେଟର ପାଇଁ ଏକ ଇମେଲ ଠିକଣା, ଏକ ବାର୍ତ୍ତା, ଏକ କାର୍ଯ୍ୟକ୍ରମ ପଞ୍ଜୀକରଣ — ଏବଂ ନିରାପତ୍ତା ପାଇଁ, ଏହାକୁ କରାଯାଇଥିବା କିଛି ଅନୁରୋଧର ଏକ ଅଭିଲେଖ ମଧ୍ୟ ରଖେ।",
    pa: "ਤੁਸੀਂ ਸਾਈਟ ਨੂੰ ਜੋ ਦਿੰਦੇ ਹੋ, ਉਹ ਸਾਈਟ ਰੱਖਦੀ ਹੈ — ਨਿਊਜ਼ਲੈਟਰ ਲਈ ਈਮੇਲ ਪਤਾ, ਸੁਨੇਹਾ, ਸਮਾਗਮ ਲਈ ਰਜਿਸਟ੍ਰੇਸ਼ਨ — ਅਤੇ ਸੁਰੱਖਿਆ ਲਈ, ਉਸ ਨੂੰ ਕੀਤੀਆਂ ਗਈਆਂ ਕੁਝ ਬੇਨਤੀਆਂ ਦਾ ਰਿਕਾਰਡ ਵੀ ਰੱਖਦੀ ਹੈ।",
    sa: "भवान् जालस्थानाय यत् ददाति — वार्तापत्रार्थम् ई-पत्रसङ्केतः, सन्देशः, कार्यक्रम-पञ्जीकरणम् — तत्, सुरक्षायै च तस्मै कृतानां कासाञ्चित् याचनानाम् अभिलेखं जालस्थानं रक्षति।",
    sat: "ᱣᱮᱵᱥᱟᱭᱤᱴ ᱫᱚ ᱟᱢ ᱡᱟᱦᱟᱸ ᱮᱢᱟᱢ — ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱞᱟᱹᱜᱤᱫ ᱤᱢᱮᱞ ᱴᱷᱤᱠᱟᱹᱱᱟ, ᱢᱤᱫ ᱠᱷᱚᱵᱚᱨ, ᱢᱤᱫ ᱜᱷᱚᱴᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱨᱮᱡᱤᱥᱴᱨᱮᱥᱚᱱ — ᱚᱱᱟ ᱫᱚᱦᱚᱭᱟ, ᱟᱨ ᱨᱩᱠᱷᱤᱭᱟᱹ ᱞᱟᱹᱜᱤᱫ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱴᱷᱮᱱ ᱦᱤᱡᱩᱜ ᱠᱟᱱ ᱛᱤᱱᱟᱹᱜ ᱠᱩᱞᱤ ᱨᱮᱭᱟᱜ ᱨᱮᱠᱟᱸᱰ ᱦᱚᱸ ᱫᱚᱦᱚᱭᱟ᱾",
    sd: "سائيٽ اهو رکي ٿي جيڪو توهان ان کي ڏيو ٿا — نيوز ليٽر لاءِ اي ميل پتو، ڪو پيغام، ڪنهن تقريب جي رجسٽريشن — ۽، حفاظت لاءِ، ان ڏانهن موڪليل ڪجھ درخواستن جو رڪارڊ.",
    ta: "நீங்கள் தளத்துக்கு அளிப்பவற்றைத் தளம் வைத்திருக்கிறது — செய்தி மடலுக்கான ஒரு மின்னஞ்சல் முகவரி, ஒரு செய்தி, ஒரு நிகழ்வுப் பதிவு — அத்துடன், பாதுகாப்புக்காக, தளத்துக்கு வரும் கோரிக்கைகளில் சிலவற்றின் பதிவையும் வைத்திருக்கிறது.",
    te: "మీరు వెబ్‌సైట్‌కు ఇచ్చేవాటిని వెబ్‌సైట్ ఉంచుకుంటుంది — వార్తాలేఖ కోసం ఒక ఈమెయిల్ చిరునామా, ఒక సందేశం, ఒక కార్యక్రమ నమోదు — అలాగే, భద్రత కోసం, వెబ్‌సైట్‌కు వచ్చే అభ్యర్థనల్లో కొన్నింటి రికార్డును కూడా ఉంచుకుంటుంది.",
    ur: "سائٹ وہ چیزیں رکھتی ہے جو آپ اسے دیتے ہیں — نیوز لیٹر کے لیے ای میل پتہ، کوئی پیغام، کسی تقریب کا اندراج — اور، حفاظت کے لیے، سائٹ کو بھیجی گئی کچھ درخواستوں کا ریکارڈ۔"
  },
  "None of it is sold. It is shared only with the companies that run the site for the Centre, listed below, and with IIT Kharagpur or the authorities where their rules or the law require it.": {
    as: "ইয়াৰ একোৱেই বিক্ৰী কৰা নহয়। ইয়াক কেৱল কেন্দ্ৰৰ হৈ ৱেবছাইটটো চলোৱা কোম্পানীসমূহৰ সৈতে, যিবোৰৰ তালিকা তলত দিয়া হৈছে, আৰু আই আই টি খড়গপুৰ বা কৰ্তৃপক্ষৰ সৈতে, য’ত তেওঁলোকৰ নিয়মে বা আইনে আৱশ্যক কৰে, শ্বেয়াৰ কৰা হয়।",
    brx: "बेनि जेबोखौ फानजाया। बेखौ — गाहायाव फारि खालामनाय, मिरुनि थाखाय वेबसाइटखौ सालायग्रा कम्पानिफोर, आरो आइआइटि खरगपुर एबा मावख’गिरिफोर, जेब्ला बिसोरनि खान्थि एबा आयेनआव बेनि गोनांथि थायो — बेफोरजोंसो शेयार खालामजायो।",
    doi: "इस चा किश बी बेचेआ नेईं जंदा। एह् सिर्फ उनें कंपनियें कन्नै, जेह्ड़ियां केंदर लेई साइट चलांदियां न ते थल्लै दस्सियां गेदियां न, ते आईआईटी खड़गपुर जां प्राधिकारियें कन्नै सांझा कीता जंदा ऐ, जित्थै उंदे नियम जां कनून इसगी जरूरी करदे न।",
    gu: "તેમાંનું કંઈ પણ વેચવામાં આવતું નથી. તે ફક્ત કેન્દ્ર માટે સાઇટ ચલાવતી કંપનીઓ સાથે, જેમની સૂચિ નીચે આપી છે, અને જ્યાં તેમના નિયમો અથવા કાયદા મુજબ જરૂરી હોય ત્યાં આઈઆઈટી ખડગપુર અથવા સત્તાધિકારીઓ સાથે જ શેર કરવામાં આવે છે.",
    kn: "ಇದರಲ್ಲಿ ಯಾವುದನ್ನೂ ಮಾರಾಟ ಮಾಡಲಾಗುವುದಿಲ್ಲ. ಇದನ್ನು ಕೆಳಗೆ ಪಟ್ಟಿ ಮಾಡಿರುವ, ಕೇಂದ್ರಕ್ಕಾಗಿ ಜಾಲತಾಣವನ್ನು ನಡೆಸುವ ಸಂಸ್ಥೆಗಳೊಂದಿಗೆ, ಹಾಗೂ ಐಐಟಿ ಖರಗ್ಪುರ ಅಥವಾ ಪ್ರಾಧಿಕಾರಗಳೊಂದಿಗೆ — ಅವುಗಳ ನಿಯಮಗಳು ಅಥವಾ ಕಾನೂನು ಅಗತ್ಯಪಡಿಸುವಲ್ಲಿ — ಮಾತ್ರ ಹಂಚಿಕೊಳ್ಳಲಾಗುತ್ತದೆ.",
    kok: "हातूंतलें कांयच विकनात. तें फकत केंद्रा खातीर संकेतथळ चलोवपी कंपन्यां वांगडा वांटून घेतात, जांची वळेरी सकयल दिल्या, आनी आयआयटी खरगपूर वा अधिकाऱ्यां वांगडा, जंय तांच्या नेमां प्रमाण वा कायद्या प्रमाण तें गरजेचें आसता थंय.",
    ks: "امہِ منٛزٕ چھُنہٕ کینٛہہ تہِ کٕننہٕ یِوان۔ یہِ چھُ صِرف تِمن کمپنین سٟتؠ شیئر کرنہٕ یِوان یِم مرکزس خٲطرٕ سایٹ چھےٚ چلاوان تہٕ یِم بۄنہٕ کَنہِ درٕج چھےٚ، تہٕ آئی آئی ٹی کھڑگپورس یا حاکِمن سٟتؠ، ییٚتہِ تِہٕنٛدین اصولن یا قانونس مطٲبق یہِ ضروری آسہِ۔",
    mai: "एहिमेसँ किछुओ बेचल नहि जाइत अछि। ई मात्र ओहि कंपनी सभक संग, जे केंद्रक लेल साइट चलबैत अछि (नीचाँ सूचीबद्ध), आ आईआईटी खड़गपुर वा प्राधिकारी सभक संग, जतय ओकरा सभक नियम वा कानून एकरा आवश्यक बनबैत अछि, साझा कएल जाइत अछि।",
    ml: "ഇതിൽ ഒന്നും വിൽക്കില്ല. താഴെ പട്ടികപ്പെടുത്തിയിട്ടുള്ള, കേന്ദ്രത്തിനുവേണ്ടി വെബ്സൈറ്റ് പ്രവർത്തിപ്പിക്കുന്ന കമ്പനികളുമായും, ഐഐടി ഖരഗ്പുരിന്റെയോ അധികാരികളുടെയോ ചട്ടങ്ങളോ നിയമമോ ആവശ്യപ്പെടുന്നിടത്ത് അവരുമായും മാത്രമേ ഇത് പങ്കിടൂ.",
    mni: "ꯃꯁꯤꯒꯤ ꯀꯔꯤꯁꯨ ꯌꯣꯟꯊꯣꯛꯇꯦ꯫ ꯃꯁꯤ ꯀꯦꯟꯗ꯭ꯔꯒꯤꯗꯃꯛ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤ ꯆꯠꯍꯟꯂꯤꯕ, ꯃꯈꯥꯗ ꯃꯃꯤꯡ ꯌꯥꯎꯔꯤꯕ ꯀꯝꯄꯦꯅꯤꯁꯤꯡꯒ, ꯑꯃꯁꯨꯡ ꯑꯥꯏ.ꯑꯥꯏ.ꯇꯤ. ꯈꯔꯒꯄꯨꯔꯒꯤ ꯅꯠꯇ꯭ꯔꯒ ꯑꯣꯊꯣꯔꯤꯇꯤꯁꯤꯡꯒꯤ ꯔꯨꯜꯁꯤꯡꯅ, ꯅꯠꯇ꯭ꯔꯒ ꯑꯥꯏꯟꯅ ꯃꯊꯧ ꯇꯥꯕ ꯃꯐꯝꯗ ꯑꯥꯏ.ꯑꯥꯏ.ꯇꯤ. ꯈꯔꯒꯄꯨꯔ ꯅꯠꯇ꯭ꯔꯒ ꯑꯣꯊꯣꯔꯤꯇꯤꯁꯤꯡꯒ ꯈꯛꯇ ꯁꯦꯌꯔ ꯇꯧꯏ꯫",
    mr: "यापैकी काहीही विकले जात नाही. ते फक्त केंद्रासाठी संकेतस्थळ चालवणाऱ्या कंपन्यांसोबत सामायिक केले जाते, ज्यांची यादी खाली दिली आहे, आणि आयआयटी खरगपूर किंवा प्राधिकरणांसोबत, जेथे त्यांच्या नियमांनुसार किंवा कायद्यानुसार ते आवश्यक असेल तेथे.",
    ne: "यसमध्ये केही पनि बेचिँदैन। यो केन्द्रका लागि वेबसाइट चलाउने कम्पनीहरूसँग (तल सूचीबद्ध), र आईआईटी खड्गपुर वा प्राधिकारीहरूसँग, तिनका नियम वा कानुनले आवश्यक गरेको अवस्थामा, मात्र साझा गरिन्छ।",
    or: "ଏଥିରୁ କିଛି ବି ବିକ୍ରି କରାଯାଏ ନାହିଁ। ଏହା କେବଳ କେନ୍ଦ୍ର ପାଇଁ ୱେବସାଇଟ ଚଳାଉଥିବା କମ୍ପାନୀଗୁଡ଼ିକ ସହିତ, ଯାହାର ତାଲିକା ତଳେ ଦିଆଯାଇଛି, ଏବଂ ଯେଉଁଠି ଆଇଆଇଟି ଖଡ଼ଗପୁର ବା କର୍ତ୍ତୃପକ୍ଷଙ୍କ ନିୟମ କିମ୍ବା ଆଇନ ତାହା ଆବଶ୍ୟକ କରେ, ସେଠାରେ ସେମାନଙ୍କ ସହିତ ସେୟାର କରାଯାଏ।",
    pa: "ਇਸ ਵਿੱਚੋਂ ਕੁਝ ਵੀ ਵੇਚਿਆ ਨਹੀਂ ਜਾਂਦਾ। ਇਹ ਸਿਰਫ਼ ਉਨ੍ਹਾਂ ਕੰਪਨੀਆਂ ਨਾਲ ਸਾਂਝਾ ਕੀਤਾ ਜਾਂਦਾ ਹੈ ਜੋ ਕੇਂਦਰ ਲਈ ਸਾਈਟ ਚਲਾਉਂਦੀਆਂ ਹਨ, ਜਿਨ੍ਹਾਂ ਦੀ ਸੂਚੀ ਹੇਠਾਂ ਦਿੱਤੀ ਗਈ ਹੈ, ਅਤੇ ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਜਾਂ ਅਧਿਕਾਰੀਆਂ ਨਾਲ, ਜਿੱਥੇ ਉਨ੍ਹਾਂ ਦੇ ਨਿਯਮਾਂ ਜਾਂ ਕਾਨੂੰਨ ਅਨੁਸਾਰ ਇਸ ਦੀ ਲੋੜ ਹੋਵੇ।",
    sa: "तस्य किमपि न विक्रीयते। तत् केवलं केन्द्रस्य कृते जालस्थानं सञ्चालयद्भिः अधःसूचितैः समवायैः सह संविभज्यते, आईआईटी खड्गपुर इत्यनेन प्राधिकारिभिः वा सह च, यत्र तेषां नियमाः विधिः वा तत् अपेक्षते।",
    sat: "ᱱᱚᱣᱟ ᱠᱷᱚᱱ ᱪᱮᱫ ᱦᱚᱸ ᱵᱟᱝ ᱟᱹᱠᱷᱨᱤᱧᱚᱜᱼᱟ᱾ ᱱᱚᱣᱟ ᱫᱚ ᱞᱟᱛᱟᱨ ᱨᱮ ᱥᱩᱪᱤ ᱟᱠᱟᱱ, ᱥᱮᱱᱴᱟᱨ ᱞᱟᱹᱜᱤᱫ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱪᱟᱞᱟᱣ ᱤᱫᱤ ᱠᱟᱱ ᱠᱚᱢᱯᱟᱱᱤᱠᱚ ᱥᱟᱶ, ᱟᱨ ᱡᱟᱦᱟᱸ ᱨᱮ ᱩᱱᱠᱩᱣᱟᱜ ᱱᱤᱭᱚᱢᱠᱚ ᱥᱮ ᱟᱹᱱ ᱞᱮᱠᱟᱛᱮ ᱞᱟᱹᱠᱛᱤ ᱠᱟᱱᱟ, ᱚᱸᱰᱮ ᱟᱭᱤᱟᱭᱤᱴᱤ ᱠᱷᱚᱲᱚᱜᱽᱯᱩᱨ ᱥᱮ ᱮᱹᱠᱛᱤᱭᱟᱹᱨᱤᱠᱚ ᱥᱟᱶ ᱜᱮ ᱦᱟᱹᱴᱤᱧᱚᱜᱼᱟ᱾",
    sd: "ان مان ڪجھ به وڪرو نٿو ڪيو وڃي. اهو رڳو انهن ڪمپنين سان ونڊيو وڃي ٿو جيڪي مرڪز لاءِ سائيٽ هلائين ٿيون، جن جي فهرست هيٺ ڏنل آهي، ۽ آءِ آءِ ٽي کڙگپور يا اختيارين سان، جتي سندن قاعدا يا قانون ان جي گھرج ڪن.",
    ta: "இதில் எதுவும் விற்கப்படுவதில்லை. இது, மையத்துக்காகத் தளத்தை இயக்கும் நிறுவனங்களுடன் (அவை கீழே பட்டியலிடப்பட்டுள்ளன) மட்டுமே பகிரப்படுகிறது; அத்துடன், கரக்பூர் ஐஐடியின் அல்லது அதிகார அமைப்புகளின் விதிகளோ சட்டமோ கோரும் இடங்களில், கரக்பூர் ஐஐடியுடனோ அந்த அமைப்புகளுடனோ பகிரப்படுகிறது.",
    te: "ఇందులో ఏదీ అమ్మబడదు. ఇది కేంద్రం కోసం వెబ్‌సైట్‌ను నడిపే సంస్థలతో (వాటి జాబితా కింద ఉంది) మాత్రమే షేర్ చేయబడుతుంది; అలాగే, ఐఐటీ ఖరగ్‌పూర్ లేదా అధికార సంస్థల నిబంధనలు గానీ చట్టం గానీ కోరిన చోట, ఐఐటీ ఖరగ్‌పూర్‌తో లేదా ఆ అధికార సంస్థలతో కూడా షేర్ చేయబడుతుంది.",
    ur: "اس میں سے کچھ بھی فروخت نہیں کیا جاتا۔ یہ صرف ان کمپنیوں کے ساتھ شیئر کیا جاتا ہے جو مرکز کے لیے سائٹ چلاتی ہیں، جن کی فہرست نیچے دی گئی ہے، اور آئی آئی ٹی کھڑگپور یا حکام کے ساتھ، جہاں ان کے قواعد یا قانون اس کا تقاضا کریں۔"
  },
  "The newsletter": {
    as: "নিউজলেটাৰ",
    brx: "खौरां लाइजाम",
    doi: "न्यूजलैटर",
    gu: "ન્યૂઝલેટર",
    kn: "ಸುದ್ದಿಪತ್ರ",
    kok: "न्यूजलेटर",
    ks: "نیوز لیٹر",
    mai: "न्यूजलेटर",
    ml: "വാർത്താപത്രിക",
    mni: "ꯅ꯭ꯌꯨꯖꯂꯦꯇꯔ",
    mr: "न्यूजलेटर",
    ne: "न्यूजलेटर",
    or: "ନ୍ୟୁଜଲେଟର",
    pa: "ਨਿਊਜ਼ਲੈਟਰ",
    sa: "वार्तापत्रम्",
    sat: "ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ",
    sd: "نيوز ليٽر",
    ta: "செய்தி மடல்",
    te: "వార్తాలేఖ",
    ur: "نیوز لیٹر"
  },
  "Signing up stores your email address, the language and page you signed up from, the words you agreed to and when, and the internet address and browser you used.": {
    as: "গ্ৰাহক হ’লে আপোনাৰ ইমেইল ঠিকনা, আপুনি যি ভাষাত আৰু যি পৃষ্ঠাৰ পৰা গ্ৰাহক হৈছিল, আপুনি যি শব্দাৱলীত সন্মতি দিছিল আৰু কেতিয়া দিছিল, আৰু আপুনি ব্যৱহাৰ কৰা ইণ্টাৰনেট ঠিকনা আৰু ব্ৰাউজাৰ সংৰক্ষণ কৰা হয়।",
    brx: "नोंथांआ मुं थिसनब्ला, नोंथांनि इमेइल थं, नोंथांआ मुं थिसननाय राव आरो बिलाइ, नोंथांआ रादाइ होनाय बाथ्रा आरो नोंथांआ माब्ला रादाइ होदों, आरो नोंथांआ बाहायनाय इन्टारनेट थं आरो ब्राउजार लाखिजायो।",
    doi: "सदस्यता लैने पर तुंदा ई-मेल पता, ओह् भाशा ते सफा जिंदे थमां तुसें सदस्यता लेई, ओह् शब्दावली जिस पर तुसें सैह्‌मती दित्ती ते कदूं दित्ती, ते तुंदे पासेआ बरतेआ गेदा इंटरनेट पता ते ब्राउजर रक्खे जंदे न।",
    gu: "સભ્ય બનવાથી તમારું ઈમેલ સરનામું, તમે જે ભાષા અને પૃષ્ઠ પરથી સભ્ય બન્યા તે, તમે જે શબ્દો પર સંમતિ આપી તે અને ક્યારે આપી તે, તથા તમે વાપરેલું ઇન્ટરનેટ સરનામું અને બ્રાઉઝર સાચવવામાં આવે છે.",
    kn: "ನೋಂದಾಯಿಸಿದಾಗ, ನಿಮ್ಮ ಇಮೇಲ್ ವಿಳಾಸ, ನೀವು ನೋಂದಾಯಿಸಿದ ಭಾಷೆ ಮತ್ತು ಪುಟ, ನೀವು ಒಪ್ಪಿದ ಪಠ್ಯ ಮತ್ತು ಒಪ್ಪಿದ ಸಮಯ, ಹಾಗೂ ನೀವು ಬಳಸಿದ ಇಂಟರ್ನೆಟ್ ಪ್ರೋಟೋಕಾಲ್ ವಿಳಾಸ ಮತ್ತು ಬ್ರೌಸರ್ — ಇವುಗಳನ್ನು ಉಳಿಸಲಾಗುತ್ತದೆ.",
    kok: "सदस्य जातना तुमचो ईमेल पत्तो, तुमी ज्या भाशेंत आनी ज्या पानावयल्यान सदस्य जाल्यात ती भास आनी तें पान, तुमी ज्या उतरांक सम्मती दिली तीं उतरां आनी ती केन्ना दिली, तशेंच तुमी वापरिल्लो इंटरनेट पत्तो आनी ब्राउझर सांबाळून दवरतात.",
    ks: "سائن اَپ کرنہٕ سٟتؠ چھِ تُہُنٛد ای میل پتہٕ، سۄ زبان تہٕ صفہٕ یِمن منٛزٕ تۄہہ سائن اَپ کوٚرمُت چھُو، تِم لفظ یِمن پؠٹھ تُہؠ رضامند ٲسِو تہٕ کر، تہٕ سُہ انٹرنیٹ پتہٕ تہٕ براؤزر یُس تۄہہ استعمال کوٚرمُت چھُو، محفوظ گژھان۔",
    mai: "सदस्यता लेला पर अहाँक ईमेल पता, ओ भाषा आ पृष्ठ जतयसँ अहाँ सदस्यता लेलहुँ, ओ शब्द जाहि पर अहाँ सहमति देलहुँ आ कखन देलहुँ, आ ओ इंटरनेट पता आ ब्राउजर जकर उपयोग अहाँ कएलहुँ, राखल जाइत अछि।",
    ml: "രജിസ്റ്റർ ചെയ്യുമ്പോൾ, നിങ്ങളുടെ ഇമെയിൽ വിലാസം, നിങ്ങൾ രജിസ്റ്റർ ചെയ്ത ഭാഷയും പേജും, നിങ്ങൾ സമ്മതിച്ച വാചകവും എപ്പോൾ സമ്മതിച്ചു എന്നതും, നിങ്ങൾ ഉപയോഗിച്ച ഇന്റർനെറ്റ് പ്രോട്ടോക്കോൾ വിലാസവും ബ്രൗസറും സൂക്ഷിക്കുന്നു.",
    mni: "ꯃꯤꯡ ꯆꯟꯕ ꯃꯇꯝꯗ ꯑꯗꯣꯝꯒꯤ ꯏꯃꯦꯜ ꯑꯦꯗ꯭ꯔꯦꯁ, ꯑꯗꯣꯝꯅ ꯃꯤꯡ ꯆꯟꯈꯤꯕ ꯂꯣꯟ ꯑꯃꯁꯨꯡ ꯂꯃꯥꯏ, ꯑꯗꯣꯝꯅ ꯌꯥꯈꯤꯕ ꯋꯥꯍꯩꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯃꯇꯝ ꯀꯗꯥꯏꯗ ꯌꯥꯈꯤꯕꯒꯦ, ꯑꯃꯁꯨꯡ ꯑꯗꯣꯝꯅ ꯁꯤꯖꯤꯟꯅꯈꯤꯕ ꯏꯟꯇꯔꯅꯦꯠ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯁꯨꯡ ꯕ꯭ꯔꯥꯎꯖꯔ ꯊꯝꯃꯤ꯫",
    mr: "सदस्यता घेतल्यावर आपला ईमेल पत्ता, आपण ज्या भाषेत आणि ज्या पानावरून सदस्यता घेतली ती भाषा आणि ते पान, आपण ज्या शब्दांना संमती दिली ते शब्द आणि ती केव्हा दिली, तसेच आपण वापरलेला इंटरनेट पत्ता आणि ब्राउझर जतन केले जातात.",
    ne: "सदस्य बन्दा तपाईंको इमेल ठेगाना, तपाईंले सदस्य बन्दा प्रयोग गरेको भाषा र पृष्ठ, तपाईंले सहमति जनाएका शब्द र सहमति जनाएको समय, अनि तपाईंले प्रयोग गरेको इन्टरनेट ठेगाना र ब्राउजर राखिन्छन्।",
    or: "ସଦସ୍ୟତା ନେଲେ ଆପଣଙ୍କ ଇମେଲ ଠିକଣା, ଆପଣ ଯେଉଁ ଭାଷା ଓ ପୃଷ୍ଠାରୁ ସଦସ୍ୟତା ନେଇଥିଲେ, ଆପଣ ଯେଉଁ ଶବ୍ଦାବଳୀରେ ସମ୍ମତି ଦେଇଥିଲେ ଓ କେବେ ଦେଇଥିଲେ, ଏବଂ ଆପଣ ବ୍ୟବହାର କରିଥିବା ଇଣ୍ଟରନେଟ ଠିକଣା ଓ ବ୍ରାଉଜର ସଂରକ୍ଷିତ ହୁଏ।",
    pa: "ਗਾਹਕੀ ਲੈਣ ਨਾਲ ਤੁਹਾਡਾ ਈਮੇਲ ਪਤਾ, ਉਹ ਭਾਸ਼ਾ ਅਤੇ ਪੰਨਾ ਜਿੱਥੋਂ ਤੁਸੀਂ ਗਾਹਕੀ ਲਈ, ਉਹ ਸ਼ਬਦ ਜਿਨ੍ਹਾਂ ’ਤੇ ਤੁਸੀਂ ਸਹਿਮਤੀ ਦਿੱਤੀ ਅਤੇ ਕਦੋਂ ਦਿੱਤੀ, ਅਤੇ ਤੁਹਾਡੇ ਵੱਲੋਂ ਵਰਤਿਆ ਇੰਟਰਨੈੱਟ ਪਤਾ ਅਤੇ ਬ੍ਰਾਊਜ਼ਰ ਸਟੋਰ ਕੀਤੇ ਜਾਂਦੇ ਹਨ।",
    sa: "सदस्यता-स्वीकारे भवदीयः ई-पत्रसङ्केतः, सदस्यता-स्वीकारस्य भाषा पृष्ठं च, भवता सम्मता शब्दावली सम्मतेः समयः च, भवता प्रयुक्तौ अन्तर्जाल-सङ्केतः ब्राउजरः च रक्ष्यन्ते।",
    sat: "ᱧᱩᱛᱩᱢ ᱚᱞ ᱠᱷᱟᱱ ᱟᱢᱟᱜ ᱤᱢᱮᱞ ᱴᱷᱤᱠᱟᱹᱱᱟ, ᱟᱢᱟᱜ ᱧᱩᱛᱩᱢ ᱚᱞ ᱨᱮᱭᱟᱜ ᱯᱟᱹᱨᱥᱤ ᱟᱨ ᱥᱟᱦᱴᱟ, ᱟᱢ ᱡᱟᱦᱟᱸ ᱚᱞ ᱨᱮ ᱦᱮᱸ ᱞᱮᱫᱟᱢ ᱚᱱᱟ ᱚᱞ ᱟᱨ ᱚᱠᱟ ᱚᱠᱛᱮ ᱦᱮᱸ ᱞᱮᱫᱟᱢ, ᱟᱨ ᱟᱢ ᱵᱮᱵᱷᱟᱨ ᱟᱠᱟᱱ ᱤᱱᱴᱟᱨᱱᱮᱴ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱟᱨ ᱵᱨᱟᱣᱡᱚᱨ ᱫᱚᱦᱚᱜᱼᱟ᱾",
    sd: "سائن اپ ڪرڻ سان توهان جو اي ميل پتو، اها ٻولي ۽ صفحو جتان توهان سائن اپ ڪيو، اهي لفظ جن تي توهان راضي ٿيا ۽ ڪڏهن ٿيا، ۽ توهان جو استعمال ڪيل انٽرنيٽ پتو ۽ برائوزر محفوظ ڪيا وڃن ٿا.",
    ta: "பதிவு செய்யும்போது, உங்கள் மின்னஞ்சல் முகவரி, நீங்கள் பதிவு செய்த மொழியும் பக்கமும், நீங்கள் ஒப்புக்கொண்ட வாசகமும் ஒப்புக்கொண்ட நேரமும், நீங்கள் பயன்படுத்திய இணைய நெறிமுறை முகவரியும் உலாவியும் சேமிக்கப்படுகின்றன.",
    te: "నమోదు చేసుకున్నప్పుడు మీ ఈమెయిల్ చిరునామా, మీరు ఏ భాషలో, ఏ పేజీ నుండి నమోదు చేసుకున్నారో, మీరు అంగీకరించిన పాఠ్యం, ఎప్పుడు అంగీకరించారో, మీరు ఉపయోగించిన ఐపీ చిరునామా, బ్రౌజర్ భద్రపరచబడతాయి.",
    ur: "سبسکرائب کرنے پر آپ کا ای میل پتہ، وہ زبان اور صفحہ جہاں سے آپ نے سبسکرائب کیا، وہ الفاظ جن پر آپ نے رضامندی دی اور یہ کہ کب دی، اور آپ کا استعمال کردہ انٹرنیٹ پتہ اور براؤزر محفوظ کیے جاتے ہیں۔"
  },
  "Nothing is sent until you confirm. You get one email with a link, which works once and expires after 72 hours.": {
    as: "আপুনি নিশ্চিত নকৰালৈকে একো পঠিওৱা নহয়। আপুনি এটা লিংক থকা এটা ইমেইল পায়; লিংকটোৱে এবাৰ কাম কৰে আৰু 72 ঘণ্টাৰ পিছত ইয়াৰ ম্যাদ উকলি যায়।",
    brx: "नोंथांआ फोगोमनायसिम जेबो हरजाया। खेबसे खामानि मावग्रा आरो 72 घन्टानि उनाव सम जोबग्रा मोनसे लिंकजों मोनसे इमेइल नोंथांआ मोनो।",
    doi: "जदूं तगर तुस पुश्टी नेईं करदे, किश बी नेईं भेजेआ जंदा। तुसें गी इक ई-मेल मिलदी ऐ जिस च इक लिंक होंदा ऐ; एह् लिंक इक बारी कम्म करदा ऐ ते 72 घैंटें बाद इसदी मियाद मुक्की जंदी ऐ।",
    gu: "તમે પુષ્ટિ કરો નહીં ત્યાં સુધી કંઈ મોકલવામાં આવતું નથી. તમને એક ઈમેલ મળે છે જેમાં એક લિંક હોય છે; તે લિંક એક જ વાર કામ કરે છે અને 72 કલાક પછી તેની મુદત પૂરી થાય છે.",
    kn: "ನೀವು ದೃಢೀಕರಿಸುವವರೆಗೆ ಏನನ್ನೂ ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ. ನಿಮಗೆ ಲಿಂಕ್ ಇರುವ ಒಂದು ಇಮೇಲ್ ಬರುತ್ತದೆ; ಆ ಲಿಂಕ್ ಒಂದೇ ಬಾರಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ ಮತ್ತು 72 ಗಂಟೆಗಳ ನಂತರ ಅದರ ಅವಧಿ ಮುಗಿಯುತ್ತದೆ.",
    kok: "तुमी पुश्टी करिना मेरेन कांयच धाडनात. तुमकां लिंके सयत एक ईमेल येता; ती लिंक एकूच फावट चलता आनी 72 वरां उपरांत तिची मुदत सोंपता.",
    ks: "تصدیق کرنہٕ برٛونٛہہ چھُنہٕ کینٛہہ سوزنہٕ یِوان۔ تۄہہ چھےٚ لِنکہِ سٟتؠ اکھ ای میل یِوان، یُس اکہِ لٹہِ کٲم چھُ کران تہٕ 72 گٲنٛٹن پتہٕ ختم چھُ گژھان۔",
    mai: "जा धरि अहाँ पुष्टि नहि करब, ता धरि किछु नहि पठाओल जाइत अछि। अहाँकेँ एकटा लिंकक संग एकटा ईमेल भेटैत अछि; ई लिंक एक बेर काज करैत अछि आ 72 घंटाक बाद एकर अवधि समाप्त भऽ जाइत अछि।",
    ml: "നിങ്ങൾ സ്ഥിരീകരിക്കുന്നതുവരെ ഒന്നും അയയ്ക്കില്ല. ലിങ്കുള്ള ഒരു ഇമെയിൽ നിങ്ങൾക്ക് ലഭിക്കും; ആ ലിങ്ക് ഒറ്റത്തവണ പ്രവർത്തിക്കും, 72 മണിക്കൂറിനു ശേഷം അതിന്റെ കാലാവധി തീരും.",
    mni: "ꯑꯗꯣꯝꯅ ꯀꯟꯐꯔꯝ ꯇꯧꯗ꯭ꯔꯤꯐꯥꯎꯕ ꯀꯔꯤꯁꯨ ꯊꯥꯔꯣꯏ꯫ ꯑꯗꯣꯝꯅ ꯂꯤꯉ꯭ꯛ ꯑꯃꯥ ꯌꯥꯎꯕ ꯏꯃꯦꯜ ꯑꯃꯈꯛ ꯐꯪꯒꯅꯤ, ꯂꯤꯉ꯭ꯛ ꯑꯗꯨ ꯑꯃꯨꯛ ꯈꯛꯇ ꯊꯕꯛ ꯇꯧꯒꯅꯤ ꯑꯃꯁꯨꯡ ꯄꯨꯡ 72ꯒꯤ ꯃꯇꯨꯡꯗ ꯃꯁꯤꯒꯤ ꯃꯇꯝ ꯂꯣꯏꯒꯅꯤ꯫",
    mr: "आपण पुष्टी करेपर्यंत काहीही पाठवले जात नाही. आपल्याला एका लिंकसह एक ईमेल येतो; ती लिंक एकदाच चालते आणि 72 तासांनंतर तिची मुदत संपते.",
    ne: "तपाईंले पुष्टि नगरेसम्म केही पनि पठाइँदैन। तपाईंलाई लिङ्कसहितको एउटा इमेल आउँछ; त्यो लिङ्क एक पटक चल्छ र 72 घण्टापछि त्यसको म्याद सकिन्छ।",
    or: "ଆପଣ ନିଶ୍ଚିତ ନ କରିବା ପର୍ଯ୍ୟନ୍ତ କିଛି ପଠାଯାଏ ନାହିଁ। ଆପଣ ଏକ ଲିଙ୍କ ଥିବା ଗୋଟିଏ ଇମେଲ ପାଆନ୍ତି; ଲିଙ୍କଟି ଏକ ଥର କାମ କରେ ଏବଂ 72 ଘଣ୍ଟା ପରେ ଏହାର ମିଆଦ ଶେଷ ହୁଏ।",
    pa: "ਜਦੋਂ ਤੱਕ ਤੁਸੀਂ ਪੁਸ਼ਟੀ ਨਹੀਂ ਕਰਦੇ, ਕੁਝ ਨਹੀਂ ਭੇਜਿਆ ਜਾਂਦਾ। ਤੁਹਾਨੂੰ ਇੱਕ ਲਿੰਕ ਵਾਲੀ ਇੱਕ ਈਮੇਲ ਮਿਲਦੀ ਹੈ; ਉਹ ਲਿੰਕ ਇੱਕੋ ਵਾਰ ਕੰਮ ਕਰਦਾ ਹੈ ਅਤੇ 72 ਘੰਟਿਆਂ ਬਾਅਦ ਉਸ ਦੀ ਮਿਆਦ ਖ਼ਤਮ ਹੋ ਜਾਂਦੀ ਹੈ।",
    sa: "यावत् भवान् पुष्टिं न करोति, तावत् किमपि न प्रेष्यते। भवान् लिङ्कयुक्तम् एकम् ई-पत्रं प्राप्नोति; तत् लिङ्कम् एकवारं कार्यं करोति, 72 होराणाम् अनन्तरं च तस्य अवधिः समाप्यते।",
    sat: "ᱟᱢ ᱥᱟᱹᱨᱤ ᱦᱟᱹᱵᱤᱡ ᱪᱮᱫ ᱦᱚᱸ ᱵᱟᱝ ᱠᱩᱞᱚᱜᱼᱟ᱾ ᱟᱢ ᱢᱤᱫ ᱡᱚᱱᱚᱲ ᱥᱟᱶ ᱢᱤᱫ ᱤᱢᱮᱞ ᱧᱟᱢᱟᱢ, ᱟᱨ ᱚᱱᱟ ᱡᱚᱱᱚᱲ ᱢᱤᱫ ᱫᱷᱟᱣ ᱜᱮ ᱪᱟᱞᱟᱜᱼᱟ ᱟᱨ 72 ᱴᱟᱲᱟᱝ ᱛᱟᱭᱚᱢ ᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱚᱠᱛᱮ ᱪᱟᱵᱟᱜᱼᱟ᱾",
    sd: "جيستائين توهان تصديق نٿا ڪريو، تيستائين ڪجھ به نٿو موڪليو وڃي. توهان کي هڪ اي ميل ملي ٿي جنهن ۾ هڪ لنڪ هوندي آهي، جيڪا هڪ ڀيرو ڪم ڪري ٿي ۽ 72 ڪلاڪن کان پوءِ ختم ٿي وڃي ٿي.",
    ta: "நீங்கள் உறுதிப்படுத்தும் வரை எதுவும் அனுப்பப்படாது. இணைப்புடன் கூடிய ஒரு மின்னஞ்சல் உங்களுக்கு வரும்; அந்த இணைப்பு ஒரு முறை மட்டுமே செயல்படும், 72 மணி நேரத்துக்குப் பிறகு காலாவதியாகும்.",
    te: "మీరు నిర్ధారించే వరకు ఏదీ పంపబడదు. మీకు ఒక లింక్‌తో కూడిన ఒక ఈమెయిల్ వస్తుంది; ఆ లింక్ ఒక్కసారి మాత్రమే పని చేస్తుంది, 72 గంటల తర్వాత దాని గడువు ముగుస్తుంది.",
    ur: "جب تک آپ تصدیق نہیں کرتے، کچھ نہیں بھیجا جاتا۔ آپ کو ایک ای میل ملتی ہے جس میں ایک لنک ہوتا ہے، جو ایک بار کام کرتا ہے اور 72 گھنٹے بعد اس کی میعاد ختم ہو جاتی ہے۔"
  },
  "Every issue has a link that stops them in one click, without signing in. You get one email confirming that you have left.": {
    as: "প্ৰতিটো সংখ্যাত এটা লিংক থাকে, যিয়ে ছাইন ইন নকৰাকৈয়ে এক ক্লিকতে সেইবোৰ বন্ধ কৰে। আপোনাৰ বাবে নিউজলেটাৰ বন্ধ কৰা হ’ল বুলি নিশ্চিত কৰি আপুনি এটা ইমেইল পায়।",
    brx: "मोनफ्रोम लाइजामआव साइन इन खालामनाय गैयै बेफोरखौ मोनसे क्लिकआव बन्द खालामग्रा मोनसे लिंक थायो। खौरां लाइजाम बन्द खालामबाय होन्ना फोगोमग्रा मोनसे इमेइल नोंथांआ मोनो।",
    doi: "हर अंक च इक लिंक होंदा ऐ जेह्ड़ा साइन इन कीते बगैर इक क्लिक कन्नै उनेंगी बंद करी दिंदा ऐ। तुसें गी इक ई-मेल मिलदी ऐ जेह्ड़ी पुश्टी करदी ऐ जे तुसें न्यूजलैटर बंद करी दित्ता ऐ।",
    gu: "દરેક અંકમાં એક લિંક હોય છે, જે સાઇન ઇન કર્યા વિના એક ક્લિકમાં ન્યૂઝલેટર બંધ કરે છે. તમારા માટે ન્યૂઝલેટર બંધ કરવામાં આવ્યું છે તેની પુષ્ટિ કરતો એક ઈમેલ તમને મળે છે.",
    kn: "ಪ್ರತಿ ಸಂಚಿಕೆಯಲ್ಲೂ, ಸೈನ್ ಇನ್ ಮಾಡದೆಯೇ, ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಸಂಚಿಕೆಗಳನ್ನು ನಿಲ್ಲಿಸುವ ಲಿಂಕ್ ಇರುತ್ತದೆ. ನೀವು ಸುದ್ದಿಪತ್ರವನ್ನು ನಿಲ್ಲಿಸಿದ್ದೀರಿ ಎಂದು ದೃಢೀಕರಿಸುವ ಒಂದು ಇಮೇಲ್ ನಿಮಗೆ ಬರುತ್ತದೆ.",
    kok: "दरेक अंकांत एक लिंक आसता, जी साइन इन करिनासतना एका क्लिकान न्यूजलेटर बंद करता. तुमचे खातीर न्यूजलेटर बंद केलां हाची पुश्टी करपी एक ईमेल तुमकां येता.",
    ks: "ہر شمارس منٛز چھُ اکھ لِنک یُس یِم شمارہٕ أکِس کلِکس سٟتؠ بنٛد چھُ کران، سائن اِن کرنہٕ ورٲے۔ تۄہہ چھےٚ اکھ تصدیقی ای میل یِوان زِ تۄہہ چھُو نیوز لیٹر بنٛد کوٚرمُت۔",
    mai: "प्रत्येक अंकमे एकटा लिंक रहैत अछि जे साइन इन कएने बिना, एक क्लिकमे ओकरा सभकेँ बन्न कऽ दैत अछि। अहाँकेँ एकटा ईमेल भेटैत अछि, जाहिमे पुष्टि कएल जाइत अछि जे अहाँक लेल न्यूजलेटर बन्न कऽ देल गेल अछि।",
    ml: "ഓരോ ലക്കത്തിലും, സൈൻ ഇൻ ചെയ്യാതെ ഒറ്റ ക്ലിക്കിൽ അവ നിർത്തുന്ന ഒരു ലിങ്കുണ്ട്. നിങ്ങൾ വാർത്താപത്രിക നിർത്തി എന്ന് സ്ഥിരീകരിക്കുന്ന ഒരു ഇമെയിൽ നിങ്ങൾക്ക് ലഭിക്കും.",
    mni: "ꯏꯁꯨ ꯈꯨꯗꯤꯡꯃꯛꯇ ꯁꯥꯏꯟ ꯏꯟ ꯇꯧꯗꯅ ꯀ꯭ꯂꯤꯛ ꯑꯃꯈꯛꯇꯗ ꯃꯈꯣꯏ ꯊꯤꯡꯕ ꯂꯤꯉ꯭ꯛ ꯑꯃꯥ ꯌꯥꯎꯏ꯫ ꯑꯗꯣꯝꯅ ꯅ꯭ꯌꯨꯖꯂꯦꯇꯔ ꯊꯤꯡꯂꯦ ꯍꯥꯏꯅ ꯀꯟꯐꯔꯝ ꯇꯧꯕ ꯏꯃꯦꯜ ꯑꯃꯈꯛ ꯐꯪꯒꯅꯤ꯫",
    mr: "प्रत्येक अंकात एक लिंक असते, जी साइन इन न करता एका क्लिकमध्ये न्यूजलेटर थांबवते. आपल्यासाठी न्यूजलेटर बंद केले आहे, याची पुष्टी करणारा एक ईमेल आपल्याला येतो.",
    ne: "हरेक अङ्कमा साइन इन नगरी एक क्लिकमा ती अङ्क बन्द गर्ने एउटा लिङ्क हुन्छ। न्यूजलेटर बन्द गरिएको पुष्टि गर्ने एउटा इमेल तपाईंलाई आउँछ।",
    or: "ପ୍ରତ୍ୟେକ ସଂଖ୍ୟାରେ ଏକ ଲିଙ୍କ ଥାଏ, ଯାହା ସାଇନ୍ ଇନ୍ ନ କରି ଗୋଟିଏ କ୍ଲିକରେ ସେଗୁଡ଼ିକୁ ବନ୍ଦ କରେ। ଆପଣ ଗୋଟିଏ ଇମେଲ ପାଆନ୍ତି, ଯାହା ନିଶ୍ଚିତ କରେ ଯେ ଆପଣ ନ୍ୟୁଜଲେଟର ବନ୍ଦ କରିଛନ୍ତି।",
    pa: "ਹਰ ਅੰਕ ਵਿੱਚ ਇੱਕ ਲਿੰਕ ਹੁੰਦਾ ਹੈ ਜੋ ਸਾਈਨ ਇਨ ਕੀਤੇ ਬਿਨਾਂ, ਇੱਕ ਕਲਿੱਕ ਨਾਲ ਨਿਊਜ਼ਲੈਟਰ ਬੰਦ ਕਰ ਦਿੰਦਾ ਹੈ। ਤੁਹਾਨੂੰ ਇੱਕ ਈਮੇਲ ਮਿਲਦੀ ਹੈ ਜੋ ਪੁਸ਼ਟੀ ਕਰਦੀ ਹੈ ਕਿ ਤੁਹਾਡੇ ਲਈ ਨਿਊਜ਼ਲੈਟਰ ਬੰਦ ਕਰ ਦਿੱਤਾ ਗਿਆ ਹੈ।",
    sa: "प्रत्येकस्मिन् अङ्के प्रवेशं विना एकेन क्लिकेन तान् स्थगयत् लिङ्कम् अस्ति। भवता वार्तापत्रं स्थगितम् इति पुष्टिकरम् एकम् ई-पत्रं भवान् प्राप्नोति।",
    sat: "ᱡᱚᱛᱚ ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱨᱮ ᱢᱤᱫ ᱡᱚᱱᱚᱲ ᱢᱮᱱᱟᱜᱼᱟ, ᱡᱟᱦᱟᱸ ᱛᱮ ᱵᱚᱞᱚᱜ ᱵᱮᱜᱚᱨ ᱢᱤᱫ ᱠᱞᱤᱠ ᱛᱮ ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱵᱚᱸᱫᱚᱜᱼᱟ᱾ ᱟᱢ ᱞᱟᱹᱜᱤᱫ ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱵᱚᱸᱫᱚ ᱦᱩᱭ ᱮᱱᱟ, ᱱᱚᱣᱟ ᱥᱟᱹᱨᱤ ᱞᱟᱹᱜᱤᱫ ᱟᱢ ᱢᱤᱫ ᱤᱢᱮᱞ ᱧᱟᱢᱟᱢ᱾",
    sd: "هر شماري ۾ هڪ لنڪ هوندي آهي جيڪا سائن ان ڪرڻ کان سواءِ، هڪ ڪلڪ سان انهن کي بند ڪري ٿي. توهان کي هڪ اي ميل ملي ٿي جيڪا تصديق ڪري ٿي ته توهان نيوز ليٽر بند ڪيو آهي.",
    ta: "ஒவ்வொரு இதழிலும், உள்நுழையாமலேயே ஒரே சொடுக்கில் அவற்றை நிறுத்தும் ஓர் இணைப்பு இருக்கும். செய்தி மடலை நீங்கள் நிறுத்திவிட்டதை உறுதிப்படுத்தும் ஒரு மின்னஞ்சல் உங்களுக்கு வரும்.",
    te: "ప్రతి సంచికలో, సైన్ ఇన్ చేయకుండానే ఒక్క క్లిక్‌తో వాటిని ఆపే లింక్ ఉంటుంది. మీరు వార్తాలేఖను ఆపివేసినట్లు నిర్ధారించే ఒక ఈమెయిల్ మీకు వస్తుంది.",
    ur: "ہر شمارے میں ایک لنک ہوتا ہے جو سائن ان کیے بغیر، ایک کلک میں انہیں بند کر دیتا ہے۔ آپ کو ایک ای میل ملتی ہے جو تصدیق کرتی ہے کہ آپ نے نیوز لیٹر بند کر دیا ہے۔"
  },
  "The newsletter is sent through Amazon's email service from newsletter@aicraft.iitkgp.ac.in. It carries no tracking images, and its links are not rewritten to count clicks. If mail to an address bounces for good, or is reported as spam, Amazon tells the site and nothing more is sent to it.": {
    as: "নিউজলেটাৰ Amazon-ৰ ইমেইল সেৱাৰ জৰিয়তে newsletter@aicraft.iitkgp.ac.in-ৰ পৰা পঠিওৱা হয়। ইয়াত কোনো ট্ৰেকিং ছবি নাথাকে, আৰু ক্লিক গণনা কৰিবলৈ ইয়াৰ লিংকবোৰ পুনৰ লিখা নহয়। কোনো ঠিকনালৈ পঠিওৱা মেইল যদি স্থায়ীভাৱে ঘূৰি আহে, বা তাক স্পাম বুলি জনোৱা হয়, তেন্তে Amazon-এ ৱেবছাইটটোক জনায় আৰু সেই ঠিকনালৈ আৰু একো পঠিওৱা নহয়।",
    brx: "खौरां लाइजामखौ newsletter@aicraft.iitkgp.ac.in निफ्राय Amazon नि इमेइल सारभिसनि गेजेरजों हरजायो। बेयाव नोजोर लाखिग्रा जेबो सावगारि गैया, आरो क्लिक सानो थाखाय बेनि लिंकफोरखौ फिन लिरजाया। मोनसे थंआव हरनाय मेइलआ माब्लाबो थांफोनो हाया होन्ना फिन फैयोब्ला, एबा बेखौ जांक महरै फोरमायनाय जायोब्ला, Amazon आ वेबसाइटखौ मिथिहोयो आरो बै थंआव आरो जेबो हरजालिया।",
    doi: "न्यूजलैटर newsletter@aicraft.iitkgp.ac.in थमां Amazon दी ई-मेल सेवा राहें भेजेआ जंदा ऐ। इस च कोई ट्रैकिंग चित्र नेईं होंदा, ते क्लिकें दी गिनती लेई इसदे लिंक बदले नेईं जंदे। जेकर कुसै पते पर भेजी गेदी मेल पक्के तौर पर बापस आई जंदी ऐ, जां उसी स्पैम दस्सेआ जंदा ऐ, तां Amazon साइट गी दसदा ऐ ते उस पते पर होर किश नेईं भेजेआ जंदा।",
    gu: "ન્યૂઝલેટર Amazon ની ઈમેલ સેવા દ્વારા newsletter@aicraft.iitkgp.ac.in પરથી મોકલવામાં આવે છે. તેમાં કોઈ ટ્રેકિંગ ચિત્રો નથી, અને ક્લિક ગણવા માટે તેમાંની કોઈ લિંક ફરીથી લખવામાં આવતી નથી. જો કોઈ સરનામે મોકલેલો મેઇલ કાયમ માટે પાછો ફરે, અથવા તેની સ્પામ તરીકે જાણ કરવામાં આવે, તો Amazon સાઇટને જણાવે છે અને તે સરનામે આગળ કંઈ મોકલવામાં આવતું નથી.",
    kn: "ಸುದ್ದಿಪತ್ರವನ್ನು Amazon ಸಂಸ್ಥೆಯ ಇಮೇಲ್ ಸೇವೆಯ ಮೂಲಕ newsletter@aicraft.iitkgp.ac.in ವಿಳಾಸದಿಂದ ಕಳುಹಿಸಲಾಗುತ್ತದೆ. ಇದರಲ್ಲಿ ಯಾವುದೇ ಟ್ರ್ಯಾಕಿಂಗ್ ಚಿತ್ರಗಳು ಇರುವುದಿಲ್ಲ, ಮತ್ತು ಕ್ಲಿಕ್‌ಗಳನ್ನು ಎಣಿಸಲು ಇದರ ಲಿಂಕ್‌ಗಳನ್ನು ಬದಲಿಸಿ ಬರೆಯಲಾಗುವುದಿಲ್ಲ. ಯಾವುದಾದರೂ ವಿಳಾಸಕ್ಕೆ ಕಳುಹಿಸಿದ ಮೇಲ್ ಶಾಶ್ವತವಾಗಿ ಹಿಂತಿರುಗಿದರೆ, ಅಥವಾ ಅದನ್ನು ಸ್ಪ್ಯಾಮ್ ಎಂದು ವರದಿ ಮಾಡಿದರೆ, Amazon ಸಂಸ್ಥೆ ಜಾಲತಾಣಕ್ಕೆ ತಿಳಿಸುತ್ತದೆ ಮತ್ತು ಆ ವಿಳಾಸಕ್ಕೆ ಇನ್ನು ಏನನ್ನೂ ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ.",
    kok: "न्यूजलेटर Amazon च्या ईमेल सेवे वरवीं newsletter@aicraft.iitkgp.ac.in ह्या पत्त्यावयल्यान धाडटात. तातूंत खंयचींच ट्रॅकिंग चित्रां नासतात, आनी क्लिक मेजपा खातीर ताच्यो लिंको बदलनात. एखाद्या पत्त्यार धाडिल्लो ईमेल कायमचो परत आयलो, वा तो स्पॅम म्हूण कळयलो, जाल्यार Amazon संकेतथळाक कळयता आनी त्या पत्त्यार हे उपरांत कांयच धाडनात.",
    ks: "نیوز لیٹر چھُ newsletter@aicraft.iitkgp.ac.in پؠٹھٕ Amazon ہٕنٛزِ ای میل خدمتہِ ذریعہٕ سوزنہٕ یِوان۔ امہِ منٛز چھےٚ نہٕ کانٛہہ ٹریکنگ تصویرہٕ، تہٕ امِکؠ لِنک چھِنہٕ کلِک گنٛزرنہٕ خٲطرٕ بدلاونہٕ یِوان۔ اگر کُنہِ پتس پؠٹھ سوزنہٕ آمُت پٲغام ہمیشہ خٲطرٕ واپس یِیہِ، یا سپیم پٲٹھؠ رپورٹ کرنہٕ یِیہِ، تیٚلہِ چھُ Amazon سایٹس خبر دِوان تہٕ تتھ پتس پؠٹھ چھُنہٕ بیٚیہِ کینٛہہ سوزنہٕ یِوان۔",
    mai: "न्यूजलेटर Amazon क ईमेल सेवाक माध्यमसँ newsletter@aicraft.iitkgp.ac.in सँ पठाओल जाइत अछि। एहिमे कोनो ट्रैकिंग चित्र नहि रहैत अछि, आ क्लिक गनबाक लेल एकर लिंक बदलल नहि जाइत अछि। जँ कोनो पता पर पठाओल मेल स्थायी रूपसँ घुरि अबैत अछि, वा ओकरा स्पैमक रूपमे रिपोर्ट कएल जाइत अछि, तँ Amazon साइटकेँ सूचित करैत अछि आ ओहि पता पर आगाँ किछु नहि पठाओल जाइत अछि।",
    ml: "Amazon കമ്പനിയുടെ ഇമെയിൽ സേവനം വഴി newsletter@aicraft.iitkgp.ac.in എന്ന വിലാസത്തിൽനിന്നാണ് വാർത്താപത്രിക അയയ്ക്കുന്നത്. അതിൽ ട്രാക്കിങ് ചിത്രങ്ങളില്ല; ക്ലിക്കുകൾ എണ്ണാനായി അതിലെ ലിങ്കുകൾ മാറ്റിയെഴുതുന്നുമില്ല. ഒരു വിലാസത്തിലേക്കുള്ള മെയിൽ ശാശ്വതമായി തിരിച്ചുവരികയോ സ്പാം ആയി റിപ്പോർട്ട് ചെയ്യപ്പെടുകയോ ചെയ്താൽ, Amazon കമ്പനി വെബ്സൈറ്റിനെ അറിയിക്കും; പിന്നീട് ആ വിലാസത്തിലേക്ക് ഒന്നും അയയ്ക്കില്ല.",
    mni: "ꯅ꯭ꯌꯨꯖꯂꯦꯇꯔ ꯑꯁꯤ Amazon-ꯒꯤ ꯏꯃꯦꯜ ꯁꯔꯚꯤꯁꯀꯤ ꯈꯨꯠꯊꯥꯡꯗ newsletter@aicraft.iitkgp.ac.in-ꯗꯒꯤ ꯊꯥꯏ꯫ ꯃꯁꯤꯗ ꯇ꯭ꯔꯦꯛ ꯇꯧꯅꯕ ꯃꯃꯤ ꯑꯃꯠꯇ ꯌꯥꯎꯗꯦ, ꯑꯃꯁꯨꯡ ꯀ꯭ꯂꯤꯛꯀꯤ ꯃꯁꯤꯡ ꯊꯤꯅꯕ ꯃꯁꯤꯒꯤ ꯂꯤꯉ꯭ꯛꯁꯤꯡ ꯑꯃꯨꯛ ꯍꯟꯅ ꯏꯗꯦ꯫ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯗ ꯊꯥꯔꯕ ꯏꯃꯦꯜ ꯃꯇꯝ ꯆꯨꯞꯄꯒꯤ ꯑꯣꯏꯅ ꯍꯜꯂꯛꯂꯕꯗꯤ, ꯅꯠꯇ꯭ꯔꯒ ꯁ꯭ꯄꯦꯝ ꯑꯣꯏꯅ ꯔꯤꯄꯣꯔꯠ ꯇꯧꯔꯕꯗꯤ, Amazon-ꯅ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯗ ꯈꯪꯍꯟꯒꯅꯤ ꯑꯃꯁꯨꯡ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯗꯨꯗ ꯑꯇꯣꯞꯄ ꯀꯔꯤꯁꯨ ꯊꯥꯔꯣꯏ꯫",
    mr: "न्यूजलेटर Amazon च्या ईमेल सेवेद्वारे newsletter@aicraft.iitkgp.ac.in या पत्त्यावरून पाठवले जाते. त्यात कोणतीही ट्रॅकिंग चित्रे नसतात, आणि क्लिक मोजण्यासाठी त्यातील लिंक बदलल्या जात नाहीत. एखाद्या पत्त्यावर पाठवलेली मेल कायमची परत आली, किंवा ती स्पॅम म्हणून नोंदवली गेली, तर Amazon संकेतस्थळाला कळवते आणि त्या पत्त्यावर यापुढे काहीही पाठवले जात नाही.",
    ne: "न्यूजलेटर Amazon को इमेल सेवामार्फत newsletter@aicraft.iitkgp.ac.in बाट पठाइन्छ। यसमा कुनै ट्र्याकिङ चित्र हुँदैनन्, र क्लिक गन्नका लागि यसका लिङ्कहरू परिवर्तन गरिँदैनन्। कुनै ठेगानामा पठाइएको मेल स्थायी रूपमा फर्कियो, वा त्यसलाई स्प्याम भनी रिपोर्ट गरियो भने, Amazon ले वेबसाइटलाई जानकारी दिन्छ र त्यस ठेगानामा थप केही पठाइँदैन।",
    or: "ନ୍ୟୁଜଲେଟର Amazon-ର ଇମେଲ ସେବା ମାଧ୍ୟମରେ newsletter@aicraft.iitkgp.ac.in ଠିକଣାରୁ ପଠାଯାଏ। ଏଥିରେ କୌଣସି ଟ୍ରାକିଂ ଚିତ୍ର ନଥାଏ, ଏବଂ କ୍ଲିକ ଗଣିବା ପାଇଁ ଏହାର ଲିଙ୍କଗୁଡ଼ିକୁ ବଦଳାଇ ଲେଖାଯାଏ ନାହିଁ। କୌଣସି ଠିକଣାକୁ ପଠାଯାଇଥିବା ମେଲ ସ୍ଥାୟୀ ଭାବେ ଫେରିଆସିଲେ, ବା ସ୍ପାମ ଭାବେ ରିପୋର୍ଟ କରାଗଲେ, Amazon ୱେବସାଇଟକୁ ଜଣାଏ ଏବଂ ସେହି ଠିକଣାକୁ ଆଉ କିଛି ପଠାଯାଏ ନାହିଁ।",
    pa: "ਨਿਊਜ਼ਲੈਟਰ Amazon ਦੀ ਈਮੇਲ ਸੇਵਾ ਰਾਹੀਂ newsletter@aicraft.iitkgp.ac.in ਤੋਂ ਭੇਜਿਆ ਜਾਂਦਾ ਹੈ। ਇਸ ਵਿੱਚ ਕੋਈ ਟਰੈਕਿੰਗ ਤਸਵੀਰਾਂ ਨਹੀਂ ਹੁੰਦੀਆਂ, ਅਤੇ ਕਲਿੱਕ ਗਿਣਨ ਲਈ ਇਸ ਦੇ ਲਿੰਕ ਦੁਬਾਰਾ ਨਹੀਂ ਲਿਖੇ ਜਾਂਦੇ। ਜੇ ਕਿਸੇ ਪਤੇ ’ਤੇ ਭੇਜੀ ਮੇਲ ਪੱਕੇ ਤੌਰ ’ਤੇ ਵਾਪਸ ਆ ਜਾਵੇ, ਜਾਂ ਉਸ ਨੂੰ ਸਪੈਮ ਵਜੋਂ ਰਿਪੋਰਟ ਕੀਤਾ ਜਾਵੇ, ਤਾਂ Amazon ਸਾਈਟ ਨੂੰ ਦੱਸਦਾ ਹੈ ਅਤੇ ਉਸ ਪਤੇ ’ਤੇ ਅੱਗੇ ਕੁਝ ਨਹੀਂ ਭੇਜਿਆ ਜਾਂਦਾ।",
    sa: "वार्तापत्रं newsletter@aicraft.iitkgp.ac.in इत्यस्मात् Amazon इत्यस्य ई-पत्र-सेवया प्रेष्यते। तस्मिन् अनुसरण-चित्राणि न सन्ति, क्लिकानां गणनाय तस्य लिङ्कानि च न पुनर्लिख्यन्ते। यदि कस्मिंश्चित् सङ्केते प्रेषितम् ई-पत्रं स्थायिरूपेण प्रत्यागच्छति, अवाञ्छितम् इति निवेद्यते वा, तर्हि Amazon जालस्थानं सूचयति, तस्मिन् सङ्केते अतः परं किमपि न प्रेष्यते च।",
    sat: "ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱫᱚ Amazon ᱨᱮᱭᱟᱜ ᱤᱢᱮᱞ ᱥᱮᱵᱟ ᱛᱮ newsletter@aicraft.iitkgp.ac.in ᱠᱷᱚᱱ ᱠᱩᱞᱚᱜᱼᱟ᱾ ᱱᱚᱣᱟ ᱨᱮ ᱡᱟᱦᱟᱸ ᱴᱨᱮᱠᱤᱝ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱹᱱᱩᱜᱼᱟ, ᱟᱨ ᱠᱞᱤᱠ ᱞᱮᱠᱷᱟ ᱞᱟᱹᱜᱤᱫ ᱱᱚᱣᱟ ᱨᱮᱭᱟᱜ ᱡᱚᱱᱚᱲᱠᱚ ᱵᱟᱝ ᱵᱚᱫᱚᱞᱚᱜᱼᱟ᱾ ᱡᱩᱫᱤ ᱢᱤᱫ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱨᱮ ᱠᱩᱞ ᱟᱠᱟᱱ ᱢᱮᱞ ᱡᱟᱣᱜᱮ ᱞᱟᱹᱜᱤᱫ ᱨᱩᱣᱟᱹᱲᱚᱜᱼᱟ, ᱥᱮ ᱚᱱᱟ ᱥᱯᱟᱢ ᱢᱮᱱᱛᱮ ᱞᱟᱹᱭᱚᱜᱼᱟ, ᱮᱱᱠᱷᱟᱱ Amazon ᱫᱚ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱴᱷᱮᱱ ᱞᱟᱹᱭᱟᱭ ᱟᱨ ᱚᱱᱟ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱨᱮ ᱟᱨᱦᱚᱸ ᱪᱮᱫ ᱦᱚᱸ ᱵᱟᱝ ᱠᱩᱞᱚᱜᱼᱟ᱾",
    sd: "نيوز ليٽر Amazon جي اي ميل خدمت ذريعي newsletter@aicraft.iitkgp.ac.in تان موڪليو وڃي ٿو. ان ۾ ٽريڪنگ جي ڪا تصوير ناهي، ۽ ڪلڪ ڳڻڻ لاءِ ان جون لنڪون بدلايون نٿيون وڃن. جيڪڏهن ڪنهن پتي تي موڪليل اي ميل مستقل طور واپس اچي، يا ان کي اسپام طور رپورٽ ڪيو وڃي، ته Amazon سائيٽ کي ٻڌائي ٿو ۽ ان پتي تي وڌيڪ ڪجھ به نٿو موڪليو وڃي.",
    ta: "செய்தி மடல், Amazon நிறுவனத்தின் மின்னஞ்சல் சேவை மூலம் newsletter@aicraft.iitkgp.ac.in என்ற முகவரியிலிருந்து அனுப்பப்படுகிறது. அதில் பின்தொடர்வதற்கான படங்கள் எதுவும் இல்லை; சொடுக்குகளை எண்ணுவதற்காக அதன் இணைப்புகள் மாற்றி எழுதப்படுவதில்லை. ஒரு முகவரிக்கு அனுப்பப்படும் அஞ்சல் நிரந்தரமாகத் திரும்பி வந்தாலோ, குப்பை அஞ்சல் எனப் புகாரளிக்கப்பட்டாலோ, Amazon நிறுவனம் அதைத் தளத்துக்குத் தெரிவிக்கிறது; அந்த முகவரிக்கு மேற்கொண்டு எதுவும் அனுப்பப்படுவதில்லை.",
    te: "వార్తాలేఖ Amazon సంస్థకు చెందిన ఈమెయిల్ సేవ ద్వారా newsletter@aicraft.iitkgp.ac.in చిరునామా నుండి పంపబడుతుంది. అందులో ట్రాకింగ్ చిత్రాలు ఏవీ ఉండవు; క్లిక్‌లను లెక్కించడానికి దాని లింక్‌లను మార్చి రాయరు. ఒక చిరునామాకు పంపిన మెయిల్ శాశ్వతంగా తిరిగి వచ్చినా, లేదా దానిని జంక్‌గా ఫిర్యాదు చేసినా, Amazon సంస్థ ఆ విషయాన్ని వెబ్‌సైట్‌కు తెలియజేస్తుంది; ఆ చిరునామాకు ఇకపై ఏదీ పంపబడదు.",
    ur: "نیوز لیٹر Amazon کی ای میل خدمت کے ذریعے newsletter@aicraft.iitkgp.ac.in سے بھیجا جاتا ہے۔ اس میں ٹریکنگ کی کوئی تصویر نہیں ہوتی، اور کلک گننے کے لیے اس کے لنک بدلے نہیں جاتے۔ اگر کسی پتے پر بھیجی گئی میل مستقل طور پر واپس آ جائے، یا اسے اسپام کے طور پر رپورٹ کیا جائے، تو Amazon سائٹ کو بتا دیتا ہے اور اس پتے پر مزید کچھ نہیں بھیجا جاتا۔"
  },
  "When you leave, your record is kept, marked as left, so that you are not added back by mistake. At present it still holds the details above.": {
    as: "আপুনি নিউজলেটাৰ বন্ধ কৰিলে আপোনাৰ অভিলেখটো ৰখা হয়, আৰু তাত নিউজলেটাৰ বন্ধ কৰা বুলি চিহ্নিত কৰা থাকে, যাতে ভুলতে আপোনাক পুনৰ তালিকাত অন্তৰ্ভুক্ত কৰা নহয়। বৰ্তমান তাত এতিয়াও ওপৰৰ বিৱৰণবোৰ থাকে।",
    brx: "नोंथांआ खौरां लाइजाम बन्द खालामब्ला, नोंथांनि रेबगान्थिखौ बन्द खालामनाय महरै चिन होनानै लाखिजायो, जाहाथे नोंथांखौ गोरोन्थिजों फिन दाजाबजाया। दानो बेयाव दाबो सायाव फोरमायनाय गुदि-खिथाफोर दं।",
    doi: "जदूं तुस न्यूजलैटर बंद करदे ओ, तां तुंदा रिकार्ड न्यूजलैटर बंद होने दे निशान कन्नै रक्खेआ जंदा ऐ, तां जे तुसेंगी गलती कन्नै फ्ही सूची च नेईं जोड़ेआ जा। इस बेल्लै इस च उप्पर दस्सेआ गेदा ब्यौरा अजें बी मजूद ऐ।",
    gu: "જ્યારે તમે ન્યૂઝલેટર બંધ કરો છો, ત્યારે તમારો અભિલેખ રાખવામાં આવે છે અને તેના પર ન્યૂઝલેટર બંધ કર્યાનું ચિહ્ન મૂકવામાં આવે છે, જેથી ભૂલથી તમને ફરી ઉમેરવામાં ન આવે. હાલમાં તે હજુ પણ ઉપરની વિગતો ધરાવે છે.",
    kn: "ನೀವು ಸುದ್ದಿಪತ್ರವನ್ನು ನಿಲ್ಲಿಸಿದಾಗ, ನಿಮ್ಮನ್ನು ತಪ್ಪಾಗಿ ಮತ್ತೆ ಪಟ್ಟಿಗೆ ಸೇರಿಸದಂತೆ, ನೀವು ಸುದ್ದಿಪತ್ರವನ್ನು ನಿಲ್ಲಿಸಿದ್ದೀರಿ ಎಂದು ಗುರುತಿಸಿ ನಿಮ್ಮ ದಾಖಲೆಯನ್ನು ಇರಿಸಿಕೊಳ್ಳಲಾಗುತ್ತದೆ. ಸದ್ಯಕ್ಕೆ ಅದರಲ್ಲಿ ಮೇಲೆ ತಿಳಿಸಿದ ವಿವರಗಳು ಇನ್ನೂ ಇರುತ್ತವೆ.",
    kok: "तुमी न्यूजलेटर बंद करतात तेन्ना तुमची नोंद दवरतात, आनी तुमी न्यूजलेटर बंद केलां अशी खूण तिचेर करतात, जाका लागून तुमी चुकून परत वळेरेंत जोडले वचचे नात. सद्या तिच्यांत वयर दिल्लो तपशील अजूनय आसा.",
    ks: "ییٚلہِ تُہؠ نیوز لیٹر بنٛد کٔرِو، تیٚلہِ چھُ تُہُنٛد ریکارڈ نیوز لیٹر بنٛد کرنُک نشان لٲگِتھ تھاونہٕ یِوان، تاکہِ تُہؠ غلطی سٟتؠ بیٚیہِ فہرستس منٛز شٲمل نہٕ گٔژھِو۔ وُنی چھےٚ امہِ منٛز ہیٚرِ کَنہِ دِنہٕ آمٕژ تفصیلات موجود روزان۔",
    mai: "न्यूजलेटर बन्न कएला पर अहाँक अभिलेख राखल जाइत अछि, आ ओहि पर चिह्नित रहैत अछि जे न्यूजलेटर बन्न कऽ देल गेल अछि, जाहिसँ अहाँकेँ भूलसँ फेर सूचीमे नहि जोड़ल जाय। एखन ओहिमे ऊपर देल विवरण बनल रहैत अछि।",
    ml: "നിങ്ങൾ വാർത്താപത്രിക നിർത്തുമ്പോൾ, അബദ്ധത്തിൽ നിങ്ങളെ വീണ്ടും ചേർക്കാതിരിക്കാൻ, നിങ്ങളുടെ രേഖ വാർത്താപത്രിക നിർത്തിയതായി അടയാളപ്പെടുത്തി സൂക്ഷിക്കും. നിലവിൽ മുകളിൽ പറഞ്ഞ വിവരങ്ങൾ ഇപ്പോഴും അതിലുണ്ട്.",
    mni: "ꯑꯗꯣꯝꯅ ꯅ꯭ꯌꯨꯖꯂꯦꯇꯔ ꯊꯤꯡꯂꯕꯗꯤ, ꯑꯔꯥꯟꯅ ꯑꯗꯣꯝꯕꯨ ꯄꯔꯦꯡꯗ ꯑꯃꯨꯛ ꯍꯟꯅ ꯍꯥꯄꯆꯤꯟꯗꯅꯕ, ꯑꯗꯣꯝꯒꯤ ꯔꯦꯀꯣꯔꯗ ꯑꯗꯨ ꯊꯤꯡꯈꯤꯕ ꯑꯣꯏꯅ ꯃꯥꯔꯛ ꯇꯧꯗꯨꯅ ꯊꯝꯃꯤ꯫ ꯍꯧꯖꯤꯛꯇꯗꯤ ꯃꯁꯤꯗ ꯃꯊꯛꯇ ꯍꯥꯏꯔꯕ ꯑꯀꯨꯞꯄ ꯃꯔꯣꯜꯁꯤꯡ ꯑꯗꯨ ꯍꯧꯖꯤꯛꯁꯨ ꯌꯥꯎꯔꯤ꯫",
    mr: "आपण न्यूजलेटर बंद केल्यावर आपली नोंद ठेवली जाते, आणि आपण न्यूजलेटर बंद केले आहे अशी खूण तिच्यावर केली जाते, जेणेकरून आपल्याला चुकून पुन्हा यादीत जोडले जाऊ नये. सध्या तिच्यात वर दिलेले तपशील अजूनही असतात.",
    ne: "तपाईंले न्यूजलेटर बन्द गर्दा तपाईंको अभिलेख न्यूजलेटर बन्द गरिएको भनी चिह्नित गरेर राखिन्छ, ताकि तपाईंलाई भुलवश फेरि सूचीमा नथपियोस्। हाल त्यसमा माथिका विवरणहरू अझै रहन्छन्।",
    or: "ଆପଣ ନ୍ୟୁଜଲେଟର ବନ୍ଦ କଲେ, ଆପଣଙ୍କ ଅଭିଲେଖକୁ ନ୍ୟୁଜଲେଟର ବନ୍ଦ କରିଥିବା ଭାବେ ଚିହ୍ନିତ କରି ରଖାଯାଏ, ଯାହାଦ୍ୱାରା ଆପଣଙ୍କୁ ଭୁଲରେ ପୁଣି ତାଲିକାରେ ଯୋଡ଼ାଯିବ ନାହିଁ। ବର୍ତ୍ତମାନ ଏଥିରେ ତଥାପି ଉପରୋକ୍ତ ବିବରଣୀ ରହିଛି।",
    pa: "ਜਦੋਂ ਤੁਸੀਂ ਨਿਊਜ਼ਲੈਟਰ ਬੰਦ ਕਰਦੇ ਹੋ, ਤਾਂ ਤੁਹਾਡਾ ਰਿਕਾਰਡ ਨਿਊਜ਼ਲੈਟਰ ਬੰਦ ਕਰਨ ਦੇ ਨਿਸ਼ਾਨ ਨਾਲ ਰੱਖਿਆ ਜਾਂਦਾ ਹੈ, ਤਾਂ ਜੋ ਤੁਹਾਨੂੰ ਗ਼ਲਤੀ ਨਾਲ ਮੁੜ ਸ਼ਾਮਲ ਨਾ ਕੀਤਾ ਜਾਵੇ। ਇਸ ਸਮੇਂ ਇਸ ਵਿੱਚ ਅਜੇ ਵੀ ਉੱਪਰ ਦਿੱਤੇ ਵੇਰਵੇ ਮੌਜੂਦ ਹਨ।",
    sa: "यदा भवान् वार्तापत्रं स्थगयति, तदा भवदीयः अभिलेखः वार्तापत्रं स्थगितम् इति चिह्नितः रक्ष्यते, येन भवान् प्रमादेन पुनः सूच्यां न योज्येत। अधुना तस्मिन् उपरिलिखितं विवरणम् अद्यापि तिष्ठति।",
    sat: "ᱟᱢ ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱵᱚᱸᱫᱚ ᱠᱷᱟᱱ ᱟᱢᱟᱜ ᱨᱮᱠᱟᱸᱰ ᱫᱚᱦᱚᱜᱼᱟ, ᱟᱨ ᱚᱱᱟ ᱨᱮ ᱵᱚᱸᱫᱚ ᱢᱮᱱᱛᱮ ᱪᱤᱱᱦᱟᱹᱣ ᱟᱠᱟᱱᱟ, ᱡᱮᱢᱚᱱ ᱵᱷᱩᱞ ᱛᱮ ᱟᱢᱟᱜ ᱧᱩᱛᱩᱢ ᱫᱚᱦᱲᱟ ᱥᱩᱪᱤ ᱨᱮ ᱵᱟᱝ ᱥᱮᱞᱮᱫᱚᱜᱼᱟ᱾ ᱱᱤᱛ ᱫᱚ ᱚᱱᱟ ᱨᱮ ᱪᱮᱛᱟᱱ ᱨᱮ ᱞᱟᱹᱭ ᱟᱠᱟᱱ ᱵᱤᱵᱨᱚᱬ ᱱᱤᱛ ᱦᱚᱸ ᱢᱮᱱᱟᱜᱼᱟ᱾",
    sd: "جڏهن توهان نيوز ليٽر بند ڪريو ٿا، ته توهان جو رڪارڊ رکيو وڃي ٿو ۽ ان تي نشان لڳايو وڃي ٿو ته توهان نيوز ليٽر بند ڪيو آهي، ته جيئن توهان کي غلطيءَ سان ٻيهر فهرست ۾ شامل نه ڪيو وڃي. هن وقت ان ۾ اڃا به مٿي ڏنل تفصيل موجود آهن.",
    ta: "நீங்கள் செய்தி மடலை நிறுத்தும்போது, தவறுதலாக நீங்கள் மீண்டும் சேர்க்கப்படாமல் இருப்பதற்காக, உங்கள் பதிவு, செய்தி மடலை நிறுத்தியதாகக் குறிக்கப்பட்டு வைத்திருக்கப்படுகிறது. தற்போது, மேலே கூறப்பட்ட விவரங்கள் அதில் இன்னும் உள்ளன.",
    te: "మీరు వార్తాలేఖను ఆపివేసినప్పుడు, పొరపాటున మిమ్మల్ని మళ్ళీ చేర్చకుండా ఉండేందుకు, మీ రికార్డును వార్తాలేఖను ఆపివేసినట్లు గుర్తించి ఉంచుతారు. ప్రస్తుతం అందులో పైన పేర్కొన్న వివరాలు ఇంకా ఉన్నాయి.",
    ur: "جب آپ نیوز لیٹر بند کرتے ہیں تو آپ کا ریکارڈ رکھا جاتا ہے اور اس پر نشان لگا دیا جاتا ہے کہ آپ نے نیوز لیٹر بند کر دیا ہے، تاکہ آپ کو غلطی سے دوبارہ فہرست میں شامل نہ کیا جائے۔ فی الحال اس میں اوپر دی گئی تفصیلات اب بھی موجود ہیں۔"
  },
  "Messages and event registrations": {
    as: "বাৰ্তা আৰু অনুষ্ঠানৰ পঞ্জীয়ন",
    brx: "लाइजाम आरो हाबाफारिनि रेबथुमनायफोर",
    doi: "सनेहे ते कार्यक्रम पंजीकरण",
    gu: "સંદેશા અને કાર્યક્રમ માટેની નોંધણીઓ",
    kn: "ಸಂದೇಶಗಳು ಮತ್ತು ಕಾರ್ಯಕ್ರಮ ನೋಂದಣಿಗಳು",
    kok: "संदेश आनी कार्यक्रमांची नोंदणी",
    ks: "پٲغام تہٕ تقریبن خٲطرٕ رجسٹریشنہٕ",
    mai: "संदेश आ कार्यक्रम पंजीकरण",
    ml: "സന്ദേശങ്ങളും പരിപാടി രജിസ്ട്രേഷനുകളും",
    mni: "ꯄꯥꯎꯖꯦꯜꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯊꯧꯔꯝꯒꯤ ꯔꯦꯖꯤꯁ꯭ꯇ꯭ꯔꯦꯁꯟꯁꯤꯡ",
    mr: "संदेश आणि कार्यक्रम नोंदणी",
    ne: "सन्देश र कार्यक्रम दर्ता",
    or: "ବାର୍ତ୍ତା ଏବଂ କାର୍ଯ୍ୟକ୍ରମ ପଞ୍ଜୀକରଣ",
    pa: "ਸੁਨੇਹੇ ਅਤੇ ਸਮਾਗਮਾਂ ਲਈ ਰਜਿਸਟ੍ਰੇਸ਼ਨਾਂ",
    sa: "सन्देशाः कार्यक्रम-पञ्जीकरणानि च",
    sat: "ᱠᱷᱚᱵᱚᱨᱠᱚ ᱟᱨ ᱜᱷᱚᱴᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱨᱮᱡᱤᱥᱴᱨᱮᱥᱚᱱᱠᱚ",
    sd: "پيغام ۽ تقريبن لاءِ رجسٽريشن",
    ta: "செய்திகளும் நிகழ்வுப் பதிவுகளும்",
    te: "సందేశాలు మరియు కార్యక్రమ నమోదులు",
    ur: "پیغامات اور تقریبات کے اندراج"
  },
  "The contact form stores your name, email address and message, any organisation, phone number and subject you add, and the internet address and browser you used. An automatic check scores each message for spam. Messages are read by the Centre's editors in the site's own inbox; the form sends no email.": {
    as: "যোগাযোগৰ প্ৰপত্ৰখনে আপোনাৰ নাম, ইমেইল ঠিকনা আৰু বাৰ্তা, আপুনি যোগ কৰা যিকোনো প্ৰতিষ্ঠান, টেলিফোন নম্বৰ আৰু বিষয়, আৰু আপুনি ব্যৱহাৰ কৰা ইণ্টাৰনেট ঠিকনা আৰু ব্ৰাউজাৰ সংৰক্ষণ কৰে। এটা স্বয়ংক্ৰিয় পৰীক্ষাই প্ৰতিটো বাৰ্তাক স্পাম হোৱাৰ সম্ভাৱনা অনুসৰি নম্বৰ দিয়ে। কেন্দ্ৰৰ সম্পাদকসকলে ৱেবছাইটটোৰ নিজা ইনবক্সত বাৰ্তাবোৰ পঢ়ে; প্ৰপত্ৰখনে কোনো ইমেইল নপঠিয়ায়।",
    brx: "फोनांजाब फर्मआ नोंथांनि मुं, इमेइल थं आरो लाइजाम, नोंथांआ दाजाबनाय जायखि आफाद, टेलिफोन नम्बर आरो आयदा, आरो नोंथांआ बाहायनाय इन्टारनेट थं आरो ब्राउजार लाखियो। मोनसे आनजादआ गावनो गाव मोनफ्रोम लाइजामनो जांक जानायनि अनजिमा होयो। लाइजामफोरखौ मिरुनि सुजुगिरिफोरा वेबसाइटनि गावनि इनबक्सआव फरायो; फर्मआ जेबो इमेइल हरा।",
    doi: "राबता फार्म तुंदा नां, ई-मेल पता ते सनेहा, जेकर तुस जोड़दे ओ तां संस्था, टैलीफोन नंबर ते विशे, ते तुंदे पासेआ बरतेआ गेदा इंटरनेट पता ते ब्राउजर रखदा ऐ। अपने आप होने आह्ली इक जांच हर सनेहे गी स्पैम लेई नंबर दिंदी ऐ। सनेहे केंदर दे संपादक साइट दे अपने इनबाक्स च पढ़दे न; फार्म कोई ई-मेल नेईं भेजदा।",
    gu: "સંપર્ક ફોર્મ તમારું નામ, ઈમેલ સરનામું અને સંદેશ, તમે ઉમેરો તે કોઈ પણ સંસ્થા, ફોન નંબર અને વિષય, તથા તમે વાપરેલું ઇન્ટરનેટ સરનામું અને બ્રાઉઝર સાચવે છે. એક સ્વચાલિત તપાસ દરેક સંદેશને સ્પામની દૃષ્ટિએ ગુણ આપે છે. સંદેશા કેન્દ્રના સંપાદકો દ્વારા સાઇટના પોતાના ઇનબોક્સમાં વાંચવામાં આવે છે; ફોર્મ કોઈ ઈમેલ મોકલતું નથી.",
    kn: "ಸಂಪರ್ಕ ನಮೂನೆಯು ನಿಮ್ಮ ಹೆಸರು, ಇಮೇಲ್ ವಿಳಾಸ ಮತ್ತು ಸಂದೇಶ, ನೀವು ಸೇರಿಸುವ ಯಾವುದೇ ಸಂಸ್ಥೆ, ದೂರವಾಣಿ ಸಂಖ್ಯೆ ಮತ್ತು ವಿಷಯ, ಹಾಗೂ ನೀವು ಬಳಸಿದ ಇಂಟರ್ನೆಟ್ ಪ್ರೋಟೋಕಾಲ್ ವಿಳಾಸ ಮತ್ತು ಬ್ರೌಸರ್ — ಇವುಗಳನ್ನು ಉಳಿಸುತ್ತದೆ. ಸ್ವಯಂಚಾಲಿತ ಪರಿಶೀಲನೆಯೊಂದು ಪ್ರತಿ ಸಂದೇಶಕ್ಕೂ ಸ್ಪ್ಯಾಮ್ ದೃಷ್ಟಿಯಿಂದ ಅಂಕ ನೀಡುತ್ತದೆ. ಕೇಂದ್ರದ ಸಂಪಾದಕರು ಸಂದೇಶಗಳನ್ನು ಜಾಲತಾಣದ ಸ್ವಂತ ಇನ್‌ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಓದುತ್ತಾರೆ; ನಮೂನೆ ಯಾವುದೇ ಇಮೇಲ್ ಕಳುಹಿಸುವುದಿಲ್ಲ.",
    kok: "संपर्क फॉर्म तुमचें नांव, ईमेल पत्तो आनी संदेश, तुमी जोडटात ती खंयचीय संस्था, दूरध्वनी क्रमांक आनी विशय, तशेंच तुमी वापरिल्लो इंटरनेट पत्तो आनी ब्राउझर सांबाळून दवरता. एक स्वयंचलीत तपासणी दरेक संदेशाक स्पॅमाच्या नदरेन गूण दिता. केंद्राचे संपादक संदेश संकेतथळाच्या स्वताच्या इनबॉक्सांत वाचतात; फॉर्म खंयचोच ईमेल धाडना.",
    ks: "رٲبطہٕ فارم چھُ تُہُنٛد ناو، ای میل پتہٕ تہٕ پٲغام، تہٕ کانٛہہ ادارہٕ، ٹیلی فون نمبر تہٕ موضوع یِم تُہؠ شٲمل کٔرِو، تہٕ سُہ انٹرنیٹ پتہٕ تہٕ براؤزر یُس تۄہہ استعمال کوٚرمُت چھُو، محفوظ تھاوان۔ اکھ خودکار جانچ چھےٚ ہر پٲغامس سپیم خٲطرٕ سکور دِوان۔ مرکزٕکؠ ایڈیٹر چھِ پٲغام سایٹٕکِس پنٕنِس اِن باکسس منٛز پران؛ فارم چھُنہٕ کانٛہہ ای میل سوزان۔",
    mai: "संपर्क फार्म अहाँक नाम, ईमेल पता आ संदेश, अहाँक जोड़ल कोनो संस्था, टेलीफोन नंबर आ विषय, आ अहाँक उपयोग कएल इंटरनेट पता आ ब्राउजर रखैत अछि। एकटा स्वचालित जाँच प्रत्येक संदेशकेँ स्पैमक दृष्टिसँ स्कोर दैत अछि। संदेश केंद्रक संपादक साइटक अपन इनबॉक्समे पढ़ैत छथि; फार्म कोनो ईमेल नहि पठबैत अछि।",
    ml: "ബന്ധപ്പെടൽ ഫോം നിങ്ങളുടെ പേര്, ഇമെയിൽ വിലാസം, സന്ദേശം എന്നിവയും, നിങ്ങൾ ചേർക്കുന്ന സ്ഥാപനമോ ടെലിഫോൺ നമ്പറോ വിഷയമോ ഉണ്ടെങ്കിൽ അവയും, നിങ്ങൾ ഉപയോഗിച്ച ഇന്റർനെറ്റ് പ്രോട്ടോക്കോൾ വിലാസവും ബ്രൗസറും സൂക്ഷിക്കുന്നു. ഒരു സ്വയംപ്രവർത്തിത പരിശോധന ഓരോ സന്ദേശത്തിനും സ്പാം ആകാനുള്ള സാധ്യതയ്ക്ക് ഒരു സ്കോർ നൽകുന്നു. വെബ്സൈറ്റിന്റെ സ്വന്തം ഇൻബോക്സിൽ കേന്ദ്രത്തിലെ എഡിറ്റർമാരാണ് സന്ദേശങ്ങൾ വായിക്കുന്നത്; ഫോം ഒരു ഇമെയിലും അയയ്ക്കുന്നില്ല.",
    mni: "ꯄꯥꯎ ꯐꯥꯎꯅꯕꯒꯤ ꯐꯣꯔꯝꯅ ꯑꯗꯣꯝꯒꯤ ꯃꯃꯤꯡ, ꯏꯃꯦꯜ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯁꯨꯡ ꯄꯥꯎꯖꯦꯜ, ꯑꯗꯣꯝꯅ ꯍꯥꯄꯆꯤꯟꯂꯕ ꯀꯥꯡꯂꯨꯞ, ꯇꯦꯂꯤꯐꯣꯟ ꯅꯝꯕꯔ ꯑꯃꯁꯨꯡ ꯍꯤꯔꯝ ꯑꯃꯍꯦꯛꯇ, ꯑꯃꯁꯨꯡ ꯑꯗꯣꯝꯅ ꯁꯤꯖꯤꯟꯅꯈꯤꯕ ꯏꯟꯇꯔꯅꯦꯠ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯁꯨꯡ ꯕ꯭ꯔꯥꯎꯖꯔ ꯊꯝꯃꯤ꯫ ꯃꯁꯥ ꯃꯊꯟꯇ ꯌꯦꯡꯕ ꯑꯃꯅ ꯄꯥꯎꯖꯦꯜ ꯈꯨꯗꯤꯡꯃꯛꯇ ꯁ꯭ꯄꯦꯝꯒꯤ ꯁ꯭ꯀꯣꯔ ꯄꯤꯏ꯫ ꯀꯦꯟꯗ꯭ꯔꯒꯤ ꯑꯦꯗꯤꯇꯔꯁꯤꯡꯅ ꯄꯥꯎꯖꯦꯜꯁꯤꯡ ꯑꯁꯤ ꯋꯦꯕꯁꯥꯏꯠ ꯃꯁꯥꯃꯛꯀꯤ ꯏꯟꯕꯣꯛꯁꯇ ꯄꯥꯏ; ꯐꯣꯔꯝ ꯑꯁꯤꯅ ꯏꯃꯦꯜ ꯑꯃꯠꯇ ꯊꯥꯗꯦ꯫",
    mr: "संपर्क फॉर्म आपले नाव, ईमेल पत्ता आणि संदेश, आपण जोडलेली कोणतीही संस्था, दूरध्वनी क्रमांक आणि विषय, तसेच आपण वापरलेला इंटरनेट पत्ता आणि ब्राउझर जतन करतो. एक स्वयंचलित तपासणी प्रत्येक संदेशाला स्पॅमच्या दृष्टीने गुण देते. केंद्राचे संपादक संदेश संकेतस्थळाच्या स्वतःच्या इनबॉक्समध्ये वाचतात; फॉर्म कोणताही ईमेल पाठवत नाही.",
    ne: "सम्पर्क फारमले तपाईंको नाम, इमेल ठेगाना र सन्देश, तपाईंले थप्नुभएको कुनै पनि संस्था, टेलिफोन नम्बर र विषय, अनि तपाईंले प्रयोग गरेको इन्टरनेट ठेगाना र ब्राउजर राख्छ। एउटा स्वचालित जाँचले स्प्यामको दृष्टिले हरेक सन्देशलाई स्कोर दिन्छ। सन्देशहरू केन्द्रका सम्पादकहरूले वेबसाइटको आफ्नै इनबक्समा पढ्छन्; फारमले कुनै इमेल पठाउँदैन।",
    or: "ଯୋଗାଯୋଗ ଫର୍ମ ଆପଣଙ୍କ ନାମ, ଇମେଲ ଠିକଣା ଓ ବାର୍ତ୍ତା, ଆପଣ ଯୋଡ଼ୁଥିବା ଯେକୌଣସି ସଂସ୍ଥା, ଟେଲିଫୋନ ନମ୍ବର ଓ ବିଷୟ, ଏବଂ ଆପଣ ବ୍ୟବହାର କରିଥିବା ଇଣ୍ଟରନେଟ ଠିକଣା ଓ ବ୍ରାଉଜର ସଂରକ୍ଷଣ କରେ। ଏକ ସ୍ୱୟଂଚାଳିତ ଯାଞ୍ଚ ପ୍ରତ୍ୟେକ ବାର୍ତ୍ତାକୁ ସ୍ପାମ ପାଇଁ ସ୍କୋର ଦିଏ। ବାର୍ତ୍ତାଗୁଡ଼ିକ କେନ୍ଦ୍ରର ସମ୍ପାଦକମାନେ ୱେବସାଇଟର ନିଜସ୍ୱ ଇନବକ୍ସରେ ପଢ଼ନ୍ତି; ଫର୍ମଟି କୌଣସି ଇମେଲ ପଠାଏ ନାହିଁ।",
    pa: "ਸੰਪਰਕ ਫ਼ਾਰਮ ਤੁਹਾਡਾ ਨਾਮ, ਈਮੇਲ ਪਤਾ ਅਤੇ ਸੁਨੇਹਾ, ਕੋਈ ਵੀ ਸੰਸਥਾ, ਫ਼ੋਨ ਨੰਬਰ ਅਤੇ ਵਿਸ਼ਾ ਜੋ ਤੁਸੀਂ ਜੋੜੋ, ਅਤੇ ਤੁਹਾਡੇ ਵੱਲੋਂ ਵਰਤਿਆ ਇੰਟਰਨੈੱਟ ਪਤਾ ਅਤੇ ਬ੍ਰਾਊਜ਼ਰ ਸਟੋਰ ਕਰਦਾ ਹੈ। ਇੱਕ ਸਵੈਚਾਲਿਤ ਜਾਂਚ ਹਰ ਸੁਨੇਹੇ ਨੂੰ ਸਪੈਮ ਦੇ ਪੱਖੋਂ ਸਕੋਰ ਦਿੰਦੀ ਹੈ। ਸੁਨੇਹੇ ਕੇਂਦਰ ਦੇ ਸੰਪਾਦਕਾਂ ਵੱਲੋਂ ਸਾਈਟ ਦੇ ਆਪਣੇ ਇਨਬਾਕਸ ਵਿੱਚ ਪੜ੍ਹੇ ਜਾਂਦੇ ਹਨ; ਫ਼ਾਰਮ ਕੋਈ ਈਮੇਲ ਨਹੀਂ ਭੇਜਦਾ।",
    sa: "सम्पर्क-प्रपत्रं भवदीयं नाम, ई-पत्रसङ्केतं, सन्देशं च, भवता योजितान् संस्था-दूरभाषसङ्ख्या-विषयान्, भवता प्रयुक्तौ अन्तर्जाल-सङ्केतं ब्राउजरं च रक्षति। स्वचालिता परीक्षा प्रत्येकस्मै सन्देशाय अवाञ्छितत्वस्य अङ्कं ददाति। सन्देशाः केन्द्रस्य सम्पादकैः जालस्थानस्य स्वकीयायां पत्रपेटिकायां पठ्यन्ते; प्रपत्रं किमपि ई-पत्रं न प्रेषयति।",
    sat: "ᱡᱚᱜᱟᱡᱚᱜᱽ ᱯᱷᱚᱨᱢ ᱨᱮ ᱟᱢᱟᱜ ᱧᱩᱛᱩᱢ, ᱤᱢᱮᱞ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱟᱨ ᱠᱷᱚᱵᱚᱨ, ᱟᱢ ᱥᱮᱞᱮᱫ ᱟᱠᱟᱱ ᱡᱟᱦᱟᱸ ᱦᱚᱸ ᱥᱚᱸᱥᱛᱷᱟ, ᱯᱷᱚᱱ ᱱᱚᱢᱵᱚᱨ ᱟᱨ ᱵᱟᱵᱚᱛ, ᱟᱨ ᱟᱢ ᱵᱮᱵᱷᱟᱨ ᱟᱠᱟᱱ ᱤᱱᱴᱟᱨᱱᱮᱴ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱟᱨ ᱵᱨᱟᱣᱡᱚᱨ ᱫᱚᱦᱚᱜᱼᱟ᱾ ᱢᱤᱫ ᱟᱡᱛᱮ ᱪᱟᱞᱟᱜ ᱠᱟᱱ ᱡᱟᱸᱪ ᱫᱚ ᱡᱚᱛᱚ ᱠᱷᱚᱵᱚᱨ ᱛᱤᱱᱟᱹᱜ ᱥᱯᱟᱢ ᱞᱮᱠᱟᱱ ᱠᱟᱱᱟ, ᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱱᱚᱢᱵᱚᱨ ᱮᱢᱟ᱾ ᱠᱷᱚᱵᱚᱨᱠᱚ ᱫᱚ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱨᱮᱭᱟᱜ ᱟᱡᱟᱜ ᱠᱷᱚᱵᱚᱨ ᱵᱟᱠᱥᱟ ᱨᱮ ᱥᱮᱱᱴᱟᱨ ᱨᱮᱱ ᱥᱟᱯᱲᱟᱣᱤᱡᱠᱚ ᱦᱚᱛᱮᱛᱮ ᱯᱟᱲᱦᱟᱣᱚᱜᱼᱟ; ᱯᱷᱚᱨᱢ ᱠᱷᱚᱱ ᱡᱟᱦᱟᱸ ᱤᱢᱮᱞ ᱦᱚᱸ ᱵᱟᱝ ᱠᱩᱞᱚᱜᱼᱟ᱾",
    sd: "رابطي وارو فارم توهان جو نالو، اي ميل پتو ۽ پيغام، جيڪڏهن توهان شامل ڪريو ته ادارو، فون نمبر ۽ موضوع، ۽ توهان جو استعمال ڪيل انٽرنيٽ پتو ۽ برائوزر محفوظ ڪري ٿو. هڪ خودڪار جاچ هر پيغام کي اسپام جي لحاظ کان اسڪور ڏئي ٿي. پيغام مرڪز جا ايڊيٽر سائيٽ جي پنهنجي ان باڪس ۾ پڙهن ٿا؛ فارم ڪا به اي ميل نٿو موڪلي.",
    ta: "தொடர்புப் படிவம் உங்கள் பெயர், மின்னஞ்சல் முகவரி, செய்தி ஆகியவற்றையும், நீங்கள் சேர்த்தால் நிறுவனம், தொலைபேசி எண், பொருள் ஆகியவற்றையும், நீங்கள் பயன்படுத்திய இணைய நெறிமுறை முகவரி, உலாவி ஆகியவற்றையும் சேமிக்கிறது. ஒரு தானியங்கிச் சோதனை ஒவ்வொரு செய்திக்கும் குப்பை அஞ்சலுக்கான மதிப்பெண் வழங்குகிறது. மையத்தின் தொகுப்பாளர்கள் தளத்தின் சொந்த அஞ்சல் பெட்டியில் செய்திகளைப் படிக்கிறார்கள்; படிவம் எந்த மின்னஞ்சலையும் அனுப்புவதில்லை.",
    te: "సంప్రదింపు ఫారం మీ పేరు, ఈమెయిల్ చిరునామా, సందేశం; మీరు జోడిస్తే సంస్థ, టెలిఫోన్ నంబర్, విషయం; మీరు ఉపయోగించిన ఐపీ చిరునామా, బ్రౌజర్ అనే వాటిని భద్రపరుస్తుంది. ఒక స్వయంచాలక తనిఖీ ప్రతి సందేశానికి జంక్ స్కోరు ఇస్తుంది. కేంద్రం సంపాదకులు వెబ్‌సైట్ సొంత ఇన్‌బాక్స్‌లో సందేశాలను చదువుతారు; ఫారం ఏ ఈమెయిల్‌నూ పంపదు.",
    ur: "رابطہ فارم آپ کا نام، ای میل پتہ اور پیغام، اگر آپ شامل کریں تو ادارہ، فون نمبر اور موضوع، اور آپ کا استعمال کردہ انٹرنیٹ پتہ اور براؤزر محفوظ کرتا ہے۔ ایک خودکار جانچ ہر پیغام کو اسپام کے لحاظ سے اسکور دیتی ہے۔ پیغامات مرکز کے مدیران سائٹ کے اپنے ان باکس میں پڑھتے ہیں؛ فارم کوئی ای میل نہیں بھیجتا۔"
  },
  "Registering for an event stores your name and email address, the organisation, phone number and note the form asks for, and sends you one email confirming it. The Centre uses these to run the event and to issue certificates.": {
    as: "কোনো অনুষ্ঠানৰ বাবে পঞ্জীয়ন কৰিলে আপোনাৰ নাম আৰু ইমেইল ঠিকনা, আৰু প্ৰপত্ৰখনে বিচৰা প্ৰতিষ্ঠান, টেলিফোন নম্বৰ আৰু টোকা সংৰক্ষণ কৰা হয়, আৰু পঞ্জীয়ন নিশ্চিত কৰি আপোনালৈ এটা ইমেইল পঠিওৱা হয়। কেন্দ্ৰই এইবোৰ অনুষ্ঠানটো আয়োজন কৰিবলৈ আৰু প্ৰমাণপত্ৰ প্ৰদান কৰিবলৈ ব্যৱহাৰ কৰে।",
    brx: "हाबाफारिनि थाखाय रेबथुमनायआ नोंथांनि मुं आरो इमेइल थं, फर्मआ सोंनाय आफाद, टेलिफोन नम्बर आरो रेबसुं लाखियो, आरो बेखौ फोगोमग्रा मोनसे इमेइल नोंथांनो हरो। मिरुआ हाबाफारिखौ सालायनो आरो फोरमानलाइ होनो बेफोरखौ बाहायो।",
    doi: "कुसै कार्यक्रम लेई पंजीकरण करने पर तुंदा नां ते ई-मेल पता, ते फार्म च मंगे गेदे संस्था, टैलीफोन नंबर ते नोट रक्खे जंदे न, ते तुसें गी इसदी पुश्टी करने आह्ली इक ई-मेल भेजी जंदी ऐ। केंदर इनेंगी कार्यक्रम चलाने ते प्रमाणपत्तर जारी करने लेई बरतदा ऐ।",
    gu: "કાર્યક્રમ માટે નોંધણી કરાવવાથી તમારું નામ અને ઈમેલ સરનામું, તથા ફોર્મ જે સંસ્થા, ફોન નંબર અને નોંધ માગે તે સાચવવામાં આવે છે, અને તેની પુષ્ટિ કરતો એક ઈમેલ તમને મોકલવામાં આવે છે. કેન્દ્ર આનો ઉપયોગ કાર્યક્રમ ચલાવવા અને પ્રમાણપત્રો જારી કરવા માટે કરે છે.",
    kn: "ಕಾರ್ಯಕ್ರಮಕ್ಕೆ ನೋಂದಾಯಿಸಿದಾಗ, ನಿಮ್ಮ ಹೆಸರು ಮತ್ತು ಇಮೇಲ್ ವಿಳಾಸ, ಹಾಗೂ ನಮೂನೆ ಕೇಳುವ ಸಂಸ್ಥೆ, ದೂರವಾಣಿ ಸಂಖ್ಯೆ ಮತ್ತು ಟಿಪ್ಪಣಿ — ಇವುಗಳನ್ನು ಉಳಿಸಲಾಗುತ್ತದೆ, ಮತ್ತು ನೋಂದಣಿಯನ್ನು ದೃಢೀಕರಿಸುವ ಒಂದು ಇಮೇಲ್ ನಿಮಗೆ ಕಳುಹಿಸಲಾಗುತ್ತದೆ. ಕಾರ್ಯಕ್ರಮವನ್ನು ನಡೆಸಲು ಮತ್ತು ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ನೀಡಲು ಕೇಂದ್ರ ಇವುಗಳನ್ನು ಬಳಸುತ್ತದೆ.",
    kok: "कार्यक्रमा खातीर नोंदणी करतना तुमचें नांव आनी ईमेल पत्तो, तशेंच फॉर्म मागता ती संस्था, दूरध्वनी क्रमांक आनी टीप सांबाळून दवरतात, आनी नोंदणेची पुश्टी करपी एक ईमेल तुमकां धाडटात. केंद्र हांचो वापर कार्यक्रम चलोवपाक आनी प्रमाणपत्रां दिवपाक करता.",
    ks: "کُنہِ تقریبہِ خٲطرٕ رجسٹریشن کرنہٕ سٟتؠ چھِ تُہُنٛد ناو تہٕ ای میل پتہٕ، تہٕ سُہ ادارہٕ، ٹیلی فون نمبر تہٕ نوٹ یِم فارم مَنٛگان چھُ، محفوظ گژھان، تہٕ امِچ تصدیق کرنہٕ خٲطرٕ چھےٚ تۄہہ اکھ ای میل سوزنہٕ یِوان۔ مرکز چھُ یِم تقریب چلاونہٕ تہٕ سرٹیفکیٹ جٲری کرنہٕ خٲطرٕ استعمال کران۔",
    mai: "कोनो कार्यक्रमक लेल पंजीकरण कएला पर अहाँक नाम आ ईमेल पता, आ फार्ममे माँगल गेल संस्था, टेलीफोन नंबर आ टिप्पणी राखल जाइत अछि, आ अहाँकेँ एकर पुष्टिक एकटा ईमेल पठाओल जाइत अछि। केंद्र एहि सभक उपयोग कार्यक्रम चलएबाक आ प्रमाणपत्र जारी करबाक लेल करैत अछि।",
    ml: "ഒരു പരിപാടിക്ക് രജിസ്റ്റർ ചെയ്യുമ്പോൾ, നിങ്ങളുടെ പേരും ഇമെയിൽ വിലാസവും, ഫോം ആവശ്യപ്പെടുന്ന സ്ഥാപനം, ടെലിഫോൺ നമ്പർ, കുറിപ്പ് എന്നിവയും സൂക്ഷിക്കുകയും, രജിസ്ട്രേഷൻ സ്ഥിരീകരിക്കുന്ന ഒരു ഇമെയിൽ നിങ്ങൾക്ക് അയയ്ക്കുകയും ചെയ്യുന്നു. പരിപാടി നടത്താനും സർട്ടിഫിക്കറ്റുകൾ നൽകാനും കേന്ദ്രം ഇവ ഉപയോഗിക്കുന്നു.",
    mni: "ꯊꯧꯔꯝ ꯑꯃꯒꯤꯗꯃꯛ ꯔꯦꯖꯤꯁ꯭ꯇ꯭ꯔꯦꯁꯟ ꯇꯧꯕ ꯃꯇꯝꯗ ꯑꯗꯣꯝꯒꯤ ꯃꯃꯤꯡ ꯑꯃꯁꯨꯡ ꯏꯃꯦꯜ ꯑꯦꯗ꯭ꯔꯦꯁ, ꯐꯣꯔꯝ ꯑꯗꯨꯅ ꯍꯪꯂꯤꯕ ꯀꯥꯡꯂꯨꯞ, ꯇꯦꯂꯤꯐꯣꯟ ꯅꯝꯕꯔ ꯑꯃꯁꯨꯡ ꯅꯣꯠ ꯊꯝꯃꯤ, ꯑꯃꯁꯨꯡ ꯃꯗꯨ ꯀꯟꯐꯔꯝ ꯇꯧꯕ ꯏꯃꯦꯜ ꯑꯃꯈꯛ ꯑꯗꯣꯝꯗ ꯊꯥꯏ꯫ ꯀꯦꯟꯗ꯭ꯔꯅ ꯃꯁꯤꯁꯤꯡ ꯑꯁꯤ ꯊꯧꯔꯝ ꯑꯗꯨ ꯆꯠꯍꯟꯅꯕ ꯑꯃꯁꯨꯡ ꯁꯔꯇꯤꯐꯤꯀꯦꯠꯁꯤꯡ ꯄꯤꯅꯕ ꯁꯤꯖꯤꯟꯅꯩ꯫",
    mr: "कार्यक्रमासाठी नोंदणी केल्यावर आपले नाव आणि ईमेल पत्ता, तसेच फॉर्ममध्ये विचारलेली संस्था, दूरध्वनी क्रमांक आणि टीप जतन केले जातात, आणि नोंदणीची पुष्टी करणारा एक ईमेल आपल्याला पाठवला जातो. केंद्र यांचा वापर कार्यक्रम चालवण्यासाठी आणि प्रमाणपत्रे देण्यासाठी करते.",
    ne: "कुनै कार्यक्रमका लागि दर्ता गर्दा तपाईंको नाम र इमेल ठेगाना, अनि फारमले माग्ने संस्था, टेलिफोन नम्बर र टिप्पणी राखिन्छन्, र दर्ताको पुष्टि गर्ने एउटा इमेल तपाईंलाई पठाइन्छ। केन्द्रले यिनलाई कार्यक्रम सञ्चालन गर्न र प्रमाणपत्रहरू जारी गर्न प्रयोग गर्छ।",
    or: "କୌଣସି କାର୍ଯ୍ୟକ୍ରମ ପାଇଁ ପଞ୍ଜୀକରଣ କଲେ ଆପଣଙ୍କ ନାମ ଓ ଇମେଲ ଠିକଣା, ଏବଂ ଫର୍ମ ଯେଉଁ ସଂସ୍ଥା, ଟେଲିଫୋନ ନମ୍ବର ଓ ଟିପ୍ପଣୀ ପଚାରେ, ତାହା ସଂରକ୍ଷିତ ହୁଏ, ଏବଂ ପଞ୍ଜୀକରଣ ନିଶ୍ଚିତ କରି ଆପଣଙ୍କୁ ଗୋଟିଏ ଇମେଲ ପଠାଯାଏ। କେନ୍ଦ୍ର ଏଗୁଡ଼ିକୁ କାର୍ଯ୍ୟକ୍ରମ ଆୟୋଜନ କରିବା ଏବଂ ପ୍ରମାଣପତ୍ର ପ୍ରଦାନ କରିବା ପାଇଁ ବ୍ୟବହାର କରେ।",
    pa: "ਕਿਸੇ ਸਮਾਗਮ ਲਈ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਕਰਨ ’ਤੇ ਤੁਹਾਡਾ ਨਾਮ ਅਤੇ ਈਮੇਲ ਪਤਾ, ਅਤੇ ਸੰਸਥਾ, ਫ਼ੋਨ ਨੰਬਰ ਅਤੇ ਨੋਟ ਜੋ ਫ਼ਾਰਮ ਮੰਗਦਾ ਹੈ, ਸਟੋਰ ਕੀਤੇ ਜਾਂਦੇ ਹਨ, ਅਤੇ ਤੁਹਾਨੂੰ ਇਸ ਦੀ ਪੁਸ਼ਟੀ ਕਰਦੀ ਇੱਕ ਈਮੇਲ ਭੇਜੀ ਜਾਂਦੀ ਹੈ। ਕੇਂਦਰ ਇਨ੍ਹਾਂ ਦੀ ਵਰਤੋਂ ਸਮਾਗਮ ਚਲਾਉਣ ਅਤੇ ਸਰਟੀਫ਼ਿਕੇਟ ਜਾਰੀ ਕਰਨ ਲਈ ਕਰਦਾ ਹੈ।",
    sa: "कार्यक्रमाय पञ्जीकरणे भवदीयं नाम ई-पत्रसङ्केतः च, प्रपत्रेण याचिताः संस्था-दूरभाषसङ्ख्या-टिप्पण्यः च रक्ष्यन्ते, पञ्जीकरणस्य पुष्टिकरम् एकम् ई-पत्रं च भवते प्रेष्यते। केन्द्रम् एतानि कार्यक्रमस्य सञ्चालनाय प्रमाणपत्राणां प्रदानाय च उपयुङ्क्ते।",
    sat: "ᱜᱷᱚᱴᱚᱱᱟ ᱞᱟᱹᱜᱤᱫ ᱨᱮᱡᱤᱥᱴᱨᱮᱥᱚᱱ ᱠᱷᱟᱱ ᱟᱢᱟᱜ ᱧᱩᱛᱩᱢ ᱟᱨ ᱤᱢᱮᱞ ᱴᱷᱤᱠᱟᱹᱱᱟ, ᱟᱨ ᱯᱷᱚᱨᱢ ᱨᱮ ᱠᱩᱞᱤ ᱟᱠᱟᱱ ᱥᱚᱸᱥᱛᱷᱟ, ᱯᱷᱚᱱ ᱱᱚᱢᱵᱚᱨ ᱟᱨ ᱚᱞ ᱫᱚᱦᱚᱜᱼᱟ, ᱟᱨ ᱚᱱᱟ ᱥᱟᱹᱨᱤ ᱞᱟᱹᱜᱤᱫ ᱟᱢ ᱴᱷᱮᱱ ᱢᱤᱫ ᱤᱢᱮᱞ ᱠᱩᱞᱚᱜᱼᱟ᱾ ᱥᱮᱱᱴᱟᱨ ᱫᱚ ᱜᱷᱚᱴᱚᱱᱟ ᱪᱟᱞᱟᱣ ᱞᱟᱹᱜᱤᱫ ᱟᱨ ᱥᱟᱨᱴᱤᱯᱷᱤᱠᱮᱴ ᱮᱢ ᱞᱟᱹᱜᱤᱫ ᱱᱚᱣᱟᱠᱚ ᱵᱮᱵᱷᱟᱨᱟᱭ᱾",
    sd: "ڪنهن تقريب لاءِ رجسٽريشن ڪرڻ سان توهان جو نالو ۽ اي ميل پتو، ۽ فارم ۾ گھربل ادارو، فون نمبر ۽ نوٽ محفوظ ڪيا وڃن ٿا، ۽ توهان کي هڪ اي ميل موڪلي وڃي ٿي جيڪا ان جي تصديق ڪري ٿي. مرڪز انهن کي تقريب هلائڻ ۽ سرٽيفڪيٽ جاري ڪرڻ لاءِ استعمال ڪري ٿو.",
    ta: "ஒரு நிகழ்வுக்குப் பதிவு செய்யும்போது, உங்கள் பெயர், மின்னஞ்சல் முகவரி, படிவம் கேட்கும் நிறுவனம், தொலைபேசி எண், குறிப்பு ஆகியவை சேமிக்கப்படுகின்றன; பதிவை உறுதிப்படுத்தும் ஒரு மின்னஞ்சலும் உங்களுக்கு அனுப்பப்படுகிறது. நிகழ்வை நடத்தவும் சான்றிதழ்களை வழங்கவும் மையம் இவற்றைப் பயன்படுத்துகிறது.",
    te: "ఒక కార్యక్రమానికి నమోదు చేసుకున్నప్పుడు మీ పేరు, ఈమెయిల్ చిరునామా, ఫారం అడిగే సంస్థ, టెలిఫోన్ నంబర్, గమనిక భద్రపరచబడతాయి; దానిని నిర్ధారిస్తూ మీకు ఒక ఈమెయిల్ పంపబడుతుంది. కార్యక్రమాన్ని నిర్వహించడానికి, ధ్రువపత్రాలు జారీ చేయడానికి కేంద్రం వీటిని ఉపయోగిస్తుంది.",
    ur: "کسی تقریب کے لیے اندراج کرنے پر آپ کا نام اور ای میل پتہ، اور فارم میں مانگا گیا ادارہ، فون نمبر اور نوٹ محفوظ کیے جاتے ہیں، اور آپ کو ایک ای میل بھیجی جاتی ہے جو اس کی تصدیق کرتی ہے۔ مرکز انہیں تقریب کے انتظام اور سرٹیفکیٹ جاری کرنے کے لیے استعمال کرتا ہے۔"
  },
  "A note of each message and each registration, with your name, email address, internet address and browser, also goes into the site's activity record, described below.": {
    as: "প্ৰতিটো বাৰ্তা আৰু প্ৰতিটো পঞ্জীয়নৰ এটা টোকা, আপোনাৰ নাম, ইমেইল ঠিকনা, ইণ্টাৰনেট ঠিকনা আৰু ব্ৰাউজাৰৰ সৈতে, ৱেবছাইটটোৰ কাৰ্যকলাপৰ অভিলেখতো যায়, যাৰ বিৱৰণ তলত দিয়া হৈছে।",
    brx: "मोनफ्रोम लाइजाम आरो मोनफ्रोम रेबथुमनायनि मोनसे रेबसुं, नोंथांनि मुं, इमेइल थं, इन्टारनेट थं आरो ब्राउजारजों लोगोसे, गाहायाव फोरमायनाय वेबसाइटनि मावनायनि रेबगान्थियावबो थाङो।",
    doi: "हर सनेहे ते हर पंजीकरण दा इक नोट, तुंदे नां, ई-मेल पते, इंटरनेट पते ते ब्राउजर समेत, साइट दे गतिविधि रिकार्ड च बी जंदा ऐ, जिसदा ब्यौरा थल्लै दित्ता दा ऐ।",
    gu: "દરેક સંદેશ અને દરેક નોંધણીની એક નોંધ, તમારા નામ, ઈમેલ સરનામા, ઇન્ટરનેટ સરનામા અને બ્રાઉઝર સાથે, સાઇટના પ્રવૃત્તિ અભિલેખમાં પણ જાય છે, જેનું વર્ણન નીચે આપ્યું છે.",
    kn: "ಪ್ರತಿ ಸಂದೇಶದ ಮತ್ತು ಪ್ರತಿ ಕಾರ್ಯಕ್ರಮ ನೋಂದಣಿಯ ಒಂದು ಟಿಪ್ಪಣಿ, ನಿಮ್ಮ ಹೆಸರು, ಇಮೇಲ್ ವಿಳಾಸ, ಇಂಟರ್ನೆಟ್ ಪ್ರೋಟೋಕಾಲ್ ವಿಳಾಸ ಮತ್ತು ಬ್ರೌಸರ್ ಸಹಿತ, ಕೆಳಗೆ ವಿವರಿಸಿರುವ ಜಾಲತಾಣದ ಚಟುವಟಿಕೆ ದಾಖಲೆಗೂ ಸೇರುತ್ತದೆ.",
    kok: "दरेक संदेशाची आनी दरेक नोंदणेची एक टीप, तुमचें नांव, ईमेल पत्तो, इंटरनेट पत्तो आनी ब्राउझर हांचे सयत, संकेतथळाच्या वावराच्या नोंदपटयेंतूय वता; तिचें वर्णन सकयल केलां.",
    ks: "ہر پٲغامُک تہٕ ہر رجسٹریشنہِ ہُنٛد اکھ نوٹ، یتھ منٛز تُہُنٛد ناو، ای میل پتہٕ، انٹرنیٹ پتہٕ تہٕ براؤزر آسان چھِ، چھُ سایٹٕکِس سرگرمی ریکارڈس منٛز تہِ گژھان، یُس بۄنہٕ کَنہِ بیان کرنہٕ آمُت چھُ۔",
    mai: "प्रत्येक संदेश आ प्रत्येक पंजीकरणक एकटा नोट, अहाँक नाम, ईमेल पता, इंटरनेट पता आ ब्राउजरक संग, साइटक गतिविधि अभिलेखमे सेहो जाइत अछि, जकर वर्णन नीचाँ अछि।",
    ml: "ഓരോ സന്ദേശത്തിന്റെയും ഓരോ പരിപാടി രജിസ്ട്രേഷന്റെയും ഒരു കുറിപ്പ്, നിങ്ങളുടെ പേര്, ഇമെയിൽ വിലാസം, ഇന്റർനെറ്റ് പ്രോട്ടോക്കോൾ വിലാസം, ബ്രൗസർ എന്നിവ സഹിതം, താഴെ വിവരിക്കുന്ന വെബ്സൈറ്റിന്റെ പ്രവർത്തനങ്ങളുടെ രേഖയിലും ചേർക്കുന്നു.",
    mni: "ꯄꯥꯎꯖꯦꯜ ꯈꯨꯗꯤꯡꯃꯛ ꯑꯃꯁꯨꯡ ꯔꯦꯖꯤꯁ꯭ꯇ꯭ꯔꯦꯁꯟ ꯈꯨꯗꯤꯡꯃꯛꯀꯤ ꯅꯣꯠ ꯑꯃꯥ, ꯑꯗꯣꯝꯒꯤ ꯃꯃꯤꯡ, ꯏꯃꯦꯜ ꯑꯦꯗ꯭ꯔꯦꯁ, ꯏꯟꯇꯔꯅꯦꯠ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯁꯨꯡ ꯕ꯭ꯔꯥꯎꯖꯔꯒ ꯂꯣꯏꯅꯅ, ꯃꯈꯥꯗ ꯁꯟꯗꯣꯛꯅ ꯍꯥꯏꯔꯤꯕ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯒꯤ ꯊꯕꯛꯀꯤ ꯔꯦꯀꯣꯔꯗꯇꯁꯨ ꯆꯪꯏ꯫",
    mr: "प्रत्येक संदेशाची आणि प्रत्येक नोंदणीची एक टीप, आपले नाव, ईमेल पत्ता, इंटरनेट पत्ता आणि ब्राउझर यांच्यासह, संकेतस्थळाच्या क्रियाकलाप नोंदवहीतही जाते; तिचे वर्णन खाली दिले आहे.",
    ne: "हरेक सन्देश र हरेक दर्ताको एउटा टिपोट, तपाईंको नाम, इमेल ठेगाना, इन्टरनेट ठेगाना र ब्राउजरसहित, वेबसाइटको गतिविधि अभिलेखमा पनि जान्छ, जसको विवरण तल दिइएको छ।",
    or: "ପ୍ରତ୍ୟେକ ବାର୍ତ୍ତା ଓ ପ୍ରତ୍ୟେକ ପଞ୍ଜୀକରଣର ଏକ ଟିପ୍ପଣୀ, ଆପଣଙ୍କ ନାମ, ଇମେଲ ଠିକଣା, ଇଣ୍ଟରନେଟ ଠିକଣା ଓ ବ୍ରାଉଜର ସହିତ, ୱେବସାଇଟର କାର୍ଯ୍ୟକଳାପ ଅଭିଲେଖରେ ମଧ୍ୟ ଯାଏ, ଯାହାର ବର୍ଣ୍ଣନା ତଳେ ଦିଆଯାଇଛି।",
    pa: "ਹਰ ਸੁਨੇਹੇ ਅਤੇ ਹਰ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਦਾ ਇੱਕ ਨੋਟ, ਤੁਹਾਡੇ ਨਾਮ, ਈਮੇਲ ਪਤੇ, ਇੰਟਰਨੈੱਟ ਪਤੇ ਅਤੇ ਬ੍ਰਾਊਜ਼ਰ ਸਮੇਤ, ਸਾਈਟ ਦੇ ਸਰਗਰਮੀ ਰਿਕਾਰਡ ਵਿੱਚ ਵੀ ਜਾਂਦਾ ਹੈ, ਜਿਸ ਦਾ ਵੇਰਵਾ ਹੇਠਾਂ ਦਿੱਤਾ ਗਿਆ ਹੈ।",
    sa: "प्रत्येकस्य सन्देशस्य प्रत्येकस्य पञ्जीकरणस्य च टिप्पणी, भवदीयेन नाम्ना, ई-पत्रसङ्केतेन, अन्तर्जाल-सङ्केतेन, ब्राउजरेण च सह, जालस्थानस्य क्रियाकलाप-अभिलेखम् अपि प्रविशति, यस्य वर्णनम् अधः अस्ति।",
    sat: "ᱡᱚᱛᱚ ᱠᱷᱚᱵᱚᱨ ᱟᱨ ᱡᱚᱛᱚ ᱨᱮᱡᱤᱥᱴᱨᱮᱥᱚᱱ ᱨᱮᱭᱟᱜ ᱢᱤᱫ ᱚᱞ, ᱟᱢᱟᱜ ᱧᱩᱛᱩᱢ, ᱤᱢᱮᱞ ᱴᱷᱤᱠᱟᱹᱱᱟ, ᱤᱱᱴᱟᱨᱱᱮᱴ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱟᱨ ᱵᱨᱟᱣᱡᱚᱨ ᱥᱟᱶ, ᱣᱮᱵᱥᱟᱭᱤᱴ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱢᱤ ᱨᱮᱠᱟᱸᱰ ᱨᱮ ᱦᱚᱸ ᱥᱮᱞᱮᱫᱚᱜᱼᱟ; ᱚᱱᱟ ᱨᱮᱠᱟᱸᱰ ᱨᱮᱭᱟᱜ ᱵᱤᱵᱨᱚᱬ ᱞᱟᱛᱟᱨ ᱨᱮ ᱢᱮᱱᱟᱜᱼᱟ᱾",
    sd: "هر پيغام ۽ هر رجسٽريشن جو هڪ نوٽ، توهان جي نالي، اي ميل پتي، انٽرنيٽ پتي ۽ برائوزر سميت، سائيٽ جي سرگرمين جي رڪارڊ ۾ به درج ٿئي ٿو، جنهن جو تفصيل هيٺ ڏنل آهي.",
    ta: "ஒவ்வொரு செய்தியையும் ஒவ்வொரு நிகழ்வுப் பதிவையும் பற்றிய ஒரு குறிப்பு, உங்கள் பெயர், மின்னஞ்சல் முகவரி, இணைய நெறிமுறை முகவரி, உலாவி ஆகியவற்றுடன், கீழே விவரிக்கப்பட்டுள்ள தளத்தின் செயல்பாட்டுப் பதிவேட்டிலும் சேர்க்கப்படுகிறது.",
    te: "ప్రతి సందేశం, ప్రతి కార్యక్రమ నమోదు గురించిన ఒక గమనిక, మీ పేరు, ఈమెయిల్ చిరునామా, ఐపీ చిరునామా, బ్రౌజర్‌తో సహా, కింద వివరించిన వెబ్‌సైట్ కార్యకలాపాల రికార్డులోకి కూడా చేరుతుంది.",
    ur: "ہر پیغام اور ہر اندراج کا ایک نوٹ، آپ کے نام، ای میل پتے، انٹرنیٹ پتے اور براؤزر کے ساتھ، سائٹ کے سرگرمی کے ریکارڈ میں بھی درج ہوتا ہے، جس کی تفصیل نیچے دی گئی ہے۔"
  },
  "If you email the Centre directly, your message is kept in its Gmail inbox, run by Google.": {
    as: "আপুনি পোনপটীয়াকৈ কেন্দ্ৰলৈ ইমেইল পঠিয়ালে, আপোনাৰ বাৰ্তা কেন্দ্ৰৰ Gmail ইনবক্সত ৰখা হয়, যিটো Google-এ চলায়।",
    brx: "नोंथांआ मिरुनो थोंजों इमेइल हरब्ला, नोंथांनि लाइजामखौ Google आ सालायनाय मिरुनि Gmail इनबक्सआव लाखिजायो।",
    doi: "जेकर तुस केंदर गी सिद्धा ई-मेल भेजदे ओ, तां तुंदा सनेहा उसदे Gmail इनबाक्स च रक्खेआ जंदा ऐ, जिसगी Google चलांदा ऐ।",
    gu: "જો તમે કેન્દ્રને સીધો ઈમેલ કરો, તો તમારો સંદેશ તેના Gmail ઇનબોક્સમાં રાખવામાં આવે છે, જે Google ચલાવે છે.",
    kn: "ನೀವು ಕೇಂದ್ರಕ್ಕೆ ನೇರವಾಗಿ ಇಮೇಲ್ ಮಾಡಿದರೆ, ನಿಮ್ಮ ಸಂದೇಶವನ್ನು Google ಸಂಸ್ಥೆ ನಡೆಸುವ ಕೇಂದ್ರದ Gmail ಇನ್‌ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಇರಿಸಿಕೊಳ್ಳಲಾಗುತ್ತದೆ.",
    kok: "तुमी केंद्राक थेट ईमेल धाडलो जाल्यार, तुमचो संदेश ताच्या Gmail इनबॉक्सांत दवरतात; तो इनबॉक्स Google चलयता.",
    ks: "اگر تُہؠ مرکزس سیٚدٕ ای میل سوزِو، تیٚلہِ چھُ تُہُنٛد پٲغام مرکزٕکِس Gmail اِن باکسس منٛز تھاونہٕ یِوان، یُس Google چھُ چلاوان۔",
    mai: "जँ अहाँ केंद्रकेँ सोझे ईमेल करैत छी, तँ अहाँक संदेश ओकर Gmail इनबॉक्समे राखल जाइत अछि, जकरा Google चलबैत अछि।",
    ml: "നിങ്ങൾ കേന്ദ്രത്തിന് നേരിട്ട് ഇമെയിൽ അയച്ചാൽ, Google കമ്പനി പ്രവർത്തിപ്പിക്കുന്ന കേന്ദ്രത്തിന്റെ Gmail ഇൻബോക്സിൽ നിങ്ങളുടെ സന്ദേശം സൂക്ഷിക്കും.",
    mni: "ꯑꯗꯣꯝꯅ ꯀꯦꯟꯗ꯭ꯔꯗ ꯊꯨꯅ ꯏꯃꯦꯜ ꯊꯥꯔꯕꯗꯤ, ꯑꯗꯣꯝꯒꯤ ꯄꯥꯎꯖꯦꯜ ꯑꯗꯨ Google-ꯅ ꯆꯠꯍꯟꯂꯤꯕ ꯀꯦꯟꯗ꯭ꯔꯒꯤ Gmail ꯏꯟꯕꯣꯛꯁꯇ ꯊꯝꯃꯤ꯫",
    mr: "आपण केंद्राला थेट ईमेल केल्यास, आपला संदेश त्याच्या Gmail इनबॉक्समध्ये ठेवला जातो; हा इनबॉक्स Google चालवते.",
    ne: "तपाईंले केन्द्रलाई सीधै इमेल गर्नुभयो भने, तपाईंको सन्देश केन्द्रको Gmail इनबक्समा राखिन्छ, जुन Google ले चलाउँछ।",
    or: "ଯଦି ଆପଣ ସିଧାସଳଖ କେନ୍ଦ୍ରକୁ ଇମେଲ କରନ୍ତି, ତେବେ ଆପଣଙ୍କ ବାର୍ତ୍ତା କେନ୍ଦ୍ରର Gmail ଇନବକ୍ସରେ ରଖାଯାଏ, ଯାହା Google ଚଳାଏ।",
    pa: "ਜੇ ਤੁਸੀਂ ਕੇਂਦਰ ਨੂੰ ਸਿੱਧੀ ਈਮੇਲ ਭੇਜਦੇ ਹੋ, ਤਾਂ ਤੁਹਾਡਾ ਸੁਨੇਹਾ ਉਸ ਦੇ Gmail ਇਨਬਾਕਸ ਵਿੱਚ ਰੱਖਿਆ ਜਾਂਦਾ ਹੈ, ਜਿਸ ਨੂੰ Google ਚਲਾਉਂਦਾ ਹੈ।",
    sa: "यदि भवान् केन्द्राय साक्षात् ई-पत्रं प्रेषयति, तर्हि भवदीयः सन्देशः केन्द्रस्य Gmail इति पत्रपेटिकायां रक्ष्यते, यां Google सञ्चालयति।",
    sat: "ᱡᱩᱫᱤ ᱟᱢ ᱥᱚᱡᱷᱮ ᱥᱮᱱᱴᱟᱨ ᱴᱷᱮᱱ ᱤᱢᱮᱞ ᱠᱩᱞᱟᱢ, ᱮᱱᱠᱷᱟᱱ ᱟᱢᱟᱜ ᱠᱷᱚᱵᱚᱨ ᱫᱚ ᱥᱮᱱᱴᱟᱨ ᱨᱮᱭᱟᱜ Gmail ᱤᱢᱮᱞ ᱵᱟᱠᱥᱟ ᱨᱮ ᱫᱚᱦᱚᱜᱼᱟ; ᱚᱱᱟ ᱵᱟᱠᱥᱟ Google ᱪᱟᱞᱟᱣᱟᱭ᱾",
    sd: "جيڪڏهن توهان مرڪز کي سڌو اي ميل ڪريو ٿا، ته توهان جو پيغام ان جي Gmail ان باڪس ۾ رکيو وڃي ٿو، جيڪو Google هلائي ٿو.",
    ta: "நீங்கள் மையத்துக்கு நேரடியாக மின்னஞ்சல் அனுப்பினால், உங்கள் செய்தி மையத்தின் Gmail அஞ்சல் பெட்டியில் வைத்திருக்கப்படுகிறது; அதை Google நிறுவனம் இயக்குகிறது.",
    te: "మీరు కేంద్రానికి నేరుగా ఈమెయిల్ పంపితే, మీ సందేశం కేంద్రానికి చెందిన Gmail ఇన్‌బాక్స్‌లో ఉంచబడుతుంది; దానిని Google సంస్థ నడుపుతుంది.",
    ur: "اگر آپ مرکز کو براہِ راست ای میل کرتے ہیں تو آپ کا پیغام اس کے Gmail ان باکس میں رکھا جاتا ہے، جسے Google چلاتا ہے۔"
  },
  "Editors": {
    as: "সম্পাদকসকল",
    brx: "सुजुगिरिफोर",
    doi: "संपादक",
    gu: "સંપાદકો",
    kn: "ಸಂಪಾದಕರು",
    kok: "संपादक",
    ks: "ایڈیٹر",
    mai: "संपादक",
    ml: "എഡിറ്റർമാർ",
    mni: "ꯑꯦꯗꯤꯇꯔꯁꯤꯡ",
    mr: "संपादक",
    ne: "सम्पादकहरू",
    or: "ସମ୍ପାଦକ",
    pa: "ਸੰਪਾਦਕ",
    sa: "सम्पादकाः",
    sat: "ᱥᱟᱯᱲᱟᱣᱤᱡᱠᱚ",
    sd: "ايڊيٽر",
    ta: "தொகுப்பாளர்கள்",
    te: "సంపాదకులు",
    ur: "مدیران"
  },
  "People who edit the site sign in to its studio with a password, or with a Google, Microsoft or Yahoo account. The studio keeps their name, email address and role. A password is stored only as a one-way hash. Two-step sign-in, when turned on, keeps an encrypted secret and hashed recovery codes.": {
    as: "যিসকলে ৱেবছাইটটো সম্পাদনা কৰে, তেওঁলোকে পাছৱৰ্ডেৰে, বা Google, Microsoft অথবা Yahoo একাউণ্টেৰে ইয়াৰ ষ্টুডিঅ’ত ছাইন ইন কৰে। ষ্টুডিঅ’টোৱে তেওঁলোকৰ নাম, ইমেইল ঠিকনা আৰু ভূমিকা ৰাখে। পাছৱৰ্ড কেৱল এটা এমুখী হেচ হিচাপেহে সংৰক্ষণ কৰা হয়। দুটা পদক্ষেপৰ ছাইন ইন অন কৰা থাকিলে, ই এটা এনক্ৰিপ্ট কৰা গোপন চাবি আৰু হেচ কৰা পুনৰুদ্ধাৰ ক’ড ৰাখে।",
    brx: "वेबसाइटखौ सुजुग्रा सुबुंफोरा मोनसे पासवर्डजों, एबा Google, Microsoft एबा Yahoo नि मोनसे एकाउन्टजों बेनि स्टुडिअआव साइन इन खालामो। स्टुडिअआ बिसोरनि मुं, इमेइल थं आरो बिबान लाखियो। पासवर्डखौ फिन सोलायनो हायि मोनसे हेश महरैसो लाखिजायो। मोननै आगाननि साइन इनआ, जागायनाय जायोब्ला, एनक्रिप्ट खालामनाय मोनसे स्रोद साबि आरो हेश खालामनाय फिन मोननायनि कोडफोर लाखियो।",
    doi: "जेह्ड़े लोक साइट दा संपादन करदे न, ओह् पासवर्ड कन्नै, जां Google, Microsoft जां Yahoo दे खाते कन्नै, उसदे स्टूडियो च साइन इन करदे न। स्टूडियो उंदा नां, ई-मेल पता ते भूमिका रखदा ऐ। पासवर्ड सिर्फ इकतरफा हैश दे रूप च रक्खेआ जंदा ऐ। दो चरणें आह्ला साइन इन, जदूं चालू होंदा ऐ, एन्क्रिप्ट कीती गेदी इक गुप्त कुंजी ते हैश कीते गेदे रिकवरी कोड रखदा ऐ।",
    gu: "સાઇટનું સંપાદન કરતા લોકો પાસવર્ડ વડે, અથવા Google, Microsoft કે Yahoo ખાતા વડે, તેના સ્ટુડિયોમાં સાઇન ઇન કરે છે. સ્ટુડિયો તેમનું નામ, ઈમેલ સરનામું અને ભૂમિકા રાખે છે. પાસવર્ડ ફક્ત એક-તરફી હેશ તરીકે જ સાચવવામાં આવે છે. બે-પગલાંનું સાઇન ઇન ચાલુ કરેલું હોય ત્યારે, તે એક એન્ક્રિપ્ટ કરેલી ગુપ્ત માહિતી અને હેશ કરેલા રિકવરી કોડ રાખે છે.",
    kn: "ಜಾಲತಾಣವನ್ನು ಸಂಪಾದಿಸುವವರು ಪಾಸ್‌ವರ್ಡ್ ಮೂಲಕ, ಅಥವಾ Google, Microsoft ಅಥವಾ Yahoo ಖಾತೆಯ ಮೂಲಕ, ಅದರ ಸ್ಟುಡಿಯೋಗೆ ಸೈನ್ ಇನ್ ಮಾಡುತ್ತಾರೆ. ಸ್ಟುಡಿಯೋ ಅವರ ಹೆಸರು, ಇಮೇಲ್ ವಿಳಾಸ ಮತ್ತು ಪಾತ್ರವನ್ನು ಇರಿಸಿಕೊಳ್ಳುತ್ತದೆ. ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ಏಕಮುಖ ಹ್ಯಾಶ್ ರೂಪದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗುತ್ತದೆ. ಎರಡು ಹಂತದ ಸೈನ್ ಇನ್ ಸಕ್ರಿಯಗೊಳಿಸಿದಾಗ, ಎನ್‌ಕ್ರಿಪ್ಟ್ ಮಾಡಿದ ಒಂದು ರಹಸ್ಯ ಕೀಲಿ ಮತ್ತು ಹ್ಯಾಶ್ ಮಾಡಿದ ಮರುಪಡೆಯುವಿಕೆ ಕೋಡ್‌ಗಳನ್ನು ಇರಿಸಿಕೊಳ್ಳಲಾಗುತ್ತದೆ.",
    kok: "संकेतथळाचें संपादन करपी मनशां पासवर्डान, वा Google, Microsoft वा Yahoo खात्यान, ताच्या स्टुडिओंत साइन इन करतात. स्टुडिओ तांचें नांव, ईमेल पत्तो आनी भूमिका दवरता. पासवर्ड फकत एकतर्फी हॅश म्हूण सांबाळून दवरतात. दोन टप्प्यांचें साइन इन चालू केल्लें आसल्यार, तें एक एन्क्रिप्ट केल्लें गुपीत आनी हॅश केल्ले रिकव्हरी कोड दवरता.",
    ks: "یِم لُکھ سایٹ اؠڈِٹ چھِ کران، تِم چھِ امِکِس سٹوڈیوس منٛز پاس ورڈس سٟتؠ، یا Google، Microsoft یا Yahoo اکاؤنٹس سٟتؠ سائن اِن کران۔ سٹوڈیو چھُ تِہُنٛد ناو، ای میل پتہٕ تہٕ عہدٕ تھاوان۔ پاس ورڈ چھُ صِرف یکطرفہ ہیش پٲٹھؠ محفوظ تھاونہٕ یِوان۔ زٕ مرحلہٕ وول سائن اِن چھُ، ییٚلہِ سُہ چالو آسہِ، اکھ انکرپٹ کرنہٕ آمُت راز تہٕ ہیش کرنہٕ آمٕتؠ بحالی کوڈ تھاوان۔",
    mai: "साइटक संपादन करएवला लोक पासवर्डसँ, वा Google, Microsoft वा Yahoo खातासँ, ओकर स्टूडियोमे साइन इन करैत छथि। स्टूडियो हुनक नाम, ईमेल पता आ भूमिका रखैत अछि। पासवर्ड मात्र एकतरफा हैशक रूपमे राखल जाइत अछि। दू-चरणीय साइन इन चालू रहला पर ओ एकटा एन्क्रिप्ट कएल गुप्त कुंजी आ हैश कएल रिकवरी कोड रखैत अछि।",
    ml: "വെബ്സൈറ്റ് എഡിറ്റ് ചെയ്യുന്നവർ ഒരു പാസ്‌വേഡ് ഉപയോഗിച്ചോ ഒരു Google, Microsoft അല്ലെങ്കിൽ Yahoo അക്കൗണ്ട് ഉപയോഗിച്ചോ വെബ്സൈറ്റിന്റെ സ്റ്റുഡിയോയിൽ സൈൻ ഇൻ ചെയ്യുന്നു. സ്റ്റുഡിയോ അവരുടെ പേര്, ഇമെയിൽ വിലാസം, പദവി എന്നിവ സൂക്ഷിക്കുന്നു. പാസ്‌വേഡ് ഒരു ഏകദിശാ ഹാഷ് ആയി മാത്രമേ സൂക്ഷിക്കൂ. രണ്ടു ഘട്ട സൈൻ ഇൻ പ്രവർത്തനക്ഷമമാക്കിയിട്ടുണ്ടെങ്കിൽ, എൻക്രിപ്റ്റ് ചെയ്ത ഒരു രഹസ്യ താക്കോലും ഹാഷ് ചെയ്ത വീണ്ടെടുക്കൽ കോഡുകളും അത് സൂക്ഷിക്കും.",
    mni: "ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤ ꯁꯦꯝꯒꯠꯂꯤꯕ ꯃꯤꯑꯣꯏꯁꯤꯡꯅ ꯄꯥꯁꯋ꯭ꯔꯗ ꯑꯃꯥ ꯁꯤꯖꯤꯟꯅꯗꯨꯅ, ꯅꯠꯇ꯭ꯔꯒ Google, Microsoft ꯅꯠꯇ꯭ꯔꯒ Yahoo ꯑꯦꯀꯥꯎꯟꯠ ꯑꯃꯥ ꯁꯤꯖꯤꯟꯅꯗꯨꯅ ꯃꯁꯤꯒꯤ ꯁ꯭ꯇꯨꯗꯤꯑꯣꯗ ꯁꯥꯏꯟ ꯏꯟ ꯇꯧꯏ꯫ ꯁ꯭ꯇꯨꯗꯤꯑꯣ ꯑꯁꯤꯅ ꯃꯈꯣꯏꯒꯤ ꯃꯃꯤꯡ, ꯏꯃꯦꯜ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯁꯨꯡ ꯊꯧꯗꯥꯡ ꯊꯝꯃꯤ꯫ ꯄꯥꯁꯋ꯭ꯔꯗ ꯑꯃꯥ ꯑꯃꯨꯛ ꯍꯟꯅ ꯍꯣꯡꯗꯣꯛꯄ ꯉꯝꯗꯕ ꯍꯦꯁ ꯑꯃꯥ ꯑꯣꯏꯅ ꯈꯛꯇ ꯊꯝꯃꯤ꯫ ꯈꯣꯡꯊꯥꯡ ꯑꯅꯤꯒꯤ ꯁꯥꯏꯟ ꯏꯟ ꯑꯣꯟ ꯇꯧꯔꯕꯗꯤ, ꯃꯁꯤꯅ ꯑꯦꯟꯀ꯭ꯔꯤꯞꯠ ꯇꯧꯔꯕ ꯑꯔꯣꯟꯕ ꯀꯣꯗ ꯑꯃꯥ ꯑꯃꯁꯨꯡ ꯍꯦꯁ ꯇꯧꯔꯕ ꯑꯃꯨꯛ ꯍꯟꯅ ꯆꯪꯅꯕ ꯀꯣꯗꯁꯤꯡ ꯊꯝꯃꯤ꯫",
    mr: "संकेतस्थळाचे संपादन करणाऱ्या व्यक्ती पासवर्डने, किंवा Google, Microsoft किंवा Yahoo खात्याने, त्याच्या स्टुडिओमध्ये साइन इन करतात. स्टुडिओ त्यांचे नाव, ईमेल पत्ता आणि भूमिका ठेवतो. पासवर्ड फक्त एकतर्फी हॅश म्हणून जतन केला जातो. दोन-टप्पी साइन इन सुरू केलेले असल्यास, ते एक एन्क्रिप्ट केलेले गुपित आणि हॅश केलेले रिकव्हरी कोड ठेवते.",
    ne: "वेबसाइट सम्पादन गर्ने व्यक्तिहरू पासवर्डबाट, वा Google, Microsoft वा Yahoo खाताबाट यसको स्टुडियोमा साइन इन गर्छन्। स्टुडियोले उनीहरूको नाम, इमेल ठेगाना र भूमिका राख्छ। पासवर्ड एकतर्फी ह्यासका रूपमा मात्र राखिन्छ। दुई-चरणको साइन इन सक्रिय गरिएको छ भने, त्यसले एउटा इन्क्रिप्ट गरिएको गोप्य कुञ्जी र ह्यास गरिएका रिकभरी कोडहरू राख्छ।",
    or: "ୱେବସାଇଟ ସମ୍ପାଦନା କରୁଥିବା ବ୍ୟକ୍ତିମାନେ ଏକ ପାସୱାର୍ଡ ମାଧ୍ୟମରେ, କିମ୍ବା ଏକ Google, Microsoft ବା Yahoo ଆକାଉଣ୍ଟ ମାଧ୍ୟମରେ ଏହାର ଷ୍ଟୁଡିଓରେ ସାଇନ୍ ଇନ୍ କରନ୍ତି। ଷ୍ଟୁଡିଓ ସେମାନଙ୍କ ନାମ, ଇମେଲ ଠିକଣା ଓ ଭୂମିକା ରଖେ। ପାସୱାର୍ଡକୁ କେବଳ ଏକ ଏକମୁଖୀ ହ୍ୟାସ୍ ଭାବେ ସଂରକ୍ଷଣ କରାଯାଏ। ଦୁଇ-ପଦକ୍ଷେପ ସାଇନ୍ ଇନ୍ ଚାଲୁ ଥିଲେ, ଏହା ଏକ ଏନକ୍ରିପ୍ଟ କରାଯାଇଥିବା ଗୋପନ ଚାବି ଏବଂ ହ୍ୟାସ୍ କରାଯାଇଥିବା ପୁନରୁଦ୍ଧାର କୋଡ୍ ରଖେ।",
    pa: "ਸਾਈਟ ਦਾ ਸੰਪਾਦਨ ਕਰਨ ਵਾਲੇ ਲੋਕ ਪਾਸਵਰਡ ਨਾਲ, ਜਾਂ Google, Microsoft ਜਾਂ Yahoo ਖਾਤੇ ਨਾਲ, ਇਸ ਦੇ ਸਟੂਡੀਓ ਵਿੱਚ ਸਾਈਨ ਇਨ ਕਰਦੇ ਹਨ। ਸਟੂਡੀਓ ਉਨ੍ਹਾਂ ਦਾ ਨਾਮ, ਈਮੇਲ ਪਤਾ ਅਤੇ ਭੂਮਿਕਾ ਰੱਖਦਾ ਹੈ। ਪਾਸਵਰਡ ਸਿਰਫ਼ ਇੱਕ-ਤਰਫ਼ਾ ਹੈਸ਼ ਵਜੋਂ ਸਟੋਰ ਕੀਤਾ ਜਾਂਦਾ ਹੈ। ਦੋ-ਪੜਾਵੀ ਸਾਈਨ ਇਨ, ਜਦੋਂ ਚਾਲੂ ਹੋਵੇ, ਇੱਕ ਇਨਕ੍ਰਿਪਟ ਕੀਤੀ ਗੁਪਤ ਜਾਣਕਾਰੀ ਅਤੇ ਹੈਸ਼ ਕੀਤੇ ਰਿਕਵਰੀ ਕੋਡ ਰੱਖਦਾ ਹੈ।",
    sa: "ये जनाः जालस्थानं सम्पादयन्ति, ते कूटशब्देन, Google, Microsoft, Yahoo वा इत्येतेषु कस्यचित् लेखया वा तस्य सम्पादन-कक्षं प्रविशन्ति। सम्पादन-कक्षः तेषां नाम, ई-पत्रसङ्केतं, भूमिकां च रक्षति। कूटशब्दः केवलम् एकदिशीय-हैश-रूपेण रक्ष्यते। द्विचरण-प्रवेशः सक्रियः चेत्, कूटलिखितम् एकं रहस्यं, हैश-रूपेण स्थितानि पुनःप्राप्ति-कूटानि च रक्षति।",
    sat: "ᱣᱮᱵᱥᱟᱭᱤᱴ ᱥᱟᱯᱲᱟᱣ ᱤᱫᱤ ᱠᱟᱱ ᱦᱚᱲ ᱫᱚ ᱫᱟᱱᱟᱝ ᱥᱟᱵᱟᱫᱽ ᱛᱮ, ᱥᱮ Google, Microsoft ᱥᱮ Yahoo ᱮᱠᱟᱶᱴ ᱛᱮ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱨᱮᱭᱟᱜ ᱥᱴᱩᱰᱤᱭᱳ ᱨᱮ ᱵᱚᱞᱚᱜᱼᱟᱠᱚ᱾ ᱥᱴᱩᱰᱤᱭᱳ ᱨᱮ ᱩᱱᱠᱩᱣᱟᱜ ᱧᱩᱛᱩᱢ, ᱤᱢᱮᱞ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱟᱨ ᱵᱷᱩᱢᱤᱠᱟ ᱫᱚᱦᱚᱜᱼᱟ᱾ ᱫᱟᱱᱟᱝ ᱥᱟᱵᱟᱫᱽ ᱫᱚ ᱮᱠᱮᱱ ᱩᱞᱴᱟᱹ ᱵᱟᱝ ᱜᱟᱱᱚᱜ ᱠᱟᱱ ᱠᱳᱰ ᱞᱮᱠᱟᱛᱮ ᱜᱮ ᱫᱚᱦᱚᱜᱼᱟ᱾ ᱵᱟᱨ ᱫᱷᱟᱯ ᱵᱚᱞᱚᱜ ᱪᱟᱹᱞᱩ ᱠᱷᱟᱱ, ᱢᱤᱫ ᱮᱱᱠᱨᱤᱯᱴ ᱟᱠᱟᱱ ᱩᱠᱩ ᱠᱳᱰ ᱟᱨ ᱩᱞᱴᱟᱹ ᱵᱟᱝ ᱜᱟᱱᱚᱜ ᱠᱟᱱ ᱞᱮᱠᱟᱛᱮ ᱵᱚᱫᱚᱞ ᱟᱠᱟᱱ ᱮᱠᱟᱶᱴ ᱫᱚᱦᱲᱟ ᱧᱟᱢ ᱞᱟᱹᱜᱤᱫ ᱠᱳᱰᱠᱚ ᱫᱚᱦᱚᱜᱼᱟ᱾",
    sd: "سائيٽ ۾ ترميم ڪندڙ ماڻهو ان جي اسٽوڊيو ۾ پاسورڊ سان، يا Google، Microsoft يا Yahoo جي کاتي سان سائن ان ڪن ٿا. اسٽوڊيو سندن نالو، اي ميل پتو ۽ ڪردار رکي ٿو. پاسورڊ رڳو هڪ طرفي هيش جي صورت ۾ محفوظ ڪيو وڃي ٿو. ٻن قدمن وارو سائن ان، جڏهن چالو هجي، هڪ انڪرپٽ ٿيل ڳجھي ڪنجي ۽ هيش ٿيل بحاليءَ جا ڪوڊ رکي ٿو.",
    ta: "தளத்தைத் தொகுப்பவர்கள், கடவுச்சொல் மூலமாகவோ Google, Microsoft அல்லது Yahoo கணக்கு மூலமாகவோ அதன் ஸ்டுடியோவில் உள்நுழைகிறார்கள். ஸ்டுடியோ அவர்களின் பெயர், மின்னஞ்சல் முகவரி, பங்கு ஆகியவற்றை வைத்திருக்கிறது. கடவுச்சொல் ஒருவழி ஹாஷ் வடிவில் மட்டுமே சேமிக்கப்படுகிறது. இரு-படி உள்நுழைவு இயக்கப்பட்டிருக்கும்போது, மறையாக்கம் செய்யப்பட்ட ஓர் இரகசியத் திறவுகோலையும் ஹாஷ் செய்யப்பட்ட மீட்புக் குறியீடுகளையும் அது வைத்திருக்கிறது.",
    te: "వెబ్‌సైట్‌ను సవరించే వ్యక్తులు పాస్‌వర్డ్‌తో గానీ, Google, Microsoft లేదా Yahoo ఖాతాతో గానీ దాని స్టూడియోలో సైన్ ఇన్ చేస్తారు. స్టూడియో వారి పేరును, ఈమెయిల్ చిరునామాను, పాత్రను ఉంచుకుంటుంది. పాస్‌వర్డ్ ఏకదిశ హాష్‌గా మాత్రమే భద్రపరచబడుతుంది. రెండు దశల సైన్ ఇన్ ఆన్ చేసి ఉన్నప్పుడు, అది ఎన్‌క్రిప్ట్ చేసిన ఒక రహస్య కీని, హాష్ చేసిన పునరుద్ధరణ కోడ్‌లను ఉంచుకుంటుంది.",
    ur: "سائٹ میں ترمیم کرنے والے افراد اس کے اسٹوڈیو میں پاس ورڈ کے ذریعے، یا Google، Microsoft یا Yahoo کے اکاؤنٹ کے ذریعے سائن ان کرتے ہیں۔ اسٹوڈیو ان کا نام، ای میل پتہ اور کردار رکھتا ہے۔ پاس ورڈ صرف یک طرفہ ہیش کی صورت میں محفوظ کیا جاتا ہے۔ دو مرحلوں والا سائن ان، جب آن ہو، ایک انکرپٹ شدہ خفیہ کلید اور ہیش کیے ہوئے بحالی کے کوڈ رکھتا ہے۔"
  },
  "Signing in with Google, Microsoft or Yahoo gives the site the account's email address and an account number from that company.": {
    as: "Google, Microsoft বা Yahoo-ৰ জৰিয়তে ছাইন ইন কৰিলে ৱেবছাইটটোৱে সেই কোম্পানীৰ পৰা একাউণ্টটোৰ ইমেইল ঠিকনা আৰু এটা একাউণ্ট নম্বৰ পায়।",
    brx: "Google, Microsoft एबा Yahoo जों साइन इन खालामब्ला, वेबसाइटआ बै एकाउन्टनि इमेइल थं आरो बै कम्पानिनिफ्राय मोनसे एकाउन्ट नम्बर मोनो।",
    doi: "Google, Microsoft जां Yahoo कन्नै साइन इन करने पर साइट गी उस कंपनी थमां खाते दा ई-मेल पता ते इक खाता नंबर मिलदा ऐ।",
    gu: "Google, Microsoft કે Yahoo વડે સાઇન ઇન કરવાથી સાઇટને ખાતાનું ઈમેલ સરનામું અને તે કંપની તરફથી એક ખાતા નંબર મળે છે.",
    kn: "Google, Microsoft ಅಥವಾ Yahoo ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿದಾಗ, ಆ ಸಂಸ್ಥೆಯಿಂದ ಜಾಲತಾಣಕ್ಕೆ ಆ ಖಾತೆಯ ಇಮೇಲ್ ವಿಳಾಸ ಮತ್ತು ಒಂದು ಖಾತೆ ಸಂಖ್ಯೆ ದೊರೆಯುತ್ತದೆ.",
    kok: "Google, Microsoft वा Yahoo खात्यान साइन इन केल्यार संकेतथळाक त्या कंपनये कडल्यान खात्याचो ईमेल पत्तो आनी खात्याचो एक क्रमांक मेळटा.",
    ks: "Google، Microsoft یا Yahoo ذریعہٕ سائن اِن کرنہٕ سٟتؠ چھِ سایٹس اکاؤنٹُک ای میل پتہٕ تہٕ تمہِ کمپنی نِشہِ اکھ اکاؤنٹ نمبر میلان۔",
    mai: "Google, Microsoft वा Yahoo सँ साइन इन कएला पर साइटकेँ ओहि कंपनीसँ खाताक ईमेल पता आ एकटा खाता संख्या भेटैत अछि।",
    ml: "Google, Microsoft അല്ലെങ്കിൽ Yahoo ഉപയോഗിച്ച് സൈൻ ഇൻ ചെയ്യുമ്പോൾ, ആ അക്കൗണ്ടിന്റെ ഇമെയിൽ വിലാസവും ആ കമ്പനി നൽകുന്ന ഒരു അക്കൗണ്ട് നമ്പറും വെബ്സൈറ്റിന് ലഭിക്കും.",
    mni: "Google, Microsoft ꯅꯠꯇ꯭ꯔꯒ Yahoo ꯁꯤꯖꯤꯟꯅꯗꯨꯅ ꯁꯥꯏꯟ ꯏꯟ ꯇꯧꯔꯕꯗꯤ, ꯀꯝꯄꯦꯅꯤ ꯑꯗꯨꯅ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯗ ꯑꯦꯀꯥꯎꯟꯠ ꯑꯗꯨꯒꯤ ꯏꯃꯦꯜ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯁꯨꯡ ꯑꯦꯀꯥꯎꯟꯠ ꯅꯝꯕꯔ ꯑꯃꯥ ꯄꯤꯏ꯫",
    mr: "Google, Microsoft किंवा Yahoo खात्याने साइन इन केल्यावर संकेतस्थळाला त्या कंपनीकडून खात्याचा ईमेल पत्ता आणि एक खाते क्रमांक मिळतो.",
    ne: "Google, Microsoft वा Yahoo बाट साइन इन गर्दा वेबसाइटले त्यस कम्पनीबाट खाताको इमेल ठेगाना र एउटा खाता नम्बर पाउँछ।",
    or: "Google, Microsoft ବା Yahoo ମାଧ୍ୟମରେ ସାଇନ୍ ଇନ୍ କଲେ ୱେବସାଇଟଟି ସେହି ଆକାଉଣ୍ଟର ଇମେଲ ଠିକଣା ଏବଂ ସେହି କମ୍ପାନୀଠାରୁ ଏକ ଆକାଉଣ୍ଟ ନମ୍ବର ପାଏ।",
    pa: "Google, Microsoft ਜਾਂ Yahoo ਨਾਲ ਸਾਈਨ ਇਨ ਕਰਨ ’ਤੇ ਸਾਈਟ ਨੂੰ ਖਾਤੇ ਦਾ ਈਮੇਲ ਪਤਾ ਅਤੇ ਉਸ ਕੰਪਨੀ ਵੱਲੋਂ ਇੱਕ ਖਾਤਾ ਨੰਬਰ ਮਿਲਦਾ ਹੈ।",
    sa: "Google, Microsoft, Yahoo वा इत्येतेषु कस्यचित् लेखया प्रवेशे कृते जालस्थानं तस्मात् समवायात् लेखायाः ई-पत्रसङ्केतम् एकां लेखा-सङ्ख्यां च प्राप्नोति।",
    sat: "Google, Microsoft ᱥᱮ Yahoo ᱛᱮ ᱵᱚᱞᱚᱜ ᱠᱷᱟᱱ, ᱣᱮᱵᱥᱟᱭᱤᱴ ᱫᱚ ᱚᱱᱟ ᱠᱚᱢᱯᱟᱱᱤ ᱠᱷᱚᱱ ᱮᱠᱟᱶᱴ ᱨᱮᱭᱟᱜ ᱤᱢᱮᱞ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱟᱨ ᱢᱤᱫ ᱮᱠᱟᱶᱴ ᱱᱚᱢᱵᱚᱨ ᱧᱟᱢᱟ᱾",
    sd: "Google، Microsoft يا Yahoo سان سائن ان ڪرڻ سان سائيٽ کي کاتي جو اي ميل پتو ۽ ان ڪمپنيءَ طرفان هڪ کاتي نمبر ملي ٿو.",
    ta: "Google, Microsoft அல்லது Yahoo மூலம் உள்நுழையும்போது, அந்த நிறுவனத்திடமிருந்து கணக்கின் மின்னஞ்சல் முகவரியும் ஒரு கணக்கு எண்ணும் தளத்துக்குக் கிடைக்கின்றன.",
    te: "Google, Microsoft లేదా Yahoo ద్వారా సైన్ ఇన్ చేసినప్పుడు, ఆ సంస్థ నుండి ఖాతా ఈమెయిల్ చిరునామా, ఒక ఖాతా నంబర్ వెబ్‌సైట్‌కు అందుతాయి.",
    ur: "Google، Microsoft یا Yahoo کے ذریعے سائن ان کرنے سے سائٹ کو اکاؤنٹ کا ای میل پتہ اور اس کمپنی کی طرف سے ایک اکاؤنٹ نمبر ملتا ہے۔"
  },
  "Each sign-in records the internet address and browser used, and is removed seven days after it ends. Every sign-in attempt, and every change an editor makes, also goes into the activity record, with the email address and internet address used.": {
    as: "প্ৰতিটো ছাইন ইনত ব্যৱহাৰ কৰা ইণ্টাৰনেট ঠিকনা আৰু ব্ৰাউজাৰ নথিভুক্ত হয়, আৰু ছাইন ইন শেষ হোৱাৰ সাত দিনৰ পিছত তাক আঁতৰোৱা হয়। ছাইন ইনৰ প্ৰতিটো প্ৰচেষ্টা, আৰু কোনো সম্পাদকে কৰা প্ৰতিটো পৰিৱৰ্তন, ব্যৱহাৰ কৰা ইমেইল ঠিকনা আৰু ইণ্টাৰনেট ঠিকনাৰ সৈতে কাৰ্যকলাপৰ অভিলেখতো যায়।",
    brx: "मोनफ्रोम साइन इनआ बाहायनाय इन्टारनेट थं आरो ब्राउजारखौ रेबगान्थि खालामो, आरो जोबनायनि सानस्नि उनाव बेखौ बोखारजायो। साइन इन खालामनो मोनफ्रोम नाजानाय, आरो सुजुगिरि सासेआ खालामनाय मोनफ्रोम सोलायनाय, बाहायनाय इमेइल थं आरो इन्टारनेट थंजों लोगोसे मावनायनि रेबगान्थियावबो थाङो।",
    doi: "हर साइन इन बरते गेदे इंटरनेट पते ते ब्राउजर गी दर्ज करदा ऐ, ते खत्म होने दे सत्त दिनें बाद हटाई दित्ता जंदा ऐ। साइन इन दी हर कोशश, ते कुसै संपादक दे पासेआ कीती गेदी हर तब्दीली, बरते गेदे ई-मेल पते ते इंटरनेट पते समेत, गतिविधि रिकार्ड च बी जंदी ऐ।",
    gu: "દરેક સાઇન ઇન વાપરેલું ઇન્ટરનેટ સરનામું અને બ્રાઉઝર નોંધે છે, અને તે પૂરું થયાના સાત દિવસ પછી તેને દૂર કરવામાં આવે છે. સાઇન ઇન કરવાનો દરેક પ્રયાસ, અને સંપાદક કરે તે દરેક ફેરફાર, વાપરેલા ઈમેલ સરનામા અને ઇન્ટરનેટ સરનામા સાથે પ્રવૃત્તિ અભિલેખમાં પણ જાય છે.",
    kn: "ಪ್ರತಿ ಸೈನ್ ಇನ್, ಬಳಸಿದ ಇಂಟರ್ನೆಟ್ ಪ್ರೋಟೋಕಾಲ್ ವಿಳಾಸ ಮತ್ತು ಬ್ರೌಸರ್ ಅನ್ನು ದಾಖಲಿಸುತ್ತದೆ; ಸೈನ್ ಇನ್ ಕೊನೆಗೊಂಡ ಏಳು ದಿನಗಳ ನಂತರ ಅದನ್ನು ತೆಗೆದುಹಾಕಲಾಗುತ್ತದೆ. ಪ್ರತಿ ಸೈನ್ ಇನ್ ಪ್ರಯತ್ನ, ಮತ್ತು ಸಂಪಾದಕರು ಮಾಡುವ ಪ್ರತಿ ಬದಲಾವಣೆ, ಬಳಸಿದ ಇಮೇಲ್ ವಿಳಾಸ ಮತ್ತು ಇಂಟರ್ನೆಟ್ ಪ್ರೋಟೋಕಾಲ್ ವಿಳಾಸದೊಂದಿಗೆ, ಚಟುವಟಿಕೆ ದಾಖಲೆಗೂ ಸೇರುತ್ತದೆ.",
    kok: "दरेक साइन इन वापरिल्लो इंटरनेट पत्तो आनी ब्राउझर नोंद करता, आनी तें सोंपल्या उपरांत सात दिसांनी तें काडून उडयतात. साइन इन करपाचो दरेक यत्न, आनी संपादक करता तो दरेक बदल, वापरिल्लो ईमेल पत्तो आनी इंटरनेट पत्तो हांचे सयत, वावराच्या नोंदपटयेंतूय वता.",
    ks: "ہر سائن اِن چھُ استعمال کرنہٕ آمُت انٹرنیٹ پتہٕ تہٕ براؤزر درٕج کران، تہٕ ختم گژھنہٕ سَتھ دۄہ پتہٕ چھُ ہٹاونہٕ یِوان۔ سائن اِن کرنٕچ ہر کوٗشِش، تہٕ ہر تبدیلی یۄس کانٛہہ ایڈیٹر کرِ، چھےٚ سرگرمی ریکارڈس منٛز تہِ درٕج گژھان، امہِ سٟتؠ سٟتؠ استعمال کرنہٕ آمُت ای میل پتہٕ تہٕ انٹرنیٹ پتہٕ تہِ۔",
    mai: "प्रत्येक साइन इनमे उपयोग कएल इंटरनेट पता आ ब्राउजर दर्ज होइत अछि, आ साइन इन समाप्त भेलाक सात दिन बाद ओकरा हटा देल जाइत अछि। साइन इनक प्रत्येक प्रयास, आ कोनो संपादकक कएल प्रत्येक बदलाव, उपयोग कएल ईमेल पता आ इंटरनेट पताक संग, गतिविधि अभिलेखमे सेहो जाइत अछि।",
    ml: "ഓരോ സൈൻ ഇൻ സെഷനും ഉപയോഗിച്ച ഇന്റർനെറ്റ് പ്രോട്ടോക്കോൾ വിലാസവും ബ്രൗസറും രേഖപ്പെടുത്തുന്നു; സെഷൻ അവസാനിച്ച് ഏഴു ദിവസത്തിനു ശേഷം അത് നീക്കം ചെയ്യും. ഓരോ സൈൻ ഇൻ ശ്രമവും ഒരു എഡിറ്റർ വരുത്തുന്ന ഓരോ മാറ്റവും, ഉപയോഗിച്ച ഇമെയിൽ വിലാസവും ഇന്റർനെറ്റ് പ്രോട്ടോക്കോൾ വിലാസവും സഹിതം, പ്രവർത്തനങ്ങളുടെ രേഖയിലും ചേർക്കുന്നു.",
    mni: "ꯁꯥꯏꯟ ꯏꯟ ꯈꯨꯗꯤꯡꯃꯛꯇ ꯁꯤꯖꯤꯟꯅꯈꯤꯕ ꯏꯟꯇꯔꯅꯦꯠ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯁꯨꯡ ꯕ꯭ꯔꯥꯎꯖꯔ ꯔꯦꯀꯣꯔꯗ ꯇꯧꯏ, ꯑꯃꯁꯨꯡ ꯁꯥꯏꯟ ꯏꯟ ꯑꯗꯨ ꯂꯣꯏꯔꯕꯗꯒꯤ ꯅꯨꯃꯤꯠ ꯇꯔꯦꯠꯀꯤ ꯃꯇꯨꯡꯗ ꯃꯗꯨ ꯂꯧꯊꯣꯛꯀꯅꯤ꯫ ꯁꯥꯏꯟ ꯏꯟ ꯇꯧꯅꯕ ꯍꯣꯠꯅꯕ ꯈꯨꯗꯤꯡꯃꯛ, ꯑꯃꯁꯨꯡ ꯑꯦꯗꯤꯇꯔ ꯑꯃꯅ ꯇꯧꯕ ꯍꯣꯡꯗꯣꯛꯄ ꯈꯨꯗꯤꯡꯃꯛ, ꯁꯤꯖꯤꯟꯅꯈꯤꯕ ꯏꯃꯦꯜ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯁꯨꯡ ꯏꯟꯇꯔꯅꯦꯠ ꯑꯦꯗ꯭ꯔꯦꯁꯀ ꯂꯣꯏꯅꯅ ꯊꯕꯛꯀꯤ ꯔꯦꯀꯣꯔꯗꯇꯁꯨ ꯆꯪꯏ꯫",
    mr: "प्रत्येक साइन इन वापरलेला इंटरनेट पत्ता आणि ब्राउझर नोंदवते, आणि ते संपल्यानंतर सात दिवसांनी काढून टाकले जाते. साइन इनचा प्रत्येक प्रयत्न, आणि संपादक करत असलेला प्रत्येक बदल, वापरलेला ईमेल पत्ता आणि इंटरनेट पत्ता यांच्यासह, क्रियाकलाप नोंदवहीतही जातो.",
    ne: "हरेक साइन इनमा प्रयोग गरिएको इन्टरनेट ठेगाना र ब्राउजर अभिलेख गरिन्छ, र साइन इन सकिएको सात दिनपछि त्यसलाई हटाइन्छ। साइन इनको हरेक प्रयास, र कुनै सम्पादकले गर्ने हरेक परिवर्तन, प्रयोग गरिएको इमेल ठेगाना र इन्टरनेट ठेगानासहित, गतिविधि अभिलेखमा पनि जान्छ।",
    or: "ପ୍ରତ୍ୟେକ ସାଇନ୍ ଇନ୍ ବ୍ୟବହୃତ ଇଣ୍ଟରନେଟ ଠିକଣା ଓ ବ୍ରାଉଜର ଲିପିବଦ୍ଧ କରେ, ଏବଂ ତାହା ଶେଷ ହେବାର ସାତ ଦିନ ପରେ ହଟାଇ ଦିଆଯାଏ। ପ୍ରତ୍ୟେକ ସାଇନ୍ ଇନ୍ ପ୍ରୟାସ, ଏବଂ ଜଣେ ସମ୍ପାଦକ କରୁଥିବା ପ୍ରତ୍ୟେକ ପରିବର୍ତ୍ତନ, ବ୍ୟବହୃତ ଇମେଲ ଠିକଣା ଓ ଇଣ୍ଟରନେଟ ଠିକଣା ସହିତ, କାର୍ଯ୍ୟକଳାପ ଅଭିଲେଖରେ ମଧ୍ୟ ଯାଏ।",
    pa: "ਹਰ ਸਾਈਨ ਇਨ ਵਰਤਿਆ ਗਿਆ ਇੰਟਰਨੈੱਟ ਪਤਾ ਅਤੇ ਬ੍ਰਾਊਜ਼ਰ ਦਰਜ ਕਰਦਾ ਹੈ, ਅਤੇ ਇਸ ਦੇ ਖ਼ਤਮ ਹੋਣ ਤੋਂ ਸੱਤ ਦਿਨ ਬਾਅਦ ਇਸ ਨੂੰ ਹਟਾ ਦਿੱਤਾ ਜਾਂਦਾ ਹੈ। ਸਾਈਨ ਇਨ ਦੀ ਹਰ ਕੋਸ਼ਿਸ਼, ਅਤੇ ਕਿਸੇ ਸੰਪਾਦਕ ਵੱਲੋਂ ਕੀਤੀ ਹਰ ਤਬਦੀਲੀ, ਵਰਤੇ ਗਏ ਈਮੇਲ ਪਤੇ ਅਤੇ ਇੰਟਰਨੈੱਟ ਪਤੇ ਸਮੇਤ, ਸਰਗਰਮੀ ਰਿਕਾਰਡ ਵਿੱਚ ਵੀ ਜਾਂਦੀ ਹੈ।",
    sa: "प्रत्येकः प्रवेशः प्रयुक्तौ अन्तर्जाल-सङ्केतं ब्राउजरं च अभिलिखति, स्वसमाप्तेः सप्तदिनानन्तरं च अपाक्रियते। प्रवेशस्य प्रत्येकः प्रयत्नः, सम्पादकेन कृतं प्रत्येकं परिवर्तनं च, प्रयुक्तेन ई-पत्रसङ्केतेन अन्तर्जाल-सङ्केतेन च सह, क्रियाकलाप-अभिलेखम् अपि प्रविशतः।",
    sat: "ᱡᱚᱛᱚ ᱵᱚᱞᱚᱜ ᱨᱮ ᱵᱮᱵᱷᱟᱨ ᱟᱠᱟᱱ ᱤᱱᱴᱟᱨᱱᱮᱴ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱟᱨ ᱵᱨᱟᱣᱡᱚᱨ ᱚᱞ ᱫᱚᱦᱚᱜᱼᱟ, ᱟᱨ ᱵᱚᱞᱚᱜ ᱪᱟᱵᱟ ᱠᱷᱟᱱ ᱮᱭᱟᱭ ᱢᱟᱦᱟᱸ ᱛᱟᱭᱚᱢ ᱚᱱᱟ ᱚᱪᱚᱜᱚᱜᱼᱟ᱾ ᱡᱚᱛᱚ ᱵᱚᱞᱚᱜ ᱠᱩᱨᱩᱢᱩᱴᱩ, ᱟᱨ ᱥᱟᱯᱲᱟᱣᱤᱡ ᱦᱚᱛᱮᱛᱮ ᱡᱚᱛᱚ ᱵᱚᱫᱚᱞ, ᱵᱮᱵᱷᱟᱨ ᱟᱠᱟᱱ ᱤᱢᱮᱞ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱟᱨ ᱤᱱᱴᱟᱨᱱᱮᱴ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱥᱟᱶ ᱠᱟᱹᱢᱤ ᱨᱮᱠᱟᱸᱰ ᱨᱮ ᱦᱚᱸ ᱥᱮᱞᱮᱫᱚᱜᱼᱟ᱾",
    sd: "هر سائن ان ۾ استعمال ٿيل انٽرنيٽ پتو ۽ برائوزر درج ٿئي ٿو، ۽ سائن ان ختم ٿيڻ کان ست ڏينهن پوءِ ان کي هٽايو وڃي ٿو. سائن ان جي هر ڪوشش، ۽ ڪنهن ايڊيٽر جي ڪيل هر تبديلي به، استعمال ٿيل اي ميل پتي ۽ انٽرنيٽ پتي سميت سرگرمين جي رڪارڊ ۾ درج ٿئي ٿي.",
    ta: "ஒவ்வொரு உள்நுழைவும் பயன்படுத்தப்பட்ட இணைய நெறிமுறை முகவரியையும் உலாவியையும் குறித்து வைக்கிறது; அந்த உள்நுழைவு முடிந்து ஏழு நாட்களுக்குப் பிறகு அது நீக்கப்படுகிறது. ஒவ்வொரு உள்நுழைவு முயற்சியும், ஒரு தொகுப்பாளர் செய்யும் ஒவ்வொரு மாற்றமும், பயன்படுத்தப்பட்ட மின்னஞ்சல் முகவரி மற்றும் இணைய நெறிமுறை முகவரியுடன், செயல்பாட்டுப் பதிவேட்டிலும் சேர்க்கப்படுகின்றன.",
    te: "ప్రతి సైన్ ఇన్ ఉపయోగించిన ఐపీ చిరునామాను, బ్రౌజర్‌ను నమోదు చేస్తుంది; ఆ సైన్ ఇన్ ముగిసిన ఏడు రోజుల తర్వాత అది తొలగించబడుతుంది. ప్రతి సైన్ ఇన్ ప్రయత్నం, సంపాదకులు చేసే ప్రతి మార్పు, ఉపయోగించిన ఈమెయిల్ చిరునామా, ఐపీ చిరునామాతో సహా, కార్యకలాపాల రికార్డులోకి కూడా చేరుతాయి.",
    ur: "ہر سائن ان میں استعمال کیا گیا انٹرنیٹ پتہ اور براؤزر درج ہوتا ہے، اور سائن ان ختم ہونے کے سات دن بعد اسے ہٹا دیا جاتا ہے۔ سائن ان کی ہر کوشش، اور کسی مدیر کی کی ہوئی ہر تبدیلی بھی، استعمال کیے گئے ای میل پتے اور انٹرنیٹ پتے کے ساتھ سرگرمی کے ریکارڈ میں درج ہوتی ہے۔"
  },
  "When an editor's account is erased, its personal details are cleared and its sign-ins ended. Its entries in the activity record remain.": {
    as: "কোনো সম্পাদকৰ একাউণ্ট মচি পেলোৱা হ’লে, তাৰ ব্যক্তিগত বিৱৰণ আঁতৰোৱা হয় আৰু তাৰ ছাইন ইনবোৰ শেষ কৰা হয়। কাৰ্যকলাপৰ অভিলেখত তাৰ প্ৰৱিষ্টিবোৰ থাকি যায়।",
    brx: "सुजुगिरि सासेनि एकाउन्टआ बोखारजाब्ला, बेनि गावारि गुदि-खिथाफोरखौ बोखारजायो आरो बेनि साइन इनफोरखौ बन्द खालामजायो। मावनायनि रेबगान्थियाव बेनि रेबसुंफोरा थाबाय थायो।",
    doi: "जदूं कुसै संपादक दा खाता मटाया जंदा ऐ, तां उसदा निजी ब्यौरा साफ करी दित्ता जंदा ऐ ते उसदे साइन इन खत्म करी दित्ते जंदे न। गतिविधि रिकार्ड च उसदियां प्रविश्टियां बनी दियां रौंह्दियां न।",
    gu: "જ્યારે કોઈ સંપાદકનું ખાતું ભૂંસી નાખવામાં આવે છે, ત્યારે તેની વ્યક્તિગત વિગતો સાફ કરવામાં આવે છે અને તેનાં સાઇન ઇન સમાપ્ત કરવામાં આવે છે. પ્રવૃત્તિ અભિલેખમાં તેની નોંધો રહે છે.",
    kn: "ಸಂಪಾದಕರ ಖಾತೆಯನ್ನು ಅಳಿಸಿಹಾಕಿದಾಗ, ಅದರ ವೈಯಕ್ತಿಕ ವಿವರಗಳನ್ನು ತೆರವುಗೊಳಿಸಲಾಗುತ್ತದೆ ಮತ್ತು ಅದರ ಸೈನ್ ಇನ್‌ಗಳನ್ನು ಕೊನೆಗೊಳಿಸಲಾಗುತ್ತದೆ. ಚಟುವಟಿಕೆ ದಾಖಲೆಯಲ್ಲಿರುವ ಅದರ ನಮೂದುಗಳು ಉಳಿಯುತ್ತವೆ.",
    kok: "एखाद्या संपादकाचें खातें पुसून उडयतात तेन्ना, ताचो वैयक्तीक तपशील साफ करतात आनी ताचीं साइन इन सोंपयतात. वावराच्या नोंदपटयेंतल्यो ताच्यो नोंदी उरतात.",
    ks: "ییٚلہِ کُنہِ ایڈیٹرٕ سُنٛد اکاؤنٹ مِٹاونہٕ یِیہِ، تیٚلہِ چھےٚ امِچہِ شخصی تفصیلات صاف کرنہٕ یِوان تہٕ امِکؠ سائن اِن چھِ ختم کرنہٕ یِوان۔ سرگرمی ریکارڈس منٛز چھِ امہِ متعلق درٕج نوٹ روزان۔",
    mai: "जखन कोनो संपादकक खाता मेटाओल जाइत अछि, तखन ओकर व्यक्तिगत विवरण हटा देल जाइत अछि आ ओकर साइन इन समाप्त कऽ देल जाइत अछि। गतिविधि अभिलेखमे ओकर प्रविष्टि बनल रहैत अछि।",
    ml: "ഒരു എഡിറ്ററുടെ അക്കൗണ്ട് മായ്ക്കുമ്പോൾ, അതിലെ വ്യക്തിഗത വിവരങ്ങൾ നീക്കുകയും അതിന്റെ സൈൻ ഇൻ സെഷനുകൾ അവസാനിപ്പിക്കുകയും ചെയ്യും. പ്രവർത്തനങ്ങളുടെ രേഖയിലുള്ള അതിന്റെ എൻട്രികൾ നിലനിൽക്കും.",
    mni: "ꯑꯦꯗꯤꯇꯔ ꯑꯃꯒꯤ ꯑꯦꯀꯥꯎꯟꯠ ꯂꯧꯊꯣꯛꯂꯕꯗꯤ, ꯃꯁꯤꯒꯤ ꯃꯁꯥꯒꯤ ꯑꯀꯨꯞꯄ ꯃꯔꯣꯜꯁꯤꯡ ꯂꯧꯊꯣꯛꯀꯅꯤ ꯑꯃꯁꯨꯡ ꯃꯁꯤꯒꯤ ꯁꯥꯏꯟ ꯏꯟꯁꯤꯡ ꯂꯣꯏꯁꯤꯟꯒꯅꯤ꯫ ꯊꯕꯛꯀꯤ ꯔꯦꯀꯣꯔꯗꯇ ꯂꯩꯕ ꯃꯁꯤꯒꯤ ꯑꯦꯟꯇ꯭ꯔꯤꯁꯤꯡ ꯂꯩꯔꯤꯒꯅꯤ꯫",
    mr: "एखाद्या संपादकाचे खाते पुसून टाकले जाते तेव्हा त्याचे वैयक्तिक तपशील मिटवले जातात आणि त्याची साइन इन संपवली जातात. क्रियाकलाप नोंदवहीतील त्याच्या नोंदी राहतात.",
    ne: "कुनै सम्पादकको खाता मेटाइँदा त्यसका व्यक्तिगत विवरणहरू हटाइन्छन् र त्यसका साइन इनहरू अन्त्य गरिन्छन्। गतिविधि अभिलेखमा त्यसका प्रविष्टिहरू रहिरहन्छन्।",
    or: "କୌଣସି ସମ୍ପାଦକଙ୍କ ଆକାଉଣ୍ଟ ଲିଭାଇ ଦିଆଗଲେ, ଏହାର ବ୍ୟକ୍ତିଗତ ବିବରଣୀ ହଟାଇ ଦିଆଯାଏ ଏବଂ ଏହାର ସାଇନ୍ ଇନ୍ ଶେଷ କରିଦିଆଯାଏ। କାର୍ଯ୍ୟକଳାପ ଅଭିଲେଖରେ ଏହାର ପ୍ରବିଷ୍ଟିଗୁଡ଼ିକ ରହିଯାଏ।",
    pa: "ਜਦੋਂ ਕਿਸੇ ਸੰਪਾਦਕ ਦਾ ਖਾਤਾ ਮਿਟਾਇਆ ਜਾਂਦਾ ਹੈ, ਤਾਂ ਉਸ ਦੇ ਨਿੱਜੀ ਵੇਰਵੇ ਸਾਫ਼ ਕਰ ਦਿੱਤੇ ਜਾਂਦੇ ਹਨ ਅਤੇ ਉਸ ਦੇ ਸਾਈਨ ਇਨ ਖ਼ਤਮ ਕਰ ਦਿੱਤੇ ਜਾਂਦੇ ਹਨ। ਸਰਗਰਮੀ ਰਿਕਾਰਡ ਵਿੱਚ ਉਸ ਦੇ ਇੰਦਰਾਜ ਬਣੇ ਰਹਿੰਦੇ ਹਨ।",
    sa: "यदा कस्यचित् सम्पादकस्य लेखा प्रमार्ज्यते, तदा तस्याः वैयक्तिकं विवरणम् अपाक्रियते, तस्याः प्रवेशाः च समाप्यन्ते। क्रियाकलाप-अभिलेखे तस्याः प्रविष्टयः तिष्ठन्ति।",
    sat: "ᱥᱟᱯᱲᱟᱣᱤᱡᱟᱜ ᱮᱠᱟᱶᱴ ᱢᱮᱴᱟᱣ ᱦᱩᱭ ᱠᱷᱟᱱ, ᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱰᱟᱰᱦᱟ ᱵᱤᱵᱨᱚᱬ ᱥᱟᱯᱷᱟ ᱦᱩᱭᱩᱜᱼᱟ ᱟᱨ ᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱵᱚᱞᱚᱜᱠᱚ ᱪᱟᱵᱟᱜᱼᱟ᱾ ᱠᱟᱹᱢᱤ ᱨᱮᱠᱟᱸᱰ ᱨᱮ ᱚᱱᱟ ᱮᱠᱟᱶᱴ ᱵᱟᱵᱚᱛ ᱚᱞ ᱫᱚᱦᱚ ᱟᱠᱟᱱ ᱠᱟᱛᱷᱟᱠᱚ ᱫᱚ ᱛᱟᱦᱮᱸᱱᱟ᱾",
    sd: "جڏهن ڪنهن ايڊيٽر جو کاتو ميٽيو وڃي ٿو، ته ان جا ذاتي تفصيل صاف ڪيا وڃن ٿا ۽ ان جا سائن ان ختم ڪيا وڃن ٿا. سرگرمين جي رڪارڊ ۾ ان بابت جيڪو ڪجھ درج آهي، اهو برقرار رهي ٿو.",
    ta: "ஒரு தொகுப்பாளரின் கணக்கு அழிக்கப்படும்போது, அதன் தனிப்பட்ட விவரங்கள் அகற்றப்பட்டு, அதன் உள்நுழைவுகள் முடிவுக்குக் கொண்டுவரப்படுகின்றன. செயல்பாட்டுப் பதிவேட்டில் உள்ள அதன் பதிவுகள் தொடர்ந்து இருக்கும்.",
    te: "ఒక సంపాదకుని ఖాతా చెరిపివేయబడినప్పుడు, దాని వ్యక్తిగత వివరాలు తీసివేయబడతాయి, దాని సైన్ ఇన్‌లు ముగించబడతాయి. కార్యకలాపాల రికార్డులోని దాని నమోదులు ఉండిపోతాయి.",
    ur: "جب کسی مدیر کا اکاؤنٹ مٹا دیا جاتا ہے تو اس کی ذاتی تفصیلات صاف کر دی جاتی ہیں اور اس کے سائن ان ختم کر دیے جاتے ہیں۔ سرگرمی کے ریکارڈ میں اس کے بارے میں جو کچھ درج ہے، وہ باقی رہتا ہے۔"
  },
  "Security records and counts": {
    as: "নিৰাপত্তাৰ অভিলেখ আৰু গণনা",
    brx: "रैखाथिनि रेबगान्थि आरो अनजिमाफोर",
    doi: "सुरक्षा रिकार्ड ते गिनतियां",
    gu: "સુરક્ષા અભિલેખો અને ગણતરીઓ",
    kn: "ಭದ್ರತಾ ದಾಖಲೆಗಳು ಮತ್ತು ಎಣಿಕೆಗಳು",
    kok: "सुरक्षेच्यो नोंदी आनी मेजणी",
    ks: "سیکورٹی ریکارڈ تہٕ تعداد",
    mai: "सुरक्षा अभिलेख आ गणना",
    ml: "സുരക്ഷാ രേഖകളും കണക്കുകളും",
    mni: "ꯉꯥꯛꯁꯦꯟꯕꯒꯤ ꯔꯦꯀꯣꯔꯗꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯃꯁꯤꯡ ꯊꯤꯕ",
    mr: "सुरक्षा नोंदी आणि मोजणी",
    ne: "सुरक्षा अभिलेख र गणना",
    or: "ନିରାପତ୍ତା ଅଭିଲେଖ ଏବଂ ଗଣନା",
    pa: "ਸੁਰੱਖਿਆ ਰਿਕਾਰਡ ਅਤੇ ਗਿਣਤੀਆਂ",
    sa: "सुरक्षा-अभिलेखाः गणनाः च",
    sat: "ᱨᱩᱠᱷᱤᱭᱟᱹ ᱨᱮᱠᱟᱸᱰ ᱟᱨ ᱞᱮᱠᱷᱟ",
    sd: "حفاظتي رڪارڊ ۽ ڳڻپ",
    ta: "பாதுகாப்புப் பதிவுகளும் எண்ணிக்கைகளும்",
    te: "భద్రతా రికార్డులు మరియు లెక్కలు",
    ur: "حفاظتی ریکارڈ اور گنتی"
  },
  "The activity record notes who signed in or changed what, and when, with the internet address and browser used, along with each contact message and event registration. The Centre keeps it so that it can always say who did what. At present nothing in it is deleted.": {
    as: "কাৰ্যকলাপৰ অভিলেখত কোনে ছাইন ইন কৰিছিল বা কোনে কি সলনি কৰিছিল আৰু কেতিয়া, সেয়া ব্যৱহাৰ কৰা ইণ্টাৰনেট ঠিকনা আৰু ব্ৰাউজাৰৰ সৈতে টুকি ৰখা হয়, লগতে প্ৰতিটো যোগাযোগৰ বাৰ্তা আৰু অনুষ্ঠানৰ পঞ্জীয়নো। কেন্দ্ৰই ইয়াক ৰাখে, যাতে কোনে কি কৰিছিল সেয়া কেন্দ্ৰই সদায় ক’ব পাৰে। বৰ্তমান ইয়াৰ একোৱেই মচা নহয়।",
    brx: "मावनायनि रेबगान्थिआ सोर साइन इन खालामदों एबा सोर मा सोलायदों, आरो माब्ला, बाहायनाय इन्टारनेट थं आरो ब्राउजारजों लोगोसे रेबगान्थि खालामो, आरो मोनफ्रोम फोनांजाब लाइजाम आरो हाबाफारिनि रेबथुमनायखौबो रेबगान्थि खालामो। मिरुआ बेखौ लाखियो, जाहाथे सोर मा मावदों बेखौ मिरुआ जेब्लाबो बुंनो हायो। दानो बेनि जेबोखौ बोखारजाया।",
    doi: "गतिविधि रिकार्ड, बरते गेदे इंटरनेट पते ते ब्राउजर समेत, एह् दर्ज करदा ऐ जे कुसनै साइन इन कीता जां कुसनै केह् बदलेआ, ते कदूं; इस च हर राबता सनेहा ते हर कार्यक्रम पंजीकरण बी दर्ज होंदा ऐ। केंदर इसगी इस लेई रखदा ऐ तां जे ओह् सदा दस्सी सकै जे कुसनै केह् कीता। इस बेल्लै इस चा किश बी नेईं हटाया जंदा।",
    gu: "પ્રવૃત્તિ અભિલેખ નોંધે છે કે કોણે સાઇન ઇન કર્યું કે શું બદલ્યું, અને ક્યારે, વાપરેલા ઇન્ટરનેટ સરનામા અને બ્રાઉઝર સાથે, અને તેની સાથે દરેક સંપર્ક સંદેશ અને કાર્યક્રમ માટેની નોંધણી પણ નોંધે છે. કેન્દ્ર તેને રાખે છે જેથી તે હંમેશાં કહી શકે કે કોણે શું કર્યું. હાલમાં તેમાંથી કંઈ પણ કાઢી નાખવામાં આવતું નથી.",
    kn: "ಯಾರು ಸೈನ್ ಇನ್ ಮಾಡಿದರು ಅಥವಾ ಏನನ್ನು ಬದಲಿಸಿದರು, ಮತ್ತು ಯಾವಾಗ ಎಂಬುದನ್ನು, ಬಳಸಿದ ಇಂಟರ್ನೆಟ್ ಪ್ರೋಟೋಕಾಲ್ ವಿಳಾಸ ಮತ್ತು ಬ್ರೌಸರ್ ಸಹಿತ, ಚಟುವಟಿಕೆ ದಾಖಲೆ ದಾಖಲಿಸುತ್ತದೆ; ಜೊತೆಗೆ ಪ್ರತಿ ಸಂಪರ್ಕ ಸಂದೇಶವನ್ನು ಮತ್ತು ಕಾರ್ಯಕ್ರಮ ನೋಂದಣಿಯನ್ನೂ ದಾಖಲಿಸುತ್ತದೆ. ಯಾರು ಏನು ಮಾಡಿದರು ಎಂಬುದನ್ನು ಯಾವಾಗಲೂ ಹೇಳಲು ಸಾಧ್ಯವಾಗುವಂತೆ ಕೇಂದ್ರ ಇದನ್ನು ಇರಿಸಿಕೊಳ್ಳುತ್ತದೆ. ಸದ್ಯಕ್ಕೆ ಇದರಲ್ಲಿನ ಯಾವುದನ್ನೂ ಅಳಿಸಲಾಗುವುದಿಲ್ಲ.",
    kok: "वावराच्या नोंदपटयेंत कोणें साइन इन केलें वा कोणें कितें बदललें, आनी केन्ना, हें वापरिल्ल्या इंटरनेट पत्त्या आनी ब्राउझरा सयत नोंद जाता, आनी ताचे वांगडा दरेक संपर्क संदेश आनी कार्यक्रमाची नोंदणीय नोंद जाता. कोणें कितें केलें हें केंद्राक सदांच सांगूंक मेळचें म्हूण केंद्र ती दवरता. सद्या तिच्यांतलें कांयच काडून उडयनात.",
    ks: "سرگرمی ریکارڈ چھُ نوٹ کران زِ کٔمؠ کوٚر سائن اِن یا کیاہ بدلوو، تہٕ کر، امہِ سٟتؠ سٟتؠ استعمال کرنہٕ آمُت انٹرنیٹ پتہٕ تہٕ براؤزر تہِ، تہٕ ہر رٲبطہٕ پٲغام تہٕ تقریبہِ خٲطرٕ ہر رجسٹریشن تہِ۔ مرکز چھُ یہِ امہِ خٲطرٕ تھاوان تاکہِ سُہ ہیٚکہِ ہمیشہ وَنِتھ زِ کٔمؠ کیاہ کوٚر۔ وُنی چھُنہٕ امہِ منٛزٕ کینٛہہ تہِ مِٹاونہٕ یِوان۔",
    mai: "गतिविधि अभिलेखमे दर्ज होइत अछि जे के साइन इन कएलक वा की बदललक, आ कखन, उपयोग कएल इंटरनेट पता आ ब्राउजरक संग; संगहि प्रत्येक संपर्क संदेश आ कार्यक्रम पंजीकरण सेहो। केंद्र एकरा एहि लेल रखैत अछि जाहिसँ ओ सदिखन बता सकय जे के की कएलक। एखन एहिमेसँ किछु नहि हटाओल जाइत अछि।",
    ml: "ആര് സൈൻ ഇൻ ചെയ്തു അല്ലെങ്കിൽ എന്തു മാറ്റി, എപ്പോൾ എന്നിവ, ഉപയോഗിച്ച ഇന്റർനെറ്റ് പ്രോട്ടോക്കോൾ വിലാസവും ബ്രൗസറും സഹിതം, പ്രവർത്തനങ്ങളുടെ രേഖ രേഖപ്പെടുത്തുന്നു; ഓരോ ബന്ധപ്പെടൽ സന്ദേശവും പരിപാടി രജിസ്ട്രേഷനും അതോടൊപ്പം രേഖപ്പെടുത്തുന്നു. ആര് എന്തു ചെയ്തു എന്ന് എപ്പോഴും പറയാൻ കഴിയുന്നതിനാണ് കേന്ദ്രം ഇത് സൂക്ഷിക്കുന്നത്. നിലവിൽ ഇതിലുള്ള ഒന്നും ഇല്ലാതാക്കുന്നില്ല.",
    mni: "ꯊꯕꯛꯀꯤ ꯔꯦꯀꯣꯔꯗ ꯑꯁꯤꯅ ꯀꯅꯥꯅ ꯁꯥꯏꯟ ꯏꯟ ꯇꯧꯈꯤꯕꯒꯦ ꯅꯠꯇ꯭ꯔꯒ ꯀꯔꯤ ꯍꯣꯡꯗꯣꯛꯈꯤꯕꯒꯦ ꯑꯃꯁꯨꯡ ꯃꯇꯝ ꯀꯗꯥꯏꯗ ꯇꯧꯈꯤꯕꯒꯦ ꯍꯥꯏꯕꯗꯨ, ꯁꯤꯖꯤꯟꯅꯈꯤꯕ ꯏꯟꯇꯔꯅꯦꯠ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯁꯨꯡ ꯕ꯭ꯔꯥꯎꯖꯔꯒ ꯂꯣꯏꯅꯅ ꯅꯣꯠ ꯇꯧꯏ, ꯑꯃꯁꯨꯡ ꯄꯥꯎ ꯐꯥꯎꯅꯕꯒꯤ ꯄꯥꯎꯖꯦꯜ ꯈꯨꯗꯤꯡꯃꯛ ꯑꯃꯁꯨꯡ ꯊꯧꯔꯝꯒꯤ ꯔꯦꯖꯤꯁ꯭ꯇ꯭ꯔꯦꯁꯟ ꯈꯨꯗꯤꯡꯃꯛꯁꯨ ꯅꯣꯠ ꯇꯧꯏ꯫ ꯀꯦꯟꯗ꯭ꯔꯅ ꯀꯅꯥꯅ ꯀꯔꯤ ꯇꯧꯈꯤꯕꯒꯦ ꯍꯥꯏꯕꯗꯨ ꯃꯇꯝ ꯄꯨꯝꯕꯗ ꯍꯥꯏꯕ ꯉꯝꯅꯕ ꯃꯁꯤ ꯊꯝꯃꯤ꯫ ꯍꯧꯖꯤꯛꯇꯗꯤ ꯃꯁꯤꯗ ꯂꯩꯕ ꯀꯔꯤꯁꯨ ꯂꯧꯊꯣꯛꯇꯦ꯫",
    mr: "क्रियाकलाप नोंदवहीत कोणी साइन इन केले किंवा कोणी काय बदलले, आणि केव्हा, हे वापरलेला इंटरनेट पत्ता आणि ब्राउझर यांच्यासह नोंदवले जाते, आणि त्यासोबत प्रत्येक संपर्क संदेश आणि कार्यक्रम नोंदणीही नोंदवली जाते. कोणी काय केले हे केंद्राला नेहमी सांगता यावे म्हणून केंद्र ती ठेवते. सध्या तिच्यातील काहीही हटवले जात नाही.",
    ne: "गतिविधि अभिलेखले कसले साइन इन गरेको थियो वा के बदलेको थियो, र कहिले, भन्ने कुरा प्रयोग गरिएको इन्टरनेट ठेगाना र ब्राउजरसहित टिप्छ; साथै यसले हरेक सम्पर्क सन्देश र कार्यक्रम दर्ता पनि टिप्छ। केन्द्रले यो अभिलेख यसकारण राख्छ, ताकि कसले के गरेको थियो भनेर यसले सधैं भन्न सकोस्। हाल यसबाट केही पनि हटाइँदैन।",
    or: "କାର୍ଯ୍ୟକଳାପ ଅଭିଲେଖରେ କିଏ ସାଇନ୍ ଇନ୍ କଲେ ବା କ’ଣ ବଦଳାଇଲେ ଏବଂ କେବେ, ତାହା ବ୍ୟବହୃତ ଇଣ୍ଟରନେଟ ଠିକଣା ଓ ବ୍ରାଉଜର ସହିତ ଲିପିବଦ୍ଧ ହୁଏ; ଏଥିରେ ପ୍ରତ୍ୟେକ ଯୋଗାଯୋଗ ବାର୍ତ୍ତା ଓ କାର୍ଯ୍ୟକ୍ରମ ପଞ୍ଜୀକରଣ ମଧ୍ୟ ଲିପିବଦ୍ଧ ହୁଏ। କେନ୍ଦ୍ର ଏହାକୁ ରଖେ, ଯାହାଦ୍ୱାରା କେନ୍ଦ୍ର ସର୍ବଦା କହିପାରିବ ଯେ କିଏ କ’ଣ କଲେ। ବର୍ତ୍ତମାନ ଏଥିରୁ କିଛି ବି ଲିଭାଇ ଦିଆଯାଏ ନାହିଁ।",
    pa: "ਸਰਗਰਮੀ ਰਿਕਾਰਡ ਦਰਜ ਕਰਦਾ ਹੈ ਕਿ ਕਿਸ ਨੇ ਸਾਈਨ ਇਨ ਕੀਤਾ ਜਾਂ ਕੀ ਬਦਲਿਆ, ਅਤੇ ਕਦੋਂ, ਵਰਤੇ ਗਏ ਇੰਟਰਨੈੱਟ ਪਤੇ ਅਤੇ ਬ੍ਰਾਊਜ਼ਰ ਸਮੇਤ, ਅਤੇ ਨਾਲ ਹੀ ਹਰ ਸੰਪਰਕ ਸੁਨੇਹਾ ਅਤੇ ਸਮਾਗਮ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਵੀ। ਕੇਂਦਰ ਇਸ ਨੂੰ ਇਸ ਲਈ ਰੱਖਦਾ ਹੈ ਤਾਂ ਜੋ ਉਹ ਹਮੇਸ਼ਾ ਦੱਸ ਸਕੇ ਕਿ ਕਿਸ ਨੇ ਕੀ ਕੀਤਾ। ਇਸ ਸਮੇਂ ਇਸ ਵਿੱਚੋਂ ਕੁਝ ਵੀ ਹਟਾਇਆ ਨਹੀਂ ਜਾਂਦਾ।",
    sa: "क्रियाकलाप-अभिलेखः कः प्रविष्टवान्, कः वा किं परिवर्तितवान्, कदा च इति प्रयुक्तेन अन्तर्जाल-सङ्केतेन ब्राउजरेण च सह अभिलिखति; प्रत्येकः सम्पर्क-सन्देशः प्रत्येकं कार्यक्रम-पञ्जीकरणं च अपि तस्मिन् अभिलिख्येते। केन्द्रम् इमं रक्षति, येन कः किम् अकरोत् इति सर्वदा वक्तुं शक्नुयात्। अधुना तस्मात् किमपि न अपाक्रियते।",
    sat: "ᱠᱟᱹᱢᱤ ᱨᱮᱠᱟᱸᱰ ᱨᱮ ᱚᱠᱚᱭ ᱵᱚᱞᱚᱜ ᱞᱮᱱᱟ ᱥᱮ ᱪᱮᱫ ᱵᱚᱫᱚᱞ ᱞᱮᱫᱟ, ᱟᱨ ᱚᱠᱟ ᱚᱠᱛᱮ, ᱵᱮᱵᱷᱟᱨ ᱟᱠᱟᱱ ᱤᱱᱴᱟᱨᱱᱮᱴ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱟᱨ ᱵᱨᱟᱣᱡᱚᱨ ᱥᱟᱶ ᱚᱞ ᱫᱚᱦᱚᱜᱼᱟ, ᱟᱨ ᱚᱱᱟ ᱥᱟᱶᱛᱮ ᱡᱚᱛᱚ ᱡᱚᱜᱟᱡᱚᱜᱽ ᱠᱷᱚᱵᱚᱨ ᱟᱨ ᱜᱷᱚᱴᱚᱱᱟ ᱨᱮᱡᱤᱥᱴᱨᱮᱥᱚᱱ ᱦᱚᱸ ᱚᱞ ᱫᱚᱦᱚᱜᱼᱟ᱾ ᱥᱮᱱᱴᱟᱨ ᱫᱚ ᱱᱚᱣᱟ ᱫᱚᱦᱚᱭᱟᱭ, ᱡᱮᱢᱚᱱ ᱚᱠᱚᱭ ᱪᱮᱫ ᱠᱟᱹᱢᱤ ᱞᱮᱫᱟ, ᱚᱱᱟ ᱡᱟᱣᱜᱮ ᱞᱟᱹᱭ ᱫᱟᱲᱮᱭᱟᱜᱼᱟᱭ᱾ ᱱᱤᱛ ᱫᱚ ᱱᱚᱣᱟ ᱠᱷᱚᱱ ᱪᱮᱫ ᱦᱚᱸ ᱵᱟᱝ ᱢᱮᱴᱟᱣ ᱦᱩᱭᱩᱜᱼᱟ᱾",
    sd: "سرگرمين جو رڪارڊ اهو درج ڪري ٿو ته ڪنهن سائن ان ڪيو يا ڇا بدليو، ۽ ڪڏهن، استعمال ٿيل انٽرنيٽ پتي ۽ برائوزر سميت، ۽ ان سان گڏ هر رابطي وارو پيغام ۽ تقريب جي هر رجسٽريشن به. مرڪز ان کي ان ڪري رکي ٿو ته جيئن اهو هميشه ٻڌائي سگھي ته ڪنهن ڇا ڪيو. هن وقت ان مان ڪجھ به حذف نٿو ڪيو وڃي.",
    ta: "யார் உள்நுழைந்தார்கள் அல்லது எதை மாற்றினார்கள், எப்போது என்பதை, பயன்படுத்தப்பட்ட இணைய நெறிமுறை முகவரி மற்றும் உலாவியுடன், செயல்பாட்டுப் பதிவேடு குறித்து வைக்கிறது; அத்துடன் ஒவ்வொரு தொடர்புச் செய்தியையும் ஒவ்வொரு நிகழ்வுப் பதிவையும் குறித்து வைக்கிறது. யார் என்ன செய்தார்கள் என்பதை எப்போதும் கூற முடிய வேண்டும் என்பதற்காக மையம் இதை வைத்திருக்கிறது. தற்போது இதில் உள்ள எதுவும் நீக்கப்படுவதில்லை.",
    te: "ఎవరు సైన్ ఇన్ చేశారు లేదా ఏమి మార్చారు, ఎప్పుడు అనే విషయాలను, ఉపయోగించిన ఐపీ చిరునామా, బ్రౌజర్‌తో సహా, కార్యకలాపాల రికార్డు రాసి ఉంచుతుంది; దానితో పాటు ప్రతి సంప్రదింపు సందేశాన్ని, ప్రతి కార్యక్రమ నమోదును కూడా రాసి ఉంచుతుంది. ఎవరు ఏమి చేశారో ఎల్లప్పుడూ చెప్పగలిగేందుకు కేంద్రం దీనిని ఉంచుతుంది. ప్రస్తుతం ఇందులోని ఏదీ తొలగించబడదు.",
    ur: "سرگرمی کا ریکارڈ یہ درج کرتا ہے کہ کس نے سائن ان کیا یا کیا تبدیل کیا، اور کب، استعمال کیے گئے انٹرنیٹ پتے اور براؤزر کے ساتھ، اور اس کے ساتھ ہر رابطہ پیغام اور تقریب کا ہر اندراج بھی۔ مرکز اسے اس لیے رکھتا ہے تاکہ وہ ہمیشہ بتا سکے کہ کس نے کیا کیا۔ فی الحال اس میں سے کچھ بھی حذف نہیں کیا جاتا۔"
  },
  "The request log notes every request to the studio and to sign-in, and any request to the public site that fails or is refused: the time, the address requested, the result, the internet address and browser, and the account of a signed-in editor. These records are kept for at least 90 days, as IIT Kharagpur's hosting terms require. At present they are not deleted after that, and a copy is archived each night to the site's storage.": {
    as: "অনুৰোধৰ পঞ্জীত ষ্টুডিঅ’ আৰু ছাইন ইনলৈ অহা প্ৰতিটো অনুৰোধ, আৰু ৰাজহুৱা ৱেবছাইটলৈ অহা যিকোনো অনুৰোধ, যি বিফল হয় বা অগ্ৰাহ্য কৰা হয়, টুকি ৰখা হয়: সময়, অনুৰোধ কৰা ঠিকনা, ফলাফল, ইণ্টাৰনেট ঠিকনা আৰু ব্ৰাউজাৰ, আৰু ছাইন ইন কৰি থকা সম্পাদকৰ একাউণ্ট। আই আই টি খড়গপুৰৰ হ’ষ্টিঙৰ চৰ্তত যিদৰে আৱশ্যক কৰা হৈছে, সেই অনুসৰি এই অভিলেখবোৰ কমেও 90 দিন ৰখা হয়। বৰ্তমান তাৰ পিছতো সেইবোৰ মচা নহয়, আৰু প্ৰতি নিশা সেইবোৰৰ এটা প্ৰতিলিপি ৱেবছাইটৰ সংৰক্ষণাগাৰত আৰ্কাইভ কৰা হয়।",
    brx: "सोंनायनि लग बिजाबआ स्टुडिअ आरो साइन इननिसिम फैनाय मोनफ्रोम सोंनाय, आरो पाब्लिक वेबसाइटनिसिम फैनाय, फेल जानाय एबा नेवसिजानाय जायखि सोंनायखौ रेबगान्थि खालामो: सम, सोंनाय थं, फिथाय, इन्टारनेट थं आरो ब्राउजार, आरो साइन इन खालामनाय सुजुगिरि सासेनि एकाउन्ट। आइआइटि खरगपुरनि होस्टिंनि सर्तफोरनि गोनांथि बादियै बे रेबगान्थिफोरखौ खमैबो 90 साननि थाखाय लाखिजायो। दानो बेनि उनावबो बेफोरखौ बोखारजाया, आरो हर हराव बेफोरनि मोनसे कपि वेबसाइटनि दोनथुमनाय जायगायाव लाखिजायो।",
    doi: "मंग-रजिस्टर स्टूडियो ते साइन इन लेई कीती गेदी हर मंग, ते सार्वजनक साइट लेई कीती गेदी कोई बी मंग जेह्ड़ी फेल होई जंदी ऐ जां नकारी दित्ती जंदी ऐ, दर्ज करदा ऐ: समां, मंगेआ गेदा पता, नतीजा, इंटरनेट पता ते ब्राउजर, ते साइन इन कीते दे संपादक दा खाता। जि’यां आईआईटी खड़गपुर दियां होस्टिंग शर्तां जरूरी करदियां न, एह् रिकार्ड घट्ट शा घट्ट 90 दिन रक्खे जंदे न। इस बेल्लै इसदे बाद बी इनेंगी हटाया नेईं जंदा, ते हर रात इंदी इक कापी साइट दे भंडार च रक्खी जंदी ऐ।",
    gu: "વિનંતી લોગ સ્ટુડિયો અને સાઇન ઇનને થતી દરેક વિનંતી, અને જાહેર સાઇટને થતી જે વિનંતી નિષ્ફળ જાય અથવા નકારવામાં આવે તે દરેક વિનંતી નોંધે છે: સમય, વિનંતી કરેલું સરનામું, પરિણામ, ઇન્ટરનેટ સરનામું અને બ્રાઉઝર, અને સાઇન ઇન કરેલા સંપાદકનું ખાતું. આઈઆઈટી ખડગપુરની હોસ્ટિંગ શરતોની જરૂરિયાત મુજબ આ અભિલેખો ઓછામાં ઓછા 90 દિવસ સુધી રાખવામાં આવે છે. હાલમાં તે પછી તેમને કાઢી નાખવામાં આવતા નથી, અને દરરોજ રાત્રે તેમની એક નકલ સાઇટના સ્ટોરેજમાં આર્કાઇવ કરવામાં આવે છે.",
    kn: "ವಿನಂತಿ ಲಾಗ್, ಸ್ಟುಡಿಯೋಗೆ ಮತ್ತು ಸೈನ್ ಇನ್‌ಗೆ ಬರುವ ಪ್ರತಿ ವಿನಂತಿಯನ್ನು, ಹಾಗೂ ಸಾರ್ವಜನಿಕ ಜಾಲತಾಣಕ್ಕೆ ಬರುವ ವಿನಂತಿಗಳಲ್ಲಿ ವಿಫಲವಾಗುವ ಅಥವಾ ನಿರಾಕರಿಸಲಾಗುವ ಯಾವುದೇ ವಿನಂತಿಯನ್ನು ದಾಖಲಿಸುತ್ತದೆ: ಸಮಯ, ವಿನಂತಿಸಲಾದ ವಿಳಾಸ, ಫಲಿತಾಂಶ, ಇಂಟರ್ನೆಟ್ ಪ್ರೋಟೋಕಾಲ್ ವಿಳಾಸ ಮತ್ತು ಬ್ರೌಸರ್, ಹಾಗೂ ಸೈನ್ ಇನ್ ಮಾಡಿರುವ ಸಂಪಾದಕರ ಖಾತೆ. ಐಐಟಿ ಖರಗ್ಪುರದ ಹೋಸ್ಟಿಂಗ್ ಷರತ್ತುಗಳು ಅಗತ್ಯಪಡಿಸುವಂತೆ, ಈ ದಾಖಲೆಗಳನ್ನು ಕನಿಷ್ಠ 90 ದಿನಗಳವರೆಗೆ ಇರಿಸಿಕೊಳ್ಳಲಾಗುತ್ತದೆ. ಸದ್ಯಕ್ಕೆ ಅದರ ನಂತರವೂ ಇವುಗಳನ್ನು ಅಳಿಸಲಾಗುವುದಿಲ್ಲ, ಮತ್ತು ಪ್ರತಿ ರಾತ್ರಿ ಇವುಗಳ ಒಂದು ನಕಲನ್ನು ಜಾಲತಾಣದ ಶೇಖರಣೆಯಲ್ಲಿ ಆರ್ಕೈವ್ ಮಾಡಲಾಗುತ್ತದೆ.",
    kok: "विनंती लॉगांत स्टुडिओक आनी साइन इनाक केल्ली दरेक विनंती, आनी सार्वजनीक संकेतथळाक केल्ली जी विनंती अपेशी जाता वा न्हयकारतात ती दरेक विनंती नोंद जाता: वेळ, मागिल्लो पत्तो, परिणाम, इंटरनेट पत्तो आनी ब्राउझर, आनी साइन इन केल्ल्या संपादकाचें खातें. आयआयटी खरगपूर हांच्या होस्टिंग अटीं प्रमाण गरजेचें आशिल्ल्यान ह्यो नोंदी उण्यांत उणे 90 दीस दवरतात. सद्या ते उपरांतूय त्यो काडून उडयनात, आनी दर रातीं तांची एक प्रत संकेतथळाच्या सांठ्यांत संग्रहीत करतात.",
    ks: "درخواستن ہُنٛد لاگ چھُ سٹوڈیوس تہٕ سائن اِن کُن ہر درخواست، تہٕ عوٲمی سایٹس کُن ہر ناکام یا رد کرنہٕ آمٕژ درخواست نوٹ کران: وقت، مَنٛگنہٕ آمُت پتہٕ، نتیجہٕ، انٹرنیٹ پتہٕ تہٕ براؤزر، تہٕ سائن اِن شُدہ ایڈیٹرٕ سُنٛد اکاؤنٹ۔ یِم ریکارڈ چھِ کم از کم 90 دۄہ تھاونہٕ یِوان، یِتھہٕ پٲٹھؠ آئی آئی ٹی کھڑگپورٕچہِ ہوسٹنگ شرطہٕ یہِ لٲزمی چھےٚ کران۔ وُنی چھِنہٕ یِم امہِ پتہٕ مِٹاونہٕ یِوان، تہٕ ہر راتھ چھِ یِم نقل کٔرِتھ سایٹٕچہِ سٹوریجہِ منٛز آرکائیو کرنہٕ یِوان۔",
    mai: "अनुरोध लॉगमे स्टूडियो आ साइन इनक लेल आएल प्रत्येक अनुरोध, आ सार्वजनिक साइट पर आएल ओ प्रत्येक अनुरोध जे विफल होइत अछि वा अस्वीकार कएल जाइत अछि, दर्ज होइत अछि: समय, माँगल गेल पता, परिणाम, इंटरनेट पता आ ब्राउजर, आ साइन इन कएने संपादकक खाता। ई अभिलेख कमसँ कम 90 दिन धरि राखल जाइत अछि, जेना आईआईटी खड़गपुरक होस्टिंग शर्तमे आवश्यक अछि। एखन ओकर बादो एकरा हटाओल नहि जाइत अछि, आ प्रत्येक राति एकर एकटा प्रति साइटक भंडारणमे संग्रहित कएल जाइत अछि।",
    ml: "സ്റ്റുഡിയോയിലേക്കും സൈൻ ഇൻ സംവിധാനത്തിലേക്കുമുള്ള എല്ലാ അഭ്യർഥനകളും, പൊതു വെബ്സൈറ്റിലേക്കുള്ള അഭ്യർഥനകളിൽ പരാജയപ്പെടുന്നതോ നിരസിക്കപ്പെടുന്നതോ ആയ ഏതൊന്നും അഭ്യർഥനാ ലോഗ് രേഖപ്പെടുത്തുന്നു: സമയം, അഭ്യർഥിച്ച വിലാസം, ഫലം, ഇന്റർനെറ്റ് പ്രോട്ടോക്കോൾ വിലാസം, ബ്രൗസർ, സൈൻ ഇൻ ചെയ്ത എഡിറ്ററുടെ അക്കൗണ്ട് എന്നിവ. ഐഐടി ഖരഗ്പുരിന്റെ ഹോസ്റ്റിങ് വ്യവസ്ഥകൾ ആവശ്യപ്പെടുന്നതുപോലെ, ഈ രേഖകൾ കുറഞ്ഞത് 90 ദിവസം സൂക്ഷിക്കുന്നു. നിലവിൽ അതിനുശേഷവും അവ ഇല്ലാതാക്കുന്നില്ല; എല്ലാ രാത്രിയും അവയുടെ ഒരു പകർപ്പ് വെബ്സൈറ്റിന്റെ സംഭരണത്തിലേക്ക് ആർക്കൈവ് ചെയ്യുന്നു.",
    mni: "ꯍꯥꯏꯖꯕꯁꯤꯡꯒꯤ ꯂꯣꯒ ꯑꯁꯤꯅ ꯁ꯭ꯇꯨꯗꯤꯑꯣ ꯑꯃꯁꯨꯡ ꯁꯥꯏꯟ ꯏꯟꯗ ꯇꯧꯕ ꯍꯥꯏꯖꯕ ꯈꯨꯗꯤꯡꯃꯛ, ꯑꯃꯁꯨꯡ ꯃꯤꯌꯥꯝꯒꯤ ꯋꯦꯕꯁꯥꯏꯠꯇ ꯇꯧꯕ ꯍꯥꯏꯖꯕꯁꯤꯡꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ ꯃꯥꯏ ꯄꯥꯛꯇꯕ ꯅꯠꯇ꯭ꯔꯒ ꯌꯥꯍꯟꯗꯕ ꯈꯨꯗꯤꯡꯃꯛ ꯅꯣꯠ ꯇꯧꯏ: ꯃꯇꯝ, ꯍꯥꯏꯖꯈꯤꯕ ꯑꯦꯗ꯭ꯔꯦꯁ, ꯐꯜ, ꯏꯟꯇꯔꯅꯦꯠ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯁꯨꯡ ꯕ꯭ꯔꯥꯎꯖꯔ, ꯑꯃꯁꯨꯡ ꯁꯥꯏꯟ ꯏꯟ ꯇꯧꯔꯕ ꯑꯦꯗꯤꯇꯔꯒꯤ ꯑꯦꯀꯥꯎꯟꯠ꯫ ꯑꯥꯏ.ꯑꯥꯏ.ꯇꯤ. ꯈꯔꯒꯄꯨꯔꯒꯤ ꯍꯣꯁ꯭ꯇꯤꯡꯒꯤ ꯁꯔꯠꯇꯁꯤꯡꯅ ꯃꯊꯧ ꯇꯥꯕꯒꯤ ꯃꯇꯨꯡ ꯏꯟꯅ, ꯔꯦꯀꯣꯔꯗꯁꯤꯡ ꯑꯁꯤ ꯌꯥꯝꯗ꯭ꯔꯕꯗ ꯅꯨꯃꯤꯠ 90 ꯊꯝꯃꯤ꯫ ꯍꯧꯖꯤꯛꯇꯗꯤ ꯃꯗꯨꯒꯤ ꯃꯇꯨꯡꯗꯁꯨ ꯃꯈꯣꯏꯕꯨ ꯂꯧꯊꯣꯛꯇꯦ, ꯑꯃꯁꯨꯡ ꯑꯍꯤꯡ ꯈꯨꯗꯤꯡꯒꯤ ꯃꯈꯣꯏꯒꯤ ꯀꯣꯄꯤ ꯑꯃꯥ ꯃꯇꯝ ꯁꯥꯡꯅ ꯊꯝꯅꯕ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯒꯤ ꯊꯝꯐꯝꯗ ꯊꯝꯃꯤ꯫",
    mr: "विनंती लॉगमध्ये स्टुडिओला आणि साइन इनला केलेली प्रत्येक विनंती, आणि सार्वजनिक संकेतस्थळाला केलेली जी विनंती अयशस्वी होते किंवा नाकारली जाते ती प्रत्येक विनंती नोंदवली जाते: वेळ, मागितलेला पत्ता, परिणाम, इंटरनेट पत्ता आणि ब्राउझर, आणि साइन इन केलेल्या संपादकाचे खाते. आयआयटी खरगपूरच्या होस्टिंग अटींनुसार आवश्यक असल्याने या नोंदी किमान 90 दिवस ठेवल्या जातात. सध्या त्यानंतरही त्या हटवल्या जात नाहीत, आणि दररोज रात्री त्यांची एक प्रत संकेतस्थळाच्या साठवणुकीत संग्रहित केली जाते.",
    ne: "अनुरोध लगले स्टुडियो र साइन इनमा आउने हरेक अनुरोध, र सार्वजनिक वेबसाइटमा आउने असफल भएको वा अस्वीकार गरिएको जुनसुकै अनुरोध टिप्छ: समय, अनुरोध गरिएको ठेगाना, नतिजा, इन्टरनेट ठेगाना र ब्राउजर, र साइन इन गरेका सम्पादकको खाता। आईआईटी खड्गपुरका होस्टिङ सर्तहरूले आवश्यक गरेअनुसार यी अभिलेखहरू कम्तीमा 90 दिन राखिन्छन्। हाल त्यसपछि पनि यिनलाई हटाइँदैन, र हरेक रात यिनको एउटा प्रति वेबसाइटको भण्डारणमा संग्रह गरिन्छ।",
    or: "ଅନୁରୋଧ ପଞ୍ଜୀରେ ଷ୍ଟୁଡିଓ ଓ ସାଇନ୍ ଇନ୍ ପାଇଁ ପ୍ରତ୍ୟେକ ଅନୁରୋଧ, ଏବଂ ସାର୍ବଜନୀନ ୱେବସାଇଟକୁ ଆସୁଥିବା ଯେକୌଣସି ଅନୁରୋଧ ଯାହା ବିଫଳ ହୁଏ ବା ପ୍ରତ୍ୟାଖ୍ୟାତ ହୁଏ, ତାହା ଲିପିବଦ୍ଧ ହୁଏ: ସମୟ, ଅନୁରୋଧ କରାଯାଇଥିବା ଠିକଣା, ଫଳାଫଳ, ଇଣ୍ଟରନେଟ ଠିକଣା ଓ ବ୍ରାଉଜର, ଏବଂ ସାଇନ୍ ଇନ୍ କରିଥିବା ସମ୍ପାଦକଙ୍କ ଆକାଉଣ୍ଟ। ଆଇଆଇଟି ଖଡ଼ଗପୁରର ହୋଷ୍ଟିଂ ସର୍ତ୍ତାବଳୀ ଯେପରି ଆବଶ୍ୟକ କରେ, ସେହି ଅନୁସାରେ ଏହି ଅଭିଲେଖଗୁଡ଼ିକ ଅନ୍ତତଃ 90 ଦିନ ରଖାଯାଏ। ବର୍ତ୍ତମାନ ତା’ପରେ ମଧ୍ୟ ସେଗୁଡ଼ିକ ଲିଭାଇ ଦିଆଯାଏ ନାହିଁ, ଏବଂ ପ୍ରତି ରାତିରେ ସେଗୁଡ଼ିକର ଏକ ପ୍ରତିଲିପି ୱେବସାଇଟର ସଂରକ୍ଷଣାଗାରରେ ଆର୍କାଇଭ କରାଯାଏ।",
    pa: "ਬੇਨਤੀ ਲੌਗ ਸਟੂਡੀਓ ਅਤੇ ਸਾਈਨ ਇਨ ਨੂੰ ਕੀਤੀ ਹਰ ਬੇਨਤੀ, ਅਤੇ ਜਨਤਕ ਸਾਈਟ ਨੂੰ ਕੀਤੀ ਹਰ ਉਹ ਬੇਨਤੀ ਜੋ ਅਸਫਲ ਹੋ ਜਾਵੇ ਜਾਂ ਨਾਮਨਜ਼ੂਰ ਕੀਤੀ ਜਾਵੇ, ਦਰਜ ਕਰਦਾ ਹੈ: ਸਮਾਂ, ਬੇਨਤੀ ਕੀਤਾ ਗਿਆ ਪਤਾ, ਨਤੀਜਾ, ਇੰਟਰਨੈੱਟ ਪਤਾ ਅਤੇ ਬ੍ਰਾਊਜ਼ਰ, ਅਤੇ ਸਾਈਨ ਇਨ ਕੀਤੇ ਸੰਪਾਦਕ ਦਾ ਖਾਤਾ। ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਦੀਆਂ ਹੋਸਟਿੰਗ ਸ਼ਰਤਾਂ ਦੀ ਲੋੜ ਅਨੁਸਾਰ, ਇਹ ਰਿਕਾਰਡ ਘੱਟੋ-ਘੱਟ 90 ਦਿਨਾਂ ਲਈ ਰੱਖੇ ਜਾਂਦੇ ਹਨ। ਇਸ ਸਮੇਂ ਉਸ ਤੋਂ ਬਾਅਦ ਇਨ੍ਹਾਂ ਨੂੰ ਹਟਾਇਆ ਨਹੀਂ ਜਾਂਦਾ, ਅਤੇ ਹਰ ਰਾਤ ਇਨ੍ਹਾਂ ਦੀ ਇੱਕ ਕਾਪੀ ਪੁਰਾਲੇਖ ਵਜੋਂ ਸਾਈਟ ਦੀ ਸਟੋਰੇਜ ਵਿੱਚ ਭੇਜੀ ਜਾਂਦੀ ਹੈ।",
    sa: "याचना-पञ्जिका सम्पादन-कक्षाय प्रवेशाय च कृतां प्रत्येकां याचनां, सार्वजनिक-जालस्थानाय कृता या काचित् याचना विफला भवति निराक्रियते वा तां च अभिलिखति: समयं, याचितं सङ्केतं, परिणामम्, अन्तर्जाल-सङ्केतं ब्राउजरं च, प्रविष्टस्य सम्पादकस्य लेखां च। आईआईटी खड्गपुर इत्यस्य जालस्थान-आतिथ्य-नियमाः यथा अपेक्षन्ते, तथा एते अभिलेखाः न्यूनातिन्यूनं 90 दिनानि रक्ष्यन्ते। अधुना ततः परम् अपि एते न अपाक्रियन्ते, प्रतिरात्रं च एतेषाम् एका प्रतिलिपिः जालस्थानस्य भण्डारे निक्षिप्यते।",
    sat: "ᱠᱩᱞᱤ ᱞᱚᱜᱽ ᱨᱮ ᱥᱴᱩᱰᱤᱭᱳ ᱟᱨ ᱵᱚᱞᱚᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱚᱛᱚ ᱠᱩᱞᱤ, ᱟᱨ ᱡᱚᱛᱚ ᱦᱚᱲ ᱞᱟᱹᱜᱤᱫ ᱡᱷᱤᱡᱽ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱨᱮ ᱵᱟᱝ ᱯᱩᱨᱟᱹᱣ ᱠᱟᱱ ᱥᱮ ᱦᱩᱠᱩᱢ ᱵᱟᱝ ᱧᱟᱢ ᱠᱟᱱ ᱡᱟᱦᱟᱸ ᱦᱚᱸ ᱠᱩᱞᱤ ᱚᱞ ᱫᱚᱦᱚᱜᱼᱟ: ᱚᱠᱛᱮ, ᱠᱩᱞᱤ ᱟᱠᱟᱱ ᱴᱷᱤᱠᱟᱹᱱᱟ, ᱚᱨᱡᱚ, ᱤᱱᱴᱟᱨᱱᱮᱴ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱟᱨ ᱵᱨᱟᱣᱡᱚᱨ, ᱟᱨ ᱵᱚᱞᱚᱜ ᱟᱠᱟᱱ ᱥᱟᱯᱲᱟᱣᱤᱡᱟᱜ ᱮᱠᱟᱶᱴ᱾ ᱡᱮᱞᱮᱠᱟ ᱟᱭᱤᱟᱭᱤᱴᱤ ᱠᱷᱚᱲᱚᱜᱽᱯᱩᱨ ᱨᱮᱭᱟᱜ ᱦᱚᱥᱴᱤᱝ ᱥᱚᱨᱛᱚ ᱨᱮ ᱞᱟᱹᱠᱛᱤ ᱠᱟᱱᱟ, ᱱᱚᱣᱟ ᱨᱮᱠᱟᱸᱰᱠᱚ ᱫᱚ ᱠᱚᱢ ᱥᱮ ᱠᱚᱢ 90 ᱢᱟᱦᱟᱸ ᱦᱟᱹᱵᱤᱡ ᱫᱚᱦᱚᱜᱼᱟ᱾ ᱱᱤᱛ ᱫᱚ ᱚᱱᱟ ᱛᱟᱭᱚᱢ ᱦᱚᱸ ᱱᱚᱣᱟᱠᱚ ᱵᱟᱝ ᱢᱮᱴᱟᱣ ᱦᱩᱭᱩᱜᱼᱟ, ᱟᱨ ᱡᱚᱛᱚ ᱧᱤᱫᱟᱹ ᱱᱚᱣᱟᱠᱚ ᱨᱮᱭᱟᱜ ᱢᱤᱫ ᱱᱚᱠᱚᱞ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱨᱮᱭᱟᱜ ᱫᱚᱦᱚ ᱴᱷᱟᱶ ᱨᱮ ᱥᱟᱧᱪᱟᱣ ᱦᱩᱭᱩᱜᱼᱟ᱾",
    sd: "درخواستن جو لاگ اسٽوڊيو ۽ سائن ان ڏانهن هر درخواست، ۽ عوامي سائيٽ ڏانهن هر اها درخواست درج ڪري ٿو جيڪا ناڪام ٿئي يا رد ڪئي وڃي: وقت، گھربل پتو، نتيجو، انٽرنيٽ پتو ۽ برائوزر، ۽ سائن ان ٿيل ايڊيٽر جو کاتو. اهي رڪارڊ گھٽ ۾ گھٽ 90 ڏينهن تائين رکيا وڃن ٿا، جيئن آءِ آءِ ٽي کڙگپور جون هوسٽنگ جون شرطون گھرن ٿيون. هن وقت ان کان پوءِ به اهي حذف نٿا ڪيا وڃن، ۽ هر رات انهن جي هڪ ڪاپي سائيٽ جي اسٽوريج ۾ آرڪائيو ڪئي وڃي ٿي.",
    ta: "ஸ்டுடியோவுக்கும் உள்நுழைவுக்கும் வரும் ஒவ்வொரு கோரிக்கையையும், பொதுத் தளத்துக்கு வந்து தோல்வியடையும் அல்லது மறுக்கப்படும் எந்தக் கோரிக்கையையும் கோரிக்கைக் குறிப்பேடு குறித்து வைக்கிறது: நேரம், கோரப்பட்ட முகவரி, முடிவு, இணைய நெறிமுறை முகவரி, உலாவி, உள்நுழைந்துள்ள தொகுப்பாளரின் கணக்கு. கரக்பூர் ஐஐடியின் ஹோஸ்டிங் விதிமுறைகள் கோருவதுபோல், இந்தப் பதிவுகள் குறைந்தது 90 நாட்கள் வைத்திருக்கப்படுகின்றன. தற்போது, அதன் பிறகும் இவை நீக்கப்படுவதில்லை; ஒவ்வொரு இரவும் இவற்றின் ஒரு நகல் தளத்தின் சேமிப்பகத்தில் காப்பகப்படுத்தப்படுகிறது.",
    te: "స్టూడియోకు, సైన్ ఇన్‌కు వచ్చే ప్రతి అభ్యర్థనను, అలాగే బహిరంగ వెబ్‌సైట్‌కు వచ్చి విఫలమయ్యే లేదా తిరస్కరించబడే ఏ అభ్యర్థననైనా అభ్యర్థనల లాగ్ రాసి ఉంచుతుంది: సమయం, అభ్యర్థించిన చిరునామా, ఫలితం, ఐపీ చిరునామా, బ్రౌజర్, సైన్ ఇన్ చేసి ఉన్న సంపాదకుని ఖాతా. ఐఐటీ ఖరగ్‌పూర్ హోస్టింగ్ నిబంధనలు కోరుతున్నట్లుగా, ఈ రికార్డులను కనీసం 90 రోజులు ఉంచుతారు. ప్రస్తుతం ఆ తర్వాత కూడా ఇవి తొలగించబడవు; ప్రతి రాత్రి వీటి కాపీ ఒకటి వెబ్‌సైట్ నిల్వలో ఆర్కైవ్ చేయబడుతుంది.",
    ur: "درخواستوں کا لاگ اسٹوڈیو اور سائن ان کو کی گئی ہر درخواست، اور عوامی سائٹ کو کی گئی ہر وہ درخواست درج کرتا ہے جو ناکام ہو یا مسترد کر دی جائے: وقت، مطلوبہ پتہ، نتیجہ، انٹرنیٹ پتہ اور براؤزر، اور سائن ان شدہ مدیر کا اکاؤنٹ۔ یہ ریکارڈ کم از کم 90 دن تک رکھے جاتے ہیں، جیسا کہ آئی آئی ٹی کھڑگپور کی ہوسٹنگ کی شرائط کا تقاضا ہے۔ فی الحال اس کے بعد بھی انہیں حذف نہیں کیا جاتا، اور ہر رات ان کی ایک نقل سائٹ کے اسٹوریج میں آرکائیو کی جاتی ہے۔"
  },
  "To slow down floods of requests, the site counts requests from each internet address for a short time. For the newsletter form the count is kept in the database under a one-way code, and old counts are cleared each night.": {
    as: "অনুৰোধৰ ঢল লেহেমীয়া কৰিবলৈ ৱেবছাইটটোৱে অলপ সময়ৰ বাবে প্ৰতিটো ইণ্টাৰনেট ঠিকনাৰ পৰা অহা অনুৰোধ গণনা কৰে। নিউজলেটাৰৰ প্ৰপত্ৰৰ ক্ষেত্ৰত এই গণনা ডাটাবেছত এটা এমুখী ক’ডৰ অধীনত ৰখা হয়, আৰু পুৰণি গণনাবোৰ প্ৰতি নিশা আঁতৰোৱা হয়।",
    brx: "खेबसेयावनो गोबां सोंनाय फैनायखौ खमायनो थाखाय, वेबसाइटआ इसे समनि थाखाय मोनफ्रोम इन्टारनेट थंनिफ्राय फैनाय सोंनायफोरखौ सानो। खौरां लाइजामनि फर्मनि थाखाय, अनजिमाखौ डेटाबेसआव फिन सोलायनो हायि मोनसे कोडनि सिङाव लाखिजायो, आरो गोजाम अनजिमाफोरखौ हर हराव बोखारजायो।",
    doi: "बड़ी मती गिनती च औने आह्लियें मंगें गी हौला करने लेई साइट थोड़े चिरै लेई हर इंटरनेट पते थमां औने आह्लियां मंगां गिनदी ऐ। न्यूजलैटर फार्म लेई एह् गिनती डेटाबेस च इकतरफा कोड दे तैह्त रक्खी जंदी ऐ, ते परानियां गिनतियां हर रात साफ करी दित्तियां जंदियां न।",
    gu: "વિનંતીઓના પૂરને ધીમું પાડવા માટે, સાઇટ થોડા સમય સુધી દરેક ઇન્ટરનેટ સરનામા પરથી આવતી વિનંતીઓ ગણે છે. ન્યૂઝલેટર ફોર્મ માટે આ ગણતરી ડેટાબેઝમાં એક-તરફી કોડ હેઠળ રાખવામાં આવે છે, અને જૂની ગણતરીઓ દરરોજ રાત્રે સાફ કરવામાં આવે છે.",
    kn: "ವಿನಂತಿಗಳ ಪ್ರವಾಹವನ್ನು ನಿಧಾನಗೊಳಿಸಲು, ಜಾಲತಾಣವು ಪ್ರತಿ ಇಂಟರ್ನೆಟ್ ಪ್ರೋಟೋಕಾಲ್ ವಿಳಾಸದಿಂದ ಬರುವ ವಿನಂತಿಗಳನ್ನು ಸ್ವಲ್ಪ ಸಮಯದವರೆಗೆ ಎಣಿಸುತ್ತದೆ. ಸುದ್ದಿಪತ್ರ ನಮೂನೆಗೆ ಸಂಬಂಧಿಸಿದ ಎಣಿಕೆಯನ್ನು ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಏಕಮುಖ ಕೋಡ್‌ನ ಅಡಿಯಲ್ಲಿ ಇರಿಸಲಾಗುತ್ತದೆ, ಮತ್ತು ಹಳೆಯ ಎಣಿಕೆಗಳನ್ನು ಪ್ರತಿ ರಾತ್ರಿ ತೆರವುಗೊಳಿಸಲಾಗುತ್ತದೆ.",
    kok: "विनंत्यांचो हुंवार मंद करपाक, संकेतथळ दरेक इंटरनेट पत्त्यावयल्यान आयिल्ल्यो विनंत्यो थोडो वेळ मेजता. न्यूजलेटर फॉर्मा खातीर ही मेजणी डेटाबेसांत एका एकतर्फी कोडा खाला दवरतात, आनी जुन्यो मेजण्यो दर रातीं साफ करतात.",
    ks: "درخواستن ہُنٛد سیلاب سُست کرنہٕ خٲطرٕ چھُ سایٹ کم مُدتہِ خٲطرٕ ہر انٹرنیٹ پتہٕ پؠٹھٕ درخواستہٕ گنٛزران۔ نیوز لیٹر فارمس خٲطرٕ چھُ یہِ تعداد ڈیٹابیسس منٛز أکِس یکطرفہ کوڈس تحت تھاونہٕ یِوان، تہٕ پرٛٲنؠ تعداد چھِ ہر راتھ صاف کرنہٕ یِوان۔",
    mai: "अनुरोधक बाढ़िकेँ धीमा करबाक लेल साइट प्रत्येक इंटरनेट पतासँ आएल अनुरोधकेँ किछु काल धरि गनैत अछि। न्यूजलेटर फार्मक लेल ई गणना डेटाबेसमे एकटा एकतरफा कोडक अंतर्गत राखल जाइत अछि, आ पुरान गणना प्रत्येक राति हटा देल जाइत अछि।",
    ml: "അഭ്യർഥനകളുടെ കുത്തൊഴുക്ക് മന്ദഗതിയിലാക്കാൻ, ഓരോ ഇന്റർനെറ്റ് പ്രോട്ടോക്കോൾ വിലാസത്തിൽനിന്നുമുള്ള അഭ്യർഥനകൾ വെബ്സൈറ്റ് അൽപ്പസമയത്തേക്ക് എണ്ണുന്നു. വാർത്താപത്രിക ഫോമിന്റെ കാര്യത്തിൽ, ഈ എണ്ണം ഒരു ഏകദിശാ കോഡിനു കീഴിൽ ഡേറ്റാബേസിൽ സൂക്ഷിക്കുന്നു; പഴയ എണ്ണങ്ങൾ എല്ലാ രാത്രിയും നീക്കുന്നു.",
    mni: "ꯍꯥꯏꯖꯕ ꯌꯥꯝꯅ ꯂꯥꯛꯄꯕꯨ ꯇꯞꯍꯟꯅꯕ, ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯅ ꯏꯟꯇꯔꯅꯦꯠ ꯑꯦꯗ꯭ꯔꯦꯁ ꯈꯨꯗꯤꯡꯃꯛꯇꯒꯤ ꯂꯥꯛꯄ ꯍꯥꯏꯖꯕꯁꯤꯡ ꯃꯇꯝ ꯈꯔꯒꯤ ꯑꯣꯏꯅ ꯃꯁꯤꯡ ꯊꯤꯏ꯫ ꯅ꯭ꯌꯨꯖꯂꯦꯇꯔꯒꯤ ꯐꯣꯔꯝꯒꯤꯗꯃꯛꯇꯗꯤ ꯃꯁꯤꯡ ꯑꯗꯨ ꯑꯃꯨꯛ ꯍꯟꯅ ꯍꯣꯡꯗꯣꯛꯄ ꯉꯝꯗꯕ ꯀꯣꯗ ꯑꯃꯒꯤ ꯃꯈꯥꯗ ꯗꯦꯇꯥꯕꯦꯖꯗ ꯊꯝꯃꯤ, ꯑꯃꯁꯨꯡ ꯑꯔꯤꯕ ꯃꯁꯤꯡꯁꯤꯡ ꯑꯍꯤꯡ ꯈꯨꯗꯤꯡꯒꯤ ꯂꯧꯊꯣꯛꯏ꯫",
    mr: "विनंत्यांचे लोंढे मंदावण्यासाठी, संकेतस्थळ प्रत्येक इंटरनेट पत्त्यावरून आलेल्या विनंत्या थोड्या काळासाठी मोजते. न्यूजलेटर फॉर्मसाठी ही मोजणी डेटाबेसमध्ये एकतर्फी कोडअंतर्गत ठेवली जाते, आणि जुनी मोजणी दररोज रात्री मिटवली जाते.",
    ne: "अनुरोधहरूको बाढीलाई सुस्त बनाउन वेबसाइटले हरेक इन्टरनेट ठेगानाबाट आएका अनुरोधहरू छोटो समयसम्म गन्छ। न्यूजलेटर फारमका लागि यो गणना डेटाबेसमा एउटा एकतर्फी कोडअन्तर्गत राखिन्छ, र पुराना गणनाहरू हरेक रात हटाइन्छन्।",
    or: "ଅନୁରୋଧର ବନ୍ୟାକୁ ମନ୍ଥର କରିବା ପାଇଁ, ୱେବସାଇଟଟି ଅଳ୍ପ ସମୟ ପାଇଁ ପ୍ରତ୍ୟେକ ଇଣ୍ଟରନେଟ ଠିକଣାରୁ ଆସୁଥିବା ଅନୁରୋଧ ଗଣନା କରେ। ନ୍ୟୁଜଲେଟର ଫର୍ମ ପାଇଁ ଏହି ଗଣନା ଏକ ଏକମୁଖୀ କୋଡ୍ ଅଧୀନରେ ଡାଟାବେସରେ ରଖାଯାଏ, ଏବଂ ପୁରୁଣା ଗଣନା ପ୍ରତି ରାତିରେ ହଟାଇ ଦିଆଯାଏ।",
    pa: "ਬੇਨਤੀਆਂ ਦੇ ਹੜ੍ਹਾਂ ਨੂੰ ਹੌਲੀ ਕਰਨ ਲਈ, ਸਾਈਟ ਥੋੜ੍ਹੇ ਸਮੇਂ ਲਈ ਹਰ ਇੰਟਰਨੈੱਟ ਪਤੇ ਤੋਂ ਆਉਣ ਵਾਲੀਆਂ ਬੇਨਤੀਆਂ ਗਿਣਦੀ ਹੈ। ਨਿਊਜ਼ਲੈਟਰ ਫ਼ਾਰਮ ਲਈ ਇਹ ਗਿਣਤੀ ਡਾਟਾਬੇਸ ਵਿੱਚ ਇੱਕ-ਤਰਫ਼ਾ ਕੋਡ ਹੇਠ ਰੱਖੀ ਜਾਂਦੀ ਹੈ, ਅਤੇ ਪੁਰਾਣੀਆਂ ਗਿਣਤੀਆਂ ਹਰ ਰਾਤ ਸਾਫ਼ ਕਰ ਦਿੱਤੀਆਂ ਜਾਂਦੀਆਂ ਹਨ।",
    sa: "याचनानाम् अतिप्रवाहान् मन्दीकर्तुं जालस्थानं प्रत्येकस्मात् अन्तर्जाल-सङ्केतात् आगताः याचनाः अल्पकालं गणयति। वार्तापत्र-प्रपत्रस्य कृते सा गणना दत्तांशनिधौ एकदिशीयस्य कूटस्य अधीनं रक्ष्यते, पुरातन्यः गणनाः च प्रतिरात्रम् अपाक्रियन्ते।",
    sat: "ᱟᱹᱰᱤ ᱟᱭᱢᱟ ᱠᱩᱞᱤ ᱢᱤᱫ ᱥᱟᱶ ᱦᱤᱡᱩᱜ ᱠᱷᱟᱱ ᱚᱱᱟᱠᱚ ᱵᱟᱹᱭ ᱵᱟᱹᱭ ᱛᱮ ᱦᱤᱡᱩᱜ ᱞᱟᱹᱜᱤᱫ, ᱣᱮᱵᱥᱟᱭᱤᱴ ᱫᱚ ᱡᱚᱛᱚ ᱤᱱᱴᱟᱨᱱᱮᱴ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜ ᱠᱟᱱ ᱠᱩᱞᱤ ᱦᱩᱰᱤᱧ ᱚᱠᱛᱮ ᱞᱟᱹᱜᱤᱫ ᱞᱮᱠᱷᱟᱭᱟ᱾ ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱯᱷᱚᱨᱢ ᱞᱟᱹᱜᱤᱫ ᱱᱚᱣᱟ ᱞᱮᱠᱷᱟ ᱫᱚ ᱰᱟᱴᱟᱵᱮᱥ ᱨᱮ ᱩᱞᱴᱟᱹ ᱵᱟᱝ ᱜᱟᱱᱚᱜ ᱠᱟᱱ ᱢᱤᱫ ᱠᱳᱰ ᱛᱮ ᱫᱚᱦᱚᱜᱼᱟ, ᱟᱨ ᱡᱚᱛᱚ ᱧᱤᱫᱟᱹ ᱢᱟᱨᱮ ᱞᱮᱠᱷᱟ ᱥᱟᱯᱷᱟ ᱦᱩᱭᱩᱜᱼᱟ᱾",
    sd: "درخواستن جي ٻوڏ کي سست ڪرڻ لاءِ، سائيٽ هر انٽرنيٽ پتي کان ايندڙ درخواستن کي ٿوري وقت لاءِ ڳڻي ٿي. نيوز ليٽر واري فارم لاءِ اها ڳڻپ ڊيٽابيس ۾ هڪ طرفي ڪوڊ هيٺ رکي وڃي ٿي، ۽ پراڻيون ڳڻپون هر رات صاف ڪيون وڃن ٿيون.",
    ta: "கோரிக்கைகள் வெள்ளமாக வருவதை மெதுவாக்க, ஒவ்வொரு இணைய நெறிமுறை முகவரியிலிருந்தும் வரும் கோரிக்கைகளைத் தளம் சிறிது நேரம் எண்ணுகிறது. செய்தி மடல் படிவத்துக்கு, இந்த எண்ணிக்கை ஒருவழிக் குறியீட்டின் கீழ் தரவுத்தளத்தில் வைத்திருக்கப்படுகிறது; பழைய எண்ணிக்கைகள் ஒவ்வொரு இரவும் அகற்றப்படுகின்றன.",
    te: "అభ్యర్థనల వెల్లువను నెమ్మదింపజేయడానికి, వెబ్‌సైట్ ప్రతి ఐపీ చిరునామా నుండి వచ్చే అభ్యర్థనలను కొద్దిసేపు లెక్కిస్తుంది. వార్తాలేఖ ఫారం విషయంలో ఈ లెక్క డేటాబేస్‌లో ఒక ఏకదిశ కోడ్ కింద ఉంచబడుతుంది; పాత లెక్కలు ప్రతి రాత్రి తీసివేయబడతాయి.",
    ur: "درخواستوں کی بھرمار کو سست کرنے کے لیے سائٹ ہر انٹرنیٹ پتے سے آنے والی درخواستیں تھوڑی دیر کے لیے گنتی ہے۔ نیوز لیٹر فارم کے لیے یہ گنتی ڈیٹا بیس میں ایک یک طرفہ کوڈ کے تحت رکھی جاتی ہے، اور پرانی گنتیاں ہر رات صاف کر دی جاتی ہیں۔"
  },
  "The site counts views of news articles and downloads of files by day, page and country. The country comes from Vercel, which works it out from your internet address; the address itself is not kept, and no cookie is used. Searches are counted by day, with the words searched for and how many results they found, and nothing about who searched.": {
    as: "ৱেবছাইটটোৱে বাতৰিৰ প্ৰবন্ধ চোৱাৰ আৰু ফাইল ডাউনলোড কৰাৰ সংখ্যা দিন, পৃষ্ঠা আৰু দেশ অনুসৰি গণনা কৰে। দেশটো Vercel-ৰ পৰা পোৱা যায়, যিয়ে আপোনাৰ ইণ্টাৰনেট ঠিকনাৰ পৰা তাক নিৰ্ণয় কৰে; ঠিকনাটো নিজেই ৰখা নহয়, আৰু কোনো কুকি ব্যৱহাৰ কৰা নহয়। সন্ধানবোৰ দিন অনুসৰি গণনা কৰা হয়, সন্ধান কৰা শব্দ আৰু সেইবোৰে কিমান ফলাফল পালে তাৰ সৈতে, আৰু কোনে সন্ধান কৰিছিল সেই বিষয়ে একো নাথাকে।",
    brx: "वेबसाइटआ खौरां आर्टिकेलफोर नायनाय आरो फाइलफोर डाउनलोड खालामनायखौ मोनफ्रोम सान, बिलाइ आरो हादोर बादियै सानो। हादोरखौ Vercel आ होयो, आरो Vercel आ बेखौ नोंथांनि इन्टारनेट थंनिफ्राय सानना मिथियो; थंखौनो लाखिजाया, आरो जेबो कुकि बाहायजाया। नागिरनायफोरखौ, नागिरनाय सोदोबफोर आरो बेफोरा बेसेबां फिथाय मोनदों बेजों लोगोसे, आरो सोर नागिरदों बेनि सोमोन्दै जेबो गैयै, मोनफ्रोम सान बादियै सानजायो।",
    doi: "साइट खबरें दे लेखें गी दिक्खे जाने ते फाइलें दे डाउनलोड होने दी गिनती दिन, सफे ते देश दे मताबक करदी ऐ। देश Vercel थमां औंदा ऐ, जेह्ड़ा इसगी तुंदे इंटरनेट पते थमां पता करदा ऐ; पता आपूं नेईं रक्खेआ जंदा, ते कोई कुकी नेईं बरती जंदी। तलाशां दिन दे मताबक गिनियां जंदियां न, तोपे गेदे लफ्जें ते उंदे कन्नै थ्होए दे नतीजें दी गिनती समेत, ते तोपने आह्ले दे बारै किश बी नेईं।",
    gu: "સાઇટ દિવસ, પૃષ્ઠ અને દેશ પ્રમાણે ગણે છે કે સમાચાર લેખો કેટલી વાર જોવાયા અને ફાઇલો કેટલી વાર ડાઉનલોડ થઈ. દેશ Vercel પાસેથી મળે છે, જે તેને તમારા ઇન્ટરનેટ સરનામા પરથી નક્કી કરે છે; સરનામું પોતે રાખવામાં આવતું નથી, અને કોઈ કૂકીનો ઉપયોગ થતો નથી. શોધને દિવસ પ્રમાણે ગણવામાં આવે છે, સાથે શોધેલા શબ્દો અને તેમને કેટલાં પરિણામ મળ્યાં તે પણ, અને કોણે શોધ કરી તે વિશે કંઈ જ નહીં.",
    kn: "ಜಾಲತಾಣವು ಸುದ್ದಿ ಲೇಖನಗಳ ವೀಕ್ಷಣೆಗಳನ್ನು ಮತ್ತು ಕಡತಗಳ ಡೌನ್‌ಲೋಡ್‌ಗಳನ್ನು ದಿನವಾರು, ಪುಟವಾರು ಮತ್ತು ದೇಶವಾರು ಎಣಿಸುತ್ತದೆ. ದೇಶದ ಮಾಹಿತಿಯನ್ನು Vercel ಸಂಸ್ಥೆ ನಿಮ್ಮ ಇಂಟರ್ನೆಟ್ ಪ್ರೋಟೋಕಾಲ್ ವಿಳಾಸದಿಂದ ಕಂಡುಕೊಂಡು ನೀಡುತ್ತದೆ; ಆ ವಿಳಾಸವನ್ನೇ ಇರಿಸಿಕೊಳ್ಳಲಾಗುವುದಿಲ್ಲ, ಮತ್ತು ಯಾವುದೇ ಕುಕೀ ಬಳಸಲಾಗುವುದಿಲ್ಲ. ಹುಡುಕಾಟಗಳನ್ನು ದಿನವಾರು ಎಣಿಸಲಾಗುತ್ತದೆ — ಹುಡುಕಿದ ಪದಗಳು ಮತ್ತು ಅವುಗಳಿಗೆ ಎಷ್ಟು ಫಲಿತಾಂಶಗಳು ದೊರೆತವು ಎಂಬುದರೊಂದಿಗೆ; ಯಾರು ಹುಡುಕಿದರು ಎಂಬುದರ ಬಗ್ಗೆ ಏನೂ ಇರುವುದಿಲ್ಲ.",
    kok: "संकेतथळ खबरांचे लेख कितले फावट पळयले आनी फायली कितले फावट डाउनलोड जाल्यो, हें दीस, पान आनी देश हांचे प्रमाण मेजता. देश Vercel कडल्यान कळटा, आनी ही सेवा तो तुमच्या इंटरनेट पत्त्यावयल्यान थारायता; पत्तो स्वता दवरनात, आनी खंयचीच कुकी वापरनात. सोद दिसा प्रमाण मेजतात, सोदिल्लीं उतरां आनी तांकां कितले निकाल मेळ्ळे हांचे सयत, आनी कोणें सोदलें हाचे विशीं कांयच दवरिनासतना.",
    ks: "سایٹ چھُ دۄہس، صفس تہٕ مُلکس مطٲبق گنٛزران زِ خبرن ہٕنٛدؠ مضمون کوتاہ لٹہِ چھِ وُچھنہٕ یِوان تہٕ فائلہٕ کوتاہ لٹہِ چھےٚ ڈاوُنلوڈ کرنہٕ یِوان۔ مُلک چھُ Vercel نِشہِ یِوان، یُس یہِ تُہٕنٛدِ انٹرنیٹ پتہٕ پؠٹھٕ معلوم چھُ کران؛ خود پتہٕ چھُنہٕ تھاونہٕ یِوان، تہٕ کُنہِ کوکی ہُنٛد استعمال چھُنہٕ گژھان۔ سایٹ چھُ تلاش دۄہس مطٲبق گنٛزران، امہِ سٟتؠ سٟتؠ ژھانٛڈنہٕ آمٕتؠ لفظ تہٕ نتیجن ہُنٛد تعداد تہِ، تہٕ تلاش کرن وٲلِس متعلق کینٛہہ تہِ نہٕ۔",
    mai: "साइट समाचार लेख कतेक बेर देखल गेल आ फाइल कतेक बेर डाउनलोड कएल गेल, से दिन, पृष्ठ आ देशक अनुसार गनैत अछि। देशक जानकारी Vercel सँ अबैत अछि, जे ओकरा अहाँक इंटरनेट पतासँ निकालैत अछि; पता स्वयं नहि राखल जाइत अछि, आ कोनो कुकीक उपयोग नहि होइत अछि। खोजकेँ दिनक अनुसार गनल जाइत अछि, खोजल गेल शब्द आ ओकरासँ भेटल परिणामक संख्याक संग, आ एहिमे खोज करएवलाक विषयमे किछु नहि रहैत अछि।",
    ml: "വാർത്താ ലേഖനങ്ങളുടെ കാഴ്ചകളും ഫയലുകളുടെ ഡൗൺലോഡുകളും ദിവസം, പേജ്, രാജ്യം എന്നിവ തിരിച്ച് വെബ്സൈറ്റ് എണ്ണുന്നു. രാജ്യം ലഭിക്കുന്നത് Vercel കമ്പനിയിൽനിന്നാണ്; നിങ്ങളുടെ ഇന്റർനെറ്റ് പ്രോട്ടോക്കോൾ വിലാസത്തിൽനിന്ന് ആ കമ്പനി അത് കണ്ടെത്തുന്നു; വിലാസം തന്നെ സൂക്ഷിക്കുന്നില്ല, ഒരു കുക്കിയും ഉപയോഗിക്കുന്നില്ല. തിരയലുകൾ ദിവസം തിരിച്ച് എണ്ണുന്നു, തിരഞ്ഞ വാക്കുകളും അവയ്ക്ക് എത്ര ഫലങ്ങൾ ലഭിച്ചു എന്നതും സഹിതം; ആര് തിരഞ്ഞു എന്നതിനെക്കുറിച്ച് ഒന്നും രേഖപ്പെടുത്തുന്നില്ല.",
    mni: "ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯅ ꯄꯥꯎꯒꯤ ꯑꯥꯔꯇꯤꯀꯜꯁꯤꯡ ꯌꯦꯡꯕ ꯑꯃꯁꯨꯡ ꯐꯥꯏꯜꯁꯤꯡ ꯗꯥꯎꯟꯂꯣꯗ ꯇꯧꯕꯒꯤ ꯃꯁꯤꯡ ꯅꯨꯃꯤꯠ, ꯂꯃꯥꯏ ꯑꯃꯁꯨꯡ ꯂꯩꯕꯥꯛ ꯃꯇꯨꯡ ꯏꯟꯅ ꯊꯤꯏ꯫ ꯂꯩꯕꯥꯛ ꯑꯗꯨ Vercel-ꯅ ꯑꯗꯣꯝꯒꯤ ꯏꯟꯇꯔꯅꯦꯠ ꯑꯦꯗ꯭ꯔꯦꯁꯇꯒꯤ ꯈꯪꯗꯣꯛꯇꯨꯅ ꯄꯤꯕꯅꯤ; ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯗꯨ ꯃꯁꯥꯃꯛ ꯊꯝꯗꯦ, ꯑꯃꯁꯨꯡ ꯀꯨꯀꯤ ꯑꯃꯠꯇ ꯁꯤꯖꯤꯟꯅꯗꯦ꯫ ꯊꯤꯕꯁꯤꯡꯒꯤ ꯃꯁꯤꯡ ꯅꯨꯃꯤꯠ ꯃꯇꯨꯡ ꯏꯟꯅ ꯊꯤꯏ, ꯊꯤꯈꯤꯕ ꯋꯥꯍꯩꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯃꯈꯣꯏꯅ ꯐꯜ ꯀꯌꯥ ꯐꯪꯈꯤꯕꯒꯦ ꯍꯥꯏꯕꯗꯨꯒ ꯂꯣꯏꯅꯅ, ꯑꯃꯁꯨꯡ ꯀꯅꯥꯅ ꯊꯤꯈꯤꯕꯒꯦ ꯍꯥꯏꯕꯒꯤ ꯃꯔꯝꯗ ꯀꯔꯤꯁꯨ ꯊꯝꯗꯦ꯫",
    mr: "संकेतस्थळ बातम्यांचे लेख किती वेळा पाहिले गेले आणि फाइली किती वेळा डाउनलोड झाल्या, हे दिवस, पान आणि देश यांनुसार मोजते. देश Vercel कडून कळतो, आणि ही सेवा तो आपल्या इंटरनेट पत्त्यावरून ठरवते; पत्ता स्वतः ठेवला जात नाही, आणि कोणतीही कुकी वापरली जात नाही. शोध दिवसानुसार मोजले जातात, शोधलेले शब्द आणि त्यांना किती निकाल मिळाले यांच्यासह, आणि शोध कोणी घेतला याविषयी काहीही न ठेवता.",
    ne: "वेबसाइटले समाचार लेखहरू हेरिएको र फाइलहरू डाउनलोड गरिएको सङ्ख्या दिन, पृष्ठ र देशअनुसार गन्छ। देशको जानकारी Vercel बाट आउँछ, जसले तपाईंको इन्टरनेट ठेगानाबाट त्यो पत्ता लगाउँछ; ठेगाना आफैं राखिँदैन, र कुनै कुकी प्रयोग गरिँदैन। खोजहरू दिनअनुसार गनिन्छन्, खोजिएका शब्द र तिनले भेट्टाएका नतिजाको सङ्ख्यासहित, र कसले खोज्यो भन्नेबारे कुनै कुरा समावेश हुँदैन।",
    or: "ୱେବସାଇଟଟି ସମାଚାର ପ୍ରବନ୍ଧ କେତେ ଥର ଦେଖାଗଲା ଏବଂ ଫାଇଲ କେତେ ଥର ଡାଉନଲୋଡ୍ ହେଲା, ତାହା ଦିନ, ପୃଷ୍ଠା ଓ ଦେଶ ଅନୁସାରେ ଗଣନା କରେ। ଦେଶ Vercel-ରୁ ଆସେ, ଯାହା ଆପଣଙ୍କ ଇଣ୍ଟରନେଟ ଠିକଣାରୁ ତାହା ନିର୍ଣ୍ଣୟ କରେ; ଠିକଣାଟି ନିଜେ ରଖାଯାଏ ନାହିଁ, ଏବଂ କୌଣସି କୁକି ବ୍ୟବହାର କରାଯାଏ ନାହିଁ। ସନ୍ଧାନଗୁଡ଼ିକ ଦିନ ଅନୁସାରେ ଗଣନା କରାଯାଏ, ସନ୍ଧାନ କରାଯାଇଥିବା ଶବ୍ଦ ଏବଂ ସେଗୁଡ଼ିକରେ କେତୋଟି ଫଳାଫଳ ମିଳିଲା ତାହା ସହିତ, ଏବଂ କିଏ ସନ୍ଧାନ କଲେ ସେ ବିଷୟରେ କିଛି ନଥାଏ।",
    pa: "ਸਾਈਟ ਦਿਨ, ਪੰਨੇ ਅਤੇ ਦੇਸ਼ ਅਨੁਸਾਰ ਗਿਣਦੀ ਹੈ ਕਿ ਖ਼ਬਰਾਂ ਦੇ ਲੇਖ ਕਿੰਨੀ ਵਾਰ ਦੇਖੇ ਗਏ ਅਤੇ ਫ਼ਾਈਲਾਂ ਕਿੰਨੀ ਵਾਰ ਡਾਊਨਲੋਡ ਹੋਈਆਂ। ਦੇਸ਼ Vercel ਤੋਂ ਮਿਲਦਾ ਹੈ, ਜੋ ਇਸ ਨੂੰ ਤੁਹਾਡੇ ਇੰਟਰਨੈੱਟ ਪਤੇ ਤੋਂ ਤੈਅ ਕਰਦਾ ਹੈ; ਪਤਾ ਖ਼ੁਦ ਨਹੀਂ ਰੱਖਿਆ ਜਾਂਦਾ, ਅਤੇ ਕੋਈ ਕੂਕੀ ਨਹੀਂ ਵਰਤੀ ਜਾਂਦੀ। ਖੋਜਾਂ ਦਿਨ ਅਨੁਸਾਰ ਗਿਣੀਆਂ ਜਾਂਦੀਆਂ ਹਨ, ਖੋਜੇ ਗਏ ਸ਼ਬਦਾਂ ਅਤੇ ਉਨ੍ਹਾਂ ਨੂੰ ਕਿੰਨੇ ਨਤੀਜੇ ਮਿਲੇ, ਇਸ ਸਮੇਤ, ਅਤੇ ਇਸ ਬਾਰੇ ਕੁਝ ਨਹੀਂ ਕਿ ਖੋਜ ਕਿਸ ਨੇ ਕੀਤੀ।",
    sa: "जालस्थानं वार्ता-लेखानां दर्शनानि सञ्चिकानाम् अवतारणानि च दिनानुसारं पृष्ठानुसारं देशानुसारं च गणयति। देशः Vercel इत्यनेन भवदीयात् अन्तर्जाल-सङ्केतात् निर्धार्य दीयते; सः सङ्केतः स्वयं न रक्ष्यते, काऽपि कुकी च न प्रयुज्यते। अन्वेषणानि दिनानुसारं गण्यन्ते, अन्विष्टैः शब्दैः तेषां परिणाम-सङ्ख्यया च सह, अन्वेष्टुः विषये किमपि विना।",
    sat: "ᱣᱮᱵᱥᱟᱭᱤᱴ ᱫᱚ ᱢᱟᱦᱟᱸ, ᱥᱟᱦᱴᱟ ᱟᱨ ᱫᱤᱥᱚᱢ ᱞᱮᱠᱟᱛᱮ ᱞᱮᱠᱷᱟᱭᱟ ᱡᱮ ᱠᱷᱚᱵᱚᱨ ᱚᱞᱠᱚ ᱛᱤᱱᱟᱹᱜ ᱫᱷᱟᱣ ᱧᱮᱞ ᱮᱱᱟ ᱟᱨ ᱨᱮᱫᱠᱚ ᱛᱤᱱᱟᱹᱜ ᱫᱷᱟᱣ ᱟᱹᱛᱩᱨᱟᱬᱜᱚ ᱦᱩᱭ ᱮᱱᱟ᱾ ᱫᱤᱥᱚᱢ ᱨᱮᱭᱟᱜ ᱠᱷᱚᱵᱚᱨ Vercel ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜᱼᱟ; Vercel ᱫᱚ ᱟᱢᱟᱜ ᱤᱱᱴᱟᱨᱱᱮᱴ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱠᱷᱚᱱ ᱚᱱᱟ ᱵᱟᱰᱟᱭᱟᱭ; ᱴᱷᱤᱠᱟᱹᱱᱟ ᱫᱚ ᱵᱟᱝ ᱫᱚᱦᱚᱜᱼᱟ, ᱟᱨ ᱡᱟᱦᱟᱸ ᱠᱩᱠᱤ ᱦᱚᱸ ᱵᱟᱝ ᱵᱮᱵᱷᱟᱨᱚᱜᱼᱟ᱾ ᱥᱮᱸᱫᱽᱨᱟᱠᱚ ᱫᱚ ᱥᱮᱸᱫᱽᱨᱟ ᱟᱠᱟᱱ ᱟᱹᱲᱟᱹᱠᱚ ᱟᱨ ᱚᱱᱟᱠᱚ ᱛᱮ ᱛᱤᱱᱟᱹᱜ ᱚᱨᱡᱚ ᱧᱟᱢ ᱮᱱᱟ, ᱚᱱᱟ ᱥᱟᱶ ᱢᱟᱦᱟᱸ ᱞᱮᱠᱟᱛᱮ ᱞᱮᱠᱷᱟ ᱦᱩᱭᱩᱜᱼᱟ, ᱟᱨ ᱚᱠᱚᱭ ᱥᱮᱸᱫᱽᱨᱟ ᱞᱮᱫᱟ, ᱚᱱᱟ ᱵᱟᱵᱚᱛ ᱪᱮᱫ ᱦᱚᱸ ᱵᱟᱝ ᱚᱞ ᱫᱚᱦᱚᱜᱼᱟ᱾",
    sd: "سائيٽ ڏينهن، صفحي ۽ ملڪ مطابق ڳڻي ٿي ته خبرن جا مضمون ڪيترا ڀيرا ڏٺا ويا ۽ فائلون ڪيترا ڀيرا ڊائون لوڊ ٿيون. ملڪ جو تعين Vercel ڪري ٿو، جيڪو اهو توهان جي انٽرنيٽ پتي مان معلوم ڪري ٿو؛ پتو پاڻ نٿو رکيو وڃي، ۽ ڪا به ڪوڪي استعمال نٿي ڪئي وڃي. ڳولائون ڏينهن مطابق ڳڻيون وڃن ٿيون، ڳوليل لفظن ۽ انهن مان مليل نتيجن جي تعداد سان گڏ، ۽ ڪنهن ڳوليو، ان بابت ڪجھ به درج نٿو ٿئي.",
    ta: "செய்திக் கட்டுரைகள் பார்க்கப்படுவதையும் கோப்புகள் பதிவிறக்கப்படுவதையும் தளம் நாள், பக்கம், நாடு வாரியாக எண்ணுகிறது. நாடு பற்றிய தகவல் Vercel நிறுவனத்திடமிருந்து வருகிறது; அது உங்கள் இணைய நெறிமுறை முகவரியைக் கொண்டு நாட்டைக் கண்டறிகிறது; முகவரியே வைத்திருக்கப்படுவதில்லை, எந்தக் குக்கீயும் பயன்படுத்தப்படுவதில்லை. தேடல்கள், தேடப்பட்ட சொற்களுடனும் அவற்றுக்கு எத்தனை முடிவுகள் கிடைத்தன என்பதுடனும், நாள் வாரியாக எண்ணப்படுகின்றன; தேடியவர் யார் என்பது பற்றி எதுவும் இதில் இல்லை.",
    te: "వెబ్‌సైట్ వార్తా వ్యాసాల వీక్షణలను, ఫైల్‌ల డౌన్‌లోడ్‌లను రోజు, పేజీ, దేశం వారీగా లెక్కిస్తుంది. దేశం సమాచారం Vercel సంస్థ నుండి వస్తుంది; ఆ సంస్థ మీ ఐపీ చిరునామా ఆధారంగా దానిని గుర్తిస్తుంది; ఆ చిరునామా మాత్రం భద్రపరచబడదు, ఏ కుకీనీ ఉపయోగించరు. శోధనలను రోజు వారీగా, శోధించిన పదాలతో, వాటికి ఎన్ని ఫలితాలు వచ్చాయనే దానితో లెక్కిస్తారు; ఎవరు శోధించారనే దాని గురించి ఏమీ ఉండదు.",
    ur: "سائٹ خبری مضامین کے دیکھے جانے اور فائلوں کے ڈاؤن لوڈ کو دن، صفحے اور ملک کے حساب سے گنتی ہے۔ ملک کا تعین Vercel کرتا ہے، جو اسے آپ کے انٹرنیٹ پتے سے معلوم کرتا ہے؛ خود پتہ نہیں رکھا جاتا، اور کوئی کوکی استعمال نہیں کی جاتی۔ تلاشوں کو دن کے حساب سے گنا جاتا ہے، ساتھ میں تلاش کیے گئے الفاظ اور یہ کہ ان سے کتنے نتائج ملے، اور اس بارے میں کچھ بھی درج نہیں ہوتا کہ کس نے تلاش کیا۔"
  },
  "Cookies and browser storage": {
    as: "কুকি আৰু ব্ৰাউজাৰত সংৰক্ষণ",
    brx: "कुकि आरो ब्राउजारनि दोनथुमनाय",
    doi: "कुकियां ते ब्राउजर भंडार",
    gu: "કૂકી અને બ્રાઉઝર સ્ટોરેજ",
    kn: "ಕುಕೀಗಳು ಮತ್ತು ಬ್ರೌಸರ್ ಶೇಖರಣೆ",
    kok: "कुकी आनी ब्राउझरांतलो सांठो",
    ks: "کوکی تہٕ براؤزر سٹوریج",
    mai: "कुकी आ ब्राउजर भंडारण",
    ml: "കുക്കികളും ബ്രൗസർ സംഭരണവും",
    mni: "ꯀꯨꯀꯤꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯕ꯭ꯔꯥꯎꯖꯔꯒꯤ ꯊꯝꯐꯝ",
    mr: "कुकी आणि ब्राउझरमधील साठवणूक",
    ne: "कुकी र ब्राउजर भण्डारण",
    or: "କୁକି ଏବଂ ବ୍ରାଉଜରରେ ସଂରକ୍ଷଣ",
    pa: "ਕੂਕੀਆਂ ਅਤੇ ਬ੍ਰਾਊਜ਼ਰ ਸਟੋਰੇਜ",
    sa: "कुक्यः ब्राउजर-भण्डारः च",
    sat: "ᱠᱩᱠᱤᱠᱚ ᱟᱨ ᱵᱨᱟᱣᱡᱚᱨ ᱨᱮ ᱫᱚᱦᱚ",
    sd: "ڪوڪيز ۽ برائوزر اسٽوريج",
    ta: "குக்கீகளும் உலாவிச் சேமிப்பகமும்",
    te: "కుకీలు మరియు బ్రౌజర్ నిల్వ",
    ur: "کوکیز اور براؤزر اسٹوریج"
  },
  "The site sets one cookie for visitors, and only if you choose a language: cxa_language, which remembers your choice for a year. Your browser sends it with each request, so that the site can show you that language.": {
    as: "ৱেবছাইটটোৱে দৰ্শকসকলৰ বাবে এটা কুকি ছেট কৰে, আৰু সেয়াও কেৱল আপুনি কোনো ভাষা বাছনি কৰিলেহে: cxa_language, যিয়ে আপোনাৰ বাছনি এবছৰলৈ মনত ৰাখে। আপোনাৰ ব্ৰাউজাৰে প্ৰতিটো অনুৰোধৰ সৈতে ইয়াক পঠিয়ায়, যাতে ৱেবছাইটটোৱে আপোনাক সেই ভাষাত দেখুৱাব পাৰে।",
    brx: "वेबसाइटआ नायग्राफोरनि थाखाय मोनसे कुकि दोनो, आरो बेबो नोंथांआ मोनसे राव सायखब्लासो: cxa_language, बेयो नोंथांनि सायखनायखौ बोसोरसेनि थाखाय गोसोआव लाखियो। नोंथांनि ब्राउजारआ बेखौ मोनफ्रोम सोंनायजों लोगोसे हरो, जाहाथे वेबसाइटआ नोंथांनो बै रावखौ दिन्थिनो हायो।",
    doi: "साइट औने आह्ले लोकें लेई इक कुकी लांदी ऐ, ते ओह् बी सिर्फ तां जेकर तुस कोई भाशा चुनदे ओ: cxa_language, जेह्ड़ी इक साल तगर तुंदी चोन याद रखदी ऐ। तुंदा ब्राउजर इसगी हर मंग कन्नै भेजदा ऐ, तां जे साइट तुसें गी ओह् भाशा दस्सी सकै।",
    gu: "સાઇટ મુલાકાતીઓ માટે એક કૂકી સેટ કરે છે, અને ફક્ત ત્યારે જ, જ્યારે તમે ભાષા પસંદ કરો: cxa_language, જે તમારી પસંદગી એક વર્ષ સુધી યાદ રાખે છે. તમારું બ્રાઉઝર તેને દરેક વિનંતી સાથે મોકલે છે, જેથી સાઇટ તમને તે ભાષા બતાવી શકે.",
    kn: "ಜಾಲತಾಣಕ್ಕೆ ಭೇಟಿ ನೀಡುವವರಿಗಾಗಿ ಜಾಲತಾಣ ಒಂದು ಕುಕೀಯನ್ನು ಇರಿಸುತ್ತದೆ, ಅದೂ ನೀವು ಭಾಷೆಯೊಂದನ್ನು ಆಯ್ಕೆ ಮಾಡಿದರೆ ಮಾತ್ರ: cxa_language, ಇದು ನಿಮ್ಮ ಆಯ್ಕೆಯನ್ನು ಒಂದು ವರ್ಷದವರೆಗೆ ನೆನಪಿಟ್ಟುಕೊಳ್ಳುತ್ತದೆ. ಜಾಲತಾಣವು ನಿಮಗೆ ಆ ಭಾಷೆಯಲ್ಲಿ ತೋರಿಸಲು ಸಾಧ್ಯವಾಗುವಂತೆ, ನಿಮ್ಮ ಬ್ರೌಸರ್ ಇದನ್ನು ಪ್ರತಿ ವಿನಂತಿಯೊಂದಿಗೆ ಕಳುಹಿಸುತ್ತದೆ.",
    kok: "संकेतथळ भेट दिवपी मनशां खातीर एक कुकी दवरता, आनी तीय फकत तुमी एखादी भास निवडल्यार: cxa_language, जी तुमची निवड एक वर्स उगडासांत दवरता. तुमचो ब्राउझर ती दरेक विनंती वांगडा धाडटा, जाका लागून संकेतथळ तुमकां ती भास दाखोवंक शकता.",
    ks: "سایٹ چھُ وُچھن وٲلؠن خٲطرٕ اکھ کوکی لگاوان، تہٕ صِرف اگر تُہؠ کانٛہہ زبان ژارِو: cxa_language، یتھ منٛز تُہُنٛد انتخاب اکھ ؤری محفوظ روزان چھُ۔ تُہُنٛد براؤزر چھُ یہِ ہر درخواستہِ سٟتؠ سوزان، تاکہِ سایٹ ہیٚکہِ تۄہہ سۄ زبان ہٲوِتھ۔",
    mai: "साइट आगंतुकक लेल एकटा कुकी रखैत अछि, आ सेहो मात्र तखन जखन अहाँ कोनो भाषा चुनैत छी: cxa_language, जे अहाँक चयन एक साल धरि मोन रखैत अछि। अहाँक ब्राउजर एकरा प्रत्येक अनुरोधक संग पठबैत अछि, जाहिसँ साइट अहाँकेँ ओही भाषामे देखा सकय।",
    ml: "സന്ദർശിക്കുന്നവർക്കായി വെബ്സൈറ്റ് ഒരു കുക്കി സജ്ജമാക്കുന്നു, അതും നിങ്ങൾ ഒരു ഭാഷ തിരഞ്ഞെടുത്താൽ മാത്രം: cxa_language; നിങ്ങളുടെ തിരഞ്ഞെടുപ്പ് ഒരു വർഷത്തേക്ക് അത് ഓർമിക്കുന്നു. ആ ഭാഷ നിങ്ങളെ കാണിക്കാൻ വെബ്സൈറ്റിന് കഴിയുന്നതിനായി, നിങ്ങളുടെ ബ്രൗസർ ഓരോ അഭ്യർഥനയ്ക്കുമൊപ്പം അത് അയയ്ക്കുന്നു.",
    mni: "ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯅ ꯂꯥꯛꯄ ꯃꯤꯑꯣꯏꯁꯤꯡꯒꯤꯗꯃꯛ ꯀꯨꯀꯤ ꯑꯃꯈꯛ ꯊꯝꯃꯤ, ꯃꯗꯨꯁꯨ ꯑꯗꯣꯝꯅ ꯂꯣꯟ ꯑꯃꯥ ꯈꯟꯂꯕꯗꯤ ꯈꯛꯇ: cxa_language, ꯃꯁꯤꯅ ꯑꯗꯣꯝꯅ ꯈꯟꯈꯤꯕ ꯑꯗꯨ ꯆꯍꯤ ꯑꯃꯒꯤꯗꯃꯛ ꯅꯤꯡꯁꯤꯡꯏ꯫ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯅ ꯑꯗꯣꯝꯗ ꯂꯣꯟ ꯑꯗꯨꯗ ꯎꯠꯄ ꯉꯝꯅꯕ, ꯑꯗꯣꯝꯒꯤ ꯕ꯭ꯔꯥꯎꯖꯔꯅ ꯍꯥꯏꯖꯕ ꯈꯨꯗꯤꯡꯃꯛꯀ ꯂꯣꯏꯅꯅ ꯃꯁꯤ ꯊꯥꯏ꯫",
    mr: "संकेतस्थळ अभ्यागतांसाठी एक कुकी ठेवते, आणि तीही फक्त आपण भाषा निवडल्यास: cxa_language, जी आपली निवड एक वर्ष लक्षात ठेवते. आपला ब्राउझर ती प्रत्येक विनंतीसोबत पाठवतो, जेणेकरून संकेतस्थळ आपल्याला ती भाषा दाखवू शकेल.",
    ne: "वेबसाइटले आगन्तुकहरूका लागि एउटा कुकी राख्छ, त्यो पनि तपाईंले कुनै भाषा छान्नुभयो भने मात्र: cxa_language, जसले तपाईंको छनोट एक वर्षसम्म सम्झन्छ। तपाईंको ब्राउजरले यसलाई हरेक अनुरोधसँगै पठाउँछ, ताकि वेबसाइटले तपाईंलाई त्यही भाषा देखाउन सकोस्।",
    or: "ୱେବସାଇଟଟି ପରିଦର୍ଶକଙ୍କ ପାଇଁ ଗୋଟିଏ କୁକି ସେଟ୍ କରେ, ଏବଂ ତାହା କେବଳ ଆପଣ କୌଣସି ଭାଷା ବାଛିଲେ: cxa_language, ଯାହା ଏକ ବର୍ଷ ପର୍ଯ୍ୟନ୍ତ ଆପଣଙ୍କ ଚୟନ ମନେ ରଖେ। ଆପଣଙ୍କ ବ୍ରାଉଜର ପ୍ରତ୍ୟେକ ଅନୁରୋଧ ସହିତ ଏହାକୁ ପଠାଏ, ଯାହାଦ୍ୱାରା ୱେବସାଇଟଟି ଆପଣଙ୍କୁ ସେହି ଭାଷା ଦେଖାଇପାରିବ।",
    pa: "ਸਾਈਟ ’ਤੇ ਆਉਣ ਵਾਲਿਆਂ ਲਈ ਸਾਈਟ ਇੱਕ ਕੂਕੀ ਲਗਾਉਂਦੀ ਹੈ, ਅਤੇ ਸਿਰਫ਼ ਤਾਂ ਜੇ ਤੁਸੀਂ ਕੋਈ ਭਾਸ਼ਾ ਚੁਣਦੇ ਹੋ: cxa_language, ਜੋ ਤੁਹਾਡੀ ਚੋਣ ਇੱਕ ਸਾਲ ਲਈ ਯਾਦ ਰੱਖਦੀ ਹੈ। ਤੁਹਾਡਾ ਬ੍ਰਾਊਜ਼ਰ ਇਸ ਨੂੰ ਹਰ ਬੇਨਤੀ ਨਾਲ ਭੇਜਦਾ ਹੈ, ਤਾਂ ਜੋ ਸਾਈਟ ਤੁਹਾਨੂੰ ਉਹ ਭਾਸ਼ਾ ਦਿਖਾ ਸਕੇ।",
    sa: "जालस्थानम् आगन्तुकानां कृते एकां कुकीं स्थापयति, तां च केवलं तदा यदा भवान् काञ्चित् भाषां चिनोति: cxa_language, या भवदीयं चयनम् एकवर्षपर्यन्तं स्मरति। भवदीयः ब्राउजरः तां प्रत्येकया याचनया सह प्रेषयति, येन जालस्थानं भवते तां भाषां दर्शयितुं शक्नुयात्।",
    sat: "ᱣᱮᱵᱥᱟᱭᱤᱴ ᱫᱚ ᱱᱚᱸᱰᱮ ᱦᱤᱡᱩᱜ ᱠᱟᱱ ᱦᱚᱲ ᱞᱟᱹᱜᱤᱫ ᱮᱠᱮᱱ ᱢᱤᱫ ᱠᱩᱠᱤ ᱫᱚᱦᱚᱭᱟ, ᱟᱨ ᱚᱱᱟ ᱦᱚᱸ ᱮᱠᱮᱱ ᱟᱢ ᱢᱤᱫ ᱯᱟᱹᱨᱥᱤ ᱵᱟᱪᱷᱟᱣ ᱠᱷᱟᱱ: cxa_language, ᱡᱟᱦᱟᱸ ᱫᱚ ᱢᱤᱫ ᱥᱮᱨᱢᱟ ᱦᱟᱹᱵᱤᱡ ᱟᱢᱟᱜ ᱵᱟᱪᱷᱟᱣ ᱫᱚᱦᱚᱭᱟ᱾ ᱟᱢᱟᱜ ᱵᱨᱟᱣᱡᱚᱨ ᱫᱚ ᱡᱚᱛᱚ ᱠᱩᱞᱤ ᱥᱟᱶ ᱚᱱᱟ ᱠᱩᱞᱟ, ᱡᱮᱢᱚᱱ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱫᱚ ᱟᱢ ᱴᱷᱮᱱ ᱚᱱᱟ ᱯᱟᱹᱨᱥᱤ ᱩᱫᱩᱜ ᱫᱟᱲᱮᱭᱟᱜᱼᱟ᱾",
    sd: "سائيٽ تي ايندڙن لاءِ سائيٽ هڪ ڪوڪي لڳائي ٿي، ۽ اها به رڳو تڏهن جڏهن توهان ڪا ٻولي چونڊيو: cxa_language، جيڪا توهان جي چونڊ هڪ سال تائين ياد رکي ٿي. توهان جو برائوزر اها هر درخواست سان موڪلي ٿو، ته جيئن سائيٽ توهان کي اها ٻولي ڏيکاري سگھي.",
    ta: "தளம் பார்வையாளர்களுக்கு ஒரே ஒரு குக்கீயை அமைக்கிறது, அதுவும் நீங்கள் ஒரு மொழியைத் தேர்ந்தெடுத்தால் மட்டுமே: cxa_language; இது உங்கள் தேர்வை ஓராண்டுக்கு நினைவில் வைத்திருக்கும். தளம் உங்களுக்கு அந்த மொழியைக் காட்டுவதற்காக, உங்கள் உலாவி ஒவ்வொரு கோரிக்கையுடனும் இதை அனுப்புகிறது.",
    te: "సందర్శకుల కోసం వెబ్‌సైట్ ఒకే ఒక కుకీని సెట్ చేస్తుంది, అది కూడా మీరు ఒక భాషను ఎంచుకుంటేనే: cxa_language; ఇది మీ ఎంపికను ఒక సంవత్సరం పాటు గుర్తుంచుకుంటుంది. వెబ్‌సైట్ మీకు ఆ భాషను చూపించగలిగేందుకు, మీ బ్రౌజర్ ప్రతి అభ్యర్థనతో పాటు దీనిని పంపుతుంది.",
    ur: "سائٹ زائرین کے لیے ایک کوکی لگاتی ہے، اور وہ بھی صرف اس صورت میں جب آپ کوئی زبان منتخب کریں: cxa_language، جو آپ کا انتخاب ایک سال تک یاد رکھتی ہے۔ آپ کا براؤزر اسے ہر درخواست کے ساتھ بھیجتا ہے، تاکہ سائٹ آپ کو وہی زبان دکھا سکے۔"
  },
  "Your browser also keeps these on your device:": {
    as: "আপোনাৰ ব্ৰাউজাৰে আপোনাৰ ডিভাইচত এইবোৰো ৰাখে:",
    brx: "नोंथांनि ब्राउजारआ नोंथांनि डिभाइसआव बेफोरखौबो लाखियो:",
    doi: "तुंदा ब्राउजर तुंदे डिवाइस पर एह् बी रखदा ऐ:",
    gu: "તમારું બ્રાઉઝર તમારા ઉપકરણ પર આ પણ રાખે છે:",
    kn: "ನಿಮ್ಮ ಬ್ರೌಸರ್ ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಇವುಗಳನ್ನೂ ಇರಿಸಿಕೊಳ್ಳುತ್ತದೆ:",
    kok: "तुमचो ब्राउझर तुमच्या उपकरणार हींय दवरता:",
    ks: "تُہُنٛد براؤزر چھُ تُہٕنٛدِس ڈیوائسس پؠٹھ یِم تہِ تھاوان:",
    mai: "अहाँक ब्राउजर अहाँक उपकरण पर ई सभ सेहो रखैत अछि:",
    ml: "നിങ്ങളുടെ ബ്രൗസർ ഇവയും നിങ്ങളുടെ ഉപകരണത്തിൽ സൂക്ഷിക്കുന്നു:",
    mni: "ꯑꯗꯣꯝꯒꯤ ꯕ꯭ꯔꯥꯎꯖꯔꯅ ꯑꯗꯣꯝꯒꯤ ꯗꯤꯚꯥꯏꯁꯇ ꯃꯁꯤꯁꯤꯡꯁꯨ ꯊꯝꯃꯤ:",
    mr: "आपला ब्राउझर आपल्या उपकरणावर हेही ठेवतो:",
    ne: "तपाईंको ब्राउजरले तपाईंको उपकरणमा यी कुराहरू पनि राख्छ:",
    or: "ଆପଣଙ୍କ ବ୍ରାଉଜର ଆପଣଙ୍କ ଡିଭାଇସରେ ଏଗୁଡ଼ିକ ମଧ୍ୟ ରଖେ:",
    pa: "ਤੁਹਾਡਾ ਬ੍ਰਾਊਜ਼ਰ ਤੁਹਾਡੇ ਡਿਵਾਈਸ ’ਤੇ ਇਹ ਵੀ ਰੱਖਦਾ ਹੈ:",
    sa: "भवदीयः ब्राउजरः भवदीये उपकरणे एतानि अपि रक्षति:",
    sat: "ᱟᱢᱟᱜ ᱵᱨᱟᱣᱡᱚᱨ ᱫᱚ ᱟᱢᱟᱜ ᱰᱤᱵᱟᱤᱥ ᱨᱮ ᱱᱚᱣᱟᱠᱚ ᱦᱚᱸ ᱫᱚᱦᱚᱭᱟ:",
    sd: "توهان جو برائوزر اهي شيون به توهان جي ڊوائيس تي رکي ٿو:",
    ta: "உங்கள் உலாவி இவற்றையும் உங்கள் சாதனத்தில் வைத்திருக்கிறது:",
    te: "మీ బ్రౌజర్ వీటిని కూడా మీ పరికరంలో ఉంచుతుంది:",
    ur: "آپ کا براؤزر یہ چیزیں بھی آپ کے آلے پر رکھتا ہے:"
  },
  "cxa_language: the language you chose": {
    as: "cxa_language: আপুনি বাছনি কৰা ভাষা",
    brx: "cxa_language: नोंथांआ सायखनाय राव",
    doi: "cxa_language: तुंदी चुनी दी भाशा",
    gu: "cxa_language: તમે પસંદ કરેલી ભાષા",
    kn: "cxa_language: ನೀವು ಆಯ್ಕೆ ಮಾಡಿದ ಭಾಷೆ",
    kok: "cxa_language: तुमी निवडिल्ली भास",
    ks: "cxa_language: تُہٕنٛز ژارنہٕ آمٕژ زبان",
    mai: "cxa_language: अहाँक चुनल भाषा",
    ml: "cxa_language: നിങ്ങൾ തിരഞ്ഞെടുത്ത ഭാഷ",
    mni: "cxa_language: ꯑꯗꯣꯝꯅ ꯈꯟꯈꯤꯕ ꯂꯣꯟ",
    mr: "cxa_language: आपण निवडलेली भाषा",
    ne: "cxa_language: तपाईंले छान्नुभएको भाषा",
    or: "cxa_language: ଆପଣ ବାଛିଥିବା ଭାଷା",
    pa: "cxa_language: ਤੁਹਾਡੀ ਚੁਣੀ ਹੋਈ ਭਾਸ਼ਾ",
    sa: "cxa_language: भवता चिता भाषा",
    sat: "cxa_language: ᱟᱢ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱ ᱯᱟᱹᱨᱥᱤ",
    sd: "cxa_language: توهان جي چونڊيل ٻولي",
    ta: "cxa_language: நீங்கள் தேர்ந்தெடுத்த மொழி",
    te: "cxa_language: మీరు ఎంచుకున్న భాష",
    ur: "cxa_language: آپ کی منتخب کردہ زبان"
  },
  "cxa_preferences: your theme, motion, text size and contrast settings": {
    as: "cxa_preferences: আপোনাৰ থিম, এনিমেচন, আখৰৰ আকাৰ আৰু কনট্ৰাষ্টৰ ছেটিং",
    brx: "cxa_preferences: नोंथांनि थिम, एनिमेशन, हांखोनि महर आरो कन्ट्रास्टनि सेटिंफोर",
    doi: "cxa_preferences: थीम, ऐनिमेशन, पाठ दे आकार ते कंट्रास्ट दियां तुंदियां सैटिंगां",
    gu: "cxa_preferences: તમારી થીમ, એનિમેશન, લખાણનું કદ અને કોન્ટ્રાસ્ટનાં સેટિંગ",
    kn: "cxa_preferences: ನಿಮ್ಮ ನೋಟ, ಚಲನೆ, ಅಕ್ಷರ ಗಾತ್ರ ಮತ್ತು ಕಾಂಟ್ರಾಸ್ಟ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    kok: "cxa_preferences: तुमची थीम, अॅनिमेशन, मजकुराचो आकार आनी कॉन्ट्रास्ट हांचीं सेटिंगां",
    ks: "cxa_preferences: تھیم، حرکت، متنُک ناپ تہٕ کنٹراسٹ خٲطرٕ تُہٕنٛز سیٹنگ",
    mai: "cxa_preferences: अहाँक थीम, एनिमेशन, पाठक आकार आ कंट्रास्टक सेटिंग",
    ml: "cxa_preferences: നിങ്ങളുടെ നിറക്രമം, ചലനം, അക്ഷരവലിപ്പം, കോൺട്രാസ്റ്റ് എന്നിവയുടെ ക്രമീകരണങ്ങൾ",
    mni: "cxa_preferences: ꯑꯗꯣꯝꯒꯤ ꯊꯤꯝ, ꯑꯦꯅꯤꯃꯦꯁꯟ, ꯃꯌꯦꯛꯀꯤ ꯆꯥꯡ ꯑꯃꯁꯨꯡ ꯀꯟꯇ꯭ꯔꯥꯁ꯭ꯠꯀꯤ ꯁꯦꯇꯤꯡꯁꯤꯡ",
    mr: "cxa_preferences: आपली थीम, अॅनिमेशन, मजकुराचा आकार आणि कॉन्ट्रास्ट यांची सेटिंग्ज",
    ne: "cxa_preferences: तपाईंको थिम, एनिमेसन, अक्षरको आकार र कन्ट्रास्टका सेटिङ",
    or: "cxa_preferences: ଆପଣଙ୍କ ଥିମ୍, ଆନିମେସନ, ଅକ୍ଷରର ଆକାର ଓ କଣ୍ଟ୍ରାଷ୍ଟ ସେଟିଂ",
    pa: "cxa_preferences: ਤੁਹਾਡੀਆਂ ਥੀਮ, ਐਨੀਮੇਸ਼ਨ, ਟੈਕਸਟ ਦੇ ਆਕਾਰ ਅਤੇ ਕੰਟ੍ਰਾਸਟ ਦੀਆਂ ਸੈਟਿੰਗਾਂ",
    sa: "cxa_preferences: भवदीयस्य वर्णविन्यासस्य, गतेः, अक्षराकारस्य, वैषम्यस्य च विन्यासाः",
    sat: "cxa_preferences: ᱟᱢᱟᱜ ᱨᱚᱝ, ᱮᱱᱤᱢᱮᱥᱚᱱ, ᱚᱞ ᱨᱮᱭᱟᱜ ᱢᱟᱯ ᱟᱨ ᱯᱷᱟᱨᱟᱠ ᱥᱟᱡᱟᱣᱠᱚ",
    sd: "cxa_preferences: توهان جي ٿيم، حرڪت، متن جي ماپ ۽ ڪنٽراسٽ جون سيٽنگون",
    ta: "cxa_preferences: தோற்றம், அசைவு, எழுத்தளவு, மாறுபாடு ஆகியவற்றுக்கான உங்கள் அமைப்புகள்",
    te: "cxa_preferences: మీ రూపం, కదలిక, అక్షర పరిమాణం, కాంట్రాస్ట్ సెట్టింగ్‌లు",
    ur: "cxa_preferences: آپ کی تھیم، حرکت، متن کے سائز اور کنٹراسٹ کی ترتیبات"
  },
  "cxa.announcement.dismissed: that you closed the announcement bar": {
    as: "cxa.announcement.dismissed: আপুনি ঘোষণাৰ বাৰটো বন্ধ কৰিছে বুলি",
    brx: "cxa.announcement.dismissed: नोंथांआ मिथिसारहोनायनि बारखौ बन्द खालामदों",
    doi: "cxa.announcement.dismissed: एह् जे तुसें ऐलान बार बंद कीता",
    gu: "cxa.announcement.dismissed: તમે ઘોષણા બાર બંધ કરેલ છે તે",
    kn: "cxa.announcement.dismissed: ನೀವು ಸೂಚನಾ ಪಟ್ಟಿಯನ್ನು ಮುಚ್ಚಿದ್ದೀರಿ ಎಂಬುದು",
    kok: "cxa.announcement.dismissed: तुमी घोशणेची पट्टी बंद केल्ल्याची नोंद",
    ks: "cxa.announcement.dismissed: زِ تۄہہ چھُو اعلان بار بنٛد کوٚرمُت",
    mai: "cxa.announcement.dismissed: जे अहाँ घोषणा बार बन्न कऽ देलहुँ",
    ml: "cxa.announcement.dismissed: നിങ്ങൾ അറിയിപ്പ് ബാർ അടച്ചു എന്നത്",
    mni: "cxa.announcement.dismissed: ꯑꯗꯣꯝꯅ ꯂꯥꯎꯊꯣꯛꯄꯒꯤ ꯕꯥꯔ ꯑꯗꯨ ꯊꯤꯡꯖꯤꯟꯈꯤꯕ",
    mr: "cxa.announcement.dismissed: आपण घोषणा पट्टी बंद केल्याची नोंद",
    ne: "cxa.announcement.dismissed: तपाईंले घोषणा पट्टी बन्द गर्नुभएको कुरा",
    or: "cxa.announcement.dismissed: ଆପଣ ଘୋଷଣା ବାର ବନ୍ଦ କରିଛନ୍ତି ବୋଲି",
    pa: "cxa.announcement.dismissed: ਇਹ ਕਿ ਤੁਸੀਂ ਐਲਾਨ ਬਾਰ ਬੰਦ ਕਰ ਦਿੱਤੀ ਸੀ",
    sa: "cxa.announcement.dismissed: भवता उद्घोषणा-पट्टिका पिहिता इति",
    sat: "cxa.announcement.dismissed: ᱟᱢ ᱡᱟᱹᱦᱤᱨ ᱠᱷᱚᱵᱚᱨ ᱯᱟᱱᱛᱮ ᱵᱚᱸᱫᱚ ᱞᱮᱫᱟᱢ, ᱚᱱᱟ ᱠᱟᱛᱷᱟ",
    sd: "cxa.announcement.dismissed: اهو ته توهان اعلان واري پٽي بند ڪئي",
    ta: "cxa.announcement.dismissed: நீங்கள் அறிவிப்புப் பட்டையை மூடிவிட்டீர்கள் என்பது",
    te: "cxa.announcement.dismissed: మీరు ప్రకటన పట్టీని మూసివేశారని",
    ur: "cxa.announcement.dismissed: یہ کہ آپ نے اعلان کی پٹی بند کر دی"
  },
  "cxa:video-position: where you stopped in each video": {
    as: "cxa:video-position: প্ৰতিটো ভিডিঅ’ত আপুনি ক’ত ৰখাইছিল",
    brx: "cxa:video-position: मोनफ्रोम भिडियोआव नोंथांआ जेराव बन्द खालामदों",
    doi: "cxa:video-position: हर वीडियो च तुसें कुत्थै रोकेआ",
    gu: "cxa:video-position: દરેક વીડિયોમાં તમે ક્યાં અટક્યા હતા",
    kn: "cxa:video-position: ಪ್ರತಿ ವಿಡಿಯೋದಲ್ಲಿ ನೀವು ಎಲ್ಲಿ ನಿಲ್ಲಿಸಿದ್ದೀರಿ ಎಂಬುದು",
    kok: "cxa:video-position: दरेक व्हिडिओंत तुमी खंय थांबल्यात",
    ks: "cxa:video-position: ہر ویڈیوس منٛز سۄ جاے ییٚتہِ تۄہہ چھُو یہِ بنٛد کوٚرمُت",
    mai: "cxa:video-position: प्रत्येक वीडियोमे अहाँ कतय रुकलहुँ",
    ml: "cxa:video-position: ഓരോ വീഡിയോയിലും നിങ്ങൾ എവിടെ നിർത്തി എന്നത്",
    mni: "cxa:video-position: ꯚꯤꯗꯤꯑꯣ ꯈꯨꯗꯤꯡꯃꯛꯇ ꯑꯗꯣꯝꯅ ꯂꯦꯞꯈꯤꯕ ꯃꯐꯝ",
    mr: "cxa:video-position: प्रत्येक व्हिडिओमध्ये आपण कुठे थांबलात",
    ne: "cxa:video-position: हरेक भिडियोमा तपाईं कहाँ रोकिनुभयो",
    or: "cxa:video-position: ପ୍ରତ୍ୟେକ ଭିଡିଓରେ ଆପଣ କେଉଁଠି ବନ୍ଦ କରିଥିଲେ",
    pa: "cxa:video-position: ਹਰ ਵੀਡੀਓ ਵਿੱਚ ਤੁਸੀਂ ਕਿੱਥੇ ਰੁਕੇ ਸੀ",
    sa: "cxa:video-position: प्रत्येकस्मिन् चलच्चित्रे भवता कुत्र स्थगितम् इति",
    sat: "cxa:video-position: ᱡᱚᱛᱚ ᱵᱷᱤᱰᱤᱭᱳ ᱨᱮ ᱟᱢ ᱚᱠᱟ ᱴᱷᱟᱶ ᱨᱮ ᱵᱚᱸᱫᱚ ᱞᱮᱫᱟᱢ",
    sd: "cxa:video-position: هر وڊيو ۾ توهان ڪٿي رڪيا",
    ta: "cxa:video-position: ஒவ்வொரு காணொளியிலும் நீங்கள் எங்கே நிறுத்தினீர்கள் என்பது",
    te: "cxa:video-position: ప్రతి వీడియోలో మీరు ఎక్కడ ఆపారో",
    ur: "cxa:video-position: ہر ویڈیو میں آپ کہاں رکے"
  },
  "cxa:viewed: that an article was counted on this visit, until you close the tab": {
    as: "cxa:viewed: এইবাৰ ৱেবছাইটলৈ অহাৰ সময়ত এটা প্ৰবন্ধ গণনা কৰা হৈছে বুলি, আপুনি টেবটো বন্ধ নকৰালৈকে",
    brx: "cxa:viewed: बे खेब फैनायाव मोनसे आर्टिकेल सानजाबाय, नोंथांआ टेबखौ बन्द खालामनायसिम",
    doi: "cxa:viewed: एह् जे साइट पर इस बारी औने दरान कोई लेख गिनेआ गेआ, जदूं तगर तुस टैब बंद नेईं करदे",
    gu: "cxa:viewed: આ મુલાકાત દરમિયાન કોઈ લેખની ગણતરી થઈ ગઈ છે તે, તમે ટેબ બંધ કરો ત્યાં સુધી",
    kn: "cxa:viewed: ಈ ಭೇಟಿಯಲ್ಲಿ ಒಂದು ಲೇಖನವನ್ನು ಎಣಿಸಲಾಗಿದೆ ಎಂಬುದು, ನೀವು ಟ್ಯಾಬ್ ಮುಚ್ಚುವವರೆಗೆ",
    kok: "cxa:viewed: ह्या भेटींत एखादो लेख मेजलो हाची नोंद, तुमी टॅब बंद करिना मेरेन",
    ks: "cxa:viewed: زِ یتھ لٹہِ آو اکھ مضمون گنٛزرنہٕ، ٹیب بنٛد کرنہٕ تام",
    mai: "cxa:viewed: जे एहि भ्रमणमे कोनो लेख गनल जा चुकल अछि, जा धरि अहाँ टैब बन्न नहि करैत छी",
    ml: "cxa:viewed: ഈ സന്ദർശനത്തിൽ ഒരു ലേഖനം എണ്ണിക്കഴിഞ്ഞു എന്നത്, നിങ്ങൾ ടാബ് അടയ്ക്കുന്നതുവരെ",
    mni: "cxa:viewed: ꯍꯧꯖꯤꯛ ꯂꯥꯛꯄ ꯑꯁꯤꯗ ꯑꯥꯔꯇꯤꯀꯜ ꯑꯃꯥ ꯃꯁꯤꯡ ꯊꯤꯈꯤꯕ, ꯑꯗꯣꯝꯅ ꯇꯦꯕ ꯑꯗꯨ ꯊꯤꯡꯖꯤꯟꯗ꯭ꯔꯤꯐꯥꯎꯕ",
    mr: "cxa:viewed: या भेटीत एखादा लेख मोजला गेल्याची नोंद, आपण टॅब बंद करेपर्यंत",
    ne: "cxa:viewed: यस भ्रमणमा कुनै लेख गनिइसकेको छ भन्ने कुरा, तपाईंले ट्याब बन्द नगरेसम्म",
    or: "cxa:viewed: ଏହି ପରିଦର୍ଶନରେ ଏକ ପ୍ରବନ୍ଧ ଗଣନା କରାଯାଇଛି ବୋଲି, ଆପଣ ଟ୍ୟାବଟି ବନ୍ଦ ନ କରିବା ପର୍ଯ୍ୟନ୍ତ",
    pa: "cxa:viewed: ਇਹ ਕਿ ਇਸ ਫੇਰੀ ਦੌਰਾਨ ਕੋਈ ਲੇਖ ਗਿਣਿਆ ਗਿਆ, ਜਦੋਂ ਤੱਕ ਤੁਸੀਂ ਟੈਬ ਬੰਦ ਨਹੀਂ ਕਰਦੇ",
    sa: "cxa:viewed: अस्मिन् आगमने कश्चित् लेखः गणितः इति, यावत् भवान् पटलं न पिदधाति तावत्",
    sat: "cxa:viewed: ᱱᱚᱣᱟ ᱫᱷᱟᱣ ᱦᱤᱡᱩᱜ ᱨᱮ ᱢᱤᱫ ᱚᱞ ᱞᱮᱠᱷᱟ ᱮᱱᱟ, ᱚᱱᱟ ᱠᱟᱛᱷᱟ, ᱟᱢ ᱴᱮᱵ ᱵᱚᱸᱫᱚ ᱦᱟᱹᱵᱤᱡ",
    sd: "cxa:viewed: اهو ته هن دوري ۾ ڪو مضمون ڳڻيو ويو آهي، جيستائين توهان ٽيب بند نه ڪريو",
    ta: "cxa:viewed: இந்த வருகையில் ஒரு கட்டுரை எண்ணப்பட்டது என்பது, நீங்கள் தாவலை மூடும் வரை",
    te: "cxa:viewed: ఈ సందర్శనలో ఒక వ్యాసం లెక్కించబడిందని, మీరు ట్యాబ్‌ను మూసివేసే వరకు",
    ur: "cxa:viewed: یہ کہ اس دورے میں کوئی مضمون گنا جا چکا ہے، جب تک آپ ٹیب بند نہ کریں"
  },
  "Editors who sign in get cxa_access, cxa_refresh and cxa_session_hint, which keep them signed in; cxa_oauth, for ten minutes while signing in with another account; and two ten-minute cookies while setting up two-step sign-in. The studio also remembers its layout in the browser.": {
    as: "ছাইন ইন কৰা সম্পাদকসকলে cxa_access, cxa_refresh আৰু cxa_session_hint পায়, যিবোৰে তেওঁলোকক ছাইন ইন কৰি ৰাখে; আন একাউণ্টেৰে ছাইন ইন কৰোঁতে দহ মিনিটৰ বাবে cxa_oauth; আৰু দুটা পদক্ষেপৰ ছাইন ইন ছেট আপ কৰোঁতে দহ মিনিটৰ দুটা কুকি। ষ্টুডিঅ’টোৱে ব্ৰাউজাৰত নিজৰ বিন্যাসো মনত ৰাখে।",
    brx: "साइन इन खालामग्रा सुजुगिरिफोरा cxa_access, cxa_refresh आरो cxa_session_hint मोनो, बेफोरा बिसोरखौ साइन इन खालामनानै थाहोयो; गुबुन एकाउन्टजों साइन इन खालामनाय समाव 10 मिनिटनि थाखाय cxa_oauth; आरो मोननै आगाननि साइन इन जागायनाय समाव 10 मिनिटनि कुकि मोननै। स्टुडिअआबो ब्राउजारआव गावनि लेआउटखौ गोसोआव लाखियो।",
    doi: "साइन इन करने आह्ले संपादकें गी cxa_access, cxa_refresh ते cxa_session_hint मिलदियां न, जेह्ड़ियां उनेंगी साइन इन रखदियां न; कुसै होर खाते कन्नै साइन इन करदे बेल्लै दस मिंटें लेई cxa_oauth; ते दो चरणें आह्ला साइन इन चालू करदे बेल्लै दस-दस मिंटें आह्लियां दो कुकियां। स्टूडियो अपना लेआउट बी ब्राउजर च याद रखदा ऐ।",
    gu: "સાઇન ઇન કરતા સંપાદકોને cxa_access, cxa_refresh અને cxa_session_hint મળે છે, જે તેમને સાઇન ઇન રાખે છે; બીજા ખાતા વડે સાઇન ઇન કરતી વખતે દસ મિનિટ માટે cxa_oauth; અને બે-પગલાંનું સાઇન ઇન ગોઠવતી વખતે દસ મિનિટની બે કૂકી. સ્ટુડિયો તેનું લેઆઉટ પણ બ્રાઉઝરમાં યાદ રાખે છે.",
    kn: "ಸೈನ್ ಇನ್ ಮಾಡುವ ಸಂಪಾದಕರಿಗೆ ಇವು ದೊರೆಯುತ್ತವೆ: ಅವರನ್ನು ಸೈನ್ ಇನ್ ಆಗಿಯೇ ಇರಿಸುವ cxa_access, cxa_refresh ಮತ್ತು cxa_session_hint; ಬೇರೊಂದು ಖಾತೆಯ ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡುವಾಗ ಹತ್ತು ನಿಮಿಷಗಳಿಗಾಗಿ cxa_oauth; ಮತ್ತು ಎರಡು ಹಂತದ ಸೈನ್ ಇನ್ ಅನ್ನು ಹೊಂದಿಸುವಾಗ ತಲಾ ಹತ್ತು ನಿಮಿಷಗಳ ಎರಡು ಕುಕೀಗಳು. ಸ್ಟುಡಿಯೋ ತನ್ನ ಪುಟ ರಚನೆಯನ್ನೂ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ನೆನಪಿಟ್ಟುಕೊಳ್ಳುತ್ತದೆ.",
    kok: "साइन इन करपी संपादकांक cxa_access, cxa_refresh आनी cxa_session_hint मेळटात, ज्यो तांकां साइन इन केल्ल्या स्थितींत दवरतात; दुसऱ्या खात्यान साइन इन करतना धा मिनटां खातीर cxa_oauth; आनी दोन टप्प्यांचें साइन इन सेट करतना धा-धा मिनटांच्यो दोन कुकी. स्टुडिओ ब्राउझरांत आपली मांडणीय उगडासांत दवरता.",
    ks: "سائن اِن کرن وٲلؠن ایڈیٹرن چھِ cxa_access، cxa_refresh تہٕ cxa_session_hint میلان، یِم تِمن سائن اِن تھاوان چھِ؛ cxa_oauth، کُنہِ بییہِ اکاؤنٹس سٟتؠ سائن اِن کرنہٕ وِزِ دٔہن منٹن خٲطرٕ؛ تہٕ زٕ مرحلہٕ وول سائن اِن سیٹ اَپ کرنہٕ وِزِ دٔہن منٹن ہٕنٛدؠ زٕ کوکی۔ سٹوڈیو چھُ براؤزرس منٛز پنُن لےآوٹ تہِ یاد تھاوان۔",
    mai: "साइन इन करएवला संपादककेँ cxa_access, cxa_refresh आ cxa_session_hint भेटैत अछि, जे हुनका साइन इन रखैत अछि; दोसर खातासँ साइन इन करबाक समय दस मिनटक लेल cxa_oauth; आ दू-चरणीय साइन इन सेट करबाक समय दस-दस मिनटक दू टा कुकी। स्टूडियो अपन लेआउट सेहो ब्राउजरमे मोन रखैत अछि।",
    ml: "സൈൻ ഇൻ ചെയ്യുന്ന എഡിറ്റർമാർക്ക് ഇവ ലഭിക്കും: അവരെ സൈൻ ഇൻ ചെയ്ത നിലയിൽ നിലനിർത്തുന്ന cxa_access, cxa_refresh, cxa_session_hint; മറ്റൊരു അക്കൗണ്ട് ഉപയോഗിച്ച് സൈൻ ഇൻ ചെയ്യുമ്പോൾ പത്തു മിനിറ്റത്തേക്ക് cxa_oauth; രണ്ടു ഘട്ട സൈൻ ഇൻ സജ്ജമാക്കുമ്പോൾ പത്തു മിനിറ്റ് നിലനിൽക്കുന്ന രണ്ടു കുക്കികൾ. സ്റ്റുഡിയോ അതിന്റെ ഘടനയും ബ്രൗസറിൽ ഓർമിച്ചുവയ്ക്കുന്നു.",
    mni: "ꯁꯥꯏꯟ ꯏꯟ ꯇꯧꯕ ꯑꯦꯗꯤꯇꯔꯁꯤꯡꯅ cxa_access, cxa_refresh ꯑꯃꯁꯨꯡ cxa_session_hint ꯐꯪꯏ, ꯃꯈꯣꯏꯅ ꯑꯦꯗꯤꯇꯔꯁꯤꯡꯕꯨ ꯁꯥꯏꯟ ꯏꯟ ꯇꯧꯔꯕ ꯃꯑꯣꯡꯗ ꯊꯝꯃꯤ; ꯑꯇꯣꯞꯄ ꯑꯦꯀꯥꯎꯟꯠ ꯑꯃꯥ ꯁꯤꯖꯤꯟꯅꯗꯨꯅ ꯁꯥꯏꯟ ꯏꯟ ꯇꯧꯔꯤꯉꯩꯗ ꯃꯤꯅꯤꯠ ꯇꯔꯥꯒꯤꯗꯃꯛ cxa_oauth ꯐꯪꯏ; ꯑꯃꯁꯨꯡ ꯈꯣꯡꯊꯥꯡ ꯑꯅꯤꯒꯤ ꯁꯥꯏꯟ ꯏꯟ ꯁꯦꯝꯂꯤꯉꯩꯗ ꯃꯤꯅꯤꯠ ꯇꯔꯥꯒꯤ ꯀꯨꯀꯤ ꯑꯅꯤ ꯐꯪꯏ꯫ ꯁ꯭ꯇꯨꯗꯤꯑꯣ ꯑꯁꯤꯅ ꯃꯁꯤꯒꯤ ꯂꯦꯑꯥꯎꯠꯁꯨ ꯕ꯭ꯔꯥꯎꯖꯔꯗ ꯅꯤꯡꯁꯤꯡꯏ꯫",
    mr: "साइन इन करणाऱ्या संपादकांना cxa_access, cxa_refresh आणि cxa_session_hint मिळतात, ज्या त्यांना साइन इन केलेल्या स्थितीत ठेवतात; दुसऱ्या खात्याने साइन इन करताना दहा मिनिटांसाठी cxa_oauth; आणि दोन-टप्पी साइन इन सेट करताना दहा-दहा मिनिटांच्या दोन कुकी. स्टुडिओ स्वतःची मांडणीही ब्राउझरमध्ये लक्षात ठेवतो.",
    ne: "साइन इन गर्ने सम्पादकहरूले cxa_access, cxa_refresh र cxa_session_hint पाउँछन्, जसका कारण उनीहरू साइन इन भइरहन्छन्; अर्को खाताबाट साइन इन गर्दा दस मिनेटका लागि cxa_oauth; र दुई-चरणको साइन इन मिलाउँदा दस-दस मिनेटका दुई कुकी। स्टुडियोले आफ्नो लेआउट पनि ब्राउजरमा सम्झन्छ।",
    or: "ସାଇନ୍ ଇନ୍ କରୁଥିବା ସମ୍ପାଦକମାନେ cxa_access, cxa_refresh ଏବଂ cxa_session_hint ପାଆନ୍ତି, ଯାହା ସେମାନଙ୍କୁ ସାଇନ୍ ଇନ୍ ଅବସ୍ଥାରେ ରଖେ; ଅନ୍ୟ ଏକ ଆକାଉଣ୍ଟ ମାଧ୍ୟମରେ ସାଇନ୍ ଇନ୍ କରିବା ସମୟରେ ଦଶ ମିନିଟ ପାଇଁ cxa_oauth; ଏବଂ ଦୁଇ-ପଦକ୍ଷେପ ସାଇନ୍ ଇନ୍ ସେଟ୍ ଅପ୍ କରିବା ସମୟରେ ଦଶ ମିନିଟର ଦୁଇଟି କୁକି। ଷ୍ଟୁଡିଓ ମଧ୍ୟ ବ୍ରାଉଜରରେ ନିଜର ଲେଆଉଟ୍ ମନେ ରଖେ।",
    pa: "ਸਾਈਨ ਇਨ ਕਰਨ ਵਾਲੇ ਸੰਪਾਦਕਾਂ ਨੂੰ cxa_access, cxa_refresh ਅਤੇ cxa_session_hint ਮਿਲਦੀਆਂ ਹਨ, ਜੋ ਉਨ੍ਹਾਂ ਨੂੰ ਸਾਈਨ ਇਨ ਰੱਖਦੀਆਂ ਹਨ; ਕਿਸੇ ਹੋਰ ਖਾਤੇ ਨਾਲ ਸਾਈਨ ਇਨ ਕਰਦੇ ਸਮੇਂ ਦਸ ਮਿੰਟ ਲਈ cxa_oauth; ਅਤੇ ਦੋ-ਪੜਾਵੀ ਸਾਈਨ ਇਨ ਸੈੱਟ ਕਰਦੇ ਸਮੇਂ ਦਸ ਮਿੰਟ ਦੀਆਂ ਦੋ ਕੂਕੀਆਂ। ਸਟੂਡੀਓ ਆਪਣਾ ਲੇਆਉਟ ਵੀ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਯਾਦ ਰੱਖਦਾ ਹੈ।",
    sa: "प्रविशन्तः सम्पादकाः cxa_access, cxa_refresh, cxa_session_hint च इत्येताः प्राप्नुवन्ति, याः तान् प्रविष्टान् रक्षन्ति; अन्यया लेखया प्रवेशसमये दश निमेषान् यावत् cxa_oauth; द्विचरण-प्रवेशस्य सज्जीकरण-समये च दशनिमेषावधिके द्वे कुक्यौ। सम्पादन-कक्षः स्वकीयां विन्यासरचनाम् अपि ब्राउजरे स्मरति।",
    sat: "ᱵᱚᱞᱚᱜ ᱠᱟᱱ ᱥᱟᱯᱲᱟᱣᱤᱡᱠᱚ ᱞᱟᱹᱜᱤᱫ cxa_access, cxa_refresh ᱟᱨ cxa_session_hint ᱫᱚᱦᱚᱜᱼᱟ, ᱡᱟᱦᱟᱸ ᱛᱮ ᱩᱱᱠᱩᱣᱟᱜ ᱵᱚᱞᱚᱜ ᱪᱟᱹᱞᱩ ᱛᱟᱦᱮᱸᱱᱟ; ᱮᱴᱟᱜ ᱮᱠᱟᱶᱴ ᱛᱮ ᱵᱚᱞᱚᱜ ᱚᱠᱛᱮ ᱜᱮᱞ ᱴᱤᱯᱤᱡ ᱞᱟᱹᱜᱤᱫ cxa_oauth; ᱟᱨ ᱵᱟᱨ ᱫᱷᱟᱯ ᱵᱚᱞᱚᱜ ᱥᱟᱡᱟᱣ ᱚᱠᱛᱮ ᱜᱮᱞ ᱴᱤᱯᱤᱡ ᱞᱟᱹᱜᱤᱫ ᱵᱟᱨᱭᱟ ᱠᱩᱠᱤ᱾ ᱥᱴᱩᱰᱤᱭᱳ ᱫᱚ ᱟᱡᱟᱜ ᱥᱟᱦᱴᱟ ᱨᱮᱭᱟᱜ ᱥᱟᱡᱟᱣ ᱦᱚᱸ ᱵᱨᱟᱣᱡᱚᱨ ᱨᱮ ᱫᱚᱦᱚᱭᱟ᱾",
    sd: "سائن ان ڪندڙ ايڊيٽرن کي cxa_access، cxa_refresh ۽ cxa_session_hint ملن ٿيون، جيڪي کين سائن ان رکن ٿيون؛ cxa_oauth، ڪنهن ٻئي کاتي سان سائن ان ڪرڻ دوران ڏهن منٽن لاءِ؛ ۽ ٻن قدمن وارو سائن ان سيٽ اپ ڪرڻ دوران ڏهن منٽن واريون ٻه ڪوڪيز. اسٽوڊيو برائوزر ۾ پنهنجي ترتيب به ياد رکي ٿو.",
    ta: "உள்நுழையும் தொகுப்பாளர்களுக்கு, அவர்களை உள்நுழைந்த நிலையில் வைத்திருக்கும் cxa_access, cxa_refresh, cxa_session_hint ஆகியவையும், வேறொரு கணக்கைக் கொண்டு உள்நுழையும்போது பத்து நிமிடங்களுக்கு cxa_oauth என்பதும், இரு-படி உள்நுழைவை அமைக்கும்போது பத்து நிமிடம் நீடிக்கும் இரண்டு குக்கீகளும் கிடைக்கின்றன. ஸ்டுடியோ தனது பக்க அமைப்பையும் உலாவியில் நினைவில் வைத்திருக்கிறது.",
    te: "సైన్ ఇన్ చేసే సంపాదకులకు, వారిని సైన్ ఇన్ చేసిన స్థితిలో ఉంచే cxa_access, cxa_refresh, cxa_session_hint; వేరే ఖాతాతో సైన్ ఇన్ చేస్తున్నప్పుడు పది నిమిషాల పాటు cxa_oauth; రెండు దశల సైన్ ఇన్‌ను ఏర్పాటు చేస్తున్నప్పుడు పది నిమిషాల పాటు ఉండే రెండు కుకీలు లభిస్తాయి. స్టూడియో తన పేజీ అమరికను కూడా బ్రౌజర్‌లో గుర్తుంచుకుంటుంది.",
    ur: "سائن ان کرنے والے مدیران کو cxa_access، cxa_refresh اور cxa_session_hint ملتی ہیں، جو انہیں سائن ان رکھتی ہیں؛ cxa_oauth، کسی دوسرے اکاؤنٹ سے سائن ان کرتے وقت دس منٹ کے لیے؛ اور دو مرحلوں والا سائن ان ترتیب دیتے وقت دس منٹ والی دو کوکیز۔ اسٹوڈیو براؤزر میں اپنا لے آؤٹ بھی یاد رکھتا ہے۔"
  },
  "None of these is used for advertising or to follow you to other sites.": {
    as: "ইয়াৰে কোনোটোৱেই বিজ্ঞাপনৰ বাবে বা আন ৱেবছাইটলৈ আপোনাক অনুসৰণ কৰিবলৈ ব্যৱহাৰ কৰা নহয়।",
    brx: "बेफोरनि जेबोखौ फोसावदिंनायनि थाखाय एबा गुबुन वेबसाइटफोराव नोंथांजों लोगोसे थांनो बाहायजाया।",
    doi: "इंदे चा कुसै गी बी विज्ञापन लेई जां दूइयें साइटें पर तुसेंगी ट्रैक करने लेई नेईं बरतेआ जंदा।",
    gu: "આમાંથી કોઈનો ઉપયોગ જાહેરાત માટે કે અન્ય સાઇટો સુધી તમારો પીછો કરવા માટે થતો નથી.",
    kn: "ಇವುಗಳಲ್ಲಿ ಯಾವುದನ್ನೂ ಜಾಹೀರಾತಿಗಾಗಿ ಅಥವಾ ಇತರ ಜಾಲತಾಣಗಳಲ್ಲಿ ನಿಮ್ಮನ್ನು ಹಿಂಬಾಲಿಸಲು ಬಳಸಲಾಗುವುದಿಲ್ಲ.",
    kok: "हातूंतल्या खंयच्याच एकाचो वापर जायरातीं खातीर वा हेर संकेतथळांचेर तुमचे फाटल्यान वचपा खातीर जायना.",
    ks: "یِمن منٛزٕ چھُنہٕ کانٛہہ تہِ اشتہارن خٲطرٕ یا بییَن سایٹن پؠٹھ تۄہہ ٹریک کرنہٕ خٲطرٕ استعمال کرنہٕ یِوان۔",
    mai: "एहिमेसँ कोनोक उपयोग विज्ञापनक लेल वा आन साइट सभ पर अहाँक पाछाँ लगबाक लेल नहि होइत अछि।",
    ml: "ഇവയിൽ ഒന്നും പരസ്യത്തിനോ മറ്റു വെബ്സൈറ്റുകളിലേക്ക് നിങ്ങളെ പിന്തുടരാനോ ഉപയോഗിക്കുന്നില്ല.",
    mni: "ꯃꯁꯤꯁꯤꯡ ꯑꯁꯤꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ ꯑꯃꯠꯇ ꯑꯦꯗꯚꯔꯇꯥꯏꯖꯃꯦꯟꯠꯀꯤꯗꯃꯛ ꯅꯠꯇ꯭ꯔꯒ ꯑꯇꯣꯞꯄ ꯋꯦꯕꯁꯥꯏꯠꯁꯤꯡꯗ ꯑꯗꯣꯝꯒꯤ ꯃꯇꯨꯡ ꯏꯟꯅꯕ ꯁꯤꯖꯤꯟꯅꯗꯦ꯫",
    mr: "यांपैकी कशाचाही वापर जाहिरातींसाठी किंवा इतर संकेतस्थळांवर आपला पाठलाग करण्यासाठी केला जात नाही.",
    ne: "यीमध्ये कुनै पनि विज्ञापनका लागि वा अन्य वेबसाइटहरूमा तपाईंलाई पछ्याउन प्रयोग गरिँदैन।",
    or: "ଏଥିମଧ୍ୟରୁ କୌଣସିଟି ବି ବିଜ୍ଞାପନ ପାଇଁ ବା ଅନ୍ୟ ୱେବସାଇଟରେ ଆପଣଙ୍କୁ ଅନୁସରଣ କରିବା ପାଇଁ ବ୍ୟବହୃତ ହୁଏ ନାହିଁ।",
    pa: "ਇਨ੍ਹਾਂ ਵਿੱਚੋਂ ਕਿਸੇ ਦੀ ਵੀ ਵਰਤੋਂ ਇਸ਼ਤਿਹਾਰਬਾਜ਼ੀ ਲਈ ਜਾਂ ਹੋਰ ਸਾਈਟਾਂ ਤੱਕ ਤੁਹਾਡਾ ਪਿੱਛਾ ਕਰਨ ਲਈ ਨਹੀਂ ਕੀਤੀ ਜਾਂਦੀ।",
    sa: "एतेषु किमपि विज्ञापनाय अन्येषु जालस्थानेषु भवतः अनुसरणाय वा न प्रयुज्यते।",
    sat: "ᱱᱚᱣᱟᱠᱚ ᱠᱷᱚᱱ ᱡᱟᱦᱟᱸ ᱢᱤᱫ ᱦᱚᱸ ᱮᱰᱵᱷᱟᱨᱴᱟᱭᱤᱡᱽᱢᱮᱱᱴ ᱞᱟᱹᱜᱤᱫ, ᱥᱮ ᱮᱴᱟᱜ ᱣᱮᱵᱥᱟᱭᱤᱴᱠᱚ ᱨᱮ ᱟᱢᱟᱜ ᱯᱟᱧᱡᱟ ᱞᱟᱹᱜᱤᱫ ᱵᱟᱝ ᱵᱮᱵᱷᱟᱨᱚᱜᱼᱟ᱾",
    sd: "انهن مان ڪا به شيءِ اشتهار لاءِ يا ٻين سائيٽن تائين توهان جو پيڇو ڪرڻ لاءِ استعمال نٿي ٿئي.",
    ta: "இவற்றில் எதுவும் விளம்பரத்துக்காகவோ பிற தளங்களுக்கு உங்களைப் பின்தொடர்வதற்காகவோ பயன்படுத்தப்படுவதில்லை.",
    te: "వీటిలో ఏదీ వాణిజ్య ప్రకటనల కోసం గానీ, ఇతర వెబ్‌సైట్‌లలో మిమ్మల్ని అనుసరించడానికి గానీ ఉపయోగించబడదు.",
    ur: "ان میں سے کوئی بھی اشتہار کے لیے یا دوسری سائٹوں تک آپ کا پیچھا کرنے کے لیے استعمال نہیں ہوتی۔"
  },
  "Maps, videos and the listening orb": {
    as: "মানচিত্ৰ, ভিডিঅ’ আৰু শুনা গোলক",
    brx: "मानसावगारि, भिडियो आरो खोनासंग्रा अर्ब",
    doi: "नक्शे, वीडियो ते सुनने आह्ला गोला",
    gu: "નકશા, વીડિયો અને સાંભળતો ગોળો",
    kn: "ನಕ್ಷೆಗಳು, ವಿಡಿಯೋಗಳು ಮತ್ತು ಆಲಿಸುವ ಗೋಳ",
    kok: "नकाशे, व्हिडिओ आनी आयकपी गोळो",
    ks: "نقشہٕ، ویڈیو تہٕ بوزن وول گولہٕ",
    mai: "मानचित्र, वीडियो आ सुनएवला गोला",
    ml: "ഭൂപടങ്ങൾ, വീഡിയോകൾ, കേൾക്കുന്ന ഗോളം",
    mni: "ꯃꯦꯞꯁꯤꯡ, ꯚꯤꯗꯤꯑꯣꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯇꯥꯔꯤꯕ ꯑꯣꯔꯕ",
    mr: "नकाशे, व्हिडिओ आणि ऐकणारा गोल",
    ne: "नक्सा, भिडियो र सुन्ने गोला",
    or: "ମାନଚିତ୍ର, ଭିଡିଓ ଏବଂ ଶୁଣୁଥିବା ଗୋଲକ",
    pa: "ਨਕਸ਼ੇ, ਵੀਡੀਓ ਅਤੇ ਸੁਣਨ ਵਾਲਾ ਗੋਲਾ",
    sa: "मानचित्राणि, चलच्चित्राणि, श्रवण-गोलकं च",
    sat: "ᱱᱚᱠᱥᱟᱠᱚ, ᱵᱷᱤᱰᱤᱭᱳᱠᱚ ᱟᱨ ᱟᱸᱡᱚᱢᱤᱭᱟᱹ ᱜᱩᱞᱟᱹᱭ",
    sd: "نقشا، وڊيو ۽ ٻڌندڙ گولو",
    ta: "வரைபடங்கள், காணொளிகள், கேட்கும் கோளம்",
    te: "మ్యాప్‌లు, వీడియోలు మరియు వినే గోళం",
    ur: "نقشے، ویڈیوز اور سننے والا گولا"
  },
  "Videos and embedded forms load only when you press to show them. Then the service that hosts them — YouTube in its no-cookie mode, Vimeo asked not to track, Google Drive, Google Forms, Microsoft Forms or Typeform — receives your request under its own privacy terms.": {
    as: "ভিডিঅ’ আৰু সংযোজিত প্ৰপত্ৰ কেৱল তেতিয়াহে লোড হয়, যেতিয়া আপুনি সেইবোৰ দেখুৱাবলৈ টিপে। তেতিয়া সেইবোৰ হ’ষ্ট কৰা সেৱাটোৱে — কুকিবিহীন ম’ডত YouTube, ট্ৰেক নকৰিবলৈ কোৱা Vimeo, Google Drive, Google Forms, Microsoft Forms বা Typeform — নিজৰ গোপনীয়তাৰ চৰ্ত অনুসৰি আপোনাৰ অনুৰোধ লাভ কৰে।",
    brx: "भिडियो आरो बिलाइआव दाजाबनाय फर्मफोरा नोंथांआ बेफोरखौ दिन्थिनो क्लिक खालामब्लासो लोड जायो। अब्ला बेफोरखौ होस्ट खालामग्रा सारभिसआ — गावनि कुकि गैयि रोखोमआव YouTube, नोजोर दा लाखि होन्ना सोंनाय Vimeo, Google Drive, Google Forms, Microsoft Forms एबा Typeform — गावनि प्राइभेसि सर्तफोरनि सिङाव नोंथांनि सोंनायखौ मोनो।",
    doi: "वीडियो ते एम्बेड कीते गेदे फार्म सिर्फ तदूं लोड होंदे न जदूं तुस उनेंगी दस्सने लेई दबांदे ओ। उसलै उनेंगी होस्ट करने आह्ली सेवा — बिना कुकी आह्ले अपने मोड च YouTube, ट्रैक नेईं करने लेई आखेआ गेदा Vimeo, Google Drive, Google Forms, Microsoft Forms जां Typeform — अपनियें निजता शर्तें दे तैह्त तुंदी मंग हासल करदी ऐ।",
    gu: "વીડિયો અને એમ્બેડ કરેલાં ફોર્મ ફક્ત ત્યારે જ લોડ થાય છે જ્યારે તમે તેમને બતાવવા માટે દબાવો. ત્યારે તેમને હોસ્ટ કરતી સેવા — પોતાના કૂકી-રહિત મોડમાં YouTube, ટ્રેક ન કરવાની વિનંતી સાથે Vimeo, Google Drive, Google Forms, Microsoft Forms અથવા Typeform — પોતાની ગોપનીયતા શરતો હેઠળ તમારી વિનંતી મેળવે છે.",
    kn: "ವಿಡಿಯೋಗಳು ಮತ್ತು ಅಳವಡಿಸಿದ ನಮೂನೆಗಳು, ಅವುಗಳನ್ನು ತೋರಿಸಲು ನೀವು ಒತ್ತಿದಾಗ ಮಾತ್ರ ಲೋಡ್ ಆಗುತ್ತವೆ. ಆಗ ಅವುಗಳನ್ನು ಹೋಸ್ಟ್ ಮಾಡುವ ಸೇವೆ — ತನ್ನ ಕುಕೀ-ರಹಿತ ಮೋಡ್‌ನಲ್ಲಿರುವ YouTube, ಟ್ರ್ಯಾಕ್ ಮಾಡಬಾರದೆಂದು ಕೋರಲಾದ Vimeo, Google Drive, Google Forms, Microsoft Forms ಅಥವಾ Typeform — ತನ್ನದೇ ಗೌಪ್ಯತಾ ಷರತ್ತುಗಳ ಅಡಿಯಲ್ಲಿ ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ಸ್ವೀಕರಿಸುತ್ತದೆ.",
    kok: "व्हिडिओ आनी एम्बेड केल्ले फॉर्म तुमी ते दाखोवपाक दामल्यारच लोड जातात. मागीर ते होस्ट करपी सेवा — नो-कुकी मोडांतलें YouTube, ट्रॅक करचें न्हय अशी विनंती केल्लें Vimeo, Google Drive, Google Forms, Microsoft Forms वा Typeform — आपल्या स्वताच्या गुप्ततायेच्या अटीं प्रमाण तुमची विनंती मेळयता.",
    ks: "ویڈیو تہٕ ایمبیڈ کرنہٕ آمٕتؠ فارم چھِ صِرف تیٚلہِ لوڈ گژھان ییٚلہِ تُہؠ تِم ہاونہٕ خٲطرٕ دبٲوِو۔ تیٚلہِ چھےٚ سۄ خدمت یۄس تِم ہوسٹ چھےٚ کران — YouTube پنٕنِس کوکی ورٲے موڈس منٛز، Vimeo یتھ ٹریکنگ نہٕ کرنٕچ درخواست چھےٚ کرنہٕ آمٕژ، Google Drive، Google Forms، Microsoft Forms یا Typeform — تُہٕنٛز درخواست پنٕنین پرائیویسی شرطن تحت حٲصل کران۔",
    mai: "वीडियो आ एम्बेड कएल फार्म तखने लोड होइत अछि जखन अहाँ ओकरा देखएबाक लेल दबबैत छी। तखन ओकरा होस्ट करएवला सेवा — अपन कुकी-रहित मोडमे YouTube, ट्रैक नहि करबाक लेल कहल गेल Vimeo, Google Drive, Google Forms, Microsoft Forms वा Typeform — अपन गोपनीयता शर्तक अंतर्गत अहाँक अनुरोध प्राप्त करैत अछि।",
    ml: "കാണിക്കാനായി നിങ്ങൾ അമർത്തുമ്പോൾ മാത്രമേ വീഡിയോകളും ഉൾച്ചേർത്ത ഫോമുകളും ലോഡ് ആകൂ. അപ്പോൾ അവ ഹോസ്റ്റ് ചെയ്യുന്ന സേവനത്തിന് — കുക്കിരഹിത മോഡിലുള്ള YouTube, ട്രാക്ക് ചെയ്യരുതെന്ന് ആവശ്യപ്പെട്ടിട്ടുള്ള Vimeo, Google Drive, Google Forms, Microsoft Forms അല്ലെങ്കിൽ Typeform — അതിന്റെ സ്വന്തം സ്വകാര്യതാ വ്യവസ്ഥകൾ പ്രകാരം നിങ്ങളുടെ അഭ്യർഥന ലഭിക്കും.",
    mni: "ꯚꯤꯗꯤꯑꯣꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯍꯥꯄꯆꯤꯟꯂꯕ ꯐꯣꯔꯝꯁꯤꯡ ꯑꯁꯤ ꯑꯗꯣꯝꯅ ꯎꯠꯅꯕ ꯅꯝꯂꯕꯗꯤ ꯈꯛꯇ ꯂꯣꯗ ꯇꯧꯏ꯫ ꯃꯗꯨꯒꯤ ꯃꯇꯨꯡꯗ ꯃꯈꯣꯏꯕꯨ ꯍꯣꯁ꯭ꯠ ꯇꯧꯔꯤꯕ ꯁꯔꯚꯤꯁ ꯑꯗꯨꯅ — ꯀꯨꯀꯤ ꯌꯥꯎꯗꯕ ꯃꯣꯗꯇ ꯂꯩꯕ YouTube, ꯇ꯭ꯔꯦꯛ ꯇꯧꯗꯅꯕ ꯍꯥꯏꯖꯔꯕ Vimeo, Google Drive, Google Forms, Microsoft Forms ꯅꯠꯇ꯭ꯔꯒ Typeform — ꯃꯁꯥꯃꯛꯀꯤ ꯑꯔꯣꯟꯕꯒꯤ ꯁꯔꯠꯇꯁꯤꯡꯒꯤ ꯃꯇꯨꯡ ꯏꯟꯅ ꯑꯗꯣꯝꯒꯤ ꯍꯥꯏꯖꯕ ꯑꯗꯨ ꯐꯪꯏ꯫",
    mr: "व्हिडिओ आणि एम्बेड केलेले फॉर्म आपण ते दाखवण्यासाठी दाबल्यावरच लोड होतात. मग ते होस्ट करणारी सेवा — नो-कुकी मोडमधील YouTube, ट्रॅक न करण्याची विनंती केलेले Vimeo, Google Drive, Google Forms, Microsoft Forms किंवा Typeform — तिच्या स्वतःच्या गोपनीयता अटींनुसार आपली विनंती प्राप्त करते.",
    ne: "भिडियो र इम्बेड गरिएका फारमहरू तपाईंले तिनलाई देखाउन थिचेपछि मात्र लोड हुन्छन्। त्यसपछि तिनलाई होस्ट गर्ने सेवाले — आफ्नो कुकी-रहित मोडमा YouTube, ट्र्याक नगर्न अनुरोध गरिएको Vimeo, Google Drive, Google Forms, Microsoft Forms वा Typeform — आफ्नै गोपनीयता सर्तहरूअन्तर्गत तपाईंको अनुरोध प्राप्त गर्छ।",
    or: "ଭିଡିଓ ଏବଂ ସଂଯୋଜିତ ଫର୍ମ କେବଳ ସେତେବେଳେ ଲୋଡ୍ ହୁଏ, ଯେତେବେଳେ ଆପଣ ସେଗୁଡ଼ିକୁ ଦେଖାଇବା ପାଇଁ ଦବାନ୍ତି। ତା’ପରେ ସେଗୁଡ଼ିକୁ ହୋଷ୍ଟ କରୁଥିବା ସେବା — କୁକି-ବିହୀନ ମୋଡରେ YouTube, ଟ୍ରାକ ନ କରିବାକୁ କୁହାଯାଇଥିବା Vimeo, Google Drive, Google Forms, Microsoft Forms ବା Typeform — ନିଜର ଗୋପନୀୟତା ସର୍ତ୍ତାବଳୀ ଅନୁସାରେ ଆପଣଙ୍କ ଅନୁରୋଧ ଗ୍ରହଣ କରେ।",
    pa: "ਵੀਡੀਓ ਅਤੇ ਸ਼ਾਮਲ ਕੀਤੇ ਫ਼ਾਰਮ ਸਿਰਫ਼ ਉਦੋਂ ਲੋਡ ਹੁੰਦੇ ਹਨ ਜਦੋਂ ਤੁਸੀਂ ਉਨ੍ਹਾਂ ਨੂੰ ਦਿਖਾਉਣ ਲਈ ਦਬਾਉਂਦੇ ਹੋ। ਫਿਰ ਉਨ੍ਹਾਂ ਨੂੰ ਹੋਸਟ ਕਰਨ ਵਾਲੀ ਸੇਵਾ — ਆਪਣੇ ਬਿਨਾਂ-ਕੂਕੀ ਮੋਡ ਵਿੱਚ YouTube, ਟਰੈਕ ਨਾ ਕਰਨ ਲਈ ਕਿਹਾ ਗਿਆ Vimeo, Google Drive, Google Forms, Microsoft Forms ਜਾਂ Typeform — ਆਪਣੀਆਂ ਗੋਪਨੀਯਤਾ ਸ਼ਰਤਾਂ ਅਧੀਨ ਤੁਹਾਡੀ ਬੇਨਤੀ ਪ੍ਰਾਪਤ ਕਰਦੀ ਹੈ।",
    sa: "चलच्चित्राणि अन्तःस्थापितानि प्रपत्राणि च तदा एव आनीयन्ते, यदा भवान् तानि दर्शयितुं नुदति। ततः या सेवा तेषाम् आतिथ्यं करोति — स्वकीये कुकी-रहित-प्रकारे YouTube, अनुसरणं न कर्तुं याचितः Vimeo, Google Drive, Google Forms, Microsoft Forms, Typeform वा — सा स्वकीयानां गोपनीयता-नियमानाम् अधीनं भवदीयां याचनां प्राप्नोति।",
    sat: "ᱵᱷᱤᱰᱤᱭᱳᱠᱚ ᱟᱨ ᱥᱟᱦᱴᱟ ᱨᱮ ᱥᱮᱞᱮᱫ ᱟᱠᱟᱱ ᱯᱷᱚᱨᱢᱠᱚ ᱫᱚ ᱮᱠᱮᱱ ᱟᱢ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱚᱛᱟᱭ ᱠᱷᱟᱱ ᱜᱮ ᱞᱳᱰᱚᱜᱼᱟ᱾ ᱮᱱᱠᱷᱟᱱ ᱚᱱᱟᱠᱚ ᱫᱚᱦᱚ ᱟᱠᱟᱱ ᱥᱮᱵᱟ — ᱠᱩᱠᱤ ᱵᱮᱜᱚᱨ ᱥᱟᱡᱟᱣ ᱨᱮ YouTube, ᱴᱨᱮᱠᱤᱝ ᱵᱟᱝ ᱞᱟᱹᱜᱤᱫ ᱠᱩᱞᱤ ᱦᱩᱭ ᱟᱠᱟᱱ Vimeo, Google Drive, Google Forms, Microsoft Forms ᱥᱮ Typeform — ᱟᱡᱟᱜ ᱩᱠᱩ ᱮᱠᱛᱤᱭᱟᱨ ᱥᱚᱨᱛᱚ ᱞᱮᱠᱟᱛᱮ ᱟᱢᱟᱜ ᱠᱩᱞᱤ ᱧᱟᱢᱟᱭ᱾",
    sd: "وڊيو ۽ شامل ڪيل فارم رڳو تڏهن لوڊ ٿين ٿا جڏهن توهان انهن کي ڏيکارڻ لاءِ دٻايو. پوءِ انهن کي ميزباني ڏيندڙ خدمت — YouTube پنهنجي ڪوڪي کان سواءِ واري موڊ ۾، Vimeo جنهن کي ٽريڪ نه ڪرڻ لاءِ چيو ويو آهي، Google Drive، Google Forms، Microsoft Forms يا Typeform — پنهنجي نويڪلائيءَ جي شرطن تحت توهان جي درخواست وصول ڪري ٿي.",
    ta: "காணொளிகளும் உட்பொதிக்கப்பட்ட படிவங்களும், அவற்றைக் காட்டுவதற்காக நீங்கள் அழுத்தும்போது மட்டுமே ஏற்றப்படுகின்றன. அப்போது, அவற்றை ஹோஸ்ட் செய்யும் சேவை — குக்கீ இல்லாத பயன்முறையில் YouTube, பின்தொடர வேண்டாம் எனக் கேட்டுக்கொள்ளப்பட்ட Vimeo, Google Drive, Google Forms, Microsoft Forms அல்லது Typeform — தனது சொந்தத் தனியுரிமை விதிமுறைகளின் கீழ் உங்கள் கோரிக்கையைப் பெறுகிறது.",
    te: "వీడియోలు, పొందుపరిచిన ఫారాలు వాటిని చూపించమని మీరు నొక్కినప్పుడు మాత్రమే లోడ్ అవుతాయి. అప్పుడు వాటిని హోస్ట్ చేసే సేవ — నో-కుకీ మోడ్‌లో YouTube, ట్రాక్ చేయవద్దనే అభ్యర్థనతో Vimeo, Google Drive, Google Forms, Microsoft Forms లేదా Typeform — తన సొంత గోప్యతా నిబంధనల కింద మీ అభ్యర్థనను అందుకుంటుంది.",
    ur: "ویڈیوز اور شامل کیے گئے فارم صرف اس وقت لوڈ ہوتے ہیں جب آپ انہیں دکھانے کے لیے دبائیں۔ پھر ان کی میزبانی کرنے والی خدمت — YouTube اپنے بغیر کوکی والے موڈ میں، Vimeo جس سے ٹریک نہ کرنے کو کہا گیا ہے، Google Drive، Google Forms، Microsoft Forms یا Typeform — اپنی پرائیویسی کی شرائط کے تحت آپ کی درخواست وصول کرتی ہے۔"
  },
  "Maps fetch their images from MapTiler as soon as a map is shown, which sends MapTiler your internet address and the area on screen.": {
    as: "কোনো মানচিত্ৰ দেখুওৱাৰ লগে লগে মানচিত্ৰবোৰে MapTiler-ৰ পৰা নিজৰ ছবি আনে, যাৰ ফলত MapTiler-লৈ আপোনাৰ ইণ্টাৰনেট ঠিকনা আৰু স্ক্ৰীনত দেখুওৱা অঞ্চলটো পঠিওৱা হয়।",
    brx: "मोनसे मानसावगारि दिन्थिनाय लोगो लोगोनो मानसावगारिफोरा MapTiler निफ्राय बेफोरनि सावगारिफोर लाबोयो, आरो बेयो MapTiler नो नोंथांनि इन्टारनेट थं आरो स्क्रिनआव दिन्थिनाय ओनसोलखौ हरो।",
    doi: "जि’यां गै कोई नक्शा दस्सेआ जंदा ऐ, नक्शे अपने चित्र MapTiler थमां लोड करदे न, जिस कन्नै तुंदा इंटरनेट पता ते स्क्रीन पर दस्सेआ गेदा खेत्तर MapTiler गी भेजे जंदे न।",
    gu: "નકશો બતાવવામાં આવે કે તરત જ નકશા પોતાનાં ચિત્રો MapTiler પાસેથી મેળવે છે, જેનાથી MapTiler ને તમારું ઇન્ટરનેટ સરનામું અને સ્ક્રીન પરનો વિસ્તાર મોકલાય છે.",
    kn: "ನಕ್ಷೆಯನ್ನು ತೋರಿಸಿದ ತಕ್ಷಣ, ನಕ್ಷೆಗಳು ತಮ್ಮ ಚಿತ್ರಗಳನ್ನು MapTiler ಸಂಸ್ಥೆಯಿಂದ ತರಿಸಿಕೊಳ್ಳುತ್ತವೆ; ಇದರಿಂದ ನಿಮ್ಮ ಇಂಟರ್ನೆಟ್ ಪ್ರೋಟೋಕಾಲ್ ವಿಳಾಸ ಮತ್ತು ಪರದೆಯ ಮೇಲಿರುವ ಪ್ರದೇಶವನ್ನು MapTiler ಸಂಸ್ಥೆಗೆ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.",
    kok: "नकासो दाखयतकच नकाशे आपलीं चित्रां MapTiler कडल्यान मागयतात, जाका लागून MapTiler क तुमचो इंटरनेट पत्तो आनी स्क्रीनार दिसपी वाठार धाडटात.",
    ks: "ییٚلہِ کانٛہہ نقشہٕ ہاونہٕ یِیہِ، تیٚلہِ چھےٚ فوراً نقشن ہٕنٛزٕ تصویرہٕ MapTiler پؠٹھٕ اَننہٕ یِوان، تہٕ امہِ سٟتؠ چھِ MapTiler کُن تُہُنٛد انٹرنیٹ پتہٕ تہٕ سکرینہِ پؠٹھ نظر یِنہٕ وول علاقہٕ سوزنہٕ یِوان۔",
    mai: "मानचित्र देखाओल जाइते ओ अपन चित्र MapTiler सँ मँगबैत अछि, जाहिसँ MapTiler केँ अहाँक इंटरनेट पता आ स्क्रीन पर देखाइत क्षेत्र पठाओल जाइत अछि।",
    ml: "ഒരു ഭൂപടം കാണിച്ചാലുടൻ, ഭൂപടങ്ങൾ അവയുടെ ചിത്രങ്ങൾ MapTiler കമ്പനിയിൽനിന്ന് എടുക്കുന്നു; അതുവഴി നിങ്ങളുടെ ഇന്റർനെറ്റ് പ്രോട്ടോക്കോൾ വിലാസവും സ്ക്രീനിലുള്ള പ്രദേശവും MapTiler കമ്പനിക്ക് ലഭിക്കും.",
    mni: "ꯃꯦꯞ ꯑꯃꯥ ꯎꯠꯄ ꯃꯇꯝ ꯑꯗꯨꯃꯛꯇ ꯃꯦꯞꯁꯤꯡꯅ ꯃꯈꯣꯏꯒꯤ ꯃꯃꯤꯁꯤꯡ MapTiler-ꯗꯒꯤ ꯂꯧꯏ, ꯑꯃꯁꯨꯡ ꯃꯁꯤꯅ MapTiler-ꯗ ꯑꯗꯣꯝꯒꯤ ꯏꯟꯇꯔꯅꯦꯠ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯃꯁꯨꯡ ꯁ꯭ꯀ꯭ꯔꯤꯟꯗ ꯎꯠꯂꯤꯕ ꯃꯐꯝ ꯑꯗꯨ ꯊꯥꯏ꯫",
    mr: "नकाशा दाखवला जाताच नकाशे त्यांची चित्रे MapTiler कडून मागवतात, ज्यामुळे MapTiler ला आपला इंटरनेट पत्ता आणि स्क्रीनवर दिसणारा भाग पाठवला जातो.",
    ne: "कुनै नक्सा देखाइनेबित्तिकै नक्साहरूले आफ्ना चित्रहरू MapTiler बाट मगाउँछन्, जसले गर्दा MapTiler लाई तपाईंको इन्टरनेट ठेगाना र स्क्रिनमा देखिएको क्षेत्र पठाइन्छ।",
    or: "କୌଣସି ମାନଚିତ୍ର ଦେଖାଯିବା ମାତ୍ରେ ମାନଚିତ୍ରଗୁଡ଼ିକ MapTiler-ରୁ ସେମାନଙ୍କ ଚିତ୍ର ଆଣେ, ଯାହାଦ୍ୱାରା MapTiler ପାଖକୁ ଆପଣଙ୍କ ଇଣ୍ଟରନେଟ ଠିକଣା ଏବଂ ସ୍କ୍ରିନରେ ଥିବା ଅଞ୍ଚଳ ପଠାଯାଏ।",
    pa: "ਜਿਵੇਂ ਹੀ ਕੋਈ ਨਕਸ਼ਾ ਦਿਖਾਇਆ ਜਾਂਦਾ ਹੈ, ਨਕਸ਼ੇ ਆਪਣੀਆਂ ਤਸਵੀਰਾਂ MapTiler ਤੋਂ ਮੰਗਵਾਉਂਦੇ ਹਨ, ਜਿਸ ਨਾਲ MapTiler ਨੂੰ ਤੁਹਾਡਾ ਇੰਟਰਨੈੱਟ ਪਤਾ ਅਤੇ ਸਕਰੀਨ ’ਤੇ ਦਿਸਦਾ ਖੇਤਰ ਭੇਜਿਆ ਜਾਂਦਾ ਹੈ।",
    sa: "मानचित्रे दर्शितमात्रे एव मानचित्राणि स्वचित्राणि MapTiler इत्यस्मात् आनयन्ति, अनेन MapTiler इत्यस्मै भवदीयः अन्तर्जाल-सङ्केतः दर्शनपटले दृश्यमानं क्षेत्रं च प्रेष्येते।",
    sat: "ᱢᱤᱫ ᱱᱚᱠᱥᱟ ᱩᱫᱩᱜ ᱛᱟᱭᱚᱢ ᱥᱚᱡᱷᱮ ᱜᱮ ᱱᱚᱠᱥᱟ ᱫᱚ ᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱪᱤᱛᱟᱹᱨᱠᱚ MapTiler ᱠᱷᱚᱱ ᱟᱹᱜᱩᱭᱟ, ᱚᱱᱟᱛᱮ MapTiler ᱴᱷᱮᱱ ᱟᱢᱟᱜ ᱤᱱᱴᱟᱨᱱᱮᱴ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱟᱨ ᱥᱠᱨᱤᱱ ᱨᱮ ᱧᱮᱞᱚᱜ ᱠᱟᱱ ᱴᱚᱴᱷᱟ ᱠᱩᱞᱚᱜᱼᱟ᱾",
    sd: "جيئن ئي ڪو نقشو ڏيکاريو وڃي ٿو، نقشا پنهنجون تصويرون MapTiler کان حاصل ڪن ٿا، جنهن سان MapTiler کي توهان جو انٽرنيٽ پتو ۽ اسڪرين تي موجود علائقو موڪليو وڃي ٿو.",
    ta: "ஒரு வரைபடம் காட்டப்பட்டவுடனேயே, வரைபடங்கள் தங்கள் படங்களை MapTiler நிறுவனத்திடமிருந்து பெறுகின்றன; இதனால் உங்கள் இணைய நெறிமுறை முகவரியும் திரையில் உள்ள பகுதியும் MapTiler நிறுவனத்துக்கு அனுப்பப்படுகின்றன.",
    te: "ఒక మ్యాప్ కనిపించిన వెంటనే మ్యాప్‌లు తమ చిత్రాలను MapTiler సంస్థ నుండి తెచ్చుకుంటాయి; దీనివల్ల మీ ఐపీ చిరునామా, స్క్రీన్‌పై ఉన్న ప్రాంతం MapTiler సంస్థకు పంపబడతాయి.",
    ur: "جیسے ہی کوئی نقشہ دکھایا جاتا ہے، نقشے اپنی تصاویر MapTiler سے منگواتے ہیں، جس سے MapTiler کو آپ کا انٹرنیٹ پتہ اور اسکرین پر موجود علاقہ بھیج دیا جاتا ہے۔"
  },
  "The listening orb on the home page uses your microphone only after you press “Let it hear you” and allow it. The site sends nothing it hears anywhere; the words appear only on your screen. Some browsers, Chrome among them, turn speech into text on their maker's servers, so the sound may go to that company. Reading a page aloud also uses your browser's own voices.": {
    as: "মূল পৃষ্ঠাৰ শুনা গোলকটোৱে আপুনি ‘ইয়াক আপোনাৰ মাত শুনিবলৈ দিয়ক’ টিপাৰ আৰু অনুমতি দিয়াৰ পিছতহে আপোনাৰ মাইক্ৰ’ফোন ব্যৱহাৰ কৰে। ৱেবছাইটটোৱে যি শুনে, তাৰ একোৱেই ক’লৈকো নপঠিয়ায়; শব্দবোৰ কেৱল আপোনাৰ স্ক্ৰীনতহে দেখা যায়। Chrome-কে ধৰি কিছুমান ব্ৰাউজাৰে সিহঁতৰ নিৰ্মাতাৰ ছাৰ্ভাৰত কথনক পাঠলৈ ৰূপান্তৰ কৰে, সেয়েহে মাতটো সেই কোম্পানীলৈ যাব পাৰে। কোনো পৃষ্ঠা পঢ়ি শুনাওঁতেও আপোনাৰ ব্ৰাউজাৰৰ নিজা মাত ব্যৱহাৰ কৰা হয়।",
    brx: "गाहाय बिलाइनि खोनासंग्रा अर्बआ नोंथांआ ‘बेखौ नोंथांनि बाथ्रा खोनासंनो हो’खौ क्लिक खालामनाय आरो बेखौ होमोनथाइ होनायनि उनावसो नोंथांनि माइक्रफन बाहायो। वेबसाइटआ खोनासंनाय जेबोखौ जेरावबो हरा; बाथ्राफोरा नोंथांनि स्क्रिनआवसो नुजाथियो। Chrome लोगोसे माखासे ब्राउजारफोरा बाथ्राखौ बेफोरनि बानायग्रानि सारभारफोराव हांखोआव सोलायो, बेनिखायनो गारांआ बै कम्पानिसिम थांनो हायो। मोनसे बिलाइखौ गारांजों फरायनायाबो नोंथांनि ब्राउजारनि गावनि गारांफोरखौ बाहायो।",
    doi: "मुक्ख सफे पर सुनने आह्ला गोला तुंदे ‘इसगी तुंदी अवाज सुनने देओ’ बटन दबाने ते इसदी इजाजत देने दे बाद गै तुंदा माइक्रोफोन बरतदा ऐ। साइट जे किश सुनदी ऐ, उसी कुतै बी नेईं भेजदी; लफ्ज सिर्फ तुंदी स्क्रीन पर गै दस्से जंदे न। किश ब्राउजर, जिंदे च Chrome बी ऐ, बोल गी अपने बनाने आह्ले दे सर्वरें पर पाठ च बदलदे न, इस लेई अवाज उस कंपनी तगर जाई सकदी ऐ। सफे गी उच्ची अवाज च पढ़ने लेई बी तुंदे ब्राउजर दियां अपनियां अवाजां बरतियां जंदियां न।",
    gu: "મુખપૃષ્ઠ પરનો સાંભળતો ગોળો તમે “તેને તમારો અવાજ સાંભળવા દો” દબાવો અને પરવાનગી આપો તે પછી જ તમારા માઇક્રોફોનનો ઉપયોગ કરે છે. સાઇટ જે કંઈ સાંભળે છે તે ક્યાંય મોકલતી નથી; શબ્દો ફક્ત તમારી સ્ક્રીન પર જ દેખાય છે. કેટલાંક બ્રાઉઝર, જેમાં Chrome પણ છે, વાણીને તેમના નિર્માતાના સર્વર પર લખાણમાં ફેરવે છે, તેથી અવાજ તે કંપની સુધી જઈ શકે છે. પૃષ્ઠ મોટેથી વાંચવા માટે પણ તમારા બ્રાઉઝરના પોતાના અવાજોનો ઉપયોગ થાય છે.",
    kn: "ಮುಖಪುಟದಲ್ಲಿರುವ ಆಲಿಸುವ ಗೋಳವು, ನೀವು ‘ನಿಮ್ಮ ಧ್ವನಿಯನ್ನು ಕೇಳಲು ಬಿಡಿ’ ಬಟನ್ ಒತ್ತಿ ಅನುಮತಿ ನೀಡಿದ ನಂತರವೇ ನಿಮ್ಮ ಮೈಕ್ರೊಫೋನ್ ಅನ್ನು ಬಳಸುತ್ತದೆ. ಜಾಲತಾಣವು ತಾನು ಕೇಳಿದ ಯಾವುದನ್ನೂ ಎಲ್ಲಿಗೂ ಕಳುಹಿಸುವುದಿಲ್ಲ; ಪದಗಳು ನಿಮ್ಮ ಪರದೆಯ ಮೇಲೆ ಮಾತ್ರ ಕಾಣಿಸುತ್ತವೆ. Chrome ಬ್ರೌಸರ್ ಸೇರಿದಂತೆ ಕೆಲವು ಬ್ರೌಸರ್‌ಗಳು ಮಾತನ್ನು ತಮ್ಮ ತಯಾರಕ ಸಂಸ್ಥೆಯ ಸರ್ವರ್‌ಗಳಲ್ಲಿ ಪಠ್ಯವಾಗಿ ಪರಿವರ್ತಿಸುತ್ತವೆ; ಆದ್ದರಿಂದ ಧ್ವನಿ ಆ ಸಂಸ್ಥೆಗೆ ಹೋಗಬಹುದು. ಪುಟವನ್ನು ಗಟ್ಟಿಯಾಗಿ ಓದುವುದಕ್ಕೂ ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನ ಸ್ವಂತ ಧ್ವನಿಗಳನ್ನು ಬಳಸಲಾಗುತ್ತದೆ.",
    kok: "मुखेल पानावयलो आयकपी गोळो, तुमी ‘हाका तुमचो आवाज आयकूंक दियात’ दामल्या उपरांत आनी परवानगी दिल्या उपरांतच, तुमचो मायक्रोफोन वापरता. संकेतथळ जें कितें आयकता तें खंयच धाडना; उतरां फकत तुमच्या स्क्रीनार दिसतात. Chrome धरून कांय ब्राउझर उलोवप आपल्या निर्मात्याच्या सर्व्हरांचेर मजकुरांत बदलतात, देखून आवाज त्या कंपनये मेरेन वचूंक शकता. पान वाचून दाखयतनाय तुमच्या ब्राउझराचे स्वताचे आवाज वापरतात.",
    ks: "اہم صفس پؠٹھ موجود بوزن وول گولہٕ چھُ تُہُنٛد مائیکروفون صِرف تُہٕنٛدِ “امہِ دِیِو تُہٕنٛز آواز بوزنہٕ” دباونہٕ تہٕ اجازت دِنہٕ پتہٕ استعمال کران۔ سایٹ یُس کینٛہہ بوزان چھُ، تمہِ منٛزٕ چھُنہٕ سُہ کینٛہہ تہِ کُنہِ جایہِ سوزان؛ لفظ چھِ صِرف تُہٕنٛزِ سکرینہِ پؠٹھ نظر یِوان۔ کینٛہہ براؤزر، یِمن منٛز Chrome تہِ شٲمل چھُ، چھِ آواز تمہِ کمپنی ہٕنٛدین سرورن پؠٹھ متنس منٛز بدلاوان ییٚمہِ یہِ براؤزر بنوومُت چھُ، تیٚلہِ ہیٚکہِ آواز تتھ کمپنی تام وٲتِتھ۔ کانٛہہ صفہٕ پٔرِتھ بوزناونہٕ خٲطرٕ تہِ چھُ تُہُنٛد براؤزر پنٕنؠ آواز استعمال کران۔",
    mai: "मुख्य पृष्ठ परक सुनएवला गोला अहाँक माइक्रोफोनक उपयोग तखने करैत अछि जखन अहाँ ‘एकरा अपन आवाज सुनय दिअ’ दबा कऽ अनुमति दऽ दैत छी। साइट जे किछु सुनैत अछि से कतहु नहि पठबैत अछि; शब्द मात्र अहाँक स्क्रीन पर देखाइ दैत अछि। Chrome सहित किछु ब्राउजर बाजल बातकेँ अपन निर्माताक सर्वर पर पाठमे बदलैत अछि, तेँ आवाज ओहि कंपनी धरि जा सकैत अछि। पृष्ठ पढ़ि कऽ सुनएबामे सेहो अहाँक ब्राउजरक अपन स्वरक उपयोग होइत अछि।",
    ml: "ഹോം പേജിലെ കേൾക്കുന്ന ഗോളം, നിങ്ങൾ ‘നിങ്ങളുടെ ശബ്ദം കേൾക്കാൻ അനുവദിക്കുക’ എന്ന ബട്ടൺ അമർത്തി അനുമതി നൽകിയതിനു ശേഷം മാത്രമേ നിങ്ങളുടെ മൈക്രോഫോൺ ഉപയോഗിക്കൂ. കേൾക്കുന്ന ഒന്നും വെബ്സൈറ്റ് എവിടേക്കും അയയ്ക്കുന്നില്ല; വാക്കുകൾ നിങ്ങളുടെ സ്ക്രീനിൽ മാത്രമേ ദൃശ്യമാകൂ. Chrome ബ്രൗസർ ഉൾപ്പെടെയുള്ള ചില ബ്രൗസറുകൾ അവയുടെ നിർമാതാക്കളുടെ സെർവറുകളിലാണ് സംസാരം എഴുത്താക്കി മാറ്റുന്നത്; അതിനാൽ ശബ്ദം ആ കമ്പനിയിലേക്ക് പോയേക്കാം. ഒരു പേജ് ഉറക്കെ വായിക്കുന്നതിനും നിങ്ങളുടെ ബ്രൗസറിന്റെ സ്വന്തം ശബ്ദങ്ങളാണ് ഉപയോഗിക്കുന്നത്.",
    mni: "ꯃꯔꯨꯑꯣꯏꯕ ꯂꯃꯥꯏꯗ ꯂꯩꯕ ꯇꯥꯔꯤꯕ ꯑꯣꯔꯕ ꯑꯁꯤꯅ ꯑꯗꯣꯝꯅ ‘ꯃꯁꯤꯅ ꯑꯗꯣꯝꯒꯤ ꯈꯣꯟꯖꯦꯜ ꯇꯥꯍꯟꯕꯤꯌꯨ’ ꯅꯝꯂꯒ ꯃꯗꯨ ꯌꯥꯍꯟꯂꯕ ꯃꯇꯨꯡꯗ ꯈꯛꯇ ꯑꯗꯣꯝꯒꯤ ꯃꯥꯏꯀ꯭ꯔꯣꯐꯣꯟ ꯁꯤꯖꯤꯟꯅꯩ꯫ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯅ ꯃꯁꯤꯅ ꯇꯥꯕ ꯀꯔꯤꯁꯨ ꯀꯗꯥꯏꯗꯁꯨ ꯊꯥꯗꯦ; ꯋꯥꯍꯩꯁꯤꯡ ꯑꯗꯨ ꯑꯗꯣꯝꯒꯤ ꯁ꯭ꯀ꯭ꯔꯤꯟꯗ ꯈꯛꯇ ꯊꯣꯛꯏ꯫ Chrome-ꯁꯨ ꯌꯥꯎꯅ ꯕ꯭ꯔꯥꯎꯖꯔ ꯈꯔꯅ ꯋꯥ ꯉꯥꯡꯕ ꯑꯗꯨ ꯃꯈꯣꯏꯕꯨ ꯁꯦꯝꯕ ꯀꯝꯄꯦꯅꯤꯒꯤ ꯁꯔꯚꯔꯁꯤꯡꯗ ꯃꯌꯦꯛ ꯑꯣꯏꯅ ꯍꯣꯡꯗꯣꯛꯏ, ꯃꯔꯝ ꯑꯗꯨꯅ ꯈꯣꯟꯖꯦꯜ ꯑꯗꯨ ꯀꯝꯄꯦꯅꯤ ꯑꯗꯨꯗ ꯆꯠꯄ ꯌꯥꯏ꯫ ꯂꯃꯥꯏ ꯑꯃꯥ ꯈꯣꯟꯖꯦꯜ ꯊꯣꯛꯅ ꯄꯥꯕꯗꯁꯨ ꯑꯗꯣꯝꯒꯤ ꯕ꯭ꯔꯥꯎꯖꯔ ꯃꯁꯥꯃꯛꯀꯤ ꯈꯣꯟꯖꯦꯜꯁꯤꯡ ꯁꯤꯖꯤꯟꯅꯩ꯫",
    mr: "मुख्यपृष्ठावरील ऐकणारा गोल आपण ‘याला आपला आवाज ऐकू द्या’ दाबल्यानंतर आणि परवानगी दिल्यानंतरच आपला मायक्रोफोन वापरतो. संकेतस्थळ जे काही ऐकते ते कुठेही पाठवत नाही; शब्द फक्त आपल्या स्क्रीनवर दिसतात. Chrome सह काही ब्राउझर बोलणे त्यांच्या निर्मात्याच्या सर्व्हरवर मजकुरात रूपांतरित करतात, त्यामुळे आवाज त्या कंपनीकडे जाऊ शकतो. पान मोठ्याने वाचून दाखवतानाही आपल्या ब्राउझरचे स्वतःचे आवाज वापरले जातात.",
    ne: "मुख्य पृष्ठको सुन्ने गोलाले तपाईंले ‘यसलाई तपाईंको आवाज सुन्न दिनुहोस्’ थिचेर अनुमति दिएपछि मात्र तपाईंको माइक्रोफोन प्रयोग गर्छ। वेबसाइटले आफूले सुनेको कुनै कुरा कतै पठाउँदैन; शब्दहरू तपाईंको स्क्रिनमा मात्र देखिन्छन्। Chrome सहित केही ब्राउजरहरूले बोलीलाई आफ्नो निर्माताका सर्भरहरूमा पाठमा बदल्छन्, त्यसैले आवाज त्यस कम्पनीसम्म जान सक्छ। पृष्ठ पढेर सुनाउँदा पनि तपाईंको ब्राउजरका आफ्नै आवाजहरू प्रयोग हुन्छन्।",
    or: "ମୁଖ୍ୟ ପୃଷ୍ଠାର ଶୁଣୁଥିବା ଗୋଲକଟି କେବଳ ଆପଣ ‘ଏହାକୁ ଆପଣଙ୍କ ସ୍ୱର ଶୁଣିବାକୁ ଦିଅନ୍ତୁ’ ଦବାଇ ଅନୁମତି ଦେବା ପରେ ହିଁ ଆପଣଙ୍କ ମାଇକ୍ରୋଫୋନ ବ୍ୟବହାର କରେ। ୱେବସାଇଟଟି ଯାହା ଶୁଣେ, ତାହାର କିଛି ବି କେଉଁଠିକୁ ପଠାଏ ନାହିଁ; ଶବ୍ଦଗୁଡ଼ିକ କେବଳ ଆପଣଙ୍କ ସ୍କ୍ରିନରେ ଦେଖାଯାଏ। Chrome ସମେତ କିଛି ବ୍ରାଉଜର ସେମାନଙ୍କ ନିର୍ମାତାଙ୍କ ସର୍ଭରରେ କଥନକୁ ପାଠରେ ପରିଣତ କରନ୍ତି, ତେଣୁ ସ୍ୱର ସେହି କମ୍ପାନୀ ପାଖକୁ ଯାଇପାରେ। କୌଣସି ପୃଷ୍ଠା ପଢ଼ି ଶୁଣାଇବା ପାଇଁ ମଧ୍ୟ ଆପଣଙ୍କ ବ୍ରାଉଜରର ନିଜସ୍ୱ ସ୍ୱର ବ୍ୟବହୃତ ହୁଏ।",
    pa: "ਮੁੱਖ ਪੰਨੇ ’ਤੇ ਸੁਣਨ ਵਾਲਾ ਗੋਲਾ ਤੁਹਾਡੇ ਵੱਲੋਂ “ਇਸ ਨੂੰ ਆਪਣੀ ਆਵਾਜ਼ ਸੁਣਨ ਦਿਓ” ਦਬਾਉਣ ਅਤੇ ਇਸ ਦੀ ਇਜਾਜ਼ਤ ਦੇਣ ਤੋਂ ਬਾਅਦ ਹੀ ਤੁਹਾਡੇ ਮਾਈਕ੍ਰੋਫ਼ੋਨ ਦੀ ਵਰਤੋਂ ਕਰਦਾ ਹੈ। ਸਾਈਟ ਜੋ ਕੁਝ ਸੁਣਦੀ ਹੈ, ਉਹ ਕਿਤੇ ਨਹੀਂ ਭੇਜਦੀ; ਸ਼ਬਦ ਸਿਰਫ਼ ਤੁਹਾਡੀ ਸਕਰੀਨ ’ਤੇ ਦਿਖਾਈ ਦਿੰਦੇ ਹਨ। ਕੁਝ ਬ੍ਰਾਊਜ਼ਰ, ਜਿਨ੍ਹਾਂ ਵਿੱਚ Chrome ਵੀ ਸ਼ਾਮਲ ਹੈ, ਬੋਲੀ ਨੂੰ ਆਪਣੇ ਨਿਰਮਾਤਾ ਦੇ ਸਰਵਰਾਂ ’ਤੇ ਟੈਕਸਟ ਵਿੱਚ ਬਦਲਦੇ ਹਨ, ਇਸ ਲਈ ਆਵਾਜ਼ ਉਸ ਕੰਪਨੀ ਤੱਕ ਜਾ ਸਕਦੀ ਹੈ। ਕਿਸੇ ਪੰਨੇ ਨੂੰ ਉੱਚੀ ਆਵਾਜ਼ ਵਿੱਚ ਪੜ੍ਹਨ ਲਈ ਵੀ ਤੁਹਾਡੇ ਬ੍ਰਾਊਜ਼ਰ ਦੀਆਂ ਆਪਣੀਆਂ ਆਵਾਜ਼ਾਂ ਵਰਤੀਆਂ ਜਾਂਦੀਆਂ ਹਨ।",
    sa: "यदा भवान् ‘एतत् भवदीयं स्वरं शृणोतु’ इति बटनं नुदति अनुमतिं च ददाति, तदनन्तरम् एव मुख्यपृष्ठे स्थितं श्रवण-गोलकं भवदीयं ध्वनिग्राहकम् उपयुङ्क्ते। जालस्थानं यत् किमपि शृणोति, तत् कुत्रापि न प्रेषयति; शब्दाः केवलं भवदीये दर्शनपटले दृश्यन्ते। केचन ब्राउजराः, येषु Chrome अपि अन्तर्भवति, वाचं स्वनिर्मातुः सर्वरेषु पाठरूपेण परिवर्तयन्ति, अतः ध्वनिः तं समवायं प्राप्तुं शक्नोति। पृष्ठस्य उच्चैः पठनम् अपि भवदीयस्य ब्राउजरस्य स्वकीयान् स्वरान् उपयुङ्क्ते।",
    sat: "ᱢᱩᱬᱩᱛ ᱥᱟᱦᱴᱟ ᱨᱮᱭᱟᱜ ᱟᱸᱡᱚᱢᱤᱭᱟᱹ ᱜᱩᱞᱟᱹᱭ ᱫᱚ ᱮᱠᱮᱱ ᱟᱢ “ᱟᱢᱟᱜ ᱟᱲᱟᱝ ᱟᱸᱡᱚᱢ ᱮᱢ ᱢᱮ” ᱚᱛᱟᱭ ᱟᱨ ᱦᱩᱠᱩᱢ ᱮᱢ ᱛᱟᱭᱚᱢ ᱜᱮ ᱟᱢᱟᱜ ᱢᱟᱭᱠᱨᱚᱯᱷᱚᱱ ᱵᱮᱵᱷᱟᱨᱟ᱾ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱡᱟᱦᱟᱸ ᱟᱸᱡᱚᱢᱟ, ᱚᱱᱟ ᱠᱷᱚᱱ ᱪᱮᱫ ᱦᱚᱸ ᱡᱟᱦᱟᱸ ᱴᱷᱟᱶ ᱵᱟᱝ ᱠᱩᱞᱚᱜᱼᱟ; ᱠᱟᱛᱷᱟᱠᱚ ᱫᱚ ᱮᱠᱮᱱ ᱟᱢᱟᱜ ᱥᱠᱨᱤᱱ ᱨᱮ ᱜᱮ ᱩᱫᱩᱜᱼᱟ᱾ ᱛᱤᱱᱟᱹᱜ ᱵᱨᱟᱣᱡᱚᱨ, ᱚᱱᱟᱠᱚ ᱛᱟᱞᱟ ᱨᱮ Chrome ᱦᱚᱸ, ᱨᱚᱲ ᱫᱚ ᱚᱱᱟᱠᱚ ᱵᱮᱱᱟᱣ ᱟᱠᱟᱱ ᱠᱚᱢᱯᱟᱱᱤ ᱨᱮᱭᱟᱜ ᱥᱟᱨᱵᱷᱟᱨᱠᱚ ᱨᱮ ᱚᱞ ᱛᱮ ᱵᱚᱫᱚᱞᱟ, ᱚᱱᱟᱛᱮ ᱟᱲᱟᱝ ᱫᱚ ᱚᱱᱟ ᱠᱚᱢᱯᱟᱱᱤ ᱴᱷᱮᱱ ᱥᱮᱱ ᱫᱟᱲᱮᱭᱟᱜᱼᱟ᱾ ᱥᱟᱦᱴᱟ ᱥᱟᱰᱮ ᱛᱮ ᱯᱟᱲᱦᱟᱣ ᱞᱟᱹᱜᱤᱫ ᱦᱚᱸ ᱟᱢᱟᱜ ᱵᱨᱟᱣᱡᱚᱨ ᱨᱮᱭᱟᱜ ᱟᱡᱟᱜ ᱟᱲᱟᱝᱠᱚ ᱵᱮᱵᱷᱟᱨᱚᱜᱼᱟ᱾",
    sd: "مک صفحي تي ٻڌندڙ گولو توهان جو مائڪروفون توهان جي “ان کي توهان جو آواز ٻڌڻ ڏيو” دٻائڻ ۽ ان جي اجازت ڏيڻ کان پوءِ ئي استعمال ڪري ٿو. سائيٽ جيڪو ڪجھ ٻڌي ٿي، اهو ڪٿي به نٿي موڪلي؛ لفظ رڳو توهان جي اسڪرين تي ظاهر ٿين ٿا. ڪي برائوزر، جن ۾ Chrome به شامل آهي، ڳالهايل آواز کي پنهنجي ٺاهيندڙ جي سرورن تي متن ۾ بدلائين ٿا، ان ڪري آواز ان ڪمپنيءَ تائين وڃي سگھي ٿو. ڪنهن صفحي کي وڏي آواز ۾ پڙهڻ لاءِ به توهان جي برائوزر جا پنهنجا آواز استعمال ٿين ٿا.",
    ta: "முகப்புப் பக்கத்தில் உள்ள கேட்கும் கோளம், நீங்கள் ‘உங்கள் குரலை இது கேட்கட்டும்’ என்பதை அழுத்தி அனுமதி அளித்த பிறகே உங்கள் ஒலிவாங்கியைப் பயன்படுத்துகிறது. தளம் தான் கேட்கும் எதையும் எங்கும் அனுப்புவதில்லை; சொற்கள் உங்கள் திரையில் மட்டுமே தோன்றும். Chrome உட்பட சில உலாவிகள், பேச்சைத் தம் தயாரிப்பாளரின் சேவையகங்களில் உரையாக மாற்றுகின்றன; எனவே ஒலி அந்த நிறுவனத்துக்குச் செல்லக்கூடும். ஒரு பக்கத்தை உரக்கப் படித்துக் காட்டுவதும் உங்கள் உலாவியின் சொந்தக் குரல்களைப் பயன்படுத்துகிறது.",
    te: "హోమ్ పేజీలోని వినే గోళం, మీరు ‘మీ మాటలు దీనికి వినిపించనివ్వండి’ నొక్కి అనుమతి ఇచ్చిన తర్వాతే మీ మైక్రోఫోన్‌ను ఉపయోగిస్తుంది. వెబ్‌సైట్ తాను విన్న దేనినీ ఎక్కడికీ పంపదు; పదాలు మీ స్క్రీన్‌పై మాత్రమే కనిపిస్తాయి. Chrome సహా కొన్ని బ్రౌజర్లు మాటలను తమ తయారీదారు సర్వర్లలో పాఠ్యంగా మారుస్తాయి; అందువల్ల శబ్దం ఆ సంస్థకు వెళ్ళవచ్చు. పేజీని బిగ్గరగా చదివి వినిపించడం కూడా మీ బ్రౌజర్ సొంత స్వరాలను ఉపయోగిస్తుంది.",
    ur: "ہوم پیج پر سننے والا گولا آپ کا مائیکروفون آپ کے ’اسے اپنی آواز سننے دیں‘ دبانے اور اس کی اجازت دینے کے بعد ہی استعمال کرتا ہے۔ سائٹ جو کچھ سنتی ہے اسے کہیں نہیں بھیجتی؛ الفاظ صرف آپ کی اسکرین پر ظاہر ہوتے ہیں۔ کچھ براؤزر، جن میں Chrome بھی شامل ہے، تقریر کو اپنے بنانے والے کے سرورز پر متن میں بدلتے ہیں، اس لیے آواز اس کمپنی تک جا سکتی ہے۔ کسی صفحے کو بلند آواز میں پڑھنے کے لیے بھی آپ کے براؤزر کی اپنی آوازیں استعمال ہوتی ہیں۔"
  },
  "The site's fonts are served from the site itself.": {
    as: "ৱেবছাইটৰ ফণ্টবোৰ ৱেবছাইটটোৰ পৰাই পৰিৱেশন কৰা হয়।",
    brx: "वेबसाइटनि फन्टफोरखौ वेबसाइट गावनो हरो।",
    doi: "साइट दे फांट साइट थमां गै उपलब्ध करोआए जंदे न।",
    gu: "સાઇટના ફોન્ટ સાઇટ પરથી જ પૂરા પાડવામાં આવે છે.",
    kn: "ಜಾಲತಾಣದ ಫಾಂಟ್‌ಗಳನ್ನು ಜಾಲತಾಣದಿಂದಲೇ ಒದಗಿಸಲಾಗುತ್ತದೆ.",
    kok: "संकेतथळाचे फॉन्ट स्वता संकेतथळच दिता.",
    ks: "سایٹٕکؠ فانٹ چھِ خود سایٹہٕ پؠٹھٕ لوڈ گژھان۔",
    mai: "साइटक फॉन्ट साइटेसँ उपलब्ध कराओल जाइत अछि।",
    ml: "വെബ്സൈറ്റിലെ ഫോണ്ടുകൾ വെബ്സൈറ്റിൽനിന്നുതന്നെയാണ് ലഭ്യമാക്കുന്നത്.",
    mni: "ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯒꯤ ꯐꯣꯟꯠꯁꯤꯡ ꯋꯦꯕꯁꯥꯏꯠ ꯃꯁꯥꯃꯛꯇꯒꯤ ꯄꯤꯔꯤ꯫",
    mr: "संकेतस्थळाचे फॉन्ट संकेतस्थळावरूनच दिले जातात.",
    ne: "वेबसाइटका फन्टहरू वेबसाइटबाटै उपलब्ध गराइन्छन्।",
    or: "ୱେବସାଇଟର ଫଣ୍ଟଗୁଡ଼ିକ ୱେବସାଇଟରୁ ହିଁ ପରିବେଷଣ କରାଯାଏ।",
    pa: "ਸਾਈਟ ਦੇ ਫ਼ੌਂਟ ਸਾਈਟ ਤੋਂ ਹੀ ਉਪਲਬਧ ਕਰਵਾਏ ਜਾਂਦੇ ਹਨ।",
    sa: "जालस्थानस्य अक्षरशैल्यः जालस्थानात् एव प्रदीयन्ते।",
    sat: "ᱣᱮᱵᱥᱟᱭᱤᱴ ᱨᱮᱭᱟᱜ ᱯᱷᱚᱱᱴ ᱫᱚ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱠᱷᱚᱱ ᱜᱮ ᱦᱤᱡᱩᱜᱼᱟ᱾",
    sd: "سائيٽ جا فونٽ پاڻ سائيٽ تان ئي مهيا ڪيا وڃن ٿا.",
    ta: "தளத்தின் எழுத்துருக்கள் தளத்திலிருந்தே வழங்கப்படுகின்றன.",
    te: "వెబ్‌సైట్ ఫాంట్‌లు వెబ్‌సైట్ నుండే అందించబడతాయి.",
    ur: "سائٹ کے فونٹس خود سائٹ ہی سے فراہم کیے جاتے ہیں۔"
  },
  "Who handles it, and for how long": {
    as: "কোনে ইয়াক পৰিচালনা কৰে, আৰু কিমান সময়লৈ",
    brx: "बेखौ सोर सामलायो, आरो बेसेबां समनि थाखाय",
    doi: "कुन इसदा प्रबंध करदा ऐ, ते किन्ना चिर",
    gu: "તેને કોણ સંભાળે છે, અને કેટલા સમય સુધી",
    kn: "ಇದನ್ನು ಯಾರು ನಿರ್ವಹಿಸುತ್ತಾರೆ, ಮತ್ತು ಎಷ್ಟು ಕಾಲ",
    kok: "तें कोण सांबाळटा, आनी कितलो वेळ",
    ks: "یہِ کُس چھُ سنبھالان، تہٕ کوتاہ کال",
    mai: "एकरा के सम्हारैत अछि, आ कतेक समय धरि",
    ml: "ആര് കൈകാര്യം ചെയ്യുന്നു, എത്ര കാലം",
    mni: "ꯀꯅꯥꯅ ꯌꯦꯡꯁꯤꯟꯕꯒꯦ, ꯑꯃꯁꯨꯡ ꯀꯌꯥ ꯃꯇꯝ ꯐꯥꯎꯕ",
    mr: "ते कोण हाताळते, आणि किती काळ",
    ne: "यसलाई कसले सम्हाल्छ, र कति समयसम्म",
    or: "କିଏ ଏହା ପରିଚାଳନା କରେ, ଏବଂ କେତେ ସମୟ ପର୍ଯ୍ୟନ୍ତ",
    pa: "ਇਸ ਨੂੰ ਕੌਣ ਸੰਭਾਲਦਾ ਹੈ, ਅਤੇ ਕਿੰਨੀ ਦੇਰ ਲਈ",
    sa: "कः तत् व्यवहरति, कियत्कालं च",
    sat: "ᱚᱠᱚᱭ ᱥᱟᱢᱵᱽᱲᱟᱣᱟ, ᱟᱨ ᱚᱠᱟ ᱚᱠᱛᱮ ᱦᱟᱹᱵᱤᱡ",
    sd: "ان کي ڪير سنڀالي ٿو، ۽ ڪيستائين",
    ta: "இதை யார் கையாள்கிறார்கள், எவ்வளவு காலம்",
    te: "దీనిని ఎవరు నిర్వహిస్తారు, ఎంత కాలం",
    ur: "اسے کون سنبھالتا ہے، اور کب تک"
  },
  "Vercel serves the site, and runs its code on servers in Mumbai.": {
    as: "Vercel-এ ৱেবছাইটটো পৰিৱেশন কৰে, আৰু মুম্বাইৰ ছাৰ্ভাৰত ইয়াৰ ক’ড চলায়।",
    brx: "Vercel आ वेबसाइटखौ हरो, आरो बेनि कोडखौ मुम्बाइआव थानाय सारभारफोराव सालायो।",
    doi: "Vercel साइट उपलब्ध करोआंदा ऐ, ते उसदा कोड मुंबई दे सर्वरें पर चलांदा ऐ।",
    gu: "Vercel સાઇટ પૂરી પાડે છે, અને તેનો કોડ મુંબઈમાંના સર્વર પર ચલાવે છે.",
    kn: "Vercel ಜಾಲತಾಣವನ್ನು ಒದಗಿಸುತ್ತದೆ, ಮತ್ತು ಅದರ ಕೋಡ್ ಅನ್ನು ಮುಂಬೈನಲ್ಲಿರುವ ಸರ್ವರ್‌ಗಳಲ್ಲಿ ಚಲಾಯಿಸುತ್ತದೆ.",
    kok: "Vercel संकेतथळ उपलब्ध करून दिता, आनी ताचो कोड मुंबयच्या सर्व्हरांचेर चलयता.",
    ks: "Vercel چھُ سایٹ پیش کران، تہٕ امیُک کوڈ چھُ ممبئی منٛز سرورن پؠٹھ چلاوان۔",
    mai: "Vercel साइट उपलब्ध करबैत अछि, आ ओकर कोड मुंबईक सर्वर पर चलबैत अछि।",
    ml: "Vercel കമ്പനി വെബ്സൈറ്റ് ലഭ്യമാക്കുകയും അതിന്റെ കോഡ് മുംബൈയിലെ സെർവറുകളിൽ പ്രവർത്തിപ്പിക്കുകയും ചെയ്യുന്നു.",
    mni: "Vercel-ꯅ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤ ꯄꯤꯔꯤ, ꯑꯃꯁꯨꯡ ꯃꯁꯤꯒꯤ ꯀꯣꯗ ꯑꯗꯨ ꯃꯨꯝꯕꯥꯏꯗ ꯂꯩꯕ ꯁꯔꯚꯔꯁꯤꯡꯗ ꯆꯠꯍꯟꯂꯤ꯫",
    mr: "Vercel संकेतस्थळ उपलब्ध करून देते, आणि त्याचा कोड मुंबईतील सर्व्हरवर चालवते.",
    ne: "Vercel ले वेबसाइट उपलब्ध गराउँछ, र यसको कोड मुम्बईका सर्भरहरूमा चलाउँछ।",
    or: "Vercel ୱେବସାଇଟଟି ପରିବେଷଣ କରେ, ଏବଂ ମୁମ୍ବାଇର ସର୍ଭରରେ ଏହାର କୋଡ୍ ଚଳାଏ।",
    pa: "Vercel ਸਾਈਟ ਉਪਲਬਧ ਕਰਵਾਉਂਦਾ ਹੈ, ਅਤੇ ਇਸ ਦਾ ਕੋਡ ਮੁੰਬਈ ਦੇ ਸਰਵਰਾਂ ’ਤੇ ਚਲਾਉਂਦਾ ਹੈ।",
    sa: "Vercel जालस्थानं प्रददाति, तस्य तन्त्रांशं च मुम्बईनगरस्थेषु सर्वरेषु चालयति।",
    sat: "Vercel ᱫᱚ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱩᱫᱩᱜᱟᱭ, ᱟᱨ ᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱠᱳᱰ ᱢᱩᱢᱵᱟᱭ ᱨᱮ ᱢᱮᱱᱟᱜ ᱥᱟᱨᱵᱷᱟᱨᱠᱚ ᱨᱮ ᱪᱟᱞᱟᱣᱟᱭ᱾",
    sd: "Vercel سائيٽ مهيا ڪري ٿو، ۽ ان جو ڪوڊ ممبئي ۾ سرورن تي هلائي ٿو.",
    ta: "Vercel நிறுவனம் தளத்தை வழங்குகிறது; மும்பையில் உள்ள சேவையகங்களில் அதன் நிரலை இயக்குகிறது.",
    te: "Vercel సంస్థ వెబ్‌సైట్‌ను అందిస్తుంది; దాని కోడ్‌ను ముంబైలోని సర్వర్లలో నడుపుతుంది.",
    ur: "Vercel سائٹ فراہم کرتا ہے، اور اس کا کوڈ ممبئی کے سرورز پر چلاتا ہے۔"
  },
  "Supabase holds the database, in Mumbai, with daily backups.": {
    as: "Supabase-এ মুম্বাইত দৈনিক বেকআপৰ সৈতে ডাটাবেছটো ৰাখে।",
    brx: "Supabase आ मुम्बाइआव डेटाबेसखौ लाखियो, आरो सानफ्रोमबो बेकआप लायो।",
    doi: "Supabase मुंबई च रोजाना बैकअप समेत डेटाबेस रखदा ऐ।",
    gu: "Supabase મુંબઈમાં ડેટાબેઝ ધરાવે છે, દૈનિક બેકઅપ સાથે.",
    kn: "Supabase ಡೇಟಾಬೇಸ್ ಅನ್ನು ಮುಂಬೈನಲ್ಲಿ, ದೈನಂದಿನ ಬ್ಯಾಕಪ್‌ಗಳೊಂದಿಗೆ, ಇರಿಸುತ್ತದೆ.",
    kok: "Supabase मुंबयंत, दर दिसाच्या बॅकअपां सयत, डेटाबेस दवरता.",
    ks: "Supabase چھُ ڈیٹابیس ممبئی منٛز تھاوان، روزانہ بیک اَپن سٟتؠ۔",
    mai: "Supabase मुंबईमे, दैनिक बैकअपक संग, डेटाबेस रखैत अछि।",
    ml: "Supabase കമ്പനി ഡേറ്റാബേസ്, ദിവസേനയുള്ള ബാക്കപ്പുകൾ സഹിതം, മുംബൈയിൽ സൂക്ഷിക്കുന്നു.",
    mni: "Supabase-ꯅ ꯗꯦꯇꯥꯕꯦꯖ ꯑꯗꯨ ꯃꯨꯝꯕꯥꯏꯗ, ꯅꯨꯃꯤꯠ ꯈꯨꯗꯤꯡꯒꯤ ꯕꯦꯛꯑꯞꯁꯤꯡꯒ ꯂꯣꯏꯅꯅ ꯊꯝꯂꯤ꯫",
    mr: "Supabase मुंबईत, दैनिक बॅकअपसह, डेटाबेस ठेवते.",
    ne: "Supabase ले मुम्बईमा, दैनिक ब्याकअपसहित, डेटाबेस राख्छ।",
    or: "Supabase ମୁମ୍ବାଇରେ ଦୈନିକ ବ୍ୟାକଅପ ସହିତ ଡାଟାବେସ ରଖେ।",
    pa: "ਡਾਟਾਬੇਸ Supabase ਕੋਲ ਮੁੰਬਈ ਵਿੱਚ ਮੌਜੂਦ ਹੈ, ਰੋਜ਼ਾਨਾ ਬੈਕਅੱਪ ਸਮੇਤ।",
    sa: "Supabase मुम्बईनगरे दैनिकाभिः सुरक्षा-प्रतिलिपिभिः सह दत्तांशनिधिं धारयति।",
    sat: "Supabase ᱫᱚ ᱢᱩᱢᱵᱟᱭ ᱨᱮ ᱰᱟᱴᱟᱵᱮᱥ ᱫᱚᱦᱚᱭᱟᱭ, ᱡᱚᱛᱚ ᱢᱟᱦᱟᱸ ᱨᱮᱭᱟᱜ ᱵᱮᱠᱟᱯ ᱥᱟᱶ᱾",
    sd: "Supabase ممبئي ۾ ڊيٽابيس رکي ٿو، روزاني بيڪ اپ سان.",
    ta: "Supabase நிறுவனம் தரவுத்தளத்தை மும்பையில், தினசரி காப்புப் பிரதிகளுடன் வைத்திருக்கிறது.",
    te: "Supabase సంస్థ డేటాబేస్‌ను ముంబైలో, రోజువారీ బ్యాకప్‌లతో ఉంచుతుంది.",
    ur: "Supabase ممبئی میں ڈیٹا بیس رکھتا ہے، روزانہ بیک اپ کے ساتھ۔"
  },
  "Amazon Web Services stores files, database backups and archived records, and sends the site's email, in Mumbai.": {
    as: "Amazon Web Services-এ মুম্বাইত ফাইল, ডাটাবেছৰ বেকআপ আৰু আৰ্কাইভ কৰা অভিলেখ সংৰক্ষণ কৰে, আৰু তাৰ পৰাই ৱেবছাইটৰ ইমেইল পঠিয়ায়।",
    brx: "Amazon Web Services आ मुम्बाइआव फाइलफोर, डेटाबेसनि बेकआपफोर आरो दोनथुमनाय रेबगान्थिफोरखौ लाखियो, आरो मुम्बाइनिफ्राय वेबसाइटनि इमेइल हरो।",
    doi: "Amazon Web Services मुंबई च फाइलां, डेटाबेस दे बैकअप ते भंडार च रक्खे गेदे रिकार्ड रखदा ऐ, ते साइट दियां ई-मेलां भेजदा ऐ।",
    gu: "Amazon Web Services મુંબઈમાં ફાઇલો, ડેટાબેઝ બેકઅપ અને આર્કાઇવ કરેલા અભિલેખો સાચવે છે, અને ત્યાંથી સાઇટના ઈમેલ મોકલે છે.",
    kn: "Amazon Web Services ಮುಂಬೈನಲ್ಲಿ ಕಡತಗಳು, ಡೇಟಾಬೇಸ್ ಬ್ಯಾಕಪ್‌ಗಳು ಮತ್ತು ಆರ್ಕೈವ್ ಮಾಡಿದ ದಾಖಲೆಗಳನ್ನು ಉಳಿಸುತ್ತದೆ, ಹಾಗೂ ಅಲ್ಲಿಂದ ಜಾಲತಾಣದ ಇಮೇಲ್ ಕಳುಹಿಸುತ್ತದೆ.",
    kok: "Amazon Web Services मुंबयंत फायली, डेटाबेसाचे बॅकअप आनी संग्रहीत नोंदी सांठयता, आनी संकेतथळाचे ईमेल धाडटा.",
    ks: "Amazon Web Services چھُ ممبئی منٛز فائلہٕ، ڈیٹابیس بیک اَپ تہٕ آرکائیو کرنہٕ آمٕتؠ ریکارڈ محفوظ تھاوان، تہٕ تتہِ پؠٹھٕ چھُ سایٹٕچ ای میل سوزان۔",
    mai: "Amazon Web Services मुंबईमे फाइल, डेटाबेस बैकअप आ संग्रहित अभिलेख रखैत अछि, आ ओतहिसँ साइटक ईमेल पठबैत अछि।",
    ml: "Amazon Web Services മുംബൈയിൽ ഫയലുകളും ഡേറ്റാബേസ് ബാക്കപ്പുകളും ആർക്കൈവ് ചെയ്ത രേഖകളും സൂക്ഷിക്കുകയും അവിടെനിന്ന് വെബ്സൈറ്റിന്റെ ഇമെയിൽ അയയ്ക്കുകയും ചെയ്യുന്നു.",
    mni: "Amazon Web Services-ꯅ ꯃꯨꯝꯕꯥꯏꯗ ꯐꯥꯏꯜꯁꯤꯡ, ꯗꯦꯇꯥꯕꯦꯖꯒꯤ ꯕꯦꯛꯑꯞꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯃꯇꯝ ꯁꯥꯡꯅ ꯊꯝꯂꯕ ꯔꯦꯀꯣꯔꯗꯁꯤꯡ ꯊꯝꯂꯤ, ꯑꯃꯁꯨꯡ ꯃꯐꯝ ꯑꯗꯨꯗꯒꯤ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯒꯤ ꯏꯃꯦꯜ ꯊꯥꯔꯤ꯫",
    mr: "Amazon Web Services मुंबईत फाइली, डेटाबेस बॅकअप आणि संग्रहित नोंदी साठवते, आणि संकेतस्थळाचे ईमेल पाठवते.",
    ne: "Amazon Web Services ले मुम्बईमा फाइलहरू, डेटाबेसका ब्याकअप र संग्रह गरिएका अभिलेखहरू राख्छ, र त्यहीँबाट वेबसाइटका इमेलहरू पठाउँछ।",
    or: "Amazon Web Services ମୁମ୍ବାଇରେ ଫାଇଲ, ଡାଟାବେସ ବ୍ୟାକଅପ ଓ ଆର୍କାଇଭ କରାଯାଇଥିବା ଅଭିଲେଖ ସଂରକ୍ଷଣ କରେ, ଏବଂ ସେଠାରୁ ୱେବସାଇଟର ଇମେଲ ପଠାଏ।",
    pa: "Amazon Web Services ਮੁੰਬਈ ਵਿੱਚ ਫ਼ਾਈਲਾਂ, ਡਾਟਾਬੇਸ ਬੈਕਅੱਪ ਅਤੇ ਪੁਰਾਲੇਖੀ ਰਿਕਾਰਡ ਸਟੋਰ ਕਰਦਾ ਹੈ, ਅਤੇ ਉੱਥੋਂ ਸਾਈਟ ਦੀਆਂ ਈਮੇਲਾਂ ਭੇਜਦਾ ਹੈ।",
    sa: "Amazon Web Services मुम्बईनगरे सञ्चिकाः, दत्तांशनिधेः सुरक्षा-प्रतिलिपीः, निक्षिप्तान् अभिलेखान् च रक्षति, जालस्थानस्य ई-पत्राणि च प्रेषयति।",
    sat: "Amazon Web Services ᱫᱚ ᱢᱩᱢᱵᱟᱭ ᱨᱮ ᱨᱮᱫᱠᱚ, ᱰᱟᱴᱟᱵᱮᱥ ᱨᱮᱭᱟᱜ ᱵᱮᱠᱟᱯ ᱟᱨ ᱥᱟᱧᱪᱟᱣ ᱟᱠᱟᱱ ᱨᱮᱠᱟᱸᱰᱠᱚ ᱫᱚᱦᱚᱭᱟᱭ, ᱟᱨ ᱚᱸᱰᱮ ᱠᱷᱚᱱ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱨᱮᱭᱟᱜ ᱤᱢᱮᱞ ᱠᱩᱞᱟᱭ᱾",
    sd: "Amazon Web Services ممبئي ۾ فائلون، ڊيٽابيس جا بيڪ اپ ۽ آرڪائيو ٿيل رڪارڊ محفوظ ڪري ٿو، ۽ اتان ئي سائيٽ جي اي ميل موڪلي ٿو.",
    ta: "Amazon Web Services நிறுவனம் மும்பையில் கோப்புகள், தரவுத்தளக் காப்புப் பிரதிகள், காப்பகப்படுத்தப்பட்ட பதிவுகள் ஆகியவற்றைச் சேமிக்கிறது; தளத்தின் மின்னஞ்சல்களையும் அங்கிருந்து அனுப்புகிறது.",
    te: "Amazon Web Services సంస్థ ముంబైలో ఫైల్‌లను, డేటాబేస్ బ్యాకప్‌లను, ఆర్కైవ్ చేసిన రికార్డులను భద్రపరుస్తుంది; వెబ్‌సైట్ ఈమెయిల్‌లను కూడా అక్కడి నుండి పంపుతుంది.",
    ur: "Amazon Web Services ممبئی میں فائلیں، ڈیٹا بیس کے بیک اپ اور آرکائیو کیے گئے ریکارڈ محفوظ کرتا ہے، اور وہیں سے سائٹ کی ای میل بھیجتا ہے۔"
  },
  "GitHub runs some of the site's scheduled jobs, including database backups.": {
    as: "GitHub-এ ডাটাবেছৰ বেকআপকে ধৰি ৱেবছাইটৰ কিছুমান নিৰ্ধাৰিত কাম চলায়।",
    brx: "GitHub आ डेटाबेसनि बेकआप लोगोसे वेबसाइटनि सम थि खालामनाय माखासे खामानि सालायो।",
    doi: "GitHub साइट दे किश तैह् समें पर चलने आह्ले कम्म चलांदा ऐ, जिंदे च डेटाबेस दे बैकअप बी शामल न।",
    gu: "GitHub સાઇટનાં સમયપત્રક મુજબ ચાલતાં કેટલાંક કાર્યો ચલાવે છે, જેમાં ડેટાબેઝ બેકઅપ પણ સામેલ છે.",
    kn: "GitHub ಜಾಲತಾಣದ ಕೆಲವು ನಿಗದಿತ ಕಾರ್ಯಗಳನ್ನು ನಡೆಸುತ್ತದೆ; ಅವುಗಳಲ್ಲಿ ಡೇಟಾಬೇಸ್ ಬ್ಯಾಕಪ್‌ಗಳೂ ಸೇರಿವೆ.",
    kok: "GitHub डेटाबेसाचे बॅकअप धरून संकेतथळाचीं कांय थारायिल्लीं कामां चलयता.",
    ks: "GitHub چھُ سایٹٕچ کینٛہہ شیڈول کرنہٕ آمٕژ کٲم چلاوان، یتھ منٛز ڈیٹابیس بیک اَپ تہِ شٲمل چھِ۔",
    mai: "GitHub साइटक किछु निर्धारित काज चलबैत अछि, जाहिमे डेटाबेस बैकअप सेहो अछि।",
    ml: "ഡേറ്റാബേസ് ബാക്കപ്പുകൾ ഉൾപ്പെടെ, വെബ്സൈറ്റിന്റെ സമയക്രമം നിശ്ചയിച്ച ചില ജോലികൾ GitHub പ്രവർത്തിപ്പിക്കുന്നു.",
    mni: "GitHub-ꯅ ꯗꯦꯇꯥꯕꯦꯖꯒꯤ ꯕꯦꯛꯑꯞꯁꯤꯡ ꯌꯥꯎꯅ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯒꯤ ꯃꯇꯝ ꯂꯦꯞꯂꯕ ꯊꯕꯛ ꯈꯔꯥ ꯆꯠꯍꯟꯂꯤ꯫",
    mr: "GitHub संकेतस्थळाची काही नियोजित कामे चालवते, ज्यांत डेटाबेस बॅकअपचाही समावेश आहे.",
    ne: "GitHub ले वेबसाइटका केही निर्धारित कामहरू चलाउँछ, जसमा डेटाबेसका ब्याकअप पनि पर्छन्।",
    or: "GitHub ଡାଟାବେସ ବ୍ୟାକଅପ ସମେତ ୱେବସାଇଟର କିଛି ନିର୍ଦ୍ଧାରିତ କାମ ଚଳାଏ।",
    pa: "GitHub ਸਾਈਟ ਦੇ ਤੈਅ ਸਮੇਂ ’ਤੇ ਚੱਲਣ ਵਾਲੇ ਕੁਝ ਕੰਮ ਚਲਾਉਂਦਾ ਹੈ, ਜਿਨ੍ਹਾਂ ਵਿੱਚ ਡਾਟਾਬੇਸ ਬੈਕਅੱਪ ਵੀ ਸ਼ਾਮਲ ਹਨ।",
    sa: "GitHub जालस्थानस्य कानिचित् निर्धारितानि कार्याणि चालयति, येषु दत्तांशनिधेः सुरक्षा-प्रतिलिपयः अपि अन्तर्भवन्ति।",
    sat: "GitHub ᱫᱚ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱨᱮᱭᱟᱜ ᱴᱷᱤᱠ ᱚᱠᱛᱮ ᱨᱮ ᱪᱟᱞᱟᱜ ᱠᱟᱱ ᱛᱤᱱᱟᱹᱜ ᱠᱟᱹᱢᱤ ᱪᱟᱞᱟᱣᱟᱭ; ᱚᱱᱟ ᱨᱮ ᱰᱟᱴᱟᱵᱮᱥ ᱨᱮᱭᱟᱜ ᱵᱮᱠᱟᱯ ᱦᱚᱸ ᱢᱮᱱᱟᱜᱼᱟ᱾",
    sd: "GitHub سائيٽ جا ڪجھ شيڊول ٿيل ڪم هلائي ٿو، جن ۾ ڊيٽابيس جا بيڪ اپ به شامل آهن.",
    ta: "தரவுத்தளக் காப்புப் பிரதிகள் எடுப்பது உட்பட, தளத்தின் திட்டமிடப்பட்ட பணிகளில் சிலவற்றை GitHub நிறுவனம் இயக்குகிறது.",
    te: "డేటాబేస్ బ్యాకప్‌లు తీయడంతో సహా, వెబ్‌సైట్ షెడ్యూల్ చేసిన పనుల్లో కొన్నింటిని GitHub సంస్థ నడుపుతుంది.",
    ur: "GitHub سائٹ کے کچھ طے شدہ کام چلاتا ہے، جن میں ڈیٹا بیس کے بیک اپ بھی شامل ہیں۔"
  },
  "MapTiler supplies the map images.": {
    as: "MapTiler-এ মানচিত্ৰৰ ছবি যোগান ধৰে।",
    brx: "MapTiler आ मानसावगारिनि सावगारिफोर जगायो।",
    doi: "MapTiler नक्शे दे चित्र दिंदा ऐ।",
    gu: "MapTiler નકશાનાં ચિત્રો પૂરાં પાડે છે.",
    kn: "MapTiler ನಕ್ಷೆಯ ಚಿತ್ರಗಳನ್ನು ಒದಗಿಸುತ್ತದೆ.",
    kok: "MapTiler नकाशाचीं चित्रां पुरयता.",
    ks: "MapTiler چھُ نقشن ہٕنٛزٕ تصویرہٕ فراہم کران۔",
    mai: "MapTiler मानचित्रक चित्र उपलब्ध करबैत अछि।",
    ml: "ഭൂപട ചിത്രങ്ങൾ നൽകുന്നത് MapTiler കമ്പനിയാണ്.",
    mni: "MapTiler-ꯅ ꯃꯦꯞꯀꯤ ꯃꯃꯤꯁꯤꯡ ꯄꯤꯔꯤ꯫",
    mr: "MapTiler नकाशाची चित्रे पुरवते.",
    ne: "MapTiler ले नक्साका चित्रहरू उपलब्ध गराउँछ।",
    or: "MapTiler ମାନଚିତ୍ରର ଚିତ୍ର ଯୋଗାଏ।",
    pa: "MapTiler ਨਕਸ਼ਿਆਂ ਦੀਆਂ ਤਸਵੀਰਾਂ ਮੁਹੱਈਆ ਕਰਵਾਉਂਦਾ ਹੈ।",
    sa: "MapTiler मानचित्र-चित्राणि प्रयच्छति।",
    sat: "MapTiler ᱫᱚ ᱱᱚᱠᱥᱟ ᱨᱮᱭᱟᱜ ᱪᱤᱛᱟᱹᱨᱠᱚ ᱮᱢᱟᱭ᱾",
    sd: "MapTiler نقشن جون تصويرون مهيا ڪري ٿو.",
    ta: "MapTiler நிறுவனம் வரைபடப் படங்களை வழங்குகிறது.",
    te: "MapTiler సంస్థ మ్యాప్ చిత్రాలను అందిస్తుంది.",
    ur: "MapTiler نقشوں کی تصاویر فراہم کرتا ہے۔"
  },
  "Google runs the Centre's email inbox. Google, Microsoft and Yahoo handle an editor's sign-in when they use one of those accounts.": {
    as: "Google-এ কেন্দ্ৰৰ ইমেইল ইনবক্স চলায়। কোনো সম্পাদকে Google, Microsoft বা Yahoo-ৰ একাউণ্ট ব্যৱহাৰ কৰিলে, সেই কোম্পানীয়ে তেওঁৰ ছাইন ইন পৰিচালনা কৰে।",
    brx: "Google आ मिरुनि इमेइल इनबक्सखौ सालायो। सुजुगिरि सासेआ बै एकाउन्टफोरनि मोनसे बाहायोब्ला, Google, Microsoft आरो Yahoo आ बिनि साइन इनखौ सामलायो।",
    doi: "Google केंदर दा ई-मेल इनबाक्स चलांदा ऐ। जदूं कोई संपादक उनें खातें चा कुसै इक कन्नै साइन इन करदा ऐ, तां Google, Microsoft ते Yahoo उसदे साइन इन दा प्रबंध करदे न।",
    gu: "Google કેન્દ્રનું ઈમેલ ઇનબોક્સ ચલાવે છે. Google, Microsoft અને Yahoo કોઈ સંપાદકનું સાઇન ઇન સંભાળે છે, જ્યારે તે આમાંના કોઈ એકના ખાતાનો ઉપયોગ કરે છે.",
    kn: "Google ಕೇಂದ್ರದ ಇಮೇಲ್ ಇನ್‌ಬಾಕ್ಸ್ ಅನ್ನು ನಡೆಸುತ್ತದೆ. ಸಂಪಾದಕರು Google, Microsoft ಅಥವಾ Yahoo ಖಾತೆಯನ್ನು ಬಳಸಿದಾಗ, ಅವರ ಸೈನ್ ಇನ್ ಅನ್ನು ಆ ಸಂಸ್ಥೆ ನಿರ್ವಹಿಸುತ್ತದೆ.",
    kok: "Google केंद्राचो ईमेल इनबॉक्स चलयता. संपादक त्या खात्यां पैकीं एखादें खातें वापरता तेन्ना, Google, Microsoft आनी Yahoo ताचें साइन इन सांबाळटात.",
    ks: "Google چھُ مرکزُک ای میل اِن باکس چلاوان۔ Google، Microsoft تہٕ Yahoo چھِ کُنہِ ایڈیٹرٕ سُنٛد سائن اِن سنبھالان، ییٚلہِ ایڈیٹر تِمن اکاؤنٹن منٛزٕ کانٛہہ اکھ استعمال کرِ۔",
    mai: "Google केंद्रक ईमेल इनबॉक्स चलबैत अछि। जखन कोनो संपादक ओहि खाता सभमेसँ कोनो एकक उपयोग करैत छथि, तखन Google, Microsoft आ Yahoo हुनक साइन इन सम्हारैत अछि।",
    ml: "കേന്ദ്രത്തിന്റെ ഇമെയിൽ ഇൻബോക്സ് പ്രവർത്തിപ്പിക്കുന്നത് Google കമ്പനിയാണ്. ഒരു എഡിറ്റർ Google, Microsoft, Yahoo എന്നിവയിലൊന്നിന്റെ അക്കൗണ്ട് ഉപയോഗിക്കുമ്പോൾ, ആ എഡിറ്ററുടെ സൈൻ ഇൻ കൈകാര്യം ചെയ്യുന്നത് ആ കമ്പനിയാണ്.",
    mni: "Google-ꯅ ꯀꯦꯟꯗ꯭ꯔꯒꯤ ꯏꯃꯦꯜ ꯏꯟꯕꯣꯛꯁ ꯆꯠꯍꯟꯂꯤ꯫ ꯑꯦꯗꯤꯇꯔ ꯑꯃꯅ Google, Microsoft ꯅꯠꯇ꯭ꯔꯒ Yahoo-ꯒꯤ ꯑꯦꯀꯥꯎꯟꯠ ꯑꯃꯥ ꯁꯤꯖꯤꯟꯅꯔꯕꯗꯤ, ꯀꯝꯄꯦꯅꯤ ꯑꯗꯨꯅ ꯃꯍꯥꯛꯀꯤ ꯁꯥꯏꯟ ꯏꯟ ꯌꯦꯡꯁꯤꯜꯂꯤ꯫",
    mr: "Google केंद्राचा ईमेल इनबॉक्स चालवते. संपादक त्यांपैकी एखाद्या खात्याचा वापर करतो तेव्हा Google, Microsoft आणि Yahoo त्याचे साइन इन हाताळतात.",
    ne: "Google ले केन्द्रको इमेल इनबक्स चलाउँछ। कुनै सम्पादकले ती खातामध्ये कुनै एक प्रयोग गर्दा Google, Microsoft र Yahoo ले उनको साइन इन सम्हाल्छन्।",
    or: "Google କେନ୍ଦ୍ରର ଇମେଲ ଇନବକ୍ସ ଚଳାଏ। କୌଣସି ସମ୍ପାଦକ Google, Microsoft ବା Yahoo ଆକାଉଣ୍ଟ ବ୍ୟବହାର କଲେ, ସେହି କମ୍ପାନୀ ତାଙ୍କ ସାଇନ୍ ଇନ୍ ପରିଚାଳନା କରେ।",
    pa: "Google ਕੇਂਦਰ ਦਾ ਈਮੇਲ ਇਨਬਾਕਸ ਚਲਾਉਂਦਾ ਹੈ। Google, Microsoft ਅਤੇ Yahoo ਕਿਸੇ ਸੰਪਾਦਕ ਦਾ ਸਾਈਨ ਇਨ ਸੰਭਾਲਦੇ ਹਨ, ਜਦੋਂ ਉਹ ਇਨ੍ਹਾਂ ਵਿੱਚੋਂ ਕਿਸੇ ਇੱਕ ਦੇ ਖਾਤੇ ਦੀ ਵਰਤੋਂ ਕਰਦਾ ਹੈ।",
    sa: "Google केन्द्रस्य ई-पत्राणां पत्रपेटिकां सञ्चालयति। Google, Microsoft, Yahoo च, यदा कश्चित् सम्पादकः तेषां लेखानाम् एकया प्रविशति, तदा तस्य प्रवेशं व्यवहरन्ति।",
    sat: "Google ᱫᱚ ᱥᱮᱱᱴᱟᱨ ᱨᱮᱭᱟᱜ ᱤᱢᱮᱞ ᱵᱟᱠᱥᱟ ᱪᱟᱞᱟᱣᱟᱭ᱾ ᱡᱩᱫᱤ ᱥᱟᱯᱲᱟᱣᱤᱡ ᱫᱚ Google, Microsoft ᱥᱮ Yahoo ᱮᱠᱟᱶᱴ ᱵᱮᱵᱷᱟᱨᱟᱭ, ᱮᱱᱠᱷᱟᱱ ᱩᱱᱤᱭᱟᱜ ᱵᱚᱞᱚᱜ ᱫᱚ ᱚᱱᱟ ᱠᱚᱢᱯᱟᱱᱤ ᱥᱟᱢᱵᱽᱲᱟᱣᱟᱭ᱾",
    sd: "Google مرڪز جو اي ميل ان باڪس هلائي ٿو. جڏهن ڪو ايڊيٽر انهن مان ڪو کاتو استعمال ڪري ٿو، ته Google، Microsoft ۽ Yahoo ان جو سائن ان سنڀالين ٿا.",
    ta: "Google நிறுவனம் மையத்தின் மின்னஞ்சல்களுக்கான அஞ்சல் பெட்டியை இயக்குகிறது. ஒரு தொகுப்பாளர் அந்தக் கணக்குகளில் ஒன்றைப் பயன்படுத்தும்போது, Google, Microsoft, Yahoo ஆகிய நிறுவனங்கள் அவரது உள்நுழைவைக் கையாள்கின்றன.",
    te: "Google సంస్థ కేంద్రానికి చెందిన ఈమెయిల్ ఇన్‌బాక్స్‌ను నడుపుతుంది. సంపాదకులు ఆ ఖాతాల్లో ఒకదానిని ఉపయోగించినప్పుడు, వారి సైన్ ఇన్‌ను Google, Microsoft, Yahoo సంస్థలు నిర్వహిస్తాయి.",
    ur: "Google مرکز کا ای میل ان باکس چلاتا ہے۔ جب کوئی مدیر ان میں سے کسی اکاؤنٹ کو استعمال کرتا ہے تو Google، Microsoft اور Yahoo اس کا سائن ان سنبھالتے ہیں۔"
  },
  "Some of these companies are based outside India.": {
    as: "এই কোম্পানীসমূহৰ কিছুমান ভাৰতৰ বাহিৰত অৱস্থিত।",
    brx: "बे कम्पानिफोरनि माखासे भारतनि बाहेराव थायो।",
    doi: "इनें कंपनियें चा किश भारत थमां बाह्र दियां न।",
    gu: "આમાંની કેટલીક કંપનીઓ ભારતની બહાર સ્થિત છે.",
    kn: "ಇವುಗಳಲ್ಲಿ ಕೆಲವು ಸಂಸ್ಥೆಗಳು ಭಾರತದ ಹೊರಗೆ ನೆಲೆಗೊಂಡಿವೆ.",
    kok: "हातूंतल्यो कांय कंपन्यो भारता भायर आसात.",
    ks: "یِمن منٛزٕ چھےٚ کینٛہہ کمپنیہِ ہندوستانہٕ نؠبر قٲیِم۔",
    mai: "एहिमेसँ किछु कंपनी भारतसँ बाहर स्थित अछि।",
    ml: "ഇവയിൽ ചില കമ്പനികളുടെ ആസ്ഥാനം ഇന്ത്യയ്ക്കു പുറത്താണ്.",
    mni: "ꯀꯝꯄꯦꯅꯤꯁꯤꯡ ꯑꯁꯤꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ ꯈꯔꯥ ꯚꯥꯔꯠꯀꯤ ꯃꯄꯥꯟꯗ ꯂꯩ꯫",
    mr: "यांपैकी काही कंपन्या भारताबाहेर स्थित आहेत.",
    ne: "यीमध्ये केही कम्पनीहरू भारतबाहिर रहेका छन्।",
    or: "ଏହି କମ୍ପାନୀଗୁଡ଼ିକ ମଧ୍ୟରୁ କିଛି ଭାରତ ବାହାରେ ଅବସ୍ଥିତ।",
    pa: "ਇਨ੍ਹਾਂ ਵਿੱਚੋਂ ਕੁਝ ਕੰਪਨੀਆਂ ਭਾਰਤ ਤੋਂ ਬਾਹਰ ਸਥਿਤ ਹਨ।",
    sa: "एतेषु समवायेषु केचन भारतात् बहिः स्थिताः।",
    sat: "ᱱᱚᱣᱟ ᱠᱚᱢᱯᱟᱱᱤᱠᱚ ᱠᱷᱚᱱ ᱛᱤᱱᱟᱹᱜ ᱫᱚ ᱵᱷᱟᱨᱚᱛ ᱠᱷᱚᱱ ᱵᱟᱦᱨᱮ ᱨᱮ ᱢᱮᱱᱟᱜᱼᱟ᱾",
    sd: "انهن مان ڪجھ ڪمپنيون ڀارت کان ٻاهر قائم آهن.",
    ta: "இந்த நிறுவனங்களில் சில இந்தியாவுக்கு வெளியே அமைந்துள்ளன.",
    te: "ఈ సంస్థలలో కొన్ని భారతదేశం వెలుపల ఉన్నాయి.",
    ur: "ان میں سے کچھ کمپنیاں ہندوستان سے باہر قائم ہیں۔"
  },
  "Sign-ins are removed seven days after they end. At present nothing else that identifies you is deleted on a schedule. Newsletter records stay after you leave; messages stay until the Centre deletes them; registrations stay as long as their event; and the activity record and the request log are kept. Copies can stay in backups for some time after a record is deleted.": {
    as: "ছাইন ইনবোৰ শেষ হোৱাৰ সাত দিনৰ পিছত আঁতৰোৱা হয়। বৰ্তমান আপোনাক চিনাক্ত কৰিব পৰা আন একো নিৰ্ধাৰিত সময়সূচী অনুসৰি মচা নহয়। আপুনি নিউজলেটাৰ বন্ধ কৰাৰ পিছতো নিউজলেটাৰৰ অভিলেখ থাকি যায়; কেন্দ্ৰই নমচালৈকে বাৰ্তাবোৰ থাকে; পঞ্জীয়নবোৰ সিহঁতৰ অনুষ্ঠান যিমান দিন থাকে, সিমান দিন থাকে; আৰু কাৰ্যকলাপৰ অভিলেখ আৰু অনুৰোধৰ পঞ্জী ৰখা হয়। কোনো অভিলেখ মচাৰ পিছতো কিছু সময়লৈ বেকআপত তাৰ প্ৰতিলিপি থাকিব পাৰে।",
    brx: "साइन इनफोरखौ, बेफोर जोबनायनि सानस्नि उनाव बोखारजायो। दानो नोंथांखौ सिनायनो हाग्रा गुबुन जेबोखौ थि खालामनाय सम बादियै बोखारजाया। खौरां लाइजामनि रेबगान्थिफोरा नोंथांआ खौरां लाइजाम बन्द खालामनायनि उनावबो थायो; लाइजामफोरा मिरुआ बेफोरखौ बोखारनायसिम थायो; रेबथुमनायफोरा बेफोरनि हाबाफारि थानायसिम थायो; आरो मावनायनि रेबगान्थि आरो सोंनायनि लग बिजाबखौ लाखिजायो। मोनसे रेबगान्थि बोखारजानायनि उनावबो माखासे समनि थाखाय बेकआपफोराव कपिफोरा थानो हायो।",
    doi: "साइन इन खत्म होने दे सत्त दिनें बाद हटाई दित्ते जंदे न। इस बेल्लै होर कोई बी चीज, जिस कन्नै तुंदी पंछान होई सकदी ऐ, तैह् समें पर नेईं हटाई जंदी। न्यूजलैटर दे रिकार्ड तुंदे न्यूजलैटर बंद करने दे बाद बी रौंह्दे न; सनेहे तदूं तगर रौंह्दे न जदूं तगर केंदर उनेंगी हटाई नेईं दिंदा; पंजीकरण उन्ना चिर रौंह्दे न जिन्ना चिर उंदा कार्यक्रम; ते गतिविधि रिकार्ड ते मंग-रजिस्टर रक्खे जंदे न। कुसै रिकार्ड दे हटाए जाने दे बाद बी उसदियां कापियां किश चिर बैकअप च रेही सकदियां न।",
    gu: "સાઇન ઇન પૂરાં થયાના સાત દિવસ પછી તેમને દૂર કરવામાં આવે છે. હાલમાં તમારી ઓળખ કરાવતી બીજી કોઈ પણ વસ્તુ સમયપત્રક મુજબ કાઢી નાખવામાં આવતી નથી. તમે ન્યૂઝલેટર બંધ કરો તે પછી ન્યૂઝલેટરના અભિલેખો રહે છે; કેન્દ્ર સંદેશા કાઢી ન નાખે ત્યાં સુધી તે રહે છે; નોંધણીઓ તેમનો કાર્યક્રમ રહે ત્યાં સુધી રહે છે; અને પ્રવૃત્તિ અભિલેખ તથા વિનંતી લોગ રાખવામાં આવે છે. કોઈ અભિલેખ કાઢી નાખ્યા પછી થોડા સમય સુધી તેની નકલો બેકઅપમાં રહી શકે છે.",
    kn: "ಸೈನ್ ಇನ್‌ಗಳನ್ನು ಅವು ಕೊನೆಗೊಂಡ ಏಳು ದಿನಗಳ ನಂತರ ತೆಗೆದುಹಾಕಲಾಗುತ್ತದೆ. ಸದ್ಯಕ್ಕೆ ನಿಮ್ಮನ್ನು ಗುರುತಿಸುವ ಬೇರೆ ಯಾವುದನ್ನೂ ನಿಗದಿತ ವೇಳಾಪಟ್ಟಿಯ ಪ್ರಕಾರ ಅಳಿಸಲಾಗುವುದಿಲ್ಲ. ನೀವು ಸುದ್ದಿಪತ್ರವನ್ನು ನಿಲ್ಲಿಸಿದ ನಂತರವೂ ಸುದ್ದಿಪತ್ರದ ದಾಖಲೆಗಳು ಉಳಿಯುತ್ತವೆ; ಕೇಂದ್ರ ಅವುಗಳನ್ನು ಅಳಿಸುವವರೆಗೆ ಸಂದೇಶಗಳು ಉಳಿಯುತ್ತವೆ; ಕಾರ್ಯಕ್ರಮ ನೋಂದಣಿಗಳು ಅವುಗಳ ಕಾರ್ಯಕ್ರಮ ಇರುವವರೆಗೆ ಉಳಿಯುತ್ತವೆ; ಮತ್ತು ಚಟುವಟಿಕೆ ದಾಖಲೆ ಹಾಗೂ ವಿನಂತಿ ಲಾಗ್ ಅನ್ನು ಇರಿಸಿಕೊಳ್ಳಲಾಗುತ್ತದೆ. ಒಂದು ದಾಖಲೆಯನ್ನು ಅಳಿಸಿದ ನಂತರವೂ, ಅದರ ನಕಲುಗಳು ಕೆಲವು ಸಮಯದವರೆಗೆ ಬ್ಯಾಕಪ್‌ಗಳಲ್ಲಿ ಉಳಿಯಬಹುದು.",
    kok: "साइन इन सोंपल्या उपरांत सात दिसांनी तीं काडून उडयतात. सद्या तुमची वळख पटोवपी हेर कांयच थारायिल्ल्या वेळापत्रका प्रमाण काडून उडयनात. तुमी न्यूजलेटर बंद केल्या उपरांतूय न्यूजलेटराच्यो नोंदी उरतात; केंद्र संदेश काडून उडयना मेरेन ते उरतात; नोंदण्यो तांचो कार्यक्रम आसा मेरेन उरतात; आनी वावराची नोंदपटी आनी विनंती लॉग दवरतात. एखादी नोंद काडून उडयल्या उपरांतूय तिच्यो प्रती कांय वेळ बॅकअपांनी उरूंक शकतात.",
    ks: "سائن اِن چھِ ختم گژھنہٕ سَتھ دۄہ پتہٕ ہٹاونہٕ یِوان۔ وُنی چھُنہٕ تُہٕنٛز شناخت کرن وول بیٚیہِ کینٛہہ کُنہِ شیڈولس مطٲبق مِٹاونہٕ یِوان۔ تُہٕنٛدِ نیوز لیٹر بنٛد کرنہٕ پتہٕ چھِ نیوز لیٹرٕکؠ ریکارڈ روزان؛ پٲغام چھِ تیٚلہِ تام روزان ییٚلہِ تام مرکز تِم مِٹٲوِ نہٕ؛ رجسٹریشنہٕ چھےٚ تیٚلہِ تام روزان ییٚلہِ تام تِہٕنٛز تقریب روزِ؛ تہٕ سرگرمی ریکارڈ تہٕ درخواستن ہُنٛد لاگ چھِ تھاونہٕ یِوان۔ کُنہِ ریکارڈ مِٹاونہٕ پتہٕ ہیٚکن نقل کینٛہہ کالہٕ بیک اَپن منٛز روزِتھ۔",
    mai: "साइन इनकेँ ओकर समाप्त भेलाक सात दिन बाद हटा देल जाइत अछि। एखन अहाँक पहिचान करएवला आन किछु कोनो तय समय-सारणीक अनुसार नहि हटाओल जाइत अछि। अहाँक न्यूजलेटर बन्न कएलाक बादो न्यूजलेटरक अभिलेख बनल रहैत अछि; संदेश तखन धरि रहैत अछि जा धरि केंद्र ओकरा हटा नहि दैत अछि; पंजीकरण तखन धरि रहैत अछि जा धरि ओकर कार्यक्रम रहैत अछि; आ गतिविधि अभिलेख आ अनुरोध लॉग राखल जाइत अछि। कोनो अभिलेख हटाओल गेलाक बादो ओकर प्रति किछु समय धरि बैकअपमे रहि सकैत अछि।",
    ml: "സൈൻ ഇൻ സെഷനുകൾ അവസാനിച്ച് ഏഴു ദിവസത്തിനു ശേഷം നീക്കം ചെയ്യും. നിങ്ങളെ തിരിച്ചറിയുന്ന മറ്റൊന്നും നിലവിൽ സമയക്രമം അനുസരിച്ച് ഇല്ലാതാക്കുന്നില്ല. നിങ്ങൾ വാർത്താപത്രിക നിർത്തിയ ശേഷവും വാർത്താപത്രിക രേഖകൾ നിലനിൽക്കും; കേന്ദ്രം ഇല്ലാതാക്കുന്നതുവരെ സന്ദേശങ്ങൾ നിലനിൽക്കും; പരിപാടി രജിസ്ട്രേഷനുകൾ അവയുടെ പരിപാടി ഉള്ളിടത്തോളം കാലം നിലനിൽക്കും; പ്രവർത്തനങ്ങളുടെ രേഖയും അഭ്യർഥനാ ലോഗും സൂക്ഷിക്കുന്നു. ഒരു രേഖ ഇല്ലാതാക്കിയ ശേഷവും കുറച്ചു കാലത്തേക്ക് അതിന്റെ പകർപ്പുകൾ ബാക്കപ്പുകളിൽ ഉണ്ടായേക്കാം.",
    mni: "ꯁꯥꯏꯟ ꯏꯟꯁꯤꯡ ꯂꯣꯏꯔꯕꯗꯒꯤ ꯅꯨꯃꯤꯠ ꯇꯔꯦꯠꯀꯤ ꯃꯇꯨꯡꯗ ꯂꯧꯊꯣꯛꯀꯅꯤ꯫ ꯍꯧꯖꯤꯛꯇꯗꯤ ꯑꯗꯣꯝꯕꯨ ꯈꯪꯗꯣꯛꯄ ꯌꯥꯕ ꯑꯇꯣꯞꯄ ꯀꯔꯤꯁꯨ ꯃꯇꯝ ꯂꯦꯞꯂꯕ ꯃꯇꯨꯡ ꯏꯟꯅ ꯂꯧꯊꯣꯛꯇꯦ꯫ ꯑꯗꯣꯝꯅ ꯅ꯭ꯌꯨꯖꯂꯦꯇꯔ ꯊꯤꯡꯂꯕ ꯃꯇꯨꯡꯗꯁꯨ ꯅ꯭ꯌꯨꯖꯂꯦꯇꯔꯒꯤ ꯔꯦꯀꯣꯔꯗꯁꯤꯡ ꯂꯩꯔꯤ; ꯀꯦꯟꯗ꯭ꯔꯅ ꯂꯧꯊꯣꯛꯇ꯭ꯔꯤꯐꯥꯎꯕ ꯄꯥꯎꯖꯦꯜꯁꯤꯡ ꯂꯩꯔꯤ; ꯔꯦꯖꯤꯁ꯭ꯇ꯭ꯔꯦꯁꯟꯁꯤꯡ ꯃꯈꯣꯏꯒꯤ ꯊꯧꯔꯝ ꯂꯩꯔꯤꯕ ꯃꯇꯝ ꯐꯥꯎꯕ ꯂꯩꯔꯤ; ꯑꯃꯁꯨꯡ ꯊꯕꯛꯀꯤ ꯔꯦꯀꯣꯔꯗ ꯑꯃꯁꯨꯡ ꯍꯥꯏꯖꯕꯁꯤꯡꯒꯤ ꯂꯣꯒ ꯊꯝꯃꯤ꯫ ꯔꯦꯀꯣꯔꯗ ꯑꯃꯥ ꯂꯧꯊꯣꯛꯂꯕ ꯃꯇꯨꯡꯗꯁꯨ ꯃꯗꯨꯒꯤ ꯀꯣꯄꯤꯁꯤꯡ ꯃꯇꯝ ꯈꯔꯒꯤ ꯑꯣꯏꯅ ꯕꯦꯛꯑꯞꯁꯤꯡꯗ ꯂꯩꯔꯤꯕ ꯌꯥꯏ꯫",
    mr: "साइन इन संपल्यानंतर सात दिवसांनी ती काढून टाकली जातात. सध्या आपली ओळख पटवणारे इतर काहीही ठरावीक वेळापत्रकानुसार हटवले जात नाही. आपण न्यूजलेटर बंद केल्यानंतरही न्यूजलेटरच्या नोंदी राहतात; केंद्र संदेश हटवेपर्यंत ते राहतात; नोंदण्या त्यांचा कार्यक्रम असेपर्यंत राहतात; आणि क्रियाकलाप नोंदवही आणि विनंती लॉग ठेवले जातात. एखादी नोंद हटवल्यानंतरही तिच्या प्रती काही काळ बॅकअपमध्ये राहू शकतात.",
    ne: "साइन इनहरू सकिएको सात दिनपछि हटाइन्छन्। हाल तपाईंलाई चिनाउने अरू कुनै कुरा तोकिएको तालिकाअनुसार हटाइँदैन। न्यूजलेटरका अभिलेखहरू तपाईंले न्यूजलेटर बन्द गरेपछि पनि रहन्छन्; सन्देशहरू केन्द्रले नहटाएसम्म रहन्छन्; दर्ताहरू तिनको कार्यक्रम रहेसम्म रहन्छन्; र गतिविधि अभिलेख तथा अनुरोध लग राखिन्छन्। कुनै अभिलेख हटाइएपछि पनि त्यसका प्रतिहरू केही समयसम्म ब्याकअपमा रहन सक्छन्।",
    or: "ପ୍ରତ୍ୟେକ ସାଇନ୍ ଇନ୍ ଶେଷ ହେବାର ସାତ ଦିନ ପରେ ହଟାଇ ଦିଆଯାଏ। ବର୍ତ୍ତମାନ ଆପଣଙ୍କୁ ଚିହ୍ନଟ କରୁଥିବା ଅନ୍ୟ କିଛି ବି ନିର୍ଦ୍ଧାରିତ ସମୟସୂଚୀ ଅନୁସାରେ ଲିଭାଇ ଦିଆଯାଏ ନାହିଁ। ଆପଣ ନ୍ୟୁଜଲେଟର ବନ୍ଦ କରିବା ପରେ ମଧ୍ୟ ନ୍ୟୁଜଲେଟର ଅଭିଲେଖ ରହେ; କେନ୍ଦ୍ର ସେଗୁଡ଼ିକୁ ଲିଭାଇ ନ ଦେବା ପର୍ଯ୍ୟନ୍ତ ବାର୍ତ୍ତାଗୁଡ଼ିକ ରହେ; ସମ୍ପୃକ୍ତ କାର୍ଯ୍ୟକ୍ରମ ରହିବା ପର୍ଯ୍ୟନ୍ତ ପଞ୍ଜୀକରଣଗୁଡ଼ିକ ରହେ; ଏବଂ କାର୍ଯ୍ୟକଳାପ ଅଭିଲେଖ ଓ ଅନୁରୋଧ ପଞ୍ଜୀ ରଖାଯାଏ। କୌଣସି ଅଭିଲେଖ ଲିଭାଇ ଦିଆଯିବା ପରେ ମଧ୍ୟ କିଛି ସମୟ ପର୍ଯ୍ୟନ୍ତ ବ୍ୟାକଅପରେ ତାହାର ପ୍ରତିଲିପି ରହିପାରେ।",
    pa: "ਸਾਈਨ ਇਨ ਖ਼ਤਮ ਹੋਣ ਤੋਂ ਸੱਤ ਦਿਨ ਬਾਅਦ ਹਟਾ ਦਿੱਤੇ ਜਾਂਦੇ ਹਨ। ਇਸ ਸਮੇਂ ਤੁਹਾਡੀ ਪਛਾਣ ਕਰਾਉਣ ਵਾਲੀ ਹੋਰ ਕੋਈ ਵੀ ਚੀਜ਼ ਕਿਸੇ ਤੈਅ ਸਮਾਂ-ਸਾਰਣੀ ਅਨੁਸਾਰ ਨਹੀਂ ਹਟਾਈ ਜਾਂਦੀ। ਤੁਹਾਡੇ ਵੱਲੋਂ ਨਿਊਜ਼ਲੈਟਰ ਬੰਦ ਕਰਨ ਤੋਂ ਬਾਅਦ ਨਿਊਜ਼ਲੈਟਰ ਦੇ ਰਿਕਾਰਡ ਰਹਿੰਦੇ ਹਨ; ਸੁਨੇਹੇ ਉਦੋਂ ਤੱਕ ਰਹਿੰਦੇ ਹਨ ਜਦੋਂ ਤੱਕ ਕੇਂਦਰ ਉਨ੍ਹਾਂ ਨੂੰ ਹਟਾ ਨਹੀਂ ਦਿੰਦਾ; ਰਜਿਸਟ੍ਰੇਸ਼ਨਾਂ ਉਦੋਂ ਤੱਕ ਰਹਿੰਦੀਆਂ ਹਨ ਜਦੋਂ ਤੱਕ ਉਨ੍ਹਾਂ ਦਾ ਸਮਾਗਮ ਰਹਿੰਦਾ ਹੈ; ਅਤੇ ਸਰਗਰਮੀ ਰਿਕਾਰਡ ਅਤੇ ਬੇਨਤੀ ਲੌਗ ਰੱਖੇ ਜਾਂਦੇ ਹਨ। ਕਿਸੇ ਰਿਕਾਰਡ ਨੂੰ ਹਟਾਏ ਜਾਣ ਤੋਂ ਬਾਅਦ ਕੁਝ ਸਮੇਂ ਲਈ ਉਸ ਦੀਆਂ ਕਾਪੀਆਂ ਬੈਕਅੱਪਾਂ ਵਿੱਚ ਰਹਿ ਸਕਦੀਆਂ ਹਨ।",
    sa: "प्रवेशाः स्वसमाप्तेः सप्तदिनानन्तरम् अपाक्रियन्ते। अधुना येन भवान् अभिज्ञायेत तादृशम् अन्यत् किमपि नियत-कालानुसारं न अपाक्रियते। वार्तापत्रस्य अभिलेखाः भवतः वार्तापत्र-स्थगनानन्तरम् अपि तिष्ठन्ति; सन्देशाः यावत् केन्द्रं तान् न अपाकरोति तावत् तिष्ठन्ति; पञ्जीकरणानि यावत् तेषां कार्यक्रमः तिष्ठति तावत् तिष्ठन्ति; क्रियाकलाप-अभिलेखः याचना-पञ्जिका च रक्ष्येते। कस्यचित् अभिलेखस्य अपाकरणानन्तरम् अपि तस्य प्रतिलिपयः कञ्चित् कालं सुरक्षा-प्रतिलिपिषु स्थातुं शक्नुवन्ति।",
    sat: "ᱵᱚᱞᱚᱜᱠᱚ ᱪᱟᱵᱟ ᱠᱷᱟᱱ ᱮᱭᱟᱭ ᱢᱟᱦᱟᱸ ᱛᱟᱭᱚᱢ ᱚᱪᱚᱜᱚᱜᱼᱟ᱾ ᱱᱤᱛ ᱫᱚ ᱟᱢ ᱚᱠᱚᱭ ᱠᱟᱱᱟᱢ, ᱚᱱᱟ ᱵᱟᱰᱟᱭᱚᱜ ᱠᱟᱱ ᱮᱴᱟᱜ ᱡᱟᱦᱟᱸ ᱦᱚᱸ ᱡᱤᱱᱤᱥ ᱴᱷᱤᱠ ᱚᱠᱛᱮ ᱨᱮ ᱵᱟᱝ ᱢᱮᱴᱟᱣ ᱦᱩᱭᱩᱜᱼᱟ᱾ ᱟᱢ ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱵᱚᱸᱫᱚ ᱛᱟᱭᱚᱢ ᱦᱚᱸ ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱨᱮᱭᱟᱜ ᱨᱮᱠᱟᱸᱰᱠᱚ ᱛᱟᱦᱮᱸᱱᱟ; ᱥᱮᱱᱴᱟᱨ ᱢᱮᱴᱟᱣ ᱦᱟᱹᱵᱤᱡ ᱠᱷᱚᱵᱚᱨᱠᱚ ᱛᱟᱦᱮᱸᱱᱟ; ᱨᱮᱡᱤᱥᱴᱨᱮᱥᱚᱱᱠᱚ ᱫᱚ ᱚᱱᱟᱠᱚ ᱨᱮᱭᱟᱜ ᱜᱷᱚᱴᱚᱱᱟ ᱛᱟᱦᱮᱸ ᱦᱟᱹᱵᱤᱡ ᱛᱟᱦᱮᱸᱱᱟ; ᱟᱨ ᱠᱟᱹᱢᱤ ᱨᱮᱠᱟᱸᱰ ᱟᱨ ᱠᱩᱞᱤ ᱞᱚᱜᱽ ᱫᱚᱦᱚᱜᱼᱟ᱾ ᱨᱮᱠᱟᱸᱰ ᱢᱮᱴᱟᱣ ᱦᱩᱭ ᱛᱟᱭᱚᱢ ᱦᱚᱸ ᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱱᱚᱠᱚᱞᱠᱚ ᱛᱤᱱᱟᱹᱜ ᱚᱠᱛᱮ ᱦᱟᱹᱵᱤᱡ ᱵᱮᱠᱟᱯ ᱨᱮ ᱛᱟᱦᱮᱸ ᱫᱟᱲᱮᱭᱟᱜᱼᱟ᱾",
    sd: "سائن ان ختم ٿيڻ کان ست ڏينهن پوءِ هٽايا وڃن ٿا. هن وقت توهان جي سڃاڻپ ڪرائيندڙ ٻي ڪا به شيءِ مقرر وقت تي حذف نٿي ڪئي وڃي. نيوز ليٽر جا رڪارڊ توهان جي نيوز ليٽر بند ڪرڻ کان پوءِ به رهن ٿا؛ پيغام تيستائين رهن ٿا جيستائين مرڪز انهن کي حذف نه ڪري؛ رجسٽريشن تيستائين رهن ٿيون جيستائين انهن جي تقريب رهي ٿي؛ ۽ سرگرمين جو رڪارڊ ۽ درخواستن جو لاگ رکيا وڃن ٿا. ڪنهن رڪارڊ جي حذف ٿيڻ کان پوءِ به ان جون ڪاپيون ڪجھ عرصي تائين بيڪ اپ ۾ رهي سگھن ٿيون.",
    ta: "உள்நுழைவுகள் முடிந்து ஏழு நாட்களுக்குப் பிறகு நீக்கப்படுகின்றன. தற்போது, உங்களை அடையாளம் காட்டும் வேறு எதுவும் கால அட்டவணைப்படி நீக்கப்படுவதில்லை. நீங்கள் செய்தி மடலை நிறுத்திய பிறகும் செய்தி மடல் தொடர்பான பதிவுகள் இருக்கும்; மையம் அவற்றை நீக்கும் வரை செய்திகள் இருக்கும்; நிகழ்வுப் பதிவுகள் அவற்றின் நிகழ்வு இருக்கும் வரை இருக்கும்; செயல்பாட்டுப் பதிவேடும் கோரிக்கைக் குறிப்பேடும் வைத்திருக்கப்படுகின்றன. ஒரு பதிவு நீக்கப்பட்ட பிறகும், அதன் நகல்கள் சிறிது காலம் காப்புப் பிரதிகளில் இருக்கக்கூடும்.",
    te: "సైన్ ఇన్‌లు ముగిసిన ఏడు రోజుల తర్వాత తొలగించబడతాయి. ప్రస్తుతం, మిమ్మల్ని గుర్తించగల మరేదీ నిర్ణీత షెడ్యూల్ ప్రకారం తొలగించబడదు. మీరు వార్తాలేఖను ఆపివేసిన తర్వాత కూడా వార్తాలేఖ రికార్డులు ఉంటాయి; కేంద్రం తొలగించే వరకు సందేశాలు ఉంటాయి; కార్యక్రమ నమోదులు వాటి కార్యక్రమం ఉన్నంత కాలం ఉంటాయి; కార్యకలాపాల రికార్డు, అభ్యర్థనల లాగ్ ఉంచబడతాయి. ఒక రికార్డు తొలగించబడిన తర్వాత కూడా, దాని కాపీలు కొంత కాలం బ్యాకప్‌లలో ఉండవచ్చు.",
    ur: "سائن ان ختم ہونے کے سات دن بعد ہٹا دیے جاتے ہیں۔ فی الحال آپ کی شناخت کرنے والی کوئی اور چیز طے شدہ وقت پر حذف نہیں کی جاتی۔ نیوز لیٹر کے ریکارڈ آپ کے نیوز لیٹر بند کرنے کے بعد بھی رہتے ہیں؛ پیغامات اس وقت تک رہتے ہیں جب تک مرکز انہیں حذف نہ کرے؛ اندراج اس وقت تک رہتے ہیں جب تک ان کی تقریب رہتی ہے؛ اور سرگرمی کا ریکارڈ اور درخواستوں کا لاگ رکھے جاتے ہیں۔ کسی ریکارڈ کے حذف ہونے کے بعد بھی اس کی نقلیں کچھ عرصے تک بیک اپ میں رہ سکتی ہیں۔"
  },
  "Your rights": {
    as: "আপোনাৰ অধিকাৰ",
    brx: "नोंथांनि मोनथाइफोर",
    doi: "तुंदे अधिकार",
    gu: "તમારા અધિકારો",
    kn: "ನಿಮ್ಮ ಹಕ್ಕುಗಳು",
    kok: "तुमचे अधिकार",
    ks: "تُہٕنٛدؠ حقوق",
    mai: "अहाँक अधिकार",
    ml: "നിങ്ങളുടെ അവകാശങ്ങൾ",
    mni: "ꯑꯗꯣꯝꯒꯤ ꯍꯛꯁꯤꯡ",
    mr: "आपले अधिकार",
    ne: "तपाईंका अधिकारहरू",
    or: "ଆପଣଙ୍କ ଅଧିକାର",
    pa: "ਤੁਹਾਡੇ ਅਧਿਕਾਰ",
    sa: "भवतः अधिकाराः",
    sat: "ᱟᱢᱟᱜ ᱟᱹᱭᱫᱟᱹᱨᱤᱠᱚ",
    sd: "توهان جا حق",
    ta: "உங்கள் உரிமைகள்",
    te: "మీ హక్కులు",
    ur: "آپ کے حقوق"
  },
  "The Centre handles personal data under India's Digital Personal Data Protection Act, 2023. The newsletter relies on your consent, which you can withdraw at any time with the link in any issue. Messages and registrations are used for the purpose you gave them for. Editors' details and the security records are kept for the Centre's work and to keep the site safe.": {
    as: "কেন্দ্ৰই ভাৰতৰ ডিজিটেল ব্যক্তিগত তথ্য সুৰক্ষা অধিনিয়ম, 2023 (Digital Personal Data Protection Act, 2023) অনুসৰি ব্যক্তিগত তথ্য পৰিচালনা কৰে। নিউজলেটাৰ আপোনাৰ সন্মতিৰ ওপৰত নিৰ্ভৰ কৰে, যিটো আপুনি যিকোনো সংখ্যাত থকা লিংকেৰে যিকোনো সময়তে প্ৰত্যাহাৰ কৰিব পাৰে। বাৰ্তা আৰু পঞ্জীয়নবোৰ আপুনি যি উদ্দেশ্যৰ বাবে দিছিল, সেই উদ্দেশ্যৰ বাবে ব্যৱহাৰ কৰা হয়। সম্পাদকসকলৰ বিৱৰণ আৰু নিৰাপত্তাৰ অভিলেখবোৰ কেন্দ্ৰৰ কামৰ বাবে আৰু ৱেবছাইটটো সুৰক্ষিত ৰাখিবলৈ ৰখা হয়।",
    brx: "मिरुआ भारतनि डिजिटाल गावारि डेटा संरैखाथि नेम, 2023 (Digital Personal Data Protection Act, 2023) नि बादियै गावारि डेटा सामलायो। खौरां लाइजामआ नोंथांनि रादाइनि सायाव सोनारो, आरो जायखि खौरां लाइजामनि लिंकजों नोंथांआ बेखौ जेब्लाबो बोखारफिन्नो हायो। लाइजाम आरो रेबथुमनायफोरखौ, नोंथांआ बेफोरखौ जाय थांखिनि थाखाय होदों, बै थांखिनि थाखाय बाहायजायो। सुजुगिरिफोरनि गुदि-खिथा आरो रैखाथिनि रेबगान्थिफोरखौ मिरुनि खामानिनि थाखाय आरो वेबसाइटखौ खैफोद गैयै लाखिनो लाखिजायो।",
    doi: "केंदर भारत दे डिजिटल निजी डेटा संरक्षण अधिनियम, 2023 (Digital Personal Data Protection Act, 2023) दे तैह्त निजी डेटा दा प्रबंध करदा ऐ। न्यूजलैटर तुंदी सैह्‌मती पर टिके दा ऐ, जिसगी तुस कुसै बी अंक दे लिंक कन्नै कदें बी बापस लेई सकदे ओ। सनेहे ते पंजीकरण उस मकसद लेई बरते जंदे न जिस लेई तुसें एह् दित्ते हे। संपादकें दा ब्यौरा ते सुरक्षा रिकार्ड केंदर दे कम्म लेई ते साइट गी सुरक्षत रक्खने लेई रक्खे जंदे न।",
    gu: "કેન્દ્ર ભારતના ડિજિટલ વ્યક્તિગત ડેટા સંરક્ષણ અધિનિયમ, 2023 (Digital Personal Data Protection Act, 2023) હેઠળ વ્યક્તિગત ડેટા સંભાળે છે. ન્યૂઝલેટર તમારી સંમતિ પર આધારિત છે, જે તમે કોઈ પણ અંકમાંની લિંક વડે ગમે ત્યારે પાછી ખેંચી શકો છો. સંદેશા અને નોંધણીઓનો ઉપયોગ તમે જે હેતુ માટે આપ્યાં હોય તે હેતુ માટે થાય છે. સંપાદકોની વિગતો અને સુરક્ષા અભિલેખો કેન્દ્રના કાર્ય માટે અને સાઇટને સુરક્ષિત રાખવા માટે રાખવામાં આવે છે.",
    kn: "ಕೇಂದ್ರವು ಭಾರತದ ಡಿಜಿಟಲ್ ವೈಯಕ್ತಿಕ ದತ್ತಾಂಶ ಸಂರಕ್ಷಣಾ ಅಧಿನಿಯಮ, 2023ರ (Digital Personal Data Protection Act, 2023) ಅಡಿಯಲ್ಲಿ ವೈಯಕ್ತಿಕ ದತ್ತಾಂಶವನ್ನು ನಿರ್ವಹಿಸುತ್ತದೆ. ಸುದ್ದಿಪತ್ರವು ನಿಮ್ಮ ಸಮ್ಮತಿಯನ್ನು ಆಧರಿಸಿದೆ; ಯಾವುದೇ ಸಂಚಿಕೆಯಲ್ಲಿರುವ ಲಿಂಕ್ ಮೂಲಕ ನೀವು ಯಾವಾಗ ಬೇಕಾದರೂ ಈ ಸಮ್ಮತಿಯನ್ನು ಹಿಂಪಡೆಯಬಹುದು. ಸಂದೇಶಗಳನ್ನು ಮತ್ತು ಕಾರ್ಯಕ್ರಮ ನೋಂದಣಿಗಳನ್ನು, ನೀವು ಅವುಗಳನ್ನು ಯಾವ ಉದ್ದೇಶಕ್ಕಾಗಿ ನೀಡಿದ್ದೀರೋ ಆ ಉದ್ದೇಶಕ್ಕಾಗಿ ಬಳಸಲಾಗುತ್ತದೆ. ಸಂಪಾದಕರ ವಿವರಗಳನ್ನು ಮತ್ತು ಭದ್ರತಾ ದಾಖಲೆಗಳನ್ನು ಕೇಂದ್ರದ ಕೆಲಸಕ್ಕಾಗಿ ಹಾಗೂ ಜಾಲತಾಣವನ್ನು ಸುರಕ್ಷಿತವಾಗಿಡಲು ಇರಿಸಿಕೊಳ್ಳಲಾಗುತ್ತದೆ.",
    kok: "केंद्र भारताचो डिजिटल वैयक्तीक डेटा संरक्षण कायदो, 2023 (Digital Personal Data Protection Act, 2023) हाचे खाला वैयक्तीक डेटा सांबाळटा. न्यूजलेटर तुमच्या सम्मतीचेर आदारीत आसा, जी तुमी खंयच्याय अंकांतल्या लिंके वरवीं केन्नाय परत घेवंक शकतात. संदेश आनी नोंदण्यो तुमी ज्या उद्देशा खातीर दिल्यात ताचे खातीर वापरतात. संपादकांचो तपशील आनी सुरक्षेच्यो नोंदी केंद्राच्या कामा खातीर आनी संकेतथळ सुरक्षीत दवरपा खातीर दवरतात.",
    ks: "مرکز چھُ شخصی ڈیٹا ہندوستانٕکِس ڈیجیٹل شخصی ڈیٹا تحفظ ایکٹ، 2023 (Digital Personal Data Protection Act, 2023) تحت سنبھالان۔ نیوز لیٹر چھُ تُہٕنٛزِ رضامندی پؠٹھ مبنی، یۄس تُہؠ کُنہِ تہِ وِزِ کُنہِ تہِ شمارس منٛز موجود لِنکہِ سٟتؠ واپس ہیٚکِو ہیٚتھ۔ پٲغام تہٕ رجسٹریشنہٕ چھِ تتھ مقصدس خٲطرٕ استعمال کرنہٕ یِوان یتھ خٲطرٕ تۄہہ یِم دِتمٕتؠ چھِو۔ ایڈیٹرن ہٕنٛزٕ تفصیلات تہٕ سیکورٹی ریکارڈ چھِ مرکزٕچہِ کامہِ خٲطرٕ تہٕ سایٹ محفوظ تھاونہٕ خٲطرٕ تھاونہٕ یِوان۔",
    mai: "केंद्र भारतक डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 (Digital Personal Data Protection Act, 2023) क अधीन व्यक्तिगत डेटा सम्हारैत अछि। न्यूजलेटर अहाँक सहमति पर आधारित अछि, जे अहाँ कोनो अंकमे देल लिंकसँ कखनो वापस लऽ सकैत छी। संदेश आ पंजीकरणक उपयोग ओहि उद्देश्यक लेल होइत अछि जाहि लेल अहाँ ओकरा देने रही। संपादकक विवरण आ सुरक्षा अभिलेख केंद्रक काजक लेल आ साइटकेँ सुरक्षित रखबाक लेल राखल जाइत अछि।",
    ml: "ഇന്ത്യയുടെ 2023-ലെ ഡിജിറ്റൽ വ്യക്തിഗത ഡേറ്റ സംരക്ഷണ ആക്റ്റ് (Digital Personal Data Protection Act, 2023) പ്രകാരമാണ് കേന്ദ്രം വ്യക്തിഗത ഡേറ്റ കൈകാര്യം ചെയ്യുന്നത്. വാർത്താപത്രിക നിങ്ങളുടെ സമ്മതത്തെ ആശ്രയിക്കുന്നു; ഏതു ലക്കത്തിലുമുള്ള ലിങ്ക് ഉപയോഗിച്ച് എപ്പോൾ വേണമെങ്കിലും നിങ്ങൾക്ക് ആ സമ്മതം പിൻവലിക്കാം. സന്ദേശങ്ങളും പരിപാടി രജിസ്ട്രേഷനുകളും നിങ്ങൾ അവ നൽകിയ ഉദ്ദേശ്യത്തിനായി ഉപയോഗിക്കുന്നു. എഡിറ്റർമാരുടെ വിവരങ്ങളും സുരക്ഷാ രേഖകളും കേന്ദ്രത്തിന്റെ പ്രവർത്തനത്തിനും വെബ്സൈറ്റ് സുരക്ഷിതമായി നിലനിർത്താനുമായി സൂക്ഷിക്കുന്നു.",
    mni: "ꯀꯦꯟꯗ꯭ꯔꯅ ꯚꯥꯔꯠꯀꯤ ꯗꯤꯖꯤꯇꯦꯜ ꯃꯁꯥꯒꯤ ꯗꯦꯇꯥ ꯉꯥꯛꯁꯦꯟꯕ ꯑꯦꯛꯠ, 2023 (Digital Personal Data Protection Act, 2023) ꯃꯇꯨꯡ ꯏꯟꯅ ꯃꯤꯑꯣꯏꯁꯤꯡꯒꯤ ꯃꯁꯥꯒꯤ ꯗꯦꯇꯥ ꯌꯦꯡꯁꯤꯜꯂꯤ꯫ ꯅ꯭ꯌꯨꯖꯂꯦꯇꯔ ꯑꯁꯤ ꯑꯗꯣꯝꯒꯤ ꯌꯥꯅꯕꯗ ꯌꯨꯝꯐꯝ ꯑꯣꯏꯔꯤ, ꯑꯃꯁꯨꯡ ꯑꯗꯣꯝꯅ ꯌꯥꯅꯕ ꯑꯗꯨ ꯏꯁꯨ ꯑꯃꯍꯦꯛꯇꯗ ꯂꯩꯕ ꯂꯤꯉ꯭ꯛꯅ ꯃꯇꯝ ꯑꯃꯍꯦꯛꯇꯗ ꯂꯧꯊꯣꯛꯄ ꯌꯥꯏ꯫ ꯄꯥꯎꯖꯦꯜꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯔꯦꯖꯤꯁ꯭ꯇ꯭ꯔꯦꯁꯟꯁꯤꯡ ꯑꯗꯣꯝꯅ ꯃꯈꯣꯏꯕꯨ ꯄꯤꯈꯤꯕ ꯄꯥꯟꯗꯝ ꯑꯗꯨꯒꯤꯗꯃꯛ ꯁꯤꯖꯤꯟꯅꯩ꯫ ꯑꯦꯗꯤꯇꯔꯁꯤꯡꯒꯤ ꯑꯀꯨꯞꯄ ꯃꯔꯣꯜꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯉꯥꯛꯁꯦꯟꯕꯒꯤ ꯔꯦꯀꯣꯔꯗꯁꯤꯡ ꯀꯦꯟꯗ꯭ꯔꯒꯤ ꯊꯕꯛꯀꯤꯗꯃꯛ ꯑꯃꯁꯨꯡ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤ ꯉꯥꯛꯁꯦꯟꯅꯕ ꯊꯝꯃꯤ꯫",
    mr: "केंद्र भारताच्या डिजिटल वैयक्तिक डेटा संरक्षण अधिनियम, 2023 (Digital Personal Data Protection Act, 2023) अंतर्गत वैयक्तिक डेटा हाताळते. न्यूजलेटर आपल्या संमतीवर अवलंबून आहे, आणि ती आपण कोणत्याही अंकातील लिंकद्वारे केव्हाही मागे घेऊ शकता. संदेश आणि नोंदण्या आपण ज्या उद्देशासाठी दिल्या त्या उद्देशासाठी वापरल्या जातात. संपादकांचे तपशील आणि सुरक्षा नोंदी केंद्राच्या कामासाठी आणि संकेतस्थळ सुरक्षित ठेवण्यासाठी ठेवल्या जातात.",
    ne: "केन्द्रले भारतको डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 (Digital Personal Data Protection Act, 2023) अन्तर्गत व्यक्तिगत डेटा सम्हाल्छ। न्यूजलेटर तपाईंको सहमतिमा आधारित छ, जुन तपाईं कुनै पनि अङ्कमा रहेको लिङ्कबाट जुनसुकै बेला फिर्ता लिन सक्नुहुन्छ। सन्देश र दर्ताहरू तपाईंले जुन उद्देश्यका लागि दिनुभएको थियो, त्यसका लागि प्रयोग गरिन्छन्। सम्पादकहरूको विवरण र सुरक्षा अभिलेखहरू केन्द्रको कामका लागि र वेबसाइटलाई सुरक्षित राख्न राखिन्छन्।",
    or: "କେନ୍ଦ୍ର ଭାରତର ଡିଜିଟାଲ ବ୍ୟକ୍ତିଗତ ତଥ୍ୟ ସୁରକ୍ଷା ଅଧିନିୟମ, 2023 (Digital Personal Data Protection Act, 2023) ଅନୁସାରେ ବ୍ୟକ୍ତିଗତ ତଥ୍ୟ ପରିଚାଳନା କରେ। ନ୍ୟୁଜଲେଟର ଆପଣଙ୍କ ସମ୍ମତି ଉପରେ ନିର୍ଭର କରେ, ଯାହା ଆପଣ ଯେକୌଣସି ସଂଖ୍ୟାରେ ଥିବା ଲିଙ୍କ ମାଧ୍ୟମରେ ଯେକୌଣସି ସମୟରେ ପ୍ରତ୍ୟାହାର କରିପାରିବେ। ବାର୍ତ୍ତା ଓ ପଞ୍ଜୀକରଣ ଆପଣ ଯେଉଁ ଉଦ୍ଦେଶ୍ୟରେ ଦେଇଥିଲେ, ସେହି ଉଦ୍ଦେଶ୍ୟରେ ବ୍ୟବହୃତ ହୁଏ। ସମ୍ପାଦକମାନଙ୍କ ବିବରଣୀ ଏବଂ ନିରାପତ୍ତା ଅଭିଲେଖଗୁଡ଼ିକ କେନ୍ଦ୍ରର କାମ ପାଇଁ ଏବଂ ୱେବସାଇଟକୁ ସୁରକ୍ଷିତ ରଖିବା ପାଇଁ ରଖାଯାଏ।",
    pa: "ਕੇਂਦਰ ਭਾਰਤ ਦੇ ਡਿਜੀਟਲ ਨਿੱਜੀ ਡਾਟਾ ਹਿਫ਼ਾਜ਼ਤ ਐਕਟ, 2023 (Digital Personal Data Protection Act, 2023) ਅਧੀਨ ਨਿੱਜੀ ਡਾਟਾ ਸੰਭਾਲਦਾ ਹੈ। ਨਿਊਜ਼ਲੈਟਰ ਤੁਹਾਡੀ ਸਹਿਮਤੀ ’ਤੇ ਆਧਾਰਿਤ ਹੈ, ਜਿਸ ਨੂੰ ਤੁਸੀਂ ਕਿਸੇ ਵੀ ਅੰਕ ਵਿਚਲੇ ਲਿੰਕ ਨਾਲ ਕਿਸੇ ਵੀ ਸਮੇਂ ਵਾਪਸ ਲੈ ਸਕਦੇ ਹੋ। ਸੁਨੇਹਿਆਂ ਅਤੇ ਰਜਿਸਟ੍ਰੇਸ਼ਨਾਂ ਦੀ ਵਰਤੋਂ ਉਸ ਮਕਸਦ ਲਈ ਕੀਤੀ ਜਾਂਦੀ ਹੈ ਜਿਸ ਲਈ ਤੁਸੀਂ ਇਹ ਦਿੱਤੇ ਸਨ। ਸੰਪਾਦਕਾਂ ਦੇ ਵੇਰਵੇ ਅਤੇ ਸੁਰੱਖਿਆ ਰਿਕਾਰਡ ਕੇਂਦਰ ਦੇ ਕੰਮ ਲਈ ਅਤੇ ਸਾਈਟ ਨੂੰ ਸੁਰੱਖਿਅਤ ਰੱਖਣ ਲਈ ਰੱਖੇ ਜਾਂਦੇ ਹਨ।",
    sa: "केन्द्रं भारतस्य डिजिटल्-वैयक्तिक-दत्तांश-संरक्षण-अधिनियमः, 2023 (Digital Personal Data Protection Act, 2023) इत्यस्य अधीनं वैयक्तिक-दत्तांशं व्यवहरति। वार्तापत्रं भवतः सम्मतौ आश्रितम्, यां भवान् कस्यापि अङ्कस्य लिङ्केन कस्मिन्नपि समये प्रत्याहर्तुं शक्नोति। सन्देशाः पञ्जीकरणानि च यस्मै प्रयोजनाय भवता दत्तानि, तस्मै उपयुज्यन्ते। सम्पादकानां विवरणं सुरक्षा-अभिलेखाः च केन्द्रस्य कार्याय जालस्थानस्य सुरक्षायै च रक्ष्यन्ते।",
    sat: "ᱥᱮᱱᱴᱟᱨ ᱫᱚ ᱵᱷᱟᱨᱚᱛ ᱨᱮᱭᱟᱜ ᱰᱤᱡᱤᱴᱟᱞ ᱰᱟᱰᱦᱟ ᱰᱟᱴᱟ ᱨᱩᱠᱷᱤᱭᱟᱹ ᱚᱫᱷᱤᱱᱤᱭᱚᱢ, 2023 (Digital Personal Data Protection Act, 2023) ᱞᱮᱠᱟᱛᱮ ᱰᱟᱰᱦᱟ ᱰᱟᱴᱟ ᱥᱟᱢᱵᱽᱲᱟᱣᱟᱭ᱾ ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱫᱚ ᱟᱢᱟᱜ ᱠᱩᱥᱤ ᱨᱮᱭᱟᱜ ᱯᱷᱮᱰᱟᱛ ᱨᱮ ᱪᱟᱞᱟᱜᱼᱟ; ᱡᱟᱦᱟᱸ ᱢᱤᱫ ᱦᱚᱸ ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱨᱮ ᱢᱮᱱᱟᱜ ᱡᱚᱱᱚᱲ ᱛᱮ ᱟᱢ ᱡᱟᱦᱟᱸ ᱚᱠᱛᱮ ᱦᱚᱸ ᱚᱱᱟ ᱠᱩᱥᱤ ᱨᱩᱣᱟᱹᱲ ᱤᱫᱤ ᱫᱟᱲᱮᱭᱟᱜᱼᱟᱢ᱾ ᱠᱷᱚᱵᱚᱨᱠᱚ ᱟᱨ ᱨᱮᱡᱤᱥᱴᱨᱮᱥᱚᱱᱠᱚ ᱫᱚ ᱟᱢ ᱡᱟᱦᱟᱸ ᱡᱚᱥ ᱞᱟᱹᱜᱤᱫ ᱮᱢ ᱞᱮᱫᱟᱢ, ᱚᱱᱟ ᱡᱚᱥ ᱞᱟᱹᱜᱤᱫ ᱵᱮᱵᱷᱟᱨᱚᱜᱼᱟ᱾ ᱥᱟᱯᱲᱟᱣᱤᱡᱠᱚᱣᱟᱜ ᱵᱤᱵᱨᱚᱬ ᱟᱨ ᱨᱩᱠᱷᱤᱭᱟᱹ ᱨᱮᱠᱟᱸᱰᱠᱚ ᱫᱚ ᱥᱮᱱᱴᱟᱨ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱢᱤ ᱞᱟᱹᱜᱤᱫ ᱟᱨ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱨᱩᱠᱷᱤᱭᱟᱹ ᱨᱮ ᱫᱚᱦᱚ ᱞᱟᱹᱜᱤᱫ ᱫᱚᱦᱚᱜᱼᱟ᱾",
    sd: "مرڪز ذاتي ڊيٽا کي ڀارت جي ڊجيٽل ذاتي ڊيٽا جي بچاءَ جي قانون، 2023 (Digital Personal Data Protection Act, 2023) هيٺ سنڀالي ٿو. نيوز ليٽر توهان جي رضامنديءَ تي ٻڌل آهي، جيڪا توهان ڪنهن به شماري ۾ موجود لنڪ ذريعي ڪنهن به وقت واپس وٺي سگھو ٿا. پيغام ۽ رجسٽريشن ان مقصد لاءِ استعمال ڪيا وڃن ٿا جنهن لاءِ توهان اهي ڏنا هئا. ايڊيٽرن جا تفصيل ۽ حفاظتي رڪارڊ مرڪز جي ڪم لاءِ ۽ سائيٽ کي محفوظ رکڻ لاءِ رکيا وڃن ٿا.",
    ta: "மையம், இந்தியாவின் டிஜிட்டல் தனிநபர் தரவுப் பாதுகாப்புச் சட்டம், 2023-இன் (Digital Personal Data Protection Act, 2023) கீழ் தனிப்பட்ட தரவைக் கையாள்கிறது. செய்தி மடல் உங்கள் ஒப்புதலை அடிப்படையாகக் கொண்டது; எந்த இதழிலும் உள்ள இணைப்பைக் கொண்டு எந்த நேரத்திலும் அந்த ஒப்புதலை நீங்கள் திரும்பப் பெறலாம். செய்திகளும் நிகழ்வுப் பதிவுகளும், நீங்கள் எந்த நோக்கத்துக்காக அவற்றை அளித்தீர்களோ அந்த நோக்கத்துக்குப் பயன்படுத்தப்படுகின்றன. தொகுப்பாளர்களின் விவரங்களும் பாதுகாப்புப் பதிவுகளும், மையத்தின் பணிக்காகவும் தளத்தைப் பாதுகாப்பாக வைத்திருக்கவும் வைத்திருக்கப்படுகின்றன.",
    te: "కేంద్రం భారతదేశ డిజిటల్ వ్యక్తిగత డేటా రక్షణ చట్టం, 2023 (Digital Personal Data Protection Act, 2023) కింద వ్యక్తిగత డేటాను నిర్వహిస్తుంది. వార్తాలేఖ మీ సమ్మతిపై ఆధారపడి ఉంటుంది; ఏ సంచికలోని లింక్‌తోనైనా ఎప్పుడైనా మీరు ఆ సమ్మతిని ఉపసంహరించుకోవచ్చు. సందేశాలను, కార్యక్రమ నమోదులను మీరు వాటిని ఏ ఉద్దేశంతో ఇచ్చారో ఆ ఉద్దేశం కోసం ఉపయోగిస్తారు. సంపాదకుల వివరాలను, భద్రతా రికార్డులను కేంద్రం పని కోసం, వెబ్‌సైట్‌ను సురక్షితంగా ఉంచడం కోసం ఉంచుతారు.",
    ur: "مرکز ذاتی ڈیٹا کو ہندوستان کے ڈیجیٹل ذاتی ڈیٹا تحفظ ایکٹ، 2023 (Digital Personal Data Protection Act, 2023) کے تحت سنبھالتا ہے۔ نیوز لیٹر آپ کی رضامندی پر مبنی ہے، جسے آپ کسی بھی شمارے میں موجود لنک کے ذریعے کسی بھی وقت واپس لے سکتے ہیں۔ پیغامات اور اندراج اس مقصد کے لیے استعمال کیے جاتے ہیں جس کے لیے آپ نے انہیں دیا تھا۔ مدیران کی تفصیلات اور حفاظتی ریکارڈ مرکز کے کام کے لیے اور سائٹ کو محفوظ رکھنے کے لیے رکھے جاتے ہیں۔"
  },
  "You can ask the Centre:": {
    as: "আপুনি কেন্দ্ৰক অনুৰোধ কৰিব পাৰে:",
    brx: "नोंथांआ मिरुखौ सोंनो हायो:",
    doi: "तुस केंदर कोला मंगी सकदे ओ:",
    gu: "તમે કેન્દ્ર પાસે માગી શકો છો કે:",
    kn: "ನೀವು ಕೇಂದ್ರವನ್ನು ಹೀಗೆ ಕೋರಬಹುದು:",
    kok: "तुमी केंद्रा कडेन फुडल्यो विनंत्यो करूंक शकतात:",
    ks: "تُہؠ ہیٚکِو مرکزس درخواست کٔرِتھ:",
    mai: "अहाँ केंद्रसँ अनुरोध कऽ सकैत छी:",
    ml: "നിങ്ങൾക്ക് കേന്ദ്രത്തോട് ആവശ്യപ്പെടാം:",
    mni: "ꯑꯗꯣꯝꯅ ꯀꯦꯟꯗ꯭ꯔꯗ ꯍꯥꯏꯖꯕ ꯌꯥꯏ:",
    mr: "आपण केंद्राकडे पुढील विनंत्या करू शकता:",
    ne: "तपाईं केन्द्रसँग अनुरोध गर्न सक्नुहुन्छ:",
    or: "ଆପଣ କେନ୍ଦ୍ରକୁ ଅନୁରୋଧ କରିପାରିବେ:",
    pa: "ਤੁਸੀਂ ਕੇਂਦਰ ਨੂੰ ਬੇਨਤੀ ਕਰ ਸਕਦੇ ਹੋ ਕਿ:",
    sa: "भवान् केन्द्रं याचितुं शक्नोति:",
    sat: "ᱟᱢ ᱥᱮᱱᱴᱟᱨ ᱴᱷᱮᱱ ᱠᱩᱞᱤ ᱫᱟᱲᱮᱭᱟᱜᱼᱟᱢ:",
    sd: "توهان مرڪز کي گذارش ڪري سگھو ٿا ته اهو:",
    ta: "நீங்கள் மையத்திடம் பின்வருமாறு கோரலாம்:",
    te: "మీరు కేంద్రాన్ని ఇలా అభ్యర్థించవచ్చు:",
    ur: "آپ مرکز سے درخواست کر سکتے ہیں:"
  },
  "for a summary of the personal data it holds about you, and what it does with it;": {
    as: "আপোনাৰ বিষয়ে কেন্দ্ৰই ৰখা ব্যক্তিগত তথ্যৰ এটা সাৰাংশ দিবলৈ, আৰু কেন্দ্ৰই সেই তথ্যৰে কি কৰে, সেয়া জনাবলৈ;",
    brx: "नोंथांनि सोमोन्दै बेयो लाखिनाय गावारि डेटानि मोनसे सुंद’ फोरमायथि होनो, आरो बेयो बे डेटाजों मा मावो बेखौ मिथिहोनो;",
    doi: "तुंदे बारै केंदर कोल मजूद निजी डेटा दा सार, ते एह् जे केंदर उस कन्नै केह् करदा ऐ;",
    gu: "તે તમારા વિશે જે વ્યક્તિગત ડેટા ધરાવે છે તેનો સારાંશ, અને તે તેનું શું કરે છે તે, તમને આપે;",
    kn: "ನಿಮ್ಮ ಬಗ್ಗೆ ತನ್ನ ಬಳಿ ಇರುವ ವೈಯಕ್ತಿಕ ದತ್ತಾಂಶದ ಸಾರಾಂಶವನ್ನು ನೀಡುವಂತೆ, ಮತ್ತು ಅದನ್ನು ತಾನು ಏನು ಮಾಡುತ್ತದೆ ಎಂಬುದನ್ನು ತಿಳಿಸುವಂತೆ;",
    kok: "तुमचे विशीं ताचे कडेन आशिल्ल्या वैयक्तीक डेटाचो सारांश दिवप, आनी तें त्या डेटाचें कितें करता तें सांगप;",
    ks: "زِ سُہ تُہٕنٛدِ متعلق پنٕنِس نِش موجود شخصی ڈیٹاہُک خلاصہٕ دِیہِ، تہٕ ونہِ زِ سُہ امہِ سٟتؠ کیاہ چھُ کران؛",
    mai: "जे ओ, अहाँक विषयमे जे व्यक्तिगत डेटा ओकरा लग अछि, तकर सारांश दिअय, आ ओकर की करैत अछि से बताबय;",
    ml: "നിങ്ങളെക്കുറിച്ച് കേന്ദ്രത്തിന്റെ കൈവശമുള്ള വ്യക്തിഗത ഡേറ്റയുടെ ഒരു സംഗ്രഹവും, കേന്ദ്രം അതുകൊണ്ട് എന്തു ചെയ്യുന്നു എന്നതും നൽകാൻ;",
    mni: "ꯀꯦꯟꯗ꯭ꯔꯅ ꯊꯝꯂꯤꯕ ꯑꯗꯣꯝꯒꯤ ꯃꯁꯥꯒꯤ ꯗꯦꯇꯥꯒꯤ ꯁꯝꯂꯞꯅ ꯇꯥꯛꯄ ꯑꯃꯥ ꯄꯤꯅꯕ, ꯑꯃꯁꯨꯡ ꯀꯦꯟꯗ꯭ꯔꯅ ꯃꯗꯨꯅ ꯀꯔꯤ ꯇꯧꯔꯤꯕꯒꯦ ꯍꯥꯏꯕꯗꯨ ꯈꯪꯍꯟꯅꯕ;",
    mr: "त्याच्याकडे असलेल्या आपल्याविषयीच्या वैयक्तिक डेटाचा सारांश देणे, आणि ते त्या डेटाचे काय करते ते सांगणे;",
    ne: "तपाईंबारे आफूसँग रहेको व्यक्तिगत डेटाको सारांश दिन, र त्यसले त्यो डेटाको के गर्छ भनेर बताउन;",
    or: "ଆପଣଙ୍କ ବିଷୟରେ କେନ୍ଦ୍ର ରଖିଥିବା ବ୍ୟକ୍ତିଗତ ତଥ୍ୟର ଏକ ସାରାଂଶ ଦେବାକୁ, ଏବଂ କେନ୍ଦ୍ର ତାହା ସହିତ କ’ଣ କରେ ତାହା ଜଣାଇବାକୁ;",
    pa: "ਉਹ ਤੁਹਾਨੂੰ ਤੁਹਾਡੇ ਬਾਰੇ ਆਪਣੇ ਕੋਲ ਮੌਜੂਦ ਨਿੱਜੀ ਡਾਟਾ ਦਾ ਸਾਰ ਦੇਵੇ, ਅਤੇ ਦੱਸੇ ਕਿ ਉਹ ਇਸ ਨਾਲ ਕੀ ਕਰਦਾ ਹੈ;",
    sa: "भवतः विषये केन्द्रस्य समीपे स्थितस्य वैयक्तिक-दत्तांशस्य सारांशं, केन्द्रं तेन किं करोति इति च;",
    sat: "ᱟᱢ ᱵᱟᱵᱚᱛ ᱥᱮᱱᱴᱟᱨ ᱴᱷᱮᱱ ᱢᱮᱱᱟᱜ ᱰᱟᱰᱦᱟ ᱰᱟᱴᱟ ᱨᱮᱭᱟᱜ ᱥᱟᱨᱟᱝᱥ ᱧᱟᱢ ᱞᱟᱹᱜᱤᱫ, ᱟᱨ ᱥᱮᱱᱴᱟᱨ ᱚᱱᱟ ᱰᱟᱴᱟ ᱛᱮ ᱪᱮᱫ ᱠᱟᱹᱢᱤᱭᱟᱭ, ᱚᱱᱟ ᱵᱟᱰᱟᱭ ᱞᱟᱹᱜᱤᱫ;",
    sd: "توهان جي باري ۾ پنهنجي وٽ موجود ذاتي ڊيٽا جو خلاصو ڏئي، ۽ ٻڌائي ته ان سان ڇا ٿو ڪري؛",
    ta: "உங்களைப் பற்றி அது வைத்திருக்கும் தனிப்பட்ட தரவின் சுருக்கத்தைத் தருமாறும், அதைக் கொண்டு அது என்ன செய்கிறது என்பதைத் தெரிவிக்குமாறும்;",
    te: "మీ గురించి తన వద్ద ఉన్న వ్యక్తిగత డేటా సారాంశాన్ని ఇవ్వమని, దానితో ఏమి చేస్తుందో తెలియజేయమని;",
    ur: "کہ وہ آپ کے بارے میں اپنے پاس موجود ذاتی ڈیٹا کا خلاصہ دے، اور یہ بتائے کہ وہ اس کے ساتھ کیا کرتا ہے؛"
  },
  "to correct, complete or update it;": {
    as: "তাক শুধৰাবলৈ, সম্পূৰ্ণ কৰিবলৈ বা আপডেট কৰিবলৈ;",
    brx: "बेखौ फोसाबनो, आबुं खालामनो एबा आपडेट खालामनो;",
    doi: "उसी ठीक करना, पूरा करना जां अपडेट करना;",
    gu: "તે તેને સુધારે, પૂર્ણ કરે અથવા અપડેટ કરે;",
    kn: "ಅದನ್ನು ಸರಿಪಡಿಸುವಂತೆ, ಪೂರ್ಣಗೊಳಿಸುವಂತೆ ಅಥವಾ ನವೀಕರಿಸುವಂತೆ;",
    kok: "तो डेटा सुदारप, पुराय करप वा अद्ययावत करप;",
    ks: "زِ سُہ یہِ درست، مکمل یا تازٕ کرِ؛",
    mai: "जे ओ ओकरा सुधारय, पूरा करय वा अद्यतन करय;",
    ml: "അത് തിരുത്താനോ പൂർത്തിയാക്കാനോ പുതുക്കാനോ;",
    mni: "ꯃꯗꯨ ꯆꯨꯝꯊꯣꯛꯅꯕ, ꯃꯄꯨꯡ ꯐꯥꯍꯟꯅꯕ ꯅꯠꯇ꯭ꯔꯒ ꯑꯞꯗꯦꯠ ꯇꯧꯅꯕ;",
    mr: "तो डेटा दुरुस्त करणे, पूर्ण करणे किंवा अद्ययावत करणे;",
    ne: "त्यसलाई सच्याउन, पूरा गर्न वा अद्यावधिक गर्न;",
    or: "ତାହାକୁ ସଂଶୋଧନ, ସମ୍ପୂର୍ଣ୍ଣ ବା ଅଦ୍ୟତନ କରିବାକୁ;",
    pa: "ਉਹ ਇਸ ਨੂੰ ਦਰੁਸਤ ਕਰੇ, ਪੂਰਾ ਕਰੇ ਜਾਂ ਅੱਪਡੇਟ ਕਰੇ;",
    sa: "तस्य संशोधनं, पूरणम्, अद्यतनीकरणं वा;",
    sat: "ᱚᱱᱟ ᱰᱟᱴᱟ ᱥᱩᱫᱷᱨᱟᱹᱣ, ᱯᱩᱨᱟᱹᱣ ᱥᱮ ᱟᱯᱰᱮᱴ ᱞᱟᱹᱜᱤᱫ;",
    sd: "ان کي درست، مڪمل يا تازو ڪري؛",
    ta: "அதைத் திருத்துமாறு, முழுமையாக்குமாறு அல்லது புதுப்பிக்குமாறு;",
    te: "దానిని సరిచేయమని, పూర్తి చేయమని లేదా నవీకరించమని;",
    ur: "کہ وہ اسے درست، مکمل یا تازہ کرے؛"
  },
  "to erase it, where it no longer needs to be kept;": {
    as: "য’ত তাক আৰু ৰাখি থোৱাৰ প্ৰয়োজন নাই, তাত তাক মচি পেলাবলৈ;",
    brx: "बेखौ लाखिनायनि गोनांथि गैलियाब्ला, बेखौ बोखारनो;",
    doi: "उसी मटाना, जित्थै उसी रक्खने दी हुन लोड़ नेईं;",
    gu: "જ્યાં તેને રાખવાની હવે જરૂર ન હોય, ત્યાં તે તેને ભૂંસી નાખે;",
    kn: "ಅದನ್ನು ಇನ್ನು ಇರಿಸಿಕೊಳ್ಳುವ ಅಗತ್ಯವಿಲ್ಲದಿರುವಲ್ಲಿ, ಅದನ್ನು ಅಳಿಸಿಹಾಕುವಂತೆ;",
    kok: "जंय तो दवरपाची आतां गरज ना थंय तो पुसून उडोवप;",
    ks: "زِ سُہ یہِ مِٹٲوِ، ییٚتہِ یہِ بیٚیہِ تھاونٕچ ضرورت نہٕ آسہِ؛",
    mai: "जे ओ ओकरा मेटा दिअय, जतय ओकरा आब रखबाक आवश्यकता नहि हो;",
    ml: "ഇനി സൂക്ഷിക്കേണ്ടതില്ലാത്തിടത്ത്, അത് മായ്ക്കാൻ;",
    mni: "ꯃꯗꯨ ꯊꯝꯕ ꯃꯊꯧ ꯇꯥꯗ꯭ꯔꯕ ꯃꯐꯝꯗ, ꯃꯗꯨ ꯂꯧꯊꯣꯛꯅꯕ;",
    mr: "तो ठेवण्याची आता गरज नसेल तेथे तो पुसून टाकणे;",
    ne: "त्यसलाई अब राखिराख्नु आवश्यक नभएको अवस्थामा मेटाउन;",
    or: "ଯେଉଁଠି ତାହାକୁ ଆଉ ରଖିବାର ଆବଶ୍ୟକତା ନାହିଁ, ସେଠାରେ ତାହାକୁ ଲିଭାଇ ଦେବାକୁ;",
    pa: "ਜਿੱਥੇ ਇਸ ਨੂੰ ਰੱਖਣ ਦੀ ਹੁਣ ਲੋੜ ਨਾ ਹੋਵੇ, ਉੱਥੇ ਉਹ ਇਸ ਨੂੰ ਮਿਟਾ ਦੇਵੇ;",
    sa: "यत्र तस्य रक्षणम् अतः परम् आवश्यकं नास्ति, तत्र तस्य प्रमार्जनम्;",
    sat: "ᱚᱱᱟ ᱫᱚᱦᱚ ᱟᱨᱦᱚᱸ ᱞᱟᱹᱠᱛᱤ ᱵᱟᱹᱱᱩᱜ ᱠᱷᱟᱱ, ᱚᱱᱟ ᱢᱮᱴᱟᱣ ᱞᱟᱹᱜᱤᱫ;",
    sd: "ان کي ميٽي ڇڏي، جتي ان کي وڌيڪ رکڻ جي ضرورت نه هجي؛",
    ta: "இனி வைத்திருக்க வேண்டிய தேவை இல்லாத இடங்களில், அதை அழிக்குமாறு;",
    te: "ఇక ఉంచాల్సిన అవసరం లేని చోట, దానిని చెరిపివేయమని;",
    ur: "کہ وہ اسے مٹا دے، جہاں اسے مزید رکھنے کی ضرورت نہ ہو؛"
  },
  "to stop using it where you gave consent;": {
    as: "য’ত আপুনি সন্মতি দিছিল, তাত তাৰ ব্যৱহাৰ বন্ধ কৰিবলৈ;",
    brx: "जेराव नोंथांआ रादाइ होदों, बेयाव बेखौ बाहायनाय बन्द खालामनो;",
    doi: "जित्थै तुसें सैह्‌मती दित्ती ही, उत्थै उसदी बरतून बंद करना;",
    gu: "જ્યાં તમે સંમતિ આપી હોય, ત્યાં તે તેનો ઉપયોગ બંધ કરે;",
    kn: "ನೀವು ಸಮ್ಮತಿ ನೀಡಿರುವಲ್ಲಿ, ಅದರ ಬಳಕೆಯನ್ನು ನಿಲ್ಲಿಸುವಂತೆ;",
    kok: "जंय तुमी सम्मती दिल्या थंय ताचो वापर बंद करप;",
    ks: "زِ سُہ امیُک استعمال بنٛد کرِ، ییٚتہِ تۄہہ رضامندی دِژمٕژ چھےٚ؛",
    mai: "जे ओ ओकर उपयोग बन्न करय, जतय अहाँ सहमति देने रही;",
    ml: "നിങ്ങൾ സമ്മതം നൽകിയിട്ടുള്ളിടത്ത്, അത് ഉപയോഗിക്കുന്നത് നിർത്താൻ;",
    mni: "ꯑꯗꯣꯝꯅ ꯌꯥꯅꯕ ꯄꯤꯈꯤꯕ ꯃꯐꯝꯗ, ꯃꯗꯨ ꯁꯤꯖꯤꯟꯅꯕ ꯊꯤꯡꯅꯕ;",
    mr: "आपण संमती दिली असेल तेथे त्याचा वापर थांबवणे;",
    ne: "तपाईंले सहमति दिनुभएको अवस्थामा त्यसको प्रयोग रोक्न;",
    or: "ଯେଉଁଠି ଆପଣ ସମ୍ମତି ଦେଇଥିଲେ, ସେଠାରେ ତାହାର ବ୍ୟବହାର ବନ୍ଦ କରିବାକୁ;",
    pa: "ਜਿੱਥੇ ਤੁਸੀਂ ਸਹਿਮਤੀ ਦਿੱਤੀ ਸੀ, ਉੱਥੇ ਉਹ ਇਸ ਦੀ ਵਰਤੋਂ ਬੰਦ ਕਰੇ;",
    sa: "यत्र भवता सम्मतिः दत्ता, तत्र तस्य उपयोगस्य स्थगनम्;",
    sat: "ᱟᱢ ᱡᱟᱦᱟᱸ ᱨᱮ ᱠᱩᱥᱤ ᱮᱢ ᱞᱮᱫᱟᱢ, ᱚᱸᱰᱮ ᱚᱱᱟ ᱵᱮᱵᱷᱟᱨ ᱵᱚᱸᱫᱚ ᱞᱟᱹᱜᱤᱫ;",
    sd: "جتي توهان رضامندي ڏني هئي، اتي ان جو استعمال بند ڪري؛",
    ta: "நீங்கள் ஒப்புதல் அளித்த இடங்களில், அதைப் பயன்படுத்துவதை நிறுத்துமாறு;",
    te: "మీరు సమ్మతి ఇచ్చిన చోట, దానిని ఉపయోగించడం ఆపమని;",
    ur: "کہ جہاں آپ نے رضامندی دی تھی، وہاں وہ اس کا استعمال بند کر دے؛"
  },
  "to let someone you name act for you if you die or can no longer act yourself.": {
    as: "আপোনাৰ মৃত্যু হ’লে বা আপুনি নিজে আৰু কাম কৰিব নোৱাৰা হ’লে, আপুনি মনোনীত কৰা কোনো ব্যক্তিক আপোনাৰ হৈ কাম কৰিবলৈ দিবলৈ।",
    brx: "नोंथां थैयोब्ला एबा गावनो मावनो हालियाब्ला, नोंथांआ मुं सायखनाय सासेखौ नोंथांनि जायगायाव मावनो होनो।",
    doi: "जेकर तुंदी मौत होई जंदी ऐ जां तुस हुन आपूं कम्म करने जोग नेईं रौंह्दे, तां तुंदे पासेआ नामजद कीते गेदे कुसै माह्नू गी तुंदे लेई कम्म करने देना।",
    gu: "જો તમારું મૃત્યુ થાય અથવા તમે હવે જાતે કાર્ય કરી ન શકો, તો તમે જેનું નામ આપો તે વ્યક્તિને તે તમારા વતી કાર્ય કરવા દે.",
    kn: "ನೀವು ಮರಣ ಹೊಂದಿದರೆ ಅಥವಾ ಇನ್ನು ನೀವೇ ಕಾರ್ಯನಿರ್ವಹಿಸಲು ಸಾಧ್ಯವಾಗದಿದ್ದರೆ, ನೀವು ಹೆಸರಿಸುವ ವ್ಯಕ್ತಿಗೆ ನಿಮ್ಮ ಪರವಾಗಿ ಕಾರ್ಯನಿರ್ವಹಿಸಲು ಅವಕಾಶ ನೀಡುವಂತೆ.",
    kok: "तुमकां मरण आयल्यार वा तुमकां आतां स्वता कार्य करूंक येना जाल्यार, तुमी नेमिल्ल्या मनशाक तुमचे वतीन कार्य करूंक दिवप.",
    ks: "زِ اگر تُہٕنٛز وفات گژھِ یا تُہؠ پانہٕ بیٚیہِ کٲم کٔرِتھ نہٕ ہیٚکِو، تیٚلہِ دِیہِ سُہ تُہٕنٛدِس نامزد شخصس تُہٕنٛدِ طرفہٕ کٲم کرنہٕ۔",
    mai: "जे ओ ओहि व्यक्तिकेँ, जकरा अहाँ नामित करी, अहाँक दिससँ काज करय दिअय, जँ अहाँक मृत्यु भऽ जाय वा अहाँ आब स्वयं काज नहि कऽ सकी।",
    ml: "നിങ്ങൾ മരിക്കുകയോ ഇനി സ്വയം പ്രവർത്തിക്കാൻ കഴിയാതാവുകയോ ചെയ്താൽ, നിങ്ങൾ പേരു നൽകുന്ന ഒരാളെ നിങ്ങൾക്കുവേണ്ടി പ്രവർത്തിക്കാൻ അനുവദിക്കാൻ.",
    mni: "ꯑꯗꯣꯝ ꯁꯤꯔꯕꯗꯤ ꯅꯠꯇ꯭ꯔꯒ ꯑꯗꯣꯝ ꯃꯁꯥꯃꯛꯅ ꯊꯕꯛ ꯇꯧꯕ ꯉꯝꯗ꯭ꯔꯕꯗꯤ, ꯑꯗꯣꯝꯅ ꯃꯃꯤꯡ ꯍꯥꯏꯔꯕ ꯀꯅꯥꯒꯨꯝꯕ ꯑꯃꯕꯨ ꯑꯗꯣꯝꯒꯤ ꯃꯍꯨꯠꯇ ꯊꯕꯛ ꯇꯧꯍꯟꯅꯕ꯫",
    mr: "आपला मृत्यू झाल्यास किंवा आपण यापुढे स्वतः कार्य करू शकत नसल्यास, आपण नामनिर्देशित केलेल्या व्यक्तीला आपल्या वतीने कार्य करू देणे.",
    ne: "तपाईंको मृत्यु भएमा वा तपाईं आफैं कार्य गर्न नसक्ने भएमा, तपाईंले मनोनीत गरेको व्यक्तिलाई तपाईंको तर्फबाट कार्य गर्न दिन।",
    or: "ଆପଣଙ୍କ ମୃତ୍ୟୁ ହେଲେ ବା ଆପଣ ନିଜେ ଆଉ କାର୍ଯ୍ୟ କରିବାକୁ ଅସମର୍ଥ ହେଲେ, ଆପଣ ମନୋନୀତ କରିଥିବା କୌଣସି ବ୍ୟକ୍ତିଙ୍କୁ ଆପଣଙ୍କ ପକ୍ଷରୁ କାର୍ଯ୍ୟ କରିବାକୁ ଦେବାକୁ।",
    pa: "ਜੇ ਤੁਹਾਡੀ ਮੌਤ ਹੋ ਜਾਵੇ ਜਾਂ ਤੁਸੀਂ ਹੁਣ ਖ਼ੁਦ ਕਾਰਵਾਈ ਨਾ ਕਰ ਸਕੋ, ਤਾਂ ਉਹ ਤੁਹਾਡੇ ਵੱਲੋਂ ਨਾਮਜ਼ਦ ਕੀਤੇ ਕਿਸੇ ਵਿਅਕਤੀ ਨੂੰ ਤੁਹਾਡੀ ਥਾਂ ਕਾਰਵਾਈ ਕਰਨ ਦੇਵੇ।",
    sa: "यदि भवान् म्रियेत, स्वयं कार्यं कर्तुं वा अतः परं न शक्नुयात्, तर्हि भवता नामनिर्दिष्टः जनः भवतः कृते कार्यं कुर्यात् इति अनुमतिम्।",
    sat: "ᱟᱢ ᱜᱩᱡᱩᱜ ᱠᱷᱟᱱ, ᱥᱮ ᱟᱢ ᱜᱮ ᱟᱨᱦᱚᱸ ᱠᱟᱹᱢᱤ ᱵᱟᱢ ᱫᱟᱲᱮᱭᱟᱜ ᱠᱷᱟᱱ, ᱟᱢ ᱦᱚᱛᱮᱛᱮ ᱧᱩᱛᱩᱢ ᱮᱢ ᱟᱠᱟᱱ ᱦᱚᱲ ᱴᱷᱮᱱ ᱟᱢᱟᱜ ᱴᱷᱟᱶ ᱨᱮ ᱠᱟᱹᱢᱤ ᱞᱟᱹᱜᱤᱫ ᱦᱩᱠᱩᱢ ᱮᱢ ᱞᱟᱹᱜᱤᱫ᱾",
    sd: "جيڪڏهن توهان وفات ڪري وڃو يا پاڻ وڌيڪ ڪارروائي نه ڪري سگھو، ته توهان جي نامزد ڪيل ماڻهوءَ کي توهان جي جاءِ تي ڪارروائي ڪرڻ ڏئي.",
    ta: "நீங்கள் இறந்துவிட்டாலோ, இனி நீங்களே செயல்பட முடியாமல் போனாலோ, நீங்கள் நியமிக்கும் ஒருவர் உங்கள் சார்பில் செயல்பட அனுமதிக்குமாறு.",
    te: "మీరు మరణిస్తే లేదా ఇక మీరే స్వయంగా వ్యవహరించలేకపోతే, మీరు నియమించే వ్యక్తిని మీ తరఫున వ్యవహరించేందుకు అనుమతించమని.",
    ur: "کہ اگر آپ کا انتقال ہو جائے یا آپ مزید خود کارروائی نہ کر سکیں تو وہ آپ کے نامزد کردہ شخص کو آپ کی جگہ کارروائی کرنے دے۔"
  },
  "Requests are handled by hand. Write from the email address concerned, so that the Centre can tell the request is yours. Some records, such as the activity record, are not deleted at present; if something cannot be erased, the Centre will tell you why.": {
    as: "অনুৰোধসমূহ হাতেৰে পৰিচালনা কৰা হয়। সংশ্লিষ্ট ইমেইল ঠিকনাৰ পৰা লিখক, যাতে কেন্দ্ৰই বুজিব পাৰে যে অনুৰোধটো আপোনাৰেই। কিছুমান অভিলেখ, যেনে কাৰ্যকলাপৰ অভিলেখ, বৰ্তমান মচা নহয়; কিবা মচি পেলাব নোৱাৰিলে, কেন্দ্ৰই আপোনাক তাৰ কাৰণ জনাব।",
    brx: "सोंनायफोरखौ आखायजों सामलायजायो। सोमोन्दो थानाय इमेइल थंनिफ्राय लिर, जाहाथे सोंनाया नोंथांनि होन्ना मिरुआ सिनायनो हायो। माखासे रेबगान्थि, जेरै मावनायनि रेबगान्थि, दानो बोखारजाया; माबा मोनसेखौ बोखारनो हायाब्ला, मिरुआ नोंथांनो बेनि जाहोन बुंगोन।",
    doi: "मंगें दा निपटारा हत्थें कन्नै कीता जंदा ऐ। सरबंधत ई-मेल पते थमां लिखो, तां जे केंदर गी पता लग्गी सकै जे मंग तुंदी ऐ। किश रिकार्ड, जि’यां गतिविधि रिकार्ड, इस बेल्लै हटाए नेईं जंदे; जेकर कोई चीज मटाई नेईं जाई सकदी, तां केंदर तुसें गी उसदा कारण दस्सग।",
    gu: "વિનંતીઓ હાથથી સંભાળવામાં આવે છે. સંબંધિત ઈમેલ સરનામા પરથી લખો, જેથી કેન્દ્ર જાણી શકે કે વિનંતી તમારી છે. પ્રવૃત્તિ અભિલેખ જેવા કેટલાક અભિલેખો હાલમાં કાઢી નાખવામાં આવતા નથી; જો કંઈક ભૂંસી ન શકાય, તો કેન્દ્ર તમને તેનું કારણ જણાવશે.",
    kn: "ಕೋರಿಕೆಗಳನ್ನು ಕೈಯಾರೆ ನಿರ್ವಹಿಸಲಾಗುತ್ತದೆ. ಸಂಬಂಧಿತ ಇಮೇಲ್ ವಿಳಾಸದಿಂದ ಬರೆಯಿರಿ, ಇದರಿಂದ ಕೋರಿಕೆ ನಿಮ್ಮದೇ ಎಂದು ಕೇಂದ್ರಕ್ಕೆ ತಿಳಿಯಲು ಸಾಧ್ಯವಾಗುತ್ತದೆ. ಚಟುವಟಿಕೆ ದಾಖಲೆಯಂತಹ ಕೆಲವು ದಾಖಲೆಗಳನ್ನು ಸದ್ಯಕ್ಕೆ ಅಳಿಸಲಾಗುವುದಿಲ್ಲ; ಯಾವುದನ್ನಾದರೂ ಅಳಿಸಿಹಾಕಲು ಸಾಧ್ಯವಾಗದಿದ್ದರೆ, ಅದಕ್ಕೆ ಕಾರಣವನ್ನು ಕೇಂದ್ರ ನಿಮಗೆ ತಿಳಿಸುತ್ತದೆ.",
    kok: "विनंत्यांचेर हातान कारवाय करतात. संबंदीत ईमेल पत्त्यावयल्यान बरयात, जाका लागून विनंती तुमचीच आसा हें केंद्राक ओळखूंक मेळटलें. वावराच्या नोंदपटये सारक्यो कांय नोंदी सद्या काडून उडयनात; एखादी गजाल पुसून उडोवंक मेळना जाल्यार, केंद्र तुमकां ताचें कारण सांगतलें.",
    ks: "درخواستہٕ چھےٚ اتھہٕ سٟتؠ سنبھالنہٕ یِوان۔ متعلقہ ای میل پتہٕ پؠٹھٕ لیٚکھِو، تاکہِ مرکز ہیٚکہِ زٲنِتھ زِ درخواست چھےٚ تُہٕنٛز۔ کینٛہہ ریکارڈ، مثلن سرگرمی ریکارڈ، چھِنہٕ وُنی مِٹاونہٕ یِوان؛ اگر کینٛہہ مِٹاونہٕ یِتھ نہٕ ہیٚکہِ، تیٚلہِ ونہِ مرکز تۄہہ زِ کیازِ۔",
    mai: "अनुरोध हाथसँ सम्हारल जाइत अछि। संबंधित ईमेल पतासँ लिखू, जाहिसँ केंद्र बुझि सकय जे अनुरोध अहींक अछि। किछु अभिलेख, जेना गतिविधि अभिलेख, एखन हटाओल नहि जाइत अछि; जँ किछु मेटाओल नहि जा सकैत अछि, तँ केंद्र अहाँकेँ एकर कारण बताओत।",
    ml: "അഭ്യർഥനകൾ നേരിട്ടാണ് കൈകാര്യം ചെയ്യുന്നത്. അഭ്യർഥന നിങ്ങളുടേതാണെന്ന് കേന്ദ്രത്തിന് തിരിച്ചറിയാൻ കഴിയുന്നതിനായി, ബന്ധപ്പെട്ട ഇമെയിൽ വിലാസത്തിൽനിന്ന് എഴുതുക. പ്രവർത്തനങ്ങളുടെ രേഖ പോലുള്ള ചില രേഖകൾ നിലവിൽ ഇല്ലാതാക്കുന്നില്ല; എന്തെങ്കിലും മായ്ക്കാൻ കഴിയില്ലെങ്കിൽ, അതിന്റെ കാരണം കേന്ദ്രം നിങ്ങളെ അറിയിക്കും.",
    mni: "ꯍꯥꯏꯖꯕꯁꯤꯡ ꯈꯨꯠꯅ ꯌꯦꯡꯁꯤꯜꯂꯤ꯫ ꯍꯥꯏꯖꯕ ꯑꯗꯨ ꯑꯗꯣꯝꯒꯤꯅꯤ ꯍꯥꯏꯕ ꯀꯦꯟꯗ꯭ꯔꯅ ꯈꯪꯕ ꯉꯝꯅꯕ, ꯃꯔꯤ ꯂꯩꯅꯔꯤꯕ ꯏꯃꯦꯜ ꯑꯦꯗ꯭ꯔꯦꯁ ꯑꯗꯨꯗꯒꯤ ꯏꯕꯤꯌꯨ꯫ ꯊꯕꯛꯀꯤ ꯔꯦꯀꯣꯔꯗ ꯑꯗꯨꯒꯨꯝꯕ ꯔꯦꯀꯣꯔꯗ ꯈꯔꯥ ꯍꯧꯖꯤꯛꯇꯗꯤ ꯂꯧꯊꯣꯛꯇꯦ; ꯀꯔꯤꯒꯨꯝꯕ ꯑꯃꯥ ꯂꯧꯊꯣꯛꯄ ꯉꯝꯗ꯭ꯔꯕꯗꯤ, ꯀꯦꯟꯗ꯭ꯔꯅ ꯑꯗꯣꯝꯗ ꯃꯔꯝ ꯑꯗꯨ ꯍꯥꯏꯒꯅꯤ꯫",
    mr: "विनंत्यांवर हाताने कार्यवाही केली जाते. संबंधित ईमेल पत्त्यावरून लिहा, जेणेकरून विनंती आपलीच आहे हे केंद्राला ओळखता येईल. क्रियाकलाप नोंदवहीसारख्या काही नोंदी सध्या हटवल्या जात नाहीत; एखादी गोष्ट पुसून टाकता येत नसल्यास, केंद्र आपल्याला त्याचे कारण सांगेल.",
    ne: "अनुरोधहरू हातैले सम्हालिन्छन्। सम्बन्धित इमेल ठेगानाबाट लेख्नुहोस्, ताकि अनुरोध तपाईंकै हो भनी केन्द्रले थाहा पाउन सकोस्। गतिविधि अभिलेखजस्ता केही अभिलेखहरू हाल हटाइँदैनन्; कुनै कुरा मेटाउन सकिँदैन भने, केन्द्रले तपाईंलाई त्यसको कारण बताउनेछ।",
    or: "ଅନୁରୋଧଗୁଡ଼ିକ ହାତରେ ପରିଚାଳନା କରାଯାଏ। ସମ୍ପୃକ୍ତ ଇମେଲ ଠିକଣାରୁ ଲେଖନ୍ତୁ, ଯାହାଦ୍ୱାରା କେନ୍ଦ୍ର ବୁଝିପାରିବ ଯେ ଅନୁରୋଧଟି ଆପଣଙ୍କର। କାର୍ଯ୍ୟକଳାପ ଅଭିଲେଖ ଭଳି କିଛି ଅଭିଲେଖ ବର୍ତ୍ତମାନ ଲିଭାଇ ଦିଆଯାଏ ନାହିଁ; ଯଦି କିଛି ଲିଭାଇ ଦେବା ସମ୍ଭବ ନ ହୁଏ, ତେବେ କେନ୍ଦ୍ର ଆପଣଙ୍କୁ ତାହାର କାରଣ ଜଣାଇବ।",
    pa: "ਬੇਨਤੀਆਂ ਹੱਥੀਂ ਸੰਭਾਲੀਆਂ ਜਾਂਦੀਆਂ ਹਨ। ਸੰਬੰਧਿਤ ਈਮੇਲ ਪਤੇ ਤੋਂ ਲਿਖੋ, ਤਾਂ ਜੋ ਕੇਂਦਰ ਜਾਣ ਸਕੇ ਕਿ ਬੇਨਤੀ ਤੁਹਾਡੀ ਹੈ। ਕੁਝ ਰਿਕਾਰਡ, ਜਿਵੇਂ ਸਰਗਰਮੀ ਰਿਕਾਰਡ, ਇਸ ਸਮੇਂ ਹਟਾਏ ਨਹੀਂ ਜਾਂਦੇ; ਜੇ ਕੁਝ ਮਿਟਾਇਆ ਨਹੀਂ ਜਾ ਸਕਦਾ, ਤਾਂ ਕੇਂਦਰ ਤੁਹਾਨੂੰ ਇਸ ਦਾ ਕਾਰਨ ਦੱਸੇਗਾ।",
    sa: "याचनाः हस्तेन व्यवह्रियन्ते। सम्बद्धात् ई-पत्रसङ्केतात् लिखतु, येन याचना भवदीया इति केन्द्रं ज्ञातुं शक्नुयात्। केचन अभिलेखाः, यथा क्रियाकलाप-अभिलेखः, अधुना न अपाक्रियन्ते; यदि किमपि प्रमार्जितुं न शक्यते, तर्हि केन्द्रं भवते तस्य कारणं वक्ष्यति।",
    sat: "ᱠᱩᱞᱤᱠᱚ ᱫᱚ ᱛᱤ ᱛᱮ ᱥᱟᱢᱵᱽᱲᱟᱣᱚᱜᱼᱟ᱾ ᱠᱩᱞᱤ ᱡᱟᱦᱟᱸ ᱤᱢᱮᱞ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱵᱟᱵᱚᱛ ᱠᱟᱱᱟ, ᱚᱱᱟ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱠᱷᱚᱱ ᱜᱮ ᱚᱞ ᱢᱮ, ᱡᱮᱢᱚᱱ ᱥᱮᱱᱴᱟᱨ ᱵᱟᱰᱟᱭ ᱫᱟᱲᱮᱭᱟᱜᱼᱟᱭ ᱡᱮ ᱚᱱᱟ ᱠᱩᱞᱤ ᱫᱚ ᱟᱢᱟᱜ ᱠᱟᱱᱟ᱾ ᱛᱤᱱᱟᱹᱜ ᱨᱮᱠᱟᱸᱰ, ᱡᱮᱞᱮᱠᱟ ᱠᱟᱹᱢᱤ ᱨᱮᱠᱟᱸᱰ, ᱱᱤᱛ ᱵᱟᱝ ᱢᱮᱴᱟᱣ ᱦᱩᱭᱩᱜᱼᱟ; ᱡᱩᱫᱤ ᱛᱤᱱᱟᱹᱜ ᱡᱤᱱᱤᱥ ᱵᱟᱝ ᱢᱮᱴᱟᱣ ᱜᱟᱱᱚᱜᱼᱟ, ᱮᱱᱠᱷᱟᱱ ᱥᱮᱱᱴᱟᱨ ᱫᱚ ᱟᱢ ᱴᱷᱮᱱ ᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱠᱟᱨᱚᱱ ᱞᱟᱹᱭᱟᱭ᱾",
    sd: "گذارشون هٿ سان سنڀاليون وڃن ٿيون. لاڳاپيل اي ميل پتي تان لکو، ته جيئن مرڪز ڄاڻي سگھي ته گذارش توهان جي آهي. ڪي رڪارڊ، مثال طور سرگرمين جو رڪارڊ، هن وقت حذف نٿا ڪيا وڃن؛ جيڪڏهن ڪا شيءِ ميٽي نه سگھجي، ته مرڪز توهان کي ان جو سبب ٻڌائيندو.",
    ta: "கோரிக்கைகள் கைமுறையாகக் கையாளப்படுகின்றன. கோரிக்கை உங்களுடையது என்பதை மையம் அறிந்துகொள்ள, தொடர்புடைய மின்னஞ்சல் முகவரியிலிருந்து எழுதுங்கள். செயல்பாட்டுப் பதிவேடு போன்ற சில பதிவுகள் தற்போது நீக்கப்படுவதில்லை; ஏதேனும் ஒன்றை அழிக்க முடியாவிட்டால், அதற்கான காரணத்தை மையம் உங்களுக்குத் தெரிவிக்கும்.",
    te: "అభ్యర్థనలను స్వయంగా నిర్వహిస్తారు. అభ్యర్థన మీదేనని కేంద్రం తెలుసుకోగలిగేందుకు, సంబంధిత ఈమెయిల్ చిరునామా నుండి రాయండి. కార్యకలాపాల రికార్డు వంటి కొన్ని రికార్డులు ప్రస్తుతం తొలగించబడవు; ఏదైనా చెరిపివేయలేకపోతే, దానికి కారణాన్ని కేంద్రం మీకు తెలియజేస్తుంది.",
    ur: "درخواستیں دستی طور پر سنبھالی جاتی ہیں۔ متعلقہ ای میل پتے سے لکھیں، تاکہ مرکز جان سکے کہ درخواست آپ کی ہے۔ کچھ ریکارڈ، جیسے سرگرمی کا ریکارڈ، فی الحال حذف نہیں کیے جاتے؛ اگر کوئی چیز مٹائی نہ جا سکے تو مرکز آپ کو اس کی وجہ بتائے گا۔"
  },
  "If you are under 18, please ask a parent or guardian before you sign up, write to the Centre or register for an event. The site does not ask anyone's age.": {
    as: "আপোনাৰ বয়স 18 বছৰতকৈ কম হ’লে, গ্ৰাহক হোৱাৰ, কেন্দ্ৰলৈ লিখাৰ বা কোনো অনুষ্ঠানৰ বাবে পঞ্জীয়ন কৰাৰ আগতে অনুগ্ৰহ কৰি পিতৃ-মাতৃ বা অভিভাৱকক সোধক। ৱেবছাইটটোৱে কাৰো বয়স নোসোধে।",
    brx: "नोंथांनि बैसो 18 बोसोरनिख्रुइ खम जायोब्ला, मुं थिसननाय, मिरुनो लिरनाय एबा हाबाफारिनि थाखाय रेबथुमनायनि सिगां अननानै बिमा-बिफा एबा दिथागिरिखौ सों। वेबसाइटआ सोरबानिबो बैसो सोङा।",
    doi: "जेकर तुंदी बरेस 18 साल कोला घट्ट ऐ, तां सदस्यता लैने, केंदर गी लिखने जां कुसै कार्यक्रम लेई पंजीकरण करने कोला पैह्लें किरपा करियै मां, बब्ब जां संरक्खक कोला पुच्छो। साइट कुसै दी बरेस नेईं पुच्छदी।",
    gu: "જો તમારી ઉંમર 18 વર્ષથી ઓછી હોય, તો સભ્ય બનતાં, કેન્દ્રને લખતાં અથવા કોઈ કાર્યક્રમ માટે નોંધણી કરાવતાં પહેલાં કૃપા કરીને માતા-પિતા અથવા વાલીને પૂછો. સાઇટ કોઈની ઉંમર પૂછતી નથી.",
    kn: "ನಿಮ್ಮ ವಯಸ್ಸು 18 ವರ್ಷಕ್ಕಿಂತ ಕಡಿಮೆ ಇದ್ದರೆ, ಸುದ್ದಿಪತ್ರಕ್ಕೆ ನೋಂದಾಯಿಸುವ, ಕೇಂದ್ರಕ್ಕೆ ಬರೆಯುವ ಅಥವಾ ಕಾರ್ಯಕ್ರಮಕ್ಕೆ ನೋಂದಾಯಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ತಂದೆ, ತಾಯಿ ಅಥವಾ ಪೋಷಕರನ್ನು ಕೇಳಿ. ಜಾಲತಾಣವು ಯಾರ ವಯಸ್ಸನ್ನೂ ಕೇಳುವುದಿಲ್ಲ.",
    kok: "तुमची पिराय 18 वर्सां परस उणी आसल्यार, सदस्य जावचे आदीं, केंद्राक बरोवचे आदीं वा कार्यक्रमा खातीर नोंदणी करचे आदीं उपकार करून आवयक, बापायक वा पालकाक विचारात. संकेतथळ कोणाचीच पिराय विचारना.",
    ks: "اگر تُہٕنٛز عمر 18 ؤری کھوتہٕ کم آسہِ، تیٚلہِ سائن اَپ کرنہٕ، مرکزس لیٚکھنہٕ یا کُنہِ تقریبہِ خٲطرٕ رجسٹریشن کرنہٕ برٛونٛہہ پرٛژھِو مہربٲنی کٔرِتھ پنٕنِس مٲلِس، ماجہِ یا سرپرستس۔ سایٹ چھُنہٕ کٲنٛسہِ سٕنٛز عمر پرٛژھان۔",
    mai: "जँ अहाँक आयु 18 वर्षसँ कम अछि, तँ सदस्यता लेबासँ, केंद्रकेँ लिखबासँ वा कोनो कार्यक्रमक लेल पंजीकरण करबासँ पहिने कृपया माता, पिता वा अभिभावकसँ पूछू। साइट ककरो आयु नहि पुछैत अछि।",
    ml: "നിങ്ങൾക്ക് 18 വയസ്സിൽ താഴെയാണ് പ്രായമെങ്കിൽ, വാർത്താപത്രികയ്ക്കായി രജിസ്റ്റർ ചെയ്യുന്നതിനോ കേന്ദ്രത്തിന് എഴുതുന്നതിനോ ഒരു പരിപാടിക്ക് രജിസ്റ്റർ ചെയ്യുന്നതിനോ മുമ്പ്, ദയവായി മാതാപിതാക്കളിൽ ഒരാളോടോ രക്ഷിതാവിനോടോ ചോദിക്കുക. വെബ്സൈറ്റ് ആരുടെയും പ്രായം ചോദിക്കുന്നില്ല.",
    mni: "ꯑꯗꯣꯝꯒꯤ ꯆꯍꯤ 18 ꯌꯧꯗ꯭ꯔꯕꯗꯤ, ꯃꯤꯡ ꯆꯟꯕ, ꯀꯦꯟꯗ꯭ꯔꯗ ꯏꯕ ꯅꯠꯇ꯭ꯔꯒ ꯊꯧꯔꯝ ꯑꯃꯒꯤꯗꯃꯛ ꯔꯦꯖꯤꯁ꯭ꯇ꯭ꯔꯦꯁꯟ ꯇꯧꯕꯒꯤ ꯃꯃꯥꯡꯗ ꯃꯃꯥ ꯅꯠꯇ꯭ꯔꯒ ꯃꯄꯥ, ꯅꯠꯇ꯭ꯔꯒ ꯑꯗꯣꯝꯕꯨ ꯉꯥꯛꯁꯦꯟꯕ ꯃꯤ ꯑꯃꯗ ꯍꯪꯕꯤꯌꯨ꯫ ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯅ ꯀꯅꯥꯒꯨꯝꯕ ꯑꯃꯠꯇꯒꯤ ꯆꯍꯤ ꯍꯪꯗꯦ꯫",
    mr: "आपले वय 18 वर्षांपेक्षा कमी असल्यास, सदस्यता घेण्यापूर्वी, केंद्राला लिहिण्यापूर्वी किंवा कार्यक्रमासाठी नोंदणी करण्यापूर्वी कृपया आई, वडील किंवा पालक यांना विचारा. संकेतस्थळ कोणाचेही वय विचारत नाही.",
    ne: "तपाईं 18 वर्षभन्दा कम उमेरको हुनुहुन्छ भने, सदस्य बन्नु, केन्द्रलाई लेख्नु वा कुनै कार्यक्रमका लागि दर्ता गर्नुअघि कृपया आमा, बुबा वा अभिभावकलाई सोध्नुहोस्। वेबसाइटले कसैको उमेर सोध्दैन।",
    or: "ଯଦି ଆପଣଙ୍କ ବୟସ 18 ବର୍ଷରୁ କମ୍, ତେବେ ସଦସ୍ୟତା ନେବା, କେନ୍ଦ୍ରକୁ ଲେଖିବା ବା କୌଣସି କାର୍ଯ୍ୟକ୍ରମ ପାଇଁ ପଞ୍ଜୀକରଣ କରିବା ପୂର୍ବରୁ ଦୟାକରି ପିତାମାତା ବା ଅଭିଭାବକଙ୍କୁ ପଚାରନ୍ତୁ। ୱେବସାଇଟଟି କାହାରି ବୟସ ପଚାରେ ନାହିଁ।",
    pa: "ਜੇ ਤੁਹਾਡੀ ਉਮਰ 18 ਸਾਲ ਤੋਂ ਘੱਟ ਹੈ, ਤਾਂ ਕਿਰਪਾ ਕਰਕੇ ਗਾਹਕੀ ਲੈਣ, ਕੇਂਦਰ ਨੂੰ ਲਿਖਣ ਜਾਂ ਕਿਸੇ ਸਮਾਗਮ ਲਈ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਮਾਤਾ-ਪਿਤਾ ਜਾਂ ਸਰਪ੍ਰਸਤ ਤੋਂ ਪੁੱਛੋ। ਸਾਈਟ ਕਿਸੇ ਦੀ ਉਮਰ ਨਹੀਂ ਪੁੱਛਦੀ।",
    sa: "यदि भवतः वयः 18 वर्षेभ्यः न्यूनम्, तर्हि सदस्यता-स्वीकारात्, केन्द्राय लेखनात्, कस्मैचित् कार्यक्रमाय पञ्जीकरणात् वा पूर्वं कृपया मातरं, पितरम्, अभिभावकं वा पृच्छतु। जालस्थानं कस्यापि वयः न पृच्छति।",
    sat: "ᱡᱩᱫᱤ ᱟᱢᱟᱜ ᱩᱢᱮᱨ 18 ᱥᱮᱨᱢᱟ ᱠᱷᱚᱱ ᱠᱚᱢ ᱠᱟᱱᱟ, ᱮᱱᱠᱷᱟᱱ ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱞᱟᱹᱜᱤᱫ ᱧᱩᱛᱩᱢ ᱚᱞ, ᱥᱮᱱᱴᱟᱨ ᱴᱷᱮᱱ ᱚᱞ ᱥᱮ ᱜᱷᱚᱴᱚᱱᱟ ᱞᱟᱹᱜᱤᱫ ᱨᱮᱡᱤᱥᱴᱨᱮᱥᱚᱱ ᱞᱟᱦᱟ ᱨᱮ ᱫᱟᱭᱟ ᱠᱟᱛᱮ ᱵᱟᱵᱟ, ᱜᱚᱜᱚ ᱥᱮ ᱜᱟᱨᱡᱤᱭᱟᱱ ᱴᱷᱮᱱ ᱠᱩᱞᱤ ᱢᱮ᱾ ᱣᱮᱵᱥᱟᱭᱤᱴ ᱫᱚ ᱡᱟᱦᱟᱸ ᱦᱚᱲ ᱴᱷᱮᱱ ᱦᱚᱸ ᱩᱢᱮᱨ ᱵᱟᱝ ᱠᱩᱞᱤᱭᱟ᱾",
    sd: "جيڪڏهن توهان جي عمر 18 سالن کان گھٽ آهي، ته مهرباني ڪري سائن اپ ڪرڻ، مرڪز کي لکڻ يا ڪنهن تقريب لاءِ رجسٽريشن ڪرڻ کان اڳ ماءُ پيءُ مان ڪنهن هڪ يا سرپرست کان پڇو. سائيٽ ڪنهن جي به عمر نٿي پڇي.",
    ta: "உங்கள் வயது 18-க்குக் குறைவாக இருந்தால், செய்தி மடலுக்குப் பதிவு செய்வதற்கு முன்போ, மையத்துக்கு எழுதுவதற்கு முன்போ, ஒரு நிகழ்வுக்குப் பதிவு செய்வதற்கு முன்போ, தயவுசெய்து பெற்றோரிடமோ பாதுகாவலரிடமோ கேளுங்கள். தளம் யாருடைய வயதையும் கேட்பதில்லை.",
    te: "మీ వయస్సు 18 సంవత్సరాల కంటే తక్కువ అయితే, వార్తాలేఖకు నమోదు చేసుకునే ముందు, కేంద్రానికి రాసే ముందు లేదా ఒక కార్యక్రమానికి నమోదు చేసుకునే ముందు దయచేసి తల్లిదండ్రులను లేదా సంరక్షకులను అడగండి. వెబ్‌సైట్ ఎవరి వయస్సునూ అడగదు.",
    ur: "اگر آپ کی عمر 18 سال سے کم ہے تو براہِ کرم سبسکرائب کرنے، مرکز کو لکھنے یا کسی تقریب کے لیے اندراج کرنے سے پہلے والدین میں سے کسی ایک یا کسی سرپرست سے پوچھ لیں۔ سائٹ کسی کی عمر نہیں پوچھتی۔"
  },
  "Questions and complaints": {
    as: "প্ৰশ্ন আৰু অভিযোগ",
    brx: "सोंथि आरो अजद",
    doi: "सुआल ते शकैतां",
    gu: "પ્રશ્નો અને ફરિયાદો",
    kn: "ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ದೂರುಗಳು",
    kok: "प्रस्न आनी तक्रारी",
    ks: "سوال تہٕ شکایتہٕ",
    mai: "प्रश्न आ शिकायत",
    ml: "ചോദ്യങ്ങളും പരാതികളും",
    mni: "ꯋꯥꯍꯪꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯋꯥꯀꯠꯁꯤꯡ",
    mr: "प्रश्न आणि तक्रारी",
    ne: "प्रश्न र उजुरी",
    or: "ପ୍ରଶ୍ନ ଏବଂ ଅଭିଯୋଗ",
    pa: "ਸਵਾਲ ਅਤੇ ਸ਼ਿਕਾਇਤਾਂ",
    sa: "प्रश्नाः अभियोगाः च",
    sat: "ᱠᱩᱠᱞᱤᱠᱚ ᱟᱨ ᱞᱟᱹᱞᱤᱥᱠᱚ",
    sd: "سوال ۽ شڪايتون",
    ta: "கேள்விகளும் புகார்களும்",
    te: "ప్రశ్నలు మరియు ఫిర్యాదులు",
    ur: "سوالات اور شکایات"
  },
  "Write to the Centre with any question, request or complaint about your data:": {
    as: "আপোনাৰ তথ্যৰ বিষয়ে যিকোনো প্ৰশ্ন, অনুৰোধ বা অভিযোগ থাকিলে কেন্দ্ৰলৈ লিখক:",
    brx: "नोंथांनि डेटानि सोमोन्दै जायखि सोंथि, सोंनाय एबा अजदजों मिरुनो लिर:",
    doi: "अपने डेटा बारै कोई बी सुआल, मंग जां शकैत होऐ तां केंदर गी लिखो:",
    gu: "તમારા ડેટા વિશેના કોઈ પણ પ્રશ્ન, વિનંતી અથવા ફરિયાદ માટે કેન્દ્રને લખો:",
    kn: "ನಿಮ್ಮ ದತ್ತಾಂಶದ ಬಗ್ಗೆ ಯಾವುದೇ ಪ್ರಶ್ನೆ, ಕೋರಿಕೆ ಅಥವಾ ದೂರು ಇದ್ದರೆ ಕೇಂದ್ರಕ್ಕೆ ಬರೆಯಿರಿ:",
    kok: "तुमच्या डेटा विशीं खंयचोय प्रस्न, विनंती वा तक्रार आसल्यार केंद्राक बरयात:",
    ks: "پنٕنِس ڈیٹاہس متعلق کُنہِ تہِ سوالس، درخواستہِ یا شکایتہِ خٲطرٕ لیٚکھِو مرکزس:",
    mai: "अपन डेटासँ जुड़ल कोनो प्रश्न, अनुरोध वा शिकायतक लेल केंद्रकेँ लिखू:",
    ml: "നിങ്ങളുടെ ഡേറ്റയെക്കുറിച്ചുള്ള ഏതു ചോദ്യത്തിനും അഭ്യർഥനയ്ക്കും പരാതിക്കും കേന്ദ്രത്തിന് എഴുതുക:",
    mni: "ꯑꯗꯣꯝꯒꯤ ꯗꯦꯇꯥꯒꯤ ꯃꯔꯝꯗ ꯋꯥꯍꯪ, ꯍꯥꯏꯖꯕ ꯅꯠꯇ꯭ꯔꯒ ꯋꯥꯀꯠ ꯑꯃꯍꯦꯛꯇ ꯂꯩꯔꯕꯗꯤ ꯀꯦꯟꯗ꯭ꯔꯗ ꯏꯕꯤꯌꯨ:",
    mr: "आपल्या डेटाविषयी कोणताही प्रश्न, विनंती किंवा तक्रार असल्यास केंद्राला लिहा:",
    ne: "आफ्नो डेटासम्बन्धी कुनै पनि प्रश्न, अनुरोध वा उजुरीका लागि केन्द्रलाई लेख्नुहोस्:",
    or: "ଆପଣଙ୍କ ତଥ୍ୟ ବିଷୟରେ ଯେକୌଣସି ପ୍ରଶ୍ନ, ଅନୁରୋଧ ବା ଅଭିଯୋଗ ଥିଲେ କେନ୍ଦ୍ରକୁ ଲେଖନ୍ତୁ:",
    pa: "ਆਪਣੇ ਡਾਟਾ ਬਾਰੇ ਕਿਸੇ ਵੀ ਸਵਾਲ, ਬੇਨਤੀ ਜਾਂ ਸ਼ਿਕਾਇਤ ਲਈ ਕੇਂਦਰ ਨੂੰ ਲਿਖੋ:",
    sa: "भवदीयस्य दत्तांशस्य विषये कमपि प्रश्नं, याचनाम्, अभियोगं वा केन्द्राय लिखतु:",
    sat: "ᱟᱢᱟᱜ ᱰᱟᱴᱟ ᱵᱟᱵᱚᱛ ᱡᱟᱦᱟᱸ ᱦᱚᱸ ᱠᱩᱠᱞᱤ, ᱠᱩᱞᱤ ᱥᱮ ᱞᱟᱹᱞᱤᱥ ᱞᱟᱹᱜᱤᱫ ᱥᱮᱱᱴᱟᱨ ᱴᱷᱮᱱ ᱚᱞ ᱢᱮ:",
    sd: "پنهنجي ڊيٽا بابت ڪنهن به سوال، گذارش يا شڪايت لاءِ مرڪز کي لکو:",
    ta: "உங்கள் தரவு குறித்த எந்தக் கேள்வி, கோரிக்கை அல்லது புகாருக்கும் மையத்துக்கு எழுதுங்கள்:",
    te: "మీ డేటా గురించి ఏ ప్రశ్న, అభ్యర్థన లేదా ఫిర్యాదు ఉన్నా కేంద్రానికి రాయండి:",
    ur: "اپنے ڈیٹا کے بارے میں کسی بھی سوال، درخواست یا شکایت کے لیے مرکز کو لکھیں:"
  },
  "The contact form": {
    as: "যোগাযোগৰ প্ৰপত্ৰ",
    brx: "फोनांजाब फर्म",
    doi: "राबता फार्म",
    gu: "સંપર્ક ફોર્મ",
    kn: "ಸಂಪರ್ಕ ನಮೂನೆ",
    kok: "संपर्क फॉर्म",
    ks: "رٲبطہٕ فارم",
    mai: "संपर्क फार्म",
    ml: "ബന്ധപ്പെടൽ ഫോം",
    mni: "ꯄꯥꯎ ꯐꯥꯎꯅꯕꯒꯤ ꯐꯣꯔꯝ",
    mr: "संपर्क फॉर्म",
    ne: "सम्पर्क फारम",
    or: "ଯୋଗାଯୋଗ ଫର୍ମ",
    pa: "ਸੰਪਰਕ ਫ਼ਾਰਮ",
    sa: "सम्पर्क-प्रपत्रम्",
    sat: "ᱡᱚᱜᱟᱡᱚᱜᱽ ᱯᱷᱚᱨᱢ",
    sd: "رابطي وارو فارم",
    ta: "தொடர்புப் படிவம்",
    te: "సంప్రదింపు ఫారం",
    ur: "رابطہ فارم"
  },
  "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ABIF Building, IIT Kharagpur, Kharagpur, West Bengal 721302, India": {
    as: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, এ বি আই এফ ভৱন, আই আই টি খড়গপুৰ, খড়গপুৰ, পশ্চিম বংগ 721302, ভাৰত",
    brx: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबिआइएफ बिल्डिं, आइआइटि खरगपुर, खरगपुर, सोनाब बेंगल 721302, भारत",
    doi: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआईएफ भवन, आईआईटी खड़गपुर, खड़गपुर, पश्चिमी बंगाल 721302, भारत",
    gu: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, એબીઆઈએફ ભવન, આઈઆઈટી ખડગપુર, ખડગપુર, પશ્ચિમ બંગાળ 721302, ભારત",
    kn: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ಎಬಿಐಎಫ್ ಕಟ್ಟಡ, ಐಐಟಿ ಖರಗ್ಪುರ, ಖರಗ್ಪುರ, ಪಶ್ಚಿಮ ಬಂಗಾಳ 721302, ಭಾರತ",
    kok: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआयएफ इमारत, आयआयटी खरगपूर, खरगपूर, अस्तंत बंगाल 721302, भारत",
    ks: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform، اے بی آئی ایف عمارت، آئی آئی ٹی کھڑگپور، کھڑگپور، مغربی بنگال 721302، ہندوستان",
    mai: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआईएफ भवन, आईआईटी खड़गपुर, खड़गपुर, पश्चिमी बंगाल 721302, भारत",
    ml: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, എബിഐഎഫ് കെട്ടിടം, ഐഐടി ഖരഗ്പുർ, ഖരഗ്പുർ, പശ്ചിമ ബംഗാൾ 721302, ഇന്ത്യ",
    mni: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ꯑꯦ.ꯕꯤ.ꯑꯥꯏ.ꯑꯦꯐ. ꯕꯤꯜꯗꯤꯡ, ꯑꯥꯏ.ꯑꯥꯏ.ꯇꯤ. ꯈꯔꯒꯄꯨꯔ, ꯈꯔꯒꯄꯨꯔ, ꯋꯦꯁꯠ ꯕꯦꯡꯒꯜ 721302, ꯚꯥꯔꯠ",
    mr: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआयएफ इमारत, आयआयटी खरगपूर, खरगपूर, पश्चिम बंगाल 721302, भारत",
    ne: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआईएफ भवन, आईआईटी खड्गपुर, खड्गपुर, पश्चिम बङ्गाल 721302, भारत",
    or: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ଏବିଆଇଏଫ ଭବନ, ଆଇଆଇଟି ଖଡ଼ଗପୁର, ଖଡ଼ଗପୁର, ପଶ୍ଚିମବଙ୍ଗ 721302, ଭାରତ",
    pa: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ਏਬੀਆਈਐੱਫ਼ ਭਵਨ, ਆਈਆਈਟੀ ਖੜਗਪੁਰ, ਖੜਗਪੁਰ, ਪੱਛਮੀ ਬੰਗਾਲ 721302, ਭਾਰਤ",
    sa: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआईएफ-भवनम्, आईआईटी खड्गपुर, खड्गपुरम्, पश्चिमबङ्गालराज्यम् 721302, भारतम्",
    sat: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ᱮᱵᱤᱟᱭᱤᱮᱯᱷ ᱵᱤᱞᱰᱤᱝ, ᱟᱭᱤᱟᱭᱤᱴᱤ ᱠᱷᱚᱲᱚᱜᱽᱯᱩᱨ, ᱠᱷᱚᱲᱚᱜᱽᱯᱩᱨ, ᱯᱚᱥᱪᱤᱢᱤ ᱵᱟᱝᱜᱟᱞ 721302, ᱵᱷᱟᱨᱚᱛ",
    sd: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform، اي بي آءِ ايف عمارت، آءِ آءِ ٽي کڙگپور، کڙگپور، اولهه بنگال 721302، ڀارت",
    ta: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ஏபிஐஎஃப் கட்டடம், கரக்பூர் ஐஐடி, கரக்பூர், மேற்கு வங்காளம் 721302, இந்தியா",
    te: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ఏబీఐఎఫ్ భవనం, ఐఐటీ ఖరగ్‌పూర్, ఖరగ్‌పూర్, పశ్చిమ బెంగాల్ 721302, భారతదేశం",
    ur: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform، اے بی آئی ایف عمارت، آئی آئی ٹی کھڑگپور، کھڑگپور، مغربی بنگال 721302، ہندوستان"
  },
  "If you are not satisfied with the Centre's answer, you can take the matter to the Data Protection Board of India.": {
    as: "কেন্দ্ৰৰ উত্তৰত আপুনি সন্তুষ্ট নহ’লে, আপুনি বিষয়টো ভাৰতৰ তথ্য সুৰক্ষা ব’ৰ্ডৰ (Data Protection Board of India) ওচৰলৈ লৈ যাব পাৰে।",
    brx: "मिरुनि फिननायाव नोंथां गोजोनाब्ला, नोंथांआ आयदाखौ भारतनि डेटा संरैखाथि बर्द (Data Protection Board of India) आव लाना थांनो हायो।",
    doi: "जेकर तुस केंदर दे जवाब कन्नै संतुश्ट नेईं ओ, तां तुस एह् मामला भारत दे डेटा संरक्षण बोर्ड (Data Protection Board of India) कोल लेई जाई सकदे ओ।",
    gu: "જો તમે કેન્દ્રના જવાબથી સંતુષ્ટ ન હો, તો તમે આ બાબત ભારતના ડેટા સંરક્ષણ બોર્ડ (Data Protection Board of India) સમક્ષ લઈ જઈ શકો છો.",
    kn: "ಕೇಂದ್ರದ ಉತ್ತರದಿಂದ ನೀವು ತೃಪ್ತರಾಗದಿದ್ದರೆ, ಈ ವಿಷಯವನ್ನು ನೀವು ಭಾರತೀಯ ದತ್ತಾಂಶ ಸಂರಕ್ಷಣಾ ಮಂಡಳಿಯ (Data Protection Board of India) ಮುಂದೆ ಕೊಂಡೊಯ್ಯಬಹುದು.",
    kok: "केंद्राच्या जापेन तुमचें समाधान जालें ना जाल्यार, तुमी हें प्रकरण भारतीय डेटा संरक्षण मंडळ (Data Protection Board of India) हांचे कडेन व्हरूंक शकतात.",
    ks: "اگر تُہؠ مرکزٕکِس جوابس سٟتؠ مطمئن نہٕ آسِو، تیٚلہِ ہیٚکِو تُہؠ یہِ معاملہٕ ہندوستانٕکِس ڈیٹا تحفظ بورڈس (Data Protection Board of India) تام نِتھ۔",
    mai: "जँ अहाँ केंद्रक उत्तरसँ संतुष्ट नहि छी, तँ अहाँ ई मामला भारतक डेटा संरक्षण बोर्ड (Data Protection Board of India) क समक्ष लऽ जा सकैत छी।",
    ml: "കേന്ദ്രത്തിന്റെ മറുപടിയിൽ നിങ്ങൾ തൃപ്തരല്ലെങ്കിൽ, ഈ വിഷയം നിങ്ങൾക്ക് ഇന്ത്യൻ ഡേറ്റ സംരക്ഷണ ബോർഡിന്റെ (Data Protection Board of India) മുമ്പാകെ ഉന്നയിക്കാം.",
    mni: "ꯀꯦꯟꯗ꯭ꯔꯒꯤ ꯄꯥꯎꯈꯨꯝꯗ ꯑꯗꯣꯝ ꯅꯨꯡꯉꯥꯏꯗ꯭ꯔꯕꯗꯤ, ꯑꯗꯣꯝꯅ ꯋꯥꯐꯝ ꯑꯗꯨ ꯚꯥꯔꯠꯀꯤ ꯗꯦꯇꯥ ꯉꯥꯛꯁꯦꯟꯕ ꯕꯣꯔꯗꯇ (Data Protection Board of India) ꯄꯨꯔꯛꯄ ꯌꯥꯏ꯫",
    mr: "केंद्राच्या उत्तराने आपले समाधान न झाल्यास, आपण हे प्रकरण भारतीय डेटा संरक्षण मंडळ (Data Protection Board of India) यांच्याकडे नेऊ शकता.",
    ne: "केन्द्रको जवाफबाट तपाईं सन्तुष्ट हुनुहुन्न भने, तपाईं यो विषय भारतको डेटा संरक्षण बोर्ड (Data Protection Board of India) समक्ष लैजान सक्नुहुन्छ।",
    or: "କେନ୍ଦ୍ରର ଉତ୍ତରରେ ଆପଣ ସନ୍ତୁଷ୍ଟ ନ ହେଲେ, ଆପଣ ବିଷୟଟି ଭାରତର ତଥ୍ୟ ସୁରକ୍ଷା ମଣ୍ଡଳ (Data Protection Board of India) ନିକଟକୁ ନେଇପାରିବେ।",
    pa: "ਜੇ ਤੁਸੀਂ ਕੇਂਦਰ ਦੇ ਜਵਾਬ ਤੋਂ ਸੰਤੁਸ਼ਟ ਨਹੀਂ ਹੋ, ਤਾਂ ਤੁਸੀਂ ਇਹ ਮਾਮਲਾ ਭਾਰਤ ਦੇ ਡਾਟਾ ਹਿਫ਼ਾਜ਼ਤ ਬੋਰਡ (Data Protection Board of India) ਕੋਲ ਲਿਜਾ ਸਕਦੇ ਹੋ।",
    sa: "यदि भवान् केन्द्रस्य उत्तरेण सन्तुष्टः नास्ति, तर्हि भवान् विषयं भारतस्य दत्तांश-संरक्षण-मण्डल्याः (Data Protection Board of India) समक्षं नेतुं शक्नोति।",
    sat: "ᱡᱩᱫᱤ ᱥᱮᱱᱴᱟᱨ ᱨᱮᱭᱟᱜ ᱛᱮᱞᱟ ᱛᱮ ᱟᱢ ᱠᱩᱥᱤ ᱵᱟᱢ ᱦᱩᱭᱩᱜᱼᱟ, ᱮᱱᱠᱷᱟᱱ ᱟᱢ ᱱᱚᱣᱟ ᱢᱟᱢᱞᱟ ᱵᱷᱟᱨᱚᱛ ᱨᱮᱭᱟᱜ ᱰᱟᱴᱟ ᱨᱩᱠᱷᱤᱭᱟᱹ ᱵᱳᱨᱰ (Data Protection Board of India) ᱴᱷᱮᱱ ᱤᱫᱤ ᱫᱟᱲᱮᱭᱟᱜᱼᱟᱢ᱾",
    sd: "جيڪڏهن توهان مرڪز جي جواب مان مطمئن نه آهيو، ته توهان اهو معاملو ڀارت جي ڊيٽا جي بچاءَ واري بورڊ (Data Protection Board of India) وٽ کڻي وڃي سگھو ٿا.",
    ta: "மையத்தின் பதிலில் உங்களுக்குத் திருப்தி இல்லையென்றால், இந்த விவகாரத்தை இந்தியத் தரவுப் பாதுகாப்பு வாரியத்திடம் (Data Protection Board of India) நீங்கள் கொண்டு செல்லலாம்.",
    te: "కేంద్రం ఇచ్చిన సమాధానంతో మీరు సంతృప్తి చెందకపోతే, ఈ విషయాన్ని భారత డేటా రక్షణ బోర్డుకు (Data Protection Board of India) తీసుకెళ్ళవచ్చు.",
    ur: "اگر آپ مرکز کے جواب سے مطمئن نہیں ہیں تو آپ یہ معاملہ ہندوستان کے ڈیٹا تحفظ بورڈ (Data Protection Board of India) کے پاس لے جا سکتے ہیں۔"
  },
  "This page changes when the site changes what it collects. Last updated 26 December 2026.": {
    as: "ৱেবছাইটটোৱে কি সংগ্ৰহ কৰে, সেয়া সলনি কৰিলে এই পৃষ্ঠাটো সলনি হয়। শেষ আপডেট: 26 ডিচেম্বৰ, 2026।",
    brx: "वेबसाइटआ मा बुथुमो बेखौ सोलायब्ला बे बिलाइआ सोलायो। जोबथा खेब 26 डिसेम्बर, 2026 आव आपडेट खालामनाय।",
    doi: "जदूं साइट एह् बदलदी ऐ जे ओह् केह् कठेरदी ऐ, तां एह् सफा बदली जंदा ऐ। पिछला अपडेट: 26, दिसंबर 2026।",
    gu: "જ્યારે સાઇટ પોતે જે એકત્ર કરે છે તેમાં ફેરફાર કરે છે, ત્યારે આ પૃષ્ઠ બદલાય છે. છેલ્લું અપડેટ: 26 ડિસેમ્બર, 2026.",
    kn: "ಜಾಲತಾಣವು ತಾನು ಏನನ್ನು ಸಂಗ್ರಹಿಸುತ್ತದೆ ಎಂಬುದನ್ನು ಬದಲಿಸಿದಾಗ ಈ ಪುಟ ಬದಲಾಗುತ್ತದೆ. ಡಿಸೆಂಬರ್ 26, 2026 ರಂದು ಕೊನೆಯದಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ.",
    kok: "संकेतथळ जें जमा करता तातूंत तें बदल करता तेन्ना हें पान बदलता. निमाणो बदल 26 डिसेंबर 2026.",
    ks: "یہِ صفہٕ چھُ تیٚلہِ بدلان ییٚلہِ سایٹ یہِ بدلٲوِ زِ سُہ کیاہ چھُ جمع کران۔ ٲخری لٹہِ تازٕ کرنہٕ آمُت: دَسَمبَر 26، 2026۔",
    mai: "जखन साइट ई बदलैत अछि जे ओ की संकलित करैत अछि, तखन ई पृष्ठ बदलैत अछि। अंतिम अद्यतन: 26 दिसंबर 2026।",
    ml: "വെബ്സൈറ്റ് ശേഖരിക്കുന്ന കാര്യങ്ങളിൽ മാറ്റം വരുത്തുമ്പോൾ ഈ പേജ് മാറും. അവസാനം പുതുക്കിയത്: 2026 ഡിസംബർ 26.",
    mni: "ꯋꯦꯕꯁꯥꯏꯠ ꯑꯁꯤꯅ ꯀꯔꯤ ꯈꯣꯝꯖꯤꯟꯕꯒꯦ ꯍꯥꯏꯕꯗꯨ ꯍꯣꯡꯗꯣꯛꯂꯕꯗꯤ ꯂꯃꯥꯏ ꯑꯁꯤ ꯍꯣꯡꯂꯛꯀꯅꯤ꯫ ꯑꯔꯣꯏꯕ ꯑꯣꯏꯅ ꯑꯞꯗꯦꯠ ꯇꯧꯈꯤꯕ ꯇꯥꯡ: ꯗꯤꯁꯦꯝꯕꯔ 26, 2026꯫",
    mr: "संकेतस्थळ जे गोळा करते त्यात ते बदल करते तेव्हा हे पान बदलते. 26 डिसेंबर, 2026 रोजी शेवटचे अद्ययावत.",
    ne: "वेबसाइटले के संकलन गर्छ भन्ने कुरा बदल्दा यो पृष्ठ बदलिन्छ। 2026 डिसेम्बर 26 मा अन्तिम पटक अद्यावधिक।",
    or: "ୱେବସାଇଟଟି ଯାହା ସଂଗ୍ରହ କରେ ତାହା ବଦଳାଇଲେ ଏହି ପୃଷ୍ଠା ବଦଳେ। ଶେଷ ଅଦ୍ୟତନ: ଡିସେମ୍ବର 26, 2026।",
    pa: "ਜਦੋਂ ਸਾਈਟ ਇਹ ਬਦਲਦੀ ਹੈ ਕਿ ਉਹ ਕੀ ਇਕੱਠਾ ਕਰਦੀ ਹੈ, ਤਾਂ ਇਹ ਪੰਨਾ ਬਦਲਦਾ ਹੈ। ਆਖ਼ਰੀ ਅੱਪਡੇਟ: 26 ਦਸੰਬਰ 2026।",
    sa: "यदा जालस्थानं स्वेन सङ्गृह्यमाणं परिवर्तयति, तदा इदं पृष्ठं परिवर्तते। अन्तिमपरिवर्तनम्: 26 दिसंबरमासः 2026।",
    sat: "ᱣᱮᱵᱥᱟᱭᱤᱴ ᱪᱮᱫ ᱡᱟᱣᱨᱟᱭᱟ, ᱚᱱᱟ ᱵᱚᱫᱚᱞ ᱠᱷᱟᱱ ᱱᱚᱣᱟ ᱥᱟᱦᱴᱟ ᱵᱚᱫᱚᱞᱚᱜᱼᱟ᱾ ᱢᱩᱪᱟᱹᱫ ᱫᱷᱟᱣ 26 ᱫᱤᱥᱟᱢᱵᱟᱨ 2026 ᱨᱮ ᱟᱯᱰᱮᱴ ᱦᱩᱭ ᱮᱱᱟ᱾",
    sd: "هي صفحو تڏهن بدلجي ٿو جڏهن سائيٽ اهو بدلائي ٿي ته اها ڇا گڏ ڪري ٿي. آخري تجديد: 2026 ڊسمبر 26.",
    ta: "தளம் தான் சேகரிப்பவற்றை மாற்றும்போது இந்தப் பக்கம் மாறும். கடைசியாகப் புதுப்பிக்கப்பட்டது: 26 டிசம்பர், 2026.",
    te: "వెబ్‌సైట్ తాను సేకరించే వాటిని మార్చినప్పుడు ఈ పేజీ మారుతుంది. చివరిగా నవీకరించబడింది: 26 డిసెంబర్, 2026.",
    ur: "جب سائٹ یہ بدلتی ہے کہ وہ کیا جمع کرتی ہے تو یہ صفحہ بدل جاتا ہے۔ آخری تازہ کاری: 26 دسمبر، 2026۔"
  },
  "This notice is also published in other languages. If a translation differs from this English text, the English text applies.": {
    as: "এই জাননী আন ভাষাতো প্ৰকাশ কৰা হৈছে। কোনো অনুবাদ ইংৰাজী পাঠৰ পৰা ভিন্ন হ’লে ইংৰাজী পাঠেই প্ৰযোজ্য হ’ব।",
    brx: "बे मिथिहोनाया गुबुन रावफोरावबो दिहुनजायो। राव सोलायनाय मोनसेआ इंराजि बाथ्राजों गोरोबाब्ला, इंराजि बाथ्रानो खामानि मावो।",
    doi: "एह् सूचना होर भाशाएं च बी प्रकाशत ऐ। जेकर कोई अनुवाद अंग्रेजी पाठ थमां बक्खरा ऐ, तां अंग्रेजी पाठ गै लागू होंदा ऐ।",
    gu: "આ સૂચના અન્ય ભાષાઓમાં પણ પ્રકાશિત કરવામાં આવે છે. જો કોઈ અનુવાદ અંગ્રેજી લખાણથી અલગ હોય, તો અંગ્રેજી લખાણ લાગુ પડે છે.",
    kn: "ಈ ಹೇಳಿಕೆಯನ್ನು ಇತರ ಭಾಷೆಗಳಲ್ಲೂ ಪ್ರಕಟಿಸಲಾಗಿದೆ. ಯಾವುದೇ ಅನುವಾದವು ಇಂಗ್ಲಿಷ್ ಪಠ್ಯಕ್ಕಿಂತ ಭಿನ್ನವಾಗಿದ್ದರೆ, ಇಂಗ್ಲಿಷ್ ಪಠ್ಯವೇ ಅನ್ವಯವಾಗುತ್ತದೆ.",
    kok: "ही सुचोवणी हेर भाशांनीय उजवाडायल्या. एखादो अणकार इंग्लीश मजकुरा परस वेगळो आसल्यार, इंग्लीश मजकूरच लागू जाता.",
    ks: "یہِ اطلاع چھےٚ بییَن زبانن منٛز تہِ شایع کرنہٕ آمٕژ۔ اگر کانٛہہ ترجمہٕ انگریٖزی متنہٕ نِشہِ مختلف آسہِ، تیٚلہِ چھُ انگریٖزی متن لاگوٗ۔",
    mai: "ई सूचना आन भाषा सभमे सेहो प्रकाशित अछि। जँ कोनो अनुवाद अंग्रेजी पाठसँ भिन्न हो, तँ अंग्रेजी पाठ लागू होएत।",
    ml: "ഈ പ്രസ്താവന മറ്റു ഭാഷകളിലും പ്രസിദ്ധീകരിച്ചിട്ടുണ്ട്. ഏതെങ്കിലും വിവർത്തനം ഇംഗ്ലീഷ് പാഠത്തിൽനിന്ന് വ്യത്യസ്തമാണെങ്കിൽ, ഇംഗ്ലീഷ് പാഠമാണ് ബാധകം.",
    mni: "ꯈꯪꯍꯟꯕ ꯑꯁꯤ ꯑꯇꯣꯞꯄ ꯂꯣꯟꯁꯤꯡꯗꯁꯨ ꯐꯣꯡꯗꯣꯛꯂꯤ꯫ ꯍꯟꯊꯣꯛꯄ ꯑꯃꯥ ꯏꯪꯂꯤꯁꯇ ꯏꯔꯤꯕ ꯑꯗꯨꯗꯒꯤ ꯈꯦꯠꯅꯔꯕꯗꯤ, ꯏꯪꯂꯤꯁꯇ ꯏꯔꯤꯕ ꯑꯗꯨꯒꯤ ꯃꯇꯨꯡ ꯏꯟꯒꯅꯤ꯫",
    mr: "ही सूचना इतर भाषांमध्येही प्रकाशित केली आहे. एखादा अनुवाद इंग्रजी मजकुरापेक्षा वेगळा असल्यास, इंग्रजी मजकूरच लागू होतो.",
    ne: "यो सूचना अन्य भाषाहरूमा पनि प्रकाशित छ। कुनै अनुवाद अङ्ग्रेजी पाठभन्दा फरक भएमा, अङ्ग्रेजी पाठ नै लागू हुन्छ।",
    or: "ଏହି ବିଜ୍ଞପ୍ତି ଅନ୍ୟ ଭାଷାରେ ମଧ୍ୟ ପ୍ରକାଶିତ ହୋଇଛି। କୌଣସି ଅନୁବାଦ ଇଂରାଜୀ ପାଠଠାରୁ ଭିନ୍ନ ହେଲେ, ଇଂରାଜୀ ପାଠ ହିଁ ଲାଗୁ ହେବ।",
    pa: "ਇਹ ਸੂਚਨਾ ਹੋਰ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ ਵੀ ਪ੍ਰਕਾਸ਼ਿਤ ਕੀਤੀ ਜਾਂਦੀ ਹੈ। ਜੇ ਕੋਈ ਅਨੁਵਾਦ ਅੰਗਰੇਜ਼ੀ ਪਾਠ ਤੋਂ ਵੱਖਰਾ ਹੋਵੇ, ਤਾਂ ਅੰਗਰੇਜ਼ੀ ਪਾਠ ਲਾਗੂ ਹੁੰਦਾ ਹੈ।",
    sa: "इयं सूचना अन्यासु भाषासु अपि प्रकाशिता। यदि कश्चित् अनुवादः आङ्ग्लपाठात् भिद्यते, तर्हि आङ्ग्लपाठः एव प्रभावी भवति।",
    sat: "ᱱᱚᱣᱟ ᱥᱩᱪᱱᱟ ᱫᱚ ᱮᱴᱟᱜ ᱯᱟᱹᱨᱥᱤᱠᱚ ᱨᱮ ᱦᱚᱸ ᱪᱷᱟᱯᱟ ᱟᱠᱟᱱᱟ᱾ ᱡᱩᱫᱤ ᱢᱤᱫ ᱛᱚᱨᱡᱚᱢᱟ ᱟᱝᱜᱨᱮᱡᱤ ᱚᱞ ᱠᱷᱚᱱ ᱵᱷᱮᱜᱟᱨ ᱠᱟᱱᱟ, ᱮᱱᱠᱷᱟᱱ ᱟᱝᱜᱨᱮᱡᱤ ᱚᱞ ᱜᱮ ᱞᱟᱹᱜᱩᱜᱼᱟ᱾",
    sd: "هيءَ اطلاع ٻين ٻولين ۾ به شايع ٿيل آهي. جيڪڏهن ڪو ترجمو انگريزي متن کان مختلف هجي، ته انگريزي متن ئي لاڳو ٿئي ٿو.",
    ta: "இந்த அறிவிப்பு பிற மொழிகளிலும் வெளியிடப்பட்டுள்ளது. ஒரு மொழிபெயர்ப்பு ஆங்கில உரையிலிருந்து வேறுபட்டால், ஆங்கில உரையே பொருந்தும்.",
    te: "ఈ నోటీసు ఇతర భాషల్లో కూడా ప్రచురించబడింది. ఏదైనా అనువాదం ఆంగ్ల పాఠ్యానికి భిన్నంగా ఉంటే, ఆంగ్ల పాఠ్యమే వర్తిస్తుంది.",
    ur: "یہ اطلاع دوسری زبانوں میں بھی شائع کی گئی ہے۔ اگر کوئی ترجمہ انگریزی متن سے مختلف ہو تو انگریزی متن ہی لاگو ہوتا ہے۔"
  },
  "craftkgp.ai.coe@gmail.com": {
    as: "craftkgp.ai.coe@gmail.com",
    brx: "craftkgp.ai.coe@gmail.com",
    doi: "craftkgp.ai.coe@gmail.com",
    gu: "craftkgp.ai.coe@gmail.com",
    kn: "craftkgp.ai.coe@gmail.com",
    kok: "craftkgp.ai.coe@gmail.com",
    ks: "craftkgp.ai.coe@gmail.com",
    mai: "craftkgp.ai.coe@gmail.com",
    ml: "craftkgp.ai.coe@gmail.com",
    mni: "craftkgp.ai.coe@gmail.com",
    mr: "craftkgp.ai.coe@gmail.com",
    ne: "craftkgp.ai.coe@gmail.com",
    or: "craftkgp.ai.coe@gmail.com",
    pa: "craftkgp.ai.coe@gmail.com",
    sa: "craftkgp.ai.coe@gmail.com",
    sat: "craftkgp.ai.coe@gmail.com",
    sd: "craftkgp.ai.coe@gmail.com",
    ta: "craftkgp.ai.coe@gmail.com",
    te: "craftkgp.ai.coe@gmail.com",
    ur: "craftkgp.ai.coe@gmail.com"
  },
  "IIT Kharagpur · Centre of Excellence": {
    gu: "આઈઆઈટી ખડગપુર · Centre of Excellence",
    kn: "ಐಐಟಿ ಖರಗ್ಪುರ · Centre of Excellence",
    ks: "آئی آئی ٹی کھڑگپور · Centre of Excellence",
    ml: "ഐഐടി ഖരഗ്പുർ · Centre of Excellence",
    mr: "आयआयटी खरगपूर · Centre of Excellence",
    or: "ଆଇଆଇଟି ଖଡ଼ଗପୁର · Centre of Excellence",
    pa: "ਆਈਆਈਟੀ ਖੜਗਪੁਰ · Centre of Excellence",
    sd: "آءِ آءِ ٽي کڙگپور · Centre of Excellence",
    ta: "கரக்பூர் ஐஐடி · Centre of Excellence",
    te: "ఐఐటీ ఖరగ్‌పూర్ · Centre of Excellence",
    ur: "آئی آئی ٹی کھڑگپور · Centre of Excellence"
  },
  "Centre of Excellence for unified AI-enabled craft ecosystem platform": {
    gu: "Centre of Excellence for unified AI-enabled craft ecosystem platform",
    kn: "Centre of Excellence for unified AI-enabled craft ecosystem platform",
    ks: "Centre of Excellence for unified AI-enabled craft ecosystem platform",
    ml: "Centre of Excellence for unified AI-enabled craft ecosystem platform",
    mr: "Centre of Excellence for unified AI-enabled craft ecosystem platform",
    or: "Centre of Excellence for unified AI-enabled craft ecosystem platform",
    pa: "Centre of Excellence for unified AI-enabled craft ecosystem platform",
    sd: "Centre of Excellence for unified AI-enabled craft ecosystem platform",
    ta: "Centre of Excellence for unified AI-enabled craft ecosystem platform",
    te: "Centre of Excellence for unified AI-enabled craft ecosystem platform",
    ur: "Centre of Excellence for unified AI-enabled craft ecosystem platform"
  },
  "for unified AI-enabled craft ecosystem platform": {
    gu: "for unified AI-enabled craft ecosystem platform",
    kn: "for unified AI-enabled craft ecosystem platform",
    ks: "for unified AI-enabled craft ecosystem platform",
    ml: "for unified AI-enabled craft ecosystem platform",
    mr: "for unified AI-enabled craft ecosystem platform",
    or: "for unified AI-enabled craft ecosystem platform",
    pa: "for unified AI-enabled craft ecosystem platform",
    sd: "for unified AI-enabled craft ecosystem platform",
    ta: "for unified AI-enabled craft ecosystem platform",
    te: "for unified AI-enabled craft ecosystem platform",
    ur: "for unified AI-enabled craft ecosystem platform"
  },
  "Connecting craft, knowledge, people and technology to build a living digital ecosystem for India's rich craft heritage.": {
    gu: "ભારતના સમૃદ્ધ હસ્તકલા વારસા માટે એક જીવંત ડિજિટલ નિવસનતંત્ર રચવાના હેતુથી હસ્તકલા, જ્ઞાન, લોકો અને ટેકનોલોજીને જોડવું.",
    kn: "ಭಾರತದ ಸಮೃದ್ಧ ಕರಕುಶಲ ಪರಂಪರೆಗಾಗಿ ಒಂದು ಜೀವಂತ ಡಿಜಿಟಲ್ ಪರಿಸರ ವ್ಯವಸ್ಥೆಯನ್ನು ನಿರ್ಮಿಸಲು ಕರಕುಶಲ, ಜ್ಞಾನ, ಜನರು ಮತ್ತು ತಂತ್ರಜ್ಞಾನವನ್ನು ಬೆಸೆಯುವುದು.",
    ks: "دستکٲری، علم، افراد تہٕ ٹیکنالوجی جوڑُن، تاکہِ ہندوستانٕکِس مالامال دستکٲری ورثس خٲطرٕ اکھ زِندٕ ڈیجیٹل ماحولیاتی نظام بناونہٕ یِیہِ۔",
    ml: "ഇന്ത്യയുടെ സമ്പന്നമായ കരകൗശല പൈതൃകത്തിനായി ഒരു സജീവ ഡിജിറ്റൽ ആവാസവ്യവസ്ഥ കെട്ടിപ്പടുക്കാൻ കരകൗശലം, അറിവ്, ആളുകൾ, സാങ്കേതികവിദ്യ എന്നിവയെ ബന്ധിപ്പിക്കുന്നു.",
    mr: "भारताच्या समृद्ध हस्तकला वारशासाठी एक जिवंत डिजिटल परिसंस्था उभारण्यासाठी हस्तकला, ज्ञान, लोक आणि तंत्रज्ञान यांना जोडणे.",
    or: "ଭାରତର ସମୃଦ୍ଧ କାରୁଶିଳ୍ପ ଐତିହ୍ୟ ପାଇଁ ଏକ ଜୀବନ୍ତ ଡିଜିଟାଲ ପରିସଂସ୍ଥା ଗଢ଼ିବା ଉଦ୍ଦେଶ୍ୟରେ କାରୁଶିଳ୍ପ, ଜ୍ଞାନ, ଲୋକ ଏବଂ ପ୍ରଯୁକ୍ତିକୁ ଯୋଡ଼ିବା।",
    pa: "ਭਾਰਤ ਦੀ ਅਮੀਰ ਦਸਤਕਾਰੀ ਵਿਰਾਸਤ ਲਈ ਇੱਕ ਜੀਵੰਤ ਡਿਜੀਟਲ ਵਾਤਾਵਰਨ ਪ੍ਰਣਾਲੀ ਬਣਾਉਣ ਲਈ ਦਸਤਕਾਰੀ, ਗਿਆਨ, ਲੋਕਾਂ ਅਤੇ ਟੈਕਨੋਲੋਜੀ ਨੂੰ ਜੋੜਨਾ।",
    sd: "دستڪاري، علم، ماڻهن ۽ ٽيڪنالاجيءَ کي پاڻ ۾ ڳنڍڻ، ته جيئن ڀارت جي دستڪاريءَ جي مالامال ورثي لاءِ هڪ جيئرو ڊجيٽل ماحولياتي نظام اڏي سگھجي.",
    ta: "இந்தியாவின் வளமான கைவினை மரபுக்காக உயிர்ப்புள்ள ஒரு டிஜிட்டல் சுற்றுச்சூழல் அமைப்பை உருவாக்க, கைவினை, அறிவு, மக்கள், தொழில்நுட்பம் ஆகியவற்றை இணைத்தல்.",
    te: "భారతదేశ సుసంపన్నమైన హస్తకళా వారసత్వం కోసం ఒక సజీవ డిజిటల్ పర్యావరణ వ్యవస్థను నిర్మించేందుకు హస్తకళను, జ్ఞానాన్ని, వ్యక్తులను, సాంకేతికతను అనుసంధానించడం.",
    ur: "ہندوستان کے بھرپور دستکاری ورثے کے لیے ایک زندہ ڈیجیٹل ماحولیاتی نظام کی تعمیر کی خاطر دستکاری، علم، لوگوں اور ٹیکنالوجی کو جوڑنا۔"
  },
  "Explore the ecosystem": {
    gu: "નિવસનતંત્ર જુઓ",
    kn: "ಪರಿಸರ ವ್ಯವಸ್ಥೆಯನ್ನು ಅನ್ವೇಷಿಸಿ",
    ks: "ماحولیاتی نظام وُچھِو",
    ml: "ആവാസവ്യവസ്ഥ അടുത്തറിയുക",
    mr: "परिसंस्था पाहा",
    or: "ପରିସଂସ୍ଥାଟି ଅନ୍ୱେଷଣ କରନ୍ତୁ",
    pa: "ਵਾਤਾਵਰਨ ਪ੍ਰਣਾਲੀ ਦੀ ਪੜਚੋਲ ਕਰੋ",
    sd: "ماحولياتي نظام ڏسو",
    ta: "சுற்றுச்சூழல் அமைப்பை அறிக",
    te: "పర్యావరణ వ్యవస్థను అన్వేషించండి",
    ur: "ماحولیاتی نظام دیکھیں"
  },
  "Discover our research": {
    gu: "અમારું સંશોધન જાણો",
    kn: "ನಮ್ಮ ಸಂಶೋಧನೆಯನ್ನು ಕಂಡುಕೊಳ್ಳಿ",
    ks: "سٲنٛز تحقیق دریافت کٔرِو",
    ml: "ഞങ്ങളുടെ ഗവേഷണം കണ്ടെത്തുക",
    mr: "आमचे संशोधन जाणून घ्या",
    or: "ଆମର ଗବେଷଣା ବିଷୟରେ ଜାଣନ୍ତୁ",
    pa: "ਸਾਡੀ ਖੋਜ ਨੂੰ ਲੱਭੋ",
    sd: "اسان جي تحقيق دريافت ڪريو",
    ta: "எங்கள் ஆராய்ச்சியைக் கண்டறிக",
    te: "మా పరిశోధనను కనుగొనండి",
    ur: "ہماری تحقیق دریافت کریں"
  },
  "Why this work exists": {
    gu: "આ કાર્ય શા માટે છે",
    kn: "ಈ ಕೆಲಸದ ಹಿಂದಿನ ಕಾರಣ",
    ks: "یہِ کٲم کیازِ چھےٚ ضروری",
    ml: "ഈ പ്രവർത്തനം എന്തുകൊണ്ട്",
    mr: "या कामामागचे कारण",
    or: "ଏହି କାମ କାହିଁକି ଆବଶ୍ୟକ",
    pa: "ਇਹ ਕੰਮ ਕਿਉਂ ਕੀਤਾ ਜਾਂਦਾ ਹੈ",
    sd: "هي ڪم ڇو آهي",
    ta: "இந்தப் பணி ஏன் உள்ளது",
    te: "ఈ పని వెనుక కారణం",
    ur: "یہ کام کیوں کیا جا رہا ہے"
  },
  "A craft is a memory that has to be used to survive": {
    gu: "હસ્તકલા એક એવી સ્મૃતિ છે, જેને ટકી રહેવા માટે ઉપયોગમાં લેવી પડે છે",
    kn: "ಕರಕುಶಲ ಕಲೆ ಎಂಬುದು ಬಳಕೆಯಲ್ಲಿದ್ದರೆ ಮಾತ್ರ ಉಳಿಯುವ ಒಂದು ನೆನಪು",
    ks: "دستکٲری چھےٚ اکھ یاد، یۄس استعمال گژھنہٕ ورٲے زِندٕ روزِتھ ہیٚکہِ نہٕ",
    ml: "ഉപയോഗത്തിലിരുന്നാൽ മാത്രം അതിജീവിക്കുന്ന ഒരു ഓർമയാണ് കരകൗശലം",
    mr: "हस्तकला ही अशी स्मृती आहे, जिचा वापर होत राहिला तरच ती टिकते",
    or: "କାରୁଶିଳ୍ପ ଏକ ସ୍ମୃତି, ଯାହା ବ୍ୟବହାର ହେଉଥିଲେ ହିଁ ବଞ୍ଚି ରହେ",
    pa: "ਦਸਤਕਾਰੀ ਇੱਕ ਅਜਿਹੀ ਯਾਦ ਹੈ, ਜਿਸ ਨੂੰ ਬਚੇ ਰਹਿਣ ਲਈ ਵਰਤੋਂ ਵਿੱਚ ਰਹਿਣਾ ਪੈਂਦਾ ਹੈ",
    sd: "دستڪاري هڪ اهڙي يادگيري آهي جنهن کي جيئرو رهڻ لاءِ ڪم ۾ آڻڻو پوي ٿو",
    ta: "கைவினை என்பது, நிலைத்திருக்க வேண்டுமானால் பயன்படுத்தப்பட வேண்டிய ஒரு நினைவு",
    te: "హస్తకళ అనేది మనుగడ సాగించాలంటే ఉపయోగంలో ఉండాల్సిన ఒక జ్ఞాపకం",
    ur: "دستکاری ایک ایسی یادداشت ہے جسے باقی رہنے کے لیے برتا جانا ضروری ہے"
  },
  "Four things have to hold at once for a tradition to reach the next generation. This is what happens when one of them gives way — and what a record can do about it.": {
    gu: "કોઈ પરંપરા આગામી પેઢી સુધી પહોંચે તે માટે ચાર બાબતો એકસાથે ટકી રહેવી જોઈએ. અહીં બતાવ્યું છે કે તેમાંથી કોઈ એક તૂટી પડે ત્યારે શું થાય છે — અને અભિલેખ તે વિશે શું કરી શકે છે.",
    kn: "ಒಂದು ಸಂಪ್ರದಾಯ ಮುಂದಿನ ತಲೆಮಾರನ್ನು ತಲುಪಬೇಕಾದರೆ ನಾಲ್ಕು ಸಂಗತಿಗಳು ಏಕಕಾಲದಲ್ಲಿ ಗಟ್ಟಿಯಾಗಿ ಉಳಿದಿರಬೇಕು. ಅವುಗಳಲ್ಲಿ ಒಂದು ಕುಸಿದಾಗ ಏನಾಗುತ್ತದೆ ಎಂಬುದು ಇಲ್ಲಿದೆ — ಮತ್ತು ಅದರ ಬಗ್ಗೆ ಒಂದು ದಾಖಲೆ ಏನು ಮಾಡಬಲ್ಲದು ಎಂಬುದೂ.",
    ks: "کُنہِ روایتہِ برٛونٛہِمہِ نسلہِ تام واتنہٕ خٲطرٕ چھُ ضروری زِ ژور کتھہٕ روزن اکہِ وِزِ قٲیِم۔ یتہِ چھُ ہاونہٕ آمُت زِ ییٚلہِ یِمن منٛزٕ اکھ ژٹِ، تیٚلہِ کیاہ چھُ سپدان — تہٕ ریکارڈ کیاہ کٔرِتھ ہیٚکہِ امہِ متعلق۔",
    ml: "ഒരു പാരമ്പര്യം അടുത്ത തലമുറയിലെത്താൻ നാലു കാര്യങ്ങൾ ഒരേസമയം നിലനിൽക്കണം. അവയിലൊന്ന് തകരുമ്പോൾ എന്തു സംഭവിക്കുന്നു എന്നതും — അതിനെക്കുറിച്ച് ഒരു രേഖയ്ക്ക് എന്തു ചെയ്യാനാകും എന്നതുമാണ് ഇവിടെ.",
    mr: "एखादी परंपरा पुढच्या पिढीपर्यंत पोहोचायची असेल, तर चार गोष्टी एकाच वेळी टिकून राहाव्या लागतात. त्यांपैकी एखादी गोष्ट ढासळली की काय होते — आणि त्याबाबत नोंद काय करू शकते — ते येथे आहे.",
    or: "କୌଣସି ପରମ୍ପରା ପରବର୍ତ୍ତୀ ପିଢ଼ି ପର୍ଯ୍ୟନ୍ତ ପହଞ୍ଚିବା ପାଇଁ ଚାରୋଟି ଜିନିଷ ଏକାସାଙ୍ଗରେ ଟିକି ରହିବା ଆବଶ୍ୟକ। ସେଥିରୁ ଗୋଟିଏ ଭାଙ୍ଗିପଡ଼ିଲେ ଯାହା ଘଟେ, ଏଠାରେ ତାହା ଅଛି — ଏବଂ ସେତେବେଳେ ଏକ ଅଭିଲେଖ ଯାହା କରିପାରେ।",
    pa: "ਕਿਸੇ ਪਰੰਪਰਾ ਦੇ ਅਗਲੀ ਪੀੜ੍ਹੀ ਤੱਕ ਪਹੁੰਚਣ ਲਈ ਚਾਰ ਚੀਜ਼ਾਂ ਦਾ ਇੱਕੋ ਸਮੇਂ ਟਿਕੇ ਰਹਿਣਾ ਜ਼ਰੂਰੀ ਹੈ। ਇੱਥੇ ਦੱਸਿਆ ਗਿਆ ਹੈ ਕਿ ਜਦੋਂ ਉਨ੍ਹਾਂ ਵਿੱਚੋਂ ਇੱਕ ਜਵਾਬ ਦੇ ਜਾਂਦੀ ਹੈ ਤਾਂ ਕੀ ਹੁੰਦਾ ਹੈ — ਅਤੇ ਇੱਕ ਰਿਕਾਰਡ ਇਸ ਬਾਰੇ ਕੀ ਕਰ ਸਕਦਾ ਹੈ।",
    sd: "ڪنهن روايت کي ايندڙ نسل تائين پهچڻ لاءِ چئن ڳالهين جو هڪ ئي وقت قائم رهڻ ضروري آهي. هتي اهو ٻڌايل آهي ته جڏهن انهن مان ڪا هڪ ڳالهه ٽٽي پوي ٿي ته ڇا ٿئي ٿو — ۽ ان بابت هڪ رڪارڊ ڇا ڪري سگھي ٿو.",
    ta: "ஒரு மரபு அடுத்த தலைமுறையைச் சென்றடைய, நான்கு கூறுகள் ஒரே நேரத்தில் நிலைத்து நிற்க வேண்டும். அவற்றில் ஒன்று தளரும்போது என்ன நடக்கிறது என்பதும் — அதைப் பற்றி ஒரு பதிவால் என்ன செய்ய முடியும் என்பதும் இங்கே உள்ளன.",
    te: "ఒక సంప్రదాయం తదుపరి తరానికి చేరాలంటే నాలుగు అంశాలు ఒకేసారి నిలిచి ఉండాలి. వాటిలో ఒకటి నిలవలేకపోయినప్పుడు ఏమి జరుగుతుందో ఇది తెలియజేస్తుంది — దాని విషయంలో ఒక రికార్డు ఏమి చేయగలదో కూడా.",
    ur: "کسی روایت کے اگلی نسل تک پہنچنے کے لیے چار چیزوں کا ایک ساتھ قائم رہنا ضروری ہے۔ جب ان میں سے کوئی ایک جواب دے جائے تو یہ ہوتا ہے — اور ریکارڈ اس بارے میں یہ کر سکتا ہے۔"
  },
  "The hand": {
    gu: "હાથ",
    kn: "ಕೈ",
    ks: "اتھ",
    ml: "കൈ",
    mr: "हात",
    or: "ହାତ",
    pa: "ਹੱਥ",
    sd: "هٿ",
    ta: "கை",
    te: "చేయి",
    ur: "ہاتھ"
  },
  "It lives in a body before it lives anywhere else": {
    gu: "તે બીજે ક્યાંય જીવે તે પહેલાં શરીરમાં જીવે છે",
    kn: "ಬೇರೆಲ್ಲಿಯೂ ಜೀವಿಸುವ ಮೊದಲು ಅದು ಒಂದು ದೇಹದಲ್ಲಿ ಜೀವಿಸುತ್ತದೆ",
    ks: "یہِ چھےٚ کُنہِ بییہِ جایہِ روزنہٕ برٛونٛہہ جسمس منٛز روزان",
    ml: "മറ്റെവിടെയും ജീവിക്കുന്നതിനു മുമ്പ് അത് ഒരു ശരീരത്തിൽ ജീവിക്കുന്നു",
    mr: "ती इतर कुठेही वसण्याआधी शरीरात वसते",
    or: "ଅନ୍ୟ କୌଣସି ସ୍ଥାନରେ ରହିବା ପୂର୍ବରୁ ଏହା ଏକ ଶରୀରରେ ରହେ",
    pa: "ਇਹ ਹੋਰ ਕਿਤੇ ਵੀ ਵੱਸਣ ਤੋਂ ਪਹਿਲਾਂ ਸਰੀਰ ਵਿੱਚ ਵੱਸਦੀ ਹੈ",
    sd: "اها ٻئي ڪنهن به هنڌ رهڻ کان اڳ هڪ جسم ۾ رهي ٿي",
    ta: "வேறு எங்கும் வாழ்வதற்கு முன், அது ஓர் உடலில் வாழ்கிறது",
    te: "అది మరెక్కడైనా జీవించడానికి ముందు ఒక శరీరంలో జీవిస్తుంది",
    ur: "یہ کسی اور جگہ بسنے سے پہلے ایک جسم میں بستی ہے"
  },
  "A block printer judges the pressure of a stamp by the sound it makes on the cloth. A weaver knows a thread is wrong before their eye finds it.\n\nNone of that is written down anywhere, because it was never learnt from writing. It passed from one pair of hands to another across a shared table, over the years it takes for a movement to stop being a decision.\n\nThat is why a craft cannot be recovered from its objects alone. The finished cloth is the residue of the knowledge, not the knowledge.": {
    gu: "બીબાં છાપકામ કરનાર કાપડ પર પડતી છાપ જે અવાજ કરે છે, તેના પરથી તેનું દબાણ પારખે છે. પોતાની આંખે પકડાય તે પહેલાં જ વણકર જાણી જાય છે કે કોઈ તાર ખોટો છે.\n\nતેમાંનું કંઈ પણ ક્યાંય લખાયેલું નથી, કારણ કે તે ક્યારેય લખાણમાંથી શીખવામાં આવ્યું જ ન હતું. તે એક સહિયારા મેજ પર એક જોડી હાથમાંથી બીજી જોડી હાથ સુધી પહોંચ્યું, એટલાં વર્ષો દરમિયાન, જેટલાં વર્ષો કોઈ હલનચલનને નિર્ણય મટી જવામાં લાગે છે.\n\nઆથી જ કોઈ હસ્તકલાને ફક્ત તેની વસ્તુઓ પરથી પાછી મેળવી શકાતી નથી. તૈયાર કાપડ જ્ઞાનનો અવશેષ છે, જ્ઞાન નથી.",
    kn: "ಅಚ್ಚು ಮುದ್ರಣಕಾರರು ಬಟ್ಟೆಯ ಮೇಲೆ ಅಚ್ಚು ಒತ್ತಿದಾಗ ಬರುವ ಸದ್ದಿನಿಂದಲೇ ಅದರ ಒತ್ತಡವನ್ನು ಅಂದಾಜಿಸುತ್ತಾರೆ. ನೇಕಾರರಿಗೆ ದಾರವೊಂದು ತಪ್ಪಾಗಿದೆ ಎಂಬುದು ತಮ್ಮ ಕಣ್ಣಿಗೆ ಅದು ಕಾಣುವ ಮೊದಲೇ ತಿಳಿಯುತ್ತದೆ.\n\nಅದರಲ್ಲಿ ಯಾವುದನ್ನೂ ಎಲ್ಲಿಯೂ ಬರೆದಿಟ್ಟಿಲ್ಲ, ಏಕೆಂದರೆ ಅದನ್ನು ಎಂದೂ ಬರಹದಿಂದ ಕಲಿತಿರಲಿಲ್ಲ. ಒಂದು ಚಲನೆ ಇನ್ನು ನಿರ್ಧಾರವಾಗಿ ಉಳಿಯದಂತಾಗಲು ಬೇಕಾಗುವ ವರ್ಷಗಳುದ್ದಕ್ಕೂ, ಹಂಚಿಕೊಂಡ ಮೇಜಿನ ಮೇಲೆ, ಅದು ಒಂದು ಜೋಡಿ ಕೈಗಳಿಂದ ಇನ್ನೊಂದು ಜೋಡಿ ಕೈಗಳಿಗೆ ಸಾಗಿತು.\n\nಆದ್ದರಿಂದಲೇ ಒಂದು ಕರಕುಶಲ ಕಲೆಯನ್ನು ಅದರ ವಸ್ತುಗಳಿಂದ ಮಾತ್ರ ಮರಳಿ ಪಡೆಯಲು ಸಾಧ್ಯವಿಲ್ಲ. ಸಿದ್ಧಗೊಂಡ ಬಟ್ಟೆ ಜ್ಞಾನದ ಉಳಿಕೆ, ಜ್ಞಾನವಲ್ಲ.",
    ks: "بلاک چھانپ کرن وول چھُ ٹھپُک دباو تمہِ آوازِ سٟتؠ پرکھان یۄس یہِ کَپرس پؠٹھ کڈان چھُ۔ وۄوُر چھُ اچھہِ سٟتؠ وُچھنہٕ برٛونٛہہٕے زانان زِ کانٛہہ تار چھُ غلط۔\n\nامہِ منٛزٕ چھُنہٕ کینٛہہ تہِ کُنہِ جایہِ لیٚکھنہٕ آمُت، کیازِ یہِ آو نہٕ زانٛہہ تحریرِ ذریعہٕ ہیچھنہٕ۔ یہِ ووت اکہِ مشترکہ میزِ پؠٹھ اتھن ہٕنٛدِس أکِس جوڑس پؠٹھٕ بییہِ جوڑس تام، تِمن ؤرین دوران یِم کُنہِ حرکتہِ فیصلہٕ نہٕ روزنس لگان چھِ۔\n\nیِہٕے چھُ وجہ زِ کانٛہہ دستکٲری ہیٚکہِ نہٕ صِرف پنٕنین چیزن منٛزٕ دوبارٕ حٲصل کرنہٕ یِتھ۔ تیار کَپُر چھُ علمُک بچمُت حصہٕ، نہٕ زِ علم پانہٕ۔",
    ml: "അച്ചുമുദ്രണം ചെയ്യുന്നവർ തുണിയിൽ അച്ച് പതിയുമ്പോഴുള്ള ശബ്ദം കേട്ട് അതിന്റെ മർദം വിലയിരുത്തുന്നു. ഒരു നൂൽ പിഴച്ചെന്ന് സ്വന്തം കണ്ണ് കണ്ടെത്തുംമുമ്പേ നെയ്ത്തുകാർ അറിയുന്നു.\n\nഇതൊന്നും എവിടെയും എഴുതിവച്ചിട്ടില്ല, കാരണം ഇത് ഒരിക്കലും എഴുത്തിൽനിന്നു പഠിച്ചതല്ല. ഒരു ചലനം ഒരു തീരുമാനമല്ലാതായിത്തീരാൻ വേണ്ടിവരുന്ന വർഷങ്ങളിലൂടെ, പങ്കിട്ട ഒരു മേശയ്ക്കു കുറുകെ, ഒരു ജോടി കൈകളിൽനിന്ന് മറ്റൊരു ജോടിയിലേക്ക് അതു കൈമാറിവന്നു.\n\nഅതുകൊണ്ടാണ് ഒരു കരകൗശലത്തെ അതിന്റെ വസ്തുക്കളിൽനിന്നു മാത്രം വീണ്ടെടുക്കാൻ കഴിയാത്തത്. പൂർത്തിയായ തുണി അറിവിന്റെ അവശിഷ്ടമാണ്, അറിവല്ല.",
    mr: "ठसा कापडावर उमटताना होणाऱ्या आवाजावरून ठसा छपाई करणारा त्याचा दाब अजमावतो. धाग्यात चूक आहे, हे डोळ्यांना दिसण्याआधीच विणकराला कळते.\n\nयापैकी काहीही कुठेही लिहून ठेवलेले नाही, कारण ते कधीच लिखाणातून शिकले गेले नाही. ते एका सामायिक मेजावर, हातांच्या एका जोडीकडून दुसऱ्या जोडीकडे गेले — एखादी हालचाल निर्णय न उरण्यासाठी जितकी वर्षे लागतात, तितक्या वर्षांत.\n\nम्हणूनच एखादी हस्तकला केवळ तिच्या वस्तूंवरून पुन्हा मिळवता येत नाही. तयार कापड हा ज्ञानाचा अवशेष आहे, ज्ञान नव्हे.",
    or: "ଜଣେ ବ୍ଲକ ଛପା କାରିଗର କପଡ଼ା ଉପରେ ଛାପର ଶବ୍ଦ ଶୁଣି ତାହାର ଚାପ ଆକଳନ କରନ୍ତି। ଜଣେ ବୁଣାକାର ଆଖିରେ ଧରିବା ପୂର୍ବରୁ ହିଁ ଜାଣିପାରନ୍ତି ଯେ ଗୋଟିଏ ସୂତା ଭୁଲ୍ ଅଛି।\n\nଏସବୁର କିଛି ବି କେଉଁଠି ଲେଖାଯାଇନାହିଁ, କାରଣ ଏହା କେବେ ଲେଖାରୁ ଶିଖାଯାଇନଥିଲା। ଏକା ଟେବୁଲରେ ବସି ଏହା ଗୋଟିଏ ଯୋଡ଼ା ହାତରୁ ଆଉ ଏକ ଯୋଡ଼ା ହାତକୁ ଆସିଛି, ଯେତେ ବର୍ଷ ଲାଗେ ଗୋଟିଏ ଗତି ଆଉ ନିଷ୍ପତ୍ତି ହୋଇ ନ ରହିବାକୁ, ସେତେ ବର୍ଷ ଧରି।\n\nସେଥିପାଇଁ କେବଳ ତାହାର ବସ୍ତୁଗୁଡ଼ିକରୁ ଗୋଟିଏ କାରୁଶିଳ୍ପକୁ ପୁନରୁଦ୍ଧାର କରାଯାଇପାରିବ ନାହିଁ। ତିଆରି ସରିଥିବା କପଡ଼ା ହେଉଛି ଜ୍ଞାନର ଅବଶେଷ, ଜ୍ଞାନ ନୁହେଁ।",
    pa: "ਠੱਪੇ ਨਾਲ ਛਪਾਈ ਕਰਨ ਵਾਲਾ ਕਾਰੀਗਰ ਕੱਪੜੇ ’ਤੇ ਠੱਪੇ ਦੀ ਆਵਾਜ਼ ਤੋਂ ਉਸ ਦੇ ਦਬਾਅ ਨੂੰ ਪਰਖਦਾ ਹੈ। ਜੁਲਾਹੇ ਨੂੰ ਪਤਾ ਲੱਗ ਜਾਂਦਾ ਹੈ ਕਿ ਕੋਈ ਧਾਗਾ ਗ਼ਲਤ ਹੈ, ਇਸ ਤੋਂ ਪਹਿਲਾਂ ਕਿ ਉਸ ਦੀ ਅੱਖ ਉਸ ਨੂੰ ਲੱਭੇ।\n\nਇਸ ਵਿੱਚੋਂ ਕੁਝ ਵੀ ਕਿਤੇ ਲਿਖਿਆ ਹੋਇਆ ਨਹੀਂ, ਕਿਉਂਕਿ ਇਹ ਕਦੇ ਲਿਖਤ ਤੋਂ ਸਿੱਖਿਆ ਹੀ ਨਹੀਂ ਗਿਆ। ਇਹ ਇੱਕ ਸਾਂਝੇ ਮੇਜ਼ ਦੇ ਆਰ-ਪਾਰ ਇੱਕ ਜੋੜੀ ਹੱਥਾਂ ਤੋਂ ਦੂਜੀ ਜੋੜੀ ਤੱਕ ਪਹੁੰਚਿਆ, ਉਨ੍ਹਾਂ ਸਾਲਾਂ ਦੌਰਾਨ, ਜਿੰਨੇ ਕਿਸੇ ਹਰਕਤ ਨੂੰ ਫ਼ੈਸਲਾ ਨਾ ਰਹਿਣ ਵਿੱਚ ਲੱਗਦੇ ਹਨ।\n\nਇਸੇ ਲਈ ਕਿਸੇ ਦਸਤਕਾਰੀ ਨੂੰ ਸਿਰਫ਼ ਉਸ ਦੀਆਂ ਵਸਤਾਂ ਤੋਂ ਮੁੜ ਹਾਸਲ ਨਹੀਂ ਕੀਤਾ ਜਾ ਸਕਦਾ। ਤਿਆਰ ਕੱਪੜਾ ਗਿਆਨ ਦੀ ਰਹਿੰਦ-ਖੂੰਹਦ ਹੈ, ਗਿਆਨ ਨਹੀਂ।",
    sd: "ٺپي سان ڇپائي ڪندڙ ڪاريگر ٺپي جو دٻاءُ ان آواز مان پرکي ٿو جيڪو اهو ڪپڙي تي ڪري ٿو. اڻندڙ کي سندس اک کي نظر اچڻ کان اڳ ئي خبر پئجي وڃي ٿي ته ڪو ڌاڳو غلط آهي.\n\nانهن مان ڪا به ڳالهه ڪٿي به لکيل ناهي، ڇو ته اها ڪڏهن به لکت مان سکي ئي نه وئي. اها هڪ گڏيل ميز جي آرپار هٿن جي هڪ جوڙي کان ٻي جوڙي تائين پهتي، انهن سالن ۾، جيڪي ڪنهن حرڪت کي فيصلو نه رهڻ تائين لڳن ٿا.\n\nان ڪري ئي ڪنهن دستڪاريءَ کي رڳو ان جي شين مان ٻيهر حاصل نٿو ڪري سگھجي. تيار ڪپڙو علم جي رهند آهي، علم ناهي.",
    ta: "அச்சுக்கட்டையால் அச்சிடுபவர், ஓர் அச்சு துணியின் மீது எழுப்பும் ஒலியைக் கொண்டே அதன் அழுத்தத்தை மதிப்பிடுகிறார். ஒரு நூல் தவறாக இருப்பதைத் தம் கண் கண்டுபிடிப்பதற்கு முன்பே ஒரு நெசவாளர் அறிந்துவிடுகிறார்.\n\nஇவற்றில் எதுவும் எங்கும் எழுதி வைக்கப்படவில்லை; ஏனெனில், இது ஒருபோதும் எழுத்திலிருந்து கற்கப்படவில்லை. பகிர்ந்துகொள்ளப்பட்ட ஒரு மேசையின் குறுக்கே, ஓர் இணைக் கைகளிலிருந்து மற்றோர் இணைக் கைகளுக்கு இது கைமாறியது — ஓர் அசைவு, யோசித்து எடுக்கப்படும் முடிவாக இல்லாமல் போவதற்கு ஆகும் ஆண்டுகளின் ஊடாக.\n\nஅதனால்தான், ஒரு கைவினையை அதன் பொருட்களிலிருந்து மட்டும் மீட்டெடுக்க முடியாது. முடிக்கப்பட்ட துணி அறிவின் எச்சமே தவிர, அறிவு அல்ல.",
    te: "అచ్చు అద్దకం చేసేవారు అచ్చు వస్త్రంపై చేసే శబ్దాన్ని బట్టి దాని ఒత్తిడిని అంచనా వేస్తారు. ఏదైనా దారం తప్పుగా ఉందని తమ కంటికి కనిపించకముందే నేతకారులకు తెలుస్తుంది.\n\nఇందులో ఏదీ ఎక్కడా రాసి లేదు, ఎందుకంటే దీనిని ఎన్నడూ రాతల నుండి నేర్చుకోలేదు. ఒక కదలిక ఇక నిర్ణయం కాకుండా పోవడానికి పట్టే సంవత్సరాల పాటు, ఒక ఉమ్మడి బల్ల మీదుగా ఒక జత చేతుల నుండి మరో జత చేతులకు ఇది అందింది.\n\nఅందుకే ఒక హస్తకళను కేవలం దాని వస్తువుల నుండి తిరిగి పొందలేం. తయారైన వస్త్రం జ్ఞానానికి అవశేషం, జ్ఞానం కాదు.",
    ur: "ٹھپے سے چھپائی کرنے والا ٹھپے کے دباؤ کو اس آواز سے پرکھتا ہے جو وہ کپڑے پر پیدا کرتا ہے۔ بنکر جان لیتا ہے کہ کوئی دھاگا غلط ہے، اس سے پہلے کہ اس کی آنکھ اسے ڈھونڈ پائے۔\n\nاس میں سے کچھ بھی کہیں لکھا ہوا نہیں ہے، کیونکہ یہ کبھی تحریر سے سیکھا ہی نہیں گیا۔ یہ ایک مشترکہ میز کے آر پار ہاتھوں کی ایک جوڑی سے دوسری جوڑی تک پہنچا، ان برسوں کے دوران جو کسی حرکت کو فیصلہ نہ رہنے میں لگتے ہیں۔\n\nاسی لیے کسی دستکاری کو صرف اس کی اشیا سے دوبارہ حاصل نہیں کیا جا سکتا۔ تیار کپڑا علم کی باقیات ہے، علم نہیں۔"
  },
  "Printing by hand at Halasur, Karnataka.": {
    gu: "હલસૂર, કર્ણાટકમાં હાથ વડે છાપકામ.",
    kn: "ಕರ್ನಾಟಕದ ಹಲಸೂರಿನಲ್ಲಿ ಕೈಯಿಂದ ಮುದ್ರಣ.",
    ks: "ہلسوٗر، کرناٹک منٛز اتھہٕ سٟتؠ چھانپ۔",
    ml: "കർണ്ണാടകയിലെ ഹലസൂരിൽ കൈകൊണ്ടുള്ള മുദ്രണം.",
    mr: "हलसूर, कर्नाटक येथे हाताने छपाई.",
    or: "ହଲସୁର, କର୍ଣ୍ଣାଟକରେ ହାତରେ ଛପା କାମ।",
    pa: "ਕਰਨਾਟਕ ਦੇ ਹਲਸੂਰ ਵਿੱਚ ਹੱਥ ਨਾਲ ਛਪਾਈ।",
    sd: "هلاسور، ڪرناٽڪ ۾ هٿ سان ڇپائي.",
    ta: "கர்நாடகத்தின் அலசூரில் கையால் அச்சிடுதல்.",
    te: "కర్నాటకలోని హలసూరులో చేతి అద్దకం.",
    ur: "ہلسور، کرناٹک میں ہاتھ سے چھپائی۔"
  },
  "The material": {
    gu: "સામગ્રી",
    kn: "ಸಾಮಗ್ರಿ",
    ks: "مواد",
    ml: "സാമഗ്രി",
    mr: "साहित्य",
    or: "ସାମଗ୍ରୀ",
    pa: "ਸਮੱਗਰੀ",
    sd: "مواد",
    ta: "மூலப்பொருள்",
    te: "పదార్థం",
    ur: "مواد"
  },
  "It depends on things that can quietly stop existing": {
    gu: "તે એવી વસ્તુઓ પર આધાર રાખે છે, જેનું અસ્તિત્વ ચૂપચાપ સમાપ્ત થઈ શકે છે",
    kn: "ಸದ್ದಿಲ್ಲದೆ ಇಲ್ಲವಾಗಬಲ್ಲ ಸಂಗತಿಗಳನ್ನು ಅದು ಅವಲಂಬಿಸಿದೆ",
    ks: "یہِ چھےٚ تِمن چیزن پؠٹھ منحصر یِم خاموشی سان ختم گٔژھِتھ ہیٚکن",
    ml: "നിശ്ശബ്ദമായി ഇല്ലാതാകാവുന്ന വസ്തുക്കളെയാണ് അത് ആശ്രയിക്കുന്നത്",
    mr: "ती अशा गोष्टींवर अवलंबून असते, ज्या शांतपणे नाहीशा होऊ शकतात",
    or: "ଏହା ଏପରି ଜିନିଷ ଉପରେ ନିର୍ଭର କରେ, ଯାହା ଚୁପଚାପ୍ ଲୋପ ପାଇଯାଇପାରେ",
    pa: "ਇਹ ਉਨ੍ਹਾਂ ਚੀਜ਼ਾਂ ’ਤੇ ਨਿਰਭਰ ਕਰਦੀ ਹੈ ਜੋ ਚੁੱਪ-ਚਾਪ ਮਿਟ ਸਕਦੀਆਂ ਹਨ",
    sd: "اها انهن شين تي ٻڌل آهي جيڪي خاموشيءَ سان ختم ٿي سگھن ٿيون",
    ta: "அமைதியாக இல்லாமல் போகக்கூடியவற்றை அது சார்ந்திருக்கிறது",
    te: "అది నిశ్శబ్దంగా ఉనికిని కోల్పోగల వాటిపై ఆధారపడి ఉంటుంది",
    ur: "یہ ان چیزوں پر منحصر ہے جو خاموشی سے ناپید ہو سکتی ہیں"
  },
  "An indigo vat is a living culture that has to be fed and kept warm. A particular clay comes from one riverbank. A dye comes from a plant somebody has to still be growing.\n\nWhen a supply chain changes, the practice changes with it — and usually not by choice. A synthetic substitute arrives because the original became unobtainable, and a generation later nobody remembers what the original did differently.": {
    gu: "ગળીનો કુંડ સૂક્ષ્મજીવોનું એક જીવંત સંવર્ધન છે, જેને ખોરાક આપવો પડે છે અને ગરમ રાખવું પડે છે. કોઈ ચોક્કસ માટી એક જ નદીકાંઠેથી આવે છે. કોઈ રંગ એવા છોડમાંથી આવે છે, જેને કોઈએ હજી પણ ઉગાડતા રહેવું પડે.\n\nજ્યારે પુરવઠા સાંકળ બદલાય છે, ત્યારે તેની સાથે પ્રથા પણ બદલાય છે — અને સામાન્ય રીતે પોતાની પસંદગીથી નહીં. કોઈ કૃત્રિમ વિકલ્પ એટલા માટે આવે છે કે મૂળ વસ્તુ મળવી બંધ થઈ ગઈ, અને એક પેઢી પછી કોઈને યાદ નથી રહેતું કે મૂળ વસ્તુ જુદું શું કરતી હતી.",
    kn: "ಇಂಡಿಗೋ ತೊಟ್ಟಿ ಎಂಬುದು ಆಹಾರ ನೀಡುತ್ತಾ ಬೆಚ್ಚಗಿಡಬೇಕಾದ ಸೂಕ್ಷ್ಮಜೀವಿಗಳ ಒಂದು ಜೀವಂತ ಸಮೂಹ. ಒಂದು ನಿರ್ದಿಷ್ಟ ಜೇಡಿಮಣ್ಣು ಒಂದೇ ನದಿದಡದಿಂದ ಬರುತ್ತದೆ. ಒಂದು ಬಣ್ಣ, ಯಾರಾದರೂ ಇನ್ನೂ ಬೆಳೆಸುತ್ತಿರಲೇಬೇಕಾದ ಒಂದು ಸಸ್ಯದಿಂದ ಬರುತ್ತದೆ.\n\nಪೂರೈಕೆ ಸರಪಳಿ ಬದಲಾದಾಗ, ಅದರೊಂದಿಗೆ ಆಚರಣೆಯೂ ಬದಲಾಗುತ್ತದೆ — ಮತ್ತು ಸಾಮಾನ್ಯವಾಗಿ ಸ್ವಇಚ್ಛೆಯಿಂದ ಅಲ್ಲ. ಮೂಲ ವಸ್ತು ದೊರೆಯದಂತಾದ ಕಾರಣ ಸಂಶ್ಲೇಷಿತ ಬದಲಿಯೊಂದು ಬರುತ್ತದೆ, ಮತ್ತು ಒಂದು ತಲೆಮಾರಿನ ನಂತರ ಮೂಲ ವಸ್ತು ಏನನ್ನು ಬೇರೆ ರೀತಿಯಲ್ಲಿ ಮಾಡುತ್ತಿತ್ತು ಎಂಬುದು ಯಾರಿಗೂ ನೆನಪಿರುವುದಿಲ್ಲ.",
    ks: "نیلُک کُنٛڈ چھُ اکھ زِندٕ خمیر، یَتھ کھیٚن دِنٕچ تہٕ گرم تھاونٕچ ضرورت چھےٚ۔ کانٛہہ خاص مٹی چھےٚ أکِس دریاوٕ بٔٹھس پؠٹھٕ یِوان۔ کانٛہہ رنگ چھُ تِتھ بوٗٹس منٛزٕ یِوان یُس کٲنٛسہِ وُنی تہِ کاشت کرُن پَزِ۔\n\nییٚلہِ سپلائی چین بدلان چھےٚ، تیٚلہِ چھُ طریقہٕ تہِ امہِ سٟتؠ بدلان — تہٕ اکثر پنٕنہِ مرضی سٟتؠ نہٕ۔ کانٛہہ مصنوعی متبادل چھُ یِوان، کیازِ اصل چیز رُود نہٕ دستیاب، تہٕ اکہِ نسلہِ پتہٕ چھُنہٕ کٲنٛسہِ یاد زِ اصل چیز کیاہ اوس الگ کران۔",
    ml: "നീലം കലക്കിയ ഒരു തൊട്ടി സൂക്ഷ്മജീവികളുടെ ജീവനുള്ള ഒരു കൂട്ടമാണ്, അതിനെ തീറ്റിപ്പോറ്റുകയും ചൂടോടെ സൂക്ഷിക്കുകയും വേണം. ഒരു പ്രത്യേക കളിമണ്ണ് ഒരൊറ്റ നദീതീരത്തുനിന്നാണ് വരുന്നത്. ഒരു ചായം വരുന്നത് ആരെങ്കിലും ഇപ്പോഴും വളർത്തിക്കൊണ്ടിരിക്കേണ്ട ഒരു ചെടിയിൽനിന്നാണ്.\n\nവിതരണ ശൃംഖല മാറുമ്പോൾ അതോടൊപ്പം ആ സമ്പ്രദായവും മാറുന്നു — സാധാരണയായി സ്വന്തം ഇഷ്ടപ്രകാരമല്ല. മൂലവസ്തു കിട്ടാതായതുകൊണ്ടാണ് ഒരു കൃത്രിമ പകരവസ്തു എത്തുന്നത്, ഒരു തലമുറ കഴിയുമ്പോൾ മൂലവസ്തു എന്താണ് വ്യത്യസ്തമായി ചെയ്തിരുന്നതെന്ന് ആരും ഓർക്കുന്നില്ല.",
    mr: "निळीचा हौद म्हणजे जिवाणूंचे एक जिवंत संवर्धन, ज्याला खाद्य द्यावे लागते आणि उबदार ठेवावे लागते. एखादी विशिष्ट माती एकाच नदीकाठावरून येते. एखादा रंग अशा वनस्पतीपासून मिळतो, जिची लागवड कोणीतरी अजूनही करत असणे आवश्यक असते.\n\nपुरवठा साखळी बदलली की तिच्यासोबत प्रथाही बदलते — आणि बहुधा स्वखुशीने नव्हे. मूळ वस्तू मिळेनाशी झाल्यामुळे एखादा कृत्रिम पर्याय येतो, आणि एका पिढीनंतर मूळ वस्तूमुळे काय वेगळे घडत असे, हे कोणालाच आठवत नाही.",
    or: "ନୀଳର ଗୋଟିଏ କୁଣ୍ଡ ହେଉଛି ଏକ ଜୀବନ୍ତ ଖମୀର, ଯାହାକୁ ଖାଦ୍ୟ ଦେଇ ଉଷୁମ ରଖିବାକୁ ପଡ଼େ। ଏକ ନିର୍ଦ୍ଦିଷ୍ଟ ମାଟି କେବଳ ଗୋଟିଏ ନଦୀକୂଳରୁ ଆସେ। ଏକ ରଙ୍ଗ ଏପରି ଗଛରୁ ମିଳେ, ଯାହାକୁ କେହି ଜଣେ ଏବେ ବି ଲଗାଉଥିବା ଦରକାର।\n\nଯୋଗାଣ ଶୃଙ୍ଖଳ ବଦଳିଲେ ପ୍ରଥା ମଧ୍ୟ ତା ସହିତ ବଦଳେ — ଏବଂ ସାଧାରଣତଃ ନିଜ ଇଚ୍ଛାରେ ନୁହେଁ। ମୂଳ ଜିନିଷ ଆଉ ମିଳୁନଥିବାରୁ ଏକ କୃତ୍ରିମ ବିକଳ୍ପ ଆସେ, ଏବଂ ଗୋଟିଏ ପିଢ଼ି ପରେ ମୂଳ ଜିନିଷଟି କେଉଁ କଥାରେ ଭିନ୍ନ ଥିଲା, ତାହା କାହାରି ମନେ ନ ଥାଏ।",
    pa: "ਨੀਲ ਦਾ ਕੁੰਡ ਸੂਖਮ ਜੀਵਾਂ ਦੀ ਇੱਕ ਜਿਊਂਦੀ ਬਸਤੀ ਹੈ, ਜਿਸ ਨੂੰ ਖ਼ੁਰਾਕ ਦੇਣੀ ਪੈਂਦੀ ਹੈ ਅਤੇ ਨਿੱਘਾ ਰੱਖਣਾ ਪੈਂਦਾ ਹੈ। ਕੋਈ ਖ਼ਾਸ ਮਿੱਟੀ ਇੱਕੋ ਦਰਿਆ ਦੇ ਕੰਢੇ ਤੋਂ ਆਉਂਦੀ ਹੈ। ਕੋਈ ਰੰਗ ਅਜਿਹੇ ਪੌਦੇ ਤੋਂ ਆਉਂਦਾ ਹੈ, ਜਿਸ ਨੂੰ ਕਿਸੇ ਦਾ ਹਾਲੇ ਵੀ ਉਗਾਉਂਦੇ ਰਹਿਣਾ ਜ਼ਰੂਰੀ ਹੈ।\n\nਜਦੋਂ ਸਪਲਾਈ ਦੀ ਲੜੀ ਬਦਲਦੀ ਹੈ, ਤਾਂ ਰੀਤ ਵੀ ਉਸ ਦੇ ਨਾਲ ਬਦਲ ਜਾਂਦੀ ਹੈ — ਅਤੇ ਆਮ ਤੌਰ ’ਤੇ ਆਪਣੀ ਮਰਜ਼ੀ ਨਾਲ ਨਹੀਂ। ਕੋਈ ਬਣਾਉਟੀ ਬਦਲ ਇਸ ਲਈ ਆਉਂਦਾ ਹੈ ਕਿਉਂਕਿ ਅਸਲ ਚੀਜ਼ ਮਿਲਣੀ ਬੰਦ ਹੋ ਗਈ, ਅਤੇ ਇੱਕ ਪੀੜ੍ਹੀ ਬਾਅਦ ਕਿਸੇ ਨੂੰ ਯਾਦ ਨਹੀਂ ਰਹਿੰਦਾ ਕਿ ਅਸਲ ਚੀਜ਼ ਵੱਖਰਾ ਕੀ ਕਰਦੀ ਸੀ।",
    sd: "نير جو مٽ هڪ جيئرو خمير آهي، جنهن کي خوراڪ ڏيڻي ۽ گرم رکڻو پوي ٿو. ڪا خاص مٽي رڳو هڪ ئي درياءَ جي ڪناري تان اچي ٿي. ڪو رنگ اهڙي ٻوٽي مان اچي ٿو، جيڪو اڃا به ڪنهن نه ڪنهن کي پوکڻو پوي ٿو.\n\nجڏهن فراهميءَ جي زنجير بدلجي ٿي، ته ان سان گڏ رواج به بدلجي وڃي ٿو — ۽ عام طور پنهنجي مرضيءَ سان نه. ڪو مصنوعي متبادل ان ڪري اچي ٿو جو اصل شيءِ ملڻ بند ٿي وئي، ۽ هڪ نسل پوءِ ڪنهن کي به ياد نٿو رهي ته اصل شيءِ ڪهڙو ڪم مختلف نموني ڪندي هئي.",
    ta: "அவுரிச் சாயத் தொட்டி என்பது, உணவளித்து வெதுவெதுப்பாக வைத்திருக்க வேண்டிய, உயிருள்ள ஒரு நுண்ணுயிர் வளர்ப்பு. ஒரு குறிப்பிட்ட களிமண் ஒரே ஓர் ஆற்றங்கரையிலிருந்து வருகிறது. ஒரு சாயம், யாரோ ஒருவர் இன்னும் வளர்த்துக்கொண்டிருக்க வேண்டிய ஒரு தாவரத்திலிருந்து வருகிறது.\n\nவிநியோகச் சங்கிலி மாறும்போது, அதனுடன் நடைமுறையும் மாறுகிறது — பெரும்பாலும் விரும்பித் தேர்ந்தெடுத்து அல்ல. அசல் பொருள் கிடைக்காமல் போனதால் ஒரு செயற்கை மாற்றுப்பொருள் வருகிறது; ஒரு தலைமுறைக்குப் பின், அசல் பொருள் எதை வேறுவிதமாகச் செய்தது என்பது யாருக்கும் நினைவில் இருப்பதில்லை.",
    te: "నీలిమందు తొట్టె, ఆహారం పెడుతూ వెచ్చగా ఉంచాల్సిన ఒక సజీవ సూక్ష్మజీవుల సంవర్ధనం. ఒక ప్రత్యేకమైన మట్టి ఒకే ఒక నదీతీరం నుండి వస్తుంది. ఒక రంగు, ఎవరో ఇప్పటికీ పెంచుతూ ఉండాల్సిన ఒక మొక్క నుండి వస్తుంది.\n\nసరఫరా గొలుసు మారినప్పుడు, దానితో పాటు ఆచరణ కూడా మారుతుంది — సాధారణంగా కోరుకుని కాదు. అసలైనది దొరకకుండా పోయినందువల్ల ఒక కృత్రిమ ప్రత్యామ్నాయం వస్తుంది; ఒక తరం తర్వాత, అసలైనది ఏమి భిన్నంగా చేసేదో ఎవరికీ గుర్తుండదు.",
    ur: "نیل کی ناند ایک زندہ خمیر ہے جسے غذا دینی پڑتی ہے اور گرم رکھنا پڑتا ہے۔ کوئی خاص مٹی کسی ایک ہی دریا کے کنارے سے آتی ہے۔ کوئی رنگ ایسے پودے سے آتا ہے جسے کسی کو اب بھی اگاتے رہنا ہوگا۔\n\nجب رسد کا سلسلہ بدلتا ہے تو اس کے ساتھ رواج بھی بدل جاتا ہے — اور عموماً اپنی مرضی سے نہیں۔ کوئی مصنوعی متبادل اس لیے آتا ہے کہ اصل چیز ملنا بند ہو گئی، اور ایک نسل بعد کسی کو یاد نہیں رہتا کہ اصل چیز کیا مختلف کرتی تھی۔"
  },
  "Kalamkari, hand-painted with a bamboo pen and natural mordants.": {
    gu: "કલમકારી, વાંસની કલમ અને કુદરતી રંગબંધક દ્રવ્યો વડે હાથથી ચીતરેલી.",
    kn: "ಬಿದಿರಿನ ಲೇಖನಿ ಮತ್ತು ನೈಸರ್ಗಿಕ ವರ್ಣಬಂಧಕಗಳಿಂದ ಕೈಯಿಂದ ಚಿತ್ರಿಸಿದ ಕಲಾಂಕಾರಿ.",
    ks: "قلمکاری، بانسٕکِس قلمس تہٕ قدرتی رنگ پکہٕ کرن وٲلین مادن ذریعہٕ اتھہٕ سٟتؠ کرنہٕ آمٕژ مصوری۔",
    ml: "മുളപ്പേനയും പ്രകൃതിദത്ത വർണബന്ധകങ്ങളും ഉപയോഗിച്ച് കൈകൊണ്ടു വരച്ച കലംകാരി.",
    mr: "कलमकारी, बांबूची लेखणी आणि नैसर्गिक रंगबंधके वापरून हाताने रंगवलेली.",
    or: "କଲମକାରୀ, ବାଉଁଶ କଲମ ଏବଂ ପ୍ରାକୃତିକ ରଙ୍ଗବନ୍ଧକ ଦ୍ୱାରା ହାତରେ ଅଙ୍କାଯାଇଛି।",
    pa: "ਕਲਮਕਾਰੀ, ਬਾਂਸ ਦੀ ਕਲਮ ਅਤੇ ਕੁਦਰਤੀ ਰੰਗ-ਬੰਧਕਾਂ (mordants) ਨਾਲ ਹੱਥੀਂ ਚਿੱਤਰੀ ਹੋਈ।",
    sd: "قلمڪاري، بانس جي قلم ۽ قدرتي رنگ پڪو ڪندڙ مادن سان هٿ سان چٽيل.",
    ta: "கலம்காரி, மூங்கில் எழுதுகோலாலும் இயற்கைச் சாயமூன்றிகளாலும் கையால் வரையப்பட்டது.",
    te: "కలంకారీ, వెదురు కలంతో, సహజ వర్ణబంధకాలతో చేతితో చిత్రించినది.",
    ur: "کلم کاری، بانس کے قلم اور رنگ پکا کرنے والے قدرتی مادوں (mordants) سے ہاتھ سے پینٹ کی ہوئی۔"
  },
  "The pattern": {
    gu: "ભાત",
    kn: "ಚಿತ್ತಾರ",
    ks: "نمونہٕ",
    ml: "രൂപമാതൃക",
    mr: "नक्षी",
    or: "ନକ୍ସା",
    pa: "ਨਮੂਨਾ",
    sd: "نمونو",
    ta: "வடிவம்",
    te: "నమూనా",
    ur: "نقش"
  },
  "The design carries information nobody wrote down": {
    gu: "ડિઝાઇનમાં એવી માહિતી સમાયેલી છે, જે કોઈએ લખી નથી",
    kn: "ಯಾರೂ ಬರೆದಿಡದ ಮಾಹಿತಿಯನ್ನು ವಿನ್ಯಾಸ ಹೊತ್ತಿರುತ್ತದೆ",
    ks: "ڈیزائنس منٛز چھےٚ تِژھ معلومات یۄس کٲنٛسہِ تہِ لیٚچھ نہٕ",
    ml: "ആരും എഴുതിവയ്ക്കാത്ത വിവരങ്ങൾ ഡിസൈൻ വഹിക്കുന്നു",
    mr: "डिझाइनमध्ये अशी माहिती असते, जी कोणीही लिहून ठेवली नाही",
    or: "ଡିଜାଇନ୍ ଏପରି ତଥ୍ୟ ବହନ କରେ, ଯାହା କେହି ଲେଖି ରଖିନାହାନ୍ତି",
    pa: "ਡਿਜ਼ਾਈਨ ਵਿੱਚ ਉਹ ਜਾਣਕਾਰੀ ਹੁੰਦੀ ਹੈ ਜੋ ਕਿਸੇ ਨੇ ਲਿਖੀ ਨਹੀਂ",
    sd: "ڊيزائن ۾ اهڙي معلومات هوندي آهي جيڪا ڪنهن به نه لکي",
    ta: "யாரும் எழுதி வைக்காத தகவலை வடிவமைப்பு சுமந்து நிற்கிறது",
    te: "ఎవరూ రాసి ఉంచని సమాచారాన్ని డిజైన్ మోసుకువస్తుంది",
    ur: "ڈیزائن اپنے اندر ایسی معلومات لیے ہوتا ہے جو کسی نے نہیں لکھیں"
  },
  "A motif is rarely only decorative. It records a region, a community, a marriage, a debt, a season. A double ikat has to be planned thread by thread on both warp and weft before a single one is woven, which makes the pattern a set of instructions as much as a picture.\n\nRead carefully, a textile is a document. Read carelessly, it is a nice arrangement of colours — and the difference is whether anybody is still alive who can tell you which.": {
    gu: "કોઈ મોટિફ ભાગ્યે જ માત્ર સુશોભન માટે હોય છે. તે કોઈ પ્રદેશ, કોઈ સમુદાય, કોઈ લગ્ન, કોઈ ઋણ, કોઈ ઋતુની નોંધ રાખે છે. બેવડા ઇકતમાં એક પણ તાર વણાય તે પહેલાં તાણા અને વાણા બંને પર તારેતારનું આયોજન કરવું પડે છે, તેથી ભાત જેટલી ચિત્ર છે, તેટલી જ સૂચનાઓનો સમૂહ પણ છે.\n\nધ્યાનથી વાંચો તો વસ્ત્ર એક દસ્તાવેજ છે. બેદરકારીથી વાંચો તો તે રંગોની એક સુંદર ગોઠવણ છે — અને ફરક એ વાતનો છે કે તે બેમાંથી શું છે, તે તમને કહી શકે એવું કોઈ હજી જીવિત છે કે નહીં.",
    kn: "ಒಂದು ಚಿತ್ತಾರ ಕೇವಲ ಅಲಂಕಾರಕ್ಕಾಗಿ ಇರುವುದು ಅಪರೂಪ. ಅದು ಒಂದು ಪ್ರದೇಶವನ್ನು, ಒಂದು ಸಮುದಾಯವನ್ನು, ಒಂದು ಮದುವೆಯನ್ನು, ಒಂದು ಸಾಲವನ್ನು, ಒಂದು ಋತುವನ್ನು ದಾಖಲಿಸುತ್ತದೆ. ಡಬಲ್ ಇಕತ್ ಅನ್ನು, ಒಂದೇ ಒಂದು ದಾರವನ್ನು ನೇಯುವ ಮೊದಲೇ, ಹಾಸು ಮತ್ತು ಹೊಕ್ಕು ಎರಡರಲ್ಲೂ ದಾರದಿಂದ ದಾರಕ್ಕೆ ಯೋಜಿಸಬೇಕಾಗುತ್ತದೆ; ಇದರಿಂದ ಆ ಚಿತ್ತಾರವು ಒಂದು ಚಿತ್ರವಾಗಿರುವಷ್ಟೇ ಸೂಚನೆಗಳ ಒಂದು ಗುಚ್ಛವೂ ಆಗುತ್ತದೆ.\n\nಎಚ್ಚರಿಕೆಯಿಂದ ಓದಿದರೆ, ಜವಳಿ ಒಂದು ದಸ್ತಾವೇಜು. ಅಜಾಗರೂಕತೆಯಿಂದ ಓದಿದರೆ, ಅದು ಬಣ್ಣಗಳ ಒಂದು ಸುಂದರ ಜೋಡಣೆ — ಮತ್ತು ಇವೆರಡರಲ್ಲಿ ಅದು ಯಾವುದು ಎಂದು ನಿಮಗೆ ಹೇಳಬಲ್ಲವರು ಯಾರಾದರೂ ಇನ್ನೂ ಬದುಕಿದ್ದಾರೆಯೇ ಎಂಬುದರಲ್ಲೇ ವ್ಯತ್ಯಾಸ ಅಡಗಿದೆ.",
    ks: "کانٛہہ نمونہٕ چھُ شاذ و نادر صِرف سجاوٹی آسان۔ یہِ چھُ کانٛہہ علاقہٕ، کانٛہہ برادری، کانٛہہ خاندر، کانٛہہ قرض، کانٛہہ موسم درٕج کران۔ ڈبل اِکتس منٛز چھُ أکِس تہِ تارس وۄننہٕ برٛونٛہہ تانس تہٕ بانس دۄشوٕنی پؠٹھ تار تار منصوبہٕ بندی کرُن ضروری، یمہِ سٟتؠ نمونہٕ تصویر آسنس سٟتؠ سٟتؠ ہدایاتن ہُنٛد اکھ سلسلہٕ تہِ بنان چھُ۔\n\nغور سان پٔرِو، تیٚلہِ چھُ ٹیکسٹائل اکھ دستاویز۔ لاپرواہی سان پٔرِو، تیٚلہِ چھُ یہِ رنگن ہٕنٛز اکھ جان ترتیب — تہٕ فرق چھُ یہِ زِ کانٛہہ چھا وُنی تہِ زِندٕ یُس تۄہہ ؤنِتھ ہیٚکہِ زِ یہِ یِمن منٛزٕ کیاہ چھُ۔",
    ml: "ഒരു മോട്ടിഫ് അപൂർവമായേ വെറും അലങ്കാരം മാത്രമാകാറുള്ളൂ. അത് ഒരു പ്രദേശത്തെ, ഒരു സമൂഹത്തെ, ഒരു വിവാഹത്തെ, ഒരു കടത്തെ, ഒരു ഋതുവിനെ രേഖപ്പെടുത്തുന്നു. ഒരു ഇരട്ട ഇക്കത്ത്, ഒരൊറ്റ നൂൽ നെയ്യുന്നതിനു മുമ്പുതന്നെ, പാവിലും ഊടിലും നൂലിഴതോറും ആസൂത്രണം ചെയ്യണം; അതുകൊണ്ട് രൂപമാതൃക ഒരു ചിത്രം എന്നതുപോലെതന്നെ ഒരു കൂട്ടം നിർദേശങ്ങളുമാണ്.\n\nശ്രദ്ധയോടെ വായിച്ചാൽ ഒരു തുണിത്തരം ഒരു പ്രമാണമാണ്. അശ്രദ്ധമായി വായിച്ചാൽ അത് നിറങ്ങളുടെ ഭംഗിയുള്ള ഒരു ക്രമീകരണമാണ് — ഇവയിൽ ഏതാണെന്ന് നിങ്ങളോടു പറയാൻ കഴിയുന്ന ആരെങ്കിലും ഇപ്പോഴും ജീവിച്ചിരിപ്പുണ്ടോ എന്നതാണ് വ്യത്യാസം.",
    mr: "एखादा आकृतिबंध क्वचितच केवळ सजावटीसाठी असतो. तो एखादा प्रदेश, एखादा समुदाय, एखादा विवाह, एखादे कर्ज, एखादा ऋतू नोंदवतो. दुहेरी इकतमध्ये एकही धागा विणण्यापूर्वी ताणा आणि बाणा या दोन्हींवर धाग्याधाग्याचे नियोजन करावे लागते, त्यामुळे नक्षी जितकी चित्र असते, तितकीच सूचनांचा संचही असते.\n\nकाळजीपूर्वक वाचले, तर वस्त्र हा एक दस्तऐवज आहे. निष्काळजीपणे वाचले, तर ती रंगांची एक छान मांडणी आहे — आणि फरक इतकाच आहे की, ते यांपैकी काय आहे हे आपल्याला सांगू शकणारी कोणी व्यक्ती अजून जिवंत आहे की नाही.",
    or: "ଗୋଟିଏ ମୋଟିଫ କ୍ୱଚିତ୍ କେବଳ ସାଜସଜ୍ଜା ପାଇଁ ଥାଏ। ଏହା ଏକ ଅଞ୍ଚଳ, ଏକ ସମୁଦାୟ, ଏକ ବିବାହ, ଏକ ଋଣ, ଏକ ଋତୁକୁ ଲିପିବଦ୍ଧ କରେ। ଡବଲ ଇକତରେ ଗୋଟିଏ ବି ସୂତା ବୁଣିବା ପୂର୍ବରୁ ଟଣା ଓ ପଡ଼ି ଉଭୟ ଉପରେ ସୂତା ପରେ ସୂତାର ଯୋଜନା କରିବାକୁ ପଡ଼େ, ଯାହା ନକ୍ସାକୁ ଯେତିକି ଏକ ଚିତ୍ର, ସେତିକି ଏକ ନିର୍ଦ୍ଦେଶାବଳୀ ମଧ୍ୟ କରିଦିଏ।\n\nଧ୍ୟାନ ଦେଇ ପଢ଼ିଲେ, ଗୋଟିଏ ବସ୍ତ୍ର ଏକ ଦଲିଲ। ଅସାବଧାନରେ ପଢ଼ିଲେ, ଏହା ରଙ୍ଗର ଏକ ସୁନ୍ଦର ସଜ୍ଜା ମାତ୍ର — ଏବଂ ପାର୍ଥକ୍ୟଟି ହେଲା, ଏହା ଦୁଇଟି ମଧ୍ୟରୁ କେଉଁଟି, ତାହା ଆପଣଙ୍କୁ କହିପାରୁଥିବା କେହି ଜଣେ ଏବେ ବି ଜୀବିତ ଅଛନ୍ତି କି ନାହିଁ।",
    pa: "ਕੋਈ ਮੋਟਿਫ਼ (motif) ਸ਼ਾਇਦ ਹੀ ਕਦੇ ਸਿਰਫ਼ ਸਜਾਵਟੀ ਹੁੰਦਾ ਹੈ। ਉਹ ਕਿਸੇ ਖੇਤਰ, ਕਿਸੇ ਭਾਈਚਾਰੇ, ਕਿਸੇ ਵਿਆਹ, ਕਿਸੇ ਕਰਜ਼ੇ, ਕਿਸੇ ਰੁੱਤ ਨੂੰ ਦਰਜ ਕਰਦਾ ਹੈ। ਦੋਹਰੇ ਇਕਤ ਵਿੱਚ ਇੱਕ ਵੀ ਧਾਗਾ ਬੁਣਨ ਤੋਂ ਪਹਿਲਾਂ ਤਾਣੇ ਅਤੇ ਪੇਟੇ, ਦੋਵਾਂ ’ਤੇ ਧਾਗਾ-ਧਾਗਾ ਕਰਕੇ ਯੋਜਨਾ ਬਣਾਉਣੀ ਪੈਂਦੀ ਹੈ, ਜਿਸ ਕਰਕੇ ਨਮੂਨਾ ਜਿੰਨਾ ਇੱਕ ਤਸਵੀਰ ਹੈ, ਓਨਾ ਹੀ ਹਦਾਇਤਾਂ ਦਾ ਇੱਕ ਸਮੂਹ ਵੀ ਹੈ।\n\nਧਿਆਨ ਨਾਲ ਪੜ੍ਹਿਆ ਜਾਵੇ, ਤਾਂ ਕੱਪੜਾ ਇੱਕ ਦਸਤਾਵੇਜ਼ ਹੈ। ਲਾਪਰਵਾਹੀ ਨਾਲ ਪੜ੍ਹਿਆ ਜਾਵੇ, ਤਾਂ ਇਹ ਰੰਗਾਂ ਦੀ ਇੱਕ ਸੋਹਣੀ ਤਰਤੀਬ ਹੈ — ਅਤੇ ਫ਼ਰਕ ਇਸ ਗੱਲ ਦਾ ਹੈ ਕਿ ਕੀ ਕੋਈ ਅਜਿਹਾ ਵਿਅਕਤੀ ਹਾਲੇ ਜਿਊਂਦਾ ਹੈ ਜੋ ਤੁਹਾਨੂੰ ਦੱਸ ਸਕੇ ਕਿ ਇਹ ਦੋਵਾਂ ਵਿੱਚੋਂ ਕੀ ਹੈ।",
    sd: "ڪو نقش گھٽ ئي رڳو سينگار لاءِ هوندو آهي. اهو ڪنهن علائقي، ڪنهن برادريءَ، ڪنهن شاديءَ، ڪنهن قرض، ڪنهن موسم کي درج ڪري ٿو. ٻٽي اڪت ۾ هڪ به ڌاڳو اڻڻ کان اڳ تاڃي ۽ پيٽي ٻنهي تي ڌاڳي ڌاڳي جي رٿابندي ڪرڻي پوي ٿي، جنهن ڪري نمونو جيترو هڪ تصوير آهي، اوترو ئي هدايتن جو هڪ مجموعو به آهي.\n\nغور سان پڙهجي، ته ڪپڙو هڪ دستاويز آهي. لاپرواهيءَ سان پڙهجي، ته اهو رنگن جي هڪ سهڻي ترتيب آهي — ۽ فرق ان ڳالهه جو آهي ته ڇا اڃا ڪو اهڙو ماڻهو جيئرو آهي جيڪو توهان کي ٻڌائي سگھي ته اهو انهن مان ڪهڙو آهي.",
    ta: "ஓர் அலங்கார உருவம் (motif) வெறும் அலங்காரமாக மட்டும் இருப்பது அரிது. அது ஒரு வட்டாரத்தை, ஒரு சமூகத்தை, ஒரு திருமணத்தை, ஒரு கடனை, ஒரு பருவத்தைப் பதிவு செய்கிறது. இரட்டை இக்கத்தில், ஒரு நூல்கூட நெய்யப்படுவதற்கு முன்பே பாவு, ஊடை இரண்டிலும் நூல் நூலாகத் திட்டமிட வேண்டியுள்ளது; இதனால், வடிவம் ஒரு படமாக இருக்கும் அளவுக்கே ஓர் அறிவுறுத்தல் தொகுப்பாகவும் ஆகிறது.\n\nகவனமாக வாசித்தால், ஒரு துணி ஓர் ஆவணம். அலட்சியமாக வாசித்தால், அது வண்ணங்களின் ஓர் அழகிய அமைப்பு — இவற்றில் எது என்று உங்களுக்குச் சொல்லக்கூடிய ஒருவர் இன்னும் உயிரோடு இருக்கிறாரா என்பதில்தான் வேறுபாடு உள்ளது.",
    te: "ఒక మోటిఫ్ కేవలం అలంకారం కోసమే ఉండటం అరుదు. అది ఒక ప్రాంతాన్ని, ఒక సమాజాన్ని, ఒక వివాహాన్ని, ఒక రుణాన్ని, ఒక ఋతువును నమోదు చేస్తుంది. డబుల్ ఇక్కత్‌లో ఒక్క దారాన్ని కూడా నేయకముందే, పడుగు పేక రెండింటిపైనా దారం దారానికీ ప్రణాళిక వేయాలి; అందువల్ల ఆ నమూనా ఎంత చిత్రమో అంతే సూచనల సమితి కూడా.\n\nజాగ్రత్తగా చదివితే, వస్త్రం ఒక పత్రం. అజాగ్రత్తగా చదివితే, అది రంగుల చక్కని అమరిక — ఆ రెండింటిలో ఏదో మీకు చెప్పగలవారు ఎవరైనా ఇంకా జీవించి ఉన్నారా అన్నదే తేడా.",
    ur: "کوئی نقش (motif) شاذ و نادر ہی محض آرائش کے لیے ہوتا ہے۔ وہ کسی علاقے، کسی برادری، کسی شادی، کسی قرض، کسی موسم کو درج کرتا ہے۔ دوہرے اکت میں ایک بھی دھاگا بُنے جانے سے پہلے تانے اور بانے دونوں پر دھاگا دھاگا منصوبہ بندی کرنی پڑتی ہے، اور اسی سے نقش جتنا ایک تصویر ہوتا ہے اتنا ہی ہدایات کا ایک مجموعہ بھی۔\n\nغور سے پڑھا جائے تو کپڑا ایک دستاویز ہے۔ لاپروائی سے پڑھا جائے تو رنگوں کی ایک خوش نما ترتیب — اور فرق اس بات کا ہے کہ کیا اب بھی کوئی زندہ ہے جو آپ کو بتا سکے کہ وہ ان میں سے کیا ہے۔"
  },
  "Patola double ikat from Patan, resolved in the dye before the loom.": {
    gu: "પાટણનું પટોળા બેવડું ઇકત, જેની ભાત સાળ પહેલાં જ રંગાઈમાં નક્કી થઈ જાય છે.",
    kn: "ಮಗ್ಗಕ್ಕೆ ಹೋಗುವ ಮೊದಲೇ ಬಣ್ಣದಲ್ಲೇ ರೂಪುಗೊಳ್ಳುವ, ಪಾಟನ್‌ನ ಪಟೋಲಾ ಡಬಲ್ ಇಕತ್.",
    ks: "پاٹنُک پٹولا ڈبل اِکت، یُس کرگھس پؠٹھ واتنہٕ برٛونٛہہ رنگس منٛزٕے طے گژھان چھُ۔",
    ml: "പാടനിൽനിന്നുള്ള പടോള ഇരട്ട ഇക്കത്ത്, തറിയിലെത്തുംമുമ്പേ ചായത്തിൽത്തന്നെ രൂപപ്പെട്ടത്.",
    mr: "पाटणचा पटोला दुहेरी इकत, ज्याची नक्षी मागावर जाण्यापूर्वीच रंगाईत निश्चित होते.",
    or: "ପାଟଣର ପଟୋଲା ଡବଲ ଇକତ, ଯାହାର ନକ୍ସା ତନ୍ତରେ ଚଢ଼ିବା ପୂର୍ବରୁ ରଙ୍ଗାଇରେ ହିଁ ସ୍ଥିର ହୋଇଯାଏ।",
    pa: "ਪਾਟਨ ਦਾ ਪਟੋਲਾ ਦੋਹਰਾ ਇਕਤ, ਜਿਸ ਦਾ ਨਮੂਨਾ ਖੱਡੀ ਤੋਂ ਪਹਿਲਾਂ ਹੀ ਰੰਗਾਈ ਵਿੱਚ ਤੈਅ ਹੋ ਜਾਂਦਾ ਹੈ।",
    sd: "پاٽڻ جو پٽولا ٻٽو اڪت، جيڪو کڏيءَ کان اڳ رنگ ۾ ئي طئي ٿي وڃي ٿو.",
    ta: "பதானின் படோலா இரட்டை இக்கத்; இதன் வடிவம் தறிக்கு முன்பே சாயத்தில் முடிவாகிறது.",
    te: "పాటణ్‌కు చెందిన పటోలా డబుల్ ఇక్కత్, మగ్గానికి ముందే రంగులోనే రూపుదిద్దుకున్నది.",
    ur: "پٹن کا پٹولا دوہرا اکت، جو کرگھے سے پہلے رنگائی ہی میں طے ہو جاتا ہے۔"
  },
  "The break": {
    gu: "ભંગાણ",
    kn: "ಮುರಿತ",
    ks: "ژٹُن",
    ml: "വിച്ഛേദം",
    mr: "खंड",
    or: "ବିଚ୍ଛେଦ",
    pa: "ਟੁੱਟ",
    sd: "ٽٽڻ",
    ta: "முறிவு",
    te: "విచ్ఛిన్నం",
    ur: "انقطاع"
  },
  "It ends in one generation, not gradually": {
    gu: "તે ધીમે ધીમે નહીં, એક જ પેઢીમાં સમાપ્ત થાય છે",
    kn: "ಅದು ನಿಧಾನವಾಗಿ ಅಲ್ಲ, ಒಂದೇ ತಲೆಮಾರಿನಲ್ಲಿ ಕೊನೆಗೊಳ್ಳುತ್ತದೆ",
    ks: "یہِ چھےٚ اکہِ نسلہِ منٛز ختم گژھان، آہستہ آہستہ نہٕ",
    ml: "അത് ഒരൊറ്റ തലമുറയിൽ അവസാനിക്കുന്നു, ക്രമേണയല്ല",
    mr: "ती हळूहळू नव्हे, एकाच पिढीत संपते",
    or: "ଏହା ଧୀରେ ଧୀରେ ନୁହେଁ, ଗୋଟିଏ ପିଢ଼ିରେ ଶେଷ ହୋଇଯାଏ",
    pa: "ਇਹ ਹੌਲੀ-ਹੌਲੀ ਨਹੀਂ, ਇੱਕ ਹੀ ਪੀੜ੍ਹੀ ਵਿੱਚ ਖ਼ਤਮ ਹੁੰਦੀ ਹੈ",
    sd: "اها آهستي آهستي نه، هڪ ئي نسل ۾ ختم ٿئي ٿي",
    ta: "அது படிப்படியாக அல்ல, ஒரே தலைமுறையில் முடிவடைகிறது",
    te: "అది క్రమంగా కాదు, ఒక్క తరంలోనే అంతమవుతుంది",
    ur: "یہ رفتہ رفتہ نہیں، ایک ہی نسل میں ختم ہو جاتی ہے"
  },
  "Craft traditions do not fade evenly. They end when the last person who does the difficult part stops doing it, and that is a single event with a date.\n\nBefore it, the practice looks small but alive. After it, what remains is objects, photographs and people who watched. The window in which the knowledge can still be recorded from the person who holds it is narrow, and it is almost never obvious from outside that it is closing.": {
    gu: "હસ્તકલા પરંપરાઓ એકસરખી રીતે ઝાંખી પડતી નથી. અઘરો ભાગ કરનાર છેલ્લી વ્યક્તિ તે કરવાનું બંધ કરે ત્યારે તે સમાપ્ત થાય છે, અને તે એક તારીખ ધરાવતી એક જ ઘટના છે.\n\nતે પહેલાં પ્રથા નાની પણ જીવંત દેખાય છે. તે પછી જે બચે છે તે છે વસ્તુઓ, તસવીરો અને જેમણે તે થતું જોયું તે લોકો. જે સમયગાળામાં આ જ્ઞાન તેને ધારણ કરનાર વ્યક્તિ પાસેથી હજી નોંધી શકાય છે, તે સાંકડો હોય છે, અને બહારથી લગભગ ક્યારેય સ્પષ્ટ થતું નથી કે તે બંધ થઈ રહ્યો છે.",
    kn: "ಕರಕುಶಲ ಸಂಪ್ರದಾಯಗಳು ಏಕರೂಪವಾಗಿ ಮಸುಕಾಗುವುದಿಲ್ಲ. ಕಷ್ಟದ ಭಾಗವನ್ನು ಮಾಡುವ ಕೊನೆಯ ವ್ಯಕ್ತಿ ಅದನ್ನು ಮಾಡುವುದನ್ನು ನಿಲ್ಲಿಸಿದಾಗ ಅವು ಕೊನೆಗೊಳ್ಳುತ್ತವೆ, ಮತ್ತು ಅದು ಒಂದು ದಿನಾಂಕವಿರುವ ಒಂದೇ ಘಟನೆ.\n\nಅದಕ್ಕೂ ಮೊದಲು, ಆಚರಣೆ ಚಿಕ್ಕದಾಗಿದ್ದರೂ ಜೀವಂತವಾಗಿ ಕಾಣುತ್ತದೆ. ಅದರ ನಂತರ ಉಳಿಯುವುದು ವಸ್ತುಗಳು, ಛಾಯಾಚಿತ್ರಗಳು ಮತ್ತು ಅದು ನಡೆಯುವುದನ್ನು ನೋಡಿದ್ದ ಜನರು. ಜ್ಞಾನವನ್ನು ಹೊಂದಿರುವ ವ್ಯಕ್ತಿಯಿಂದಲೇ ಅದನ್ನು ಇನ್ನೂ ದಾಖಲಿಸಬಹುದಾದ ಅವಧಿ ಕಿರಿದು, ಮತ್ತು ಆ ಅವಧಿ ಮುಗಿಯುತ್ತಿದೆ ಎಂಬುದು ಹೊರಗಿನಿಂದ ಬಹುತೇಕ ಎಂದಿಗೂ ಸ್ಪಷ್ಟವಾಗಿ ಕಾಣುವುದಿಲ್ಲ.",
    ks: "دستکٲری روایات چھےٚ نہٕ برابر رفتارِ سان مدھم گژھان۔ یِم چھےٚ تیٚلہِ ختم گژھان ییٚلہِ مشکل حصہٕ کرن وول آخری شخص سُہ کرُن ترٛاوان چھُ، تہٕ یہِ چھُ تٲریخ وول اکھ واحد واقعہٕ۔\n\nامہِ برٛونٛہہ چھُ طریقہٕ لۄکُٹ مگر زِندٕ باسان۔ امہِ پتہٕ یُس کینٛہہ بچان چھُ، سُہ چھُ چیز، تصویرہٕ تہٕ تِم افراد یِمو یہِ وُچھ۔ سُہ وقفہٕ، یَتھ منٛز علم وُنی تہِ تمہِ شخصہٕ نِشہِ درٕج کرنہٕ یِتھ ہیٚکہِ یَس نِش یہِ چھُ، چھُ مختصر، تہٕ نیٚبرٕ کَنہِ چھُ تقریباً زانٛہہ تہِ نہٕ باسان زِ یہِ چھُ بنٛد گژھان۔",
    ml: "കരകൗശല പാരമ്പര്യങ്ങൾ ഒരേ തോതിൽ മങ്ങിപ്പോകുന്നില്ല. ദുഷ്കരമായ ഭാഗം ചെയ്യുന്ന അവസാനത്തെ വ്യക്തി അതു ചെയ്യുന്നത് നിർത്തുമ്പോൾ അവ അവസാനിക്കുന്നു, അത് ഒരു തീയതിയുള്ള ഒരൊറ്റ സംഭവവുമാണ്.\n\nഅതിനു മുമ്പ് ആ സമ്പ്രദായം ചെറുതെങ്കിലും ജീവനുള്ളതായി കാണപ്പെടുന്നു. അതിനുശേഷം ശേഷിക്കുന്നത് വസ്തുക്കളും ഫോട്ടോകളും അതു കണ്ടുനിന്ന ആളുകളുമാണ്. ആ അറിവ് കൈവശമുള്ള വ്യക്തിയിൽനിന്ന് അത് ഇപ്പോഴും രേഖപ്പെടുത്താനാകുന്ന സമയജാലകം ഇടുങ്ങിയതാണ്, അത് അടഞ്ഞുകൊണ്ടിരിക്കുകയാണെന്ന് പുറമേനിന്നു നോക്കുമ്പോൾ മിക്കവാറും ഒരിക്കലും വ്യക്തമാകാറുമില്ല.",
    mr: "हस्तकला परंपरा एकसमान गतीने विरत नाहीत. कठीण भाग करणारी शेवटची व्यक्ती तो करणे थांबवते, तेव्हा त्या संपतात, आणि ती ठरावीक तारखेला घडणारी एकच घटना असते.\n\nत्यापूर्वी प्रथा लहान, पण जिवंत दिसते. त्यानंतर उरतात त्या वस्तू, छायाचित्रे आणि ज्यांनी ती पाहिली अशा व्यक्ती. ज्ञान धारण करणाऱ्या व्यक्तीकडून ते अजून नोंदवता येईल, असा कालावधी अल्प असतो, आणि तो संपत चालला आहे हे बाहेरून जवळजवळ कधीच स्पष्ट होत नाही.",
    or: "କାରୁଶିଳ୍ପ ପରମ୍ପରା ସମାନ ଭାବରେ ମଉଳି ଯାଏ ନାହିଁ। କଠିନ ଅଂଶଟି କରୁଥିବା ଶେଷ ବ୍ୟକ୍ତି ଯେତେବେଳେ ତାହା କରିବା ବନ୍ଦ କରନ୍ତି, ସେତେବେଳେ ସେଗୁଡ଼ିକ ଶେଷ ହୁଏ, ଏବଂ ତାହା ଗୋଟିଏ ତାରିଖ ଥିବା ଏକକ ଘଟଣା।\n\nତା’ପୂର୍ବରୁ ପ୍ରଥାଟି ଛୋଟ ଦେଖାଯାଏ, କିନ୍ତୁ ଜୀବନ୍ତ। ତା’ପରେ ଯାହା ରହିଯାଏ, ତାହା ହେଲା ବସ୍ତୁ, ଆଲୋକଚିତ୍ର ଏବଂ ଯେଉଁମାନେ ଦେଖୁଥିଲେ ସେହି ଲୋକ। ଯାହାଙ୍କ ପାଖରେ ଜ୍ଞାନ ଅଛି, ତାଙ୍କଠାରୁ ତାହା ଏବେ ବି ଲିପିବଦ୍ଧ କରିହେବାର ସମୟ ବହୁତ କମ୍, ଏବଂ ସେହି ସମୟ ଯେ ସରି ଆସୁଛି, ବାହାରୁ ତାହା ପ୍ରାୟ କେବେ ବି ସ୍ପଷ୍ଟ ହୁଏ ନାହିଁ।",
    pa: "ਦਸਤਕਾਰੀ ਪਰੰਪਰਾਵਾਂ ਇੱਕਸਾਰ ਢੰਗ ਨਾਲ ਫਿੱਕੀਆਂ ਨਹੀਂ ਪੈਂਦੀਆਂ। ਉਹ ਉਦੋਂ ਖ਼ਤਮ ਹੁੰਦੀਆਂ ਹਨ ਜਦੋਂ ਔਖਾ ਹਿੱਸਾ ਕਰਨ ਵਾਲਾ ਆਖ਼ਰੀ ਵਿਅਕਤੀ ਉਸ ਨੂੰ ਕਰਨਾ ਛੱਡ ਦਿੰਦਾ ਹੈ, ਅਤੇ ਉਹ ਇੱਕ ਤਾਰੀਖ਼ ਵਾਲੀ ਇੱਕੋ ਘਟਨਾ ਹੁੰਦੀ ਹੈ।\n\nਉਸ ਤੋਂ ਪਹਿਲਾਂ ਰੀਤ ਛੋਟੀ ਪਰ ਜਿਊਂਦੀ ਲੱਗਦੀ ਹੈ। ਉਸ ਤੋਂ ਬਾਅਦ ਜੋ ਬਚਦਾ ਹੈ, ਉਹ ਹਨ ਵਸਤਾਂ, ਤਸਵੀਰਾਂ ਅਤੇ ਉਹ ਲੋਕ ਜਿਨ੍ਹਾਂ ਨੇ ਇਹ ਹੁੰਦਾ ਦੇਖਿਆ। ਜਿਸ ਸਮੇਂ ਵਿੱਚ ਇਹ ਗਿਆਨ ਉਸ ਨੂੰ ਸਾਂਭੀ ਬੈਠੇ ਵਿਅਕਤੀ ਤੋਂ ਹਾਲੇ ਵੀ ਦਰਜ ਕੀਤਾ ਜਾ ਸਕਦਾ ਹੈ, ਉਹ ਥੋੜ੍ਹਾ ਹੁੰਦਾ ਹੈ, ਅਤੇ ਬਾਹਰੋਂ ਲਗਭਗ ਕਦੇ ਵੀ ਸਪਸ਼ਟ ਨਹੀਂ ਹੁੰਦਾ ਕਿ ਉਹ ਮੁੱਕ ਰਿਹਾ ਹੈ।",
    sd: "دستڪاريءَ جون روايتون هڪجهڙي نموني ڦڪيون نٿيون ٿين. اهي تڏهن ختم ٿين ٿيون جڏهن ڏکيو حصو ڪندڙ آخري ماڻهو اهو ڪرڻ ڇڏي ڏئي ٿو، ۽ اهو هڪ اڪيلو واقعو هوندو آهي، جنهن جي هڪ تاريخ هوندي آهي.\n\nان کان اڳ رواج ننڍو پر جيئرو نظر ايندو آهي. ان کان پوءِ جيڪو بچي ٿو، اهو آهي شيون، تصويرون ۽ اهي ماڻهو جن ان کي ڏٺو. اهو عرصو، جنهن ۾ علم کي اڃا تائين ان ماڻهوءَ کان رڪارڊ ڪري سگھجي ٿو جنهن وٽ اهو آهي، مختصر هوندو آهي، ۽ ٻاهران لڳ ڀڳ ڪڏهن به پڌرو نٿو ٿئي ته اهو ختم ٿي رهيو آهي.",
    ta: "கைவினை மரபுகள் சீராக மங்கிப் போவதில்லை. கடினமான பகுதியைச் செய்யும் கடைசி நபர் அதைச் செய்வதை நிறுத்தும்போது அவை முடிவடைகின்றன; அது ஒரு தேதியுடன் கூடிய ஒற்றை நிகழ்வு.\n\nஅதற்கு முன், நடைமுறை சிறியதாக, ஆனால் உயிர்ப்புடன் தோன்றுகிறது. அதற்குப் பின் எஞ்சுவது பொருட்கள், புகைப்படங்கள், அதைப் பார்த்துக்கொண்டிருந்த மக்கள். அறிவைத் தன்னுள் கொண்டிருக்கும் நபரிடமிருந்து அதை இன்னும் பதிவு செய்யக்கூடிய காலவெளி குறுகியது; அது மூடிக்கொண்டிருக்கிறது என்பது வெளியிலிருந்து பார்க்கும்போது கிட்டத்தட்ட ஒருபோதும் தெரிவதில்லை.",
    te: "హస్తకళా సంప్రదాయాలు సమానంగా మసకబారవు. కష్టమైన భాగాన్ని చేసే చివరి వ్యక్తి దానిని చేయడం ఆపివేసినప్పుడు అవి అంతమవుతాయి; అది ఒక తేదీ ఉన్న ఒకే ఒక సంఘటన.\n\nదానికి ముందు, ఆచరణ చిన్నదిగానే అయినా సజీవంగా కనిపిస్తుంది. దాని తర్వాత మిగిలేవి వస్తువులు, ఛాయాచిత్రాలు, దానిని చూసిన వ్యక్తులు. జ్ఞానాన్ని కలిగి ఉన్న వ్యక్తి నుండే దానిని ఇంకా నమోదు చేయగల కాలవ్యవధి స్వల్పం; అది ముగిసిపోతోందని బయటి నుండి దాదాపు ఎప్పుడూ స్పష్టంగా తెలియదు.",
    ur: "دستکاری کی روایات یکساں رفتار سے ماند نہیں پڑتیں۔ وہ اس وقت ختم ہوتی ہیں جب مشکل حصہ انجام دینے والا آخری شخص اسے کرنا چھوڑ دیتا ہے، اور یہ ایک واحد واقعہ ہوتا ہے جس کی ایک تاریخ ہوتی ہے۔\n\nاس سے پہلے رواج چھوٹا مگر زندہ دکھائی دیتا ہے۔ اس کے بعد جو بچتا ہے وہ اشیا، تصاویر اور وہ لوگ ہیں جو دیکھتے رہے۔ وہ مدت جس میں یہ علم اب بھی اس شخص سے درج کیا جا سکتا ہے جس کے پاس وہ ہے، مختصر ہوتی ہے، اور باہر سے تقریباً کبھی ظاہر نہیں ہوتا کہ وہ ختم ہو رہی ہے۔"
  },
  "Dhokra lost-wax casting — each mould is destroyed to release its object.": {
    gu: "ઢોકરા લુપ્ત-મીણ ઢાળકામ — દરેક સાંચો તેમાંની વસ્તુ બહાર કાઢવા માટે તોડી નાખવામાં આવે છે.",
    kn: "ಡೋಕ್ರಾ ಮೇಣ ಕಳೆತದ ಎರಕ — ಪ್ರತಿಯೊಂದು ಎರಕದ ಅಚ್ಚನ್ನೂ ಅದರೊಳಗಿನ ವಸ್ತುವನ್ನು ಹೊರತೆಗೆಯಲು ಒಡೆಯಲಾಗುತ್ತದೆ.",
    ks: "ڈھوکرا موم سانچہٕ ڈھلٲئی — ہر سانچہٕ چھُ امہِ منٛز بنیمٕژ چیز نیٚبر کڈنہٕ خٲطرٕ پھٹراونہٕ یِوان۔",
    ml: "ഢോക്ര മെഴുകുരുക്കി വാർപ്പ് — ഓരോ മൂശയും അതിലെ വസ്തുവിനെ പുറത്തെടുക്കാനായി തകർക്കപ്പെടുന്നു.",
    mr: "ढोकरा लुप्त-मेण ओतकाम — प्रत्येक साचा त्यातील वस्तू बाहेर काढण्यासाठी फोडला जातो.",
    or: "ଡୋକରା ଲୁପ୍ତ-ମହମ ଢଳେଇ — ପ୍ରତ୍ୟେକ ଛାଞ୍ଚ ତା ଭିତରର ବସ୍ତୁକୁ ବାହାର କରିବା ପାଇଁ ଭାଙ୍ଗି ଦିଆଯାଏ।",
    pa: "ਢੋਕਰਾ, ਮੋਮ ਦੇ ਸਾਂਚੇ ਦੀ ਢਲਾਈ (lost-wax casting) — ਹਰ ਸਾਂਚਾ ਆਪਣੀ ਵਸਤ ਨੂੰ ਕੱਢਣ ਲਈ ਤੋੜ ਦਿੱਤਾ ਜਾਂਦਾ ਹੈ।",
    sd: "ڍوڪرا، موم جي سانچي سان ڍلائي — هر سانچو پنهنجي شيءِ ڪڍڻ لاءِ ٽوڙيو وڃي ٿو.",
    ta: "தோக்ரா மெழுகு இழப்பு வார்ப்பு (lost-wax casting) — ஒவ்வொரு வார்ப்பு அச்சும் அதன் பொருளை வெளியே எடுப்பதற்காக உடைக்கப்படுகிறது.",
    te: "ఢోక్రా మైనం కరిగించే పోత పద్ధతి — ప్రతి మూసను, దానిలోని వస్తువును బయటకు తీయడానికి ధ్వంసం చేస్తారు.",
    ur: "ڈھوکرا میں موم کے سانچے کی ڈھلائی (lost-wax casting) — ہر سانچہ اپنی شے نکالنے کے لیے توڑ دیا جاتا ہے۔"
  },
  "The record": {
    gu: "અભિલેખ",
    kn: "ದಾಖಲೆ",
    ks: "ریکارڈ",
    ml: "രേഖ",
    mr: "नोंद",
    or: "ଅଭିଲେଖ",
    pa: "ਰਿਕਾਰਡ",
    sd: "رڪارڊ",
    ta: "பதிவு",
    te: "రికార్డు",
    ur: "ریکارڈ"
  },
  "What a record can and cannot do": {
    gu: "અભિલેખ શું કરી શકે છે અને શું નથી કરી શકતો",
    kn: "ಒಂದು ದಾಖಲೆ ಏನು ಮಾಡಬಲ್ಲದು, ಏನು ಮಾಡಲಾರದು",
    ks: "ریکارڈ کیاہ کٔرِتھ ہیٚکہِ تہٕ کیاہ نہٕ",
    ml: "ഒരു രേഖയ്ക്ക് എന്തു ചെയ്യാനാകും, എന്തു ചെയ്യാനാകില്ല",
    mr: "नोंद काय करू शकते आणि काय करू शकत नाही",
    or: "ଏକ ଅଭିଲେଖ କ’ଣ କରିପାରେ ଏବଂ କ’ଣ କରିପାରେ ନାହିଁ",
    pa: "ਰਿਕਾਰਡ ਕੀ ਕਰ ਸਕਦਾ ਹੈ ਅਤੇ ਕੀ ਨਹੀਂ",
    sd: "رڪارڊ ڇا ڪري سگھي ٿو ۽ ڇا نٿو ڪري سگھي",
    ta: "ஒரு பதிவால் செய்யக்கூடியதும் செய்ய முடியாததும்",
    te: "ఒక రికార్డు ఏమి చేయగలదు, ఏమి చేయలేదు",
    ur: "ریکارڈ کیا کر سکتا ہے اور کیا نہیں"
  },
  "A record does not preserve a craft. Only practising it does that.\n\nWhat a record can do is make the practice legible to people outside it: to a student choosing what to learn, a policymaker deciding what to fund, a designer looking for a collaborator, a historian a century from now. It can hold the process, the vocabulary, the materials and the names, at a level of detail that lets somebody rebuild an understanding rather than admire a photograph.\n\nThat is what this archive is for, and it is why the method matters as much as the material.": {
    gu: "અભિલેખ હસ્તકલાનું સંરક્ષણ કરતો નથી. એ કામ ફક્ત તેને આચરવાથી જ થાય છે.\n\nઅભિલેખ જે કરી શકે છે તે એ છે કે તે પ્રથાને તેની બહારના લોકો માટે વાંચી-સમજી શકાય તેવી બનાવે: શું શીખવું તે પસંદ કરતા વિદ્યાર્થી માટે, શેને ભંડોળ આપવું તે નક્કી કરતા નીતિ ઘડનાર માટે, સહયોગી શોધતા ડિઝાઇનર માટે, હવેથી એક સદી પછીના ઇતિહાસકાર માટે. તે પ્રક્રિયા, શબ્દભંડોળ, સામગ્રીઓ અને નામોને એટલી વિગતે સાચવી શકે છે કે કોઈ તસવીરની પ્રશંસા કરવાને બદલે સમજને ફરીથી ઘડી શકે.\n\nઆ સંગ્રહ એ માટે જ છે, અને તેથી જ પદ્ધતિ પણ સામગ્રી જેટલી જ મહત્ત્વની છે.",
    kn: "ದಾಖಲೆ ಒಂದು ಕರಕುಶಲ ಕಲೆಯನ್ನು ಸಂರಕ್ಷಿಸುವುದಿಲ್ಲ. ಅದನ್ನು ಅಭ್ಯಾಸ ಮಾಡುವುದರಿಂದ ಮಾತ್ರ ಅದು ಸಾಧ್ಯ.\n\nದಾಖಲೆ ಮಾಡಬಲ್ಲದ್ದೆಂದರೆ, ಆಚರಣೆಯನ್ನು ಅದರ ಹೊರಗಿರುವ ಜನರು ಓದಿ ಅರ್ಥಮಾಡಿಕೊಳ್ಳುವಂತೆ ಮಾಡುವುದು: ಏನನ್ನು ಕಲಿಯಬೇಕೆಂದು ಆಯ್ಕೆ ಮಾಡುತ್ತಿರುವ ವಿದ್ಯಾರ್ಥಿ, ಯಾವುದಕ್ಕೆ ಧನಸಹಾಯ ನೀಡಬೇಕೆಂದು ನಿರ್ಧರಿಸುತ್ತಿರುವ ನೀತಿನಿರೂಪಕರು, ಸಹಯೋಗಿಯನ್ನು ಹುಡುಕುತ್ತಿರುವ ವಿನ್ಯಾಸಕಾರರು, ಇಂದಿನಿಂದ ಒಂದು ಶತಮಾನದ ನಂತರದ ಇತಿಹಾಸಕಾರರು. ಯಾರಾದರೂ ಒಂದು ಛಾಯಾಚಿತ್ರವನ್ನು ಮೆಚ್ಚುವುದರ ಬದಲು ಒಂದು ತಿಳಿವಳಿಕೆಯನ್ನು ಮರುನಿರ್ಮಿಸಲು ಸಾಧ್ಯವಾಗುವಷ್ಟು ವಿವರದ ಮಟ್ಟದಲ್ಲಿ, ಅದು ಪ್ರಕ್ರಿಯೆಯನ್ನು, ಪದಸಂಪತ್ತನ್ನು, ಸಾಮಗ್ರಿಗಳನ್ನು ಮತ್ತು ಹೆಸರುಗಳನ್ನು ಹಿಡಿದಿಡಬಲ್ಲದು.\n\nಈ ಸಂಗ್ರಹ ಇರುವುದು ಅದಕ್ಕಾಗಿಯೇ, ಮತ್ತು ಆದ್ದರಿಂದಲೇ ಸಾಮಗ್ರಿಯಷ್ಟೇ ವಿಧಾನವೂ ಮುಖ್ಯ.",
    ks: "ریکارڈ چھُنہٕ کانٛہہ دستکٲری محفوظ تھاوان۔ یہِ چھُ صِرف امِچ مشق کرنہٕ سٟتؠ سپدان۔\n\nریکارڈ یُس کٔرِتھ ہیٚکہِ، سُہ چھُ یہِ زِ یہِ بناوِ طریقہٕ تِمن افرادن خٲطرٕ سمجھنہٕ لایق یِم امہِ نیٚبر چھِ: تمہِ طالب علمس خٲطرٕ یُس ژاران چھُ زِ کیاہ ہیچھِ، تمہِ پالیسی سازس خٲطرٕ یُس فیصلہٕ چھُ کران زِ کَمِس دِیِ مالی مدد، تمہِ ڈیزائنرس خٲطرٕ یُس کانٛہہ شراکت دار چھُ ژھانٛڈان، تہٕ تمہِ مورخس خٲطرٕ یُس اکھ صدی پتہٕ آسہِ۔ یہِ ہیٚکہِ عمل، اصطلاحات، مواد تہٕ ناو تِتھ تفصیلی سطحس پؠٹھ سنبھالِتھ، زِ کانٛہہ ہیٚکہِ کُنہِ تصویرِ ہٕنٛز تعریف کرنہٕ بجایہِ اکھ سمجھ دوبارٕ تعمیر کٔرِتھ۔\n\nیہِ ذخیرٕ چھُ اتھٕے خٲطرٕ، تہٕ یِہٕے چھُ وجہ زِ طریقہٕ کار چھُ مواد ہیوٗے اہم۔",
    ml: "ഒരു രേഖ ഒരു കരകൗശലത്തെ സംരക്ഷിക്കുന്നില്ല. അതു തുടർന്നും ചെയ്തുകൊണ്ടിരിക്കുന്നതു മാത്രമാണ് അതിനെ സംരക്ഷിക്കുന്നത്.\n\nഒരു രേഖയ്ക്ക് ചെയ്യാനാകുന്നത് ആ സമ്പ്രദായത്തെ അതിനു പുറത്തുള്ള ആളുകൾക്ക് വായിച്ചെടുക്കാവുന്നതാക്കുക എന്നതാണ്: എന്തു പഠിക്കണമെന്നു തിരഞ്ഞെടുക്കുന്ന വിദ്യാർഥികൾക്ക്, എന്തിനു ധനസഹായം നൽകണമെന്നു തീരുമാനിക്കുന്ന നയരൂപകർത്താക്കൾക്ക്, ഒരു സഹകാരിയെ തേടുന്ന ഡിസൈനർമാർക്ക്, ഒരു നൂറ്റാണ്ടിനുശേഷമുള്ള ചരിത്രകാരർക്ക്. ഒരു ഫോട്ടോയെ പ്രശംസിക്കുന്നതിനു പകരം ഒരാൾക്ക് ഒരു ധാരണ വീണ്ടും കെട്ടിപ്പടുക്കാൻ കഴിയുന്നത്ര വിശദമായി പ്രക്രിയ, പദാവലി, സാമഗ്രികൾ, പേരുകൾ എന്നിവയെ ഉൾക്കൊള്ളാൻ അതിനു കഴിയും.\n\nഅതിനുവേണ്ടിയാണ് ഈ ശേഖരം, അതുകൊണ്ടുതന്നെയാണ് സാമഗ്രിയോളംതന്നെ പ്രാധാന്യം രീതിക്കുമുള്ളത്.",
    mr: "नोंद हस्तकलेचे जतन करत नाही. ते केवळ ती आचरणात आणल्यानेच होते.\n\nनोंद जे करू शकते, ते म्हणजे प्रथा तिच्या बाहेरील लोकांना समजण्याजोगी करणे: काय शिकावे हे ठरवणारा विद्यार्थी, कशाला निधी द्यावा हे ठरवणारा धोरणकर्ता, सहयोगी शोधणारा डिझाइनर, आणि आजपासून शतकभरानंतरचा इतिहासकार. ती प्रक्रिया, शब्दसंग्रह, साहित्य आणि नावे इतक्या तपशिलाने धरून ठेवू शकते की कोणीतरी एखाद्या छायाचित्राचे केवळ कौतुक करण्याऐवजी ते आकलन पुन्हा घडवू शकेल.\n\nहाच या संग्रहाचा उद्देश आहे, आणि म्हणूनच पद्धत साहित्याइतकीच महत्त्वाची आहे.",
    or: "ଏକ ଅଭିଲେଖ କାରୁଶିଳ୍ପକୁ ସଂରକ୍ଷଣ କରେ ନାହିଁ। କେବଳ ତାହାର ଅଭ୍ୟାସ ହିଁ ତାହା କରେ।\n\nଏକ ଅଭିଲେଖ ଯାହା କରିପାରେ, ତାହା ହେଲା ପ୍ରଥାଟିକୁ ତା ବାହାରର ଲୋକଙ୍କ ପାଇଁ ବୋଧଗମ୍ୟ କରିବା: କ’ଣ ଶିଖିବେ ବାଛୁଥିବା ଜଣେ ଛାତ୍ର ବା ଛାତ୍ରୀଙ୍କ ପାଇଁ, କେଉଁଥିରେ ଅର୍ଥ ଦେବେ ସ୍ଥିର କରୁଥିବା ଜଣେ ନୀତିନିର୍ଦ୍ଧାରକଙ୍କ ପାଇଁ, ସହଯୋଗୀ ଖୋଜୁଥିବା ଜଣେ ଡିଜାଇନରଙ୍କ ପାଇଁ, ଶହେ ବର୍ଷ ପରର ଜଣେ ଇତିହାସକାରଙ୍କ ପାଇଁ। ଏହା ପ୍ରକ୍ରିୟା, ଶବ୍ଦାବଳୀ, ସାମଗ୍ରୀ ଏବଂ ନାମଗୁଡ଼ିକୁ ଏତେ ବିସ୍ତାରରେ ଧରି ରଖିପାରେ, ଯାହା ଦ୍ୱାରା କେହି ଜଣେ ଗୋଟିଏ ଆଲୋକଚିତ୍ରର ପ୍ରଶଂସା କରିବା ବଦଳରେ ନିଜର ବୋଧକୁ ପୁଣି ଗଢ଼ିପାରିବେ।\n\nଏହି ସଂଗ୍ରହ ସେଥିପାଇଁ, ଏବଂ ସେଥିପାଇଁ ହିଁ ସାମଗ୍ରୀ ଯେତିକି ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ, ପଦ୍ଧତି ମଧ୍ୟ ସେତିକି ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ।",
    pa: "ਰਿਕਾਰਡ ਕਿਸੇ ਦਸਤਕਾਰੀ ਨੂੰ ਸੰਭਾਲਦਾ ਨਹੀਂ। ਇਹ ਸਿਰਫ਼ ਉਸ ਦਾ ਅਭਿਆਸ ਕਰਨ ਨਾਲ ਹੁੰਦਾ ਹੈ।\n\nਰਿਕਾਰਡ ਜੋ ਕਰ ਸਕਦਾ ਹੈ, ਉਹ ਹੈ ਰੀਤ ਨੂੰ ਉਸ ਤੋਂ ਬਾਹਰਲੇ ਲੋਕਾਂ ਲਈ ਸਮਝਣਯੋਗ ਬਣਾਉਣਾ: ਉਸ ਵਿਦਿਆਰਥੀ ਲਈ ਜੋ ਚੁਣ ਰਿਹਾ ਹੈ ਕਿ ਕੀ ਸਿੱਖੇ, ਉਸ ਨੀਤੀ-ਘਾੜੇ ਲਈ ਜੋ ਤੈਅ ਕਰ ਰਿਹਾ ਹੈ ਕਿ ਕਿਸ ਨੂੰ ਫ਼ੰਡ ਦੇਵੇ, ਉਸ ਡਿਜ਼ਾਈਨਰ ਲਈ ਜੋ ਕਿਸੇ ਸਹਿਯੋਗੀ ਦੀ ਭਾਲ ਵਿੱਚ ਹੈ, ਅਤੇ ਅੱਜ ਤੋਂ ਇੱਕ ਸਦੀ ਬਾਅਦ ਦੇ ਕਿਸੇ ਇਤਿਹਾਸਕਾਰ ਲਈ। ਇਹ ਪ੍ਰਕਿਰਿਆ, ਸ਼ਬਦਾਵਲੀ, ਸਮੱਗਰੀ ਅਤੇ ਨਾਵਾਂ ਨੂੰ ਇੰਨੇ ਵੇਰਵੇ ਨਾਲ ਸਾਂਭ ਸਕਦਾ ਹੈ ਕਿ ਕੋਈ ਕਿਸੇ ਤਸਵੀਰ ਦੀ ਪ੍ਰਸ਼ੰਸਾ ਕਰਨ ਦੀ ਬਜਾਏ ਇੱਕ ਸਮਝ ਨੂੰ ਮੁੜ ਉਸਾਰ ਸਕੇ।\n\nਇਹ ਪੁਰਾਲੇਖ ਇਸੇ ਲਈ ਹੈ, ਅਤੇ ਇਸੇ ਕਰਕੇ ਵਿਧੀ ਓਨੀ ਹੀ ਮਹੱਤਵਪੂਰਨ ਹੈ ਜਿੰਨੀ ਸਮੱਗਰੀ।",
    sd: "رڪارڊ ڪنهن دستڪاريءَ کي نٿو سانڍي. اهو ڪم رڳو ان کي عمل ۾ آڻڻ سان ٿئي ٿو.\n\nرڪارڊ جيڪو ڪري سگھي ٿو، اهو آهي رواج کي ان کان ٻاهر جي ماڻهن لاءِ سمجھڻ جوڳو بڻائڻ: ان شاگرد لاءِ جيڪو چونڊي رهيو آهي ته ڇا سکي، ان پاليسي ساز لاءِ جيڪو طئي ڪري رهيو آهي ته ڪنهن کي مالي مدد ڏئي، ان ڊيزائنر لاءِ جيڪو ڪنهن ساٿيءَ جي ڳولا ۾ آهي، ان تاريخدان لاءِ جيڪو هڪ صدي پوءِ هوندو. اهو عمل، اصطلاح، مواد ۽ نالا ايتري تفصيل سان سانڍي سگھي ٿو جو ڪو ماڻهو ڪنهن تصوير جي رڳو واکاڻ ڪرڻ بدران هڪ سمجھ ٻيهر اڏي سگھي.\n\nهي ذخيرو ان لاءِ ئي آهي، ۽ ان ڪري ئي طريقو اوترو ئي اهم آهي جيترو مواد.",
    ta: "ஒரு பதிவு கைவினையைப் பாதுகாப்பதில்லை. அதைப் பயில்வது மட்டுமே அதைச் செய்கிறது.\n\nஒரு பதிவால் செய்யக்கூடியது, அந்த நடைமுறையை அதற்கு வெளியே உள்ளவர்கள் புரிந்துகொள்ளக்கூடியதாக ஆக்குவதே: எதைக் கற்பது என்று தேர்ந்தெடுக்கும் மாணவருக்கு, எதற்கு நிதியளிப்பது என்று முடிவெடுக்கும் கொள்கை வகுப்பாளருக்கு, உடன் பணியாற்ற ஒருவரைத் தேடும் வடிவமைப்பாளருக்கு, இன்றிலிருந்து ஒரு நூற்றாண்டு கழித்து வரும் வரலாற்றாசிரியருக்கு. ஒருவர் ஒரு புகைப்படத்தை வியந்து பார்ப்பதற்குப் பதிலாக ஒரு புரிதலை மீண்டும் கட்டியெழுப்பக்கூடிய அளவு விவரத்துடன், செயல்முறையையும் சொற்களஞ்சியத்தையும் மூலப்பொருட்களையும் பெயர்களையும் அது தாங்கி நிற்க முடியும்.\n\nஇந்தக் களஞ்சியம் அதற்காகவே உள்ளது; அதனால்தான் பொருள் அளவுக்கே முறையும் முக்கியமானது.",
    te: "ఒక రికార్డు హస్తకళను పరిరక్షించదు. దానిని ఆచరించడం మాత్రమే ఆ పని చేస్తుంది.\n\nఒక రికార్డు చేయగలిగేది, ఆ ఆచరణను దాని వెలుపల ఉన్నవారికి అర్థమయ్యేలా చేయడం: ఏమి నేర్చుకోవాలో ఎంచుకుంటున్న విద్యార్థులకు, దేనికి నిధులు ఇవ్వాలో నిర్ణయిస్తున్న విధాన రూపకర్తలకు, కలిసి పని చేసేవారి కోసం వెతుకుతున్న డిజైనర్లకు, ఒక శతాబ్దం తర్వాతి చరిత్రకారులకు. ఎవరైనా ఒక ఛాయాచిత్రాన్ని మెచ్చుకోవడానికి బదులుగా ఒక అవగాహనను తిరిగి నిర్మించుకోగలిగేంత వివరంగా, అది ప్రక్రియను, పదజాలాన్ని, పదార్థాలను, పేర్లను భద్రపరచగలదు.\n\nఈ భాండాగారం ఉన్నది అందుకే; అందుకే సామగ్రి ఎంత ముఖ్యమో కార్యపద్ధతి కూడా అంతే ముఖ్యం.",
    ur: "ریکارڈ کسی دستکاری کو محفوظ نہیں کرتا۔ یہ کام صرف اسے برتنے سے ہوتا ہے۔\n\nریکارڈ جو کر سکتا ہے وہ یہ ہے کہ رواج کو اس سے باہر کے لوگوں کے لیے قابلِ فہم بنا دے: اس طالب علم کے لیے جو چن رہا ہو کہ کیا سیکھے، اس پالیسی ساز کے لیے جو طے کر رہا ہو کہ کس چیز کے لیے رقم دے، اس ڈیزائنر کے لیے جو کسی شریکِ کار کی تلاش میں ہو، ایک صدی بعد کے کسی مؤرخ کے لیے۔ یہ طریقۂ کار، اصطلاحات، مواد اور نام اتنی تفصیل سے محفوظ رکھ سکتا ہے کہ کوئی کسی تصویر کی تعریف کرنے کے بجائے ایک سمجھ کو ازسرِنو تعمیر کر سکے۔\n\nیہ ذخیرہ اسی کے لیے ہے، اور اسی لیے طریقہ اتنا ہی اہم ہے جتنا مواد۔"
  },
  "A silk handloom at Kanchipuram, mid-warp.": {
    gu: "કાંચીપુરમમાં રેશમની એક હાથસાળ, તાણાની અધવચ્ચે.",
    kn: "ಕಾಂಚೀಪುರಂನಲ್ಲಿ, ಹಾಸಿನ ನಡುವಿನವರೆಗೆ ನೇಯ್ಗೆ ಸಾಗಿರುವ ಒಂದು ರೇಷ್ಮೆ ಕೈಮಗ್ಗ.",
    ks: "کانٛچی پُرمس منٛز ریشمُک اکھ اتھہٕ کرگھہٕ، وۄننہٕ دوران۔",
    ml: "കാഞ്ചീപുരത്തെ ഒരു പട്ടുകൈത്തറി, പാവിന്റെ പാതി നെയ്തെത്തിയ നിലയിൽ.",
    mr: "कांचीपुरम येथे विणकामाच्या मध्यावर असलेला रेशमाचा एक हातमाग.",
    or: "କାଞ୍ଚିପୁରମରେ ବୁଣାକାମ ମଝିରେ ଥିବା ଏକ ରେଶମ ହସ୍ତତନ୍ତ।",
    pa: "ਕਾਂਚੀਪੁਰਮ ਵਿੱਚ ਰੇਸ਼ਮ ਦੀ ਇੱਕ ਹੱਥ-ਖੱਡੀ, ਤਾਣਾ ਅੱਧਾ ਬੁਣਿਆ ਹੋਇਆ।",
    sd: "ڪانچيپورم ۾ ريشم جي هڪ هٿ کڏي، تاڃو اڌ اڻيل.",
    ta: "காஞ்சிபுரத்தில், பாதி நெய்த பாவுடன் ஒரு பட்டுக் கைத்தறி.",
    te: "కాంచీపురంలో, సగం నేత పూర్తయిన పడుగుతో ఒక పట్టు చేనేత మగ్గం.",
    ur: "کانچی پورم میں ریشم کا ایک ہتھ کرگھا، تانے کی بُنائی کے بیچ۔"
  },
  "Open the craft archive": {
    gu: "હસ્તકલા સંગ્રહ ખોલો",
    kn: "ಕರಕುಶಲ ಸಂಗ್ರಹವನ್ನು ತೆರೆಯಿರಿ",
    ks: "دستکٲری ذخیرٕ کھولِو",
    ml: "കരകൗശല ശേഖരം തുറക്കുക",
    mr: "हस्तकला संग्रह उघडा",
    or: "କାରୁଶିଳ୍ପ ସଂଗ୍ରହ ଖୋଲନ୍ତୁ",
    pa: "ਦਸਤਕਾਰੀ ਪੁਰਾਲੇਖ ਖੋਲ੍ਹੋ",
    sd: "دستڪاريءَ جو ذخيرو کوليو",
    ta: "கைவினைக் களஞ்சியத்தைத் திறக்க",
    te: "హస్తకళల భాండాగారాన్ని తెరవండి",
    ur: "دستکاری کا ذخیرہ کھولیں"
  },
  "The corpus": {
    gu: "સંકલન",
    kn: "ಸಂಕಲನ",
    ks: "مجموعہٕ",
    ml: "സഞ്ചയം",
    mr: "संकलन",
    or: "ସଂକଳନ",
    pa: "ਸੰਗ੍ਰਹਿ",
    sd: "ذخيرو",
    ta: "தொகுப்பு",
    te: "సంకలనం",
    ur: "مجموعہ"
  },
  "What is in the archive today": {
    gu: "આજે સંગ્રહમાં શું છે",
    kn: "ಇಂದು ಸಂಗ್ರಹದಲ್ಲಿ ಏನಿದೆ",
    ks: "اَز کیاہ چھُ ذخیرس منٛز",
    ml: "ഇന്ന് ശേഖരത്തിൽ എന്തെല്ലാമുണ്ട്",
    mr: "आज संग्रहात काय आहे",
    or: "ଆଜି ସଂଗ୍ରହରେ କ’ଣ ଅଛି",
    pa: "ਅੱਜ ਪੁਰਾਲੇਖ ਵਿੱਚ ਕੀ ਹੈ",
    sd: "اڄ ذخيري ۾ ڇا آهي",
    ta: "இன்று களஞ்சியத்தில் உள்ளவை",
    te: "నేడు భాండాగారంలో ఏమి ఉంది",
    ur: "آج ذخیرے میں کیا ہے"
  },
  "Crafts documented": {
    gu: "દસ્તાવેજીકરણ થયેલી હસ્તકલાઓ",
    kn: "ದಾಖಲಿಸಲಾದ ಕರಕುಶಲ ಕಲೆಗಳು",
    ks: "دستاویز بند کرنہٕ آمٕژ دستکٲریہِ",
    ml: "രേഖപ്പെടുത്തിയ കരകൗശലങ്ങൾ",
    mr: "दस्तऐवजीकरण झालेल्या हस्तकला",
    or: "ଲିପିବଦ୍ଧ କାରୁଶିଳ୍ପ",
    pa: "ਦਰਜ ਕੀਤੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    sd: "دستاويزي ڪيل دستڪاريون",
    ta: "ஆவணப்படுத்தப்பட்ட கைவினைகள்",
    te: "డాక్యుమెంట్ చేసిన హస్తకళలు",
    ur: "دستاویزی شکل دی گئی دستکاریاں"
  },
  "Distinct traditions with a published record": {
    gu: "પ્રકાશિત અભિલેખ ધરાવતી અલગ-અલગ પરંપરાઓ",
    kn: "ಪ್ರಕಟಿತ ದಾಖಲೆ ಇರುವ ಪ್ರತ್ಯೇಕ ಸಂಪ್ರದಾಯಗಳು",
    ks: "شایع شُدہ ریکارڈ سٟتؠ الگ الگ روایات",
    ml: "പ്രസിദ്ധീകരിച്ച രേഖയുള്ള വ്യത്യസ്ത പാരമ്പര്യങ്ങൾ",
    mr: "प्रकाशित नोंद असलेल्या वेगवेगळ्या परंपरा",
    or: "ପ୍ରକାଶିତ ଅଭିଲେଖ ଥିବା ଭିନ୍ନ ଭିନ୍ନ ପରମ୍ପରା",
    pa: "ਪ੍ਰਕਾਸ਼ਿਤ ਰਿਕਾਰਡ ਵਾਲੀਆਂ ਵੱਖ-ਵੱਖ ਪਰੰਪਰਾਵਾਂ",
    sd: "شايع ٿيل رڪارڊ واريون الڳ الڳ روايتون",
    ta: "வெளியிடப்பட்ட பதிவு உள்ள தனித்தனி மரபுகள்",
    te: "ప్రచురించిన రికార్డు ఉన్న విభిన్న సంప్రదాయాలు",
    ur: "شائع شدہ ریکارڈ والی الگ الگ روایات"
  },
  "Practitioners and scholars": {
    gu: "વ્યાવસાયિકો અને શોધાર્થીઓ",
    kn: "ವೃತ್ತಿಪರರು ಮತ್ತು ವಿದ್ವಾಂಸರು",
    ks: "عملی ماہر تہٕ اسکالر",
    ml: "പ്രായോഗിക വിദഗ്ധരും പണ്ഡിതരും",
    mr: "व्यवसायी आणि अभ्यासक",
    or: "ବୃତ୍ତିଧାରୀ ଏବଂ ବିଦ୍ୱାନ",
    pa: "ਪੇਸ਼ੇਵਰ ਅਤੇ ਵਿਦਵਾਨ",
    sd: "عملي ماهر ۽ اسڪالر",
    ta: "தொழில்முறையாளர்களும் அறிஞர்களும்",
    te: "వృత్తి నిపుణులు మరియు విద్వాంసులు",
    ur: "عملی ماہرین اور اسکالرز"
  },
  "Named in the archive, each with their own record": {
    gu: "સંગ્રહમાં નામથી નોંધાયેલા, દરેકનો પોતાનો અભિલેખ",
    kn: "ಸಂಗ್ರಹದಲ್ಲಿ ಹೆಸರಿಸಲಾದವರು, ಪ್ರತಿಯೊಬ್ಬರಿಗೂ ತಮ್ಮದೇ ದಾಖಲೆ",
    ks: "ذخیرس منٛز ناوٕ سان درٕج، ہر أکِس سُنٛد پنُن ریکارڈ",
    ml: "ശേഖരത്തിൽ പേരു രേഖപ്പെടുത്തിയവർ, ഓരോരുത്തരും സ്വന്തം രേഖയോടെ",
    mr: "संग्रहात नाव असलेले, प्रत्येकाची स्वतःची नोंद असलेले",
    or: "ସଂଗ୍ରହରେ ନାମିତ, ପ୍ରତ୍ୟେକଙ୍କର ନିଜସ୍ୱ ଅଭିଲେଖ ସହିତ",
    pa: "ਪੁਰਾਲੇਖ ਵਿੱਚ ਨਾਮ ਸਮੇਤ ਦਰਜ, ਹਰ ਇੱਕ ਦਾ ਆਪਣਾ ਰਿਕਾਰਡ",
    sd: "ذخيري ۾ نالي سان درج، هر هڪ جو پنهنجو رڪارڊ",
    ta: "களஞ்சியத்தில் பெயரிடப்பட்டவர்கள்; ஒவ்வொருவருக்கும் சொந்தப் பதிவு உண்டு",
    te: "భాండాగారంలో పేర్లు ఉన్నవారు, ప్రతి ఒక్కరూ తమ సొంత రికార్డుతో",
    ur: "ذخیرے میں نام کے ساتھ درج، ہر ایک کا اپنا ریکارڈ"
  },
  "Peer-reviewed, open access, datasets and patents": {
    gu: "સમકક્ષ-સમીક્ષિત, મુક્ત પહોંચ, ડેટાસેટ અને પેટન્ટ",
    kn: "ಸಮಕಕ್ಷ ಪರಿಶೀಲನೆಗೊಂಡವು, ಮುಕ್ತವಾಗಿ ಲಭ್ಯವಿರುವವು, ದತ್ತಾಂಶ ಸಂಚಯಗಳು ಮತ್ತು ಪೇಟೆಂಟ್‌ಗಳು",
    ks: "ماہرن ہٕنٛز جانچ شُدہ، کھُلہٕ رسٲئی، ڈیٹا سیٹ تہٕ پیٹنٹ",
    ml: "വിദഗ്ധ നിരൂപണം കഴിഞ്ഞവ, ഓപ്പൺ ആക്സസ്, ഡേറ്റാസെറ്റുകൾ, പേറ്റന്റുകൾ",
    mr: "समकक्ष-समीक्षित, मुक्त प्रवेश, डेटासेट आणि पेटंट",
    or: "ସହକର୍ମୀ-ସମୀକ୍ଷିତ, ମୁକ୍ତ ପ୍ରବେଶ, ଡାଟାସେଟ୍ ଏବଂ ପେଟେଣ୍ଟ",
    pa: "ਮਾਹਿਰਾਂ ਵੱਲੋਂ ਸਮੀਖਿਆ-ਸ਼ੁਦਾ (peer-reviewed), ਖੁੱਲ੍ਹੀ ਪਹੁੰਚ (open access), ਡਾਟਾਸੈੱਟ ਅਤੇ ਪੇਟੈਂਟ",
    sd: "ماهرن جو جاچيل، کليل رسائي، ڊيٽا سيٽ ۽ پيٽنٽ",
    ta: "சக மதிப்பாய்வு பெற்றவை, திறந்த அணுகல் உடையவை, தரவுத்தொகுப்புகள், காப்புரிமைகள்",
    te: "సహచర సమీక్ష పొందినవి, బహిరంగ ప్రాప్యతలో ఉన్నవి, డేటాసెట్‌లు, పేటెంట్లు",
    ur: "ماہرین کی جانچ شدہ (peer-reviewed)، کھلی رسائی (open access)، ڈیٹا سیٹ اور پیٹنٹ"
  },
  "Partner institutions": {
    gu: "ભાગીદાર સંસ્થાઓ",
    kn: "ಪಾಲುದಾರ ಸಂಸ್ಥೆಗಳು",
    ks: "شراکت دار ادارہٕ",
    ml: "പങ്കാളി സ്ഥാപനങ്ങൾ",
    mr: "भागीदार संस्था",
    or: "ସହଯୋଗୀ ଅନୁଷ୍ଠାନ",
    pa: "ਭਾਈਵਾਲ ਸੰਸਥਾਵਾਂ",
    sd: "ڀائيوار ادارا",
    ta: "கூட்டாளர் நிறுவனங்கள்",
    te: "భాగస్వామ్య సంస్థలు",
    ur: "شراکت دار ادارے"
  },
  "Counted from the Centre's own published records each time this page is rebuilt, not entered by hand.": {
    gu: "આ પૃષ્ઠ દરેક વખતે ફરીથી તૈયાર થાય ત્યારે કેન્દ્રના પોતાના પ્રકાશિત અભિલેખોમાંથી ગણવામાં આવે છે, હાથથી દાખલ કરવામાં આવતું નથી.",
    kn: "ಈ ಪುಟವನ್ನು ಪ್ರತಿ ಬಾರಿ ಮರುನಿರ್ಮಿಸಿದಾಗಲೂ ಕೇಂದ್ರದ ಸ್ವಂತ ಪ್ರಕಟಿತ ದಾಖಲೆಗಳಿಂದ ಎಣಿಸಲಾಗುತ್ತದೆ, ಕೈಯಾರೆ ನಮೂದಿಸಲಾಗುವುದಿಲ್ಲ.",
    ks: "یِم اعداد چھِ ہر لٹہِ، ییٚلہِ یہِ صفہٕ دوبارٕ تیار گژھان چھُ، مرکزٕکین پنٕنین شایع شُدہ ریکارڈن منٛزٕ گنٛزرنہٕ یِوان، اتھہٕ سٟتؠ درٕج نہٕ کرنہٕ یِوان۔",
    ml: "ഈ പേജ് ഓരോ തവണ പുനർനിർമിക്കുമ്പോഴും കേന്ദ്രത്തിന്റെ സ്വന്തം പ്രസിദ്ധീകരിച്ച രേഖകളിൽനിന്ന് എണ്ണിയെടുക്കുന്നത്, കൈകൊണ്ടു ചേർക്കുന്നതല്ല.",
    mr: "पान दर वेळी पुन्हा तयार होताना हे आकडे केंद्राच्या स्वतःच्या प्रकाशित नोंदींवरून मोजले जातात; ते हाताने भरले जात नाहीत.",
    or: "ଏହି ପୃଷ୍ଠା ପ୍ରତିଥର ପୁଣି ତିଆରି ହେଲେ କେନ୍ଦ୍ରର ନିଜସ୍ୱ ପ୍ରକାଶିତ ଅଭିଲେଖରୁ ଗଣାଯାଏ, ହାତରେ ଭରାଯାଏ ନାହିଁ।",
    pa: "ਹਰ ਵਾਰ ਇਹ ਪੰਨਾ ਮੁੜ ਬਣਨ ’ਤੇ ਕੇਂਦਰ ਦੇ ਆਪਣੇ ਪ੍ਰਕਾਸ਼ਿਤ ਰਿਕਾਰਡਾਂ ਤੋਂ ਗਿਣਿਆ ਜਾਂਦਾ ਹੈ, ਹੱਥ ਨਾਲ ਨਹੀਂ ਭਰਿਆ ਜਾਂਦਾ।",
    sd: "هر ڀيري هي صفحو ٻيهر ٺهڻ تي مرڪز جي پنهنجن شايع ٿيل رڪارڊن مان ڳڻيل، هٿ سان درج ٿيل نه.",
    ta: "இந்தப் பக்கம் ஒவ்வொரு முறை மீண்டும் உருவாக்கப்படும்போதும், மையத்தின் சொந்த வெளியிடப்பட்ட பதிவுகளிலிருந்து எண்ணப்படுகின்றன; கையால் உள்ளிடப்படுவதில்லை.",
    te: "ఈ పేజీని పునర్నిర్మించిన ప్రతిసారీ కేంద్రం స్వయంగా ప్రచురించిన రికార్డుల నుండి లెక్కించినవి; చేతితో నమోదు చేసినవి కావు.",
    ur: "یہ اعداد و شمار ہر بار یہ صفحہ دوبارہ تیار ہونے پر مرکز کے اپنے شائع شدہ ریکارڈ سے گنے جاتے ہیں، ہاتھ سے درج نہیں کیے جاتے۔"
  },
  "The platform": {
    gu: "મંચ",
    kn: "ವೇದಿಕೆ",
    ks: "پلیٹ فارم",
    ml: "വേദി",
    mr: "व्यासपीठ",
    or: "ମଞ୍ଚ",
    pa: "ਪਲੇਟਫ਼ਾਰਮ",
    sd: "پليٽ فارم",
    ta: "தளம்",
    te: "వేదిక",
    ur: "پلیٹ فارم"
  },
  "Three instruments, one ecosystem": {
    gu: "ત્રણ ઉપકરણો, એક નિવસનતંત્ર",
    kn: "ಮೂರು ಸಾಧನಗಳು, ಒಂದೇ ಪರಿಸರ ವ್ಯವಸ್ಥೆ",
    ks: "ترٛےٚ آلات، اکھ ماحولیاتی نظام",
    ml: "മൂന്ന് ഉപകരണങ്ങൾ, ഒരൊറ്റ ആവാസവ്യവസ്ഥ",
    mr: "तीन साधने, एक परिसंस्था",
    or: "ତିନୋଟି ସାଧନ, ଗୋଟିଏ ପରିସଂସ୍ଥା",
    pa: "ਤਿੰਨ ਸਾਧਨ, ਇੱਕ ਵਾਤਾਵਰਨ ਪ੍ਰਣਾਲੀ",
    sd: "ٽي آلا، هڪ ماحولياتي نظام",
    ta: "மூன்று கருவிகள், ஒரே சுற்றுச்சூழல் அமைப்பு",
    te: "మూడు ఉపకరణాలు, ఒకే పర్యావరణ వ్యవస్థ",
    ur: "تین آلات، ایک ماحولیاتی نظام"
  },
  "The archive": {
    gu: "સંગ્રહ",
    kn: "ಸಂಗ್ರಹ",
    ks: "ذخیرٕ",
    ml: "ശേഖരം",
    mr: "संग्रह",
    or: "ସଂଗ୍ରହ",
    pa: "ਪੁਰਾਲੇਖ",
    sd: "ذخيرو",
    ta: "களஞ்சியம்",
    te: "భాండాగారం",
    ur: "ذخیرہ"
  },
  "Every one of these was learnt from somebody": {
    gu: "આમાંનું દરેક કોઈની પાસેથી શીખવામાં આવ્યું હતું",
    kn: "ಇವುಗಳಲ್ಲಿ ಪ್ರತಿಯೊಂದನ್ನೂ ಯಾರಿಂದಲೋ ಕಲಿಯಲಾಗಿದೆ",
    ks: "یِمن منٛزٕ آو ہر اکھ کٲنٛسہِ نِشہِ ہیچھنہٕ",
    ml: "ഇവയിൽ ഓരോന്നും ആരിൽനിന്നെങ്കിലും പഠിച്ചതാണ്",
    mr: "यांपैकी प्रत्येक गोष्ट कोणाकडून तरी शिकली गेली होती",
    or: "ଏଗୁଡ଼ିକର ପ୍ରତ୍ୟେକଟି କାହାଠାରୁ ନା କାହାଠାରୁ ଶିଖାଯାଇଥିଲା",
    pa: "ਇਨ੍ਹਾਂ ਵਿੱਚੋਂ ਹਰ ਇੱਕ ਕਿਸੇ ਤੋਂ ਸਿੱਖਿਆ ਗਿਆ ਸੀ",
    sd: "انهن مان هر هڪ ڪنهن کان سکيو ويو هو",
    ta: "இவை ஒவ்வொன்றும் யாரோ ஒருவரிடமிருந்து கற்றுக்கொள்ளப்பட்டவை",
    te: "వీటిలో ప్రతి ఒక్కటీ ఎవరో ఒకరి నుండి నేర్చుకున్నదే",
    ur: "ان میں سے ہر ایک کسی سے سیکھی گئی تھی"
  },
  "Not from a manual. From a person, in a room, over years — which is the whole of why it can be lost.": {
    gu: "કોઈ માર્ગદર્શિકામાંથી નહીં. કોઈ વ્યક્તિ પાસેથી, કોઈ ઓરડામાં, વર્ષો સુધી — અને તે ખોવાઈ શકે છે તેનું આખું કારણ આ જ છે.",
    kn: "ಕೈಪಿಡಿಯಿಂದ ಅಲ್ಲ. ಒಬ್ಬ ವ್ಯಕ್ತಿಯಿಂದ, ಒಂದು ಕೋಣೆಯಲ್ಲಿ, ವರ್ಷಗಳ ಕಾಲ — ಅದು ಕಳೆದುಹೋಗಬಹುದಾದುದಕ್ಕೆ ಇದೇ ಸಂಪೂರ್ಣ ಕಾರಣ.",
    ks: "کُنہِ کتابچہٕ منٛزٕ نہٕ۔ کُنہِ شخصہٕ نِشہِ، کُنہِ کُٹھس منٛز، ؤرین تام — تہٕ یِہٕے چھُ پوٗرٕ وجہ زِ یہِ رٲوِتھ ہیٚکہِ۔",
    ml: "ഒരു നിർദേശപുസ്തകത്തിൽനിന്നല്ല. ഒരു വ്യക്തിയിൽനിന്ന്, ഒരു മുറിയിൽ, വർഷങ്ങളോളം — അതു നഷ്ടപ്പെടാനിടയുള്ളതിന്റെ മുഴുവൻ കാരണവും അതാണ്.",
    mr: "एखाद्या मार्गदर्शिकेतून नव्हे. एखाद्या व्यक्तीकडून, एखाद्या खोलीत, वर्षानुवर्षे — आणि ती हरवू शकते याचे संपूर्ण कारण हेच आहे.",
    or: "କୌଣସି ନିର୍ଦ୍ଦେଶିକାରୁ ନୁହେଁ। ଜଣେ ବ୍ୟକ୍ତିଙ୍କଠାରୁ, ଗୋଟିଏ କୋଠରିରେ, ବର୍ଷ ବର୍ଷ ଧରି — ଆଉ ଏହା ହଜିଯାଇପାରିବାର ସମ୍ପୂର୍ଣ୍ଣ କାରଣ ଏହା ହିଁ।",
    pa: "ਕਿਸੇ ਹਦਾਇਤ-ਪੁਸਤਕ ਤੋਂ ਨਹੀਂ। ਕਿਸੇ ਵਿਅਕਤੀ ਤੋਂ, ਕਿਸੇ ਕਮਰੇ ਵਿੱਚ, ਸਾਲਾਂ ਦੌਰਾਨ — ਅਤੇ ਇਹੀ ਸਾਰਾ ਕਾਰਨ ਹੈ ਕਿ ਇਹ ਗੁਆਚ ਸਕਦਾ ਹੈ।",
    sd: "ڪنهن هدايت نامي مان نه. ڪنهن ماڻهوءَ کان، ڪنهن ڪمري ۾، سالن تائين — ۽ اهو ئي سڄو سبب آهي جو اهو وڃائجي سگھي ٿو.",
    ta: "ஒரு கையேட்டிலிருந்து அல்ல. ஒரு நபரிடமிருந்து, ஓர் அறையில், பல ஆண்டுகளாக — அது இழக்கப்படக்கூடியதற்கான முழுக் காரணமும் இதுவே.",
    te: "ఒక సూచనల పుస్తకం నుండి కాదు. ఒక వ్యక్తి నుండి, ఒక గదిలో, సంవత్సరాల పాటు — ఇది కనుమరుగు కాగలగడానికి కారణం పూర్తిగా అదే.",
    ur: "کسی رہنما کتابچے سے نہیں۔ ایک شخص سے، ایک کمرے میں، برسوں کے دوران — اور اس کے کھو جانے کے امکان کی پوری وجہ یہی ہے۔"
  },
  "Across the country": {
    gu: "દેશભરમાં",
    kn: "ದೇಶದಾದ್ಯಂತ",
    ks: "پوٗرِس مُلکس منٛز",
    ml: "രാജ്യമെമ്പാടും",
    mr: "देशभरात",
    or: "ସାରା ଦେଶରେ",
    pa: "ਦੇਸ਼ ਭਰ ਵਿੱਚ",
    sd: "سڄي ملڪ ۾",
    ta: "நாடு முழுவதும்",
    te: "దేశవ్యాప్తంగా",
    ur: "پورے ملک میں"
  },
  "Where the work is": {
    gu: "કામ ક્યાં થાય છે",
    kn: "ಕೆಲಸ ಎಲ್ಲಿ ನಡೆಯುತ್ತಿದೆ",
    ks: "کٲم کتہِ چھےٚ سپدان",
    ml: "പ്രവർത്തനം എവിടെയെല്ലാം",
    mr: "काम कुठे होते",
    or: "କାମ କେଉଁଠାରେ ଅଛି",
    pa: "ਕੰਮ ਕਿੱਥੇ ਹੋ ਰਿਹਾ ਹੈ",
    sd: "ڪم ڪٿي آهي",
    ta: "பணி நடைபெறும் இடங்கள்",
    te: "పని ఎక్కడ జరుగుతోంది",
    ur: "کام کہاں ہو رہا ہے"
  },
  "Every region holding published records, drawn on the official outline of India. Choose a place to open the archive there.": {
    gu: "પ્રકાશિત અભિલેખો ધરાવતો દરેક પ્રદેશ, ભારતની સત્તાવાર રૂપરેખા પર દર્શાવેલો. ત્યાંનો સંગ્રહ ખોલવા માટે કોઈ સ્થળ પસંદ કરો.",
    kn: "ಭಾರತದ ಅಧಿಕೃತ ಹೊರರೇಖೆಯ ಮೇಲೆ ಚಿತ್ರಿಸಲಾದ, ಪ್ರಕಟಿತ ದಾಖಲೆಗಳಿರುವ ಪ್ರತಿಯೊಂದು ಪ್ರದೇಶ. ಅಲ್ಲಿನ ಸಂಗ್ರಹವನ್ನು ತೆರೆಯಲು ಒಂದು ಸ್ಥಳವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.",
    ks: "شایع شُدہ ریکارڈن وول ہر علاقہٕ، ہندوستانٕکِس سرکٲری نقشس پؠٹھ بناونہٕ آمُت۔ تتہِ ہُنٛد ذخیرٕ کھولنہٕ خٲطرٕ ژارِو کانٛہہ جاے۔",
    ml: "പ്രസിദ്ധീകരിച്ച രേഖകളുള്ള ഓരോ പ്രദേശവും, ഇന്ത്യയുടെ ഔദ്യോഗിക രൂപരേഖയിൽ വരച്ചിരിക്കുന്നു. അവിടത്തെ ശേഖരം തുറക്കാൻ ഒരു സ്ഥലം തിരഞ്ഞെടുക്കുക.",
    mr: "प्रकाशित नोंदी असलेला प्रत्येक प्रदेश, भारताच्या अधिकृत बाह्यरेषेवर रेखाटलेला. तेथील संग्रह उघडण्यासाठी एखादे ठिकाण निवडा.",
    or: "ପ୍ରକାଶିତ ଅଭିଲେଖ ଥିବା ପ୍ରତ୍ୟେକ ଅଞ୍ଚଳ, ଭାରତର ସରକାରୀ ସୀମାରେଖା ଉପରେ ଅଙ୍କିତ। ସେଠାକାର ସଂଗ୍ରହ ଖୋଲିବା ପାଇଁ ଗୋଟିଏ ସ୍ଥାନ ବାଛନ୍ତୁ।",
    pa: "ਪ੍ਰਕਾਸ਼ਿਤ ਰਿਕਾਰਡਾਂ ਵਾਲਾ ਹਰ ਖੇਤਰ, ਭਾਰਤ ਦੀ ਅਧਿਕਾਰਤ ਰੂਪ-ਰੇਖਾ ’ਤੇ ਉਲੀਕਿਆ ਗਿਆ। ਉੱਥੋਂ ਦਾ ਪੁਰਾਲੇਖ ਖੋਲ੍ਹਣ ਲਈ ਕੋਈ ਥਾਂ ਚੁਣੋ।",
    sd: "شايع ٿيل رڪارڊن وارو هر علائقو، ڀارت جي سرڪاري خاڪي تي چٽيل. اتي جو ذخيرو کولڻ لاءِ ڪا جاءِ چونڊيو.",
    ta: "வெளியிடப்பட்ட பதிவுகளைக் கொண்ட ஒவ்வொரு வட்டாரமும், இந்தியாவின் அதிகாரப்பூர்வ வெளிக்கோட்டின் மீது வரையப்பட்டுள்ளது. அங்குள்ள களஞ்சியத்தைத் திறக்க ஓர் இடத்தைத் தேர்ந்தெடுங்கள்.",
    te: "ప్రచురించిన రికార్డులు ఉన్న ప్రతి ప్రాంతం, భారతదేశ అధికారిక రూపురేఖపై గుర్తించినది. అక్కడి భాండాగారాన్ని తెరవడానికి ఒక ప్రదేశాన్ని ఎంచుకోండి.",
    ur: "شائع شدہ ریکارڈ رکھنے والا ہر علاقہ، ہندوستان کے سرکاری خاکے پر دکھایا گیا۔ وہاں کا ذخیرہ کھولنے کے لیے کوئی مقام منتخب کریں۔"
  },
  "Who it is for": {
    gu: "આ કોના માટે છે",
    kn: "ಇದು ಯಾರಿಗಾಗಿ",
    ks: "یہِ کَمِس خٲطرٕ چھُ",
    ml: "ഇത് ആർക്കുവേണ്ടി",
    mr: "हे कोणासाठी आहे",
    or: "ଏହା କାହା ପାଇଁ",
    pa: "ਇਹ ਕਿਸ ਲਈ ਹੈ",
    sd: "هي ڪنهن لاءِ آهي",
    ta: "இது யாருக்காக",
    te: "ఇది ఎవరి కోసం",
    ur: "یہ کس کے لیے ہے"
  },
  "An ecosystem built for many perspectives": {
    gu: "અનેક દૃષ્ટિકોણ માટે રચાયેલું નિવસનતંત્ર",
    kn: "ಹಲವು ದೃಷ್ಟಿಕೋನಗಳಿಗಾಗಿ ರೂಪಿಸಲಾದ ಒಂದು ಪರಿಸರ ವ್ಯವಸ್ಥೆ",
    ks: "واریاہن نُقطہٕ نظرن خٲطرٕ بناونہٕ آمُت اکھ ماحولیاتی نظام",
    ml: "പല കാഴ്ചപ്പാടുകൾക്കായി കെട്ടിപ്പടുത്ത ഒരു ആവാസവ്യവസ്ഥ",
    mr: "अनेक दृष्टिकोनांसाठी उभारलेली परिसंस्था",
    or: "ଅନେକ ଦୃଷ୍ଟିକୋଣ ପାଇଁ ଗଢ଼ାଯାଇଥିବା ଏକ ପରିସଂସ୍ଥା",
    pa: "ਕਈ ਦ੍ਰਿਸ਼ਟੀਕੋਣਾਂ ਲਈ ਬਣਾਈ ਗਈ ਇੱਕ ਵਾਤਾਵਰਨ ਪ੍ਰਣਾਲੀ",
    sd: "ڪيترن ئي نقطه نظر لاءِ ٺهيل هڪ ماحولياتي نظام",
    ta: "பல பார்வைகளுக்காக உருவாக்கப்பட்ட ஒரு சுற்றுச்சூழல் அமைப்பு",
    te: "అనేక దృక్కోణాల కోసం నిర్మించిన పర్యావరణ వ్యవస్థ",
    ur: "بہت سے نقطہ ہائے نظر کے لیے بنایا گیا ایک ماحولیاتی نظام"
  },
  "For artisans": {
    gu: "કારીગરો માટે",
    kn: "ಕುಶಲಕರ್ಮಿಗಳಿಗಾಗಿ",
    ks: "دستکارن خٲطرٕ",
    ml: "കരകൗശല കലാകാരന്മാർക്ക്",
    mr: "कारागिरांसाठी",
    or: "କାରିଗରଙ୍କ ପାଇଁ",
    pa: "ਕਾਰੀਗਰਾਂ ਲਈ",
    sd: "ڪاريگرن لاءِ",
    ta: "கைவினைஞர்களுக்கு",
    te: "హస్తకళాకారుల కోసం",
    ur: "کاریگروں کے لیے"
  },
  "Making knowledge more visible, connected and discoverable.": {
    gu: "જ્ઞાનને વધુ દૃશ્યમાન, જોડાયેલું અને શોધી શકાય તેવું બનાવવું.",
    kn: "ಜ್ಞಾನವನ್ನು ಇನ್ನಷ್ಟು ಗೋಚರವಾಗಿಸುವುದು, ಬೆಸೆಯುವುದು ಮತ್ತು ಸುಲಭವಾಗಿ ಕಂಡುಕೊಳ್ಳುವಂತೆ ಮಾಡುವುದು.",
    ks: "علمس زیٛادٕ نمایاں، مربوط تہٕ دریافت کرنہٕ لایق بناوُن۔",
    ml: "അറിവിനെ കൂടുതൽ ദൃശ്യവും ബന്ധിതവും കണ്ടെത്താവുന്നതുമാക്കുന്നു.",
    mr: "ज्ञान अधिक दृश्यमान, जोडलेले आणि शोधता येण्याजोगे करणे.",
    or: "ଜ୍ଞାନକୁ ଅଧିକ ଦୃଶ୍ୟମାନ, ସଂଯୁକ୍ତ ଏବଂ ଖୋଜିବା ଯୋଗ୍ୟ କରିବା।",
    pa: "ਗਿਆਨ ਨੂੰ ਹੋਰ ਦਿਸਣਯੋਗ, ਜੁੜਿਆ ਹੋਇਆ ਅਤੇ ਖੋਜਣਯੋਗ ਬਣਾਉਣਾ।",
    sd: "علم کي وڌيڪ نمايان، ڳنڍيل ۽ ڳولڻ لائق بڻائڻ.",
    ta: "அறிவை மேலும் புலப்படக்கூடியதாகவும், இணைக்கப்பட்டதாகவும், கண்டறியக்கூடியதாகவும் ஆக்குதல்.",
    te: "జ్ఞానాన్ని మరింత కనిపించేలా, అనుసంధానితంగా, కనుగొనగలిగేలా చేయడం.",
    ur: "علم کو زیادہ نمایاں، مربوط اور قابلِ دریافت بنانا۔"
  },
  "For communities": {
    gu: "સમુદાયો માટે",
    kn: "ಸಮುದಾಯಗಳಿಗಾಗಿ",
    ks: "برادرین خٲطرٕ",
    ml: "സമൂഹങ്ങൾക്ക്",
    mr: "समुदायांसाठी",
    or: "ସମୁଦାୟ ପାଇଁ",
    pa: "ਭਾਈਚਾਰਿਆਂ ਲਈ",
    sd: "برادرين لاءِ",
    ta: "சமூகங்களுக்கு",
    te: "సమాజాల కోసం",
    ur: "برادریوں کے لیے"
  },
  "Supporting the continuity of living cultural knowledge.": {
    gu: "જીવંત સાંસ્કૃતિક જ્ઞાનની નિરંતરતાને ટેકો આપવો.",
    kn: "ಜೀವಂತ ಸಾಂಸ್ಕೃತಿಕ ಜ್ಞಾನದ ನಿರಂತರತೆಗೆ ಬೆಂಬಲ ನೀಡುವುದು.",
    ks: "زِندٕ ثقافتی علمٕکِس تسلسلس مدد کرُن۔",
    ml: "സജീവമായ സാംസ്കാരിക അറിവിന്റെ തുടർച്ചയെ പിന്തുണയ്ക്കുന്നു.",
    mr: "जिवंत सांस्कृतिक ज्ञानाच्या सातत्याला आधार देणे.",
    or: "ଜୀବନ୍ତ ସାଂସ୍କୃତିକ ଜ୍ଞାନର ନିରନ୍ତରତାକୁ ସହାୟତା କରିବା।",
    pa: "ਜਿਊਂਦੇ ਸੱਭਿਆਚਾਰਕ ਗਿਆਨ ਦੀ ਨਿਰੰਤਰਤਾ ਵਿੱਚ ਸਹਾਇਤਾ।",
    sd: "جيئري ثقافتي علم جي تسلسل ۾ مدد.",
    ta: "உயிர்ப்புள்ள பண்பாட்டு அறிவின் தொடர்ச்சிக்குத் துணைநிற்றல்.",
    te: "సజీవ సాంస్కృతిక జ్ఞానం కొనసాగేందుకు తోడ్పడటం.",
    ur: "زندہ ثقافتی علم کے تسلسل میں مدد۔"
  },
  "For researchers": {
    gu: "સંશોધકો માટે",
    kn: "ಸಂಶೋಧಕರಿಗಾಗಿ",
    ks: "محققن خٲطرٕ",
    ml: "ഗവേഷകർക്ക്",
    mr: "संशोधकांसाठी",
    or: "ଗବେଷକଙ୍କ ପାଇଁ",
    pa: "ਖੋਜਕਾਰਾਂ ਲਈ",
    sd: "محققن لاءِ",
    ta: "ஆராய்ச்சியாளர்களுக்கு",
    te: "పరిశోధకుల కోసం",
    ur: "محققین کے لیے"
  },
  "Opening new avenues for interdisciplinary research.": {
    gu: "આંતરવિદ્યાશાખાકીય સંશોધનના નવા માર્ગો ખોલવા.",
    kn: "ಅಂತರಶಿಸ್ತೀಯ ಸಂಶೋಧನೆಗೆ ಹೊಸ ದಾರಿಗಳನ್ನು ತೆರೆಯುವುದು.",
    ks: "مختلف شعبن ہٕنٛز مشترکہ تحقیق خٲطرٕ نوِ وَتھ کھولُن۔",
    ml: "അന്തർവൈജ്ഞാനിക ഗവേഷണത്തിന് പുതിയ വഴികൾ തുറക്കുന്നു.",
    mr: "आंतरविद्याशाखीय संशोधनासाठी नवे मार्ग खुले करणे.",
    or: "ଆନ୍ତଃବିଷୟକ ଗବେଷଣା ପାଇଁ ନୂଆ ବାଟ ଖୋଲିବା।",
    pa: "ਅੰਤਰ-ਅਨੁਸ਼ਾਸਨੀ ਖੋਜ ਲਈ ਨਵੇਂ ਰਾਹ ਖੋਲ੍ਹਣਾ।",
    sd: "مختلف علمي شعبن جي گڏيل تحقيق لاءِ نوان رستا کولڻ.",
    ta: "பல்துறை ஆராய்ச்சிக்குப் புதிய வழிகளைத் திறத்தல்.",
    te: "బహుళ విజ్ఞాన శాఖల పరిశోధనకు కొత్త మార్గాలను తెరవడం.",
    ur: "بین علومی تحقیق کے لیے نئی راہیں کھولنا۔"
  },
  "For designers": {
    gu: "ડિઝાઇનરો માટે",
    kn: "ವಿನ್ಯಾಸಕಾರರಿಗಾಗಿ",
    ks: "ڈیزائنرن خٲطرٕ",
    ml: "ഡിസൈനർമാർക്ക്",
    mr: "डिझाइनरांसाठी",
    or: "ଡିଜାଇନରଙ୍କ ପାଇଁ",
    pa: "ਡਿਜ਼ਾਈਨਰਾਂ ਲਈ",
    sd: "ڊيزائنرن لاءِ",
    ta: "வடிவமைப்பாளர்களுக்கு",
    te: "డిజైనర్ల కోసం",
    ur: "ڈیزائنروں کے لیے"
  },
  "Connecting contemporary creation with traditional knowledge.": {
    gu: "સમકાલીન સર્જનને પરંપરાગત જ્ઞાન સાથે જોડવું.",
    kn: "ಸಮಕಾಲೀನ ಸೃಷ್ಟಿಯನ್ನು ಸಾಂಪ್ರದಾಯಿಕ ಜ್ಞಾನದೊಂದಿಗೆ ಬೆಸೆಯುವುದು.",
    ks: "ہمعصر تخلیق روایتی علمس سٟتؠ جوڑُن۔",
    ml: "സമകാലിക സൃഷ്ടിയെ പരമ്പരാഗത അറിവുമായി ബന്ധിപ്പിക്കുന്നു.",
    mr: "समकालीन निर्मितीला पारंपरिक ज्ञानाशी जोडणे.",
    or: "ସମସାମୟିକ ସୃଜନକୁ ପାରମ୍ପରିକ ଜ୍ଞାନ ସହିତ ଯୋଡ଼ିବା।",
    pa: "ਸਮਕਾਲੀ ਸਿਰਜਣਾ ਨੂੰ ਰਵਾਇਤੀ ਗਿਆਨ ਨਾਲ ਜੋੜਨਾ।",
    sd: "اڄوڪي تخليق کي روايتي علم سان ڳنڍڻ.",
    ta: "சமகாலப் படைப்பைப் பாரம்பரிய அறிவுடன் இணைத்தல்.",
    te: "సమకాలీన సృజనను సాంప్రదాయ జ్ఞానంతో అనుసంధానించడం.",
    ur: "عصری تخلیق کو روایتی علم سے جوڑنا۔"
  },
  "For students": {
    gu: "વિદ્યાર્થીઓ માટે",
    kn: "ವಿದ್ಯಾರ್ಥಿಗಳಿಗಾಗಿ",
    ks: "طالب علمن خٲطرٕ",
    ml: "വിദ്യാർഥികൾക്ക്",
    mr: "विद्यार्थ्यांसाठी",
    or: "ଛାତ୍ରଛାତ୍ରୀଙ୍କ ପାଇଁ",
    pa: "ਵਿਦਿਆਰਥੀਆਂ ਲਈ",
    sd: "شاگردن لاءِ",
    ta: "மாணவர்களுக்கு",
    te: "విద్యార్థుల కోసం",
    ur: "طلبہ کے لیے"
  },
  "Creating new opportunities for learning and experimentation.": {
    gu: "શીખવા અને પ્રયોગ કરવા માટે નવી તકો ઊભી કરવી.",
    kn: "ಕಲಿಕೆ ಮತ್ತು ಪ್ರಯೋಗಕ್ಕೆ ಹೊಸ ಅವಕಾಶಗಳನ್ನು ಸೃಷ್ಟಿಸುವುದು.",
    ks: "ہیچھنہٕ تہٕ تجربن خٲطرٕ نٔوؠ موقعہٕ پیدا کرُن۔",
    ml: "പഠനത്തിനും പരീക്ഷണത്തിനും പുതിയ അവസരങ്ങൾ സൃഷ്ടിക്കുന്നു.",
    mr: "शिक्षण आणि प्रयोगांसाठी नव्या संधी निर्माण करणे.",
    or: "ଶିକ୍ଷା ଏବଂ ପରୀକ୍ଷଣର ନୂଆ ସୁଯୋଗ ସୃଷ୍ଟି କରିବା।",
    pa: "ਸਿੱਖਣ ਅਤੇ ਪ੍ਰਯੋਗ ਦੇ ਨਵੇਂ ਮੌਕੇ ਪੈਦਾ ਕਰਨਾ।",
    sd: "سکيا ۽ تجربي جا نوان موقعا پيدا ڪرڻ.",
    ta: "கற்றலுக்கும் பரிசோதனைக்கும் புதிய வாய்ப்புகளை உருவாக்குதல்.",
    te: "నేర్చుకోవడానికి, ప్రయోగాలు చేయడానికి కొత్త అవకాశాలను సృష్టించడం.",
    ur: "سیکھنے اور تجربے کے نئے مواقع پیدا کرنا۔"
  },
  "For institutions": {
    gu: "સંસ્થાઓ માટે",
    kn: "ಸಂಸ್ಥೆಗಳಿಗಾಗಿ",
    ks: "ادارن خٲطرٕ",
    ml: "സ്ഥാപനങ്ങൾക്ക്",
    mr: "संस्थांसाठी",
    or: "ଅନୁଷ୍ଠାନଗୁଡ଼ିକ ପାଇଁ",
    pa: "ਸੰਸਥਾਵਾਂ ਲਈ",
    sd: "ادارن لاءِ",
    ta: "நிறுவனங்களுக்கு",
    te: "సంస్థల కోసం",
    ur: "اداروں کے لیے"
  },
  "Enabling collaboration across research, culture and technology.": {
    gu: "સંશોધન, સંસ્કૃતિ અને ટેકનોલોજીમાં સહયોગ શક્ય બનાવવો.",
    kn: "ಸಂಶೋಧನೆ, ಸಂಸ್ಕೃತಿ ಮತ್ತು ತಂತ್ರಜ್ಞಾನಗಳ ನಡುವೆ ಸಹಯೋಗಕ್ಕೆ ಅವಕಾಶ ಕಲ್ಪಿಸುವುದು.",
    ks: "تحقیق، ثقافت تہٕ ٹیکنالوجی منٛز اشتراک ممکن بناوُن۔",
    ml: "ഗവേഷണം, സംസ്കാരം, സാങ്കേതികവിദ്യ എന്നിവയിലുടനീളം സഹകരണത്തിന് വഴിയൊരുക്കുന്നു.",
    mr: "संशोधन, संस्कृती आणि तंत्रज्ञान यांच्यातील सहकार्य शक्य करणे.",
    or: "ଗବେଷଣା, ସଂସ୍କୃତି ଏବଂ ପ୍ରଯୁକ୍ତି ମଧ୍ୟରେ ସହଯୋଗ ସମ୍ଭବ କରିବା।",
    pa: "ਖੋਜ, ਸੱਭਿਆਚਾਰ ਅਤੇ ਟੈਕਨੋਲੋਜੀ ਵਿਚਕਾਰ ਸਹਿਯੋਗ ਨੂੰ ਸੰਭਵ ਬਣਾਉਣਾ।",
    sd: "تحقيق، ثقافت ۽ ٽيڪنالاجيءَ ۾ گڏيل ڪم کي ممڪن بڻائڻ.",
    ta: "ஆராய்ச்சி, பண்பாடு, தொழில்நுட்பம் ஆகியவற்றுக்கு இடையே கூட்டுழைப்பைச் சாத்தியமாக்குதல்.",
    te: "పరిశోధన, సంస్కృతి, సాంకేతికత రంగాల మధ్య సహకారాన్ని సాధ్యం చేయడం.",
    ur: "تحقیق، ثقافت اور ٹیکنالوجی کے درمیان اشتراک کو ممکن بنانا۔"
  },
  "In the archive": {
    gu: "સંગ્રહમાં",
    kn: "ಸಂಗ್ರಹದಲ್ಲಿ",
    ks: "ذخیرس منٛز",
    ml: "ശേഖരത്തിൽ",
    mr: "संग्रहात",
    or: "ସଂଗ୍ରହରେ",
    pa: "ਪੁਰਾਲੇਖ ਵਿੱਚ",
    sd: "ذخيري ۾",
    ta: "களஞ்சியத்தில்",
    te: "భాండాగారంలో",
    ur: "ذخیرے میں"
  },
  "Traditions currently documented": {
    gu: "હાલ દસ્તાવેજીકરણ થયેલી પરંપરાઓ",
    kn: "ಪ್ರಸ್ತುತ ದಾಖಲಿಸಲಾಗಿರುವ ಸಂಪ್ರದಾಯಗಳು",
    ks: "وُنی دستاویز بند کرنہٕ آمٕژ روایات",
    ml: "ഇപ്പോൾ രേഖപ്പെടുത്തിയിട്ടുള്ള പാരമ്പര്യങ്ങൾ",
    mr: "सध्या दस्तऐवजीकरण झालेल्या परंपरा",
    or: "ବର୍ତ୍ତମାନ ଲିପିବଦ୍ଧ ପରମ୍ପରା",
    pa: "ਇਸ ਵੇਲੇ ਦਰਜ ਪਰੰਪਰਾਵਾਂ",
    sd: "هن وقت دستاويزي ڪيل روايتون",
    ta: "தற்போது ஆவணப்படுத்தப்பட்டுள்ள மரபுகள்",
    te: "ప్రస్తుతం డాక్యుమెంట్ చేసిన సంప్రదాయాలు",
    ur: "اس وقت دستاویزی شکل دی گئی روایات"
  },
  "A few of the practices held in the collection. Each has its own record: materials, technique, region, lineage and the people who work in it.": {
    gu: "સંકલનમાં સમાવિષ્ટ કેટલીક પ્રથાઓ. દરેકનો પોતાનો અભિલેખ છે: સામગ્રી, તકનીક, પ્રદેશ, પરંપરા અને તેમાં કામ કરતા લોકો.",
    kn: "ಸಂಕಲನದಲ್ಲಿರುವ ಕೆಲವು ಆಚರಣೆಗಳು. ಪ್ರತಿಯೊಂದಕ್ಕೂ ತನ್ನದೇ ದಾಖಲೆ ಇದೆ: ಸಾಮಗ್ರಿಗಳು, ತಂತ್ರ, ಪ್ರದೇಶ, ಸಂಪ್ರದಾಯ ಮತ್ತು ಅದರಲ್ಲಿ ಕೆಲಸ ಮಾಡುವ ಜನರು.",
    ks: "ذخیرس منٛز شٲمل کینٛہہ طریقہٕ۔ ہر أکِس چھُ پنُن ریکارڈ: مواد، تکنیک، علاقہٕ، روایت تہٕ تِم افراد یِم امہِ منٛز کٲم چھِ کران۔",
    ml: "സമാഹാരത്തിലുള്ള ചില സമ്പ്രദായങ്ങൾ. ഓരോന്നിനും അതിന്റേതായ രേഖയുണ്ട്: സാമഗ്രികൾ, സങ്കേതം, പ്രദേശം, പാരമ്പര്യം, അതിൽ പ്രവർത്തിക്കുന്ന ആളുകൾ.",
    mr: "संग्रहातील काही प्रथा. प्रत्येकीची स्वतःची नोंद आहे: साहित्य, तंत्र, प्रदेश, परंपरा आणि तिच्यात काम करणाऱ्या व्यक्ती.",
    or: "ସଂଗ୍ରହରେ ଥିବା କିଛି ପ୍ରଥା। ପ୍ରତ୍ୟେକର ନିଜସ୍ୱ ଅଭିଲେଖ ଅଛି: ସାମଗ୍ରୀ, କୌଶଳ, ଅଞ୍ଚଳ, ପରମ୍ପରା ଏବଂ ଏଥିରେ କାମ କରୁଥିବା ଲୋକ।",
    pa: "ਸੰਗ੍ਰਹਿ ਵਿੱਚ ਸ਼ਾਮਲ ਕੁਝ ਰੀਤਾਂ। ਹਰ ਇੱਕ ਦਾ ਆਪਣਾ ਰਿਕਾਰਡ ਹੈ: ਸਮੱਗਰੀ, ਤਕਨੀਕ, ਖੇਤਰ, ਪਰੰਪਰਾ ਅਤੇ ਉਸ ਵਿੱਚ ਕੰਮ ਕਰਨ ਵਾਲੇ ਲੋਕ।",
    sd: "مجموعي ۾ شامل ڪجھ رواج. هر هڪ جو پنهنجو رڪارڊ آهي: مواد، ٽيڪنڪ، علائقو، روايت ۽ ان ۾ ڪم ڪندڙ ماڻهو.",
    ta: "சேகரிப்பில் உள்ள நடைமுறைகளில் சில. ஒவ்வொன்றுக்கும் அதற்கெனச் சொந்தப் பதிவு உண்டு: மூலப்பொருட்கள், நுட்பம், வட்டாரம், மரபு, அதில் பணியாற்றும் மக்கள்.",
    te: "సేకరణలో ఉన్న కొన్ని ఆచరణలు. ప్రతి దానికీ సొంత రికార్డు ఉంది: పదార్థాలు, పద్ధతి, ప్రాంతం, సంప్రదాయం, అందులో పని చేసే వ్యక్తులు.",
    ur: "ذخیرے میں شامل کچھ رواج۔ ہر ایک کا اپنا ریکارڈ ہے: مواد، تکنیک، علاقہ، روایت اور اس میں کام کرنے والے افراد۔"
  },
  "Textile-based crafts": {
    gu: "વસ્ત્ર આધારિત હસ્તકલાઓ",
    kn: "ಜವಳಿ ಆಧಾರಿತ ಕರಕುಶಲ ಕಲೆಗಳು",
    ks: "ٹیکسٹائل دستکٲری",
    ml: "തുണി അധിഷ്ഠിത കരകൗശലങ്ങൾ",
    mr: "वस्त्राधारित हस्तकला",
    or: "ବସ୍ତ୍ର-ଆଧାରିତ କାରୁଶିଳ୍ପ",
    pa: "ਕੱਪੜਾ-ਆਧਾਰਿਤ ਦਸਤਕਾਰੀਆਂ",
    sd: "ڪپڙي تي ٻڌل دستڪاريون",
    ta: "ஜவுளி சார்ந்த கைவினைகள்",
    te: "వస్త్ర ఆధారిత హస్తకళలు",
    ur: "ٹیکسٹائل پر مبنی دستکاریاں"
  },
  "Metal crafts": {
    gu: "ધાતુ હસ્તકલાઓ",
    kn: "ಲೋಹದ ಕರಕುಶಲ ಕಲೆಗಳು",
    ks: "دھات دستکٲری",
    ml: "ലോഹം കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    mr: "धातू हस्तकला",
    or: "ଧାତୁ କାରୁଶିଳ୍ପ",
    pa: "ਧਾਤ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    sd: "ڌاتوءَ جون دستڪاريون",
    ta: "உலோகக் கைவினைகள்",
    te: "లోహ హస్తకళలు",
    ur: "دھات کی دستکاریاں"
  },
  "Stone crafts": {
    gu: "પથ્થર હસ્તકલાઓ",
    kn: "ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಗಳು",
    ks: "پتھر دستکٲری",
    ml: "കല്ലു കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    mr: "दगडी हस्तकला",
    or: "ପଥର କାରୁଶିଳ୍ପ",
    pa: "ਪੱਥਰ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    sd: "پٿر جون دستڪاريون",
    ta: "கல் கைவினைகள்",
    te: "రాతి హస్తకళలు",
    ur: "پتھر کی دستکاریاں"
  },
  "Wood crafts": {
    gu: "કાષ્ઠ હસ્તકલાઓ",
    kn: "ಮರದ ಕರಕುಶಲ ಕಲೆಗಳು",
    ks: "لکڑی دستکٲری",
    ml: "തടി കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    mr: "लाकडी हस्तकला",
    or: "କାଠ କାରୁଶିଳ୍ପ",
    pa: "ਲੱਕੜ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    sd: "ڪاٺ جون دستڪاريون",
    ta: "மரக் கைவினைகள்",
    te: "చెక్క హస్తకళలు",
    ur: "لکڑی کی دستکاریاں"
  },
  "Leather crafts": {
    gu: "ચર્મ હસ્તકલાઓ",
    kn: "ಚರ್ಮದ ಕರಕುಶಲ ಕಲೆಗಳು",
    ks: "چمڑٕ دستکٲری",
    ml: "തുകൽ കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    mr: "चर्म हस्तकला",
    or: "ଚମଡ଼ା କାରୁଶିଳ୍ପ",
    pa: "ਚਮੜੇ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    sd: "چمڙي جون دستڪاريون",
    ta: "தோல் கைவினைகள்",
    te: "తోలు హస్తకళలు",
    ur: "چمڑے کی دستکاریاں"
  },
  "Natural fibre and grass crafts": {
    gu: "કુદરતી રેસા અને ઘાસની હસ્તકલાઓ",
    kn: "ನೈಸರ್ಗಿಕ ನಾರು ಮತ್ತು ಹುಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಗಳು",
    ks: "قدرتی ریشہٕ تہٕ گاسہٕ دستکٲری",
    ml: "പ്രകൃതിദത്ത നാരും പുല്ലും കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    mr: "नैसर्गिक तंतू आणि गवताच्या हस्तकला",
    or: "ପ୍ରାକୃତିକ ତନ୍ତୁ ଏବଂ ଘାସ କାରୁଶିଳ୍ପ",
    pa: "ਕੁਦਰਤੀ ਰੇਸ਼ੇ ਅਤੇ ਘਾਹ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    sd: "قدرتي ريشي ۽ گاهه جون دستڪاريون",
    ta: "இயற்கை நார் மற்றும் புல் கைவினைகள்",
    te: "సహజ నార మరియు గడ్డి హస్తకళలు",
    ur: "قدرتی ریشے اور گھاس کی دستکاریاں"
  },
  "Mud-based crafts": {
    gu: "માટી આધારિત હસ્તકલાઓ",
    kn: "ಮಣ್ಣು ಆಧಾರಿತ ಕರಕುಶಲ ಕಲೆಗಳು",
    ks: "مٹی پؠٹھ مبنی دستکٲری",
    ml: "മണ്ണ് അധിഷ്ഠിത കരകൗശലങ്ങൾ",
    mr: "मातीआधारित हस्तकला",
    or: "ମାଟି-ଆଧାରିତ କାରୁଶିଳ୍ପ",
    pa: "ਮਿੱਟੀ-ਆਧਾਰਿਤ ਦਸਤਕਾਰੀਆਂ",
    sd: "مٽيءَ تي ٻڌل دستڪاريون",
    ta: "மண் சார்ந்த கைவினைகள்",
    te: "మట్టి ఆధారిత హస్తకళలు",
    ur: "مٹی پر مبنی دستکاریاں"
  },
  "Paper crafts": {
    gu: "કાગળ હસ્તકલાઓ",
    kn: "ಕಾಗದದ ಕರಕುಶಲ ಕಲೆಗಳು",
    ks: "کاغذ دستکٲری",
    ml: "കടലാസ് കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    mr: "कागदी हस्तकला",
    or: "କାଗଜ କାରୁଶିଳ୍ପ",
    pa: "ਕਾਗ਼ਜ਼ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    sd: "ڪاغذ جون دستڪاريون",
    ta: "காகிதக் கைவினைகள்",
    te: "కాగితపు హస్తకళలు",
    ur: "کاغذ کی دستکاریاں"
  },
  "Miscellaneous crafts": {
    gu: "વિવિધ હસ્તકલાઓ",
    kn: "ವಿವಿಧ ಕರಕುಶಲ ಕಲೆಗಳು",
    ks: "متفرق دستکٲری",
    ml: "വിവിധ കരകൗശലങ്ങൾ",
    mr: "विविध हस्तकला",
    or: "ବିବିଧ କାରୁଶିଳ୍ପ",
    pa: "ਫੁਟਕਲ ਦਸਤਕਾਰੀਆਂ",
    sd: "متفرق دستڪاريون",
    ta: "இதர கைவினைகள்",
    te: "వివిధ హస్తకళలు",
    ur: "متفرق دستکاریاں"
  },
  "Category 1": {
    gu: "શ્રેણી 1",
    kn: "ವರ್ಗ 1",
    ks: "زاتھ 1",
    ml: "വിഭാഗം 1",
    mr: "प्रवर्ग 1",
    or: "ଶ୍ରେଣୀ 1",
    pa: "ਸ਼੍ਰੇਣੀ 1",
    sd: "زمرو 1",
    ta: "வகை 1",
    te: "వర్గం 1",
    ur: "زمرہ 1"
  },
  "Category 2": {
    gu: "શ્રેણી 2",
    kn: "ವರ್ಗ 2",
    ks: "زاتھ 2",
    ml: "വിഭാഗം 2",
    mr: "प्रवर्ग 2",
    or: "ଶ୍ରେଣୀ 2",
    pa: "ਸ਼੍ਰੇਣੀ 2",
    sd: "زمرو 2",
    ta: "வகை 2",
    te: "వర్గం 2",
    ur: "زمرہ 2"
  },
  "Category 3": {
    gu: "શ્રેણી 3",
    kn: "ವರ್ಗ 3",
    ks: "زاتھ 3",
    ml: "വിഭാഗം 3",
    mr: "प्रवर्ग 3",
    or: "ଶ୍ରେଣୀ 3",
    pa: "ਸ਼੍ਰੇਣੀ 3",
    sd: "زمرو 3",
    ta: "வகை 3",
    te: "వర్గం 3",
    ur: "زمرہ 3"
  },
  "Category 4": {
    gu: "શ્રેણી 4",
    kn: "ವರ್ಗ 4",
    ks: "زاتھ 4",
    ml: "വിഭാഗം 4",
    mr: "प्रवर्ग 4",
    or: "ଶ୍ରେଣୀ 4",
    pa: "ਸ਼੍ਰੇਣੀ 4",
    sd: "زمرو 4",
    ta: "வகை 4",
    te: "వర్గం 4",
    ur: "زمرہ 4"
  },
  "Category 5": {
    gu: "શ્રેણી 5",
    kn: "ವರ್ಗ 5",
    ks: "زاتھ 5",
    ml: "വിഭാഗം 5",
    mr: "प्रवर्ग 5",
    or: "ଶ୍ରେଣୀ 5",
    pa: "ਸ਼੍ਰੇਣੀ 5",
    sd: "زمرو 5",
    ta: "வகை 5",
    te: "వర్గం 5",
    ur: "زمرہ 5"
  },
  "Category 6": {
    gu: "શ્રેણી 6",
    kn: "ವರ್ಗ 6",
    ks: "زاتھ 6",
    ml: "വിഭാഗം 6",
    mr: "प्रवर्ग 6",
    or: "ଶ୍ରେଣୀ 6",
    pa: "ਸ਼੍ਰੇਣੀ 6",
    sd: "زمرو 6",
    ta: "வகை 6",
    te: "వర్గం 6",
    ur: "زمرہ 6"
  },
  "Category 7": {
    gu: "શ્રેણી 7",
    kn: "ವರ್ಗ 7",
    ks: "زاتھ 7",
    ml: "വിഭാഗം 7",
    mr: "प्रवर्ग 7",
    or: "ଶ୍ରେଣୀ 7",
    pa: "ਸ਼੍ਰੇਣੀ 7",
    sd: "زمرو 7",
    ta: "வகை 7",
    te: "వర్గం 7",
    ur: "زمرہ 7"
  },
  "Category 8": {
    gu: "શ્રેણી 8",
    kn: "ವರ್ಗ 8",
    ks: "زاتھ 8",
    ml: "വിഭാഗം 8",
    mr: "प्रवर्ग 8",
    or: "ଶ୍ରେଣୀ 8",
    pa: "ਸ਼੍ਰੇਣੀ 8",
    sd: "زمرو 8",
    ta: "வகை 8",
    te: "వర్గం 8",
    ur: "زمرہ 8"
  },
  "Category 9": {
    gu: "શ્રેણી 9",
    kn: "ವರ್ಗ 9",
    ks: "زاتھ 9",
    ml: "വിഭാഗം 9",
    mr: "प्रवर्ग 9",
    or: "ଶ୍ରେଣୀ 9",
    pa: "ਸ਼੍ਰੇਣੀ 9",
    sd: "زمرو 9",
    ta: "வகை 9",
    te: "వర్గం 9",
    ur: "زمرہ 9"
  },
  "Weaving, dyeing, printing and embroidery — the largest branch of the archive, and the one with the most hands still in it.": {
    gu: "વણાટ, રંગાઈ, છાપકામ અને ભરતકામ — સંગ્રહની સૌથી મોટી શાખા, અને જેમાં આજે પણ સૌથી વધુ હાથ કામ કરે છે તે.",
    kn: "ನೇಯ್ಗೆ, ಬಣ್ಣಗಾರಿಕೆ, ಮುದ್ರಣ ಮತ್ತು ಕಸೂತಿ — ಸಂಗ್ರಹದ ಅತಿ ದೊಡ್ಡ ಶಾಖೆ, ಮತ್ತು ಇಂದಿಗೂ ಅತಿ ಹೆಚ್ಚು ಕೈಗಳು ತೊಡಗಿರುವ ಶಾಖೆ.",
    ks: "وۄنُن، رنگُن، چھانپ تہٕ کشیدہ کٲری — ذخیرٕچ سارِوٕے کھوتہٕ بٔڑ شاخ، تہٕ سۄے شاخ یَتھ منٛز وُنی تہِ سارِوٕے کھوتہٕ زیٛادٕ اتھ لگِتھ چھِ۔",
    ml: "നെയ്ത്ത്, ചായംമുക്കൽ, മുദ്രണം, ചിത്രത്തുന്നൽ — ശേഖരത്തിലെ ഏറ്റവും വലിയ ശാഖ, ഇപ്പോഴും ഏറ്റവുമധികം കൈകൾ പ്രവർത്തിക്കുന്നതും ഇതിലാണ്.",
    mr: "विणकाम, रंगाई, छपाई आणि भरतकाम — संग्रहातील सर्वांत मोठी शाखा, आणि आजही सर्वाधिक हात जिच्यात गुंतलेले आहेत अशी शाखा.",
    or: "ବୁଣା, ରଙ୍ଗାଇ, ଛପା ଏବଂ ସୂଚୀକର୍ମ — ସଂଗ୍ରହର ସବୁଠାରୁ ବଡ଼ ଶାଖା, ଏବଂ ଯେଉଁଥିରେ ଏବେ ବି ସବୁଠାରୁ ଅଧିକ ହାତ ଲାଗିଛି।",
    pa: "ਬੁਣਾਈ, ਰੰਗਾਈ, ਛਪਾਈ ਅਤੇ ਕਢਾਈ — ਪੁਰਾਲੇਖ ਦੀ ਸਭ ਤੋਂ ਵੱਡੀ ਸ਼ਾਖਾ, ਅਤੇ ਉਹ ਜਿਸ ਵਿੱਚ ਅੱਜ ਵੀ ਸਭ ਤੋਂ ਵੱਧ ਹੱਥ ਲੱਗੇ ਹੋਏ ਹਨ।",
    sd: "اڻت، رنگائي، ڇپائي ۽ ڀرت — ذخيري جي سڀ کان وڏي شاخ، ۽ اها، جنهن ۾ اڃا به سڀ کان وڌيڪ هٿ لڳل آهن.",
    ta: "நெசவு, சாயமிடுதல், அச்சிடுதல், பூத்தையல் — களஞ்சியத்தின் மிகப் பெரிய கிளை; இன்றும் மிக அதிகமான கைகள் ஈடுபட்டுள்ள கிளையும் இதுவே.",
    te: "నేత, రంగులద్దకం, అచ్చు అద్దకం, ఎంబ్రాయిడరీ — భాండాగారంలోని అతి పెద్ద శాఖ; ఇప్పటికీ అత్యధిక చేతులు పని చేస్తున్నది కూడా ఇందులోనే.",
    ur: "بُنائی، رنگائی، چھپائی اور کڑھائی — ذخیرے کی سب سے بڑی شاخ، اور وہ جس میں اب بھی سب سے زیادہ ہاتھ مصروف ہیں۔"
  },
  "Silver, gold, bronze, brass, iron and copper, cast, beaten, engraved and inlaid.": {
    gu: "ચાંદી, સોનું, કાંસું, પિત્તળ, લોખંડ અને તાંબું, ઢાળેલાં, ટીપેલાં, કોતરેલાં અને જડતરવાળાં.",
    kn: "ಎರಕ ಹೊಯ್ದ, ಬಡಿದು ರೂಪಿಸಿದ, ಕೆತ್ತಿದ ಮತ್ತು ಜಡಿತ ಕೆಲಸ ಮಾಡಿದ ಬೆಳ್ಳಿ, ಚಿನ್ನ, ಕಂಚು, ಹಿತ್ತಾಳೆ, ಕಬ್ಬಿಣ ಮತ್ತು ತಾಮ್ರ.",
    ks: "رۄپ، سۄن، کانسی، پیتل، شٲستُر تہٕ ترٛام، ڈھالنہٕ، ٹھوکنہٕ، کندہ کرنہٕ تہٕ جڑنہٕ آمٕتؠ۔",
    ml: "വാർത്തും അടിച്ചുപരത്തിയും കൊത്തിയും പതിപ്പിച്ചും രൂപപ്പെടുത്തുന്ന വെള്ളി, സ്വർണം, വെങ്കലം, പിച്ചള, ഇരുമ്പ്, ചെമ്പ്.",
    mr: "चांदी, सोने, कांस्य, पितळ, लोखंड आणि तांबे — ओतलेले, ठोकलेले, कोरलेले आणि जडवलेले.",
    or: "ରୂପା, ସୁନା, କଂସା, ପିତ୍ତଳ, ଲୁହା ଏବଂ ତମ୍ବା, ଢଳାଯାଇଥିବା, ପିଟାଯାଇଥିବା, ଖୋଦିତ ଏବଂ ଜଡ଼ାଉ।",
    pa: "ਚਾਂਦੀ, ਸੋਨਾ, ਕਾਂਸੀ, ਪਿੱਤਲ, ਲੋਹਾ ਅਤੇ ਤਾਂਬਾ — ਢਾਲਿਆ, ਕੁੱਟਿਆ, ਉੱਕਰਿਆ ਅਤੇ ਜੜਿਆ ਹੋਇਆ।",
    sd: "چاندي، سون، ڪانسي، پيتل، لوهه ۽ ٽامو، ڍاريل، ٺوڪيل، اڪريل ۽ جڙيل.",
    ta: "வெள்ளி, தங்கம், வெண்கலம், பித்தளை, இரும்பு, செம்பு — வார்த்தும், அடித்துத் தட்டியும், பொறித்தும், பதித்தும் செய்யப்படுபவை.",
    te: "వెండి, బంగారం, కంచు, ఇత్తడి, ఇనుము, రాగి — పోత పోసినవి, సుత్తితో సాగగొట్టినవి, నగిషీ చెక్కినవి, పొదిగినవి.",
    ur: "چاندی، سونا، کانسہ، پیتل، لوہا اور تانبا، جنہیں ڈھالا، پیٹا، کندہ کیا اور جڑا جاتا ہے۔"
  },
  "Carving, inlay and lattice, worked in marble, sandstone and soapstone.": {
    gu: "કોતરણી, જડતરકામ અને જાળીકામ, જે આરસ, રેતિયા પથ્થર અને સાબુ પથ્થરમાં થાય છે.",
    kn: "ಅಮೃತಶಿಲೆ, ಮರಳು ಶಿಲೆ ಮತ್ತು ಬಳಪದ ಕಲ್ಲಿನಲ್ಲಿ ಮಾಡಿದ ಕೆತ್ತನೆ, ಜಡಿತ ಕೆಲಸ ಮತ್ತು ಜಾಲರಿ ಕೆಲಸ.",
    ks: "تراشی، جڑٲئی تہٕ جالی، یِم سنگ مرمر، ریتلہٕ پتھر تہٕ صابنی پتھرس منٛز کرنہٕ یِوان چھِ۔",
    ml: "മാർബിൾ, മണൽക്കല്ല്, സോപ്പുകല്ല് എന്നിവയിൽ ചെയ്യുന്ന കൊത്തുപണി, പതിപ്പുപണി, ജാലിപ്പണി.",
    mr: "कोरीवकाम, जडावकाम आणि जाळीकाम — संगमरवर, वालुकाश्म आणि सोपस्टोन यांत घडवलेले.",
    or: "ଖୋଦେଇ, ଜଡ଼ାଉ ଏବଂ ଜାଲି କାମ, ମାର୍ବଲ, ବାଲିପଥର ଏବଂ ଖଡ଼ିପଥରରେ।",
    pa: "ਸੰਗਮਰਮਰ, ਰੇਤਲੇ ਪੱਥਰ ਅਤੇ ਸੇਲਖੜੀ ਵਿੱਚ ਕੀਤੀ ਨੱਕਾਸ਼ੀ, ਜੜਾਈ ਅਤੇ ਜਾਲੀ ਦਾ ਕੰਮ।",
    sd: "تراشي، جڙاوت ۽ ڄاري، سنگ مرمر، ريتي جي پٿر ۽ صابڻ پٿر ۾ ڪيل.",
    ta: "பளிங்குக்கல், மணற்கல், சோப்புக்கல் ஆகியவற்றில் செய்யப்படும் செதுக்குதல், பதிப்பு வேலை, வலைப்பின்னல் வேலை.",
    te: "పాలరాయి, ఇసుకరాయి, సబ్బురాయిలో చేసిన చెక్కడపు పని, పొదుగు పని, జాలీ పని.",
    ur: "سنگ تراشی، پچی کاری اور جالی کا کام، جو سنگِ مرمر، ریتیلے پتھر اور سنگِ صابن میں کیا جاتا ہے۔"
  },
  "Carving, turning, lacquer and marquetry, from toys to temple doors.": {
    gu: "કોતરણી, ખરાદીકામ, લાખકામ અને માર્કેટ્રી, રમકડાંથી લઈને મંદિરના દરવાજા સુધી.",
    kn: "ಕೆತ್ತನೆ, ಕಡೆಯುವ ಕೆಲಸ, ಮೆರುಗೆಣ್ಣೆ ಕೆಲಸ ಮತ್ತು ತುಂಡುಜೋಡಣೆ ಚಿತ್ರಕೆಲಸ, ಆಟಿಕೆಗಳಿಂದ ಹಿಡಿದು ದೇವಾಲಯದ ಬಾಗಿಲುಗಳವರೆಗೆ.",
    ks: "نقاشی، خراد، لاکھ کٲم تہٕ مارکیٹری، کھلونن پؠٹھٕ مندرن ہٕنٛدین دروازن تام۔",
    ml: "കളിപ്പാട്ടങ്ങൾ മുതൽ ക്ഷേത്രവാതിലുകൾ വരെ: കൊത്തുപണി, കടച്ചിൽപ്പണി, അരക്കുപണി, ചിത്രപ്പതിപ്പ്.",
    mr: "कोरीवकाम, खरादकाम, लाखकाम आणि मार्केट्री — खेळण्यांपासून मंदिरांच्या दारांपर्यंत.",
    or: "ଖୋଦେଇ, କୁନ୍ଦା, ଲାଖ ଏବଂ ମାର୍କେଟ୍ରି, ଖେଳଣାଠାରୁ ମନ୍ଦିର କବାଟ ପର୍ଯ୍ୟନ୍ତ।",
    pa: "ਨੱਕਾਸ਼ੀ, ਖਰਾਦੀ ਕੰਮ, ਲਾਖ ਅਤੇ ਮਾਰਕੇਟਰੀ, ਖਿਡੌਣਿਆਂ ਤੋਂ ਲੈ ਕੇ ਮੰਦਰਾਂ ਦੇ ਦਰਵਾਜ਼ਿਆਂ ਤੱਕ।",
    sd: "نقاشي، خراد، جنڊي جو ڪم ۽ مارڪيٽري، رانديڪن کان وٺي مندرن جي دروازن تائين.",
    ta: "பொம்மைகள் முதல் கோயில் கதவுகள் வரை — செதுக்குதல், கடைசல், அரக்கு வேலை, மர ஒட்டுச் சித்திர வேலை.",
    te: "ఆటబొమ్మల నుండి ఆలయ ద్వారాల వరకు — చెక్కడపు పని, సాన పని, లక్క పని, చెక్క పొరల చిత్ర పని.",
    ur: "کندہ کاری، خرادی، لاکھ کا کام اور مارکیٹری، کھلونوں سے لے کر مندروں کے دروازوں تک۔"
  },
  "Footwear and worked articles, tanned and finished by hand.": {
    gu: "પગરખાં અને ઘડેલી વસ્તુઓ, જે હાથથી કમાવવામાં અને તૈયાર કરવામાં આવે છે.",
    kn: "ಕೈಯಿಂದಲೇ ಹದಮಾಡಿ ಅಂತಿಮ ರೂಪ ನೀಡಿದ ಪಾದರಕ್ಷೆಗಳು ಮತ್ತು ರೂಪಿಸಿದ ವಸ್ತುಗಳು.",
    ks: "جوتہٕ تہٕ گڑنہٕ آمُت سامان، اتھہٕ سٟتؠ دباغت تہٕ تیار کرنہٕ آمُت۔",
    ml: "കൈകൊണ്ട് ഊറയ്ക്കിട്ട് മിനുക്കിയെടുക്കുന്ന പാദരക്ഷകളും പണിതീർത്ത വസ്തുക്കളും.",
    mr: "पादत्राणे आणि घडवलेल्या वस्तू, ज्यांचे चामडे हाताने कमावले जाते आणि हातानेच त्यांना अंतिम रूप दिले जाते.",
    or: "ଜୋତା ଏବଂ କାରୁକାର୍ଯ୍ୟ କରାଯାଇଥିବା ସାମଗ୍ରୀ, ହାତରେ ଚମଡ଼ା ଶୋଧନ କରି ଶେଷ ରୂପ ଦିଆଯାଇଥିବା।",
    pa: "ਜੁੱਤੇ ਅਤੇ ਘੜੀਆਂ ਹੋਈਆਂ ਵਸਤਾਂ, ਜਿਨ੍ਹਾਂ ਦਾ ਚਮੜਾ ਹੱਥ ਨਾਲ ਰੰਗਿਆ ਅਤੇ ਤਿਆਰ ਕੀਤਾ ਜਾਂਦਾ ਹੈ।",
    sd: "جوتا ۽ گھڙيل شيون، هٿ سان رڱيل ۽ سنواريل.",
    ta: "கையால் பதனிட்டு முடிக்கப்படும் காலணிகளும் வேலைப்பாடு கொண்ட பொருட்களும்.",
    te: "పాదరక్షలు, తీర్చిదిద్దిన వస్తువులు — చేతితో చర్మశుద్ధి చేసి, మెరుగులు దిద్దినవి.",
    ur: "جوتے چپل اور گھڑی ہوئی اشیا، جن کے چمڑے کی دباغت اور تیاری ہاتھ سے ہوتی ہے۔"
  },
  "Cane, bamboo, grass, leaf and reed — the crafts of what grows nearby.": {
    gu: "નેતર, વાંસ, ઘાસ, પાન અને બરુ — આસપાસ જે ઊગે છે તેની હસ્તકલાઓ.",
    kn: "ಬೆತ್ತ, ಬಿದಿರು, ಹುಲ್ಲು, ಎಲೆ ಮತ್ತು ಜೊಂಡು — ಸುತ್ತಮುತ್ತ ಬೆಳೆಯುವುದರಿಂದ ರೂಪುಗೊಳ್ಳುವ ಕರಕುಶಲ ಕಲೆಗಳು.",
    ks: "بید، بانس، گاسہٕ، برگ تہٕ نَے — نزدیک پیدا گژھن وٲلین چیزن پؠٹھ مبنی دستکٲریہِ۔",
    ml: "ചൂരൽ, മുള, പുല്ല്, ഇല, ഈറ്റ — സമീപത്തു വളരുന്നവ കൊണ്ടുള്ള കരകൗശലങ്ങൾ.",
    mr: "वेत, बांबू, गवत, पाने आणि लव्हाळा — आसपास उगवणाऱ्या गोष्टींच्या हस्तकला.",
    or: "ବେତ, ବାଉଁଶ, ଘାସ, ପତ୍ର ଏବଂ ନଳ — ଆଖପାଖରେ ଯାହା ଜନ୍ମେ, ତାହାର କାରୁଶିଳ୍ପ।",
    pa: "ਬੈਂਤ, ਬਾਂਸ, ਘਾਹ, ਪੱਤੇ ਅਤੇ ਕਾਨੇ — ਆਸ-ਪਾਸ ਉੱਗਣ ਵਾਲੀਆਂ ਚੀਜ਼ਾਂ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ।",
    sd: "بيد، بانس، گاهه، پن ۽ ڪانا — آسپاس اڀرندڙ شين جون دستڪاريون.",
    ta: "பிரம்பு, மூங்கில், புல், இலை, நாணல் — அருகில் வளர்பவற்றைக் கொண்டு செய்யப்படும் கைவினைகள்.",
    te: "బెత్తం, వెదురు, గడ్డి, ఆకు, రెల్లు — సమీపంలో పెరిగే వాటితో చేసే హస్తకళలు.",
    ur: "بید، بانس، گھاس، پتے اور سرکنڈے — آس پاس اگنے والی چیزوں کی دستکاریاں۔"
  },
  "Terracotta and pottery, thrown, moulded and fired.": {
    gu: "ટેરાકોટા અને માટીકામ, ચાક પર ઘડેલું, સાંચામાં ઢાળેલું અને પકવેલું.",
    kn: "ತಿಗರಿಯ ಮೇಲೆ ರೂಪಿಸಿದ, ಅಚ್ಚಿನಲ್ಲಿ ಹೊಯ್ದ ಮತ್ತು ಸುಟ್ಟ ಟೆರಾಕೋಟಾ ಮತ್ತು ಕುಂಬಾರಿಕೆ.",
    ks: "ٹیراکوٹا تہٕ برتن سازی، چاکس پؠٹھ گڑنہٕ، سانچس منٛز ڈھالنہٕ تہٕ پکاونہٕ آمٕژ۔",
    ml: "കുശവച്ചക്രത്തിൽ മെനഞ്ഞും മൂശയിൽ വാർത്തും ചുട്ടെടുത്തും നിർമിക്കുന്ന ടെറാക്കോട്ടയും മൺപാത്രങ്ങളും.",
    mr: "टेराकोटा आणि मातीची भांडी — चाकावर घडवलेली, साच्यात घडवलेली आणि भाजलेली.",
    or: "ପୋଡ଼ାମାଟି ଏବଂ ମୃତ୍ତିକା ଶିଳ୍ପ, ଚକରେ ଗଢ଼ା, ଛାଞ୍ଚରେ ତିଆରି ଏବଂ ପୋଡ଼ାଯାଇଥିବା।",
    pa: "ਟੈਰਾਕੋਟਾ ਅਤੇ ਮਿੱਟੀ ਦੇ ਭਾਂਡੇ — ਚੱਕ ’ਤੇ ਘੜੇ, ਸਾਂਚੇ ਵਿੱਚ ਢਾਲੇ ਅਤੇ ਪਕਾਏ ਹੋਏ।",
    sd: "ٽيراڪوٽا ۽ ڪنڀاري ڪم، چڪ تي گھڙيل، سانچي ۾ ٺاهيل ۽ پڪل.",
    ta: "சுடுமண் மற்றும் மட்பாண்டங்கள் — சக்கரத்தில் வனையப்பட்டு, அச்சில் வார்க்கப்பட்டு, சுடப்படுபவை.",
    te: "టెర్రకోటా, మట్టి పాత్రలు — సారెపై మలచినవి, మూసలో రూపొందించినవి, కాల్చినవి.",
    ur: "ٹیراکوٹا اور مٹی کے برتن، جنہیں چاک پر بنایا، سانچے میں ڈھالا اور پکایا جاتا ہے۔"
  },
  "Hand-made sheets, papier-mâché and the crafts built on them.": {
    gu: "હાથબનાવટના કાગળ, પેપિયર-માશે અને તેના પર આધારિત હસ્તકલાઓ.",
    kn: "ಕೈಯಿಂದ ತಯಾರಿಸಿದ ಕಾಗದದ ಹಾಳೆಗಳು, ಪೇಪಿಯರ್-ಮಾಶೆ ಮತ್ತು ಅವುಗಳನ್ನು ಆಧರಿಸಿದ ಕರಕುಶಲ ಕಲೆಗಳು.",
    ks: "اتھہٕ سٟتؠ بناونہٕ آمُت کاغذ، پیپر مٲشی تہٕ یِمن پؠٹھ مبنی دستکٲریہِ۔",
    ml: "കൈകൊണ്ടു നിർമിച്ച കടലാസ് ഷീറ്റുകൾ, പേപ്പിയർ മാഷെ, അവയെ അടിസ്ഥാനമാക്കിയുള്ള കരകൗശലങ്ങൾ.",
    mr: "हाताने बनवलेले कागदाचे ताव, पेपर-मॅशे आणि त्यांवर आधारित हस्तकला.",
    or: "ହାତ-ତିଆରି କାଗଜ, ପେପର ମାଶେ ଏବଂ ସେଗୁଡ଼ିକ ଉପରେ ଆଧାରିତ କାରୁଶିଳ୍ପ।",
    pa: "ਹੱਥ ਨਾਲ ਬਣੇ ਕਾਗ਼ਜ਼ ਦੇ ਤਾਅ, ਪੇਪਰ-ਮਾਸ਼ੇ ਅਤੇ ਉਨ੍ਹਾਂ ’ਤੇ ਉਸਰੀਆਂ ਦਸਤਕਾਰੀਆਂ।",
    sd: "هٿ سان ٺهيل ڪاغذ، پيپر ماشي ۽ انهن تي ٻڌل دستڪاريون.",
    ta: "கையால் செய்யப்பட்ட தாள்கள், காகிதக்கூழ் வேலை, அவற்றை அடிப்படையாகக் கொண்ட கைவினைகள்.",
    te: "చేతితో తయారు చేసిన కాగితాలు, పేపర్ మాషే, వాటిపై ఆధారపడిన హస్తకళలు.",
    ur: "ہاتھ سے بنے کاغذ، پیپر ماشی اور ان پر مبنی دستکاریاں۔"
  },
  "Folk painting, jewellery, bone and horn, lac, toys, instruments, glass and beads.": {
    gu: "લોક ચિત્રકળા, ઘરેણાં, હાડકું અને શિંગડું, લાખ, રમકડાં, વાદ્યો, કાચ અને મણકા.",
    kn: "ಜಾನಪದ ಚಿತ್ರಕಲೆ, ಆಭರಣಗಳು, ಮೂಳೆ ಮತ್ತು ಕೊಂಬು, ಅರಗು, ಆಟಿಕೆಗಳು, ವಾದ್ಯಗಳು, ಗಾಜು ಮತ್ತು ಮಣಿಗಳು.",
    ks: "لوک مصوری، زیور، ہڈی تہٕ سینگ، لاکھ، کھلونہٕ، ساز، شیشہٕ تہٕ موتی۔",
    ml: "നാടൻ ചിത്രകല, ആഭരണങ്ങൾ, എല്ലും കൊമ്പും, അരക്ക്, കളിപ്പാട്ടങ്ങൾ, സംഗീതോപകരണങ്ങൾ, ചില്ലും മണികളും.",
    mr: "लोकचित्रकला, दागिने, हाड आणि शिंग, लाख, खेळणी, वाद्ये, काच आणि मणी.",
    or: "ଲୋକଚିତ୍ରକଳା, ଅଳଙ୍କାର, ହାଡ଼ ଓ ଶିଙ୍ଗ, ଲାଖ, ଖେଳଣା, ବାଦ୍ୟଯନ୍ତ୍ର, କାଚ ଏବଂ ମାଳି।",
    pa: "ਲੋਕ ਚਿੱਤਰਕਾਰੀ, ਗਹਿਣੇ, ਹੱਡੀ ਅਤੇ ਸਿੰਗ, ਲਾਖ, ਖਿਡੌਣੇ, ਸਾਜ਼, ਕੱਚ ਅਤੇ ਮਣਕੇ।",
    sd: "لوڪ مصوري، زيور، هڏي ۽ سڱ، لاک، رانديڪا، ساز، شيشو ۽ موتي.",
    ta: "நாட்டுப்புற ஓவியம், அணிகலன்கள், எலும்பு மற்றும் கொம்பு, அரக்கு, பொம்மைகள், இசைக் கருவிகள், கண்ணாடி மற்றும் மணிகள்.",
    te: "జానపద చిత్రకళ, ఆభరణాలు, ఎముక మరియు కొమ్ము, లక్క, ఆటబొమ్మలు, వాద్యాలు, గాజు మరియు పూసలు.",
    ur: "لوک مصوری، زیورات، ہڈی اور سینگ، لاکھ، کھلونے، موسیقی کے آلات، شیشہ اور منکے۔"
  },
  "What we study": {
    gu: "અમે શેનો અભ્યાસ કરીએ છીએ",
    kn: "ನಾವು ಏನನ್ನು ಅಧ್ಯಯನ ಮಾಡುತ್ತೇವೆ",
    ks: "أسؠ کیاہ چھِ مطالعہٕ کران",
    ml: "ഞങ്ങൾ എന്തു പഠിക്കുന്നു",
    mr: "आम्ही कशाचा अभ्यास करतो",
    or: "ଆମେ କ’ଣ ଅଧ୍ୟୟନ କରୁ",
    pa: "ਅਸੀਂ ਕੀ ਅਧਿਐਨ ਕਰਦੇ ਹਾਂ",
    sd: "اسين ڇا جو اڀياس ڪريون ٿا",
    ta: "நாங்கள் ஆராய்வது",
    te: "మేము ఏమి అధ్యయనం చేస్తాం",
    ur: "ہم کس چیز کا مطالعہ کرتے ہیں"
  },
  "Each area brings a different method to the same question: how a practice survives contact with the present.": {
    gu: "દરેક ક્ષેત્ર એક જ પ્રશ્ન પ્રત્યે જુદી પદ્ધતિ લઈને આવે છે: કોઈ પ્રથા વર્તમાનના સંપર્કમાં આવીને કેવી રીતે ટકી રહે છે.",
    kn: "ಪ್ರತಿಯೊಂದು ಕ್ಷೇತ್ರವೂ ಒಂದೇ ಪ್ರಶ್ನೆಗೆ ಭಿನ್ನವಾದ ಒಂದು ವಿಧಾನವನ್ನು ತರುತ್ತದೆ: ಒಂದು ಆಚರಣೆ ವರ್ತಮಾನವನ್ನು ಎದುರಿಸಿದಾಗ ಹೇಗೆ ಉಳಿದುಕೊಳ್ಳುತ್ತದೆ.",
    ks: "ہر میدان چھُ أکِسٕے سوالس پؠٹھ الگ طریقہٕ کار اَنان: کانٛہہ طریقہٕ کِتھ کٔنؠ چھُ موجودٕ دورس منٛز زِندٕ روزان۔",
    ml: "ഓരോ മേഖലയും ഒരേ ചോദ്യത്തിലേക്ക് വ്യത്യസ്തമായ ഒരു രീതി കൊണ്ടുവരുന്നു: ഒരു സമ്പ്രദായം വർത്തമാനകാലത്തെ നേരിടുമ്പോൾ എങ്ങനെ അതിജീവിക്കുന്നു.",
    mr: "प्रत्येक क्षेत्र एकाच प्रश्नाकडे वेगळी पद्धत घेऊन येते: एखादी प्रथा वर्तमानाच्या संपर्कात आल्यावर कशी टिकून राहते.",
    or: "ପ୍ରତ୍ୟେକ କ୍ଷେତ୍ର ସମାନ ପ୍ରଶ୍ନକୁ ଏକ ଭିନ୍ନ ପଦ୍ଧତିରେ ଦେଖେ: ବର୍ତ୍ତମାନର ସଂସ୍ପର୍ଶରେ ଆସି ଏକ ପ୍ରଥା କିପରି ବଞ୍ଚି ରହେ।",
    pa: "ਹਰ ਖੇਤਰ ਇੱਕੋ ਸਵਾਲ ਲਈ ਇੱਕ ਵੱਖਰੀ ਵਿਧੀ ਲਿਆਉਂਦਾ ਹੈ: ਕੋਈ ਰੀਤ ਵਰਤਮਾਨ ਨਾਲ ਵਾਹ ਪੈਣ ’ਤੇ ਕਿਵੇਂ ਬਚੀ ਰਹਿੰਦੀ ਹੈ।",
    sd: "هر ميدان ساڳئي سوال تي هڪ مختلف طريقو آڻي ٿو: ڪو رواج اڄوڪي دور کي منهن ڏيڻ تي ڪيئن جيئرو رهي ٿو.",
    ta: "ஒவ்வொரு பகுதியும் ஒரே கேள்விக்கு ஒரு வேறுபட்ட முறையைக் கொண்டு வருகிறது: ஒரு நடைமுறை, நிகழ்காலத்தை எதிர்கொள்ளும்போது எவ்வாறு நிலைத்து நிற்கிறது.",
    te: "ప్రతి రంగం ఒకే ప్రశ్నకు ఒక భిన్నమైన కార్యపద్ధతిని తీసుకువస్తుంది: ఒక ఆచరణ వర్తమానాన్ని ఎదుర్కొన్నప్పుడు ఎలా మనుగడ సాగిస్తుంది.",
    ur: "ہر میدان ایک ہی سوال کے لیے ایک مختلف طریقہ لاتا ہے: کوئی رواج زمانۂ حال سے واسطہ پڑنے پر کیسے باقی رہتا ہے۔"
  },
  "All research areas": {
    gu: "બધાં સંશોધન ક્ષેત્રો",
    kn: "ಎಲ್ಲ ಸಂಶೋಧನಾ ಕ್ಷೇತ್ರಗಳು",
    ks: "سٲری تحقیقی میدان",
    ml: "എല്ലാ ഗവേഷണ മേഖലകളും",
    mr: "सर्व संशोधन क्षेत्रे",
    or: "ସମସ୍ତ ଗବେଷଣା କ୍ଷେତ୍ର",
    pa: "ਸਾਰੇ ਖੋਜ ਖੇਤਰ",
    sd: "سڀ تحقيقي ميدان",
    ta: "அனைத்து ஆராய்ச்சிப் பகுதிகளும்",
    te: "అన్ని పరిశోధన రంగాలు",
    ur: "تمام تحقیقی میدان"
  },
  "Work in progress": {
    gu: "ચાલી રહેલું કામ",
    kn: "ನಡೆಯುತ್ತಿರುವ ಕೆಲಸ",
    ks: "جٲری کٲم",
    ml: "പുരോഗമിക്കുന്ന പ്രവർത്തനങ്ങൾ",
    mr: "सुरू असलेले काम",
    or: "ଚାଲିଥିବା କାମ",
    pa: "ਜਾਰੀ ਕੰਮ",
    sd: "هلندڙ ڪم",
    ta: "நடைபெற்று வரும் பணி",
    te: "జరుగుతున్న పని",
    ur: "جاری کام"
  },
  "All projects": {
    gu: "બધી પરિયોજનાઓ",
    kn: "ಎಲ್ಲ ಯೋಜನೆಗಳು",
    ks: "سٲری پروجیکٹ",
    ml: "എല്ലാ പദ്ധതികളും",
    mr: "सर्व प्रकल्प",
    or: "ସମସ୍ତ ପ୍ରକଳ୍ପ",
    pa: "ਸਾਰੇ ਪ੍ਰੋਜੈਕਟ",
    sd: "سڀ منصوبا",
    ta: "அனைத்துத் திட்டங்களும்",
    te: "అన్ని ప్రాజెక్టులు",
    ur: "تمام پروجیکٹس"
  },
  "Latest": {
    gu: "તાજેતરનું",
    kn: "ಇತ್ತೀಚಿನವು",
    ks: "تازٕ",
    ml: "ഏറ്റവും പുതിയവ",
    mr: "नवीनतम",
    or: "ସର୍ବଶେଷ",
    pa: "ਤਾਜ਼ਾ",
    sd: "تازو",
    ta: "அண்மையவை",
    te: "తాజావి",
    ur: "تازہ ترین"
  },
  "What is on": {
    gu: "શું ચાલી રહ્યું છે",
    kn: "ಏನು ನಡೆಯುತ್ತಿದೆ",
    ks: "کیاہ چھُ جٲری",
    ml: "ഇപ്പോൾ നടക്കുന്നവ",
    mr: "सध्या काय सुरू आहे",
    or: "ଏବେ କ’ଣ ଚାଲିଛି",
    pa: "ਕੀ ਚੱਲ ਰਿਹਾ ਹੈ",
    sd: "ڇا هلي رهيو آهي",
    ta: "தற்போது நடைபெறுபவை",
    te: "ఏమి జరుగుతోంది",
    ur: "کیا ہو رہا ہے"
  },
  "All events": {
    gu: "બધા કાર્યક્રમો",
    kn: "ಎಲ್ಲ ಕಾರ್ಯಕ್ರಮಗಳು",
    ks: "سٲری تقریبات",
    ml: "എല്ലാ പരിപാടികളും",
    mr: "सर्व कार्यक्रम",
    or: "ସମସ୍ତ କାର୍ଯ୍ୟକ୍ରମ",
    pa: "ਸਾਰੇ ਸਮਾਗਮ",
    sd: "سڀ تقريبون",
    ta: "அனைத்து நிகழ்வுகளும்",
    te: "అన్ని కార్యక్రమాలు",
    ur: "تمام تقریبات"
  },
  "There is a craft near you that nobody has recorded": {
    gu: "તમારી નજીક એક એવી હસ્તકલા છે, જે કોઈએ નોંધી નથી",
    kn: "ಯಾರೂ ದಾಖಲಿಸದ ಒಂದು ಕರಕುಶಲ ಕಲೆ ನಿಮ್ಮ ಸಮೀಪದಲ್ಲೇ ಇದೆ",
    ks: "تُہٕنٛدِس نزدیک چھےٚ کانٛہہ تِژھ دستکٲری یۄس کٲنٛسہِ تہِ چھےٚ نہٕ درٕج کٔرمٕژ",
    ml: "ആരും രേഖപ്പെടുത്തിയിട്ടില്ലാത്ത ഒരു കരകൗശലം നിങ്ങളുടെ സമീപത്തുണ്ട്",
    mr: "आपल्या जवळपास अशी एखादी हस्तकला आहे, जिची नोंद कोणीही केलेली नाही",
    or: "ଆପଣଙ୍କ ଆଖପାଖରେ ଏମିତି ଏକ କାରୁଶିଳ୍ପ ଅଛି, ଯାହାକୁ କେହି ଲିପିବଦ୍ଧ କରିନାହାନ୍ତି",
    pa: "ਤੁਹਾਡੇ ਨੇੜੇ ਕੋਈ ਅਜਿਹੀ ਦਸਤਕਾਰੀ ਹੈ ਜਿਸ ਨੂੰ ਕਿਸੇ ਨੇ ਦਰਜ ਨਹੀਂ ਕੀਤਾ",
    sd: "توهان جي ويجھو ڪا اهڙي دستڪاري آهي جيڪا ڪنهن به رڪارڊ نه ڪئي آهي",
    ta: "யாரும் பதிவு செய்யாத ஒரு கைவினை உங்கள் அருகில் உள்ளது",
    te: "మీ సమీపంలో ఎవరూ నమోదు చేయని ఒక హస్తకళ ఉంది",
    ur: "آپ کے آس پاس کوئی ایسی دستکاری ہے جسے کسی نے درج نہیں کیا"
  },
  "If you practise one, teach one, or know a workshop whose knowledge is not written down anywhere, we would like to hear from you. Collaboration, fieldwork and access requests all start the same way.": {
    gu: "જો તમે કોઈ હસ્તકલા આચરતા હો, શીખવતા હો, અથવા કોઈ એવા કાર્યસ્થળને જાણતા હો જેનું જ્ઞાન ક્યાંય લખાયેલું નથી, તો અમે તમારી પાસેથી સાંભળવા માગીએ છીએ. સહયોગ, ક્ષેત્રકાર્ય અને પહોંચ માટેની બધી વિનંતીઓ એક જ રીતે શરૂ થાય છે.",
    kn: "ನೀವು ಅಂತಹ ಒಂದು ಕರಕುಶಲ ಕಲೆಯನ್ನು ಅಭ್ಯಾಸ ಮಾಡುತ್ತಿದ್ದರೆ, ಕಲಿಸುತ್ತಿದ್ದರೆ, ಅಥವಾ ಎಲ್ಲಿಯೂ ಬರೆದಿಡದ ಜ್ಞಾನವಿರುವ ಒಂದು ಕಾರ್ಯಸ್ಥಳ ನಿಮಗೆ ತಿಳಿದಿದ್ದರೆ, ನಿಮ್ಮಿಂದ ಕೇಳಿ ತಿಳಿಯಲು ನಾವು ಬಯಸುತ್ತೇವೆ. ಸಹಯೋಗ, ಕ್ಷೇತ್ರಕಾರ್ಯ ಮತ್ತು ಪ್ರವೇಶಾವಕಾಶದ ಕೋರಿಕೆಗಳು ಎಲ್ಲವೂ ಒಂದೇ ರೀತಿಯಲ್ಲಿ ಆರಂಭವಾಗುತ್ತವೆ.",
    ks: "اگر تُہؠ کانٛہہ دستکٲری کران چھِو، ہیچھناوان چھِو، یا کانٛہہ تِتھ کارخانہٕ زانان چھِو یَمیُک علم کُنہِ جایہِ لیٚکھنہٕ آمُت چھُنہٕ، تیٚلہِ چھِ أسؠ تۄہہ نِشہِ بوزُن یژھان۔ اشتراک، فیلڈ ورک تہٕ رسٲئی خٲطرٕ سٲری درخواستہٕ چھےٚ اکٕے پٲٹھؠ شروع گژھان۔",
    ml: "നിങ്ങൾ ഒരു കരകൗശലം ചെയ്യുകയോ പഠിപ്പിക്കുകയോ ചെയ്യുന്നുണ്ടെങ്കിൽ, അല്ലെങ്കിൽ അറിവ് എവിടെയും എഴുതിവച്ചിട്ടില്ലാത്ത ഒരു പണിശാലയെ അറിയാമെങ്കിൽ, നിങ്ങളിൽനിന്നു കേൾക്കാൻ ഞങ്ങൾ ആഗ്രഹിക്കുന്നു. സഹകരണം, ഫീൽഡ് പഠനം, ആക്സസ് അഭ്യർഥനകൾ എന്നിവയെല്ലാം ഒരേ രീതിയിലാണ് ആരംഭിക്കുന്നത്.",
    mr: "आपण एखादी हस्तकला करत असाल, शिकवत असाल, किंवा ज्याचे ज्ञान कुठेही लिहून ठेवलेले नाही असे एखादे कार्यस्थळ आपल्याला माहीत असेल, तर आपल्याकडून ऐकायला आम्हाला आवडेल. सहयोग, क्षेत्रकार्य आणि प्रवेशाच्या विनंत्या — सर्वांची सुरुवात अशाच प्रकारे होते.",
    or: "ଯଦି ଆପଣ କୌଣସି କାରୁଶିଳ୍ପ ଅଭ୍ୟାସ କରନ୍ତି, ତାହା ଶିଖାନ୍ତି, କିମ୍ବା ଏପରି ଏକ କର୍ମସ୍ଥଳ ବିଷୟରେ ଜାଣନ୍ତି ଯାହାର ଜ୍ଞାନ କେଉଁଠି ଲେଖାଯାଇନାହିଁ, ତେବେ ଆମେ ଆପଣଙ୍କଠାରୁ ଶୁଣିବାକୁ ଚାହିଁବୁ। ସହଯୋଗ, କ୍ଷେତ୍ର-ଅଧ୍ୟୟନ ଏବଂ ପ୍ରବେଶ ପାଇଁ ଅନୁରୋଧ, ସବୁ ଏକା ଭାବରେ ଆରମ୍ଭ ହୁଏ।",
    pa: "ਜੇ ਤੁਸੀਂ ਕਿਸੇ ਦਸਤਕਾਰੀ ਦਾ ਅਭਿਆਸ ਕਰਦੇ ਹੋ, ਉਸ ਨੂੰ ਸਿਖਾਉਂਦੇ ਹੋ, ਜਾਂ ਕਿਸੇ ਅਜਿਹੇ ਕਾਰਜ-ਸਥਾਨ ਨੂੰ ਜਾਣਦੇ ਹੋ ਜਿਸ ਦਾ ਗਿਆਨ ਕਿਤੇ ਲਿਖਿਆ ਹੋਇਆ ਨਹੀਂ, ਤਾਂ ਅਸੀਂ ਤੁਹਾਡੇ ਤੋਂ ਸੁਣਨਾ ਚਾਹਾਂਗੇ। ਸਹਿਯੋਗ, ਫ਼ੀਲਡ ਦੇ ਕੰਮ ਅਤੇ ਪਹੁੰਚ ਦੀਆਂ ਸਾਰੀਆਂ ਬੇਨਤੀਆਂ ਇਸੇ ਤਰ੍ਹਾਂ ਸ਼ੁਰੂ ਹੁੰਦੀਆਂ ਹਨ।",
    sd: "جيڪڏهن توهان ڪا دستڪاري ڪريو ٿا، ڪا دستڪاري سيکاريو ٿا، يا ڪنهن اهڙي ڪارخاني کي ڄاڻو ٿا جنهن جو علم ڪٿي به لکيل ناهي، ته اسين توهان کان ٻڌڻ چاهينداسين. گڏيل ڪم، ميداني ڪم ۽ رسائيءَ جون سڀ درخواستون ساڳئي طريقي سان شروع ٿين ٿيون.",
    ta: "நீங்கள் ஒரு கைவினையைப் பயில்பவராகவோ கற்பிப்பவராகவோ இருந்தால், அல்லது தன் அறிவு எங்கும் எழுதி வைக்கப்படாத ஒரு பணிக்கூடத்தை அறிந்திருந்தால், உங்களிடமிருந்து கேட்டறிய விரும்புகிறோம். கூட்டுப்பணி, களப்பணி, அணுகல் ஆகியவற்றுக்கான கோரிக்கைகள் அனைத்தும் ஒரே விதமாகவே தொடங்குகின்றன.",
    te: "మీరు ఒక హస్తకళను ఆచరిస్తున్నా, బోధిస్తున్నా, లేదా దాని జ్ఞానం ఎక్కడా రాసి లేని ఒక పని స్థలం మీకు తెలిసినా, మీ నుండి వినాలని మేము కోరుకుంటున్నాం. సహకారం, క్షేత్ర అధ్యయనం, ప్రాప్యత కోసం అభ్యర్థనలు అన్నీ ఇదే విధంగా ప్రారంభమవుతాయి.",
    ur: "اگر آپ کوئی دستکاری کرتے یا سکھاتے ہیں، یا کسی ایسی کارگاہ کو جانتے ہیں جس کا علم کہیں لکھا ہوا نہیں ہے، تو ہم آپ کی بات سننا چاہیں گے۔ اشتراک، میدانی کام اور رسائی کی سبھی درخواستوں کا آغاز اسی طرح ہوتا ہے۔"
  },
  "Read the research": {
    gu: "સંશોધન વાંચો",
    kn: "ಸಂಶೋಧನೆಯನ್ನು ಓದಿ",
    ks: "تحقیق پٔرِو",
    ml: "ഗവേഷണം വായിക്കുക",
    mr: "संशोधन वाचा",
    or: "ଗବେଷଣା ପଢ଼ନ୍ତୁ",
    pa: "ਖੋਜ ਪੜ੍ਹੋ",
    sd: "تحقيق پڙهو",
    ta: "ஆராய்ச்சியை வாசிக்க",
    te: "పరిశోధనను చదవండి",
    ur: "تحقیق پڑھیں"
  },
  "Working with": {
    gu: "જેમની સાથે અમે કામ કરીએ છીએ",
    kn: "ನಾವು ಜೊತೆಯಾಗಿ ಕೆಲಸ ಮಾಡುತ್ತಿರುವವರು",
    ks: "یِمن سٟتؠ أسؠ کٲم چھِ کران",
    ml: "ഒപ്പം പ്രവർത്തിക്കുന്നവർ",
    mr: "यांच्यासोबत कार्यरत",
    or: "ଯାହାଙ୍କ ସହିତ ଆମେ କାମ କରୁ",
    pa: "ਜਿਨ੍ਹਾਂ ਨਾਲ ਅਸੀਂ ਕੰਮ ਕਰਦੇ ਹਾਂ",
    sd: "جن سان گڏجي ڪم ڪريون ٿا",
    ta: "இணைந்து பணியாற்றுவோர்",
    te: "వీరితో కలిసి పని చేస్తున్నాం",
    ur: "جن کے ساتھ ہم کام کرتے ہیں"
  },
  "Questions and answers": {
    gu: "પ્રશ્નો અને જવાબો",
    kn: "ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ಉತ್ತರಗಳು",
    ks: "سوال تہٕ جواب",
    ml: "ചോദ്യങ്ങളും ഉത്തരങ്ങളും",
    mr: "प्रश्न आणि उत्तरे",
    or: "ପ୍ରଶ୍ନ ଏବଂ ଉତ୍ତର",
    pa: "ਸਵਾਲ ਅਤੇ ਜਵਾਬ",
    sd: "سوال ۽ جواب",
    ta: "கேள்விகளும் பதில்களும்",
    te: "ప్రశ్నలు మరియు సమాధానాలు",
    ur: "سوالات اور جوابات"
  },
  "What is the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform?": {
    gu: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform શું છે?",
    kn: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ಕೇಂದ್ರ ಎಂದರೇನು?",
    ks: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform کیاہ چھُ؟",
    ml: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform കേന്ദ്രം എന്താണ്?",
    mr: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform म्हणजे काय?",
    or: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform କ’ଣ?",
    pa: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ਕੀ ਹੈ?",
    sd: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ڇا آهي؟",
    ta: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform என்பது என்ன?",
    te: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform అంటే ఏమిటి?",
    ur: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform کیا ہے؟"
  },
  "A Centre of Excellence at the Indian Institute of Technology Kharagpur, set up as an initiative of the Office of the Development Commissioner (Handicrafts), Ministry of Textiles. It documents and studies India's craft traditions — how things are made, the tools artisans use and the science behind them — and brings artisans and researchers together in its workshops.": {
    gu: "ઇન્ડિયન ઇન્સ્ટિટ્યૂટ ઓફ ટેકનોલોજી ખડગપુર ખાતેનું એક Centre of Excellence, જેની સ્થાપના ડેવલપમેન્ટ કમિશનર (હસ્તકલા)ની કચેરી, કાપડ મંત્રાલયની પહેલ તરીકે થઈ છે. તે ભારતની હસ્તકલા પરંપરાઓનું દસ્તાવેજીકરણ અને અભ્યાસ કરે છે — વસ્તુઓ કેવી રીતે બને છે, કારીગરો કયાં સાધનો વાપરે છે અને તેમની પાછળનું વિજ્ઞાન — અને પોતાની કાર્યશાળાઓમાં કારીગરો અને સંશોધકોને એકસાથે લાવે છે.",
    kn: "ಭಾರತೀಯ ತಂತ್ರಜ್ಞಾನ ಸಂಸ್ಥೆ ಖರಗ್ಪುರದಲ್ಲಿರುವ, ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರ (ಕರಕುಶಲ ವಸ್ತುಗಳು) ಕಚೇರಿ, ಜವಳಿ ಸಚಿವಾಲಯದ ಉಪಕ್ರಮವಾಗಿ ಸ್ಥಾಪಿಸಲಾದ ಒಂದು Centre of Excellence ಕೇಂದ್ರ. ಇದು ಭಾರತದ ಕರಕುಶಲ ಸಂಪ್ರದಾಯಗಳನ್ನು — ವಸ್ತುಗಳನ್ನು ಹೇಗೆ ತಯಾರಿಸಲಾಗುತ್ತದೆ, ಕುಶಲಕರ್ಮಿಗಳು ಬಳಸುವ ಉಪಕರಣಗಳು ಮತ್ತು ಅವುಗಳ ಹಿಂದಿನ ವಿಜ್ಞಾನ — ದಾಖಲಿಸುತ್ತದೆ ಮತ್ತು ಅಧ್ಯಯನ ಮಾಡುತ್ತದೆ, ಹಾಗೂ ತನ್ನ ಕಾರ್ಯಾಗಾರಗಳಲ್ಲಿ ಕುಶಲಕರ್ಮಿಗಳನ್ನು ಮತ್ತು ಸಂಶೋಧಕರನ್ನು ಒಟ್ಟುಗೂಡಿಸುತ್ತದೆ.",
    ks: "Indian Institute of Technology Kharagpur منٛز اکھ Centre of Excellence، یُس دفتر ترقیاتی کمشنر (دستکٲری)، وزارت ٹیکسٹائل ہٕنٛزِ پہلہِ سٟتؠ قٲیِم کرنہٕ آو۔ یہِ چھُ ہندوستانٕکین دستکٲری روایاتن ہٕنٛز دستاویز بندی تہٕ مطالعہٕ کران — چیز کِتھ کٔنؠ چھےٚ بناونہٕ یِوان، دستکار کم اوزار چھِ استعمال کران تہٕ یِمن پتہٕ کَنہِ سائنس — تہٕ پنٕنین ورکشاپن منٛز چھُ دستکار تہٕ محقق اکھ جاے اَنان۔",
    ml: "ഇന്ത്യൻ ഇൻസ്റ്റിറ്റ്യൂട്ട് ഓഫ് ടെക്നോളജി ഖരഗ്പുരിലെ ഒരു Centre of Excellence; കരകൗശല വികസന കമ്മീഷണറുടെ ഓഫീസ്, ടെക്സ്റ്റൈൽസ് മന്ത്രാലയം ആരംഭിച്ച ഒരു സംരംഭമെന്ന നിലയിൽ സ്ഥാപിതമായത്. ഇത് ഇന്ത്യയുടെ കരകൗശല പാരമ്പര്യങ്ങളെ — വസ്തുക്കൾ എങ്ങനെ നിർമിക്കപ്പെടുന്നു, കരകൗശല കലാകാരന്മാർ ഉപയോഗിക്കുന്ന പണിയായുധങ്ങൾ, അവയ്ക്കു പിന്നിലെ ശാസ്ത്രം എന്നിവ — രേഖപ്പെടുത്തുകയും പഠിക്കുകയും ചെയ്യുന്നു; അതിന്റെ ശിൽപശാലകളിൽ കരകൗശല കലാകാരന്മാരെയും ഗവേഷകരെയും ഒന്നിപ്പിക്കുകയും ചെയ്യുന്നു.",
    mr: "भारतीय तंत्रज्ञान संस्था खरगपूर येथील एक Centre of Excellence, जे विकास आयुक्त (हस्तकला) कार्यालय, वस्त्रोद्योग मंत्रालय यांचा उपक्रम म्हणून स्थापन करण्यात आले आहे. ते भारताच्या हस्तकला परंपरांचे दस्तऐवजीकरण आणि अभ्यास करते — वस्तू कशा घडवल्या जातात, कारागीर कोणती साधने वापरतात आणि त्यांमागील विज्ञान — आणि आपल्या कार्यशाळांमध्ये कारागीर आणि संशोधकांना एकत्र आणते.",
    or: "ଭାରତୀୟ ପ୍ରଯୁକ୍ତିବିଦ୍ୟା ପ୍ରତିଷ୍ଠାନ ଖଡ଼ଗପୁରରେ ଥିବା ଏକ Centre of Excellence, ଯାହା ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ କାର୍ଯ୍ୟାଳୟ, ବୟନ ମନ୍ତ୍ରଣାଳୟର ଏକ ପଦକ୍ଷେପ ଭାବରେ ସ୍ଥାପିତ ହୋଇଛି। ଏହା ଭାରତର କାରୁଶିଳ୍ପ ପରମ୍ପରାଗୁଡ଼ିକୁ ଲିପିବଦ୍ଧ କରେ ଏବଂ ଅଧ୍ୟୟନ କରେ — ଜିନିଷ କିପରି ତିଆରି ହୁଏ, କାରିଗରମାନେ କେଉଁ ଉପକରଣ ବ୍ୟବହାର କରନ୍ତି ଏବଂ ସେଗୁଡ଼ିକ ପଛର ବିଜ୍ଞାନ — ଏବଂ ନିଜର କର୍ମଶାଳାରେ କାରିଗର ଓ ଗବେଷକଙ୍କୁ ଏକାଠି କରେ।",
    pa: "ਭਾਰਤੀ ਤਕਨਾਲੋਜੀ ਸੰਸਥਾਨ ਖੜਗਪੁਰ ਵਿਖੇ ਇੱਕ Centre of Excellence, ਜੋ ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦਫ਼ਤਰ, ਟੈਕਸਟਾਈਲ ਮੰਤਰਾਲੇ ਦੀ ਇੱਕ ਪਹਿਲਕਦਮੀ ਵਜੋਂ ਸਥਾਪਿਤ ਕੀਤਾ ਗਿਆ ਹੈ। ਇਹ ਭਾਰਤ ਦੀਆਂ ਦਸਤਕਾਰੀ ਪਰੰਪਰਾਵਾਂ ਦਾ ਦਸਤਾਵੇਜ਼ੀਕਰਨ ਅਤੇ ਅਧਿਐਨ ਕਰਦਾ ਹੈ — ਚੀਜ਼ਾਂ ਕਿਵੇਂ ਬਣਦੀਆਂ ਹਨ, ਕਾਰੀਗਰ ਕਿਹੜੇ ਸੰਦ ਵਰਤਦੇ ਹਨ ਅਤੇ ਉਨ੍ਹਾਂ ਦੇ ਪਿੱਛੇ ਦਾ ਵਿਗਿਆਨ — ਅਤੇ ਆਪਣੀਆਂ ਵਰਕਸ਼ਾਪਾਂ ਵਿੱਚ ਕਾਰੀਗਰਾਂ ਅਤੇ ਖੋਜਕਾਰਾਂ ਨੂੰ ਇਕੱਠੇ ਕਰਦਾ ਹੈ।",
    sd: "Indian Institute of Technology Kharagpur ۾ هڪ Centre of Excellence، جيڪو ترقياتي ڪمشنر (دستڪاري) جي دفتر، ٽيڪسٽائل جي وزارت طرفان هڪ پهلڪدميءَ طور قائم ڪيو ويو آهي. اهو ڀارت جي دستڪاريءَ جي روايتن کي دستاويزي ڪري ٿو ۽ انهن جو اڀياس ڪري ٿو — شيون ڪيئن ٺهن ٿيون، ڪاريگر ڪهڙا اوزار استعمال ڪن ٿا ۽ انهن پويان ڪهڙي سائنس آهي — ۽ پنهنجين ورڪشاپن ۾ ڪاريگرن ۽ محققن کي گڏ ڪري ٿو.",
    ta: "கரக்பூர் இந்திய தொழில்நுட்பக் கழகத்தில், வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்) அலுவலகம், ஜவுளி அமைச்சகம் மேற்கொண்ட ஒரு முன்முயற்சியாக அமைக்கப்பட்ட Centre of Excellence மையம். இது இந்தியாவின் கைவினை மரபுகளை ஆவணப்படுத்தி ஆய்வு செய்கிறது — பொருட்கள் எவ்வாறு உருவாக்கப்படுகின்றன, கைவினைஞர்கள் பயன்படுத்தும் கருவிகள், அவற்றின் பின்னணியில் உள்ள அறிவியல் — மேலும், தனது பயிலரங்குகளில் கைவினைஞர்களையும் ஆராய்ச்சியாளர்களையும் ஒன்றிணைக்கிறது.",
    te: "ఖరగ్‌పూర్‌లోని ఇండియన్ ఇనిస్టిట్యూట్ ఆఫ్ టెక్నాలజీలో, డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు) కార్యాలయం, జౌళి మంత్రిత్వ శాఖ చేపట్టిన కార్యక్రమంగా ఏర్పాటైన ఒక Centre of Excellence కేంద్రం. ఇది భారతదేశ హస్తకళా సంప్రదాయాలను డాక్యుమెంట్ చేసి అధ్యయనం చేస్తుంది — వస్తువులు ఎలా తయారవుతాయి, హస్తకళాకారులు ఉపయోగించే సాధనాలు, వాటి వెనుక ఉన్న శాస్త్రం — అలాగే తన కార్యశాలల్లో హస్తకళాకారులను, పరిశోధకులను ఒకచోటికి చేరుస్తుంది.",
    ur: "انڈین انسٹی ٹیوٹ آف ٹیکنالوجی کھڑگپور میں ایک Centre of Excellence، جو دفتر ترقیاتی کمشنر (دستکاری)، ٹیکسٹائل کی وزارت کے ایک اقدام کے طور پر قائم کیا گیا ہے۔ یہ ہندوستان کی دستکاری کی روایات کی دستاویز بندی اور مطالعہ کرتا ہے — چیزیں کیسے بنتی ہیں، کاریگر کون سے اوزار استعمال کرتے ہیں اور ان کے پیچھے کی سائنس کیا ہے — اور اپنی ورکشاپس میں کاریگروں اور محققین کو یکجا کرتا ہے۔"
  },
  "What does the Centre research?": {
    gu: "કેન્દ્ર શેના પર સંશોધન કરે છે?",
    kn: "ಕೇಂದ್ರವು ಯಾವ ವಿಷಯಗಳ ಕುರಿತು ಸಂಶೋಧನೆ ನಡೆಸುತ್ತದೆ?",
    ks: "مرکز کَتھ پؠٹھ چھُ تحقیق کران؟",
    ml: "കേന്ദ്രം എന്തിനെക്കുറിച്ചാണ് ഗവേഷണം നടത്തുന്നത്?",
    mr: "केंद्र कोणत्या विषयांवर संशोधन करते?",
    or: "କେନ୍ଦ୍ର କେଉଁ ବିଷୟରେ ଗବେଷଣା କରେ?",
    pa: "ਕੇਂਦਰ ਕਿਸ ਬਾਰੇ ਖੋਜ ਕਰਦਾ ਹੈ?",
    sd: "مرڪز ڇا تي تحقيق ڪري ٿو؟",
    ta: "மையம் எதைப் பற்றி ஆராய்ச்சி செய்கிறது?",
    te: "కేంద్రం దేనిపై పరిశోధన చేస్తుంది?",
    ur: "مرکز کس چیز پر تحقیق کرتا ہے؟"
  },
  "Its work falls into three research areas: Craft Process and Traditional Knowledge Documentation; Toolkit Research, Assessment and Augmentation; and Science and Technology Behind Craft. Each has its own page under Research, with the projects and publications that belong to it.": {
    gu: "તેનું કાર્ય ત્રણ સંશોધન ક્ષેત્રોમાં વહેંચાયેલું છે: હસ્તકલા પ્રક્રિયા અને પરંપરાગત જ્ઞાનનું દસ્તાવેજીકરણ; ટૂલકિટ સંશોધન, મૂલ્યાંકન અને સંવર્ધન; અને હસ્તકલા પાછળનું વિજ્ઞાન અને ટેકનોલોજી. ‘સંશોધન’ હેઠળ દરેકનું પોતાનું પૃષ્ઠ છે, જેમાં તેની સાથે સંકળાયેલી પરિયોજનાઓ અને પ્રકાશનો છે.",
    kn: "ಇದರ ಕೆಲಸವನ್ನು ಮೂರು ಸಂಶೋಧನಾ ಕ್ಷೇತ್ರಗಳಾಗಿ ವಿಂಗಡಿಸಲಾಗಿದೆ: ಕರಕುಶಲ ಪ್ರಕ್ರಿಯೆ ಮತ್ತು ಸಾಂಪ್ರದಾಯಿಕ ಜ್ಞಾನದ ದಾಖಲೀಕರಣ; ಟೂಲ್‌ಕಿಟ್ ಸಂಶೋಧನೆ, ಮೌಲ್ಯಮಾಪನ ಮತ್ತು ಸಂವರ್ಧನೆ; ಮತ್ತು ಕರಕುಶಲ ಕಲೆಯ ಹಿಂದಿನ ವಿಜ್ಞಾನ ಮತ್ತು ತಂತ್ರಜ್ಞಾನ. ‘ಸಂಶೋಧನೆ’ ಅಡಿಯಲ್ಲಿ ಪ್ರತಿಯೊಂದಕ್ಕೂ ತನ್ನದೇ ಪುಟವಿದೆ; ಅದರಲ್ಲಿ ಅದಕ್ಕೆ ಸೇರಿದ ಯೋಜನೆಗಳು ಮತ್ತು ಪ್ರಕಟಣೆಗಳಿವೆ.",
    ks: "امِچ کٲم چھےٚ ترٛےن تحقیقی میدانن منٛز تقسیم: دستکٲری عمل تہٕ روایتی علمٕچ دستاویز بندی؛ ٹول کِٹ تحقیق، تشخیص تہٕ توسیع؛ تہٕ دستکٲری پتہٕ کَنہِ سائنس تہٕ ٹیکنالوجی۔ “تحقیق” تحت چھُ ہر میدانس پنُن صفہٕ، یتھ منٛز امہِ سٟتؠ وابستہٕ پروجیکٹ تہٕ مطبوعات چھِ۔",
    ml: "ഇതിന്റെ പ്രവർത്തനം കരകൗശല പ്രക്രിയയുടെയും പരമ്പരാഗത അറിവിന്റെയും രേഖപ്പെടുത്തൽ; ടൂൾകിറ്റ് ഗവേഷണം, വിലയിരുത്തൽ, സംവർധനം; കരകൗശലത്തിന്റെ പിന്നിലെ ശാസ്ത്രവും സാങ്കേതികവിദ്യയും എന്നീ മൂന്നു ഗവേഷണ മേഖലകളിലായാണ്. ഓരോ മേഖലയ്ക്കും ‘ഗവേഷണം’ എന്ന ഭാഗത്തിനു കീഴിൽ, അതിൽപ്പെടുന്ന പദ്ധതികളും പ്രസിദ്ധീകരണങ്ങളും സഹിതം, സ്വന്തം പേജുണ്ട്.",
    mr: "त्याचे काम तीन संशोधन क्षेत्रांत विभागलेले आहे: हस्तकला प्रक्रिया आणि पारंपरिक ज्ञानाचे दस्तऐवजीकरण; टूलकिट संशोधन, मूल्यमापन आणि संवर्धन; आणि हस्तकलेमागील विज्ञान आणि तंत्रज्ञान. ‘संशोधन’ अंतर्गत प्रत्येक क्षेत्राचे स्वतःचे पान आहे, ज्यावर त्या क्षेत्राशी संबंधित प्रकल्प आणि प्रकाशने आहेत.",
    or: "ଏହାର କାମ ତିନୋଟି ଗବେଷଣା କ୍ଷେତ୍ରରେ ବିଭକ୍ତ: କାରୁଶିଳ୍ପ ପ୍ରକ୍ରିୟା ଏବଂ ପାରମ୍ପରିକ ଜ୍ଞାନର ଲିପିବଦ୍ଧକରଣ; ଟୁଲକିଟ ଗବେଷଣା, ମୂଲ୍ୟାଙ୍କନ ଏବଂ ଉନ୍ନତୀକରଣ; ଏବଂ କାରୁଶିଳ୍ପ ପଛର ବିଜ୍ଞାନ ଏବଂ ପ୍ରଯୁକ୍ତି। ‘ଗବେଷଣା’ ଅଧୀନରେ ପ୍ରତ୍ୟେକ କ୍ଷେତ୍ରର ନିଜସ୍ୱ ପୃଷ୍ଠା ଅଛି, ଯେଉଁଥିରେ ତାହା ସହିତ ଜଡ଼ିତ ପ୍ରକଳ୍ପ ଏବଂ ପ୍ରକାଶନ ଅଛି।",
    pa: "ਇਸ ਦਾ ਕੰਮ ਤਿੰਨ ਖੋਜ ਖੇਤਰਾਂ ਵਿੱਚ ਵੰਡਿਆ ਹੋਇਆ ਹੈ: ਦਸਤਕਾਰੀ ਪ੍ਰਕਿਰਿਆ ਅਤੇ ਰਵਾਇਤੀ ਗਿਆਨ ਦਾ ਦਸਤਾਵੇਜ਼ੀਕਰਨ; ਟੂਲਕਿਟ ਖੋਜ, ਮੁਲਾਂਕਣ ਅਤੇ ਸੰਵਰਧਨ; ਅਤੇ ਦਸਤਕਾਰੀ ਦੇ ਪਿੱਛੇ ਦਾ ਵਿਗਿਆਨ ਅਤੇ ਟੈਕਨੋਲੋਜੀ। ‘ਖੋਜ’ ਦੇ ਅਧੀਨ ਹਰ ਖੇਤਰ ਦਾ ਆਪਣਾ ਪੰਨਾ ਹੈ, ਜਿਸ ਵਿੱਚ ਉਸ ਨਾਲ ਸਬੰਧਿਤ ਪ੍ਰੋਜੈਕਟ ਅਤੇ ਪ੍ਰਕਾਸ਼ਨ ਹਨ।",
    sd: "ان جو ڪم ٽن تحقيقي ميدانن ۾ ورهايل آهي: دستڪاريءَ جي عمل ۽ روايتي علم جي دستاويزسازي؛ ٽول ڪٽ جي تحقيق، ڪٿ ۽ واڌارو؛ ۽ دستڪاريءَ پويان سائنس ۽ ٽيڪنالاجي. “تحقيق” هيٺ هر ميدان جو پنهنجو صفحو آهي، جنهن ۾ ان سان واسطو رکندڙ منصوبا ۽ اشاعتون آهن.",
    ta: "இதன் பணி மூன்று ஆராய்ச்சிப் பகுதிகளில் அடங்குகிறது: கைவினைச் செயல்முறை மற்றும் பாரம்பரிய அறிவு ஆவணப்படுத்தல்; கருவித்தொகுப்பு ஆராய்ச்சி, மதிப்பீடு மற்றும் மேம்படுத்தல்; கைவினைக்குப் பின்னால் உள்ள அறிவியல் மற்றும் தொழில்நுட்பம். ஒவ்வொன்றுக்கும் ‘ஆராய்ச்சி’ பிரிவின் கீழ் தனிப் பக்கம் உள்ளது; அதில் அதைச் சேர்ந்த திட்டங்களும் வெளியீடுகளும் உள்ளன.",
    te: "దీని పని మూడు పరిశోధన రంగాలుగా విభజించబడింది: హస్తకళా ప్రక్రియ మరియు సాంప్రదాయ జ్ఞాన డాక్యుమెంటేషన్; టూల్‌కిట్ పరిశోధన, మూల్యాంకనం మరియు సంవర్ధనం; మరియు హస్తకళ వెనుక ఉన్న శాస్త్రం మరియు సాంకేతికత. ప్రతి రంగానికి ‘పరిశోధన’ కింద సొంత పేజీ ఉంది; దానికి చెందిన ప్రాజెక్టులు, ప్రచురణలు అందులో ఉంటాయి.",
    ur: "اس کا کام تین تحقیقی میدانوں میں بٹا ہوا ہے: دستکاری کے طریقۂ کار اور روایتی علم کی دستاویز بندی؛ ٹول کٹ کی تحقیق، جائزہ اور تقویت؛ اور دستکاری کے پیچھے کی سائنس اور ٹیکنالوجی۔ ’تحقیق‘ کے تحت ہر میدان کا اپنا صفحہ ہے، جس میں اس سے تعلق رکھنے والے پروجیکٹس اور مطبوعات دی گئی ہیں۔"
  },
  "Where is the Centre?": {
    gu: "કેન્દ્ર ક્યાં છે?",
    kn: "ಕೇಂದ್ರ ಎಲ್ಲಿದೆ?",
    ks: "مرکز کتہِ چھُ؟",
    ml: "കേന്ദ്രം എവിടെയാണ്?",
    mr: "केंद्र कुठे आहे?",
    or: "କେନ୍ଦ୍ର କେଉଁଠାରେ ଅଛି?",
    pa: "ਕੇਂਦਰ ਕਿੱਥੇ ਹੈ?",
    sd: "مرڪز ڪٿي آهي؟",
    ta: "மையம் எங்கே உள்ளது?",
    te: "కేంద్రం ఎక్కడ ఉంది?",
    ur: "مرکز کہاں ہے؟"
  },
  "In the ABIF Building on the campus of IIT Kharagpur, Kharagpur, West Bengal 721302, India. The Contact page has a map.": {
    gu: "આઈઆઈટી ખડગપુરના પરિસરમાં આવેલા એબીઆઈએફ ભવનમાં, ખડગપુર, પશ્ચિમ બંગાળ 721302, ભારત. ‘સંપર્ક’ પૃષ્ઠ પર નકશો છે.",
    kn: "ಐಐಟಿ ಖರಗ್ಪುರ ಆವರಣದಲ್ಲಿರುವ ಎಬಿಐಎಫ್ ಕಟ್ಟಡದಲ್ಲಿ, ಖರಗ್ಪುರ, ಪಶ್ಚಿಮ ಬಂಗಾಳ 721302, ಭಾರತ. ‘ಸಂಪರ್ಕ’ ಪುಟದಲ್ಲಿ ನಕ್ಷೆ ಇದೆ.",
    ks: "آئی آئی ٹی کھڑگپور کیمپسس پؠٹھ اے بی آئی ایف عمارتس منٛز، کھڑگپور، مغربی بنگال 721302، ہندوستان۔ “رٲبطہٕ” صفس پؠٹھ چھُ نقشہٕ۔",
    ml: "ഐഐടി ഖരഗ്പുർ ക്യാമ്പസിലെ എബിഐഎഫ് കെട്ടിടത്തിൽ, ഖരഗ്പുർ, പശ്ചിമ ബംഗാൾ 721302, ഇന്ത്യ. ‘ബന്ധപ്പെടുക’ പേജിൽ ഒരു ഭൂപടമുണ്ട്.",
    mr: "आयआयटी खरगपूरच्या परिसरातील एबीआयएफ इमारतीत, खरगपूर, पश्चिम बंगाल 721302, भारत. ‘संपर्क’ पानावर नकाशा दिलेला आहे.",
    or: "ଆଇଆଇଟି ଖଡ଼ଗପୁର ପରିସରର ଏବିଆଇଏଫ ଭବନରେ, ଖଡ଼ଗପୁର, ପଶ୍ଚିମବଙ୍ଗ 721302, ଭାରତ। ‘ଯୋଗାଯୋଗ’ ପୃଷ୍ଠାରେ ଏକ ମାନଚିତ୍ର ଅଛି।",
    pa: "ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਕੈਂਪਸ ਦੇ ਏਬੀਆਈਐੱਫ਼ ਭਵਨ ਵਿੱਚ, ਖੜਗਪੁਰ, ਪੱਛਮੀ ਬੰਗਾਲ 721302, ਭਾਰਤ। ‘ਸੰਪਰਕ’ ਪੰਨੇ ’ਤੇ ਇੱਕ ਨਕਸ਼ਾ ਹੈ।",
    sd: "آءِ آءِ ٽي کڙگپور جي ڪيمپس تي اي بي آءِ ايف عمارت ۾، کڙگپور، اولهه بنگال 721302، ڀارت. “رابطو” صفحي تي هڪ نقشو آهي.",
    ta: "கரக்பூர் ஐஐடி வளாகத்தில் உள்ள ஏபிஐஎஃப் கட்டடத்தில், கரக்பூர், மேற்கு வங்காளம் 721302, இந்தியா. ‘தொடர்பு கொள்ள’ பக்கத்தில் வரைபடம் உள்ளது.",
    te: "ఐఐటీ ఖరగ్‌పూర్ ప్రాంగణంలోని ఏబీఐఎఫ్ భవనంలో, ఖరగ్‌పూర్, పశ్చిమ బెంగాల్ 721302, భారతదేశం. ‘సంప్రదించండి’ పేజీలో మ్యాప్ ఉంది.",
    ur: "آئی آئی ٹی کھڑگپور کے کیمپس میں اے بی آئی ایف عمارت میں، کھڑگپور، مغربی بنگال 721302، ہندوستان۔ ’رابطہ‘ کے صفحے پر ایک نقشہ ہے۔"
  },
  "How can I get in touch?": {
    gu: "હું સંપર્ક કેવી રીતે કરી શકું?",
    kn: "ನಾನು ಹೇಗೆ ಸಂಪರ್ಕಿಸಬಹುದು?",
    ks: "بہٕ کِتھ کٔنؠ ہیٚکہٕ رٲبطہٕ کٔرِتھ؟",
    ml: "എങ്ങനെ ബന്ധപ്പെടാം?",
    mr: "संपर्क कसा साधावा?",
    or: "ମୁଁ କିପରି ଯୋଗାଯୋଗ କରିପାରିବି?",
    pa: "ਸੰਪਰਕ ਕਿਵੇਂ ਕੀਤਾ ਜਾ ਸਕਦਾ ਹੈ?",
    sd: "رابطو ڪيئن ڪجي؟",
    ta: "நான் எவ்வாறு தொடர்பு கொள்வது?",
    te: "నేను ఎలా సంప్రదించవచ్చు?",
    ur: "رابطہ کیسے کیا جا سکتا ہے؟"
  },
  "Write to craftkgp.ai.coe@gmail.com, or use the form on the Contact page. The Centre is also on Instagram, Facebook and YouTube.": {
    gu: "craftkgp.ai.coe@gmail.com પર લખો, અથવા ‘સંપર્ક’ પૃષ્ઠ પરના ફોર્મનો ઉપયોગ કરો. કેન્દ્ર Instagram, Facebook અને YouTube પર પણ છે.",
    kn: "craftkgp.ai.coe@gmail.com ವಿಳಾಸಕ್ಕೆ ಬರೆಯಿರಿ, ಅಥವಾ ‘ಸಂಪರ್ಕ’ ಪುಟದಲ್ಲಿರುವ ನಮೂನೆಯನ್ನು ಬಳಸಿ. ಕೇಂದ್ರವು Instagram, Facebook ಮತ್ತು YouTube ತಾಣಗಳಲ್ಲಿಯೂ ಇದೆ.",
    ks: "craftkgp.ai.coe@gmail.com پؠٹھ لیٚکھِو، یا “رٲبطہٕ” صفس پؠٹھ موجود فارم کٔرِو استعمال۔ مرکز چھُ Instagram، Facebook تہٕ YouTube پؠٹھ تہِ۔",
    ml: "craftkgp.ai.coe@gmail.com എന്ന വിലാസത്തിലേക്ക് എഴുതുക, അല്ലെങ്കിൽ ‘ബന്ധപ്പെടുക’ പേജിലെ ഫോം ഉപയോഗിക്കുക. കേന്ദ്രം Instagram, Facebook, YouTube എന്നിവയിലുമുണ്ട്.",
    mr: "craftkgp.ai.coe@gmail.com या पत्त्यावर लिहा, किंवा ‘संपर्क’ पानावरील फॉर्म वापरा. केंद्र Instagram, Facebook आणि YouTube वरही आहे.",
    or: "craftkgp.ai.coe@gmail.com ଠିକଣାକୁ ଲେଖନ୍ତୁ, କିମ୍ବା ‘ଯୋଗାଯୋଗ’ ପୃଷ୍ଠାରେ ଥିବା ଫର୍ମ ବ୍ୟବହାର କରନ୍ତୁ। କେନ୍ଦ୍ର Instagram, Facebook ଏବଂ YouTube-ରେ ମଧ୍ୟ ଅଛି।",
    pa: "craftkgp.ai.coe@gmail.com ’ਤੇ ਲਿਖੋ, ਜਾਂ ‘ਸੰਪਰਕ’ ਪੰਨੇ ’ਤੇ ਦਿੱਤਾ ਫ਼ਾਰਮ ਵਰਤੋ। ਕੇਂਦਰ Instagram, Facebook ਅਤੇ YouTube ’ਤੇ ਵੀ ਹੈ।",
    sd: "craftkgp.ai.coe@gmail.com تي لکو، يا “رابطو” صفحي تي ڏنل فارم استعمال ڪريو. مرڪز Instagram، Facebook ۽ YouTube تي به آهي.",
    ta: "craftkgp.ai.coe@gmail.com என்ற முகவரிக்கு எழுதுங்கள், அல்லது ‘தொடர்பு கொள்ள’ பக்கத்தில் உள்ள படிவத்தைப் பயன்படுத்துங்கள். மையம் Instagram, Facebook, YouTube ஆகியவற்றிலும் உள்ளது.",
    te: "craftkgp.ai.coe@gmail.com చిరునామాకు రాయండి, లేదా ‘సంప్రదించండి’ పేజీలోని ఫారాన్ని ఉపయోగించండి. కేంద్రం Instagram, Facebook, YouTube వేదికలపై కూడా ఉంది.",
    ur: "craftkgp.ai.coe@gmail.com پر لکھیں، یا ’رابطہ‘ کے صفحے پر دیا گیا فارم استعمال کریں۔ مرکز Instagram، Facebook اور YouTube پر بھی موجود ہے۔"
  },
  "Where can I read the Centre's reports?": {
    gu: "હું કેન્દ્રના અહેવાલો ક્યાં વાંચી શકું?",
    kn: "ಕೇಂದ್ರದ ವರದಿಗಳನ್ನು ನಾನು ಎಲ್ಲಿ ಓದಬಹುದು?",
    ks: "بہٕ کتہِ ہیٚکہٕ مرکزٕچہِ رپورٹہٕ پٔرِتھ؟",
    ml: "കേന്ദ്രത്തിന്റെ റിപ്പോർട്ടുകൾ എവിടെ വായിക്കാം?",
    mr: "केंद्राचे अहवाल कुठे वाचता येतील?",
    or: "କେନ୍ଦ୍ରର ପ୍ରତିବେଦନ କେଉଁଠି ପଢ଼ିହେବ?",
    pa: "ਕੇਂਦਰ ਦੀਆਂ ਰਿਪੋਰਟਾਂ ਕਿੱਥੇ ਪੜ੍ਹੀਆਂ ਜਾ ਸਕਦੀਆਂ ਹਨ?",
    sd: "مرڪز جون رپورٽون ڪٿي پڙهي سگھجن ٿيون؟",
    ta: "மையத்தின் அறிக்கைகளை நான் எங்கே வாசிக்கலாம்?",
    te: "కేంద్రం నివేదికలను నేను ఎక్కడ చదవవచ్చు?",
    ur: "مرکز کی رپورٹیں کہاں پڑھی جا سکتی ہیں؟"
  },
  "Under Research, on the Publications page, which lists the workshop reports, booklets and the Centre's other publications.": {
    gu: "‘સંશોધન’ હેઠળ, ‘પ્રકાશનો’ પૃષ્ઠ પર, જેમાં કાર્યશાળાના અહેવાલો, પુસ્તિકાઓ અને કેન્દ્રનાં અન્ય પ્રકાશનો સૂચિબદ્ધ છે.",
    kn: "‘ಸಂಶೋಧನೆ’ ಅಡಿಯಲ್ಲಿರುವ ‘ಪ್ರಕಟಣೆಗಳು’ ಪುಟದಲ್ಲಿ; ಅಲ್ಲಿ ಕಾರ್ಯಾಗಾರದ ವರದಿಗಳು, ಕಿರುಹೊತ್ತಿಗೆಗಳು ಮತ್ತು ಕೇಂದ್ರದ ಇತರ ಪ್ರಕಟಣೆಗಳ ಪಟ್ಟಿ ಇದೆ.",
    ks: "“تحقیق” تحت، “مطبوعات” صفس پؠٹھ، یتھ منٛز ورکشاپ رپورٹہٕ، کتابچہٕ تہٕ مرکزٕچہِ باقی مطبوعات درٕج چھِ۔",
    ml: "‘ഗവേഷണം’ എന്ന ഭാഗത്തിനു കീഴിലുള്ള ‘പ്രസിദ്ധീകരണങ്ങൾ’ പേജിൽ; ശിൽപശാലാ റിപ്പോർട്ടുകൾ, കൈപ്പുസ്തകങ്ങൾ, കേന്ദ്രത്തിന്റെ മറ്റു പ്രസിദ്ധീകരണങ്ങൾ എന്നിവ അവിടെ പട്ടികപ്പെടുത്തിയിട്ടുണ്ട്.",
    mr: "‘संशोधन’ अंतर्गत, ‘प्रकाशने’ पानावर; तेथे कार्यशाळांचे अहवाल, पुस्तिका आणि केंद्राची इतर प्रकाशने सूचीबद्ध आहेत.",
    or: "‘ଗବେଷଣା’ ଅଧୀନରେ, ‘ପ୍ରକାଶନ’ ପୃଷ୍ଠାରେ, ଯେଉଁଠାରେ କର୍ମଶାଳା ପ୍ରତିବେଦନ, ପୁସ୍ତିକା ଏବଂ କେନ୍ଦ୍ରର ଅନ୍ୟାନ୍ୟ ପ୍ରକାଶନ ତାଲିକାଭୁକ୍ତ ଅଛି।",
    pa: "‘ਖੋਜ’ ਦੇ ਅਧੀਨ, ‘ਪ੍ਰਕਾਸ਼ਨ’ ਪੰਨੇ ’ਤੇ, ਜਿੱਥੇ ਵਰਕਸ਼ਾਪ ਰਿਪੋਰਟਾਂ, ਕਿਤਾਬਚੇ ਅਤੇ ਕੇਂਦਰ ਦੇ ਹੋਰ ਪ੍ਰਕਾਸ਼ਨ ਸੂਚੀਬੱਧ ਹਨ।",
    sd: "“تحقيق” هيٺ، “اشاعتون” صفحي تي، جنهن ۾ ورڪشاپن جون رپورٽون، ڪتابڙا ۽ مرڪز جون ٻيون اشاعتون درج آهن.",
    ta: "‘ஆராய்ச்சி’ பிரிவின் கீழ் உள்ள ‘வெளியீடுகள்’ பக்கத்தில்; அங்கே பயிலரங்கு அறிக்கைகள், சிறு கையேடுகள், மையத்தின் பிற வெளியீடுகள் ஆகியவை பட்டியலிடப்பட்டுள்ளன.",
    te: "‘పరిశోధన’ కింద, ‘ప్రచురణలు’ పేజీలో; కార్యశాల నివేదికలు, కరదీపికలు, కేంద్రం ఇతర ప్రచురణల జాబితా అక్కడ ఉంది.",
    ur: "’تحقیق‘ کے تحت، ’مطبوعات‘ کے صفحے پر، جہاں ورکشاپ کی رپورٹیں، کتابچے اور مرکز کی دیگر مطبوعات درج ہیں۔"
  },
  "Get in touch": {
    gu: "સંપર્ક કરો",
    kn: "ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ",
    ks: "رٲبطہٕ کٔرِو",
    ml: "ഞങ്ങളെ ബന്ധപ്പെടുക",
    mr: "संपर्क साधा",
    or: "ଯୋଗାଯୋଗ କରନ୍ତୁ",
    pa: "ਸੰਪਰਕ ਕਰੋ",
    sd: "رابطو ڪريو",
    ta: "எங்களைத் தொடர்பு கொள்ளுங்கள்",
    te: "మమ్మల్ని సంప్రదించండి",
    ur: "رابطہ کریں"
  },
  "General enquiries, collaboration proposals, press and admissions.": {
    gu: "સામાન્ય પૂછપરછ, સહયોગના પ્રસ્તાવો, પ્રેસ અને પ્રવેશ.",
    kn: "ಸಾಮಾನ್ಯ ವಿಚಾರಣೆಗಳು, ಸಹಯೋಗದ ಪ್ರಸ್ತಾವನೆಗಳು, ಪತ್ರಿಕಾ ಮಾಧ್ಯಮ ಮತ್ತು ಪ್ರವೇಶಾತಿ.",
    ks: "عام سوالات، اشتراک خٲطرٕ تجویزٕ، پریس تہٕ داخلہٕ۔",
    ml: "പൊതു അന്വേഷണങ്ങൾ, സഹകരണ നിർദേശങ്ങൾ, പത്രങ്ങൾ, പ്രവേശനം.",
    mr: "सामान्य चौकशी, सहयोगाचे प्रस्ताव, प्रेस आणि प्रवेश.",
    or: "ସାଧାରଣ ପଚାରଉଚାର, ସହଯୋଗ ପ୍ରସ୍ତାବ, ପ୍ରେସ୍ ଏବଂ ନାମଲେଖା।",
    pa: "ਆਮ ਪੁੱਛਗਿੱਛ, ਸਹਿਯੋਗ ਦੇ ਪ੍ਰਸਤਾਵ, ਪ੍ਰੈੱਸ ਅਤੇ ਦਾਖ਼ਲੇ।",
    sd: "عام پڇا ڳاڇا، گڏيل ڪم جون تجويزون، پريس ۽ داخلا.",
    ta: "பொது வினவல்கள், கூட்டுப்பணிக்கான முன்மொழிவுகள், பத்திரிகை, மாணவர் சேர்க்கை.",
    te: "సాధారణ విచారణలు, సహకార ప్రతిపాదనలు, పత్రికలు, ప్రవేశాలు.",
    ur: "عمومی استفسارات، اشتراک کی تجاویز، پریس اور داخلہ۔"
  },
  "Send a message": {
    gu: "સંદેશ મોકલો",
    kn: "ಸಂದೇಶ ಕಳುಹಿಸಿ",
    ks: "پٲغام سوزِو",
    ml: "സന്ദേശം അയയ്ക്കുക",
    mr: "संदेश पाठवा",
    or: "ବାର୍ତ୍ତା ପଠାନ୍ତୁ",
    pa: "ਸੁਨੇਹਾ ਭੇਜੋ",
    sd: "پيغام موڪليو",
    ta: "செய்தி அனுப்புக",
    te: "సందేశం పంపండి",
    ur: "پیغام بھیجیں"
  },
  "Enquiries about collaboration, fieldwork access, teaching and the use of archive material all begin here. Say which it is and include enough detail for us to send it to the right person.": {
    gu: "સહયોગ, ક્ષેત્રકાર્ય માટેની પહોંચ, અધ્યાપન અને સંગ્રહની સામગ્રીના ઉપયોગ વિશેની બધી પૂછપરછ અહીંથી શરૂ થાય છે. તે કઈ બાબત વિશે છે તે જણાવો, અને એટલી વિગત આપો કે અમે તેને યોગ્ય વ્યક્તિ સુધી પહોંચાડી શકીએ.",
    kn: "ಸಹಯೋಗ, ಕ್ಷೇತ್ರಕಾರ್ಯಕ್ಕೆ ಪ್ರವೇಶಾವಕಾಶ, ಬೋಧನೆ ಮತ್ತು ಸಂಗ್ರಹದ ಸಾಮಗ್ರಿಯ ಬಳಕೆಗೆ ಸಂಬಂಧಿಸಿದ ಎಲ್ಲ ವಿಚಾರಣೆಗಳು ಇಲ್ಲಿಂದಲೇ ಆರಂಭವಾಗುತ್ತವೆ. ಅದು ಇವುಗಳಲ್ಲಿ ಯಾವುದು ಎಂದು ತಿಳಿಸಿ, ಮತ್ತು ನಾವು ಅದನ್ನು ಸರಿಯಾದ ವ್ಯಕ್ತಿಗೆ ತಲುಪಿಸಲು ಸಾಕಾಗುವಷ್ಟು ವಿವರಗಳನ್ನು ನೀಡಿ.",
    ks: "اشتراک، فیلڈ ورکس تام رسٲئی، تدریس تہٕ ذخیرُک مواد استعمال کرنس متعلق سٲری سوالات چھِ یتہِ پؠٹھٕ شروع گژھان۔ ونِو زِ یِمن منٛزٕ کُس چھُ، تہٕ کٲفی تفصیل کٔرِو شٲمل، تاکہِ أسؠ ہیٚکو یہِ صحیح شخصس تام سوٗزِتھ۔",
    ml: "സഹകരണം, ഫീൽഡ് പഠനത്തിനുള്ള ആക്സസ്, അധ്യാപനം, ശേഖരത്തിലെ സാമഗ്രികളുടെ ഉപയോഗം എന്നിവയെക്കുറിച്ചുള്ള അന്വേഷണങ്ങളെല്ലാം ഇവിടെനിന്നാണ് ആരംഭിക്കുന്നത്. ഏതു വിഷയമാണെന്നു വ്യക്തമാക്കുക, അതു ശരിയായ വ്യക്തിക്ക് അയച്ചുകൊടുക്കാൻ ഞങ്ങൾക്കു കഴിയുന്നത്ര വിശദാംശങ്ങളും ചേർക്കുക.",
    mr: "सहयोग, क्षेत्रकार्यासाठी प्रवेश, अध्यापन आणि संग्रहातील साहित्याचा वापर यांविषयीच्या सर्व चौकशींची सुरुवात येथून होते. आपली चौकशी यांपैकी कशाविषयी आहे ते सांगा, आणि आम्हाला ती योग्य व्यक्तीकडे पाठवता यावी इतका तपशील द्या.",
    or: "ସହଯୋଗ, କ୍ଷେତ୍ର-ଅଧ୍ୟୟନରେ ଅଂଶଗ୍ରହଣ, ଶିକ୍ଷାଦାନ ଏବଂ ସଂଗ୍ରହର ସାମଗ୍ରୀ ବ୍ୟବହାର ବିଷୟରେ ସମସ୍ତ ପଚାରଉଚାର ଏଠାରୁ ଆରମ୍ଭ ହୁଏ। ଆପଣଙ୍କ ପଚାରଉଚାର କେଉଁ ବିଷୟରେ, ତାହା ଜଣାନ୍ତୁ ଏବଂ ଏତିକି ବିବରଣୀ ଦିଅନ୍ତୁ, ଯାହାଦ୍ୱାରା ଆମେ ତାହାକୁ ଠିକ୍ ବ୍ୟକ୍ତିଙ୍କ ପାଖକୁ ପଠାଇପାରିବୁ।",
    pa: "ਸਹਿਯੋਗ, ਫ਼ੀਲਡ ਦੇ ਕੰਮ ਤੱਕ ਪਹੁੰਚ, ਪੜ੍ਹਾਉਣ ਅਤੇ ਪੁਰਾਲੇਖ ਦੀ ਸਮੱਗਰੀ ਦੀ ਵਰਤੋਂ ਬਾਰੇ ਸਾਰੀਆਂ ਪੁੱਛਗਿੱਛਾਂ ਇੱਥੋਂ ਸ਼ੁਰੂ ਹੁੰਦੀਆਂ ਹਨ। ਦੱਸੋ ਕਿ ਇਹ ਕਿਸ ਬਾਰੇ ਹੈ ਅਤੇ ਇੰਨਾ ਵੇਰਵਾ ਦਿਓ ਕਿ ਅਸੀਂ ਇਸ ਨੂੰ ਸਹੀ ਵਿਅਕਤੀ ਤੱਕ ਭੇਜ ਸਕੀਏ।",
    sd: "گڏيل ڪم، ميداني ڪم تائين رسائي، تدريس ۽ ذخيري جي مواد جي استعمال بابت سڀ پڇا ڳاڇا هتان ئي شروع ٿئي ٿي. ٻڌايو ته اها ڪهڙي ڳالهه بابت آهي، ۽ ايترو تفصيل ڏيو جو اسين ان کي صحيح ماڻهوءَ تائين موڪلي سگھون.",
    ta: "கூட்டுப்பணி, களப்பணிக்கான அணுகல், கற்பித்தல், களஞ்சியத்தின் தகவல் பொருட்களைப் பயன்படுத்துதல் ஆகியவை பற்றிய வினவல்கள் அனைத்தும் இங்கேயே தொடங்குகின்றன. உங்கள் வினவல் இவற்றில் எது என்பதைக் குறிப்பிட்டு, அதை உரிய நபருக்கு நாங்கள் அனுப்புவதற்குப் போதுமான விவரங்களைச் சேருங்கள்.",
    te: "సహకారం, క్షేత్ర అధ్యయనానికి ప్రాప్యత, బోధన, భాండాగార సామగ్రి వినియోగం గురించిన విచారణలన్నీ ఇక్కడే ప్రారంభమవుతాయి. మీ విచారణ వీటిలో దేని గురించో తెలియజేసి, దానిని సరైన వ్యక్తికి చేర్చడానికి మాకు సరిపడా వివరాలు ఇవ్వండి.",
    ur: "اشتراک، میدانی کام تک رسائی، تدریس اور ذخیرے کے مواد کے استعمال سے متعلق تمام استفسارات یہیں سے شروع ہوتے ہیں۔ بتائیں کہ یہ ان میں سے کس بارے میں ہے، اور اتنی تفصیل دیں کہ ہم اسے صحیح شخص تک پہنچا سکیں۔"
  },
  "Thank you. Your message has reached us and we will reply by email.": {
    gu: "આભાર. તમારો સંદેશ અમારા સુધી પહોંચી ગયો છે અને અમે ઈમેલ દ્વારા જવાબ આપીશું.",
    kn: "ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ಸಂದೇಶ ನಮ್ಮನ್ನು ತಲುಪಿದೆ; ನಾವು ಇಮೇಲ್ ಮೂಲಕ ಉತ್ತರಿಸುತ್ತೇವೆ.",
    ks: "شُکریہ۔ تُہُنٛد پٲغام گوٚو اسہِ تام، تہٕ أسؠ دِمَو ای میلہِ ذریعہٕ جواب۔",
    ml: "നന്ദി. നിങ്ങളുടെ സന്ദേശം ഞങ്ങൾക്കു ലഭിച്ചു, ഞങ്ങൾ ഇമെയിൽ വഴി മറുപടി നൽകും.",
    mr: "धन्यवाद. आपला संदेश आमच्यापर्यंत पोहोचला आहे आणि आम्ही ईमेलद्वारे उत्तर देऊ.",
    or: "ଧନ୍ୟବାଦ। ଆପଣଙ୍କ ବାର୍ତ୍ତା ଆମ ପାଖରେ ପହଞ୍ଚିଛି ଏବଂ ଆମେ ଇମେଲ ମାଧ୍ୟମରେ ଉତ୍ତର ଦେବୁ।",
    pa: "ਧੰਨਵਾਦ। ਤੁਹਾਡਾ ਸੁਨੇਹਾ ਸਾਡੇ ਤੱਕ ਪਹੁੰਚ ਗਿਆ ਹੈ ਅਤੇ ਅਸੀਂ ਈਮੇਲ ਰਾਹੀਂ ਜਵਾਬ ਦੇਵਾਂਗੇ।",
    sd: "مهرباني. توهان جو پيغام اسان تائين پهچي ويو آهي ۽ اسين اي ميل وسيلي جواب ڏينداسين.",
    ta: "நன்றி. உங்கள் செய்தி எங்களை வந்தடைந்தது; நாங்கள் மின்னஞ்சல் மூலம் பதில் அளிப்போம்.",
    te: "ధన్యవాదాలు. మీ సందేశం మాకు చేరింది; మేము ఈమెయిల్ ద్వారా సమాధానం ఇస్తాం.",
    ur: "شکریہ۔ آپ کا پیغام ہم تک پہنچ گیا ہے اور ہم ای میل سے جواب دیں گے۔"
  },
  "Find us": {
    gu: "અમારું સરનામું",
    kn: "ನಮ್ಮ ವಿಳಾಸ",
    ks: "مرکزُک پتہٕ",
    ml: "ഞങ്ങളുടെ വിലാസം",
    mr: "आमचा पत्ता",
    or: "ଆମର ଠିକଣା",
    pa: "ਸਾਡਾ ਪਤਾ",
    sd: "مرڪز جو پتو",
    ta: "எங்கள் இருப்பிடம்",
    te: "మా చిరునామా",
    ur: "ہمارا پتہ"
  },
  "Science and Technology Behind Craft": {
    gu: "હસ્તકલા પાછળનું વિજ્ઞાન અને ટેકનોલોજી",
    kn: "ಕರಕುಶಲ ಕಲೆಯ ಹಿಂದಿನ ವಿಜ್ಞಾನ ಮತ್ತು ತಂತ್ರಜ್ಞಾನ",
    ks: "دستکٲری پتہٕ کَنہِ سائنس تہٕ ٹیکنالوجی",
    ml: "കരകൗശലത്തിന്റെ പിന്നിലെ ശാസ്ത്രവും സാങ്കേതികവിദ്യയും",
    mr: "हस्तकलेमागील विज्ञान आणि तंत्रज्ञान",
    or: "କାରୁଶିଳ୍ପ ପଛର ବିଜ୍ଞାନ ଏବଂ ପ୍ରଯୁକ୍ତି",
    pa: "ਦਸਤਕਾਰੀ ਦੇ ਪਿੱਛੇ ਦਾ ਵਿਗਿਆਨ ਅਤੇ ਟੈਕਨੋਲੋਜੀ",
    sd: "دستڪاريءَ پويان سائنس ۽ ٽيڪنالاجي",
    ta: "கைவினைக்குப் பின்னால் உள்ள அறிவியல் மற்றும் தொழில்நுட்பம்",
    te: "హస్తకళ వెనుక ఉన్న శాస్త్రం మరియు సాంకేతికత",
    ur: "دستکاری کے پیچھے کی سائنس اور ٹیکنالوجی"
  },
  "Toolkit Research, Assessment and Augmentation": {
    gu: "ટૂલકિટ સંશોધન, મૂલ્યાંકન અને સંવર્ધન",
    kn: "ಟೂಲ್‌ಕಿಟ್ ಸಂಶೋಧನೆ, ಮೌಲ್ಯಮಾಪನ ಮತ್ತು ಸಂವರ್ಧನೆ",
    ks: "ٹول کِٹ تحقیق، تشخیص تہٕ توسیع",
    ml: "ടൂൾകിറ്റ് ഗവേഷണം, വിലയിരുത്തൽ, സംവർധനം",
    mr: "टूलकिट संशोधन, मूल्यमापन आणि संवर्धन",
    or: "ଟୁଲକିଟ ଗବେଷଣା, ମୂଲ୍ୟାଙ୍କନ ଏବଂ ଉନ୍ନତୀକରଣ",
    pa: "ਟੂਲਕਿਟ ਖੋਜ, ਮੁਲਾਂਕਣ ਅਤੇ ਸੰਵਰਧਨ",
    sd: "ٽول ڪٽ جي تحقيق، ڪٿ ۽ واڌارو",
    ta: "கருவித்தொகுப்பு ஆராய்ச்சி, மதிப்பீடு மற்றும் மேம்படுத்தல்",
    te: "టూల్‌కిట్ పరిశోధన, మూల్యాంకనం మరియు సంవర్ధనం",
    ur: "ٹول کٹ کی تحقیق، جائزہ اور تقویت"
  },
  "Craft Process and Traditional Knowledge Documentation": {
    gu: "હસ્તકલા પ્રક્રિયા અને પરંપરાગત જ્ઞાનનું દસ્તાવેજીકરણ",
    kn: "ಕರಕುಶಲ ಪ್ರಕ್ರಿಯೆ ಮತ್ತು ಸಾಂಪ್ರದಾಯಿಕ ಜ್ಞಾನದ ದಾಖಲೀಕರಣ",
    ks: "دستکٲری عمل تہٕ روایتی علمٕچ دستاویز بندی",
    ml: "കരകൗശല പ്രക്രിയയുടെയും പരമ്പരാഗത അറിവിന്റെയും രേഖപ്പെടുത്തൽ",
    mr: "हस्तकला प्रक्रिया आणि पारंपरिक ज्ञानाचे दस्तऐवजीकरण",
    or: "କାରୁଶିଳ୍ପ ପ୍ରକ୍ରିୟା ଏବଂ ପାରମ୍ପରିକ ଜ୍ଞାନର ଲିପିବଦ୍ଧକରଣ",
    pa: "ਦਸਤਕਾਰੀ ਪ੍ਰਕਿਰਿਆ ਅਤੇ ਰਵਾਇਤੀ ਗਿਆਨ ਦਾ ਦਸਤਾਵੇਜ਼ੀਕਰਨ",
    sd: "دستڪاريءَ جي عمل ۽ روايتي علم جي دستاويزسازي",
    ta: "கைவினைச் செயல்முறை மற்றும் பாரம்பரிய அறிவு ஆவணப்படுத்தல்",
    te: "హస్తకళా ప్రక్రియ మరియు సాంప్రదాయ జ్ఞాన డాక్యుమెంటేషన్",
    ur: "دستکاری کے طریقۂ کار اور روایتی علم کی دستاویز بندی"
  },
  "Interviews, demonstrations, field observation and recordings of the whole craft journey, including what artisans know but may not write down.": {
    gu: "મુલાકાતો, નિદર્શનો, ક્ષેત્ર-નિરીક્ષણ અને હસ્તકલાની આખી યાત્રાનાં રેકોર્ડિંગ, જેમાં કારીગરો જે જાણે છે પણ કદાચ લખતા નથી તે પણ સામેલ છે.",
    kn: "ಸಂದರ್ಶನಗಳು, ಪ್ರಾತ್ಯಕ್ಷಿಕೆಗಳು, ಕ್ಷೇತ್ರ ವೀಕ್ಷಣೆ ಮತ್ತು ಕರಕುಶಲ ಕಲೆಯ ಇಡೀ ಪಯಣದ ರೆಕಾರ್ಡಿಂಗ್‌ಗಳು — ಕುಶಲಕರ್ಮಿಗಳಿಗೆ ತಿಳಿದಿದ್ದರೂ ಅವರು ಬರೆದಿಡದೆ ಇರಬಹುದಾದ ಸಂಗತಿಗಳೂ ಸೇರಿದಂತೆ.",
    ks: "انٹرویو، مظاہرٕ، فیلڈ مشاہدٕ تہٕ دستکٲری ہٕنٛدِس پوٗرِس سفرٕچ ریکارڈنگ، یتھ منٛز سُہ تہِ شٲمل چھُ یُس دستکار زانان چھِ مگر شاید لیٚکھِتھ تھاوان نہٕ آسن۔",
    ml: "അഭിമുഖങ്ങൾ, ചെയ്തുകാണിക്കലുകൾ, ഫീൽഡ് നിരീക്ഷണം, കരകൗശലത്തിന്റെ മുഴുവൻ യാത്രയുടെയും റെക്കോർഡിങ്ങുകൾ, കരകൗശല കലാകാരന്മാർക്ക് അറിയാവുന്നതും എന്നാൽ അവർ എഴുതിവച്ചേക്കാത്തതുമായ കാര്യങ്ങൾ ഉൾപ്പെടെ.",
    mr: "मुलाखती, प्रात्यक्षिके, क्षेत्रीय निरीक्षण आणि हस्तकलेच्या संपूर्ण प्रवासाचे रेकॉर्डिंग, ज्यात कारागिरांना जे माहीत असते पण जे ते कदाचित लिहून ठेवत नाहीत, त्याचाही समावेश आहे.",
    or: "ସାକ୍ଷାତକାର, ପ୍ରଦର୍ଶନ, କ୍ଷେତ୍ର ପର୍ଯ୍ୟବେକ୍ଷଣ ଏବଂ କାରୁଶିଳ୍ପର ସମ୍ପୂର୍ଣ୍ଣ ଯାତ୍ରାର ରେକର୍ଡିଂ, କାରିଗରମାନେ ଯାହା ଜାଣନ୍ତି କିନ୍ତୁ ହୁଏତ ଲେଖି ରଖନ୍ତି ନାହିଁ, ତାହା ସମେତ।",
    pa: "ਇੰਟਰਵਿਊ, ਪ੍ਰਦਰਸ਼ਨ, ਫ਼ੀਲਡ ਵਿੱਚ ਨਿਰੀਖਣ ਅਤੇ ਦਸਤਕਾਰੀ ਦੇ ਪੂਰੇ ਸਫ਼ਰ ਦੀਆਂ ਰਿਕਾਰਡਿੰਗਾਂ, ਜਿਨ੍ਹਾਂ ਵਿੱਚ ਉਹ ਵੀ ਸ਼ਾਮਲ ਹੈ ਜੋ ਕਾਰੀਗਰ ਜਾਣਦੇ ਹਨ ਪਰ ਸ਼ਾਇਦ ਲਿਖਦੇ ਨਹੀਂ।",
    sd: "انٽرويو، عملي مظاهرا، ميداني مشاهدو ۽ دستڪاريءَ جي سڄي سفر جون رڪارڊنگون، جن ۾ اهو به شامل آهي جيڪو ڪاريگر ڄاڻن ٿا پر شايد لکي نٿا رکن.",
    ta: "நேர்காணல்கள், செய்முறை விளக்கங்கள், கள அவதானிப்பு, முழுக் கைவினைப் பயணத்தையும் பதிவுசெய்தல் — கைவினைஞர்கள் அறிந்திருந்தும் எழுதி வைக்காமல் இருக்கக்கூடியவை உட்பட.",
    te: "ఇంటర్వ్యూలు, ప్రదర్శనలు, క్షేత్ర పరిశీలన, మొత్తం హస్తకళా ప్రయాణపు రికార్డింగ్‌లు; హస్తకళాకారులకు తెలిసి, వారు బహుశా రాసి ఉంచని విషయాలతో సహా.",
    ur: "انٹرویو، عملی مظاہرے، میدانی مشاہدہ اور دستکاری کے پورے سفر کی ریکارڈنگ، جن میں وہ بھی شامل ہے جو کاریگر جانتے ہیں مگر شاید لکھتے نہیں۔"
  },
  "Artisan claims turned into research questions and tested, to explain old practice and find safe, affordable improvements.": {
    gu: "કારીગરોના દાવાઓને સંશોધન પ્રશ્નોમાં ફેરવીને ચકાસવામાં આવે છે, જેથી જૂની પ્રથાને સમજાવી શકાય અને સલામત, પોસાય તેવા સુધારા શોધી શકાય.",
    kn: "ಹಳೆಯ ಆಚರಣೆಯನ್ನು ವಿವರಿಸಲು ಮತ್ತು ಸುರಕ್ಷಿತವಾದ, ಕೈಗೆಟುಕುವ ವೆಚ್ಚದ ಸುಧಾರಣೆಗಳನ್ನು ಕಂಡುಕೊಳ್ಳಲು, ಕುಶಲಕರ್ಮಿಗಳ ಹೇಳಿಕೆಗಳನ್ನು ಸಂಶೋಧನಾ ಪ್ರಶ್ನೆಗಳಾಗಿ ರೂಪಿಸಿ ಪರೀಕ್ಷಿಸಲಾಗುತ್ತದೆ.",
    ks: "دستکارن ہٕنٛدؠ دعوے تحقیقی سوالن منٛز بدلاونہٕ تہٕ آزماونہٕ آمٕتؠ، تاکہِ پرٛون طریقہٕ واضح گژھِ تہٕ محفوظ، کِفایتی بہتری ژھانٛڈنہٕ یِیہِ۔",
    ml: "പഴയ സമ്പ്രദായം വിശദീകരിക്കാനും സുരക്ഷിതവും താങ്ങാവുന്ന ചെലവുള്ളതുമായ മെച്ചപ്പെടുത്തലുകൾ കണ്ടെത്താനുമായി, കരകൗശല കലാകാരന്മാരുടെ അവകാശവാദങ്ങളെ ഗവേഷണ ചോദ്യങ്ങളാക്കി മാറ്റി പരീക്ഷിക്കുന്നു.",
    mr: "संशोधन प्रश्नांमध्ये रूपांतरित करून तपासलेले कारागिरांचे दावे — जुन्या प्रथेचे स्पष्टीकरण देण्यासाठी आणि सुरक्षित, परवडणाऱ्या सुधारणा शोधण्यासाठी.",
    or: "କାରିଗରଙ୍କ ଦାବିକୁ ଗବେଷଣା ପ୍ରଶ୍ନରେ ପରିଣତ କରି ପରୀକ୍ଷା କରାଯାଏ, ଯାହାଦ୍ୱାରା ପୁରୁଣା ପ୍ରଥାର ବ୍ୟାଖ୍ୟା କରାଯାଇପାରିବ ଏବଂ ସୁରକ୍ଷିତ, ସୁଲଭ ଉନ୍ନତି ଖୋଜାଯାଇପାରିବ।",
    pa: "ਕਾਰੀਗਰਾਂ ਦੇ ਦਾਅਵਿਆਂ ਨੂੰ ਖੋਜ ਦੇ ਸਵਾਲਾਂ ਵਿੱਚ ਬਦਲ ਕੇ ਪਰਖਿਆ ਜਾਂਦਾ ਹੈ, ਤਾਂ ਜੋ ਪੁਰਾਣੀ ਰੀਤ ਦੀ ਵਿਆਖਿਆ ਹੋ ਸਕੇ ਅਤੇ ਸੁਰੱਖਿਅਤ, ਕਿਫ਼ਾਇਤੀ ਸੁਧਾਰ ਲੱਭੇ ਜਾ ਸਕਣ।",
    sd: "ڪاريگرن جون دعوائون، جن کي تحقيقي سوالن ۾ بدلائي جاچيو وڃي ٿو، ته جيئن پراڻي رواج جي وضاحت ٿي سگھي ۽ محفوظ، سستا سڌارا ڳولي سگھجن.",
    ta: "பழைய நடைமுறையை விளக்கவும், பாதுகாப்பான, கட்டுப்படியாகும் மேம்பாடுகளைக் கண்டறியவும், கைவினைஞர்களின் கூற்றுகள் ஆராய்ச்சிக் கேள்விகளாக மாற்றப்பட்டுச் சோதிக்கப்படுகின்றன.",
    te: "పాత ఆచరణను వివరించేందుకు, సురక్షితమైన, తక్కువ ఖర్చుతో కూడిన మెరుగుదలలను కనుగొనేందుకు, హస్తకళాకారుల వాదనలను పరిశోధన ప్రశ్నలుగా మార్చి పరీక్షిస్తారు.",
    ur: "کاریگروں کے دعووں کو تحقیقی سوالات میں ڈھال کر جانچا جاتا ہے، تاکہ پرانے رواج کی وضاحت ہو سکے اور محفوظ، کم خرچ بہتریاں تلاش کی جا سکیں۔"
  },
  "Tools, workspaces and the artisan’s body, studied together, with low-cost prototypes proposed for testing with artisans.": {
    gu: "સાધનો, કાર્યસ્થળો અને કારીગરના શરીરનો એકસાથે અભ્યાસ, અને કારીગરો સાથે પરીક્ષણ માટે પ્રસ્તાવિત ઓછા ખર્ચના પ્રોટોટાઇપ.",
    kn: "ಉಪಕರಣಗಳು, ಕಾರ್ಯಸ್ಥಳಗಳು ಮತ್ತು ಕುಶಲಕರ್ಮಿಯ ದೇಹವನ್ನು ಒಟ್ಟಿಗೆ ಅಧ್ಯಯನ ಮಾಡಲಾಗುತ್ತದೆ, ಜೊತೆಗೆ ಕುಶಲಕರ್ಮಿಗಳೊಂದಿಗೆ ಪರೀಕ್ಷಿಸಲು ಕಡಿಮೆ ವೆಚ್ಚದ ಮೂಲಮಾದರಿಗಳನ್ನು ಪ್ರಸ್ತಾಪಿಸಲಾಗುತ್ತದೆ.",
    ks: "اوزار، کارخانہٕ تہٕ دستکارُک جسم، اکہِ سٟتؠ مطالعہٕ کرنہٕ آمٕتؠ، تہٕ دستکارن سٟتؠ آزماونہٕ خٲطرٕ تجویز کرنہٕ آمٕتؠ کم خرچ پروٹوٹائپ۔",
    ml: "പണിയായുധങ്ങൾ, പണിയിടങ്ങൾ, കരകൗശല കലാകാരന്മാരുടെ ശരീരം എന്നിവ ഒരുമിച്ചു പഠിക്കുന്നു; കരകൗശല കലാകാരന്മാരോടൊപ്പം പരീക്ഷിക്കാനായി കുറഞ്ഞ ചെലവിലുള്ള പ്രോട്ടോടൈപ്പുകൾ നിർദേശിക്കുന്നു.",
    mr: "साधने, कामाच्या जागा आणि कारागिराचे शरीर यांचा एकत्रित अभ्यास, आणि कारागिरांसोबत चाचणी घेण्यासाठी प्रस्तावित कमी खर्चाचे प्रोटोटाइप.",
    or: "ଉପକରଣ, କର୍ମସ୍ଥଳ ଏବଂ କାରିଗରଙ୍କ ଶରୀରର ଏକାଠି ଅଧ୍ୟୟନ, ଏବଂ କାରିଗରଙ୍କ ସହିତ ପରୀକ୍ଷା ପାଇଁ ପ୍ରସ୍ତାବିତ କମ୍ ଖର୍ଚ୍ଚର ପ୍ରୋଟୋଟାଇପ।",
    pa: "ਸੰਦ, ਕਾਰਜ-ਸਥਾਨ ਅਤੇ ਕਾਰੀਗਰ ਦਾ ਸਰੀਰ, ਜਿਨ੍ਹਾਂ ਦਾ ਇਕੱਠਿਆਂ ਅਧਿਐਨ ਕੀਤਾ ਜਾਂਦਾ ਹੈ, ਨਾਲ ਹੀ ਕਾਰੀਗਰਾਂ ਨਾਲ ਪਰਖ ਲਈ ਪ੍ਰਸਤਾਵਿਤ ਘੱਟ ਲਾਗਤ ਵਾਲੇ ਪ੍ਰੋਟੋਟਾਈਪ।",
    sd: "اوزارن، ڪم جي جاين ۽ ڪاريگر جي جسم جو گڏيل اڀياس، ۽ ڪاريگرن سان گڏ جاچ لاءِ تجويز ڪيل گھٽ خرچ وارا پروٽوٽائپ.",
    ta: "கருவிகள், பணியிடங்கள், கைவினைஞரின் உடல் ஆகியவை ஒன்றாக ஆய்வு செய்யப்படுகின்றன; கைவினைஞர்களுடன் சோதிப்பதற்குக் குறைந்த செலவிலான முன்வடிவங்கள் முன்மொழியப்படுகின்றன.",
    te: "సాధనాలు, పని స్థలాలు, హస్తకళాకారుల శరీరం — వీటన్నిటినీ కలిపి అధ్యయనం చేస్తారు; హస్తకళాకారులతో పరీక్షించేందుకు తక్కువ ఖర్చుతో కూడిన ప్రోటోటైప్‌లను ప్రతిపాదిస్తారు.",
    ur: "اوزار، کارگاہیں اور کاریگر کا جسم، جن کا ایک ساتھ مطالعہ کیا جاتا ہے، اور کاریگروں کے ساتھ جانچ کے لیے کم لاگت والے پروٹوٹائپ تجویز کیے جاتے ہیں۔"
  },
  "Toolkit Workshops": {
    gu: "ટૂલકિટ કાર્યશાળાઓ",
    kn: "ಟೂಲ್‌ಕಿಟ್ ಕಾರ್ಯಾಗಾರಗಳು",
    ks: "ٹول کِٹ ورکشاپ",
    ml: "ടൂൾകിറ്റ് ശിൽപശാലകൾ",
    mr: "टूलकिट कार्यशाळा",
    or: "ଟୁଲକିଟ କର୍ମଶାଳା",
    pa: "ਟੂਲਕਿਟ ਵਰਕਸ਼ਾਪਾਂ",
    sd: "ٽول ڪٽ ورڪشاپون",
    ta: "கருவித்தொகுப்புப் பயிலரங்குகள்",
    te: "టూల్‌కిట్ కార్యశాలలు",
    ur: "ٹول کٹ ورکشاپس"
  },
  "Artisans and researchers at IIT Kharagpur working through the tools of their crafts together.": {
    gu: "આઈઆઈટી ખડગપુરમાં સાથે મળીને પોતાની હસ્તકલાઓનાં સાધનોને તપાસતા કારીગરો અને સંશોધકો.",
    kn: "ತಮ್ಮ ಕರಕುಶಲ ಕಲೆಗಳ ಉಪಕರಣಗಳನ್ನು ಜೊತೆಗೂಡಿ ಪರಿಶೀಲಿಸುತ್ತಿರುವ, ಐಐಟಿ ಖರಗ್ಪುರದಲ್ಲಿನ ಕುಶಲಕರ್ಮಿಗಳು ಮತ್ತು ಸಂಶೋಧಕರು.",
    ks: "آئی آئی ٹی کھڑگپورس منٛز دستکار تہٕ محقق، یِم اکہِ سٟتؠ پنٕنین دستکٲرین ہٕنٛدؠ اوزار پرکھان چھِ۔",
    ml: "ഐഐടി ഖരഗ്പുരിൽ, തങ്ങളുടെ കരകൗശലങ്ങളുടെ പണിയായുധങ്ങൾ ഒരുമിച്ചു പരിശോധിക്കുന്ന കരകൗശല കലാകാരന്മാരും ഗവേഷകരും.",
    mr: "आयआयटी खरगपूर येथे कारागीर आणि संशोधक, आपापल्या हस्तकलांची साधने एकत्र तपासताना.",
    or: "ଆଇଆଇଟି ଖଡ଼ଗପୁରରେ କାରିଗର ଏବଂ ଗବେଷକମାନେ ମିଳିତ ଭାବରେ ନିଜ କାରୁଶିଳ୍ପର ଉପକରଣଗୁଡ଼ିକୁ ପରଖୁଛନ୍ତି।",
    pa: "ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਵਿੱਚ ਕਾਰੀਗਰ ਅਤੇ ਖੋਜਕਾਰ, ਮਿਲ ਕੇ ਆਪਣੀਆਂ ਦਸਤਕਾਰੀਆਂ ਦੇ ਸੰਦਾਂ ਨੂੰ ਘੋਖਦੇ ਹੋਏ।",
    sd: "آءِ آءِ ٽي کڙگپور ۾ ڪاريگر ۽ محقق، گڏجي پنهنجين دستڪارين جي اوزارن کي پرکيندي.",
    ta: "கரக்பூர் ஐஐடியில், கைவினைஞர்களும் ஆராய்ச்சியாளர்களும் இணைந்து தங்கள் கைவினைகளின் கருவிகளை ஒவ்வொன்றாக ஆராய்கின்றனர்.",
    te: "ఐఐటీ ఖరగ్‌పూర్‌లో హస్తకళాకారులు, పరిశోధకులు కలిసి తమ హస్తకళల సాధనాలను పరిశీలిస్తున్నారు.",
    ur: "آئی آئی ٹی کھڑگپور میں کاریگر اور محققین، مل کر اپنی دستکاریوں کے اوزاروں کا جائزہ لیتے ہوئے۔"
  },
  "The Toolkit Workshops, Shristi O Anusandhan, bring artisans to IIT Kharagpur to work through their tools with the Centre's researchers; four have been held. The fourth, on stone crafts (12–20 November 2026), brought 10 artisans from 5 traditions to discuss tools and challenges, tool improvements, ecology and waste, and livelihoods and markets, followed by an exhibition. In December it was written up for every tradition and turned into a toolkit recommendation; the fifth workshop follows in February 2027.": {
    gu: "Shristi O Anusandhan નામની ટૂલકિટ કાર્યશાળાઓ કારીગરોને આઈઆઈટી ખડગપુર લાવે છે, જેથી તેઓ કેન્દ્રના સંશોધકો સાથે પોતાનાં સાધનોને તપાસી શકે; અત્યાર સુધી ચાર કાર્યશાળાઓ યોજાઈ છે. પથ્થર હસ્તકલાઓ પરની ચોથી કાર્યશાળા (12–20 નવેમ્બર, 2026) 5 પરંપરાઓના 10 કારીગરોને સાધનો અને પડકારો, સાધનોમાં સુધારા, પરિસ્થિતિવિદ્યા અને કચરો, તથા આજીવિકા અને બજારો વિશે ચર્ચા કરવા લાવી, અને તે પછી એક પ્રદર્શન યોજાયું. ડિસેમ્બરમાં દરેક પરંપરા માટે તેનો અહેવાલ લખવામાં આવ્યો અને તેને ટૂલકિટ ભલામણનું રૂપ આપવામાં આવ્યું; પાંચમી કાર્યશાળા ફેબ્રુઆરી 2027માં યોજાશે.",
    kn: "Shristi O Anusandhan ಎಂಬ ಟೂಲ್‌ಕಿಟ್ ಕಾರ್ಯಾಗಾರಗಳು, ಕೇಂದ್ರದ ಸಂಶೋಧಕರೊಂದಿಗೆ ತಮ್ಮ ಉಪಕರಣಗಳನ್ನು ಪರಿಶೀಲಿಸಲು ಕುಶಲಕರ್ಮಿಗಳನ್ನು ಐಐಟಿ ಖರಗ್ಪುರಕ್ಕೆ ಕರೆತರುತ್ತವೆ; ಇದುವರೆಗೆ ನಾಲ್ಕು ಕಾರ್ಯಾಗಾರಗಳು ನಡೆದಿವೆ. ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಗಳ ಕುರಿತ ನಾಲ್ಕನೆಯ ಕಾರ್ಯಾಗಾರವು (12–20 ನವೆಂಬರ್ 2026) 5 ಸಂಪ್ರದಾಯಗಳ 10 ಕುಶಲಕರ್ಮಿಗಳನ್ನು ಒಟ್ಟುಗೂಡಿಸಿ ಉಪಕರಣಗಳು ಮತ್ತು ಸವಾಲುಗಳು, ಉಪಕರಣಗಳ ಸುಧಾರಣೆ, ಪರಿಸರ ಮತ್ತು ತ್ಯಾಜ್ಯ, ಹಾಗೂ ಜೀವನೋಪಾಯ ಮತ್ತು ಮಾರುಕಟ್ಟೆಗಳ ಕುರಿತು ಚರ್ಚಿಸಿತು; ನಂತರ ಒಂದು ಪ್ರದರ್ಶನ ನಡೆಯಿತು. ಡಿಸೆಂಬರ್‌ನಲ್ಲಿ ಪ್ರತಿಯೊಂದು ಸಂಪ್ರದಾಯಕ್ಕೂ ಅದರ ವರದಿಯನ್ನು ಬರೆದು, ಅದನ್ನು ಒಂದು ಟೂಲ್‌ಕಿಟ್ ಶಿಫಾರಸಾಗಿ ರೂಪಿಸಲಾಯಿತು; ಐದನೆಯ ಕಾರ್ಯಾಗಾರ ಫೆಬ್ರವರಿ 2027ರಲ್ಲಿ ನಡೆಯಲಿದೆ.",
    ks: "ٹول کِٹ ورکشاپ، Shristi O Anusandhan، چھِ دستکار آئی آئی ٹی کھڑگپور تام اَنان، تاکہِ تِم مرکزٕکین محققن سٟتؠ پنٕنؠ اوزار پرکھن؛ وُنی تام چھِ ژور ورکشاپ منعقد کرنہٕ آمٕتؠ۔ پتھر دستکٲری پؠٹھ ژوٗرِمِس ورکشاپس منٛز (⁦12–20⁩ نَوَمبَر 2026) آیہِ 5 روایاتن ہٕنٛدؠ 10 دستکار، یِمو اوزار تہٕ مشکلات، اوزارن منٛز بہتری، ماحولیات تہٕ فضلہٕ، تہٕ روزگار تہٕ بازرن پؠٹھ بحث کٔر، تہٕ امہِ پتہٕ سپز اکھ نمائش۔ دَسَمبَرس منٛز آو امیُک احوال ہر روایتہِ خٲطرٕ لیٚکھنہٕ، تہٕ امہِ پؠٹھٕ آیہِ اکھ ٹول کِٹ سفارش تیار کرنہٕ؛ پانٛژِم ورکشاپ سپدِ فروری 2027 منٛز۔",
    ml: "ടൂൾകിറ്റ് ശിൽപശാലകളായ Shristi O Anusandhan, കേന്ദ്രത്തിലെ ഗവേഷകരോടൊപ്പം തങ്ങളുടെ പണിയായുധങ്ങൾ പരിശോധിക്കാനായി കരകൗശല കലാകാരന്മാരെ ഐഐടി ഖരഗ്പുരിലേക്കു കൊണ്ടുവരുന്നു; ഇതുവരെ നാലെണ്ണം നടന്നു. കല്ലു കൊണ്ടുള്ള കരകൗശലങ്ങളെക്കുറിച്ചുള്ള നാലാമത്തെ ശിൽപശാല (2026 നവംബർ 12–20) 5 പാരമ്പര്യങ്ങളിൽനിന്നുള്ള 10 കരകൗശല കലാകാരന്മാരെ ഒന്നിച്ചുകൊണ്ടുവന്നു; പണിയായുധങ്ങളും വെല്ലുവിളികളും, പണിയായുധങ്ങളിലെ മെച്ചപ്പെടുത്തലുകൾ, പരിസ്ഥിതിയും മാലിന്യവും, ഉപജീവനവും വിപണികളും എന്നിവ അവർ ചർച്ച ചെയ്തു, തുടർന്ന് ഒരു പ്രദർശനവും നടന്നു. ഡിസംബറിൽ ഓരോ പാരമ്പര്യത്തിനുമായി അതിന്റെ വിവരണം എഴുതിത്തയ്യാറാക്കി ഒരു ടൂൾകിറ്റ് ശുപാർശയാക്കി മാറ്റി; അഞ്ചാമത്തെ ശിൽപശാല 2027 ഫെബ്രുവരിയിൽ നടക്കും.",
    mr: "Shristi O Anusandhan या टूलकिट कार्यशाळा कारागिरांना आयआयटी खरगपूर येथे आणतात, जेणेकरून ते केंद्राच्या संशोधकांसोबत आपली साधने तपासू शकतील; आतापर्यंत चार कार्यशाळा झाल्या आहेत. दगडी हस्तकलांवरील चौथ्या कार्यशाळेत (12–20 नोव्हेंबर 2026) 5 परंपरांमधील 10 कारागीर आले आणि त्यांनी साधने आणि आव्हाने, साधनांमधील सुधारणा, परिस्थितिकी आणि कचरा, तसेच उपजीविका आणि बाजारपेठा यांवर चर्चा केली; त्यानंतर एक प्रदर्शन भरले. डिसेंबरमध्ये तिचा वृत्तांत प्रत्येक परंपरेसाठी लिहिला गेला आणि त्याचे रूपांतर टूलकिटच्या शिफारशीत करण्यात आले; पाचवी कार्यशाळा फेब्रुवारी 2027 मध्ये होईल.",
    or: "Shristi O Anusandhan ନାମକ ଟୁଲକିଟ କର୍ମଶାଳାଗୁଡ଼ିକ କାରିଗରମାନଙ୍କୁ ଆଇଆଇଟି ଖଡ଼ଗପୁରକୁ ଆଣେ, ଯେଉଁଠାରେ ସେମାନେ କେନ୍ଦ୍ରର ଗବେଷକଙ୍କ ସହିତ ନିଜ ଉପକରଣଗୁଡ଼ିକୁ ପରଖନ୍ତି; ଏପର୍ଯ୍ୟନ୍ତ ଚାରୋଟି କର୍ମଶାଳା ହୋଇସାରିଛି। ପଥର କାରୁଶିଳ୍ପ ଉପରେ ଚତୁର୍ଥ କର୍ମଶାଳା (ନଭେମ୍ବର 12–20, 2026)ରେ 5ଟି ପରମ୍ପରାର 10 ଜଣ କାରିଗର ଆସି ଉପକରଣ ଓ ଆହ୍ୱାନ, ଉପକରଣର ଉନ୍ନତି, ପରିବେଶ ଓ ବର୍ଜ୍ୟ, ଏବଂ ଜୀବିକା ଓ ବଜାର ବିଷୟରେ ଆଲୋଚନା କରିଥିଲେ, ଯାହା ପରେ ଏକ ପ୍ରଦର୍ଶନୀ ହୋଇଥିଲା। ଡିସେମ୍ବରରେ ପ୍ରତ୍ୟେକ ପରମ୍ପରା ପାଇଁ ଏହାର ବିବରଣୀ ଲେଖାଗଲା ଏବଂ ତାହାକୁ ଏକ ଟୁଲକିଟ ସୁପାରିଶରେ ପରିଣତ କରାଗଲା; ପଞ୍ଚମ କର୍ମଶାଳା ଫେବୃଆରୀ 2027ରେ ହେବ।",
    pa: "ਟੂਲਕਿਟ ਵਰਕਸ਼ਾਪਾਂ, Shristi O Anusandhan, ਕਾਰੀਗਰਾਂ ਨੂੰ ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਲਿਆਉਂਦੀਆਂ ਹਨ, ਤਾਂ ਜੋ ਉਹ ਕੇਂਦਰ ਦੇ ਖੋਜਕਾਰਾਂ ਨਾਲ ਆਪਣੇ ਸੰਦਾਂ ਨੂੰ ਘੋਖ ਸਕਣ; ਹੁਣ ਤੱਕ ਚਾਰ ਵਰਕਸ਼ਾਪਾਂ ਹੋ ਚੁੱਕੀਆਂ ਹਨ। ਪੱਥਰ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ ਬਾਰੇ ਚੌਥੀ ਵਰਕਸ਼ਾਪ (12–20 ਨਵੰਬਰ 2026) ਵਿੱਚ 5 ਪਰੰਪਰਾਵਾਂ ਦੇ 10 ਕਾਰੀਗਰ ਆਏ, ਜਿਨ੍ਹਾਂ ਨੇ ਸੰਦਾਂ ਅਤੇ ਚੁਣੌਤੀਆਂ, ਸੰਦਾਂ ਵਿੱਚ ਸੁਧਾਰ, ਵਾਤਾਵਰਨ ਅਤੇ ਰਹਿੰਦ-ਖੂੰਹਦ, ਅਤੇ ਰੋਜ਼ੀ-ਰੋਟੀ ਅਤੇ ਬਾਜ਼ਾਰਾਂ ਬਾਰੇ ਚਰਚਾ ਕੀਤੀ; ਇਸ ਤੋਂ ਬਾਅਦ ਇੱਕ ਪ੍ਰਦਰਸ਼ਨੀ ਲਗਾਈ ਗਈ। ਦਸੰਬਰ ਵਿੱਚ ਹਰ ਪਰੰਪਰਾ ਲਈ ਇਸ ਦਾ ਵੇਰਵਾ ਲਿਖਿਆ ਗਿਆ ਅਤੇ ਇਸ ਨੂੰ ਇੱਕ ਟੂਲਕਿਟ ਸਿਫ਼ਾਰਸ਼ ਦਾ ਰੂਪ ਦਿੱਤਾ ਗਿਆ; ਪੰਜਵੀਂ ਵਰਕਸ਼ਾਪ ਫ਼ਰਵਰੀ 2027 ਵਿੱਚ ਹੋਵੇਗੀ।",
    sd: "ٽول ڪٽ ورڪشاپون، Shristi O Anusandhan، ڪاريگرن کي آءِ آءِ ٽي کڙگپور وٺي اچن ٿيون ته جيئن اهي مرڪز جي محققن سان گڏ پنهنجن اوزارن کي پرکين؛ اڃا تائين چار ورڪشاپون ٿي چڪيون آهن. پٿر جي دستڪارين تي چوٿين ورڪشاپ (2026 نومبر ⁦12–20⁩) ۾ 5 روايتن جا 10 ڪاريگر آيا، جن اوزارن ۽ چئلينجن، اوزارن ۾ سڌارن، ماحوليات ۽ ڪچري، ۽ روزگار ۽ بازارن تي بحث ڪيو، ۽ ان کان پوءِ هڪ نمائش ٿي. ڊسمبر ۾ ان جو احوال هر روايت لاءِ لکيو ويو ۽ ان کي ٽول ڪٽ جي هڪ سفارش ۾ بدلايو ويو؛ پنجين ورڪشاپ فيبروري 2027 ۾ ٿيندي.",
    ta: "Shristi O Anusandhan எனப்படும் கருவித்தொகுப்புப் பயிலரங்குகள், மையத்தின் ஆராய்ச்சியாளர்களுடன் இணைந்து தங்கள் கருவிகளை ஒவ்வொன்றாக ஆராய்வதற்காகக் கைவினைஞர்களைக் கரக்பூர் ஐஐடிக்கு அழைத்து வருகின்றன; நான்கு பயிலரங்குகள் நடைபெற்றுள்ளன. கல் கைவினைகள் குறித்த நான்காவது பயிலரங்கு (12–20 நவம்பர், 2026), 5 மரபுகளைச் சேர்ந்த 10 கைவினைஞர்களை ஒன்றுகூட்டியது; அவர்கள் கருவிகளும் சவால்களும், கருவி மேம்பாடுகள், சூழலியலும் கழிவும், வாழ்வாதாரங்களும் சந்தைகளும் குறித்து விவாதித்தனர்; அதைத் தொடர்ந்து ஒரு கண்காட்சி நடைபெற்றது. டிசம்பரில், இந்தப் பயிலரங்கு ஒவ்வொரு மரபுக்கும் எழுத்து வடிவில் பதிவு செய்யப்பட்டு, ஒரு கருவித்தொகுப்புப் பரிந்துரையாக மாற்றப்பட்டது; ஐந்தாவது பயிலரங்கு 2027 பிப்ரவரியில் நடைபெறும்.",
    te: "Shristi O Anusandhan అనే టూల్‌కిట్ కార్యశాలలు హస్తకళాకారులను ఐఐటీ ఖరగ్‌పూర్‌కు తీసుకువస్తాయి; అక్కడ వారు కేంద్రం పరిశోధకులతో కలిసి తమ సాధనాలను పరిశీలిస్తారు. ఇప్పటివరకు నాలుగు కార్యశాలలు జరిగాయి. రాతి హస్తకళలపై జరిగిన నాల్గవ కార్యశాల (12–20 నవంబర్, 2026) 5 సంప్రదాయాలకు చెందిన 10 మంది హస్తకళాకారులను ఒకచోటికి చేర్చింది; వారు సాధనాలు మరియు సవాళ్లు, సాధనాల మెరుగుదల, పర్యావరణం మరియు వ్యర్థాలు, జీవనోపాధి మరియు మార్కెట్ల గురించి చర్చించారు; ఆ తర్వాత ఒక ప్రదర్శన జరిగింది. డిసెంబర్‌లో ప్రతి సంప్రదాయానికీ దాని వివరణను రాసి, దానిని ఒక టూల్‌కిట్ సిఫార్సుగా రూపొందించారు; ఐదవ కార్యశాల ఫిబ్రవరి 2027లో జరుగుతుంది.",
    ur: "ٹول کٹ ورکشاپس، Shristi O Anusandhan، کاریگروں کو آئی آئی ٹی کھڑگپور لاتی ہیں تاکہ وہ مرکز کے محققین کے ساتھ اپنے اوزاروں کا جائزہ لیں؛ اب تک چار ورکشاپس ہو چکی ہیں۔ پتھر کی دستکاریوں پر چوتھی ورکشاپ (⁦12–20⁩ نومبر 2026) میں 5 روایات کے 10 کاریگر آئے، جنہوں نے اوزاروں اور مشکلات، اوزاروں میں بہتری، ماحولیات اور فضلے، اور ذرائعِ معاش اور بازاروں پر گفتگو کی؛ اس کے بعد ایک نمائش ہوئی۔ دسمبر میں ہر روایت کے لیے اس کی روداد لکھی گئی اور اسے ٹول کٹ کی ایک سفارش کی شکل دی گئی؛ پانچویں ورکشاپ فروری 2027 میں ہوگی۔"
  },
  "Low-cost toolkit prototypes": {
    gu: "ઓછા ખર્ચના ટૂલકિટ પ્રોટોટાઇપ",
    kn: "ಕಡಿಮೆ ವೆಚ್ಚದ ಟೂಲ್‌ಕಿಟ್ ಮೂಲಮಾದರಿಗಳು",
    ks: "کم خرچ ٹول کِٹ پروٹوٹائپ",
    ml: "കുറഞ്ഞ ചെലവിലുള്ള ടൂൾകിറ്റ് പ്രോട്ടോടൈപ്പുകൾ",
    mr: "कमी खर्चाचे टूलकिट प्रोटोटाइप",
    or: "କମ୍ ଖର୍ଚ୍ଚର ଟୁଲକିଟ ପ୍ରୋଟୋଟାଇପ",
    pa: "ਘੱਟ ਲਾਗਤ ਵਾਲੇ ਟੂਲਕਿਟ ਪ੍ਰੋਟੋਟਾਈਪ",
    sd: "گھٽ خرچ وارا ٽول ڪٽ پروٽوٽائپ",
    ta: "குறைந்த செலவிலான கருவித்தொகுப்பு முன்வடிவங்கள்",
    te: "తక్కువ ఖర్చుతో కూడిన టూల్‌కిట్ ప్రోటోటైప్‌లు",
    ur: "کم لاگت والے ٹول کٹ پروٹوٹائپ"
  },
  "Nine low-cost tools from the Toolkit Workshops, two of them now sent to artisans.": {
    gu: "ટૂલકિટ કાર્યશાળાઓમાંથી નીકળેલાં ઓછા ખર્ચનાં નવ સાધનો, જેમાંથી બે હવે કારીગરોને મોકલવામાં આવ્યાં છે.",
    kn: "ಟೂಲ್‌ಕಿಟ್ ಕಾರ್ಯಾಗಾರಗಳಿಂದ ಮೂಡಿದ ಒಂಬತ್ತು ಕಡಿಮೆ ವೆಚ್ಚದ ಉಪಕರಣಗಳು; ಅವುಗಳಲ್ಲಿ ಎರಡನ್ನು ಈಗ ಕುಶಲಕರ್ಮಿಗಳಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.",
    ks: "ٹول کِٹ ورکشاپن ہٕنٛدؠ نَو کم خرچ اوزار، یِمن منٛزٕ زٕ چھِ وُنی دستکارن سوزنہٕ آمٕتؠ۔",
    ml: "ടൂൾകിറ്റ് ശിൽപശാലകളിൽനിന്നുള്ള, കുറഞ്ഞ ചെലവിലുള്ള ഒൻപതു പണിയായുധങ്ങൾ; അവയിൽ രണ്ടെണ്ണം ഇപ്പോൾ കരകൗശല കലാകാരന്മാർക്ക് അയച്ചുകഴിഞ്ഞു.",
    mr: "टूलकिट कार्यशाळांमधून आलेली कमी खर्चाची नऊ साधने; त्यांपैकी दोन आता कारागिरांकडे पाठवली आहेत.",
    or: "ଟୁଲକିଟ କର୍ମଶାଳାରୁ ବାହାରିଥିବା ନଅଟି କମ୍ ଖର୍ଚ୍ଚର ଉପକରଣ, ଯେଉଁଥିରୁ ଦୁଇଟି ଏବେ କାରିଗରଙ୍କ ପାଖକୁ ପଠାଯାଇଛି।",
    pa: "ਟੂਲਕਿਟ ਵਰਕਸ਼ਾਪਾਂ ਤੋਂ ਨਿਕਲੇ ਨੌਂ ਘੱਟ ਲਾਗਤ ਵਾਲੇ ਸੰਦ, ਜਿਨ੍ਹਾਂ ਵਿੱਚੋਂ ਦੋ ਹੁਣ ਕਾਰੀਗਰਾਂ ਨੂੰ ਭੇਜੇ ਜਾ ਚੁੱਕੇ ਹਨ।",
    sd: "ٽول ڪٽ ورڪشاپن مان نڪتل نو گھٽ خرچ وارا اوزار، جن مان ٻه هاڻي ڪاريگرن ڏانهن موڪليا ويا آهن.",
    ta: "கருவித்தொகுப்புப் பயிலரங்குகளிலிருந்து உருவான, குறைந்த செலவிலான ஒன்பது கருவிகள்; அவற்றில் இரண்டு இப்போது கைவினைஞர்களுக்கு அனுப்பப்பட்டுள்ளன.",
    te: "టూల్‌కిట్ కార్యశాలల నుండి వచ్చిన తక్కువ ఖర్చుతో కూడిన తొమ్మిది సాధనాలు; వాటిలో రెండింటిని ఇప్పుడు హస్తకళాకారులకు పంపించారు.",
    ur: "ٹول کٹ ورکشاپس سے نکلے نو کم لاگت اوزار، جن میں سے دو اب کاریگروں کو بھیجے جا چکے ہیں۔"
  },
  "The workshops have produced nine prototypes, from an elevated, angled wooden work table and a semi-automatic wooden spoon forming machine to the OctaSplit bamboo cutter, a guided-plunger clay base former and the FormaCut benchtop mini saw. The clay base former has been delivered to artisans in Ghurni, Nadia, and the OctaSplit cutter has been sent to Bageshwar, Uttarakhand, both by India Post. Artisan-led field testing and feedback come next, then refinement.": {
    gu: "કાર્યશાળાઓમાંથી નવ પ્રોટોટાઇપ તૈયાર થયા છે, લાકડાના ઊંચા, ઢળતા કાર્ય-મેજ અને લાકડાની ચમચીઓ ઘડવાના અર્ધ-સ્વચાલિત મશીનથી લઈને OctaSplit વાંસ કટર, માર્ગદર્શિત પ્લંજરવાળા માટીનો પાયો ઘડવાના સાધન અને મેજ પર રાખીને ચલાવાતી FormaCut નાની કરવત સુધી. માટીનો પાયો ઘડવાનું સાધન ઘૂર્ણી, નદિયાના કારીગરો સુધી પહોંચાડવામાં આવ્યું છે, અને OctaSplit કટર બાગેશ્વર, ઉત્તરાખંડ મોકલવામાં આવ્યું છે, બંને ભારતીય ટપાલ દ્વારા. હવે પછી કારીગરોની આગેવાની હેઠળ ક્ષેત્ર-પરીક્ષણ અને તેમના પ્રતિભાવ આવશે, અને પછી સુધારણા.",
    kn: "ಕಾರ್ಯಾಗಾರಗಳಿಂದ ಒಂಬತ್ತು ಮೂಲಮಾದರಿಗಳು ರೂಪುಗೊಂಡಿವೆ — ಎತ್ತರಿಸಿದ, ಓರೆಯಾಗಿಸಿದ ಮರದ ಕೆಲಸದ ಮೇಜು ಮತ್ತು ಮರದ ಚಮಚಗಳನ್ನು ರೂಪಿಸುವ ಅರೆ-ಸ್ವಯಂಚಾಲಿತ ಯಂತ್ರದಿಂದ ಹಿಡಿದು OctaSplit ಬಿದಿರು ಕತ್ತರಿಸುವ ಸಾಧನ, ಮಾರ್ಗದರ್ಶಿತ ಪ್ಲಂಜರ್ ಬಳಸಿ ಜೇಡಿಮಣ್ಣಿನ ತಳಭಾಗವನ್ನು ರೂಪಿಸುವ ಸಾಧನ ಮತ್ತು ಮೇಜಿನ ಮೇಲಿಟ್ಟು ಬಳಸುವ FormaCut ಕಿರು ಗರಗಸದವರೆಗೆ. ಜೇಡಿಮಣ್ಣಿನ ತಳಭಾಗ ರೂಪಿಸುವ ಸಾಧನವನ್ನು ನಾಡಿಯಾ ಜಿಲ್ಲೆಯ ಘೂರ್ಣಿಯಲ್ಲಿರುವ ಕುಶಲಕರ್ಮಿಗಳಿಗೆ ತಲುಪಿಸಲಾಗಿದೆ, ಮತ್ತು OctaSplit ಕತ್ತರಿಸುವ ಸಾಧನವನ್ನು ಉತ್ತರಾಖಂಡದ ಬಾಗೇಶ್ವರ್‌ಗೆ ಕಳುಹಿಸಲಾಗಿದೆ — ಎರಡನ್ನೂ ಭಾರತೀಯ ಅಂಚೆಯ ಮೂಲಕ. ಮುಂದೆ ಕುಶಲಕರ್ಮಿಗಳ ನೇತೃತ್ವದ ಕ್ಷೇತ್ರ ಪರೀಕ್ಷೆ ಮತ್ತು ಪ್ರತಿಕ್ರಿಯೆ, ನಂತರ ಪರಿಷ್ಕರಣೆ.",
    ks: "ورکشاپن منٛزٕ چھِ نَو پروٹوٹائپ تیار گٔمٕتؠ: لکڑی ہُنٛد اکھ تھوٚد، ترچھہٕ کٲم ٹیبل تہٕ لکڑی ہٕنٛدؠ چمچہٕ بناونٕچ اکھ نیم خودکار مشین پؠٹھٕ ہیٚتھ OctaSplit بانس کٹر، گائیڈڈ پلنجرٕ سٟتؠ مٹی ہٕنٛز بنیاد بناون وول اوزار تہٕ FormaCut بینچ ٹاپ مِنی آرس تام۔ مٹی ہٕنٛز بنیاد بناون وول اوزار چھُ گھُرنی، ندیا منٛز دستکارن تام واتناونہٕ آمُت، تہٕ OctaSplit کٹر چھُ باگیشور، اُتراکھنڈ سوزنہٕ آمُت، دۄشوٕنی ہندوستٲنؠ ڈاکہِ ذریعہٕ۔ امہِ پتہٕ یِیہِ دستکارن ہٕنٛزِ قیادتہِ منٛز فیلڈ آزمائش تہٕ رائے، تہٕ پتہٕ اصلاح۔",
    ml: "ഉയർത്തിയതും ചരിഞ്ഞതുമായ ഒരു തടി പണിമേശ, തടിസ്പൂണുകൾ രൂപപ്പെടുത്തുന്ന ഒരു അർധ-സ്വയംപ്രവർത്തിത യന്ത്രം എന്നിവ മുതൽ OctaSplit മുള കട്ടർ, വഴികാട്ടിയുള്ള പ്ലഞ്ചർ ഉപയോഗിച്ച് കളിമൺ അടിഭാഗം രൂപപ്പെടുത്തുന്ന ഉപകരണം, മേശപ്പുറത്തു വച്ചു പ്രവർത്തിപ്പിക്കുന്ന FormaCut ചെറിയ അറക്കവാൾ എന്നിവ വരെ, ഒൻപതു പ്രോട്ടോടൈപ്പുകൾ ശിൽപശാലകളിൽനിന്ന് ഉണ്ടായിട്ടുണ്ട്. കളിമൺ അടിഭാഗം രൂപപ്പെടുത്തുന്ന ഉപകരണം നാദിയയിലെ ഘൂർണിയിലുള്ള കരകൗശല കലാകാരന്മാർക്ക് എത്തിച്ചുകൊടുത്തു, OctaSplit കട്ടർ ഉത്തരാഖണ്ഡിലെ ബാഗേശ്വറിലേക്ക് അയച്ചു; രണ്ടും ഇന്ത്യാ പോസ്റ്റ് വഴിയാണ് അയച്ചത്. അടുത്തതായി കരകൗശല കലാകാരന്മാരുടെ നേതൃത്വത്തിലുള്ള ഫീൽഡ് പരീക്ഷണവും അവരുടെ പ്രതികരണവും, തുടർന്ന് പരിഷ്കരണം.",
    mr: "कार्यशाळांमधून नऊ प्रोटोटाइप तयार झाले आहेत — उंचावलेले, तिरके लाकडी कामाचे मेज आणि लाकडी चमचे घडवण्याचे अर्ध-स्वयंचलित यंत्र यांपासून ते OctaSplit बांबू कटर, मार्गदर्शित प्लंजरने मातीचा तळ घडवणारे साधन आणि मेजावर ठेवून चालवायची FormaCut छोटी करवत यांपर्यंत. मातीचा तळ घडवणारे साधन घूर्णी, नदिया येथील कारागिरांपर्यंत पोहोचवले आहे, आणि OctaSplit कटर बागेश्वर, उत्तराखंड येथे पाठवला आहे; दोन्ही भारतीय टपालाने. यानंतर कारागिरांच्या नेतृत्वाखाली क्षेत्रीय चाचणी आणि अभिप्राय, आणि मग परिष्करण.",
    or: "କର୍ମଶାଳାଗୁଡ଼ିକରୁ ନଅଟି ପ୍ରୋଟୋଟାଇପ ତିଆରି ହୋଇଛି — କାଠର ଏକ ଉଚ୍ଚ, ଢାଲୁ କାର୍ଯ୍ୟ-ଟେବୁଲ ଏବଂ କାଠ ଚାମଚ ଗଢ଼ିବାର ଏକ ଅର୍ଦ୍ଧ-ସ୍ୱୟଂଚାଳିତ ଯନ୍ତ୍ରଠାରୁ ଆରମ୍ଭ କରି OctaSplit ବାଉଁଶ କଟର, ନିର୍ଦ୍ଦେଶିତ ପ୍ଲଞ୍ଜରରେ ମାଟିର ଆଧାର ଗଢ଼ିବା ଉପକରଣ ଏବଂ ଟେବୁଲ ଉପରେ ରଖି ଚଳାଯାଉଥିବା FormaCut ଛୋଟ କରତ ପର୍ଯ୍ୟନ୍ତ। ମାଟିର ଆଧାର ଗଢ଼ିବା ଉପକରଣଟି ଘୂର୍ଣ୍ଣି, ନଦିଆର କାରିଗରଙ୍କ ପାଖରେ ପହଞ୍ଚାଇ ଦିଆଯାଇଛି, ଏବଂ OctaSplit କଟରଟି ବାଗେଶ୍ୱର, ଉତ୍ତରାଖଣ୍ଡକୁ ପଠାଯାଇଛି, ଉଭୟ ଭାରତୀୟ ଡାକ ସେବା ମାଧ୍ୟମରେ। ଏହା ପରେ କାରିଗରଙ୍କ ନେତୃତ୍ୱରେ କ୍ଷେତ୍ର-ପରୀକ୍ଷଣ ଓ ମତାମତ, ତା’ପରେ ପରିମାର୍ଜନ।",
    pa: "ਵਰਕਸ਼ਾਪਾਂ ਤੋਂ ਨੌਂ ਪ੍ਰੋਟੋਟਾਈਪ ਬਣੇ ਹਨ — ਲੱਕੜ ਦੇ ਉੱਚੇ, ਢਲਵੇਂ ਕੰਮ-ਮੇਜ਼ ਅਤੇ ਲੱਕੜ ਦੇ ਚਮਚੇ ਘੜਨ ਵਾਲੀ ਅਰਧ-ਸਵੈਚਾਲਿਤ ਮਸ਼ੀਨ ਤੋਂ ਲੈ ਕੇ OctaSplit ਬਾਂਸ ਕਟਰ, ਨਿਰਦੇਸ਼ਿਤ ਪਲੰਜਰ ਨਾਲ ਮਿੱਟੀ ਦਾ ਆਧਾਰ ਘੜਨ ਵਾਲੇ ਸੰਦ ਅਤੇ ਮੇਜ਼ ’ਤੇ ਰੱਖ ਕੇ ਚਲਾਈ ਜਾਣ ਵਾਲੀ FormaCut ਛੋਟੀ ਆਰੀ ਤੱਕ। ਮਿੱਟੀ ਦਾ ਆਧਾਰ ਘੜਨ ਵਾਲਾ ਸੰਦ ਨਾਦੀਆ ਦੇ ਘੂਰਣੀ ਦੇ ਕਾਰੀਗਰਾਂ ਤੱਕ ਪਹੁੰਚਾ ਦਿੱਤਾ ਗਿਆ ਹੈ, ਅਤੇ OctaSplit ਕਟਰ ਉਤਰਾਖੰਡ ਦੇ ਬਾਗੇਸ਼ਵਰ ਭੇਜਿਆ ਗਿਆ ਹੈ, ਦੋਵੇਂ ਇੰਡੀਆ ਪੋਸਟ ਰਾਹੀਂ। ਅੱਗੇ ਕਾਰੀਗਰਾਂ ਦੀ ਅਗਵਾਈ ਵਿੱਚ ਫ਼ੀਲਡ ਪਰਖ ਅਤੇ ਪ੍ਰਤੀਕਿਰਿਆ ਹੋਵੇਗੀ, ਫਿਰ ਸੁਧਾਈ।",
    sd: "ورڪشاپن مان نو پروٽوٽائپ ٺهيا آهن — ڪاٺ جي هڪ اوچي، ترڇي ڪم واري ميز ۽ ڪاٺ جا چمچا گھڙڻ واري هڪ نيم خودڪار مشين کان وٺي OctaSplit بانس ڪٽر، رهنمائي ڪندڙ پلنجر سان مٽيءَ جو بنياد ٺاهيندڙ اوزار ۽ ميز تي رکي هلائڻ واري FormaCut ننڍي آري تائين. مٽيءَ جو بنياد ٺاهيندڙ اوزار گھورڻي، نديا ۾ ڪاريگرن تائين پهچايو ويو آهي، ۽ OctaSplit ڪٽر باگيشور، اتراکنڊ ڏانهن موڪليو ويو آهي — ٻئي ڀارتي ٽپال وسيلي. اڳتي ڪاريگرن جي اڳواڻيءَ ۾ ميداني جاچ ۽ سندن راءِ ٿيندي، پوءِ سڌارو.",
    ta: "உயர்த்தப்பட்ட, சாய்வான மர வேலை மேசை, பாதி தானியங்கி மரக்கரண்டி உருவாக்கும் இயந்திரம் முதல் OctaSplit மூங்கில் வெட்டி, வழிநடத்தப்படும் உலக்கை கொண்ட களிமண் அடித்தள உருவாக்கி, FormaCut மேசைமேல் சிறு ரம்பம் வரை, பயிலரங்குகள் ஒன்பது முன்வடிவங்களை உருவாக்கியுள்ளன. களிமண் அடித்தள உருவாக்கி நதியாவின் குர்னியில் உள்ள கைவினைஞர்களிடம் ஒப்படைக்கப்பட்டுள்ளது; OctaSplit வெட்டி உத்தரகாண்டின் பாகேஸ்வருக்கு அனுப்பப்பட்டுள்ளது — இரண்டும் இந்திய அஞ்சல் மூலம். அடுத்து, கைவினைஞர்கள் தலைமையிலான களச் சோதனையும் பின்னூட்டமும், அதன் பின் செம்மைப்படுத்தலும் நடைபெறும்.",
    te: "కార్యశాలల నుండి తొమ్మిది ప్రోటోటైప్‌లు రూపొందాయి — ఎత్తుగా, వాలుగా ఉండే చెక్క పని బల్ల, చెక్క చెంచాలను రూపొందించే అర్ధ స్వయంచాలక యంత్రం నుండి OctaSplit వెదురు కటర్, మార్గదర్శక ప్లంజర్‌తో మట్టి అడుగు భాగాన్ని రూపొందించే సాధనం, బల్లపై ఉంచి నడిపే FormaCut చిన్న రంపం వరకు. మట్టి అడుగు భాగాన్ని రూపొందించే సాధనాన్ని నదియాలోని ఘూర్ణిలో ఉన్న హస్తకళాకారులకు అందజేశారు; OctaSplit కటర్‌ను ఉత్తరాఖండ్‌లోని బాగేశ్వర్‌కు పంపించారు — రెండూ భారత తపాలా శాఖ ద్వారా. తదుపరి హస్తకళాకారుల నేతృత్వంలో క్షేత్ర పరీక్షలు, వారి అభిప్రాయాలు, ఆ తర్వాత మెరుగుదల ఉంటాయి.",
    ur: "ورکشاپس سے نو پروٹوٹائپ تیار ہوئے ہیں، لکڑی کی ایک اونچی، ترچھی کام کی میز اور لکڑی کے چمچ بنانے کی ایک نیم خودکار مشین سے لے کر OctaSplit بانس کٹر، گائیڈڈ پلنجر سے مٹی کی بنیاد ڈھالنے والے آلے اور میز پر رکھ کر چلائی جانے والی FormaCut چھوٹی آری تک۔ مٹی کی بنیاد ڈھالنے والا آلہ گھورنی، ندیا کے کاریگروں تک پہنچا دیا گیا ہے، اور OctaSplit کٹر باگیشور، اتراکھنڈ بھیجا گیا ہے، دونوں انڈیا پوسٹ کے ذریعے۔ اس کے بعد کاریگروں کی قیادت میں میدانی جانچ اور ان کی آرا ہوں گی، پھر مزید بہتری۔"
  },
  "Passive Elastic Bending Belt": {
    gu: "વાંકા વળવા માટેનો વીજળી વિનાનો સ્થિતિસ્થાપક બેલ્ટ",
    kn: "ಬಾಗುವಾಗ ನೆರವಾಗುವ, ವಿದ್ಯುತ್ ರಹಿತ ಸ್ಥಿತಿಸ್ಥಾಪಕ ಬೆಲ್ಟ್",
    ks: "جھُکِتھ کٲم کرنہٕ خٲطرٕ بجلی ورٲے لچکدار بیلٹ",
    ml: "കുനിയാൻ സഹായിക്കുന്ന, വൈദ്യുതിയില്ലാതെ പ്രവർത്തിക്കുന്ന ഇലാസ്റ്റിക് ബെൽറ്റ്",
    mr: "वाकून काम करण्यासाठी विजेविना चालणारा लवचीक पट्टा",
    or: "ନଇଁ କାମ କରିବା ପାଇଁ ବିଜୁଳି ବିନା ଚାଲୁଥିବା ଇଲାଷ୍ଟିକ ବେଲ୍ଟ",
    pa: "ਝੁਕ ਕੇ ਕੰਮ ਕਰਨ ਲਈ ਬਿਨਾਂ ਬਿਜਲੀ ਵਾਲੀ ਲਚਕੀਲੀ ਬੈਲਟ",
    sd: "جھڪڻ لاءِ بجلي کان سواءِ هلندڙ لچڪدار بيلٽ",
    ta: "ஆற்றல் தேவைப்படாத மீள்விசைக் குனிவுப் பட்டை",
    te: "వంగి పని చేసేందుకు విద్యుత్ అవసరం లేని సాగే బెల్ట్",
    ur: "جھک کر کام کرنے کے لیے بغیر بجلی والی لچکدار بیلٹ"
  },
  "Elastic bands that ease an artisan's lower back while they keep the floor-sitting posture.": {
    gu: "સ્થિતિસ્થાપક પટ્ટીઓ, જે કારીગર જમીન પર બેસવાની મુદ્રા જાળવી રાખે ત્યારે તેની પીઠના નીચેના ભાગને રાહત આપે છે.",
    kn: "ಕುಶಲಕರ್ಮಿಗಳು ನೆಲದ ಮೇಲೆ ಕುಳಿತುಕೊಳ್ಳುವ ಭಂಗಿಯನ್ನು ಉಳಿಸಿಕೊಂಡಿರುವಾಗಲೇ ಅವರ ಕೆಳಬೆನ್ನಿಗೆ ಆರಾಮ ನೀಡುವ ಸ್ಥಿತಿಸ್ಥಾಪಕ ಪಟ್ಟಿಗಳು.",
    ks: "لچکدار پٹہٕ، یِم دستکارٕچہِ پُشتِ ہٕنٛدِس بۄنِمِس حصس آرام دِوان چھِ، ییٚلہِ زمینس پؠٹھ بیہنُک انداز قٲیِم روزان چھُ۔",
    ml: "തറയിലിരിക്കുന്ന ഇരിപ്പുരീതി നിലനിർത്തുമ്പോൾത്തന്നെ കരകൗശല കലാകാരന്മാരുടെ നടുവിന് ആശ്വാസം നൽകുന്ന ഇലാസ്റ്റിക് ബാൻഡുകൾ.",
    mr: "लवचीक पट्ट्या, ज्या जमिनीवर बसण्याची मुद्रा कायम ठेवतानाही कारागिराच्या पाठीच्या खालच्या भागाला आराम देतात.",
    or: "ଇଲାଷ୍ଟିକ ପଟି, ଯାହା ଭୂମିରେ ବସି କାମ କରିବାର ଭଙ୍ଗୀ ବଜାୟ ରଖିଥିବା ବେଳେ କାରିଗରଙ୍କ ପିଠିର ତଳ ଭାଗକୁ ଆରାମ ଦିଏ।",
    pa: "ਲਚਕੀਲੀਆਂ ਪੱਟੀਆਂ, ਜੋ ਜ਼ਮੀਨ ’ਤੇ ਬੈਠਣ ਦੀ ਮੁਦਰਾ ਬਣਾਈ ਰੱਖਦਿਆਂ ਕਾਰੀਗਰ ਦੀ ਪਿੱਠ ਦੇ ਹੇਠਲੇ ਹਿੱਸੇ ਨੂੰ ਆਰਾਮ ਦਿੰਦੀਆਂ ਹਨ।",
    sd: "لچڪدار پٽيون، جيڪي زمين تي ويهڻ جو انداز برقرار رکندي ڪاريگر جي پٺيءَ جي هيٺين حصي کي آرام ڏين ٿيون.",
    ta: "கைவினைஞர் தரையில் அமர்ந்திருக்கும் நிலையைத் தொடரும்போதே, அவரது கீழ்முதுகின் சுமையைக் குறைக்கும் மீள்விசைப் பட்டைகள்.",
    te: "నేలపై కూర్చునే భంగిమను కొనసాగిస్తూనే హస్తకళాకారుల వీపు కింది భాగానికి ఉపశమనం కలిగించే సాగే పట్టీలు.",
    ur: "لچکدار پٹیاں جو زمین پر بیٹھنے کی وضع برقرار رکھتے ہوئے کاریگر کی کمر کے نچلے حصے کو آرام پہنچاتی ہیں۔"
  },
  "The ninth toolkit prototype, from Workshop 4 on stone crafts: elastic bands store and release energy to ease the lower back while the artisan keeps the floor-sitting posture. Prof. Manoj Kumar Mondal conceptualised and developed it from the artisans' feedback, through problem identification, design discussion and prototype development. Less effort in bending, less strain on the back and waist and more comfort in long tasks remain design aims until ergonomic assessment and user testing.": {
    gu: "પથ્થર હસ્તકલાઓ પરની કાર્યશાળા 4માંથી નીકળેલો નવમો ટૂલકિટ પ્રોટોટાઇપ: કારીગર જમીન પર બેસવાની મુદ્રા જાળવી રાખે ત્યારે સ્થિતિસ્થાપક પટ્ટીઓ ઊર્જા સંગ્રહે છે અને છોડે છે, જેથી પીઠના નીચેના ભાગને રાહત મળે. Prof. Manoj Kumar Mondal એ કારીગરોના પ્રતિભાવના આધારે, સમસ્યાની ઓળખ, ડિઝાઇન પરની ચર્ચા અને પ્રોટોટાઇપ વિકાસ દ્વારા, તેની સંકલ્પના કરી અને તેને વિકસાવ્યો. અર્ગોનોમિક મૂલ્યાંકન અને વપરાશકર્તા પરીક્ષણ થાય ત્યાં સુધી, વાંકા વળવામાં ઓછો શ્રમ, પીઠ અને કમર પર ઓછો તાણ અને લાંબાં કામોમાં વધુ આરામ ડિઝાઇનનાં લક્ષ્યો જ રહે છે.",
    kn: "ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಗಳ ಕುರಿತ ಕಾರ್ಯಾಗಾರ 4ರಿಂದ ಮೂಡಿದ ಒಂಬತ್ತನೆಯ ಟೂಲ್‌ಕಿಟ್ ಮೂಲಮಾದರಿ: ಕುಶಲಕರ್ಮಿಗಳು ನೆಲದ ಮೇಲೆ ಕುಳಿತುಕೊಳ್ಳುವ ಭಂಗಿಯನ್ನು ಉಳಿಸಿಕೊಂಡಿರುವಾಗಲೇ ಅವರ ಕೆಳಬೆನ್ನಿಗೆ ಆರಾಮ ನೀಡಲು ಸ್ಥಿತಿಸ್ಥಾಪಕ ಪಟ್ಟಿಗಳು ಶಕ್ತಿಯನ್ನು ಸಂಗ್ರಹಿಸಿ ಬಿಡುಗಡೆ ಮಾಡುತ್ತವೆ. Prof. Manoj Kumar Mondal ಅವರು ಕುಶಲಕರ್ಮಿಗಳ ಪ್ರತಿಕ್ರಿಯೆಯನ್ನು ಆಧರಿಸಿ — ಸಮಸ್ಯೆಯನ್ನು ಗುರುತಿಸುವಿಕೆ, ವಿನ್ಯಾಸದ ಚರ್ಚೆ ಮತ್ತು ಮೂಲಮಾದರಿಯ ಅಭಿವೃದ್ಧಿಯ ಮೂಲಕ — ಇದನ್ನು ಪರಿಕಲ್ಪಿಸಿ ಅಭಿವೃದ್ಧಿಪಡಿಸಿದರು. ಬಾಗುವಾಗ ಕಡಿಮೆ ಶ್ರಮ, ಬೆನ್ನು ಮತ್ತು ಸೊಂಟದ ಮೇಲೆ ಕಡಿಮೆ ಒತ್ತಡ, ಹಾಗೂ ದೀರ್ಘ ಕೆಲಸಗಳಲ್ಲಿ ಹೆಚ್ಚು ಆರಾಮ — ದಕ್ಷತಾಶಾಸ್ತ್ರೀಯ ಮೌಲ್ಯಮಾಪನ ಮತ್ತು ಬಳಕೆದಾರರ ಪರೀಕ್ಷೆ ನಡೆಯುವವರೆಗೆ ಇವು ವಿನ್ಯಾಸದ ಗುರಿಗಳಾಗಿಯೇ ಉಳಿಯುತ್ತವೆ.",
    ks: "پتھر دستکٲری پؠٹھ ورکشاپ 4 منٛزٕ نیرمُت نٔوِم ٹول کِٹ پروٹوٹائپ: لچکدار پٹہٕ چھِ توانٲئی جمع تہٕ خارج کران، تاکہِ ییٚلہِ دستکار زمینس پؠٹھ بیہنُک انداز قٲیِم تھاوِ، تیٚلہِ گژھِ پُشتِ ہٕنٛدِس بۄنِمِس حصس آرام۔ Prof. Manoj Kumar Mondal سٕنٛدِ ذریعہٕ آو یہِ دستکارن ہٕنٛزِ رائے پؠٹھ، مسلن ہٕنٛز نشاندہی، ڈیزائنس پؠٹھ بحث تہٕ پروٹوٹائپ تیاری ہٕنٛدِ ذریعہٕ، تصور کرنہٕ تہٕ تیار کرنہٕ۔ جھُکنس منٛز کم محنت، پُشتِ تہٕ کمرِ پؠٹھ کم زور، تہٕ زیوٗٹھین کامن منٛز زیٛادٕ آرام چھِ ارگونومک تشخیص تہٕ صارف آزمائشہِ تام ڈیزائنٕکؠ مقصد روزان۔",
    ml: "കല്ലു കൊണ്ടുള്ള കരകൗശലങ്ങളെക്കുറിച്ചുള്ള ശിൽപശാല 4-ൽനിന്നുള്ള ഒൻപതാമത്തെ ടൂൾകിറ്റ് പ്രോട്ടോടൈപ്പ്: കരകൗശല കലാകാരന്മാർ തറയിലിരിക്കുന്ന ഇരിപ്പുരീതി നിലനിർത്തുമ്പോൾത്തന്നെ നടുവിന് ആശ്വാസം നൽകാനായി ഇലാസ്റ്റിക് ബാൻഡുകൾ ഊർജം സംഭരിക്കുകയും വിട്ടുകൊടുക്കുകയും ചെയ്യുന്നു. പ്രശ്നം തിരിച്ചറിയൽ, ഡിസൈൻ ചർച്ച, പ്രോട്ടോടൈപ്പ് വികസനം എന്നിവയിലൂടെ, കരകൗശല കലാകാരന്മാരുടെ പ്രതികരണത്തിൽനിന്ന് Prof. Manoj Kumar Mondal ഇതിന് ആശയരൂപം നൽകി വികസിപ്പിച്ചു. കുനിയുമ്പോൾ കുറഞ്ഞ അധ്വാനം, മുതുകിലും അരക്കെട്ടിലും കുറഞ്ഞ ആയാസം, ദീർഘനേരത്തെ ജോലികളിൽ കൂടുതൽ സുഖം എന്നിവ, എർഗണോമിക് വിലയിരുത്തലും ഉപയോക്തൃ പരീക്ഷണവും നടക്കുന്നതുവരെ ഡിസൈൻ ലക്ഷ്യങ്ങളായിത്തന്നെ തുടരുന്നു.",
    mr: "दगडी हस्तकलांवरील कार्यशाळा 4 मधून आलेला नववा टूलकिट प्रोटोटाइप: कारागीर जमिनीवर बसण्याची मुद्रा कायम ठेवत असताना लवचीक पट्ट्या ऊर्जा साठवतात आणि सोडतात, ज्यामुळे पाठीच्या खालच्या भागाला आराम मिळतो. Prof. Manoj Kumar Mondal यांनी कारागिरांच्या अभिप्रायावरून — समस्येची ओळख, डिझाइनवरील चर्चा आणि प्रोटोटाइप विकास यांच्या माध्यमातून — त्याची संकल्पना मांडली आणि तो विकसित केला. वाकताना कमी श्रम, पाठीवर आणि कमरेवर कमी ताण, आणि दीर्घ कामांमध्ये अधिक आराम ही अर्गोनॉमिक मूल्यमापन आणि वापरकर्ता चाचणी होईपर्यंत डिझाइनची उद्दिष्टेच राहतात.",
    or: "ପଥର କାରୁଶିଳ୍ପ ଉପରେ କର୍ମଶାଳା 4ରୁ ବାହାରିଥିବା ନବମ ଟୁଲକିଟ ପ୍ରୋଟୋଟାଇପ: ଇଲାଷ୍ଟିକ ପଟିଗୁଡ଼ିକ ଶକ୍ତି ସଞ୍ଚୟ କରି ପୁଣି ଛାଡ଼ନ୍ତି, ଯାହାଦ୍ୱାରା କାରିଗର ଭୂମିରେ ବସିବା ଭଙ୍ଗୀ ବଜାୟ ରଖିଥିବା ବେଳେ ତାଙ୍କ ପିଠିର ତଳ ଭାଗକୁ ଆରାମ ମିଳେ। Prof. Manoj Kumar Mondal କାରିଗରଙ୍କ ମତାମତରୁ, ସମସ୍ୟା ଚିହ୍ନଟ, ଡିଜାଇନ୍ ଆଲୋଚନା ଏବଂ ପ୍ରୋଟୋଟାଇପ ବିକାଶ ମାଧ୍ୟମରେ ଏହାର ପରିକଳ୍ପନା କରି ଏହାକୁ ବିକଶିତ କରିଥିଲେ। ନଇଁବାରେ କମ୍ ପରିଶ୍ରମ, ପିଠି ଓ କଟିରେ କମ୍ ଚାପ ଏବଂ ଲମ୍ବା କାମରେ ଅଧିକ ଆରାମ — ଏର୍ଗୋନୋମିକ ମୂଲ୍ୟାଙ୍କନ ଏବଂ ବ୍ୟବହାରକାରୀ ପରୀକ୍ଷଣ ନ ହେବା ପର୍ଯ୍ୟନ୍ତ ଏଗୁଡ଼ିକ କେବଳ ଡିଜାଇନ୍ ଲକ୍ଷ୍ୟ।",
    pa: "ਪੱਥਰ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ ਬਾਰੇ ਵਰਕਸ਼ਾਪ 4 ਤੋਂ ਨਿਕਲਿਆ ਨੌਵਾਂ ਟੂਲਕਿਟ ਪ੍ਰੋਟੋਟਾਈਪ: ਲਚਕੀਲੀਆਂ ਪੱਟੀਆਂ ਊਰਜਾ ਸੰਭਾਲਦੀਆਂ ਅਤੇ ਛੱਡਦੀਆਂ ਹਨ, ਜਿਸ ਨਾਲ ਜ਼ਮੀਨ ’ਤੇ ਬੈਠਣ ਦੀ ਮੁਦਰਾ ਬਣਾਈ ਰੱਖਦਿਆਂ ਕਾਰੀਗਰ ਦੀ ਪਿੱਠ ਦੇ ਹੇਠਲੇ ਹਿੱਸੇ ਨੂੰ ਆਰਾਮ ਮਿਲਦਾ ਹੈ। Prof. Manoj Kumar Mondal ਨੇ ਕਾਰੀਗਰਾਂ ਦੀ ਪ੍ਰਤੀਕਿਰਿਆ ਦੇ ਆਧਾਰ ’ਤੇ — ਸਮੱਸਿਆ ਦੀ ਪਛਾਣ, ਡਿਜ਼ਾਈਨ ਬਾਰੇ ਚਰਚਾ ਅਤੇ ਪ੍ਰੋਟੋਟਾਈਪ ਦੇ ਵਿਕਾਸ ਰਾਹੀਂ — ਇਸ ਦਾ ਸੰਕਲਪ ਘੜਿਆ ਅਤੇ ਇਸ ਨੂੰ ਵਿਕਸਿਤ ਕੀਤਾ। ਝੁਕਣ ਵਿੱਚ ਘੱਟ ਮਿਹਨਤ, ਪਿੱਠ ਅਤੇ ਲੱਕ ’ਤੇ ਘੱਟ ਖਿਚਾਅ ਅਤੇ ਲੰਬੇ ਕੰਮਾਂ ਵਿੱਚ ਵੱਧ ਆਰਾਮ — ਅਰਗੋਨੋਮਿਕ ਮੁਲਾਂਕਣ (ergonomic assessment) ਅਤੇ ਵਰਤੋਂਕਾਰ ਪਰਖ ਹੋਣ ਤੱਕ ਇਹ ਡਿਜ਼ਾਈਨ ਦੇ ਟੀਚੇ ਹੀ ਹਨ।",
    sd: "پٿر جي دستڪارين تي ورڪشاپ 4 مان نڪتل نائون ٽول ڪٽ پروٽوٽائپ: لچڪدار پٽيون توانائي گڏ ڪن ٿيون ۽ ڇڏين ٿيون، ته جيئن ڪاريگر جڏهن زمين تي ويهڻ جو انداز برقرار رکي، تڏهن سندس پٺيءَ جي هيٺين حصي کي آرام ملي. Prof. Manoj Kumar Mondal ڪاريگرن جي راءِ جي بنياد تي — مسئلي جي سڃاڻپ، ڊيزائن تي بحث ۽ پروٽوٽائپ جي تياريءَ وسيلي — ان جو تصور ڏنو ۽ ان کي تيار ڪيو. جھڪڻ ۾ گھٽ محنت، پٺيءَ ۽ چيلهه تي گھٽ زور ۽ ڊگھن ڪمن ۾ وڌيڪ آرام — ارگونومڪ ڪٿ ۽ استعمال ڪندڙن سان جاچ ٿيڻ تائين اهي ڊيزائن جا مقصد ئي رهن ٿا.",
    ta: "கல் கைவினைகள் குறித்த பயிலரங்கு 4-இலிருந்து உருவான ஒன்பதாவது கருவித்தொகுப்பு முன்வடிவம்: கைவினைஞர் தரையில் அமர்ந்திருக்கும் நிலையைத் தொடரும்போதே, கீழ்முதுகின் சுமையைக் குறைக்க மீள்விசைப் பட்டைகள் ஆற்றலைச் சேமித்து விடுவிக்கின்றன. சிக்கலைக் கண்டறிதல், வடிவமைப்பு விவாதம், முன்வடிவ உருவாக்கம் ஆகியவற்றின் வழியாக, கைவினைஞர்களின் பின்னூட்டத்தின் அடிப்படையில் பேராசிரியர் Manoj Kumar Mondal இதைக் கருத்துருவாக்கி உருவாக்கினார். குனிவதில் குறைந்த முயற்சி, முதுகிலும் இடுப்பிலும் குறைந்த அழுத்தம், நீண்ட பணிகளில் கூடுதல் வசதி ஆகியவை, பணிச்சூழலியல் மதிப்பீடும் பயனர் சோதனையும் நடைபெறும் வரை வடிவமைப்பு இலக்குகளாகவே உள்ளன.",
    te: "రాతి హస్తకళలపై జరిగిన కార్యశాల 4 నుండి వచ్చిన తొమ్మిదవ టూల్‌కిట్ ప్రోటోటైప్: సాగే పట్టీలు శక్తిని నిల్వ చేసి తిరిగి విడుదల చేస్తాయి; దీనివల్ల హస్తకళాకారులు నేలపై కూర్చునే భంగిమను కొనసాగిస్తూనే వీపు కింది భాగానికి ఉపశమనం లభిస్తుంది. Prof. Manoj Kumar Mondal హస్తకళాకారుల అభిప్రాయాల నుండి — సమస్యను గుర్తించడం, డిజైన్‌పై చర్చ, ప్రోటోటైప్ అభివృద్ధి ద్వారా — దీని భావనను రూపొందించి, అభివృద్ధి చేశారు. వంగడంలో తక్కువ శ్రమ, వీపు మరియు నడుముపై తక్కువ ఒత్తిడి, సుదీర్ఘమైన పనుల్లో ఎక్కువ సౌకర్యం — ఎర్గోనామిక్ మూల్యాంకనం, వినియోగదారుల పరీక్ష జరిగే వరకు ఇవి డిజైన్ లక్ష్యాలు మాత్రమే.",
    ur: "پتھر کی دستکاریوں پر ورکشاپ 4 سے نکلا نواں ٹول کٹ پروٹوٹائپ: لچکدار پٹیاں توانائی جمع کرتی اور چھوڑتی ہیں، جس سے کاریگر کے زمین پر بیٹھنے کی وضع برقرار رکھتے ہوئے اس کی کمر کے نچلے حصے کو آرام ملتا ہے۔ Prof. Manoj Kumar Mondal نے کاریگروں کی آرا کی بنیاد پر، مسئلے کی نشاندہی، ڈیزائن پر گفتگو اور پروٹوٹائپ کی تیاری کے ذریعے، اس کا تصور پیش کیا اور اسے تیار کیا۔ جھکنے میں کم محنت، پیٹھ اور کمر پر کم دباؤ اور طویل کاموں میں زیادہ آرام، ارگونومک جائزے (ergonomic assessment) اور صارفین کی جانچ تک ڈیزائن کے مقاصد ہی ہیں۔"
  },
  "Stone toolkit recommendations": {
    gu: "પથ્થર હસ્તકલાની ટૂલકિટ ભલામણો",
    kn: "ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಗಳಿಗಾಗಿ ಟೂಲ್‌ಕಿಟ್ ಶಿಫಾರಸುಗಳು",
    ks: "پتھر ٹول کِٹ سفارشات",
    ml: "കല്ലു കൊണ്ടുള്ള കരകൗശലങ്ങൾക്കായുള്ള ടൂൾകിറ്റ് ശുപാർശകൾ",
    mr: "दगडी हस्तकलांसाठी टूलकिट शिफारशी",
    or: "ପଥର କାରୁଶିଳ୍ପ ପାଇଁ ଟୁଲକିଟ ସୁପାରିଶ",
    pa: "ਪੱਥਰ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ ਲਈ ਟੂਲਕਿਟ ਸਿਫ਼ਾਰਸ਼ਾਂ",
    sd: "پٿر لاءِ ٽول ڪٽ جون سفارشون",
    ta: "கல் கைவினைகளுக்கான கருவித்தொகுப்புப் பரிந்துரைகள்",
    te: "రాతి హస్తకళల కోసం టూల్‌కిట్ సిఫార్సులు",
    ur: "پتھر کے کام کے لیے ٹول کٹ کی سفارشات"
  },
  "Three tool sets and a safety kit for five stone traditions, set against what artisans pay today.": {
    gu: "પથ્થર હસ્તકલાની પાંચ પરંપરાઓ માટે સાધનોના ત્રણ સેટ અને એક સલામતી કિટ, જેની સરખામણી કારીગરો આજે જે ચૂકવે છે તેની સાથે કરવામાં આવી છે.",
    kn: "ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಯ ಐದು ಸಂಪ್ರದಾಯಗಳಿಗೆ ಮೂರು ಉಪಕರಣ ಸೆಟ್‌ಗಳು ಮತ್ತು ಒಂದು ಸುರಕ್ಷತಾ ಕಿಟ್; ಕುಶಲಕರ್ಮಿಗಳು ಇಂದು ಮಾಡುತ್ತಿರುವ ವೆಚ್ಚದೊಂದಿಗೆ ಹೋಲಿಸಲಾಗಿದೆ.",
    ks: "پانٛژن پتھر روایاتن خٲطرٕ اوزارن ہٕنٛدؠ ترٛےٚ سیٹ تہٕ اکھ حفاظتی کِٹ، اَز دستکار یُس خرچ کران چھِ، تمہِ سٟتؠ مقابلہٕ کٔرِتھ۔",
    ml: "കല്ലു കൊണ്ടുള്ള അഞ്ചു കരകൗശല പാരമ്പര്യങ്ങൾക്കായി മൂന്നു പണിയായുധ സെറ്റുകളും ഒരു സുരക്ഷാ കിറ്റും, കരകൗശല കലാകാരന്മാർ ഇന്നു നൽകുന്ന വിലയുമായി താരതമ്യം ചെയ്ത്.",
    mr: "दगडी हस्तकलांच्या पाच परंपरांसाठी साधनांचे तीन संच आणि एक सुरक्षा किट, कारागीर आज जे पैसे मोजतात त्यांच्याशी तुलना करून.",
    or: "ପାଞ୍ଚଟି ପଥର ପରମ୍ପରା ପାଇଁ ଉପକରଣର ତିନୋଟି ସେଟ୍ ଏବଂ ଏକ ସୁରକ୍ଷା କିଟ, କାରିଗରମାନେ ଆଜି ଯାହା ଖର୍ଚ୍ଚ କରନ୍ତି ତାହା ସହିତ ତୁଳନା କରି।",
    pa: "ਪੱਥਰ ਦੀਆਂ ਪੰਜ ਪਰੰਪਰਾਵਾਂ ਲਈ ਸੰਦਾਂ ਦੇ ਤਿੰਨ ਸੈੱਟ ਅਤੇ ਇੱਕ ਸੁਰੱਖਿਆ ਕਿੱਟ, ਜਿਨ੍ਹਾਂ ਦੀ ਤੁਲਨਾ ਕਾਰੀਗਰਾਂ ਦੇ ਅੱਜ ਦੇ ਖ਼ਰਚ ਨਾਲ ਕੀਤੀ ਗਈ ਹੈ।",
    sd: "پٿر جي پنجن روايتن لاءِ اوزارن جا ٽي سيٽ ۽ هڪ حفاظتي ڪٽ، ان رقم جي ڀيٽ ۾ جيڪا ڪاريگر اڄ ڏين ٿا.",
    ta: "ஐந்து கல் கைவினை மரபுகளுக்கான மூன்று கருவித் தொகுதிகளும் ஒரு பாதுகாப்புச் சாதனத் தொகுப்பும் — கைவினைஞர்கள் இன்று செலவிடும் தொகையுடன் ஒப்பிடப்பட்டவை.",
    te: "ఐదు రాతి హస్తకళా సంప్రదాయాల కోసం మూడు సాధనాల సెట్లు, ఒక భద్రతా కిట్ — హస్తకళాకారులు నేడు చెల్లిస్తున్న దానితో పోల్చినవి.",
    ur: "پتھر کی پانچ روایات کے لیے اوزاروں کے تین سیٹ اور ایک حفاظتی کٹ، جن کا موازنہ کاریگروں کے آج کے خرچ سے کیا گیا ہے۔"
  },
  "Workshop 4 recorded each stone tradition's tools and its main tool problem, from blades that chip in Agra pachchikari to a rotary tool that overheats within an hour in Varanasi's soft-stone jali. The recommendation is Set A for soft stone (₹4,820), Set B for hard stone (₹5,270), Set C for power tools (₹24,049), bought by module, and a safety kit for every tradition, each mapped to the traditions that need it and compared with what artisans pay for their present tools.": {
    gu: "કાર્યશાળા 4એ પથ્થર હસ્તકલાની દરેક પરંપરાનાં સાધનો અને તેની મુખ્ય સાધન-સમસ્યા નોંધી, આગ્રાની પચ્ચીકારીમાં ધાર પરથી તૂટી જતાં પાનાંથી લઈને વારાણસીની નરમ-પથ્થર જાળીમાં એક કલાકની અંદર વધુ પડતું ગરમ થઈ જતા રોટરી સાધન સુધી. ભલામણ આ છે: નરમ પથ્થર માટે સેટ A (₹4,820), કઠણ પથ્થર માટે સેટ B (₹5,270), વીજળીથી ચાલતાં સાધનો માટે સેટ C (₹24,049), જે મોડ્યુલ પ્રમાણે ખરીદાય, અને દરેક પરંપરા માટે એક સલામતી કિટ; દરેકને તેની જરૂર હોય તે પરંપરાઓ સાથે જોડવામાં આવ્યું છે, અને કારીગરો પોતાનાં હાલનાં સાધનો માટે જે ચૂકવે છે તેની સાથે તેની સરખામણી કરવામાં આવી છે.",
    kn: "ಕಾರ್ಯಾಗಾರ 4 ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಯ ಪ್ರತಿಯೊಂದು ಸಂಪ್ರದಾಯದ ಉಪಕರಣಗಳನ್ನು ಮತ್ತು ಅದರ ಮುಖ್ಯ ಉಪಕರಣ ಸಮಸ್ಯೆಯನ್ನು ದಾಖಲಿಸಿತು — ಆಗ್ರಾದ ಪಚ್ಚೀಕಾರಿಯಲ್ಲಿ ಅಂಚು ಒಡೆಯುವ ಬ್ಲೇಡ್‌ಗಳಿಂದ ಹಿಡಿದು ವಾರಾಣಸಿಯ ಮೃದು ಕಲ್ಲಿನ ಜಾಲರಿ ಕೆಲಸದಲ್ಲಿ ಒಂದು ಗಂಟೆಯೊಳಗೆ ಅತಿಯಾಗಿ ಬಿಸಿಯಾಗುವ ರೋಟರಿ ಉಪಕರಣದವರೆಗೆ. ಶಿಫಾರಸು ಹೀಗಿದೆ: ಮೃದು ಕಲ್ಲಿಗೆ ಸೆಟ್ A (₹4,820), ಗಟ್ಟಿ ಕಲ್ಲಿಗೆ ಸೆಟ್ B (₹5,270), ವಿದ್ಯುತ್ ಚಾಲಿತ ಉಪಕರಣಗಳಿಗೆ ಸೆಟ್ C (₹24,049) — ಇವುಗಳನ್ನು ಮಾಡ್ಯೂಲ್‌ವಾರು ಖರೀದಿಸಬೇಕು — ಮತ್ತು ಪ್ರತಿಯೊಂದು ಸಂಪ್ರದಾಯಕ್ಕೂ ಒಂದು ಸುರಕ್ಷತಾ ಕಿಟ್; ಪ್ರತಿಯೊಂದನ್ನೂ ಅದರ ಅಗತ್ಯವಿರುವ ಸಂಪ್ರದಾಯಗಳೊಂದಿಗೆ ಜೋಡಿಸಿ, ಕುಶಲಕರ್ಮಿಗಳು ತಮ್ಮ ಈಗಿನ ಉಪಕರಣಗಳಿಗೆ ಮಾಡುತ್ತಿರುವ ವೆಚ್ಚದೊಂದಿಗೆ ಹೋಲಿಸಲಾಗಿದೆ.",
    ks: "ورکشاپ 4 منٛز آیہِ ہر پتھر روایتہِ ہٕنٛدؠ اوزار تہٕ اوزارن متعلق امیُک اہم مسلہٕ درٕج کرنہٕ، آگرہ پچی کاری منٛز پھٹن وٲلین بلیڈن پؠٹھٕ ہیٚتھ وارانسی نرم پتھر جالی منٛز أکِس گٲنٛٹس اندر زیٛادٕ گرم گژھن وٲلِس روٹری اوزارس تام۔ سفارش چھےٚ یہِ: نرم پتھرس خٲطرٕ سیٹ A (⁦₹4،820⁩)، سخت پتھرس خٲطرٕ سیٹ B (⁦₹5،270⁩)، بجلی سٟتؠ چلن وٲلین اوزارن خٲطرٕ سیٹ C (⁦₹24،049⁩)، یِم ماڈیول مطٲبق خریدنہٕ یِن، تہٕ ہر روایتہِ خٲطرٕ اکھ حفاظتی کِٹ؛ ہر اکھ چھُ تِمن روایاتن سٟتؠ جوڑنہٕ آمُت یِمن امِچ ضرورت چھےٚ، تہٕ تمہِ خرچس سٟتؠ مقابلہٕ کرنہٕ آمُت یُس دستکار پنٕنین موجودٕ اوزارن پؠٹھ کران چھِ۔",
    ml: "ആഗ്രയിലെ പച്ചീകാരിയിൽ അരികു പൊട്ടുന്ന ബ്ലേഡുകൾ മുതൽ വാരാണസിയിലെ മൃദുവായ കല്ലിലെ ജാലിയിൽ ഒരു മണിക്കൂറിനുള്ളിൽ അമിതമായി ചൂടാകുന്ന റോട്ടറി ഉപകരണം വരെ, കല്ലു കൊണ്ടുള്ള ഓരോ കരകൗശല പാരമ്പര്യത്തിന്റെയും പണിയായുധങ്ങളും അതിന്റെ പ്രധാന പണിയായുധ പ്രശ്നവും ശിൽപശാല 4 രേഖപ്പെടുത്തി. ശുപാർശ ഇതാണ്: മൃദുവായ കല്ലിന് സെറ്റ് A (₹4,820), കടുപ്പമുള്ള കല്ലിന് സെറ്റ് B (₹5,270), വൈദ്യുത പണിയായുധങ്ങൾക്ക് സെറ്റ് C (₹24,049), മൊഡ്യൂൾ അനുസരിച്ചു വാങ്ങാവുന്ന രീതിയിൽ, ഒപ്പം ഓരോ പാരമ്പര്യത്തിനും ഒരു സുരക്ഷാ കിറ്റും; ഓരോന്നും അത് ആവശ്യമുള്ള പാരമ്പര്യങ്ങളുമായി ബന്ധിപ്പിച്ചിട്ടുണ്ട്, കരകൗശല കലാകാരന്മാർ ഇപ്പോഴത്തെ പണിയായുധങ്ങൾക്കു നൽകുന്ന വിലയുമായി താരതമ്യം ചെയ്തിട്ടുമുണ്ട്.",
    mr: "कार्यशाळा 4 ने दगडी हस्तकलांच्या प्रत्येक परंपरेची साधने आणि तिची साधनांविषयीची मुख्य समस्या नोंदवली — आग्रा येथील पच्चीकारीत धार तुटणाऱ्या पात्यांपासून ते वाराणसीच्या मऊ दगडी जाळीकामात तासाभरातच अतिशय तापणाऱ्या रोटरी साधनापर्यंत. शिफारस अशी आहे: मऊ दगडासाठी संच A (₹4,820), कठीण दगडासाठी संच B (₹5,270), विजेवर चालणाऱ्या साधनांसाठी संच C (₹24,049), हे संच मॉड्यूलनिहाय खरेदी करायचे, आणि प्रत्येक परंपरेसाठी एक सुरक्षा किट; प्रत्येक संच ज्या परंपरांना त्याची गरज आहे त्यांच्याशी जोडलेला आहे, आणि कारागीर आपल्या सध्याच्या साधनांसाठी जे पैसे मोजतात त्यांच्याशी त्याची तुलना केली आहे.",
    or: "କର୍ମଶାଳା 4 ପ୍ରତ୍ୟେକ ପଥର ପରମ୍ପରାର ଉପକରଣ ଏବଂ ତାହାର ମୁଖ୍ୟ ଉପକରଣ-ସମସ୍ୟା ଲିପିବଦ୍ଧ କଲା — ଆଗ୍ରାର ପଚ୍ଚିକାରୀରେ ଧାର ଭାଙ୍ଗିଯାଉଥିବା ବ୍ଲେଡଠାରୁ ବାରାଣସୀର ନରମ-ପଥର ଜାଲିରେ ଘଣ୍ଟାଏ ଭିତରେ ଅତ୍ୟଧିକ ଗରମ ହୋଇଯାଉଥିବା ରୋଟାରି ଉପକରଣ ପର୍ଯ୍ୟନ୍ତ। ସୁପାରିଶ ହେଲା: ନରମ ପଥର ପାଇଁ ସେଟ୍ A (₹4,820), କଠିନ ପଥର ପାଇଁ ସେଟ୍ B (₹5,270), ବିଦ୍ୟୁତ୍ ଚାଳିତ ଉପକରଣ ପାଇଁ ସେଟ୍ C (₹24,049), ଯାହା ମଡ୍ୟୁଲ ଅନୁସାରେ କିଣାଯିବ, ଏବଂ ପ୍ରତ୍ୟେକ ପରମ୍ପରା ପାଇଁ ଏକ ସୁରକ୍ଷା କିଟ; ପ୍ରତ୍ୟେକଟିକୁ ଯେଉଁ ପରମ୍ପରାର ଆବଶ୍ୟକତା ଅଛି ତାହା ସହିତ ଯୋଡ଼ାଯାଇଛି ଏବଂ କାରିଗରମାନେ ସେମାନଙ୍କ ବର୍ତ୍ତମାନର ଉପକରଣ ପାଇଁ ଯାହା ଦେଉଛନ୍ତି, ତାହା ସହିତ ତୁଳନା କରାଯାଇଛି।",
    pa: "ਵਰਕਸ਼ਾਪ 4 ਨੇ ਪੱਥਰ ਦੀ ਹਰ ਪਰੰਪਰਾ ਦੇ ਸੰਦ ਅਤੇ ਉਸ ਦੀ ਮੁੱਖ ਸੰਦ-ਸਮੱਸਿਆ ਦਰਜ ਕੀਤੀ — ਆਗਰਾ ਦੀ ਪੱਚੀਕਾਰੀ ਵਿੱਚ ਕਿਨਾਰਿਆਂ ਤੋਂ ਭੁਰਨ ਵਾਲੇ ਬਲੇਡਾਂ ਤੋਂ ਲੈ ਕੇ ਵਾਰਾਣਸੀ ਦੀ ਨਰਮ-ਪੱਥਰ ਜਾਲੀ ਵਿੱਚ ਇੱਕ ਘੰਟੇ ਦੇ ਅੰਦਰ ਬਹੁਤ ਗਰਮ ਹੋ ਜਾਣ ਵਾਲੇ ਰੋਟਰੀ ਸੰਦ ਤੱਕ। ਸਿਫ਼ਾਰਸ਼ ਇਹ ਹੈ: ਨਰਮ ਪੱਥਰ ਲਈ ਸੈੱਟ A (₹4,820), ਸਖ਼ਤ ਪੱਥਰ ਲਈ ਸੈੱਟ B (₹5,270), ਬਿਜਲੀ ਦੇ ਸੰਦਾਂ ਲਈ ਸੈੱਟ C (₹24,049), ਜਿਨ੍ਹਾਂ ਨੂੰ ਮਾਡਿਊਲ ਅਨੁਸਾਰ ਖ਼ਰੀਦਿਆ ਜਾਵੇ, ਅਤੇ ਹਰ ਪਰੰਪਰਾ ਲਈ ਇੱਕ ਸੁਰੱਖਿਆ ਕਿੱਟ; ਹਰ ਇੱਕ ਨੂੰ ਉਨ੍ਹਾਂ ਪਰੰਪਰਾਵਾਂ ਨਾਲ ਜੋੜਿਆ ਗਿਆ ਹੈ ਜਿਨ੍ਹਾਂ ਨੂੰ ਉਸ ਦੀ ਲੋੜ ਹੈ, ਅਤੇ ਉਸ ਦੀ ਤੁਲਨਾ ਉਸ ਖ਼ਰਚ ਨਾਲ ਕੀਤੀ ਗਈ ਹੈ ਜੋ ਕਾਰੀਗਰ ਆਪਣੇ ਮੌਜੂਦਾ ਸੰਦਾਂ ’ਤੇ ਕਰਦੇ ਹਨ।",
    sd: "ورڪشاپ 4 پٿر جي هر روايت جا اوزار ۽ ان جي اوزارن جو مکيه مسئلو رڪارڊ ڪيو — آگري جي پچيڪاريءَ ۾ ڪنارن کان ڀڄي پوندڙ بليڊن کان وٺي واراناسيءَ جي نرم پٿر واري ڄاريءَ ۾ هڪ ڪلاڪ اندر حد کان وڌيڪ گرم ٿي ويندڙ روٽري اوزار تائين. سفارش هيءَ آهي: نرم پٿر لاءِ سيٽ A (⁦₹4,820⁩)، سخت پٿر لاءِ سيٽ B (⁦₹5,270⁩)، بجليءَ تي هلندڙ اوزارن لاءِ سيٽ C (⁦₹24,049⁩)، جيڪي ماڊيول مطابق خريد ڪيا وڃن، ۽ هر روايت لاءِ هڪ حفاظتي ڪٽ؛ هر هڪ کي انهن روايتن سان ڳنڍيو ويو آهي جن کي ان جي ضرورت آهي، ۽ ان جي ڀيٽ ان رقم سان ڪئي وئي آهي جيڪا ڪاريگر پنهنجن موجوده اوزارن لاءِ ڏين ٿا.",
    ta: "ஆக்ராவின் பச்சிகாரியில் முனை சிதையும் கத்திகள் முதல், வாரணாசியின் மென்கல் ஜாலியில் ஒரு மணி நேரத்துக்குள் அதிகமாகச் சூடாகும் சுழல் கருவி வரை, ஒவ்வொரு கல் கைவினை மரபின் கருவிகளையும் அதன் முதன்மைக் கருவிச் சிக்கலையும் பயிலரங்கு 4 பதிவு செய்தது. பரிந்துரை இதுதான்: மென்கல்லுக்குத் தொகுதி A (₹4,820), கடினக் கல்லுக்குத் தொகுதி B (₹5,270), மின்கருவிகளுக்குத் தொகுதி C (₹24,049) — இவை கூறு வாரியாக வாங்கப்படும் — மேலும் ஒவ்வொரு மரபுக்கும் ஒரு பாதுகாப்புச் சாதனத் தொகுப்பு; ஒவ்வொன்றும் அது தேவைப்படும் மரபுகளுடன் பொருத்தப்பட்டு, கைவினைஞர்கள் தங்கள் தற்போதைய கருவிகளுக்குச் செலவிடும் தொகையுடன் ஒப்பிடப்பட்டுள்ளது.",
    te: "కార్యశాల 4 ప్రతి రాతి హస్తకళా సంప్రదాయానికి చెందిన సాధనాలను, దాని ప్రధాన సాధన సమస్యను నమోదు చేసింది — ఆగ్రా పచ్చీకారీలో అంచులు విరిగే బ్లేడ్ల నుండి వారణాసి మెత్తటి రాతి జాలీ పనిలో ఒక గంటలోపే బాగా వేడెక్కే రోటరీ సాధనం వరకు. సిఫార్సు ఇది: మెత్తటి రాయి కోసం సెట్ A (₹4,820), గట్టి రాయి కోసం సెట్ B (₹5,270), విద్యుత్ సాధనాల కోసం సెట్ C (₹24,049), వీటిని మాడ్యూల్ వారీగా కొనాలి; అలాగే ప్రతి సంప్రదాయానికీ ఒక భద్రతా కిట్. ప్రతి ఒక్కదానినీ దాని అవసరం ఉన్న సంప్రదాయాలతో జతచేసి, హస్తకళాకారులు ప్రస్తుత సాధనాల కోసం చెల్లిస్తున్న దానితో పోల్చారు.",
    ur: "ورکشاپ 4 نے پتھر کی ہر روایت کے اوزار اور اوزاروں سے متعلق اس کا بنیادی مسئلہ درج کیا، آگرہ کی پچی کاری میں دھار جھڑ جانے والے بلیڈوں سے لے کر وارانسی کی نرم پتھر کی جالی میں ایک گھنٹے کے اندر حد سے زیادہ گرم ہو جانے والے روٹری اوزار تک۔ سفارش یہ ہے: نرم پتھر کے لیے سیٹ A (4,820 روپے)، سخت پتھر کے لیے سیٹ B (5,270 روپے)، بجلی کے اوزاروں کے لیے سیٹ C (24,049 روپے)، جو ماڈیول کے حساب سے خریدے جائیں، اور ہر روایت کے لیے ایک حفاظتی کٹ؛ ہر ایک کو ان روایات سے جوڑا گیا ہے جنہیں اس کی ضرورت ہے، اور اس کا موازنہ اس رقم سے کیا گیا ہے جو کاریگر اپنے موجودہ اوزاروں پر خرچ کرتے ہیں۔"
  },
  "Market and trend signals": {
    gu: "બજાર અને વલણના સંકેતો",
    kn: "ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಪ್ರವೃತ್ತಿ ಸಂಕೇತಗಳು",
    ks: "بازر تہٕ رجحانن ہٕنٛدؠ اشارٕ",
    ml: "വിപണി, പ്രവണതാ സൂചനകൾ",
    mr: "बाजारपेठ आणि कलांचे संकेत",
    or: "ବଜାର ଏବଂ ପ୍ରବଣତାର ସଙ୍କେତ",
    pa: "ਬਾਜ਼ਾਰ ਅਤੇ ਰੁਝਾਨ ਦੇ ਸੰਕੇਤ",
    sd: "بازار ۽ رجحان جا اشارا",
    ta: "சந்தை மற்றும் போக்குச் சமிக்ஞைகள்",
    te: "మార్కెట్ మరియు ధోరణుల సంకేతాలు",
    ur: "بازار اور رجحانات کے اشارے"
  },
  "Reading the craft market jointly from the toolkits, AI-LLM and portal work.": {
    gu: "ટૂલકિટ, એઆઈ-એલએલએમ અને પોર્ટલના કામ દ્વારા સંયુક્ત રીતે હસ્તકલા બજારને સમજવું.",
    kn: "ಟೂಲ್‌ಕಿಟ್‌ಗಳು, ಎಐ-ಎಲ್ಎಲ್ಎಂ ಮತ್ತು ಪೋರ್ಟಲ್ ಕೆಲಸಗಳನ್ನು ಒಟ್ಟುಗೂಡಿಸಿ ಕರಕುಶಲ ಮಾರುಕಟ್ಟೆಯನ್ನು ಅರ್ಥೈಸುವುದು.",
    ks: "ٹول کِٹ، اے آئی-ایل ایل ایم تہٕ پورٹل کامہِ سٟتؠ مِلِتھ دستکٲری بازر سمجھُن۔",
    ml: "ടൂൾകിറ്റുകൾ, എഐ-എൽഎൽഎം, പോർട്ടൽ എന്നീ പ്രവർത്തനങ്ങളെ ഒന്നിച്ചെടുത്ത് കരകൗശല വിപണിയെ വായിക്കുന്നു.",
    mr: "टूलकिट, एआय-एलएलएम आणि पोर्टल या कामांतून एकत्रितपणे हस्तकला बाजारपेठेचा वेध घेणे.",
    or: "ଟୁଲକିଟ, ଏଆଇ-ଏଲଏଲଏମ ଏବଂ ପୋର୍ଟାଲ କାମକୁ ଏକାଠି ନେଇ କାରୁଶିଳ୍ପ ବଜାରକୁ ବୁଝିବା।",
    pa: "ਟੂਲਕਿਟਾਂ, ਏਆਈ-ਐੱਲਐੱਲਐੱਮ ਅਤੇ ਪੋਰਟਲ ਦੇ ਕੰਮ ਤੋਂ ਮਿਲ ਕੇ ਦਸਤਕਾਰੀ ਬਾਜ਼ਾਰ ਨੂੰ ਸਮਝਣਾ।",
    sd: "دستڪاريءَ جي بازار کي ٽول ڪٽن، اي آءِ-ايل ايل ايم ۽ پورٽل جي ڪم مان گڏيل طور پڙهڻ.",
    ta: "கருவித்தொகுப்புகள், செயற்கை நுண்ணறிவு–எல்எல்எம், இணையதளம் ஆகிய பணிகளிலிருந்து ஒருங்கே கைவினைச் சந்தையைப் புரிந்துகொள்ளுதல்.",
    te: "టూల్‌కిట్‌లు, ఏఐ-ఎల్ఎల్ఎం, పోర్టల్ పనులను కలిపి హస్తకళల మార్కెట్‌ను అర్థం చేసుకోవడం.",
    ur: "ٹول کٹس، اے آئی-ایل ایل ایم اور پورٹل کے کام کو ساتھ ملا کر دستکاری کے بازار کو سمجھنا۔"
  },
  "The market is now explored from all three verticals together, through talks by Prof. Priyadarshi Patnaik at the Department of Computer Science and Engineering and at the Rajendra Mishra School of Engineering Entrepreneurship. The signals so far come from 25 DCH design-workshop reports and from the 3D gallery-cum-marketplace with its trend dashboard; designer and partner data from DCH come next.": {
    gu: "હવે ત્રણેય કાર્યધારાઓ તરફથી એકસાથે બજારનું અન્વેષણ થાય છે, કમ્પ્યુટર વિજ્ઞાન અને ઇજનેરી વિભાગમાં તથા Rajendra Mishra School of Engineering Entrepreneurship માં Prof. Priyadarshi Patnaik નાં વ્યાખ્યાનો દ્વારા. અત્યાર સુધીના સંકેતો ડેવલપમેન્ટ કમિશનર (હસ્તકલા)ની કચેરીના 25 ડિઝાઇન-કાર્યશાળા અહેવાલોમાંથી અને વલણ ડેશબોર્ડ ધરાવતા 3ડી ગેલેરી-સહ-બજારમાંથી મળે છે; હવે પછી આ કચેરી પાસેથી ડિઝાઇનરો અને ભાગીદારોનો ડેટા આવશે.",
    kn: "ಈಗ ಮೂರೂ ಕಾರ್ಯಧಾರೆಗಳು ಜೊತೆಗೂಡಿ ಮಾರುಕಟ್ಟೆಯನ್ನು ಅನ್ವೇಷಿಸುತ್ತಿವೆ — ಕಂಪ್ಯೂಟರ್ ವಿಜ್ಞಾನ ಮತ್ತು ಎಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗದಲ್ಲಿ ಹಾಗೂ Rajendra Mishra School of Engineering Entrepreneurship ಸಂಸ್ಥೆಯಲ್ಲಿ Prof. Priyadarshi Patnaik ಅವರು ನೀಡಿದ ಉಪನ್ಯಾಸಗಳ ಮೂಲಕ. ಇದುವರೆಗಿನ ಸಂಕೇತಗಳು ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರ (ಕರಕುಶಲ ವಸ್ತುಗಳು) ಕಚೇರಿಯ 25 ವಿನ್ಯಾಸ ಕಾರ್ಯಾಗಾರ ವರದಿಗಳಿಂದ ಮತ್ತು ಪ್ರವೃತ್ತಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಹೊಂದಿರುವ 3ಡಿ ಗ್ಯಾಲರಿ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ತಾಣದಿಂದ ಬಂದಿವೆ; ಮುಂದೆ ಅದೇ ಕಚೇರಿಯಿಂದ ವಿನ್ಯಾಸಕಾರರ ಮತ್ತು ಪಾಲುದಾರರ ದತ್ತಾಂಶ ಬರಲಿದೆ.",
    ks: "بازر چھُ وُنی سارِنٕے ترٛےن ورٹیکلن پؠٹھٕ اکہِ سٟتؠ دریافت کرنہٕ یِوان، کمپیوٹر سائنس تہٕ انجینئرنگ ہٕنٛدِس شعبس منٛز تہٕ Rajendra Mishra School of Engineering Entrepreneurship منٛز Prof. Priyadarshi Patnaik سٕنٛدین لیکچرن ہٕنٛدِ ذریعہٕ۔ وُنی تام چھِ اشارٕ دفتر ترقیاتی کمشنر (دستکٲری) ہٕنٛدین 25 ڈیزائن ورکشاپ رپورٹن تہٕ رجحان ڈیش بورڈ وٲلِس 3ڈی گیلری-بازرس پؠٹھٕ آمٕتؠ؛ برٛونٛہہ کُن یِیہِ یتھ دفترس پؠٹھٕ ڈیزائنرن تہٕ شراکت دارن ہُنٛد ڈیٹا۔",
    ml: "കമ്പ്യൂട്ടർ ശാസ്ത്ര-എൻജിനീയറിങ് വകുപ്പിലും Rajendra Mishra School of Engineering Entrepreneurship സ്ഥാപനത്തിലും Prof. Priyadarshi Patnaik നടത്തിയ പ്രഭാഷണങ്ങളിലൂടെ, മൂന്നു പ്രവർത്തനധാരകളും ഒന്നിച്ച് ഇപ്പോൾ വിപണിയെ അടുത്തറിയുന്നു. ഇതുവരെയുള്ള സൂചനകൾ കരകൗശല വികസന കമ്മീഷണറുടെ ഓഫീസിന്റെ 25 ഡിസൈൻ ശിൽപശാലാ റിപ്പോർട്ടുകളിൽനിന്നും, പ്രവണതാ ഡാഷ്ബോർഡോടു കൂടിയ 3ഡി ഗാലറി-വിപണിയിടത്തിൽനിന്നുമാണ്; ഈ ഓഫീസിൽനിന്നുള്ള ഡിസൈനർ, പങ്കാളി ഡേറ്റയാണ് അടുത്തതായി വരുന്നത്.",
    mr: "आता तिन्ही कार्यशाखांकडून एकत्रितपणे बाजारपेठेचा शोध घेतला जातो — संगणक विज्ञान आणि अभियांत्रिकी विभागात आणि Rajendra Mishra School of Engineering Entrepreneurship मध्ये Prof. Priyadarshi Patnaik यांनी दिलेल्या व्याख्यानांच्या माध्यमातून. आतापर्यंतचे संकेत विकास आयुक्त (हस्तकला) कार्यालयाच्या 25 डिझाइन-कार्यशाळा अहवालांमधून आणि कल डॅशबोर्ड असलेल्या 3डी दालन-सह-बाजारपेठेतून मिळाले आहेत; यानंतर याच कार्यालयाकडून डिझाइनर आणि भागीदार संस्थांचा डेटा येईल.",
    or: "ବର୍ତ୍ତମାନ ତିନୋଟି ଯାକ କାର୍ଯ୍ୟଧାରା ମିଳିତ ଭାବରେ ବଜାରର ଅନୁସନ୍ଧାନ କରନ୍ତି, କମ୍ପ୍ୟୁଟର ବିଜ୍ଞାନ ଓ ଯାନ୍ତ୍ରିକୀ ବିଭାଗରେ ଏବଂ Rajendra Mishra School of Engineering Entrepreneurship-ରେ Prof. Priyadarshi Patnaik-ଙ୍କ ବକ୍ତୃତା ମାଧ୍ୟମରେ। ଏପର୍ଯ୍ୟନ୍ତ ସଙ୍କେତଗୁଡ଼ିକ ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ କାର୍ଯ୍ୟାଳୟର 25ଟି ଡିଜାଇନ୍-କର୍ମଶାଳା ପ୍ରତିବେଦନରୁ ଏବଂ ପ୍ରବଣତା ଡ୍ୟାସବୋର୍ଡ ଥିବା 3ଡି ଗ୍ୟାଲେରୀ-ତଥା-ବଜାରରୁ ଆସିଛି; ଏହା ପରେ ସେହି କାର୍ଯ୍ୟାଳୟରୁ ଡିଜାଇନର ଏବଂ ସହଯୋଗୀଙ୍କ ତଥ୍ୟ ଆସିବ।",
    pa: "ਹੁਣ ਤਿੰਨਾਂ ਕਾਰਜ-ਧਾਰਾਵਾਂ ਤੋਂ ਮਿਲ ਕੇ ਬਾਜ਼ਾਰ ਦੀ ਪੜਚੋਲ ਕੀਤੀ ਜਾਂਦੀ ਹੈ — ਕੰਪਿਊਟਰ ਸਾਇੰਸ ਅਤੇ ਇੰਜੀਨੀਅਰਿੰਗ ਵਿਭਾਗ ਵਿੱਚ ਅਤੇ Rajendra Mishra School of Engineering Entrepreneurship ਵਿੱਚ Prof. Priyadarshi Patnaik ਦੇ ਭਾਸ਼ਣਾਂ ਰਾਹੀਂ। ਹੁਣ ਤੱਕ ਦੇ ਸੰਕੇਤ ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦਫ਼ਤਰ ਦੀਆਂ 25 ਡਿਜ਼ਾਈਨ-ਵਰਕਸ਼ਾਪ ਰਿਪੋਰਟਾਂ ਤੋਂ ਅਤੇ ਰੁਝਾਨ ਡੈਸ਼ਬੋਰਡ ਵਾਲੀ 3ਡੀ ਗੈਲਰੀ-ਕਮ-ਬਾਜ਼ਾਰ ਤੋਂ ਮਿਲੇ ਹਨ; ਅੱਗੇ ਇਸੇ ਦਫ਼ਤਰ ਤੋਂ ਡਿਜ਼ਾਈਨਰਾਂ ਅਤੇ ਭਾਈਵਾਲਾਂ ਦਾ ਡਾਟਾ ਆਵੇਗਾ।",
    sd: "هاڻي بازار جي ڇنڊڇاڻ ڪم جي ٽنهي سلسلن کان گڏجي ڪئي وڃي ٿي، ڪمپيوٽر سائنس ۽ انجنيئرنگ جي شعبي ۾ ۽ Rajendra Mishra School of Engineering Entrepreneurship ۾ Prof. Priyadarshi Patnaik جي تقريرن وسيلي. اڃا تائين اشارا ترقياتي ڪمشنر (دستڪاري) جي دفتر جي 25 ڊيزائن ورڪشاپن جي رپورٽن مان ۽ رجحان جي ڊيش بورڊ واري 3ڊي گيلري مان مليا آهن، جيڪا بازار به آهي؛ اڳتي ان ئي دفتر مان ڊيزائنرن ۽ ڀائيوارن جي ڊيٽا ايندي.",
    ta: "கணினி அறிவியல் மற்றும் பொறியியல் துறையிலும் Rajendra Mishra School of Engineering Entrepreneurship பள்ளியிலும் பேராசிரியர் Priyadarshi Patnaik ஆற்றிய உரைகள் வழியாக, இப்போது மூன்று பணிப் பிரிவுகளும் இணைந்து சந்தையை ஆராய்கின்றன. இதுவரையிலான சமிக்ஞைகள், வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்) அலுவலகத்தின் 25 வடிவமைப்புப் பயிலரங்கு அறிக்கைகளிலிருந்தும், போக்குத் தகவல் பலகையுடன் கூடிய 3டி காட்சியகம்-சந்தையிடத்திலிருந்தும் வருகின்றன; அடுத்து, அதே அலுவலகத்திடமிருந்து வடிவமைப்பாளர், கூட்டாளர் தரவு வர உள்ளது.",
    te: "ఇప్పుడు మూడు కార్యక్షేత్రాలూ కలిసి మార్కెట్‌ను పరిశీలిస్తున్నాయి — కంప్యూటర్ సైన్స్ మరియు ఇంజినీరింగ్ విభాగంలో, Rajendra Mishra School of Engineering Entrepreneurship సంస్థలో Prof. Priyadarshi Patnaik ఇచ్చిన ప్రసంగాల ద్వారా. ఇప్పటివరకు వచ్చిన సంకేతాలు డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు) కార్యాలయానికి చెందిన 25 డిజైన్ కార్యశాలల నివేదికల నుండి, ధోరణుల డ్యాష్‌బోర్డ్‌తో కూడిన 3డీ గ్యాలరీ మరియు విక్రయ వేదిక నుండి వచ్చాయి; తదుపరి అదే కార్యాలయం నుండి డిజైనర్ల, భాగస్వామ్య సంస్థల డేటా వస్తుంది.",
    ur: "اب کام کے تینوں دھارے مل کر بازار کا جائزہ لیتے ہیں، شعبہ کمپیوٹر سائنس و انجینئرنگ اور Rajendra Mishra School of Engineering Entrepreneurship میں Prof. Priyadarshi Patnaik کے خطابات کے ذریعے۔ اب تک کے اشارے دفتر ترقیاتی کمشنر (دستکاری) کی ڈیزائن ورکشاپس کی 25 رپورٹوں سے اور رجحانات کے ڈیش بورڈ والی 3ڈی گیلری سے ملے ہیں، جو بازار بھی ہے؛ اس کے بعد اسی دفتر سے ڈیزائنروں اور شراکت دار اداروں کا ڈیٹا آئے گا۔"
  },
  "Process documentation of five stone traditions": {
    gu: "પથ્થર હસ્તકલાની પાંચ પરંપરાઓનું પ્રક્રિયા દસ્તાવેજીકરણ",
    kn: "ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಯ ಐದು ಸಂಪ್ರದಾಯಗಳ ಪ್ರಕ್ರಿಯೆ ದಾಖಲೀಕರಣ",
    ks: "پانٛژن پتھر روایاتن ہٕنٛدین عملن ہٕنٛز دستاویز بندی",
    ml: "കല്ലു കൊണ്ടുള്ള അഞ്ചു കരകൗശല പാരമ്പര്യങ്ങളുടെ പ്രക്രിയാ രേഖപ്പെടുത്തൽ",
    mr: "दगडी हस्तकलांच्या पाच परंपरांचे प्रक्रिया दस्तऐवजीकरण",
    or: "ପାଞ୍ଚଟି ପଥର ପରମ୍ପରାର ପ୍ରକ୍ରିୟା ଲିପିବଦ୍ଧକରଣ",
    pa: "ਪੱਥਰ ਦੀਆਂ ਪੰਜ ਪਰੰਪਰਾਵਾਂ ਦਾ ਪ੍ਰਕਿਰਿਆ ਦਸਤਾਵੇਜ਼ੀਕਰਨ",
    sd: "پٿر جي پنجن روايتن جي عمل جي دستاويزسازي",
    ta: "ஐந்து கல் கைவினை மரபுகளின் செயல்முறை ஆவணப்படுத்தல்",
    te: "ఐదు రాతి హస్తకళా సంప్రదాయాల ప్రక్రియ డాక్యుమెంటేషన్",
    ur: "پتھر کی پانچ روایات کے طریقۂ کار کی دستاویز بندی"
  },
  "Five stone traditions recorded step by step, from the block to the finished piece.": {
    gu: "પથ્થર હસ્તકલાની પાંચ પરંપરાઓ, પથ્થરના ખંડથી તૈયાર કૃતિ સુધી, પગલે પગલે નોંધાયેલી.",
    kn: "ಹಂತ ಹಂತವಾಗಿ ದಾಖಲಿಸಲಾದ ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಯ ಐದು ಸಂಪ್ರದಾಯಗಳು — ಶಿಲಾಖಂಡದಿಂದ ಸಿದ್ಧಗೊಂಡ ಕೃತಿಯವರೆಗೆ.",
    ks: "پانٛژھ پتھر روایات، قدم قدم درٕج کرنہٕ آمٕژ، پتھرٕکِس بلاکس پؠٹھٕ ہیٚتھ تیار کامہِ تام۔",
    ml: "കല്ലു കൊണ്ടുള്ള അഞ്ചു കരകൗശല പാരമ്പര്യങ്ങൾ, കല്ലുകട്ട മുതൽ പൂർത്തിയായ സൃഷ്ടി വരെ, ഘട്ടംഘട്ടമായി രേഖപ്പെടുത്തിയിരിക്കുന്നു.",
    mr: "दगडी हस्तकलांच्या पाच परंपरा, टप्प्याटप्प्याने नोंदवलेल्या — दगडी ठोकळ्यापासून तयार कलाकृतीपर्यंत.",
    or: "ପାଞ୍ଚଟି ପଥର ପରମ୍ପରା, ପାହାଚ ପରେ ପାହାଚ ଲିପିବଦ୍ଧ, ପଥର ଖଣ୍ଡରୁ ସମାପ୍ତ କୃତି ପର୍ଯ୍ୟନ୍ତ।",
    pa: "ਪੱਥਰ ਦੀਆਂ ਪੰਜ ਪਰੰਪਰਾਵਾਂ, ਕਦਮ-ਦਰ-ਕਦਮ ਦਰਜ — ਪੱਥਰ ਦੇ ਟੁਕੜੇ ਤੋਂ ਤਿਆਰ ਕਿਰਤ ਤੱਕ।",
    sd: "پٿر جون پنج روايتون، پٿر جي ٽڪري کان تيار شيءِ تائين قدم بقدم رڪارڊ ٿيل.",
    ta: "கல் கட்டியிலிருந்து முடிக்கப்பட்ட படைப்பு வரை, படிப்படியாகப் பதிவு செய்யப்பட்ட ஐந்து கல் கைவினை மரபுகள்.",
    te: "ఐదు రాతి హస్తకళా సంప్రదాయాలను దశలవారీగా నమోదు చేశారు — రాతి దిమ్మె నుండి పూర్తయిన కళాఖండం వరకు.",
    ur: "پتھر کی پانچ روایات، قدم بہ قدم درج — پتھر کے تودے سے تیار فن پارے تک۔"
  },
  "Workshop 4 on stone crafts was written up as one process document for each tradition: its artisans, the stone and its source, the tools, and the making process step by step with photographs. It covers Agra pachchikari (marble inlay), Mysuru stone carving, Odisha stone carving, Mahabalipuram stone sculpture and Varanasi soft-stone jali, whose undercut elephant is carved inside a lattice from a single block. The workshop's records are being added to the Field Repository.": {
    gu: "પથ્થર હસ્તકલાઓ પરની કાર્યશાળા 4નો અહેવાલ દરેક પરંપરા માટે એક પ્રક્રિયા-દસ્તાવેજ તરીકે લખવામાં આવ્યો: તેના કારીગરો, પથ્થર અને તેનો સ્રોત, સાધનો, અને તસવીરો સાથે પગલે પગલે નિર્માણ-પ્રક્રિયા. તેમાં આગ્રાની પચ્ચીકારી (આરસ જડતરકામ), મૈસૂરુની પથ્થર પર કોતરણી, ઓડિશાની પથ્થર પર કોતરણી, મહાબલીપુરમનું પથ્થર શિલ્પ અને વારાણસીની નરમ-પથ્થર જાળીનો સમાવેશ થાય છે, જેનો ચારે બાજુથી છૂટો કોતરેલો હાથી એક જ ખંડમાંથી જાળીની અંદર કોતરવામાં આવે છે. કાર્યશાળાના અભિલેખો ક્ષેત્ર-અભિલેખ ભંડારમાં ઉમેરવામાં આવી રહ્યા છે.",
    kn: "ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಗಳ ಕುರಿತ ಕಾರ್ಯಾಗಾರ 4ರ ವರದಿಯನ್ನು ಪ್ರತಿಯೊಂದು ಸಂಪ್ರದಾಯಕ್ಕೂ ಒಂದು ಪ್ರಕ್ರಿಯೆ ದಸ್ತಾವೇಜಾಗಿ ಬರೆಯಲಾಯಿತು: ಅದರ ಕುಶಲಕರ್ಮಿಗಳು, ಕಲ್ಲು ಮತ್ತು ಅದರ ಮೂಲ, ಉಪಕರಣಗಳು, ಹಾಗೂ ಛಾಯಾಚಿತ್ರಗಳ ಸಹಿತ ಹಂತ ಹಂತದ ತಯಾರಿಕಾ ಪ್ರಕ್ರಿಯೆ. ಇದು ಆಗ್ರಾದ ಪಚ್ಚೀಕಾರಿ (ಅಮೃತಶಿಲೆಯ ಜಡಿತ ಕೆಲಸ), ಮೈಸೂರಿನ ಕಲ್ಲಿನ ಕೆತ್ತನೆ, ಒಡಿಶಾದ ಕಲ್ಲಿನ ಕೆತ್ತನೆ, ಮಹಾಬಲಿಪುರಂನ ಕಲ್ಲಿನ ಶಿಲ್ಪಕಲೆ ಮತ್ತು ವಾರಾಣಸಿಯ ಮೃದು ಕಲ್ಲಿನ ಜಾಲರಿ ಕೆಲಸವನ್ನು ಒಳಗೊಂಡಿದೆ; ವಾರಾಣಸಿಯ ಈ ಕೆಲಸದಲ್ಲಿ, ಸುತ್ತಲೂ ಕೊರೆದು ಪ್ರತ್ಯೇಕಿಸಿದ ಆನೆಯನ್ನು ಒಂದೇ ಶಿಲಾಖಂಡದಿಂದ ಜಾಲರಿಯೊಳಗೆ ಕೆತ್ತಲಾಗುತ್ತದೆ. ಕಾರ್ಯಾಗಾರದ ದಾಖಲೆಗಳನ್ನು ಕ್ಷೇತ್ರ ಭಂಡಾರಕ್ಕೆ ಸೇರಿಸಲಾಗುತ್ತಿದೆ.",
    ks: "پتھر دستکٲری پؠٹھ ورکشاپ 4 ہُنٛد احوال آو ہر روایتہِ خٲطرٕ عملٕچ اکھ دستاویز بٕنِتھ لیٚکھنہٕ: امِکؠ دستکار، پتھر تہٕ امیُک ماخذ، اوزار، تہٕ تصویرن سٟتؠ قدم قدم بناونُک عمل۔ امہِ منٛز چھِ آگرہ پچی کاری (سنگ مرمر جڑٲئی)، میسوٗر پتھر تراشی، اوڈِشا پتھر تراشی، مہابلی پورم پتھر مجسمہٕ سازی تہٕ وارانسی نرم پتھر جالی شٲمل، یَمِچہِ جالی اندر اکٕے بلاکہٕ منٛزٕ انٛدؠ پٔکھؠ آزاد تراشنہٕ آمُت ہوٚس آسان چھُ۔ ورکشاپٕکؠ ریکارڈ چھِ فیلڈ ذخیرس منٛز شٲمل کرنہٕ یِوان۔",
    ml: "കല്ലു കൊണ്ടുള്ള കരകൗശലങ്ങളെക്കുറിച്ചുള്ള ശിൽപശാല 4, ഓരോ പാരമ്പര്യത്തിനും ഓരോ പ്രക്രിയാ പ്രമാണമായി എഴുതിത്തയ്യാറാക്കി: അതിലെ കരകൗശല കലാകാരന്മാർ, കല്ലും അതിന്റെ ഉറവിടവും, പണിയായുധങ്ങൾ, ഫോട്ടോകൾ സഹിതം ഘട്ടംഘട്ടമായുള്ള നിർമാണ പ്രക്രിയ. ആഗ്രയിലെ പച്ചീകാരി (മാർബിളിലെ പതിപ്പുപണി), മൈസൂരുവിലെ കല്ലിലെ കൊത്തുപണി, ഒഡീഷയിലെ കല്ലിലെ കൊത്തുപണി, മഹാബലിപുരത്തെ ശിലാശിൽപകല, വാരാണസിയിലെ മൃദുവായ കല്ലിലെ ജാലി എന്നിവ ഇതിൽ ഉൾപ്പെടുന്നു; ഇവയിൽ അവസാനത്തേതിൽ, എല്ലാ വശത്തുനിന്നും വേർതിരിച്ചു കൊത്തിയ ഒരു ആനയെ ഒരൊറ്റ കല്ലുകട്ടയിൽനിന്ന് ഒരു ജാലിക്കുള്ളിൽ കൊത്തിയെടുക്കുന്നു. ശിൽപശാലയുടെ രേഖകൾ ഫീൽഡ് കലവറയിലേക്കു ചേർത്തുകൊണ്ടിരിക്കുന്നു.",
    mr: "दगडी हस्तकलांवरील कार्यशाळा 4 चा वृत्तांत प्रत्येक परंपरेसाठी एका प्रक्रिया-दस्तऐवजाच्या रूपात लिहिला गेला: तिचे कारागीर, दगड आणि त्याचा स्रोत, साधने, आणि छायाचित्रांसह टप्प्याटप्प्याने निर्मितीची प्रक्रिया. त्यात आग्रा येथील पच्चीकारी (संगमरवरी जडावकाम), म्हैसूरचे दगडावरील कोरीवकाम, ओडिशाचे दगडावरील कोरीवकाम, महाबलिपुरमची दगडी शिल्पकला आणि वाराणसीचे मऊ दगडी जाळीकाम यांचा समावेश आहे; या जाळीकामात जाळीच्या आत, सर्व बाजूंनी मोकळा असा हत्ती एकाच ठोकळ्यातून कोरला जातो. कार्यशाळेच्या नोंदी क्षेत्रीय अभिलेख भांडारात जोडल्या जात आहेत.",
    or: "ପଥର କାରୁଶିଳ୍ପ ଉପରେ କର୍ମଶାଳା 4ର ବିବରଣୀ ପ୍ରତ୍ୟେକ ପରମ୍ପରା ପାଇଁ ଗୋଟିଏ ପ୍ରକ୍ରିୟା-ଦଲିଲ ଭାବରେ ଲେଖାଗଲା: ତାହାର କାରିଗର, ପଥର ଓ ତାହାର ଉତ୍ସ, ଉପକରଣ, ଏବଂ ଆଲୋକଚିତ୍ର ସହିତ ପାହାଚ ପରେ ପାହାଚ ନିର୍ମାଣ ପ୍ରକ୍ରିୟା। ଏଥିରେ ଆଗ୍ରାର ପଚ୍ଚିକାରୀ (ମାର୍ବଲରେ ଜଡ଼ାଉ କାମ), ମହୀଶୂରର ପଥର ଖୋଦେଇ, ଓଡ଼ିଶାର ପଥର ଖୋଦେଇ, ମହାବଳିପୁରମର ପଥର ମୂର୍ତ୍ତିକଳା ଏବଂ ବାରାଣସୀର ନରମ-ପଥର ଜାଲି ଅଛି, ଯେଉଁଥିରେ ଗୋଟିଏ ପଥର ଖଣ୍ଡରୁ ଜାଲି ଭିତରେ ଅଣ୍ଡରକଟ୍ କରି ଖୋଦିତ ଏକ ହାତୀ ତିଆରି ହୁଏ। କର୍ମଶାଳାର ଅଭିଲେଖ କ୍ଷେତ୍ର-ଅଭିଲେଖ ଭଣ୍ଡାରରେ ଯୋଡ଼ାଯାଉଛି।",
    pa: "ਪੱਥਰ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ ਬਾਰੇ ਵਰਕਸ਼ਾਪ 4 ਦਾ ਵੇਰਵਾ ਹਰ ਪਰੰਪਰਾ ਲਈ ਇੱਕ ਪ੍ਰਕਿਰਿਆ-ਦਸਤਾਵੇਜ਼ ਵਜੋਂ ਲਿਖਿਆ ਗਿਆ: ਉਸ ਦੇ ਕਾਰੀਗਰ, ਪੱਥਰ ਅਤੇ ਉਸ ਦਾ ਸਰੋਤ, ਸੰਦ, ਅਤੇ ਤਸਵੀਰਾਂ ਸਮੇਤ ਕਦਮ-ਦਰ-ਕਦਮ ਬਣਾਉਣ ਦੀ ਪ੍ਰਕਿਰਿਆ। ਇਸ ਵਿੱਚ ਆਗਰਾ ਦੀ ਪੱਚੀਕਾਰੀ (ਸੰਗਮਰਮਰ ਦੀ ਜੜਾਈ), ਮੈਸੂਰੂ ਦੀ ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ, ਓਡੀਸ਼ਾ ਦੀ ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ, ਮਹਾਬਲੀਪੁਰਮ ਦੀ ਪੱਥਰ ਮੂਰਤੀਕਲਾ ਅਤੇ ਵਾਰਾਣਸੀ ਦੀ ਨਰਮ-ਪੱਥਰ ਜਾਲੀ ਸ਼ਾਮਲ ਹਨ, ਜਿਸ ਦਾ ਚਾਰੇ ਪਾਸਿਓਂ ਵੱਖ ਕੱਟਿਆ (undercut) ਹਾਥੀ ਪੱਥਰ ਦੇ ਇੱਕੋ ਟੁਕੜੇ ਤੋਂ ਜਾਲੀ ਦੇ ਅੰਦਰ ਤਰਾਸ਼ਿਆ ਜਾਂਦਾ ਹੈ। ਵਰਕਸ਼ਾਪ ਦੇ ਰਿਕਾਰਡ ਫ਼ੀਲਡ ਰਿਕਾਰਡ ਭੰਡਾਰ ਵਿੱਚ ਜੋੜੇ ਜਾ ਰਹੇ ਹਨ।",
    sd: "پٿر جي دستڪارين تي ورڪشاپ 4 جو احوال هر روايت لاءِ عمل جي هڪ دستاويز طور لکيو ويو: ان جا ڪاريگر، پٿر ۽ ان جو ذريعو، اوزار، ۽ تصويرن سميت قدم بقدم ٺاهڻ جو عمل. ان ۾ آگري جي پچيڪاري (سنگ مرمر جي جڙاوت)، ميسورو جي پٿر تراشي، اوڙيشا جي پٿر تراشي، مهابليپورم جي پٿر جي مجسمه سازي ۽ واراناسيءَ جي نرم پٿر واري ڄاري شامل آهن، جنهن جو چوڌاري ڪٽي آزاد ڪيل هاٿي هڪ ئي ٽڪري مان هڪ ڄاريءَ اندر تراشيو ويندو آهي. ورڪشاپ جا رڪارڊ ميداني رڪارڊ جي ڀنڊار ۾ شامل ڪيا پيا وڃن.",
    ta: "கல் கைவினைகள் குறித்த பயிலரங்கு 4, ஒவ்வொரு மரபுக்கும் ஒரு செயல்முறை ஆவணமாக எழுதப்பட்டது: அதன் கைவினைஞர்கள், கல்லும் அதன் மூலமும், கருவிகள், புகைப்படங்களுடன் படிப்படியான உருவாக்கச் செயல்முறை. இது ஆக்ரா பச்சிகாரி (பளிங்குக்கல் பதிப்பு வேலை), மைசூரு கல் செதுக்குதல், ஒடிசா கல் செதுக்குதல், மாமல்லபுரம் கற்சிற்பம், வாரணாசி மென்கல் ஜாலி ஆகியவற்றை உள்ளடக்குகிறது; வாரணாசி மென்கல் ஜாலியில், ஒரே கல் கட்டியிலிருந்து, வலைப்பின்னலுக்குள் கீழ்வெட்டு (undercut) யானை செதுக்கப்படுகிறது. பயிலரங்கின் பதிவுகள் களக் கருவூலத்தில் சேர்க்கப்பட்டு வருகின்றன.",
    te: "రాతి హస్తకళలపై జరిగిన కార్యశాల 4 వివరణను ప్రతి సంప్రదాయానికీ ఒక ప్రక్రియ పత్రంగా రాశారు: దాని హస్తకళాకారులు, రాయి మరియు అది లభించే ప్రదేశం, సాధనాలు, ఛాయాచిత్రాలతో దశలవారీ తయారీ ప్రక్రియ. ఇందులో ఆగ్రా పచ్చీకారీ (పాలరాతి పొదుగు పని), మైసూరు రాతి చెక్కడపు పని, ఒడిషా రాతి చెక్కడపు పని, మహాబలిపురం రాతి శిల్పకళ, వారణాసి మెత్తటి రాతి జాలీ పని ఉన్నాయి; వారణాసి జాలీ పనిలో ఒకే రాతి దిమ్మె నుండి, జాలీ లోపల, చుట్టూ వేరుగా తొలిచిన (అండర్‌కట్) ఏనుగును చెక్కుతారు. కార్యశాల రికార్డులను క్షేత్ర రిపోజిటరీలో చేరుస్తున్నారు.",
    ur: "پتھر کی دستکاریوں پر ورکشاپ 4 کی روداد ہر روایت کے لیے طریقۂ کار کی ایک دستاویز کی صورت میں لکھی گئی: اس کے کاریگر، پتھر اور اس کا ماخذ، اوزار، اور تصاویر کے ساتھ قدم بہ قدم بنانے کا طریقہ۔ اس میں آگرہ کی پچی کاری (سنگِ مرمر میں جڑائی)، میسور کی سنگ تراشی، اوڈیشہ کی سنگ تراشی، مہابلی پورم کی پتھر کی مجسمہ سازی اور وارانسی کی نرم پتھر کی جالی شامل ہیں، جس کا چاروں طرف سے الگ تراشا گیا (undercut) ہاتھی ایک ہی تودے سے جالی کے اندر تراشا جاتا ہے۔ ورکشاپ کے ریکارڈ میدانی ریکارڈ کے مخزن میں شامل کیے جا رہے ہیں۔"
  },
  "Field Repository (Shilpa Sangraha)": {
    gu: "ક્ષેત્ર-અભિલેખ ભંડાર (Shilpa Sangraha)",
    kn: "ಕ್ಷೇತ್ರ ಭಂಡಾರ (Shilpa Sangraha)",
    ks: "فیلڈ ذخیرٕ (Shilpa Sangraha)",
    ml: "ഫീൽഡ് കലവറ (Shilpa Sangraha)",
    mr: "क्षेत्रीय अभिलेख भांडार (Shilpa Sangraha)",
    or: "କ୍ଷେତ୍ର-ଅଭିଲେଖ ଭଣ୍ଡାର (Shilpa Sangraha)",
    pa: "ਫ਼ੀਲਡ ਰਿਕਾਰਡ ਭੰਡਾਰ (Shilpa Sangraha)",
    sd: "ميداني رڪارڊ جو ڀنڊار (Shilpa Sangraha)",
    ta: "களக் கருவூலம் (Shilpa Sangraha)",
    te: "క్షేత్ర రిపోజిటరీ (Shilpa Sangraha)",
    ur: "میدانی ریکارڈ کا مخزن (Shilpa Sangraha)"
  },
  "The Centre's field records of artisans, their products, tools and voices, on the web and Android.": {
    gu: "કારીગરો, તેમનાં ઉત્પાદનો, સાધનો અને અવાજોના કેન્દ્રના ક્ષેત્ર-અભિલેખો, વેબ અને એન્ડ્રોઇડ પર.",
    kn: "ಕುಶಲಕರ್ಮಿಗಳು, ಅವರ ಉತ್ಪನ್ನಗಳು, ಉಪಕರಣಗಳು ಮತ್ತು ಧ್ವನಿಗಳ ಕುರಿತ ಕೇಂದ್ರದ ಕ್ಷೇತ್ರ ದಾಖಲೆಗಳು, ವೆಬ್ ಮತ್ತು ಆಂಡ್ರಾಯ್ಡ್‌ನಲ್ಲಿ.",
    ks: "دستکارن، تِہٕنٛدین مصنوعاتن، اوزارن تہٕ آوازن ہٕنٛدؠ مرکزٕکؠ فیلڈ ریکارڈ، ویبس تہٕ اینڈرائیڈس پؠٹھ۔",
    ml: "കരകൗശല കലാകാരന്മാർ, അവരുടെ ഉൽപ്പന്നങ്ങൾ, പണിയായുധങ്ങൾ, ശബ്ദങ്ങൾ എന്നിവയെക്കുറിച്ചുള്ള കേന്ദ്രത്തിന്റെ ഫീൽഡ് രേഖകൾ, വെബിലും ആൻഡ്രോയ്ഡിലും.",
    mr: "कारागीर, त्यांची उत्पादने, साधने आणि आवाज यांचे केंद्राचे क्षेत्रीय अभिलेख, वेबवर आणि अँड्रॉइडवर.",
    or: "କାରିଗର, ସେମାନଙ୍କ ଉତ୍ପାଦ, ଉପକରଣ ଏବଂ ସ୍ୱରର କେନ୍ଦ୍ରର କ୍ଷେତ୍ର-ଅଭିଲେଖ, ୱେବ ଏବଂ ଆଣ୍ଡ୍ରଏଡରେ।",
    pa: "ਕੇਂਦਰ ਦੇ ਫ਼ੀਲਡ ਰਿਕਾਰਡ — ਕਾਰੀਗਰ, ਉਨ੍ਹਾਂ ਦੇ ਉਤਪਾਦ, ਸੰਦ ਅਤੇ ਆਵਾਜ਼ਾਂ — ਵੈੱਬ ਅਤੇ ਐਂਡਰਾਇਡ ’ਤੇ।",
    sd: "ڪاريگرن، سندن پيداوار، اوزارن ۽ آوازن بابت مرڪز جا ميداني رڪارڊ، ويب ۽ اينڊرائيڊ تي.",
    ta: "கைவினைஞர்கள், அவர்களின் உற்பத்திப் பொருட்கள், கருவிகள், குரல்கள் பற்றிய மையத்தின் களப் பதிவுகள் — இணையத்திலும் ஆண்ட்ராய்டிலும்.",
    te: "హస్తకళాకారులు, వారి ఉత్పత్తులు, సాధనాలు, స్వరాల గురించి కేంద్రం సేకరించిన క్షేత్ర రికార్డులు — వెబ్‌లో, ఆండ్రాయిడ్‌లో.",
    ur: "کاریگروں، ان کی مصنوعات، اوزاروں اور آوازوں کے بارے میں مرکز کے میدانی ریکارڈ، ویب اور اینڈرائیڈ پر۔"
  },
  "The Field Repository holds what the Centre's teams record in the field: artisans, their products and tools, interview transcripts and craft images. Its records are cleaned up with every change undoable, and its field voices reach Kala Vigyan only after contact and ID details are removed, with publication consent recorded. Workshop 4's records are being added to it.": {
    gu: "ક્ષેત્ર-અભિલેખ ભંડારમાં કેન્દ્રની ટીમો ક્ષેત્રમાં જે નોંધે છે તે રહે છે: કારીગરો, તેમનાં ઉત્પાદનો અને સાધનો, મુલાકાતોના લેખિત પાઠ અને હસ્તકલાનાં ચિત્રો. તેના અભિલેખો એ રીતે સાફ કરવામાં આવે છે કે દરેક ફેરફાર પાછો વાળી શકાય, અને તેના ક્ષેત્રના અવાજો સંપર્ક અને આઈડીની વિગતો દૂર કર્યા પછી જ, પ્રકાશનની સંમતિ નોંધીને, Kala Vigyan સુધી પહોંચે છે. કાર્યશાળા 4ના અભિલેખો તેમાં ઉમેરવામાં આવી રહ્યા છે.",
    kn: "ಕೇಂದ್ರದ ತಂಡಗಳು ಕ್ಷೇತ್ರದಲ್ಲಿ ದಾಖಲಿಸುವುದೆಲ್ಲವೂ ಕ್ಷೇತ್ರ ಭಂಡಾರದಲ್ಲಿದೆ: ಕುಶಲಕರ್ಮಿಗಳು, ಅವರ ಉತ್ಪನ್ನಗಳು ಮತ್ತು ಉಪಕರಣಗಳು, ಸಂದರ್ಶನಗಳ ಲಿಖಿತ ಪ್ರತಿಗಳು ಮತ್ತು ಕರಕುಶಲ ಚಿತ್ರಗಳು. ಇದರ ದಾಖಲೆಗಳನ್ನು, ಪ್ರತಿಯೊಂದು ಬದಲಾವಣೆಯನ್ನೂ ಹಿಂತೆಗೆಯಲು ಸಾಧ್ಯವಾಗುವಂತೆ ಸ್ವಚ್ಛಗೊಳಿಸಲಾಗುತ್ತದೆ; ಇದರ ಕ್ಷೇತ್ರ ಧ್ವನಿಗಳು Kala Vigyan ಜಾಲತಾಣವನ್ನು ತಲುಪುವುದು ಸಂಪರ್ಕ ಮತ್ತು ಐಡಿ ವಿವರಗಳನ್ನು ತೆಗೆದುಹಾಕಿದ ನಂತರ ಹಾಗೂ ಪ್ರಕಟಣೆಯ ಸಮ್ಮತಿಯನ್ನು ದಾಖಲಿಸಿದ ನಂತರ ಮಾತ್ರ. ಕಾರ್ಯಾಗಾರ 4ರ ದಾಖಲೆಗಳನ್ನು ಇದಕ್ಕೆ ಸೇರಿಸಲಾಗುತ್ತಿದೆ.",
    ks: "فیلڈ ذخیرس منٛز چھُ سُہ سورُے یُس مرکزٕچہِ ٹیمہٕ فیلڈس منٛز درٕج چھےٚ کران: دستکار، تِہٕنٛدؠ مصنوعات تہٕ اوزار، انٹرویوہن ہٕنٛدؠ تحریری متن تہٕ دستکٲری تصویرہٕ۔ امِکؠ ریکارڈ چھِ یِتھ پٲٹھؠ صاف کرنہٕ یِوان زِ ہر تبدیلی ہیٚکہِ واپس نِنہٕ یِتھ، تہٕ امِچہِ فیلڈ آوازہٕ چھےٚ Kala Vigyan تام صِرف تیٚلہِ واتان ییٚلہِ رٲبطہٕ تہٕ آئی ڈی تفصیلات ہٹاونہٕ یِن تہٕ اشاعتٕچ رضامندی درٕج آسہِ۔ ورکشاپ 4 منٛزٕ آمٕتؠ ریکارڈ چھِ امہِ منٛز شٲمل کرنہٕ یِوان۔",
    ml: "കേന്ദ്രത്തിന്റെ ടീമുകൾ ഫീൽഡിൽ രേഖപ്പെടുത്തുന്നവയെല്ലാം ഫീൽഡ് കലവറയിലുണ്ട്: കരകൗശല കലാകാരന്മാർ, അവരുടെ ഉൽപ്പന്നങ്ങളും പണിയായുധങ്ങളും, അഭിമുഖങ്ങളുടെ എഴുത്തുപകർപ്പുകൾ, കരകൗശല ചിത്രങ്ങൾ. ഓരോ മാറ്റവും പിൻവലിക്കാവുന്ന വിധത്തിലാണ് ഇതിലെ രേഖകൾ ശുദ്ധീകരിക്കുന്നത്; ബന്ധപ്പെടാനുള്ള വിവരങ്ങളും തിരിച്ചറിയൽ രേഖാ വിവരങ്ങളും നീക്കം ചെയ്യുകയും പ്രസിദ്ധീകരണ സമ്മതം രേഖപ്പെടുത്തുകയും ചെയ്തശേഷം മാത്രമേ ഇതിലെ ഫീൽഡ് ശബ്ദങ്ങൾ Kala Vigyan വെബ്സൈറ്റിൽ എത്തുകയുള്ളൂ. ശിൽപശാല 4-ലെ രേഖകൾ ഇതിലേക്കു ചേർത്തുകൊണ്ടിരിക്കുന്നു.",
    mr: "केंद्राचे चमू क्षेत्रात जे नोंदवतात, ते क्षेत्रीय अभिलेख भांडारात असते: कारागीर, त्यांची उत्पादने आणि साधने, मुलाखतींचे प्रतिलेख आणि हस्तकलेची चित्रे. त्यातील नोंदींची साफसफाई अशा प्रकारे केली जाते की प्रत्येक बदल मागे घेता येतो, आणि त्यातील क्षेत्रीय आवाज संपर्क आणि ओळखपत्राचे तपशील काढून टाकल्यानंतरच, आणि प्रकाशनाची संमती नोंदवलेली असेल तरच, Kala Vigyan पर्यंत पोहोचतात. कार्यशाळा 4 च्या नोंदी त्यात जोडल्या जात आहेत.",
    or: "କେନ୍ଦ୍ରର ଦଳଗୁଡ଼ିକ କ୍ଷେତ୍ରରେ ଯାହା ଲିପିବଦ୍ଧ କରନ୍ତି, କ୍ଷେତ୍ର-ଅଭିଲେଖ ଭଣ୍ଡାରରେ ତାହା ରହେ: କାରିଗର, ସେମାନଙ୍କ ଉତ୍ପାଦ ଓ ଉପକରଣ, ସାକ୍ଷାତକାରର ପ୍ରତିଲିପି ଏବଂ କାରୁଶିଳ୍ପର ଚିତ୍ର। ଏହାର ଅଭିଲେଖଗୁଡ଼ିକୁ ଏପରି ଭାବେ ସଫା କରାଯାଏ ଯେ ପ୍ରତ୍ୟେକ ପରିବର୍ତ୍ତନକୁ ଫେରାଇହେବ, ଏବଂ ଯୋଗାଯୋଗ ଓ ଆଇଡି ବିବରଣୀ ହଟାଇବା ପରେ ଏବଂ ପ୍ରକାଶନ ପାଇଁ ସମ୍ମତି ଲିପିବଦ୍ଧ ହେବା ପରେ ହିଁ ଏହାର କ୍ଷେତ୍ର-ସ୍ୱର Kala Vigyan-ରେ ପହଞ୍ଚେ। କର୍ମଶାଳା 4ର ଅଭିଲେଖ ଏଥିରେ ଯୋଡ଼ାଯାଉଛି।",
    pa: "ਫ਼ੀਲਡ ਰਿਕਾਰਡ ਭੰਡਾਰ ਵਿੱਚ ਉਹ ਸਭ ਹੁੰਦਾ ਹੈ ਜੋ ਕੇਂਦਰ ਦੀਆਂ ਟੀਮਾਂ ਫ਼ੀਲਡ ਵਿੱਚ ਦਰਜ ਕਰਦੀਆਂ ਹਨ: ਕਾਰੀਗਰ, ਉਨ੍ਹਾਂ ਦੇ ਉਤਪਾਦ ਅਤੇ ਸੰਦ, ਇੰਟਰਵਿਊਆਂ ਦੀਆਂ ਪ੍ਰਤੀਲਿਪੀਆਂ ਅਤੇ ਦਸਤਕਾਰੀ ਦੀਆਂ ਤਸਵੀਰਾਂ। ਇਸ ਦੇ ਰਿਕਾਰਡਾਂ ਦੀ ਸਫ਼ਾਈ ਇਸ ਤਰ੍ਹਾਂ ਕੀਤੀ ਜਾਂਦੀ ਹੈ ਕਿ ਹਰ ਬਦਲਾਅ ਵਾਪਸ ਲਿਆ ਜਾ ਸਕੇ, ਅਤੇ ਫ਼ੀਲਡ ਤੋਂ ਇਕੱਠੀਆਂ ਇਸ ਦੀਆਂ ਆਵਾਜ਼ਾਂ Kala Vigyan ਤੱਕ ਸਿਰਫ਼ ਉਦੋਂ ਪਹੁੰਚਦੀਆਂ ਹਨ ਜਦੋਂ ਸੰਪਰਕ ਅਤੇ ਆਈਡੀ ਦੇ ਵੇਰਵੇ ਹਟਾ ਦਿੱਤੇ ਜਾਂਦੇ ਹਨ ਅਤੇ ਪ੍ਰਕਾਸ਼ਨ ਦੀ ਸਹਿਮਤੀ ਦਰਜ ਹੁੰਦੀ ਹੈ। ਵਰਕਸ਼ਾਪ 4 ਦੇ ਰਿਕਾਰਡ ਇਸ ਵਿੱਚ ਜੋੜੇ ਜਾ ਰਹੇ ਹਨ।",
    sd: "ميداني رڪارڊ جي ڀنڊار ۾ اهو سڀ ڪجھ آهي جيڪو مرڪز جون ٽيمون ميدان ۾ رڪارڊ ڪن ٿيون: ڪاريگر، سندن پيداوار ۽ اوزار، انٽرويو جا لکيل متن ۽ دستڪاريءَ جون تصويرون. ان جي رڪارڊن جي صفائي اهڙي طرح ٿئي ٿي جو هر تبديلي واپس وٺي سگھجي، ۽ ميدان مان گڏ ڪيل ان جا آواز Kala Vigyan تائين تڏهن ئي پهچن ٿا جڏهن رابطي ۽ آءِ ڊي جا تفصيل هٽايا وڃن ۽ شايع ڪرڻ جي رضامندي رڪارڊ ڪئي وڃي. ورڪشاپ 4 جا رڪارڊ ان ۾ شامل ڪيا پيا وڃن.",
    ta: "மையத்தின் குழுக்கள் களத்தில் பதிவு செய்பவற்றைக் களக் கருவூலம் கொண்டுள்ளது: கைவினைஞர்கள், அவர்களின் உற்பத்திப் பொருட்களும் கருவிகளும், நேர்காணல் எழுத்துப்படிகள், கைவினைப் படங்கள். ஒவ்வொரு மாற்றத்தையும் திரும்பப் பெறக்கூடிய வகையில் இதன் பதிவுகள் சீரமைக்கப்படுகின்றன; தொடர்பு, அடையாள விவரங்கள் நீக்கப்பட்டு, வெளியீட்டுக்கான ஒப்புதல் பதிவு செய்யப்பட்ட பின்னரே இதன் களக் குரல்கள் Kala Vigyan தளத்தைச் சென்றடைகின்றன. பயிலரங்கு 4-இன் பதிவுகள் இதில் சேர்க்கப்பட்டு வருகின்றன.",
    te: "కేంద్రం బృందాలు క్షేత్రంలో నమోదు చేసేవన్నీ క్షేత్ర రిపోజిటరీలో ఉంటాయి: హస్తకళాకారులు, వారి ఉత్పత్తులు మరియు సాధనాలు, ఇంటర్వ్యూల లిఖిత ప్రతులు, హస్తకళల చిత్రాలు. ప్రతి మార్పును వెనక్కి తీసుకోగలిగే విధంగా దీని రికార్డులను సరిదిద్దుతారు; సంప్రదింపు వివరాలను, గుర్తింపు (ఐడీ) వివరాలను తొలగించి, ప్రచురణకు సమ్మతిని నమోదు చేసిన తర్వాతే క్షేత్రం నుండి సేకరించిన స్వరాలు Kala Vigyan వెబ్‌సైట్‌కు చేరుతాయి. కార్యశాల 4 రికార్డులను ఇందులో చేరుస్తున్నారు.",
    ur: "میدانی ریکارڈ کے مخزن میں وہ سب کچھ رہتا ہے جو مرکز کی ٹیمیں میدان میں درج کرتی ہیں: کاریگر، ان کی مصنوعات اور اوزار، انٹرویو کی تحریری نقول اور دستکاری کی تصاویر۔ اس کے ریکارڈ اس طرح صاف کیے جاتے ہیں کہ ہر تبدیلی واپس لی جا سکے، اور میدان سے جمع کی گئی اس کی آوازیں Kala Vigyan تک تب ہی پہنچتی ہیں جب رابطے اور شناخت کی تفصیلات ہٹا دی جائیں اور اشاعت کی رضامندی درج ہو۔ ورکشاپ 4 کے ریکارڈ اس میں شامل کیے جا رہے ہیں۔"
  },
  "Design Repository (Shilpa Sutra)": {
    gu: "ડિઝાઇન ભંડાર (Shilpa Sutra)",
    kn: "ವಿನ್ಯಾಸ ಭಂಡಾರ (Shilpa Sutra)",
    ks: "ڈیزائن ذخیرٕ (Shilpa Sutra)",
    ml: "ഡിസൈൻ കലവറ (Shilpa Sutra)",
    mr: "डिझाइन भांडार (Shilpa Sutra)",
    or: "ଡିଜାଇନ୍ ଭଣ୍ଡାର (Shilpa Sutra)",
    pa: "ਡਿਜ਼ਾਈਨ ਭੰਡਾਰ (Shilpa Sutra)",
    sd: "ڊيزائن ڀنڊار (Shilpa Sutra)",
    ta: "வடிவமைப்புக் கருவூலம் (Shilpa Sutra)",
    te: "డిజైన్ రిపోజిటరీ (Shilpa Sutra)",
    ur: "ڈیزائن کا مخزن (Shilpa Sutra)"
  },
  "A design workflow and repository for DCH's empanelled designers, with the ministry dashboard.": {
    gu: "ડેવલપમેન્ટ કમિશનર (હસ્તકલા)ની કચેરીના પેનલમાં સમાવિષ્ટ ડિઝાઇનરો માટે એક ડિઝાઇન કાર્યપ્રવાહ અને ભંડાર, મંત્રાલયના ડેશબોર્ડ સાથે.",
    kn: "ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರ (ಕರಕುಶಲ ವಸ್ತುಗಳು) ಕಚೇರಿಯ ಪಟ್ಟಿಗೆ ಸೇರಿಸಲಾದ ವಿನ್ಯಾಸಕಾರರಿಗಾಗಿ ಒಂದು ವಿನ್ಯಾಸ ಕಾರ್ಯಪ್ರವಾಹ ಮತ್ತು ಭಂಡಾರ, ಸಚಿವಾಲಯದ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಸಹಿತ.",
    ks: "دفتر ترقیاتی کمشنر (دستکٲری) ہٕنٛدِس پینلس منٛز شٲمل ڈیزائنرن خٲطرٕ اکھ ڈیزائن ورک فلو تہٕ ذخیرٕ، وزارتٕکِس ڈیش بورڈس سٟتؠ۔",
    ml: "കരകൗശല വികസന കമ്മീഷണറുടെ ഓഫീസിന്റെ എംപാനൽ ചെയ്ത ഡിസൈനർമാർക്കായി ഒരു ഡിസൈൻ പ്രവർത്തനക്രമവും കലവറയും, മന്ത്രാലയ ഡാഷ്ബോർഡ് സഹിതം.",
    mr: "विकास आयुक्त (हस्तकला) कार्यालयाच्या नामिकेवरील डिझाइनरांसाठी डिझाइन कार्यप्रवाह आणि भांडार, मंत्रालयाच्या डॅशबोर्डसह.",
    or: "ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ କାର୍ଯ୍ୟାଳୟର ତାଲିକାଭୁକ୍ତ ଡିଜାଇନରଙ୍କ ପାଇଁ ଏକ ଡିଜାଇନ୍ କାର୍ଯ୍ୟପ୍ରବାହ ଓ ଭଣ୍ଡାର, ମନ୍ତ୍ରଣାଳୟ ଡ୍ୟାସବୋର୍ଡ ସହିତ।",
    pa: "ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦਫ਼ਤਰ ਦੇ ਸੂਚੀਬੱਧ ਡਿਜ਼ਾਈਨਰਾਂ ਲਈ ਇੱਕ ਡਿਜ਼ਾਈਨ ਕਾਰਜ-ਪ੍ਰਵਾਹ ਅਤੇ ਭੰਡਾਰ, ਮੰਤਰਾਲਾ ਡੈਸ਼ਬੋਰਡ ਸਮੇਤ।",
    sd: "ترقياتي ڪمشنر (دستڪاري) جي دفتر جي فهرست ۾ شامل ڊيزائنرن لاءِ ڊيزائن جي ڪم جو هڪ طريقيڪار ۽ ڀنڊار، وزارت جي ڊيش بورڊ سان گڏ.",
    ta: "வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்) அலுவலகத்தின் பட்டியலில் சேர்க்கப்பட்ட வடிவமைப்பாளர்களுக்கான வடிவமைப்புப் பணிப்பாய்வும் கருவூலமும், அமைச்சகத் தகவல் பலகையுடன்.",
    te: "డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు) కార్యాలయం జాబితాలో నమోదైన డిజైనర్ల కోసం ఒక డిజైన్ కార్యప్రవాహం మరియు రిపోజిటరీ, మంత్రిత్వ శాఖ డ్యాష్‌బోర్డ్‌తో.",
    ur: "دفتر ترقیاتی کمشنر (دستکاری) کے پینل میں شامل ڈیزائنروں کے لیے ڈیزائن کا ایک ورک فلو اور مخزن، وزارت کے ڈیش بورڈ کے ساتھ۔"
  },
  "Shilpa Sutra is built for DCH's 400+ empanelled designers: a ready workshop workflow, the design repository, trend signals and style validation, with structured design and market records for DCH and the Centre from every design workshop, and the ministry dashboard. App updates are checked before install, another person's dataset can be downloaded only with a grant, and local data is cleared at sign-out.": {
    gu: "Shilpa Sutra ડેવલપમેન્ટ કમિશનર (હસ્તકલા)ની કચેરીના પેનલમાં સમાવિષ્ટ 400+ ડિઝાઇનરો માટે બનાવાયું છે: તૈયાર કાર્યશાળા કાર્યપ્રવાહ, ડિઝાઇન ભંડાર, વલણના સંકેતો અને શૈલીની ચકાસણી, સાથે દરેક ડિઝાઇન કાર્યશાળામાંથી આ કચેરી અને કેન્દ્ર માટે માળખાગત ડિઝાઇન અને બજાર અભિલેખો, અને મંત્રાલયનું ડેશબોર્ડ. એપનાં અપડેટ ઇન્સ્ટોલ પહેલાં ચકાસવામાં આવે છે, બીજી વ્યક્તિનો ડેટાસેટ ફક્ત પરવાનગી મળ્યે જ ડાઉનલોડ કરી શકાય છે, અને સાઇન આઉટ વખતે સ્થાનિક ડેટા સાફ કરવામાં આવે છે.",
    kn: "Shilpa Sutra ವೇದಿಕೆಯನ್ನು ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರ (ಕರಕುಶಲ ವಸ್ತುಗಳು) ಕಚೇರಿಯ ಪಟ್ಟಿಗೆ ಸೇರಿಸಲಾದ 400+ ವಿನ್ಯಾಸಕಾರರಿಗಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ: ಸಿದ್ಧವಾದ ಕಾರ್ಯಾಗಾರ ಕಾರ್ಯಪ್ರವಾಹ, ವಿನ್ಯಾಸ ಭಂಡಾರ, ಪ್ರವೃತ್ತಿ ಸಂಕೇತಗಳು ಮತ್ತು ಶೈಲಿ ಪರಿಶೀಲನೆ; ಜೊತೆಗೆ ಪ್ರತಿಯೊಂದು ವಿನ್ಯಾಸ ಕಾರ್ಯಾಗಾರದಿಂದ ಆ ಕಚೇರಿಗೆ ಮತ್ತು ಕೇಂದ್ರಕ್ಕೆ ವ್ಯವಸ್ಥಿತ ವಿನ್ಯಾಸ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ದಾಖಲೆಗಳು, ಹಾಗೂ ಸಚಿವಾಲಯದ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್. ಆ್ಯಪ್ ಅಪ್‌ಡೇಟ್‌ಗಳನ್ನು ಸ್ಥಾಪಿಸುವ ಮೊದಲು ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ, ಬೇರೊಬ್ಬರ ದತ್ತಾಂಶ ಸಂಚಯವನ್ನು ಅನುಮತಿ ದೊರೆತರೆ ಮಾತ್ರ ಡೌನ್‌ಲೋಡ್ ಮಾಡಬಹುದು, ಮತ್ತು ಸೈನ್ ಔಟ್ ಮಾಡಿದಾಗ ಸ್ಥಳೀಯ ದತ್ತಾಂಶವನ್ನು ಅಳಿಸಲಾಗುತ್ತದೆ.",
    ks: "Shilpa Sutra چھُ دفتر ترقیاتی کمشنر (دستکٲری) ہٕنٛدِس پینلس منٛز شٲمل ⁦400+⁩ ڈیزائنرن خٲطرٕ بناونہٕ آمُت: اکھ تیار ورکشاپ ورک فلو، ڈیزائن ذخیرٕ، رجحانن ہٕنٛدؠ اشارٕ تہٕ اندازٕچ تصدیق، تہٕ ہر ڈیزائن ورکشاپہٕ پؠٹھٕ دفتر ترقیاتی کمشنر (دستکٲری) تہٕ مرکزس خٲطرٕ منظم ڈیزائن تہٕ بازر ریکارڈ، تہٕ وزارتُک ڈیش بورڈ۔ ایپٕکؠ اپڈیٹ چھِ انسٹال کرنہٕ برٛونٛہہ جانچنہٕ یِوان، کُنہِ بییہِ شخصہٕ سُنٛد ڈیٹا سیٹ ہیٚکہِ صِرف اجازت میلنہٕ پتہٕ ڈاوُنلوڈ کرنہٕ یِتھ، تہٕ سائن آؤٹ کرنہٕ وِزِ چھُ مقامی ڈیٹا صاف کرنہٕ یِوان۔",
    ml: "കരകൗശല വികസന കമ്മീഷണറുടെ ഓഫീസിന്റെ എംപാനൽ ചെയ്ത 400+ ഡിസൈനർമാർക്കായാണ് Shilpa Sutra നിർമിച്ചിരിക്കുന്നത്: തയ്യാറായ ഒരു ശിൽപശാലാ പ്രവർത്തനക്രമം, ഡിസൈൻ കലവറ, പ്രവണതാ സൂചനകൾ, ശൈലീ സാധൂകരണം; ഒപ്പം ഓരോ ഡിസൈൻ ശിൽപശാലയിൽനിന്നും ഈ ഓഫീസിനും കേന്ദ്രത്തിനുമായി ഘടനാപരമായ ഡിസൈൻ, വിപണി രേഖകളും മന്ത്രാലയ ഡാഷ്ബോർഡും. ആപ്പ് അപ്ഡേറ്റുകൾ ഇൻസ്റ്റാൾ ചെയ്യുംമുമ്പ് പരിശോധിക്കുന്നു, മറ്റൊരാളുടെ ഡേറ്റാസെറ്റ് അനുമതി ലഭിച്ചാൽ മാത്രമേ ഡൗൺലോഡ് ചെയ്യാനാകൂ, സൈൻ ഔട്ട് ചെയ്യുമ്പോൾ ഉപകരണത്തിലെ ഡേറ്റ മായ്ക്കുന്നു.",
    mr: "Shilpa Sutra हे विकास आयुक्त (हस्तकला) कार्यालयाच्या नामिकेवरील 400+ डिझाइनरांसाठी तयार केले आहे: तयार कार्यशाळा कार्यप्रवाह, डिझाइन भांडार, कल संकेत आणि शैली प्रमाणीकरण; त्यासोबत प्रत्येक डिझाइन कार्यशाळेतून त्या कार्यालयासाठी आणि केंद्रासाठी संरचित डिझाइन आणि बाजारपेठ नोंदी, आणि मंत्रालयाचा डॅशबोर्ड. अॅपचे अपडेट इन्स्टॉल करण्यापूर्वी तपासले जातात, दुसऱ्या व्यक्तीचा डेटासेट केवळ परवानगी मिळाल्यावरच डाउनलोड करता येतो, आणि साइन आउट करताना स्थानिक डेटा पुसला जातो.",
    or: "Shilpa Sutra ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ କାର୍ଯ୍ୟାଳୟର 400+ ଜଣ ତାଲିକାଭୁକ୍ତ ଡିଜାଇନରଙ୍କ ପାଇଁ ତିଆରି: ଏକ ପ୍ରସ୍ତୁତ କର୍ମଶାଳା କାର୍ଯ୍ୟପ୍ରବାହ, ଡିଜାଇନ୍ ଭଣ୍ଡାର, ପ୍ରବଣତା ସଙ୍କେତ ଏବଂ ଶୈଳୀ ଯାଞ୍ଚ, ସହିତ ପ୍ରତ୍ୟେକ ଡିଜାଇନ୍ କର୍ମଶାଳାରୁ କାର୍ଯ୍ୟାଳୟ ଓ କେନ୍ଦ୍ର ପାଇଁ ସଂରଚିତ ଡିଜାଇନ୍ ଓ ବଜାର ଅଭିଲେଖ, ଏବଂ ମନ୍ତ୍ରଣାଳୟ ଡ୍ୟାସବୋର୍ଡ। ଆପ୍ ଅପଡେଟ୍ ଇନଷ୍ଟଲ ପୂର୍ବରୁ ଯାଞ୍ଚ କରାଯାଏ, ଅନ୍ୟ ଜଣଙ୍କର ଡାଟାସେଟ୍ କେବଳ ଅନୁମତି ମିଳିଲେ ଡାଉନଲୋଡ୍ କରିହେବ, ଏବଂ ସାଇନ୍ ଆଉଟ୍ କଲେ ସ୍ଥାନୀୟ ତଥ୍ୟ ଲିଭିଯାଏ।",
    pa: "Shilpa Sutra ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦਫ਼ਤਰ ਦੇ 400+ ਸੂਚੀਬੱਧ ਡਿਜ਼ਾਈਨਰਾਂ ਲਈ ਬਣਾਇਆ ਗਿਆ ਹੈ: ਤਿਆਰ ਵਰਕਸ਼ਾਪ ਕਾਰਜ-ਪ੍ਰਵਾਹ, ਡਿਜ਼ਾਈਨ ਭੰਡਾਰ, ਰੁਝਾਨ ਸੰਕੇਤ ਅਤੇ ਸ਼ੈਲੀ ਦੀ ਤਸਦੀਕ, ਨਾਲ ਹੀ ਹਰ ਡਿਜ਼ਾਈਨ ਵਰਕਸ਼ਾਪ ਤੋਂ ਦਫ਼ਤਰ ਅਤੇ ਕੇਂਦਰ ਲਈ ਢਾਂਚਾਬੱਧ ਡਿਜ਼ਾਈਨ ਅਤੇ ਬਾਜ਼ਾਰ ਰਿਕਾਰਡ, ਅਤੇ ਮੰਤਰਾਲਾ ਡੈਸ਼ਬੋਰਡ। ਐਪ ਦੇ ਅੱਪਡੇਟ ਇੰਸਟਾਲ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਜਾਂਚੇ ਜਾਂਦੇ ਹਨ, ਕਿਸੇ ਹੋਰ ਵਿਅਕਤੀ ਦਾ ਡਾਟਾਸੈੱਟ ਸਿਰਫ਼ ਇਜਾਜ਼ਤ ਮਿਲਣ ’ਤੇ ਹੀ ਡਾਊਨਲੋਡ ਕੀਤਾ ਜਾ ਸਕਦਾ ਹੈ, ਅਤੇ ਸਾਈਨ ਆਊਟ ਕਰਨ ’ਤੇ ਸਥਾਨਕ ਡਾਟਾ ਮਿਟਾ ਦਿੱਤਾ ਜਾਂਦਾ ਹੈ।",
    sd: "Shilpa Sutra ترقياتي ڪمشنر (دستڪاري) جي دفتر جي فهرست ۾ شامل ⁦400+⁩ ڊيزائنرن لاءِ ٺاهيو ويو آهي: ورڪشاپ لاءِ تيار ڪم جو طريقيڪار، ڊيزائن ڀنڊار، رجحان جا اشارا ۽ انداز جي تصديق؛ ان سان گڏ هر ڊيزائن ورڪشاپ مان دفتر ۽ مرڪز لاءِ ترتيب ڏنل ڊيزائن ۽ بازار جا رڪارڊ، ۽ وزارت جو ڊيش بورڊ. ايپ جي اپڊيٽن کي انسٽال کان اڳ جاچيو وڃي ٿو، ڪنهن ٻئي ماڻهوءَ جو ڊيٽا سيٽ رڳو اجازت ملڻ سان ڊائون لوڊ ڪري سگھجي ٿو، ۽ سائن آئوٽ ڪرڻ تي مقامي ڊيٽا صاف ڪئي وڃي ٿي.",
    ta: "வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்) அலுவலகத்தின் பட்டியலில் சேர்க்கப்பட்ட 400+ வடிவமைப்பாளர்களுக்காக Shilpa Sutra உருவாக்கப்பட்டுள்ளது: தயார்நிலைப் பயிலரங்குப் பணிப்பாய்வு, வடிவமைப்புக் கருவூலம், போக்குச் சமிக்ஞைகள், பாணி சரிபார்ப்பு; அத்துடன், ஒவ்வொரு வடிவமைப்புப் பயிலரங்கிலிருந்தும் அந்த அலுவலகத்துக்கும் மையத்துக்குமான கட்டமைக்கப்பட்ட வடிவமைப்பு, சந்தைப் பதிவுகள், அமைச்சகத் தகவல் பலகை. செயலிப் புதுப்பிப்புகள் நிறுவப்படுவதற்கு முன் சரிபார்க்கப்படுகின்றன; வேறொருவரின் தரவுத்தொகுப்பை அனுமதி வழங்கப்பட்டால் மட்டுமே பதிவிறக்க முடியும்; வெளியேறும்போது சாதனத்தில் உள்ள தரவு அழிக்கப்படுகிறது.",
    te: "Shilpa Sutra వేదికను డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు) కార్యాలయం జాబితాలో నమోదైన 400+ డిజైనర్ల కోసం నిర్మించారు: సిద్ధంగా ఉన్న కార్యశాల కార్యప్రవాహం, డిజైన్ రిపోజిటరీ, ధోరణుల సంకేతాలు, శైలి ధ్రువీకరణ; అలాగే ప్రతి డిజైన్ కార్యశాల నుండి ఆ కార్యాలయం కోసం, కేంద్రం కోసం క్రమబద్ధమైన డిజైన్ మరియు మార్కెట్ రికార్డులు, మంత్రిత్వ శాఖ డ్యాష్‌బోర్డ్. యాప్ అప్‌డేట్‌లను ఇన్‌స్టాల్ చేసే ముందు తనిఖీ చేస్తారు; మరొకరి డేటాసెట్‌ను అనుమతి లభించినప్పుడు మాత్రమే డౌన్‌లోడ్ చేయవచ్చు; సైన్ అవుట్ చేసినప్పుడు పరికరంలోని డేటా తొలగించబడుతుంది.",
    ur: "Shilpa Sutra دفتر ترقیاتی کمشنر (دستکاری) کے پینل میں شامل ⁦400+⁩ ڈیزائنروں کے لیے بنایا گیا ہے: ورکشاپ کا تیار ورک فلو، ڈیزائن کا مخزن، رجحانات کے اشارے اور طرز کی توثیق، اور ساتھ ہی ہر ڈیزائن ورکشاپ سے اسی دفتر اور مرکز کے لیے منظم ڈیزائن اور بازار کے ریکارڈ، اور وزارت کا ڈیش بورڈ۔ ایپ کی اپ ڈیٹس انسٹال سے پہلے جانچی جاتی ہیں، کسی دوسرے شخص کا ڈیٹا سیٹ صرف اجازت ملنے پر ڈاؤن لوڈ کیا جا سکتا ہے، اور سائن آؤٹ کرنے پر مقامی ڈیٹا صاف کر دیا جاتا ہے۔"
  },
  "QalaConnect": {
    gu: "QalaConnect",
    kn: "QalaConnect",
    ks: "QalaConnect",
    ml: "QalaConnect",
    mr: "QalaConnect",
    or: "QalaConnect",
    pa: "QalaConnect",
    sd: "QalaConnect",
    ta: "QalaConnect",
    te: "QalaConnect",
    ur: "QalaConnect"
  },
  "Questions about Indian craft, answered from a shared library of reports and surveys.": {
    gu: "ભારતીય હસ્તકલા વિશેના પ્રશ્નોના જવાબ, અહેવાલો અને સર્વેક્ષણોના એક સહિયારા પુસ્તકાલયમાંથી.",
    kn: "ಭಾರತೀಯ ಕರಕುಶಲ ಕಲೆಯ ಕುರಿತ ಪ್ರಶ್ನೆಗಳಿಗೆ, ವರದಿಗಳು ಮತ್ತು ಸಮೀಕ್ಷೆಗಳ ಹಂಚಿಕೊಂಡ ಗ್ರಂಥಾಲಯದಿಂದ ಉತ್ತರಗಳು.",
    ks: "ہندوستٲنؠ دستکٲری متعلق سوالن ہٕنٛدؠ جواب، رپورٹن تہٕ سروےن ہٕنٛزِ اکہِ مشترکہ لائبریری منٛزٕ۔",
    ml: "റിപ്പോർട്ടുകളുടെയും സർവേകളുടെയും പങ്കിട്ട ഒരു ലൈബ്രറിയിൽനിന്ന് ഉത്തരം ലഭിക്കുന്ന, ഇന്ത്യൻ കരകൗശലത്തെക്കുറിച്ചുള്ള ചോദ്യങ്ങൾ.",
    mr: "भारतीय हस्तकलेविषयीच्या प्रश्नांची उत्तरे, अहवाल आणि सर्वेक्षणांच्या सामायिक ग्रंथालयातून.",
    or: "ପ୍ରତିବେଦନ ଓ ସର୍ବେକ୍ଷଣର ଏକ ସହଭାଗୀ ପାଠାଗାରରୁ ଭାରତୀୟ କାରୁଶିଳ୍ପ ବିଷୟରେ ପ୍ରଶ୍ନର ଉତ୍ତର।",
    pa: "ਭਾਰਤੀ ਦਸਤਕਾਰੀ ਬਾਰੇ ਸਵਾਲਾਂ ਦੇ ਜਵਾਬ, ਰਿਪੋਰਟਾਂ ਅਤੇ ਸਰਵੇਖਣਾਂ ਦੀ ਇੱਕ ਸਾਂਝੀ ਲਾਇਬ੍ਰੇਰੀ ਤੋਂ।",
    sd: "ڀارتي دستڪاريءَ بابت سوال، جن جا جواب رپورٽن ۽ سروين جي هڪ گڏيل لائبريريءَ مان ڏنا وڃن ٿا.",
    ta: "அறிக்கைகள், கணக்கெடுப்புகள் அடங்கிய பகிரப்பட்ட நூலகத்திலிருந்து பதில் அளிக்கப்படும், இந்தியக் கைவினை பற்றிய கேள்விகள்.",
    te: "భారతీయ హస్తకళల గురించిన ప్రశ్నలకు, నివేదికలు మరియు సర్వేల ఉమ్మడి గ్రంథాలయం నుండి సమాధానాలు.",
    ur: "ہندوستانی دستکاری کے بارے میں سوالات، جن کے جواب رپورٹوں اور سروے کی ایک مشترکہ لائبریری سے دیے جاتے ہیں۔"
  },
  "QalaConnect answers questions about Indian craft from a shared library of workshop reports, design documents and market surveys, and shows images from the source pages. The library holds 16 documents, split into 598 passages with 962 images, with scanned pages read by OCR. On 20 December it moved from a laptop to the web as a live prototype.": {
    gu: "QalaConnect કાર્યશાળાના અહેવાલો, ડિઝાઇન દસ્તાવેજો અને બજાર સર્વેક્ષણોના એક સહિયારા પુસ્તકાલયમાંથી ભારતીય હસ્તકલા વિશેના પ્રશ્નોના જવાબ આપે છે, અને સ્રોત પૃષ્ઠોનાં ચિત્રો બતાવે છે. પુસ્તકાલયમાં 16 દસ્તાવેજો છે, જે 962 ચિત્રો સાથે 598 અંશોમાં વહેંચાયેલા છે, અને સ્કેન કરેલાં પૃષ્ઠો ઓસીઆર દ્વારા વાંચવામાં આવ્યાં છે. 20 ડિસેમ્બરે તે લેપટોપ પરથી વેબ પર એક ચાલુ પ્રોટોટાઇપ તરીકે આવ્યું.",
    kn: "QalaConnect ವೇದಿಕೆಯು ಕಾರ್ಯಾಗಾರ ವರದಿಗಳು, ವಿನ್ಯಾಸ ದಸ್ತಾವೇಜುಗಳು ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಸಮೀಕ್ಷೆಗಳ ಹಂಚಿಕೊಂಡ ಗ್ರಂಥಾಲಯದಿಂದ ಭಾರತೀಯ ಕರಕುಶಲ ಕಲೆಯ ಕುರಿತ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸುತ್ತದೆ, ಮತ್ತು ಮೂಲ ಪುಟಗಳ ಚಿತ್ರಗಳನ್ನೂ ತೋರಿಸುತ್ತದೆ. ಗ್ರಂಥಾಲಯದಲ್ಲಿ 16 ದಸ್ತಾವೇಜುಗಳಿವೆ; ಅವುಗಳನ್ನು 962 ಚಿತ್ರಗಳಿರುವ 598 ಭಾಗಗಳಾಗಿ ವಿಂಗಡಿಸಲಾಗಿದೆ, ಮತ್ತು ಸ್ಕ್ಯಾನ್ ಮಾಡಿದ ಪುಟಗಳನ್ನು ಒಸಿಆರ್ ಮೂಲಕ ಓದಲಾಗಿದೆ. ಡಿಸೆಂಬರ್ 20ರಂದು ಇದು ಲ್ಯಾಪ್‌ಟಾಪ್‌ನಿಂದ ವೆಬ್‌ಗೆ, ಚಾಲ್ತಿಯಲ್ಲಿರುವ ಒಂದು ಮೂಲಮಾದರಿಯಾಗಿ ಸ್ಥಳಾಂತರಗೊಂಡಿತು.",
    ks: "QalaConnect چھُ ورکشاپ رپورٹن، ڈیزائن دستاویزن تہٕ بازر سروےن ہٕنٛزِ اکہِ مشترکہ لائبریری منٛزٕ ہندوستٲنؠ دستکٲری متعلق سوالن جواب دِوان، تہٕ ماخذ صفن ہٕنٛزٕ تصویرہٕ تہِ ہاوان۔ لائبریری منٛز چھِ 16 دستاویز، یِم 598 اقتباسن منٛز تقسیم چھِ تہٕ یِمن منٛز 962 تصویرہٕ چھےٚ؛ سکین کرنہٕ آمٕتؠ صفہٕ چھِ او سی آر ذریعہٕ پرنہٕ آمٕتؠ۔ 20 دَسَمبَرس گوٚو یہِ لیپ ٹاپہٕ پؠٹھٕ ویبس پؠٹھ اکھ چالو پروٹوٹائپ بٕنِتھ منتقل۔",
    ml: "ശിൽപശാലാ റിപ്പോർട്ടുകൾ, ഡിസൈൻ പ്രമാണങ്ങൾ, വിപണി സർവേകൾ എന്നിവയുടെ പങ്കിട്ട ഒരു ലൈബ്രറിയിൽനിന്ന് QalaConnect ഇന്ത്യൻ കരകൗശലത്തെക്കുറിച്ചുള്ള ചോദ്യങ്ങൾക്ക് ഉത്തരം നൽകുന്നു, ഉറവിട പേജുകളിൽനിന്നുള്ള ചിത്രങ്ങളും കാണിക്കുന്നു. ലൈബ്രറിയിൽ 16 പ്രമാണങ്ങളുണ്ട്; അവ 962 ചിത്രങ്ങളോടെ 598 ഭാഗങ്ങളായി വിഭജിച്ചിരിക്കുന്നു, സ്കാൻ ചെയ്ത പേജുകൾ ഒസിആർ ഉപയോഗിച്ചു വായിച്ചെടുത്തു. ഡിസംബർ 20-ന് ഇത് ഒരു ലാപ്ടോപ്പിൽനിന്ന് വെബിലേക്ക്, പ്രവർത്തനക്ഷമമായ ഒരു പ്രോട്ടോടൈപ്പായി, മാറി.",
    mr: "QalaConnect कार्यशाळा अहवाल, डिझाइन दस्तऐवज आणि बाजारपेठ सर्वेक्षणे यांच्या सामायिक ग्रंथालयातून भारतीय हस्तकलेविषयीच्या प्रश्नांची उत्तरे देते, आणि स्रोत पानांवरील चित्रेही दाखवते. ग्रंथालयात 16 दस्तऐवज आहेत, ते 598 उताऱ्यांमध्ये विभागलेले आहेत आणि त्यांत 962 चित्रे आहेत; स्कॅन केलेली पाने ओसीआरने वाचली आहेत. 20 डिसेंबर रोजी ते लॅपटॉपवरून वेबवर एक चालू प्रोटोटाइप म्हणून आले.",
    or: "QalaConnect କର୍ମଶାଳା ପ୍ରତିବେଦନ, ଡିଜାଇନ୍ ଦଲିଲ ଏବଂ ବଜାର ସର୍ବେକ୍ଷଣର ଏକ ସହଭାଗୀ ପାଠାଗାରରୁ ଭାରତୀୟ କାରୁଶିଳ୍ପ ବିଷୟରେ ପ୍ରଶ୍ନର ଉତ୍ତର ଦିଏ, ଏବଂ ଉତ୍ସ ପୃଷ୍ଠାରୁ ଚିତ୍ର ମଧ୍ୟ ଦେଖାଏ। ପାଠାଗାରରେ 16ଟି ଦଲିଲ ଅଛି, ଯାହା 598ଟି ଅଂଶରେ ବିଭକ୍ତ ଏବଂ ସେଥିରେ 962ଟି ଚିତ୍ର ଅଛି; ସ୍କାନ୍ କରାଯାଇଥିବା ପୃଷ୍ଠାଗୁଡ଼ିକୁ ଓସିଆର ଦ୍ୱାରା ପଢ଼ାଯାଇଛି। ଡିସେମ୍ବର 20ରେ ଏହା ଲାପଟପରୁ ୱେବକୁ ଏକ ଚାଲୁ ପ୍ରୋଟୋଟାଇପ ଭାବରେ ଆସିଲା।",
    pa: "QalaConnect ਵਰਕਸ਼ਾਪ ਰਿਪੋਰਟਾਂ, ਡਿਜ਼ਾਈਨ ਦਸਤਾਵੇਜ਼ਾਂ ਅਤੇ ਬਾਜ਼ਾਰ ਸਰਵੇਖਣਾਂ ਦੀ ਇੱਕ ਸਾਂਝੀ ਲਾਇਬ੍ਰੇਰੀ ਤੋਂ ਭਾਰਤੀ ਦਸਤਕਾਰੀ ਬਾਰੇ ਸਵਾਲਾਂ ਦੇ ਜਵਾਬ ਦਿੰਦਾ ਹੈ, ਅਤੇ ਸਰੋਤ ਪੰਨਿਆਂ ਦੀਆਂ ਤਸਵੀਰਾਂ ਵੀ ਦਿਖਾਉਂਦਾ ਹੈ। ਲਾਇਬ੍ਰੇਰੀ ਵਿੱਚ 16 ਦਸਤਾਵੇਜ਼ ਹਨ, ਜੋ 962 ਤਸਵੀਰਾਂ ਸਮੇਤ 598 ਅੰਸ਼ਾਂ ਵਿੱਚ ਵੰਡੇ ਹੋਏ ਹਨ, ਅਤੇ ਸਕੈਨ ਕੀਤੇ ਪੰਨੇ ਓਸੀਆਰ ਰਾਹੀਂ ਪੜ੍ਹੇ ਗਏ ਹਨ। 20 ਦਸੰਬਰ ਨੂੰ ਇਹ ਲੈਪਟਾਪ ਤੋਂ ਵੈੱਬ ’ਤੇ ਇੱਕ ਚਾਲੂ ਪ੍ਰੋਟੋਟਾਈਪ ਵਜੋਂ ਆ ਗਿਆ।",
    sd: "QalaConnect ورڪشاپن جي رپورٽن، ڊيزائن جي دستاويزن ۽ بازار جي سروين جي هڪ گڏيل لائبريريءَ مان ڀارتي دستڪاريءَ بابت سوالن جا جواب ڏئي ٿو، ۽ ذريعي جي صفحن مان تصويرون به ڏيکاري ٿو. لائبريريءَ ۾ 16 دستاويز آهن، جيڪي 598 اقتباسن ۾ ورهايل آهن ۽ جن ۾ 962 تصويرون آهن؛ اسڪين ٿيل صفحا او سي آر وسيلي پڙهيا ويا آهن. ڊسمبر 20 تي اهو ليپ ٽاپ تان ويب تي هڪ هلندڙ پروٽوٽائپ طور آيو.",
    ta: "பயிலரங்கு அறிக்கைகள், வடிவமைப்பு ஆவணங்கள், சந்தைக் கணக்கெடுப்புகள் அடங்கிய பகிரப்பட்ட நூலகத்திலிருந்து, இந்தியக் கைவினை பற்றிய கேள்விகளுக்கு QalaConnect பதில் அளிக்கிறது; மூலப் பக்கங்களிலிருந்து படங்களையும் காட்டுகிறது. நூலகத்தில் 16 ஆவணங்கள் உள்ளன; அவை 962 படங்களுடன் 598 பகுதிகளாகப் பிரிக்கப்பட்டுள்ளன; ஸ்கேன் செய்யப்பட்ட பக்கங்கள் ஓசிஆர் மூலம் படிக்கப்பட்டுள்ளன. டிசம்பர் 20 அன்று, இது மடிக்கணினியிலிருந்து இணையத்துக்கு, இயங்கும் முன்வடிவமாக மாறியது.",
    te: "QalaConnect కార్యశాల నివేదికలు, డిజైన్ పత్రాలు, మార్కెట్ సర్వేల ఉమ్మడి గ్రంథాలయం నుండి భారతీయ హస్తకళల గురించిన ప్రశ్నలకు సమాధానాలు ఇస్తుంది; మూల పేజీలలోని చిత్రాలను కూడా చూపిస్తుంది. గ్రంథాలయంలో 16 పత్రాలు ఉన్నాయి; అవి 598 భాగాలుగా విభజించబడి, 962 చిత్రాలను కలిగి ఉన్నాయి; స్కాన్ చేసిన పేజీలను ఓసీఆర్ ద్వారా చదివారు. 20 డిసెంబర్‌న ఇది ల్యాప్‌టాప్ నుండి వెబ్‌కు, పనిచేసే ప్రోటోటైప్‌గా చేరింది.",
    ur: "QalaConnect ورکشاپ کی رپورٹوں، ڈیزائن کی دستاویزات اور بازار کے سروے کی ایک مشترکہ لائبریری سے ہندوستانی دستکاری کے بارے میں سوالات کے جواب دیتا ہے، اور ماخذ کے صفحات کی تصاویر بھی دکھاتا ہے۔ لائبریری میں 16 دستاویزات ہیں، جو 598 اقتباسات میں تقسیم ہیں اور جن میں 962 تصاویر ہیں؛ اسکین کیے گئے صفحات او سی آر سے پڑھے گئے ہیں۔ 20 دسمبر کو یہ لیپ ٹاپ سے ویب پر ایک چالو پروٹوٹائپ کی صورت میں منتقل ہو گیا۔"
  },
  "img2mesh: image to 3D": {
    gu: "img2mesh: ચિત્રમાંથી 3ડી",
    kn: "img2mesh: ಚಿತ್ರದಿಂದ 3ಡಿ",
    ks: "img2mesh: تصویرِ پؠٹھٕ 3ڈی",
    ml: "img2mesh: ചിത്രത്തിൽനിന്ന് 3ഡി",
    mr: "img2mesh: चित्रापासून 3डी",
    or: "img2mesh: ଚିତ୍ରରୁ 3ଡି",
    pa: "img2mesh: ਤਸਵੀਰ ਤੋਂ 3ਡੀ",
    sd: "img2mesh: تصوير کان 3ڊي",
    ta: "img2mesh: படத்திலிருந்து 3டி",
    te: "img2mesh: చిత్రం నుండి 3డీ",
    ur: "img2mesh: تصویر سے 3ڈی"
  },
  "Turning an image into a 3D model.": {
    gu: "ચિત્રને 3ડી મોડેલમાં ફેરવવું.",
    kn: "ಒಂದು ಚಿತ್ರವನ್ನು 3ಡಿ ಮಾದರಿಯಾಗಿ ಪರಿವರ್ತಿಸುವುದು.",
    ks: "کُنہِ تصویرِ 3ڈی ماڈلس منٛز بدلاوُن۔",
    ml: "ഒരു ചിത്രത്തെ 3ഡി മോഡലാക്കി മാറ്റുന്നു.",
    mr: "चित्राचे 3डी मॉडेलमध्ये रूपांतर करणे.",
    or: "ଗୋଟିଏ ଚିତ୍ରକୁ 3ଡି ମଡେଲରେ ପରିଣତ କରିବା।",
    pa: "ਕਿਸੇ ਤਸਵੀਰ ਨੂੰ 3ਡੀ ਮਾਡਲ ਵਿੱਚ ਬਦਲਣਾ।",
    sd: "ڪنهن تصوير کي 3ڊي ماڊل ۾ بدلائڻ.",
    ta: "ஒரு படத்தை 3டி மாதிரியாக மாற்றுதல்.",
    te: "ఒక చిత్రాన్ని 3డీ మోడల్‌గా మార్చడం.",
    ur: "کسی تصویر کو 3ڈی ماڈل میں بدلنا۔"
  },
  "img2mesh is the Centre's image-to-3D maker, and it has a working demo. Next come the phone as a client, a cloud GPU and a stronger model behind the same interface.": {
    gu: "img2mesh કેન્દ્રનું ચિત્રમાંથી 3ડી બનાવતું સાધન છે, અને તેનો એક કાર્યરત ડેમો છે. હવે પછી ક્લાયન્ટ તરીકે ફોન, ક્લાઉડ જીપીયુ અને એ જ ઇન્ટરફેસ પાછળ વધુ શક્તિશાળી મોડેલ આવશે.",
    kn: "img2mesh ಎಂಬುದು ಚಿತ್ರದಿಂದ 3ಡಿ ಮಾದರಿ ರಚಿಸುವ ಕೇಂದ್ರದ ಸಾಧನ; ಇದರ ಕಾರ್ಯನಿರ್ವಹಿಸುವ ಒಂದು ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಸಿದ್ಧವಿದೆ. ಮುಂದೆ, ಕ್ಲೈಂಟ್ ಆಗಿ ಫೋನ್, ಹಾಗೂ ಅದೇ ಇಂಟರ್‌ಫೇಸ್‌ನ ಹಿಂದೆ ಒಂದು ಕ್ಲೌಡ್ ಜಿಪಿಯು ಮತ್ತು ಇನ್ನಷ್ಟು ಸಮರ್ಥ ಮಾದರಿ ಬರಲಿವೆ.",
    ks: "img2mesh چھُ مرکزُک تصویرِ پؠٹھٕ 3ڈی بناون وول اوزار، تہٕ امیُک اکھ کارآمد ڈیمو چھُ تیار۔ برٛونٛہہ کُن یِیہِ فون کلائنٹ کِس طور، اکھ کلاؤڈ جی پی یو تہٕ تتھٕے انٹرفیسس پتہٕ کَنہِ اکھ زیٛادٕ مضبوط ماڈل۔",
    ml: "ചിത്രത്തിൽനിന്ന് 3ഡി മോഡൽ നിർമിക്കുന്ന കേന്ദ്രത്തിന്റെ ഉപകരണമാണ് img2mesh; ഇതിന് പ്രവർത്തിക്കുന്ന ഒരു ഡെമോയുണ്ട്. അടുത്തതായി, ഒരേ ഇന്റർഫേസിനു പിന്നിൽ, ക്ലയന്റായി ഫോൺ, ഒരു ക്ലൗഡ് ജിപിയു, കൂടുതൽ കരുത്തുള്ള ഒരു മോഡൽ എന്നിവ വരും.",
    mr: "img2mesh हे चित्रापासून 3डी मॉडेल बनवणारे केंद्राचे साधन आहे, आणि त्याचा एक कार्यरत डेमो आहे. यानंतर क्लायंट म्हणून फोन, आणि त्याच इंटरफेसमागे एक क्लाउड जीपीयू आणि अधिक सक्षम मॉडेल येतील.",
    or: "img2mesh ହେଉଛି କେନ୍ଦ୍ରର ଚିତ୍ରରୁ 3ଡି ତିଆରି କରିବା ସାଧନ, ଏବଂ ଏହାର ଏକ କାମ କରୁଥିବା ଡେମୋ ଅଛି। ଏହା ପରେ ଫୋନ୍ କ୍ଲାଏଣ୍ଟ ଭାବରେ ଯୋଡ଼ାଯିବ, ଏବଂ ସେହି ସମାନ ଇଣ୍ଟରଫେସ ପଛରେ ଏକ କ୍ଲାଉଡ୍ ଜିପିୟୁ ଓ ଏକ ଅଧିକ ଶକ୍ତିଶାଳୀ ମଡେଲ ଆସିବ।",
    pa: "img2mesh ਕੇਂਦਰ ਦਾ ਤਸਵੀਰ ਤੋਂ 3ਡੀ ਬਣਾਉਣ ਵਾਲਾ ਸੰਦ ਹੈ, ਅਤੇ ਇਸ ਦਾ ਇੱਕ ਕੰਮ ਕਰਦਾ ਡੈਮੋ ਹੈ। ਅੱਗੇ ਫ਼ੋਨ ਕਲਾਇੰਟ ਵਜੋਂ ਆਵੇਗਾ, ਅਤੇ ਉਸੇ ਇੰਟਰਫ਼ੇਸ ਦੇ ਪਿੱਛੇ ਇੱਕ ਕਲਾਊਡ ਜੀਪੀਯੂ ਅਤੇ ਇੱਕ ਵਧੇਰੇ ਸਮਰੱਥ ਮਾਡਲ।",
    sd: "img2mesh مرڪز جو تصوير مان 3ڊي ماڊل ٺاهيندڙ اوزار آهي، ۽ ان جو هڪ ڪم ڪندڙ ڊيمو موجود آهي. اڳتي فون کي ڪلائنٽ طور، هڪ ڪلائوڊ جي پي يو ۽ ساڳئي انٽرفيس پويان هڪ وڌيڪ طاقتور ماڊل ايندا.",
    ta: "img2mesh என்பது, படத்திலிருந்து 3டி மாதிரியை உருவாக்கும் மையத்தின் கருவி; இதற்கு இயங்கும் செயல்விளக்கம் ஒன்று உள்ளது. அடுத்து, கிளையன்டாகக் கைப்பேசி, மேகக் கணிமை ஜிபியு, அதே இடைமுகத்தின் பின்னால் மேலும் வலுவான ஒரு மாதிரி ஆகியவை வர உள்ளன.",
    te: "img2mesh అనేది చిత్రం నుండి 3డీ మోడల్‌ను రూపొందించే కేంద్రం సాధనం; దీనికి పనిచేసే ఒక డెమో ఉంది. తదుపరి ఫోన్‌ను క్లయింట్‌గా జోడిస్తారు; అదే ఇంటర్‌ఫేస్ వెనుక ఒక క్లౌడ్ జీపీయూ, మరింత సమర్థమైన మోడల్ వస్తాయి.",
    ur: "img2mesh مرکز کا تصویر سے 3ڈی بنانے والا آلہ ہے، اور اس کا ایک کام کرتا ہوا ڈیمو موجود ہے۔ آگے فون بطور کلائنٹ، ایک کلاؤڈ جی پی یو اور اسی انٹرفیس کے پیچھے ایک زیادہ طاقتور ماڈل آئیں گے۔"
  },
  "Craft Setu": {
    gu: "Craft Setu",
    kn: "Craft Setu",
    ks: "Craft Setu",
    ml: "Craft Setu",
    mr: "Craft Setu",
    or: "Craft Setu",
    pa: "Craft Setu",
    sd: "Craft Setu",
    ta: "Craft Setu",
    te: "Craft Setu",
    ur: "Craft Setu"
  },
  "The DCH umbrella portal for crafts, artisans and the markets they sell in.": {
    gu: "હસ્તકલાઓ, કારીગરો અને તેઓ જ્યાં વેચાણ કરે છે તે બજારો માટે ડેવલપમેન્ટ કમિશનર (હસ્તકલા)ની કચેરીનું છત્ર પોર્ટલ.",
    kn: "ಕರಕುಶಲ ಕಲೆಗಳು, ಕುಶಲಕರ್ಮಿಗಳು ಮತ್ತು ಅವರು ಮಾರಾಟ ಮಾಡುವ ಮಾರುಕಟ್ಟೆಗಳಿಗಾಗಿ ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರ (ಕರಕುಶಲ ವಸ್ತುಗಳು) ಕಚೇರಿಯ ಸಮಗ್ರ ಪೋರ್ಟಲ್.",
    ks: "دستکٲرین، دستکارن تہٕ تِمن بازرن خٲطرٕ، یِمن منٛز تِم کٕنان چھِ، دفتر ترقیاتی کمشنر (دستکٲری) ہُنٛد جامع پورٹل۔",
    ml: "കരകൗശലങ്ങൾക്കും കരകൗശല കലാകാരന്മാർക്കും അവർ വിൽപന നടത്തുന്ന വിപണികൾക്കുമായുള്ള, കരകൗശല വികസന കമ്മീഷണറുടെ ഓഫീസിന്റെ സമഗ്ര പോർട്ടൽ.",
    mr: "हस्तकला, कारागीर आणि ते ज्या बाजारपेठांमध्ये विक्री करतात त्या बाजारपेठा यांच्यासाठी विकास आयुक्त (हस्तकला) कार्यालयाचे छत्र पोर्टल.",
    or: "କାରୁଶିଳ୍ପ, କାରିଗର ଏବଂ ସେମାନେ ଯେଉଁ ବଜାରରେ ବିକ୍ରି କରନ୍ତି, ସେଗୁଡ଼ିକ ପାଇଁ ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ କାର୍ଯ୍ୟାଳୟର ଛତ୍ର ପୋର୍ଟାଲ।",
    pa: "ਦਸਤਕਾਰੀਆਂ, ਕਾਰੀਗਰਾਂ ਅਤੇ ਉਨ੍ਹਾਂ ਬਾਜ਼ਾਰਾਂ ਲਈ, ਜਿਨ੍ਹਾਂ ਵਿੱਚ ਉਹ ਵੇਚਦੇ ਹਨ, ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦਫ਼ਤਰ ਦਾ ਛਤਰੀ ਪੋਰਟਲ।",
    sd: "ترقياتي ڪمشنر (دستڪاري) جي دفتر جو جامع پورٽل، دستڪارين، ڪاريگرن ۽ انهن بازارن لاءِ جن ۾ اهي وڪرو ڪن ٿا.",
    ta: "கைவினைகள், கைவினைஞர்கள், அவர்கள் விற்பனை செய்யும் சந்தைகள் ஆகியவற்றுக்கான, வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்) அலுவலகத்தின் குடை இணையதளம்.",
    te: "హస్తకళలు, హస్తకళాకారులు, వారు అమ్మే మార్కెట్ల కోసం డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు) కార్యాలయం సమగ్ర పోర్టల్.",
    ur: "دستکاریوں، کاریگروں اور ان بازاروں کے لیے جن میں وہ فروخت کرتے ہیں، دفتر ترقیاتی کمشنر (دستکاری) کا جامع پورٹل۔"
  },
  "Craft Setu (ai-craftkgp.in), the DCH umbrella portal, carries 18 workshop crafts with 17 toolkits, 22 processes, 174 process steps and 297 tools, 55 artisan webpages and 2,075 NGOs and agencies. The national artisan register, about 29.7 lakh records so far, sits behind an official login, with mobile numbers masked and no bulk download. Through Craft Connect, artisans reach India Handmade, Amazon Karigar, Flipkart and Meesho, with GST help and a courier finder; Craft Setu takes no commission.": {
    gu: "ડેવલપમેન્ટ કમિશનર (હસ્તકલા)ની કચેરીનું છત્ર પોર્ટલ Craft Setu (ai-craftkgp.in) કાર્યશાળાઓની 18 હસ્તકલાઓ, 17 ટૂલકિટ, 22 પ્રક્રિયાઓ, 174 પ્રક્રિયા-પગલાં અને 297 સાધનો સાથે, તથા 55 કારીગર વેબપેજ અને 2,075 એનજીઓ અને એજન્સીઓ ધરાવે છે. રાષ્ટ્રીય કારીગર રજિસ્ટર, જેમાં અત્યાર સુધી આશરે 29.7 લાખ અભિલેખો છે, સત્તાવાર લોગિન પાછળ રહે છે; તેમાં મોબાઇલ નંબર છુપાવેલા રહે છે અને બલ્ક ડાઉનલોડ નથી. Craft Connect દ્વારા કારીગરો India Handmade, Amazon Karigar, Flipkart અને Meesho સુધી પહોંચે છે, જીએસટી માટેની મદદ અને કુરિયર શોધવાની સુવિધા સાથે; Craft Setu કોઈ કમિશન લેતું નથી.",
    kn: "ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರ (ಕರಕುಶಲ ವಸ್ತುಗಳು) ಕಚೇರಿಯ ಸಮಗ್ರ ಪೋರ್ಟಲ್ ಆದ Craft Setu (ai-craftkgp.in) ತಾಣದಲ್ಲಿ ಕಾರ್ಯಾಗಾರಗಳ 18 ಕರಕುಶಲ ಕಲೆಗಳಿವೆ — 17 ಟೂಲ್‌ಕಿಟ್‌ಗಳು, 22 ಪ್ರಕ್ರಿಯೆಗಳು, 174 ಪ್ರಕ್ರಿಯಾ ಹಂತಗಳು ಮತ್ತು 297 ಉಪಕರಣಗಳ ಸಹಿತ — ಜೊತೆಗೆ ಕುಶಲಕರ್ಮಿಗಳ 55 ವೆಬ್‌ಪುಟಗಳು ಮತ್ತು 2,075 ಸರ್ಕಾರೇತರ ಸಂಸ್ಥೆಗಳು ಹಾಗೂ ಏಜೆನ್ಸಿಗಳು. ಇದುವರೆಗೆ ಸುಮಾರು 29.7 ಲಕ್ಷ ದಾಖಲೆಗಳಿರುವ ರಾಷ್ಟ್ರೀಯ ಕುಶಲಕರ್ಮಿ ನೋಂದಣಿ ಪಟ್ಟಿಯು ಅಧಿಕೃತ ಲಾಗಿನ್ ಮೂಲಕ ಮಾತ್ರ ತೆರೆದುಕೊಳ್ಳುತ್ತದೆ; ಅದರಲ್ಲಿ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಗಳನ್ನು ಮರೆಮಾಡಲಾಗಿರುತ್ತದೆ ಮತ್ತು ಒಟ್ಟಾಗಿ ಡೌನ್‌ಲೋಡ್ ಮಾಡುವ ಸೌಲಭ್ಯವಿಲ್ಲ. Craft Connect ಮೂಲಕ ಕುಶಲಕರ್ಮಿಗಳು India Handmade, Amazon Karigar, Flipkart ಮತ್ತು Meesho ವೇದಿಕೆಗಳನ್ನು ತಲುಪುತ್ತಾರೆ, ಜೊತೆಗೆ ಜಿಎಸ್‌ಟಿ ನೆರವು ಮತ್ತು ಕೊರಿಯರ್ ಹುಡುಕುವ ಸೌಲಭ್ಯವೂ ದೊರೆಯುತ್ತದೆ; Craft Setu ತಾಣವು ಯಾವುದೇ ಕಮಿಷನ್ ಪಡೆಯುವುದಿಲ್ಲ.",
    ks: "Craft Setu (ai-craftkgp.in)، یُس دفتر ترقیاتی کمشنر (دستکٲری) ہُنٛد جامع پورٹل چھُ، تتھ پؠٹھ چھِ ورکشاپن ہٕنٛزٕ 18 دستکٲریہِ — 17 ٹول کِٹن، 22 عملن، عملٕکین 174 قدمن تہٕ 297 اوزارن سٟتؠ — دستکارن ہٕنٛدؠ 55 ویب صفہٕ تہٕ 2،075 این جی او تہٕ ایجنسیہِ۔ قومی دستکار رجسٹر، یتھ منٛز وُنی تام تقریباً 29.7 لاکھ ریکارڈ چھِ، چھُ اکہِ سرکٲری لاگ اِن پتہٕ کَنہِ، موبائل نمبر چھِ پوشیدٕ تھاونہٕ یِوان تہٕ بلک ڈاوُنلوڈ چھُنہٕ ممکن۔ Craft Connect ذریعہٕ چھِ دستکار India Handmade، Amazon Karigar، Flipkart تہٕ Meesho تام واتان، جی ایس ٹی متعلق مدد تہٕ کوریئر ژھانٛڈن وٲلِس اوزارس سٟتؠ؛ Craft Setu چھُنہٕ کانٛہہ کمیشن نِوان۔",
    ml: "Craft Setu (ai-craftkgp.in) എന്ന, കരകൗശല വികസന കമ്മീഷണറുടെ ഓഫീസിന്റെ സമഗ്ര പോർട്ടലിൽ, 17 ടൂൾകിറ്റുകൾ, 22 പ്രക്രിയകൾ, 174 പ്രക്രിയാ ഘട്ടങ്ങൾ, 297 പണിയായുധങ്ങൾ എന്നിവയോടു കൂടിയ 18 ശിൽപശാലാ കരകൗശലങ്ങളും, കരകൗശല കലാകാരന്മാരുടെ 55 വെബ്പേജുകളും, 2,075 എൻജിഒകളും ഏജൻസികളുമുണ്ട്. ഇതുവരെ ഏകദേശം 29.7 ലക്ഷം രേഖകളുള്ള ദേശീയ കരകൗശല കലാകാരന്മാരുടെ രജിസ്റ്റർ ഔദ്യോഗിക ലോഗിനു പിന്നിലാണ്; മൊബൈൽ നമ്പറുകൾ മറച്ചിരിക്കുന്നു, ബൾക്ക് ഡൗൺലോഡ് ഇല്ല. Craft Connect വഴി കരകൗശല കലാകാരന്മാർ India Handmade, Amazon Karigar, Flipkart, Meesho എന്നിവയിലേക്ക് എത്തുന്നു, ജിഎസ്ടി സഹായവും കൊറിയർ കണ്ടെത്താനുള്ള സൗകര്യവും സഹിതം; Craft Setu ഒരു കമ്മീഷനും ഈടാക്കുന്നില്ല.",
    mr: "विकास आयुक्त (हस्तकला) कार्यालयाचे छत्र पोर्टल Craft Setu (ai-craftkgp.in) यावर कार्यशाळांमधील 18 हस्तकला आहेत — 17 टूलकिट, 22 प्रक्रिया, 174 प्रक्रिया-टप्पे आणि 297 साधनांसह — तसेच कारागिरांची 55 वेबपाने आणि 2,075 स्वयंसेवी संस्था आणि एजन्सी. राष्ट्रीय कारागीर नोंदवही, ज्यात आतापर्यंत सुमारे 29.7 लाख नोंदी आहेत, केवळ अधिकृत लॉगिननंतरच उघडते; त्यात मोबाइल क्रमांक लपवलेले असतात आणि एकगठ्ठा डाउनलोड करता येत नाही. Craft Connect च्या माध्यमातून कारागीर India Handmade, Amazon Karigar, Flipkart आणि Meesho पर्यंत पोहोचतात, सोबत जीएसटीसाठी मदत आणि कुरिअर शोधण्याची सुविधा मिळते; Craft Setu कोणतेही कमिशन घेत नाही.",
    or: "ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ କାର୍ଯ୍ୟାଳୟର ଛତ୍ର ପୋର୍ଟାଲ Craft Setu (ai-craftkgp.in)ରେ କର୍ମଶାଳାର 18ଟି କାରୁଶିଳ୍ପ ଅଛି, 17ଟି ଟୁଲକିଟ, 22ଟି ପ୍ରକ୍ରିୟା, 174ଟି ପ୍ରକ୍ରିୟା-ପାହାଚ ଏବଂ 297ଟି ଉପକରଣ ସହିତ, ଏବଂ 55ଟି କାରିଗର ୱେବପୃଷ୍ଠା ଓ 2,075ଟି ଏନଜିଓ ଏବଂ ସଂସ୍ଥା। ଜାତୀୟ କାରିଗର ପଞ୍ଜିକା, ଯେଉଁଥିରେ ଏପର୍ଯ୍ୟନ୍ତ ପ୍ରାୟ 29.7 ଲକ୍ଷ ଅଭିଲେଖ ଅଛି, କେବଳ ସରକାରୀ ଲଗଇନ୍ ପଛରେ ରହେ, ମୋବାଇଲ ନମ୍ବର ଲୁଚାଯାଇଥାଏ ଏବଂ ବଲ୍କ ଡାଉନଲୋଡ୍ ନାହିଁ। Craft Connect ମାଧ୍ୟମରେ କାରିଗରମାନେ India Handmade, Amazon Karigar, Flipkart ଏବଂ Meesho ପର୍ଯ୍ୟନ୍ତ ପହଞ୍ଚନ୍ତି, ଜିଏସଟି ସହାୟତା ଏବଂ ଏକ କୁରିଅର ସନ୍ଧାନ ସୁବିଧା ସହିତ; Craft Setu କୌଣସି କମିଶନ ନିଏ ନାହିଁ।",
    pa: "ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦਫ਼ਤਰ ਦੇ ਛਤਰੀ ਪੋਰਟਲ Craft Setu (ai-craftkgp.in) ’ਤੇ ਵਰਕਸ਼ਾਪਾਂ ਦੀਆਂ 18 ਦਸਤਕਾਰੀਆਂ ਹਨ — 17 ਟੂਲਕਿਟਾਂ, 22 ਪ੍ਰਕਿਰਿਆਵਾਂ, 174 ਪ੍ਰਕਿਰਿਆ-ਕਦਮਾਂ ਅਤੇ 297 ਸੰਦਾਂ ਸਮੇਤ — ਅਤੇ 55 ਕਾਰੀਗਰ ਵੈੱਬਪੰਨੇ ਅਤੇ 2,075 ਐੱਨਜੀਓ ਅਤੇ ਏਜੰਸੀਆਂ। ਰਾਸ਼ਟਰੀ ਕਾਰੀਗਰ ਰਜਿਸਟਰ, ਜਿਸ ਵਿੱਚ ਹੁਣ ਤੱਕ ਲਗਭਗ 29.7 ਲੱਖ ਰਿਕਾਰਡ ਹਨ, ਸਿਰਫ਼ ਅਧਿਕਾਰਤ ਲੌਗਇਨ ਰਾਹੀਂ ਖੁੱਲ੍ਹਦਾ ਹੈ; ਇਸ ਵਿੱਚ ਮੋਬਾਈਲ ਨੰਬਰ ਲੁਕੇ ਰਹਿੰਦੇ ਹਨ ਅਤੇ ਥੋਕ ਵਿੱਚ ਡਾਊਨਲੋਡ ਦੀ ਸਹੂਲਤ ਨਹੀਂ ਹੈ। Craft Connect ਰਾਹੀਂ ਕਾਰੀਗਰ India Handmade, Amazon Karigar, Flipkart ਅਤੇ Meesho ਤੱਕ ਪਹੁੰਚਦੇ ਹਨ, ਜਿਸ ਨਾਲ ਜੀਐੱਸਟੀ ਵਿੱਚ ਮਦਦ ਅਤੇ ਕੂਰੀਅਰ ਲੱਭਣ ਦੀ ਸਹੂਲਤ ਵੀ ਮਿਲਦੀ ਹੈ; Craft Setu ਕੋਈ ਕਮਿਸ਼ਨ ਨਹੀਂ ਲੈਂਦਾ।",
    sd: "ترقياتي ڪمشنر (دستڪاري) جي دفتر جي جامع پورٽل Craft Setu (ai-craftkgp.in) تي ورڪشاپن جون 18 دستڪاريون آهن — 17 ٽول ڪٽن، 22 عملن، عمل جي 174 قدمن ۽ 297 اوزارن سان — ۽ ڪاريگرن جا 55 ويب صفحا ۽ 2,075 اين جي اوز ۽ ايجنسيون. ڪاريگرن جو قومي رجسٽر، جنهن ۾ اڃا تائين لڳ ڀڳ 29.7 لک رڪارڊ آهن، هڪ سرڪاري لاگ ان پويان رکيل آهي؛ ان ۾ موبائل نمبر لڪيل رهن ٿا ۽ بلڪ ڊائون لوڊ جي سهولت ناهي. Craft Connect وسيلي ڪاريگر India Handmade، Amazon Karigar، Flipkart ۽ Meesho تائين پهچن ٿا، جي ايس ٽي ۾ مدد ۽ ڪوريئر ڳولڻ جي سهولت سان؛ Craft Setu ڪميشن نٿو وٺي.",
    ta: "வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்) அலுவலகத்தின் குடை இணையதளமான Craft Setu (ai-craftkgp.in), பயிலரங்குகளின் 18 கைவினைகளை — 17 கருவித்தொகுப்புகள், 22 செயல்முறைகள், 174 செயல்முறைப் படிநிலைகள், 297 கருவிகளுடன் — கொண்டுள்ளது; 55 கைவினைஞர் இணையப் பக்கங்களும் 2,075 அரசு சார்பற்ற அமைப்புகளும் முகமைகளும் அதில் உள்ளன. இதுவரை சுமார் 29.7 லட்சம் பதிவுகளைக் கொண்ட தேசியக் கைவினைஞர் பதிவேடு, அதிகாரப்பூர்வ உள்நுழைவுக்குப் பின்னால் உள்ளது; அதில் கைப்பேசி எண்கள் மறைக்கப்பட்டுள்ளன, மொத்தமாகப் பதிவிறக்கும் வசதி இல்லை. Craft Connect வழியாக, கைவினைஞர்கள் India Handmade, Amazon Karigar, Flipkart, Meesho ஆகியவற்றைச் சென்றடைகின்றனர்; ஜிஎஸ்டி உதவியும் கூரியர் தேடும் வசதியும் உண்டு; Craft Setu எந்தத் தரகுத் தொகையும் பெறுவதில்லை.",
    te: "Craft Setu (ai-craftkgp.in) అనే డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు) కార్యాలయం సమగ్ర పోర్టల్‌లో కార్యశాలలకు చెందిన 18 హస్తకళలు ఉన్నాయి — 17 టూల్‌కిట్‌లు, 22 ప్రక్రియలు, 174 ప్రక్రియ దశలు, 297 సాధనాలతో — అలాగే హస్తకళాకారుల 55 వెబ్‌పేజీలు, 2,075 ప్రభుత్వేతర సంస్థలు మరియు ఏజెన్సీలు. జాతీయ హస్తకళాకారుల రిజిస్టర్ — ఇప్పటివరకు సుమారు 29.7 లక్షల రికార్డులు — అధికారిక లాగిన్ ద్వారా మాత్రమే తెరుచుకుంటుంది; అందులో మొబైల్ నంబర్లు దాచబడి ఉంటాయి, బల్క్ డౌన్‌లోడ్ సౌకర్యం లేదు. Craft Connect ద్వారా హస్తకళాకారులు India Handmade, Amazon Karigar, Flipkart, Meesho వేదికలను చేరుకుంటారు; జీఎస్‌టీ సహాయం, కొరియర్‌ను కనుగొనే సౌకర్యం కూడా లభిస్తాయి. Craft Setu ఎలాంటి కమీషన్ తీసుకోదు.",
    ur: "دفتر ترقیاتی کمشنر (دستکاری) کے جامع پورٹل Craft Setu (ai-craftkgp.in) پر ورکشاپس کی 18 دستکاریاں ہیں، جن کے ساتھ 17 ٹول کٹس، 22 طریقہ ہائے کار، ان کے 174 مراحل اور 297 اوزار ہیں، نیز کاریگروں کے 55 ویب صفحات اور 2,075 این جی اوز اور ایجنسیاں۔ کاریگروں کا قومی رجسٹر، جس میں اب تک تقریباً 29.7 لاکھ ریکارڈ ہیں، صرف سرکاری لاگ ان سے کھلتا ہے؛ اس میں موبائل نمبر چھپے رہتے ہیں اور بلک ڈاؤن لوڈ کی سہولت نہیں ہے۔ Craft Connect کے ذریعے کاریگر India Handmade، Amazon Karigar، Flipkart اور Meesho تک پہنچتے ہیں، ساتھ ہی جی ایس ٹی میں مدد اور کوریئر تلاش کرنے کی سہولت بھی ملتی ہے؛ Craft Setu کوئی کمیشن نہیں لیتا۔"
  },
  "Virtual galleries": {
    gu: "વર્ચ્યુઅલ ગેલેરીઓ",
    kn: "ವರ್ಚುವಲ್ ಗ್ಯಾಲರಿಗಳು",
    ks: "ورچوئل گیلریہِ",
    ml: "വെർച്വൽ ഗാലറികൾ",
    mr: "आभासी दालने",
    or: "ଭର୍ଚୁଆଲ ଗ୍ୟାଲେରୀ",
    pa: "ਵਰਚੁਅਲ ਗੈਲਰੀਆਂ",
    sd: "ورچوئل گيلريون",
    ta: "மெய்நிகர் காட்சியகங்கள்",
    te: "వర్చువల్ గ్యాలరీలు",
    ur: "ورچوئل گیلریاں"
  },
  "Three craft galleries to walk through in the browser.": {
    gu: "બ્રાઉઝરમાં જ ફરીને જોઈ શકાય તેવી ત્રણ હસ્તકલા ગેલેરીઓ.",
    kn: "ಬ್ರೌಸರ್‌ನಲ್ಲೇ ನಡೆದಾಡುತ್ತಾ ನೋಡಬಹುದಾದ ಮೂರು ಕರಕುಶಲ ಗ್ಯಾಲರಿಗಳು.",
    ks: "براؤزرس منٛز پھِرِتھ وُچھنہٕ خٲطرٕ ترٛےٚ دستکٲری گیلریہِ۔",
    ml: "ബ്രൗസറിൽത്തന്നെ നടന്നുകാണാവുന്ന മൂന്നു കരകൗശല ഗാലറികൾ.",
    mr: "ब्राउझरमध्येच फिरून पाहता येणारी हस्तकलेची तीन दालने.",
    or: "ବ୍ରାଉଜରରେ ବୁଲି ଦେଖିହେବା ଭଳି ତିନୋଟି କାରୁଶିଳ୍ପ ଗ୍ୟାଲେରୀ।",
    pa: "ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਹੀ ਘੁੰਮ ਕੇ ਦੇਖੀਆਂ ਜਾ ਸਕਣ ਵਾਲੀਆਂ ਤਿੰਨ ਦਸਤਕਾਰੀ ਗੈਲਰੀਆਂ।",
    sd: "دستڪاريءَ جون ٽي گيلريون، جن ۾ برائوزر ۾ ئي گھمي سگھجي ٿو.",
    ta: "உலாவியிலேயே சுற்றி நடந்து பார்க்கக்கூடிய மூன்று கைவினைக் காட்சியகங்கள்.",
    te: "బ్రౌజర్‌లోనే తిరిగి చూడగలిగే మూడు హస్తకళా గ్యాలరీలు.",
    ur: "دستکاری کی تین گیلریاں، جن میں براؤزر ہی میں گھوما جا سکتا ہے۔"
  },
  "Craft Setu carries three virtual walkthroughs: the Hand Block Printing gallery, the Clay Traditions pavilion and the 3D Heritage Gallery with its Sculpture Court. The Centre has also built a Kallakurichi walkthrough and the Indian Handicrafts Gallery, a market game with a sales dashboard.": {
    gu: "Craft Setu પર ત્રણ વર્ચ્યુઅલ પ્રવાસ છે: હાથ બીબાં છાપકામ ગેલેરી, માટીની પરંપરાઓનો મંડપ, અને તેના શિલ્પ પ્રાંગણ સાથેની 3ડી વારસા ગેલેરી. કેન્દ્રે કલ્લાકુરિચીનો એક વર્ચ્યુઅલ પ્રવાસ અને ભારતીય હસ્તકલા ગેલેરી પણ બનાવી છે, જે વેચાણ ડેશબોર્ડ ધરાવતી એક બજાર-રમત છે.",
    kn: "Craft Setu ತಾಣದಲ್ಲಿ ಮೂರು ವರ್ಚುವಲ್ ಪ್ರವಾಸಗಳಿವೆ: ಕೈ ಅಚ್ಚು ಮುದ್ರಣ ಗ್ಯಾಲರಿ, ಜೇಡಿಮಣ್ಣಿನ ಸಂಪ್ರದಾಯಗಳ ಮಂಟಪ, ಮತ್ತು ತನ್ನ ಶಿಲ್ಪ ಪ್ರಾಂಗಣದೊಂದಿಗಿನ 3ಡಿ ಪರಂಪರೆ ಗ್ಯಾಲರಿ. ಕೇಂದ್ರವು ಕಲ್ಲಕುರಿಚಿಯ ಒಂದು ವರ್ಚುವಲ್ ಪ್ರವಾಸವನ್ನೂ, ಮಾರಾಟ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಹೊಂದಿರುವ ಮಾರುಕಟ್ಟೆ ಆಟವಾದ ಭಾರತೀಯ ಕರಕುಶಲ ಕಲೆಗಳ ಗ್ಯಾಲರಿಯನ್ನೂ ನಿರ್ಮಿಸಿದೆ.",
    ks: "Craft Setu پؠٹھ چھِ ترٛےٚ ورچوئل ٹور: اتھہٕ بلاک چھانپ گیلری، مٹی روایاتن ہُنٛد پویلین، تہٕ پنٕنِس مجسمہٕ صحنس سٟتؠ 3ڈی ورثہٕ گیلری۔ مرکزن چھُ کالاکُرِچی ہُنٛد اکھ ورچوئل ٹور تہِ بنوومُت، تہٕ ہندوستٲنؠ دستکٲری گیلری تہِ، یۄس فروخت ڈیش بورڈ وول اکھ بازر گیم چھےٚ۔",
    ml: "Craft Setu പോർട്ടലിൽ മൂന്നു വെർച്വൽ സഞ്ചാരങ്ങളുണ്ട്: കൈകൊണ്ടുള്ള അച്ചുമുദ്രണ ഗാലറി, കളിമൺ പാരമ്പര്യങ്ങളുടെ പവലിയൻ, ശിൽപാങ്കണത്തോടു കൂടിയ 3ഡി പൈതൃക ഗാലറി. കള്ളക്കുറിച്ചിയുടെ ഒരു വെർച്വൽ സഞ്ചാരവും, വിൽപന ഡാഷ്ബോർഡുള്ള ഒരു വിപണി ഗെയിമായ ഇന്ത്യൻ കരകൗശല ഗാലറിയും കേന്ദ്രം നിർമിച്ചിട്ടുണ്ട്.",
    mr: "Craft Setu वर तीन आभासी फेरफटके आहेत: हाताने ठसा छपाई दालन, मातीच्या परंपरांचा मंडप, आणि शिल्प प्रांगणासह 3डी वारसा दालन. केंद्राने कल्लाकुरिचीचा एक आभासी फेरफटका आणि भारतीय हस्तकला दालनही तयार केले आहे; हे दालन विक्री डॅशबोर्ड असलेला बाजारपेठेचा एक खेळ आहे.",
    or: "Craft Setu-ରେ ତିନୋଟି ଭର୍ଚୁଆଲ ଭ୍ରମଣ ଅଛି: ହାତ ବ୍ଲକ ଛପା ଗ୍ୟାଲେରୀ, ମାଟି ପରମ୍ପରା ମଣ୍ଡପ ଏବଂ ଏହାର ମୂର୍ତ୍ତିକଳା ପ୍ରାଙ୍ଗଣ ସହିତ 3ଡି ଐତିହ୍ୟ ଗ୍ୟାଲେରୀ। କେନ୍ଦ୍ର ମଧ୍ୟ କଲ୍ଲାକୁରିଚିର ଏକ ଭର୍ଚୁଆଲ ଭ୍ରମଣ ଏବଂ ଭାରତୀୟ ହସ୍ତଶିଳ୍ପ ଗ୍ୟାଲେରୀ ତିଆରି କରିଛି, ଯାହା ବିକ୍ରି ଡ୍ୟାସବୋର୍ଡ ଥିବା ଏକ ବଜାର-ଖେଳ।",
    pa: "Craft Setu ’ਤੇ ਤਿੰਨ ਵਰਚੁਅਲ ਸੈਰਾਂ ਹਨ: ਹੱਥ ਨਾਲ ਠੱਪੇ ਦੀ ਛਪਾਈ ਗੈਲਰੀ, ਮਿੱਟੀ ਦੀਆਂ ਪਰੰਪਰਾਵਾਂ ਦਾ ਮੰਡਪ, ਅਤੇ ਆਪਣੇ ਮੂਰਤੀ-ਵਿਹੜੇ ਸਮੇਤ 3ਡੀ ਵਿਰਾਸਤ ਗੈਲਰੀ। ਕੇਂਦਰ ਨੇ ਕੱਲਾਕੁਰਿਚੀ ਦੀ ਇੱਕ ਵਰਚੁਅਲ ਸੈਰ ਅਤੇ ਭਾਰਤੀ ਹਸਤਸ਼ਿਲਪ ਗੈਲਰੀ ਵੀ ਬਣਾਈ ਹੈ, ਜੋ ਵਿਕਰੀ ਡੈਸ਼ਬੋਰਡ ਵਾਲੀ ਇੱਕ ਬਾਜ਼ਾਰ-ਖੇਡ ਹੈ।",
    sd: "Craft Setu تي ٽي ورچوئل سير آهن: هٿ سان ٺپي جي ڇپائيءَ جي گيلري، مٽيءَ جي روايتن جو پويلين، ۽ مجسمن جي صحن سميت 3ڊي ورثي جي گيلري. مرڪز ڪلاڪوريچيءَ جو هڪ ورچوئل سير به ٺاهيو آهي ۽ ڀارتي دستڪاريءَ جي گيلري به، جيڪا وڪري جي ڊيش بورڊ واري هڪ بازار جي راند آهي.",
    ta: "Craft Setu தளத்தில் மூன்று மெய்நிகர் உலாக்கள் உள்ளன: கை அச்சுக்கட்டை அச்சிடுதல் காட்சியகம், களிமண் மரபுகள் மண்டபம், சிற்ப முற்றத்துடன் கூடிய 3டி மரபுக் காட்சியகம். மையம் கள்ளக்குறிச்சி உலா ஒன்றையும், விற்பனைத் தகவல் பலகையுடன் கூடிய சந்தை விளையாட்டான இந்தியக் கைவினைப் பொருட்கள் காட்சியகத்தையும் உருவாக்கியுள்ளது.",
    te: "Craft Setu పోర్టల్‌లో మూడు వర్చువల్ పర్యటనలు ఉన్నాయి: చేతి అచ్చు అద్దకం గ్యాలరీ, మట్టి సంప్రదాయాల మండపం, శిల్పకళా ప్రాంగణంతో కూడిన 3డీ వారసత్వ గ్యాలరీ. కేంద్రం కళ్లకురిచి వర్చువల్ పర్యటనను, భారతీయ హస్తకళల గ్యాలరీని కూడా నిర్మించింది; భారతీయ హస్తకళల గ్యాలరీ అమ్మకాల డ్యాష్‌బోర్డ్‌తో కూడిన ఒక మార్కెట్ ఆట.",
    ur: "Craft Setu پر تین ورچوئل سیر ہیں: ہاتھ سے ٹھپے کی چھپائی کی گیلری، مٹی کی روایات کا پویلین اور اپنے مجسموں کے صحن کے ساتھ 3ڈی ورثہ گیلری۔ مرکز نے کلاکوریچی کی ایک ورچوئل سیر اور ہندوستانی دستکاری گیلری بھی بنائی ہے، جو فروخت کے ڈیش بورڈ والا بازار کا ایک کھیل ہے۔"
  },
  "Kala Vigyan": {
    gu: "Kala Vigyan",
    kn: "Kala Vigyan",
    ks: "Kala Vigyan",
    ml: "Kala Vigyan",
    mr: "Kala Vigyan",
    or: "Kala Vigyan",
    pa: "Kala Vigyan",
    sd: "Kala Vigyan",
    ta: "Kala Vigyan",
    te: "Kala Vigyan",
    ur: "Kala Vigyan"
  },
  "The science behind each craft, with every figure checked against a quoted source.": {
    gu: "દરેક હસ્તકલા પાછળનું વિજ્ઞાન, જેમાં દરેક આંકડો અવતરણ સાથેના કોઈ સ્રોત સામે ચકાસવામાં આવ્યો છે.",
    kn: "ಪ್ರತಿಯೊಂದು ಕರಕುಶಲ ಕಲೆಯ ಹಿಂದಿನ ವಿಜ್ಞಾನ; ಪ್ರತಿಯೊಂದು ಅಂಕಿಯನ್ನೂ ಉಲ್ಲೇಖಿತ ಮೂಲದೊಂದಿಗೆ ಪರಿಶೀಲಿಸಲಾಗಿದೆ.",
    ks: "ہر دستکٲری پتہٕ کَنہِ سائنس، یتھ منٛز ہر عدد کُنہِ اقتباس کرنہٕ آمٕتِس ماخذس سٟتؠ جانچنہٕ آمُت چھُ۔",
    ml: "ഓരോ കരകൗശലത്തിന്റെയും പിന്നിലെ ശാസ്ത്രം, ഓരോ സംഖ്യയും ഉദ്ധരിച്ച ഒരു ഉറവിടവുമായി ഒത്തുനോക്കി.",
    mr: "प्रत्येक हस्तकलेमागील विज्ञान, ज्यातील प्रत्येक आकडा उद्धृत स्रोताशी पडताळलेला आहे.",
    or: "ପ୍ରତ୍ୟେକ କାରୁଶିଳ୍ପ ପଛର ବିଜ୍ଞାନ, ଯାହାର ପ୍ରତ୍ୟେକ ସଂଖ୍ୟା ଏକ ଉଦ୍ଧୃତ ଉତ୍ସ ସହିତ ଯାଞ୍ଚ କରାଯାଇଛି।",
    pa: "ਹਰ ਦਸਤਕਾਰੀ ਦੇ ਪਿੱਛੇ ਦਾ ਵਿਗਿਆਨ, ਜਿਸ ਦਾ ਹਰ ਅੰਕੜਾ ਕਿਸੇ ਹਵਾਲਾ ਦਿੱਤੇ ਸਰੋਤ ਨਾਲ ਮਿਲਾ ਕੇ ਜਾਂਚਿਆ ਗਿਆ ਹੈ।",
    sd: "هر دستڪاريءَ پويان سائنس، جنهن جي هر انگ کي ڪنهن نقل ڪيل ذريعي سان جاچيو ويو آهي.",
    ta: "ஒவ்வொரு கைவினைக்கும் பின்னால் உள்ள அறிவியல்; இதில் ஒவ்வொரு எண் விவரமும் மேற்கோள் காட்டப்பட்ட ஒரு மூலத்துடன் சரிபார்க்கப்படுகிறது.",
    te: "ప్రతి హస్తకళ వెనుక ఉన్న శాస్త్రం; ప్రతి సంఖ్యను ఉదహరించిన ఒక మూలంతో సరిచూశారు.",
    ur: "ہر دستکاری کے پیچھے کی سائنس، جس کا ہر عدد کسی حوالہ دیے گئے ماخذ سے جانچا گیا ہے۔"
  },
  "Kala Vigyan sets out the science behind craft for the workshop traditions. Every craft page is built to the Kutch Ajrakh standard: open-licence pictures found and credited, maps from the craft's own places, interactive figures from cited facts, and PDF and Word downloads. Every figure, unit and date in an answer must match a quoted source, or the sentence is held back; expert validation comes next.": {
    gu: "Kala Vigyan કાર્યશાળાઓની પરંપરાઓ માટે હસ્તકલા પાછળનું વિજ્ઞાન રજૂ કરે છે. દરેક હસ્તકલા-પૃષ્ઠ કચ્છ અજરખના ધોરણે બનાવવામાં આવે છે: શોધીને શ્રેય સાથે મૂકેલાં મુક્ત લાઇસન્સવાળાં ચિત્રો, હસ્તકલાનાં પોતાનાં સ્થળોના નકશા, સંદર્ભ સાથેનાં તથ્યોમાંથી બનેલી ઇન્ટરેક્ટિવ આકૃતિઓ, અને PDF અને વર્ડમાં ડાઉનલોડ. કોઈ જવાબમાંનો દરેક આંકડો, એકમ અને તારીખ અવતરણ સાથેના કોઈ સ્રોત સાથે મેળ ખાતાં હોવાં જોઈએ, નહીં તો તે વાક્ય અટકાવી રાખવામાં આવે છે; હવે પછી નિષ્ણાતો દ્વારા ચકાસણી થશે.",
    kn: "Kala Vigyan ಜಾಲತಾಣವು ಕಾರ್ಯಾಗಾರಗಳ ಸಂಪ್ರದಾಯಗಳಿಗಾಗಿ ಕರಕುಶಲ ಕಲೆಯ ಹಿಂದಿನ ವಿಜ್ಞಾನವನ್ನು ನಿರೂಪಿಸುತ್ತದೆ. ಪ್ರತಿಯೊಂದು ಕರಕುಶಲ ಪುಟವನ್ನೂ ಕಚ್ ಅಜ್ರಖ್ ಮಾನದಂಡಕ್ಕೆ ತಕ್ಕಂತೆ ನಿರ್ಮಿಸಲಾಗುತ್ತದೆ: ಹುಡುಕಿ, ಶ್ರೇಯ ನೀಡಿದ ಮುಕ್ತ ಪರವಾನಗಿಯ ಚಿತ್ರಗಳು, ಆ ಕರಕುಶಲ ಕಲೆಯ ತನ್ನದೇ ಸ್ಥಳಗಳ ನಕ್ಷೆಗಳು, ಉಲ್ಲೇಖಿತ ಸಂಗತಿಗಳಿಂದ ರೂಪಿಸಿದ ಸಂವಾದಾತ್ಮಕ ರೇಖಾಚಿತ್ರಗಳು, ಮತ್ತು PDF ಹಾಗೂ ವರ್ಡ್ ಡೌನ್‌ಲೋಡ್‌ಗಳು. ಒಂದು ಉತ್ತರದಲ್ಲಿನ ಪ್ರತಿಯೊಂದು ಅಂಕಿ, ಏಕಮಾನ ಮತ್ತು ದಿನಾಂಕವು ಉಲ್ಲೇಖಿತ ಮೂಲಕ್ಕೆ ಹೊಂದಿಕೆಯಾಗಬೇಕು, ಇಲ್ಲದಿದ್ದರೆ ಆ ವಾಕ್ಯವನ್ನು ತಡೆಹಿಡಿಯಲಾಗುತ್ತದೆ; ಮುಂದೆ ತಜ್ಞರ ಪರಿಶೀಲನೆ ನಡೆಯಲಿದೆ.",
    ks: "Kala Vigyan چھُ ورکشاپ روایاتن خٲطرٕ دستکٲری پتہٕ کَنہِ سائنس پیش کران۔ ہر دستکٲری صفہٕ چھُ کَچھ اجرک معیارس پؠٹھ بناونہٕ یِوان: ژھانٛڈنہٕ تہٕ کریڈٹ دِنہٕ آمٕژ اوپن لائسنس تصویرہٕ، دستکٲری ہٕنٛزن پنٕنین جاین ہٕنٛدؠ نقشہٕ، حوالہٕ دار حقیقتن پؠٹھ مبنی انٹرایکٹو خاکہٕ، تہٕ PDF تہٕ ورڈ ڈاوُنلوڈ۔ کُنہِ جوابس منٛز ہر عدد، اکائی تہٕ تٲریخ گژھِ کُنہِ اقتباس کرنہٕ آمٕتِس ماخذس سٟتؠ ملان آسُن، نتہٕ چھُ سُہ جملہٕ روکنہٕ یِوان؛ امہِ پتہٕ یِیہِ ماہرن ہٕنٛز تصدیق۔",
    ml: "ശിൽപശാലകളിലെ പാരമ്പര്യങ്ങൾക്കായി കരകൗശലത്തിന്റെ പിന്നിലെ ശാസ്ത്രം Kala Vigyan വെബ്സൈറ്റ് അവതരിപ്പിക്കുന്നു. ഓരോ കരകൗശല പേജും കച്ച് അജ്രഖ് മാനദണ്ഡത്തിലാണ് നിർമിക്കുന്നത്: കണ്ടെത്തി കടപ്പാടു നൽകിയ ഓപ്പൺ ലൈസൻസ് ചിത്രങ്ങൾ, ആ കരകൗശലത്തിന്റെ സ്വന്തം സ്ഥലങ്ങളിൽനിന്നുള്ള ഭൂപടങ്ങൾ, ഉദ്ധരിച്ച വസ്തുതകളിൽനിന്നുള്ള ഇന്ററാക്ടീവ് രേഖാചിത്രങ്ങൾ, PDF, വേർഡ് ഡൗൺലോഡുകൾ. ഒരു ഉത്തരത്തിലെ ഓരോ സംഖ്യയും യൂണിറ്റും തീയതിയും ഉദ്ധരിച്ച ഒരു ഉറവിടവുമായി പൊരുത്തപ്പെടണം, അല്ലെങ്കിൽ ആ വാക്യം തടഞ്ഞുവയ്ക്കും; വിദഗ്ധരുടെ സാധൂകരണമാണ് അടുത്തത്.",
    mr: "Kala Vigyan कार्यशाळांमधील परंपरांसाठी हस्तकलेमागील विज्ञान मांडते. प्रत्येक हस्तकलेचे पान कच्छच्या अजरखच्या मानकानुसार तयार केले जाते: शोधून काढलेली आणि श्रेय दिलेली मुक्त परवान्याची चित्रे, हस्तकलेच्या स्वतःच्या ठिकाणांचे नकाशे, संदर्भासह दिलेल्या तथ्यांवरून तयार केलेल्या परस्परसंवादी आकृत्या, आणि पीडीएफ आणि वर्ड स्वरूपात डाउनलोड. उत्तरातील प्रत्येक आकडा, एकक आणि तारीख उद्धृत स्रोताशी जुळलीच पाहिजे, अन्यथा ते वाक्य रोखून धरले जाते; यानंतर तज्ज्ञांकडून प्रमाणीकरण होईल.",
    or: "Kala Vigyan କର୍ମଶାଳାର ପରମ୍ପରାଗୁଡ଼ିକ ପାଇଁ କାରୁଶିଳ୍ପ ପଛର ବିଜ୍ଞାନ ଉପସ୍ଥାପନ କରେ। ପ୍ରତ୍ୟେକ କାରୁଶିଳ୍ପ ପୃଷ୍ଠା କଚ୍ଛ ଅଜରଖର ମାନଦଣ୍ଡରେ ତିଆରି ହୁଏ: ଖୋଜି ସୌଜନ୍ୟ ସହିତ ଦିଆଯାଇଥିବା ମୁକ୍ତ-ଲାଇସେନ୍ସ ଚିତ୍ର, କାରୁଶିଳ୍ପର ନିଜ ସ୍ଥାନଗୁଡ଼ିକର ମାନଚିତ୍ର, ଉଦ୍ଧୃତ ତଥ୍ୟରୁ ତିଆରି ଇଣ୍ଟରାକ୍ଟିଭ ଚିତ୍ରଲେଖ, ଏବଂ PDF ଓ ୱାର୍ଡ ଡାଉନଲୋଡ୍। ଉତ୍ତରର ପ୍ରତ୍ୟେକ ସଂଖ୍ୟା, ଏକକ ଏବଂ ତାରିଖ ଏକ ଉଦ୍ଧୃତ ଉତ୍ସ ସହିତ ମେଳ ଖାଇବା ଆବଶ୍ୟକ, ନଚେତ୍ ସେହି ବାକ୍ୟଟି ରୋକି ରଖାଯାଏ; ଏହା ପରେ ବିଶେଷଜ୍ଞଙ୍କ ଦ୍ୱାରା ଯାଞ୍ଚ ହେବ।",
    pa: "Kala Vigyan ਵਰਕਸ਼ਾਪਾਂ ਦੀਆਂ ਪਰੰਪਰਾਵਾਂ ਲਈ ਦਸਤਕਾਰੀ ਦੇ ਪਿੱਛੇ ਦਾ ਵਿਗਿਆਨ ਪੇਸ਼ ਕਰਦਾ ਹੈ। ਹਰ ਦਸਤਕਾਰੀ-ਪੰਨਾ ਕੱਛ ਦੇ ਅਜਰਖ ਦੇ ਮਿਆਰ ’ਤੇ ਬਣਾਇਆ ਜਾਂਦਾ ਹੈ: ਲੱਭੀਆਂ ਗਈਆਂ ਅਤੇ ਸਿਹਰੇ ਸਮੇਤ ਦਿੱਤੀਆਂ ਖੁੱਲ੍ਹੇ ਲਾਇਸੈਂਸ ਵਾਲੀਆਂ ਤਸਵੀਰਾਂ, ਦਸਤਕਾਰੀ ਦੀਆਂ ਆਪਣੀਆਂ ਥਾਵਾਂ ਦੇ ਨਕਸ਼ੇ, ਹਵਾਲਾ-ਸਹਿਤ ਤੱਥਾਂ ਤੋਂ ਬਣੇ ਇੰਟਰੈਕਟਿਵ ਚਿੱਤਰ, ਅਤੇ PDF ਅਤੇ ਵਰਡ ਵਿੱਚ ਡਾਊਨਲੋਡ। ਕਿਸੇ ਜਵਾਬ ਦਾ ਹਰ ਅੰਕੜਾ, ਇਕਾਈ ਅਤੇ ਤਾਰੀਖ਼ ਕਿਸੇ ਹਵਾਲਾ ਦਿੱਤੇ ਸਰੋਤ ਨਾਲ ਮੇਲ ਖਾਣੀ ਚਾਹੀਦੀ ਹੈ, ਨਹੀਂ ਤਾਂ ਉਹ ਵਾਕ ਰੋਕ ਲਿਆ ਜਾਂਦਾ ਹੈ; ਅੱਗੇ ਮਾਹਿਰਾਂ ਵੱਲੋਂ ਤਸਦੀਕ ਹੋਵੇਗੀ।",
    sd: "Kala Vigyan ورڪشاپن جي روايتن لاءِ دستڪاريءَ پويان سائنس پيش ڪري ٿو. دستڪاريءَ جو هر صفحو ڪڇ جي اجرڪ واري معيار تي ٺاهيو وڃي ٿو: ڳولي لڌل ۽ اعتراف سان ڏنل کليل لائسنس واريون تصويرون، دستڪاريءَ جي پنهنجين جاين جا نقشا، حوالن سان ڏنل حقيقتن مان ٺهيل انٽرايڪٽو خاڪا، ۽ PDF ۽ ورڊ ۾ ڊائون لوڊ. ڪنهن جواب ۾ هر انگ، ايڪو ۽ تاريخ ڪنهن نقل ڪيل ذريعي سان ملڻ گھرجي، نه ته اهو جملو روڪيو وڃي ٿو؛ اڳتي ماهرن طرفان تصديق ٿيندي.",
    ta: "பயிலரங்குகளின் மரபுகளுக்கான, கைவினைக்குப் பின்னால் உள்ள அறிவியலை Kala Vigyan எடுத்துரைக்கிறது. ஒவ்வொரு கைவினைப் பக்கமும் கட்ச் அஜ்ரக் தரநிலையில் உருவாக்கப்படுகிறது: கண்டறிந்து, நன்றி குறிப்பிட்டுச் சேர்க்கப்பட்ட திறந்த உரிமப் படங்கள், கைவினையின் சொந்த இடங்களின் வரைபடங்கள், மேற்கோள் காட்டப்பட்ட உண்மைகளிலிருந்து உருவாக்கப்பட்ட ஊடாடும் விளக்கப்படங்கள், PDF, வேர்டு பதிவிறக்கங்கள். ஒரு பதிலில் உள்ள ஒவ்வொரு எண்ணும், அலகும், தேதியும் மேற்கோள் காட்டப்பட்ட ஒரு மூலத்துடன் பொருந்த வேண்டும்; இல்லையெனில் அந்த வாக்கியம் நிறுத்தி வைக்கப்படுகிறது. அடுத்து, வல்லுநர் சரிபார்ப்பு நடைபெறும்.",
    te: "Kala Vigyan వెబ్‌సైట్ కార్యశాలల సంప్రదాయాల కోసం హస్తకళ వెనుక ఉన్న శాస్త్రాన్ని వివరిస్తుంది. ప్రతి హస్తకళ పేజీని కచ్ అజ్రఖ్ ప్రమాణంలో నిర్మిస్తారు: వెతికి కనుగొని, సౌజన్యం పేర్కొన్న ఓపెన్ లైసెన్స్ చిత్రాలు, ఆ హస్తకళకు చెందిన ప్రదేశాల మ్యాప్‌లు, ఉదహరించిన వాస్తవాల నుండి రూపొందించిన ఇంటరాక్టివ్ రేఖాచిత్రాలు, PDF మరియు వర్డ్ డౌన్‌లోడ్‌లు. ఒక సమాధానంలోని ప్రతి సంఖ్య, కొలమానం, తేదీ ఉదహరించిన ఒక మూలంతో సరిపోలాలి; లేకపోతే ఆ వాక్యాన్ని నిలిపివేస్తారు. తదుపరి నిపుణుల ధ్రువీకరణ ఉంటుంది.",
    ur: "Kala Vigyan ورکشاپس کی روایات کے لیے دستکاری کے پیچھے کی سائنس پیش کرتا ہے۔ دستکاری کا ہر صفحہ کچھ کی اجرک کے معیار پر بنایا جاتا ہے: تلاش کی گئی اور بشکریہ کے ساتھ دی گئی کھلے لائسنس والی تصاویر، دستکاری کے اپنے مقامات کے نقشے، حوالہ دیے گئے حقائق سے بنے انٹرایکٹو خاکے، اور PDF اور ورڈ میں ڈاؤن لوڈ۔ کسی جواب کا ہر عدد، اکائی اور تاریخ کسی حوالہ دیے گئے ماخذ سے میل کھانی چاہیے، ورنہ وہ جملہ روک لیا جاتا ہے؛ اس کے بعد ماہرین کی توثیق ہوگی۔"
  },
  "Digital learning platform": {
    gu: "ડિજિટલ અધ્યયન મંચ",
    kn: "ಡಿಜಿಟಲ್ ಕಲಿಕಾ ವೇದಿಕೆ",
    ks: "ڈیجیٹل ہیچھنُک پلیٹ فارم",
    ml: "ഡിജിറ്റൽ പഠന വേദി",
    mr: "डिजिटल शिक्षण व्यासपीठ",
    or: "ଡିଜିଟାଲ ଶିକ୍ଷଣ ମଞ୍ଚ",
    pa: "ਡਿਜੀਟਲ ਸਿੱਖਿਆ ਪਲੇਟਫ਼ਾਰਮ",
    sd: "ڊجيٽل سکيا جو پليٽ فارم",
    ta: "டிஜிட்டல் கற்றல் தளம்",
    te: "డిజిటల్ అభ్యసన వేదిక",
    ur: "ڈیجیٹل تعلیمی پلیٹ فارم"
  },
  "Learning traditional crafts with AI, starting from a review of what already exists.": {
    gu: "એઆઈ વડે પરંપરાગત હસ્તકલાઓ શીખવી, જે પહેલેથી છે તેની સમીક્ષાથી શરૂઆત કરીને.",
    kn: "ಈಗಾಗಲೇ ಇರುವುದರ ಅವಲೋಕನದಿಂದ ಆರಂಭಿಸಿ, ಎಐ ನೆರವಿನಿಂದ ಸಾಂಪ್ರದಾಯಿಕ ಕರಕುಶಲ ಕಲೆಗಳನ್ನು ಕಲಿಯುವುದು.",
    ks: "اے آئی سٟتؠ روایتی دستکٲریہِ ہیچھُن، یُس کینٛہہ گۄڈے موجود چھُ تمہِ کِس جائزس سٟتؠ شروعات کٔرِتھ۔",
    ml: "നിലവിലുള്ളവയുടെ ഒരു അവലോകനത്തിൽനിന്നു തുടങ്ങി, എഐയുടെ സഹായത്തോടെ പരമ്പരാഗത കരകൗശലങ്ങൾ പഠിക്കൽ.",
    mr: "एआयच्या साहाय्याने पारंपरिक हस्तकला शिकणे, जे आधीपासून उपलब्ध आहे त्याच्या आढाव्यापासून सुरुवात करून.",
    or: "ଏଆଇ ସହାୟତାରେ ପାରମ୍ପରିକ କାରୁଶିଳ୍ପ ଶିଖିବା, ଯାହା ପୂର୍ବରୁ ଅଛି ତାହାର ସମୀକ୍ଷାରୁ ଆରମ୍ଭ କରି।",
    pa: "ਏਆਈ ਨਾਲ ਰਵਾਇਤੀ ਦਸਤਕਾਰੀਆਂ ਸਿੱਖਣਾ, ਜੋ ਪਹਿਲਾਂ ਤੋਂ ਮੌਜੂਦ ਹੈ ਉਸ ਦੀ ਸਮੀਖਿਆ ਤੋਂ ਸ਼ੁਰੂ ਕਰਦਿਆਂ।",
    sd: "اي آءِ سان روايتي دستڪاريون سکڻ، جيڪو اڳ ۾ موجود آهي ان جي جائزي کان شروعات ڪندي.",
    ta: "ஏற்கெனவே உள்ளவற்றின் மதிப்பாய்விலிருந்து தொடங்கி, செயற்கை நுண்ணறிவின் துணையுடன் பாரம்பரியக் கைவினைகளைக் கற்றல்.",
    te: "ఏఐ సహాయంతో సాంప్రదాయ హస్తకళలను నేర్చుకోవడం — ఇప్పటికే ఉన్నవాటి సమీక్షతో మొదలుపెట్టి.",
    ur: "اے آئی کی مدد سے روایتی دستکاریاں سیکھنا، اس کے جائزے سے آغاز کرتے ہوئے جو پہلے سے موجود ہے۔"
  },
  "A state-of-the-art review found AI-supported learning for traditional crafts largely unexplored and ordered four directions by feasibility: a grounded craft Q&A tutor answering only from one craft's Science Behind Craft report, structured learning modules, multilingual and voice access, and video-based technique feedback. The tutor is ready to prototype; the first craft, the learners and the format are being chosen. Tutorials, Kala Vigyan, Immersive Episteme and short films already count towards its first version.": {
    gu: "અદ્યતન સ્થિતિની એક સમીક્ષામાં જણાયું કે પરંપરાગત હસ્તકલાઓ માટે એઆઈ-સહાયિત અધ્યયન મોટે ભાગે અણખેડાયેલું છે, અને તેણે ચાર દિશાઓને વ્યવહારુતાના ક્રમમાં ગોઠવી: કોઈ એક હસ્તકલાના “હસ્તકલા પાછળનું વિજ્ઞાન” અહેવાલમાંથી જ જવાબ આપતો, સ્રોત પર આધારિત હસ્તકલા પ્રશ્નોત્તર ટ્યુટર; માળખાગત અધ્યયન મોડ્યુલ; બહુભાષી અને અવાજ આધારિત પહોંચ; અને વીડિયો આધારિત તકનીક અંગેનો પ્રતિભાવ. ટ્યુટરનો પ્રોટોટાઇપ બનાવવાની તૈયારી પૂરી છે; પહેલી હસ્તકલા, શીખનારાઓ અને સ્વરૂપ પસંદ કરવામાં આવી રહ્યાં છે. ટ્યુટોરિયલ, Kala Vigyan, Immersive Episteme અને ટૂંકી ફિલ્મો પહેલેથી તેની પહેલી આવૃત્તિના ભાગ તરીકે ગણાય છે.",
    kn: "ಈ ಕ್ಷೇತ್ರದ ಪ್ರಸ್ತುತ ಸ್ಥಿತಿಯ ಒಂದು ಅವಲೋಕನವು, ಸಾಂಪ್ರದಾಯಿಕ ಕರಕುಶಲ ಕಲೆಗಳಿಗಾಗಿ ಎಐ ನೆರವಿನ ಕಲಿಕೆ ಬಹುಮಟ್ಟಿಗೆ ಅನ್ವೇಷಣೆಗೆ ಒಳಪಟ್ಟಿಲ್ಲ ಎಂದು ಕಂಡುಕೊಂಡಿತು ಮತ್ತು ನಾಲ್ಕು ದಿಕ್ಕುಗಳನ್ನು ಕಾರ್ಯಸಾಧ್ಯತೆಯ ಕ್ರಮದಲ್ಲಿ ಜೋಡಿಸಿತು: ಒಂದೇ ಕರಕುಶಲ ಕಲೆಯ ‘ಕರಕುಶಲ ಕಲೆಯ ಹಿಂದಿನ ವಿಜ್ಞಾನ’ ವರದಿಯಿಂದ ಮಾತ್ರ ಉತ್ತರಿಸುವ, ಮೂಲವನ್ನು ಆಧರಿಸಿದ ಕರಕುಶಲ ಪ್ರಶ್ನೋತ್ತರ ಬೋಧಕ; ವ್ಯವಸ್ಥಿತ ಕಲಿಕಾ ಮಾಡ್ಯೂಲ್‌ಗಳು; ಬಹುಭಾಷಾ ಮತ್ತು ಧ್ವನಿ ಆಧಾರಿತ ಪ್ರವೇಶ; ಹಾಗೂ ವಿಡಿಯೋ ಆಧಾರಿತ ತಂತ್ರದ ಕುರಿತ ಪ್ರತಿಕ್ರಿಯೆ. ಬೋಧಕದ ಮೂಲಮಾದರಿ ನಿರ್ಮಿಸಲು ಸಿದ್ಧತೆ ಪೂರ್ಣಗೊಂಡಿದೆ; ಮೊದಲ ಕರಕುಶಲ ಕಲೆ, ಕಲಿಕಾರ್ಥಿಗಳು ಮತ್ತು ಸ್ವರೂಪವನ್ನು ಆಯ್ಕೆ ಮಾಡಲಾಗುತ್ತಿದೆ. ಟ್ಯುಟೋರಿಯಲ್‌ಗಳು, Kala Vigyan, Immersive Episteme ಮತ್ತು ಕಿರುಚಿತ್ರಗಳು ಈಗಾಗಲೇ ಇದರ ಮೊದಲ ಆವೃತ್ತಿಯ ಭಾಗವಾಗಿ ಪರಿಗಣಿತವಾಗಿವೆ.",
    ks: "موجودٕ تحقیقٕکِس أکِس جائزس منٛز لوگ پتہٕ زِ روایتی دستکٲرین خٲطرٕ اے آئی سٟتؠ ہیچھُن چھُ زیٛادٕ تر غیر دریافت، تہٕ امہِ منٛز آیہِ ژور سمتہٕ عملی امکانہٕ مطٲبق ترتیب دِنہٕ: ماخذس پؠٹھ قٲیِم اکھ دستکٲری سوال جواب ٹیوٹر یُس صِرف اکہِ دستکٲری ہٕنٛزِ “دستکٲری پتہٕ کَنہِ سائنس” رپورٹہِ پؠٹھٕ جواب دِیِ، منظم ہیچھنہٕ ماڈیول، کثیر لسانی تہٕ آوازِ ذریعہٕ رسٲئی، تہٕ تکنیکس متعلق ویڈیو پؠٹھ مبنی رائے۔ ٹیوٹرُک پروٹوٹائپ بناونہٕ خٲطرٕ چھےٚ تیاری مکمل؛ گۄڈنِچ دستکٲری، ہیچھن وٲلؠ تہٕ فارمیٹ چھِ ژارنہٕ یِوان۔ ٹیوٹوریل، Kala Vigyan، Immersive Episteme تہٕ مختصر فلمہٕ چھِ گۄڈے امہِ کِس گۄڈنِکِس ورژنس منٛز شٲمل۔",
    ml: "പരമ്പരാഗത കരകൗശലങ്ങൾക്കായുള്ള എഐ പിന്തുണയുള്ള പഠനം ഏറെക്കുറെ ഇതുവരെ പര്യവേക്ഷണം ചെയ്യപ്പെട്ടിട്ടില്ലെന്ന് നിലവിലെ ഗവേഷണാവസ്ഥയുടെ ഒരു അവലോകനം കണ്ടെത്തി; സാധ്യതയുടെ ക്രമത്തിൽ അത് നാലു ദിശകൾ നിരത്തി: ഒരു കരകൗശലത്തിന്റെ “കരകൗശലത്തിന്റെ പിന്നിലെ ശാസ്ത്രം” റിപ്പോർട്ടിൽനിന്നു മാത്രം ഉത്തരം നൽകുന്ന, ഉറവിടത്തിൽ ഉറച്ചുനിൽക്കുന്ന ഒരു കരകൗശല ചോദ്യോത്തര ട്യൂട്ടർ; ഘടനാപരമായ പഠന മൊഡ്യൂളുകൾ; ബഹുഭാഷാ, ശബ്ദ ആക്സസ്; വീഡിയോ അടിസ്ഥാനമാക്കി സങ്കേതത്തെക്കുറിച്ചുള്ള പ്രതികരണം. ട്യൂട്ടർ പ്രോട്ടോടൈപ്പ് ആക്കാൻ തയ്യാറാണ്; ആദ്യത്തെ കരകൗശലം, പഠിതാക്കൾ, രൂപഘടന എന്നിവ തിരഞ്ഞെടുത്തുകൊണ്ടിരിക്കുന്നു. ട്യൂട്ടോറിയലുകൾ, Kala Vigyan, Immersive Episteme, ഹ്രസ്വ ഫിലിമുകൾ എന്നിവ ഇതിനകംതന്നെ ഇതിന്റെ ആദ്യ പതിപ്പിന്റെ ഭാഗമായി കണക്കാക്കുന്നു.",
    mr: "विद्यमान संशोधनाच्या आढाव्यात असे आढळले की पारंपरिक हस्तकलांसाठी एआय-साहाय्यित शिक्षणाचा बहुतांशी अद्याप शोध घेतला गेलेला नाही, आणि त्याने चार दिशा व्यवहार्यतेनुसार क्रमाने मांडल्या: एखाद्या हस्तकलेच्या “हस्तकलेमागील विज्ञान” अहवालावरूनच उत्तरे देणारा, स्रोताधारित हस्तकला प्रश्नोत्तर ट्यूटर; संरचित शिक्षण मॉड्यूल; बहुभाषिक आणि आवाजाद्वारे उपलब्धता; आणि व्हिडिओवर आधारित तंत्रविषयक अभिप्राय. ट्यूटर प्रोटोटाइप करण्यासाठी तयार आहे; पहिली हस्तकला, शिकणारे आणि स्वरूप निवडले जात आहेत. ट्युटोरियल, Kala Vigyan, Immersive Episteme आणि लघुपट आधीच त्याच्या पहिल्या आवृत्तीचा भाग म्हणून गणले जातात.",
    or: "ବିଦ୍ୟମାନ ଗବେଷଣାର ଏକ ସମୀକ୍ଷାରେ ଦେଖାଗଲା ଯେ ପାରମ୍ପରିକ କାରୁଶିଳ୍ପ ପାଇଁ ଏଆଇ-ସହାୟିତ ଶିକ୍ଷଣ ପ୍ରାୟ ଅନାବିଷ୍କୃତ, ଏବଂ ଏହା ଚାରୋଟି ଦିଗକୁ ସମ୍ଭାବ୍ୟତା ଅନୁସାରେ କ୍ରମରେ ସଜାଇଲା: କେବଳ ଗୋଟିଏ କାରୁଶିଳ୍ପର “କାରୁଶିଳ୍ପ ପଛର ବିଜ୍ଞାନ” ପ୍ରତିବେଦନରୁ ଉତ୍ତର ଦେଉଥିବା, ଉତ୍ସ-ଆଧାରିତ ଏକ କାରୁଶିଳ୍ପ ପ୍ରଶ୍ନୋତ୍ତର ଟ୍ୟୁଟର; ସଂରଚିତ ଶିକ୍ଷଣ ମଡ୍ୟୁଲ; ବହୁଭାଷୀ ଓ ସ୍ୱର-ଆଧାରିତ ପ୍ରବେଶ; ଏବଂ ଭିଡିଓ-ଆଧାରିତ କୌଶଳ ମତାମତ। ଟ୍ୟୁଟରର ପ୍ରୋଟୋଟାଇପ ତିଆରି ପାଇଁ ପ୍ରସ୍ତୁତି ସମ୍ପୂର୍ଣ୍ଣ; ପ୍ରଥମ କାରୁଶିଳ୍ପ, ଶିକ୍ଷାର୍ଥୀ ଏବଂ ଢାଞ୍ଚା ବଛାଯାଉଛି। ଟ୍ୟୁଟୋରିଆଲ, Kala Vigyan, Immersive Episteme ଏବଂ ସ୍ୱଳ୍ପଦୈର୍ଘ୍ୟ ଫିଲ୍ମ ପୂର୍ବରୁ ଏହାର ପ୍ରଥମ ସଂସ୍କରଣର ଅଂଶ।",
    pa: "ਮੌਜੂਦਾ ਖੋਜ ਦੀ ਇੱਕ ਸਮੀਖਿਆ ਵਿੱਚ ਪਾਇਆ ਗਿਆ ਕਿ ਰਵਾਇਤੀ ਦਸਤਕਾਰੀਆਂ ਲਈ ਏਆਈ ਦੀ ਸਹਾਇਤਾ ਵਾਲੀ ਸਿੱਖਿਆ ਹਾਲੇ ਤੱਕ ਵੱਡੇ ਪੱਧਰ ’ਤੇ ਅਣਛੋਹੀ ਹੈ, ਅਤੇ ਇਸ ਨੇ ਚਾਰ ਦਿਸ਼ਾਵਾਂ ਨੂੰ ਵਿਹਾਰਕਤਾ ਦੇ ਕ੍ਰਮ ਵਿੱਚ ਰੱਖਿਆ: ਕਿਸੇ ਇੱਕ ਦਸਤਕਾਰੀ ਦੀ ‘ਦਸਤਕਾਰੀ ਦੇ ਪਿੱਛੇ ਦਾ ਵਿਗਿਆਨ’ ਰਿਪੋਰਟ ਤੋਂ ਹੀ ਜਵਾਬ ਦੇਣ ਵਾਲਾ, ਸਰੋਤ ’ਤੇ ਟਿਕਿਆ ਦਸਤਕਾਰੀ ਸਵਾਲ-ਜਵਾਬ ਟਿਊਟਰ; ਢਾਂਚਾਬੱਧ ਸਿੱਖਿਆ ਮਾਡਿਊਲ; ਬਹੁਭਾਸ਼ੀ ਅਤੇ ਆਵਾਜ਼ ਰਾਹੀਂ ਪਹੁੰਚ; ਅਤੇ ਵੀਡੀਓ ਦੇ ਆਧਾਰ ’ਤੇ ਤਕਨੀਕ ਬਾਰੇ ਪ੍ਰਤੀਕਿਰਿਆ। ਟਿਊਟਰ ਦਾ ਪ੍ਰੋਟੋਟਾਈਪ ਬਣਾਉਣ ਦੀ ਤਿਆਰੀ ਪੂਰੀ ਹੈ; ਪਹਿਲੀ ਦਸਤਕਾਰੀ, ਸਿੱਖਣ ਵਾਲੇ ਅਤੇ ਫ਼ਾਰਮੈਟ ਚੁਣੇ ਜਾ ਰਹੇ ਹਨ। ਟਿਊਟੋਰੀਅਲ, Kala Vigyan, Immersive Episteme ਅਤੇ ਛੋਟੀਆਂ ਫ਼ਿਲਮਾਂ ਪਹਿਲਾਂ ਹੀ ਇਸ ਦੇ ਪਹਿਲੇ ਸੰਸਕਰਨ ਦਾ ਹਿੱਸਾ ਗਿਣੀਆਂ ਜਾਂਦੀਆਂ ਹਨ।",
    sd: "موجوده تحقيق جي هڪ جائزي مان معلوم ٿيو ته روايتي دستڪارين لاءِ اي آءِ جي مدد سان سکيا گھڻي حد تائين اڻ ڳوليل آهي، ۽ ان چئن رخن کي ممڪن هجڻ جي لحاظ کان ترتيب ڏني: دستڪاريءَ بابت سوال جواب جو هڪ اهڙو ٽيوٽر جيڪو ذريعن تي ٻڌل هجي ۽ رڳو ڪنهن هڪ دستڪاريءَ جي “دستڪاريءَ پويان سائنس” رپورٽ مان جواب ڏئي، ترتيب ڏنل سکيا جا ماڊيول، گھڻ ٻولي ۽ آواز وسيلي رسائي، ۽ وڊيو تي ٻڌل ٽيڪنڪ بابت راءِ. ٽيوٽر پروٽوٽائپ ٺاهڻ لاءِ تيار آهي؛ پهرين دستڪاري، سکندڙ ۽ صورت چونڊيا پيا وڃن. ٽيوٽوريل، Kala Vigyan، Immersive Episteme ۽ ننڍيون فلمون اڳ ۾ ئي ان جي پهرين نسخي ۾ ڳڻيا وڃن ٿا.",
    ta: "பாரம்பரியக் கைவினைகளுக்கான, செயற்கை நுண்ணறிவு துணைபுரியும் கற்றல் பெரும்பாலும் ஆராயப்படாமலேயே உள்ளது என்று, தற்போதைய ஆய்வுநிலை குறித்த ஒரு மதிப்பாய்வு கண்டறிந்தது; அது நான்கு திசைகளைச் சாத்தியக்கூறு அடிப்படையில் வரிசைப்படுத்தியது: ஒரு கைவினையின் ‘கைவினைக்குப் பின்னால் உள்ள அறிவியல்’ அறிக்கையிலிருந்து மட்டுமே பதில் அளிக்கும், மூலத்தில் வேரூன்றிய கைவினைக் கேள்வி-பதில் பயிற்றுநர்; கட்டமைக்கப்பட்ட கற்றல் அலகுகள்; பன்மொழி மற்றும் குரல் வழி அணுகல்; காணொளி அடிப்படையிலான நுட்பப் பின்னூட்டம். பயிற்றுநர், முன்வடிவமாக உருவாக்கப்படத் தயாராக உள்ளது; முதல் கைவினை, கற்போர், அமைப்பு முறை ஆகியவை தேர்ந்தெடுக்கப்பட்டு வருகின்றன. பயிற்சிப் பாடங்கள், Kala Vigyan, Immersive Episteme, குறும்படங்கள் ஆகியவை ஏற்கெனவே இதன் முதல் பதிப்பின் பகுதியாகக் கணக்கிடப்படுகின்றன.",
    te: "ప్రస్తుత పరిశోధనల సమీక్షలో, సాంప్రదాయ హస్తకళల కోసం ఏఐ సహాయంతో అభ్యసనం ఇప్పటివరకు చాలావరకు అన్వేషించబడలేదని తేలింది; ఆ సమీక్ష నాలుగు దిశలను సాధ్యాసాధ్యాల క్రమంలో ఉంచింది: ఒక హస్తకళకు చెందిన “హస్తకళ వెనుక ఉన్న శాస్త్రం” నివేదిక నుండి మాత్రమే సమాధానమిచ్చే, మూలాధారితమైన హస్తకళా ప్రశ్నోత్తర ట్యూటర్; క్రమబద్ధమైన అభ్యసన మాడ్యూళ్లు; బహుభాషా, వాయిస్ ద్వారా ప్రాప్యత; వీడియో ఆధారంగా పద్ధతిపై అభిప్రాయం. ట్యూటర్ ప్రోటోటైప్ రూపొందించడానికి సిద్ధంగా ఉంది; మొదటి హస్తకళను, అభ్యాసకులను, రూపాన్ని ఎంచుకుంటున్నారు. ట్యుటోరియల్‌లు, Kala Vigyan, Immersive Episteme, లఘు చిత్రాలు ఇప్పటికే దీని మొదటి వెర్షన్‌లో భాగంగా ఉన్నాయి.",
    ur: "اب تک کی تحقیق کے ایک جائزے سے معلوم ہوا کہ روایتی دستکاریوں کے لیے اے آئی کی مدد سے تعلیم کا میدان بڑی حد تک ان چھوا ہے، اور اس نے چار سمتوں کو قابلِ عمل ہونے کے لحاظ سے ترتیب دیا: دستکاری کے سوال و جواب کا ایک ماخذ پر مبنی ٹیوٹر، جو کسی ایک دستکاری کی ’دستکاری کے پیچھے کی سائنس‘ رپورٹ ہی سے جواب دے؛ منظم تعلیمی ماڈیول؛ کثیر لسانی اور صوتی رسائی؛ اور ویڈیو کی بنیاد پر تکنیک کے بارے میں رائے۔ ٹیوٹر کا پروٹوٹائپ بنانے کی تیاری مکمل ہے؛ پہلی دستکاری، سیکھنے والے اور فارمیٹ منتخب کیے جا رہے ہیں۔ ٹیوٹوریل، Kala Vigyan، Immersive Episteme اور مختصر فلمیں پہلے ہی اس کے پہلے ورژن کا حصہ شمار ہوتی ہیں۔"
  },
  "BorderGen": {
    gu: "BorderGen",
    kn: "BorderGen",
    ks: "BorderGen",
    ml: "BorderGen",
    mr: "BorderGen",
    or: "BorderGen",
    pa: "BorderGen",
    sd: "BorderGen",
    ta: "BorderGen",
    te: "BorderGen",
    ur: "BorderGen"
  },
  "Outline borders drawn from chosen motifs, in Bishnupur terracotta and Odia Pattachitra styles.": {
    gu: "પસંદ કરેલાં મોટિફમાંથી દોરેલી, ફક્ત રેખાઓવાળી કિનારીઓ, બિષ્ણુપુર ટેરાકોટા અને ઓડિયા પટ્ટચિત્ર શૈલીઓમાં.",
    kn: "ಆಯ್ದ ಚಿತ್ತಾರಗಳಿಂದ ರೇಖಿಸಿದ ಹೊರರೇಖೆಯ ಅಂಚುಪಟ್ಟಿಗಳು — ಬಿಷ್ಣುಪುರದ ಟೆರಾಕೋಟಾ ಮತ್ತು ಒಡಿಯಾ ಪಟ್ಟಚಿತ್ರ ಶೈಲಿಗಳಲ್ಲಿ.",
    ks: "ژارنہٕ آمٕتین نمونن پؠٹھٕ بناونہٕ آمٕتؠ لکیری حاشیہٕ، بِشنوپور ٹیراکوٹا تہٕ اوڈیا پٹ چِتر اندازن منٛز۔",
    ml: "തിരഞ്ഞെടുത്ത മോട്ടിഫുകളിൽനിന്നു വരച്ച, ബാഹ്യരേഖകൾ മാത്രമുള്ള ബോർഡറുകൾ, ബിഷ്ണുപുർ ടെറാക്കോട്ട, ഒഡിയ പട്ടചിത്ര ശൈലികളിൽ.",
    mr: "निवडलेल्या आकृतिबंधांवरून रेखाटलेल्या, केवळ बाह्यरेषांच्या किनारी, बिष्णुपूर टेराकोटा आणि ओडिया पट्टचित्र शैलींमध्ये.",
    or: "ବଛାଯାଇଥିବା ମୋଟିଫରୁ ଅଙ୍କା କେବଳ ରେଖାର ଧଡ଼ି, ବିଷ୍ଣୁପୁର ପୋଡ଼ାମାଟି ଏବଂ ଓଡ଼ିଆ ପଟ୍ଟଚିତ୍ର ଶୈଳୀରେ।",
    pa: "ਚੁਣੇ ਹੋਏ ਮੋਟਿਫ਼ਾਂ (motifs) ਤੋਂ ਬਣੀਆਂ, ਸਿਰਫ਼ ਰੇਖਾਵਾਂ ਵਾਲੀਆਂ ਕਿਨਾਰੀਆਂ, ਬਿਸ਼ਨੂਪੁਰ ਟੈਰਾਕੋਟਾ ਅਤੇ ਓਡੀਆ ਪੱਟਚਿੱਤਰ ਸ਼ੈਲੀਆਂ ਵਿੱਚ।",
    sd: "چونڊيل نقشن مان ٺهيل رڳو ليڪن واريون ڪناريون، بشنوپور جي ٽيراڪوٽا ۽ اوڙيا پٽچتر جي انداز ۾.",
    ta: "தேர்ந்தெடுக்கப்பட்ட அலங்கார உருவங்களிலிருந்து வரையப்படும், வெளிக்கோடுகள் மட்டுமே கொண்ட விளிம்புகள் — விஷ்ணுபூர் சுடுமண், ஒடியா பட்டாச் சித்ரா பாணிகளில்.",
    te: "ఎంచుకున్న మోటిఫ్‌ల నుండి గీసిన, రేఖలతో మాత్రమే కూడిన అంచులు — బిష్ణుపూర్ టెర్రకోటా, ఒడియా పట్టచిత్ర శైలులలో.",
    ur: "منتخب نقوش (motifs) سے بنائے گئے صرف لکیروں والے بارڈر، بشنو پور ٹیراکوٹا اور اوڈیا پٹ چترا کے طرز میں۔"
  },
  "A person chooses motifs with picture buttons and BorderGen draws an outline-only border around a frame, saved as SVG, in two traditions: Bishnupur terracotta temple tiles and Odia Pattachitra paintings. It was built from very little material with one lightweight statistical shape model, not a neural network, and on material it had not seen it rebuilt strokes to within 2–4%. It is online as a demo.": {
    gu: "વ્યક્તિ ચિત્રવાળાં બટનો વડે મોટિફ પસંદ કરે છે અને BorderGen એક ફ્રેમની આસપાસ ફક્ત રેખાઓવાળી કિનારી દોરે છે, જે એસવીજી તરીકે સચવાય છે, બે પરંપરાઓમાં: બિષ્ણુપુરની ટેરાકોટા મંદિર ટાઇલ્સ અને ઓડિયા પટ્ટચિત્ર ચિત્રકૃતિઓ. તેને બહુ ઓછી સામગ્રીમાંથી, ન્યુરલ નેટવર્કથી નહીં પણ એક હળવા આંકડાકીય આકાર-મોડેલથી બનાવવામાં આવ્યું, અને જે સામગ્રી તેણે પહેલાં જોઈ ન હતી તેના પર તેણે રેખાઓને 2–4%ની અંદર ફરીથી રચી. તે ડેમો તરીકે ઓનલાઇન છે.",
    kn: "ವ್ಯಕ್ತಿಯೊಬ್ಬರು ಚಿತ್ರಗಳಿರುವ ಬಟನ್‌ಗಳ ಮೂಲಕ ಚಿತ್ತಾರಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡುತ್ತಾರೆ, ಮತ್ತು BorderGen ಉಪಕರಣವು ಒಂದು ಚೌಕಟ್ಟಿನ ಸುತ್ತ ಕೇವಲ ಹೊರರೇಖೆಯ ಅಂಚುಪಟ್ಟಿಯನ್ನು ರೇಖಿಸುತ್ತದೆ; ಅದನ್ನು ಎಸ್‌ವಿಜಿ ರೂಪದಲ್ಲಿ ಉಳಿಸಲಾಗುತ್ತದೆ. ಇದು ಎರಡು ಸಂಪ್ರದಾಯಗಳಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ: ಬಿಷ್ಣುಪುರದ ದೇವಾಲಯಗಳ ಟೆರಾಕೋಟಾ ಟೈಲ್‌ಗಳು ಮತ್ತು ಒಡಿಯಾ ಪಟ್ಟಚಿತ್ರ ವರ್ಣಚಿತ್ರಗಳು. ಇದನ್ನು ನ್ಯೂರಲ್ ನೆಟ್‌ವರ್ಕ್ ಬಳಸದೆ, ಅತ್ಯಲ್ಪ ಸಾಮಗ್ರಿಯಿಂದ, ಒಂದೇ ಹಗುರವಾದ ಸಂಖ್ಯಾಶಾಸ್ತ್ರೀಯ ಆಕಾರ ಮಾದರಿಯೊಂದಿಗೆ ನಿರ್ಮಿಸಲಾಗಿದೆ; ತಾನು ಹಿಂದೆ ನೋಡಿರದ ಸಾಮಗ್ರಿಯ ಮೇಲೆ ಇದು ಗೆರೆಗಳನ್ನು 2–4%ರಷ್ಟು ವ್ಯತ್ಯಾಸದೊಳಗೆ ಮರುನಿರ್ಮಿಸಿತು. ಇದು ಪ್ರಾತ್ಯಕ್ಷಿಕೆಯಾಗಿ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಲಭ್ಯವಿದೆ.",
    ks: "کانٛہہ شخص چھُ تصویری بٹنن سٟتؠ نمونہٕ ژاران، تہٕ BorderGen چھُ کُنہِ فریمس انٛدؠ پٔکھؠ صِرف لکیری حاشیہٕ بناوان، یُس ایس وی جی بٕنِتھ محفوظ گژھان چھُ، زٕ روایاتن منٛز: بِشنوپور ٹیراکوٹا مندر ٹائلہٕ تہٕ اوڈیا پٹ چِتر مصوری۔ یہِ آو واریاہ کم موادس سٟتؠ أکِس ہلکہٕ شماریٲتی شکل ماڈلس ذریعہٕ بناونہٕ، نیورل نیٹ ورکس ذریعہٕ نہٕ، تہٕ یُس مواد امہِ برٛونٛہہ وُچھمُت اوس نہٕ، تتھ پؠٹھ رُود لکیرہٕ دوبارٕ بناونس منٛز امیُک فرق ⁦2–4%⁩ اندر۔ یہِ چھُ ڈیمو کِس طور آن لائن موجود۔",
    ml: "ഒരാൾ ചിത്ര ബട്ടണുകൾ ഉപയോഗിച്ച് മോട്ടിഫുകൾ തിരഞ്ഞെടുക്കുന്നു, BorderGen ഒരു ഫ്രെയിമിനു ചുറ്റും ബാഹ്യരേഖകൾ മാത്രമുള്ള ഒരു ബോർഡർ വരയ്ക്കുന്നു, അത് എസ്‌വിജി ആയി സംരക്ഷിക്കപ്പെടുന്നു; രണ്ടു പാരമ്പര്യങ്ങളിൽ: ബിഷ്ണുപുരിലെ ടെറാക്കോട്ട ക്ഷേത്രഫലകങ്ങൾ, ഒഡിയ പട്ടചിത്ര ചിത്രങ്ങൾ. വളരെ കുറച്ചു സാമഗ്രികളിൽനിന്ന്, കൃത്രിമ നാഡീവ്യൂഹത്തിലൂടെയല്ല, ഒരൊറ്റ ലഘുവായ സ്ഥിതിവിവര ആകൃതി മോഡലിലൂടെയാണ് ഇത് നിർമിച്ചത്; മുമ്പു കണ്ടിട്ടില്ലാത്ത സാമഗ്രികളിൽ ഇത് വരകളെ 2–4% പരിധിക്കുള്ളിൽ പുനർനിർമിച്ചു. ഇത് ഒരു ഡെമോ ആയി ഓൺലൈനിൽ ലഭ്യമാണ്.",
    mr: "एखादी व्यक्ती चित्र असलेल्या बटणांद्वारे आकृतिबंध निवडते आणि BorderGen एखाद्या चौकटीभोवती केवळ बाह्यरेषांची किनार रेखाटते, जी एसव्हीजी म्हणून जतन होते — दोन परंपरांमध्ये: बिष्णुपूरच्या मंदिरांवरील टेराकोटा फरशा आणि ओडिया पट्टचित्र चित्रे. ते अगदी थोड्या साहित्यावरून, एकाच हलक्या सांख्यिकीय आकार-मॉडेलने तयार केले गेले, न्यूरल नेटवर्कने नव्हे, आणि जे साहित्य त्याने आधी पाहिले नव्हते त्यावर त्याने रेषा 2–4% च्या आत पुन्हा तयार केल्या. ते डेमो म्हणून ऑनलाइन उपलब्ध आहे.",
    or: "ଜଣେ ବ୍ୟକ୍ତି ଚିତ୍ର ଥିବା ବଟନ୍ ଦ୍ୱାରା ମୋଟିଫ ବାଛନ୍ତି ଏବଂ BorderGen ଏକ ଫ୍ରେମ୍ ଚାରିପାଖରେ କେବଳ ରେଖାର ଏକ ଧଡ଼ି ଅଙ୍କେ, ଯାହା ଏସଭିଜି ଭାବରେ ସେଭ୍ ହୁଏ, ଦୁଇଟି ପରମ୍ପରାରେ: ବିଷ୍ଣୁପୁରର ପୋଡ଼ାମାଟି ମନ୍ଦିର ଟାଇଲ ଏବଂ ଓଡ଼ିଆ ପଟ୍ଟଚିତ୍ର ଚିତ୍ରକଳା। ଏହାକୁ ବହୁତ କମ୍ ସାମଗ୍ରୀରୁ, ନ୍ୟୁରାଲ ନେଟୱର୍କ ନୁହେଁ, ଗୋଟିଏ ହାଲୁକା ପରିସଂଖ୍ୟାନଗତ ଆକାର-ମଡେଲ ଦ୍ୱାରା ତିଆରି କରାଯାଇଥିଲା, ଏବଂ ଯେଉଁ ସାମଗ୍ରୀ ଏହା ପୂର୍ବରୁ ଦେଖିନଥିଲା, ସେଥିରେ ଏହା ରେଖାଗୁଡ଼ିକୁ 2–4% ଭିତରେ ପୁଣି ଗଢ଼ିଲା। ଏହା ଏକ ଡେମୋ ଭାବରେ ଅନଲାଇନ ଅଛି।",
    pa: "ਕੋਈ ਵਿਅਕਤੀ ਤਸਵੀਰਾਂ ਵਾਲੇ ਬਟਨਾਂ ਨਾਲ ਮੋਟਿਫ਼ ਚੁਣਦਾ ਹੈ ਅਤੇ BorderGen ਇੱਕ ਫ਼ਰੇਮ ਦੇ ਦੁਆਲੇ ਸਿਰਫ਼ ਰੇਖਾਵਾਂ ਵਾਲੀ ਕਿਨਾਰੀ ਬਣਾਉਂਦਾ ਹੈ, ਜੋ ਐੱਸਵੀਜੀ ਵਜੋਂ ਸੰਭਾਲੀ ਜਾਂਦੀ ਹੈ — ਦੋ ਪਰੰਪਰਾਵਾਂ ਵਿੱਚ: ਬਿਸ਼ਨੂਪੁਰ ਦੀਆਂ ਟੈਰਾਕੋਟਾ ਮੰਦਰ-ਟਾਈਲਾਂ ਅਤੇ ਓਡੀਆ ਪੱਟਚਿੱਤਰ ਚਿੱਤਰਕਾਰੀ। ਇਸ ਨੂੰ ਬਹੁਤ ਥੋੜ੍ਹੀ ਸਮੱਗਰੀ ਤੋਂ, ਇੱਕ ਹਲਕੇ ਅੰਕੜਾਤਮਕ ਆਕਾਰ-ਮਾਡਲ ਨਾਲ ਬਣਾਇਆ ਗਿਆ, ਨਿਊਰਲ ਨੈੱਟਵਰਕ ਨਾਲ ਨਹੀਂ, ਅਤੇ ਜਿਹੜੀ ਸਮੱਗਰੀ ਇਸ ਨੇ ਪਹਿਲਾਂ ਨਹੀਂ ਦੇਖੀ ਸੀ, ਉਸ ’ਤੇ ਇਸ ਨੇ ਲਕੀਰਾਂ ਨੂੰ 2–4% ਦੇ ਅੰਦਰ ਮੁੜ ਬਣਾਇਆ। ਇਹ ਡੈਮੋ ਵਜੋਂ ਆਨਲਾਈਨ ਉਪਲਬਧ ਹੈ।",
    sd: "ڪو ماڻهو تصويرن وارن بٽڻن سان نقش چونڊي ٿو ۽ BorderGen هڪ فريم جي چوڌاري رڳو ليڪن واري ڪناري ٺاهي ٿو، جيڪا ايس وي جي طور محفوظ ٿئي ٿي، ٻن روايتن ۾: بشنوپور جي مندرن جون ٽيراڪوٽا ٽائلون ۽ اوڙيا پٽچتر مصوري. اهو تمام ٿوري مواد مان، شڪل جي هڪ هلڪي شمارياتي ماڊل سان ٺاهيو ويو، ڪنهن نيورل نيٽ ورڪ سان نه، ۽ جيڪو مواد ان اڳ نه ڏٺو هو، ان تي ان ليڪن کي ⁦2–4%⁩ جي اندر ٻيهر ٺاهيو. اهو ڊيمو طور آن لائن موجود آهي.",
    ta: "ஒருவர் படப் பொத்தான்கள் மூலம் அலங்கார உருவங்களைத் தேர்ந்தெடுக்கிறார்; BorderGen ஒரு சட்டகத்தைச் சுற்றி, வெளிக்கோடுகள் மட்டுமே கொண்ட ஒரு விளிம்பை வரைகிறது; அது எஸ்விஜி கோப்பாகச் சேமிக்கப்படுகிறது. இது இரண்டு மரபுகளில் செயல்படுகிறது: விஷ்ணுபூர் சுடுமண் கோயில் ஓடுகள், ஒடியா பட்டாச் சித்ரா ஓவியங்கள். மிகக் குறைந்த பொருளைக் கொண்டு, நரம்பணுப் பிணையம் அல்லாத, இலகுவான ஒரே ஒரு புள்ளியியல் உருவ மாதிரியால் இது உருவாக்கப்பட்டது; இது முன்பு பார்த்திராத பொருளில், கோடுகளை 2–4% அளவுக்குள் மீண்டும் உருவாக்கியது. இது செயல்விளக்கமாக இணையத்தில் கிடைக்கிறது.",
    te: "ఒక వ్యక్తి చిత్రాల బటన్‌లతో మోటిఫ్‌లను ఎంచుకుంటారు; BorderGen ఒక ఫ్రేమ్ చుట్టూ రేఖలతో మాత్రమే కూడిన అంచును గీస్తుంది, అది ఎస్‌వీజీగా భద్రపరచబడుతుంది — రెండు సంప్రదాయాలలో: బిష్ణుపూర్ ఆలయాల టెర్రకోటా పలకలు, ఒడియా పట్టచిత్ర చిత్రాలు. దీనిని చాలా తక్కువ సామగ్రితో, న్యూరల్ నెట్‌వర్క్‌తో కాకుండా ఒకే ఒక తేలికపాటి గణాంక ఆకృతి మోడల్‌తో నిర్మించారు; ఇంతకు ముందు చూడని సామగ్రిపై ఇది గీతలను 2–4% లోపు తేడాతో తిరిగి రూపొందించింది. ఇది డెమోగా ఆన్‌లైన్‌లో అందుబాటులో ఉంది.",
    ur: "کوئی شخص تصویری بٹنوں سے نقوش منتخب کرتا ہے اور BorderGen ایک فریم کے گرد صرف لکیروں والا بارڈر بناتا ہے، جو ایس وی جی کی صورت میں محفوظ ہوتا ہے، دو روایات میں: بشنو پور کے مندروں کی ٹیراکوٹا ٹائلیں اور اوڈیا پٹ چترا مصوری۔ اسے بہت تھوڑے مواد سے، شکل کے ایک ہلکے شماریاتی ماڈل سے بنایا گیا، نیورل نیٹ ورک سے نہیں، اور جو مواد اس نے پہلے نہیں دیکھا تھا اس پر اس نے لکیروں کو ⁦2–4%⁩ کے اندر دوبارہ بنایا۔ یہ ڈیمو کے طور پر آن لائن ہے۔"
  },
  "Mughal and Kangra miniature art generator": {
    gu: "મુઘલ અને કાંગડા લઘુચિત્ર કલા જનરેટર",
    kn: "ಮೊಘಲ್ ಮತ್ತು ಕಾಂಗ್ರಾ ಸೂಕ್ಷ್ಮಚಿತ್ರ ಕಲಾ ಜನರೇಟರ್",
    ks: "مغل تہٕ کانگڑا منی ایچر فن جنریٹر",
    ml: "മുഗൾ, കാംഗ്ര മിനിയേച്ചർ കലാ ജനറേറ്റർ",
    mr: "मुघल आणि कांगडा लघुचित्र कला जनरेटर",
    or: "ମୋଗଲ ଏବଂ କାଙ୍ଗଡ଼ା କ୍ଷୁଦ୍ରଚିତ୍ର କଳା ଜେନେରେଟର",
    pa: "ਮੁਗ਼ਲ ਅਤੇ ਕਾਂਗੜਾ ਲਘੂ-ਚਿੱਤਰ ਕਲਾ ਜਨਰੇਟਰ",
    sd: "مغل ۽ ڪانگڙا ننڍي مصوريءَ جي فن جو جنريٽر",
    ta: "முகலாய, கங்ரா நுண்ணோவியக் கலை உருவாக்கி",
    te: "మొఘల్ మరియు కాంగ్రా సూక్ష్మచిత్ర కళ జనరేటర్",
    ur: "مغل اور کانگڑا منی ایچر فن کا جنریٹر"
  },
  "Generating images in the style of Mughal and Kangra miniature painting.": {
    gu: "મુઘલ અને કાંગડા લઘુચિત્રકળાની શૈલીમાં ચિત્રો બનાવવાં.",
    kn: "ಮೊಘಲ್ ಮತ್ತು ಕಾಂಗ್ರಾ ಸೂಕ್ಷ್ಮಚಿತ್ರಕಲೆಯ ಶೈಲಿಯಲ್ಲಿ ಚಿತ್ರಗಳನ್ನು ರಚಿಸುವುದು.",
    ks: "مغل تہٕ کانگڑا منی ایچر مصوری ہٕنٛدِس اندازس منٛز تصویرہٕ بناوُن۔",
    ml: "മുഗൾ, കാംഗ്ര മിനിയേച്ചർ ചിത്രകലയുടെ ശൈലിയിൽ ചിത്രങ്ങൾ സൃഷ്ടിക്കുന്നു.",
    mr: "मुघल आणि कांगडा लघुचित्रकलेच्या शैलीत चित्रे निर्माण करणे.",
    or: "ମୋଗଲ ଏବଂ କାଙ୍ଗଡ଼ା କ୍ଷୁଦ୍ରଚିତ୍ର ଶୈଳୀରେ ଚିତ୍ର ସୃଷ୍ଟି କରିବା।",
    pa: "ਮੁਗ਼ਲ ਅਤੇ ਕਾਂਗੜਾ ਲਘੂ-ਚਿੱਤਰਕਾਰੀ ਦੀ ਸ਼ੈਲੀ ਵਿੱਚ ਤਸਵੀਰਾਂ ਬਣਾਉਣਾ।",
    sd: "مغل ۽ ڪانگڙا ننڍي مصوريءَ جي انداز ۾ تصويرون ٺاهڻ.",
    ta: "முகலாய, கங்ரா நுண்ணோவியப் பாணியில் படங்களை உருவாக்குதல்.",
    te: "మొఘల్, కాంగ్రా సూక్ష్మచిత్రాల శైలిలో చిత్రాలను రూపొందించడం.",
    ur: "مغل اور کانگڑا منی ایچر مصوری کے طرز میں تصاویر بنانا۔"
  },
  "An art generator app for Mughal and Kangra miniatures, now live. Its generative pipelines moved through successive model generations, from Stable Diffusion 1.5 to SDXL and FLUX.1 DEV, with LoRA fine-tuning on a curated set of over 1,000 images of Mughal, Pahari and Ragamala art.": {
    gu: "મુઘલ અને કાંગડા લઘુચિત્રો માટેની એક કલા જનરેટર એપ, જે હવે ચાલુ છે. તેની જનરેટિવ પાઇપલાઇનો મોડેલોની ક્રમિક પેઢીઓમાંથી પસાર થઈ, Stable Diffusion 1.5 થી SDXL અને FLUX.1 DEV સુધી, અને તેમાં મુઘલ, પહાડી અને રાગમાલા કલાનાં 1,000થી વધુ ચિત્રોના પસંદ કરેલા સંકલન પર LoRA ફાઇન-ટ્યુનિંગ કરવામાં આવ્યું.",
    kn: "ಮೊಘಲ್ ಮತ್ತು ಕಾಂಗ್ರಾ ಸೂಕ್ಷ್ಮಚಿತ್ರಗಳಿಗಾಗಿ ಒಂದು ಕಲಾ ಜನರೇಟರ್ ಆ್ಯಪ್; ಇದು ಈಗ ಚಾಲ್ತಿಯಲ್ಲಿದೆ. ಇದರ ಜನರೇಟಿವ್ ಪೈಪ್‌ಲೈನ್‌ಗಳು ಮಾದರಿಗಳ ಸತತ ತಲೆಮಾರುಗಳ ಮೂಲಕ ಸಾಗಿದವು — Stable Diffusion 1.5ರಿಂದ SDXL ಮತ್ತು FLUX.1 DEV ಮಾದರಿಗಳವರೆಗೆ — ಜೊತೆಗೆ ಮೊಘಲ್, ಪಹಾಡಿ ಮತ್ತು ರಾಗಮಾಲಾ ಕಲೆಯ 1,000ಕ್ಕೂ ಹೆಚ್ಚು ಚಿತ್ರಗಳ ಆಯ್ದ ಸಂಕಲನದ ಮೇಲೆ LoRA ಫೈನ್-ಟ್ಯೂನಿಂಗ್ ನಡೆಸಲಾಯಿತು.",
    ks: "مغل تہٕ کانگڑا منی ایچرن خٲطرٕ اکھ فن جنریٹر ایپ، یۄس وُنی چالو چھےٚ۔ امِچ جنریٹِو پائپ لائن گٔیہِ ماڈلن ہٕنٛزن مسلسل نسلن منٛزٕ، Stable Diffusion 1.5 پؠٹھٕ ہیٚتھ SDXL تہٕ FLUX.1 DEV تام، مغل، پہاڑی تہٕ راگ مالا فنٕچن ⁦1،000⁩ کھوتہٕ زیٛادٕ تصویرن ہٕنٛدِس أکِس ژارنہٕ آمٕتِس مجموعس پؠٹھ LoRA فائن ٹیوننگ سٟتؠ۔",
    ml: "മുഗൾ, കാംഗ്ര മിനിയേച്ചറുകൾക്കായുള്ള ഒരു കലാ ജനറേറ്റർ ആപ്പ്, ഇപ്പോൾ പ്രവർത്തനത്തിലുണ്ട്. ഇതിന്റെ ജനറേറ്റീവ് പ്രക്രിയാശ്രേണികൾ, Stable Diffusion 1.5 മുതൽ SDXL, FLUX.1 DEV വരെ, തുടർച്ചയായ മോഡൽ തലമുറകളിലൂടെ കടന്നുപോയി; മുഗൾ, പഹാഡി, രാഗമാല കലയുടെ 1,000-ലധികം ചിത്രങ്ങളുടെ തിരഞ്ഞെടുത്ത ഒരു സമാഹാരത്തിൽ LoRA ഫൈൻ-ട്യൂണിങ്ങും നടത്തി.",
    mr: "मुघल आणि कांगडा लघुचित्रांसाठीचे कला जनरेटर अॅप, जे आता कार्यरत आहे. त्याच्या जनरेटिव्ह पाइपलाइन मॉडेलच्या एकामागून एक येणाऱ्या पिढ्यांमधून गेल्या — Stable Diffusion 1.5 पासून SDXL आणि FLUX.1 DEV पर्यंत — आणि मुघल, पहाडी आणि रागमाला कलेच्या 1,000 हून अधिक चित्रांच्या निवडक संचावर LoRA फाइन-ट्यूनिंग करण्यात आले.",
    or: "ମୋଗଲ ଏବଂ କାଙ୍ଗଡ଼ା କ୍ଷୁଦ୍ରଚିତ୍ର ପାଇଁ ଏକ କଳା ଜେନେରେଟର ଆପ୍, ଯାହା ଏବେ ଚାଲୁ ଅଛି। ଏହାର ଜେନେରେଟିଭ ପାଇପଲାଇନ ମଡେଲର କ୍ରମାଗତ ପିଢ଼ି ଦେଇ ଗତି କରିଛି, Stable Diffusion 1.5ଠାରୁ SDXL ଓ FLUX.1 DEV ପର୍ଯ୍ୟନ୍ତ, ଏବଂ ମୋଗଲ, ପାହାଡ଼ୀ ଓ ରାଗମାଳା କଳାର 1,000ରୁ ଅଧିକ ଚିତ୍ରର ଏକ ବଛା ସେଟ୍ ଉପରେ LoRA ଫାଇନ୍-ଟ୍ୟୁନିଂ କରାଯାଇଛି।",
    pa: "ਮੁਗ਼ਲ ਅਤੇ ਕਾਂਗੜਾ ਲਘੂ-ਚਿੱਤਰਾਂ ਲਈ ਇੱਕ ਕਲਾ ਜਨਰੇਟਰ ਐਪ, ਜੋ ਹੁਣ ਚਾਲੂ ਹੈ। ਇਸ ਦੀਆਂ ਜਨਰੇਟਿਵ ਪਾਈਪਲਾਈਨਾਂ ਮਾਡਲਾਂ ਦੀਆਂ ਲਗਾਤਾਰ ਪੀੜ੍ਹੀਆਂ ਵਿੱਚੋਂ ਲੰਘੀਆਂ — Stable Diffusion 1.5 ਤੋਂ SDXL ਅਤੇ FLUX.1 DEV ਤੱਕ — ਅਤੇ ਮੁਗ਼ਲ, ਪਹਾੜੀ ਅਤੇ ਰਾਗਮਾਲਾ ਕਲਾ ਦੀਆਂ 1,000 ਤੋਂ ਵੱਧ ਤਸਵੀਰਾਂ ਦੇ ਚੁਣੇ ਹੋਏ ਸੰਗ੍ਰਹਿ ’ਤੇ LoRA ਫ਼ਾਈਨ-ਟਿਊਨਿੰਗ ਕੀਤੀ ਗਈ।",
    sd: "مغل ۽ ڪانگڙا ننڍي مصوريءَ لاءِ فن جنريٽر جي هڪ ايپ، جيڪا هاڻي هلندڙ آهي. ان جون جنريٽو پائيپ لائينون ماڊلن جي لڳاتار نسلن مان گذريون، Stable Diffusion 1.5 کان SDXL ۽ FLUX.1 DEV تائين، ۽ مغل، پهاڙي ۽ راڳمالا فن جي 1,000 کان وڌيڪ تصويرن جي چونڊيل مجموعي تي LoRA فائن ٽيوننگ ڪئي وئي.",
    ta: "முகலாய, கங்ரா நுண்ணோவியங்களுக்கான ஒரு கலை உருவாக்கச் செயலி; இது இப்போது பயன்பாட்டில் உள்ளது. இதன் உருவாக்கச் செயல்தொடர்கள், Stable Diffusion 1.5 முதல் SDXL, FLUX.1 DEV வரை, அடுத்தடுத்த மாதிரித் தலைமுறைகளைக் கடந்து வந்தன; முகலாய, பஹாரி, ராகமாலா கலையின் 1,000-க்கும் மேற்பட்ட படங்களைக் கொண்ட, கவனமாகத் தேர்ந்தெடுக்கப்பட்ட ஒரு தொகுப்பின் மீது LoRA நுண்சீரமைப்பு செய்யப்பட்டது.",
    te: "మొఘల్, కాంగ్రా సూక్ష్మచిత్రాల కోసం ఒక కళ జనరేటర్ యాప్; ఇది ఇప్పుడు అందుబాటులో ఉంది. దీని జనరేటివ్ పైప్‌లైన్‌లు వరుస మోడల్ తరాల గుండా సాగాయి — Stable Diffusion 1.5 నుండి SDXL, FLUX.1 DEV వరకు — మొఘల్, పహాడీ, రాగమాల కళకు చెందిన 1,000కి పైగా చిత్రాలతో ఎంపిక చేసిన సంకలనంపై LoRA ఫైన్-ట్యూనింగ్‌తో.",
    ur: "مغل اور کانگڑا منی ایچرز کے لیے فن کے جنریٹر کی ایک ایپ، جو اب چالو ہے۔ اس کی جنریٹو پائپ لائنیں ماڈلوں کی یکے بعد دیگرے نسلوں سے گزریں، Stable Diffusion 1.5 سے SDXL اور FLUX.1 DEV تک، اور مغل، پہاڑی اور راگ مالا فن کی 1,000 سے زیادہ تصاویر کے ایک منتخب مجموعے پر LoRA فائن ٹیوننگ کی گئی۔"
  },
  "Artform classifier and image validator": {
    gu: "કલા-સ્વરૂપ વર્ગીકારક અને ચિત્ર ચકાસક",
    kn: "ಕಲಾಪ್ರಕಾರ ವರ್ಗೀಕಾರಕ ಮತ್ತು ಚಿತ್ರ ಪರಿಶೀಲಕ",
    ks: "فنی صِنفن ہٕنٛز درجہٕ بندی کرن وول تہٕ تصویر تصدیق کرن وول",
    ml: "കലാരൂപ വർഗീകരണ ഉപകരണവും ചിത്ര സാധൂകരണ ഉപകരണവും",
    mr: "कलाप्रकार वर्गीकारक आणि चित्र प्रमाणीकरण साधन",
    or: "କଳାରୂପ ବର୍ଗୀକରଣକାରୀ ଏବଂ ଚିତ୍ର ଯାଞ୍ଚକାରୀ",
    pa: "ਕਲਾ-ਰੂਪ ਵਰਗੀਕਾਰ ਅਤੇ ਤਸਵੀਰ-ਤਸਦੀਕ ਸੰਦ",
    sd: "فن جي روپن جي درجيبندي ڪندڙ ۽ تصويرن جي تصديق ڪندڙ",
    ta: "கலைவடிவ வகைப்படுத்தி மற்றும் படச் சரிபார்ப்பான்",
    te: "కళారూప వర్గీకరణి మరియు చిత్ర ధ్రువీకరణి",
    ur: "فنی اصناف کا درجہ بند اور تصویر کا توثیق کار"
  },
  "Recognising art forms in images, with an image validator to follow.": {
    gu: "ચિત્રોમાં કલા-સ્વરૂપોની ઓળખ, અને હવે પછી એક ચિત્ર ચકાસક.",
    kn: "ಚಿತ್ರಗಳಲ್ಲಿನ ಕಲಾಪ್ರಕಾರಗಳನ್ನು ಗುರುತಿಸುವುದು; ಮುಂದೆ ಒಂದು ಚಿತ್ರ ಪರಿಶೀಲಕವೂ ಬರಲಿದೆ.",
    ks: "تصویرن منٛز فنی صِنفہٕ پہچانُن، تہٕ امہِ پتہٕ یِیہِ تصویر تصدیق کرن وول۔",
    ml: "ചിത്രങ്ങളിലെ കലാരൂപങ്ങൾ തിരിച്ചറിയുന്നു; ഒരു ചിത്ര സാധൂകരണ ഉപകരണം പിന്നാലെ വരും.",
    mr: "चित्रांमधील कलाप्रकार ओळखणे; यानंतर चित्र प्रमाणीकरण साधन येईल.",
    or: "ଚିତ୍ରରେ କଳାରୂପ ଚିହ୍ନିବା, ଏବଂ ଆଗକୁ ଏକ ଚିତ୍ର ଯାଞ୍ଚକାରୀ।",
    pa: "ਤਸਵੀਰਾਂ ਵਿੱਚ ਕਲਾ-ਰੂਪਾਂ ਦੀ ਪਛਾਣ, ਅਤੇ ਅੱਗੇ ਇੱਕ ਤਸਵੀਰ-ਤਸਦੀਕ ਸੰਦ।",
    sd: "تصويرن ۾ فن جي روپن جي سڃاڻپ، ۽ ان کان پوءِ تصويرن جي تصديق ڪندڙ.",
    ta: "படங்களில் உள்ள கலை வடிவங்களை அடையாளம் காணுதல்; அடுத்து ஒரு படச் சரிபார்ப்பான் வர உள்ளது.",
    te: "చిత్రాలలోని కళారూపాలను గుర్తించడం; తదుపరి ఒక చిత్ర ధ్రువీకరణి వస్తుంది.",
    ur: "تصاویر میں فنی اصناف کی شناخت، اور آگے تصویر کا ایک توثیق کار۔"
  },
  "The artform classifier recognises art forms in images and has a demo video; a second classifier has been added. The image validator is in progress.": {
    gu: "કલા-સ્વરૂપ વર્ગીકારક ચિત્રોમાં કલા-સ્વરૂપો ઓળખે છે અને તેનો એક ડેમો વીડિયો છે; બીજો વર્ગીકારક પણ ઉમેરવામાં આવ્યો છે. ચિત્ર ચકાસક પર કામ ચાલી રહ્યું છે.",
    kn: "ಕಲಾಪ್ರಕಾರ ವರ್ಗೀಕಾರಕವು ಚಿತ್ರಗಳಲ್ಲಿನ ಕಲಾಪ್ರಕಾರಗಳನ್ನು ಗುರುತಿಸುತ್ತದೆ ಮತ್ತು ಅದರ ಒಂದು ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ವಿಡಿಯೋ ಇದೆ; ಎರಡನೆಯ ವರ್ಗೀಕಾರಕವನ್ನೂ ಸೇರಿಸಲಾಗಿದೆ. ಚಿತ್ರ ಪರಿಶೀಲಕದ ಕೆಲಸ ನಡೆಯುತ್ತಿದೆ.",
    ks: "فنی صِنفن ہٕنٛز درجہٕ بندی کرن وول چھُ تصویرن منٛز فنی صِنفہٕ پہچانان تہٕ امیُک اکھ ڈیمو ویڈیو چھُ؛ اکھ دوٚیِم درجہٕ بندی کرن وول تہِ چھُ شٲمل کرنہٕ آمُت۔ تصویر تصدیق کرن وٲلِس پؠٹھ چھےٚ کٲم جٲری۔",
    ml: "കലാരൂപ വർഗീകരണ ഉപകരണം ചിത്രങ്ങളിലെ കലാരൂപങ്ങൾ തിരിച്ചറിയുന്നു, ഇതിന് ഒരു ഡെമോ വീഡിയോയുമുണ്ട്; രണ്ടാമതൊരു വർഗീകരണ ഉപകരണവും ചേർത്തിട്ടുണ്ട്. ചിത്ര സാധൂകരണ ഉപകരണത്തിന്റെ പണി പുരോഗമിക്കുന്നു.",
    mr: "कलाप्रकार वर्गीकारक चित्रांमधील कलाप्रकार ओळखतो आणि त्याचा एक डेमो व्हिडिओ आहे; दुसरा वर्गीकारकही जोडला गेला आहे. चित्र प्रमाणीकरण साधनावर काम सुरू आहे.",
    or: "କଳାରୂପ ବର୍ଗୀକରଣକାରୀ ଚିତ୍ରରେ କଳାରୂପ ଚିହ୍ନେ ଏବଂ ଏହାର ଏକ ଡେମୋ ଭିଡିଓ ଅଛି; ଦ୍ୱିତୀୟ ଏକ ବର୍ଗୀକରଣକାରୀ ଯୋଡ଼ାଯାଇଛି। ଚିତ୍ର ଯାଞ୍ଚକାରୀର କାମ ଚାଲିଛି।",
    pa: "ਕਲਾ-ਰੂਪ ਵਰਗੀਕਾਰ ਤਸਵੀਰਾਂ ਵਿੱਚ ਕਲਾ-ਰੂਪਾਂ ਨੂੰ ਪਛਾਣਦਾ ਹੈ ਅਤੇ ਇਸ ਦਾ ਇੱਕ ਡੈਮੋ ਵੀਡੀਓ ਹੈ; ਇੱਕ ਦੂਜਾ ਵਰਗੀਕਾਰ ਵੀ ਜੋੜਿਆ ਗਿਆ ਹੈ। ਤਸਵੀਰ-ਤਸਦੀਕ ਸੰਦ ’ਤੇ ਕੰਮ ਚੱਲ ਰਿਹਾ ਹੈ।",
    sd: "فن جي روپن جي درجيبندي ڪندڙ تصويرن ۾ فن جا روپ سڃاڻي ٿو ۽ ان جي هڪ ڊيمو وڊيو آهي؛ هڪ ٻيو درجيبندي ڪندڙ به شامل ڪيو ويو آهي. تصويرن جي تصديق ڪندڙ تي ڪم جاري آهي.",
    ta: "கலைவடிவ வகைப்படுத்தி படங்களில் உள்ள கலை வடிவங்களை அடையாளம் காண்கிறது; இதற்கு ஒரு செயல்விளக்கக் காணொளி உள்ளது; இரண்டாவது வகைப்படுத்தி ஒன்றும் சேர்க்கப்பட்டுள்ளது. படச் சரிபார்ப்பான் உருவாக்கத்தில் உள்ளது.",
    te: "కళారూప వర్గీకరణి చిత్రాలలోని కళారూపాలను గుర్తిస్తుంది; దీనికి ఒక డెమో వీడియో ఉంది. రెండవ వర్గీకరణిని కూడా జోడించారు. చిత్ర ధ్రువీకరణిపై పని జరుగుతోంది.",
    ur: "فنی اصناف کا درجہ بند تصاویر میں فنی اصناف کو پہچانتا ہے اور اس کی ایک ڈیمو ویڈیو ہے؛ ایک دوسرا درجہ بند بھی شامل کیا گیا ہے۔ تصویر کے توثیق کار پر کام جاری ہے۔"
  },
  "Toolkit work and reports": {
    gu: "ટૂલકિટ કાર્ય અને અહેવાલો",
    kn: "ಟೂಲ್‌ಕಿಟ್ ಕೆಲಸ ಮತ್ತು ವರದಿಗಳು",
    ks: "ٹول کِٹ کٲم تہٕ رپورٹہٕ",
    ml: "ടൂൾകിറ്റ് പ്രവർത്തനവും റിപ്പോർട്ടുകളും",
    mr: "टूलकिटचे काम आणि अहवाल",
    or: "ଟୁଲକିଟ କାମ ଏବଂ ପ୍ରତିବେଦନ",
    pa: "ਟੂਲਕਿਟ ਦਾ ਕੰਮ ਅਤੇ ਰਿਪੋਰਟਾਂ",
    sd: "ٽول ڪٽ جو ڪم ۽ رپورٽون",
    ta: "கருவித்தொகுப்புப் பணியும் அறிக்கைகளும்",
    te: "టూల్‌కిట్ పని మరియు నివేదికలు",
    ur: "ٹول کٹ کا کام اور رپورٹیں"
  },
  "Prototypes and tool documentation": {
    gu: "પ્રોટોટાઇપ અને સાધનોનું દસ્તાવેજીકરણ",
    kn: "ಮೂಲಮಾದರಿಗಳು ಮತ್ತು ಉಪಕರಣಗಳ ದಾಖಲೀಕರಣ",
    ks: "پروٹوٹائپ تہٕ اوزارن ہٕنٛز دستاویز بندی",
    ml: "പ്രോട്ടോടൈപ്പുകളും പണിയായുധ രേഖപ്പെടുത്തലും",
    mr: "प्रोटोटाइप आणि साधनांचे दस्तऐवजीकरण",
    or: "ପ୍ରୋଟୋଟାଇପ ଏବଂ ଉପକରଣ ଲିପିବଦ୍ଧକରଣ",
    pa: "ਪ੍ਰੋਟੋਟਾਈਪ ਅਤੇ ਸੰਦਾਂ ਦਾ ਦਸਤਾਵੇਜ਼ੀਕਰਨ",
    sd: "پروٽوٽائپ ۽ اوزارن جي دستاويزسازي",
    ta: "முன்வடிவங்களும் கருவி ஆவணப்படுத்தலும்",
    te: "ప్రోటోటైప్‌లు మరియు సాధనాల డాక్యుమెంటేషన్",
    ur: "پروٹوٹائپ اور اوزاروں کی دستاویز بندی"
  },
  "Prototype development": {
    gu: "પ્રોટોટાઇપ વિકાસ",
    kn: "ಮೂಲಮಾದರಿ ಅಭಿವೃದ್ಧಿ",
    ks: "پروٹوٹائپ تیاری",
    ml: "പ്രോട്ടോടൈപ്പ് വികസനം",
    mr: "प्रोटोटाइप विकास",
    or: "ପ୍ରୋଟୋଟାଇପ ବିକାଶ",
    pa: "ਪ੍ਰੋਟੋਟਾਈਪ ਦਾ ਵਿਕਾਸ",
    sd: "پروٽوٽائپ جي تياري",
    ta: "முன்வடிவ உருவாக்கம்",
    te: "ప్రోటోటైప్ అభివృద్ధి",
    ur: "پروٹوٹائپ کی تیاری"
  },
  "Conceptualised and developed the belt": {
    gu: "બેલ્ટની સંકલ્પના અને વિકાસ",
    kn: "ಬೆಲ್ಟ್‌ನ ಪರಿಕಲ್ಪನೆ ಮತ್ತು ಅಭಿವೃದ್ಧಿ",
    ks: "بیلٹُک تصور تہٕ تیاری",
    ml: "ബെൽറ്റിന് ആശയരൂപം നൽകി വികസിപ്പിച്ചു",
    mr: "पट्ट्याची संकल्पना मांडली आणि तो विकसित केला",
    or: "ବେଲ୍ଟର ପରିକଳ୍ପନା ଓ ବିକାଶ",
    pa: "ਬੈਲਟ ਦਾ ਸੰਕਲਪ ਘੜਿਆ ਅਤੇ ਇਸ ਨੂੰ ਵਿਕਸਿਤ ਕੀਤਾ",
    sd: "بيلٽ جو تصور ڏنو ۽ ان کي تيار ڪيو",
    ta: "பட்டையைக் கருத்துருவாக்கி உருவாக்கினார்",
    te: "బెల్ట్ భావన రూపకల్పన మరియు అభివృద్ధి",
    ur: "بیلٹ کا تصور پیش کیا اور اسے تیار کیا"
  },
  "Market talks across the verticals": {
    gu: "કાર્યધારાઓમાં બજાર વિશે વ્યાખ્યાનો",
    kn: "ಕಾರ್ಯಧಾರೆಗಳಾದ್ಯಂತ ಮಾರುಕಟ್ಟೆ ಕುರಿತ ಉಪನ್ಯಾಸಗಳು",
    ks: "ورٹیکلن منٛز بازر متعلق لیکچر",
    ml: "പ്രവർത്തനധാരകളിലുടനീളം വിപണി പ്രഭാഷണങ്ങൾ",
    mr: "सर्व कार्यशाखांमध्ये बाजारपेठेवरील व्याख्याने",
    or: "କାର୍ଯ୍ୟଧାରାଗୁଡ଼ିକରେ ବଜାର ଉପରେ ବକ୍ତୃତା",
    pa: "ਕਾਰਜ-ਧਾਰਾਵਾਂ ਵਿੱਚ ਬਾਜ਼ਾਰ ਬਾਰੇ ਭਾਸ਼ਣ",
    sd: "ڪم جي سلسلن ۾ بازار بابت تقريرون",
    ta: "பணிப் பிரிவுகள் அனைத்திலும் சந்தை குறித்த உரைகள்",
    te: "కార్యక్షేత్రాలన్నిటిలో మార్కెట్‌పై ప్రసంగాలు",
    ur: "کام کے تمام دھاروں میں بازار پر خطابات"
  },
  "Field Repository app": {
    gu: "ક્ષેત્ર-અભિલેખ ભંડાર એપ",
    kn: "ಕ್ಷೇತ್ರ ಭಂಡಾರ ಆ್ಯಪ್",
    ks: "فیلڈ ذخیرٕ ایپ",
    ml: "ഫീൽഡ് കലവറ ആപ്പ്",
    mr: "क्षेत्रीय अभिलेख भांडार अॅप",
    or: "କ୍ଷେତ୍ର-ଅଭିଲେଖ ଭଣ୍ଡାର ଆପ୍",
    pa: "ਫ਼ੀਲਡ ਰਿਕਾਰਡ ਭੰਡਾਰ ਐਪ",
    sd: "ميداني رڪارڊ جي ڀنڊار جي ايپ",
    ta: "களக் கருவூலச் செயலி",
    te: "క్షేత్ర రిపోజిటరీ యాప్",
    ur: "میدانی ریکارڈ کے مخزن کی ایپ"
  },
  "Design Repository and ministry dashboard": {
    gu: "ડિઝાઇન ભંડાર અને મંત્રાલયનું ડેશબોર્ડ",
    kn: "ವಿನ್ಯಾಸ ಭಂಡಾರ ಮತ್ತು ಸಚಿವಾಲಯದ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    ks: "ڈیزائن ذخیرٕ تہٕ وزارتُک ڈیش بورڈ",
    ml: "ഡിസൈൻ കലവറയും മന്ത്രാലയ ഡാഷ്ബോർഡും",
    mr: "डिझाइन भांडार आणि मंत्रालयाचा डॅशबोर्ड",
    or: "ଡିଜାଇନ୍ ଭଣ୍ଡାର ଏବଂ ମନ୍ତ୍ରଣାଳୟ ଡ୍ୟାସବୋର୍ଡ",
    pa: "ਡਿਜ਼ਾਈਨ ਭੰਡਾਰ ਅਤੇ ਮੰਤਰਾਲਾ ਡੈਸ਼ਬੋਰਡ",
    sd: "ڊيزائن ڀنڊار ۽ وزارت جو ڊيش بورڊ",
    ta: "வடிவமைப்புக் கருவூலமும் அமைச்சகத் தகவல் பலகையும்",
    te: "డిజైన్ రిపోజిటరీ మరియు మంత్రిత్వ శాఖ డ్యాష్‌బోర్డ్",
    ur: "ڈیزائن کا مخزن اور وزارت کا ڈیش بورڈ"
  },
  "QalaConnect search and RAG": {
    gu: "QalaConnect શોધ અને આરએજી",
    kn: "QalaConnect ಹುಡುಕಾಟ ಮತ್ತು ಆರ್ಎಜಿ",
    ks: "QalaConnect تلاش تہٕ آر اے جی",
    ml: "QalaConnect തിരയലും ആർഎജിയും",
    mr: "QalaConnect शोध आणि आरएजी",
    or: "QalaConnect ସନ୍ଧାନ ଏବଂ ଆରଏଜି",
    pa: "QalaConnect ਖੋਜ ਅਤੇ ਆਰਏਜੀ",
    sd: "QalaConnect جي ڳولا ۽ آر اي جي",
    ta: "QalaConnect தேடலும் ஆர்ஏஜியும்",
    te: "QalaConnect శోధన మరియు ఆర్ఏజీ",
    ur: "QalaConnect تلاش اور آر اے جی"
  },
  "Image-to-3D maker": {
    gu: "ચિત્રમાંથી 3ડી બનાવતું સાધન",
    kn: "ಚಿತ್ರದಿಂದ 3ಡಿ ರಚಿಸುವ ಸಾಧನ",
    ks: "تصویرِ پؠٹھٕ 3ڈی بناون وول اوزار",
    ml: "ചിത്രത്തിൽനിന്ന് 3ഡി മോഡൽ നിർമിക്കുന്ന ഉപകരണം",
    mr: "चित्रापासून 3डी मॉडेल बनवणारे साधन",
    or: "ଚିତ୍ରରୁ 3ଡି ତିଆରି କରିବା ସାଧନ",
    pa: "ਤਸਵੀਰ ਤੋਂ 3ਡੀ ਬਣਾਉਣ ਵਾਲਾ ਸੰਦ",
    sd: "تصوير مان 3ڊي ٺاهيندڙ اوزار",
    ta: "படத்திலிருந்து 3டி உருவாக்கும் கருவி",
    te: "చిత్రం నుండి 3డీ రూపొందించే సాధనం",
    ur: "تصویر سے 3ڈی بنانے والا آلہ"
  },
  "Craft Setu and Craft Connect": {
    gu: "Craft Setu અને Craft Connect",
    kn: "Craft Setu ಮತ್ತು Craft Connect",
    ks: "Craft Setu تہٕ Craft Connect",
    ml: "Craft Setu, Craft Connect എന്നിവ",
    mr: "Craft Setu आणि Craft Connect",
    or: "Craft Setu ଏବଂ Craft Connect",
    pa: "Craft Setu ਅਤੇ Craft Connect",
    sd: "Craft Setu ۽ Craft Connect",
    ta: "Craft Setu மற்றும் Craft Connect",
    te: "Craft Setu మరియు Craft Connect",
    ur: "Craft Setu اور Craft Connect"
  },
  "Virtual Galleries 1 and 2": {
    gu: "વર્ચ્યુઅલ ગેલેરી 1 અને 2",
    kn: "ವರ್ಚುವಲ್ ಗ್ಯಾಲರಿಗಳು 1 ಮತ್ತು 2",
    ks: "ورچوئل گیلریہِ 1 تہٕ 2",
    ml: "വെർച്വൽ ഗാലറികൾ 1, 2",
    mr: "आभासी दालने 1 आणि 2",
    or: "ଭର୍ଚୁଆଲ ଗ୍ୟାଲେରୀ 1 ଓ 2",
    pa: "ਵਰਚੁਅਲ ਗੈਲਰੀ 1 ਅਤੇ 2",
    sd: "ورچوئل گيلريون 1 ۽ 2",
    ta: "மெய்நிகர் காட்சியகங்கள் 1 மற்றும் 2",
    te: "వర్చువల్ గ్యాలరీలు 1 మరియు 2",
    ur: "ورچوئل گیلریاں 1 اور 2"
  },
  "Virtual Galleries 1 to 3": {
    gu: "વર્ચ્યુઅલ ગેલેરી 1થી 3",
    kn: "ವರ್ಚುವಲ್ ಗ್ಯಾಲರಿಗಳು 1ರಿಂದ 3",
    ks: "ورچوئل گیلریہِ 1 پؠٹھٕ 3 تام",
    ml: "വെർച്വൽ ഗാലറികൾ 1 മുതൽ 3 വരെ",
    mr: "आभासी दालने 1 ते 3",
    or: "ଭର୍ଚୁଆଲ ଗ୍ୟାଲେରୀ 1ରୁ 3",
    pa: "ਵਰਚੁਅਲ ਗੈਲਰੀ 1 ਤੋਂ 3",
    sd: "ورچوئل گيلريون 1 کان 3",
    ta: "மெய்நிகர் காட்சியகங்கள் 1 முதல் 3 வரை",
    te: "వర్చువల్ గ్యాలరీలు 1 నుండి 3",
    ur: "ورچوئل گیلریاں 1 سے 3 تک"
  },
  "Virtual Gallery 3": {
    gu: "વર્ચ્યુઅલ ગેલેરી 3",
    kn: "ವರ್ಚುವಲ್ ಗ್ಯಾಲರಿ 3",
    ks: "ورچوئل گیلری 3",
    ml: "വെർച്വൽ ഗാലറി 3",
    mr: "आभासी दालन 3",
    or: "ଭର୍ଚୁଆଲ ଗ୍ୟାଲେରୀ 3",
    pa: "ਵਰਚੁਅਲ ਗੈਲਰੀ 3",
    sd: "ورچوئل گيلري 3",
    ta: "மெய்நிகர் காட்சியகம் 3",
    te: "వర్చువల్ గ్యాలరీ 3",
    ur: "ورچوئل گیلری 3"
  },
  "Kala Vigyan, science behind craft": {
    gu: "Kala Vigyan, હસ્તકલા પાછળનું વિજ્ઞાન",
    kn: "Kala Vigyan, ಕರಕುಶಲ ಕಲೆಯ ಹಿಂದಿನ ವಿಜ್ಞಾನ",
    ks: "Kala Vigyan، دستکٲری پتہٕ کَنہِ سائنس",
    ml: "Kala Vigyan, കരകൗശലത്തിന്റെ പിന്നിലെ ശാസ്ത്രം",
    mr: "Kala Vigyan, हस्तकलेमागील विज्ञान",
    or: "Kala Vigyan, କାରୁଶିଳ୍ପ ପଛର ବିଜ୍ଞାନ",
    pa: "Kala Vigyan, ਦਸਤਕਾਰੀ ਦੇ ਪਿੱਛੇ ਦਾ ਵਿਗਿਆਨ",
    sd: "Kala Vigyan، دستڪاريءَ پويان سائنس",
    ta: "Kala Vigyan, கைவினைக்குப் பின்னால் உள்ள அறிவியல்",
    te: "Kala Vigyan, హస్తకళ వెనుక ఉన్న శాస్త్రం",
    ur: "Kala Vigyan، دستکاری کے پیچھے کی سائنس"
  },
  "Digital learning state-of-the-art review": {
    gu: "ડિજિટલ અધ્યયનની અદ્યતન સ્થિતિની સમીક્ષા",
    kn: "ಡಿಜಿಟಲ್ ಕಲಿಕೆಯ ಪ್ರಸ್ತುತ ಸ್ಥಿತಿಯ ಅವಲೋಕನ",
    ks: "ڈیجیٹل ہیچھنس پؠٹھ موجودٕ تحقیقُک جائزٕ",
    ml: "ഡിജിറ്റൽ പഠനത്തെക്കുറിച്ചുള്ള നിലവിലെ ഗവേഷണാവസ്ഥാ അവലോകനം",
    mr: "डिजिटल शिक्षणावरील विद्यमान संशोधनाचा आढावा",
    or: "ଡିଜିଟାଲ ଶିକ୍ଷଣ ଉପରେ ବିଦ୍ୟମାନ ଗବେଷଣାର ସମୀକ୍ଷା",
    pa: "ਡਿਜੀਟਲ ਸਿੱਖਿਆ ਬਾਰੇ ਮੌਜੂਦਾ ਖੋਜ ਦੀ ਸਮੀਖਿਆ",
    sd: "ڊجيٽل سکيا بابت موجوده تحقيق جو جائزو",
    ta: "டிஜிட்டல் கற்றல் குறித்த தற்போதைய ஆய்வுநிலை மதிப்பாய்வு",
    te: "డిజిటల్ అభ్యసనంపై ప్రస్తుత పరిశోధనల సమీక్ష",
    ur: "ڈیجیٹل تعلیم پر اب تک کی تحقیق کا جائزہ"
  },
  "Pedagogy and tutorials": {
    gu: "શિક્ષણશાસ્ત્ર અને ટ્યુટોરિયલ",
    kn: "ಬೋಧನಾಶಾಸ್ತ್ರ ಮತ್ತು ಟ್ಯುಟೋರಿಯಲ್‌ಗಳು",
    ks: "تدریسیات تہٕ ٹیوٹوریل",
    ml: "ബോധനശാസ്ത്രവും ട്യൂട്ടോറിയലുകളും",
    mr: "अध्यापनशास्त्र आणि ट्युटोरियल",
    or: "ଶିକ୍ଷାଶାସ୍ତ୍ର ଏବଂ ଟ୍ୟୁଟୋରିଆଲ",
    pa: "ਸਿੱਖਿਆ-ਸ਼ਾਸਤਰ ਅਤੇ ਟਿਊਟੋਰੀਅਲ",
    sd: "تدريس جو علم ۽ ٽيوٽوريل",
    ta: "கற்பித்தல் முறையும் பயிற்சிப் பாடங்களும்",
    te: "బోధనా శాస్త్రం మరియు ట్యుటోరియల్‌లు",
    ur: "طریقۂ تدریس اور ٹیوٹوریل"
  },
  "Udayagiri spoon story": {
    gu: "ઉદયગિરિની ચમચીની કહાની",
    kn: "ಉದಯಗಿರಿಯ ಚಮಚದ ಕಥೆ",
    ks: "اُدے گِری چمچٕچ کتھ",
    ml: "ഉദയഗിരി സ്പൂണിന്റെ കഥ",
    mr: "उदयगिरीच्या चमच्याची कथा",
    or: "ଉଦୟଗିରି ଚାମଚର କାହାଣୀ",
    pa: "ਉਦੈਗਿਰੀ ਦੇ ਚਮਚੇ ਦੀ ਕਹਾਣੀ",
    sd: "ادياگريءَ جي چمچي جي ڪهاڻي",
    ta: "உதயகிரி கரண்டியின் கதை",
    te: "ఉదయగిరి చెంచా కథ",
    ur: "ادے گری کے چمچ کی کہانی"
  },
  "Immersive Episteme": {
    gu: "Immersive Episteme",
    kn: "Immersive Episteme",
    ks: "Immersive Episteme",
    ml: "Immersive Episteme",
    mr: "Immersive Episteme",
    or: "Immersive Episteme",
    pa: "Immersive Episteme",
    sd: "Immersive Episteme",
    ta: "Immersive Episteme",
    te: "Immersive Episteme",
    ur: "Immersive Episteme"
  },
  "BorderGen and border generator prototype": {
    gu: "BorderGen અને કિનારી જનરેટર પ્રોટોટાઇપ",
    kn: "BorderGen ಮತ್ತು ಅಂಚುಪಟ್ಟಿ ಜನರೇಟರ್ ಮೂಲಮಾದರಿ",
    ks: "BorderGen تہٕ حاشیہٕ جنریٹر پروٹوٹائپ",
    ml: "BorderGen, ബോർഡർ ജനറേറ്റർ പ്രോട്ടോടൈപ്പ് എന്നിവ",
    mr: "BorderGen आणि किनार जनरेटर प्रोटोटाइप",
    or: "BorderGen ଏବଂ ଧଡ଼ି ଜେନେରେଟର ପ୍ରୋଟୋଟାଇପ",
    pa: "BorderGen ਅਤੇ ਕਿਨਾਰੀ ਜਨਰੇਟਰ ਪ੍ਰੋਟੋਟਾਈਪ",
    sd: "BorderGen ۽ ڪناري جنريٽر جو پروٽوٽائپ",
    ta: "BorderGen மற்றும் விளிம்பு உருவாக்கி முன்வடிவம்",
    te: "BorderGen మరియు అంచుల జనరేటర్ ప్రోటోటైప్",
    ur: "BorderGen اور بارڈر جنریٹر پروٹوٹائپ"
  },
  "Mughal and Kangra art generator": {
    gu: "મુઘલ અને કાંગડા કલા જનરેટર",
    kn: "ಮೊಘಲ್ ಮತ್ತು ಕಾಂಗ್ರಾ ಕಲಾ ಜನರೇಟರ್",
    ks: "مغل تہٕ کانگڑا فن جنریٹر",
    ml: "മുഗൾ, കാംഗ്ര കലാ ജനറേറ്റർ",
    mr: "मुघल आणि कांगडा कला जनरेटर",
    or: "ମୋଗଲ ଏବଂ କାଙ୍ଗଡ଼ା କଳା ଜେନେରେଟର",
    pa: "ਮੁਗ਼ਲ ਅਤੇ ਕਾਂਗੜਾ ਕਲਾ ਜਨਰੇਟਰ",
    sd: "مغل ۽ ڪانگڙا فن جو جنريٽر",
    ta: "முகலாய, கங்ரா கலை உருவாக்கி",
    te: "మొఘల్ మరియు కాంగ్రా కళ జనరేటర్",
    ur: "مغل اور کانگڑا فن کا جنریٹر"
  },
  "Dabu Hand Block Printing": {
    gu: "દાબુ હાથ બીબાં છાપકામ",
    kn: "ದಾಬು ಕೈ ಅಚ್ಚು ಮುದ್ರಣ",
    ks: "دابوٗ اتھہٕ بلاک چھانپ",
    ml: "ദാബു കൈകൊണ്ടുള്ള അച്ചുമുദ്രണം",
    mr: "दाबू हाताने ठसा छपाई",
    or: "ଦାବୁ ହାତ ବ୍ଲକ ଛପା",
    pa: "ਦਾਬੂ ਹੱਥ ਨਾਲ ਠੱਪੇ ਦੀ ਛਪਾਈ",
    sd: "دابو هٿ سان ٺپي جي ڇپائي",
    ta: "தாபு கை அச்சுக்கட்டை அச்சிடுதல்",
    te: "దాబు చేతి అచ్చు అద్దకం",
    ur: "ہاتھ سے ٹھپے کی دابو چھپائی"
  },
  "A mud-resist hand block printing craft of Rajasthan. A paste of black clay, slaked lime and gum, the dabu, is printed onto cloth with carved wooden blocks; when the cloth is dyed in indigo, the printed pattern resists the dye and stays pale.": {
    gu: "રાજસ્થાનની માટી-રંગરોધ પ્રકારની એક હાથ બીબાં છાપકામ હસ્તકલા. કાળી માટી, ફોડેલા ચૂના અને ગુંદરનો લેપ, એટલે કે દાબુ, કોતરેલાં લાકડાનાં બીબાં વડે કાપડ પર છાપવામાં આવે છે; કાપડને ગળીમાં રંગવામાં આવે ત્યારે છાપેલી ભાત રંગને રોકે છે અને આછી રહે છે.",
    kn: "ಮಣ್ಣನ್ನು ಬಣ್ಣ ನಿರೋಧಕವಾಗಿ ಬಳಸುವ, ರಾಜಾಸ್ತಾನದ ಒಂದು ಕೈ ಅಚ್ಚು ಮುದ್ರಣ ಕರಕುಶಲ ಕಲೆ. ಕಪ್ಪು ಜೇಡಿಮಣ್ಣು, ಅರಳಿದ ಸುಣ್ಣ ಮತ್ತು ಅಂಟಿನ ಲೇಪವಾದ ದಾಬುವನ್ನು ಕೆತ್ತಿದ ಮರದ ಅಚ್ಚುಗಳಿಂದ ಬಟ್ಟೆಯ ಮೇಲೆ ಮುದ್ರಿಸಲಾಗುತ್ತದೆ; ಬಟ್ಟೆಗೆ ಇಂಡಿಗೋ ಬಣ್ಣ ಹಾಕಿದಾಗ, ಮುದ್ರಿತ ಚಿತ್ತಾರವು ಬಣ್ಣವನ್ನು ತಡೆದು ತಿಳಿಯಾಗಿಯೇ ಉಳಿಯುತ್ತದೆ.",
    ks: "یہِ چھےٚ راجستھانٕچ اکھ اتھہٕ بلاک چھانپ دستکٲری، یتھ منٛز مٹی رنگ روکان چھےٚ۔ دابوٗ چھُ کرٛیٚہن مٹی، بُجھاونہٕ آمُت چونہٕ تہٕ گوند مِلٲوِتھ بناونہٕ آمُت اکھ لیپ، یُس تراشنہٕ آمٕتین لکڑی بلاکن سٟتؠ کَپرس پؠٹھ چھانپ کرنہٕ یِوان چھُ؛ ییٚلہِ کَپُر نیلس منٛز رنگنہٕ یِوان چھُ، تیٚلہِ چھُ چھانپ کرنہٕ آمُت نمونہٕ رنگ روکان تہٕ ہلکہٕ روزان۔",
    ml: "രാജസ്ഥാനിലെ, മണ്ണുകൊണ്ടുള്ള നിറംതടയൽ രീതിയിലുള്ള ഒരു കൈകൊണ്ടുള്ള അച്ചുമുദ്രണ കരകൗശലം. കറുത്ത കളിമണ്ണ്, നീറ്റുകക്ക, പശ എന്നിവ ചേർന്ന കുഴമ്പായ ദാബു, കൊത്തിയെടുത്ത തടി അച്ചുകൾ ഉപയോഗിച്ച് തുണിയിൽ പതിപ്പിക്കുന്നു; തുണി നീലത്തിൽ മുക്കുമ്പോൾ, പതിപ്പിച്ച രൂപമാതൃക ചായത്തെ തടഞ്ഞ് ഇളംനിറത്തിൽത്തന്നെ നിൽക്കുന്നു.",
    mr: "राजस्थानची, मातीचा रंगरोधक वापरणारी हाताने ठसा छपाईची हस्तकला. काळी माती, विझवलेला चुना आणि डिंक यांचा लेप — म्हणजेच दाबू — कोरलेल्या लाकडी ठशांनी कापडावर छापला जातो; कापड निळीत रंगवले जाते तेव्हा छापलेली नक्षी रंगाला रोखते आणि फिकट राहते.",
    or: "ରାଜସ୍ଥାନର ଏକ ମାଟି-ରଙ୍ଗରୋଧୀ ହାତ ବ୍ଲକ ଛପା କାରୁଶିଳ୍ପ। କଳା ମାଟି, ପାଣିରେ ଲିଭାଯାଇଥିବା ଚୂନ ଓ ଅଠାର ଏକ ଲେପ, ଯାହାକୁ ଦାବୁ କୁହାଯାଏ, ଖୋଦିତ କାଠ ବ୍ଲକ ଦ୍ୱାରା କପଡ଼ା ଉପରେ ଛପାଯାଏ; କପଡ଼ାକୁ ନୀଳରେ ରଙ୍ଗାଇଲେ ଛପା ନକ୍ସାଟି ରଙ୍ଗକୁ ରୋକେ ଏବଂ ଫିକା ରହେ।",
    pa: "ਰਾਜਸਥਾਨ ਦੀ ਹੱਥ ਨਾਲ ਠੱਪੇ ਦੀ ਛਪਾਈ ਦੀ ਇੱਕ ਦਸਤਕਾਰੀ, ਜਿਸ ਵਿੱਚ ਮਿੱਟੀ ਰੰਗ-ਰੋਧਕ ਦਾ ਕੰਮ ਕਰਦੀ ਹੈ। ਕਾਲੀ ਮਿੱਟੀ, ਬੁਝੇ ਹੋਏ ਚੂਨੇ ਅਤੇ ਗੂੰਦ ਦਾ ਲੇਪ, ਭਾਵ ਦਾਬੂ, ਉੱਕਰੇ ਹੋਏ ਲੱਕੜ ਦੇ ਠੱਪਿਆਂ ਨਾਲ ਕੱਪੜੇ ’ਤੇ ਛਾਪਿਆ ਜਾਂਦਾ ਹੈ; ਜਦੋਂ ਕੱਪੜੇ ਨੂੰ ਨੀਲ ਵਿੱਚ ਰੰਗਿਆ ਜਾਂਦਾ ਹੈ, ਤਾਂ ਛਪਿਆ ਹੋਇਆ ਨਮੂਨਾ ਰੰਗ ਨੂੰ ਰੋਕਦਾ ਹੈ ਅਤੇ ਹਲਕਾ ਰਹਿੰਦਾ ਹੈ।",
    sd: "راجسٿان جي هٿ سان ٺپي جي ڇپائيءَ جي هڪ دستڪاري، جنهن ۾ مٽي رنگ روڪيندڙ جو ڪم ڏئي ٿي. ڪاري مٽيءَ، ٻجھايل چوني ۽ گوند جي هڪ ليپ، يعني دابو، کي اڪريل ڪاٺ جي ٺپن سان ڪپڙي تي ڇاپيو وڃي ٿو؛ جڏهن ڪپڙي کي نير ۾ رڱيو وڃي ٿو، ته ڇاپيل نمونو رنگ کي روڪي ٿو ۽ هلڪو رهي ٿو.",
    ta: "ராஜஸ்தானின் ஒரு மண் தடுப்பு கை அச்சுக்கட்டை அச்சிடுதல் கைவினை. கருப்புக் களிமண், நீற்றுச் சுண்ணாம்பு, பிசின் ஆகியவற்றாலான பசையான தாபு, செதுக்கப்பட்ட மர அச்சுக்கட்டைகளால் துணியில் அச்சிடப்படுகிறது; துணி அவுரிச் சாயத்தில் சாயமிடப்படும்போது, அச்சிடப்பட்ட வடிவம் சாயத்தைத் தடுத்து, வெளிர் நிறத்திலேயே இருக்கிறது.",
    te: "రాజస్థాన్‌కు చెందిన, మట్టిని రంగు నిరోధకంగా ఉపయోగించే ఒక చేతి అచ్చు అద్దకం హస్తకళ. నల్ల మట్టి, తడి సున్నం, బంక కలిపిన ముద్దను, అంటే దాబును, చెక్కిన చెక్క అచ్చులతో వస్త్రంపై అద్దుతారు; వస్త్రాన్ని నీలిమందులో రంగు వేసినప్పుడు, అద్దిన నమూనా రంగును నిరోధించి లేత రంగులోనే ఉండిపోతుంది.",
    ur: "راجستھان کی ہاتھ سے ٹھپے کی چھپائی کی ایک دستکاری، جس میں مٹی رنگ کو روکتی ہے۔ کالی مٹی، بجھے ہوئے چونے اور گوند کا لیپ، یعنی دابو، تراشے ہوئے لکڑی کے ٹھپوں سے کپڑے پر چھاپا جاتا ہے؛ جب کپڑے کو نیل میں رنگا جاتا ہے تو چھپا ہوا نقش رنگ کو روکتا ہے اور ہلکا رہتا ہے۔"
  },
  "Bagru Hand Block Print": {
    gu: "બગરુ હાથ બીબાં છાપ",
    kn: "ಬಗ್ರು ಕೈ ಅಚ್ಚು ಮುದ್ರಣ",
    ks: "بگرو اتھہٕ بلاک چھانپ",
    ml: "ബഗ്രു കൈകൊണ്ടുള്ള അച്ചുമുദ്രണം",
    mr: "बगरू हाताने ठसा छपाई",
    or: "ବାଗରୁ ହାତ ବ୍ଲକ ଛପା",
    pa: "ਬਗਰੂ ਹੱਥ ਨਾਲ ਠੱਪੇ ਦੀ ਛਪਾਈ",
    sd: "بگرو هٿ سان ٺپي جي ڇپائي",
    ta: "பக்ரு கை அச்சுக்கட்டை அச்சு",
    te: "బగ్రూ చేతి అచ్చు అద్దకం",
    ur: "ہاتھ سے ٹھپے کی بگرو چھپائی"
  },
  "Bagru Hand Block Print is a registered geographical indication produced in Bagru, Kaladera, Jahota and Jairampura in Jaipur district, Rajasthan, with Bagru town the main production centre. Its traditional skill is described as an asset of the Chhipas of Bagru, and its designs are stamped with wooden hand blocks, mostly on cotton. The GI application describes its colours as mostly vegetable dyes, while Kathju and Kashyap reported in 2025, citing Gaatha, chemical dyes in abundance and natural dyes only for specific orders. Traditional prints are dominated by red and black on a mostly off-white or cream ground, and Bagru is known for its mastery of dabu, a resist printed with thick black mud paste.": {
    gu: "બગરુ હાથ બીબાં છાપ એક નોંધાયેલ ભૌગોલિક સંકેત છે, જેનું ઉત્પાદન રાજસ્થાનના જયપુર જિલ્લાના બગરુ, કાલાડેરા, જાહોતા અને જયરામપુરામાં થાય છે, અને બગરુ નગર તેનું મુખ્ય ઉત્પાદન કેન્દ્ર છે. તેના પરંપરાગત કૌશલ્યને બગરુના છીપાઓની સંપત્તિ તરીકે વર્ણવવામાં આવ્યું છે, અને તેની ડિઝાઇનો લાકડાનાં હાથ-બીબાં વડે, મોટે ભાગે સુતરાઉ કાપડ પર, છાપવામાં આવે છે. જીઆઈ અરજી તેના રંગોને મોટે ભાગે વનસ્પતિ રંગો તરીકે વર્ણવે છે, જ્યારે કાઠજુ અને કશ્યપે 2025માં, ગાથાનો હવાલો આપીને, નોંધ્યું કે રાસાયણિક રંગો ભરપૂર વપરાય છે અને કુદરતી રંગો ફક્ત ચોક્કસ ઓર્ડર માટે જ. પરંપરાગત છાપમાં મોટે ભાગે ઝાંખા સફેદ કે ક્રીમ રંગની જમીન પર લાલ અને કાળો રંગ પ્રધાન હોય છે, અને બગરુ દાબુમાં તેની નિપુણતા માટે જાણીતું છે, જે જાડા કાળા માટીના લેપથી છાપવામાં આવતો રંગરોધ છે.",
    kn: "ಬಗ್ರು ಕೈ ಅಚ್ಚು ಮುದ್ರಣವು ಒಂದು ನೋಂದಾಯಿತ ಭೌಗೋಳಿಕ ಸೂಚಕ; ಇದನ್ನು ರಾಜಾಸ್ತಾನದ ಜೈಪುರ ಜಿಲ್ಲೆಯ ಬಗ್ರು, ಕಾಲಾಡೇರಾ, ಜಾಹೋತಾ ಮತ್ತು ಜೈರಾಮಪುರಾಗಳಲ್ಲಿ ತಯಾರಿಸಲಾಗುತ್ತದೆ, ಮತ್ತು ಬಗ್ರು ಪಟ್ಟಣವೇ ಇದರ ಮುಖ್ಯ ಉತ್ಪಾದನಾ ಕೇಂದ್ರ. ಇದರ ಸಾಂಪ್ರದಾಯಿಕ ಕೌಶಲವನ್ನು ಬಗ್ರುವಿನ ಛೀಪಾಗಳ ಆಸ್ತಿ ಎಂದು ವರ್ಣಿಸಲಾಗಿದೆ, ಮತ್ತು ಇದರ ವಿನ್ಯಾಸಗಳನ್ನು ಮರದ ಕೈ ಅಚ್ಚುಗಳಿಂದ, ಹೆಚ್ಚಾಗಿ ಹತ್ತಿ ಬಟ್ಟೆಯ ಮೇಲೆ ಒತ್ತಲಾಗುತ್ತದೆ. ಜಿಐ ಅರ್ಜಿಯು ಇದರ ಬಣ್ಣಗಳನ್ನು ಹೆಚ್ಚಾಗಿ ಸಸ್ಯಜನ್ಯ ಬಣ್ಣಗಳೆಂದು ವರ್ಣಿಸುತ್ತದೆ; ಆದರೆ ಕಾಠ್ಜು ಮತ್ತು ಕಶ್ಯಪ್ ಅವರು 2025ರಲ್ಲಿ, ಗಾಥಾವನ್ನು ಉಲ್ಲೇಖಿಸಿ, ರಾಸಾಯನಿಕ ಬಣ್ಣಗಳು ಹೇರಳವಾಗಿ ಬಳಕೆಯಾಗುತ್ತವೆ ಮತ್ತು ನೈಸರ್ಗಿಕ ಬಣ್ಣಗಳನ್ನು ನಿರ್ದಿಷ್ಟ ಆರ್ಡರ್‌ಗಳಿಗೆ ಮಾತ್ರ ಬಳಸಲಾಗುತ್ತದೆ ಎಂದು ವರದಿ ಮಾಡಿದರು. ಸಾಂಪ್ರದಾಯಿಕ ಮುದ್ರಣಗಳಲ್ಲಿ, ಹೆಚ್ಚಾಗಿ ಮಾಸಲು ಬಿಳಿ ಅಥವಾ ಕೆನೆ ಬಣ್ಣದ ಹಿನ್ನೆಲೆಯ ಮೇಲೆ ಕೆಂಪು ಮತ್ತು ಕಪ್ಪು ಬಣ್ಣಗಳು ಪ್ರಧಾನವಾಗಿರುತ್ತವೆ, ಮತ್ತು ದಪ್ಪ ಕಪ್ಪು ಮಣ್ಣಿನ ಲೇಪದಿಂದ ಮುದ್ರಿಸುವ ಬಣ್ಣ ನಿರೋಧಕವಾದ ದಾಬುವಿನಲ್ಲಿನ ಪರಿಣತಿಗೆ ಬಗ್ರು ಹೆಸರುವಾಸಿಯಾಗಿದೆ.",
    ks: "بگرو اتھہٕ بلاک چھانپ چھےٚ اکھ رجسٹر کرنہٕ آمُت جغرافیٲیی نشانہٕ، یۄس راجستھانٕکِس جے پوٗر ضِلس منٛز بگرو، کالاڈیرا، جاہوتا تہٕ جے رام پورہ منٛز تیار کرنہٕ یِوان چھےٚ، تہٕ بگرو قصبہٕ چھُ امیُک اہم پیداوٲری مرکز۔ امِچ روایتی مہارت چھےٚ بگرو ہٕنٛدین چھیپاہن ہُنٛد سرمایہٕ بیان کرنہٕ آمٕژ، تہٕ امِکؠ ڈیزائن چھِ لکڑی ہٕنٛدین اتھہٕ بلاکن سٟتؠ، زیٛادٕ تر سوٗتی کَپرس پؠٹھ، چھانپ کرنہٕ یِوان۔ جی آئی درخواستہِ مطٲبق چھِ امِکؠ رنگ زیٛادٕ تر نباتاتی رنگ، مگر 2025 منٛز آو کاٹھجو تہٕ کشیپ ہٕنٛدِ ذریعہٕ، گاتھا ہُنٛد حوالہٕ دِتھ، رپورٹ کرنہٕ زِ کیمیٲوی رنگ چھِ کثرتس سان استعمال گژھان تہٕ قدرتی رنگ صِرف خاص آرڈرن خٲطرٕ۔ روایتی چھانپن منٛز چھِ زیٛادٕ تر آف وائٹ یا کریم رنگٕچہِ زمینہِ پؠٹھ وۄزُل تہٕ کرٛہُن رنگ غالب آسان، تہٕ بگرو چھُ دابوٗ منٛز پنٕنہِ مہارتہِ خٲطرٕ مشہور، یُس کرٛیٚہنہِ مٹی ہٕنٛدِس مۄٹِس لیپس سٟتؠ چھانپ کرنہٕ یِوان اکھ رنگ روک چھُ۔",
    ml: "രാജസ്ഥാനിലെ ജയ്പൂർ ജില്ലയിലുള്ള ബഗ്രു, കാലാഡേര, ജാഹോട്ട, ജയ്റാംപുര എന്നിവിടങ്ങളിൽ നിർമിക്കുന്ന, രജിസ്റ്റർ ചെയ്ത ഒരു ഭൗമസൂചികയാണ് ബഗ്രു കൈകൊണ്ടുള്ള അച്ചുമുദ്രണം; ബഗ്രു പട്ടണമാണ് പ്രധാന നിർമാണ കേന്ദ്രം. ഇതിന്റെ പരമ്പരാഗത വൈദഗ്ധ്യം ബഗ്രുവിലെ ഛീപ്പ സമുദായക്കാരുടെ സമ്പത്തായി വിവരിക്കപ്പെടുന്നു, ഇതിന്റെ ഡിസൈനുകൾ തടികൊണ്ടുള്ള കൈയച്ചുകൾ ഉപയോഗിച്ച്, കൂടുതലും പരുത്തിത്തുണിയിൽ, പതിപ്പിക്കുന്നു. ഇതിലെ നിറങ്ങൾ കൂടുതലും സസ്യജന്യ ചായങ്ങളാണെന്ന് ജിഐ അപേക്ഷ വിവരിക്കുന്നു; എന്നാൽ ഗാഥയെ ഉദ്ധരിച്ച് കാഠ്ജുവും കശ്യപും 2025-ൽ റിപ്പോർട്ട് ചെയ്തത്, രാസചായങ്ങൾ ധാരാളമായും പ്രകൃതിദത്ത ചായങ്ങൾ പ്രത്യേക ഓർഡറുകൾക്കു മാത്രവുമാണ് ഉപയോഗിക്കുന്നതെന്നാണ്. പരമ്പരാഗത മുദ്രണങ്ങളിൽ, കൂടുതലും മങ്ങിയ വെള്ളയോ ക്രീം നിറമോ ഉള്ള പശ്ചാത്തലത്തിൽ ചുവപ്പും കറുപ്പുമാണ് മുന്നിട്ടുനിൽക്കുന്നത്; കട്ടിയുള്ള കറുത്ത ചെളിക്കുഴമ്പുകൊണ്ടു പതിപ്പിക്കുന്ന നിറംതടയൽ രീതിയായ ദാബുവിലെ പ്രാവീണ്യത്തിന് ബഗ്രു പ്രസിദ്ധമാണ്.",
    mr: "बगरू हाताने ठसा छपाईची भौगोलिक मानांकन म्हणून नोंदणी झाली आहे; तिचे उत्पादन राजस्थानच्या जयपूर जिल्ह्यातील बगरू, कालाडेरा, जाहोता आणि जयरामपुरा येथे होते, आणि बगरू शहर हे मुख्य उत्पादन केंद्र आहे. तिचे पारंपरिक कौशल्य बगरूच्या छिपांची संपदा असल्याचे वर्णन केले जाते, आणि तिची डिझाइन लाकडी ठशांनी हाताने, बहुतांशी सुती कापडावर, उमटवली जातात. जीआय अर्जात तिचे रंग बहुतांशी वनस्पतिजन्य रंग असल्याचे म्हटले आहे, तर काठजू आणि कश्यप यांनी 2025 मध्ये, गाथाचा हवाला देत, रासायनिक रंगांचा मुबलक वापर आणि नैसर्गिक रंग केवळ विशिष्ट ऑर्डरसाठी, असे नोंदवले. पारंपरिक छापांमध्ये बहुतांशी पांढरट किंवा क्रीम रंगाच्या पार्श्वभूमीवर लाल आणि काळा रंग प्रमुख असतात, आणि बगरू दाबूवरील प्रभुत्वासाठी ओळखले जाते; दाबू हा जाड काळ्या मातीच्या लेपाने छापला जाणारा रंगरोधक आहे.",
    or: "ବାଗରୁ ହାତ ବ୍ଲକ ଛପା ଏକ ପଞ୍ଜୀକୃତ ଭୌଗୋଳିକ ସୂଚକ, ଯାହା ରାଜସ୍ଥାନର ଜୟପୁର ଜିଲ୍ଲାର ବାଗରୁ, କାଲାଡେରା, ଜାହୋଟା ଏବଂ ଜୟରାମପୁରାରେ ଉତ୍ପାଦିତ ହୁଏ, ଏବଂ ବାଗରୁ ସହର ଏହାର ମୁଖ୍ୟ ଉତ୍ପାଦନ କେନ୍ଦ୍ର। ଏହାର ପାରମ୍ପରିକ ଦକ୍ଷତାକୁ ବାଗରୁର ଛିପାମାନଙ୍କ ସମ୍ପତ୍ତି ବୋଲି ବର୍ଣ୍ଣନା କରାଯାଇଛି, ଏବଂ ଏହାର ଡିଜାଇନ୍ କାଠର ହାତ ବ୍ଲକ ଦ୍ୱାରା, ଅଧିକାଂଶତଃ ସୂତା କପଡ଼ା ଉପରେ ଛପାଯାଏ। ଜିଆଇ ଆବେଦନ ଏହାର ରଙ୍ଗକୁ ଅଧିକାଂଶତଃ ଉଦ୍ଭିଜ୍ଜ ରଙ୍ଗ ବୋଲି କହେ, ଅଥଚ କାଠଜୁ ଏବଂ କଶ୍ୟପ 2025ରେ ଗାଥାକୁ ଉଦ୍ଧୃତ କରି ଜଣାଇଥିଲେ ଯେ ରାସାୟନିକ ରଙ୍ଗ ପ୍ରଚୁର ପରିମାଣରେ ବ୍ୟବହୃତ ହୁଏ ଏବଂ ପ୍ରାକୃତିକ ରଙ୍ଗ କେବଳ ନିର୍ଦ୍ଦିଷ୍ଟ ଅର୍ଡର ପାଇଁ। ପାରମ୍ପରିକ ଛପାରେ ଅଧିକାଂଶତଃ ଧଳାଟିଆ ବା କ୍ରିମ୍ ରଙ୍ଗର ପୃଷ୍ଠଭୂମି ଉପରେ ନାଲି ଓ କଳା ପ୍ରାଧାନ୍ୟ ପାଏ, ଏବଂ ବାଗରୁ ଦାବୁରେ ନିଜର ପାରଦର୍ଶିତା ପାଇଁ ପରିଚିତ, ଯାହା ଘନ କଳା ମାଟି ଲେପରେ ଛପାଯାଉଥିବା ଏକ ରଙ୍ଗରୋଧୀ।",
    pa: "ਬਗਰੂ ਹੱਥ ਨਾਲ ਠੱਪੇ ਦੀ ਛਪਾਈ ਇੱਕ ਰਜਿਸਟਰਡ ਭੂਗੋਲਿਕ ਸੰਕੇਤ ਹੈ, ਜਿਸ ਦਾ ਉਤਪਾਦਨ ਰਾਜਸਥਾਨ ਦੇ ਜੈਪੁਰ ਜ਼ਿਲ੍ਹੇ ਦੇ ਬਗਰੂ, ਕਾਲਾਡੇਰਾ, ਜਾਹੋਤਾ ਅਤੇ ਜੈਰਾਮਪੁਰਾ ਵਿੱਚ ਹੁੰਦਾ ਹੈ, ਅਤੇ ਬਗਰੂ ਕਸਬਾ ਇਸ ਦਾ ਮੁੱਖ ਉਤਪਾਦਨ ਕੇਂਦਰ ਹੈ। ਇਸ ਦੇ ਰਵਾਇਤੀ ਹੁਨਰ ਨੂੰ ਬਗਰੂ ਦੇ ਛੀਪਿਆਂ ਦੀ ਸੰਪਤੀ ਦੱਸਿਆ ਗਿਆ ਹੈ, ਅਤੇ ਇਸ ਦੇ ਡਿਜ਼ਾਈਨ ਲੱਕੜ ਦੇ ਠੱਪਿਆਂ ਨਾਲ ਹੱਥੀਂ, ਜ਼ਿਆਦਾਤਰ ਸੂਤੀ ਕੱਪੜੇ ’ਤੇ, ਛਾਪੇ ਜਾਂਦੇ ਹਨ। ਜੀਆਈ ਅਰਜ਼ੀ ਇਸ ਦੇ ਰੰਗਾਂ ਨੂੰ ਜ਼ਿਆਦਾਤਰ ਬਨਸਪਤੀ ਰੰਗ ਦੱਸਦੀ ਹੈ, ਜਦਕਿ ਕਾਠਜੂ ਅਤੇ ਕਸ਼ਯਪ ਨੇ 2025 ਵਿੱਚ, ਗਾਥਾ ਦਾ ਹਵਾਲਾ ਦਿੰਦਿਆਂ, ਰਸਾਇਣਕ ਰੰਗਾਂ ਦੀ ਭਰਪੂਰ ਵਰਤੋਂ ਅਤੇ ਕੁਦਰਤੀ ਰੰਗਾਂ ਦੀ ਵਰਤੋਂ ਸਿਰਫ਼ ਖ਼ਾਸ ਆਰਡਰਾਂ ਲਈ ਦੱਸੀ। ਰਵਾਇਤੀ ਛਪਾਈਆਂ ਵਿੱਚ ਜ਼ਿਆਦਾਤਰ ਆਫ਼-ਵਾਈਟ ਜਾਂ ਕਰੀਮ ਰੰਗ ਦੀ ਪਿੱਠਭੂਮੀ ’ਤੇ ਲਾਲ ਅਤੇ ਕਾਲਾ ਰੰਗ ਪ੍ਰਧਾਨ ਰਹਿੰਦਾ ਹੈ, ਅਤੇ ਬਗਰੂ ਦਾਬੂ ਵਿੱਚ ਆਪਣੀ ਮੁਹਾਰਤ ਲਈ ਜਾਣਿਆ ਜਾਂਦਾ ਹੈ, ਜੋ ਗਾੜ੍ਹੇ ਕਾਲੇ ਮਿੱਟੀ ਦੇ ਲੇਪ ਨਾਲ ਛਾਪਿਆ ਜਾਣ ਵਾਲਾ ਰੰਗ-ਰੋਧਕ ਹੈ।",
    sd: "بگرو هٿ سان ٺپي جي ڇپائي هڪ رجسٽرڊ جاگرافيائي نشاني آهي، جيڪا راجسٿان جي جئپور ضلعي جي بگرو، ڪالاڊيرا، جاهوتا ۽ جئرامپورا ۾ تيار ٿئي ٿي، ۽ بگرو شهر ان جو مکيه پيداواري مرڪز آهي. ان جي روايتي مهارت کي بگرو جي ڇيپن جو اثاثو ٻڌايو ويو آهي، ۽ ان جا ڊيزائن ڪاٺ جي هٿ ٺپن سان، گھڻو ڪري سوٽي ڪپڙي تي، ڇاپيا وڃن ٿا. جي آءِ درخواست ان جي رنگن کي گھڻو ڪري ٻوٽن مان ٺهيل رنگ ٻڌائي ٿي، جڏهن ته ڪاٺجو ۽ ڪشيپ 2025 ۾ گاٿا جي حوالي سان ٻڌايو ته ڪيميائي رنگ گھڻي مقدار ۾ ۽ قدرتي رنگ رڳو خاص آرڊرن لاءِ استعمال ٿين ٿا. روايتي ڇاپن ۾ گھڻو ڪري اڇي مائل يا ڪريم رنگ جي پس منظر تي ڳاڙهو ۽ ڪارو رنگ غالب هوندو آهي، ۽ بگرو دابو ۾ پنهنجي مهارت لاءِ مشهور آهي، جيڪو گھاٽي ڪاري مٽيءَ جي ليپ سان ڇاپيو ويندڙ رنگ روڪيندڙ آهي.",
    ta: "பக்ரு கை அச்சுக்கட்டை அச்சு, ராஜஸ்தானின் ஜெய்ப்பூர் மாவட்டத்தில் உள்ள பக்ரு, காலாதேரா, ஜாஹோதா, ஜெய்ராம்புரா ஆகிய இடங்களில் உற்பத்தி செய்யப்படும் ஒரு பதிவு செய்யப்பட்ட புவிசார் குறியீடு; பக்ரு நகரமே இதன் முதன்மை உற்பத்தி மையம். இதன் பாரம்பரியத் திறன் பக்ருவின் சீப்பாக்களுடைய ஒரு சொத்தாக விவரிக்கப்படுகிறது; இதன் வடிவமைப்புகள் மரக் கை அச்சுக்கட்டைகளால், பெரும்பாலும் பருத்தித் துணியில், அச்சிடப்படுகின்றன. ஜிஐ விண்ணப்பம் இதன் வண்ணங்களைப் பெரும்பாலும் தாவரச் சாயங்கள் என்று விவரிக்கிறது; ஆனால், காத்ஜூவும் கஷ்யப்பும் 2025-இல், காதாவை மேற்கோள் காட்டி, வேதிச் சாயங்கள் ஏராளமாகவும், இயற்கைச் சாயங்கள் குறிப்பிட்ட ஆர்டர்களுக்கு மட்டுமேயும் பயன்படுத்தப்படுவதாகத் தெரிவித்தனர். பாரம்பரிய அச்சுகளில், பெரும்பாலும் வெளிர் வெண்மை அல்லது கிரீம் நிறப் பின்னணியில் சிவப்பும் கருப்பும் மேலோங்கி நிற்கின்றன; அடர்த்தியான கருப்பு மண் பசையால் அச்சிடப்படும் தடுப்புப் பொருளான தாபுவில் கொண்டுள்ள தேர்ச்சிக்காகப் பக்ரு அறியப்படுகிறது.",
    te: "బగ్రూ చేతి అచ్చు అద్దకం ఒక నమోదైన భౌగోళిక గుర్తింపు; దీనిని రాజస్థాన్‌లోని జైపూర్ జిల్లాలో ఉన్న బగ్రూ, కాలాడేరా, జాహోతా, జైరాంపురాలలో తయారు చేస్తారు; బగ్రూ పట్టణం దీని ప్రధాన ఉత్పత్తి కేంద్రం. దీని సాంప్రదాయ నైపుణ్యాన్ని బగ్రూ ఛీపాల సంపదగా వర్ణించారు; దీని డిజైన్లను చెక్క అచ్చులతో చేతితో, ఎక్కువగా నూలు వస్త్రంపై, అద్దుతారు. జీఐ దరఖాస్తు దీని రంగులను ఎక్కువగా వృక్ష సంబంధ రంగులుగా వర్ణిస్తుంది; కాగా కాఠ్జూ, కశ్యప్ 2025లో గాథాను ఉటంకిస్తూ, రసాయన రంగులను విరివిగా వాడుతున్నారని, సహజ రంగులను ప్రత్యేక ఆర్డర్లకు మాత్రమే వాడుతున్నారని నివేదించారు. సాంప్రదాయ అద్దకాలలో, ఎక్కువగా మసక తెలుపు లేదా క్రీమ్ రంగు నేపథ్యంపై, ఎరుపు, నలుపు ప్రధానంగా ఉంటాయి; చిక్కటి నల్ల మట్టి ముద్దతో అద్దే రంగు నిరోధకమైన దాబులో నైపుణ్యానికి బగ్రూ ప్రసిద్ధి.",
    ur: "ہاتھ سے ٹھپے کی بگرو چھپائی ایک رجسٹر شدہ جغرافیائی نشان ہے، جو راجستھان کے ضلع جے پور میں بگرو، کالاڈیرا، جاہوتا اور جے رام پورہ میں تیار ہوتی ہے، اور بگرو قصبہ اس کی پیداوار کا بنیادی مرکز ہے۔ اس کے روایتی ہنر کو بگرو کے چھیپوں کا اثاثہ بتایا گیا ہے، اور اس کے ڈیزائن لکڑی کے ہاتھ کے ٹھپوں سے، زیادہ تر سوتی کپڑے پر، چھاپے جاتے ہیں۔ جی آئی کی درخواست اس کے رنگوں کو زیادہ تر نباتاتی رنگ بتاتی ہے، جبکہ کاٹھجو اور کشیپ نے 2025 میں، گاتھا کا حوالہ دیتے ہوئے، بتایا کہ کیمیائی رنگ کثرت سے استعمال ہوتے ہیں اور قدرتی رنگ صرف مخصوص آرڈروں کے لیے۔ روایتی چھاپوں میں زیادہ تر مٹیالی سفید یا کریم رنگ کی زمین پر سرخ اور سیاہ رنگ غالب رہتے ہیں، اور بگرو دابو میں اپنی مہارت کے لیے مشہور ہے، جو گاڑھے سیاہ مٹی کے لیپ سے چھاپا جانے والا رنگ روکنے والا مادہ ہے۔"
  },
  "Sanganeri Hand Block Printing": {
    gu: "સાંગાનેરી હાથ બીબાં છાપકામ",
    kn: "ಸಾಂಗಾನೇರಿ ಕೈ ಅಚ್ಚು ಮುದ್ರಣ",
    ks: "سانگانیری اتھہٕ بلاک چھانپ",
    ml: "സാംഗാനേരി കൈകൊണ്ടുള്ള അച്ചുമുദ്രണം",
    mr: "सांगानेरी हाताने ठसा छपाई",
    or: "ସାଙ୍ଗାନେରୀ ହାତ ବ୍ଲକ ଛପା",
    pa: "ਸਾਂਗਾਨੇਰੀ ਹੱਥ ਨਾਲ ਠੱਪੇ ਦੀ ਛਪਾਈ",
    sd: "سانگانيري هٿ سان ٺپي جي ڇپائي",
    ta: "சங்கனேரி கை அச்சுக்கட்டை அச்சிடுதல்",
    te: "సాంగానేరీ చేతి అచ్చు అద్దకం",
    ur: "ہاتھ سے ٹھپے کی سانگانیری چھپائی"
  },
  "Sanganeri hand block printing stamps designs on cloth with wooden hand blocks, mainly in Sanganer town and nearby villages of Jaipur district, on a white base, as the GI application specifies, with delicate floral motifs. The GI application states that its art and skill are limited to the Chhipa community, while Kharadi turners make the blocks from dried shisham, gurjan, mango and teak wood. George Watt called Sanganer the very metropolis of India's calico-printing craft in art conceptions and technique, and Ritu Kumar named fast colours and well-proportioned lyrical motifs as its printers' main contributions. The GI application calls tapai, the sun bleaching that whitens a ground over-dyed by alizarin, the most typical part of Sanganeri production.": {
    gu: "સાંગાનેરી હાથ બીબાં છાપકામમાં, મુખ્યત્વે જયપુર જિલ્લાના સાંગાનેર નગર અને નજીકનાં ગામોમાં, લાકડાનાં હાથ-બીબાં વડે કાપડ પર ડિઝાઇનો છાપવામાં આવે છે, જીઆઈ અરજીમાં નિર્દિષ્ટ કર્યા મુજબ સફેદ આધાર પર, નાજુક ફૂલવાળાં મોટિફ સાથે. જીઆઈ અરજી જણાવે છે કે તેની કલા અને કૌશલ્ય છીપા સમુદાય સુધી મર્યાદિત છે, જ્યારે ખરાદીકામ કરતા ખરાદીઓ સૂકા સીસમ, ગર્જન, આંબા અને સાગના લાકડામાંથી બીબાં બનાવે છે. જ્યોર્જ વોટે કલા-સંકલ્પનાઓ અને તકનીકની દૃષ્ટિએ સાંગાનેરને ભારતની કેલિકો-છાપકામ હસ્તકલાનું ખરું મહાનગર કહ્યું હતું, અને રિતુ કુમારે પાકા રંગો અને સુપ્રમાણ, લયબદ્ધ મોટિફને ત્યાંના છાપકામ કરનારાઓનું મુખ્ય પ્રદાન ગણાવ્યું. જીઆઈ અરજી તપાઈને, એટલે કે એલિઝરિનની રંગાઈથી વધુ પડતો રંગ ચડેલી જમીનને સફેદ કરતા તડકામાંના વિરંજનને, સાંગાનેરી ઉત્પાદનનો સૌથી વિશિષ્ટ ભાગ ગણાવે છે.",
    kn: "ಸಾಂಗಾನೇರಿ ಕೈ ಅಚ್ಚು ಮುದ್ರಣದಲ್ಲಿ, ಮುಖ್ಯವಾಗಿ ಜೈಪುರ ಜಿಲ್ಲೆಯ ಸಾಂಗಾನೇರ್ ಪಟ್ಟಣ ಮತ್ತು ಹತ್ತಿರದ ಹಳ್ಳಿಗಳಲ್ಲಿ, ಮರದ ಕೈ ಅಚ್ಚುಗಳಿಂದ ಬಟ್ಟೆಯ ಮೇಲೆ ವಿನ್ಯಾಸಗಳನ್ನು ಒತ್ತಲಾಗುತ್ತದೆ — ಜಿಐ ಅರ್ಜಿ ನಿರ್ದಿಷ್ಟಪಡಿಸುವಂತೆ ಬಿಳಿ ಹಿನ್ನೆಲೆಯ ಮೇಲೆ, ಸೂಕ್ಷ್ಮವಾದ ಹೂವಿನ ಚಿತ್ತಾರಗಳೊಂದಿಗೆ. ಇದರ ಕಲೆ ಮತ್ತು ಕೌಶಲ ಛೀಪಾ ಸಮುದಾಯಕ್ಕೆ ಸೀಮಿತವಾಗಿದೆ ಎಂದು ಜಿಐ ಅರ್ಜಿ ಹೇಳುತ್ತದೆ; ಖರಾದಿ ಮರ ಕಡೆಯುವವರು ಒಣಗಿದ ಸೀಸಂ, ಗುರ್ಜನ್, ಮಾವು ಮತ್ತು ಸಾಗುವಾನಿ ಮರದಿಂದ ಅಚ್ಚುಗಳನ್ನು ತಯಾರಿಸುತ್ತಾರೆ. ಕಲಾ ಪರಿಕಲ್ಪನೆಗಳು ಮತ್ತು ತಂತ್ರದ ದೃಷ್ಟಿಯಿಂದ ಸಾಂಗಾನೇರ್ ಭಾರತದ ಕ್ಯಾಲಿಕೊ ಮುದ್ರಣ ಕರಕುಶಲ ಕಲೆಯ ನಿಜವಾದ ಮಹಾನಗರ ಎಂದು ಜಾರ್ಜ್ ವಾಟ್ ಕರೆದರು, ಮತ್ತು ಮಾಸದ ಬಣ್ಣಗಳು ಹಾಗೂ ಸುಪ್ರಮಾಣದ, ಲಯಬದ್ಧ ಚಿತ್ತಾರಗಳನ್ನು ಇಲ್ಲಿನ ಮುದ್ರಣಕಾರರ ಮುಖ್ಯ ಕೊಡುಗೆಗಳೆಂದು ರಿತು ಕುಮಾರ್ ಹೆಸರಿಸಿದರು. ಅಲಿಜರಿನ್‌ನಿಂದ ಅತಿಯಾಗಿ ಬಣ್ಣ ಹತ್ತಿದ ಹಿನ್ನೆಲೆಯನ್ನು ಬಿಳುಪಾಗಿಸುವ ಬಿಸಿಲಿನ ವಿರಂಜನವಾದ ತಪಾಯಿಯನ್ನು, ಸಾಂಗಾನೇರಿ ಉತ್ಪಾದನೆಯ ಅತ್ಯಂತ ವಿಶಿಷ್ಟ ಭಾಗವೆಂದು ಜಿಐ ಅರ್ಜಿ ಕರೆಯುತ್ತದೆ.",
    ks: "سانگانیری اتھہٕ بلاک چھانپ منٛز چھِ، خاص کر جے پوٗر ضِلہٕ کِس سانگانیر قصبس تہٕ نزدیکی گامن منٛز، لکڑی ہٕنٛدین اتھہٕ بلاکن سٟتؠ کَپرس پؠٹھ ڈیزائن چھانپ کرنہٕ یِوان — جی آئی درخواستہِ ہٕنٛزِ ہدایتہِ مطٲبق سفید بنیادس پؠٹھ، نازُک پوشہٕ دار نمونن سٟتؠ۔ جی آئی درخواستہِ منٛز چھُ ونہٕ آمُت زِ امیُک فن تہٕ مہارت چھِ چھیپا برادری تام محدود، مگر کھرادی خراد کار چھِ ہۄکھمٕژ شیشم، گرجن، اَمٛب تہٕ ساگوان لکڑی منٛزٕ بلاک بناوان۔ جارج واٹن وون سانگانیرس فنی تصورن تہٕ تکنیکہِ منٛز ہندوستانٕچہِ کیلیکو چھانپ دستکٲری ہُنٛد اصل مرکزی شہر، تہٕ رِتو کمار ہٕنٛزِ رٲیہِ مطٲبق چھِ پَکہٕ رنگ تہٕ متناسب، لَے دار نمونہٕ یتہِ کین چھانپ کارن ہُنٛد اہم تعاون۔ جی آئی درخواستہِ مطٲبق چھُ تپائی، یعنی تاپھس منٛز سفید کرنُک سُہ عمل یُس ایلیزرینہٕ سٟتؠ رنگنہٕ آمٕژ زمین سفید کران چھُ، سانگانیری پیداوار ہُنٛد سارِوٕے کھوتہٕ مخصوص حصہٕ۔",
    ml: "സാംഗാനേരി കൈകൊണ്ടുള്ള അച്ചുമുദ്രണത്തിൽ, പ്രധാനമായും ജയ്പൂർ ജില്ലയിലെ സാംഗാനേർ പട്ടണത്തിലും സമീപ ഗ്രാമങ്ങളിലും, തടികൊണ്ടുള്ള കൈയച്ചുകൾ ഉപയോഗിച്ച് തുണിയിൽ ഡിസൈനുകൾ പതിപ്പിക്കുന്നു; ജിഐ അപേക്ഷ നിഷ്കർഷിക്കുന്നതുപോലെ വെള്ള പശ്ചാത്തലത്തിൽ, മൃദുലമായ പുഷ്പ മോട്ടിഫുകളോടെ. ഇതിന്റെ കലയും വൈദഗ്ധ്യവും ഛീപ്പ സമുദായത്തിൽ ഒതുങ്ങുന്നുവെന്ന് ജിഐ അപേക്ഷ പ്രസ്താവിക്കുന്നു; ഖരാദി കടച്ചിൽപ്പണിക്കാരാണ് ഉണങ്ങിയ ശീഷം, ഗർജൻ, മാവ്, തേക്ക് എന്നിവയുടെ തടിയിൽനിന്ന് അച്ചുകൾ നിർമിക്കുന്നത്. കലാസങ്കൽപ്പങ്ങളിലും സങ്കേതത്തിലും ഇന്ത്യയുടെ കാലിക്കോ മുദ്രണ കരകൗശലത്തിന്റെ യഥാർഥ മഹാനഗരം എന്നാണ് ജോർജ് വാട്ട് സാംഗാനേറിനെ വിളിച്ചത്; ഉറച്ച നിറങ്ങളും നല്ല അനുപാതമുള്ള ലാവണ്യമാർന്ന മോട്ടിഫുകളുമാണ് ഇവിടത്തെ മുദ്രണക്കാരുടെ പ്രധാന സംഭാവനകളെന്ന് റിതു കുമാർ ചൂണ്ടിക്കാട്ടി. അലിസറിൻ ഉപയോഗിച്ചുള്ള ചായംമുക്കലിൽ നിറം കയറിയ പശ്ചാത്തലത്തെ വെയിലിൽ വെളുപ്പിക്കുന്ന തപായി ആണ് സാംഗാനേരി നിർമാണത്തിലെ ഏറ്റവും സവിശേഷമായ ഭാഗമെന്ന് ജിഐ അപേക്ഷ പറയുന്നു.",
    mr: "सांगानेरी हाताने ठसा छपाईत, मुख्यतः जयपूर जिल्ह्यातील सांगानेर शहर आणि जवळपासच्या गावांमध्ये, लाकडी ठशांनी हाताने कापडावर डिझाइन उमटवली जातात — जीआय अर्जात नमूद केल्याप्रमाणे पांढऱ्या पार्श्वभूमीवर, नाजूक फुलांच्या आकृतिबंधांसह. जीआय अर्जात म्हटले आहे की तिची कला आणि कौशल्य छिपा समुदायापुरते मर्यादित आहे, तर खरादी कातारी वाळवलेल्या शिसव, गर्जन, आंबा आणि सागाच्या लाकडापासून ठसे बनवतात. जॉर्ज वॉट यांनी कलासंकल्पना आणि तंत्र या दृष्टींनी सांगानेरला भारताच्या कॅलिको-छपाई हस्तकलेचे खरेखुरे महानगर म्हटले, आणि रितू कुमार यांनी पक्के रंग आणि सुडौल, लयबद्ध आकृतिबंध हे तेथील छपाई करणाऱ्यांचे मुख्य योगदान असल्याचे सांगितले. जीआय अर्जात तपाई — अलिझरिनच्या रंगाईत जास्त रंग चढलेली पार्श्वभूमी पांढरी करणारे उन्हातील विरंजन — हा सांगानेरी उत्पादनाचा सर्वांत वैशिष्ट्यपूर्ण भाग असल्याचे म्हटले आहे.",
    or: "ସାଙ୍ଗାନେରୀ ହାତ ବ୍ଲକ ଛପାରେ ମୁଖ୍ୟତଃ ଜୟପୁର ଜିଲ୍ଲାର ସାଙ୍ଗାନେର ସହର ଏବଂ ଆଖପାଖ ଗାଁଗୁଡ଼ିକରେ କାଠର ହାତ ବ୍ଲକ ଦ୍ୱାରା କପଡ଼ା ଉପରେ ଡିଜାଇନ୍ ଛପାଯାଏ, ଜିଆଇ ଆବେଦନ ଅନୁସାରେ ଧଳା ଆଧାର ଉପରେ, ସୂକ୍ଷ୍ମ ଫୁଲ ମୋଟିଫ ସହିତ। ଜିଆଇ ଆବେଦନରେ କୁହାଯାଇଛି ଯେ ଏହାର କଳା ଓ ଦକ୍ଷତା ଛିପା ସମୁଦାୟ ମଧ୍ୟରେ ସୀମିତ, ଅଥଚ ଖରାଦୀ କୁନ୍ଦାକାରମାନେ ଶୁଖିଲା ଶିଶୁ, ଗର୍ଜନ, ଆମ୍ବ ଓ ଶାଗୁଆନ କାଠରୁ ବ୍ଲକ ତିଆରି କରନ୍ତି। ଜର୍ଜ ୱାଟ କଳା-ପରିକଳ୍ପନା ଓ କୌଶଳ ଦୃଷ୍ଟିରୁ ସାଙ୍ଗାନେରକୁ ଭାରତର କ୍ୟାଲିକୋ-ଛପା କାରୁଶିଳ୍ପର ପ୍ରକୃତ ମହାନଗରୀ ବୋଲି କହିଥିଲେ, ଏବଂ ଋତୁ କୁମାର ପକ୍କା ରଙ୍ଗ ଏବଂ ସୁଷମ, ଛନ୍ଦମୟ ମୋଟିଫକୁ ଏଠାକାର ଛପାକାରଙ୍କ ମୁଖ୍ୟ ଅବଦାନ ବୋଲି ଦର୍ଶାଇଥିଲେ। ଜିଆଇ ଆବେଦନ ତପାଇକୁ, ଅର୍ଥାତ୍ ଏଲିଜାରିନ୍ ରଙ୍ଗରେ ଅଧିକ ରଙ୍ଗିତ ପୃଷ୍ଠଭୂମିକୁ ଧଳା କରୁଥିବା ଖରାରେ ବିରଞ୍ଜନ ପ୍ରକ୍ରିୟାକୁ, ସାଙ୍ଗାନେରୀ ଉତ୍ପାଦନର ସବୁଠାରୁ ବିଶିଷ୍ଟ ଅଂଶ ବୋଲି କହେ।",
    pa: "ਸਾਂਗਾਨੇਰੀ ਹੱਥ ਨਾਲ ਠੱਪੇ ਦੀ ਛਪਾਈ ਵਿੱਚ, ਮੁੱਖ ਤੌਰ ’ਤੇ ਜੈਪੁਰ ਜ਼ਿਲ੍ਹੇ ਦੇ ਸਾਂਗਾਨੇਰ ਕਸਬੇ ਅਤੇ ਨੇੜਲੇ ਪਿੰਡਾਂ ਵਿੱਚ, ਲੱਕੜ ਦੇ ਠੱਪਿਆਂ ਨਾਲ ਹੱਥੀਂ ਕੱਪੜੇ ’ਤੇ ਡਿਜ਼ਾਈਨ ਛਾਪੇ ਜਾਂਦੇ ਹਨ — ਜੀਆਈ ਅਰਜ਼ੀ ਦੇ ਨਿਰਧਾਰਨ ਅਨੁਸਾਰ ਚਿੱਟੇ ਆਧਾਰ ’ਤੇ, ਨਾਜ਼ੁਕ ਫੁੱਲਦਾਰ ਮੋਟਿਫ਼ਾਂ ਨਾਲ। ਜੀਆਈ ਅਰਜ਼ੀ ਵਿੱਚ ਕਿਹਾ ਗਿਆ ਹੈ ਕਿ ਇਸ ਦੀ ਕਲਾ ਅਤੇ ਹੁਨਰ ਛੀਪਾ ਭਾਈਚਾਰੇ ਤੱਕ ਸੀਮਤ ਹਨ, ਜਦਕਿ ਖਰਾਦੀ ਕਾਰੀਗਰ ਸੁੱਕੀ ਟਾਹਲੀ, ਗਰਜਨ, ਅੰਬ ਅਤੇ ਸਾਗਵਾਨ ਦੀ ਲੱਕੜ ਤੋਂ ਠੱਪੇ ਬਣਾਉਂਦੇ ਹਨ। ਜਾਰਜ ਵਾਟ ਨੇ ਕਲਾ-ਸੰਕਲਪਾਂ ਅਤੇ ਤਕਨੀਕ ਦੇ ਪੱਖੋਂ ਸਾਂਗਾਨੇਰ ਨੂੰ ਭਾਰਤ ਦੀ ਕੈਲੀਕੋ-ਛਪਾਈ ਦਸਤਕਾਰੀ ਦਾ ਅਸਲ ਮਹਾਂਨਗਰ ਕਿਹਾ ਸੀ, ਅਤੇ ਰਿਤੂ ਕੁਮਾਰ ਨੇ ਪੱਕੇ ਰੰਗਾਂ ਅਤੇ ਸੁਡੌਲ, ਲੈਅਮਈ ਮੋਟਿਫ਼ਾਂ ਨੂੰ ਇੱਥੋਂ ਦੇ ਛਪਾਈਕਾਰਾਂ ਦਾ ਮੁੱਖ ਯੋਗਦਾਨ ਦੱਸਿਆ। ਜੀਆਈ ਅਰਜ਼ੀ ਤਪਾਈ ਨੂੰ — ਧੁੱਪ ਨਾਲ ਬਲੀਚ ਕਰਨ ਦੀ ਉਸ ਕਿਰਿਆ ਨੂੰ, ਜੋ ਐਲੀਜ਼ਰਿਨ ਦੀ ਰੰਗਾਈ ਵਿੱਚ ਰੰਗ ਚੜ੍ਹੀ ਪਿੱਠਭੂਮੀ ਨੂੰ ਚਿੱਟਾ ਕਰਦੀ ਹੈ — ਸਾਂਗਾਨੇਰੀ ਉਤਪਾਦਨ ਦਾ ਸਭ ਤੋਂ ਵਿਸ਼ੇਸ਼ ਹਿੱਸਾ ਦੱਸਦੀ ਹੈ।",
    sd: "سانگانيري هٿ سان ٺپي جي ڇپائيءَ ۾ ڪاٺ جي هٿ ٺپن سان ڪپڙي تي ڊيزائن ڇاپيا وڃن ٿا، خاص طور جئپور ضلعي جي سانگانير شهر ۽ ڀرپاسي جي ڳوٺن ۾، اڇي پس منظر تي، جيئن جي آءِ درخواست ۾ مقرر ڪيل آهي، نازڪ گلن وارن نقشن سان. جي آءِ درخواست ۾ چيل آهي ته ان جو فن ۽ مهارت ڇيپا برادريءَ تائين محدود آهن، جڏهن ته خرادي ڪاريگر ٺپا سڪل ٽالهي، گرجن، انب ۽ ساڳوان جي ڪاٺ مان ٺاهين ٿا. جارج واٽ فني تصورن ۽ ٽيڪنڪ جي لحاظ کان سانگانير کي ڀارت جي ڪيليڪو ڇپائيءَ جي دستڪاريءَ جو اصل گاديءَ جو شهر سڏيو، ۽ رتو ڪمار پڪن رنگن ۽ متناسب، رواني وارن نقشن کي هتي جي ڇپائي ڪندڙن جو مکيه حصو ٻڌايو. جي آءِ درخواست تپائي کي، يعني سج ۾ اڇو ڪرڻ جي ان عمل کي جيڪو ايلزرين جي رنگائيءَ ۾ رنگ چڙهي ويل پس منظر کي اڇو ڪري ٿو، سانگانيري پيداوار جو سڀ کان خاص حصو سڏي ٿي.",
    ta: "சங்கனேரி கை அச்சுக்கட்டை அச்சிடுதல், முக்கியமாக ஜெய்ப்பூர் மாவட்டத்தின் சங்கனேர் நகரிலும் அருகிலுள்ள கிராமங்களிலும், மரக் கை அச்சுக்கட்டைகளால் துணியில் வடிவமைப்புகளை அச்சிடுகிறது — ஜிஐ விண்ணப்பம் குறிப்பிடுவதுபோல் வெள்ளைப் பின்னணியில், நுட்பமான மலர் அலங்கார உருவங்களுடன். இதன் கலையும் திறனும் சீப்பா சமூகத்துக்கு மட்டுமே உரியவை என்று ஜிஐ விண்ணப்பம் கூறுகிறது; கராதி கடைசல் கலைஞர்கள் உலர்ந்த சீசம், குர்ஜன், மா, தேக்கு மரங்களிலிருந்து அச்சுக்கட்டைகளைச் செய்கின்றனர். கலைக் கருத்தாக்கங்களிலும் நுட்பத்திலும், இந்தியாவின் காலிகோ அச்சுக் கைவினையின் உண்மையான பெருநகரம் சங்கனேர் என்று ஜார்ஜ் வாட் குறிப்பிட்டார்; நிறம் மங்காத வண்ணங்களையும், சீரான விகிதமுடைய கவித்துவமான அலங்கார உருவங்களையும் இதன் அச்சுக் கலைஞர்களின் முதன்மைப் பங்களிப்புகளாக ரிது குமார் குறிப்பிட்டார். அலிசரினால் மிகையாகச் சாயமேற்றப்பட்ட பின்னணியை வெண்மையாக்கும் சூரிய ஒளி வெளுப்பான தபாயியை, சங்கனேரி உற்பத்தியின் மிகவும் சிறப்பியல்பான பகுதி என்று ஜிஐ விண்ணப்பம் கூறுகிறது.",
    te: "సాంగానేరీ చేతి అచ్చు అద్దకంలో, ప్రధానంగా జైపూర్ జిల్లాలోని సాంగానేర్ పట్టణంలో, సమీప గ్రామాలలో, చెక్క అచ్చులతో చేతితో వస్త్రంపై డిజైన్లను అద్దుతారు — జీఐ దరఖాస్తు నిర్దేశించినట్లు తెల్లని నేపథ్యంపై, సున్నితమైన పూల మోటిఫ్‌లతో. దీని కళ, నైపుణ్యం ఛీపా సమాజానికే పరిమితమని జీఐ దరఖాస్తు పేర్కొంటుంది; కాగా ఖరాదీ సాన పనివారు ఎండిన ఇరిడి, గర్జన్, మామిడి, టేకు కలపతో అచ్చులను తయారు చేస్తారు. కళా భావనలలోనూ పద్ధతిలోనూ సాంగానేర్‌ను భారతదేశ కాలికో అద్దకం హస్తకళకు అసలైన మహానగరంగా జార్జ్ వాట్ పేర్కొన్నారు; ఇక్కడి అద్దకందారుల ప్రధాన కృషిగా రీతు కుమార్ పక్కా రంగులను, చక్కని నిష్పత్తితో లయబద్ధంగా ఉండే మోటిఫ్‌లను పేర్కొన్నారు. అలిజరిన్ రంగులో అదనంగా రంగు పట్టిన నేపథ్యాన్ని తెల్లగా మార్చే ఎండలో విరంజనం, అంటే తపాయీ, సాంగానేరీ ఉత్పత్తిలో అత్యంత విశిష్టమైన భాగమని జీఐ దరఖాస్తు పేర్కొంటుంది.",
    ur: "ہاتھ سے ٹھپے کی سانگانیری چھپائی میں، خاص طور پر ضلع جے پور کے قصبے سانگانیر اور آس پاس کے گاؤں میں، لکڑی کے ہاتھ کے ٹھپوں سے کپڑے پر ڈیزائن چھاپے جاتے ہیں، جی آئی کی درخواست کی صراحت کے مطابق سفید زمین پر، نازک پھول دار نقوش کے ساتھ۔ جی آئی کی درخواست میں کہا گیا ہے کہ اس کا فن اور ہنر چھیپا برادری تک محدود ہے، جبکہ خراد پر کام کرنے والے خرادی کاریگر سوکھی شیشم، گرجن، آم اور ساگوان کی لکڑی سے ٹھپے بناتے ہیں۔ جارج واٹ نے فنی تصورات اور تکنیک کے لحاظ سے سانگانیر کو ہندوستان کی کیلیکو چھپائی کی دستکاری کا حقیقی مرکزی شہر کہا تھا، اور ریتو کمار نے پکے رنگوں اور متناسب، غنائی نقوش کو یہاں کے چھپائی کرنے والوں کی اہم خدمات قرار دیا۔ جی آئی کی درخواست تپائی کو، یعنی دھوپ سے سفیدی لانے کے اس عمل کو جو الیزرین کی رنگائی سے رنگ چڑھی زمین کو سفید کرتا ہے، سانگانیری پیداوار کا سب سے مخصوص حصہ کہتی ہے۔"
  },
  "Kutch Ajrakh": {
    gu: "કચ્છ અજરખ",
    kn: "ಕಚ್ ಅಜ್ರಖ್",
    ks: "کَچھ اجرک",
    ml: "കച്ച് അജ്രഖ്",
    mr: "कच्छचे अजरख",
    or: "କଚ୍ଛ ଅଜରଖ",
    pa: "ਕੱਛ ਦਾ ਅਜਰਖ",
    sd: "ڪڇ جي اجرڪ",
    ta: "கட்ச் அஜ்ரக்",
    te: "కచ్ అజ్రఖ్",
    ur: "کچھ کی اجرک"
  },
  "Kutch Ajrakh is an elaborate resist block-printing technique of direct and resist printing and dyeing, made by Khatri artisans as a double-sided textile. Its tradition is kept up in the Kutch villages of Ajrakhpur, Dhamadka and Khavda, and its process and designs are common to Sindh, where it originated, and to Barmer district of Rajasthan. A traditional piece needs all four colours, blue, black, red and white, and the most highly prized cloths were printed identically on both sides.": {
    gu: "કચ્છ અજરખ સીધા અને રંગરોધ છાપકામ તથા રંગાઈની એક વિસ્તૃત રંગરોધ બીબાં છાપકામ તકનીક છે, જેનાથી ખત્રી કારીગરો બંને બાજુવાળું વસ્ત્ર બનાવે છે. તેની પરંપરા કચ્છનાં અજરખપુર, ધમડકા અને ખાવડા ગામોમાં જળવાઈ રહી છે, અને તેની પ્રક્રિયા અને ડિઝાઇનો સિંધ, જ્યાં તેનો ઉદ્ભવ થયો, અને રાજસ્થાનના બાડમેર જિલ્લા સાથે સહિયારી છે. પરંપરાગત કૃતિમાં ચારેય રંગો, વાદળી, કાળો, લાલ અને સફેદ, જરૂરી છે, અને સૌથી મૂલ્યવાન કાપડ બંને બાજુએ એકસરખાં છાપવામાં આવતાં હતાં.",
    kn: "ಕಚ್ ಅಜ್ರಖ್ ಎಂಬುದು ನೇರ ಮುದ್ರಣ ಮತ್ತು ಬಣ್ಣ ನಿರೋಧಕ ಮುದ್ರಣ ಹಾಗೂ ಬಣ್ಣಗಾರಿಕೆಯನ್ನು ಒಳಗೊಂಡ, ಬಣ್ಣ ನಿರೋಧಕ ಅಚ್ಚು ಮುದ್ರಣದ ಒಂದು ವಿಸ್ತೃತ ತಂತ್ರ; ಖತ್ರಿ ಕುಶಲಕರ್ಮಿಗಳು ಇದನ್ನು ಎರಡೂ ಬದಿಯ ಜವಳಿಯಾಗಿ ತಯಾರಿಸುತ್ತಾರೆ. ಇದರ ಸಂಪ್ರದಾಯ ಕಚ್‌ನ ಅಜ್ರಖ್‌ಪುರ, ಧಮಡ್ಕಾ ಮತ್ತು ಖಾವ್ಡಾ ಹಳ್ಳಿಗಳಲ್ಲಿ ಮುಂದುವರಿದಿದೆ, ಮತ್ತು ಇದರ ಪ್ರಕ್ರಿಯೆ ಹಾಗೂ ವಿನ್ಯಾಸಗಳು ಇದು ಹುಟ್ಟಿದ ಸಿಂಧ್‌ನಲ್ಲಿ ಮತ್ತು ರಾಜಾಸ್ತಾನದ ಬಾರ್ಮರ್ ಜಿಲ್ಲೆಯಲ್ಲಿ ಒಂದೇ ಆಗಿವೆ. ಸಾಂಪ್ರದಾಯಿಕ ಕೃತಿಗೆ ನೀಲಿ, ಕಪ್ಪು, ಕೆಂಪು ಮತ್ತು ಬಿಳಿ — ಈ ನಾಲ್ಕೂ ಬಣ್ಣಗಳು ಬೇಕು, ಮತ್ತು ಅತ್ಯಂತ ಬೆಲೆಬಾಳುವ ಬಟ್ಟೆಗಳನ್ನು ಎರಡೂ ಬದಿಗಳಲ್ಲಿ ಒಂದೇ ರೀತಿಯಾಗಿ ಮುದ್ರಿಸಲಾಗುತ್ತಿತ್ತು.",
    ks: "کَچھ اجرک چھُ براہِ راست تہٕ رنگ روک چھانپ تہٕ رنگٲئی ہُنٛد اکھ پیچیدٕ رنگ روک بلاک چھانپ طریقہٕ، یتھ سٟتؠ کھتری دستکار دۄطرفہٕ ٹیکسٹائل بناوان چھِ۔ امِچ روایت چھےٚ کَچھ ہٕنٛدین اجرک پور، دھمڑکا تہٕ کھاوڑا گامن منٛز زِندٕ تھاونہٕ آمٕژ، تہٕ امیُک عمل تہٕ ڈیزائن چھِ سِندھس منٛز، یتہِ امیُک آغاز گوٚو، تہٕ راجستھانٕکِس بارمیر ضِلس منٛز یکساں۔ روایتی ٹُکرس منٛز چھِ سارِے ژور رنگ — نیوٗل، کرٛہُن، وۄزُل تہٕ سفید — ضروری، تہٕ سارِوٕے کھوتہٕ قیمتی کَپُر ٲسؠ دۄشوٕنی طرفن ہوبہو چھانپ کرنہٕ یِوان۔",
    ml: "നേരിട്ടുള്ള മുദ്രണവും നിറംതടയൽ മുദ്രണവും ചായംമുക്കലും ചേർന്ന, വിപുലമായ ഒരു നിറംതടയൽ അച്ചുമുദ്രണ സങ്കേതമാണ് കച്ച് അജ്രഖ്; ഖത്രി കരകൗശല കലാകാരന്മാർ ഇത് ഇരുവശത്തും മുദ്രണമുള്ള ഒരു തുണിത്തരമായി നിർമിക്കുന്നു. കച്ചിലെ അജ്രഖ്പുർ, ധമഡ്ക, ഖാവ്ഡ എന്നീ ഗ്രാമങ്ങളിൽ ഇതിന്റെ പാരമ്പര്യം നിലനിൽക്കുന്നു; ഇതിന്റെ പ്രക്രിയയും ഡിസൈനുകളും, ഇത് ഉത്ഭവിച്ച സിന്ധിലും രാജസ്ഥാനിലെ ബാർമേർ ജില്ലയിലും ഒരുപോലെയാണ്. ഒരു പരമ്പരാഗത സൃഷ്ടിക്ക് നീല, കറുപ്പ്, ചുവപ്പ്, വെള്ള എന്നീ നാലു നിറങ്ങളും ആവശ്യമാണ്; ഏറ്റവും വിലമതിക്കപ്പെട്ട തുണികൾ ഇരുവശത്തും ഒരുപോലെയാണ് മുദ്രണം ചെയ്തിരുന്നത്.",
    mr: "कच्छचे अजरख हे थेट छपाई आणि रंगरोधक छपाई व रंगाई यांचे एक गुंतागुंतीचे रंगरोधक ठसा छपाई तंत्र आहे; खत्री कारागीर ते दुतर्फी वस्त्र म्हणून तयार करतात. त्याची परंपरा कच्छमधील अजरखपूर, धमडका आणि खावडा या गावांमध्ये टिकून आहे, आणि त्याची प्रक्रिया व डिझाइन सिंध, जिथे त्याचा उगम झाला, आणि राजस्थानचा बारमेर जिल्हा यांच्यात सारखी आहेत. पारंपरिक कलाकृतीसाठी निळा, काळा, लाल आणि पांढरा हे चारही रंग आवश्यक असतात, आणि सर्वाधिक मोलाची वस्त्रे दोन्ही बाजूंनी हुबेहूब सारखी छापली जात.",
    or: "କଚ୍ଛ ଅଜରଖ ପ୍ରତ୍ୟକ୍ଷ ଓ ରଙ୍ଗରୋଧୀ ଛପା ଏବଂ ରଙ୍ଗାଇର ଏକ ଜଟିଳ ରଙ୍ଗରୋଧୀ ବ୍ଲକ-ଛପା କୌଶଳ, ଯାହା ଦ୍ୱାରା ଖତ୍ରୀ କାରିଗରମାନେ ଦୁଇପଟିଆ ବସ୍ତ୍ର ତିଆରି କରନ୍ତି। ଏହାର ପରମ୍ପରା କଚ୍ଛର ଅଜରଖପୁର, ଧମଡ଼କା ଏବଂ ଖାବଡ଼ା ଗାଁରେ ଜୀବିତ, ଏବଂ ଏହାର ପ୍ରକ୍ରିୟା ଓ ଡିଜାଇନ୍ ସିନ୍ଧ, ଯେଉଁଠାରେ ଏହାର ଉତ୍ପତ୍ତି, ଏବଂ ରାଜସ୍ଥାନର ବାଡ଼ମେର ଜିଲ୍ଲାରେ ସମାନ। ଏକ ପାରମ୍ପରିକ କୃତି ପାଇଁ ଚାରୋଟି ଯାକ ରଙ୍ଗ, ନୀଳ, କଳା, ନାଲି ଓ ଧଳା ଆବଶ୍ୟକ, ଏବଂ ସବୁଠାରୁ ମୂଲ୍ୟବାନ କପଡ଼ାଗୁଡ଼ିକ ଦୁଇ ପଟେ ହୁବହୁ ସମାନ ଭାବେ ଛପାଯାଉଥିଲା।",
    pa: "ਕੱਛ ਦਾ ਅਜਰਖ ਸਿੱਧੀ ਅਤੇ ਰੰਗ-ਰੋਧੀ ਛਪਾਈ ਅਤੇ ਰੰਗਾਈ ਦੀ ਇੱਕ ਗੁੰਝਲਦਾਰ ਰੰਗ-ਰੋਧੀ ਠੱਪਾ-ਛਪਾਈ ਤਕਨੀਕ ਹੈ, ਜਿਸ ਨਾਲ ਖੱਤਰੀ ਕਾਰੀਗਰ ਦੋਹਾਂ ਪਾਸਿਆਂ ਵਾਲਾ ਕੱਪੜਾ ਬਣਾਉਂਦੇ ਹਨ। ਇਸ ਦੀ ਪਰੰਪਰਾ ਕੱਛ ਦੇ ਅਜਰਖਪੁਰ, ਧਮੜਕਾ ਅਤੇ ਖਾਵੜਾ ਪਿੰਡਾਂ ਵਿੱਚ ਕਾਇਮ ਰੱਖੀ ਜਾ ਰਹੀ ਹੈ, ਅਤੇ ਇਸ ਦੀ ਪ੍ਰਕਿਰਿਆ ਅਤੇ ਡਿਜ਼ਾਈਨ ਸਿੰਧ, ਜਿੱਥੇ ਇਸ ਦਾ ਜਨਮ ਹੋਇਆ, ਅਤੇ ਰਾਜਸਥਾਨ ਦੇ ਬਾੜਮੇਰ ਜ਼ਿਲ੍ਹੇ ਵਿੱਚ ਸਾਂਝੇ ਹਨ। ਇੱਕ ਰਵਾਇਤੀ ਕਿਰਤ ਲਈ ਚਾਰੇ ਰੰਗ — ਨੀਲਾ, ਕਾਲਾ, ਲਾਲ ਅਤੇ ਚਿੱਟਾ — ਜ਼ਰੂਰੀ ਹੁੰਦੇ ਹਨ, ਅਤੇ ਸਭ ਤੋਂ ਕੀਮਤੀ ਮੰਨੇ ਜਾਂਦੇ ਕੱਪੜੇ ਦੋਹਾਂ ਪਾਸਿਆਂ ਤੋਂ ਹੂ-ਬ-ਹੂ ਇੱਕੋ ਜਿਹੇ ਛਾਪੇ ਜਾਂਦੇ ਸਨ।",
    sd: "ڪڇ جي اجرڪ سڌي ۽ رنگ روڪيندڙ ڇپائي ۽ رنگائيءَ جي هڪ پيچيده، رنگ روڪيندڙ ٺپي جي ڇپائيءَ جي ٽيڪنڪ آهي، جنهن سان کتري ڪاريگر ٻنهي پاسن وارو ڪپڙو ٺاهين ٿا. ان جي روايت ڪڇ جي ڳوٺن اجرڪپور، ڌمڙڪا ۽ کاوڙا ۾ جاري آهي، ۽ ان جو عمل ۽ ڊيزائن سنڌ ۾، جتان اها شروع ٿي، ۽ راجسٿان جي باڙمير ضلعي ۾ ساڳيا آهن. هڪ روايتي ٽڪر لاءِ چارئي رنگ — نيرو، ڪارو، ڳاڙهو ۽ اڇو — ضروري آهن، ۽ سڀ کان قيمتي ڪپڙا ٻنهي پاسن کان هوبهو ساڳيا ڇاپيا ويندا هئا.",
    ta: "கட்ச் அஜ்ரக் என்பது, நேரடி அச்சிடுதலும் தடுப்பு அச்சிடுதலும் சாயமிடுதலும் கொண்ட, விரிவான ஒரு தடுப்பு அச்சுக்கட்டை அச்சிடுதல் நுட்பம்; கத்ரி கைவினைஞர்கள் இதனை இருபக்க ஜவுளியாக உருவாக்குகின்றனர். இதன் மரபு, கட்சின் அஜ்ரக்பூர், தமட்கா, காவ்டா ஆகிய கிராமங்களில் தொடர்ந்து பேணப்படுகிறது; இதன் செயல்முறையும் வடிவமைப்புகளும், இது தோன்றிய சிந்து மாகாணத்துக்கும் ராஜஸ்தானின் பார்மேர் மாவட்டத்துக்கும் பொதுவானவை. ஒரு பாரம்பரியப் படைப்புக்கு நீலம், கருப்பு, சிவப்பு, வெள்ளை ஆகிய நான்கு வண்ணங்களும் தேவை; மிக உயர்வாக மதிக்கப்பட்ட துணிகள் இரு பக்கங்களிலும் ஒரே மாதிரியாக அச்சிடப்பட்டன.",
    te: "కచ్ అజ్రఖ్ అనేది నేరుగా అద్దడం, నిరోధక అద్దకం, రంగు వేయడం కలగలిసిన ఒక సంక్లిష్టమైన నిరోధక అచ్చు అద్దకం పద్ధతి; ఖత్రీ హస్తకళాకారులు దీనితో రెండు వైపులా అద్దకం ఉండే వస్త్రాన్ని తయారు చేస్తారు. కచ్‌లోని అజ్రఖ్‌పూర్, ధమడ్కా, ఖావ్డా గ్రామాలలో దీని సంప్రదాయం కొనసాగుతోంది; దీని ప్రక్రియ, డిజైన్లు ఇది పుట్టిన సింధ్‌లోనూ, రాజస్థాన్‌లోని బార్మర్ జిల్లాలోనూ ఒకేలా ఉంటాయి. సాంప్రదాయ వస్త్రానికి నీలం, నలుపు, ఎరుపు, తెలుపు అనే నాలుగు రంగులూ అవసరం; అత్యంత విలువైన వస్త్రాలను రెండు వైపులా సరిగ్గా ఒకేలా అద్దేవారు.",
    ur: "کچھ کی اجرک براہِ راست اور رنگ روک چھپائی اور رنگائی کی ایک پیچیدہ، رنگ روک ٹھپہ چھپائی کی تکنیک ہے، جس سے کھتری کاریگر دو رخا کپڑا بناتے ہیں۔ اس کی روایت کچھ کے گاؤں اجرک پور، دھمڑکا اور کھاوڑا میں قائم ہے، اور اس کا طریقۂ کار اور ڈیزائن سندھ میں، جہاں سے اس کا آغاز ہوا، اور راجستھان کے ضلع باڑمیر میں یکساں ہیں۔ ایک روایتی فن پارے کے لیے چاروں رنگ، یعنی نیلا، سیاہ، سرخ اور سفید، ضروری ہیں، اور سب سے زیادہ قیمتی سمجھے جانے والے کپڑے دونوں طرف بالکل ایک جیسے چھاپے جاتے تھے۔"
  },
  "Machilipatnam Kalamkari": {
    gu: "મછલીપટનમ કલમકારી",
    kn: "ಮಚಲಿಪಟ್ಟಣಂ ಕಲಾಂಕಾರಿ",
    ks: "مچھلی پٹنم قلمکاری",
    ml: "മച്ചിലിപട്ടണം കലംകാരി",
    mr: "मछलीपट्टणम कलमकारी",
    or: "ମଛଲିପଟ୍ଟନମ କଲମକାରୀ",
    pa: "ਮਛਲੀਪੱਟਨਮ ਕਲਮਕਾਰੀ",
    sd: "مڇليپٽنم قلمڪاري",
    ta: "மச்சிலிப்பட்டணம் கலம்காரி",
    te: "మచిలీపట్నం కలంకారీ",
    ur: "مچھلی پٹنم کی کلم کاری"
  },
  "The GI application describes Machilipatnam Kalamkari as visually identified by all-over floral twine and Persian designs, block printed by traditional laborious methods with natural vegetable dyes. Production is centred on Pedana town and nearby Machilipatnam, Polavaram and Kappaladoddi in Krishna district, Andhra Pradesh; the GI application adds Chirala. It is one of the two main kalamkari styles: Machilipatnam designs are first block printed with carved wooden blocks, whereas Srikalahasti textiles are painted with pens. Production is carried out in karkhanas, commercial workshops where block makers, washers and printers work under the same roof.": {
    gu: "જીઆઈ અરજી મછલીપટનમ કલમકારીનું વર્ણન એવું કરે છે કે તે આખા કાપડ પર ફેલાયેલી ફૂલવાળી વેલો અને ફારસી ડિઝાઇનોથી નજરે ઓળખાય છે, જે પરંપરાગત શ્રમસાધ્ય પદ્ધતિઓથી, કુદરતી વનસ્પતિ રંગો વડે, બીબાંથી છાપવામાં આવે છે. ઉત્પાદનનું કેન્દ્ર આંધ્રપ્રદેશના કૃષ્ણા જિલ્લાનું પેડના નગર અને નજીકનાં મછલીપટનમ, પોલાવરમ અને કપ્પલદોડ્ડી છે; જીઆઈ અરજી તેમાં ચીરાલાને પણ ઉમેરે છે. તે કલમકારીની બે મુખ્ય શૈલીઓમાંની એક છે: મછલીપટનમની ડિઝાઇનો પહેલાં કોતરેલાં લાકડાનાં બીબાં વડે છાપવામાં આવે છે, જ્યારે શ્રીકાલહસ્તીનાં વસ્ત્રો કલમો વડે ચીતરવામાં આવે છે. ઉત્પાદન કારખાનાંમાં થાય છે, એટલે કે એવાં વ્યાવસાયિક કાર્યસ્થળોમાં, જ્યાં બીબાં બનાવનારા, ધોનારા અને છાપનારા એક જ છત નીચે કામ કરે છે.",
    kn: "ಜಿಐ ಅರ್ಜಿಯ ಪ್ರಕಾರ, ಮಚಲಿಪಟ್ಟಣಂ ಕಲಾಂಕಾರಿಯನ್ನು ಇಡೀ ಬಟ್ಟೆಯ ಮೇಲೆ ಹರಡಿರುವ ಹೂಬಳ್ಳಿಗಳು ಮತ್ತು ಪರ್ಷಿಯನ್ ವಿನ್ಯಾಸಗಳಿಂದ ನೋಡಿದ ಕೂಡಲೇ ಗುರುತಿಸಬಹುದು; ಇವುಗಳನ್ನು ಸಾಂಪ್ರದಾಯಿಕ ಶ್ರಮದಾಯಕ ವಿಧಾನಗಳಿಂದ, ನೈಸರ್ಗಿಕ ಸಸ್ಯಜನ್ಯ ಬಣ್ಣಗಳೊಂದಿಗೆ ಅಚ್ಚಿನಿಂದ ಮುದ್ರಿಸಲಾಗುತ್ತದೆ. ಉತ್ಪಾದನೆಯ ಕೇಂದ್ರ ಆಂಧ್ರ ಪ್ರದೇಶದ ಕೃಷ್ಣಾ ಜಿಲ್ಲೆಯ ಪೆಡನಾ ಪಟ್ಟಣ ಮತ್ತು ಹತ್ತಿರದ ಮಚಲಿಪಟ್ಟಣಂ, ಪೋಲವರಂ ಮತ್ತು ಕಪ್ಪಲದೊಡ್ಡಿ; ಜಿಐ ಅರ್ಜಿ ಇವುಗಳಿಗೆ ಚೀರಾಲವನ್ನೂ ಸೇರಿಸುತ್ತದೆ. ಇದು ಕಲಾಂಕಾರಿಯ ಎರಡು ಮುಖ್ಯ ಶೈಲಿಗಳಲ್ಲಿ ಒಂದು: ಮಚಲಿಪಟ್ಟಣಂ ವಿನ್ಯಾಸಗಳನ್ನು ಮೊದಲು ಕೆತ್ತಿದ ಮರದ ಅಚ್ಚುಗಳಿಂದ ಮುದ್ರಿಸಲಾಗುತ್ತದೆ, ಆದರೆ ಶ್ರೀಕಾಳಹಸ್ತಿಯ ಜವಳಿಗಳನ್ನು ಲೇಖನಿಗಳಿಂದ ಚಿತ್ರಿಸಲಾಗುತ್ತದೆ. ಉತ್ಪಾದನೆ ಕಾರ್ಖಾನಾಗಳಲ್ಲಿ ನಡೆಯುತ್ತದೆ — ಅಚ್ಚು ತಯಾರಕರು, ತೊಳೆಯುವವರು ಮತ್ತು ಮುದ್ರಣಕಾರರು ಒಂದೇ ಸೂರಿನಡಿ ಕೆಲಸ ಮಾಡುವ ವಾಣಿಜ್ಯ ಕಾರ್ಯಸ್ಥಳಗಳಲ್ಲಿ.",
    ks: "جی آئی درخواستہِ مطٲبق چھےٚ مچھلی پٹنم قلمکاری سارِس کَپرس پؠٹھ پوشہٕ دار بیلن تہٕ فارسی ڈیزائنن سٟتؠ ظٲہری طور پہچاننہٕ یِوان، یِم روایتی محنت طلب طریقن سٟتؠ، قدرتی نباتاتی رنگن ذریعہٕ، بلاکن سٟتؠ چھانپ کرنہٕ یِوان چھِ۔ پیداوار ہُنٛد مرکز چھُ آندھرا پردیشٕکِس کرِٛشنا ضِلس منٛز پیڈنا قصبہٕ تہٕ نزدیکی مچھلی پٹنم، پولاورم تہٕ کپلدوڈی؛ جی آئی درخواست چھےٚ اتھ منٛز چیرالا تہِ شٲمل کران۔ یہِ چھےٚ قلمکاری ہٕنٛدین زٕ اہم اندازن منٛزٕ اکھ: مچھلی پٹنم کؠ ڈیزائن چھِ گۄڈٕ تراشنہٕ آمٕتین لکڑی بلاکن سٟتؠ چھانپ کرنہٕ یِوان، مگر سری کالہستی ہٕنٛدؠ ٹیکسٹائل چھِ قلمن سٟتؠ پینٹ کرنہٕ یِوان۔ پیداوار چھےٚ کارخانن منٛز سپدان، یعنی تِتھین تجارتی کامہِ جاین منٛز یتہِ بلاک بناون وٲلؠ، چھلن وٲلؠ تہٕ چھانپ کرن وٲلؠ اکٕے چھتس تَل کٲم کران چھِ۔",
    ml: "തുണിയിലാകെ പടരുന്ന പുഷ്പവള്ളികളും പേർഷ്യൻ ഡിസൈനുകളും കൊണ്ട് കാഴ്ചയിൽത്തന്നെ തിരിച്ചറിയാവുന്നതും, പ്രകൃതിദത്ത സസ്യജന്യ ചായങ്ങളോടെ പരമ്പരാഗതവും അധ്വാനമേറിയതുമായ രീതികളിൽ അച്ചുമുദ്രണം ചെയ്യുന്നതുമായ ഒന്നായാണ് ജിഐ അപേക്ഷ മച്ചിലിപട്ടണം കലംകാരിയെ വിവരിക്കുന്നത്. ആന്ധ്രാപ്രദേശിലെ കൃഷ്ണ ജില്ലയിലുള്ള പെഡന പട്ടണവും സമീപത്തെ മച്ചിലിപട്ടണം, പോളവരം, കപ്പലദൊഡ്ഡി എന്നിവയുമാണ് നിർമാണ കേന്ദ്രങ്ങൾ; ജിഐ അപേക്ഷ ചീരാലയെയും ഇതിൽ ചേർക്കുന്നു. കലംകാരിയുടെ രണ്ടു പ്രധാന ശൈലികളിൽ ഒന്നാണിത്: മച്ചിലിപട്ടണത്തെ ഡിസൈനുകൾ ആദ്യം കൊത്തിയെടുത്ത തടി അച്ചുകൾ ഉപയോഗിച്ച് പതിപ്പിക്കുന്നു, എന്നാൽ ശ്രീകാളഹസ്തിയിലെ തുണിത്തരങ്ങൾ പേനകൊണ്ടു വരയ്ക്കുന്നു. അച്ചുനിർമാതാക്കളും അലക്കുകാരും മുദ്രണക്കാരും ഒരേ മേൽക്കൂരയ്ക്കു കീഴിൽ പ്രവർത്തിക്കുന്ന വാണിജ്യ പണിശാലകളായ കാർഖാനകളിലാണ് നിർമാണം നടക്കുന്നത്.",
    mr: "जीआय अर्जानुसार मछलीपट्टणम कलमकारी संपूर्ण कापडभर पसरलेल्या फुलांच्या वेलींवरून आणि फारसी डिझाइनवरून पाहताक्षणी ओळखली जाते; ही डिझाइन पारंपरिक कष्टाच्या पद्धतींनी, नैसर्गिक वनस्पतिजन्य रंगांनी ठशांद्वारे छापली जातात. उत्पादनाचे केंद्र आंध्र प्रदेशातील कृष्णा जिल्ह्यातील पेडना शहर आणि जवळची मछलीपट्टणम, पोलावरम आणि कप्पलदोड्डी ही ठिकाणे आहेत; जीआय अर्जात चिराळाचीही भर घातली आहे. कलमकारीच्या दोन मुख्य शैलींपैकी ही एक आहे: मछलीपट्टणमची डिझाइन आधी कोरलेल्या लाकडी ठशांनी छापली जातात, तर श्रीकलाहस्तीची वस्त्रे लेखण्यांनी रंगवली जातात. उत्पादन कारखान्यांमध्ये होते — म्हणजे अशा व्यावसायिक कार्यस्थळांमध्ये, जिथे ठसे बनवणारे, धुलाई करणारे आणि छपाई करणारे एकाच छताखाली काम करतात.",
    or: "ଜିଆଇ ଆବେଦନ ଅନୁସାରେ ମଛଲିପଟ୍ଟନମ କଲମକାରୀ ସମଗ୍ର କପଡ଼ାରେ ବ୍ୟାପିଥିବା ଫୁଲ ଲତା ଏବଂ ପାରସ୍ୟ ଡିଜାଇନ୍ ଦ୍ୱାରା ଦେଖିବା ମାତ୍ରେ ଚିହ୍ନାଯାଏ, ଯାହା ପାରମ୍ପରିକ ପରିଶ୍ରମସାଧ୍ୟ ପଦ୍ଧତିରେ, ପ୍ରାକୃତିକ ଉଦ୍ଭିଜ୍ଜ ରଙ୍ଗରେ ବ୍ଲକ ଦ୍ୱାରା ଛପାଯାଏ। ଉତ୍ପାଦନର କେନ୍ଦ୍ର ଆନ୍ଧ୍ରପ୍ରଦେଶର କୃଷ୍ଣା ଜିଲ୍ଲାର ପେଦାନା ସହର ଏବଂ ପାଖରେ ଥିବା ମଛଲିପଟ୍ଟନମ, ପୋଲାଭରମ ଓ କପ୍ପଲଦୋଡ୍ଡି; ଜିଆଇ ଆବେଦନ ଏଥିରେ ଚିରାଲାକୁ ମଧ୍ୟ ଯୋଡ଼େ। ଏହା କଲମକାରୀର ଦୁଇଟି ମୁଖ୍ୟ ଶୈଳୀ ମଧ୍ୟରୁ ଗୋଟିଏ: ମଛଲିପଟ୍ଟନମର ଡିଜାଇନ୍ ପ୍ରଥମେ ଖୋଦିତ କାଠ ବ୍ଲକରେ ଛପାଯାଏ, ଅଥଚ ଶ୍ରୀକଳାହସ୍ତୀର ବସ୍ତ୍ର କଲମରେ ଅଙ୍କାଯାଏ। ଉତ୍ପାଦନ କାରଖାନାରେ ହୁଏ, ଅର୍ଥାତ୍ ଏପରି ବାଣିଜ୍ୟିକ କର୍ମସ୍ଥଳ ଯେଉଁଠାରେ ବ୍ଲକ ତିଆରିକାରୀ, ଧୁଆକାରୀ ଏବଂ ଛପାକାରମାନେ ଗୋଟିଏ ଛାତ ତଳେ କାମ କରନ୍ତି।",
    pa: "ਜੀਆਈ ਅਰਜ਼ੀ ਅਨੁਸਾਰ ਮਛਲੀਪੱਟਨਮ ਕਲਮਕਾਰੀ ਦੇਖਦਿਆਂ ਹੀ ਪੂਰੇ ਕੱਪੜੇ ’ਤੇ ਫੈਲੀਆਂ ਫੁੱਲਦਾਰ ਵੇਲਾਂ ਅਤੇ ਫ਼ਾਰਸੀ ਡਿਜ਼ਾਈਨਾਂ ਤੋਂ ਪਛਾਣੀ ਜਾਂਦੀ ਹੈ, ਅਤੇ ਇਹ ਰਵਾਇਤੀ ਮਿਹਨਤ-ਭਰੀਆਂ ਵਿਧੀਆਂ ਨਾਲ, ਕੁਦਰਤੀ ਬਨਸਪਤੀ ਰੰਗਾਂ ਰਾਹੀਂ, ਠੱਪਿਆਂ ਨਾਲ ਛਾਪੀ ਜਾਂਦੀ ਹੈ। ਉਤਪਾਦਨ ਦਾ ਕੇਂਦਰ ਆਂਧਰ ਪ੍ਰਦੇਸ਼ ਦੇ ਕ੍ਰਿਸ਼ਨਾ ਜ਼ਿਲ੍ਹੇ ਦਾ ਪੇਡਨਾ ਕਸਬਾ ਅਤੇ ਨੇੜਲੇ ਮਛਲੀਪੱਟਨਮ, ਪੋਲਾਵਰਮ ਅਤੇ ਕੱਪਲਦੋੱਡੀ ਹਨ; ਜੀਆਈ ਅਰਜ਼ੀ ਇਨ੍ਹਾਂ ਵਿੱਚ ਚੀਰਾਲਾ ਨੂੰ ਵੀ ਜੋੜਦੀ ਹੈ। ਇਹ ਕਲਮਕਾਰੀ ਦੀਆਂ ਦੋ ਮੁੱਖ ਸ਼ੈਲੀਆਂ ਵਿੱਚੋਂ ਇੱਕ ਹੈ: ਮਛਲੀਪੱਟਨਮ ਦੇ ਡਿਜ਼ਾਈਨ ਪਹਿਲਾਂ ਉੱਕਰੇ ਹੋਏ ਲੱਕੜ ਦੇ ਠੱਪਿਆਂ ਨਾਲ ਛਾਪੇ ਜਾਂਦੇ ਹਨ, ਜਦਕਿ ਸ੍ਰੀਕਾਲਹਸਤੀ ਦੇ ਕੱਪੜੇ ਕਲਮਾਂ ਨਾਲ ਚਿਤਰੇ ਜਾਂਦੇ ਹਨ। ਉਤਪਾਦਨ ਕਾਰਖ਼ਾਨਿਆਂ ਵਿੱਚ ਹੁੰਦਾ ਹੈ — ਅਜਿਹੇ ਵਪਾਰਕ ਕਾਰਜ-ਸਥਾਨਾਂ ਵਿੱਚ, ਜਿੱਥੇ ਠੱਪੇ ਬਣਾਉਣ ਵਾਲੇ, ਧੁਆਈ ਕਰਨ ਵਾਲੇ ਅਤੇ ਛਪਾਈ ਕਰਨ ਵਾਲੇ ਇੱਕੋ ਛੱਤ ਹੇਠ ਕੰਮ ਕਰਦੇ ਹਨ।",
    sd: "جي آءِ درخواست موجب مڇليپٽنم قلمڪاري ڏسڻ سان ئي سڄي ڪپڙي تي پکڙيل گلن جي ولين ۽ فارسي ڊيزائنن مان سڃاتي وڃي ٿي، جيڪي روايتي محنت طلب طريقن سان، قدرتي ٻوٽن جي رنگن سان، ٺپن سان ڇاپيا وڃن ٿا. پيداوار جو مرڪز آنڌر پرديش جي ڪرشنا ضلعي جو پيڊنا شهر ۽ ڀرسان مڇليپٽنم، پولاورم ۽ ڪپلدوڊي آهن؛ جي آءِ درخواست انهن ۾ چيرالا کي به شامل ڪري ٿي. اها قلمڪاريءَ جي ٻن مکيه اندازن مان هڪ آهي: مڇليپٽنم جا ڊيزائن پهرين اڪريل ڪاٺ جي ٺپن سان ڇاپيا وڃن ٿا، جڏهن ته سري ڪالهستي جا ڪپڙا قلمن سان چٽيا وڃن ٿا. پيداوار ڪارخانن ۾ ٿئي ٿي، يعني اهڙين واپاري ڪم جي جاين ۾ جتي ٺپا ٺاهيندڙ، ڌوئيندڙ ۽ ڇاپيندڙ هڪ ئي ڇت هيٺ ڪم ڪن ٿا.",
    ta: "துணி முழுவதும் பரவிய மலர்க் கொடிகளாலும் பாரசீக வடிவமைப்புகளாலும் மச்சிலிப்பட்டணம் கலம்காரியைப் பார்த்தவுடன் அடையாளம் காணலாம் என்றும், அது இயற்கைத் தாவரச் சாயங்களைக் கொண்டு, பாரம்பரியமான கடின உழைப்பு முறைகளில் அச்சுக்கட்டைகளால் அச்சிடப்படுகிறது என்றும் ஜிஐ விண்ணப்பம் விவரிக்கிறது. ஆந்திரப் பிரதேசத்தின் கிருஷ்ணா மாவட்டத்தில் உள்ள பெத்தனா நகரத்தையும், அருகிலுள்ள மச்சிலிப்பட்டணம், போலவரம், கப்பலதொட்டி ஆகியவற்றையும் மையமாகக் கொண்டு உற்பத்தி நடைபெறுகிறது; ஜிஐ விண்ணப்பம் சிராலாவையும் இவற்றுடன் சேர்க்கிறது. இது கலம்காரியின் இரண்டு முதன்மைப் பாணிகளில் ஒன்று: மச்சிலிப்பட்டணம் வடிவமைப்புகள் முதலில் செதுக்கப்பட்ட மர அச்சுக்கட்டைகளால் அச்சிடப்படுகின்றன; ஸ்ரீகாளஹஸ்தி ஜவுளிகளோ எழுதுகோல்களால் வரையப்படுகின்றன. உற்பத்தி கார்க்கானாக்களில் நடைபெறுகிறது; இவை அச்சுக்கட்டை செய்பவர்கள், துவைப்பவர்கள், அச்சிடுபவர்கள் ஒரே கூரையின் கீழ் பணியாற்றும் வணிகப் பணிக்கூடங்கள்.",
    te: "జీఐ దరఖాస్తు ప్రకారం, మచిలీపట్నం కలంకారీని వస్త్రమంతటా అల్లుకున్న పూల తీగలు, పర్షియన్ డిజైన్ల ద్వారా చూడగానే గుర్తించవచ్చు; వాటిని సాంప్రదాయ శ్రమతో కూడిన పద్ధతుల్లో, సహజ వృక్ష సంబంధ రంగులతో అచ్చులతో అద్దుతారు. ఉత్పత్తి ఆంధ్రప్రదేశ్‌లోని కృష్ణా జిల్లాలో ఉన్న పెడన పట్టణం, సమీపంలోని మచిలీపట్నం, పోలవరం, కప్పలదొడ్డిలలో కేంద్రీకృతమై ఉంది; జీఐ దరఖాస్తు వీటికి చీరాలను కూడా చేరుస్తుంది. ఇది రెండు ప్రధాన కలంకారీ శైలులలో ఒకటి: మచిలీపట్నం డిజైన్లను మొదట చెక్కిన చెక్క అచ్చులతో అద్దుతారు, కాగా శ్రీకాళహస్తి వస్త్రాలపై కలాలతో చిత్రిస్తారు. ఉత్పత్తి కార్ఖానాలలో జరుగుతుంది — అచ్చుల తయారీదారులు, ఉతికేవారు, అద్దకందారులు ఒకే కప్పు కింద పనిచేసే వాణిజ్య పని స్థలాలు అవి.",
    ur: "جی آئی کی درخواست کے مطابق مچھلی پٹنم کی کلم کاری دیکھتے ہی پورے کپڑے پر پھیلی پھول دار بیلوں اور فارسی ڈیزائنوں سے پہچانی جاتی ہے، جنہیں روایتی محنت طلب طریقوں سے، قدرتی نباتاتی رنگوں کے ساتھ، ٹھپوں سے چھاپا جاتا ہے۔ پیداوار کا مرکز آندھرا پردیش کے ضلع کرشنا کا قصبہ پیڈانا اور قریب کے مچھلی پٹنم، پولاورم اور کپلادوڈی ہیں؛ جی آئی کی درخواست ان میں چیرالا کا اضافہ کرتی ہے۔ یہ کلم کاری کے دو بنیادی اسالیب میں سے ایک ہے: مچھلی پٹنم کے ڈیزائن پہلے تراشے ہوئے لکڑی کے ٹھپوں سے چھاپے جاتے ہیں، جبکہ سری کالاہستی کے کپڑوں پر قلم سے مصوری کی جاتی ہے۔ پیداوار کارخانوں میں ہوتی ہے، یعنی ایسی تجارتی کارگاہوں میں جہاں ٹھپے بنانے والے، دھلائی کرنے والے اور چھپائی کرنے والے ایک ہی چھت کے نیچے کام کرتے ہیں۔"
  },
  "Cane & Bamboo Craft": {
    gu: "નેતર અને વાંસ હસ્તકલા",
    kn: "ಬೆತ್ತ ಮತ್ತು ಬಿದಿರಿನ ಕರಕುಶಲ ಕಲೆ",
    ks: "بید تہٕ بانس دستکٲری",
    ml: "ചൂരലും മുളയും കൊണ്ടുള്ള കരകൗശലം",
    mr: "वेत आणि बांबू हस्तकला",
    or: "ବେତ ଏବଂ ବାଉଁଶ କାରୁଶିଳ୍ପ",
    pa: "ਬੈਂਤ ਅਤੇ ਬਾਂਸ ਦੀ ਦਸਤਕਾਰੀ",
    sd: "بيد ۽ بانس جي دستڪاري",
    ta: "பிரம்பு மற்றும் மூங்கில் கைவினை",
    te: "బెత్తం మరియు వెదురు హస్తకళ",
    ur: "بید اور بانس کی دستکاری"
  },
  "Cane and bamboo craft works bamboo, a woody, strong and exceptionally fast-growing grass, and cane, the solid, strong and highly flexible stem of climbing rattan palms. People have used bamboo since time immemorial to craft utilitarian, decorative and even ritualistic objects, and in North-East India bamboo craftsmanship is popular and widespread among the ethnic groups. The craft is practised in Assam, Tripura and the North Eastern States, and in Kerala, Odisha, West Bengal and Tamil Nadu. Starch makes bamboo more attractive to microorganisms and rattan liable to fungi and insects; treatments include water leaching, smoking, boron salts and, for cane, curing in a hot oil bath.": {
    gu: "નેતર અને વાંસ હસ્તકલામાં વાંસ પર, એટલે કે કાષ્ઠમય, મજબૂત અને અસાધારણ ઝડપથી વધતા ઘાસ પર, અને નેતર પર, એટલે કે ચડતા નેતર-તાડની નક્કર, મજબૂત અને અત્યંત લવચીક દાંડી પર, કામ થાય છે. લોકો અનાદિ કાળથી વાંસમાંથી ઉપયોગી, સુશોભન માટેની અને ધાર્મિક વિધિઓની પણ વસ્તુઓ બનાવતા આવ્યા છે, અને ઉત્તર-પૂર્વ ભારતમાં વાંસની કારીગરી વંશીય જૂથોમાં લોકપ્રિય અને વ્યાપક છે. આ હસ્તકલા આસામ, ત્રિપુરા અને ઉત્તર-પૂર્વીય રાજ્યોમાં, તથા કેરળ, ઓડિશા, પશ્ચિમ બંગાળ અને તામિલનાડુમાં પ્રચલિત છે. સ્ટાર્ચને કારણે વાંસ સૂક્ષ્મજીવોને વધુ આકર્ષે છે અને નેતર પર ફૂગ અને જીવાતનું જોખમ રહે છે; ઉપચારોમાં પાણીથી નિક્ષાલન, ધુમાડો આપવો, બોરોન ક્ષારો અને, નેતર માટે, ગરમ તેલમાં ડુબાડીને પકવવું સામેલ છે.",
    kn: "ಬೆತ್ತ ಮತ್ತು ಬಿದಿರಿನ ಕರಕುಶಲ ಕಲೆಯಲ್ಲಿ ಬಿದಿರು ಮತ್ತು ಬೆತ್ತವನ್ನು ಬಳಸಿ ಕೆಲಸ ಮಾಡಲಾಗುತ್ತದೆ: ಬಿದಿರು ಮರದಂತಹ, ಗಟ್ಟಿಯಾದ ಮತ್ತು ಅಸಾಧಾರಣ ವೇಗದಲ್ಲಿ ಬೆಳೆಯುವ ಒಂದು ಹುಲ್ಲು; ಬೆತ್ತವು ಹಬ್ಬುವ ಬೆತ್ತದ ಬಳ್ಳಿ ತಾಳೆಗಳ ಘನವಾದ, ಗಟ್ಟಿಯಾದ ಮತ್ತು ಅತ್ಯಂತ ಬಾಗುವ ಕಾಂಡ. ಉಪಯುಕ್ತ ಮತ್ತು ಅಲಂಕಾರಿಕ ವಸ್ತುಗಳನ್ನು ಮಾತ್ರವಲ್ಲದೆ ವಿಧಿವಿಧಾನಗಳಿಗೆ ಸಂಬಂಧಿಸಿದ ವಸ್ತುಗಳನ್ನೂ ತಯಾರಿಸಲು ಜನರು ಅನಾದಿ ಕಾಲದಿಂದ ಬಿದಿರನ್ನು ಬಳಸುತ್ತಿದ್ದಾರೆ, ಮತ್ತು ಈಶಾನ್ಯ ಭಾರತದಲ್ಲಿ ಬಿದಿರಿನ ಕುಶಲಕಲೆ ಜನಾಂಗೀಯ ಗುಂಪುಗಳಲ್ಲಿ ಜನಪ್ರಿಯವೂ ವ್ಯಾಪಕವೂ ಆಗಿದೆ. ಈ ಕರಕುಶಲ ಕಲೆ ಅಸ್ಸಾಂ, ತ್ರಿಪುರ ಮತ್ತು ಈಶಾನ್ಯ ರಾಜ್ಯಗಳಲ್ಲಿ, ಹಾಗೂ ಕೇರಳ, ಒಡಿಶಾ, ಪಶ್ಚಿಮ ಬಂಗಾಳ ಮತ್ತು ತಮಿಳುನಾಡಿನಲ್ಲಿ ಆಚರಣೆಯಲ್ಲಿದೆ. ಪಿಷ್ಟದ ಕಾರಣ ಬಿದಿರು ಸೂಕ್ಷ್ಮಜೀವಿಗಳನ್ನು ಹೆಚ್ಚು ಆಕರ್ಷಿಸುತ್ತದೆ ಮತ್ತು ಬೆತ್ತದ ಬಳ್ಳಿ ಶಿಲೀಂಧ್ರಗಳು ಹಾಗೂ ಕೀಟಗಳ ಬಾಧೆಗೆ ಒಳಗಾಗುತ್ತದೆ; ಇವುಗಳ ಸಂಸ್ಕರಣೆಯಲ್ಲಿ ನೀರಿನಲ್ಲಿ ನೆನೆಸಿ ಸಾರ ತೆಗೆಯುವುದು, ಹೊಗೆ ಹಾಕುವುದು, ಬೋರಾನ್ ಲವಣಗಳು, ಮತ್ತು ಬೆತ್ತಕ್ಕೆ ಬಿಸಿ ಎಣ್ಣೆಯಲ್ಲಿ ಅದ್ದಿ ಹದಗೊಳಿಸುವುದು ಸೇರಿವೆ.",
    ks: "بید تہٕ بانس دستکٲری منٛز چھُ بانسس تہٕ بیدس پؠٹھ کٲم کرنہٕ یِوان۔ بانس چھُ اکھ لکڑی ہیو، مضبوط تہٕ غیر معمولی تیزی سان بڑن وول گاسہٕ، تہٕ بید چھُ کھسن وٲلین رتن تاڑن ہُنٛد ٹھوس، مضبوط تہٕ واریاہ لچکدار تنہٕ۔ لُکھ چھِ قدیم زمانہٕ پؠٹھٕ بانس استعمال کٔرِتھ کارآمد، آرٲیشی تہٕ رسمی چیزہٕ تہِ بناوان، تہٕ شمال مشرقی ہندوستانس منٛز چھےٚ بانسٕچ دستکٲری نسلی گروہن منٛز مقبول تہٕ وسیع۔ یہِ دستکٲری چھےٚ آسام، تری پورہ تہٕ شمال مشرقی ریاستن منٛز، تہٕ کیرالا، اوڈِشا، مغربی بنگال تہٕ تامل ناڈو منٛز کرنہٕ یِوان۔ نشاستہٕ کِنؠ چھُ بانس خوردبینی جاندارن خٲطرٕ زیٛادٕ پُرکشش بنان تہٕ رتنس چھُ فنگس تہٕ کیٛمن ہُنٛد خطرٕ روزان؛ امہِ کین علاجن منٛز چھِ پٲنس منٛز لیچنگ، دُہ دِنُن، بورون نوٗن تہٕ، بیدس خٲطرٕ، گرم تیٖلس منٛز پکاوُن شٲمل۔",
    ml: "മരത്തടിയുടെ സ്വഭാവമുള്ളതും ബലമുള്ളതും അസാധാരണ വേഗത്തിൽ വളരുന്നതുമായ ഒരു പുല്ലായ മുളയും, പടർന്നുകയറുന്ന പനവർഗ ചൂരൽവള്ളികളുടെ ഉറപ്പുള്ളതും ബലമുള്ളതും ഏറെ വഴക്കമുള്ളതുമായ തണ്ടായ ചൂരലുമാണ് ചൂരലും മുളയും കൊണ്ടുള്ള കരകൗശലത്തിലെ സാമഗ്രികൾ. ഉപയോഗപ്രദവും അലങ്കാരത്തിനുള്ളതും അനുഷ്ഠാനപരം പോലുമായ വസ്തുക്കൾ നിർമിക്കാൻ ആളുകൾ പണ്ടുമുതലേ മുള ഉപയോഗിച്ചുവരുന്നു; വടക്കു കിഴക്കൻ ഇന്ത്യയിലെ ജനവിഭാഗങ്ങൾക്കിടയിൽ മുളകൊണ്ടുള്ള കരവിരുത് ജനപ്രിയവും വ്യാപകവുമാണ്. ആസ്സാം, ത്രിപുര, വടക്കു കിഴക്കൻ സംസ്ഥാനങ്ങൾ എന്നിവിടങ്ങളിലും കേരളം, ഒഡീഷ, പശ്ചിമ ബംഗാൾ, തമിഴ്നാട് എന്നിവിടങ്ങളിലും ഈ കരകൗശലം പ്രചാരത്തിലുണ്ട്. അന്നജം മുളയെ സൂക്ഷ്മജീവികൾക്കു കൂടുതൽ ആകർഷകമാക്കുകയും ചൂരൽവള്ളിയെ പൂപ്പലുകൾക്കും കീടങ്ങൾക്കും എളുപ്പം വിധേയമാക്കുകയും ചെയ്യുന്നു; വെള്ളത്തിലിട്ട് സത്ത് ഒഴുക്കിക്കളയൽ, പുകകൊള്ളിക്കൽ, ബോറോൺ ലവണങ്ങൾ, ചൂരലിന്റെ കാര്യത്തിൽ ചൂടുള്ള എണ്ണയിൽ മുക്കി പാകപ്പെടുത്തൽ എന്നിവ സംസ്കരണ രീതികളിൽപ്പെടുന്നു.",
    mr: "वेत आणि बांबू हस्तकलेत बांबू — एक काष्ठमय, मजबूत आणि अपवादात्मक वेगाने वाढणारे गवत — आणि वेत — चढणाऱ्या वेत-ताडांचे भरीव, मजबूत आणि अतिशय लवचीक खोड — यांवर काम केले जाते. लोक अनादी काळापासून बांबूपासून उपयोगी, सजावटीच्या आणि अगदी धार्मिक विधींच्या वस्तू घडवत आले आहेत, आणि ईशान्य भारतात वांशिक गटांमध्ये बांबूची कारागिरी लोकप्रिय आणि व्यापक आहे. ही हस्तकला आसाम, त्रिपुरा आणि ईशान्येकडील राज्ये, तसेच केरळ, ओडिशा, पश्चिम बंगाल आणि तामिळनाडू येथे प्रचलित आहे. स्टार्चमुळे बांबू सूक्ष्मजीवांना अधिक आकर्षित करतो आणि वेताला बुरशी व कीटकांचा धोका असतो; यावरील उपचारांमध्ये पाण्यात भिजवून निक्षालन, धुरी देणे, बोरॉन क्षार आणि, वेतासाठी, गरम तेलात बुडवून पक्के करणे यांचा समावेश आहे.",
    or: "ବେତ ଏବଂ ବାଉଁଶ କାରୁଶିଳ୍ପରେ ବାଉଁଶ ଓ ବେତ ଉପରେ କାମ ହୁଏ। ବାଉଁଶ ଏକ କାଠିଆ, ମଜବୁତ ଏବଂ ଅସାଧାରଣ ଦ୍ରୁତ ଗତିରେ ବଢ଼ୁଥିବା ଘାସ, ଏବଂ ବେତ ହେଉଛି ଲତା ପରି ଚଢ଼ୁଥିବା ରତନ ତାଳର ନିରେଟ, ମଜବୁତ ଏବଂ ଅତ୍ୟନ୍ତ ନମନୀୟ କାଣ୍ଡ। ମଣିଷ ଅନାଦି କାଳରୁ ବାଉଁଶରେ ଉପଯୋଗୀ, ସାଜସଜ୍ଜା ଏବଂ ଏପରିକି ଧାର୍ମିକ ରୀତିନୀତି ସମ୍ବନ୍ଧୀୟ ବସ୍ତୁ ତିଆରି କରିଆସିଛି, ଏବଂ ଉତ୍ତର-ପୂର୍ବ ଭାରତର ଜନଗୋଷ୍ଠୀମାନଙ୍କ ମଧ୍ୟରେ ବାଉଁଶ କାରିଗରୀ ଲୋକପ୍ରିୟ ଓ ବ୍ୟାପକ। ଏହି କାରୁଶିଳ୍ପ ଆସାମ, ତ୍ରିପୁରା ଏବଂ ଉତ୍ତର-ପୂର୍ବ ରାଜ୍ୟଗୁଡ଼ିକରେ, ଏବଂ କେରଳ, ଓଡ଼ିଶା, ପଶ୍ଚିମବଙ୍ଗ ଓ ତାମିଲନାଡୁରେ ପ୍ରଚଳିତ। ଶ୍ୱେତସାର କାରଣରୁ ବାଉଁଶ ଅଣୁଜୀବଙ୍କୁ ଅଧିକ ଆକର୍ଷିତ କରେ ଏବଂ ରତନରେ କବକ ଓ କୀଟ ଲାଗିବାର ଆଶଙ୍କା ରହେ; ଏହାର ଉପଚାରରେ ପାଣିରେ ଧୋଇ ବାହାର କରିବା, ଧୂଆଁ ଦେବା, ବୋରନ ଲବଣ ଏବଂ ବେତ ପାଇଁ ଗରମ ତେଲରେ ବୁଡ଼ାଇ ଶୋଧନ କରିବା ଅନ୍ତର୍ଭୁକ୍ତ।",
    pa: "ਬੈਂਤ ਅਤੇ ਬਾਂਸ ਦੀ ਦਸਤਕਾਰੀ ਵਿੱਚ ਬਾਂਸ ਅਤੇ ਬੈਂਤ ’ਤੇ ਕੰਮ ਹੁੰਦਾ ਹੈ। ਬਾਂਸ ਇੱਕ ਲੱਕੜਨੁਮਾ, ਮਜ਼ਬੂਤ ਅਤੇ ਅਸਾਧਾਰਨ ਤੇਜ਼ੀ ਨਾਲ ਵਧਣ ਵਾਲਾ ਘਾਹ ਹੈ, ਅਤੇ ਬੈਂਤ ਵੇਲ ਵਾਂਗ ਚੜ੍ਹਨ ਵਾਲੇ ਰਤਨ ਤਾੜਾਂ ਦਾ ਠੋਸ, ਮਜ਼ਬੂਤ ਅਤੇ ਬਹੁਤ ਲਚਕੀਲਾ ਤਣਾ ਹੈ। ਲੋਕ ਮੁੱਢ-ਕਦੀਮ ਤੋਂ ਬਾਂਸ ਤੋਂ ਉਪਯੋਗੀ, ਸਜਾਵਟੀ ਅਤੇ ਇੱਥੋਂ ਤੱਕ ਕਿ ਰਸਮਾਂ ਨਾਲ ਜੁੜੀਆਂ ਵਸਤਾਂ ਵੀ ਬਣਾਉਂਦੇ ਆਏ ਹਨ, ਅਤੇ ਉੱਤਰ-ਪੂਰਬੀ ਭਾਰਤ ਦੇ ਨਸਲੀ ਸਮੂਹਾਂ ਵਿੱਚ ਬਾਂਸ ਦੀ ਕਾਰੀਗਰੀ ਹਰਮਨਪਿਆਰੀ ਅਤੇ ਵਿਆਪਕ ਹੈ। ਇਹ ਦਸਤਕਾਰੀ ਅਸਾਮ, ਤ੍ਰਿਪੁਰਾ ਅਤੇ ਉੱਤਰ-ਪੂਰਬੀ ਰਾਜਾਂ ਵਿੱਚ, ਅਤੇ ਕੇਰਲ, ਓਡੀਸ਼ਾ, ਪੱਛਮੀ ਬੰਗਾਲ ਅਤੇ ਤਾਮਿਲਨਾਡੂ ਵਿੱਚ ਕੀਤੀ ਜਾਂਦੀ ਹੈ। ਸਟਾਰਚ ਕਾਰਨ ਬਾਂਸ ਸੂਖਮ ਜੀਵਾਂ ਨੂੰ ਵਧੇਰੇ ਆਕਰਸ਼ਿਤ ਕਰਦਾ ਹੈ ਅਤੇ ਰਤਨ ਨੂੰ ਉੱਲੀ ਅਤੇ ਕੀੜਿਆਂ ਦਾ ਖ਼ਤਰਾ ਰਹਿੰਦਾ ਹੈ; ਇਨ੍ਹਾਂ ਦੇ ਉਪਚਾਰਾਂ ਵਿੱਚ ਪਾਣੀ ਵਿੱਚ ਨਿਥਾਰਨਾ, ਧੂੰਆਂ ਦੇਣਾ, ਬੋਰੋਨ ਲੂਣ ਅਤੇ, ਬੈਂਤ ਲਈ, ਗਰਮ ਤੇਲ ਵਿੱਚ ਡੁਬੋ ਕੇ ਪਕਾਉਣਾ ਸ਼ਾਮਲ ਹਨ।",
    sd: "بيد ۽ بانس جي دستڪاريءَ ۾ بانس ۽ بيد تي ڪم ٿئي ٿو. بانس هڪ ڪاٺ جهڙو، مضبوط ۽ غير معمولي تيزيءَ سان وڌندڙ گاهه آهي، ۽ بيد چڙهندڙ رتن کجين جو ٺوس، مضبوط ۽ تمام لچڪدار ٿڙ آهي. ماڻهو قديم زماني کان بانس مان ڪارائتيون، سينگار واريون ۽ ايستائين جو رسمن سان لاڳاپيل شيون به ٺاهيندا آيا آهن، ۽ اتر-اوڀر ڀارت جي نسلي گروهن ۾ بانس جي دستڪاري مقبول ۽ وسيع آهي. هيءَ دستڪاري آسام، تريپورا ۽ اتر اوڀر جي رياستن ۾، ۽ ڪيرالا، اوڙيشا، اولهه بنگال ۽ تامل ناڊو ۾ ڪئي وڃي ٿي. نشاستي جي ڪري بانس خوردبيني جاندارن لاءِ وڌيڪ ڪشش وارو ٿي پوي ٿو ۽ رتن کي ڦڦوندي ۽ جيتن جو خطرو رهي ٿو؛ انهن جي علاج ۾ پاڻيءَ سان ڌوئي ڪڍڻ، دونهون ڏيڻ، بوران جا لوڻ ۽، بيد لاءِ، گرم تيل ۾ ٻوڙي پچائڻ شامل آهن.",
    ta: "பிரம்பு மற்றும் மூங்கில் கைவினை, மரத்தன்மை கொண்ட, உறுதியான, விதிவிலக்கான வேகத்தில் வளரும் புல்லான மூங்கிலையும், ஏறி வளரும் பிரம்புக் கொடிப் பனைகளின் திடமான, உறுதியான, மிகுந்த நெகிழ்வுடைய தண்டான பிரம்பையும் கொண்டு செய்யப்படுகிறது. பயன்பாட்டுப் பொருட்கள், அலங்காரப் பொருட்கள், சடங்குப் பொருட்கள்கூட உருவாக்க, மக்கள் நினைவுக்கு எட்டாத காலம் முதல் மூங்கிலைப் பயன்படுத்தி வருகின்றனர்; வடகிழக்கு இந்தியாவில் இனக்குழுக்களிடையே மூங்கில் கைவினைத்திறன் பிரபலமாகவும் பரவலாகவும் உள்ளது. இந்தக் கைவினை அசாம், திரிபுரா, வடகிழக்கு மாநிலங்கள் ஆகியவற்றிலும், கேரளம், ஒடிசா, மேற்கு வங்காளம், தமிழ்நாடு ஆகியவற்றிலும் நடைமுறையில் உள்ளது. மாவுச்சத்து, மூங்கிலை நுண்ணுயிரிகளை அதிகம் ஈர்ப்பதாகவும், பிரம்புக் கொடியைப் பூஞ்சைகளுக்கும் பூச்சிகளுக்கும் இலக்காகக் கூடியதாகவும் ஆக்குகிறது; நீரில் ஊறவைத்துக் கரைத்தெடுத்தல், புகையூட்டல், போரான் உப்புகள், பிரம்புக்குச் சூடான எண்ணெய்க் குளியலில் பதப்படுத்துதல் ஆகியவை பதப்படுத்தும் முறைகளில் அடங்கும்.",
    te: "బెత్తం మరియు వెదురు హస్తకళలో వెదురుతోనూ బెత్తంతోనూ పని చేస్తారు. వెదురు కలప వంటి, దృఢమైన, అసాధారణంగా వేగంగా పెరిగే ఒక గడ్డి జాతి మొక్క; బెత్తం ఎగబాకే పేము తాటి జాతి మొక్కల గట్టి, దృఢమైన, బాగా వంగే కాండం. ప్రజలు అనాది కాలం నుండి వెదురుతో ఉపయోగకరమైన, అలంకరణ కోసమైన, ఆచార సంబంధమైన వస్తువులను కూడా తయారు చేస్తున్నారు; ఈశాన్య భారతదేశంలోని జాతి సమూహాలలో వెదురు హస్తకళా నైపుణ్యం ప్రజాదరణ పొంది విస్తృతంగా ఉంది. ఈ హస్తకళను అస్సాం, త్రిపుర, ఈశాన్య రాష్ట్రాలలోనూ, కేరళ, ఒడిషా, పశ్చిమ బెంగాల్, తమిళనాడులలోనూ ఆచరిస్తున్నారు. పిండిపదార్థం వల్ల వెదురు సూక్ష్మజీవులను ఎక్కువగా ఆకర్షిస్తుంది, పేముకు శిలీంధ్రాలు, కీటకాల బెడద ఉంటుంది; నీటిలో నానబెట్టడం, పొగ పెట్టడం, బోరాన్ లవణాలు, బెత్తానికైతే వేడి నూనెలో ముంచి పక్వం చేయడం వంటివి వీటికి చికిత్సలు.",
    ur: "بید اور بانس کی دستکاری میں بانس پر، جو ایک لکڑی دار، مضبوط اور غیر معمولی تیزی سے بڑھنے والی گھاس ہے، اور بید پر کام ہوتا ہے، جو بیل کی طرح چڑھنے والے رتن کے تاڑوں کا ٹھوس، مضبوط اور نہایت لچکدار تنا ہے۔ لوگ زمانۂ قدیم سے بانس سے کارآمد، آرائشی اور یہاں تک کہ رسومات سے متعلق اشیا بناتے آئے ہیں، اور شمال مشرقی ہندوستان کے نسلی گروہوں میں بانس کی دستکاری مقبول اور عام ہے۔ یہ دستکاری آسام، تریپورہ اور شمال مشرقی ریاستوں میں، اور کیرالا، اوڈیشہ، مغربی بنگال اور تامل ناڈو میں رائج ہے۔ نشاستے کی وجہ سے بانس خرد بینی جانداروں کو زیادہ اپنی طرف کھینچتا ہے اور رتن پر پھپھوندی اور کیڑوں کا خطرہ رہتا ہے؛ ان کے علاج میں پانی میں بھگو کر نتھارنا، دھواں دینا، بورون کے نمکیات اور، بید کے لیے، گرم تیل میں ڈبو کر پکانا شامل ہیں۔"
  },
  "Bareilly Cane & Bamboo Craft": {
    gu: "બરેલીની નેતર અને વાંસ હસ્તકલા",
    kn: "ಬರೇಲಿಯ ಬೆತ್ತ ಮತ್ತು ಬಿದಿರಿನ ಕರಕುಶಲ ಕಲೆ",
    ks: "بریلی بید تہٕ بانس دستکٲری",
    ml: "ബറേലി ചൂരലും മുളയും കൊണ്ടുള്ള കരകൗശലം",
    mr: "बरेलीची वेत आणि बांबू हस्तकला",
    or: "ବରେଲି ବେତ ଏବଂ ବାଉଁଶ କାରୁଶିଳ୍ପ",
    pa: "ਬਰੇਲੀ ਦੀ ਬੈਂਤ ਅਤੇ ਬਾਂਸ ਦੀ ਦਸਤਕਾਰੀ",
    sd: "بريلي جي بيد ۽ بانس جي دستڪاري",
    ta: "பரேலி பிரம்பு மற்றும் மூங்கில் கைவினை",
    te: "బరేలీ బెత్తం మరియు వెదురు హస్తకళ",
    ur: "بریلی کی بید اور بانس کی دستکاری"
  },
  "The GI application says that in Bareilly, Uttar Pradesh, cane and bamboo, and in one passage also wood, are the most commonly used materials for furniture and household items needed in daily life. The GI application makes the furniture frame of thick bamboo by heating, bending and joining (another passage says thick cane), finally rounded with thin processed cane called gola. The district administration calls Bareilly a production centre for cane (bans) furniture, and the GI journal text of December 2023 says nearly 1500 artisans are engaged in furniture work in Bareilly in bamboo, cane and wood. Bareilly Cane & Bamboo Craft, which the GI registry's record names Bareilly Furniture, is GI application 926, advertised in Geographical Indications Journal 187 and registered with certificate 639 on 16 April 2024.": {
    gu: "જીઆઈ અરજી કહે છે કે ઉત્તરપ્રદેશના બરેલીમાં રોજિંદા જીવનમાં જરૂરી ફર્નિચર અને ઘરવપરાશની વસ્તુઓ માટે નેતર અને વાંસ, અને એક અંશમાં લાકડું પણ, સૌથી વધુ વપરાતી સામગ્રી છે. જીઆઈ અરજી મુજબ ફર્નિચરનું માળખું જાડા વાંસને ગરમ કરીને, વાળીને અને જોડીને બનાવવામાં આવે છે (બીજો અંશ જાડું નેતર કહે છે), અને અંતે તેને ગોલા કહેવાતા પાતળા, પ્રક્રિયા કરેલા નેતર વડે ગોળાઈ આપવામાં આવે છે. જિલ્લા વહીવટી તંત્ર બરેલીને નેતર (બાંસ) ફર્નિચરનું ઉત્પાદન કેન્દ્ર ગણાવે છે, અને ડિસેમ્બર 2023ના જીઆઈ જર્નલનો પાઠ કહે છે કે બરેલીમાં લગભગ 1500 કારીગરો વાંસ, નેતર અને લાકડાના ફર્નિચરના કામમાં રોકાયેલા છે. બરેલીની નેતર અને વાંસ હસ્તકલા, જેને જીઆઈ રજિસ્ટ્રીનો અભિલેખ બરેલી ફર્નિચર નામ આપે છે, જીઆઈ અરજી 926 છે, જે ભૌગોલિક સંકેત જર્નલ 187માં જાહેર થઈ અને 16 એપ્રિલ, 2024ના રોજ પ્રમાણપત્ર 639 સાથે નોંધાઈ.",
    kn: "ಜಿಐ ಅರ್ಜಿಯ ಪ್ರಕಾರ, ಉತ್ತರ ಪ್ರದೇಶದ ಬರೇಲಿಯಲ್ಲಿ ದಿನನಿತ್ಯದ ಜೀವನಕ್ಕೆ ಬೇಕಾದ ಪೀಠೋಪಕರಣಗಳು ಮತ್ತು ಗೃಹೋಪಯೋಗಿ ವಸ್ತುಗಳಿಗೆ ಅತ್ಯಂತ ಸಾಮಾನ್ಯವಾಗಿ ಬಳಸುವ ಸಾಮಗ್ರಿಗಳು ಬೆತ್ತ ಮತ್ತು ಬಿದಿರು, ಹಾಗೂ ಒಂದು ಭಾಗದ ಪ್ರಕಾರ ಮರವೂ ಹೌದು. ಜಿಐ ಅರ್ಜಿಯ ಪ್ರಕಾರ ಪೀಠೋಪಕರಣದ ಚೌಕಟ್ಟನ್ನು ದಪ್ಪ ಬಿದಿರನ್ನು ಬಿಸಿ ಮಾಡಿ, ಬಾಗಿಸಿ ಮತ್ತು ಜೋಡಿಸಿ ತಯಾರಿಸಲಾಗುತ್ತದೆ (ಇನ್ನೊಂದು ಭಾಗ ದಪ್ಪ ಬೆತ್ತ ಎನ್ನುತ್ತದೆ), ಮತ್ತು ಕೊನೆಯಲ್ಲಿ ಗೋಲಾ ಎಂದು ಕರೆಯುವ ತೆಳುವಾದ ಸಂಸ್ಕರಿಸಿದ ಬೆತ್ತದಿಂದ ಅದಕ್ಕೆ ದುಂಡನೆಯ ರೂಪ ನೀಡಲಾಗುತ್ತದೆ. ಜಿಲ್ಲಾಡಳಿತವು ಬರೇಲಿಯನ್ನು ಬೆತ್ತದ (ಬಾಂಸ್) ಪೀಠೋಪಕರಣಗಳ ಉತ್ಪಾದನಾ ಕೇಂದ್ರ ಎಂದು ಕರೆಯುತ್ತದೆ, ಮತ್ತು ಡಿಸೆಂಬರ್ 2023ರ ಜಿಐ ಪತ್ರಿಕೆಯ ಪಠ್ಯದ ಪ್ರಕಾರ ಬರೇಲಿಯಲ್ಲಿ ಸುಮಾರು 1500 ಕುಶಲಕರ್ಮಿಗಳು ಬಿದಿರು, ಬೆತ್ತ ಮತ್ತು ಮರದ ಪೀಠೋಪಕರಣ ಕೆಲಸದಲ್ಲಿ ತೊಡಗಿದ್ದಾರೆ. ಜಿಐ ನೋಂದಣಿ ಕಚೇರಿಯ ದಾಖಲೆ ಬರೇಲಿ ಪೀಠೋಪಕರಣ ಎಂದು ಹೆಸರಿಸುವ ಬರೇಲಿಯ ಬೆತ್ತ ಮತ್ತು ಬಿದಿರಿನ ಕರಕುಶಲ ಕಲೆ, ಜಿಐ ಅರ್ಜಿ 926 ಆಗಿದೆ; ಇದನ್ನು ಭೌಗೋಳಿಕ ಸೂಚಕಗಳ ಪತ್ರಿಕೆ 187ರಲ್ಲಿ ಪ್ರಕಟಿಸಲಾಯಿತು ಮತ್ತು 16 ಏಪ್ರಿಲ್ 2024ರಂದು ಪ್ರಮಾಣಪತ್ರ 639ರೊಂದಿಗೆ ನೋಂದಾಯಿಸಲಾಯಿತು.",
    ks: "جی آئی درخواستہِ مطٲبق چھِ اُتر پردیشٕکِس بریلی منٛز روزمرہٕ زندگی منٛز ضروری فرنیچر تہٕ گھریلو سامانس خٲطرٕ بید تہٕ بانس، تہٕ أکِس اقتباسس منٛز لکڑی تہِ، سارِوٕے کھوتہٕ زیٛادٕ استعمال گژھن وٲلؠ مواد۔ جی آئی درخواستہِ مطٲبق چھُ فرنیچرُک ڈھانٛچہٕ مۄٹ بانس گرم کٔرِتھ، مۄڑِتھ تہٕ جوڑِتھ بناونہٕ یِوان (اکھ دوٚیِم اقتباس چھُ مۄٹ بید ونان)، تہٕ آخرس پؠٹھ چھُ یہِ باریک، پروسیس کرنہٕ آمٕتِس بیدس سٟتؠ گول کرنہٕ یِوان، یَتھ گولا ونان چھِ۔ ضِلہٕ انتظامیہ چھےٚ بریلی بید (بانس) فرنیچرُک پیداوٲری مرکز ونان، تہٕ دَسَمبَر 2023 کِس جی آئی جریدس منٛز درٕج متنس مطٲبق چھِ بریلی منٛز تقریباً 1500 دستکار بانس، بید تہٕ لکڑی ہٕنٛدِس فرنیچرس پؠٹھ کٲم کران۔ بریلی بید تہٕ بانس دستکٲری، یَتھ جی آئی رجسٹری ہٕنٛدِس ریکارڈس منٛز بریلی فرنیچر ناو دِنہٕ آمُت چھُ، چھےٚ جی آئی درخواست 926، یۄس جغرافیٲیی نشانہٕ جریدٕ 187 منٛز مشتہر کرنہٕ آیہِ تہٕ سرٹیفکیٹ 639 سٟتؠ 16 اپریل 2024 رجسٹر کرنہٕ آیہِ۔",
    ml: "ഉത്തർപ്രദേശിലെ ബറേലിയിൽ, ദൈനംദിന ജീവിതത്തിന് ആവശ്യമായ ഗൃഹോപകരണങ്ങൾക്കും വീട്ടുസാധനങ്ങൾക്കും ഏറ്റവും സാധാരണയായി ഉപയോഗിക്കുന്ന സാമഗ്രികൾ ചൂരലും മുളയും, ഒരു ഭാഗത്ത് തടിയും, ആണെന്ന് ജിഐ അപേക്ഷ പറയുന്നു. ജിഐ അപേക്ഷ പ്രകാരം ഗൃഹോപകരണങ്ങളുടെ ചട്ടക്കൂട് കട്ടിയുള്ള മുള ചൂടാക്കി വളച്ച് യോജിപ്പിച്ചാണ് നിർമിക്കുന്നത് (മറ്റൊരു ഭാഗം കട്ടിയുള്ള ചൂരൽ എന്നു പറയുന്നു), ഒടുവിൽ ഗോല എന്നു വിളിക്കുന്ന, സംസ്കരിച്ച നേർത്ത ചൂരൽകൊണ്ട് അതിനെ ഉരുട്ടിയെടുക്കുന്നു. ചൂരൽ (ബാൻസ്) ഗൃഹോപകരണങ്ങളുടെ ഒരു നിർമാണ കേന്ദ്രമായാണ് ജില്ലാ ഭരണകൂടം ബറേലിയെ വിശേഷിപ്പിക്കുന്നത്; 2023 ഡിസംബറിലെ ജിഐ ജേണൽ പാഠമനുസരിച്ച് ബറേലിയിൽ മുള, ചൂരൽ, തടി എന്നിവ കൊണ്ടുള്ള ഗൃഹോപകരണ നിർമാണത്തിൽ ഏകദേശം 1500 കരകൗശല കലാകാരന്മാർ ഏർപ്പെട്ടിരിക്കുന്നു. ജിഐ രജിസ്ട്രിയുടെ രേഖ ബറേലി ഫർണിച്ചർ എന്നു പേരിടുന്ന ബറേലി ചൂരലും മുളയും കൊണ്ടുള്ള കരകൗശലം ജിഐ അപേക്ഷ 926 ആണ്; ഭൗമസൂചികാ ജേണൽ 187-ൽ പരസ്യപ്പെടുത്തിയ ഇത് 2024 ഏപ്രിൽ 16-ന് സർട്ടിഫിക്കറ്റ് 639 പ്രകാരം രജിസ്റ്റർ ചെയ്തു.",
    mr: "जीआय अर्जानुसार बरेली, उत्तर प्रदेश येथे दैनंदिन जीवनात लागणाऱ्या फर्निचर आणि घरगुती वस्तूंसाठी वेत आणि बांबू, आणि एका उताऱ्यानुसार लाकूडही, हे सर्वाधिक वापरले जाणारे साहित्य आहे. जीआय अर्जानुसार फर्निचरची चौकट जाड बांबू तापवून, वाकवून आणि जोडून बनवली जाते (दुसऱ्या एका उताऱ्यात जाड वेत असे म्हटले आहे), आणि शेवटी गोला नावाच्या पातळ, प्रक्रिया केलेल्या वेताने तिला गोलाई दिली जाते. जिल्हा प्रशासन बरेलीला वेत (बांस) फर्निचरचे उत्पादन केंद्र म्हणते, आणि डिसेंबर 2023 च्या जीआय पत्रिकेतील मजकुरानुसार बरेलीत जवळपास 1500 कारागीर बांबू, वेत आणि लाकडाच्या फर्निचरच्या कामात गुंतलेले आहेत. बरेलीची वेत आणि बांबू हस्तकला, जिला जीआय नोंदणी कार्यालयाच्या नोंदीत बरेली फर्निचर असे नाव आहे, हा जीआय अर्ज क्रमांक 926 आहे; तो भौगोलिक मानांकन पत्रिका 187 मध्ये प्रसिद्ध झाला आणि 16 एप्रिल 2024 रोजी प्रमाणपत्र 639 सह नोंदणीकृत झाला.",
    or: "ଜିଆଇ ଆବେଦନ ଅନୁସାରେ ଉତ୍ତର ପ୍ରଦେଶର ବରେଲିରେ ଦୈନନ୍ଦିନ ଜୀବନରେ ଆବଶ୍ୟକ ଆସବାବପତ୍ର ଓ ଘରୋଇ ସାମଗ୍ରୀ ପାଇଁ ବେତ ଓ ବାଉଁଶ, ଏବଂ ଗୋଟିଏ ଅଂଶ ଅନୁସାରେ କାଠ ମଧ୍ୟ, ସବୁଠାରୁ ଅଧିକ ବ୍ୟବହୃତ ସାମଗ୍ରୀ। ଜିଆଇ ଆବେଦନ ଅନୁସାରେ ଆସବାବପତ୍ରର ଢାଞ୍ଚା ମୋଟା ବାଉଁଶକୁ ଗରମ କରି, ବଙ୍କା କରି ଓ ଯୋଡ଼ି ତିଆରି କରାଯାଏ (ଅନ୍ୟ ଏକ ଅଂଶରେ ମୋଟା ବେତ କୁହାଯାଇଛି), ଏବଂ ଶେଷରେ ଗୋଲା ନାମକ ପତଳା ପ୍ରକ୍ରିୟାକୃତ ବେତରେ ଏହାକୁ ଗୋଲାକାର କରାଯାଏ। ଜିଲ୍ଲା ପ୍ରଶାସନ ବରେଲିକୁ ବେତ (ବାଂସ) ଆସବାବପତ୍ରର ଉତ୍ପାଦନ କେନ୍ଦ୍ର ବୋଲି କହେ, ଏବଂ ଡିସେମ୍ବର 2023ର ଜିଆଇ ପତ୍ରିକାର ପାଠ ଅନୁସାରେ ବରେଲିରେ ପ୍ରାୟ 1500 ଜଣ କାରିଗର ବାଉଁଶ, ବେତ ଓ କାଠର ଆସବାବପତ୍ର କାମରେ ନିୟୋଜିତ। ବରେଲି ବେତ ଏବଂ ବାଉଁଶ କାରୁଶିଳ୍ପ, ଯାହାକୁ ଜିଆଇ ରେଜିଷ୍ଟ୍ରିର ଅଭିଲେଖ ‘ବରେଲି ଆସବାବପତ୍ର’ ନାମ ଦିଏ, ଜିଆଇ ଆବେଦନ 926, ଯାହା ଭୌଗୋଳିକ ସୂଚକ ପତ୍ରିକା 187ରେ ବିଜ୍ଞାପିତ ହୋଇଥିଲା ଏବଂ ଅପ୍ରେଲ 16, 2024ରେ ପ୍ରମାଣପତ୍ର 639 ସହିତ ପଞ୍ଜୀକୃତ ହୋଇଥିଲା।",
    pa: "ਜੀਆਈ ਅਰਜ਼ੀ ਕਹਿੰਦੀ ਹੈ ਕਿ ਉੱਤਰ ਪ੍ਰਦੇਸ਼ ਦੇ ਬਰੇਲੀ ਵਿੱਚ ਰੋਜ਼ਾਨਾ ਜੀਵਨ ਵਿੱਚ ਲੋੜੀਂਦੇ ਫ਼ਰਨੀਚਰ ਅਤੇ ਘਰੇਲੂ ਵਸਤਾਂ ਲਈ ਸਭ ਤੋਂ ਵੱਧ ਵਰਤੀ ਜਾਣ ਵਾਲੀ ਸਮੱਗਰੀ ਬੈਂਤ ਅਤੇ ਬਾਂਸ ਹੈ, ਅਤੇ ਇੱਕ ਅੰਸ਼ ਵਿੱਚ ਲੱਕੜ ਵੀ। ਜੀਆਈ ਅਰਜ਼ੀ ਅਨੁਸਾਰ ਫ਼ਰਨੀਚਰ ਦਾ ਢਾਂਚਾ ਮੋਟੇ ਬਾਂਸ ਨੂੰ ਗਰਮ ਕਰ ਕੇ, ਮੋੜ ਕੇ ਅਤੇ ਜੋੜ ਕੇ ਬਣਾਇਆ ਜਾਂਦਾ ਹੈ (ਇੱਕ ਹੋਰ ਅੰਸ਼ ਵਿੱਚ ਮੋਟਾ ਬੈਂਤ ਕਿਹਾ ਗਿਆ ਹੈ), ਅਤੇ ਅੰਤ ਵਿੱਚ ਉਸ ਨੂੰ ਗੋਲਾ ਕਹਾਉਣ ਵਾਲੇ ਪਤਲੇ, ਤਿਆਰ ਕੀਤੇ ਬੈਂਤ ਨਾਲ ਗੋਲਾਈ ਦਿੱਤੀ ਜਾਂਦੀ ਹੈ। ਜ਼ਿਲ੍ਹਾ ਪ੍ਰਸ਼ਾਸਨ ਬਰੇਲੀ ਨੂੰ ਬੈਂਤ (ਬਾਂਸ) ਦੇ ਫ਼ਰਨੀਚਰ ਦਾ ਉਤਪਾਦਨ ਕੇਂਦਰ ਦੱਸਦਾ ਹੈ, ਅਤੇ ਦਸੰਬਰ 2023 ਦੇ ਜੀਆਈ ਜਰਨਲ ਦੇ ਪਾਠ ਅਨੁਸਾਰ ਬਰੇਲੀ ਵਿੱਚ ਲਗਭਗ 1500 ਕਾਰੀਗਰ ਬਾਂਸ, ਬੈਂਤ ਅਤੇ ਲੱਕੜ ਦੇ ਫ਼ਰਨੀਚਰ ਦੇ ਕੰਮ ਵਿੱਚ ਲੱਗੇ ਹੋਏ ਹਨ। ਬਰੇਲੀ ਦੀ ਬੈਂਤ ਅਤੇ ਬਾਂਸ ਦੀ ਦਸਤਕਾਰੀ, ਜਿਸ ਨੂੰ ਜੀਆਈ ਰਜਿਸਟਰੀ ਦਾ ਰਿਕਾਰਡ ਬਰੇਲੀ ਫ਼ਰਨੀਚਰ ਨਾਂ ਦਿੰਦਾ ਹੈ, ਜੀਆਈ ਅਰਜ਼ੀ 926 ਹੈ, ਜਿਸ ਦਾ ਇਸ਼ਤਿਹਾਰ ਭੂਗੋਲਿਕ ਸੰਕੇਤ ਜਰਨਲ 187 ਵਿੱਚ ਛਪਿਆ ਅਤੇ ਜੋ 16 ਅਪ੍ਰੈਲ 2024 ਨੂੰ ਸਰਟੀਫ਼ਿਕੇਟ 639 ਨਾਲ ਰਜਿਸਟਰ ਹੋਈ।",
    sd: "جي آءِ درخواست موجب بريلي، اتر پرديش ۾ روزمره جي زندگيءَ ۾ گھربل فرنيچر ۽ گھريلو شين لاءِ سڀ کان وڌيڪ استعمال ٿيندڙ مواد بيد ۽ بانس آهن، ۽ هڪ اقتباس موجب ڪاٺ به. جي آءِ درخواست موجب فرنيچر جو ڍانچو ٿلهي بانس کي گرم ڪري، موڙي ۽ جوڙي ٺاهيو وڃي ٿو (هڪ ٻئي اقتباس ۾ ٿلهو بيد چيل آهي)، ۽ آخر ۾ گولا سڏجندڙ سنهي، تيار ڪيل بيد سان ان کي گولائي ڏني وڃي ٿي. ضلعي انتظاميه بريلي کي بيد (بانس) جي فرنيچر جو پيداواري مرڪز سڏي ٿي، ۽ ڊسمبر 2023 جي جي آءِ جرنل جي متن موجب بريلي ۾ لڳ ڀڳ 1500 ڪاريگر بانس، بيد ۽ ڪاٺ جي فرنيچر جي ڪم ۾ لڳل آهن. بريلي جي بيد ۽ بانس جي دستڪاري، جنهن کي جي آءِ رجسٽري جو رڪارڊ بريلي فرنيچر سڏي ٿو، جي آءِ درخواست 926 آهي، جيڪا جاگرافيائي نشانين جي جرنل 187 ۾ اشتهار طور شايع ٿي ۽ 2024 اپريل 16 تي سرٽيفڪيٽ 639 سان رجسٽر ٿي.",
    ta: "உத்தரப்பிரதேசத்தின் பரேலியில், அன்றாட வாழ்க்கைக்குத் தேவையான மரச்சாமான்களுக்கும் வீட்டு உபயோகப் பொருட்களுக்கும் மிகப் பொதுவாகப் பயன்படுத்தப்படும் மூலப்பொருட்கள் பிரம்பும் மூங்கிலும், ஒரு பத்தியில் மரமும் என்று ஜிஐ விண்ணப்பம் கூறுகிறது. ஜிஐ விண்ணப்பத்தின்படி, தடிமனான மூங்கிலைச் சூடாக்கி, வளைத்து, இணைத்து மரச்சாமானின் சட்டகம் செய்யப்படுகிறது (மற்றொரு பத்தி தடிமனான பிரம்பு என்கிறது); இறுதியில் கோலா எனப்படும், பதப்படுத்தப்பட்ட மெல்லிய பிரம்பால் அது வட்டமாக முடிக்கப்படுகிறது. மாவட்ட நிர்வாகம் பரேலியைப் பிரம்பு (பான்ஸ்) மரச்சாமான்களின் உற்பத்தி மையம் என்று குறிப்பிடுகிறது; டிசம்பர் 2023 ஜிஐ இதழின் உரை, பரேலியில் கிட்டத்தட்ட 1500 கைவினைஞர்கள் மூங்கில், பிரம்பு, மரம் ஆகியவற்றில் மரச்சாமான் பணியில் ஈடுபட்டுள்ளதாகக் கூறுகிறது. ஜிஐ பதிவகத்தின் பதிவு பரேலி மரச்சாமான்கள் எனப் பெயரிடும் பரேலி பிரம்பு மற்றும் மூங்கில் கைவினை, ஜிஐ விண்ணப்பம் 926 ஆகும்; இது புவிசார் குறியீடுகள் இதழ் 187-இல் விளம்பரப்படுத்தப்பட்டு, 16 ஏப்ரல், 2024 அன்று சான்றிதழ் 639 உடன் பதிவு செய்யப்பட்டது.",
    te: "జీఐ దరఖాస్తు ప్రకారం, ఉత్తర ప్రదేశ్‌లోని బరేలీలో దైనందిన జీవితానికి అవసరమైన ఫర్నిచర్, గృహోపకరణాల కోసం అత్యధికంగా వాడే పదార్థాలు బెత్తం, వెదురు; ఒక భాగంలో కలప కూడా. జీఐ దరఖాస్తు ప్రకారం ఫర్నిచర్ చట్రాన్ని మందపాటి వెదురును వేడి చేసి, వంచి, జోడించి తయారు చేస్తారు (మరొక భాగం మందపాటి బెత్తం అని చెబుతుంది); చివరగా గోలా అనే సన్నని, శుద్ధి చేసిన బెత్తంతో దానికి గుండ్రని రూపం ఇస్తారు. జిల్లా యంత్రాంగం బరేలీని బెత్తం (బాంస్) ఫర్నిచర్ ఉత్పత్తి కేంద్రంగా పేర్కొంటుంది; డిసెంబర్ 2023 నాటి జీఐ పత్రిక పాఠం ప్రకారం బరేలీలో దాదాపు 1500 మంది హస్తకళాకారులు వెదురు, బెత్తం, కలపతో ఫర్నిచర్ పనిలో నిమగ్నమై ఉన్నారు. జీఐ రిజిస్ట్రీ రికార్డు బరేలీ ఫర్నిచర్ అని పేర్కొనే బరేలీ బెత్తం మరియు వెదురు హస్తకళ జీఐ దరఖాస్తు 926; ఇది భౌగోళిక గుర్తింపుల పత్రిక 187లో ప్రకటించబడి, 16 ఏప్రిల్, 2024న సర్టిఫికెట్ 639తో నమోదైంది.",
    ur: "جی آئی کی درخواست کہتی ہے کہ بریلی، اتر پردیش میں روزمرہ زندگی میں درکار فرنیچر اور گھریلو اشیا کے لیے سب سے زیادہ استعمال ہونے والا مواد بید اور بانس ہیں، اور ایک اقتباس کے مطابق لکڑی بھی۔ جی آئی کی درخواست کے مطابق فرنیچر کا ڈھانچہ موٹے بانس کو گرم کر کے، موڑ کر اور جوڑ کر بنایا جاتا ہے (ایک اور اقتباس میں موٹا بید کہا گیا ہے)، اور آخر میں اسے گولا کہلانے والے پتلے، تیار کیے ہوئے بید سے گولائی دی جاتی ہے۔ ضلعی انتظامیہ بریلی کو بید (بانس) کے فرنیچر کی پیداوار کا مرکز کہتی ہے، اور دسمبر 2023 کے جی آئی جریدے کی عبارت کے مطابق بریلی میں تقریباً 1500 کاریگر بانس، بید اور لکڑی کے فرنیچر کے کام میں لگے ہیں۔ بریلی کی بید اور بانس کی دستکاری، جسے جی آئی رجسٹری کا ریکارڈ بریلی فرنیچر کا نام دیتا ہے، جی آئی کی درخواست 926 ہے، جس کا اشتہار جغرافیائی نشانات کے جریدے 187 میں شائع ہوا اور جو 16 اپریل 2024 کو سرٹیفکیٹ 639 کے ساتھ رجسٹر ہوئی۔"
  },
  "Uttarakhand Ringal Craft": {
    gu: "ઉત્તરાખંડની રિંગાલ હસ્તકલા",
    kn: "ಉತ್ತರಾಖಂಡದ ರಿಂಗಾಲ್ ಕರಕುಶಲ ಕಲೆ",
    ks: "اُتراکھنڈ رِنگال دستکٲری",
    ml: "ഉത്തരാഖണ്ഡ് റിംഗാൽ കരകൗശലം",
    mr: "उत्तराखंडची रिंगाल हस्तकला",
    or: "ଉତ୍ତରାଖଣ୍ଡ ରିଙ୍ଗାଲ କାରୁଶିଳ୍ପ",
    pa: "ਉਤਰਾਖੰਡ ਦੀ ਰਿੰਗਾਲ ਦਸਤਕਾਰੀ",
    sd: "اتراکنڊ جي رنگال دستڪاري",
    ta: "உத்தரகாண்ட் ரிங்கால் கைவினை",
    te: "ఉత్తరాఖండ్ రింగాల్ హస్తకళ",
    ur: "اتراکھنڈ کی رنگال دستکاری"
  },
  "The GI application describes ringal weaving as an age-old craft of Uttarakhand, in which a special species of dwarf ringal, a thin reed-like bamboo, is woven into baskets, bins, mats and other utility items. Its weavers are known as Rudiya or Rudia, whom Sundriyal and Sundriyal describe as mainly marginalised scheduled caste families, and the GI application names Chamoli, Bageshwar, Pithoragarh, Almora and Rudraprayag among the places where ringal weaving gives a livelihood. The GI application names four ringal species, and elsewhere five, and sources differ on which species is dev ringal and which weavers use most. Uttarakhand Ringal Craft is registered as a geographical indication under application 652, with certificate number 391 dated 14 September 2021.": {
    gu: "જીઆઈ અરજી રિંગાલ વણાટને ઉત્તરાખંડની એક સદીઓ જૂની હસ્તકલા તરીકે વર્ણવે છે, જેમાં ઠીંગણા રિંગાલની, એટલે કે બરુ જેવા પાતળા વાંસની, એક ખાસ પ્રજાતિમાંથી ટોપલીઓ, ટોપલા, સાદડીઓ અને ઉપયોગની અન્ય વસ્તુઓ ગૂંથવામાં આવે છે. તેના વણકરો રુડિયા અથવા રુડિઆ તરીકે ઓળખાય છે, જેમને સુંદરિયાલ અને સુંદરિયાલ મુખ્યત્વે હાંસિયામાં ધકેલાયેલા અનુસૂચિત જાતિના પરિવારો તરીકે વર્ણવે છે, અને જીઆઈ અરજી ચમોલી, બાગેશ્વર, પિથોરગઢ, અલમોડા અને રુદ્રપ્રયાગને એવાં સ્થળોમાં ગણાવે છે જ્યાં રિંગાલ વણાટ આજીવિકા આપે છે. જીઆઈ અરજી રિંગાલની ચાર પ્રજાતિઓનાં નામ આપે છે, અને અન્યત્ર પાંચનાં, અને કઈ પ્રજાતિ દેવ રિંગાલ છે અને વણકરો કઈ સૌથી વધુ વાપરે છે તે અંગે સ્રોતોમાં મતભેદ છે. ઉત્તરાખંડની રિંગાલ હસ્તકલા અરજી 652 હેઠળ ભૌગોલિક સંકેત તરીકે નોંધાયેલ છે, અને તેનું પ્રમાણપત્ર ક્રમાંક 391 છે, જેની તારીખ 14 સપ્ટેમ્બર, 2021 છે.",
    kn: "ಜಿಐ ಅರ್ಜಿಯು ರಿಂಗಾಲ್ ಹೆಣಿಗೆಯನ್ನು ಉತ್ತರಾಖಂಡದ ಒಂದು ಪುರಾತನ ಕರಕುಶಲ ಕಲೆ ಎಂದು ವರ್ಣಿಸುತ್ತದೆ; ಇದರಲ್ಲಿ, ಜೊಂಡಿನಂತಹ ತೆಳು ಬಿದಿರಾದ ಕುಬ್ಜ ರಿಂಗಾಲ್‌ನ ಒಂದು ವಿಶೇಷ ಪ್ರಭೇದದಿಂದ ಬುಟ್ಟಿಗಳು, ಡಬ್ಬಿಗಳು, ಚಾಪೆಗಳು ಮತ್ತು ಇತರ ಉಪಯುಕ್ತ ವಸ್ತುಗಳನ್ನು ಹೆಣೆಯಲಾಗುತ್ತದೆ. ಇದರ ಹೆಣೆಗಾರರನ್ನು ರುಡಿಯಾ ಎಂದು ಕರೆಯಲಾಗುತ್ತದೆ; ಸುಂದ್ರಿಯಾಲ್ ಮತ್ತು ಸುಂದ್ರಿಯಾಲ್ ಅವರು ಇವರನ್ನು ಮುಖ್ಯವಾಗಿ ಅಂಚಿಗೆ ತಳ್ಳಲ್ಪಟ್ಟ ಪರಿಶಿಷ್ಟ ಜಾತಿಯ ಕುಟುಂಬಗಳು ಎಂದು ವರ್ಣಿಸುತ್ತಾರೆ, ಮತ್ತು ರಿಂಗಾಲ್ ಹೆಣಿಗೆ ಜೀವನೋಪಾಯ ಒದಗಿಸುವ ಸ್ಥಳಗಳಲ್ಲಿ ಚಮೋಲಿ, ಬಾಗೇಶ್ವರ್, ಪಿಥೋರಾಗಢ್, ಅಲ್ಮೋರ ಮತ್ತು ರುದ್ರಪ್ರಯಾಗವನ್ನು ಜಿಐ ಅರ್ಜಿ ಹೆಸರಿಸುತ್ತದೆ. ಜಿಐ ಅರ್ಜಿಯು ರಿಂಗಾಲ್‌ನ ನಾಲ್ಕು ಪ್ರಭೇದಗಳನ್ನು, ಮತ್ತು ಇನ್ನೊಂದೆಡೆ ಐದನ್ನು ಹೆಸರಿಸುತ್ತದೆ, ಮತ್ತು ಯಾವ ಪ್ರಭೇದ ದೇವ್ ರಿಂಗಾಲ್ ಹಾಗೂ ಹೆಣೆಗಾರರು ಯಾವುದನ್ನು ಹೆಚ್ಚು ಬಳಸುತ್ತಾರೆ ಎಂಬ ಬಗ್ಗೆ ಮೂಲಗಳಲ್ಲಿ ಭಿನ್ನಾಭಿಪ್ರಾಯವಿದೆ. ಉತ್ತರಾಖಂಡದ ರಿಂಗಾಲ್ ಕರಕುಶಲ ಕಲೆಯನ್ನು ಅರ್ಜಿ 652ರ ಅಡಿಯಲ್ಲಿ ಭೌಗೋಳಿಕ ಸೂಚಕವಾಗಿ ನೋಂದಾಯಿಸಲಾಗಿದೆ; ಇದರ ಪ್ರಮಾಣಪತ್ರ ಸಂಖ್ಯೆ 391, ದಿನಾಂಕ 14 ಸೆಪ್ಟೆಂಬರ್ 2021.",
    ks: "جی آئی درخواستہِ مطٲبق چھُ رِنگالہٕ وۄنُن اُتراکھنڈٕچ اکھ قدیم دستکٲری، یتھ منٛز بونا رِنگالٕکِس أکِس خاص قسمس سٟتؠ، یُس نَے ہیو اکھ باریک بانس چھُ، ٹوکریہِ، ڈلیہِ، چٹایہِ تہٕ بییہِ کارآمد چیزہٕ وۄننہٕ یِوان چھےٚ۔ امِکؠ وۄوُر چھِ رُڑیا ناوٕ سٟتؠ زاننہٕ یِوان، یِمن سُندریال تہٕ سُندریال خاص کر حاشیہِ پؠٹھ روزن وٲلؠ درج فہرست ذاتن ہٕنٛدؠ خاندان ونان چھِ، تہٕ جی آئی درخواست چھےٚ چمولی، باگیشور، پِتھوراگڑھ، المورا تہٕ رُدراپرَٛیاگ تِمن جاین منٛز شمار کران یتہِ رِنگالہٕ وۄنُن روزگار دِوان چھُ۔ جی آئی درخواستہِ منٛز چھِ رِنگالٕکین ژورن قسمن ہٕنٛدؠ ناو، تہٕ بییہِ اکہِ جایہِ پانٛژن ہٕنٛدؠ، تہٕ ماخذن منٛز چھُ امہِ پؠٹھ اختلاف زِ کُس قسم چھُ دیو رِنگال تہٕ وۄوُر کُس قسم سارِوٕے کھوتہٕ زیٛادٕ استعمال کران چھِ۔ اُتراکھنڈ رِنگال دستکٲری چھےٚ درخواست 652 تحت جغرافیٲیی نشانہٕ کِس طور رجسٹر کرنہٕ آمٕژ، تہٕ امیُک سرٹیفکیٹ نمبر چھُ 391، تٲریخ 14 سَتَمبَر 2021۔",
    ml: "റിംഗാൽ നെയ്ത്തിനെ ഉത്തരാഖണ്ഡിലെ പുരാതനമായ ഒരു കരകൗശലമായാണ് ജിഐ അപേക്ഷ വിവരിക്കുന്നത്; ഈറ്റപോലെ നേർത്ത ഒരു മുളയായ കുള്ളൻ റിംഗാലിന്റെ ഒരു പ്രത്യേക ഇനം കൊണ്ട് കുട്ടകൾ, സംഭരണക്കുട്ടകൾ, പായകൾ, മറ്റ് ഉപയോഗവസ്തുക്കൾ എന്നിവ ഇതിൽ നെയ്തെടുക്കുന്നു. ഇതിലെ നെയ്ത്തുകാർ റുഡിയ എന്നറിയപ്പെടുന്നു; പ്രധാനമായും പാർശ്വവൽക്കരിക്കപ്പെട്ട പട്ടികജാതി കുടുംബങ്ങളായാണ് സുന്ദ്രിയാലും സുന്ദ്രിയാലും അവരെ വിവരിക്കുന്നത്; റിംഗാൽ നെയ്ത്ത് ഉപജീവനം നൽകുന്ന സ്ഥലങ്ങളിൽ ചമോലി, ബാഗേശ്വർ, പിഥോറാഗഢ്, അൽമോറ, രുദ്രപ്രയാഗ് എന്നിവയെ ജിഐ അപേക്ഷ എടുത്തുപറയുന്നു. ജിഐ അപേക്ഷ റിംഗാലിന്റെ നാല് ഇനങ്ങളുടെ പേരു നൽകുന്നു, മറ്റൊരിടത്ത് അഞ്ചിന്റെയും; ഏത് ഇനമാണ് ദേവ് റിംഗാൽ എന്നതിലും നെയ്ത്തുകാർ ഏറ്റവുമധികം ഉപയോഗിക്കുന്നത് ഏതാണെന്നതിലും ഉറവിടങ്ങൾ ഭിന്നാഭിപ്രായത്തിലാണ്. ഉത്തരാഖണ്ഡ് റിംഗാൽ കരകൗശലം അപേക്ഷ 652 പ്രകാരം ഭൗമസൂചികയായി രജിസ്റ്റർ ചെയ്തിട്ടുണ്ട്; 2021 സെപ്റ്റംബർ 14 തീയതിയിലുള്ള 391-ാം നമ്പർ സർട്ടിഫിക്കറ്റാണ് ഇതിനുള്ളത്.",
    mr: "जीआय अर्जात रिंगाल विणकाम ही उत्तराखंडची एक प्राचीन हस्तकला असल्याचे वर्णन आहे; त्यात बुटक्या रिंगालची — लव्हाळ्यासारख्या पातळ बांबूची — एक विशेष प्रजाती टोपल्या, कणग्या, चटया आणि इतर उपयोगी वस्तूंमध्ये विणली जाते. तिचे विणकर रुडिया म्हणून ओळखले जातात; सुंदरियाल आणि सुंदरियाल त्यांचे वर्णन मुख्यतः उपेक्षित अनुसूचित जातीतील कुटुंबे असे करतात, आणि जीआय अर्जात रिंगाल विणकामातून उपजीविका मिळणाऱ्या ठिकाणांमध्ये चमोली, बागेश्वर, पिथोरागढ, अलमोडा आणि रुद्रप्रयाग यांचा उल्लेख आहे. जीआय अर्जात रिंगालच्या चार प्रजातींची नावे आहेत, आणि अन्यत्र पाच, आणि देव रिंगाल कोणती प्रजाती आहे आणि विणकर कोणती सर्वाधिक वापरतात याबाबत स्रोतांमध्ये मतभेद आहेत. उत्तराखंडची रिंगाल हस्तकला अर्ज क्रमांक 652 अंतर्गत भौगोलिक मानांकन म्हणून नोंदणीकृत आहे; तिच्या प्रमाणपत्राचा क्रमांक 391 असून त्यावर 14 सप्टेंबर 2021 ही तारीख आहे.",
    or: "ଜିଆଇ ଆବେଦନ ରିଙ୍ଗାଲ ବୁଣାକୁ ଉତ୍ତରାଖଣ୍ଡର ଏକ ପ୍ରାଚୀନ କାରୁଶିଳ୍ପ ବୋଲି ବର୍ଣ୍ଣନା କରେ, ଯେଉଁଥିରେ ବାମନ ରିଙ୍ଗାଲର ଏକ ବିଶେଷ ପ୍ରଜାତି, ଅର୍ଥାତ୍ ନଳ ପରି ପତଳା ଏକ ବାଉଁଶ, ଦ୍ୱାରା ଟୋକେଇ, ପାତ୍ର, ମସିଣା ଓ ଅନ୍ୟାନ୍ୟ ଉପଯୋଗୀ ସାମଗ୍ରୀ ବୁଣାଯାଏ। ଏହାର ବୁଣାକାରମାନଙ୍କୁ ରୁଡ଼ିୟା ବା ରୁଡ଼ିଆ କୁହାଯାଏ, ଯେଉଁମାନଙ୍କୁ ସୁନ୍ଦରିୟାଲ ଓ ସୁନ୍ଦରିୟାଲ ମୁଖ୍ୟତଃ ଅବହେଳିତ ଅନୁସୂଚିତ ଜାତି ପରିବାର ବୋଲି ବର୍ଣ୍ଣନା କରନ୍ତି, ଏବଂ ଜିଆଇ ଆବେଦନ ଚମୋଲି, ବାଗେଶ୍ୱର, ପିଥୋରାଗଡ଼, ଆଲମୋଡ଼ା ଓ ରୁଦ୍ରପ୍ରୟାଗକୁ ସେହି ସ୍ଥାନଗୁଡ଼ିକ ମଧ୍ୟରେ ଗଣେ ଯେଉଁଠାରେ ରିଙ୍ଗାଲ ବୁଣା ଜୀବିକା ଯୋଗାଏ। ଜିଆଇ ଆବେଦନ ରିଙ୍ଗାଲର ଚାରୋଟି ପ୍ରଜାତିର ନାମ ଦିଏ, ଏବଂ ଅନ୍ୟ ଏକ ସ୍ଥାନରେ ପାଞ୍ଚଟିର, ଏବଂ କେଉଁ ପ୍ରଜାତି ଦେବ ରିଙ୍ଗାଲ ଓ ବୁଣାକାରମାନେ କେଉଁଟିକୁ ସବୁଠାରୁ ଅଧିକ ବ୍ୟବହାର କରନ୍ତି, ସେ ବିଷୟରେ ଉତ୍ସଗୁଡ଼ିକ ମଧ୍ୟରେ ମତଭେଦ ଅଛି। ଉତ୍ତରାଖଣ୍ଡ ରିଙ୍ଗାଲ କାରୁଶିଳ୍ପ ଆବେଦନ 652 ଅଧୀନରେ ଭୌଗୋଳିକ ସୂଚକ ଭାବରେ ପଞ୍ଜୀକୃତ, ପ୍ରମାଣପତ୍ର ସଂଖ୍ୟା 391 ସହିତ, ଯାହାର ତାରିଖ ସେପ୍ଟେମ୍ବର 14, 2021।",
    pa: "ਜੀਆਈ ਅਰਜ਼ੀ ਰਿੰਗਾਲ ਦੀ ਬੁਣਾਈ ਨੂੰ ਉਤਰਾਖੰਡ ਦੀ ਇੱਕ ਸਦੀਆਂ ਪੁਰਾਣੀ ਦਸਤਕਾਰੀ ਦੱਸਦੀ ਹੈ, ਜਿਸ ਵਿੱਚ ਬੌਣੇ ਰਿੰਗਾਲ ਦੀ ਇੱਕ ਖ਼ਾਸ ਪ੍ਰਜਾਤੀ ਤੋਂ, ਜੋ ਕਾਨੇ ਵਰਗਾ ਪਤਲਾ ਬਾਂਸ ਹੈ, ਟੋਕਰੀਆਂ, ਡੱਬੇ, ਚਟਾਈਆਂ ਅਤੇ ਵਰਤੋਂ ਦੀਆਂ ਹੋਰ ਵਸਤਾਂ ਬੁਣੀਆਂ ਜਾਂਦੀਆਂ ਹਨ। ਇਸ ਦੇ ਬੁਣਕਰ ਰੁੜੀਆ ਕਹਾਉਂਦੇ ਹਨ, ਜਿਨ੍ਹਾਂ ਨੂੰ ਸੁੰਦਰਿਆਲ ਅਤੇ ਸੁੰਦਰਿਆਲ ਮੁੱਖ ਤੌਰ ’ਤੇ ਹਾਸ਼ੀਏ ’ਤੇ ਧੱਕੇ ਅਨੁਸੂਚਿਤ ਜਾਤੀ ਦੇ ਪਰਿਵਾਰ ਦੱਸਦੇ ਹਨ, ਅਤੇ ਜੀਆਈ ਅਰਜ਼ੀ ਚਮੋਲੀ, ਬਾਗੇਸ਼ਵਰ, ਪਿਥੌਰਾਗੜ੍ਹ, ਅਲਮੋੜਾ ਅਤੇ ਰੁਦਰਪ੍ਰਯਾਗ ਨੂੰ ਉਨ੍ਹਾਂ ਥਾਵਾਂ ਵਿੱਚ ਗਿਣਦੀ ਹੈ ਜਿੱਥੇ ਰਿੰਗਾਲ ਦੀ ਬੁਣਾਈ ਨਾਲ ਰੋਜ਼ੀ-ਰੋਟੀ ਚੱਲਦੀ ਹੈ। ਜੀਆਈ ਅਰਜ਼ੀ ਰਿੰਗਾਲ ਦੀਆਂ ਚਾਰ ਪ੍ਰਜਾਤੀਆਂ ਦੇ ਨਾਂ ਦਿੰਦੀ ਹੈ, ਅਤੇ ਇੱਕ ਹੋਰ ਥਾਂ ਪੰਜ ਦੇ, ਅਤੇ ਸਰੋਤਾਂ ਵਿੱਚ ਇਸ ਬਾਰੇ ਮਤਭੇਦ ਹੈ ਕਿ ਕਿਹੜੀ ਪ੍ਰਜਾਤੀ ਦੇਵ ਰਿੰਗਾਲ ਹੈ ਅਤੇ ਬੁਣਕਰ ਸਭ ਤੋਂ ਵੱਧ ਕਿਸ ਦੀ ਵਰਤੋਂ ਕਰਦੇ ਹਨ। ਉਤਰਾਖੰਡ ਦੀ ਰਿੰਗਾਲ ਦਸਤਕਾਰੀ ਅਰਜ਼ੀ 652 ਅਧੀਨ ਭੂਗੋਲਿਕ ਸੰਕੇਤ ਵਜੋਂ ਰਜਿਸਟਰਡ ਹੈ, ਅਤੇ ਇਸ ਦਾ ਸਰਟੀਫ਼ਿਕੇਟ ਨੰਬਰ 391 ਹੈ, ਜਿਸ ’ਤੇ 14 ਸਤੰਬਰ 2021 ਦੀ ਤਾਰੀਖ਼ ਹੈ।",
    sd: "جي آءِ درخواست رنگال جي اڻت کي اتراکنڊ جي هڪ صدين پراڻي دستڪاري ٻڌائي ٿي، جنهن ۾ ننڍي قد واري رنگال جي هڪ خاص قسم مان، جيڪو ڪاني جهڙو سنهو بانس آهي، ٽوڪريون، ڊٻا، تڏا ۽ ٻيون ڪارائتيون شيون اڻيون وڃن ٿيون. ان جا اڻندڙ روڙيا سڏجن ٿا، جن کي سندريال ۽ سندريال خاص طور پوئتي ڌڪيل شيڊولڊ ذاتين جا خاندان ٻڌائين ٿا، ۽ جي آءِ درخواست چمولي، باگيشور، پٿوراڳڙهه، الموڙا ۽ رودرپرياگ کي انهن جاين ۾ ڳڻائي ٿي جتي رنگال جي اڻت روزگار ڏئي ٿي. جي آءِ درخواست رنگال جي چئن قسمن جا نالا ڏئي ٿي، ۽ ٻئي هنڌ پنجن جا، ۽ ذريعن ۾ ان ڳالهه تي اختلاف آهي ته ڪهڙو قسم ديو رنگال آهي ۽ اڻندڙ ڪهڙو قسم سڀ کان وڌيڪ استعمال ڪن ٿا. اتراکنڊ جي رنگال دستڪاري درخواست 652 تحت جاگرافيائي نشانيءَ طور رجسٽر ٿيل آهي، جنهن جو سرٽيفڪيٽ نمبر 391 آهي ۽ ان تي 2021 سيپٽمبر 14 جي تاريخ آهي.",
    ta: "ரிங்கால் நெசவை உத்தரகாண்டின் தொன்மையான ஒரு கைவினை என்று ஜிஐ விண்ணப்பம் விவரிக்கிறது; இதில், நாணல் போன்ற மெல்லிய மூங்கிலான குள்ள ரிங்காலின் ஒரு சிறப்பு இனம், கூடைகள், கலன்கள், பாய்கள், பிற பயன்பாட்டுப் பொருட்களாகப் பின்னப்படுகிறது. இதன் நெசவாளர்கள் ருடியா என்று அழைக்கப்படுகின்றனர்; சுந்தரியாலும் சுந்தரியாலும் இவர்களை முதன்மையாக விளிம்புநிலையில் உள்ள பட்டியல் சாதிக் குடும்பங்கள் என்று விவரிக்கின்றனர்; ரிங்கால் நெசவு வாழ்வாதாரம் அளிக்கும் இடங்களில் சமோலி, பாகேஸ்வர், பிதௌரகட், அல்மோரா, ருத்திரபிரயாகை ஆகியவற்றை ஜிஐ விண்ணப்பம் பெயரிடுகிறது. ஜிஐ விண்ணப்பம் நான்கு ரிங்கால் இனங்களைப் பெயரிடுகிறது, வேறோர் இடத்தில் ஐந்தைப் பெயரிடுகிறது; எந்த இனம் தேவ் ரிங்கால், நெசவாளர்கள் எதை அதிகம் பயன்படுத்துகின்றனர் என்பதில் மூலங்கள் வேறுபடுகின்றன. உத்தரகாண்ட் ரிங்கால் கைவினை, விண்ணப்பம் 652-இன் கீழ் புவிசார் குறியீடாகப் பதிவு செய்யப்பட்டுள்ளது; இதன் சான்றிதழ் எண் 391, தேதி 14 செப்டம்பர், 2021.",
    te: "జీఐ దరఖాస్తు రింగాల్ అల్లికను ఉత్తరాఖండ్‌కు చెందిన ఒక పురాతన హస్తకళగా వర్ణిస్తుంది; ఇందులో రెల్లు వంటి సన్నని వెదురు అయిన పొట్టి రింగాల్‌కు చెందిన ఒక ప్రత్యేక జాతితో బుట్టలు, తొట్లు, చాపలు, ఇతర ఉపయోగకరమైన వస్తువులను అల్లుతారు. దీని అల్లికదారులను రుడియా అని పిలుస్తారు; సుందరియాల్, సుందరియాల్ వారిని ప్రధానంగా అట్టడుగున ఉన్న షెడ్యూల్డ్ కులాల కుటుంబాలుగా వర్ణించారు; రింగాల్ అల్లిక జీవనోపాధిని ఇచ్చే ప్రదేశాలలో చమోలి, బాగేశ్వర్, పితోరాగఢ్, అల్మోరా, రుద్రప్రయాగలను జీఐ దరఖాస్తు పేర్కొంటుంది. జీఐ దరఖాస్తు ఒకచోట నాలుగు రింగాల్ జాతులను, మరోచోట ఐదు జాతులను పేర్కొంటుంది; ఏ జాతి దేవ్ రింగాల్, అల్లికదారులు దేనిని ఎక్కువగా వాడతారు అనే విషయంలో మూలాల మధ్య భేదాలు ఉన్నాయి. ఉత్తరాఖండ్ రింగాల్ హస్తకళ దరఖాస్తు 652 కింద భౌగోళిక గుర్తింపుగా నమోదైంది; దీని సర్టిఫికెట్ సంఖ్య 391, తేదీ 14 సెప్టెంబర్, 2021.",
    ur: "جی آئی کی درخواست رنگال کی بُنائی کو اتراکھنڈ کی ایک صدیوں پرانی دستکاری بتاتی ہے، جس میں بونے رنگال کی ایک خاص قسم سے، جو سرکنڈے جیسا پتلا بانس ہے، ٹوکریاں، ڈلیاں، چٹائیاں اور کام کی دوسری اشیا بُنی جاتی ہیں۔ اس کے بنکر رُڑیا کہلاتے ہیں، جنہیں سندریال اور سندریال زیادہ تر حاشیے پر رہنے والے درج فہرست ذات کے خاندان بتاتے ہیں، اور جی آئی کی درخواست چمولی، باگیشور، پتھورا گڑھ، الموڑا اور رودر پریاگ کو ان مقامات میں گنواتی ہے جہاں رنگال کی بُنائی سے روزی چلتی ہے۔ جی آئی کی درخواست رنگال کی چار اقسام کے نام دیتی ہے، اور ایک اور جگہ پانچ کے، اور ماخذوں میں اس پر اختلاف ہے کہ کون سی قسم دیو رنگال ہے اور بنکر سب سے زیادہ کون سی استعمال کرتے ہیں۔ اتراکھنڈ کی رنگال دستکاری درخواست 652 کے تحت جغرافیائی نشان کے طور پر رجسٹر ہے، اور اس کا سرٹیفکیٹ نمبر 391 ہے، جس پر 14 ستمبر 2021 کی تاریخ درج ہے۔"
  },
  "Bamboo Root Carving": {
    gu: "વાંસનાં મૂળ પર કોતરણી",
    kn: "ಬಿದಿರಿನ ಬೇರಿನ ಕೆತ್ತನೆ",
    ks: "بانس مول نقاشی",
    ml: "മുളവേരിലെ കൊത്തുപണി",
    mr: "बांबूच्या मुळांवरील कोरीवकाम",
    or: "ବାଉଁଶ ମୂଳ ଖୋଦେଇ",
    pa: "ਬਾਂਸ ਦੀ ਜੜ੍ਹ ’ਤੇ ਨੱਕਾਸ਼ੀ",
    sd: "بانس جي پاڙ تي نقاشي",
    ta: "மூங்கில் வேர்ச் செதுக்குதல்",
    te: "వెదురు వేరు చెక్కడపు పని",
    ur: "بانس کی جڑ پر کندہ کاری"
  },
  "A bamboo is a grass: its bundles lie scattered through it in the monocotyledon’s way and run lengthwise, and most culms grow no further after their first year. Tripura’s root carvers work mostly with barak, digging the root that remains out of the soil with spades, hoes and axes once the bamboo above has been cut and sold. From it, a carver says, they carve all the gods and goddesses that exist. They use only mature bamboo, at least 3 years old, because younger bamboo may crack, decay or be damaged by insects. And roots are growing scarce, the carvers say, as bamboo forests are cleared to plant highly profitable rubber.": {
    gu: "વાંસ એક ઘાસ છે: એકદળી વનસ્પતિની રીતે તેના વાહિપુલો આખા થડમાં વિખેરાયેલા હોય છે અને લંબાઈમાં ચાલે છે, અને મોટા ભાગના સાંઠા પહેલા વર્ષ પછી વધુ વધતા નથી. ત્રિપુરાના મૂળ પર કોતરણી કરનારા મોટે ભાગે બરાક પર કામ કરે છે: ઉપરનો વાંસ કાપીને વેચાઈ જાય પછી તેઓ બાકી રહેલું મૂળ પાવડા, કોદાળી અને કુહાડી વડે જમીનમાંથી ખોદી કાઢે છે. એક કોતરણીકાર કહે છે કે તેમાંથી તેઓ જેટલાં છે તે બધાં દેવી-દેવતાઓ કોતરે છે. તેઓ ફક્ત પરિપક્વ વાંસ જ વાપરે છે, જે ઓછામાં ઓછો 3 વર્ષ જૂનો હોય, કારણ કે નાની ઉંમરનો વાંસ ફાટી શકે, સડી શકે કે જીવાતથી નુકસાન પામી શકે. અને કોતરણીકારો કહે છે કે મૂળ દુર્લભ બની રહ્યાં છે, કારણ કે ભારે નફાકારક રબરનું વાવેતર કરવા માટે વાંસનાં જંગલો સાફ કરવામાં આવી રહ્યાં છે.",
    kn: "ಬಿದಿರು ಒಂದು ಹುಲ್ಲು: ಏಕದಳ ಸಸ್ಯಗಳ ರೀತಿಯಲ್ಲೇ ಇದರ ನಾಳಕಟ್ಟುಗಳು ಇದರಾದ್ಯಂತ ಚದುರಿಕೊಂಡಿದ್ದು ಉದ್ದಕ್ಕೂ ಸಾಗುತ್ತವೆ, ಮತ್ತು ಹೆಚ್ಚಿನ ಕಾಂಡಗಳು ತಮ್ಮ ಮೊದಲ ವರ್ಷದ ನಂತರ ಮತ್ತಷ್ಟು ಬೆಳೆಯುವುದಿಲ್ಲ. ತ್ರಿಪುರದ ಬೇರು ಕೆತ್ತನೆಗಾರರು ಹೆಚ್ಚಾಗಿ ಬರಾಕ್‌ನೊಂದಿಗೆ ಕೆಲಸ ಮಾಡುತ್ತಾರೆ; ಮೇಲಿನ ಬಿದಿರನ್ನು ಕತ್ತರಿಸಿ ಮಾರಿದ ನಂತರ ಉಳಿಯುವ ಬೇರನ್ನು ಅವರು ಸಲಿಕೆ, ಗುದ್ದಲಿ ಮತ್ತು ಕೊಡಲಿಗಳಿಂದ ಮಣ್ಣಿನಿಂದ ಅಗೆದು ತೆಗೆಯುತ್ತಾರೆ. ಇರುವ ಎಲ್ಲ ದೇವದೇವತೆಯರನ್ನೂ ಅವರು ಅದರಿಂದ ಕೆತ್ತುತ್ತಾರೆ ಎಂದು ಒಬ್ಬ ಕೆತ್ತನೆಗಾರರು ಹೇಳುತ್ತಾರೆ. ಅವರು ಕನಿಷ್ಠ 3 ವರ್ಷ ವಯಸ್ಸಿನ, ಬಲಿತ ಬಿದಿರನ್ನು ಮಾತ್ರ ಬಳಸುತ್ತಾರೆ, ಏಕೆಂದರೆ ಎಳೆಯ ಬಿದಿರು ಬಿರುಕು ಬಿಡಬಹುದು, ಕೊಳೆಯಬಹುದು ಅಥವಾ ಕೀಟಗಳಿಂದ ಹಾನಿಗೊಳಗಾಗಬಹುದು. ಮತ್ತು ಹೆಚ್ಚು ಲಾಭದಾಯಕವಾದ ರಬ್ಬರು ನೆಡಲು ಬಿದಿರಿನ ಕಾಡುಗಳನ್ನು ತೆರವುಗೊಳಿಸುತ್ತಿರುವುದರಿಂದ ಬೇರುಗಳು ವಿರಳವಾಗುತ್ತಿವೆ ಎಂದು ಕೆತ್ತನೆಗಾರರು ಹೇಳುತ್ತಾರೆ.",
    ks: "بانس چھُ اکھ گاسہٕ: یک دالہٕ پودن ہٕنٛدِ پٲٹھؠ چھِ امِکؠ بنڈل سارِس تنس منٛز ژھٕکرِتھ آسان تہٕ لمبٲیی کُن چلان، تہٕ گۄڈنِکِس ؤری منٛز بڑنہٕ پتہٕ چھِنہٕ زیٛادٕ تر تنہٕ بیٚیہِ بڑان۔ تری پورہ ہٕنٛدؠ مول نقاش چھِ زیٛادٕ تر بَراکس پؠٹھ کٲم کران: پؠٹھٕکُن بانس ژٹنہٕ تہٕ کٕننہٕ پتہٕ چھِ تِم باقی روزمُت مول بیلچن، کُدالن تہٕ تبرن سٟتؠ زمینہِ منٛزٕ کھنِتھ کڈان۔ اکھ نقاش چھُ ونان زِ امہِ منٛزٕ چھِ تِم سارِے دیوی دیوتا تراشان، یِم تہِ موجود چھِ۔ تِم چھِ صِرف پوٚختہٕ بانس استعمال کران، یُس کم از کم 3 ؤری پرٛون آسہِ، کیازِ لۄکٹہِ عمرِ ہُنٛد بانس ہیٚکہِ پھٹِتھ یا سڑِتھ، یا ہیٚکہِ کیٛمو سٟتؠ امیُک نقصان گٔژھِتھ۔ تہٕ نقاش چھِ ونان زِ مول چھِ کم گژھان، کیازِ واریاہ منافع دار ربڑ لاگنہٕ خٲطرٕ چھِ بانسہٕ جنگل صاف کرنہٕ یِوان۔",
    ml: "മുള ഒരു പുല്ലാണ്: ഏകബീജപത്ര സസ്യങ്ങളുടെ രീതിയിൽ ഇതിന്റെ സംവഹനക്കെട്ടുകൾ തണ്ടിലുടനീളം ചിതറിക്കിടക്കുകയും നീളത്തിൽ ഓടുകയും ചെയ്യുന്നു, മിക്ക മുളന്തണ്ടുകളും ആദ്യ വർഷത്തിനുശേഷം കൂടുതൽ വളരുന്നില്ല. ത്രിപുരയിലെ വേരുകൊത്തുപണിക്കാർ കൂടുതലും ബരാക് ഇനം മുളയിലാണ് പ്രവർത്തിക്കുന്നത്; മുകളിലെ മുള വെട്ടി വിറ്റുകഴിഞ്ഞാൽ, ശേഷിക്കുന്ന വേര് കൈക്കോട്ടുകളും തൂമ്പകളും കോടാലികളും ഉപയോഗിച്ച് മണ്ണിൽനിന്നു കുഴിച്ചെടുക്കുന്നു. അതിൽനിന്ന്, നിലവിലുള്ള എല്ലാ ദേവീദേവന്മാരെയും തങ്ങൾ കൊത്തിയെടുക്കുന്നുവെന്ന് കൊത്തുപണിക്കാരിൽ ഒരാൾ പറയുന്നു. കുറഞ്ഞത് 3 വർഷം പ്രായമായ, മൂപ്പെത്തിയ മുള മാത്രമേ അവർ ഉപയോഗിക്കൂ, കാരണം പ്രായം കുറഞ്ഞ മുള പൊട്ടുകയോ ജീർണിക്കുകയോ കീടങ്ങളാൽ നശിക്കുകയോ ചെയ്തേക്കാം. ഉയർന്ന ലാഭം നൽകുന്ന റബ്ബർ നടാനായി മുളങ്കാടുകൾ വെട്ടിത്തെളിക്കുന്നതിനാൽ വേരുകൾ ദുർലഭമായിക്കൊണ്ടിരിക്കുകയാണെന്നും കൊത്തുപണിക്കാർ പറയുന്നു.",
    mr: "बांबू हे गवत आहे: एकदलिकांच्या पद्धतीने त्याचे वाहिनीपुंज त्यात सर्वत्र विखुरलेले असतात आणि लांबीच्या दिशेने जातात, आणि बहुतेक दांडे पहिल्या वर्षानंतर आणखी वाढत नाहीत. त्रिपुरातील मुळांवर कोरीवकाम करणारे कारागीर बहुतांशी बराकवर काम करतात: वरचा बांबू तोडून विकल्यानंतर उरलेले मूळ ते फावडी, कुदळी आणि कुऱ्हाडी वापरून मातीतून खणून काढतात. एका कारागिराच्या म्हणण्यानुसार, त्यातून ते अस्तित्वात असलेले सर्व देव आणि देवी कोरतात. ते केवळ किमान 3 वर्षे जुना, परिपक्व बांबूच वापरतात, कारण कोवळा बांबू तडकू शकतो, कुजू शकतो किंवा त्याचे कीटकांमुळे नुकसान होऊ शकते. आणि कारागिरांच्या म्हणण्यानुसार, अतिशय फायदेशीर रबराची लागवड करण्यासाठी बांबूची जंगले साफ केली जात असल्याने मुळे दुर्मीळ होत चालली आहेत.",
    or: "ବାଉଁଶ ଏକ ଘାସ: ଏକବୀଜପତ୍ରୀ ଉଦ୍ଭିଦ ପରି ଏହାର ସଂବହନ ଗୁଚ୍ଛ ସମଗ୍ର କାଣ୍ଡରେ ବିଛାଡ଼ି ହୋଇ ଲମ୍ବ ଦିଗରେ ଚାଲେ, ଏବଂ ଅଧିକାଂଶ କାଣ୍ଡ ପ୍ରଥମ ବର୍ଷ ପରେ ଆଉ ବଢ଼େ ନାହିଁ। ତ୍ରିପୁରାର ମୂଳ ଖୋଦେଇକାରମାନେ ଅଧିକାଂଶତଃ ବରାକ ବାଉଁଶରେ କାମ କରନ୍ତି: ଉପରର ବାଉଁଶ କାଟି ବିକ୍ରି ହୋଇଯିବା ପରେ ସେମାନେ ବାକି ରହିଥିବା ମୂଳକୁ କୋଦାଳ, ଗଇଁତି ଓ କୁରାଢ଼ିରେ ମାଟିରୁ ଖୋଳି ବାହାର କରନ୍ତି। ଜଣେ ଖୋଦେଇକାରଙ୍କ କହିବା ଅନୁସାରେ, ଏଥିରୁ ସେମାନେ ଯେତେ ଦେବଦେବୀ ଅଛନ୍ତି, ସମସ୍ତଙ୍କୁ ଖୋଦନ୍ତି। ସେମାନେ କେବଳ ଅତି କମରେ 3 ବର୍ଷ ପୁରୁଣା ପରିପକ୍ୱ ବାଉଁଶ ବ୍ୟବହାର କରନ୍ତି, କାରଣ କଅଁଳିଆ ବାଉଁଶ ଫାଟିପାରେ, ପଚିପାରେ ବା ସେଥିରେ କୀଟ କ୍ଷତି କରିପାରନ୍ତି। ଆଉ ଖୋଦେଇକାରମାନେ କୁହନ୍ତି ଯେ ଅତ୍ୟଧିକ ଲାଭଜନକ ରବର ଲଗାଇବା ପାଇଁ ବାଉଁଶ ବଣ ସଫା କରାଯାଉଥିବାରୁ ମୂଳ ଦୁର୍ଲଭ ହୋଇଯାଉଛି।",
    pa: "ਬਾਂਸ ਇੱਕ ਘਾਹ ਹੈ: ਇੱਕ-ਬੀਜ-ਪੱਤਰੀ ਪੌਦਿਆਂ ਵਾਂਗ ਇਸ ਦੇ ਬੰਡਲ ਸਾਰੇ ਤਣੇ ਵਿੱਚ ਖਿੰਡੇ ਹੋਏ ਹੁੰਦੇ ਹਨ ਅਤੇ ਲੰਬਾਈ ਦੇ ਰੁਖ਼ ਚੱਲਦੇ ਹਨ, ਅਤੇ ਜ਼ਿਆਦਾਤਰ ਤਣੇ ਆਪਣੇ ਪਹਿਲੇ ਸਾਲ ਤੋਂ ਬਾਅਦ ਹੋਰ ਨਹੀਂ ਵਧਦੇ। ਤ੍ਰਿਪੁਰਾ ਵਿੱਚ ਜੜ੍ਹ ’ਤੇ ਨੱਕਾਸ਼ੀ ਕਰਨ ਵਾਲੇ ਕਾਰੀਗਰ ਜ਼ਿਆਦਾਤਰ ਬਰਾਕ ’ਤੇ ਕੰਮ ਕਰਦੇ ਹਨ: ਉੱਪਰਲਾ ਬਾਂਸ ਕੱਟ ਕੇ ਵੇਚ ਦਿੱਤੇ ਜਾਣ ਤੋਂ ਬਾਅਦ ਉਹ ਬਚੀ ਹੋਈ ਜੜ੍ਹ ਨੂੰ ਬੇਲਚਿਆਂ, ਕਹੀਆਂ ਅਤੇ ਕੁਹਾੜੀਆਂ ਨਾਲ ਮਿੱਟੀ ਵਿੱਚੋਂ ਪੁੱਟ ਕੇ ਕੱਢਦੇ ਹਨ। ਇੱਕ ਕਾਰੀਗਰ ਅਨੁਸਾਰ, ਇਸ ਤੋਂ ਉਹ ਸਾਰੇ ਦੇਵੀ-ਦੇਵਤੇ ਘੜਦੇ ਹਨ, ਜਿੰਨੇ ਵੀ ਹਨ। ਉਹ ਸਿਰਫ਼ ਪੱਕੇ ਬਾਂਸ ਦੀ ਵਰਤੋਂ ਕਰਦੇ ਹਨ, ਜੋ ਘੱਟੋ-ਘੱਟ 3 ਸਾਲ ਪੁਰਾਣਾ ਹੋਵੇ, ਕਿਉਂਕਿ ਛੋਟੀ ਉਮਰ ਦਾ ਬਾਂਸ ਤਿੜਕ ਸਕਦਾ ਹੈ, ਸੜ ਸਕਦਾ ਹੈ ਜਾਂ ਕੀੜੇ ਉਸ ਨੂੰ ਨੁਕਸਾਨ ਪਹੁੰਚਾ ਸਕਦੇ ਹਨ। ਅਤੇ ਕਾਰੀਗਰਾਂ ਦਾ ਕਹਿਣਾ ਹੈ ਕਿ ਜੜ੍ਹਾਂ ਦੁਰਲੱਭ ਹੁੰਦੀਆਂ ਜਾ ਰਹੀਆਂ ਹਨ, ਕਿਉਂਕਿ ਭਾਰੀ ਮੁਨਾਫ਼ੇ ਵਾਲਾ ਰਬੜ ਲਗਾਉਣ ਲਈ ਬਾਂਸ ਦੇ ਜੰਗਲ ਸਾਫ਼ ਕੀਤੇ ਜਾ ਰਹੇ ਹਨ।",
    sd: "بانس هڪ گاهه آهي: ان جي رڳن جا گڇا هڪ ٻج پني ٻوٽن وانگر سڄي ٿڙ ۾ پکڙيل هوندا آهن ۽ ڊيگھه ۾ هلندا آهن، ۽ گھڻا ٿڙ پنهنجي پهرين سال کان پوءِ وڌيڪ نٿا وڌن. تريپورا جا پاڙ تي نقاشي ڪندڙ گھڻو ڪري باراڪ سان ڪم ڪن ٿا: مٿيون بانس ڪٽجي وڪامجي وڃڻ کان پوءِ اهي بچيل پاڙ کي بيلچن، ڪهين ۽ ڪهاڙن سان مٽيءَ مان کوٽي ڪڍن ٿا. هڪ نقاش موجب، ان مان اهي سڀ ديوتا ۽ ديويون تراشين ٿا جيڪي موجود آهن. اهي رڳو پختو بانس استعمال ڪن ٿا، جيڪو گھٽ ۾ گھٽ 3 سال پراڻو هجي، ڇو ته ننڍي عمر وارو بانس ڦاٽي، سڙي يا جيتن جي ڪري خراب ٿي سگھي ٿو. ۽ نقاشن جو چوڻ آهي ته پاڙون گھٽجنديون پيون وڃن، ڇو ته تمام گھڻي نفعي واري ربڙ پوکڻ لاءِ بانس جا ٻيلا صاف ڪيا پيا وڃن.",
    ta: "மூங்கில் ஒரு புல்: ஒருவித்திலைத் தாவரங்களுக்கே உரிய முறையில் அதன் கற்றைகள் அதனுள் சிதறிக் கிடந்து நீளவாக்கில் செல்கின்றன; பெரும்பாலான மூங்கில் தண்டுகள் தங்கள் முதல் ஆண்டுக்குப் பின் மேற்கொண்டு வளர்வதில்லை. திரிபுராவின் வேர்ச் செதுக்குநர்கள் பெரும்பாலும் பராக்கைக் கொண்டு பணியாற்றுகின்றனர்; மேலே உள்ள மூங்கில் வெட்டி விற்கப்பட்ட பின், எஞ்சியிருக்கும் வேரை மண்வெட்டிகள், கொத்துகள், கோடரிகள் கொண்டு மண்ணிலிருந்து தோண்டி எடுக்கின்றனர். அதிலிருந்து, இருக்கும் அனைத்துக் கடவுளர்களையும் தேவியரையும் தாங்கள் செதுக்குவதாக ஒரு செதுக்குநர் கூறுகிறார். இளம் மூங்கில் வெடிக்கவோ, அழுகவோ, பூச்சிகளால் சேதமடையவோ கூடும் என்பதால், குறைந்தது 3 ஆண்டுகள் ஆன முதிர்ந்த மூங்கிலை மட்டுமே அவர்கள் பயன்படுத்துகின்றனர். அதிக லாபம் தரும் ரப்பரை நடுவதற்காக மூங்கில் காடுகள் அழிக்கப்படுவதால், வேர்கள் அரிதாகி வருகின்றன என்றும் செதுக்குநர்கள் கூறுகின்றனர்.",
    te: "వెదురు ఒక గడ్డి జాతి మొక్క: ఏకదళబీజాల తీరులో దీని నాళికా పుంజాలు కాండమంతటా చెల్లాచెదురుగా ఉండి పొడవు వెంబడి సాగుతాయి; చాలా కాండాలు మొదటి సంవత్సరం తర్వాత ఇక పెరగవు. త్రిపురలో వేరు చెక్కడపు పని చేసేవారు ఎక్కువగా బరాక్‌తో పని చేస్తారు: పైనున్న వెదురును కోసి అమ్మేసిన తర్వాత, మిగిలిన వేరును పారలు, గుద్దళ్లు, గొడ్డళ్లతో మట్టి నుండి తవ్వి తీస్తారు. దాని నుండి ఉన్న దేవుళ్లు, దేవతలు అందరినీ చెక్కుతామని చెక్కడపు పనివారిలో ఒకరు చెబుతారు. కనీసం 3 సంవత్సరాల వయసున్న పరిపక్వ వెదురును మాత్రమే వారు వాడతారు, ఎందుకంటే లేత వెదురు పగలవచ్చు, కుళ్లిపోవచ్చు, లేదా కీటకాల వల్ల దెబ్బతినవచ్చు. అధిక లాభం ఇచ్చే రబ్బరును నాటడానికి వెదురు అడవులను నరికివేస్తుండటంతో వేర్లు దొరకడం కష్టమవుతోందని చెక్కడపు పనివారు చెబుతున్నారు.",
    ur: "بانس ایک گھاس ہے: یک دالہ پودوں کی طرح اس کے گٹھے پورے تنے میں بکھرے رہتے ہیں اور لمبائی کے رخ چلتے ہیں، اور زیادہ تر تنے اپنے پہلے سال کے بعد مزید نہیں بڑھتے۔ تریپورہ میں جڑ پر کندہ کاری کرنے والے کاریگر زیادہ تر باراک پر کام کرتے ہیں، اور اوپر کا بانس کاٹ کر بیچ دیے جانے کے بعد بچی ہوئی جڑ کو بیلچوں، کدالوں اور کلہاڑیوں سے مٹی سے کھود کر نکالتے ہیں۔ ایک کاریگر کے بقول وہ اس سے تمام دیوی دیوتا تراشتے ہیں، جتنے بھی ہیں۔ وہ صرف پختہ بانس استعمال کرتے ہیں، جو کم از کم 3 سال پرانا ہو، کیونکہ کم عمر بانس پھٹ سکتا ہے، سڑ سکتا ہے یا اسے کیڑے نقصان پہنچا سکتے ہیں۔ اور کاریگروں کا کہنا ہے کہ جڑیں کمیاب ہوتی جا رہی ہیں، کیونکہ بہت منافع بخش ربڑ لگانے کے لیے بانس کے جنگل صاف کیے جا رہے ہیں۔"
  },
  "Blue Pottery of Jaipur": {
    gu: "જયપુરનું વાદળી માટીકામ",
    kn: "ಜೈಪುರದ ನೀಲಿ ಕುಂಬಾರಿಕೆ",
    ks: "جے پوٗرٕچ نیٖج برتن سازی",
    ml: "ജയ്പൂരിലെ നീല മൺപാത്രങ്ങൾ",
    mr: "जयपूरची निळी मातीची भांडी",
    or: "ଜୟପୁରର ନୀଳ ମୃତ୍ତିକା ଶିଳ୍ପ",
    pa: "ਜੈਪੁਰ ਦੇ ਨੀਲੇ ਮਿੱਟੀ ਦੇ ਭਾਂਡੇ",
    sd: "جئپور جو نيرو ڪنڀاري ڪم",
    ta: "ஜெய்ப்பூர் நீல மட்பாண்டம்",
    te: "జైపూర్ నీలిరంగు మట్టి పాత్రలు",
    ur: "جے پور کی بلیو پاٹری"
  },
  "Blue pottery of Jaipur is completely hand painted, its GI documents describe it as based on ground quartz, and its blue from cobalt oxide is so dominant that it is easily recognised. The statement of case names families in Jaipur and in villages such as Neota, Muhana, Mahalan and Kot Jewar, while a Kot Jewar potter says that at other centres like Jaipur, Mahla and Nevta the units shut down with time. Turko-Persian in origin, the blue glaze technique travelled to India in the 14th century, and in Jaipur blue glaze pottery thrived under the School of Art founded in 1866.": {
    gu: "જયપુરનું વાદળી માટીકામ સંપૂર્ણપણે હાથથી ચીતરેલું હોય છે, તેના જીઆઈ દસ્તાવેજો તેને દળેલા ક્વાર્ટ્ઝ પર આધારિત ગણાવે છે, અને કોબાલ્ટ ઓક્સાઇડમાંથી આવતો તેનો વાદળી રંગ એટલો પ્રધાન છે કે તે સહેલાઈથી ઓળખાઈ જાય છે. કેસના નિવેદનમાં જયપુરના અને નેઓટા, મુહાના, મહલાન અને કોટ જેવર જેવાં ગામોના પરિવારોનાં નામ છે, જ્યારે કોટ જેવરના એક કુંભાર કહે છે કે જયપુર, મહલા અને નેવટા જેવાં અન્ય કેન્દ્રોમાં સમય જતાં એકમો બંધ થઈ ગયાં. મૂળ તુર્કો-ફારસી એવી વાદળી ગ્લેઝની તકનીક 14મી સદીમાં ભારત પહોંચી, અને જયપુરમાં 1866માં સ્થપાયેલી સ્કૂલ ઓફ આર્ટની છત્રછાયામાં વાદળી ગ્લેઝવાળું માટીકામ ખૂબ ફૂલ્યુંફાલ્યું.",
    kn: "ಜೈಪುರದ ನೀಲಿ ಕುಂಬಾರಿಕೆಯನ್ನು ಸಂಪೂರ್ಣವಾಗಿ ಕೈಯಿಂದ ಚಿತ್ರಿಸಲಾಗುತ್ತದೆ; ಇದರ ಜಿಐ ದಸ್ತಾವೇಜುಗಳು ಇದನ್ನು ಪುಡಿಮಾಡಿದ ಸ್ಫಟಿಕ ಶಿಲೆಯನ್ನು ಆಧರಿಸಿದ್ದು ಎಂದು ವರ್ಣಿಸುತ್ತವೆ, ಮತ್ತು ಕೋಬಾಲ್ಟ್ ಆಕ್ಸೈಡ್‌ನಿಂದ ಬರುವ ಇದರ ನೀಲಿ ಬಣ್ಣ ಎಷ್ಟು ಪ್ರಧಾನವಾಗಿದೆಯೆಂದರೆ ಇದನ್ನು ಸುಲಭವಾಗಿ ಗುರುತಿಸಬಹುದು. ಪ್ರಕರಣದ ಹೇಳಿಕೆಯು ಜೈಪುರದ ಮತ್ತು ನಿಯೋಟಾ, ಮುಹಾನಾ, ಮಹಲಾನ್ ಹಾಗೂ ಕೋಟ್ ಜೇವರ್‌ನಂತಹ ಹಳ್ಳಿಗಳ ಕುಟುಂಬಗಳನ್ನು ಹೆಸರಿಸುತ್ತದೆ; ಆದರೆ ಜೈಪುರ, ಮಹ್ಲಾ ಮತ್ತು ನೇವ್ಟಾದಂತಹ ಇತರ ಕೇಂದ್ರಗಳಲ್ಲಿ ಘಟಕಗಳು ಕಾಲಕ್ರಮೇಣ ಮುಚ್ಚಿಹೋದವು ಎಂದು ಕೋಟ್ ಜೇವರ್‌ನ ಒಬ್ಬ ಕುಂಬಾರರು ಹೇಳುತ್ತಾರೆ. ಮೂಲತಃ ತುರ್ಕೊ-ಪರ್ಷಿಯನ್ ಆದ ನೀಲಿ ಮೆರುಗಿನ ತಂತ್ರ 14ನೇ ಶತಮಾನದಲ್ಲಿ ಭಾರತಕ್ಕೆ ಬಂದಿತು, ಮತ್ತು ಜೈಪುರದಲ್ಲಿ 1866ರಲ್ಲಿ ಸ್ಥಾಪಿತವಾದ ಸ್ಕೂಲ್ ಆಫ್ ಆರ್ಟ್‌ನ ಆಶ್ರಯದಲ್ಲಿ ನೀಲಿ ಮೆರುಗಿನ ಕುಂಬಾರಿಕೆ ಸಮೃದ್ಧವಾಗಿ ಬೆಳೆಯಿತು.",
    ks: "جے پوٗرٕچ نیٖج برتن سازی چھےٚ پوٗرٕ پٲٹھؠ اتھہٕ سٟتؠ پینٹ کرنہٕ یِوان، امِکؠ جی آئی دستاویز چھِ امہِ پیہنہٕ آمٕتِس کوارٹزس پؠٹھ مبنی ونان، تہٕ کوبالٹ آکسائیڈٕ سٟتؠ بنن وول امیُک نیوٗل رنگ چھُ تیٚوت غالب زِ یہِ چھےٚ آسٲنی سان پہچاننہٕ یِوان۔ کیسٕچہِ تفصیلہِ منٛز چھِ جے پوٗرٕکین تہٕ نیوٹا، مُہانا، مہلان تہٕ کوٹ جیور ہِوین گامن ہٕنٛدین خاندانن ہٕنٛدؠ ناو، مگر کوٹ جیورُک اکھ کرٛال چھُ ونان زِ جے پوٗر، مہلا تہٕ نیوتا ہِوین بییَن مرکزن پؠٹھ گٔیہِ یونٹ وقتس سٟتؠ بنٛد۔ نیوٗل گلیز تکنیک، یۄس اصلس منٛز ترک فارسی چھےٚ، وٲژ 14ہِم صدی منٛز ہندوستان، تہٕ جے پوٗرس منٛز کٔر نیوٗل گلیز برتن سازی 1866 منٛز قٲیِم کرنہٕ آمٕتِس اسکول آف آرٹس تحت واریاہ ترقی۔",
    ml: "ജയ്പൂരിലെ നീല മൺപാത്രങ്ങൾ പൂർണമായും കൈകൊണ്ടു ചായം തേച്ചവയാണ്; പൊടിച്ച ക്വാർട്ട്സിനെ അടിസ്ഥാനമാക്കിയുള്ളവയായി ഇതിന്റെ ജിഐ രേഖകൾ വിവരിക്കുന്നു, കോബാൾട്ട് ഓക്സൈഡിൽനിന്നുള്ള ഇതിന്റെ നീലനിറം എളുപ്പം തിരിച്ചറിയാവുന്നത്ര മുന്നിട്ടുനിൽക്കുന്നു. ജയ്പൂരിലെയും നെയോട്ട, മുഹാന, മഹലാൻ, കോട്ട് ജേവർ തുടങ്ങിയ ഗ്രാമങ്ങളിലെയും കുടുംബങ്ങളുടെ പേരുകൾ കേസ് വിവരണത്തിൽ നൽകുന്നു; എന്നാൽ ജയ്പൂർ, മഹ്ല, നേവ്ട തുടങ്ങിയ മറ്റു കേന്ദ്രങ്ങളിൽ കാലക്രമേണ യൂണിറ്റുകൾ അടച്ചുപൂട്ടിയെന്ന് കോട്ട് ജേവറിലെ കുശവരിൽ ഒരാൾ പറയുന്നു. തുർക്കോ-പേർഷ്യൻ ഉത്ഭവമുള്ള നീല ഗ്ലേസ് സങ്കേതം 14-ാം നൂറ്റാണ്ടിൽ ഇന്ത്യയിലെത്തി; ജയ്പൂരിൽ 1866-ൽ സ്ഥാപിച്ച സ്കൂൾ ഓഫ് ആർട്ടിന്റെ കീഴിൽ നീല ഗ്ലേസുള്ള മൺപാത്രങ്ങൾ തഴച്ചുവളർന്നു.",
    mr: "जयपूरची निळी मातीची भांडी संपूर्णपणे हाताने रंगवलेली असतात, त्यांच्या जीआय दस्तऐवजांत ती दळलेल्या क्वार्ट्झवर आधारित असल्याचे वर्णन आहे, आणि कोबाल्ट ऑक्साइडपासून येणारा त्यांचा निळा रंग इतका प्रभावी असतो की ती सहज ओळखता येतात. प्रकरणाच्या निवेदनात जयपूरमधील आणि नेओटा, मुहाना, महलान आणि कोट जेवर यांसारख्या गावांमधील कुटुंबांची नावे आहेत, तर कोट जेवर येथील एका कुंभाराच्या म्हणण्यानुसार जयपूर, महला आणि नेवटा यांसारख्या इतर केंद्रांवरील युनिट काळाच्या ओघात बंद पडली. मूळची तुर्की-फारसी असलेली निळ्या ग्लेझची तंत्रपद्धती 14 व्या शतकात भारतात आली, आणि जयपूरमध्ये 1866 मध्ये स्थापन झालेल्या स्कूल ऑफ आर्टच्या छत्राखाली निळ्या ग्लेझची मातीची भांडी बहरली.",
    or: "ଜୟପୁରର ନୀଳ ମୃତ୍ତିକା ଶିଳ୍ପ ସମ୍ପୂର୍ଣ୍ଣ ହାତରେ ଅଙ୍କା ହୁଏ, ଏହାର ଜିଆଇ ଦଲିଲଗୁଡ଼ିକ ଏହାକୁ ପେଷା କ୍ୱାର୍ଟଜ ଆଧାରିତ ବୋଲି ବର୍ଣ୍ଣନା କରନ୍ତି, ଏବଂ କୋବାଲ୍ଟ ଅକ୍ସାଇଡରୁ ଆସୁଥିବା ଏହାର ନୀଳ ରଙ୍ଗ ଏତେ ପ୍ରଧାନ ଯେ ଏହାକୁ ସହଜରେ ଚିହ୍ନିହୁଏ। ମାମଲାର ବିବରଣୀରେ ଜୟପୁରର ଏବଂ ନେଓଟା, ମୁହାନା, ମହଲାନ ଓ କୋଟ ଜେୱର ଭଳି ଗାଁର ପରିବାରଙ୍କ ନାମ ଅଛି, ଅଥଚ କୋଟ ଜେୱରର ଜଣେ କୁମ୍ଭାର କହନ୍ତି ଯେ ଜୟପୁର, ମହଲା ଓ ନେୱଟା ଭଳି ଅନ୍ୟ କେନ୍ଦ୍ରରେ ସମୟ ସହିତ ୟୁନିଟଗୁଡ଼ିକ ବନ୍ଦ ହୋଇଗଲା। ତୁର୍କୀ-ପାରସ୍ୟ ମୂଳର ନୀଳ ଗ୍ଲେଜ୍ କୌଶଳ 14ଶ ଶତାବ୍ଦୀରେ ଭାରତରେ ପହଞ୍ଚିଥିଲା, ଏବଂ ଜୟପୁରରେ 1866ରେ ପ୍ରତିଷ୍ଠିତ ସ୍କୁଲ ଅଫ୍ ଆର୍ଟର ତତ୍ତ୍ୱାବଧାନରେ ନୀଳ ଗ୍ଲେଜ୍ ଦିଆ ମୃତ୍ତିକା ଶିଳ୍ପ ଖୁବ୍ ଫଳିଫୁଲି ଉଠିଲା।",
    pa: "ਜੈਪੁਰ ਦੇ ਨੀਲੇ ਮਿੱਟੀ ਦੇ ਭਾਂਡੇ ਪੂਰੀ ਤਰ੍ਹਾਂ ਹੱਥ ਨਾਲ ਚਿਤਰੇ ਜਾਂਦੇ ਹਨ, ਇਨ੍ਹਾਂ ਦੇ ਜੀਆਈ ਦਸਤਾਵੇਜ਼ ਇਨ੍ਹਾਂ ਨੂੰ ਪੀਸੇ ਹੋਏ ਕੁਆਰਟਜ਼ ’ਤੇ ਆਧਾਰਿਤ ਦੱਸਦੇ ਹਨ, ਅਤੇ ਕੋਬਾਲਟ ਆਕਸਾਈਡ ਤੋਂ ਆਉਣ ਵਾਲਾ ਇਨ੍ਹਾਂ ਦਾ ਨੀਲਾ ਰੰਗ ਇੰਨਾ ਪ੍ਰਧਾਨ ਹੈ ਕਿ ਇਨ੍ਹਾਂ ਨੂੰ ਆਸਾਨੀ ਨਾਲ ਪਛਾਣਿਆ ਜਾ ਸਕਦਾ ਹੈ। ਕੇਸ ਦੇ ਬਿਆਨ ਵਿੱਚ ਜੈਪੁਰ ਦੇ ਅਤੇ ਨੇਓਟਾ, ਮੁਹਾਨਾ, ਮਹਲਾਨ ਅਤੇ ਕੋਟ ਜੇਵਰ ਵਰਗੇ ਪਿੰਡਾਂ ਦੇ ਪਰਿਵਾਰਾਂ ਦੇ ਨਾਂ ਹਨ, ਜਦਕਿ ਕੋਟ ਜੇਵਰ ਦੇ ਇੱਕ ਘੁਮਿਆਰ ਦਾ ਕਹਿਣਾ ਹੈ ਕਿ ਜੈਪੁਰ, ਮਹਲਾ ਅਤੇ ਨੇਵਟਾ ਵਰਗੇ ਹੋਰ ਕੇਂਦਰਾਂ ’ਤੇ ਇਕਾਈਆਂ ਸਮੇਂ ਨਾਲ ਬੰਦ ਹੋ ਗਈਆਂ। ਤੁਰਕ-ਫ਼ਾਰਸੀ ਮੂਲ ਦੀ ਨੀਲੀ ਗਲੇਜ਼ ਦੀ ਤਕਨੀਕ 14ਵੀਂ ਸਦੀ ਵਿੱਚ ਭਾਰਤ ਪਹੁੰਚੀ, ਅਤੇ ਜੈਪੁਰ ਵਿੱਚ 1866 ਵਿੱਚ ਸਥਾਪਿਤ ਸਕੂਲ ਆਫ਼ ਆਰਟ ਦੇ ਅਧੀਨ ਨੀਲੀ ਗਲੇਜ਼ ਵਾਲੇ ਮਿੱਟੀ ਦੇ ਭਾਂਡੇ ਖ਼ੂਬ ਵਧੇ-ਫੁੱਲੇ।",
    sd: "جئپور جو نيرو ڪنڀاري ڪم مڪمل طور هٿ سان چٽيل هوندو آهي، ان جا جي آءِ دستاويز ان کي پيسيل ڪوارٽز تي ٻڌل ٻڌائين ٿا، ۽ ڪوبالٽ آڪسائيڊ مان ايندڙ ان جو نيرو رنگ ايترو غالب آهي جو اهو آسانيءَ سان سڃاتو وڃي ٿو. ڪيس جي بيان ۾ جئپور ۽ نيئوٽا، موهانا، مهلان ۽ ڪوٽ جيور جهڙن ڳوٺن جي خاندانن جا نالا آهن، جڏهن ته ڪوٽ جيور جو هڪ ڪنڀار چوي ٿو ته جئپور، مهلا ۽ نيوٽا جهڙن ٻين مرڪزن تي يونٽ وقت سان گڏ بند ٿي ويا. ترڪي-فارسي بنياد واري نيري گليز جي ٽيڪنڪ 14هين صديءَ ۾ ڀارت پهتي، ۽ جئپور ۾ نيري گليز وارو ڪنڀاري ڪم 1866 ۾ قائم ٿيل اسڪول آف آرٽ جي سرپرستيءَ ۾ پروان چڙهيو.",
    ta: "ஜெய்ப்பூர் நீல மட்பாண்டம் முழுவதும் கையால் வண்ணம் தீட்டப்படுகிறது; அதன் ஜிஐ ஆவணங்கள் அதை அரைத்த வெங்கச்சங்கல்லை அடிப்படையாகக் கொண்டது என்று விவரிக்கின்றன; கோபால்ட் ஆக்சைடிலிருந்து பெறப்படும் அதன் நீல நிறம் மிகவும் மேலோங்கி இருப்பதால் அதை எளிதில் அடையாளம் காணலாம். வழக்கு அறிக்கை, ஜெய்ப்பூரிலும் நியோட்டா, முஹானா, மஹலான், கோட் ஜேவர் போன்ற கிராமங்களிலும் உள்ள குடும்பங்களைப் பெயரிடுகிறது; ஆனால், ஜெய்ப்பூர், மஹ்லா, நேவ்டா போன்ற பிற மையங்களில் காலப்போக்கில் தொழிற்கூடங்கள் மூடப்பட்டுவிட்டன என்று கோட் ஜேவரைச் சேர்ந்த ஒரு குயவர் கூறுகிறார். துருக்கிய-பாரசீகத் தோற்றம் கொண்ட நீல மெருகு நுட்பம் 14-ஆம் நூற்றாண்டில் இந்தியாவுக்கு வந்தது; ஜெய்ப்பூரில், 1866-இல் நிறுவப்பட்ட கலைப் பள்ளியின் ஆதரவில் நீல மெருகு மட்பாண்டக் கலை செழித்தது.",
    te: "జైపూర్ నీలిరంగు మట్టి పాత్రలను పూర్తిగా చేతితో చిత్రిస్తారు; దీని జీఐ పత్రాలు దీనిని పొడి చేసిన క్వార్ట్జ్ ఆధారితమైనదిగా వర్ణిస్తాయి; కోబాల్ట్ ఆక్సైడ్ నుండి వచ్చే దీని నీలి రంగు ఎంత ప్రధానంగా ఉంటుందంటే దీనిని సులభంగా గుర్తించవచ్చు. కేసు వివరణ పత్రం జైపూర్‌లోని, అలాగే నేవోటా, ముహానా, మహలాన్, కోట్ జేవర్ వంటి గ్రామాలలోని కుటుంబాల పేర్లను పేర్కొంటుంది; కాగా జైపూర్, మహ్లా, నేవ్‌టా వంటి ఇతర కేంద్రాలలో కాలక్రమేణా యూనిట్లు మూతపడ్డాయని కోట్ జేవర్ కుమ్మరులలో ఒకరు చెబుతారు. తుర్కో-పర్షియన్ మూలానికి చెందిన నీలి గ్లేజ్ పద్ధతి 14వ శతాబ్దంలో భారతదేశానికి వచ్చింది; జైపూర్‌లో 1866లో స్థాపించిన స్కూల్ ఆఫ్ ఆర్ట్ ఆధ్వర్యంలో నీలి గ్లేజ్ మట్టి పాత్రల తయారీ బాగా వర్ధిల్లింది.",
    ur: "جے پور کی بلیو پاٹری پر پوری طرح ہاتھ سے مصوری کی جاتی ہے، اس کی جی آئی دستاویزات اسے پسے ہوئے کوارٹز پر مبنی بتاتی ہیں، اور کوبالٹ آکسائیڈ سے حاصل ہونے والا اس کا نیلا رنگ اتنا غالب ہے کہ اسے آسانی سے پہچانا جا سکتا ہے۔ بیانِ مقدمہ میں جے پور کے اور نیئوٹا، موہانا، مہلان اور کوٹ جیور جیسے گاؤں کے خاندانوں کے نام ہیں، جبکہ کوٹ جیور کے ایک کمہار کا کہنا ہے کہ جے پور، مہلا اور نیوٹا جیسے دوسرے مراکز پر یونٹ وقت کے ساتھ بند ہو گئے۔ ترک فارسی الاصل نیلے روغن کی تکنیک 14ویں صدی میں ہندوستان پہنچی، اور جے پور میں 1866 میں قائم ہونے والے اسکول آف آرٹ کی سرپرستی میں نیلے روغن والی پاٹری خوب پھلی پھولی۔"
  },
  "Nizamabad Black Pottery": {
    gu: "નિઝામાબાદનું કાળું માટીકામ",
    kn: "ನಿಜಾಮಾಬಾದ್‌ನ ಕಪ್ಪು ಕುಂಬಾರಿಕೆ",
    ks: "نظام آباد کرٛیٚہن برتن سازی",
    ml: "നിസാമാബാദ് കറുത്ത മൺപാത്രങ്ങൾ",
    mr: "निझामाबादची काळी मातीची भांडी",
    or: "ନିଜାମାବାଦ କଳା ରଙ୍ଗର ମୃତ୍ତିକା ଶିଳ୍ପ",
    pa: "ਨਿਜ਼ਾਮਾਬਾਦ ਦੇ ਕਾਲੇ ਮਿੱਟੀ ਦੇ ਭਾਂਡੇ",
    sd: "نظام آباد جو ڪارو ڪنڀاري ڪم",
    ta: "நிசாமாபாத் கருப்பு மட்பாண்டம்",
    te: "నిజామాబాద్ నల్ల మట్టి పాత్రలు",
    ur: "نظام آباد کی بلیک پاٹری"
  },
  "Nizamabad black pottery is a clay ware with a dark lustrous body and a shiny black surface engraved with silver patterns, made at Nizamabad in Azamgarh district of Uttar Pradesh. Folkartopedia notes that its black is not paint, Handmade in India credits a clay slip and reduction firing, and other sources describe smoke trapped during the firing and oxygen kept out of the kiln. The incised designs are filled with a silvery powder that sources describe as tin, as mercury and tin, as zinc and mercury, as lead, zinc and mercury, or as glass, zinc and mercury. Traditionally made by Prajapati potters, it is a registered geographical indication that received its GI tag in 2015.": {
    gu: "નિઝામાબાદનું કાળું માટીકામ એ ઉત્તરપ્રદેશના આઝમગઢ જિલ્લાના નિઝામાબાદમાં બનતાં માટીનાં વાસણો છે, જેમનું માટીનું શરીર ઘેરું અને ચળકતું હોય છે અને જેમની ચમકતી કાળી સપાટી પર રૂપેરી ભાતો કોતરેલી હોય છે. ફોકઆર્ટોપીડિયા નોંધે છે કે તેનો કાળો રંગ પેઇન્ટ નથી, હેન્ડમેડ ઇન ઇન્ડિયા તેનું શ્રેય માટીના પાતળા ઘોળની પરત અને અપચયન પકવણીને આપે છે, અને અન્ય સ્રોતો પકવણી દરમિયાન અંદર રોકાયેલા ધુમાડા અને ભઠ્ઠીથી બહાર રખાયેલા ઓક્સિજનનું વર્ણન કરે છે. કોતરેલી ડિઝાઇનોમાં રૂપેરી ભૂકો ભરવામાં આવે છે, જેને સ્રોતો કલાઈ તરીકે, પારો અને કલાઈ તરીકે, જસત અને પારો તરીકે, સીસું, જસત અને પારો તરીકે, અથવા કાચ, જસત અને પારો તરીકે વર્ણવે છે. પરંપરાગત રીતે પ્રજાપતિ કુંભારો દ્વારા બનાવાતું આ માટીકામ એક નોંધાયેલ ભૌગોલિક સંકેત છે, જેને 2015માં જીઆઈ ટેગ મળ્યો.",
    kn: "ನಿಜಾಮಾಬಾದ್‌ನ ಕಪ್ಪು ಕುಂಬಾರಿಕೆ ಎಂಬುದು ಉತ್ತರ ಪ್ರದೇಶದ ಅಜಂಗಢ ಜಿಲ್ಲೆಯ ನಿಜಾಮಾಬಾದ್‌ನಲ್ಲಿ ತಯಾರಾಗುವ, ಗಾಢವಾದ ಹೊಳಪಿನ ಮೈ ಮತ್ತು ಬೆಳ್ಳಿಯ ಚಿತ್ತಾರಗಳನ್ನು ಕೆತ್ತಿದ ಮಿನುಗುವ ಕಪ್ಪು ಮೇಲ್ಮೈ ಹೊಂದಿರುವ ಜೇಡಿಮಣ್ಣಿನ ಪಾತ್ರೆ. ಇದರ ಕಪ್ಪು ಬಣ್ಣವು ಮೇಲೆ ಹಚ್ಚಿದ ಬಣ್ಣವಲ್ಲ ಎಂದು ಫೋಕಾರ್ಟೋಪೀಡಿಯಾ ಹೇಳುತ್ತದೆ; ಹ್ಯಾಂಡ್‌ಮೇಡ್ ಇನ್ ಇಂಡಿಯಾ ಇದಕ್ಕೆ ಜೇಡಿಮಣ್ಣಿನ ತೆಳು ಲೇಪ ಮತ್ತು ಅಪಕರ್ಷಣ ಸುಡುವಿಕೆಯನ್ನು ಕಾರಣವೆನ್ನುತ್ತದೆ; ಇತರ ಮೂಲಗಳು ಸುಡುವಿಕೆಯ ಸಮಯದಲ್ಲಿ ಹಿಡಿದಿಟ್ಟ ಹೊಗೆ ಮತ್ತು ಆವಿಗೆಯಿಂದ ಹೊರಗಿಟ್ಟ ಆಮ್ಲಜನಕವನ್ನು ವರ್ಣಿಸುತ್ತವೆ. ಕೆತ್ತಿದ ವಿನ್ಯಾಸಗಳಲ್ಲಿ ಬೆಳ್ಳಿಯಂತಹ ಪುಡಿಯನ್ನು ತುಂಬಲಾಗುತ್ತದೆ; ಮೂಲಗಳು ಅದನ್ನು ತವರ ಎಂದು, ಪಾದರಸ ಮತ್ತು ತವರ ಎಂದು, ಸತುವು ಮತ್ತು ಪಾದರಸ ಎಂದು, ಸೀಸ, ಸತುವು ಮತ್ತು ಪಾದರಸ ಎಂದು, ಅಥವಾ ಗಾಜು, ಸತುವು ಮತ್ತು ಪಾದರಸ ಎಂದು ವರ್ಣಿಸುತ್ತವೆ. ಸಾಂಪ್ರದಾಯಿಕವಾಗಿ ಪ್ರಜಾಪತಿ ಕುಂಬಾರರು ತಯಾರಿಸುವ ಇದು, 2015ರಲ್ಲಿ ಜಿಐ ಟ್ಯಾಗ್ ಪಡೆದ ಒಂದು ನೋಂದಾಯಿತ ಭೌಗೋಳಿಕ ಸೂಚಕ.",
    ks: "نظام آباد کرٛیٚہن برتن سازی منٛز چھِ مٹی ہٕنٛدؠ تِتھؠ برتن بناونہٕ یِوان یِہٕنٛد جِسم تاریک تہٕ چمکدار آسان چھُ تہٕ یِہٕنٛدِس چمکدار کرٛہنِس سطحس پؠٹھ رۄپہٕ رنگٕکؠ نمونہٕ نقش کرنہٕ یِوان چھِ؛ یِم چھِ اُتر پردیشٕکِس اعظم گڑھ ضِلس منٛز نظام آبادس منٛز بناونہٕ یِوان۔ فوک آرٹوپیڈیا مطٲبق چھُنہٕ امیُک کرٛہُن رنگ پینٹ، ہینڈ میڈ اِن انڈیا چھُ امِچ وجہ مٹی ہٕنٛدِ گھولٕچ تہہ تہٕ ریڈکشن فائرنگ ونان، تہٕ بییہِ ماخذ چھِ پکٲئی دوران دُہ روکنُک تہٕ آکسیجن بھٹس نیٚبر تھاونُک ذکر کران۔ نقش کرنہٕ آمٕتین ڈیزائنن منٛز چھُ رۄپہٕ رنگُک اکھ پوڈر بَرنہٕ یِوان، یُس ماخذ مختلف پٲٹھؠ بیان چھِ کران: قَلٲے؛ پارہٕ تہٕ قَلٲے؛ جست تہٕ پارہٕ؛ ناگ، جست تہٕ پارہٕ؛ یا شیشہٕ، جست تہٕ پارہٕ۔ یہِ برتن سازی، یۄس روایتی طور پرجاپتی کرٛال کران چھِ، چھےٚ اکھ رجسٹر کرنہٕ آمُت جغرافیٲیی نشانہٕ، یتھ 2015 منٛز جی آئی ٹیگ میوٗل۔",
    ml: "ഉത്തർപ്രദേശിലെ അസംഗഢ് ജില്ലയിലുള്ള നിസാമാബാദിൽ നിർമിക്കുന്ന, ഇരുണ്ട് തിളങ്ങുന്ന ഉടലും വെള്ളിനിറമുള്ള രൂപമാതൃകകൾ കൊത്തിയ തിളക്കമുള്ള കറുത്ത പ്രതലവുമുള്ള കളിമൺ പാത്രങ്ങളാണ് നിസാമാബാദ് കറുത്ത മൺപാത്രങ്ങൾ. ഇതിന്റെ കറുപ്പ് ചായമല്ലെന്ന് ഫോക്കാർട്ടോപീഡിയ രേഖപ്പെടുത്തുന്നു; ഒരു കളിമൺ ലായനിയുടെ ആവരണവും അപചയന രീതിയിലുള്ള ചുട്ടെടുക്കലുമാണ് കാരണമെന്ന് ഹാൻഡ്മെയ്ഡ് ഇൻ ഇന്ത്യ പറയുന്നു; ചുട്ടെടുക്കുമ്പോൾ ഉള്ളിൽ തടഞ്ഞുനിർത്തുന്ന പുകയും ചൂളയിൽനിന്ന് അകറ്റിനിർത്തുന്ന ഓക്സിജനുമാണ് മറ്റ് ഉറവിടങ്ങൾ വിവരിക്കുന്നത്. കൊത്തിയ ഡിസൈനുകളിൽ വെള്ളിനിറമുള്ള ഒരു പൊടി നിറയ്ക്കുന്നു; ഉറവിടങ്ങൾ അതിനെ വെളുത്തീയം എന്നോ, രസവും വെളുത്തീയവും എന്നോ, നാകവും രസവും എന്നോ, കറുത്തീയവും നാകവും രസവും എന്നോ, ചില്ലും നാകവും രസവും എന്നോ വിവരിക്കുന്നു. പരമ്പരാഗതമായി പ്രജാപതി കുശവർ നിർമിക്കുന്ന ഇത്, 2015-ൽ ജിഐ ടാഗ് ലഭിച്ച, രജിസ്റ്റർ ചെയ്ത ഒരു ഭൗമസൂചികയാണ്.",
    mr: "निझामाबादची काळी मातीची भांडी ही उत्तर प्रदेशातील आझमगढ जिल्ह्यातील निझामाबाद येथे घडवली जाणारी मातीची पात्रे असून, त्यांचे अंग गडद आणि तकतकीत असते आणि चमकदार काळ्या पृष्ठभागावर चंदेरी नक्षी कोरलेली असते. फोकआर्टोपीडियानुसार त्यांचा काळा रंग हे रंगलेपन नव्हे; हँडमेड इन इंडिया याचे श्रेय मातीच्या पातळ लेपनाला आणि क्षपण भाजणीला देते, आणि इतर स्रोत भाजणीदरम्यान आत कोंडलेला धूर आणि भट्टीबाहेर ठेवलेला ऑक्सिजन यांचे वर्णन करतात. कोरलेल्या डिझाइनमध्ये चंदेरी पूड भरली जाते; स्रोत तिचे वर्णन वेगवेगळे करतात: कथील; पारा आणि कथील; जस्त आणि पारा; शिसे, जस्त आणि पारा; किंवा काच, जस्त आणि पारा. पारंपरिकरीत्या प्रजापती कुंभार बनवत असलेल्या या भांड्यांची भौगोलिक मानांकन म्हणून नोंदणी झाली आहे, आणि त्यांना 2015 मध्ये जीआय मानांकन मिळाले.",
    or: "ନିଜାମାବାଦ କଳା ରଙ୍ଗର ମୃତ୍ତିକା ଶିଳ୍ପ ଉତ୍ତର ପ୍ରଦେଶର ଆଜମଗଡ଼ ଜିଲ୍ଲାର ନିଜାମାବାଦରେ ତିଆରି ହେଉଥିବା ମାଟି ପାତ୍ର, ଯାହାର ଦେହ ଗାଢ଼ ଓ ଚକଚକିଆ ଏବଂ ଚମକୁଥିବା କଳା ପୃଷ୍ଠରେ ରୂପେଲି ନକ୍ସା ଖୋଦିତ ହୋଇଥାଏ। ଫୋକଆର୍ଟୋପିଡ଼ିଆ ଅନୁସାରେ ଏହାର କଳା ରଙ୍ଗ ପେଣ୍ଟ ନୁହେଁ, ହ୍ୟାଣ୍ଡମେଡ୍ ଇନ୍ ଇଣ୍ଡିଆ ଏହାର ଶ୍ରେୟ ମାଟି ଘୋଳର ପ୍ରଲେପ ଓ ରିଡକ୍ସନ ପୋଡ଼ାକୁ ଦିଏ, ଏବଂ ଅନ୍ୟ ଉତ୍ସଗୁଡ଼ିକ ପୋଡ଼ିବା ସମୟରେ ଆବଦ୍ଧ ଧୂଆଁ ଓ ଭାଟିରୁ ବାହାରେ ରଖାଯାଇଥିବା ଅମ୍ଳଜାନର ବର୍ଣ୍ଣନା କରନ୍ତି। ଖୋଦିତ ନକ୍ସାଗୁଡ଼ିକରେ ଏକ ରୂପେଲି ଗୁଣ୍ଡ ଭରାଯାଏ, ଯାହାକୁ ଉତ୍ସଗୁଡ଼ିକ ଭିନ୍ନ ଭିନ୍ନ ଭାବେ କହନ୍ତି: ଟିଣ; ପାରଦ ଓ ଟିଣ; ଦସ୍ତା ଓ ପାରଦ; ସୀସା, ଦସ୍ତା ଓ ପାରଦ; ବା କାଚ, ଦସ୍ତା ଓ ପାରଦ। ପାରମ୍ପରିକ ଭାବେ ପ୍ରଜାପତି କୁମ୍ଭାରମାନଙ୍କ ଦ୍ୱାରା ତିଆରି ଏହି ମୃତ୍ତିକା ଶିଳ୍ପ ଏକ ପଞ୍ଜୀକୃତ ଭୌଗୋଳିକ ସୂଚକ, ଯାହା 2015ରେ ଜିଆଇ ଟ୍ୟାଗ ପାଇଥିଲା।",
    pa: "ਨਿਜ਼ਾਮਾਬਾਦ ਦੇ ਕਾਲੇ ਮਿੱਟੀ ਦੇ ਭਾਂਡੇ ਉੱਤਰ ਪ੍ਰਦੇਸ਼ ਦੇ ਆਜ਼ਮਗੜ੍ਹ ਜ਼ਿਲ੍ਹੇ ਦੇ ਨਿਜ਼ਾਮਾਬਾਦ ਵਿੱਚ ਬਣਨ ਵਾਲਾ ਮਿੱਟੀ ਦਾ ਸਮਾਨ ਹਨ, ਜਿਸ ਦਾ ਢਾਂਚਾ ਗੂੜ੍ਹਾ ਅਤੇ ਚਮਕਦਾਰ ਹੁੰਦਾ ਹੈ ਅਤੇ ਜਿਸ ਦੀ ਲਿਸ਼ਕਵੀਂ ਕਾਲੀ ਸਤ੍ਹਾ ’ਤੇ ਚਾਂਦੀ-ਰੰਗੇ ਨਮੂਨੇ ਉੱਕਰੇ ਜਾਂਦੇ ਹਨ। ਫ਼ੋਕਆਰਟੋਪੀਡੀਆ ਅਨੁਸਾਰ ਇਨ੍ਹਾਂ ਦਾ ਕਾਲਾ ਰੰਗ ਪੇਂਟ ਨਹੀਂ ਹੈ, ਹੈਂਡਮੇਡ ਇਨ ਇੰਡੀਆ ਇਸ ਦਾ ਸਿਹਰਾ ਮਿੱਟੀ ਦੇ ਘੋਲ ਦੀ ਪਰਤ ਅਤੇ ਘੱਟ-ਆਕਸੀਜਨ ਵਾਲੀ ਪਕਾਈ ਨੂੰ ਦਿੰਦੀ ਹੈ, ਅਤੇ ਹੋਰ ਸਰੋਤ ਪਕਾਈ ਦੌਰਾਨ ਰੋਕੇ ਗਏ ਧੂੰਏਂ ਅਤੇ ਭੱਠੀ ਤੋਂ ਬਾਹਰ ਰੱਖੀ ਗਈ ਆਕਸੀਜਨ ਦਾ ਵਰਣਨ ਕਰਦੇ ਹਨ। ਉੱਕਰੇ ਗਏ ਡਿਜ਼ਾਈਨਾਂ ਵਿੱਚ ਇੱਕ ਚਾਂਦੀ-ਰੰਗਾ ਚੂਰਾ ਭਰਿਆ ਜਾਂਦਾ ਹੈ, ਜਿਸ ਨੂੰ ਸਰੋਤ ਵੱਖ-ਵੱਖ ਦੱਸਦੇ ਹਨ: ਟੀਨ; ਪਾਰਾ ਅਤੇ ਟੀਨ; ਜਿਸਤ ਅਤੇ ਪਾਰਾ; ਸਿੱਕਾ, ਜਿਸਤ ਅਤੇ ਪਾਰਾ; ਜਾਂ ਕੱਚ, ਜਿਸਤ ਅਤੇ ਪਾਰਾ। ਰਵਾਇਤੀ ਤੌਰ ’ਤੇ ਪ੍ਰਜਾਪਤੀ ਘੁਮਿਆਰਾਂ ਵੱਲੋਂ ਬਣਾਏ ਜਾਣ ਵਾਲੇ ਇਹ ਭਾਂਡੇ ਇੱਕ ਰਜਿਸਟਰਡ ਭੂਗੋਲਿਕ ਸੰਕੇਤ ਹਨ, ਜਿਸ ਨੂੰ 2015 ਵਿੱਚ ਜੀਆਈ ਟੈਗ ਮਿਲਿਆ।",
    sd: "نظام آباد جو ڪارو ڪنڀاري ڪم مٽيءَ جي ٿانون جو هڪ قسم آهي، جنهن جو بدن ڳوڙهو ۽ چمڪندڙ ۽ سطح چمڪدار ڪاري هوندي آهي، جنهن تي چانديءَ رنگا نمونا اڪريل هوندا آهن؛ اهو اتر پرديش جي اعظم ڳڙهه ضلعي جي نظام آباد ۾ ٺهي ٿو. فوڪ آرٽوپيڊيا موجب ان جو ڪارو رنگ رنگ روغن ناهي، هينڊميڊ ان انڊيا ان جو سبب مٽيءَ جي پتلي گھول جي تهه ۽ آڪسيجن گھٽائي پچائڻ جي عمل کي ٻڌائي ٿي، ۽ ٻيا ذريعا پچائڻ دوران روڪيل دونهين ۽ ڀٽيءَ کان ٻاهر رکيل آڪسيجن جو ذڪر ڪن ٿا. اڪريل ڊيزائنن ۾ چانديءَ رنگو پائوڊر ڀريو وڃي ٿو، جنهن کي ذريعا قلعي؛ پارو ۽ قلعي؛ جست ۽ پارو؛ شيهو، جست ۽ پارو؛ يا شيشو، جست ۽ پارو ٻڌائين ٿا. روايتي طور پرجاپتي ڪنڀارن جو ٺاهيل هي ڪنڀاري ڪم هڪ رجسٽرڊ جاگرافيائي نشاني آهي، جنهن کي 2015 ۾ جي آءِ ٽيگ مليو.",
    ta: "நிசாமாபாத் கருப்பு மட்பாண்டம், உத்தரப்பிரதேசத்தின் ஆசம்கர் மாவட்டத்தில் உள்ள நிசாமாபாத்தில் செய்யப்படும், அடர்நிறப் பளபளப்பான உடலும், வெள்ளி நிற வடிவங்கள் பொறிக்கப்பட்ட மினுமினுக்கும் கருப்பு மேற்பரப்பும் கொண்ட ஒரு களிமண் பாண்டம். அதன் கருப்பு நிறம் வண்ணப்பூச்சு அல்ல என்று ஃபோக்ஆர்ட்டோபீடியா குறிப்பிடுகிறது; ஹேண்ட்மேட் இன் இந்தியா, களிமண் குழம்புப் பூச்சையும் ஒடுக்கச் சுடுதலையும் காரணமாகக் கூறுகிறது; பிற மூலங்கள், சுடும்போது உள்ளே அடைக்கப்படும் புகையையும் சூளைக்குள் ஆக்சிஜன் புகாமல் தடுக்கப்படுவதையும் விவரிக்கின்றன. பொறிக்கப்பட்ட வடிவமைப்புகளில் வெள்ளி போன்ற ஒரு தூள் நிரப்பப்படுகிறது; அதை மூலங்கள் வெள்ளீயம் என்றும், பாதரசமும் வெள்ளீயமும் என்றும், துத்தநாகமும் பாதரசமும் என்றும், ஈயம், துத்தநாகம், பாதரசம் என்றும், அல்லது கண்ணாடி, துத்தநாகம், பாதரசம் என்றும் விவரிக்கின்றன. பாரம்பரியமாகப் பிரஜாபதி குயவர்களால் செய்யப்படும் இது, 2015-இல் ஜிஐ குறியீடு பெற்ற ஒரு பதிவு செய்யப்பட்ட புவிசார் குறியீடு.",
    te: "నిజామాబాద్ నల్ల మట్టి పాత్రలు, ఉత్తర ప్రదేశ్‌లోని అజంగఢ్ జిల్లాలో ఉన్న నిజామాబాద్‌లో తయారయ్యే మట్టి వస్తువులు; వీటి దేహం ముదురు రంగులో మెరుస్తూ ఉంటుంది, మెరిసే నల్లని ఉపరితలంపై వెండి రంగు నమూనాలను చెక్కుతారు. దీని నలుపు పెయింట్ కాదని ఫోక్ఆర్టోపీడియా పేర్కొంటుంది; హ్యాండ్‌మేడ్ ఇన్ ఇండియా దానిని మట్టి ద్రావణ పూతకు, క్షయకరణ కాల్పుకు ఆపాదిస్తుంది; ఇతర మూలాలు కాల్చేటప్పుడు లోపల బంధించిన పొగను, బట్టీలోకి ఆక్సిజన్ రాకుండా చేయడాన్ని వర్ణిస్తాయి. చెక్కిన డిజైన్లను వెండి రంగు పొడితో నింపుతారు; మూలాలు దానిని తగరంగా; పాదరసం మరియు తగరంగా; తుత్తునాగం మరియు పాదరసంగా; సీసం, తుత్తునాగం మరియు పాదరసంగా; లేదా గాజు, తుత్తునాగం మరియు పాదరసంగా వర్ణిస్తాయి. సాంప్రదాయంగా ప్రజాపతి కుమ్మరులు తయారు చేసే ఇది ఒక నమోదైన భౌగోళిక గుర్తింపు; దీనికి 2015లో జీఐ ట్యాగ్ లభించింది.",
    ur: "نظام آباد کی بلیک پاٹری اتر پردیش کے ضلع اعظم گڑھ کے نظام آباد میں بننے والے مٹی کے برتن ہیں، جن کا بدن گہرا اور چمکدار ہوتا ہے اور جن کی چمکیلی سیاہ سطح پر روپہلے نقش کندہ کیے جاتے ہیں۔ فوک آرٹوپیڈیا کے مطابق اس کا سیاہ رنگ پینٹ نہیں ہے، ہینڈ میڈ ان انڈیا اس کا سبب مٹی کے گاڑھے گھول کی تہہ اور تخفیفی پکائی کو قرار دیتا ہے، اور دوسرے ماخذ پکائی کے دوران روکے گئے دھوئیں اور بھٹی سے باہر رکھی گئی آکسیجن کا ذکر کرتے ہیں۔ کندہ کیے گئے ڈیزائنوں میں ایک روپہلا سفوف بھرا جاتا ہے، جسے ماخذ مختلف طور پر بیان کرتے ہیں: رانگا؛ پارا اور رانگا؛ جست اور پارا؛ سیسہ، جست اور پارا؛ یا شیشہ، جست اور پارا۔ روایتی طور پر پرجاپتی کمہاروں کے ہاتھوں بننے والی یہ پاٹری ایک رجسٹر شدہ جغرافیائی نشان ہے، جسے 2015 میں جی آئی ٹیگ ملا۔"
  },
  "Krishnanagar Terracotta": {
    gu: "કૃષ્ણનગરનું ટેરાકોટા",
    kn: "ಕೃಷ್ಣನಗರದ ಟೆರಾಕೋಟಾ",
    ks: "کرِٛشن نگر ٹیراکوٹا",
    ml: "കൃഷ്ണനഗർ ടെറാക്കോട്ട",
    mr: "कृष्णनगरचे टेराकोटा",
    or: "କୃଷ୍ଣନଗର ପୋଡ଼ାମାଟି",
    pa: "ਕ੍ਰਿਸ਼ਨਨਗਰ ਦਾ ਟੈਰਾਕੋਟਾ",
    sd: "ڪرشن نگر جو ٽيراڪوٽا",
    ta: "கிருஷ்ணாநகர் சுடுமண்",
    te: "కృష్ణానగర్ టెర్రకోటా",
    ur: "کرشن نگر کا ٹیراکوٹا"
  },
  "Ghurni Clay Doll Craft": {
    gu: "ઘૂર્ણીની માટીની ઢીંગલીની હસ્તકલા",
    kn: "ಘೂರ್ಣಿಯ ಜೇಡಿಮಣ್ಣಿನ ಗೊಂಬೆ ಕರಕುಶಲ ಕಲೆ",
    ks: "گھُرنی مٹی گُڑیا دستکٲری",
    ml: "ഘൂർണി കളിമൺ പാവ കരകൗശലം",
    mr: "घूर्णीची मातीच्या बाहुल्यांची हस्तकला",
    or: "ଘୂର୍ଣ୍ଣି ମାଟି କଣ୍ଢେଇ କାରୁଶିଳ୍ପ",
    pa: "ਘੂਰਣੀ ਦੀ ਮਿੱਟੀ ਦੀਆਂ ਗੁੱਡੀਆਂ ਦੀ ਦਸਤਕਾਰੀ",
    sd: "گھورڻيءَ جي مٽيءَ جي گڏين جي دستڪاري",
    ta: "குர்னி களிமண் பொம்மைக் கைவினை",
    te: "ఘూర్ణి మట్టి బొమ్మల హస్తకళ",
    ur: "گھورنی کی مٹی کی گڑیوں کی دستکاری"
  },
  "Ghurni, a neighbourhood of Krishnanagar in Nadia district, West Bengal, is the centre for the production of clay dolls often called Krishnanagar clay dolls. The dolls are famed for realistic depictions of everyday village life, and the doll makers also make life-like models of eminent personalities and idols of deities. In 1728 Maharaja Krishnachandra brought potters to Krishnanagar from Dacca and Natore, and doll making at Ghurni gained momentum under his patronage. The Pal families are inseparable from the history of the clay dolls of Krishnanagar, a Deccan Herald feature says. The Centre's December 2026 report records a prototype from its Toolkit Workshops, a mechanical guided-plunger clay base former in four sizes, as delivered to artisans in Ghurni.": {
    gu: "પશ્ચિમ બંગાળના નદિયા જિલ્લામાં કૃષ્ણનગરનો એક વિસ્તાર, ઘૂર્ણી, માટીની એવી ઢીંગલીઓના ઉત્પાદનનું કેન્દ્ર છે, જેમને ઘણી વાર કૃષ્ણનગરની માટીની ઢીંગલીઓ કહેવામાં આવે છે. આ ઢીંગલીઓ ગામના રોજિંદા જીવનનાં વાસ્તવિક નિરૂપણ માટે પ્રખ્યાત છે, અને ઢીંગલી બનાવનારાઓ જાણીતી હસ્તીઓની આબેહૂબ પ્રતિકૃતિઓ અને દેવતાઓની મૂર્તિઓ પણ બનાવે છે. 1728માં મહારાજા કૃષ્ણચંદ્ર ઢાકા અને નાટોરથી કુંભારોને કૃષ્ણનગર લાવ્યા, અને તેમના આશ્રય હેઠળ ઘૂર્ણીમાં ઢીંગલી બનાવવાના કામને વેગ મળ્યો. ડેક્કન હેરાલ્ડના એક ફીચર અનુસાર પાલ પરિવારો કૃષ્ણનગરની માટીની ઢીંગલીઓના ઇતિહાસથી અવિભાજ્ય છે. કેન્દ્રનો ડિસેમ્બર 2026નો અહેવાલ નોંધે છે કે તેની ટૂલકિટ કાર્યશાળાઓમાંથી નીકળેલો એક પ્રોટોટાઇપ, ચાર કદમાં બનેલું, માર્ગદર્શિત પ્લંજરવાળું માટીનો પાયો ઘડવાનું યાંત્રિક સાધન, ઘૂર્ણીના કારીગરો સુધી પહોંચાડવામાં આવ્યું છે.",
    kn: "ಪಶ್ಚಿಮ ಬಂಗಾಳದ ನಾಡಿಯಾ ಜಿಲ್ಲೆಯಲ್ಲಿರುವ ಕೃಷ್ಣನಗರದ ಒಂದು ಬಡಾವಣೆಯಾದ ಘೂರ್ಣಿ, ಹಲವೊಮ್ಮೆ ಕೃಷ್ಣನಗರದ ಜೇಡಿಮಣ್ಣಿನ ಗೊಂಬೆಗಳು ಎಂದು ಕರೆಯಲಾಗುವ ಜೇಡಿಮಣ್ಣಿನ ಗೊಂಬೆಗಳ ಉತ್ಪಾದನಾ ಕೇಂದ್ರವಾಗಿದೆ. ಹಳ್ಳಿಯ ದೈನಂದಿನ ಜೀವನದ ವಾಸ್ತವಿಕ ಚಿತ್ರಣಕ್ಕೆ ಈ ಗೊಂಬೆಗಳು ಹೆಸರುವಾಸಿಯಾಗಿವೆ, ಮತ್ತು ಗೊಂಬೆ ತಯಾರಕರು ಗಣ್ಯ ವ್ಯಕ್ತಿಗಳ ಜೀವಂತವೆನಿಸುವ ಪ್ರತಿರೂಪಗಳನ್ನೂ ದೇವತೆಗಳ ವಿಗ್ರಹಗಳನ್ನೂ ತಯಾರಿಸುತ್ತಾರೆ. 1728ರಲ್ಲಿ ಮಹಾರಾಜ ಕೃಷ್ಣಚಂದ್ರ ಅವರು ಢಾಕಾ ಮತ್ತು ನಾಟೋರ್‌ನಿಂದ ಕುಂಬಾರರನ್ನು ಕೃಷ್ಣನಗರಕ್ಕೆ ಕರೆತಂದರು, ಮತ್ತು ಅವರ ಆಶ್ರಯದಲ್ಲಿ ಘೂರ್ಣಿಯಲ್ಲಿ ಗೊಂಬೆ ತಯಾರಿಕೆ ವೇಗ ಪಡೆಯಿತು. ಪಾಲ್ ಕುಟುಂಬಗಳು ಕೃಷ್ಣನಗರದ ಜೇಡಿಮಣ್ಣಿನ ಗೊಂಬೆಗಳ ಇತಿಹಾಸದಿಂದ ಬೇರ್ಪಡಿಸಲಾಗದವು ಎಂದು ಡೆಕ್ಕನ್ ಹೆರಾಲ್ಡ್‌ನ ಒಂದು ವಿಶೇಷ ಲೇಖನ ಹೇಳುತ್ತದೆ. ಕೇಂದ್ರದ ಡಿಸೆಂಬರ್ 2026ರ ವರದಿಯು, ಅದರ ಟೂಲ್‌ಕಿಟ್ ಕಾರ್ಯಾಗಾರಗಳಿಂದ ಮೂಡಿದ ಒಂದು ಮೂಲಮಾದರಿಯನ್ನು — ನಾಲ್ಕು ಗಾತ್ರಗಳಲ್ಲಿರುವ, ಮಾರ್ಗದರ್ಶಿತ ಪ್ಲಂಜರ್ ಬಳಸಿ ಜೇಡಿಮಣ್ಣಿನ ತಳಭಾಗವನ್ನು ರೂಪಿಸುವ ಯಾಂತ್ರಿಕ ಸಾಧನವನ್ನು — ಘೂರ್ಣಿಯ ಕುಶಲಕರ್ಮಿಗಳಿಗೆ ತಲುಪಿಸಲಾಗಿದೆ ಎಂದು ದಾಖಲಿಸುತ್ತದೆ.",
    ks: "مغربی بنگالٕکِس ندیا ضِلس منٛز کرِٛشن نگرُک اکھ محلہٕ، گھُرنی، چھُ مٹی ہٕنٛدین تِمن گُڑیاہن ہٕنٛزِ پیداوار ہُنٛد مرکز، یِمن اکثر کرِٛشن نگر مٹی گُڑیا ونان چھِ۔ یِم گُڑیا چھےٚ گامٕچہِ روزمرہٕ زندگی ہٕنٛزِ حقیقت پسندانہٕ عکاسی خٲطرٕ مشہور، تہٕ گُڑیا بناون وٲلؠ چھِ نامور شخصیاتن ہٕنٛدؠ جاندار ماڈل تہٕ دیوی دیوتاہن ہٕنٛزٕ مورتہٕ تہِ بناوان۔ 1728 منٛز اَنؠ مہاراجہ کرِٛشن چندرن ڈھاکہ تہٕ ناٹور پؠٹھٕ کرٛال کرِٛشن نگر، تہٕ تَسٕنٛزِ سرپرستی منٛز آیہِ گھُرنی منٛز گُڑیا بناونس تیزی۔ دکن ہیرالڈ کِس أکِس فیچرس مطٲبق چھِ پال خاندان کرِٛشن نگرٕچن مٹی گُڑیاہن ہٕنٛزِ تٲریخہِ سٟتؠ لازم و ملزوم۔ مرکزٕچ دَسَمبَر 2026 رپورٹ چھےٚ درٕج کران زِ امہِ کین ٹول کِٹ ورکشاپن منٛزٕ نیرمُت اکھ پروٹوٹائپ — ژورن سائزن منٛز بنیمُت، گائیڈڈ پلنجرٕ سٟتؠ مٹی ہٕنٛز بنیاد بناون وول میکانیکی اوزار — چھُ گھُرنی ہٕنٛدین دستکارن تام واتناونہٕ آمُت۔",
    ml: "പശ്ചിമ ബംഗാളിലെ നാദിയ ജില്ലയിലുള്ള കൃഷ്ണനഗറിന്റെ ഒരു ഭാഗമായ ഘൂർണി, കൃഷ്ണനഗർ കളിമൺ പാവകൾ എന്ന് പലപ്പോഴും വിളിക്കപ്പെടുന്ന കളിമൺ പാവകളുടെ നിർമാണ കേന്ദ്രമാണ്. ഗ്രാമത്തിലെ ദൈനംദിന ജീവിതത്തിന്റെ യഥാർഥ ചിത്രീകരണങ്ങൾക്കു പേരുകേട്ടവയാണ് ഈ പാവകൾ; പാവനിർമാതാക്കൾ പ്രമുഖ വ്യക്തികളുടെ ജീവൻ തുടിക്കുന്ന രൂപങ്ങളും ദേവതാവിഗ്രഹങ്ങളും നിർമിക്കാറുമുണ്ട്. 1728-ൽ മഹാരാജാ കൃഷ്ണചന്ദ്ര ധാക്കയിൽനിന്നും നാട്ടോറിൽനിന്നും കുശവരെ കൃഷ്ണനഗറിലേക്കു കൊണ്ടുവന്നു; അദ്ദേഹത്തിന്റെ രക്ഷാകർതൃത്വത്തിൽ ഘൂർണിയിലെ പാവനിർമാണം ശക്തിപ്രാപിച്ചു. കൃഷ്ണനഗറിലെ കളിമൺ പാവകളുടെ ചരിത്രത്തിൽനിന്ന് പാൽ കുടുംബങ്ങളെ വേർതിരിക്കാനാവില്ലെന്ന് ഡെക്കാൺ ഹെറാൾഡിലെ ഒരു ഫീച്ചർ പറയുന്നു. കേന്ദ്രത്തിന്റെ ടൂൾകിറ്റ് ശിൽപശാലകളിൽനിന്നുള്ള ഒരു പ്രോട്ടോടൈപ്പ്, നാലു വലുപ്പങ്ങളിലുള്ള, വഴികാട്ടിയുള്ള പ്ലഞ്ചർ ഉപയോഗിച്ച് കളിമൺ അടിഭാഗം രൂപപ്പെടുത്തുന്ന ഒരു യാന്ത്രിക ഉപകരണം, ഘൂർണിയിലെ കരകൗശല കലാകാരന്മാർക്ക് എത്തിച്ചുകൊടുത്തതായി കേന്ദ്രത്തിന്റെ 2026 ഡിസംബറിലെ റിപ്പോർട്ട് രേഖപ്പെടുത്തുന്നു.",
    mr: "पश्चिम बंगालमधील नदिया जिल्ह्यातील कृष्णनगरचा एक भाग असलेले घूर्णी हे, अनेकदा कृष्णनगरच्या मातीच्या बाहुल्या म्हणून ओळखल्या जाणाऱ्या, मातीच्या बाहुल्यांच्या उत्पादनाचे केंद्र आहे. या बाहुल्या गावाकडच्या दैनंदिन जीवनाच्या वास्तववादी चित्रणासाठी प्रसिद्ध आहेत, आणि बाहुल्या बनवणारे प्रख्यात व्यक्तींच्या हुबेहूब प्रतिकृती आणि देवदेवतांच्या मूर्तीही बनवतात. 1728 मध्ये महाराजा कृष्णचंद्र यांनी ढाका आणि नाटोर येथून कुंभारांना कृष्णनगरला आणले, आणि त्यांच्या आश्रयाखाली घूर्णी येथे बाहुल्या बनवण्याच्या कामाला गती मिळाली. डेक्कन हेराल्डमधील एका विशेष लेखानुसार पाल कुटुंबे कृष्णनगरच्या मातीच्या बाहुल्यांच्या इतिहासापासून अविभाज्य आहेत. केंद्राच्या डिसेंबर 2026 च्या अहवालात नोंद आहे की त्याच्या टूलकिट कार्यशाळांमधून आलेला एक प्रोटोटाइप — चार आकारांतील, मार्गदर्शित प्लंजरने मातीचा तळ घडवणारे यांत्रिक साधन — घूर्णी येथील कारागिरांपर्यंत पोहोचवण्यात आला आहे.",
    or: "ପଶ୍ଚିମବଙ୍ଗର ନଦିଆ ଜିଲ୍ଲାର କୃଷ୍ଣନଗରର ଏକ ପଡ଼ା, ଘୂର୍ଣ୍ଣି, ସେହି ମାଟି କଣ୍ଢେଇ ଉତ୍ପାଦନର କେନ୍ଦ୍ର, ଯାହାକୁ ପ୍ରାୟତଃ କୃଷ୍ଣନଗରର ମାଟି କଣ୍ଢେଇ କୁହାଯାଏ। ଏହି କଣ୍ଢେଇଗୁଡ଼ିକ ଗାଁର ଦୈନନ୍ଦିନ ଜୀବନର ବାସ୍ତବ ଚିତ୍ରଣ ପାଇଁ ପ୍ରସିଦ୍ଧ, ଏବଂ କଣ୍ଢେଇ ନିର୍ମାତାମାନେ ବିଶିଷ୍ଟ ବ୍ୟକ୍ତିଙ୍କ ଜୀବନ୍ତ ପ୍ରତିମୂର୍ତ୍ତି ଓ ଦେବଦେବୀଙ୍କ ମୂର୍ତ୍ତି ମଧ୍ୟ ତିଆରି କରନ୍ତି। 1728ରେ ମହାରାଜା କୃଷ୍ଣଚନ୍ଦ୍ର ଢାକା ଓ ନାଟୋରରୁ କୁମ୍ଭାରମାନଙ୍କୁ କୃଷ୍ଣନଗରକୁ ଆଣିଥିଲେ, ଏବଂ ତାଙ୍କ ପୃଷ୍ଠପୋଷକତାରେ ଘୂର୍ଣ୍ଣିରେ କଣ୍ଢେଇ ତିଆରି ଗତି ପାଇଲା। ଡେକାନ ହେରାଲ୍ଡର ଏକ ଫିଚର ଅନୁସାରେ ପାଲ ପରିବାରଗୁଡ଼ିକ କୃଷ୍ଣନଗରର ମାଟି କଣ୍ଢେଇର ଇତିହାସରୁ ଅବିଚ୍ଛେଦ୍ୟ। କେନ୍ଦ୍ରର ଡିସେମ୍ବର 2026 ପ୍ରତିବେଦନରେ ଲିପିବଦ୍ଧ ଅଛି ଯେ ଏହାର ଟୁଲକିଟ କର୍ମଶାଳାରୁ ବାହାରିଥିବା ଏକ ପ୍ରୋଟୋଟାଇପ, ଚାରି ଆକାରରେ ତିଆରି, ନିର୍ଦ୍ଦେଶିତ ପ୍ଲଞ୍ଜରରେ ମାଟିର ଆଧାର ଗଢ଼ିବା ଏକ ଯାନ୍ତ୍ରିକ ଉପକରଣ, ଘୂର୍ଣ୍ଣିର କାରିଗରଙ୍କ ପାଖରେ ପହଞ୍ଚାଇ ଦିଆଯାଇଛି।",
    pa: "ਪੱਛਮੀ ਬੰਗਾਲ ਦੇ ਨਾਦੀਆ ਜ਼ਿਲ੍ਹੇ ਵਿੱਚ ਕ੍ਰਿਸ਼ਨਨਗਰ ਦਾ ਇੱਕ ਮੁਹੱਲਾ, ਘੂਰਣੀ, ਮਿੱਟੀ ਦੀਆਂ ਉਨ੍ਹਾਂ ਗੁੱਡੀਆਂ ਦੇ ਉਤਪਾਦਨ ਦਾ ਕੇਂਦਰ ਹੈ, ਜਿਨ੍ਹਾਂ ਨੂੰ ਅਕਸਰ ਕ੍ਰਿਸ਼ਨਨਗਰ ਦੀਆਂ ਮਿੱਟੀ ਦੀਆਂ ਗੁੱਡੀਆਂ ਕਿਹਾ ਜਾਂਦਾ ਹੈ। ਇਹ ਗੁੱਡੀਆਂ ਪਿੰਡ ਦੇ ਰੋਜ਼ਾਨਾ ਜੀਵਨ ਦੇ ਯਥਾਰਥਵਾਦੀ ਚਿਤਰਣ ਲਈ ਮਸ਼ਹੂਰ ਹਨ, ਅਤੇ ਇਨ੍ਹਾਂ ਨੂੰ ਬਣਾਉਣ ਵਾਲੇ ਉੱਘੀਆਂ ਸ਼ਖ਼ਸੀਅਤਾਂ ਦੇ ਜਿਊਂਦੇ-ਜਾਗਦੇ ਮਾਡਲ ਅਤੇ ਦੇਵੀ-ਦੇਵਤਿਆਂ ਦੀਆਂ ਮੂਰਤੀਆਂ ਵੀ ਬਣਾਉਂਦੇ ਹਨ। 1728 ਵਿੱਚ ਮਹਾਰਾਜਾ ਕ੍ਰਿਸ਼ਨਚੰਦਰ ਢਾਕਾ ਅਤੇ ਨਾਟੋਰ ਤੋਂ ਘੁਮਿਆਰਾਂ ਨੂੰ ਕ੍ਰਿਸ਼ਨਨਗਰ ਲਿਆਏ, ਅਤੇ ਉਨ੍ਹਾਂ ਦੀ ਸਰਪ੍ਰਸਤੀ ਹੇਠ ਘੂਰਣੀ ਵਿੱਚ ਗੁੱਡੀਆਂ ਬਣਾਉਣ ਦੇ ਕੰਮ ਨੇ ਜ਼ੋਰ ਫੜਿਆ। ਡੈੱਕਨ ਹੈਰਲਡ ਦੇ ਇੱਕ ਫ਼ੀਚਰ ਅਨੁਸਾਰ ਪਾਲ ਪਰਿਵਾਰ ਕ੍ਰਿਸ਼ਨਨਗਰ ਦੀਆਂ ਮਿੱਟੀ ਦੀਆਂ ਗੁੱਡੀਆਂ ਦੇ ਇਤਿਹਾਸ ਨਾਲ ਅਟੁੱਟ ਤੌਰ ’ਤੇ ਜੁੜੇ ਹੋਏ ਹਨ। ਕੇਂਦਰ ਦੀ ਦਸੰਬਰ 2026 ਦੀ ਰਿਪੋਰਟ ਵਿੱਚ ਦਰਜ ਹੈ ਕਿ ਉਸ ਦੀਆਂ ਟੂਲਕਿਟ ਵਰਕਸ਼ਾਪਾਂ ਤੋਂ ਨਿਕਲਿਆ ਇੱਕ ਪ੍ਰੋਟੋਟਾਈਪ — ਚਾਰ ਆਕਾਰਾਂ ਵਿੱਚ ਬਣਿਆ, ਨਿਰਦੇਸ਼ਿਤ ਪਲੰਜਰ ਨਾਲ ਮਿੱਟੀ ਦਾ ਆਧਾਰ ਘੜਨ ਵਾਲਾ ਮਸ਼ੀਨੀ ਸੰਦ — ਘੂਰਣੀ ਦੇ ਕਾਰੀਗਰਾਂ ਤੱਕ ਪਹੁੰਚਾ ਦਿੱਤਾ ਗਿਆ ਹੈ।",
    sd: "اولهه بنگال جي نديا ضلعي ۾ ڪرشن نگر جو هڪ پاڙو، گھورڻي، مٽيءَ جي انهن گڏين جي پيداوار جو مرڪز آهي جن کي اڪثر ڪرشن نگر جون مٽيءَ جون گڏيون سڏيو وڃي ٿو. اهي گڏيون ڳوٺ جي روزمره زندگيءَ جي حقيقي عڪاسيءَ لاءِ مشهور آهن، ۽ گڏيون ٺاهيندڙ نامور شخصيتن جا اصل جهڙا مجسما ۽ ديوتائن جون مورتيون به ٺاهين ٿا. 1728 ۾ مهاراجا ڪرشن چندر ڍاڪا ۽ ناٽور مان ڪنڀارن کي ڪرشن نگر وٺي آيو، ۽ سندس سرپرستيءَ ۾ گھورڻيءَ ۾ گڏيون ٺاهڻ جي ڪم کي رفتار ملي. ڊيڪن هيرالڊ جي هڪ فيچر موجب پال خاندان ڪرشن نگر جي مٽيءَ جي گڏين جي تاريخ کان الڳ نٿا ڪري سگھجن. مرڪز جي ڊسمبر 2026 جي رپورٽ ۾ درج آهي ته ان جي ٽول ڪٽ ورڪشاپن مان نڪتل هڪ پروٽوٽائپ — چئن ماپن ۾، رهنمائي ڪندڙ پلنجر سان مٽيءَ جو بنياد ٺاهيندڙ هڪ مشيني اوزار — گھورڻيءَ ۾ ڪاريگرن تائين پهچايو ويو آهي.",
    ta: "மேற்கு வங்காளத்தின் நதியா மாவட்டத்தில் உள்ள கிருஷ்ணாநகரின் ஒரு பகுதியான குர்னி, பெரும்பாலும் கிருஷ்ணாநகர் களிமண் பொம்மைகள் என்று அழைக்கப்படும் களிமண் பொம்மைகளின் உற்பத்தி மையமாகும். அன்றாடக் கிராம வாழ்க்கையின் யதார்த்தமான சித்தரிப்புகளுக்காக இந்தப் பொம்மைகள் புகழ்பெற்றவை; பொம்மை செய்பவர்கள் புகழ்பெற்ற ஆளுமைகளின் உயிரோட்டமான மாதிரிகளையும் தெய்வச் சிலைகளையும் கூடச் செய்கின்றனர். 1728-இல் மகாராஜா கிருஷ்ணசந்திரா டாக்கா, நாட்டோர் ஆகிய இடங்களிலிருந்து குயவர்களைக் கிருஷ்ணாநகருக்கு அழைத்து வந்தார்; அவரது ஆதரவில் குர்னியில் பொம்மை செய்தல் வேகம் பெற்றது. கிருஷ்ணாநகர் களிமண் பொம்மைகளின் வரலாற்றிலிருந்து பால் குடும்பங்களைப் பிரிக்க முடியாது என்று டெக்கான் ஹெரால்டில் வெளியான சிறப்புக் கட்டுரை ஒன்று கூறுகிறது. மையத்தின் டிசம்பர் 2026 அறிக்கை, அதன் கருவித்தொகுப்புப் பயிலரங்குகளிலிருந்து உருவான ஒரு முன்வடிவம் — நான்கு அளவுகளிலான, வழிநடத்தப்படும் உலக்கை கொண்ட இயந்திரவியல் களிமண் அடித்தள உருவாக்கி — குர்னியில் உள்ள கைவினைஞர்களிடம் ஒப்படைக்கப்பட்டதாகப் பதிவு செய்கிறது.",
    te: "పశ్చిమ బెంగాల్‌లోని నదియా జిల్లాలో కృష్ణానగర్‌లోని ఒక ప్రాంతమైన ఘూర్ణి, తరచుగా కృష్ణానగర్ మట్టి బొమ్మలు అని పిలిచే మట్టి బొమ్మల ఉత్పత్తికి కేంద్రం. గ్రామాల దైనందిన జీవితాన్ని వాస్తవికంగా చిత్రించడానికి ఈ బొమ్మలు ప్రసిద్ధి; బొమ్మల తయారీదారులు ప్రముఖ వ్యక్తుల సజీవ ప్రతిరూపాలను, దేవతా విగ్రహాలను కూడా తయారు చేస్తారు. 1728లో మహారాజా కృష్ణచంద్ర ఢాకా, నాటోర్‌ల నుండి కుమ్మరులను కృష్ణానగర్‌కు తీసుకువచ్చారు; ఆయన పోషణలో ఘూర్ణిలో బొమ్మల తయారీ ఊపందుకుంది. కృష్ణానగర్ మట్టి బొమ్మల చరిత్ర నుండి పాల్ కుటుంబాలను వేరు చేయలేమని డెక్కన్ హెరాల్డ్ కథనం ఒకటి పేర్కొంటుంది. కేంద్రం టూల్‌కిట్ కార్యశాలల నుండి వచ్చిన ఒక ప్రోటోటైప్ — నాలుగు పరిమాణాలలో, మార్గదర్శక ప్లంజర్‌తో మట్టి అడుగు భాగాన్ని రూపొందించే యాంత్రిక సాధనం — ఘూర్ణిలోని హస్తకళాకారులకు అందజేయబడినట్లు కేంద్రం డిసెంబర్ 2026 నివేదిక నమోదు చేసింది.",
    ur: "مغربی بنگال کے ضلع ندیا میں کرشن نگر کا ایک محلہ، گھورنی، مٹی کی ان گڑیوں کی تیاری کا مرکز ہے جنہیں اکثر کرشن نگر کی مٹی کی گڑیاں کہا جاتا ہے۔ یہ گڑیاں گاؤں کی روزمرہ زندگی کی حقیقت پسندانہ عکاسی کے لیے مشہور ہیں، اور گڑیاں بنانے والے ممتاز شخصیات کے جیتے جاگتے ماڈل اور دیوی دیوتاؤں کی مورتیاں بھی بناتے ہیں۔ 1728 میں مہاراجہ کرشن چندر ڈھاکہ اور ناٹور سے کمہاروں کو کرشن نگر لائے، اور ان کی سرپرستی میں گھورنی میں گڑیا سازی نے زور پکڑا۔ دکن ہیرالڈ کے ایک فیچر کے مطابق پال خاندان کرشن نگر کی مٹی کی گڑیوں کی تاریخ سے الگ نہیں کیے جا سکتے۔ مرکز کی دسمبر 2026 کی رپورٹ میں درج ہے کہ اس کی ٹول کٹ ورکشاپس سے نکلا ایک پروٹوٹائپ، یعنی چار سائزوں میں بنا، گائیڈڈ پلنجر سے مٹی کی بنیاد ڈھالنے والا میکانیکی آلہ، گھورنی کے کاریگروں تک پہنچا دیا گیا ہے۔"
  },
  "Mud & Mirror Work (Lippon Painting)": {
    gu: "માટી અને આભલાંનું કામ (લીંપણ ચિત્રકામ)",
    kn: "ಮಣ್ಣು ಮತ್ತು ಕನ್ನಡಿ ಕೆಲಸ (ಲಿಪ್ಪನ್ ಚಿತ್ರಕಲೆ)",
    ks: "مٹی تہٕ شیشہٕ کٲم (لِپن مصوری)",
    ml: "മണ്ണും കണ്ണാടിയും കൊണ്ടുള്ള പണി (ലിപ്പൻ ചിത്രകല)",
    mr: "माती आणि आरशांचे काम (लिप्पन चित्रकला)",
    or: "ମାଟି ଓ ଦର୍ପଣ କାମ (ଲିପ୍ପନ ଚିତ୍ରକଳା)",
    pa: "ਮਿੱਟੀ ਅਤੇ ਸ਼ੀਸ਼ੇ ਦਾ ਕੰਮ (ਲਿੱਪਨ ਚਿੱਤਰਕਾਰੀ)",
    sd: "مٽيءَ ۽ شيشي جو ڪم (لپن مصوري)",
    ta: "மண் மற்றும் கண்ணாடி வேலை (லிப்பன் ஓவியம்)",
    te: "మట్టి మరియు అద్దాల పని (లిప్పన్ చిత్రకళ)",
    ur: "مٹی اور آئینے کا کام (لپن مصوری)"
  },
  "Lippan kaam, or mud and mirror work, is a traditional mural craft of Kutch, also called Chittar Kaam, renowned for its intricate motifs. It embellishes the interior and exterior walls of the circular adobes known as bhungas, and is practised mainly by the Rabari, Kumbhar, Marwada Harijan and Mutwa communities. A dough of dung and clay is laid onto a pattern and mirrors are added, and the work takes days to dry before it is coloured.": {
    gu: "લીંપણ કામ, એટલે કે માટી અને આભલાંનું કામ, કચ્છની એક પરંપરાગત ભીંતચિત્ર હસ્તકલા છે, જેને ચિત્તર કામ પણ કહેવામાં આવે છે અને જે તેનાં બારીક મોટિફ માટે પ્રખ્યાત છે. તે ભૂંગા તરીકે ઓળખાતાં ગોળાકાર માટીનાં ઘરોની અંદરની અને બહારની દીવાલોને શણગારે છે, અને મુખ્યત્વે રબારી, કુંભાર, મારવાડા હરિજન અને મુતવા સમુદાયોમાં પ્રચલિત છે. છાણ અને માટીનો ગૂંદેલો લોંદો એક ભાત પર મૂકવામાં આવે છે અને તેમાં આભલાં ઉમેરવામાં આવે છે, અને રંગવામાં આવે તે પહેલાં આ કામને સુકાતાં દિવસો લાગે છે.",
    kn: "ಲಿಪ್ಪನ್ ಕಾಮ್, ಅಂದರೆ ಮಣ್ಣು ಮತ್ತು ಕನ್ನಡಿ ಕೆಲಸ, ಕಚ್‌ನ ಒಂದು ಸಾಂಪ್ರದಾಯಿಕ ಭಿತ್ತಿಚಿತ್ರ ಕರಕುಶಲ ಕಲೆ; ಇದನ್ನು ಚಿತ್ತರ್ ಕಾಮ್ ಎಂದೂ ಕರೆಯಲಾಗುತ್ತದೆ, ಮತ್ತು ಇದು ತನ್ನ ಸೂಕ್ಷ್ಮ ಚಿತ್ತಾರಗಳಿಗೆ ಹೆಸರುವಾಸಿಯಾಗಿದೆ. ಭುಂಗಾ ಎಂದು ಕರೆಯಲಾಗುವ ವೃತ್ತಾಕಾರದ ಮಣ್ಣಿನ ಮನೆಗಳ ಒಳಗಿನ ಮತ್ತು ಹೊರಗಿನ ಗೋಡೆಗಳನ್ನು ಇದು ಅಲಂಕರಿಸುತ್ತದೆ, ಮತ್ತು ಮುಖ್ಯವಾಗಿ ರಬಾರಿ, ಕುಂಭಾರ್, ಮಾರ್ವಾಡಾ ಹರಿಜನ ಮತ್ತು ಮುತ್ವಾ ಸಮುದಾಯಗಳಲ್ಲಿ ಆಚರಣೆಯಲ್ಲಿದೆ. ಸಗಣಿ ಮತ್ತು ಜೇಡಿಮಣ್ಣಿನ ಕಲಸಿದ ಮಿಶ್ರಣವನ್ನು ಒಂದು ಚಿತ್ತಾರದ ಮೇಲೆ ಹಚ್ಚಿ ಕನ್ನಡಿಗಳನ್ನು ಸೇರಿಸಲಾಗುತ್ತದೆ, ಮತ್ತು ಬಣ್ಣ ಹಚ್ಚುವ ಮೊದಲು ಈ ಕೆಲಸ ಒಣಗಲು ಹಲವು ದಿನಗಳು ಬೇಕಾಗುತ್ತವೆ.",
    ks: "لِپن کام، یعنی مٹی تہٕ شیشہٕ کٲم، چھےٚ کَچھٕچ اکھ روایتی دیواری دستکٲری، یتھ چِتر کام تہِ ونان چھِ تہٕ یۄس پنٕنین باریک نمونن خٲطرٕ مشہور چھےٚ۔ یہِ چھےٚ بھُنگا ناوٕ سٟتؠ زاننہٕ یِنہٕ وٲلین گول کچہٕ گرن ہٕنٛزٕ انٛدرِم تہٕ نیٚبرِم دیوارہٕ سجاوان، تہٕ یہِ چھےٚ خاص کر رباری، کُمبھار، مارواڑا ہریجن تہٕ مُتوا برادرین ہٕنٛدِ ذریعہٕ کرنہٕ یِوان۔ گوبر تہٕ مٹی ہُنٛد گۄنٛدنہٕ آمُت مرکب چھُ أکِس نمونس پؠٹھ لاگنہٕ یِوان تہٕ امہِ منٛز چھِ شیشہٕ جڑنہٕ یِوان، تہٕ رنگنہٕ برٛونٛہہ چھِ یتھ کامہِ ہۄکھنس واریاہ دۄہ لگان۔",
    ml: "മണ്ണും കണ്ണാടിയും കൊണ്ടുള്ള പണിയായ ലിപ്പൻ കാം, ചിത്തർ കാം എന്നും അറിയപ്പെടുന്ന, കച്ചിലെ ഒരു പരമ്പരാഗത ചുവർചിത്ര കരകൗശലമാണ്; സൂക്ഷ്മമായ മോട്ടിഫുകൾക്ക് ഇതു പ്രസിദ്ധമാണ്. ഭൂംഗകൾ എന്നറിയപ്പെടുന്ന വൃത്താകൃതിയിലുള്ള മൺവീടുകളുടെ അകത്തെയും പുറത്തെയും ചുവരുകളെ ഇത് അലങ്കരിക്കുന്നു; പ്രധാനമായും റബാരി, കുംഭാർ, മാർവാഡ ഹരിജൻ, മുത്വ സമുദായങ്ങളാണ് ഇതു ചെയ്യുന്നത്. ചാണകവും കളിമണ്ണും കുഴച്ച മിശ്രിതം ഒരു രൂപമാതൃകയിൽ പതിപ്പിച്ച് കണ്ണാടിക്കഷണങ്ങൾ ചേർക്കുന്നു; നിറം നൽകുന്നതിനു മുമ്പ് ഈ പണി ഉണങ്ങാൻ ദിവസങ്ങളെടുക്കും.",
    mr: "लिप्पन काम, म्हणजेच माती आणि आरशांचे काम, ही कच्छची एक पारंपरिक भित्तिचित्र हस्तकला आहे; तिला चित्तर काम असेही म्हणतात, आणि ती तिच्या बारीक आकृतिबंधांसाठी प्रसिद्ध आहे. भुंगा म्हणून ओळखल्या जाणाऱ्या गोलाकार मातीच्या घरांच्या आतील आणि बाहेरील भिंती ती सजवते, आणि ती मुख्यतः रबारी, कुंभार, मारवाडा हरिजन आणि मुतवा समुदायांमध्ये प्रचलित आहे. शेण आणि माती यांचा मळलेला गोळा एका नक्षीवर लावला जातो आणि त्यात आरसे बसवले जातात, आणि रंगवण्यापूर्वी हे काम सुकायला काही दिवस लागतात.",
    or: "ଲିପ୍ପନ କାମ, ବା ମାଟି ଓ ଦର୍ପଣ କାମ, କଚ୍ଛର ଏକ ପାରମ୍ପରିକ କାନ୍ଥଚିତ୍ର କାରୁଶିଳ୍ପ, ଯାହାକୁ ଚିତ୍ତର କାମ ମଧ୍ୟ କୁହାଯାଏ ଏବଂ ଯାହା ଏହାର ଜଟିଳ ମୋଟିଫ ପାଇଁ ପ୍ରସିଦ୍ଧ। ଏହା ଭୁଙ୍ଗା ନାମରେ ପରିଚିତ ଗୋଲାକାର ମାଟି ଘରର ଭିତର ଓ ବାହାର କାନ୍ଥକୁ ସଜାଏ, ଏବଂ ମୁଖ୍ୟତଃ ରବାରୀ, କୁମ୍ଭାର, ମାରୱାଡ଼ା ହରିଜନ ଓ ମୁତୱା ସମୁଦାୟ ମଧ୍ୟରେ ପ୍ରଚଳିତ। ଗୋବର ଓ ମାଟିର ଏକ ଚକଟା ମିଶ୍ରଣ ଏକ ନକ୍ସା ଉପରେ ଲଗାଯାଇ ଦର୍ପଣ ଖଞ୍ଜାଯାଏ, ଏବଂ ରଙ୍ଗ ଦେବା ପୂର୍ବରୁ କାମଟି ଶୁଖିବାକୁ କିଛି ଦିନ ଲାଗେ।",
    pa: "ਲਿੱਪਨ ਕਾਮ, ਭਾਵ ਮਿੱਟੀ ਅਤੇ ਸ਼ੀਸ਼ੇ ਦਾ ਕੰਮ, ਕੱਛ ਦੀ ਇੱਕ ਰਵਾਇਤੀ ਕੰਧ-ਚਿੱਤਰ ਦਸਤਕਾਰੀ ਹੈ, ਜਿਸ ਨੂੰ ਚਿੱਤਰ ਕਾਮ ਵੀ ਕਿਹਾ ਜਾਂਦਾ ਹੈ ਅਤੇ ਜੋ ਆਪਣੇ ਬਾਰੀਕ ਮੋਟਿਫ਼ਾਂ ਲਈ ਮਸ਼ਹੂਰ ਹੈ। ਇਹ ਭੂੰਗਾ ਕਹਾਉਣ ਵਾਲੇ ਗੋਲ ਕੱਚੇ ਘਰਾਂ ਦੀਆਂ ਅੰਦਰਲੀਆਂ ਅਤੇ ਬਾਹਰਲੀਆਂ ਕੰਧਾਂ ਨੂੰ ਸਜਾਉਂਦੀ ਹੈ, ਅਤੇ ਮੁੱਖ ਤੌਰ ’ਤੇ ਰਬਾਰੀ, ਕੁੰਭਾਰ, ਮਾਰਵਾੜਾ ਹਰੀਜਨ ਅਤੇ ਮੁਤਵਾ ਭਾਈਚਾਰਿਆਂ ਵਿੱਚ ਪ੍ਰਚਲਿਤ ਹੈ। ਗੋਹੇ ਅਤੇ ਮਿੱਟੀ ਦਾ ਗੁੰਨ੍ਹਿਆ ਹੋਇਆ ਮਿਸ਼ਰਣ ਇੱਕ ਨਮੂਨੇ ’ਤੇ ਲਾਇਆ ਜਾਂਦਾ ਹੈ ਅਤੇ ਉਸ ਵਿੱਚ ਸ਼ੀਸ਼ੇ ਜੜੇ ਜਾਂਦੇ ਹਨ, ਅਤੇ ਰੰਗੇ ਜਾਣ ਤੋਂ ਪਹਿਲਾਂ ਇਸ ਕੰਮ ਨੂੰ ਸੁੱਕਣ ਵਿੱਚ ਕਈ ਦਿਨ ਲੱਗਦੇ ਹਨ।",
    sd: "لپن ڪم، يعني مٽيءَ ۽ شيشي جو ڪم، ڪڇ جي هڪ روايتي ديواري دستڪاري آهي، جنهن کي چتر ڪم به چيو وڃي ٿو ۽ جيڪا پنهنجن باريڪ نقشن لاءِ مشهور آهي. اها ڀونگا سڏجندڙ گول ڪچن گھرن جي اندرين ۽ ٻاهرين ديوارن کي سينگاري ٿي، ۽ خاص طور رباري، ڪنڀار، مارواڙا هريجن ۽ متوا برادرين ۾ ڪئي وڃي ٿي. ڇيڻي ۽ مٽيءَ جو ڳوهيل مرڪب هڪ نموني تي لڳايو وڃي ٿو ۽ ان ۾ شيشا جڙيا وڃن ٿا، ۽ رنگ ڏيڻ کان اڳ هن ڪم کي سڪڻ ۾ ڪيترائي ڏينهن لڳن ٿا.",
    ta: "லிப்பன் காம், அதாவது மண் மற்றும் கண்ணாடி வேலை, கட்சின் ஒரு பாரம்பரியச் சுவரோவியக் கைவினை; சித்தர் காம் என்றும் அழைக்கப்படும் இது, அதன் நுட்பமான அலங்கார உருவங்களுக்காகப் புகழ்பெற்றது. புங்கா என்று அழைக்கப்படும் வட்ட வடிவ மண் வீடுகளின் உட்புற, வெளிப்புறச் சுவர்களை இது அழகுபடுத்துகிறது; முக்கியமாக ராப்பரி, கும்பார், மார்வாடா ஹரிஜன், முத்வா சமூகங்களிடையே இது நடைமுறையில் உள்ளது. சாணமும் களிமண்ணும் கலந்து பிசைந்த கலவை ஒரு வடிவத்தின் மீது இடப்பட்டு, கண்ணாடிகள் சேர்க்கப்படுகின்றன; வண்ணம் தீட்டப்படுவதற்கு முன் இந்த வேலை உலர நாட்கணக்கில் ஆகிறது.",
    te: "లిప్పన్ కామ్, అంటే మట్టి మరియు అద్దాల పని, కచ్‌కు చెందిన ఒక సాంప్రదాయ కుడ్యచిత్ర హస్తకళ; దీనిని చిత్తర్ కామ్ అని కూడా పిలుస్తారు; సూక్ష్మమైన మోటిఫ్‌లకు ఇది ప్రసిద్ధి. భుంగాలు అని పిలిచే వృత్తాకారపు మట్టి ఇళ్ల లోపలి, బయటి గోడలను ఇది అలంకరిస్తుంది; దీనిని ప్రధానంగా రబారీ, కుంభార్, మార్వాడా హరిజన్, ముత్వా సమాజాలు ఆచరిస్తాయి. పేడ, మట్టి కలిపిన ముద్దను ఒక నమూనాపై అద్ది, అద్దాలను పొదుగుతారు; రంగులు వేసే ముందు ఈ పని ఆరడానికి కొన్ని రోజులు పడుతుంది.",
    ur: "لپن کام، یعنی مٹی اور آئینے کا کام، کچھ کی ایک روایتی دیواری دستکاری ہے، جسے چتر کام بھی کہا جاتا ہے اور جو اپنے باریک نقوش کے لیے مشہور ہے۔ یہ بھونگا کہلانے والے گول کچے گھروں کی اندرونی اور بیرونی دیواروں کو سجاتی ہے، اور زیادہ تر رباری، کمبھار، مارواڑا ہریجن اور متوا برادریوں میں رائج ہے۔ گوبر اور مٹی کا گندھا ہوا آمیزہ ایک نقش پر لگایا جاتا ہے اور اس میں آئینے لگائے جاتے ہیں، اور رنگے جانے سے پہلے اس کام کو سوکھنے میں کئی دن لگتے ہیں۔"
  },
  "Agra Marble Inlay": {
    gu: "આગ્રાનું આરસ જડતરકામ",
    kn: "ಆಗ್ರಾದ ಅಮೃತಶಿಲೆಯ ಜಡಿತ ಕೆಲಸ",
    ks: "آگرہ سنگ مرمر جڑٲئی",
    ml: "ആഗ്ര മാർബിൾ പതിപ്പുപണി",
    mr: "आग्रा येथील संगमरवरी जडावकाम",
    or: "ଆଗ୍ରା ମାର୍ବଲ ଜଡ଼ାଉ",
    pa: "ਆਗਰਾ ਦੀ ਸੰਗਮਰਮਰ ਦੀ ਜੜਾਈ",
    sd: "آگري جي سنگ مرمر جي جڙاوت",
    ta: "ஆக்ரா பளிங்குக்கல் பதிப்பு வேலை",
    te: "ఆగ్రా పాలరాతి పొదుగు పని",
    ur: "آگرہ کی سنگِ مرمر میں جڑائی"
  },
  "Agra marble inlay, also called parchin kari or pachhikari, is the art of inlaying semi-precious stones into a marble base, a technique that dates back to the Mughal era. The GI application names Nai Ki Mandi, Taj Ganj and the areas around the Taj Mahal in Agra as its main areas, and Live History India and Outlook Traveller report it around Fatehpur Sikri too. Pachikars do the inlay work, with stones such as agate, turquoise, cornelian, jasper, mother of pearl, malachite and lapis lazuli, and stone items are made from Makrana marble among other stones. The craft reached its peak under the Mughals, especially after the Taj Mahal was built, and Agra Stone Inlay Craft is a registered geographical indication with a certificate dated 27 March 2025. The Centre's process document for Agra pachchikari records design transfer, motif engraving, inlay placement, fixing and finishing.": {
    gu: "આગ્રાનું આરસ જડતરકામ, જેને પરચીનકારી અથવા પચ્છીકારી પણ કહેવામાં આવે છે, આરસના આધારમાં અર્ધ-કીમતી પથ્થરો જડવાની કલા છે, અને આ તકનીક મુઘલ યુગ સુધી પાછળ જાય છે. જીઆઈ અરજી આગ્રામાં નાઈ કી મંડી, તાજગંજ અને તાજ મહેલની આસપાસના વિસ્તારોને તેના મુખ્ય વિસ્તારો ગણાવે છે, અને લાઇવ હિસ્ટરી ઇન્ડિયા અને આઉટલુક ટ્રાવેલર ફતેહપૂર સિક્રીની આસપાસ પણ તે હોવાનું જણાવે છે. જડતરનું કામ પચીકારો કરે છે, જેમાં અકીક, પીરોજ, કાર્નેલિયન, જાસ્પર, મોતીની છીપ, મેલેકાઇટ અને લાજવર્દ જેવા પથ્થરો વપરાય છે, અને પથ્થરની વસ્તુઓ અન્ય પથ્થરોની સાથે મકરાણાના આરસમાંથી પણ બનાવવામાં આવે છે. આ હસ્તકલા મુઘલોના સમયમાં, ખાસ કરીને તાજ મહેલ બંધાયા પછી, તેની ટોચે પહોંચી, અને આગ્રા પથ્થર જડતરકામ હસ્તકલા એક નોંધાયેલ ભૌગોલિક સંકેત છે, જેના પ્રમાણપત્રની તારીખ 27 માર્ચ, 2025 છે. આગ્રાની પચ્ચીકારી પરનો કેન્દ્રનો પ્રક્રિયા-દસ્તાવેજ ડિઝાઇનનું સ્થાનાંતરણ, મોટિફની કોતરણી, જડતરના ટુકડા બેસાડવા, તેમને પાકા કરવા અને અંતિમ ઓપ નોંધે છે.",
    kn: "ಪರ್ಚಿನ್ ಕಾರಿ ಅಥವಾ ಪಚ್ಛೀಕಾರಿ ಎಂದೂ ಕರೆಯಲಾಗುವ ಆಗ್ರಾದ ಅಮೃತಶಿಲೆಯ ಜಡಿತ ಕೆಲಸವು, ಅಮೃತಶಿಲೆಯ ತಳಹದಿಯಲ್ಲಿ ಅರೆ-ಅಮೂಲ್ಯ ಕಲ್ಲುಗಳನ್ನು ಜಡಿಯುವ ಕಲೆ; ಈ ತಂತ್ರ ಮೊಘಲ್ ಕಾಲದಿಂದ ಬಂದಿದೆ. ಜಿಐ ಅರ್ಜಿಯು ಆಗ್ರಾದ ನಾಈ ಕಿ ಮಂಡಿ, ತಾಜ್ ಗಂಜ್ ಮತ್ತು ತಾಜ್ ಮಹಲ್‌ನ ಸುತ್ತಮುತ್ತಲಿನ ಪ್ರದೇಶಗಳನ್ನು ಇದರ ಮುಖ್ಯ ಪ್ರದೇಶಗಳೆಂದು ಹೆಸರಿಸುತ್ತದೆ, ಮತ್ತು ಫತೇಪುರ್ ಸಿಕ್ರಿಯ ಸುತ್ತಮುತ್ತಲೂ ಇದು ಇದೆ ಎಂದು ಲೈವ್ ಹಿಸ್ಟರಿ ಇಂಡಿಯಾ ಮತ್ತು ಔಟ್‌ಲುಕ್ ಟ್ರಾವೆಲರ್ ವರದಿ ಮಾಡುತ್ತವೆ. ಜಡಿತ ಕೆಲಸವನ್ನು ಪಚೀಕಾರರು ಮಾಡುತ್ತಾರೆ; ಇದಕ್ಕೆ ಅಗೇಟ್, ವೈಡೂರ್ಯ, ಕಾರ್ನೀಲಿಯನ್, ಜಾಸ್ಪರ್, ಮುತ್ತಿನ ಚಿಪ್ಪು, ಮ್ಯಾಲಕೈಟ್ ಮತ್ತು ಲ್ಯಾಪಿಸ್ ಲಾಜುಲಿಯಂತಹ ಕಲ್ಲುಗಳನ್ನು ಬಳಸಲಾಗುತ್ತದೆ, ಮತ್ತು ಕಲ್ಲಿನ ವಸ್ತುಗಳನ್ನು ಇತರ ಕಲ್ಲುಗಳ ಜೊತೆಗೆ ಮಕ್ರಾನಾ ಅಮೃತಶಿಲೆಯಿಂದಲೂ ತಯಾರಿಸಲಾಗುತ್ತದೆ. ಈ ಕರಕುಶಲ ಕಲೆ ಮೊಘಲರ ಆಳ್ವಿಕೆಯಲ್ಲಿ, ವಿಶೇಷವಾಗಿ ತಾಜ್ ಮಹಲ್ ನಿರ್ಮಾಣದ ನಂತರ, ತನ್ನ ಉತ್ತುಂಗವನ್ನು ತಲುಪಿತು, ಮತ್ತು ಆಗ್ರಾ ಕಲ್ಲಿನ ಜಡಿತ ಕರಕುಶಲ ಕಲೆ, 27 ಮಾರ್ಚ್ 2025ರ ದಿನಾಂಕದ ಪ್ರಮಾಣಪತ್ರ ಹೊಂದಿರುವ ಒಂದು ನೋಂದಾಯಿತ ಭೌಗೋಳಿಕ ಸೂಚಕ. ಆಗ್ರಾದ ಪಚ್ಚೀಕಾರಿ ಕುರಿತ ಕೇಂದ್ರದ ಪ್ರಕ್ರಿಯೆ ದಸ್ತಾವೇಜು ವಿನ್ಯಾಸದ ವರ್ಗಾವಣೆ, ಚಿತ್ತಾರದ ಕೆತ್ತನೆ, ಜಡಿತದ ತುಣುಕುಗಳನ್ನು ಕೂರಿಸುವುದು, ಅವುಗಳನ್ನು ಭದ್ರಪಡಿಸುವುದು ಮತ್ತು ಅಂತಿಮ ಸ್ಪರ್ಶವನ್ನು ದಾಖಲಿಸುತ್ತದೆ.",
    ks: "آگرہ سنگ مرمر جڑٲئی، یتھ پرچِن کاری یا پچھی کاری تہِ ونان چھِ، چھےٚ سنگ مرمرٕکِس بنیادس منٛز نیم قیمتی پتھر جڑنُک فن، تہٕ یہِ تکنیک چھےٚ مغل دورٕ پؠٹھٕ چلان آمٕژ۔ جی آئی درخواست چھےٚ آگرہ منٛز نائی کی منڈی، تاج گنج تہٕ تاج محلس انٛدؠ پٔکھؠ کین علاقن امِکؠ اہم علاقہٕ ونان، تہٕ لائیو ہسٹری انڈیا تہٕ آؤٹ لُک ٹریولر چھِ امیُک فتح پور سیکری انٛدؠ پٔکھؠ تہِ ذکر کران۔ جڑٲئی ہٕنٛز کٲم چھِ پچی کار کران، یتھ منٛز عقیق، فیروزٕ، کارنیلین، یشب، سیپ، میلاکائٹ تہٕ لاجورد ہِوی پتھر لگان چھِ، تہٕ پتھر چیزہٕ چھےٚ بییَن پتھرن علاوٕ مکرانہ سنگ مرمرٕ منٛزٕ تہِ بناونہٕ یِوان۔ یہِ دستکٲری وٲژ مغلن ہٕنٛدِس دورس منٛز، خاص کر تاج محل بننہٕ پتہٕ، پنٕنِس عروجس پؠٹھ، تہٕ آگرہ پتھر جڑٲئی دستکٲری چھےٚ اکھ رجسٹر کرنہٕ آمُت جغرافیٲیی نشانہٕ، تہٕ امہِ کِس سرٹیفکیٹس پؠٹھ چھےٚ 27 مارٕچ 2025 تٲریخ۔ آگرہ پچی کاری پؠٹھ مرکزٕچ عملٕچ دستاویز چھےٚ ڈیزائن منتقل کرُن، نمونہٕ نقش کرُن، جڑٲئی ہٕنٛدؠ ٹُکرٕ بِہناوُن، تِمن مضبوط کرُن تہٕ آخری تکمیل درٕج کران۔",
    ml: "പർചിൻ കാരി എന്നോ പച്ഛീകാരി എന്നോ വിളിക്കപ്പെടുന്ന ആഗ്ര മാർബിൾ പതിപ്പുപണി, മാർബിൾ അടിത്തറയിൽ അർധ-അമൂല്യ കല്ലുകൾ പതിപ്പിക്കുന്ന കലയാണ്; മുഗൾ കാലഘട്ടം മുതലുള്ള ഒരു സങ്കേതമാണിത്. ആഗ്രയിലെ നായ് കി മണ്ഡി, താജ്ഗഞ്ച്, താജ് മഹലിനു ചുറ്റുമുള്ള പ്രദേശങ്ങൾ എന്നിവയെ ഇതിന്റെ പ്രധാന മേഖലകളായി ജിഐ അപേക്ഷ എടുത്തുപറയുന്നു; ഫത്തേപ്പൂർ സിക്രിക്കു ചുറ്റുമുള്ള പ്രദേശങ്ങളിലും ഇതുണ്ടെന്ന് ലൈവ് ഹിസ്റ്ററി ഇന്ത്യയും ഔട്ട്ലുക്ക് ട്രാവലറും റിപ്പോർട്ട് ചെയ്യുന്നു. അഗേറ്റ്, ടർക്കോയ്സ്, കാർനീലിയൻ, ജാസ്പർ, മുത്തുച്ചിപ്പി, മാലക്കൈറ്റ്, ലാപിസ് ലസൂലി തുടങ്ങിയ കല്ലുകൾ ഉപയോഗിച്ച് പതിപ്പുപണി ചെയ്യുന്നത് പച്ചീകാർമാരാണ്; മറ്റു കല്ലുകൾക്കൊപ്പം മക്രാന മാർബിളിൽനിന്നും കല്ലുകൊണ്ടുള്ള വസ്തുക്കൾ നിർമിക്കുന്നു. മുഗളരുടെ കാലത്ത്, പ്രത്യേകിച്ച് താജ് മഹൽ നിർമിച്ചതിനുശേഷം, ഈ കരകൗശലം അതിന്റെ ഉന്നതിയിലെത്തി; ആഗ്ര കല്ലിലെ പതിപ്പുപണി കരകൗശലം 2025 മാർച്ച് 27 തീയതിയിലുള്ള സർട്ടിഫിക്കറ്റോടെ രജിസ്റ്റർ ചെയ്ത ഒരു ഭൗമസൂചികയാണ്. ആഗ്രയിലെ പച്ചീകാരിയെക്കുറിച്ചുള്ള കേന്ദ്രത്തിന്റെ പ്രക്രിയാ പ്രമാണം ഡിസൈൻ പകർത്തൽ, മോട്ടിഫ് കൊത്തൽ, പതിപ്പുകഷണങ്ങൾ സ്ഥാപിക്കൽ, ഉറപ്പിക്കൽ, മിനുക്കുപണി എന്നിവ രേഖപ്പെടുത്തുന്നു.",
    mr: "आग्रा येथील संगमरवरी जडावकाम, ज्याला परचिनकारी किंवा पच्छीकारी असेही म्हणतात, ही संगमरवरी पायावर अर्धमौल्यवान दगड जडवण्याची कला आहे; हे तंत्र मुघल काळापासून चालत आले आहे. जीआय अर्जात आग्रा येथील नाई की मंडी, ताजगंज आणि ताजमहालाच्या आसपासचे भाग हे त्याचे मुख्य क्षेत्र असल्याचे म्हटले आहे, आणि लाइव्ह हिस्टरी इंडिया आणि आउटलुक ट्रॅव्हलर फत्तेपूर सिक्रीच्या आसपासही ते होत असल्याचे नोंदवतात. जडावकाम पचीकार करतात; त्यात अकीक, फिरोजा, कार्नेलियन, जास्पर, मोतीशिंप, मॅलकाइट आणि लाजवर्द यांसारखे दगड वापरले जातात, आणि इतर दगडांबरोबरच मकराना संगमरवरापासूनही दगडी वस्तू बनवल्या जातात. मुघलांच्या काळात, विशेषतः ताजमहाल बांधल्यानंतर, ही हस्तकला शिखरावर पोहोचली, आणि आग्रा दगडी जडावकाम हस्तकलेची भौगोलिक मानांकन म्हणून नोंदणी झाली आहे; तिच्या प्रमाणपत्रावर 27 मार्च 2025 ही तारीख आहे. आग्रा येथील पच्चीकारीवरील केंद्राच्या प्रक्रिया-दस्तऐवजात डिझाइनचे हस्तांतरण, आकृतिबंधांचे कोरीवकाम, जडावाचे तुकडे बसवणे, ते पक्के करणे आणि अंतिम सफाई यांची नोंद आहे.",
    or: "ଆଗ୍ରା ମାର୍ବଲ ଜଡ଼ାଉ, ଯାହାକୁ ପର୍ଚିନ କାରୀ ବା ପଚ୍ଛିକାରୀ ମଧ୍ୟ କୁହାଯାଏ, ମାର୍ବଲ ଆଧାରରେ ଅର୍ଦ୍ଧ-ମୂଲ୍ୟବାନ ପଥର ଜଡ଼ିବାର କଳା, ଯେଉଁ କୌଶଳ ମୋଗଲ ଯୁଗରୁ ଚାଲିଆସୁଛି। ଜିଆଇ ଆବେଦନ ଆଗ୍ରାର ନାଈ କି ମଣ୍ଡି, ତାଜଗଞ୍ଜ ଏବଂ ତାଜମହଲର ଆଖପାଖ ଅଞ୍ଚଳକୁ ଏହାର ମୁଖ୍ୟ ଅଞ୍ଚଳ ବୋଲି ନାମିତ କରେ, ଏବଂ ଲାଇଭ୍ ହିଷ୍ଟ୍ରି ଇଣ୍ଡିଆ ଓ ଆଉଟଲୁକ୍ ଟ୍ରାଭେଲର ଫତେପୁର ସିକ୍ରି ଆଖପାଖରେ ମଧ୍ୟ ଏହାର ଉଲ୍ଲେଖ କରନ୍ତି। ପଚିକାରମାନେ ଅକିକ, ଫିରୋଜା, କର୍ଣ୍ଣେଲିଆନ, ଜାସ୍ପର, ମୁକ୍ତାଶୁକ୍ତି, ମାଲାକାଇଟ ଓ ଲାପିସ୍ ଲାଜୁଲି ଭଳି ପଥରରେ ଜଡ଼ାଉ କାମ କରନ୍ତି, ଏବଂ ଅନ୍ୟାନ୍ୟ ପଥର ସହିତ ମାକ୍ରାନା ମାର୍ବଲରୁ ପଥର ସାମଗ୍ରୀ ତିଆରି ହୁଏ। ମୋଗଲମାନଙ୍କ ସମୟରେ, ବିଶେଷକରି ତାଜମହଲ ନିର୍ମାଣ ପରେ, ଏହି କାରୁଶିଳ୍ପ ଶିଖରରେ ପହଞ୍ଚିଥିଲା, ଏବଂ ଆଗ୍ରା ପଥର ଜଡ଼ାଉ କାରୁଶିଳ୍ପ ମାର୍ଚ୍ଚ 27, 2025 ତାରିଖର ପ୍ରମାଣପତ୍ର ସହିତ ଏକ ପଞ୍ଜୀକୃତ ଭୌଗୋଳିକ ସୂଚକ। ଆଗ୍ରାର ପଚ୍ଚିକାରୀ ପାଇଁ କେନ୍ଦ୍ରର ପ୍ରକ୍ରିୟା-ଦଲିଲ ଡିଜାଇନ୍ ସ୍ଥାନାନ୍ତର, ମୋଟିଫ ଖୋଦେଇ, ଜଡ଼ାଉ ସ୍ଥାପନ, ଯୋଡ଼ିବା ଓ ଶେଷ ସଜାଡ଼ ଲିପିବଦ୍ଧ କରେ।",
    pa: "ਆਗਰਾ ਦੀ ਸੰਗਮਰਮਰ ਦੀ ਜੜਾਈ, ਜਿਸ ਨੂੰ ਪਰਚਿਨ ਕਾਰੀ ਜਾਂ ਪੱਛੀਕਾਰੀ ਵੀ ਕਿਹਾ ਜਾਂਦਾ ਹੈ, ਸੰਗਮਰਮਰ ਦੇ ਆਧਾਰ ਵਿੱਚ ਅਰਧ-ਕੀਮਤੀ ਪੱਥਰ ਜੜਨ ਦੀ ਕਲਾ ਹੈ, ਅਤੇ ਇਸ ਦੀ ਤਕਨੀਕ ਮੁਗ਼ਲ ਕਾਲ ਤੋਂ ਚਲੀ ਆ ਰਹੀ ਹੈ। ਜੀਆਈ ਅਰਜ਼ੀ ਆਗਰਾ ਵਿੱਚ ਨਾਈ ਕੀ ਮੰਡੀ, ਤਾਜ ਗੰਜ ਅਤੇ ਤਾਜ ਮਹਿਲ ਦੇ ਆਲੇ-ਦੁਆਲੇ ਦੇ ਇਲਾਕਿਆਂ ਨੂੰ ਇਸ ਦੇ ਮੁੱਖ ਖੇਤਰ ਦੱਸਦੀ ਹੈ, ਅਤੇ ਲਾਈਵ ਹਿਸਟਰੀ ਇੰਡੀਆ ਅਤੇ ਆਊਟਲੁੱਕ ਟ੍ਰੈਵਲਰ ਫ਼ਤਿਹਪੁਰ ਸੀਕਰੀ ਦੇ ਆਲੇ-ਦੁਆਲੇ ਵੀ ਇਸ ਦੀ ਮੌਜੂਦਗੀ ਦੱਸਦੇ ਹਨ। ਜੜਾਈ ਦਾ ਕੰਮ ਪਚੀਕਾਰ ਕਰਦੇ ਹਨ, ਜਿਸ ਵਿੱਚ ਅਕੀਕ, ਫ਼ਿਰੋਜ਼ਾ, ਕਾਰਨੇਲੀਅਨ, ਜੈਸਪਰ, ਸਿੱਪੀ, ਮੈਲਾਕਾਈਟ ਅਤੇ ਲਾਜਵਰਦ ਵਰਗੇ ਪੱਥਰ ਲੱਗਦੇ ਹਨ, ਅਤੇ ਪੱਥਰ ਦੀਆਂ ਵਸਤਾਂ ਹੋਰ ਪੱਥਰਾਂ ਦੇ ਨਾਲ-ਨਾਲ ਮਕਰਾਨਾ ਸੰਗਮਰਮਰ ਤੋਂ ਵੀ ਬਣਾਈਆਂ ਜਾਂਦੀਆਂ ਹਨ। ਇਹ ਦਸਤਕਾਰੀ ਮੁਗ਼ਲਾਂ ਦੇ ਸਮੇਂ, ਖ਼ਾਸ ਕਰਕੇ ਤਾਜ ਮਹਿਲ ਬਣਨ ਤੋਂ ਬਾਅਦ, ਆਪਣੇ ਸਿਖਰ ’ਤੇ ਪਹੁੰਚੀ, ਅਤੇ ਆਗਰਾ ਪੱਥਰ ਜੜਾਈ ਦਸਤਕਾਰੀ ਇੱਕ ਰਜਿਸਟਰਡ ਭੂਗੋਲਿਕ ਸੰਕੇਤ ਹੈ, ਜਿਸ ਦੇ ਸਰਟੀਫ਼ਿਕੇਟ ’ਤੇ 27 ਮਾਰਚ 2025 ਦੀ ਤਾਰੀਖ਼ ਹੈ। ਆਗਰਾ ਦੀ ਪੱਚੀਕਾਰੀ ਬਾਰੇ ਕੇਂਦਰ ਦਾ ਪ੍ਰਕਿਰਿਆ-ਦਸਤਾਵੇਜ਼ ਡਿਜ਼ਾਈਨ ਉਤਾਰਨਾ, ਮੋਟਿਫ਼ ਉੱਕਰਨਾ, ਜੜਾਈ ਦੇ ਟੁਕੜੇ ਬਿਠਾਉਣਾ, ਉਨ੍ਹਾਂ ਨੂੰ ਪੱਕਾ ਕਰਨਾ ਅਤੇ ਅੰਤਿਮ ਨਿਖਾਰ ਦਰਜ ਕਰਦਾ ਹੈ।",
    sd: "آگري جي سنگ مرمر جي جڙاوت، جنهن کي پرچين ڪاري يا پڇيڪاري به چيو وڃي ٿو، سنگ مرمر جي بنياد ۾ نيم قيمتي پٿر جڙڻ جو فن آهي، ۽ ان جي ٽيڪنڪ مغل دور کان هلندي اچي ٿي. جي آءِ درخواست آگري ۾ نائي ڪي منڊي، تاج گنج ۽ تاج محل جي ڀرپاسي وارن علائقن کي ان جا مکيه علائقا ٻڌائي ٿي، ۽ لائيو هسٽري انڊيا ۽ آئوٽ لڪ ٽريولر فتح پور سيڪريءَ جي ڀرپاسي به ان جي موجودگيءَ جي ڳالهه ڪن ٿا. جڙاوت جو ڪم پچيڪار ڪن ٿا، عقيق، فيروزا، ڪارنيلين، جيسپر، سپ، ملاڪائيٽ ۽ سنگ لاجورد جهڙن پٿرن سان، ۽ پٿر جون شيون ٻين پٿرن سان گڏ مڪرانا جي سنگ مرمر مان به ٺاهيون وڃن ٿيون. هيءَ دستڪاري مغلن جي دور ۾، خاص ڪري تاج محل ٺهڻ کان پوءِ، پنهنجي عروج تي پهتي، ۽ آگري جي پٿر جي جڙاوت واري دستڪاري هڪ رجسٽرڊ جاگرافيائي نشاني آهي، جنهن جي سرٽيفڪيٽ تي 2025 مارچ 27 جي تاريخ آهي. آگري جي پچيڪاريءَ بابت مرڪز جو عمل جو دستاويز ڊيزائن جي منتقلي، نقش اڪرڻ، جڙاوت جي ٽڪرن کي جاءِ تي رکڻ، انهن کي پڪو ڪرڻ ۽ آخري صفائي درج ڪري ٿو.",
    ta: "பர்ச்சின் காரி அல்லது பச்சிகாரி என்றும் அழைக்கப்படும் ஆக்ரா பளிங்குக்கல் பதிப்பு வேலை, பளிங்குக்கல் அடித்தளத்தில் அரை விலைமதிப்புள்ள கற்களைப் பதிக்கும் கலை; இந்த நுட்பம் முகலாயர் காலத்திலிருந்து தொடர்கிறது. ஆக்ராவில் உள்ள நாய் கி மண்டி, தாஜ் கஞ்ச், தாஜ் மகாலைச் சுற்றியுள்ள பகுதிகள் ஆகியவற்றை இதன் முதன்மைப் பகுதிகளாக ஜிஐ விண்ணப்பம் பெயரிடுகிறது; பத்தேப்பூர் சிக்ரியைச் சுற்றியும் இது உள்ளதாக லைவ் ஹிஸ்டரி இந்தியாவும் அவுட்லுக் டிராவலரும் தெரிவிக்கின்றன. அகேட், டர்காய்ஸ், கார்னீலியன், ஜாஸ்பர், முத்துச்சிப்பி, மாலகைட், லாபிஸ் லசூலி போன்ற கற்களைக் கொண்டு பச்சிகார்கள் பதிப்பு வேலையைச் செய்கின்றனர்; கல் பொருட்கள் பிற கற்களுடன் மக்ரானா பளிங்குக்கல்லிலிருந்தும் செய்யப்படுகின்றன. முகலாயர்களின் கீழ், குறிப்பாகத் தாஜ் மகால் கட்டப்பட்ட பின், இந்தக் கைவினை அதன் உச்சத்தை அடைந்தது; ஆக்ரா கல் பதிப்புக் கைவினை, 27 மார்ச், 2025 தேதியிட்ட சான்றிதழுடன் பதிவு செய்யப்பட்ட ஒரு புவிசார் குறியீடு. ஆக்ரா பச்சிகாரி குறித்த மையத்தின் செயல்முறை ஆவணம், வடிவமைப்பைப் படியெடுத்தல், அலங்கார உருவங்களைப் பொறித்தல், பதிப்புத் துண்டுகளை அமைத்தல், உறுதியாகப் பொருத்துதல், இறுதி மெருகூட்டல் ஆகியவற்றைப் பதிவு செய்கிறது.",
    te: "ఆగ్రా పాలరాతి పొదుగు పని, దీనిని పర్చిన్ కారీ లేదా పచ్ఛీకారీ అని కూడా అంటారు, పాలరాతి ఆధారంలో ఉపరత్నాలను పొదిగే కళ; ఈ పద్ధతి మొఘల్ కాలం నాటిది. ఆగ్రాలోని నాయీ కీ మండీ, తాజ్‌గంజ్, తాజ్ మహల్ చుట్టుపక్కల ప్రాంతాలను జీఐ దరఖాస్తు దీని ప్రధాన ప్రాంతాలుగా పేర్కొంటుంది; ఫతేపూర్ సిక్రీ చుట్టుపక్కల కూడా ఇది ఉందని లైవ్ హిస్టరీ ఇండియా, ఔట్‌లుక్ ట్రావెలర్ నివేదిస్తున్నాయి. పొదుగు పనిని పచీకార్లు చేస్తారు; అగేట్, ఫిరోజా, కార్నీలియన్, జాస్పర్, ముత్యపు చిప్ప, మలకైట్, లాపిస్ లాజులి వంటి రాళ్లను వాడతారు; రాతి వస్తువులను ఇతర రాళ్లతో పాటు మక్రానా పాలరాయితోనూ తయారు చేస్తారు. ఈ హస్తకళ మొఘలుల కాలంలో, ముఖ్యంగా తాజ్ మహల్ నిర్మాణం తర్వాత, అత్యున్నత స్థాయికి చేరింది; ఆగ్రా రాతి పొదుగు పని హస్తకళ 27 మార్చి, 2025 తేదీ గల సర్టిఫికెట్‌తో నమోదైన భౌగోళిక గుర్తింపు. ఆగ్రా పచ్చీకారీపై కేంద్రం రూపొందించిన ప్రక్రియ పత్రం డిజైన్ బదిలీ, మోటిఫ్ చెక్కడం, పొదిగే ముక్కలను అమర్చడం, వాటిని స్థిరపరచడం, తుది మెరుగులను నమోదు చేస్తుంది.",
    ur: "آگرہ کی سنگِ مرمر میں جڑائی، جسے پرچین کاری یا پچھی کاری بھی کہا جاتا ہے، سنگِ مرمر کی بنیاد میں نیم قیمتی پتھر جڑنے کا فن ہے، اور یہ تکنیک مغل دور سے چلی آ رہی ہے۔ جی آئی کی درخواست آگرہ میں نائی کی منڈی، تاج گنج اور تاج محل کے آس پاس کے علاقوں کو اس کے بنیادی علاقے بتاتی ہے، اور لائیو ہسٹری انڈیا اور آؤٹ لک ٹریولر فتح پور سیکری کے آس پاس بھی اس کی موجودگی بتاتے ہیں۔ جڑائی کا کام پچی کار کرتے ہیں، جس میں عقیق، فیروزہ، کارنیلین، یشب، سیپ، ملاکائٹ اور لاجورد جیسے پتھر لگتے ہیں، اور پتھر کی اشیا دوسرے پتھروں کے ساتھ ساتھ مکرانہ کے سنگِ مرمر سے بھی بنائی جاتی ہیں۔ یہ دستکاری مغلوں کے زمانے میں، خاص طور پر تاج محل کی تعمیر کے بعد، اپنے عروج پر پہنچی، اور آگرہ کی پچی کاری کی دستکاری ایک رجسٹر شدہ جغرافیائی نشان ہے، جس کے سرٹیفکیٹ پر 27 مارچ 2025 کی تاریخ درج ہے۔ آگرہ کی پچی کاری پر مرکز کی طریقۂ کار کی دستاویز ڈیزائن کی منتقلی، نقوش کی کندہ کاری، جڑاؤ کے ٹکڑوں کو بٹھانے، انہیں پکا کرنے اور آخری صفائی کو درج کرتی ہے۔"
  },
  "Varanasi Soft Stone Jali Work": {
    gu: "વારાણસીનું નરમ પથ્થર જાળીકામ",
    kn: "ವಾರಾಣಸಿಯ ಮೃದು ಕಲ್ಲಿನ ಜಾಲರಿ ಕೆಲಸ",
    ks: "وارانسی نرم پتھر جالی کٲم",
    ml: "വാരാണസി മൃദുവായ കല്ലിലെ ജാലിപ്പണി",
    mr: "वाराणसीचे मऊ दगडी जाळीकाम",
    or: "ବାରାଣସୀ ନରମ-ପଥର ଜାଲି କାମ",
    pa: "ਵਾਰਾਣਸੀ ਦਾ ਨਰਮ-ਪੱਥਰ ਜਾਲੀ ਦਾ ਕੰਮ",
    sd: "واراناسيءَ جي نرم پٿر واري ڄاريءَ جو ڪم",
    ta: "வாரணாசி மென்கல் ஜாலி வேலை",
    te: "వారణాసి మెత్తటి రాతి జాలీ పని",
    ur: "وارانسی کی نرم پتھر کی جالی کا کام"
  },
  "Varanasi soft-stone jali pieces are made with an undercut technique from a single piece of stone without any joints, and the very popular 'Elephant within the Elephant' pieces carve one elephant inside another. The GI application gives soapstone as the base material, with marble and gorara used occasionally, while a NABARD listing names khoria, gorara and anguri stone. Banaras Handicraft Development Society applied in 2016 to register the craft as a geographical indication, application 556, which the registry lists as registered. The Centre's December 2026 report gives pyrophyllite as the stone of Varanasi soft-stone jali, and its process document records the undercut elephant, a smaller elephant carved inside a lattice from a single block, and the craft community of Ramnagar.": {
    gu: "વારાણસીની નરમ-પથ્થર જાળીની કૃતિઓ કોઈ પણ સાંધા વિના, પથ્થરના એક જ ટુકડામાંથી, ચારે બાજુથી કોતરીને છૂટા પાડવાની તકનીકથી બનાવવામાં આવે છે, અને ખૂબ લોકપ્રિય “હાથીની અંદર હાથી” કૃતિઓમાં એક હાથીની અંદર બીજો હાથી કોતરવામાં આવે છે. જીઆઈ અરજી આધાર-સામગ્રી તરીકે સાબુ પથ્થર જણાવે છે, જેની સાથે ક્યારેક આરસ અને ગોરારા પણ વપરાય છે, જ્યારે નાબાર્ડની એક સૂચિ ખોરિયા, ગોરારા અને અંગૂરી પથ્થરનાં નામ આપે છે. બનારસ હેન્ડીક્રાફ્ટ ડેવલપમેન્ટ સોસાયટીએ 2016માં આ હસ્તકલાને ભૌગોલિક સંકેત તરીકે નોંધાવવા અરજી કરી હતી, અરજી 556, જેને રજિસ્ટ્રી નોંધાયેલ તરીકે સૂચિબદ્ધ કરે છે. કેન્દ્રનો ડિસેમ્બર 2026નો અહેવાલ વારાણસીની નરમ-પથ્થર જાળીનો પથ્થર પાયરોફિલાઇટ જણાવે છે, અને તેનો પ્રક્રિયા-દસ્તાવેજ ચારે બાજુથી છૂટો કોતરેલો હાથી, એટલે કે એક જ ખંડમાંથી જાળીની અંદર કોતરેલો એક નાનો હાથી, અને રામનગરના હસ્તકલા સમુદાયને નોંધે છે.",
    kn: "ವಾರಾಣಸಿಯ ಮೃದು ಕಲ್ಲಿನ ಜಾಲರಿ ಕೃತಿಗಳನ್ನು, ಯಾವುದೇ ಜೋಡಣೆಯಿಲ್ಲದೆ, ಒಂದೇ ಕಲ್ಲಿನ ತುಂಡಿನಿಂದ, ಸುತ್ತಲೂ ಕೊರೆದು ಪ್ರತ್ಯೇಕಿಸುವ ತಂತ್ರದಿಂದ ತಯಾರಿಸಲಾಗುತ್ತದೆ, ಮತ್ತು ಬಹಳ ಜನಪ್ರಿಯವಾದ ‘ಆನೆಯೊಳಗೆ ಆನೆ’ ಕೃತಿಗಳಲ್ಲಿ ಒಂದು ಆನೆಯೊಳಗೆ ಇನ್ನೊಂದು ಆನೆಯನ್ನು ಕೆತ್ತಲಾಗುತ್ತದೆ. ಜಿಐ ಅರ್ಜಿಯು ಮೂಲ ಸಾಮಗ್ರಿಯಾಗಿ ಬಳಪದ ಕಲ್ಲನ್ನು ಹೆಸರಿಸುತ್ತದೆ, ಜೊತೆಗೆ ಅಮೃತಶಿಲೆ ಮತ್ತು ಗೋರಾರಾವನ್ನು ಸಾಂದರ್ಭಿಕವಾಗಿ ಬಳಸಲಾಗುತ್ತದೆ; ಆದರೆ ನಬಾರ್ಡ್‌ನ ಒಂದು ಪಟ್ಟಿ ಖೋರಿಯಾ, ಗೋರಾರಾ ಮತ್ತು ಅಂಗೂರಿ ಕಲ್ಲನ್ನು ಹೆಸರಿಸುತ್ತದೆ. ಬನಾರಸ್ ಹ್ಯಾಂಡಿಕ್ರಾಫ್ಟ್ ಡೆವಲಪ್‌ಮೆಂಟ್ ಸೊಸೈಟಿ 2016ರಲ್ಲಿ ಈ ಕರಕುಶಲ ಕಲೆಯನ್ನು ಭೌಗೋಳಿಕ ಸೂಚಕವಾಗಿ ನೋಂದಾಯಿಸಲು ಅರ್ಜಿ ಸಲ್ಲಿಸಿತು; ಅದು ಅರ್ಜಿ 556, ಮತ್ತು ನೋಂದಣಿ ಕಚೇರಿ ಅದನ್ನು ನೋಂದಾಯಿತ ಎಂದು ಪಟ್ಟಿ ಮಾಡಿದೆ. ಕೇಂದ್ರದ ಡಿಸೆಂಬರ್ 2026ರ ವರದಿಯು ವಾರಾಣಸಿಯ ಮೃದು ಕಲ್ಲಿನ ಜಾಲರಿ ಕೆಲಸದ ಕಲ್ಲು ಪೈರೋಫಿಲೈಟ್ ಎಂದು ಹೇಳುತ್ತದೆ, ಮತ್ತು ಅದರ ಪ್ರಕ್ರಿಯೆ ದಸ್ತಾವೇಜು, ಸುತ್ತಲೂ ಕೊರೆದು ಪ್ರತ್ಯೇಕಿಸಿದ ಆನೆಯನ್ನು — ಒಂದೇ ಶಿಲಾಖಂಡದಿಂದ ಜಾಲರಿಯೊಳಗೆ ಕೆತ್ತಿದ ಒಂದು ಚಿಕ್ಕ ಆನೆಯನ್ನು — ಮತ್ತು ರಾಮ್‌ನಗರದ ಕರಕುಶಲ ಸಮುದಾಯವನ್ನು ದಾಖಲಿಸುತ್ತದೆ.",
    ks: "وارانسی نرم پتھر جالی ہٕنٛدؠ فن پارہٕ چھِ کُنہِ جوڑ ورٲے، پتھرٕکِس اکٕے ٹُکرس منٛزٕ، انٛدؠ پٔکھؠ تراشِتھ الگ کرنٕچہِ تکنیکہِ سٟتؠ بناونہٕ یِوان، تہٕ واریاہ مقبول “ہوٚسس اندر ہوٚس” فن پارن منٛز چھُ اکھ ہوٚس بییہِ ہوٚسس اندر تراشنہٕ یِوان۔ جی آئی درخواستہِ مطٲبق چھُ بنیٲدی مواد سنگِ صابن، تہٕ کُنہِ کُنہِ وِزِ چھُ سنگ مرمر تہٕ گورارا تہِ استعمال گژھان، مگر نابارڈ ہٕنٛدِس أکِس فہرستس منٛز چھِ کھوریا، گورارا تہٕ انگوٗری پتھرٕکؠ ناو۔ بنارس ہینڈی کرافٹ ڈیولپمنٹ سوسائٹی ہٕنٛدِ طرفہٕ آیہِ 2016 منٛز یہِ دستکٲری جغرافیٲیی نشانہٕ کِس طور رجسٹر کرناونہٕ خٲطرٕ درخواست دِنہٕ، یَمُک نمبر 556 چھُ تہٕ یۄس رجسٹری رجسٹر شُدہ کِس طور درٕج چھےٚ کران۔ مرکزٕچ دَسَمبَر 2026 رپورٹ چھےٚ وارانسی نرم پتھر جالی ہُنٛد پتھر پائروفلائٹ ونان، تہٕ امِچ عملٕچ دستاویز چھےٚ انٛدؠ پٔکھؠ تراشِتھ الگ کرنہٕ آمُت ہوٚس، یعنی اکٕے بلاکہٕ منٛزٕ جالی اندر تراشنہٕ آمُت اکھ لۄکُٹ ہوٚس، تہٕ رام نگرٕچ دستکار برادری درٕج کران۔",
    ml: "വാരാണസിയിലെ മൃദുവായ കല്ലിലെ ജാലി സൃഷ്ടികൾ, ഒരു ചേർപ്പും ഇല്ലാതെ, ഒരൊറ്റ കല്ലിൽനിന്ന്, എല്ലാ വശത്തുനിന്നും വേർതിരിച്ചു കൊത്തുന്ന സങ്കേതത്തിലൂടെയാണ് നിർമിക്കുന്നത്; ഏറെ പ്രചാരമുള്ള ‘ആനയ്ക്കുള്ളിൽ ആന’ സൃഷ്ടികളിൽ ഒരു ആനയ്ക്കുള്ളിൽ മറ്റൊരു ആനയെ കൊത്തിയെടുക്കുന്നു. അടിസ്ഥാന സാമഗ്രിയായി സോപ്പുകല്ലിനെയും ഇടയ്ക്കിടെ ഉപയോഗിക്കുന്നവയായി മാർബിളിനെയും ഗൊരാരയെയും ജിഐ അപേക്ഷ പറയുന്നു; എന്നാൽ നബാർഡിന്റെ ഒരു പട്ടിക ഖോരിയ, ഗൊരാര, അംഗൂരി എന്നീ കല്ലുകളുടെ പേരു നൽകുന്നു. ഈ കരകൗശലം ഭൗമസൂചികയായി രജിസ്റ്റർ ചെയ്യാൻ ബനാറസ് ഹാൻഡിക്രാഫ്റ്റ് ഡെവലപ്മെന്റ് സൊസൈറ്റി 2016-ൽ അപേക്ഷിച്ചു; അപേക്ഷ 556 ആയ ഇതിനെ രജിസ്ട്രി രജിസ്റ്റർ ചെയ്തതായി പട്ടികപ്പെടുത്തുന്നു. വാരാണസിയിലെ മൃദുവായ കല്ലിലെ ജാലിയുടെ കല്ല് പൈറോഫില്ലൈറ്റ് ആണെന്ന് കേന്ദ്രത്തിന്റെ 2026 ഡിസംബറിലെ റിപ്പോർട്ട് പറയുന്നു; എല്ലാ വശത്തുനിന്നും വേർതിരിച്ചു കൊത്തിയ ആന, അതായത് ഒരൊറ്റ കല്ലുകട്ടയിൽനിന്ന് ഒരു ജാലിക്കുള്ളിൽ കൊത്തിയെടുത്ത ഒരു ചെറിയ ആന, രാംനഗറിലെ കരകൗശല സമൂഹം എന്നിവ അതിന്റെ പ്രക്രിയാ പ്രമാണം രേഖപ്പെടുത്തുന്നു.",
    mr: "वाराणसीच्या मऊ दगडी जाळीकामाच्या कलाकृती सर्व बाजूंनी कोरून मोकळे करण्याच्या तंत्राने, कोणताही सांधा न ठेवता, दगडाच्या एकाच तुकड्यातून बनवल्या जातात, आणि अतिशय लोकप्रिय ‘हत्तीच्या आत हत्ती’ कलाकृतींमध्ये एका हत्तीच्या आत दुसरा हत्ती कोरला जातो. जीआय अर्जात मूळ साहित्य म्हणून सोपस्टोनचा उल्लेख आहे, आणि कधीकधी संगमरवर आणि गोरारा वापरले जातात, तर नाबार्डच्या एका सूचीत खोरिया, गोरारा आणि अंगुरी दगडांची नावे आहेत. बनारस हँडिक्राफ्ट डेव्हलपमेंट सोसायटीने 2016 मध्ये या हस्तकलेची भौगोलिक मानांकन म्हणून नोंदणी करण्यासाठी अर्ज केला — अर्ज क्रमांक 556 — आणि नोंदणी कार्यालयाच्या सूचीत तो नोंदणीकृत म्हणून दाखवला आहे. केंद्राच्या डिसेंबर 2026 च्या अहवालात वाराणसीच्या मऊ दगडी जाळीकामाचा दगड पायरोफिलाइट असल्याचे म्हटले आहे, आणि त्याच्या प्रक्रिया-दस्तऐवजात सर्व बाजूंनी मोकळा असा हत्ती — एकाच ठोकळ्यातून जाळीच्या आत कोरलेला एक लहान हत्ती — आणि रामनगरचा हस्तकला समुदाय यांची नोंद आहे.",
    or: "ବାରାଣସୀ ନରମ-ପଥର ଜାଲିର କୃତିଗୁଡ଼ିକ ଅଣ୍ଡରକଟ୍ କୌଶଳରେ କୌଣସି ଯୋଡ଼ ବିନା ଗୋଟିଏ ପଥର ଖଣ୍ଡରୁ ତିଆରି ହୁଏ, ଏବଂ ଅତି ଲୋକପ୍ରିୟ ‘ହାତୀ ଭିତରେ ହାତୀ’ କୃତିରେ ଗୋଟିଏ ହାତୀ ଭିତରେ ଆଉ ଗୋଟିଏ ହାତୀ ଖୋଦାଯାଏ। ଜିଆଇ ଆବେଦନ ମୂଳ ସାମଗ୍ରୀ ଭାବରେ ଖଡ଼ିପଥରର ନାମ ଦିଏ, କେବେ କେବେ ମାର୍ବଲ ଓ ଗୋରାରା ମଧ୍ୟ ବ୍ୟବହୃତ ହୁଏ, ଅଥଚ ନାବାର୍ଡର ଏକ ତାଲିକା ଖୋରିଆ, ଗୋରାରା ଓ ଅଙ୍ଗୁରି ପଥରର ନାମ ଦିଏ। ବନାରସ ହସ୍ତଶିଳ୍ପ ବିକାଶ ସୋସାଇଟି 2016ରେ ଏହି କାରୁଶିଳ୍ପକୁ ଭୌଗୋଳିକ ସୂଚକ ଭାବରେ ପଞ୍ଜୀକରଣ ପାଇଁ ଆବେଦନ କରିଥିଲା, ଆବେଦନ 556, ଯାହାକୁ ରେଜିଷ୍ଟ୍ରି ପଞ୍ଜୀକୃତ ବୋଲି ତାଲିକାଭୁକ୍ତ କରେ। କେନ୍ଦ୍ରର ଡିସେମ୍ବର 2026 ପ୍ରତିବେଦନ ବାରାଣସୀ ନରମ-ପଥର ଜାଲିର ପଥର ଭାବରେ ପାଇରୋଫିଲାଇଟର ନାମ ଦିଏ, ଏବଂ ଏହାର ପ୍ରକ୍ରିୟା-ଦଲିଲ ଅଣ୍ଡରକଟ୍ ହାତୀ, ଅର୍ଥାତ୍ ଗୋଟିଏ ପଥର ଖଣ୍ଡରୁ ଜାଲି ଭିତରେ ଖୋଦିତ ଏକ ଛୋଟ ହାତୀ, ଏବଂ ରାମନଗରର କାରୁଶିଳ୍ପ ସମୁଦାୟକୁ ଲିପିବଦ୍ଧ କରେ।",
    pa: "ਵਾਰਾਣਸੀ ਦੀਆਂ ਨਰਮ-ਪੱਥਰ ਜਾਲੀ ਦੀਆਂ ਕਿਰਤਾਂ ਬਿਨਾਂ ਕਿਸੇ ਜੋੜ ਦੇ, ਪੱਥਰ ਦੇ ਇੱਕੋ ਟੁਕੜੇ ਤੋਂ, ਚਾਰੇ ਪਾਸਿਓਂ ਕੱਟ ਕੇ ਵੱਖ ਕਰਨ ਦੀ ਤਕਨੀਕ ਨਾਲ ਬਣਾਈਆਂ ਜਾਂਦੀਆਂ ਹਨ, ਅਤੇ ਬਹੁਤ ਹਰਮਨਪਿਆਰੀਆਂ ‘ਹਾਥੀ ਦੇ ਅੰਦਰ ਹਾਥੀ’ ਕਿਰਤਾਂ ਵਿੱਚ ਇੱਕ ਹਾਥੀ ਦੇ ਅੰਦਰ ਦੂਜਾ ਹਾਥੀ ਤਰਾਸ਼ਿਆ ਜਾਂਦਾ ਹੈ। ਜੀਆਈ ਅਰਜ਼ੀ ਆਧਾਰ-ਸਮੱਗਰੀ ਵਜੋਂ ਸੇਲਖੜੀ ਦੱਸਦੀ ਹੈ, ਜਿਸ ਦੇ ਨਾਲ ਕਦੇ-ਕਦਾਈਂ ਸੰਗਮਰਮਰ ਅਤੇ ਗੋਰਾਰਾ ਵੀ ਵਰਤੇ ਜਾਂਦੇ ਹਨ, ਜਦਕਿ ਨਾਬਾਰਡ ਦੀ ਇੱਕ ਸੂਚੀ ਖੋਰੀਆ, ਗੋਰਾਰਾ ਅਤੇ ਅੰਗੂਰੀ ਪੱਥਰ ਦੇ ਨਾਂ ਦਿੰਦੀ ਹੈ। ਬਨਾਰਸ ਹੈਂਡੀਕ੍ਰਾਫ਼ਟ ਡਿਵੈਲਪਮੈਂਟ ਸੁਸਾਇਟੀ ਨੇ 2016 ਵਿੱਚ ਇਸ ਦਸਤਕਾਰੀ ਨੂੰ ਭੂਗੋਲਿਕ ਸੰਕੇਤ ਵਜੋਂ ਰਜਿਸਟਰ ਕਰਵਾਉਣ ਲਈ ਅਰਜ਼ੀ ਦਿੱਤੀ, ਜਿਸ ਦਾ ਨੰਬਰ 556 ਹੈ ਅਤੇ ਜਿਸ ਨੂੰ ਰਜਿਸਟਰੀ ਰਜਿਸਟਰਡ ਵਜੋਂ ਸੂਚੀਬੱਧ ਕਰਦੀ ਹੈ। ਕੇਂਦਰ ਦੀ ਦਸੰਬਰ 2026 ਦੀ ਰਿਪੋਰਟ ਵਾਰਾਣਸੀ ਦੀ ਨਰਮ-ਪੱਥਰ ਜਾਲੀ ਦਾ ਪੱਥਰ ਪਾਇਰੋਫ਼ਿਲਾਈਟ ਦੱਸਦੀ ਹੈ, ਅਤੇ ਉਸ ਦਾ ਪ੍ਰਕਿਰਿਆ-ਦਸਤਾਵੇਜ਼ ਚਾਰੇ ਪਾਸਿਓਂ ਵੱਖ ਕੱਟਿਆ ਹਾਥੀ — ਪੱਥਰ ਦੇ ਇੱਕੋ ਟੁਕੜੇ ਤੋਂ ਜਾਲੀ ਦੇ ਅੰਦਰ ਤਰਾਸ਼ਿਆ ਇੱਕ ਛੋਟਾ ਹਾਥੀ — ਅਤੇ ਰਾਮਨਗਰ ਦੇ ਦਸਤਕਾਰ ਭਾਈਚਾਰੇ ਨੂੰ ਦਰਜ ਕਰਦਾ ਹੈ।",
    sd: "واراناسيءَ جي نرم پٿر واري ڄاريءَ جون شيون پٿر جي هڪ ئي ٽڪري مان، ڪنهن به جوڙ کان سواءِ، چوڌاري ڪٽي آزاد ڪرڻ جي ٽيڪنڪ سان ٺاهيون وڃن ٿيون، ۽ تمام مقبول “هاٿيءَ اندر هاٿي” شين ۾ هڪ هاٿيءَ اندر ٻيو هاٿي تراشيو وڃي ٿو. جي آءِ درخواست بنيادي مواد صابڻ پٿر ٻڌائي ٿي، جنهن سان ڪڏهن ڪڏهن سنگ مرمر ۽ گورارا به استعمال ٿين ٿا، جڏهن ته نابارڊ جي هڪ فهرست کوريا، گورارا ۽ انگوري پٿر جا نالا ڏئي ٿي. بنارس هينڊي ڪرافٽ ڊولپمينٽ سوسائٽيءَ 2016 ۾ هن دستڪاريءَ کي جاگرافيائي نشانيءَ طور رجسٽر ڪرائڻ لاءِ درخواست ڏني، جنهن جو نمبر 556 آهي ۽ جنهن کي رجسٽري رجسٽرڊ طور درج ڪري ٿي. مرڪز جي ڊسمبر 2026 جي رپورٽ واراناسيءَ جي نرم پٿر واري ڄاريءَ جو پٿر پائروفلائيٽ ٻڌائي ٿي، ۽ ان جو عمل جو دستاويز چوڌاري ڪٽي آزاد ڪيل هاٿي، يعني هڪ ئي پٿر جي ٽڪري مان ڄاريءَ اندر تراشيل هڪ ننڍو هاٿي، ۽ رامنگر جي دستڪار برادريءَ کي درج ڪري ٿو.",
    ta: "வாரணாசி மென்கல் ஜாலி படைப்புகள், எந்த இணைப்பும் இல்லாமல் ஒரே கல் துண்டிலிருந்து கீழ்வெட்டு நுட்பத்தால் செய்யப்படுகின்றன; மிகவும் பிரபலமான ‘யானைக்குள் யானை’ படைப்புகளில், ஒரு யானைக்குள் மற்றொரு யானை செதுக்கப்படுகிறது. ஜிஐ விண்ணப்பம், சோப்புக்கல்லை அடிப்படைப் பொருளாகவும், அவ்வப்போது பளிங்குக்கல்லும் கோராராவும் அதனுடன் பயன்படுத்தப்படுவதாகவும் குறிப்பிடுகிறது; ஆனால், நபார்டின் ஒரு பட்டியல் கோரியா, கோராரா, அங்கூரி கல் ஆகியவற்றைப் பெயரிடுகிறது. பனாரஸ் ஹேண்டிகிராஃப்ட் டெவலப்மெண்ட் சொசைட்டி, இந்தக் கைவினையைப் புவிசார் குறியீடாகப் பதிவு செய்ய 2016-இல் விண்ணப்பித்தது; இது விண்ணப்பம் 556; பதிவகம் இதனைப் பதிவு செய்யப்பட்டதாகப் பட்டியலிடுகிறது. மையத்தின் டிசம்பர் 2026 அறிக்கை, வாரணாசி மென்கல் ஜாலியின் கல் பைரோஃபிலைட் என்று குறிப்பிடுகிறது; அதன் செயல்முறை ஆவணம், கீழ்வெட்டு யானையையும் — ஒரே கல் கட்டியிலிருந்து, வலைப்பின்னலுக்குள் செதுக்கப்பட்ட ஒரு சிறிய யானை — ராம்நகரின் கைவினைச் சமூகத்தையும் பதிவு செய்கிறது.",
    te: "వారణాసి మెత్తటి రాతి జాలీ కళాఖండాలను ఎలాంటి అతుకులు లేకుండా, ఒకే రాతి ముక్క నుండి, చుట్టూ వేరుగా తొలిచే (అండర్‌కట్) పద్ధతిలో తయారు చేస్తారు; బాగా ప్రజాదరణ పొందిన ‘ఏనుగు లోపల ఏనుగు’ కళాఖండాలలో ఒక ఏనుగు లోపల మరొక ఏనుగును చెక్కుతారు. జీఐ దరఖాస్తు ఆధార పదార్థంగా సబ్బురాయిని పేర్కొంటుంది, అప్పుడప్పుడు పాలరాయి, గొరారా కూడా వాడతారని చెబుతుంది; కాగా నాబార్డ్ జాబితా ఒకటి ఖోరియా, గొరారా, అంగూరీ రాళ్లను పేర్కొంటుంది. బనారస్ హ్యాండిక్రాఫ్ట్ డెవలప్‌మెంట్ సొసైటీ ఈ హస్తకళను భౌగోళిక గుర్తింపుగా నమోదు చేయడానికి 2016లో దరఖాస్తు 556 చేసింది; రిజిస్ట్రీ దానిని నమోదైనదిగా జాబితాలో చూపుతోంది. వారణాసి మెత్తటి రాతి జాలీ పనికి వాడే రాయి పైరోఫిలైట్ అని కేంద్రం డిసెంబర్ 2026 నివేదిక పేర్కొంటుంది; దాని ప్రక్రియ పత్రం చుట్టూ వేరుగా తొలిచిన ఏనుగును, అంటే ఒకే రాతి దిమ్మె నుండి జాలీ లోపల చెక్కిన ఒక చిన్న ఏనుగును, రామ్‌నగర్ హస్తకళా సమాజాన్ని నమోదు చేస్తుంది.",
    ur: "وارانسی کی نرم پتھر کی جالی کے فن پارے بغیر کسی جوڑ کے، پتھر کے ایک ہی ٹکڑے سے، چاروں طرف سے الگ تراشنے کی تکنیک سے بنائے جاتے ہیں، اور بہت مقبول ’ہاتھی کے اندر ہاتھی‘ فن پاروں میں ایک ہاتھی کے اندر دوسرا ہاتھی تراشا جاتا ہے۔ جی آئی کی درخواست بنیادی مواد سنگِ صابن بتاتی ہے، جس کے ساتھ کبھی کبھار سنگِ مرمر اور گورارا بھی استعمال ہوتے ہیں، جبکہ نابارڈ کی ایک فہرست کھوریا، گورارا اور انگوری پتھر کے نام دیتی ہے۔ بنارس ہینڈی کرافٹ ڈیولپمنٹ سوسائٹی نے 2016 میں اس دستکاری کو جغرافیائی نشان کے طور پر رجسٹر کرانے کے لیے درخواست دی، جس کا نمبر 556 ہے اور جسے رجسٹری رجسٹر شدہ کے طور پر درج کرتی ہے۔ مرکز کی دسمبر 2026 کی رپورٹ وارانسی کی نرم پتھر کی جالی کا پتھر پائروفلائٹ بتاتی ہے، اور اس کی طریقۂ کار کی دستاویز چاروں طرف سے الگ تراشے گئے ہاتھی، یعنی ایک ہی تودے سے جالی کے اندر تراشے گئے ایک چھوٹے ہاتھی، اور رام نگر کی دستکار برادری کو درج کرتی ہے۔"
  },
  "Konark Stone carving": {
    gu: "કોણાર્કની પથ્થર પર કોતરણી",
    kn: "ಕೊನಾರ್ಕ್‌ನ ಕಲ್ಲಿನ ಕೆತ್ತನೆ",
    ks: "کونارک پتھر تراشی",
    ml: "കൊണാർക്ക് കല്ലിലെ കൊത്തുപണി",
    mr: "कोणार्कचे दगडावरील कोरीवकाम",
    or: "କୋଣାର୍କ ପଥର ଖୋଦେଇ",
    pa: "ਕੋਨਾਰਕ ਦੀ ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ",
    sd: "ڪونارڪ جي پٿر تراشي",
    ta: "கொனார்க் கல் செதுக்குதல்",
    te: "కోణార్క్ రాతి చెక్కడపు పని",
    ur: "کونارک کی سنگ تراشی"
  },
  "Konark Stone Carving is a geographical indication of Odisha for stone statues of gods and goddesses, nature and human forms, Konark wheels, candle stands and other goods, produced mainly at Konark in Puri district and at Bhubaneswar. The GI application says the work is confined to the Pathuria caste, with surnames such as Das, Mistri, Nayak and Maharana, and dates the art back to the late 6th or early 7th century AD. It names serpentine stone as the craft's most important feature, and Odisha Tourism lists soapstone, chlorite, khondalite and black granite among the stones Odisha's carvers handle. Konark specialises in icons and figures carved in different dance poses, and the sculptures adorning temples, among them the 13th-century Sun Temple at Konark, provide the models for the carvers' motifs.": {
    gu: "કોણાર્કની પથ્થર પર કોતરણી ઓડિશાનો એક ભૌગોલિક સંકેત છે, જે દેવી-દેવતાઓની પથ્થરની પ્રતિમાઓ, પ્રકૃતિ અને માનવ આકૃતિઓ, કોણાર્ક ચક્રો, મીણબત્તીનાં સ્ટેન્ડ અને અન્ય વસ્તુઓ માટે છે, જેનું ઉત્પાદન મુખ્યત્વે પુરી જિલ્લાના કોણાર્કમાં અને ભુવનેશ્વરમાં થાય છે. જીઆઈ અરજી કહે છે કે આ કામ દાસ, મિસ્ત્રી, નાયક અને મહારાણા જેવી અટકો ધરાવતી પથુરિયા જ્ઞાતિ સુધી મર્યાદિત છે, અને આ કલાનો આરંભ ઈ.સ.ની 6ઠ્ઠી સદીના અંત કે 7મી સદીની શરૂઆતમાં મૂકે છે. તે સર્પેન્ટાઇન પથ્થરને આ હસ્તકલાની સૌથી મહત્ત્વની વિશેષતા ગણાવે છે, અને ઓડિશા પર્યટન સાબુ પથ્થર, ક્લોરાઇટ, ખોન્ડાલાઇટ અને કાળા ગ્રેનાઇટને એવા પથ્થરોમાં ગણાવે છે જેના પર ઓડિશાના કોતરણીકારો કામ કરે છે. કોણાર્ક વિવિધ નૃત્ય-મુદ્રાઓમાં કોતરેલી દેવપ્રતિમાઓ અને આકૃતિઓમાં નિપુણ છે, અને મંદિરોને શોભાવતાં શિલ્પો, જેમાં કોણાર્કનું 13મી સદીનું સૂર્ય મંદિર પણ છે, કોતરણીકારોનાં મોટિફ માટે નમૂના પૂરા પાડે છે.",
    kn: "ಕೊನಾರ್ಕ್‌ನ ಕಲ್ಲಿನ ಕೆತ್ತನೆ, ದೇವದೇವತೆಯರ ಕಲ್ಲಿನ ವಿಗ್ರಹಗಳು, ಪ್ರಕೃತಿ ಮತ್ತು ಮಾನವ ರೂಪಗಳು, ಕೊನಾರ್ಕ್ ಚಕ್ರಗಳು, ಮೇಣದಬತ್ತಿ ಸ್ಟ್ಯಾಂಡ್‌ಗಳು ಮತ್ತು ಇತರ ಸರಕುಗಳಿಗಾಗಿ ಇರುವ ಒಡಿಶಾದ ಒಂದು ಭೌಗೋಳಿಕ ಸೂಚಕ; ಇವುಗಳನ್ನು ಮುಖ್ಯವಾಗಿ ಪುರಿ ಜಿಲ್ಲೆಯ ಕೊನಾರ್ಕ್‌ನಲ್ಲಿ ಮತ್ತು ಭುವನೇಶ್ವರದಲ್ಲಿ ತಯಾರಿಸಲಾಗುತ್ತದೆ. ಜಿಐ ಅರ್ಜಿಯ ಪ್ರಕಾರ ಈ ಕೆಲಸ ದಾಸ್, ಮಿಸ್ತ್ರಿ, ನಾಯಕ್ ಮತ್ತು ಮಹಾರಾಣಾ ಮುಂತಾದ ಉಪನಾಮಗಳಿರುವ ಪಥುರಿಯಾ ಜಾತಿಗೆ ಸೀಮಿತವಾಗಿದೆ, ಮತ್ತು ಅದು ಈ ಕಲೆಯ ಮೂಲವನ್ನು ಕ್ರಿ.ಶ. 6ನೇ ಶತಮಾನದ ಕೊನೆಯ ಭಾಗ ಅಥವಾ 7ನೇ ಶತಮಾನದ ಆರಂಭಕ್ಕೆ ಗುರುತಿಸುತ್ತದೆ. ಸರ್ಪೆಂಟೈನ್ ಕಲ್ಲನ್ನು ಅದು ಈ ಕರಕುಶಲ ಕಲೆಯ ಅತ್ಯಂತ ಮುಖ್ಯ ವೈಶಿಷ್ಟ್ಯವೆಂದು ಹೆಸರಿಸುತ್ತದೆ, ಮತ್ತು ಒಡಿಶಾದ ಕೆತ್ತನೆಗಾರರು ಬಳಸುವ ಕಲ್ಲುಗಳಲ್ಲಿ ಬಳಪದ ಕಲ್ಲು, ಕ್ಲೋರೈಟ್, ಖಾಂಡಲೈಟ್ ಮತ್ತು ಕಪ್ಪು ಗ್ರಾನೈಟ್ ಅನ್ನು ಒಡಿಶಾ ಪ್ರವಾಸೋದ್ಯಮ ಪಟ್ಟಿ ಮಾಡುತ್ತದೆ. ವಿವಿಧ ನೃತ್ಯ ಭಂಗಿಗಳಲ್ಲಿ ಕೆತ್ತಿದ ದೇವಪ್ರತಿಮೆಗಳು ಮತ್ತು ಆಕೃತಿಗಳಲ್ಲಿ ಕೊನಾರ್ಕ್ ಪರಿಣತಿ ಹೊಂದಿದೆ, ಮತ್ತು ದೇವಾಲಯಗಳನ್ನು — ಅವುಗಳಲ್ಲಿ ಕೊನಾರ್ಕ್‌ನ 13ನೇ ಶತಮಾನದ ಸೂರ್ಯ ದೇವಾಲಯವೂ ಸೇರಿದೆ — ಅಲಂಕರಿಸುವ ಶಿಲ್ಪಗಳು ಕೆತ್ತನೆಗಾರರ ಚಿತ್ತಾರಗಳಿಗೆ ಮಾದರಿಗಳನ್ನು ಒದಗಿಸುತ್ತವೆ.",
    ks: "کونارک پتھر تراشی چھےٚ اوڈِشا ہُنٛد اکھ جغرافیٲیی نشانہٕ، یُس دیوی دیوتاہن ہٕنٛزن پتھر مورتن، فطرت تہٕ انسٲنی شکلن، کونارک چکرن، موم بتی اسٹینڈن تہٕ بییَن چیزن خٲطرٕ چھُ، یِم خاص کر پُری ضِلہٕ کِس کونارکس منٛز تہٕ بھُوَنیشورس منٛز تیار کرنہٕ یِوان چھِ۔ جی آئی درخواستہِ مطٲبق چھےٚ یہِ کٲم پتھوریا ذاتہِ تام محدود، یتھ منٛز داس، مستری، نایک تہٕ مہارانا ہِوی خاندٲنی ناو آسان چھِ، تہٕ یہِ چھےٚ امہِ فنُک آغاز 6ہِم صدی عیسوی ہٕنٛدِس آخرس یا 7ہِم صدی عیسوی ہٕنٛدِس شروعاتس منٛز ونان۔ یہِ چھےٚ سرپینٹائن پتھر امہِ دستکٲری ہٕنٛز سارِوٕے کھوتہٕ اہم خصوصیت ونان، تہٕ اوڈِشا سیاحت چھُ سنگِ صابن، کلورائٹ، کھونڈالائٹ تہٕ کرٛہُن گرینائٹ تِمن پتھرن منٛز شمار کران یِمن پؠٹھ اوڈِشا ہٕنٛدؠ پتھر تراش کٲم کران چھِ۔ کونارک چھُ مختلف رقص مُدراہن منٛز تراشنہٕ آمٕتین دیو مورتن تہٕ شکلن منٛز مہارت تھاوان، تہٕ مندرن سجاون وٲلؠ مجسمہٕ، یِمن منٛز کونارکُک 13ہِم صدی ہُنٛد سورج مندر تہِ شٲمل چھُ، چھِ پتھر تراشن ہٕنٛدین نمونن خٲطرٕ مثال پیش کران۔",
    ml: "പ്രധാനമായും ഭുവനേശ്വറിലും പുരി ജില്ലയിലെ കൊണാർക്കിലും നിർമിക്കുന്ന, ദേവീദേവന്മാരുടെ ശിലാവിഗ്രഹങ്ങൾ, പ്രകൃതിയുടെയും മനുഷ്യരുടെയും രൂപങ്ങൾ, കൊണാർക്ക് ചക്രങ്ങൾ, മെഴുകുതിരി സ്റ്റാൻഡുകൾ, മറ്റു വസ്തുക്കൾ എന്നിവയ്ക്കുള്ള ഒഡീഷയുടെ ഒരു ഭൗമസൂചികയാണ് കൊണാർക്ക് കല്ലിലെ കൊത്തുപണി. ദാസ്, മിസ്ത്രി, നായക്, മഹാരാണ തുടങ്ങിയ കുടുംബപ്പേരുകളുള്ള പഥുരിയ ജാതിയിൽ ഈ പണി ഒതുങ്ങിനിൽക്കുന്നുവെന്ന് ജിഐ അപേക്ഷ പറയുന്നു; ഈ കലയുടെ തുടക്കം ക്രി.വ. 6-ാം നൂറ്റാണ്ടിന്റെ അവസാനമോ 7-ാം നൂറ്റാണ്ടിന്റെ തുടക്കമോ ആണെന്നും അതു പറയുന്നു. സർപ്പന്റൈൻ കല്ലിനെയാണ് ഈ കരകൗശലത്തിന്റെ ഏറ്റവും പ്രധാന സവിശേഷതയായി അത് എടുത്തുപറയുന്നത്; ഒഡീഷയിലെ കൊത്തുപണിക്കാർ കൈകാര്യം ചെയ്യുന്ന കല്ലുകളിൽ സോപ്പുകല്ല്, ക്ലോറൈറ്റ്, ഖോണ്ടലൈറ്റ്, കറുത്ത ഗ്രാനൈറ്റ് എന്നിവയെ ഒഡീഷ ടൂറിസം ഉൾപ്പെടുത്തുന്നു. വിവിധ നൃത്തഭാവങ്ങളിൽ കൊത്തിയ വിഗ്രഹങ്ങളിലും രൂപങ്ങളിലുമാണ് കൊണാർക്കിന്റെ സവിശേഷ വൈദഗ്ധ്യം; കൊണാർക്കിലെ 13-ാം നൂറ്റാണ്ടിലെ സൂര്യക്ഷേത്രം ഉൾപ്പെടെയുള്ള ക്ഷേത്രങ്ങളെ അലങ്കരിക്കുന്ന ശിൽപങ്ങളാണ് കൊത്തുപണിക്കാരുടെ മോട്ടിഫുകൾക്കു മാതൃകയാകുന്നത്.",
    mr: "कोणार्कच्या दगडावरील कोरीवकामाला ओडिशाचे भौगोलिक मानांकन मिळाले आहे; ते देवदेवतांच्या दगडी मूर्ती, निसर्ग आणि मानवी आकृत्या, कोणार्क चक्रे, मेणबत्ती स्टँड आणि इतर वस्तूंसाठी आहे, ज्यांचे उत्पादन मुख्यतः पुरी जिल्ह्यातील कोणार्क येथे आणि भुवनेश्वर येथे होते. जीआय अर्जानुसार हे काम दास, मिस्त्री, नायक आणि महाराणा यांसारखी आडनावे असलेल्या पथुरिया जातीपुरते मर्यादित आहे, आणि अर्जात या कलेचा आरंभ इ.स. 6 व्या शतकाच्या अखेरीस किंवा इ.स. 7 व्या शतकाच्या प्रारंभी झाल्याचे म्हटले आहे. अर्जात सर्पेंटाइन दगड हे या हस्तकलेचे सर्वांत महत्त्वाचे वैशिष्ट्य असल्याचे म्हटले आहे, आणि ओडिशा पर्यटन ओडिशातील कोरीवकाम करणारे कारागीर हाताळत असलेल्या दगडांमध्ये सोपस्टोन, क्लोराइट, खोंडालाइट आणि काळा ग्रॅनाइट यांचा समावेश करते. कोणार्क विविध नृत्यमुद्रांमध्ये कोरलेल्या देवप्रतिमा आणि आकृत्या यांमध्ये विशेष प्रावीण्य राखते, आणि मंदिरांना — त्यांपैकी कोणार्क येथील 13 व्या शतकातील सूर्यमंदिराला — सुशोभित करणारी शिल्पे कारागिरांच्या आकृतिबंधांसाठी नमुने पुरवतात.",
    or: "କୋଣାର୍କ ପଥର ଖୋଦେଇ ଦେବଦେବୀ, ପ୍ରକୃତି ଓ ମାନବ ରୂପର ପଥର ମୂର୍ତ୍ତି, କୋଣାର୍କ ଚକ, ମହମବତୀ ଷ୍ଟାଣ୍ଡ ଓ ଅନ୍ୟାନ୍ୟ ସାମଗ୍ରୀ ପାଇଁ ଓଡ଼ିଶାର ଏକ ଭୌଗୋଳିକ ସୂଚକ, ଯାହା ମୁଖ୍ୟତଃ ପୁରୀ ଜିଲ୍ଲାର କୋଣାର୍କରେ ଏବଂ ଭୁବନେଶ୍ୱରରେ ଉତ୍ପାଦିତ ହୁଏ। ଜିଆଇ ଆବେଦନ କହେ ଯେ ଏହି କାମ ଦାସ, ମିସ୍ତ୍ରୀ, ନାୟକ ଓ ମହାରଣା ଭଳି ଉପନାମ ଥିବା ପଥୁରିଆ ଜାତି ମଧ୍ୟରେ ସୀମିତ, ଏବଂ ଏହି କଳାକୁ ଖ୍ରୀଷ୍ଟାବ୍ଦ 6ଷ୍ଠ ଶତାବ୍ଦୀର ଶେଷ ବା 7ମ ଶତାବ୍ଦୀର ଆରମ୍ଭ ସମୟର ବୋଲି କହେ। ଏହା ସର୍ପେଣ୍ଟାଇନ ପଥରକୁ ଏହି କାରୁଶିଳ୍ପର ସବୁଠାରୁ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ବୈଶିଷ୍ଟ୍ୟ ବୋଲି କହେ, ଏବଂ ଓଡ଼ିଶା ପର୍ଯ୍ୟଟନ ଓଡ଼ିଶାର ଖୋଦେଇକାରମାନେ ବ୍ୟବହାର କରୁଥିବା ପଥର ମଧ୍ୟରେ ଖଡ଼ିପଥର, କ୍ଲୋରାଇଟ, ଖୋଣ୍ଡାଲାଇଟ ଓ କଳା ଗ୍ରାନାଇଟର ନାମ ଦିଏ। କୋଣାର୍କ ବିଭିନ୍ନ ନୃତ୍ୟ ଭଙ୍ଗୀରେ ଖୋଦିତ ପ୍ରତିମା ଓ ମୂର୍ତ୍ତିରେ ବିଶେଷଜ୍ଞ, ଏବଂ ମନ୍ଦିରକୁ ସଜାଉଥିବା ଭାସ୍କର୍ଯ୍ୟ, ସେଥିମଧ୍ୟରେ କୋଣାର୍କର 13ଶ ଶତାବ୍ଦୀର ସୂର୍ଯ୍ୟ ମନ୍ଦିର, ଖୋଦେଇକାରଙ୍କ ମୋଟିଫ ପାଇଁ ଆଦର୍ଶ ଯୋଗାଏ।",
    pa: "ਕੋਨਾਰਕ ਦੀ ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ ਓਡੀਸ਼ਾ ਦਾ ਇੱਕ ਭੂਗੋਲਿਕ ਸੰਕੇਤ ਹੈ, ਜੋ ਦੇਵੀ-ਦੇਵਤਿਆਂ ਦੀਆਂ ਪੱਥਰ ਦੀਆਂ ਮੂਰਤੀਆਂ, ਕੁਦਰਤ ਅਤੇ ਮਨੁੱਖੀ ਆਕ੍ਰਿਤੀਆਂ, ਕੋਨਾਰਕ ਚੱਕਰਾਂ, ਮੋਮਬੱਤੀ-ਸਟੈਂਡਾਂ ਅਤੇ ਹੋਰ ਵਸਤਾਂ ਲਈ ਹੈ, ਜਿਨ੍ਹਾਂ ਦਾ ਉਤਪਾਦਨ ਮੁੱਖ ਤੌਰ ’ਤੇ ਪੁਰੀ ਜ਼ਿਲ੍ਹੇ ਦੇ ਕੋਨਾਰਕ ਵਿੱਚ ਅਤੇ ਭੁਬਨੇਸ਼ਵਰ ਵਿੱਚ ਹੁੰਦਾ ਹੈ। ਜੀਆਈ ਅਰਜ਼ੀ ਅਨੁਸਾਰ ਇਹ ਕੰਮ ਦਾਸ, ਮਿਸਤਰੀ, ਨਾਇਕ ਅਤੇ ਮਹਾਰਾਣਾ ਵਰਗੇ ਉਪਨਾਮਾਂ ਵਾਲੀ ਪਥੁਰੀਆ ਜਾਤੀ ਤੱਕ ਸੀਮਤ ਹੈ, ਅਤੇ ਉਹ ਇਸ ਕਲਾ ਦੀ ਸ਼ੁਰੂਆਤ 6ਵੀਂ ਸਦੀ ਈਸਵੀ ਦੇ ਅੰਤ ਜਾਂ 7ਵੀਂ ਸਦੀ ਈਸਵੀ ਦੇ ਸ਼ੁਰੂ ਵਿੱਚ ਦੱਸਦੀ ਹੈ। ਉਹ ਸਰਪੈਂਟਾਈਨ ਪੱਥਰ ਨੂੰ ਇਸ ਦਸਤਕਾਰੀ ਦੀ ਸਭ ਤੋਂ ਅਹਿਮ ਵਿਸ਼ੇਸ਼ਤਾ ਦੱਸਦੀ ਹੈ, ਅਤੇ ਓਡੀਸ਼ਾ ਸੈਰ-ਸਪਾਟਾ ਸੇਲਖੜੀ, ਕਲੋਰਾਈਟ, ਖੋਂਡਾਲਾਈਟ ਅਤੇ ਕਾਲੇ ਗ੍ਰੇਨਾਈਟ ਨੂੰ ਉਨ੍ਹਾਂ ਪੱਥਰਾਂ ਵਿੱਚ ਗਿਣਦਾ ਹੈ ਜਿਨ੍ਹਾਂ ’ਤੇ ਓਡੀਸ਼ਾ ਦੇ ਨੱਕਾਸ਼ੀਕਾਰ ਕੰਮ ਕਰਦੇ ਹਨ। ਕੋਨਾਰਕ ਵੱਖ-ਵੱਖ ਨਾਚ-ਮੁਦਰਾਵਾਂ ਵਿੱਚ ਤਰਾਸ਼ੀਆਂ ਦੇਵ-ਪ੍ਰਤਿਮਾਵਾਂ ਅਤੇ ਆਕ੍ਰਿਤੀਆਂ ਵਿੱਚ ਮੁਹਾਰਤ ਰੱਖਦਾ ਹੈ, ਅਤੇ ਮੰਦਰਾਂ ਨੂੰ, ਜਿਨ੍ਹਾਂ ਵਿੱਚ ਕੋਨਾਰਕ ਦਾ 13ਵੀਂ ਸਦੀ ਦਾ ਸੂਰਜ ਮੰਦਰ ਵੀ ਹੈ, ਸ਼ਿੰਗਾਰਨ ਵਾਲੀਆਂ ਮੂਰਤੀਆਂ ਨੱਕਾਸ਼ੀਕਾਰਾਂ ਦੇ ਮੋਟਿਫ਼ਾਂ ਲਈ ਆਦਰਸ਼ ਬਣਦੀਆਂ ਹਨ।",
    sd: "ڪونارڪ جي پٿر تراشي اوڙيشا جي هڪ جاگرافيائي نشاني آهي، ديوتائن ۽ ديوين، فطرت ۽ انساني شڪلين جي پٿر جي مورتين، ڪونارڪ جي ڦيٿن، موم بتين جي اسٽينڊن ۽ ٻين شين لاءِ، جيڪي خاص طور پوري ضلعي جي ڪونارڪ ۾ ۽ ڀوبينسور ۾ ٺهن ٿيون. جي آءِ درخواست موجب هي ڪم داس، مستري، نائڪ ۽ مهارانا جهڙن خانداني نالن واري پٿوريا ذات تائين محدود آهي، ۽ اها هن فن جي شروعات 6هين صدي عيسويءَ جي آخر يا 7هين صدي عيسويءَ جي شروعات ۾ ٻڌائي ٿي. اها سرپينٽائن پٿر کي هن دستڪاريءَ جي سڀ کان اهم خاصيت ٻڌائي ٿي، ۽ اوڙيشا سياحت صابڻ پٿر، ڪلورائيٽ، کونڊالائيٽ ۽ ڪاري گرينائيٽ کي انهن پٿرن ۾ ڳڻائي ٿي جن تي اوڙيشا جا نقاش ڪم ڪن ٿا. ڪونارڪ رقص جي مختلف اندازن ۾ تراشيل ديوتائن جي مورتين ۽ شڪلين ۾ ماهر آهي، ۽ مندرن کي سينگاريندڙ مجسما، جن ۾ ڪونارڪ جو 13هين صديءَ جو سوريا مندر به آهي، نقاشن جي نقشن لاءِ نمونا مهيا ڪن ٿا.",
    ta: "கொனார்க் கல் செதுக்குதல், கடவுளர்கள் மற்றும் தேவியரின் கற்சிலைகள், இயற்கை மற்றும் மனித உருவங்கள், கொனார்க் சக்கரங்கள், மெழுகுவர்த்தித் தாங்கிகள், பிற பொருட்கள் ஆகியவற்றுக்கான ஒடிசாவின் ஒரு புவிசார் குறியீடு; இவை முக்கியமாகப் பூரி மாவட்டத்தில் உள்ள கொனார்க்கிலும் புவனேசுவரத்திலும் உற்பத்தி செய்யப்படுகின்றன. இந்தப் பணி தாஸ், மிஸ்திரி, நாயக், மகாராணா போன்ற குடும்பப் பெயர்களைக் கொண்ட பதுரியா சாதியினருக்கு மட்டுமே உரியது என்று ஜிஐ விண்ணப்பம் கூறுகிறது; இந்தக் கலையின் தொடக்கத்தைக் கி.பி. 6-ஆம் நூற்றாண்டின் பிற்பகுதி அல்லது 7-ஆம் நூற்றாண்டின் தொடக்கம் என்று அது குறிப்பிடுகிறது. சர்ப்பெண்டைன் கல்லை இந்தக் கைவினையின் மிக முக்கியமான அம்சமாக அது பெயரிடுகிறது; ஒடிசாவின் செதுக்குநர்கள் கையாளும் கற்களில் சோப்புக்கல், குளோரைட், கோண்டலைட், கருப்புக் கருங்கல் ஆகியவற்றை ஒடிசா சுற்றுலாத் துறை பட்டியலிடுகிறது. பல்வேறு நடன நிலைகளில் செதுக்கப்பட்ட தெய்வ உருவங்களிலும் உருவங்களிலும் கொனார்க் சிறப்புத் தேர்ச்சி பெற்றுள்ளது; கொனார்க்கின் 13-ஆம் நூற்றாண்டுச் சூரியக் கோயில் உட்பட, கோயில்களை அலங்கரிக்கும் சிற்பங்கள், செதுக்குநர்களின் அலங்கார உருவங்களுக்கு மாதிரிகளாக அமைகின்றன.",
    te: "కోణార్క్ రాతి చెక్కడపు పని ఒడిషాకు చెందిన ఒక భౌగోళిక గుర్తింపు; ఇది దేవతల రాతి విగ్రహాలు, ప్రకృతి మరియు మానవ రూపాలు, కోణార్క్ చక్రాలు, కొవ్వొత్తి స్టాండ్లు, ఇతర వస్తువులకు వర్తిస్తుంది; వీటిని ప్రధానంగా పూరి జిల్లాలోని కోణార్క్‌లో, భుబనేశ్వర్‌లో తయారు చేస్తారు. జీఐ దరఖాస్తు ప్రకారం ఈ పని దాస్, మిస్త్రీ, నాయక్, మహారాణా వంటి ఇంటిపేర్లు గల పథురియా కులానికే పరిమితం; ఈ కళ క్రీ.శ. 6వ శతాబ్దం చివరి లేదా 7వ శతాబ్దం ప్రారంభం నాటిదని అది పేర్కొంటుంది. సర్పెంటైన్ రాయిని ఈ హస్తకళ అత్యంత ముఖ్యమైన లక్షణంగా అది పేర్కొంటుంది; ఒడిషా చెక్కడపు పనివారు వాడే రాళ్లలో సబ్బురాయి, క్లోరైట్, ఖోండలైట్, నల్ల గ్రానైట్‌లను ఒడిషా పర్యాటక శాఖ పేర్కొంటుంది. వివిధ నృత్య భంగిమలలో చెక్కిన దేవతా ప్రతిమలు, రూపాలలో కోణార్క్ ప్రత్యేకత కలిగి ఉంది; కోణార్క్‌లోని 13వ శతాబ్దపు సూర్య దేవాలయం సహా ఆలయాలను అలంకరించే శిల్పాలు చెక్కడపు పనివారి మోటిఫ్‌లకు ఆదర్శాలుగా నిలుస్తాయి.",
    ur: "کونارک کی سنگ تراشی اوڈیشہ کا ایک جغرافیائی نشان ہے، جو دیوی دیوتاؤں کی پتھر کی مورتیوں، فطرت اور انسانی شکلوں، کونارک کے پہیوں، موم بتی کے اسٹینڈوں اور دوسری اشیا کے لیے ہے، جو زیادہ تر ضلع پوری کے کونارک میں اور بھونیشور میں تیار ہوتی ہیں۔ جی آئی کی درخواست کے مطابق یہ کام داس، مستری، نایک اور مہارانا جیسے خاندانی ناموں والی پتھوریا ذات تک محدود ہے، اور وہ اس فن کا آغاز 6ویں صدی عیسوی کے آخر یا 7ویں صدی عیسوی کے آغاز میں بتاتی ہے۔ وہ سرپینٹائن پتھر کو اس دستکاری کی سب سے اہم خصوصیت بتاتی ہے، اور اوڈیشہ ٹورزم سنگِ صابن، کلورائٹ، کھونڈالائٹ اور سیاہ گرینائٹ کو ان پتھروں میں گنواتا ہے جن پر اوڈیشہ کے سنگ تراش کام کرتے ہیں۔ کونارک رقص کی مختلف مدراؤں میں تراشی گئی دیو مورتیوں اور شبیہوں میں مہارت رکھتا ہے، اور مندروں کی زینت بننے والے مجسمے، جن میں کونارک کا 13ویں صدی کا سورج مندر بھی شامل ہے، سنگ تراشوں کے نقوش کے لیے نمونے فراہم کرتے ہیں۔"
  },
  "Mahabalipuram Stone Sculpture": {
    gu: "મહાબલીપુરમનું પથ્થર શિલ્પ",
    kn: "ಮಹಾಬಲಿಪುರಂನ ಕಲ್ಲಿನ ಶಿಲ್ಪಕಲೆ",
    ks: "مہابلی پورم پتھر مجسمہٕ سازی",
    ml: "മഹാബലിപുരം ശിലാശിൽപകല",
    mr: "महाबलिपुरमची दगडी शिल्पकला",
    or: "ମହାବଳିପୁରମ ପଥର ମୂର୍ତ୍ତିକଳା",
    pa: "ਮਹਾਬਲੀਪੁਰਮ ਦੀ ਪੱਥਰ ਮੂਰਤੀਕਲਾ",
    sd: "مهابليپورم جي پٿر جي مجسمه سازي",
    ta: "மாமல்லபுரம் கற்சிற்பம்",
    te: "మహాబలిపురం రాతి శిల్పకళ",
    ur: "مہابلی پورم کی پتھر کی مجسمہ سازی"
  },
  "Mahabalipuram Stone Sculpture is a registered geographical indication for hand-crafted stone carving products, such as statues of gods and goddesses, human forms and animals. The Pallava monuments of Mamallapuram were carved out of rock along the Coromandel coast in the 7th and 8th centuries, and the GI application states that their techniques are still practised by the present sculptors. The GI journal describes six stages guided by the Shilpa Sastra, with machines used in stages 2 and 3 and the hammer and chisel still used on the hard granite. Mamallapuram lies in Chengalpattu district, carved out of Kancheepuram district on 29.11.2019, and the World Crafts Council named it a World Craft City for Stone Carving in 2015. The Centre's process document for Mahabalipuram stone sculpture records a sculpture of Lord Murugan: stone preparation, proportion marking, chiselling, machine refinement and final detailing.": {
    gu: "મહાબલીપુરમનું પથ્થર શિલ્પ દેવી-દેવતાઓની પ્રતિમાઓ, માનવ આકૃતિઓ અને પ્રાણીઓ જેવી હાથબનાવટની પથ્થર પર કોતરણીની વસ્તુઓ માટેનો એક નોંધાયેલ ભૌગોલિક સંકેત છે. મામલ્લપુરમનાં પલ્લવ સ્મારકો 7મી અને 8મી સદીમાં કોરોમંડલ કાંઠે ખડકોમાંથી કોતરવામાં આવ્યાં હતાં, અને જીઆઈ અરજી જણાવે છે કે આજના શિલ્પીઓ હજી પણ તેમની તકનીકો આચરે છે. જીઆઈ જર્નલ શિલ્પશાસ્ત્ર દ્વારા માર્ગદર્શિત છ તબક્કાઓનું વર્ણન કરે છે, જેમાં તબક્કા 2 અને 3માં મશીનોનો ઉપયોગ થાય છે અને કઠણ ગ્રેનાઇટ પર હજી પણ હથોડી અને ટાંકણું વપરાય છે. મામલ્લપુરમ ચેંગલપટ્ટુ જિલ્લામાં આવેલું છે, જેને 29.11.2019ના રોજ કાંચીપુરમ જિલ્લામાંથી અલગ કરીને બનાવવામાં આવ્યો હતો, અને વર્લ્ડ ક્રાફ્ટ્સ કાઉન્સિલે 2015માં તેને પથ્થર પર કોતરણી માટેનું વર્લ્ડ ક્રાફ્ટ સિટી જાહેર કર્યું. મહાબલીપુરમના પથ્થર શિલ્પ પરનો કેન્દ્રનો પ્રક્રિયા-દસ્તાવેજ ભગવાન મુરુગનના એક શિલ્પના આ તબક્કા નોંધે છે: પથ્થરની તૈયારી, પ્રમાણનું અંકન, ટાંકણાથી ઘડતર, મશીનથી સુધારણા અને અંતિમ બારીક કામ.",
    kn: "ಮಹಾಬಲಿಪುರಂನ ಕಲ್ಲಿನ ಶಿಲ್ಪಕಲೆ, ದೇವದೇವತೆಯರ ವಿಗ್ರಹಗಳು, ಮಾನವ ರೂಪಗಳು ಮತ್ತು ಪ್ರಾಣಿಗಳಂತಹ, ಕೈಯಿಂದ ತಯಾರಿಸಿದ ಕಲ್ಲಿನ ಕೆತ್ತನೆ ಉತ್ಪನ್ನಗಳಿಗಾಗಿ ಇರುವ ಒಂದು ನೋಂದಾಯಿತ ಭೌಗೋಳಿಕ ಸೂಚಕ. ಮಾಮಲ್ಲಪುರಂನ ಪಲ್ಲವ ಸ್ಮಾರಕಗಳನ್ನು 7ನೇ ಮತ್ತು 8ನೇ ಶತಮಾನಗಳಲ್ಲಿ ಕೋರಮಂಡಲ ಕರಾವಳಿಯುದ್ದಕ್ಕೂ ಬಂಡೆಯಿಂದ ಕೆತ್ತಲಾಯಿತು, ಮತ್ತು ಅವುಗಳ ತಂತ್ರಗಳನ್ನು ಇಂದಿನ ಶಿಲ್ಪಿಗಳು ಈಗಲೂ ಅನುಸರಿಸುತ್ತಿದ್ದಾರೆ ಎಂದು ಜಿಐ ಅರ್ಜಿ ಹೇಳುತ್ತದೆ. ಜಿಐ ಪತ್ರಿಕೆಯು ಶಿಲ್ಪಶಾಸ್ತ್ರದ ಮಾರ್ಗದರ್ಶನದ ಆರು ಹಂತಗಳನ್ನು ವರ್ಣಿಸುತ್ತದೆ; ಹಂತ 2 ಮತ್ತು 3ರಲ್ಲಿ ಯಂತ್ರಗಳನ್ನು ಬಳಸಲಾಗುತ್ತದೆ, ಮತ್ತು ಗಟ್ಟಿಯಾದ ಗ್ರಾನೈಟ್ ಮೇಲೆ ಈಗಲೂ ಸುತ್ತಿಗೆ ಮತ್ತು ಉಳಿಯನ್ನು ಬಳಸಲಾಗುತ್ತದೆ. ಮಾಮಲ್ಲಪುರಂ, 29.11.2019ರಂದು ಕಾಂಚೀಪುರಂ ಜಿಲ್ಲೆಯಿಂದ ಬೇರ್ಪಡಿಸಿ ರಚಿಸಲಾದ ಚೆಂಗಲ್ಪಟ್ಟು ಜಿಲ್ಲೆಯಲ್ಲಿದೆ, ಮತ್ತು ವಿಶ್ವ ಕರಕುಶಲ ಪರಿಷತ್ತು 2015ರಲ್ಲಿ ಇದನ್ನು ಕಲ್ಲಿನ ಕೆತ್ತನೆಗಾಗಿ ವಿಶ್ವ ಕರಕುಶಲ ನಗರ ಎಂದು ಹೆಸರಿಸಿತು. ಮಹಾಬಲಿಪುರಂನ ಕಲ್ಲಿನ ಶಿಲ್ಪಕಲೆ ಕುರಿತ ಕೇಂದ್ರದ ಪ್ರಕ್ರಿಯೆ ದಸ್ತಾವೇಜು, ಭಗವಾನ್ ಮುರುಗನ್‌ನ ಒಂದು ಶಿಲ್ಪವನ್ನು ದಾಖಲಿಸುತ್ತದೆ: ಕಲ್ಲಿನ ಸಿದ್ಧತೆ, ಅನುಪಾತದ ಗುರುತು, ಉಳಿಯಿಂದ ಕೆತ್ತನೆ, ಯಂತ್ರದಿಂದ ಪರಿಷ್ಕರಣೆ ಮತ್ತು ಅಂತಿಮ ಸೂಕ್ಷ್ಮ ವಿವರ ಕೆಲಸ.",
    ks: "مہابلی پورم پتھر مجسمہٕ سازی چھےٚ اتھہٕ سٟتؠ بناونہٕ آمٕتین پتھر تراشی مصنوعاتن، مثلاً دیوی دیوتاہن ہٕنٛزن مورتن، انسٲنی شکلن تہٕ جانوَرن، خٲطرٕ اکھ رجسٹر کرنہٕ آمُت جغرافیٲیی نشانہٕ۔ مامل پورمٕکؠ پلوا یادگار آیہِ 7ہِم تہٕ 8ہِم صدی منٛز کورومنڈل ساحلس سٟتؠ سٟتؠ چٹانن تراشِتھ بناونہٕ، تہٕ جی آئی درخواستہِ مطٲبق چھِ اَزکؠ مجسمہٕ ساز تِہٕنٛزٕ تکنیکہٕ وُنی تہِ ورتاوان۔ جی آئی جریدٕ چھُ شِلپ شاستر ہٕنٛزِ ہدایتہِ مطٲبق شیٚن مرحلن ہُنٛد بیان کران، یِمن منٛز مرحلہٕ 2 تہٕ 3 منٛز مشینہٕ استعمال چھےٚ گژھان تہٕ سخت گرینائٹس پؠٹھ چھُ وُنی تہِ ہتھوڑٕ تہٕ چھینی ورتاونہٕ یِوان۔ مامل پورم چھُ چیٚنٛگلا پٹوٗ ضِلس منٛز، یُس 29.11.2019 کانٛچی پُرم ضِلہٕ منٛزٕ الگ کٔرِتھ بناونہٕ آو، تہٕ عٲلمی دستکٲری کونسلن دیُت امِس 2015 منٛز پتھر تراشی خٲطرٕ عٲلمی دستکٲری شہرُک درجہٕ۔ مہابلی پورم پتھر مجسمہٕ سازی پؠٹھ مرکزٕچ عملٕچ دستاویز چھےٚ بھگوان مُروگن سٕنٛدِ اکہِ مجسمٕکؠ یِم مرحلہٕ درٕج کران: پتھرٕچ تیاری، تناسبُک نشان لاگُن، چھینی سٟتؠ تراشُن، مشینہِ سٟتؠ نِکھار تہٕ آخری باریک کٲم۔",
    ml: "ദേവീദേവന്മാരുടെ വിഗ്രഹങ്ങൾ, മനുഷ്യരൂപങ്ങൾ, മൃഗങ്ങൾ തുടങ്ങിയ, കൈകൊണ്ടു നിർമിക്കുന്ന കല്ലിലെ കൊത്തുപണി ഉൽപ്പന്നങ്ങൾക്കായി രജിസ്റ്റർ ചെയ്ത ഒരു ഭൗമസൂചികയാണ് മഹാബലിപുരം ശിലാശിൽപകല. മാമല്ലപുരത്തെ പല്ലവ സ്മാരകങ്ങൾ 7-ഉം 8-ഉം നൂറ്റാണ്ടുകളിൽ കൊറമാണ്ടൽ തീരത്ത് പാറയിൽ കൊത്തിയെടുത്തവയാണ്; അവയുടെ സങ്കേതങ്ങൾ ഇന്നത്തെ ശിൽപികൾ ഇപ്പോഴും പിന്തുടരുന്നുവെന്ന് ജിഐ അപേക്ഷ പ്രസ്താവിക്കുന്നു. ശിൽപശാസ്ത്രം നയിക്കുന്ന ആറു ഘട്ടങ്ങൾ ജിഐ ജേണൽ വിവരിക്കുന്നു; 2-ഉം 3-ഉം ഘട്ടങ്ങളിൽ യന്ത്രങ്ങൾ ഉപയോഗിക്കുന്നു, കടുപ്പമുള്ള ഗ്രാനൈറ്റിൽ ഇപ്പോഴും ചുറ്റികയും ഉളിയുമാണ് ഉപയോഗിക്കുന്നത്. 29.11.2019-ന് കാഞ്ചീപുരം ജില്ലയിൽനിന്നു വേർതിരിച്ചു രൂപീകരിച്ച ചെങ്കൽപ്പട്ട് ജില്ലയിലാണ് മാമല്ലപുരം; 2015-ൽ ലോക കരകൗശല കൗൺസിൽ ഇതിനെ കല്ലിലെ കൊത്തുപണിക്കുള്ള ലോക കരകൗശല നഗരമായി പ്രഖ്യാപിച്ചു. മഹാബലിപുരം ശിലാശിൽപകലയെക്കുറിച്ചുള്ള കേന്ദ്രത്തിന്റെ പ്രക്രിയാ പ്രമാണം ഭഗവാൻ മുരുകന്റെ ഒരു ശിൽപം രേഖപ്പെടുത്തുന്നു: കല്ല് ഒരുക്കൽ, അനുപാതം അടയാളപ്പെടുത്തൽ, ഉളികൊണ്ടുള്ള കൊത്തൽ, യന്ത്രമുപയോഗിച്ചുള്ള മിനുക്കൽ, അന്തിമ സൂക്ഷ്മപ്പണി.",
    mr: "महाबलिपुरमच्या दगडी शिल्पकलेची, हाताने घडवलेल्या दगडी कोरीवकामाच्या उत्पादनांसाठी — जसे देवदेवतांच्या मूर्ती, मानवी आकृत्या आणि प्राणी — भौगोलिक मानांकन म्हणून नोंदणी झाली आहे. मामल्लपुरमची पल्लव स्मारके 7 व्या आणि 8 व्या शतकात कोरोमंडल किनाऱ्यालगत खडक कोरून घडवण्यात आली, आणि जीआय अर्जानुसार आजचे शिल्पकार त्यांची तंत्रे अजूनही वापरतात. जीआय पत्रिकेत शिल्पशास्त्राच्या मार्गदर्शनाखालील सहा टप्प्यांचे वर्णन आहे; त्यांपैकी टप्पे 2 आणि 3 मध्ये यंत्रांचा वापर होतो, आणि कठीण ग्रॅनाइटवर अजूनही हातोडा आणि छिन्नी वापरली जाते. मामल्लपुरम चेंगलपट्टू जिल्ह्यात आहे — हा जिल्हा 29.11.2019 रोजी कांचीपुरम जिल्ह्यातून वेगळा करून निर्माण करण्यात आला — आणि जागतिक हस्तकला परिषदेने 2015 मध्ये मामल्लपुरमला दगडी कोरीवकामासाठी जागतिक हस्तकला नगरी म्हणून घोषित केले. महाबलिपुरमच्या दगडी शिल्पकलेवरील केंद्राच्या प्रक्रिया-दस्तऐवजात भगवान मुरुगन यांच्या एका शिल्पाची नोंद आहे: दगडाची तयारी, प्रमाणांचे अंकन, छिन्नीकाम, यंत्राने परिष्करण आणि अंतिम बारकावे.",
    or: "ମହାବଳିପୁରମ ପଥର ମୂର୍ତ୍ତିକଳା ଦେବଦେବୀ, ମାନବ ରୂପ ଓ ପଶୁଙ୍କ ମୂର୍ତ୍ତି ଭଳି ହାତ-ତିଆରି ପଥର ଖୋଦେଇ ସାମଗ୍ରୀ ପାଇଁ ଏକ ପଞ୍ଜୀକୃତ ଭୌଗୋଳିକ ସୂଚକ। ମାମଲ୍ଲପୁରମର ପଲ୍ଲବ ସ୍ମାରକୀଗୁଡ଼ିକ 7ମ ଓ 8ମ ଶତାବ୍ଦୀରେ କରମଣ୍ଡଳ ଉପକୂଳରେ ପଥର କାଟି ଖୋଦିତ ହୋଇଥିଲା, ଏବଂ ଜିଆଇ ଆବେଦନ କହେ ଯେ ସେଗୁଡ଼ିକର କୌଶଳ ବର୍ତ୍ତମାନର ମୂର୍ତ୍ତିକାରମାନେ ଏବେ ବି ଅଭ୍ୟାସ କରନ୍ତି। ଜିଆଇ ପତ୍ରିକା ଶିଳ୍ପ ଶାସ୍ତ୍ର ଦ୍ୱାରା ନିର୍ଦ୍ଦେଶିତ ଛଅଟି ପର୍ଯ୍ୟାୟର ବର୍ଣ୍ଣନା କରେ, ଯେଉଁଥିରେ ପର୍ଯ୍ୟାୟ 2 ଓ 3ରେ ଯନ୍ତ୍ର ବ୍ୟବହୃତ ହୁଏ ଏବଂ କଠିନ ଗ୍ରାନାଇଟ ଉପରେ ଏବେ ବି ହାତୁଡ଼ି ଓ ଛେଣି ବ୍ୟବହାର ହୁଏ। ମାମଲ୍ଲପୁରମ ଚେଙ୍ଗଲପଟ୍ଟୁ ଜିଲ୍ଲାରେ ଅବସ୍ଥିତ, ଯାହା 29.11.2019ରେ କାଞ୍ଚିପୁରମ ଜିଲ୍ଲାରୁ ଅଲଗା କରି ଗଠିତ ହୋଇଥିଲା, ଏବଂ ୱାର୍ଲ୍ଡ କ୍ରାଫ୍ଟସ୍ କାଉନ୍ସିଲ 2015ରେ ଏହାକୁ ପଥର ଖୋଦେଇ ପାଇଁ ଏକ ୱାର୍ଲ୍ଡ କ୍ରାଫ୍ଟ ସିଟି ଭାବରେ ନାମିତ କରିଥିଲା। ମହାବଳିପୁରମ ପଥର ମୂର୍ତ୍ତିକଳା ପାଇଁ କେନ୍ଦ୍ରର ପ୍ରକ୍ରିୟା-ଦଲିଲ ଭଗବାନ ମୁରୁଗନଙ୍କ ଏକ ମୂର୍ତ୍ତିକୁ ଲିପିବଦ୍ଧ କରେ: ପଥର ପ୍ରସ୍ତୁତି, ଅନୁପାତ ଚିହ୍ନଟ, ଛେଣି କାମ, ଯନ୍ତ୍ରରେ ପରିମାର୍ଜନ ଓ ଅନ୍ତିମ ସୂକ୍ଷ୍ମ କାମ।",
    pa: "ਮਹਾਬਲੀਪੁਰਮ ਦੀ ਪੱਥਰ ਮੂਰਤੀਕਲਾ ਹੱਥ ਨਾਲ ਬਣੇ ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ ਦੇ ਉਤਪਾਦਾਂ, ਜਿਵੇਂ ਦੇਵੀ-ਦੇਵਤਿਆਂ ਦੀਆਂ ਮੂਰਤੀਆਂ, ਮਨੁੱਖੀ ਆਕ੍ਰਿਤੀਆਂ ਅਤੇ ਜਾਨਵਰਾਂ, ਲਈ ਇੱਕ ਰਜਿਸਟਰਡ ਭੂਗੋਲਿਕ ਸੰਕੇਤ ਹੈ। ਮਾਮੱਲਪੁਰਮ ਦੇ ਪੱਲਵ ਸਮਾਰਕ 7ਵੀਂ ਅਤੇ 8ਵੀਂ ਸਦੀ ਵਿੱਚ ਕੋਰੋਮੰਡਲ ਤਟ ਦੇ ਨਾਲ-ਨਾਲ ਚਟਾਨਾਂ ਨੂੰ ਕੱਟ ਕੇ ਬਣਾਏ ਗਏ ਸਨ, ਅਤੇ ਜੀਆਈ ਅਰਜ਼ੀ ਅਨੁਸਾਰ ਅੱਜ ਦੇ ਮੂਰਤੀਕਾਰ ਉਨ੍ਹਾਂ ਦੀਆਂ ਤਕਨੀਕਾਂ ਹੁਣ ਵੀ ਅਪਣਾਉਂਦੇ ਹਨ। ਜੀਆਈ ਜਰਨਲ ਸ਼ਿਲਪ ਸ਼ਾਸਤਰ ਦੀ ਸੇਧ ਵਾਲੇ ਛੇ ਪੜਾਵਾਂ ਦਾ ਵਰਣਨ ਕਰਦਾ ਹੈ, ਜਿਨ੍ਹਾਂ ਵਿੱਚੋਂ ਪੜਾਅ 2 ਅਤੇ 3 ਵਿੱਚ ਮਸ਼ੀਨਾਂ ਵਰਤੀਆਂ ਜਾਂਦੀਆਂ ਹਨ ਅਤੇ ਸਖ਼ਤ ਗ੍ਰੇਨਾਈਟ ’ਤੇ ਹੁਣ ਵੀ ਹਥੌੜਾ ਅਤੇ ਛੈਣੀ ਚਲਾਈ ਜਾਂਦੀ ਹੈ। ਮਾਮੱਲਪੁਰਮ ਚੇਂਗਲਪੱਟੂ ਜ਼ਿਲ੍ਹੇ ਵਿੱਚ ਹੈ, ਜਿਸ ਨੂੰ 29.11.2019 ਨੂੰ ਕਾਂਚੀਪੁਰਮ ਜ਼ਿਲ੍ਹੇ ਤੋਂ ਵੱਖ ਕਰ ਕੇ ਬਣਾਇਆ ਗਿਆ ਸੀ, ਅਤੇ ਵਿਸ਼ਵ ਦਸਤਕਾਰੀ ਪ੍ਰੀਸ਼ਦ ਨੇ 2015 ਵਿੱਚ ਇਸ ਨੂੰ ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ ਲਈ ਵਿਸ਼ਵ ਦਸਤਕਾਰੀ ਸ਼ਹਿਰ ਐਲਾਨਿਆ। ਮਹਾਬਲੀਪੁਰਮ ਦੀ ਪੱਥਰ ਮੂਰਤੀਕਲਾ ਬਾਰੇ ਕੇਂਦਰ ਦਾ ਪ੍ਰਕਿਰਿਆ-ਦਸਤਾਵੇਜ਼ ਭਗਵਾਨ ਮੁਰੂਗਨ ਦੀ ਇੱਕ ਮੂਰਤੀ ਦੇ ਇਹ ਪੜਾਅ ਦਰਜ ਕਰਦਾ ਹੈ: ਪੱਥਰ ਦੀ ਤਿਆਰੀ, ਅਨੁਪਾਤ ਦੇ ਨਿਸ਼ਾਨ ਲਾਉਣਾ, ਛੈਣੀ ਨਾਲ ਘੜਾਈ, ਮਸ਼ੀਨ ਨਾਲ ਨਿਖਾਰ ਅਤੇ ਅੰਤਿਮ ਬਾਰੀਕ ਕੰਮ।",
    sd: "مهابليپورم جي پٿر جي مجسمه سازي هٿ سان ٺهيل پٿر تراشيءَ جي شين، جهڙوڪ ديوتائن ۽ ديوين جي مورتين، انساني شڪلين ۽ جانورن، لاءِ هڪ رجسٽرڊ جاگرافيائي نشاني آهي. ماملپورم جون پلوا يادگارون 7هين ۽ 8هين صديءَ ۾ ڪورومنڊل ساحل سان گڏ چٽانن کي ڪٽي ٺاهيون ويون، ۽ جي آءِ درخواست موجب اڄوڪا مجسمه ساز اڃا تائين انهن جون ٽيڪنڪون استعمال ڪن ٿا. جي آءِ جرنل شلپ شاستر جي رهنمائيءَ ۾ ڇهن مرحلن جو ذڪر ڪري ٿو، جن مان مرحلي 2 ۽ 3 ۾ مشينون استعمال ٿين ٿيون ۽ سخت گرينائيٽ تي اڃا به هٿوڙو ۽ ڇيڻي هلايا وڃن ٿا. ماملپورم چينگلپٽو ضلعي ۾ آهي، جيڪو 29.11.2019 تي ڪانچيپورم ضلعي مان الڳ ڪري ٺاهيو ويو، ۽ عالمي دستڪاري ڪائونسل 2015 ۾ ان کي پٿر تراشيءَ لاءِ عالمي دستڪاري شهر قرار ڏنو. مهابليپورم جي پٿر جي مجسمه سازيءَ بابت مرڪز جو عمل جو دستاويز ڀڳوان مروگن جي هڪ مجسمي جا هي مرحلا درج ڪري ٿو: پٿر جي تياري، تناسب جا نشان، ڇيڻيءَ سان گھڙائي، مشين سان سڌارو ۽ آخري باريڪ ڪم.",
    ta: "மாமல்லபுரம் கற்சிற்பம், கடவுளர்கள் மற்றும் தேவியரின் சிலைகள், மனித உருவங்கள், விலங்குகள் போன்ற, கையால் செய்யப்படும் கல் செதுக்குதல் பொருட்களுக்கான பதிவு செய்யப்பட்ட ஒரு புவிசார் குறியீடு. மாமல்லபுரத்தின் பல்லவர் நினைவுச்சின்னங்கள், 7-ஆம், 8-ஆம் நூற்றாண்டுகளில் சோழ மண்டலக் கடற்கரையோரம் பாறைகளிலிருந்து செதுக்கப்பட்டவை; அவற்றின் நுட்பங்கள் இன்றைய சிற்பிகளால் இன்னும் கடைப்பிடிக்கப்படுகின்றன என்று ஜிஐ விண்ணப்பம் கூறுகிறது. சிற்ப சாஸ்திரத்தால் வழிநடத்தப்படும் ஆறு நிலைகளை ஜிஐ இதழ் விவரிக்கிறது; இவற்றில் 2, 3 ஆகிய நிலைகளில் இயந்திரங்கள் பயன்படுத்தப்படுகின்றன; கடினமான கருங்கல்லில் சுத்தியலும் உளியும் இன்னும் பயன்படுத்தப்படுகின்றன. 29.11.2019 அன்று காஞ்சிபுரம் மாவட்டத்திலிருந்து பிரித்து உருவாக்கப்பட்ட செங்கல்பட்டு மாவட்டத்தில் மாமல்லபுரம் அமைந்துள்ளது; உலகக் கைவினைக் கழகம் 2015-இல் இதனைக் கல் செதுக்குதலுக்கான உலகக் கைவினை நகரமாக அறிவித்தது. மாமல்லபுரம் கற்சிற்பம் குறித்த மையத்தின் செயல்முறை ஆவணம், முருகப் பெருமானின் ஒரு சிற்பத்தைப் பதிவு செய்கிறது: கல்லைத் தயார் செய்தல், விகிதங்களைக் குறித்தல், உளியால் செதுக்குதல், இயந்திரத்தால் செம்மைப்படுத்துதல், இறுதி நுணுக்க வேலை.",
    te: "మహాబలిపురం రాతి శిల్పకళ అనేది దేవతల విగ్రహాలు, మానవ రూపాలు, జంతువులు వంటి చేతితో చేసిన రాతి చెక్కడపు ఉత్పత్తులకు నమోదైన భౌగోళిక గుర్తింపు. మామల్లపురంలోని పల్లవ స్మారకాలను 7వ, 8వ శతాబ్దాలలో కోరమాండల్ తీరం వెంబడి రాతిని తొలిచి చెక్కారు; ఆ పద్ధతులను నేటి శిల్పులు ఇప్పటికీ ఆచరిస్తున్నారని జీఐ దరఖాస్తు పేర్కొంటుంది. శిల్ప శాస్త్రం నిర్దేశించిన ఆరు దశలను జీఐ పత్రిక వర్ణిస్తుంది; 2, 3 దశలలో యంత్రాలను వాడతారు, గట్టి గ్రానైట్‌పై ఇప్పటికీ సుత్తి, ఉలి వాడతారు. మామల్లపురం 29.11.2019న కాంచీపురం జిల్లా నుండి విడదీసి ఏర్పాటు చేసిన చెంగల్పట్టు జిల్లాలో ఉంది; ప్రపంచ హస్తకళల మండలి 2015లో దీనిని రాతి చెక్కడపు పనికి ప్రపంచ హస్తకళా నగరంగా ప్రకటించింది. మహాబలిపురం రాతి శిల్పకళపై కేంద్రం రూపొందించిన ప్రక్రియ పత్రం మురుగన్ స్వామి శిల్పం ఒకదాని దశలను నమోదు చేస్తుంది: రాతిని సిద్ధం చేయడం, నిష్పత్తులను గుర్తించడం, ఉలితో చెక్కడం, యంత్రంతో మెరుగుపరచడం, తుది సూక్ష్మ వివరాలు.",
    ur: "مہابلی پورم کی پتھر کی مجسمہ سازی ہاتھ سے بنی سنگ تراشی کی مصنوعات، جیسے دیوی دیوتاؤں کی مورتیوں، انسانی شکلوں اور جانوروں، کے لیے ایک رجسٹر شدہ جغرافیائی نشان ہے۔ مامل پورم کی پلو یادگاریں 7ویں اور 8ویں صدی میں کورومنڈل ساحل کے ساتھ ساتھ چٹانوں کو تراش کر بنائی گئی تھیں، اور جی آئی کی درخواست کے مطابق آج کے مجسمہ ساز اب بھی ان کی تکنیکیں برتتے ہیں۔ جی آئی جریدہ شلپ شاستر کی رہنمائی میں چھ مراحل بیان کرتا ہے، جن میں مرحلہ 2 اور 3 میں مشینیں استعمال ہوتی ہیں اور سخت گرینائٹ پر اب بھی ہتھوڑا اور چھینی چلائی جاتی ہے۔ مامل پورم ضلع چنگل پٹو میں ہے، جسے 29.11.2019 کو ضلع کانچی پورم سے الگ کر کے بنایا گیا تھا، اور عالمی دستکاری کونسل نے 2015 میں اسے سنگ تراشی کے لیے عالمی دستکاری شہر قرار دیا۔ مہابلی پورم کی پتھر کی مجسمہ سازی پر مرکز کی طریقۂ کار کی دستاویز بھگوان مروگن کے ایک مجسمے کے یہ مراحل درج کرتی ہے: پتھر کی تیاری، تناسب کے نشان لگانا، چھینی سے تراشنا، مشین سے نکھارنا اور آخری باریک کام۔"
  },
  "Mysuru Stone Carving": {
    gu: "મૈસૂરુની પથ્થર પર કોતરણી",
    kn: "ಮೈಸೂರಿನ ಕಲ್ಲಿನ ಕೆತ್ತನೆ",
    ks: "میسوٗر پتھر تراشی",
    ml: "മൈസൂരു കല്ലിലെ കൊത്തുപണി",
    mr: "म्हैसूरचे दगडावरील कोरीवकाम",
    or: "ମହୀଶୂର ପଥର ଖୋଦେଇ",
    pa: "ਮੈਸੂਰੂ ਦੀ ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ",
    sd: "ميسورو جي پٿر تراشي",
    ta: "மைசூரு கல் செதுக்குதல்",
    te: "మైసూరు రాతి చెక్కడపు పని",
    ur: "میسور کی سنگ تراشی"
  },
  "Mysuru is famous in the world for its sandalwood and rosewood artifacts, stone sculptures, incense sticks, ivory inlay work and silk sarees. Arun Yogiraj, of a family of sculptors, and his team belong to Kashyapa Shilpa Kala Nikethana, an art and sculpting centre on Chamaraja Road in Mysuru. His 51-inch Ram Lalla idol in black stone was selected for the sanctum sanctorum of the Ayodhya temple, and Mysuru sculptor Paramesh Acharya and his sons crafted a Ganesha idol from Krishna Shile, black stone. Arun Yogiraj's website describes the Mysore sculpting style he mastered as an improvisation of the methods used in Hoysala architecture. The Centre's December 2026 report gives soapstone and granite as the stone of Mysuru stone carving, and its process document records design marking, rough carving, form refinement and sculptural detailing.": {
    gu: "મૈસૂરુ તેની ચંદન અને રોઝવુડની કલાકૃતિઓ, પથ્થરનાં શિલ્પો, અગરબત્તીઓ, હાથીદાંતના જડતરકામ અને રેશમી સાડીઓ માટે વિશ્વમાં પ્રખ્યાત છે. શિલ્પીઓના પરિવારમાંથી આવતા અરુણ યોગીરાજ અને તેમની ટીમ મૈસૂરુના ચામરાજ રોડ પર આવેલા કલા અને શિલ્પકલાના કેન્દ્ર કશ્યપ શિલ્પ કલા નિકેતન સાથે જોડાયેલાં છે. કાળા પથ્થરમાંથી બનેલી તેમની 51 ઇંચની રામલલ્લાની મૂર્તિ અયોધ્યાના મંદિરના ગર્ભગૃહ માટે પસંદ થઈ, અને મૈસૂરુના શિલ્પી પરમેશ આચાર્ય અને તેમના પુત્રોએ કૃષ્ણ શિલેમાંથી, એટલે કે કાળા પથ્થરમાંથી, ગણેશની એક મૂર્તિ ઘડી. અરુણ યોગીરાજની વેબસાઇટ તેમણે સિદ્ધ કરેલી મૈસૂર શિલ્પ શૈલીને હોયસલ સ્થાપત્યમાં વપરાયેલી પદ્ધતિઓના એક સર્જનાત્મક રૂપાંતર તરીકે વર્ણવે છે. કેન્દ્રનો ડિસેમ્બર 2026નો અહેવાલ મૈસૂરુની પથ્થર પર કોતરણીનો પથ્થર સાબુ પથ્થર અને ગ્રેનાઇટ જણાવે છે, અને તેનો પ્રક્રિયા-દસ્તાવેજ ડિઝાઇનનું અંકન, સ્થૂળ કોતરણી, આકારની સુધારણા અને શિલ્પની બારીક વિગતો નોંધે છે.",
    kn: "ಮೈಸೂರು ತನ್ನ ಶ್ರೀಗಂಧ ಮತ್ತು ಬೀಟೆ ಮರದ ಕಲಾಕೃತಿಗಳು, ಕಲ್ಲಿನ ಶಿಲ್ಪಗಳು, ಊದುಬತ್ತಿಗಳು, ದಂತದ ಜಡಿತ ಕೆಲಸ ಮತ್ತು ರೇಷ್ಮೆ ಸೀರೆಗಳಿಗಾಗಿ ವಿಶ್ವಪ್ರಸಿದ್ಧವಾಗಿದೆ. ಶಿಲ್ಪಿಗಳ ಕುಟುಂಬದಿಂದ ಬಂದ ಅರುಣ್ ಯೋಗಿರಾಜ್ ಮತ್ತು ಅವರ ತಂಡ, ಮೈಸೂರಿನ ಚಾಮರಾಜ ರಸ್ತೆಯಲ್ಲಿರುವ ಕಲೆ ಮತ್ತು ಶಿಲ್ಪಕಲಾ ಕೇಂದ್ರವಾದ ಕಶ್ಯಪ ಶಿಲ್ಪಕಲಾ ನಿಕೇತನಕ್ಕೆ ಸೇರಿದ್ದಾರೆ. ಕಪ್ಪು ಕಲ್ಲಿನಲ್ಲಿ ಕೆತ್ತಿದ ಅವರ 51 ಇಂಚಿನ ರಾಮ ಲಲ್ಲಾ ವಿಗ್ರಹವನ್ನು ಅಯೋಧ್ಯೆಯ ಮಂದಿರದ ಗರ್ಭಗೃಹಕ್ಕೆ ಆಯ್ಕೆ ಮಾಡಲಾಯಿತು, ಮತ್ತು ಮೈಸೂರಿನ ಶಿಲ್ಪಿ ಪರಮೇಶ್ ಆಚಾರ್ಯ ಮತ್ತು ಅವರ ಪುತ್ರರು ಕಪ್ಪು ಕಲ್ಲಾದ ಕೃಷ್ಣ ಶಿಲೆಯಿಂದ ಒಂದು ಗಣೇಶ ವಿಗ್ರಹವನ್ನು ರೂಪಿಸಿದರು. ಅರುಣ್ ಯೋಗಿರಾಜ್ ಅವರ ಜಾಲತಾಣವು, ಅವರು ಸಿದ್ಧಿಸಿಕೊಂಡ ಮೈಸೂರು ಶಿಲ್ಪಕಲಾ ಶೈಲಿಯನ್ನು ಹೊಯ್ಸಳ ವಾಸ್ತುಶಿಲ್ಪದಲ್ಲಿ ಬಳಸಿದ ವಿಧಾನಗಳ ಒಂದು ಸೃಜನಶೀಲ ಮಾರ್ಪಾಡು ಎಂದು ವರ್ಣಿಸುತ್ತದೆ. ಕೇಂದ್ರದ ಡಿಸೆಂಬರ್ 2026ರ ವರದಿಯು ಮೈಸೂರಿನ ಕಲ್ಲಿನ ಕೆತ್ತನೆಯ ಕಲ್ಲು ಬಳಪದ ಕಲ್ಲು ಮತ್ತು ಗ್ರಾನೈಟ್ ಎಂದು ಹೇಳುತ್ತದೆ, ಮತ್ತು ಅದರ ಪ್ರಕ್ರಿಯೆ ದಸ್ತಾವೇಜು ವಿನ್ಯಾಸದ ಗುರುತು, ಒರಟು ಕೆತ್ತನೆ, ರೂಪದ ಪರಿಷ್ಕರಣೆ ಮತ್ತು ಶಿಲ್ಪದ ಸೂಕ್ಷ್ಮ ವಿವರ ಕೆಲಸವನ್ನು ದಾಖಲಿಸುತ್ತದೆ.",
    ks: "میسوٗر چھُ پنٕنین صندل تہٕ روز وُڈ فن پارن، پتھر مجسمن، اگربتین، ہاتھی دند جڑٲئی کامہِ تہٕ ریشمی ساڑین خٲطرٕ دُنیاہس منٛز مشہور۔ ارون یوگی راج، یُس مجسمہٕ سازن ہٕنٛدِس أکِس خاندانس سٟتؠ تعلق تھاوان چھُ، تہٕ تِہٕنٛز ٹیم چھِ میسوٗرس منٛز چامراج روڈس پؠٹھ قٲیِم فن تہٕ مجسمہٕ سازی ہٕنٛدِس مرکزس، کشیپ شِلپ کلا نِکیتنس، سٟتؠ وابستہٕ۔ کرٛیٚہنہِ پتھرٕ منٛزٕ بناونہٕ آمٕژ تِہٕنٛز 51 اِنچ رام للا مورت آیہِ ایودھیا مندرٕکِس گربھ گرہس خٲطرٕ ژارنہٕ، تہٕ کرِٛشن شِلے، یعنی کرٛیٚہنہِ پتھرٕ، منٛزٕ گنیشٕچ اکھ مورت بناون وٲلؠ ٲسؠ میسوٗرٕکؠ مجسمہٕ ساز پرمیش آچاریہ تہٕ تِہٕنٛدؠ نیچِوؠ۔ ارون یوگی راج سٕنٛز ویب سایٹ چھےٚ تَتھ میسوٗر مجسمہٕ سازی اندازس، یَتھ منٛز تِمن مہارت حٲصِل چھےٚ، ہویسلا فن تعمیرس منٛز استعمال گژھن وٲلین طریقہٕ کارن ہُنٛد اکھ تخلیقی روپ ونان۔ مرکزٕچ دَسَمبَر 2026 رپورٹ چھےٚ میسوٗر پتھر تراشی ہُنٛد پتھر سنگِ صابن تہٕ گرینائٹ ونان، تہٕ مرکزٕچ عملٕچ دستاویز چھےٚ ڈیزائنُک نشان لاگُن، ابتدٲیی تراش، شکلہِ ہُنٛد نِکھار تہٕ مجسمٕچ باریک کٲم درٕج کران۔",
    ml: "ചന്ദനത്തിലും വീട്ടിയിലുമുള്ള കലാവസ്തുക്കൾ, ശിലാശിൽപങ്ങൾ, ചന്ദനത്തിരികൾ, ആനക്കൊമ്പ് പതിപ്പുപണി, പട്ടുസാരികൾ എന്നിവയ്ക്ക് മൈസൂരു ലോകമെമ്പാടും പ്രസിദ്ധമാണ്. ശിൽപികളുടെ ഒരു കുടുംബത്തിൽനിന്നുള്ള അരുൺ യോഗിരാജും അദ്ദേഹത്തിന്റെ ടീമും മൈസൂരുവിലെ ചാമരാജ റോഡിലുള്ള കലാ-ശിൽപനിർമാണ കേന്ദ്രമായ കശ്യപ ശിൽപ കലാ നികേതനയിൽ ഉൾപ്പെടുന്നു. കറുത്ത കല്ലിൽ അദ്ദേഹം നിർമിച്ച 51 ഇഞ്ച് രാംലല്ല വിഗ്രഹം അയോധ്യയിലെ ക്ഷേത്രത്തിന്റെ ശ്രീകോവിലിലേക്കു തിരഞ്ഞെടുക്കപ്പെട്ടു; മൈസൂരുവിലെ ശിൽപി പരമേശ് ആചാര്യയും അദ്ദേഹത്തിന്റെ മക്കളും കറുത്ത കല്ലായ കൃഷ്ണ ശിലെയിൽനിന്ന് ഒരു ഗണപതി വിഗ്രഹം നിർമിച്ചു. അരുൺ യോഗിരാജ് സ്വായത്തമാക്കിയ മൈസൂർ ശിൽപനിർമാണ ശൈലിയെ ഹൊയ്സാല വാസ്തുവിദ്യയിൽ ഉപയോഗിച്ച രീതികളുടെ ഒരു സർഗാത്മക വികാസമായാണ് അദ്ദേഹത്തിന്റെ വെബ്സൈറ്റ് വിവരിക്കുന്നത്. മൈസൂരു കല്ലിലെ കൊത്തുപണിയുടെ കല്ല് സോപ്പുകല്ലും ഗ്രാനൈറ്റുമാണെന്ന് കേന്ദ്രത്തിന്റെ 2026 ഡിസംബറിലെ റിപ്പോർട്ട് പറയുന്നു; ഡിസൈൻ അടയാളപ്പെടുത്തൽ, പരുക്കൻ കൊത്തൽ, രൂപം മിനുക്കൽ, ശിൽപത്തിന്റെ സൂക്ഷ്മപ്പണി എന്നിവ അതിന്റെ പ്രക്രിയാ പ്രമാണം രേഖപ്പെടുത്തുന്നു.",
    mr: "म्हैसूर चंदन आणि रोजवूडच्या कलाकृती, दगडी शिल्पे, उदबत्त्या, हस्तिदंती जडावकाम आणि रेशमी साड्यांसाठी जगात प्रसिद्ध आहे. शिल्पकारांच्या कुटुंबातील अरुण योगीराज आणि त्यांचा चमू म्हैसूरमधील चामराज रोडवरील कला आणि शिल्पकला केंद्र असलेल्या कश्यप शिल्प कला निकेतनशी संबंधित आहेत. काळ्या दगडातील त्यांची 51 इंची रामललाची मूर्ती अयोध्येतील मंदिराच्या गर्भगृहासाठी निवडली गेली, आणि म्हैसूरचे शिल्पकार परमेश आचार्य आणि त्यांच्या मुलांनी कृष्ण शिले म्हणजेच काळ्या दगडातून गणेशाची एक मूर्ती घडवली. अरुण योगीराज यांच्या संकेतस्थळावर, त्यांनी आत्मसात केलेल्या म्हैसूर शिल्पशैलीचे वर्णन होयसळ स्थापत्यात वापरल्या गेलेल्या पद्धतींचे सर्जनशील रूपांतर असे केले आहे. केंद्राच्या डिसेंबर 2026 च्या अहवालात म्हैसूरच्या दगडावरील कोरीवकामाचा दगड सोपस्टोन आणि ग्रॅनाइट असल्याचे म्हटले आहे, आणि त्याच्या प्रक्रिया-दस्तऐवजात डिझाइनचे अंकन, ढोबळ कोरीवकाम, आकाराचे परिष्करण आणि शिल्पातील बारकावे यांची नोंद आहे.",
    or: "ମହୀଶୂର ଏହାର ଚନ୍ଦନ କାଠ ଓ ରୋଜଉଡ୍ କଳାକୃତି, ପଥର ମୂର୍ତ୍ତି, ଧୂପକାଠି, ହାତୀଦାନ୍ତ ଜଡ଼ାଉ କାମ ଓ ରେଶମ ଶାଢ଼ୀ ପାଇଁ ବିଶ୍ୱରେ ପ୍ରସିଦ୍ଧ। ମୂର୍ତ୍ତିକାର ପରିବାରର ଅରୁଣ ଯୋଗୀରାଜ ଓ ତାଙ୍କ ଦଳ ମହୀଶୂରର ଚାମରାଜ ରୋଡରେ ଥିବା କଳା ଓ ମୂର୍ତ୍ତି ନିର୍ମାଣ କେନ୍ଦ୍ର କଶ୍ୟପ ଶିଳ୍ପ କଳା ନିକେତନର ସଦସ୍ୟ। କଳା ପଥରରେ ତିଆରି ତାଙ୍କର 51 ଇଞ୍ଚର ରାମ ଲଲ୍ଲା ମୂର୍ତ୍ତି ଅଯୋଧ୍ୟା ମନ୍ଦିରର ଗର୍ଭଗୃହ ପାଇଁ ବଛାଯାଇଥିଲା, ଏବଂ ମହୀଶୂରର ମୂର୍ତ୍ତିକାର ପରମେଶ ଆଚାର୍ଯ୍ୟ ଓ ତାଙ୍କ ପୁଅମାନେ କୃଷ୍ଣ ଶିଳେ, ଅର୍ଥାତ୍ କଳା ପଥରରୁ ଏକ ଗଣେଶ ମୂର୍ତ୍ତି ଗଢ଼ିଥିଲେ। ଅରୁଣ ଯୋଗୀରାଜଙ୍କ ୱେବସାଇଟ ସେ ଆୟତ୍ତ କରିଥିବା ମହୀଶୂର ମୂର୍ତ୍ତି ଶୈଳୀକୁ ହୋୟସଳ ସ୍ଥାପତ୍ୟରେ ବ୍ୟବହୃତ ପଦ୍ଧତିର ଏକ ପରିବର୍ଦ୍ଧିତ ରୂପ ବୋଲି ବର୍ଣ୍ଣନା କରେ। କେନ୍ଦ୍ରର ଡିସେମ୍ବର 2026 ପ୍ରତିବେଦନ ମହୀଶୂର ପଥର ଖୋଦେଇର ପଥର ଭାବରେ ଖଡ଼ିପଥର ଓ ଗ୍ରାନାଇଟର ନାମ ଦିଏ, ଏବଂ ଏହାର ପ୍ରକ୍ରିୟା-ଦଲିଲ ଡିଜାଇନ୍ ଚିହ୍ନଟ, ପ୍ରାଥମିକ ଖୋଦେଇ, ଆକାର ପରିମାର୍ଜନ ଓ ମୂର୍ତ୍ତିର ସୂକ୍ଷ୍ମ କାମ ଲିପିବଦ୍ଧ କରେ।",
    pa: "ਮੈਸੂਰੂ ਆਪਣੀਆਂ ਚੰਦਨ ਅਤੇ ਰੋਜ਼ਵੁੱਡ ਦੀਆਂ ਕਲਾਕ੍ਰਿਤੀਆਂ, ਪੱਥਰ ਦੀਆਂ ਮੂਰਤੀਆਂ, ਅਗਰਬੱਤੀਆਂ, ਹਾਥੀ-ਦੰਦ ਦੀ ਜੜਾਈ ਦੇ ਕੰਮ ਅਤੇ ਰੇਸ਼ਮੀ ਸਾੜ੍ਹੀਆਂ ਲਈ ਦੁਨੀਆ ਭਰ ਵਿੱਚ ਮਸ਼ਹੂਰ ਹੈ। ਮੂਰਤੀਕਾਰਾਂ ਦੇ ਪਰਿਵਾਰ ਵਿੱਚੋਂ ਆਉਣ ਵਾਲੇ ਅਰੁਣ ਯੋਗੀਰਾਜ ਅਤੇ ਉਨ੍ਹਾਂ ਦੀ ਟੀਮ ਮੈਸੂਰੂ ਦੀ ਚਾਮਰਾਜਾ ਰੋਡ ’ਤੇ ਸਥਿਤ ਕਲਾ ਅਤੇ ਮੂਰਤੀਕਲਾ ਕੇਂਦਰ ਕਸ਼ਯਪ ਸ਼ਿਲਪ ਕਲਾ ਨਿਕੇਤਨਾ ਨਾਲ ਜੁੜੇ ਹੋਏ ਹਨ। ਕਾਲੇ ਪੱਥਰ ਤੋਂ ਬਣੀ ਉਨ੍ਹਾਂ ਦੀ 51 ਇੰਚ ਦੀ ਰਾਮ ਲੱਲਾ ਦੀ ਮੂਰਤੀ ਅਯੋਧਿਆ ਦੇ ਮੰਦਰ ਦੇ ਗਰਭ-ਗ੍ਰਹਿ ਲਈ ਚੁਣੀ ਗਈ, ਅਤੇ ਮੈਸੂਰੂ ਦੇ ਮੂਰਤੀਕਾਰ ਪਰਮੇਸ਼ ਆਚਾਰੀਆ ਅਤੇ ਉਨ੍ਹਾਂ ਦੇ ਪੁੱਤਰਾਂ ਨੇ ਕ੍ਰਿਸ਼ਨ ਸ਼ਿਲੇ, ਭਾਵ ਕਾਲੇ ਪੱਥਰ, ਤੋਂ ਗਣੇਸ਼ ਦੀ ਇੱਕ ਮੂਰਤੀ ਘੜੀ। ਅਰੁਣ ਯੋਗੀਰਾਜ ਦੀ ਵੈੱਬਸਾਈਟ ਉਸ ਮੈਸੂਰ ਮੂਰਤੀਕਲਾ ਸ਼ੈਲੀ ਨੂੰ, ਜਿਸ ਵਿੱਚ ਉਨ੍ਹਾਂ ਨੇ ਮੁਹਾਰਤ ਹਾਸਲ ਕੀਤੀ, ਹੋਯਸਲ ਵਾਸਤੂਕਲਾ ਵਿੱਚ ਵਰਤੀਆਂ ਵਿਧੀਆਂ ਦਾ ਇੱਕ ਸਿਰਜਣਾਤਮਕ ਰੂਪਾਂਤਰ ਦੱਸਦੀ ਹੈ। ਕੇਂਦਰ ਦੀ ਦਸੰਬਰ 2026 ਦੀ ਰਿਪੋਰਟ ਮੈਸੂਰੂ ਦੀ ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ ਦਾ ਪੱਥਰ ਸੇਲਖੜੀ ਅਤੇ ਗ੍ਰੇਨਾਈਟ ਦੱਸਦੀ ਹੈ, ਅਤੇ ਉਸ ਦਾ ਪ੍ਰਕਿਰਿਆ-ਦਸਤਾਵੇਜ਼ ਡਿਜ਼ਾਈਨ ਦੇ ਨਿਸ਼ਾਨ ਲਾਉਣਾ, ਮੋਟੀ ਘੜਾਈ, ਆਕਾਰ ਦਾ ਨਿਖਾਰ ਅਤੇ ਮੂਰਤੀ ਦਾ ਬਾਰੀਕ ਕੰਮ ਦਰਜ ਕਰਦਾ ਹੈ।",
    sd: "ميسورو پنهنجين صندل ۽ روز ووڊ جي فني شين، پٿر جي مجسمن، اگربتين، هاٿي ڏند جي جڙاوت جي ڪم ۽ ريشمي ساڙهين لاءِ دنيا ۾ مشهور آهي. مجسمه سازن جي هڪ خاندان مان ارون يوگيراج ۽ سندس ٽيم ميسورو جي چامراج روڊ تي واقع فن ۽ مجسمه سازيءَ جي مرڪز ڪشيپ شلپ ڪلا نڪيتن سان واسطو رکن ٿا. ڪاري پٿر مان ٺهيل سندس 51 انچ جي رام للا جي مورتي ايوڌيا جي مندر جي گرڀ گرهه لاءِ چونڊي وئي، ۽ ميسورو جي مجسمه ساز پرميش آچاريه ۽ سندس پٽن ڪرشن شلي، يعني ڪاري پٿر، مان گڻيش جي هڪ مورتي گھڙي. ارون يوگيراج جي ويب سائيٽ ميسور جي مجسمه سازيءَ جي ان انداز کي، جنهن ۾ هن مهارت حاصل ڪئي، هويسل فن تعمير ۾ استعمال ٿيل طريقن جي هڪ تخليقي واڌ ٻڌائي ٿي. مرڪز جي ڊسمبر 2026 جي رپورٽ ميسورو جي پٿر تراشيءَ جو پٿر صابڻ پٿر ۽ گرينائيٽ ٻڌائي ٿي، ۽ ان جو عمل جو دستاويز ڊيزائن جا نشان، شروعاتي گھڙائي، شڪل جو سڌارو ۽ مجسمي جو باريڪ ڪم درج ڪري ٿو.",
    ta: "சந்தனம் மற்றும் ஈட்டி மரக் கலைப்பொருட்கள், கற்சிற்பங்கள், ஊதுபத்திகள், தந்தப் பதிப்பு வேலை, பட்டுப் புடவைகள் ஆகியவற்றுக்காக மைசூரு உலகப் புகழ் பெற்றது. சிற்பிகளின் குடும்பத்தைச் சேர்ந்த அருண் யோகிராஜும் அவரது குழுவினரும், மைசூருவின் சாமராஜா சாலையில் உள்ள கலை மற்றும் சிற்ப மையமான காஷ்யப சில்ப கலா நிகேதனாவைச் சேர்ந்தவர்கள். கருப்புக் கல்லில் செய்யப்பட்ட அவரது 51 அங்குல ராம் லல்லா சிலை அயோத்தி கோயிலின் கருவறைக்குத் தேர்ந்தெடுக்கப்பட்டது; மைசூரு சிற்பி பரமேஷ் ஆச்சார்யாவும் அவரது மகன்களும் கருப்புக் கல்லான கிருஷ்ண சிலேயிலிருந்து ஒரு பிள்ளையார் சிலையை வடித்தனர். அருண் யோகிராஜ் தேர்ச்சி பெற்ற மைசூர் சிற்பப் பாணியை, போசளர் கட்டிடக்கலையில் பயன்படுத்தப்பட்ட முறைகளின் ஒரு புத்தாக்கத் தழுவல் என்று அவரது இணையதளம் விவரிக்கிறது. மையத்தின் டிசம்பர் 2026 அறிக்கை, மைசூரு கல் செதுக்குதலின் கல் சோப்புக்கல்லும் கருங்கல்லும் என்று குறிப்பிடுகிறது; அதன் செயல்முறை ஆவணம், வடிவமைப்பைக் குறித்தல், முதற்கட்டச் செதுக்குதல், உருவத்தைச் செம்மைப்படுத்துதல், சிற்ப நுணுக்க வேலை ஆகியவற்றைப் பதிவு செய்கிறது.",
    te: "మైసూరు గంధపు చెక్క, రోజ్‌వుడ్ కళాకృతులు, రాతి శిల్పాలు, అగరుబత్తీలు, దంతపు పొదుగు పని, పట్టు చీరలకు ప్రపంచవ్యాప్తంగా ప్రసిద్ధి. శిల్పుల కుటుంబానికి చెందిన అరుణ్ యోగిరాజ్, ఆయన బృందం మైసూరులోని చామరాజ రోడ్‌లో ఉన్న కళ మరియు శిల్పకళా కేంద్రమైన కశ్యప శిల్ప కళా నికేతనకు చెందినవారు. నల్లరాతితో ఆయన చెక్కిన 51 అంగుళాల రామ్ లల్లా విగ్రహం అయోధ్య ఆలయ గర్భగుడి కోసం ఎంపికైంది; మైసూరు శిల్పి పరమేశ్ ఆచార్య, ఆయన కుమారులు కృష్ణ శిలె, అంటే నల్లరాయి, నుండి ఒక వినాయక విగ్రహాన్ని చెక్కారు. అరుణ్ యోగిరాజ్ నైపుణ్యం సాధించిన మైసూరు శిల్ప శైలిని హొయసల వాస్తుశిల్పంలో వాడిన పద్ధతులకు ఒక సృజనాత్మక రూపాంతరంగా ఆయన వెబ్‌సైట్ వర్ణిస్తుంది. మైసూరు రాతి చెక్కడపు పనికి వాడే రాయి సబ్బురాయి, గ్రానైట్ అని కేంద్రం డిసెంబర్ 2026 నివేదిక పేర్కొంటుంది; దాని ప్రక్రియ పత్రం డిజైన్ గుర్తించడం, స్థూలంగా చెక్కడం, రూపాన్ని మెరుగుపరచడం, శిల్పపు సూక్ష్మ వివరాలను నమోదు చేస్తుంది.",
    ur: "میسور صندل اور روز وڈ کے فن پاروں، پتھر کے مجسموں، اگربتیوں، ہاتھی دانت کی جڑائی کے کام اور ریشمی ساڑیوں کے لیے دنیا بھر میں مشہور ہے۔ مجسمہ سازوں کے ایک خاندان سے تعلق رکھنے والے ارون یوگی راج اور ان کی ٹیم میسور میں چامراج روڈ پر واقع فن اور مجسمہ سازی کے مرکز کشیپ شلپ کلا نکیتن سے وابستہ ہیں۔ سیاہ پتھر سے بنی ان کی 51 انچ کی رام للا کی مورتی ایودھیا کے مندر کے مقدس ترین حجرے کے لیے منتخب کی گئی، اور میسور کے مجسمہ ساز پرمیش آچاریہ اور ان کے بیٹوں نے کرشن شلے، یعنی سیاہ پتھر، سے گنیش کی ایک مورتی بنائی۔ ارون یوگی راج کی ویب سائٹ میسور کے مجسمہ سازی کے اس اسلوب کو، جس میں انہیں مہارت حاصل ہے، ہویسالا طرزِ تعمیر میں استعمال ہونے والے طریقوں کی ایک اختراعی صورت بتاتی ہے۔ مرکز کی دسمبر 2026 کی رپورٹ میسور کی سنگ تراشی کا پتھر سنگِ صابن اور گرینائٹ بتاتی ہے، اور اس کی طریقۂ کار کی دستاویز ڈیزائن کے نشان لگانے، ابتدائی موٹی تراش، شکل کو نکھارنے اور مجسمے کے باریک کام کو درج کرتی ہے۔"
  },
  "Meghalaya Stone Carving": {
    gu: "મેઘાલયની પથ્થર પર કોતરણી",
    kn: "ಮೇಘಾಲಯದ ಕಲ್ಲಿನ ಕೆತ್ತನೆ",
    ks: "میگھالیہ پتھر تراشی",
    ml: "മേഘാലയ കല്ലിലെ കൊത്തുപണി",
    mr: "मेघालयाचे दगडावरील कोरीवकाम",
    or: "ମେଘାଳୟ ପଥର ଖୋଦେଇ",
    pa: "ਮੇਘਾਲਯ ਦੀ ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ",
    sd: "ميگھاليه جي پٿر تراشي",
    ta: "மேகாலயா கல் செதுக்குதல்",
    te: "మేఘాలయ రాతి చెక్కడపు పని",
    ur: "میگھالیہ کی سنگ تراشی"
  },
  "Stone carving is one of the craft domains of Meghalaya's Updated Master Craftsmen Scheme, covering cultural artifacts and utility products crafted from stone. The Khasi and Jaintia hills hold North East India's greatest concentration of megalithic remains, and among the Khasi-Pnar the practice of stone monuments is a living tradition. Carvings on stones and sculptures on rocks are found along the stone path from Jaintiapur to Nartiang, and pools carved out of a single rock in the Syndai area carry sculpted elephant heads. A design report on a 2015 workshop names stone craft among the important crafts of rural communities around Nongstoin in West Khasi Hills, and Meghalaya Tourism describes Handum Marak's wood and stone carvings at Aminda Rangsa art village in West Garo Hills.": {
    gu: "પથ્થર પર કોતરણી મેઘાલયની અદ્યતન માસ્ટર કારીગર યોજનાનાં હસ્તકલા-ક્ષેત્રોમાંનું એક છે, જેમાં પથ્થરમાંથી ઘડેલી સાંસ્કૃતિક કલાકૃતિઓ અને ઉપયોગી ઉત્પાદનો આવરી લેવાય છે. ખાસી અને જયંતિયા પહાડીઓમાં ઉત્તર-પૂર્વ ભારતના મહાપાષાણ અવશેષોનું સૌથી વધુ સંકેન્દ્રણ છે, અને ખાસી-પ્નાર લોકોમાં પથ્થરનાં સ્મારકો રચવાની પ્રથા એક જીવંત પરંપરા છે. જયંતિયાપુરથી નાર્તિઆંગ સુધીના પથ્થરના માર્ગ પર પથ્થરો પર કોતરણી અને ખડકો પર શિલ્પો જોવા મળે છે, અને સિંદાઈ વિસ્તારમાં એક જ ખડકમાંથી કોતરેલા કુંડો પર હાથીનાં કોતરેલાં માથાં છે. 2015ની એક કાર્યશાળા પરનો ડિઝાઇન અહેવાલ પશ્ચિમ ખાસી હિલ્સમાં નોંગસ્ટોઇનની આસપાસના ગ્રામીણ સમુદાયોની મહત્ત્વની હસ્તકલાઓમાં પથ્થર હસ્તકલાને ગણાવે છે, અને મેઘાલય પર્યટન પશ્ચિમ ગારો હિલ્સના અમિંદા રાંગસા કલા ગામમાં હંદુમ મારકની લાકડા અને પથ્થરની કોતરણીઓનું વર્ણન કરે છે.",
    kn: "ಕಲ್ಲಿನ ಕೆತ್ತನೆಯು ಮೇಘಾಲಯದ ಪರಿಷ್ಕೃತ ಮಾಸ್ಟರ್ ಕುಶಲಕರ್ಮಿಗಳ ಯೋಜನೆಯ ಕರಕುಶಲ ಕ್ಷೇತ್ರಗಳಲ್ಲಿ ಒಂದು; ಇದು ಕಲ್ಲಿನಿಂದ ತಯಾರಿಸಿದ ಸಾಂಸ್ಕೃತಿಕ ಕಲಾಕೃತಿಗಳು ಮತ್ತು ಉಪಯುಕ್ತ ಉತ್ಪನ್ನಗಳನ್ನು ಒಳಗೊಂಡಿದೆ. ಈಶಾನ್ಯ ಭಾರತದಲ್ಲಿ ಬೃಹತ್ ಶಿಲಾ ಅವಶೇಷಗಳ ಅತ್ಯಂತ ದಟ್ಟವಾದ ಸಾಂದ್ರತೆ ಖಾಸಿ ಮತ್ತು ಜೈಂತಿಯಾ ಬೆಟ್ಟಗಳಲ್ಲಿದೆ, ಮತ್ತು ಖಾಸಿ-ಪ್ನಾರ್ ಜನರಲ್ಲಿ ಕಲ್ಲಿನ ಸ್ಮಾರಕಗಳ ಆಚರಣೆ ಒಂದು ಜೀವಂತ ಸಂಪ್ರದಾಯ. ಜೈಂತಿಯಾಪುರದಿಂದ ನಾರ್ತಿಯಾಂಗ್‌ವರೆಗಿನ ಕಲ್ಲಿನ ಹಾದಿಯುದ್ದಕ್ಕೂ ಕಲ್ಲುಗಳ ಮೇಲಿನ ಕೆತ್ತನೆಗಳು ಮತ್ತು ಬಂಡೆಗಳ ಮೇಲಿನ ಶಿಲ್ಪಗಳು ಕಂಡುಬರುತ್ತವೆ, ಮತ್ತು ಸಿಂಡೈ ಪ್ರದೇಶದಲ್ಲಿ ಒಂದೇ ಬಂಡೆಯಿಂದ ಕೊರೆದ ಕೊಳಗಳ ಮೇಲೆ ಕೆತ್ತಿದ ಆನೆಯ ತಲೆಗಳಿವೆ. 2015ರ ಒಂದು ಕಾರ್ಯಾಗಾರದ ಕುರಿತ ವಿನ್ಯಾಸ ವರದಿಯು, ಪಶ್ಚಿಮ ಖಾಸಿ ಬೆಟ್ಟಗಳಲ್ಲಿನ ನೊಂಗ್‌ಸ್ಟೊಯಿನ್ ಸುತ್ತಮುತ್ತಲಿನ ಗ್ರಾಮೀಣ ಸಮುದಾಯಗಳ ಮುಖ್ಯ ಕರಕುಶಲ ಕಲೆಗಳಲ್ಲಿ ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಯನ್ನು ಹೆಸರಿಸುತ್ತದೆ, ಮತ್ತು ಪಶ್ಚಿಮ ಗಾರೊ ಬೆಟ್ಟಗಳಲ್ಲಿನ ಅಮಿಂದಾ ರಾಂಗ್ಸಾ ಕಲಾಗ್ರಾಮದಲ್ಲಿರುವ ಹಂದುಮ್ ಮಾರಕ್ ಅವರ ಮರದ ಮತ್ತು ಕಲ್ಲಿನ ಕೆತ್ತನೆಗಳನ್ನು ಮೇಘಾಲಯ ಪ್ರವಾಸೋದ್ಯಮ ವರ್ಣಿಸುತ್ತದೆ.",
    ks: "پتھر تراشی چھےٚ میگھالیہ ہٕنٛزِ تازٕ کرنہٕ آمٕژِ ماسٹر دستکار اسکیمہِ ہٕنٛدین دستکٲری شعبن منٛزٕ اکھ، یتھ منٛز پتھرٕ منٛزٕ بناونہٕ آمٕتؠ ثقافتی فن پارہٕ تہٕ کارآمد مصنوعات شٲمل چھِ۔ کھاسی تہٕ جینتیا پہاڑن منٛز چھُ شمال مشرقی ہندوستانٕکین عظیم سنگی آثارن ہُنٛد سارِوٕے کھوتہٕ زیٛادٕ ارتکاز، تہٕ کھاسی-پنار لُکن منٛز چھےٚ پتھر یادگار بناونٕچ رسم اکھ زِندٕ روایت۔ جینتیا پور پؠٹھٕ نارتیانگ تام پتھرٕچہِ وتہِ سٟتؠ سٟتؠ چھِ پتھرن پؠٹھ نقاشی تہٕ چٹانن پؠٹھ مجسمہٕ میلان، تہٕ سِندئی علاقس منٛز اکٕے چٹانہِ منٛزٕ تراشنہٕ آمٕتین حوضن پؠٹھ چھِ تراشنہٕ آمٕتؠ ہوٚس کلہٕ۔ 2015 کِس أکِس ورکشاپس پؠٹھ اکھ ڈیزائن رپورٹ چھےٚ پتھر دستکٲری مغربی کھاسی ہِلٕزس منٛز نونگ اسٹوئنس انٛدؠ پٔکھؠ کین دیہی برادرین ہٕنٛزن اہم دستکٲرین منٛز شمار کران، تہٕ میگھالیہ سیاحت چھُ مغربی گارو ہِلٕزس منٛز امِندا رنگسا فن گامس منٛز ہندُم مارک سٕنٛزِ لکڑی تہٕ پتھر نقاشی ہُنٛد بیان کران۔",
    ml: "കല്ലിൽ നിർമിക്കുന്ന സാംസ്കാരിക കലാവസ്തുക്കളും ഉപയോഗവസ്തുക്കളും ഉൾപ്പെടുന്ന, മേഘാലയയുടെ പുതുക്കിയ മാസ്റ്റർ കരകൗശല വിദഗ്ധ പദ്ധതിയിലെ കരകൗശല മേഖലകളിൽ ഒന്നാണ് കല്ലിലെ കൊത്തുപണി. വടക്കു കിഴക്കൻ ഇന്ത്യയിലെ മഹാശിലാ അവശിഷ്ടങ്ങളുടെ ഏറ്റവും വലിയ കേന്ദ്രീകരണം ഖാസി, ജയന്തിയ കുന്നുകളിലാണ്; ഖാസി-പ്നാർ ജനതയ്ക്കിടയിൽ ശിലാസ്മാരകങ്ങൾ സ്ഥാപിക്കുന്ന രീതി ഇന്നും ജീവിക്കുന്ന ഒരു പാരമ്പര്യമാണ്. ജയന്തിയാപുർ മുതൽ നാർതിയാങ് വരെയുള്ള കൽപ്പാതയിൽ കല്ലുകളിലെ കൊത്തുപണികളും പാറകളിലെ ശിൽപങ്ങളും കാണാം; സിന്ദായ് പ്രദേശത്ത് ഒരൊറ്റ പാറയിൽ കൊത്തിയെടുത്ത കുളങ്ങളിൽ ആനത്തലകൾ കൊത്തിവച്ചിട്ടുണ്ട്. പശ്ചിമ ഖാസി ഹിൽസിലെ നോങ്സ്റ്റോയിന് ചുറ്റുമുള്ള ഗ്രാമീണ സമൂഹങ്ങളുടെ പ്രധാന കരകൗശലങ്ങളിൽ കല്ലു കൊണ്ടുള്ള കരകൗശലത്തെയും 2015-ലെ ഒരു ശിൽപശാലയെക്കുറിച്ചുള്ള ഡിസൈൻ റിപ്പോർട്ട് ഉൾപ്പെടുത്തുന്നു; പശ്ചിമ ഗാരോ ഹിൽസിലെ അമിന്ദ രാങ്സ കലാഗ്രാമത്തിൽ ഹന്ദും മാരക് നിർമിച്ച തടിയിലും കല്ലിലുമുള്ള കൊത്തുപണികളെക്കുറിച്ച് മേഘാലയ ടൂറിസം വിവരിക്കുന്നു.",
    mr: "दगडावरील कोरीवकाम हे मेघालयाच्या अद्ययावत निष्णात कारागीर योजनेतील हस्तकला क्षेत्रांपैकी एक आहे; त्यात दगडापासून घडवलेल्या सांस्कृतिक कलाकृती आणि उपयोगी उत्पादनांचा समावेश होतो. खासी आणि जैंतिया टेकड्यांमध्ये ईशान्य भारतातील महापाषाण अवशेषांचे सर्वाधिक केंद्रीकरण आहे, आणि खासी-प्नार लोकांमध्ये दगडी स्मारकांची प्रथा ही जिवंत परंपरा आहे. जैंतियापूर ते नार्तियांग या दगडी वाटेवर दगडांवरील कोरीवकाम आणि खडकांवरील शिल्पे आढळतात, आणि सिंदई परिसरात एकाच खडकातून कोरलेल्या कुंडांवर हत्तींची कोरीव मस्तके आहेत. 2015 मधील एका कार्यशाळेवरील डिझाइन अहवालात पश्चिम खासी हिल्समधील नोंगस्टोइनच्या आसपासच्या ग्रामीण समुदायांच्या महत्त्वाच्या हस्तकलांमध्ये दगडी हस्तकलेचा उल्लेख आहे, आणि मेघालय पर्यटन पश्चिम गारो हिल्समधील अमिंदा रांगसा कलाग्रामातील हंदुम मारक यांच्या लाकडी आणि दगडी कोरीवकामाचे वर्णन करते.",
    or: "ପଥର ଖୋଦେଇ ମେଘାଳୟର ଅଦ୍ୟତନ ମାଷ୍ଟର କ୍ରାଫ୍ଟସମ୍ୟାନ ଯୋଜନାର କାରୁଶିଳ୍ପ କ୍ଷେତ୍ରଗୁଡ଼ିକ ମଧ୍ୟରୁ ଗୋଟିଏ, ଯେଉଁଥିରେ ପଥରରୁ ତିଆରି ସାଂସ୍କୃତିକ କଳାକୃତି ଓ ଉପଯୋଗୀ ସାମଗ୍ରୀ ଅନ୍ତର୍ଭୁକ୍ତ। ଖାସି ଓ ଜୟନ୍ତିଆ ପାହାଡ଼ରେ ଉତ୍ତର-ପୂର୍ବ ଭାରତର ବିଶାଳ ପଥର ସ୍ମାରକର ଅବଶେଷ ସବୁଠାରୁ ଅଧିକ ସଂଖ୍ୟାରେ କେନ୍ଦ୍ରୀଭୂତ, ଏବଂ ଖାସି-ପନାରଙ୍କ ମଧ୍ୟରେ ପଥର ସ୍ମାରକର ପ୍ରଥା ଏକ ଜୀବନ୍ତ ପରମ୍ପରା। ଜୟନ୍ତିଆପୁରରୁ ନାର୍ତିଆଙ୍ଗ ପର୍ଯ୍ୟନ୍ତ ପଥର ରାସ୍ତାରେ ପଥର ଉପରେ ଖୋଦେଇ ଓ ଶିଳା ଉପରେ ମୂର୍ତ୍ତି ମିଳେ, ଏବଂ ସିଣ୍ଡାଇ ଅଞ୍ଚଳରେ ଗୋଟିଏ ଶିଳାରୁ ଖୋଦି ତିଆରି ପୋଖରୀଗୁଡ଼ିକରେ ଖୋଦିତ ହାତୀ ମୁଣ୍ଡ ଅଛି। 2015ର ଏକ କର୍ମଶାଳା ଉପରେ ଏକ ଡିଜାଇନ୍ ପ୍ରତିବେଦନ ପଶ୍ଚିମ ଖାସି ହିଲ୍ସର ନୋଙ୍ଗଷ୍ଟୋଇନ ଆଖପାଖ ଗ୍ରାମୀଣ ସମୁଦାୟର ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ କାରୁଶିଳ୍ପ ମଧ୍ୟରେ ପଥର କାରୁଶିଳ୍ପର ନାମ ନିଏ, ଏବଂ ମେଘାଳୟ ପର୍ଯ୍ୟଟନ ପଶ୍ଚିମ ଗାରୋ ହିଲ୍ସର ଆମିଣ୍ଡା ରାଙ୍ଗସା କଳା ଗ୍ରାମରେ ହାଣ୍ଡୁମ ମରାକଙ୍କ କାଠ ଓ ପଥର ଖୋଦେଇର ବର୍ଣ୍ଣନା କରେ।",
    pa: "ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ ਮੇਘਾਲਯ ਦੀ ਅੱਪਡੇਟ ਕੀਤੀ ਮਾਸਟਰ ਦਸਤਕਾਰ ਯੋਜਨਾ ਦੇ ਦਸਤਕਾਰੀ-ਖੇਤਰਾਂ ਵਿੱਚੋਂ ਇੱਕ ਹੈ, ਜਿਸ ਵਿੱਚ ਪੱਥਰ ਤੋਂ ਬਣੀਆਂ ਸੱਭਿਆਚਾਰਕ ਕਲਾਕ੍ਰਿਤੀਆਂ ਅਤੇ ਉਪਯੋਗੀ ਉਤਪਾਦ ਆਉਂਦੇ ਹਨ। ਖਾਸੀ ਅਤੇ ਜੈਂਤੀਆ ਪਹਾੜੀਆਂ ਵਿੱਚ ਉੱਤਰ-ਪੂਰਬੀ ਭਾਰਤ ਦੇ ਮਹਾਂਪਾਸ਼ਾਣੀ ਅਵਸ਼ੇਸ਼ਾਂ ਦਾ ਸਭ ਤੋਂ ਸੰਘਣਾ ਜਮਾਵੜਾ ਹੈ, ਅਤੇ ਖਾਸੀ-ਪਨਾਰ ਲੋਕਾਂ ਵਿੱਚ ਪੱਥਰ ਦੇ ਸਮਾਰਕਾਂ ਦੀ ਰੀਤ ਇੱਕ ਜਿਊਂਦੀ ਪਰੰਪਰਾ ਹੈ। ਜੈਂਤੀਆਪੁਰ ਤੋਂ ਨਰਤਿਆਂਗ ਤੱਕ ਦੇ ਪੱਥਰ ਦੇ ਰਸਤੇ ’ਤੇ ਪੱਥਰਾਂ ’ਤੇ ਨੱਕਾਸ਼ੀ ਅਤੇ ਚਟਾਨਾਂ ’ਤੇ ਮੂਰਤੀਆਂ ਮਿਲਦੀਆਂ ਹਨ, ਅਤੇ ਸਿੰਦਾਈ ਖੇਤਰ ਵਿੱਚ ਇੱਕੋ ਚਟਾਨ ਨੂੰ ਕੱਟ ਕੇ ਬਣਾਏ ਕੁੰਡਾਂ ’ਤੇ ਹਾਥੀਆਂ ਦੇ ਤਰਾਸ਼ੇ ਹੋਏ ਸਿਰ ਹਨ। 2015 ਦੀ ਇੱਕ ਵਰਕਸ਼ਾਪ ਬਾਰੇ ਇੱਕ ਡਿਜ਼ਾਈਨ ਰਿਪੋਰਟ ਪੱਛਮੀ ਖਾਸੀ ਹਿਲਜ਼ ਵਿੱਚ ਨੋਂਗਸਟੋਇਨ ਦੇ ਆਲੇ-ਦੁਆਲੇ ਦੇ ਪੇਂਡੂ ਭਾਈਚਾਰਿਆਂ ਦੀਆਂ ਅਹਿਮ ਦਸਤਕਾਰੀਆਂ ਵਿੱਚ ਪੱਥਰ ਦੀ ਦਸਤਕਾਰੀ ਨੂੰ ਗਿਣਦੀ ਹੈ, ਅਤੇ ਮੇਘਾਲਯ ਸੈਰ-ਸਪਾਟਾ ਪੱਛਮੀ ਗਾਰੋ ਹਿਲਜ਼ ਦੇ ਅਮਿੰਦਾ ਰੰਗਸਾ ਕਲਾ ਪਿੰਡ ਵਿੱਚ ਹੰਦੁਮ ਮਰਾਕ ਦੀ ਲੱਕੜ ਅਤੇ ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ ਦਾ ਵਰਣਨ ਕਰਦਾ ਹੈ।",
    sd: "پٿر تراشي ميگھاليه جي تجديد ٿيل ماسٽر دستڪار اسڪيم جي دستڪاريءَ جي شعبن مان هڪ آهي، جنهن ۾ پٿر مان ٺهيل ثقافتي شيون ۽ ڪارائتي پيداوار شامل آهي. کاسي ۽ جينتيا ٽڪرين ۾ اتر اوڀر ڀارت جي ميگالٿڪ باقيات جو سڀ کان گھاٽو ميڙ آهي، ۽ کاسي-پنار ماڻهن ۾ پٿر جون يادگارون کڙيون ڪرڻ جو رواج هڪ جيئري روايت آهي. جينتياپور کان نارتيانگ تائين پٿر جي رستي سان گڏ پٿرن تي نقاشي ۽ چٽانن تي مجسما ملن ٿا، ۽ سندائي واري علائقي ۾ هڪ ئي چٽان مان ڪٽي ٺاهيل تلائن تي هاٿين جا تراشيل مٿا آهن. 2015 جي هڪ ورڪشاپ جي ڊيزائن رپورٽ اولهه کاسي هلز ۾ نونگسٽوئن جي ڀرپاسي جي ڳوٺاڻين برادرين جي اهم دستڪارين ۾ پٿر جي دستڪاريءَ کي ڳڻائي ٿي، ۽ ميگھاليه سياحت اولهه گارو هلز جي امندا رانگسا فن جي ڳوٺ ۾ هندم مارڪ جي ڪاٺ ۽ پٿر جي نقاشيءَ جو ذڪر ڪري ٿي.",
    ta: "மேகாலயாவின் புதுப்பிக்கப்பட்ட தலைசிறந்த கைவினைஞர் திட்டத்தின் கைவினைத் துறைகளில் கல் செதுக்குதலும் ஒன்று; கல்லால் செய்யப்படும் பண்பாட்டுக் கலைப்பொருட்களும் பயன்பாட்டுப் பொருட்களும் இதில் அடங்கும். வடகிழக்கு இந்தியாவின் பெருங்கற்கால எச்சங்கள் மிக அடர்த்தியாகக் காணப்படுவது காசி, ஜைந்தியா மலைகளில்தான்; காசி-ப்னார் மக்களிடையே கல் நினைவுச்சின்னங்கள் அமைக்கும் வழக்கம் ஒரு உயிருள்ள மரபாகத் தொடர்கிறது. ஜைந்தியாபூரிலிருந்து நார்தியாங் வரையிலான கல் பாதையில், கற்களில் செதுக்கல்களும் பாறைகளில் சிற்பங்களும் காணப்படுகின்றன; சிண்டாய் பகுதியில் ஒரே பாறையிலிருந்து செதுக்கப்பட்ட குளங்களில் செதுக்கப்பட்ட யானைத் தலைகள் உள்ளன. 2015 பயிலரங்கு ஒன்று குறித்த வடிவமைப்பு அறிக்கை, மேற்கு காசி மலையில் உள்ள நோங்சுடாய்னைச் சுற்றியுள்ள கிராமப்புறச் சமூகங்களின் முக்கியக் கைவினைகளில் கல் கைவினையைப் பெயரிடுகிறது; மேற்கு காரோ மலையில் உள்ள அமிண்டா ராங்சா கலைக் கிராமத்தில் ஹண்டும் மாரக்கின் மர மற்றும் கல் செதுக்கல்களை மேகாலயா சுற்றுலாத் துறை விவரிக்கிறது.",
    te: "మేఘాలయ నవీకరించిన మాస్టర్ హస్తకళాకారుల పథకంలోని హస్తకళా రంగాలలో రాతి చెక్కడపు పని ఒకటి; ఇందులో రాతితో రూపొందించిన సాంస్కృతిక కళాకృతులు, ఉపయోగకరమైన ఉత్పత్తులు ఉంటాయి. ఈశాన్య భారతదేశంలో బృహత్ శిలా అవశేషాలు అత్యధికంగా కేంద్రీకృతమై ఉన్నది ఖాసీ, జైంతియా కొండలలోనే; ఖాసీ-ప్నార్ ప్రజలలో రాతి స్మారకాలను నిలిపే ఆచారం సజీవ సంప్రదాయం. జైంతియాపూర్ నుండి నార్టియాంగ్ వరకు ఉన్న రాతి దారి వెంబడి రాళ్లపై చెక్కడాలు, శిలలపై శిల్పాలు కనిపిస్తాయి; సిండాయి ప్రాంతంలో ఒకే శిలను తొలిచి చేసిన కొలనులపై చెక్కిన ఏనుగు తలలు ఉన్నాయి. 2015 నాటి ఒక కార్యశాలపై రూపొందించిన డిజైన్ నివేదిక పశ్చిమ ఖాసీ హిల్స్‌లోని నోంగ్‌స్టోయిన్ చుట్టుపక్కల గ్రామీణ సమాజాల ముఖ్యమైన హస్తకళలలో రాతి హస్తకళను పేర్కొంటుంది; పశ్చిమ గారో హిల్స్‌లోని అమిందా రాంగ్సా కళా గ్రామంలో హందుమ్ మారక్ చేసిన చెక్క, రాతి చెక్కడాలను మేఘాలయ పర్యాటక శాఖ వర్ణిస్తుంది.",
    ur: "سنگ تراشی میگھالیہ کی تازہ کردہ ماسٹر دستکار اسکیم کے دستکاری کے شعبوں میں سے ایک ہے، جس میں پتھر سے بنی ثقافتی اشیا اور کارآمد مصنوعات آتی ہیں۔ کھاسی اور جینتیا پہاڑیوں میں شمال مشرقی ہندوستان کے عظیم سنگی آثار کا سب سے گھنا ارتکاز ہے، اور کھاسی-پنار لوگوں میں پتھر کی یادگاروں کا رواج ایک زندہ روایت ہے۔ جینتیاپور سے نارتیانگ تک کے پتھر کے راستے پر پتھروں پر کندہ کاری اور چٹانوں پر مجسمے ملتے ہیں، اور سنڈائی کے علاقے میں ایک ہی چٹان کو تراش کر بنائے گئے حوضوں پر ہاتھیوں کے تراشے ہوئے سر ہیں۔ 2015 کی ایک ورکشاپ کی ڈیزائن رپورٹ مغربی کھاسی ہلز میں نونگ اسٹوئن کے آس پاس کی دیہی برادریوں کی اہم دستکاریوں میں پتھر کی دستکاری کو گنواتی ہے، اور میگھالیہ ٹورزم مغربی گارو ہلز کے امیندا رنگسا فن گاؤں میں ہندم مارک کی لکڑی اور پتھر کی کندہ کاری کا ذکر کرتا ہے۔"
  },
  "Agates of Cambay": {
    gu: "ખંભાતના અકીક",
    kn: "ಕ್ಯಾಂಬೇಯ ಅಗೇಟ್‌ಗಳು",
    ks: "کیمبے ہٕنٛدؠ عقیق",
    ml: "കാംബേ അഗേറ്റുകൾ",
    mr: "कॅम्बेचे अकीक",
    or: "କାମ୍ବେର ଅକିକ",
    pa: "ਕੈਂਬੇ ਦੇ ਅਕੀਕ",
    sd: "ڪيمبي جا عقيق",
    ta: "கேம்பே அகேட் கற்கள்",
    te: "కాంబే అగేట్లు",
    ur: "کیمبے کے عقیق"
  },
  "Agates of Cambay are semi-precious agates, a microcrystalline quartz of the chalcedony group, worked in Cambay, or Khambhat, in Anand district of Gujarat, a centre for lapidary craftsmanship. The main raw-material sources are mines around Ratanpur and Gori Pir Hill in Bharuch district, workings often called the Rajpipla deposits. Heating, which the GI application says Rajpipla carnelian needs, brings out the real colour of the agate, orange turning red as iron oxide spreads evenly; the stones are then chipped, ground, drilled and polished. Agates of Cambay is a registered geographical indication, and a Millennium Post writer calls Khambhat perhaps the only place in India where the Harappan craft of agate bead-making is found as a living tradition.": {
    gu: "ખંભાતના અકીક અર્ધ-કીમતી અકીક છે, એટલે કે કેલ્સેડની સમૂહનો એક સૂક્ષ્મ-સ્ફટિકીય ક્વાર્ટ્ઝ, જેના પર ગુજરાતના આણંદ જિલ્લાના કેમ્બે, એટલે કે ખંભાતમાં, કામ થાય છે, જે રત્નપથ્થરો કાપવા-ઘસવાની કારીગરીનું એક કેન્દ્ર છે. કાચા માલના મુખ્ય સ્રોત ભરૂચ જિલ્લામાં રતનપુર અને ગોરી પીર ટેકરીની આસપાસની ખાણો છે, જેને ઘણી વાર રાજપીપળાના નિક્ષેપો કહેવામાં આવે છે. ગરમ કરવાથી, જેની રાજપીપળાના કાર્નેલિયનને જરૂર હોવાનું જીઆઈ અરજી કહે છે, અકીકનો સાચો રંગ ખીલી ઊઠે છે, અને લોહ ઓક્સાઇડ એકસરખો ફેલાતાં નારંગી રંગ લાલ થઈ જાય છે; પછી પથ્થરોને ટાંકવામાં, ઘસવામાં, વીંધવામાં અને ચમકાવવામાં આવે છે. ખંભાતના અકીક એક નોંધાયેલ ભૌગોલિક સંકેત છે, અને મિલેનિયમ પોસ્ટના એક લેખક ખંભાતને કદાચ ભારતનું એકમાત્ર એવું સ્થળ ગણાવે છે, જ્યાં અકીકના મણકા બનાવવાની હડપ્પીય હસ્તકલા એક જીવંત પરંપરા તરીકે જોવા મળે છે.",
    kn: "ಕ್ಯಾಂಬೇಯ ಅಗೇಟ್‌ಗಳು, ಕ್ಯಾಲ್ಸೆಡೊನಿ ಗುಂಪಿನ ಸೂಕ್ಷ್ಮಸ್ಫಟಿಕೀಯ ಸ್ಫಟಿಕ ಶಿಲೆಯಾದ ಅರೆ-ಅಮೂಲ್ಯ ಅಗೇಟ್‌ಗಳು; ಇವುಗಳನ್ನು, ರತ್ನಕಾರಿಕೆಯ ಕುಶಲತೆಯ ಒಂದು ಕೇಂದ್ರವಾದ, ಗುಜರಾತ್‌ನ ಆನಂದ್ ಜಿಲ್ಲೆಯಲ್ಲಿರುವ ಕ್ಯಾಂಬೇ ಅಥವಾ ಖಂಭಾತ್‌ನಲ್ಲಿ ರೂಪಿಸಲಾಗುತ್ತದೆ. ಕಚ್ಚಾ ಸಾಮಗ್ರಿಯ ಮುಖ್ಯ ಮೂಲಗಳು ಭರೂಚ್ ಜಿಲ್ಲೆಯ ರತನ್‌ಪುರ ಮತ್ತು ಗೋರಿ ಪೀರ್ ಬೆಟ್ಟದ ಸುತ್ತಮುತ್ತಲಿನ ಗಣಿಗಳು; ಈ ಗಣಿಗಾರಿಕೆಗಳನ್ನು ಹಲವೊಮ್ಮೆ ರಾಜ್‌ಪಿಪ್ಲಾ ನಿಕ್ಷೇಪಗಳು ಎಂದು ಕರೆಯಲಾಗುತ್ತದೆ. ರಾಜ್‌ಪಿಪ್ಲಾ ಕಾರ್ನೀಲಿಯನ್‌ಗೆ ಅಗತ್ಯ ಎಂದು ಜಿಐ ಅರ್ಜಿ ಹೇಳುವ ಕಾಯಿಸುವಿಕೆಯು ಅಗೇಟ್‌ನ ನಿಜವಾದ ಬಣ್ಣವನ್ನು ಹೊರತರುತ್ತದೆ — ಕಬ್ಬಿಣದ ಆಕ್ಸೈಡ್ ಸಮವಾಗಿ ಹರಡಿದಂತೆ ಕಿತ್ತಳೆ ಬಣ್ಣ ಕೆಂಪಾಗುತ್ತದೆ; ನಂತರ ಕಲ್ಲುಗಳನ್ನು ಚಕ್ಕೆ ತೆಗೆದು ರೂಪಿಸಿ, ಸಾಣೆ ಹಿಡಿದು, ರಂಧ್ರ ಕೊರೆದು, ಹೊಳಪು ನೀಡಲಾಗುತ್ತದೆ. ಕ್ಯಾಂಬೇಯ ಅಗೇಟ್‌ಗಳು ಒಂದು ನೋಂದಾಯಿತ ಭೌಗೋಳಿಕ ಸೂಚಕ, ಮತ್ತು ಅಗೇಟ್ ಮಣಿಗಳನ್ನು ತಯಾರಿಸುವ ಹರಪ್ಪ ಕಾಲದ ಕರಕುಶಲ ಕಲೆ ಜೀವಂತ ಸಂಪ್ರದಾಯವಾಗಿ ಕಂಡುಬರುವ ಭಾರತದ ಬಹುಶಃ ಏಕೈಕ ಸ್ಥಳ ಖಂಭಾತ್ ಎಂದು ಮಿಲೇನಿಯಮ್ ಪೋಸ್ಟ್‌ನ ಒಬ್ಬ ಲೇಖಕರು ಹೇಳುತ್ತಾರೆ.",
    ks: "کیمبے ہٕنٛدؠ عقیق چھِ نیم قیمتی عقیق، یعنی کیلسیڈنی گروہُک اکھ خرد قلمی کوارٹز، یِمن پؠٹھ گُجراتٕکِس آنَنٛد ضِلس منٛز کیمبے، یعنی کھمبات، منٛز کٲم کرنہٕ یِوان چھےٚ، یُس جواہر تراشی ہُنٛد اکھ مرکز چھُ۔ خام موادٕکؠ اہم ماخذ چھِ بھروچ ضِلس منٛز رتن پور تہٕ گوری پیر پہاڑس انٛدؠ پٔکھؠ کانہٕ، یِمن اکثر راجپیپلا ذخائر ونان چھِ۔ گرم کرنہٕ سٟتؠ، یَمِچ ضرورت جی آئی درخواستہِ مطٲبق راجپیپلا کارنیلینس آسان چھےٚ، چھُ عقیقُک اصل رنگ نیرِتھ یِوان، تہٕ ییٚلہِ شٲستُر آکسائیڈ یکساں طور پھیلان چھُ، تیٚلہِ چھُ نارنجی رنگ وۄزُل گژھان؛ امہِ پتہٕ چھِ پتھر چھِلِتھ شکل دِنہٕ، گھسنہٕ، سوراخ کرنہٕ تہٕ پالش کرنہٕ یِوان۔ کیمبے ہٕنٛدؠ عقیق چھِ اکھ رجسٹر کرنہٕ آمُت جغرافیٲیی نشانہٕ، تہٕ مِلینیم پوسٹُک اکھ لیٚکھن وول چھُ کھمباتس شاید ہندوستانٕچ واحد جاے ونان یتہِ عقیقٕکؠ موتی بناونٕچ ہڑپٲیی دستکٲری اکھ زِندٕ روایت بٕنِتھ میلان چھےٚ۔",
    ml: "കാൽസിഡോണി വിഭാഗത്തിൽപ്പെട്ട സൂക്ഷ്മപരൽ ക്വാർട്ട്സായ, അർധ-അമൂല്യ അഗേറ്റുകളാണ് കാംബേ അഗേറ്റുകൾ; കല്ലുചെത്തി മിനുക്കുന്ന കരവിരുതിന്റെ കേന്ദ്രമായ, ഗുജറാത്തിലെ ആനന്ദ് ജില്ലയിലുള്ള കാംബേയിൽ, അഥവാ ഖംഭാതിൽ, ഇവ രൂപപ്പെടുത്തുന്നു. ഭറൂച്ച് ജില്ലയിലെ രതൻപുരിനും ഗോരി പീർ കുന്നിനും ചുറ്റുമുള്ള ഖനികളാണ് പ്രധാന അസംസ്കൃത വസ്തു ഉറവിടങ്ങൾ; രാജ്പിപ്ല നിക്ഷേപങ്ങൾ എന്നാണ് ഈ ഖനനസ്ഥലങ്ങളെ പലപ്പോഴും വിളിക്കുന്നത്. രാജ്പിപ്ല കാർനീലിയന് ആവശ്യമാണെന്ന് ജിഐ അപേക്ഷ പറയുന്ന ചൂടാക്കൽ, അഗേറ്റിന്റെ യഥാർഥ നിറം പുറത്തുകൊണ്ടുവരുന്നു; അയൺ ഓക്സൈഡ് ഒരേപോലെ വ്യാപിക്കുന്നതോടെ ഓറഞ്ച് ചുവപ്പായി മാറുന്നു; തുടർന്ന് കല്ലുകൾ ചെത്തിയെടുക്കുകയും ഉരച്ചുമിനുക്കുകയും തുളയ്ക്കുകയും പോളിഷ് ചെയ്യുകയും ചെയ്യുന്നു. കാംബേ അഗേറ്റുകൾ രജിസ്റ്റർ ചെയ്ത ഒരു ഭൗമസൂചികയാണ്; ഹരപ്പൻ കരകൗശലമായ അഗേറ്റ് മണി നിർമാണം ജീവിക്കുന്ന ഒരു പാരമ്പര്യമായി കാണപ്പെടുന്ന ഇന്ത്യയിലെ ഒരുപക്ഷേ ഏക സ്ഥലം ഖംഭാത് ആണെന്ന് മില്ലേനിയം പോസ്റ്റിൽ എഴുതുന്ന ഒരാൾ പറയുന്നു.",
    mr: "कॅम्बेचे अकीक हे अर्धमौल्यवान अकीक — म्हणजे कॅल्सेडनी गटातील एक सूक्ष्मस्फटिकी क्वार्ट्झ — आहेत; त्यांच्यावर गुजरातच्या आणंद जिल्ह्यातील कॅम्बे, म्हणजेच खंभात, येथे काम केले जाते, आणि खंभात हे रत्नकारागिरीचे एक केंद्र आहे. कच्च्या मालाचे मुख्य स्रोत भरूच जिल्ह्यातील रतनपूर आणि गोरी पीर टेकडीच्या आसपासच्या खाणी आहेत; या खाणकामांना अनेकदा राजपिपला साठे म्हटले जाते. तापवल्याने — जीआय अर्जानुसार राजपिपलाच्या कार्नेलियनला त्याची गरज असते — अकीकचा खरा रंग खुलतो, आणि लोह ऑक्साइड समान रीतीने पसरल्यावर नारिंगी रंग लाल होतो; त्यानंतर दगडांचे टवके काढून त्यांना आकार दिला जातो, ते घासले जातात, त्यांना छिद्रे पाडली जातात आणि चकाकी आणली जाते. कॅम्बेच्या अकीकची भौगोलिक मानांकन म्हणून नोंदणी झाली आहे, आणि मिलेनियम पोस्टमधील एक लेखक खंभात हे कदाचित भारतातील असे एकमेव ठिकाण असल्याचे म्हणतात, जिथे अकीकचे मणी बनवण्याची हडप्पाकालीन हस्तकला जिवंत परंपरा म्हणून आढळते.",
    or: "କାମ୍ବେର ଅକିକ ହେଉଛି ଅର୍ଦ୍ଧ-ମୂଲ୍ୟବାନ ଅକିକ ପଥର, କାଲସେଡୋନି ଗୋଷ୍ଠୀର ଏକ ସୂକ୍ଷ୍ମସ୍ଫଟିକ କ୍ୱାର୍ଟଜ, ଯାହା ଗୁଜରାଟର ଆନନ୍ଦ ଜିଲ୍ଲାର କାମ୍ବେ ବା ଖମ୍ଭାତରେ ଗଢ଼ାଯାଏ, ଯାହା ରତ୍ନ-କଟାଇ କାରିଗରୀର ଏକ କେନ୍ଦ୍ର। ମୁଖ୍ୟ କଞ୍ଚାମାଲର ଉତ୍ସ ହେଉଛି ଭରୁଚ ଜିଲ୍ଲାର ରତନପୁର ଓ ଗୋରି ପୀର ପାହାଡ଼ ଆଖପାଖର ଖଣି, ଯାହାକୁ ପ୍ରାୟତଃ ରାଜପିପ୍ଲା ଖଣିଜ ଭଣ୍ଡାର କୁହାଯାଏ। ଗରମ କରିବା, ଯାହା ଜିଆଇ ଆବେଦନ ଅନୁସାରେ ରାଜପିପ୍ଲା କର୍ଣ୍ଣେଲିଆନ ପାଇଁ ଆବଶ୍ୟକ, ଅକିକର ପ୍ରକୃତ ରଙ୍ଗ ବାହାର କରେ, ଲୌହ ଅକ୍ସାଇଡ ସମାନ ଭାବେ ବ୍ୟାପିବା ସହ କମଳା ରଙ୍ଗ ନାଲି ହୋଇଯାଏ; ତା’ପରେ ପଥରଗୁଡ଼ିକୁ ଭାଙ୍ଗି, ଘଷି, ଛିଦ୍ର କରି ଓ ପଲିସ୍ କରାଯାଏ। କାମ୍ବେର ଅକିକ ଏକ ପଞ୍ଜୀକୃତ ଭୌଗୋଳିକ ସୂଚକ, ଏବଂ ମିଲେନିୟମ ପୋଷ୍ଟର ଜଣେ ଲେଖକ ଖମ୍ଭାତକୁ ସମ୍ଭବତଃ ଭାରତର ଏକମାତ୍ର ସ୍ଥାନ ବୋଲି କହନ୍ତି ଯେଉଁଠାରେ ଅକିକ ମାଳି ତିଆରିର ହରପ୍ପା କାରୁଶିଳ୍ପ ଏକ ଜୀବନ୍ତ ପରମ୍ପରା ଭାବରେ ମିଳେ।",
    pa: "ਕੈਂਬੇ ਦੇ ਅਕੀਕ ਅਰਧ-ਕੀਮਤੀ ਅਕੀਕ ਹਨ, ਭਾਵ ਕੈਲਸੀਡਨੀ ਸਮੂਹ ਦਾ ਇੱਕ ਸੂਖਮ-ਕ੍ਰਿਸਟਲੀ ਕੁਆਰਟਜ਼, ਜਿਨ੍ਹਾਂ ’ਤੇ ਗੁਜਰਾਤ ਦੇ ਆਣੰਦ ਜ਼ਿਲ੍ਹੇ ਵਿੱਚ ਕੈਂਬੇ, ਭਾਵ ਖੰਭਾਤ, ਵਿੱਚ ਕੰਮ ਹੁੰਦਾ ਹੈ, ਜੋ ਰਤਨ-ਤਰਾਸ਼ੀ ਦੀ ਕਾਰੀਗਰੀ ਦਾ ਇੱਕ ਕੇਂਦਰ ਹੈ। ਕੱਚੇ ਮਾਲ ਦੇ ਮੁੱਖ ਸਰੋਤ ਭਰੂਚ ਜ਼ਿਲ੍ਹੇ ਵਿੱਚ ਰਤਨਪੁਰ ਅਤੇ ਗੋਰੀ ਪੀਰ ਪਹਾੜੀ ਦੇ ਆਲੇ-ਦੁਆਲੇ ਦੀਆਂ ਖਾਣਾਂ ਹਨ, ਜਿਨ੍ਹਾਂ ਨੂੰ ਅਕਸਰ ਰਾਜਪੀਪਲਾ ਜਮਾਅ ਕਿਹਾ ਜਾਂਦਾ ਹੈ। ਗਰਮ ਕਰਨ ਨਾਲ, ਜਿਸ ਦੀ ਲੋੜ ਜੀਆਈ ਅਰਜ਼ੀ ਅਨੁਸਾਰ ਰਾਜਪੀਪਲਾ ਦੇ ਕਾਰਨੇਲੀਅਨ ਨੂੰ ਹੁੰਦੀ ਹੈ, ਅਕੀਕ ਦਾ ਅਸਲ ਰੰਗ ਨਿੱਖਰਦਾ ਹੈ, ਅਤੇ ਆਇਰਨ ਆਕਸਾਈਡ ਦੇ ਇੱਕਸਾਰ ਫੈਲਣ ਨਾਲ ਸੰਤਰੀ ਰੰਗ ਲਾਲ ਹੋ ਜਾਂਦਾ ਹੈ; ਫਿਰ ਪੱਥਰਾਂ ਨੂੰ ਤੋੜ ਕੇ ਆਕਾਰ ਦਿੱਤਾ ਜਾਂਦਾ ਹੈ, ਅਤੇ ਘਸਾਇਆ, ਛੇਕਿਆ ਅਤੇ ਚਮਕਾਇਆ ਜਾਂਦਾ ਹੈ। ਕੈਂਬੇ ਦੇ ਅਕੀਕ ਇੱਕ ਰਜਿਸਟਰਡ ਭੂਗੋਲਿਕ ਸੰਕੇਤ ਹਨ, ਅਤੇ ਮਿਲੇਨੀਅਮ ਪੋਸਟ ਦੇ ਇੱਕ ਲੇਖਕ ਅਨੁਸਾਰ ਖੰਭਾਤ ਸ਼ਾਇਦ ਭਾਰਤ ਦੀ ਇੱਕੋ-ਇੱਕ ਥਾਂ ਹੈ ਜਿੱਥੇ ਅਕੀਕ ਦੇ ਮਣਕੇ ਬਣਾਉਣ ਦੀ ਹੜੱਪਾਈ ਦਸਤਕਾਰੀ ਇੱਕ ਜਿਊਂਦੀ ਪਰੰਪਰਾ ਵਜੋਂ ਮਿਲਦੀ ਹੈ।",
    sd: "ڪيمبي جا عقيق نيم قيمتي عقيق آهن، يعني ڪيلسيڊني گروهه جو هڪ مائڪرو ڪرسٽلائن ڪوارٽز، جن تي گجرات جي آڻند ضلعي ۾ ڪيمبي، يعني کنڀات، ۾ ڪم ٿئي ٿو، جيڪو جواهر تراشيءَ جي دستڪاريءَ جو هڪ مرڪز آهي. ڪچي مال جا مکيه ذريعا ڀروچ ضلعي ۾ رتنپور ۽ گوري پير ٽڪريءَ جي ڀرپاسي واريون کاڻيون آهن، جن کي اڪثر راجپيپلا جا معدني ذخيرا سڏيو وڃي ٿو. گرم ڪرڻ، جنهن جي جي آءِ درخواست موجب راجپيپلا جي ڪارنيلين کي ضرورت آهي، عقيق جو اصل رنگ ظاهر ڪري ٿو، ۽ لوهه جي آڪسائيڊ جي برابر پکڙجڻ سان نارنگي رنگ ڳاڙهو ٿي وڃي ٿو؛ ان کان پوءِ پٿرن کي ٽڪي شڪل ڏني وڃي ٿي، گھسيو، سوراخ ڪيو ۽ چمڪايو وڃي ٿو. ڪيمبي جا عقيق هڪ رجسٽرڊ جاگرافيائي نشاني آهن، ۽ ملينيم پوسٽ جو هڪ ليکڪ کنڀات کي شايد ڀارت جي واحد جاءِ سڏي ٿو جتي عقيق جا موتي ٺاهڻ جي هڙپا جي دستڪاري هڪ جيئري روايت طور ملي ٿي.",
    ta: "கேம்பே அகேட் கற்கள், கால்செடனி வகையைச் சேர்ந்த நுண்படிக வெங்கச்சங்கல்லான, அரை விலைமதிப்புள்ள அகேட் கற்கள்; மணிக்கல் கைவினைத்திறனின் மையமான, குஜராத்தின் ஆனந்த் மாவட்டத்தில் உள்ள கேம்பேயில், அதாவது காம்பத்தில், இவற்றின் மீது வேலை செய்யப்படுகிறது. மூலப்பொருட்களின் முதன்மை ஆதாரங்கள், பரூச் மாவட்டத்தில் உள்ள ரத்தன்பூர், கோரி பீர் குன்று ஆகியவற்றைச் சுற்றியுள்ள சுரங்கங்கள்; இவை பெரும்பாலும் ராஜ்பிப்லா படிவுகள் என்று அழைக்கப்படுகின்றன. ராஜ்பிப்லா கார்னீலியனுக்குத் தேவை என்று ஜிஐ விண்ணப்பம் கூறும் சூடாக்குதல், அகேட்டின் உண்மையான நிறத்தை வெளிக்கொணர்கிறது; இரும்பு ஆக்சைடு சீராகப் பரவும்போது ஆரஞ்சு நிறம் சிவப்பாக மாறுகிறது; பின்னர் கற்கள் சீவப்பட்டு, அரைக்கப்பட்டு, துளையிடப்பட்டு, மெருகூட்டப்படுகின்றன. கேம்பே அகேட் கற்கள் பதிவு செய்யப்பட்ட ஒரு புவிசார் குறியீடு; அகேட் மணிகள் செய்யும் அரப்பா காலக் கைவினை ஒரு உயிருள்ள மரபாகக் காணப்படும் இந்தியாவின் ஒரே இடம் ஒருவேளை காம்பத்தாக இருக்கலாம் என்று மில்லினியம் போஸ்ட் கட்டுரையாளர் ஒருவர் கூறுகிறார்.",
    te: "కాంబే అగేట్లు అనేవి కాల్సెడొనీ వర్గానికి చెందిన సూక్ష్మ స్ఫటికాకార క్వార్ట్జ్ అయిన ఉపరత్నాలు; వీటిని రత్నాలను సానబెట్టే హస్తకళకు కేంద్రమైన, గుజరాత్‌లోని ఆనంద్ జిల్లాలో ఉన్న కాంబే, అంటే ఖంభాత్‌లో, తీర్చిదిద్దుతారు. ముడి పదార్థానికి ప్రధాన వనరులు భరూచ్ జిల్లాలోని రతన్‌పూర్, గోరీ పీర్ కొండ చుట్టుపక్కల గనులు; వీటిని తరచుగా రాజ్‌పిప్లా నిక్షేపాలు అని పిలుస్తారు. రాజ్‌పిప్లా కార్నీలియన్‌కు అవసరమని జీఐ దరఖాస్తు చెప్పే వేడి చేయడం వల్ల అగేట్ అసలు రంగు బయటపడుతుంది; ఐరన్ ఆక్సైడ్ సమానంగా వ్యాపించడంతో నారింజ రంగు ఎరుపుగా మారుతుంది; ఆ తర్వాత రాళ్లను చెక్కి ఆకారం ఇచ్చి, అరగదీసి, రంధ్రాలు చేసి, మెరుగుపెడతారు. కాంబే అగేట్లు ఒక నమోదైన భౌగోళిక గుర్తింపు; అగేట్ పూసల తయారీ అనే హరప్పా హస్తకళ సజీవ సంప్రదాయంగా కనిపించే భారతదేశంలోని బహుశా ఏకైక ప్రదేశం ఖంభాత్ అని మిలీనియం పోస్ట్ రచయిత ఒకరు పేర్కొన్నారు.",
    ur: "کیمبے کے عقیق نیم قیمتی عقیق ہیں، یعنی کیلسیڈنی گروہ کا ایک خرد قلمی کوارٹز، جن پر گجرات کے ضلع آنند میں کیمبے، یعنی کھمبات، میں کام ہوتا ہے، جو جواہر تراشی کی دستکاری کا ایک مرکز ہے۔ خام مال کے بنیادی ذرائع ضلع بھروچ میں رتن پور اور گوری پیر پہاڑی کے آس پاس کی کانیں ہیں، جنہیں اکثر راج پیپلا کے ذخائر کہا جاتا ہے۔ گرم کرنے سے، جس کی ضرورت جی آئی کی درخواست کے مطابق راج پیپلا کے کارنیلین کو ہوتی ہے، عقیق کا اصل رنگ نکھرتا ہے، اور لوہے کے آکسائیڈ کے یکساں طور پر پھیلنے سے نارنجی رنگ سرخ ہو جاتا ہے؛ اس کے بعد پتھروں کو چھیل کر شکل دی جاتی ہے، گھسا جاتا ہے، ان میں سوراخ کیے جاتے ہیں اور انہیں چمکایا جاتا ہے۔ کیمبے کے عقیق ایک رجسٹر شدہ جغرافیائی نشان ہے، اور ملینیم پوسٹ کا ایک لکھاری کھمبات کو شاید ہندوستان کا واحد مقام کہتا ہے جہاں عقیق کے منکے بنانے کی ہڑپائی دستکاری ایک زندہ روایت کے طور پر ملتی ہے۔"
  },
  "Kallakurichi Wood Carving": {
    gu: "કલ્લાકુરિચીની કાષ્ઠ કોતરણી",
    kn: "ಕಲ್ಲಕುರಿಚಿಯ ಮರದ ಕೆತ್ತನೆ",
    ks: "کالاکُرِچی لکڑی نقاشی",
    ml: "കള്ളക്കുറിച്ചി തടിയിലെ കൊത്തുപണി",
    mr: "कल्लाकुरिचीचे लाकडी कोरीवकाम",
    or: "କଲ୍ଲାକୁରିଚି କାଠ ଖୋଦେଇ",
    pa: "ਕੱਲਾਕੁਰਿਚੀ ਦੀ ਲੱਕੜ ਦੀ ਨੱਕਾਸ਼ੀ",
    sd: "ڪلاڪوريچيءَ جي ڪاٺ جي نقاشي",
    ta: "கள்ளக்குறிச்சி மரச் செதுக்குதல்",
    te: "కళ్లకురిచి చెక్క చెక్కడపు పని",
    ur: "کلاکوریچی کی لکڑی پر کندہ کاری"
  },
  "Kallakurichi wood carving, from Kallakurichi in Tamil Nadu.": {
    gu: "કલ્લાકુરિચીની કાષ્ઠ કોતરણી, તામિલનાડુના કલ્લાકુરિચીમાંથી.",
    kn: "ತಮಿಳುನಾಡಿನ ಕಲ್ಲಕುರಿಚಿಯಿಂದ ಬಂದ ಕಲ್ಲಕುರಿಚಿಯ ಮರದ ಕೆತ್ತನೆ.",
    ks: "کالاکُرِچی لکڑی نقاشی چھےٚ تامل ناڈو کِس کالاکُرِچی پؠٹھٕ۔",
    ml: "തമിഴ്നാട്ടിലെ കള്ളക്കുറിച്ചിയിൽനിന്നുള്ള കള്ളക്കുറിച്ചി തടിയിലെ കൊത്തുപണി.",
    mr: "कल्लाकुरिचीचे लाकडी कोरीवकाम, तामिळनाडूतील कल्लाकुरिची येथील.",
    or: "କଲ୍ଲାକୁରିଚି କାଠ ଖୋଦେଇ, ତାମିଲନାଡୁର କଲ୍ଲାକୁରିଚିରୁ।",
    pa: "ਕੱਲਾਕੁਰਿਚੀ ਦੀ ਲੱਕੜ ਦੀ ਨੱਕਾਸ਼ੀ, ਤਾਮਿਲਨਾਡੂ ਦੇ ਕੱਲਾਕੁਰਿਚੀ ਤੋਂ।",
    sd: "ڪلاڪوريچيءَ جي ڪاٺ جي نقاشي، تامل ناڊو جي ڪلاڪوريچيءَ مان.",
    ta: "கள்ளக்குறிச்சி மரச் செதுக்குதல், தமிழ்நாட்டின் கள்ளக்குறிச்சியிலிருந்து.",
    te: "కళ్లకురిచి చెక్క చెక్కడపు పని తమిళనాడులోని కళ్లకురిచికి చెందినది.",
    ur: "کلاکوریچی کی لکڑی پر کندہ کاری، تامل ناڈو کے کلاکوریچی سے۔"
  },
  "Khatamband": {
    gu: "ખતમબંદ",
    kn: "ಖತಂಬಂದ್",
    ks: "ختم بند",
    ml: "ഖതംബന്ദ്",
    mr: "खतमबंद",
    or: "ଖତମବନ୍ଦ",
    pa: "ਖ਼ਤਮਬੰਦ",
    sd: "خاتم بند",
    ta: "கத்தம்பந்த்",
    te: "ఖతంబంద్",
    ur: "خاتم بند"
  },
  "Khatamband, the geometric wooden ceilings of Srinagar, Jammu and Kashmir.": {
    gu: "ખતમબંદ, શ્રીનગર, જમ્મુ અને કાશ્મીરની લાકડાની ભૌમિતિક છતો.",
    kn: "ಖತಂಬಂದ್, ಜಮ್ಮು ಮತ್ತು ಕಾಶ್ಮೀರದ ಶ್ರೀನಗರದ ಜ್ಯಾಮಿತೀಯ ಮರದ ಒಳಚಾವಣಿಗಳು.",
    ks: "ختم بند چھِ جموں و کشمیرٕکِس سِریٖنَگَر ہٕنٛدؠ ہندسی لکڑی چھت۔",
    ml: "ഖതംബന്ദ്, ജമ്മു-കാശ്മീരിലെ ശ്രീനഗറിലുള്ള ജ്യാമിതീയ രൂപങ്ങളുള്ള തടിമച്ചുകൾ.",
    mr: "खतमबंद, श्रीनगर, जम्मू व काश्मीर येथील भौमितिक लाकडी छते.",
    or: "ଖତମବନ୍ଦ, ଶ୍ରୀନଗର, ଜମ୍ମୁ ଓ କାଶ୍ମୀରର ଜ୍ୟାମିତିକ କାଠ ଛାତ।",
    pa: "ਖ਼ਤਮਬੰਦ, ਜੰਮੂ ਅਤੇ ਕਸ਼ਮੀਰ ਦੇ ਸ੍ਰੀਨਗਰ ਦੀਆਂ ਲੱਕੜ ਦੀਆਂ ਜਿਆਮਿਤਿਕ ਅੰਦਰੂਨੀ ਛੱਤਾਂ।",
    sd: "خاتم بند، سرينگر، جمون ۽ ڪشمير جون ڪاٺ جون جاميٽريائي ڇتيون.",
    ta: "கத்தம்பந்த்: ஜம்மு–காஷ்மீரின் ஸ்ரீநகருக்குரிய வடிவியல் மர உட்கூரைகள்.",
    te: "ఖతంబంద్ అనేవి జమ్మూ మరియు కాశ్మీరులోని శ్రీనగర్‌కు చెందిన జ్యామితీయ చెక్క పైకప్పులు.",
    ur: "خاتم بند، سرینگر، جموں و کشمیر کی لکڑی کی ہندسی چھتیں۔"
  },
  "Udayagiri Wooden Cutlery": {
    gu: "ઉદયગિરિની લાકડાની કટલરી",
    kn: "ಉದಯಗಿರಿಯ ಮರದ ಕಟ್ಲರಿ",
    ks: "اُدے گِری لکڑی کٹلری",
    ml: "ഉദയഗിരി തടി തീൻമേശോപകരണങ്ങൾ",
    mr: "उदयगिरीची लाकडी कटलरी",
    or: "ଉଦୟଗିରି କାଠ କଟଲେରି",
    pa: "ਉਦੈਗਿਰੀ ਦੀ ਲੱਕੜ ਦੀ ਕਟਲਰੀ",
    sd: "ادياگريءَ جي ڪاٺ جي ڪٽلري",
    ta: "உதயகிரி மர உணவுக் கருவிகள்",
    te: "ఉదయగిరి చెక్క కట్లరీ",
    ur: "ادے گری کی لکڑی کی کٹلری"
  },
  "Udayagiri wooden cutlery is finely carved spoons, forks, knives and bowls, as useful as it is decorative, made from wood of the Durgampalli hills near the town. Its pieces are recognised by their Persian motifs of vines and floral designs. An Udayagiri artisan told the Centre that its carvers prepare about 200 designs. Once a craft of men, it is now designed and developed mostly by women. It is a registered geographical indication, under application number 522.": {
    gu: "ઉદયગિરિની લાકડાની કટલરી એટલે બારીક કોતરેલી ચમચીઓ, કાંટા, છરીઓ અને વાટકા, જે જેટલી ઉપયોગી છે તેટલી જ સુશોભનરૂપ પણ છે, અને જે નગરની નજીકની દુર્ગમપલ્લી ટેકરીઓના લાકડામાંથી બનાવવામાં આવે છે. તેની કૃતિઓ વેલો અને ફૂલવાળી ડિઝાઇનોના ફારસી મોટિફથી ઓળખાય છે. ઉદયગિરિના એક કારીગરે કેન્દ્રને જણાવ્યું કે તેના કોતરણીકારો આશરે 200 ડિઝાઇનો તૈયાર કરે છે. એક સમયે પુરુષોની હસ્તકલા રહેલી આ કટલરી હવે મોટે ભાગે સ્ત્રીઓ દ્વારા ડિઝાઇન અને વિકસિત કરવામાં આવે છે. તે અરજી ક્રમાંક 522 હેઠળ એક નોંધાયેલ ભૌગોલિક સંકેત છે.",
    kn: "ಉದಯಗಿರಿಯ ಮರದ ಕಟ್ಲರಿ ಎಂದರೆ, ಪಟ್ಟಣದ ಬಳಿಯ ದುರ್ಗಂಪಲ್ಲಿ ಬೆಟ್ಟಗಳ ಮರದಿಂದ ತಯಾರಿಸಿದ, ನಾಜೂಕಾಗಿ ಕೆತ್ತಿದ ಚಮಚಗಳು, ಫೋರ್ಕ್‌ಗಳು, ಚಾಕುಗಳು ಮತ್ತು ಬಟ್ಟಲುಗಳು; ಇವು ಎಷ್ಟು ಉಪಯುಕ್ತವೋ ಅಷ್ಟೇ ಅಲಂಕಾರಿಕವೂ ಹೌದು. ಇದರ ಕೃತಿಗಳನ್ನು ಬಳ್ಳಿಗಳು ಮತ್ತು ಹೂವಿನ ವಿನ್ಯಾಸಗಳ ಪರ್ಷಿಯನ್ ಚಿತ್ತಾರಗಳಿಂದ ಗುರುತಿಸಲಾಗುತ್ತದೆ. ಇದರ ಕೆತ್ತನೆಗಾರರು ಸುಮಾರು 200 ವಿನ್ಯಾಸಗಳನ್ನು ಸಿದ್ಧಪಡಿಸುತ್ತಾರೆ ಎಂದು ಉದಯಗಿರಿಯ ಒಬ್ಬ ಕುಶಲಕರ್ಮಿ ಕೇಂದ್ರಕ್ಕೆ ತಿಳಿಸಿದರು. ಹಿಂದೆ ಪುರುಷರ ಕರಕುಶಲ ಕಲೆಯಾಗಿದ್ದ ಇದನ್ನು ಈಗ ಹೆಚ್ಚಾಗಿ ಮಹಿಳೆಯರು ವಿನ್ಯಾಸಗೊಳಿಸಿ ಅಭಿವೃದ್ಧಿಪಡಿಸುತ್ತಾರೆ. ಇದು ಅರ್ಜಿ ಸಂಖ್ಯೆ 522ರ ಅಡಿಯಲ್ಲಿ ಒಂದು ನೋಂದಾಯಿತ ಭೌಗೋಳಿಕ ಸೂಚಕ.",
    ks: "اُدے گِری لکڑی کٹلری منٛز چھِ باریکی سان تراشنہٕ آمٕتؠ چمچہٕ، کانٹہٕ، چھُرہٕ تہٕ پیالہٕ، یِم کارآمد تہِ چھِ تہٕ آرٲیشی تہِ، تہٕ یِم قصبس نزدیک دُرگم پلی پہاڑن ہٕنٛزِ لکڑی منٛزٕ بناونہٕ یِوان چھِ۔ امِکؠ فن پارہٕ چھِ بیلن تہٕ پوشہٕ دار ڈیزائنن وٲلین فارسی نمونن سٟتؠ پہچاننہٕ یِوان۔ اُدے گِری منٛز أکؠ دستکارن وون مرکزس زِ امِکؠ تراشن وٲلؠ چھِ تقریباً 200 ڈیزائن تیار کران۔ یہِ دستکٲری ٲس اکہِ وِزِ مَردن ہٕنٛز، مگر اَز چھِ امِچ ڈیزائن سازی تہٕ ترقی زیٛادٕ تر زنانہٕ کران۔ یہِ چھےٚ درخواست نمبر 522 تحت اکھ رجسٹر کرنہٕ آمُت جغرافیٲیی نشانہٕ۔",
    ml: "ഉദയഗിരി തടി തീൻമേശോപകരണങ്ങൾ എന്നാൽ, അലങ്കാരത്തിനെന്നപോലെതന്നെ ഉപയോഗത്തിനും ഉതകുന്ന, സൂക്ഷ്മമായി കൊത്തിയെടുത്ത സ്പൂണുകൾ, ഫോർക്കുകൾ, കത്തികൾ, കിണ്ണങ്ങൾ എന്നിവയാണ്; പട്ടണത്തിനു സമീപമുള്ള ദുർഗംപള്ളി കുന്നുകളിലെ തടിയിൽനിന്നാണ് ഇവ നിർമിക്കുന്നത്. വള്ളികളുടെയും പുഷ്പ ഡിസൈനുകളുടെയും പേർഷ്യൻ മോട്ടിഫുകളാൽ ഇതിലെ സൃഷ്ടികൾ തിരിച്ചറിയപ്പെടുന്നു. ഇതിലെ കൊത്തുപണിക്കാർ ഏകദേശം 200 ഡിസൈനുകൾ തയ്യാറാക്കുന്നുണ്ടെന്ന് ഉദയഗിരിയിലെ കരകൗശല കലാകാരന്മാരിൽ ഒരാൾ കേന്ദ്രത്തോടു പറഞ്ഞു. ഒരുകാലത്ത് പുരുഷന്മാരുടെ കരകൗശലമായിരുന്ന ഇത് ഇപ്പോൾ കൂടുതലും സ്ത്രീകളാണ് രൂപകൽപന ചെയ്യുന്നതും വികസിപ്പിക്കുന്നതും. അപേക്ഷാ നമ്പർ 522 പ്രകാരം രജിസ്റ്റർ ചെയ്ത ഒരു ഭൗമസൂചികയാണിത്.",
    mr: "उदयगिरीची लाकडी कटलरी म्हणजे बारकाईने कोरलेले चमचे, काटे, सुऱ्या आणि वाडगे; ती जितकी उपयोगी, तितकीच सजावटीची आहे, आणि ती शहराजवळच्या दुर्गमपल्ली टेकड्यांतील लाकडापासून बनवली जाते. तिच्या वस्तू वेली आणि फुलांच्या डिझाइनच्या फारसी आकृतिबंधांवरून ओळखल्या जातात. उदयगिरीच्या एका कारागिराने केंद्राला सांगितले की तिचे कोरीवकाम करणारे सुमारे 200 डिझाइन तयार करतात. एकेकाळी पुरुषांची हस्तकला असलेली ही कटलरी आता बहुतांशी स्त्रिया डिझाइन आणि विकसित करतात. अर्ज क्रमांक 522 अंतर्गत तिची भौगोलिक मानांकन म्हणून नोंदणी झाली आहे.",
    or: "ଉଦୟଗିରି କାଠ କଟଲେରି ହେଉଛି ସୂକ୍ଷ୍ମ ଭାବେ ଖୋଦିତ ଚାମଚ, କଣ୍ଟା, ଛୁରୀ ଓ ବାଟି, ଯେତିକି ଉପଯୋଗୀ ସେତିକି ସାଜସଜ୍ଜାମୂଳକ, ଯାହା ସହର ନିକଟସ୍ଥ ଦୁର୍ଗମପଲ୍ଲି ପାହାଡ଼ର କାଠରୁ ତିଆରି ହୁଏ। ଏହାର କୃତିଗୁଡ଼ିକ ଲତା ଓ ଫୁଲର ପାରସ୍ୟ ମୋଟିଫ ଦ୍ୱାରା ଚିହ୍ନାଯାଏ। ଉଦୟଗିରିର ଜଣେ କାରିଗର କେନ୍ଦ୍ରକୁ କହିଥିଲେ ଯେ ଏହାର ଖୋଦେଇକାରମାନେ ପ୍ରାୟ 200ଟି ଡିଜାଇନ୍ ପ୍ରସ୍ତୁତ କରନ୍ତି। ଏକଦା ପୁରୁଷଙ୍କ କାରୁଶିଳ୍ପ ଥିବା ଏହା ବର୍ତ୍ତମାନ ଅଧିକାଂଶତଃ ମହିଳାମାନଙ୍କ ଦ୍ୱାରା ଡିଜାଇନ୍ ଓ ବିକଶିତ ହୁଏ। ଏହା ଆବେଦନ ସଂଖ୍ୟା 522 ଅଧୀନରେ ଏକ ପଞ୍ଜୀକୃତ ଭୌଗୋଳିକ ସୂଚକ।",
    pa: "ਉਦੈਗਿਰੀ ਦੀ ਲੱਕੜ ਦੀ ਕਟਲਰੀ ਵਿੱਚ ਬਾਰੀਕੀ ਨਾਲ ਤਰਾਸ਼ੇ ਚਮਚੇ, ਕਾਂਟੇ, ਛੁਰੀਆਂ ਅਤੇ ਕਟੋਰੇ ਆਉਂਦੇ ਹਨ, ਜੋ ਜਿੰਨੇ ਉਪਯੋਗੀ ਹਨ ਓਨੇ ਹੀ ਸਜਾਵਟੀ ਵੀ, ਅਤੇ ਜੋ ਕਸਬੇ ਦੇ ਨੇੜੇ ਦੀਆਂ ਦੁਰਗਮਪੱਲੀ ਪਹਾੜੀਆਂ ਦੀ ਲੱਕੜ ਤੋਂ ਬਣਾਏ ਜਾਂਦੇ ਹਨ। ਇਸ ਦੀਆਂ ਕਿਰਤਾਂ ਵੇਲਾਂ ਅਤੇ ਫੁੱਲਦਾਰ ਡਿਜ਼ਾਈਨਾਂ ਵਾਲੇ ਫ਼ਾਰਸੀ ਮੋਟਿਫ਼ਾਂ ਤੋਂ ਪਛਾਣੀਆਂ ਜਾਂਦੀਆਂ ਹਨ। ਉਦੈਗਿਰੀ ਦੇ ਇੱਕ ਕਾਰੀਗਰ ਨੇ ਕੇਂਦਰ ਨੂੰ ਦੱਸਿਆ ਕਿ ਇਸ ਦੇ ਤਰਾਸ਼ਕਾਰ ਲਗਭਗ 200 ਡਿਜ਼ਾਈਨ ਤਿਆਰ ਕਰਦੇ ਹਨ। ਕਦੇ ਮਰਦਾਂ ਦੀ ਦਸਤਕਾਰੀ ਰਹੀ ਇਹ ਕਲਾ ਹੁਣ ਜ਼ਿਆਦਾਤਰ ਔਰਤਾਂ ਡਿਜ਼ਾਈਨ ਅਤੇ ਵਿਕਸਿਤ ਕਰਦੀਆਂ ਹਨ। ਇਹ ਅਰਜ਼ੀ ਨੰਬਰ 522 ਅਧੀਨ ਇੱਕ ਰਜਿਸਟਰਡ ਭੂਗੋਲਿਕ ਸੰਕੇਤ ਹੈ।",
    sd: "ادياگريءَ جي ڪاٺ جي ڪٽلري ۾ باريڪيءَ سان گھڙيل چمچا، ڪانٽا، ڇريون ۽ پيالا شامل آهن، جيڪي جيترا ڪارائتا آهن اوترا ئي سينگار وارا به، ۽ جيڪي شهر جي ويجھو درگمپلي ٽڪرين جي ڪاٺ مان ٺاهيا وڃن ٿا. ان جون شيون ولين ۽ گلن وارن ڊيزائنن جي فارسي نقشن مان سڃاتيون وڃن ٿيون. ادياگريءَ جي هڪ ڪاريگر مرڪز کي ٻڌايو ته ان جا نقاش لڳ ڀڳ 200 ڊيزائن تيار ڪن ٿا. ڪڏهن اها مردن جي دستڪاري هئي، پر هاڻي ان جي ڊيزائن ۽ واڌارو گھڻو ڪري عورتون ڪن ٿيون. اها درخواست نمبر 522 تحت هڪ رجسٽرڊ جاگرافيائي نشاني آهي.",
    ta: "உதயகிரி மர உணவுக் கருவிகள் என்பவை, அலங்காரமானவை போலவே பயனுள்ளவையுமான, நுட்பமாகச் செதுக்கப்பட்ட கரண்டிகள், முள்கரண்டிகள், கத்திகள், கிண்ணங்கள்; இவை அந்நகருக்கு அருகிலுள்ள துர்கம்பள்ளி மலைகளின் மரத்திலிருந்து செய்யப்படுகின்றன. கொடிகளும் மலர் வடிவமைப்புகளும் கொண்ட பாரசீக அலங்கார உருவங்களால் இதன் படைப்புகள் அடையாளம் காணப்படுகின்றன. இதன் செதுக்குநர்கள் சுமார் 200 வடிவமைப்புகளைத் தயாரிக்கின்றனர் என்று உதயகிரியைச் சேர்ந்த ஒரு கைவினைஞர் மையத்திடம் கூறினார். ஒரு காலத்தில் ஆண்களின் கைவினையாக இருந்த இது, இப்போது பெரும்பாலும் பெண்களால் வடிவமைக்கப்பட்டு மேம்படுத்தப்படுகிறது. இது விண்ணப்ப எண் 522-இன் கீழ் பதிவு செய்யப்பட்ட ஒரு புவிசார் குறியீடு.",
    te: "ఉదయగిరి చెక్క కట్లరీ అంటే సూక్ష్మంగా చెక్కిన చెంచాలు, ఫోర్కులు, కత్తులు, గిన్నెలు; ఇవి ఎంత ఉపయోగకరమో అంతే అలంకారప్రాయం; పట్టణానికి సమీపంలోని దుర్గంపల్లి కొండల కలపతో వీటిని తయారు చేస్తారు. తీగలు, పూల డిజైన్లతో కూడిన పర్షియన్ మోటిఫ్‌ల ద్వారా వీటిని గుర్తించవచ్చు. దీనిని చెక్కేవారు సుమారు 200 డిజైన్లను సిద్ధం చేస్తారని ఉదయగిరి హస్తకళాకారులలో ఒకరు కేంద్రానికి చెప్పారు. ఒకప్పుడు పురుషుల హస్తకళ అయిన దీనిని ఇప్పుడు ఎక్కువగా మహిళలే రూపొందించి, అభివృద్ధి చేస్తున్నారు. ఇది దరఖాస్తు సంఖ్య 522 కింద నమోదైన భౌగోళిక గుర్తింపు.",
    ur: "ادے گری کی لکڑی کی کٹلری میں باریکی سے تراشے گئے چمچ، کانٹے، چھریاں اور پیالے شامل ہیں، جو جتنے کارآمد ہیں اتنے ہی آرائشی بھی، اور جو قصبے کے قریب درگم پلی کی پہاڑیوں کی لکڑی سے بنائے جاتے ہیں۔ اس کے فن پارے بیلوں اور پھول دار ڈیزائنوں والے فارسی نقوش سے پہچانے جاتے ہیں۔ ادے گری کے ایک کاریگر نے مرکز کو بتایا کہ اسے تراشنے والے کاریگر تقریباً 200 ڈیزائن تیار کرتے ہیں۔ کبھی مردوں کی دستکاری رہنے والا یہ کام اب زیادہ تر خواتین ڈیزائن اور تیار کرتی ہیں۔ یہ درخواست نمبر 522 کے تحت ایک رجسٹر شدہ جغرافیائی نشان ہے۔"
  },
  "Delhi Wood Carving": {
    gu: "દિલ્હીની કાષ્ઠ કોતરણી",
    kn: "ದೆಹಲಿಯ ಮರದ ಕೆತ್ತನೆ",
    ks: "دہلی لکڑی نقاشی",
    ml: "ഡൽഹി തടിയിലെ കൊത്തുപണി",
    mr: "दिल्लीचे लाकडी कोरीवकाम",
    or: "ଦିଲ୍ଲୀ କାଠ ଖୋଦେଇ",
    pa: "ਦਿੱਲੀ ਦੀ ਲੱਕੜ ਦੀ ਨੱਕਾਸ਼ੀ",
    sd: "دهليءَ جي ڪاٺ جي نقاشي",
    ta: "தில்லி மரச் செதுக்குதல்",
    te: "ఢిల్లీ చెక్క చెక్కడపు పని",
    ur: "دہلی کی لکڑی پر کندہ کاری"
  },
  "Odisha Wood Carving": {
    gu: "ઓડિશાની કાષ્ઠ કોતરણી",
    kn: "ಒಡಿಶಾದ ಮರದ ಕೆತ್ತನೆ",
    ks: "اوڈِشا لکڑی نقاشی",
    ml: "ഒഡീഷ തടിയിലെ കൊത്തുപണി",
    mr: "ओडिशाचे लाकडी कोरीवकाम",
    or: "ଓଡ଼ିଶା କାଠ ଖୋଦେଇ",
    pa: "ਓਡੀਸ਼ਾ ਦੀ ਲੱਕੜ ਦੀ ਨੱਕਾਸ਼ੀ",
    sd: "اوڙيشا جي ڪاٺ جي نقاشي",
    ta: "ஒடிசா மரச் செதுக்குதல்",
    te: "ఒడిషా చెక్క చెక్కడపు పని",
    ur: "اوڈیشہ کی لکڑی پر کندہ کاری"
  },
  "India": {
    gu: "ભારત",
    kn: "ಭಾರತ",
    ks: "ہندوستان",
    ml: "ഇന്ത്യ",
    mr: "भारत",
    or: "ଭାରତ",
    pa: "ਭਾਰਤ",
    sd: "ڀارت",
    ta: "இந்தியா",
    te: "భారతదేశం",
    ur: "ہندوستان"
  },
  "Rajasthan": {
    gu: "રાજસ્થાન",
    kn: "ರಾಜಾಸ್ತಾನ",
    ks: "راجستھان",
    ml: "രാജസ്ഥാൻ",
    mr: "राजस्थान",
    or: "ରାଜସ୍ଥାନ",
    pa: "ਰਾਜਸਥਾਨ",
    sd: "راجسٿان",
    ta: "ராஜஸ்தான்",
    te: "రాజస్థాన్",
    ur: "راجستھان"
  },
  "Gujarat": {
    gu: "ગુજરાત",
    kn: "ಗುಜರಾತ್",
    ks: "گُجرات",
    ml: "ഗുജറാത്ത്",
    mr: "गुजरात",
    or: "ଗୁଜରାଟ",
    pa: "ਗੁਜਰਾਤ",
    sd: "گجرات",
    ta: "குஜராத்",
    te: "గుజరాత్",
    ur: "گجرات"
  },
  "Andhra Pradesh": {
    gu: "આંધ્રપ્રદેશ",
    kn: "ಆಂಧ್ರ ಪ್ರದೇಶ",
    ks: "آندھرا پردیش",
    ml: "ആന്ധ്രാപ്രദേശ്",
    mr: "आंध्र प्रदेश",
    or: "ଆନ୍ଧ୍ରପ୍ରଦେଶ",
    pa: "ਆਂਧਰ ਪ੍ਰਦੇਸ਼",
    sd: "آنڌر پرديش",
    ta: "ஆந்திரப் பிரதேசம்",
    te: "ఆంధ్రప్రదేశ్",
    ur: "آندھرا پردیش"
  },
  "Uttar Pradesh": {
    gu: "ઉત્તરપ્રદેશ",
    kn: "ಉತ್ತರ ಪ್ರದೇಶ",
    ks: "اُتر پردیش",
    ml: "ഉത്തർപ്രദേശ്",
    mr: "उत्तर प्रदेश",
    or: "ଉତ୍ତର ପ୍ରଦେଶ",
    pa: "ਉੱਤਰ ਪ੍ਰਦੇਸ਼",
    sd: "اتر پرديش",
    ta: "உத்தரப்பிரதேசம்",
    te: "ఉత్తర ప్రదేశ్",
    ur: "اتر پردیش"
  },
  "Uttarakhand": {
    gu: "ઉત્તરાખંડ",
    kn: "ಉತ್ತರಾಖಂಡ",
    ks: "اُتراکھنڈ",
    ml: "ഉത്തരാഖണ്ഡ്",
    mr: "उत्तराखंड",
    or: "ଉତ୍ତରାଖଣ୍ଡ",
    pa: "ਉਤਰਾਖੰਡ",
    sd: "اتراکنڊ",
    ta: "உத்தரகாண்ட்",
    te: "ఉత్తరాఖండ్",
    ur: "اتراکھنڈ"
  },
  "Tripura": {
    gu: "ત્રિપુરા",
    kn: "ತ್ರಿಪುರ",
    ks: "تری پورہ",
    ml: "ത്രിപുര",
    mr: "त्रिपुरा",
    or: "ତ୍ରିପୁରା",
    pa: "ਤ੍ਰਿਪੁਰਾ",
    sd: "تريپورا",
    ta: "திரிபுரா",
    te: "త్రిపుర",
    ur: "تریپورہ"
  },
  "West Bengal": {
    gu: "પશ્ચિમ બંગાળ",
    kn: "ಪಶ್ಚಿಮ ಬಂಗಾಳ",
    ks: "مغربی بنگال",
    ml: "പശ്ചിമ ബംഗാൾ",
    mr: "पश्चिम बंगाल",
    or: "ପଶ୍ଚିମବଙ୍ଗ",
    pa: "ਪੱਛਮੀ ਬੰਗਾਲ",
    sd: "اولهه بنگال",
    ta: "மேற்கு வங்காளம்",
    te: "పశ్చిమ బెంగాల్",
    ur: "مغربی بنگال"
  },
  "Odisha": {
    gu: "ઓડિશા",
    kn: "ಒಡಿಶಾ",
    ks: "اوڈِشا",
    ml: "ഒഡീഷ",
    mr: "ओडिशा",
    or: "ଓଡ଼ିଶା",
    pa: "ਓਡੀਸ਼ਾ",
    sd: "اوڙيشا",
    ta: "ஒடிசா",
    te: "ఒడిషా",
    ur: "اوڈیشہ"
  },
  "Tamil Nadu": {
    gu: "તામિલનાડુ",
    kn: "ತಮಿಳುನಾಡು",
    ks: "تامل ناڈو",
    ml: "തമിഴ്നാട്",
    mr: "तामिळनाडू",
    or: "ତାମିଲନାଡୁ",
    pa: "ਤਾਮਿਲਨਾਡੂ",
    sd: "تامل ناڊو",
    ta: "தமிழ்நாடு",
    te: "తమిళనాడు",
    ur: "تامل ناڈو"
  },
  "Karnataka": {
    gu: "કર્ણાટક",
    kn: "ಕರ್ನಾಟಕ",
    ks: "کرناٹک",
    ml: "കർണ്ണാടക",
    mr: "कर्नाटक",
    or: "କର୍ଣ୍ଣାଟକ",
    pa: "ਕਰਨਾਟਕ",
    sd: "ڪرناٽڪ",
    ta: "கர்நாடகம்",
    te: "కర్నాటక",
    ur: "کرناٹک"
  },
  "Meghalaya": {
    gu: "મેઘાલય",
    kn: "ಮೇಘಾಲಯ",
    ks: "میگھالیہ",
    ml: "മേഘാലയ",
    mr: "मेघालय",
    or: "ମେଘାଳୟ",
    pa: "ਮੇਘਾਲਯ",
    sd: "ميگھاليه",
    ta: "மேகாலயா",
    te: "మేఘాలయ",
    ur: "میگھالیہ"
  },
  "Jammu and Kashmir": {
    gu: "જમ્મુ અને કાશ્મીર",
    kn: "ಜಮ್ಮು ಮತ್ತು ಕಾಶ್ಮೀರ",
    ks: "جموں و کشمیر",
    ml: "ജമ്മു-കാശ്മീർ",
    mr: "जम्मू व काश्मीर",
    or: "ଜମ୍ମୁ ଓ କାଶ୍ମୀର",
    pa: "ਜੰਮੂ ਅਤੇ ਕਸ਼ਮੀਰ",
    sd: "جمون ۽ ڪشمير",
    ta: "ஜம்மு–காஷ்மீர்",
    te: "జమ్మూ మరియు కాశ్మీరు",
    ur: "جموں و کشمیر"
  },
  "Delhi": {
    gu: "દિલ્હી",
    kn: "ದೆಹಲಿ",
    ks: "دہلی",
    ml: "ഡൽഹി",
    mr: "दिल्ली",
    or: "ଦିଲ୍ଲୀ",
    pa: "ਦਿੱਲੀ",
    sd: "دهلي",
    ta: "தில்லி",
    te: "ఢిల్లీ",
    ur: "دہلی"
  },
  "Jaipur": {
    gu: "જયપુર",
    kn: "ಜೈಪುರ",
    ks: "جے پوٗر",
    ml: "ജയ്പൂർ",
    mr: "जयपूर",
    or: "ଜୟପୁର",
    pa: "ਜੈਪੁਰ",
    sd: "جئپور",
    ta: "ஜெய்ப்பூர்",
    te: "జైపూర్",
    ur: "جے پور"
  },
  "Kachchh": {
    gu: "કચ્છ",
    kn: "ಕಚ್",
    ks: "کَچھ",
    ml: "കച്ച്",
    mr: "कच्छ",
    or: "କଚ୍ଛ",
    pa: "ਕੱਛ",
    sd: "ڪڇ",
    ta: "கட்ச்",
    te: "కచ్",
    ur: "کچھ"
  },
  "Krishna": {
    gu: "કૃષ્ણા",
    kn: "ಕೃಷ್ಣಾ",
    ks: "کرِٛشنا",
    ml: "കൃഷ്ണ",
    mr: "कृष्णा",
    or: "କୃଷ୍ଣା",
    pa: "ਕ੍ਰਿਸ਼ਨਾ",
    sd: "ڪرشنا",
    ta: "கிருஷ்ணா",
    te: "కృష్ణా",
    ur: "کرشنا"
  },
  "Bareilly": {
    gu: "બરેલી",
    kn: "ಬರೇಲಿ",
    ks: "بریلی",
    ml: "ബറേലി",
    mr: "बरेली",
    or: "ବରେଲି",
    pa: "ਬਰੇਲੀ",
    sd: "بريلي",
    ta: "பரேலி",
    te: "బరేలీ",
    ur: "بریلی"
  },
  "West Tripura": {
    gu: "પશ્ચિમ ત્રિપુરા",
    kn: "ಪಶ್ಚಿಮ ತ್ರಿಪುರ",
    ks: "مغربی تری پورہ",
    ml: "പശ്ചിമ ത്രിപുര",
    mr: "पश्चिम त्रिपुरा",
    or: "ପଶ୍ଚିମ ତ୍ରିପୁରା",
    pa: "ਪੱਛਮੀ ਤ੍ਰਿਪੁਰਾ",
    sd: "اولهه تريپورا",
    ta: "மேற்கு திரிபுரா",
    te: "పశ్చిమ త్రిపుర",
    ur: "مغربی تریپورہ"
  },
  "Azamgarh": {
    gu: "આઝમગઢ",
    kn: "ಅಜಂಗಢ",
    ks: "اعظم گڑھ",
    ml: "അസംഗഢ്",
    mr: "आझमगढ",
    or: "ଆଜମଗଡ଼",
    pa: "ਆਜ਼ਮਗੜ੍ਹ",
    sd: "اعظم ڳڙهه",
    ta: "ஆசம்கர்",
    te: "అజంగఢ్",
    ur: "اعظم گڑھ"
  },
  "Nadia": {
    gu: "નદિયા",
    kn: "ನಾಡಿಯಾ",
    ks: "ندیا",
    ml: "നാദിയ",
    mr: "नदिया",
    or: "ନଦିଆ",
    pa: "ਨਾਦੀਆ",
    sd: "نديا",
    ta: "நதியா",
    te: "నదియా",
    ur: "ندیا"
  },
  "Agra": {
    gu: "આગ્રા",
    kn: "ಆಗ್ರಾ",
    ks: "آگرہ",
    ml: "ആഗ്ര",
    mr: "आग्रा",
    or: "ଆଗ୍ରା",
    pa: "ਆਗਰਾ",
    sd: "آگرو",
    ta: "ஆக்ரா",
    te: "ఆగ్రా",
    ur: "آگرہ"
  },
  "Varanasi": {
    gu: "વારાણસી",
    kn: "ವಾರಾಣಸಿ",
    ks: "وارانسی",
    ml: "വാരാണസി",
    mr: "वाराणसी",
    or: "ବାରାଣସୀ",
    pa: "ਵਾਰਾਣਸੀ",
    sd: "واراناسي",
    ta: "வாரணாசி",
    te: "వారణాసి",
    ur: "وارانسی"
  },
  "Kanchipuram": {
    gu: "કાંચીપુરમ",
    kn: "ಕಾಂಚೀಪುರಂ",
    ks: "کانٛچی پُرم",
    ml: "കാഞ്ചീപുരം",
    mr: "कांचीपुरम",
    or: "କାଞ୍ଚିପୁରମ",
    pa: "ਕਾਂਚੀਪੁਰਮ",
    sd: "ڪانچيپورم",
    ta: "காஞ்சிபுரம்",
    te: "కాంచీపురం",
    ur: "کانچی پورم"
  },
  "Mysuru": {
    gu: "મૈસૂરુ",
    kn: "ಮೈಸೂರು",
    ks: "میسوٗر",
    ml: "മൈസൂരു",
    mr: "म्हैसूर",
    or: "ମହୀଶୂର",
    pa: "ਮੈਸੂਰੂ",
    sd: "ميسورو",
    ta: "மைசூரு",
    te: "మైసూరు",
    ur: "میسور"
  },
  "West Khasi Hills": {
    gu: "પશ્ચિમ ખાસી હિલ્સ",
    kn: "ಪಶ್ಚಿಮ ಖಾಸಿ ಬೆಟ್ಟಗಳು",
    ks: "مغربی کھاسی ہِلٕز",
    ml: "പശ്ചിമ ഖാസി ഹിൽസ്",
    mr: "पश्चिम खासी हिल्स",
    or: "ପଶ୍ଚିମ ଖାସି ହିଲ୍ସ",
    pa: "ਪੱਛਮੀ ਖਾਸੀ ਹਿਲਜ਼",
    sd: "اولهه کاسي هلز",
    ta: "மேற்கு காசி மலை",
    te: "పశ్చిమ ఖాసీ హిల్స్",
    ur: "مغربی کھاسی ہلز"
  },
  "Anand": {
    gu: "આણંદ",
    kn: "ಆನಂದ್",
    ks: "آنَنٛد",
    ml: "ആനന്ദ്",
    mr: "आणंद",
    or: "ଆନନ୍ଦ",
    pa: "ਆਣੰਦ",
    sd: "آڻند",
    ta: "ஆனந்த்",
    te: "ఆనంద్",
    ur: "آنند"
  },
  "Kallakurichi": {
    gu: "કલ્લાકુરિચી",
    kn: "ಕಲ್ಲಕುರಿಚಿ",
    ks: "کالاکُرِچی",
    ml: "കള്ളക്കുറിച്ചി",
    mr: "कल्लाकुरिची",
    or: "କଲ୍ଲାକୁରିଚି",
    pa: "ਕੱਲਾਕੁਰਿਚੀ",
    sd: "ڪلاڪوريچي",
    ta: "கள்ளக்குறிச்சி",
    te: "కళ్లకురిచి",
    ur: "کلاکوریچی"
  },
  "Srinagar": {
    gu: "શ્રીનગર",
    kn: "ಶ್ರೀನಗರ",
    ks: "سِریٖنَگَر",
    ml: "ശ്രീനഗർ",
    mr: "श्रीनगर",
    or: "ଶ୍ରୀନଗର",
    pa: "ਸ੍ਰੀਨਗਰ",
    sd: "سرينگر",
    ta: "ஸ்ரீநகர்",
    te: "శ్రీనగర్",
    ur: "سرینگر"
  },
  "SPSR Nellore": {
    gu: "એસપીએસઆર નેલ્લોર",
    kn: "ಎಸ್‌ಪಿಎಸ್ಆರ್ ನೆಲ್ಲೂರು",
    ks: "ایس پی ایس آر نیلور",
    ml: "എസ്‌പിഎസ്ആർ നെല്ലൂർ",
    mr: "एसपीएसआर नेल्लोर",
    or: "ଏସପିଏସଆର ନେଲ୍ଲୋର",
    pa: "ਐੱਸਪੀਐੱਸਆਰ ਨੇੱਲੋਰ",
    sd: "ايس پي ايس آر نيلور",
    ta: "எஸ்பிஎஸ்ஆர் நெல்லூர்",
    te: "ఎస్‌పీఎస్ఆర్ నెల్లూరు",
    ur: "ایس پی ایس آر نیلور"
  },
  "Central Delhi": {
    gu: "મધ્ય દિલ્હી",
    kn: "ಮಧ್ಯ ದೆಹಲಿ",
    ks: "مرکزی دہلی",
    ml: "മധ്യ ഡൽഹി",
    mr: "मध्य दिल्ली",
    or: "ମଧ୍ୟ ଦିଲ୍ଲୀ",
    pa: "ਕੇਂਦਰੀ ਦਿੱਲੀ",
    sd: "مرڪزي دهلي",
    ta: "மத்திய தில்லி",
    te: "మధ్య ఢిల్లీ",
    ur: "مرکزی دہلی"
  },
  "Cuttack": {
    gu: "કટક",
    kn: "ಕಟಕ್",
    ks: "کَٹَک",
    ml: "കട്ടക്ക്",
    mr: "कटक",
    or: "କଟକ",
    pa: "ਕਟਕ",
    sd: "ڪٽڪ",
    ta: "கட்டக்",
    te: "కటక్",
    ur: "کٹک"
  },
  "Research Intern": {
    gu: "સંશોધન ઇન્ટર્ન",
    kn: "ಸಂಶೋಧನಾ ಇಂಟರ್ನ್",
    ks: "تحقیقی انٹرن",
    ml: "ഗവേഷണ ഇന്റേൺ",
    mr: "संशोधन प्रशिक्षणार्थी",
    or: "ଗବେଷଣା ପ୍ରଶିକ୍ଷାର୍ଥୀ",
    pa: "ਖੋਜ ਇੰਟਰਨ",
    sd: "تحقيقي انٽرن",
    ta: "ஆராய்ச்சி உள்ளகப் பயிற்சியாளர்",
    te: "పరిశోధన ఇంటర్న్",
    ur: "تحقیقی انٹرن"
  },
  "Researcher": {
    gu: "સંશોધક",
    kn: "ಸಂಶೋಧಕರು",
    ks: "محقق",
    ml: "ഗവേഷകർ",
    mr: "संशोधक",
    or: "ଗବେଷକ",
    pa: "ਖੋਜਕਾਰ",
    sd: "محقق",
    ta: "ஆராய்ச்சியாளர்",
    te: "పరిశోధకులు",
    ur: "محقق"
  },
  "Chairperson and Principal Investigator (PI)": {
    gu: "અધ્યક્ષ અને મુખ્ય સંશોધક (પીઆઈ)",
    kn: "ಅಧ್ಯಕ್ಷರು ಮತ್ತು ಪ್ರಧಾನ ಸಂಶೋಧಕರು (ಪಿಐ)",
    ks: "چیئرپرسن تہٕ پرنسپل انویسٹیگیٹر (پی آئی)",
    ml: "അധ്യക്ഷരും മുഖ്യ ഗവേഷകരും (പിഐ)",
    mr: "अध्यक्ष आणि मुख्य अन्वेषक (पीआय)",
    or: "ଅଧ୍ୟକ୍ଷ ଏବଂ ମୁଖ୍ୟ ଅନୁସନ୍ଧାନକାରୀ (ପିଆଇ)",
    pa: "ਚੇਅਰਪਰਸਨ ਅਤੇ ਮੁੱਖ ਜਾਂਚਕਰਤਾ (ਪੀਆਈ)",
    sd: "چيئرپرسن ۽ مکيه محقق (پي آءِ)",
    ta: "தலைவர் மற்றும் முதன்மை ஆய்வாளர் (பிஐ)",
    te: "అధ్యక్షులు మరియు ప్రధాన పరిశోధకులు (పీఐ)",
    ur: "چیئرپرسن اور پرنسپل انویسٹی گیٹر (پی آئی)"
  },
  "Development Commissioner (Handicrafts)": {
    gu: "ડેવલપમેન્ટ કમિશનર (હસ્તકલા)",
    kn: "ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರು (ಕರಕುಶಲ ವಸ್ತುಗಳು)",
    ks: "ترقیاتی کمشنر (دستکٲری)",
    ml: "കരകൗശല വികസന കമ്മീഷണർ",
    mr: "विकास आयुक्त (हस्तकला)",
    or: "ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)",
    pa: "ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ)",
    sd: "ترقياتي ڪمشنر (دستڪاري)",
    ta: "வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்)",
    te: "డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు)",
    ur: "ترقیاتی کمشنر (دستکاری)"
  },
  "Project Technical Assistant": {
    gu: "પરિયોજના તકનીકી સહાયક",
    kn: "ಯೋಜನಾ ತಾಂತ್ರಿಕ ಸಹಾಯಕರು",
    ks: "پروجیکٹ تکنیکی معاون",
    ml: "പദ്ധതി സാങ്കേതിക സഹായി",
    mr: "प्रकल्प तांत्रिक सहायक",
    or: "ପ୍ରକଳ୍ପ ବୈଷୟିକ ସହାୟକ",
    pa: "ਪ੍ਰੋਜੈਕਟ ਤਕਨੀਕੀ ਸਹਾਇਕ",
    sd: "منصوبي جو فني مددگار",
    ta: "திட்டத் தொழில்நுட்ப உதவியாளர்",
    te: "ప్రాజెక్టు సాంకేతిక సహాయకులు",
    ur: "پروجیکٹ تکنیکی معاون"
  },
  "Summer Intern": {
    gu: "ઉનાળુ ઇન્ટર્ન",
    kn: "ಬೇಸಿಗೆ ಇಂಟರ್ನ್",
    ks: "سمر انٹرن",
    ml: "വേനൽക്കാല ഇന്റേൺ",
    mr: "उन्हाळी प्रशिक्षणार्थी",
    or: "ଗ୍ରୀଷ୍ମକାଳୀନ ପ୍ରଶିକ୍ଷାର୍ଥୀ",
    pa: "ਸਮਰ ਇੰਟਰਨ",
    sd: "اونهاري جو انٽرن",
    ta: "கோடைக்கால உள்ளகப் பயிற்சியாளர்",
    te: "వేసవి ఇంటర్న్",
    ur: "گرمائی انٹرن"
  },
  "Co-Chairperson": {
    gu: "સહ-અધ્યક્ષ",
    kn: "ಸಹ ಅಧ್ಯಕ್ಷರು",
    ks: "شریک چیئرپرسن",
    ml: "സഹ അധ്യക്ഷർ",
    mr: "सह-अध्यक्ष",
    or: "ସହ-ଅଧ୍ୟକ୍ଷ",
    pa: "ਸਹਿ-ਚੇਅਰਪਰਸਨ",
    sd: "شريڪ چيئرپرسن",
    ta: "இணைத் தலைவர்",
    te: "సహ అధ్యక్షులు",
    ur: "شریک چیئرپرسن"
  },
  "Member": {
    gu: "સભ્ય",
    kn: "ಸದಸ್ಯರು",
    ks: "ممبر",
    ml: "അംഗം",
    mr: "सदस्य",
    or: "ସଦସ୍ୟ",
    pa: "ਮੈਂਬਰ",
    sd: "ميمبر",
    ta: "உறுப்பினர்",
    te: "సభ్యులు",
    ur: "رکن"
  },
  "Research Assistant": {
    gu: "સંશોધન સહાયક",
    kn: "ಸಂಶೋಧನಾ ಸಹಾಯಕರು",
    ks: "تحقیقی معاون",
    ml: "ഗവേഷണ സഹായി",
    mr: "संशोधन सहायक",
    or: "ଗବେଷଣା ସହାୟକ",
    pa: "ਖੋਜ ਸਹਾਇਕ",
    sd: "تحقيقي مددگار",
    ta: "ஆராய்ச்சி உதவியாளர்",
    te: "పరిశోధన సహాయకులు",
    ur: "تحقیقی معاون"
  },
  "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform at IIT Kharagpur, supported by the Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India": {
    gu: "આઈઆઈટી ખડગપુર ખાતેનું Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ડેવલપમેન્ટ કમિશનર (હસ્તકલા)ની કચેરી, કાપડ મંત્રાલય, ભારત સરકાર દ્વારા સમર્થિત",
    kn: "ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರ (ಕರಕುಶಲ ವಸ್ತುಗಳು) ಕಚೇರಿ, ಜವಳಿ ಸಚಿವಾಲಯ, ಭಾರತ ಸರ್ಕಾರ ನೀಡುವ ಬೆಂಬಲದೊಂದಿಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುವ, ಐಐಟಿ ಖರಗ್ಪುರದಲ್ಲಿರುವ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ಕೇಂದ್ರ",
    ks: "آئی آئی ٹی کھڑگپورس منٛز قٲیِم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform، یتھ دفتر ترقیاتی کمشنر (دستکٲری)، وزارت ٹیکسٹائل، حکومت ہند مدد دِوان چھُ",
    ml: "ഐഐടി ഖരഗ്പുരിലെ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform കേന്ദ്രം, കരകൗശല വികസന കമ്മീഷണറുടെ ഓഫീസ്, ടെക്സ്റ്റൈൽസ് മന്ത്രാലയം, ഭാരത സർക്കാർ നൽകുന്ന പിന്തുണയോടെ",
    mr: "आयआयटी खरगपूर येथील Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, विकास आयुक्त (हस्तकला) कार्यालय, वस्त्रोद्योग मंत्रालय, भारत सरकार यांच्या पाठबळाने",
    or: "ଆଇଆଇଟି ଖଡ଼ଗପୁରର Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ କାର୍ଯ୍ୟାଳୟ, ବୟନ ମନ୍ତ୍ରଣାଳୟ, ଭାରତ ସରକାରଙ୍କ ସହାୟତାରେ",
    pa: "ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਵਿਖੇ ਸਥਿਤ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦਫ਼ਤਰ, ਟੈਕਸਟਾਈਲ ਮੰਤਰਾਲਾ, ਭਾਰਤ ਸਰਕਾਰ ਦੀ ਸਹਾਇਤਾ ਨਾਲ",
    sd: "آءِ آءِ ٽي کڙگپور ۾ قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform، ترقياتي ڪمشنر (دستڪاري) جو دفتر، ٽيڪسٽائل جي وزارت، ڀارت جي حڪومت جي مدد سان",
    ta: "கரக்பூர் ஐஐடியில் உள்ள Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்) அலுவலகம், ஜவுளி அமைச்சகம், இந்திய அரசு அளிக்கும் ஆதரவுடன்",
    te: "డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు) కార్యాలయం, జౌళి మంత్రిత్వ శాఖ, భారత ప్రభుత్వం తోడ్పాటు అందిస్తున్న, ఐఐటీ ఖరగ్‌పూర్‌లోని Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform",
    ur: "آئی آئی ٹی کھڑگپور میں قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform، جسے دفتر ترقیاتی کمشنر (دستکاری)، ٹیکسٹائل کی وزارت، حکومت ہند کی مدد حاصل ہے"
  },
  "Office of Development Commissioner (Handicrafts), Ministry of Textiles": {
    gu: "ડેવલપમેન્ટ કમિશનર (હસ્તકલા)ની કચેરી, કાપડ મંત્રાલય",
    kn: "ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರ (ಕರಕುಶಲ ವಸ್ತುಗಳು) ಕಚೇರಿ, ಜವಳಿ ಸಚಿವಾಲಯ",
    ks: "دفتر ترقیاتی کمشنر (دستکٲری)، وزارت ٹیکسٹائل",
    ml: "കരകൗശല വികസന കമ്മീഷണറുടെ ഓഫീസ്, ടെക്സ്റ്റൈൽസ് മന്ത്രാലയം",
    mr: "विकास आयुक्त (हस्तकला) कार्यालय, वस्त्रोद्योग मंत्रालय",
    or: "ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ କାର୍ଯ୍ୟାଳୟ, ବୟନ ମନ୍ତ୍ରଣାଳୟ",
    pa: "ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦਫ਼ਤਰ, ਟੈਕਸਟਾਈਲ ਮੰਤਰਾਲਾ",
    sd: "ترقياتي ڪمشنر (دستڪاري) جو دفتر، ٽيڪسٽائل جي وزارت",
    ta: "வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்) அலுவலகம், ஜவுளி அமைச்சகம்",
    te: "డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు) కార్యాలయం, జౌళి మంత్రిత్వ శాఖ",
    ur: "دفتر ترقیاتی کمشنر (دستکاری)، ٹیکسٹائل کی وزارت"
  },
  "Computer Science and Engineering": {
    gu: "કમ્પ્યુટર વિજ્ઞાન અને ઇજનેરી",
    kn: "ಕಂಪ್ಯೂಟರ್ ವಿಜ್ಞಾನ ಮತ್ತು ಎಂಜಿನಿಯರಿಂಗ್",
    ks: "کمپیوٹر سائنس تہٕ انجینئرنگ",
    ml: "കമ്പ്യൂട്ടർ ശാസ്ത്രവും എൻജിനീയറിങ്ങും",
    mr: "संगणक विज्ञान आणि अभियांत्रिकी",
    or: "କମ୍ପ୍ୟୁଟର ବିଜ୍ଞାନ ଓ ଯାନ୍ତ୍ରିକୀ",
    pa: "ਕੰਪਿਊਟਰ ਸਾਇੰਸ ਅਤੇ ਇੰਜੀਨੀਅਰਿੰਗ",
    sd: "ڪمپيوٽر سائنس ۽ انجنيئرنگ",
    ta: "கணினி அறிவியல் மற்றும் பொறியியல்",
    te: "కంప్యూటర్ సైన్స్ మరియు ఇంజినీరింగ్",
    ur: "کمپیوٹر سائنس و انجینئرنگ"
  },
  "Computer Science and Engineering (CSE)": {
    gu: "કમ્પ્યુટર વિજ્ઞાન અને ઇજનેરી (સીએસઈ)",
    kn: "ಕಂಪ್ಯೂಟರ್ ವಿಜ್ಞಾನ ಮತ್ತು ಎಂಜಿನಿಯರಿಂಗ್ (ಸಿಎಸ್ಇ)",
    ks: "کمپیوٹر سائنس تہٕ انجینئرنگ (سی ایس ای)",
    ml: "കമ്പ്യൂട്ടർ ശാസ്ത്രവും എൻജിനീയറിങ്ങും (സിഎസ്ഇ)",
    mr: "संगणक विज्ञान आणि अभियांत्रिकी (सीएसई)",
    or: "କମ୍ପ୍ୟୁଟର ବିଜ୍ଞାନ ଓ ଯାନ୍ତ୍ରିକୀ (ସିଏସଇ)",
    pa: "ਕੰਪਿਊਟਰ ਸਾਇੰਸ ਅਤੇ ਇੰਜੀਨੀਅਰਿੰਗ (ਸੀਐੱਸਈ)",
    sd: "ڪمپيوٽر سائنس ۽ انجنيئرنگ (سي ايس اي)",
    ta: "கணினி அறிவியல் மற்றும் பொறியியல் (சிஎஸ்இ)",
    te: "కంప్యూటర్ సైన్స్ మరియు ఇంజినీరింగ్ (సీఎస్ఈ)",
    ur: "کمپیوٹر سائنس و انجینئرنگ (سی ایس ای)"
  },
  "Department of Humanities and Social Sciences (HSS)": {
    gu: "માનવવિદ્યા અને સામાજિક વિજ્ઞાન વિભાગ (એચએસએસ)",
    kn: "ಮಾನವಿಕ ಮತ್ತು ಸಮಾಜ ವಿಜ್ಞಾನಗಳ ವಿಭಾಗ (ಎಚ್ಎಸ್ಎಸ್)",
    ks: "انسانیات تہٕ سماجی علومن ہُنٛد شعبہٕ (ایچ ایس ایس)",
    ml: "മാനവിക-സാമൂഹിക ശാസ്ത്ര വകുപ്പ് (എച്ച്എസ്എസ്)",
    mr: "मानव्यविद्या आणि सामाजिक शास्त्रे विभाग (एचएसएस)",
    or: "ମାନବିକୀ ଓ ସାମାଜିକ ବିଜ୍ଞାନ ବିଭାଗ (ଏଚଏସଏସ)",
    pa: "ਮਨੁੱਖਤਾ ਅਤੇ ਸਮਾਜਿਕ ਵਿਗਿਆਨ ਵਿਭਾਗ (ਐੱਚਐੱਸਐੱਸ)",
    sd: "انساني علوم ۽ سماجي سائنسن جو شعبو (ايڇ ايس ايس)",
    ta: "மனிதவியல் மற்றும் சமூக அறிவியல் துறை (எச்எஸ்எஸ்)",
    te: "మానవీయ మరియు సామాజిక శాస్త్రాల విభాగం (హెచ్ఎస్ఎస్)",
    ur: "شعبہ انسانیات و سماجی علوم (ایچ ایس ایس)"
  },
  "Rajendra Mishra School of Engineering Entrepreneurship": {
    gu: "Rajendra Mishra School of Engineering Entrepreneurship",
    kn: "Rajendra Mishra School of Engineering Entrepreneurship",
    ks: "Rajendra Mishra School of Engineering Entrepreneurship",
    ml: "Rajendra Mishra School of Engineering Entrepreneurship",
    mr: "Rajendra Mishra School of Engineering Entrepreneurship",
    or: "Rajendra Mishra School of Engineering Entrepreneurship",
    pa: "Rajendra Mishra School of Engineering Entrepreneurship",
    sd: "Rajendra Mishra School of Engineering Entrepreneurship",
    ta: "Rajendra Mishra School of Engineering Entrepreneurship",
    te: "Rajendra Mishra School of Engineering Entrepreneurship",
    ur: "Rajendra Mishra School of Engineering Entrepreneurship"
  },
  "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform at IIT Kharagpur, Faculty, Rajendra Mishra School of Engineering Entrepreneurship": {
    gu: "આઈઆઈટી ખડગપુર ખાતેનું Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, અધ્યાપક, Rajendra Mishra School of Engineering Entrepreneurship",
    kn: "ಐಐಟಿ ಖರಗ್ಪುರದಲ್ಲಿರುವ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ಅಧ್ಯಾಪಕರು, Rajendra Mishra School of Engineering Entrepreneurship",
    ks: "آئی آئی ٹی کھڑگپورس منٛز قٲیِم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform؛ فیکلٹی ممبر، Rajendra Mishra School of Engineering Entrepreneurship",
    ml: "ഐഐടി ഖരഗ്പുരിലെ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform കേന്ദ്രം, അധ്യാപകർ, Rajendra Mishra School of Engineering Entrepreneurship",
    mr: "आयआयटी खरगपूर येथील Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, अध्यापक, Rajendra Mishra School of Engineering Entrepreneurship",
    or: "ଆଇଆଇଟି ଖଡ଼ଗପୁରର Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform; ଶିକ୍ଷକ, Rajendra Mishra School of Engineering Entrepreneurship",
    pa: "ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਵਿਖੇ ਸਥਿਤ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform; ਫ਼ੈਕਲਟੀ ਮੈਂਬਰ, Rajendra Mishra School of Engineering Entrepreneurship",
    sd: "آءِ آءِ ٽي کڙگپور ۾ قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform؛ استاد، Rajendra Mishra School of Engineering Entrepreneurship",
    ta: "கரக்பூர் ஐஐடியில் உள்ள Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform; ஆசிரியர், Rajendra Mishra School of Engineering Entrepreneurship",
    te: "ఐఐటీ ఖరగ్‌పూర్‌లోని Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform; అధ్యాపకులు, Rajendra Mishra School of Engineering Entrepreneurship",
    ur: "آئی آئی ٹی کھڑگپور میں قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform، استاد، Rajendra Mishra School of Engineering Entrepreneurship"
  },
  "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform at IIT Kharagpur and Professor, Department of Computer Science and Engineering": {
    gu: "આઈઆઈટી ખડગપુર ખાતેનું Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform તથા પ્રાધ્યાપક, કમ્પ્યુટર વિજ્ઞાન અને ઇજનેરી વિભાગ",
    kn: "ಐಐಟಿ ಖರಗ್ಪುರದಲ್ಲಿರುವ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ಹಾಗೂ ಪ್ರಾಧ್ಯಾಪಕರು, ಕಂಪ್ಯೂಟರ್ ವಿಜ್ಞಾನ ಮತ್ತು ಎಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗ",
    ks: "آئی آئی ٹی کھڑگپورس منٛز قٲیِم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform تہٕ پروفیسر، کمپیوٹر سائنس تہٕ انجینئرنگ ہُنٛد شعبہٕ",
    ml: "ഐഐടി ഖരഗ്പുരിലെ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform കേന്ദ്രം, കൂടാതെ പ്രൊഫസർ, കമ്പ്യൂട്ടർ ശാസ്ത്ര-എൻജിനീയറിങ് വകുപ്പ്",
    mr: "आयआयटी खरगपूर येथील Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform आणि प्राध्यापक, संगणक विज्ञान आणि अभियांत्रिकी विभाग",
    or: "ଆଇଆଇଟି ଖଡ଼ଗପୁରର Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ଏବଂ ପ୍ରଫେସର, କମ୍ପ୍ୟୁଟର ବିଜ୍ଞାନ ଓ ଯାନ୍ତ୍ରିକୀ ବିଭାଗ",
    pa: "ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਵਿਖੇ ਸਥਿਤ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ਅਤੇ ਪ੍ਰੋਫ਼ੈਸਰ, ਕੰਪਿਊਟਰ ਸਾਇੰਸ ਅਤੇ ਇੰਜੀਨੀਅਰਿੰਗ ਵਿਭਾਗ",
    sd: "آءِ آءِ ٽي کڙگپور ۾ قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ۽ پروفيسر، ڪمپيوٽر سائنس ۽ انجنيئرنگ جو شعبو",
    ta: "கரக்பூர் ஐஐடியில் உள்ள Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform; அத்துடன், பேராசிரியர், கணினி அறிவியல் மற்றும் பொறியியல் துறை",
    te: "ఐఐటీ ఖరగ్‌పూర్‌లోని Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform; అలాగే ఆచార్యులు, కంప్యూటర్ సైన్స్ మరియు ఇంజినీరింగ్ విభాగం",
    ur: "آئی آئی ٹی کھڑگپور میں قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform اور پروفیسر، شعبہ کمپیوٹر سائنس و انجینئرنگ"
  },
  "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform at IIT Kharagpur and Associate Professor, Department of Humanities and Social Sciences": {
    gu: "આઈઆઈટી ખડગપુર ખાતેનું Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform તથા સહ-પ્રાધ્યાપક, માનવવિદ્યા અને સામાજિક વિજ્ઞાન વિભાગ",
    kn: "ಐಐಟಿ ಖರಗ್ಪುರದಲ್ಲಿರುವ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ಹಾಗೂ ಸಹ ಪ್ರಾಧ್ಯಾಪಕರು, ಮಾನವಿಕ ಮತ್ತು ಸಮಾಜ ವಿಜ್ಞಾನಗಳ ವಿಭಾಗ",
    ks: "آئی آئی ٹی کھڑگپورس منٛز قٲیِم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform تہٕ ایسوسی ایٹ پروفیسر، انسانیات تہٕ سماجی علومن ہُنٛد شعبہٕ",
    ml: "ഐഐടി ഖരഗ്പുരിലെ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform കേന്ദ്രം, കൂടാതെ അസോസിയേറ്റ് പ്രൊഫസർ, മാനവിക-സാമൂഹിക ശാസ്ത്ര വകുപ്പ്",
    mr: "आयआयटी खरगपूर येथील Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform आणि सहयोगी प्राध्यापक, मानव्यविद्या आणि सामाजिक शास्त्रे विभाग",
    or: "ଆଇଆଇଟି ଖଡ଼ଗପୁରର Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ଏବଂ ସହଯୋଗୀ ପ୍ରଫେସର, ମାନବିକୀ ଓ ସାମାଜିକ ବିଜ୍ଞାନ ବିଭାଗ",
    pa: "ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਵਿਖੇ ਸਥਿਤ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ਅਤੇ ਐਸੋਸੀਏਟ ਪ੍ਰੋਫ਼ੈਸਰ, ਮਨੁੱਖਤਾ ਅਤੇ ਸਮਾਜਿਕ ਵਿਗਿਆਨ ਵਿਭਾਗ",
    sd: "آءِ آءِ ٽي کڙگپور ۾ قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ۽ ايسوسيئيٽ پروفيسر، انساني علوم ۽ سماجي سائنسن جو شعبو",
    ta: "கரக்பூர் ஐஐடியில் உள்ள Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform; அத்துடன், இணைப் பேராசிரியர், மனிதவியல் மற்றும் சமூக அறிவியல் துறை",
    te: "ఐఐటీ ఖరగ్‌పూర్‌లోని Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform; అలాగే సహ ఆచార్యులు, మానవీయ మరియు సామాజిక శాస్త్రాల విభాగం",
    ur: "آئی آئی ٹی کھڑگپور میں قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform اور ایسوسی ایٹ پروفیسر، شعبہ انسانیات و سماجی علوم"
  },
  "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform at IIT Kharagpur and Associate Professor, Department of Computer Science and Engineering": {
    gu: "આઈઆઈટી ખડગપુર ખાતેનું Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform તથા સહ-પ્રાધ્યાપક, કમ્પ્યુટર વિજ્ઞાન અને ઇજનેરી વિભાગ",
    kn: "ಐಐಟಿ ಖರಗ್ಪುರದಲ್ಲಿರುವ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ಹಾಗೂ ಸಹ ಪ್ರಾಧ್ಯಾಪಕರು, ಕಂಪ್ಯೂಟರ್ ವಿಜ್ಞಾನ ಮತ್ತು ಎಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗ",
    ks: "آئی آئی ٹی کھڑگپورس منٛز قٲیِم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform تہٕ ایسوسی ایٹ پروفیسر، کمپیوٹر سائنس تہٕ انجینئرنگ ہُنٛد شعبہٕ",
    ml: "ഐഐടി ഖരഗ്പുരിലെ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform കേന്ദ്രം, കൂടാതെ അസോസിയേറ്റ് പ്രൊഫസർ, കമ്പ്യൂട്ടർ ശാസ്ത്ര-എൻജിനീയറിങ് വകുപ്പ്",
    mr: "आयआयटी खरगपूर येथील Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform आणि सहयोगी प्राध्यापक, संगणक विज्ञान आणि अभियांत्रिकी विभाग",
    or: "ଆଇଆଇଟି ଖଡ଼ଗପୁରର Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ଏବଂ ସହଯୋଗୀ ପ୍ରଫେସର, କମ୍ପ୍ୟୁଟର ବିଜ୍ଞାନ ଓ ଯାନ୍ତ୍ରିକୀ ବିଭାଗ",
    pa: "ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਵਿਖੇ ਸਥਿਤ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ਅਤੇ ਐਸੋਸੀਏਟ ਪ੍ਰੋਫ਼ੈਸਰ, ਕੰਪਿਊਟਰ ਸਾਇੰਸ ਅਤੇ ਇੰਜੀਨੀਅਰਿੰਗ ਵਿਭਾਗ",
    sd: "آءِ آءِ ٽي کڙگپور ۾ قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ۽ ايسوسيئيٽ پروفيسر، ڪمپيوٽر سائنس ۽ انجنيئرنگ جو شعبو",
    ta: "கரக்பூர் ஐஐடியில் உள்ள Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform; அத்துடன், இணைப் பேராசிரியர், கணினி அறிவியல் மற்றும் பொறியியல் துறை",
    te: "ఐఐటీ ఖరగ్‌పూర్‌లోని Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform; అలాగే సహ ఆచార్యులు, కంప్యూటర్ సైన్స్ మరియు ఇంజినీరింగ్ విభాగం",
    ur: "آئی آئی ٹی کھڑگپور میں قائم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform اور ایسوسی ایٹ پروفیسر، شعبہ کمپیوٹر سائنس و انجینئرنگ"
  },
  "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform": {
    gu: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform",
    kn: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform",
    ks: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform",
    ml: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform",
    mr: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform",
    or: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform",
    pa: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform",
    sd: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform",
    ta: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform",
    te: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform",
    ur: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform"
  }
};
// END GENERATED NAVIGATION

/** How a stored string is matched to the table: as the site hashes it, with quotes and dashes folded. */
function matchKey(text: string): string {
  return normaliseText(text).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "—");
}

const TABLE = new Map<string, Record<ScriptLocale, string>>();
for (const [english, hi, bn] of ENTRIES) {
  const key = matchKey(english);
  if (TABLE.has(key)) throw new Error(`"${english}" is written twice in the table.`);
  TABLE.set(key, { hi, bn });
}
const NAVIGATION_TABLE = new Map<string, Partial<Record<NavigationLocale, string>>>();
for (const [english, translations] of Object.entries(NAVIGATION)) {
  const key = matchKey(english);
  if (!TABLE.has(key)) throw new Error(`"${english}" is in the navigation table but not in ENTRIES.`);
  if (NAVIGATION_TABLE.has(key)) throw new Error(`"${english}" is written twice in the navigation table.`);
  NAVIGATION_TABLE.set(key, translations);
}
for (const [english, hi, bn] of ENTRIES) {
  if (!isMarkup(english)) continue;
  const given: [string, string | undefined][] = [
    ["hi", hi],
    ["bn", bn],
    ...Object.entries(NAVIGATION_TABLE.get(matchKey(english)) ?? {})
  ];
  for (const [locale, translation] of given) {
    if (translation !== undefined && !sameMarkup(english, translation)) {
      throw new Error(`The ${locale} translation of "${english.slice(0, 60)}…" does not mark what its English marks.`);
    }
  }
}
const used = new Set<string>();

const isScriptLocale = (locale: TableLocale): locale is ScriptLocale =>
  (SCRIPT_LOCALES as readonly TableLocale[]).includes(locale);

function lookup(english: string, locale: TableLocale): string | null {
  const key = matchKey(english);
  const hit = TABLE.get(key);
  if (!hit) return null;
  used.add(key);
  return isScriptLocale(locale) ? hit[locale] : (NAVIGATION_TABLE.get(key)?.[locale] ?? null);
}

/**
 * A rich-text document translated, or null when any of it has no translation. A block of linked, bold or
 * broken text is looked up whole, as the table writes it (lib/i18n/paragraphs.ts), so each run sits where
 * the language's grammar puts it; any other block is looked up a text node at a time.
 */
function translateDoc(node: unknown, locale: TableLocale): unknown {
  if (Array.isArray(node)) {
    const out: unknown[] = [];
    for (const child of node) {
      const next = translateDoc(child, locale);
      if (next === null) return null;
      out.push(next);
    }
    return out;
  }
  if (!node || typeof node !== "object") return node;
  const record = node as Record<string, unknown>;
  const markup = paragraphMarkup(record.content);
  if (markup !== null && needsTranslation(markup)) {
    const translation = lookup(markup, locale);
    const content = translation === null ? null : fromParagraphMarkup(record.content, translation);
    if (content) return { ...record, content };
  }
  const next: Record<string, unknown> = { ...record };
  if (typeof record.text === "string" && needsTranslation(record.text)) {
    const text = lookup(record.text, locale);
    if (text === null) return null;
    next.text = text;
  }
  if (Array.isArray(record.content)) {
    const content = translateDoc(record.content, locale);
    if (content === null) return null;
    next.content = content;
  }
  return next;
}

interface Source {
  kind: SourceKind;
  value: string | RichDoc;
  source: string;
  hash: string;
  places: string[];
}

/** One thing the site shows whole or in English: a block, a record, a menu item. */
interface Unit {
  name: string;
  hashes: string[];
}

function short(text: string, max = 72): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return JSON.stringify(flat.length > max ? `${flat.slice(0, max - 1)}…` : flat);
}

function preview(source: Source): string {
  return source.kind === "TEXT" ? short(source.value as string) : `(text block) ${short(source.source)}`;
}

async function collect(db: Db): Promise<{ sources: Map<string, Source>; units: Unit[] }> {
  const sources = new Map<string, Source>();
  const units: Unit[] = [];

  const add = (unit: Unit, kind: SourceKind, value: string | RichDoc, place: string): void => {
    const key = sourceKey(kind, value);
    const known = sources.get(key.hash);
    if (known) known.places.push(place);
    else sources.set(key.hash, { kind, value, source: key.source, hash: key.hash, places: [place] });
    if (!unit.hashes.includes(key.hash)) unit.hashes.push(key.hash);
  };
  const addText = (unit: Unit, value: string | null | undefined, place: string): void => {
    if (typeof value === "string" && value.trim() && needsTranslation(value)) add(unit, "TEXT", value, place);
  };
  const close = (unit: Unit): void => {
    if (unit.hashes.length > 0) units.push(unit);
  };
  /** A record's description, its own unit: read and keyed as its page reads it (lib/i18n/descriptions.ts). */
  const describe = (name: string, value: unknown, card = false): void => {
    const unit: Unit = { name: `${name} (description)`, hashes: [] };
    for (const ref of descriptionSources(readDescription(value, card))) add(unit, ref.kind, ref.value, `${name} description`);
    close(unit);
  };

  /** A record's cover's description, a unit of its own, as its cards and its page read it. */
  const coverOf = (name: string, cover: { altText: string | null } | null): void => {
    const alt: Unit = { name: `${name} (cover description)`, hashes: [] };
    addText(alt, cover?.altText, `${name} cover description`);
    close(alt);
  };

  /** Each picture's caption and description, each a unit of its own, as a lightbox reads them. */
  const pictures = (
    name: string,
    items: readonly { caption: string | null; asset: { caption: string | null; altText: string | null } | null }[]
  ): void => {
    for (const item of items) {
      const caption: Unit = { name: `${name} (picture caption)`, hashes: [] };
      addText(caption, item.caption?.trim() ? item.caption : item.asset?.caption, `${name} picture caption`);
      close(caption);
      const alt: Unit = { name: `${name} (picture description)`, hashes: [] };
      addText(alt, item.asset?.altText, `${name} picture description`);
      close(alt);
    }
  };

  const pages = await db.orm.public.Page.where({ deletedAt: null })
    .where((page) => page.slug.in(KEY_PAGES))
    .orderBy((page) => page.slug.asc())
    .select("slug", "title", "seoTitle", "seoDescription")
    .include("sections", (sections) =>
      sections
        .where({ isVisible: true })
        .orderBy((section) => section.position.asc())
        .select("id", "type", "label", "data")
    )
    .all();
  for (const page of pages) {
    const path = `/${page.slug}`;
    const record: Unit = { name: `page ${path} (title and description)`, hashes: [] };
    addText(record, page.title, `page ${path} title`);
    addText(record, page.seoTitle, `page ${path} seoTitle`);
    addText(record, page.seoDescription, `page ${path} seoDescription`);
    close(record);
    for (const section of page.sections) {
      const name = `page ${path} › ${section.type} “${section.label ?? ""}”`;
      const parsed = parseSectionData(section.type as SectionType, section.data);
      if (!parsed.ok) {
        console.log(`  UNREADABLE ${name}: ${parsed.message} — the site shows an error card here, so nothing to translate`);
        continue;
      }
      const block: Unit = { name, hashes: [] };
      for (const entry of sectionStrings(section.type as SectionType, parsed.data)) {
        add(block, entry.kind, entry.value, `${name} ${entry.path.join(".")}`);
      }
      close(block);
    }
  }

  for (const person of await db.orm.public.Person.where({ ...LIVE, isVisible: true })
    .orderBy((row) => row.name.asc())
    .select("name", "designation", "department", "bio", "bioRich", "researchInterests")
    .all()) {
    const unit: Unit = { name: `person ${person.name}`, hashes: [] };
    addText(unit, person.designation, `person ${person.name} designation`);
    addText(unit, person.department, `person ${person.name} department`);
    close(unit);
    const bio: Unit = { name: `person ${person.name} (biography)`, hashes: [] };
    addText(bio, person.bio?.trim(), `person ${person.name} biography`);
    close(bio);
    describe(`person ${person.name}`, person.bioRich);
    const interests: Unit = { name: `person ${person.name} (research interests)`, hashes: [] };
    for (const interest of person.researchInterests ?? []) {
      addText(interests, interest, `person ${person.name} research interest`);
    }
    close(interests);
  }
  for (const area of await db.orm.public.ResearchArea.where(LIVE)
    .orderBy((row) => row.title.asc())
    .select("slug", "title", "summary", "body", "coverId", "coverScreens")
    .include("cover", (cover) => cover.select("altText"))
    .all()) {
    const unit: Unit = { name: `research area ${area.slug}`, hashes: [] };
    addText(unit, area.title, `research area ${area.slug} title`);
    addText(unit, area.summary, `research area ${area.slug} summary`);
    close(unit);
    describe(`research area ${area.slug}`, area.body, true);
    coverOf(`research area ${area.slug}`, area.cover);
  }
  for (const project of await db.orm.public.Project.where(LIVE)
    .orderBy([(row) => row.sortOrder.asc(), (row) => row.slug.asc()])
    .select("slug", "title", "tagline", "summary", "body", "coverId", "coverScreens")
    .include("cover", (cover) => cover.select("altText"))
    .include("members", (members) => members.orderBy((row) => row.position.asc()).select("role"))
    .include("media", (media) =>
      media
        .orderBy((item) => item.position.asc())
        .select("assetId", "caption", "assetScreens")
        .include("asset", (asset) => asset.select("caption", "altText"))
    )
    .all()) {
    const unit: Unit = { name: `project ${project.slug}`, hashes: [] };
    addText(unit, project.title, `project ${project.slug} title`);
    addText(unit, project.tagline, `project ${project.slug} tagline`);
    addText(unit, project.summary, `project ${project.slug} summary`);
    close(unit);
    describe(`project ${project.slug}`, project.body);
    const roles: Unit = { name: `project ${project.slug} (team roles)`, hashes: [] };
    for (const member of project.members) addText(roles, member.role, `project ${project.slug} role`);
    close(roles);
    coverOf(`project ${project.slug}`, project.cover);
    pictures(`project ${project.slug}`, project.media);
  }
  for (const post of await db.orm.public.Post.where(LIVE)
    .orderBy((row) => row.slug.asc())
    .select("slug", "title", "subtitle", "excerpt", "seoTitle", "seoDescription", "body", "mdx", "coverId", "coverScreens")
    .include("cover", (cover) => cover.select("caption", "altText"))
    .all()) {
    const unit: Unit = { name: `news ${post.slug}`, hashes: [] };
    for (const field of POST_PAGE_FIELDS) addText(unit, post[field], `news ${post.slug} ${field}`);
    close(unit);
    if (!post.mdx?.trim()) describe(`news ${post.slug}`, post.body);
    const caption: Unit = { name: `news ${post.slug} (cover caption)`, hashes: [] };
    addText(caption, post.cover?.caption, `news ${post.slug} cover caption`);
    close(caption);
    coverOf(`news ${post.slug}`, post.cover);
  }
  for (const event of await db.orm.public.CoeEvent.where(LIVE)
    .orderBy((row) => row.slug.asc())
    .select("slug", "title", "subtitle", "summary", "body", "coverId", "coverScreens")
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
    .all()) {
    const unit: Unit = { name: `event ${event.slug}`, hashes: [] };
    addText(unit, event.title, `event ${event.slug} title`);
    addText(unit, event.subtitle, `event ${event.slug} subtitle`);
    addText(unit, event.summary, `event ${event.slug} summary`);
    close(unit);
    describe(`event ${event.slug}`, event.body);
    event.agenda.forEach((item, index) => {
      const session: Unit = { name: `event ${event.slug} (session ${index + 1})`, hashes: [] };
      addText(session, item.title, `event ${event.slug} session ${index + 1} title`);
      addText(session, item.detail, `event ${event.slug} session ${index + 1} detail`);
      close(session);
    });
    for (const entry of event.speakers) {
      const role: Unit = { name: `event ${event.slug} (speaker role)`, hashes: [] };
      addText(role, entry.role, `event ${event.slug} speaker role`);
      close(role);
    }
    coverOf(`event ${event.slug}`, event.cover);
    pictures(`event ${event.slug}`, event.media);
  }
  for (const craft of await db.orm.public.Craft.where(LIVE)
    .orderBy((row) => row.name.asc())
    .select("slug", "name", "summary", "originNote", "body", "materials", "techniques", "coverId", "coverScreens")
    .include("cover", (cover) => cover.select("altText"))
    .include("media", (media) =>
      media
        .orderBy((item) => item.position.asc())
        .select("assetId", "caption", "assetScreens")
        .include("asset", (asset) => asset.select("caption", "altText"))
    )
    .all()) {
    const unit: Unit = { name: `craft ${craft.slug}`, hashes: [] };
    addText(unit, craft.name, `craft ${craft.slug} name`);
    addText(unit, craft.summary, `craft ${craft.slug} summary`);
    close(unit);
    const note: Unit = { name: `craft ${craft.slug} (origin)`, hashes: [] };
    addText(note, craft.originNote?.trim(), `craft ${craft.slug} origin note`);
    close(note);
    describe(`craft ${craft.slug}`, craft.body);
    for (const [column, values] of [
      ["materials", craft.materials],
      ["techniques", craft.techniques]
    ] as const) {
      const list: Unit = { name: `craft ${craft.slug} (${column})`, hashes: [] };
      for (const value of values ?? []) addText(list, value, `craft ${craft.slug} ${column}`);
      close(list);
    }
    coverOf(`craft ${craft.slug}`, craft.cover);
    pictures(`craft ${craft.slug}`, craft.media);
  }
  for (const album of await db.orm.public.GalleryAlbum.where(LIVE)
    .orderBy((row) => row.slug.asc())
    .select("slug", "title", "description", "category", "location", "credit", "tags", "coverId", "coverScreens")
    .include("cover", (cover) => cover.select("altText"))
    .include("items", (items) =>
      items
        .orderBy((item) => item.position.asc())
        .select("assetId", "caption", "assetScreens")
        .include("asset", (asset) => asset.select("caption", "altText"))
    )
    .all()) {
    const unit: Unit = { name: `album ${album.slug}`, hashes: [] };
    addText(unit, album.title, `album ${album.slug} title`);
    addText(unit, album.description, `album ${album.slug} description`);
    close(unit);
    for (const [field, value] of [
      ["collection", album.category],
      ["place", album.location],
      ["credit", album.credit]
    ] as const) {
      const line: Unit = { name: `album ${album.slug} (${field})`, hashes: [] };
      addText(line, value, `album ${album.slug} ${field}`);
      close(line);
    }
    const tags: Unit = { name: `album ${album.slug} (tags)`, hashes: [] };
    for (const tag of album.tags ?? []) addText(tags, tag, `album ${album.slug} tag`);
    close(tags);
    coverOf(`album ${album.slug}`, album.cover);
    pictures(`album ${album.slug}`, album.items);
  }
  for (const region of await db.orm.public.CraftRegion.orderBy((row) => row.name.asc()).select("slug", "name").all()) {
    const unit: Unit = { name: `region ${region.slug}`, hashes: [] };
    addText(unit, region.name, `region ${region.slug} name`);
    close(unit);
  }
  for (const item of await db.orm.public.NavigationItem.where({ isVisible: true })
    .orderBy([(row) => row.location.asc(), (row) => row.position.asc()])
    .select("location", "label", "href")
    .all()) {
    const unit: Unit = { name: `${item.location} menu “${item.label}” → ${item.href}`, hashes: [] };
    addText(unit, item.label, `${item.location} menu ${item.href}`);
    close(unit);
  }

  const now = new Date();
  for (const notice of await db.orm.public.Announcement.where({ deletedAt: null, isActive: true })
    .where((row) => or(row.endsAt.isNull(), row.endsAt.gt(now)))
    .orderBy((row) => row.createdAt.asc())
    .select("id", "message", "linkLabel")
    .all()) {
    const unit: Unit = { name: `announcement ${short(notice.message, 48)}`, hashes: [] };
    addText(unit, notice.message, `announcement ${notice.id} message`);
    addText(unit, notice.linkLabel, `announcement ${notice.id} link label`);
    close(unit);
  }

  const settings = new Map(
    (
      await db.orm.public.Setting.where((row) => row.key.in(["branding", "footer"]))
        .select("key", "value")
        .all()
    ).map((row) => [row.key, row.value])
  );
  const branding = brandingSettingsSchema.safeParse(settings.get("branding") ?? {});
  if (branding.success) {
    const unit: Unit = { name: "settings: the tagline", hashes: [] };
    addText(unit, branding.data.tagline, "settings branding.tagline");
    close(unit);
  }
  const footer = footerSettingsSchema.safeParse(settings.get("footer") ?? {});
  if (footer.success) {
    const legal: Unit = { name: "settings: the footer's legal note", hashes: [] };
    addText(legal, footer.data.legalNote, "settings footer.legalNote");
    close(legal);
    for (const column of footer.data.columns) {
      const unit: Unit = { name: `settings: footer column “${column.heading}”`, hashes: [] };
      addText(unit, column.heading, `footer column ${column.heading} heading`);
      for (const link of column.links) addText(unit, link.label, `footer column ${column.heading} link ${link.href}`);
      close(unit);
    }
  }

  return { sources, units };
}

type Outcome = "ADD" | "DONE" | "SKIPPED" | "MISSING";

interface Step {
  source: Source;
  locale: TableLocale;
  outcome: Outcome;
  text: string | null;
  doc: unknown;
}

interface Plan {
  steps: Step[];
  navigation: Step[];
  units: Unit[];
}

async function plan(db: Db): Promise<Plan> {
  const { sources, units } = await collect(db);
  const stored = await db.orm.public.ContentTranslation.where((row) => row.locale.in([...SCRIPT_LOCALES, ...NAVIGATION_LOCALES]))
    .where((row) => row.sourceHash.in([...sources.keys()]))
    .select("locale", "sourceHash", "text", "doc")
    .all();
  const existing = new Map(stored.map((row) => [`${row.locale}:${row.sourceHash}`, row]));

  const steps: Step[] = [];
  for (const source of sources.values()) {
    for (const locale of SCRIPT_LOCALES) {
      const text = source.kind === "TEXT" ? lookup(source.value as string, locale) : null;
      const doc = source.kind === "DOC" ? translateDoc(source.value, locale) : null;
      const row = existing.get(`${locale}:${source.hash}`);
      if (text === null && (doc === null || !isRichDoc(doc))) {
        steps.push({ source, locale, outcome: row ? "SKIPPED" : "MISSING", text: null, doc: null });
        continue;
      }
      if (!row) {
        steps.push({ source, locale, outcome: "ADD", text, doc });
        continue;
      }
      const same =
        source.kind === "TEXT"
          ? (row.text ?? "").trim() === (text ?? "").trim()
          : canonicalJson(row.doc) === canonicalJson(doc);
      steps.push({ source, locale, outcome: same ? "DONE" : "SKIPPED", text, doc });
    }
  }

  const navigation: Step[] = [];
  for (const source of sources.values()) {
    const entry = source.kind === "TEXT" ? NAVIGATION_TABLE.get(matchKey(source.value as string)) : undefined;
    for (const locale of NAVIGATION_LOCALES) {
      const text = entry?.[locale] ?? null;
      const doc = source.kind === "DOC" ? translateDoc(source.value, locale) : null;
      const row = existing.get(`${locale}:${source.hash}`);
      if (text === null && !isRichDoc(doc)) {
        navigation.push({ source, locale, outcome: row ? "SKIPPED" : "MISSING", text: null, doc: null });
        continue;
      }
      if (!row) {
        navigation.push({ source, locale, outcome: "ADD", text, doc });
        continue;
      }
      const same =
        source.kind === "TEXT"
          ? (row.text ?? "").trim() === (text ?? "").trim()
          : canonicalJson(row.doc) === canonicalJson(doc);
      navigation.push({ source, locale, outcome: same ? "DONE" : "SKIPPED", text, doc });
    }
  }
  return { steps, navigation, units };
}

function printSteps(steps: readonly Step[]): void {
  for (const step of steps) {
    const where = step.source.places[0] + (step.source.places.length > 1 ? ` (and ${step.source.places.length - 1} more)` : "");
    if (step.outcome === "ADD") {
      const shown = step.text !== null ? short(step.text) : "(text block, every paragraph)";
      console.log(`  ${step.locale} ${APPLY ? "ADDED    " : "WOULD ADD"} ${where}\n       ${preview(step.source)}\n    -> ${shown}`);
    } else if (step.outcome === "SKIPPED") {
      console.log(`  ${step.locale} SKIPPED   ${where}: a different translation is already stored (edited in the studio); left alone`);
    } else if (step.outcome === "MISSING") {
      console.log(`  ${step.locale} MISSING   ${where}: no translation written for ${preview(step.source)} — stays English`);
    }
  }
}

/** Per language: what the run does, and the blocks, records and menu items that would still be English. */
function summarise(steps: readonly Step[], units: readonly Unit[], locales: readonly TableLocale[]): void {
  for (const locale of locales) {
    const own = steps.filter((step) => step.locale === locale);
    const count = (outcome: Outcome): number => own.filter((step) => step.outcome === outcome).length;
    const ready = new Set(own.filter((step) => step.outcome !== "MISSING").map((step) => step.source.hash));
    const english = units.filter((unit) => unit.hashes.some((hash) => !ready.has(hash)));
    console.log(
      `\n${locale}: ${count("ADD")} ${APPLY ? "added" : "to add"}, ${count("DONE")} done, ${count("SKIPPED")} skipped, ` +
        `${count("MISSING")} missing; ${units.length - english.length} of ${units.length} blocks, records and menu items ` +
        "will show translated" +
        (english.length ? "; these stay English (marked lang=\"en\") until translated in the studio:" : ".")
    );
    for (const unit of english) {
      const missing = unit.hashes.filter((hash) => !ready.has(hash)).length;
      console.log(`  ${unit.name} — ${missing} of ${unit.hashes.length} strings untranslated`);
    }
  }
}

function report(steps: readonly Step[], units: readonly Unit[]): void {
  printSteps(steps);

  const tally: Record<string, number> = {};
  for (const step of steps) tally[`${step.locale} ${step.outcome}`] = (tally[`${step.locale} ${step.outcome}`] ?? 0) + 1;
  console.log(`\nstrings: ${JSON.stringify(tally)}`);
  const documents: Record<string, number> = {};
  for (const step of steps.filter((each) => each.source.kind === "DOC")) {
    documents[`${step.locale} ${step.outcome}`] = (documents[`${step.locale} ${step.outcome}`] ?? 0) + 1;
  }
  console.log(`of which text blocks: ${JSON.stringify(documents)}`);

  summarise(steps, units, SCRIPT_LOCALES);

  const unused = [...TABLE.keys()].filter((key) => !used.has(key));
  if (unused.length) {
    console.log(`\n${unused.length} translations in this script match nothing stored (the English has changed, or the block is hidden):`);
    for (const key of unused) console.log(`  ${short(key)}`);
  }
}

function reportNavigation(steps: readonly Step[], units: readonly Unit[]): void {
  console.log(`\nThe other twenty languages, from the ${NAVIGATION_TABLE.size} strings in NAVIGATION:`);
  printSteps(steps);
  summarise(steps, units, NAVIGATION_LOCALES);
}

async function write(db: Db, steps: readonly Step[]): Promise<number> {
  const rows = steps
    .filter((step) => step.outcome === "ADD")
    .map((step) => ({
      locale: step.locale,
      kind: step.source.kind,
      sourceHash: step.source.hash,
      source: step.source.source,
      text: step.source.kind === "TEXT" ? step.text : null,
      ...(step.source.kind === "DOC" ? { doc: step.doc as JsonValue } : {})
    }));
  if (rows.length === 0) return 0;
  const english = new Map(
    steps.map((step) => [step.source.hash, step.source.kind === "TEXT" ? (step.source.value as string) : docText(step.source.value)])
  );
  // The same label the studio's Translations screen writes, so both read alike in the audit log.
  const label = (locale: TableLocale, hash: string): string => {
    const line = normaliseText(english.get(hash) ?? "");
    return `${LANGUAGES[locale].englishName}: ${line.length > 80 ? `${line.slice(0, 79)}…` : line}`;
  };
  // `INSERT … ON CONFLICT DO NOTHING RETURNING *`: a row the studio saved meanwhile is kept, and only the
  // rows inserted here come back, each to get its audit entry.
  const created = await db.orm.public.ContentTranslation.createAll(rows, {
    onConflict: "skip",
    conflictOn: ["locale", "sourceHash"]
  });
  await writeAuditMany(
    db,
    { actor: null, userAgent: USER_AGENT },
    created.map((row) => ({
      action: "CREATE" as const,
      entityType: "ContentTranslation",
      entityId: row.id,
      entityLabel: label(row.locale as TableLocale, row.sourceHash),
      after: row
    }))
  );
  return created.length;
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  if (!APPLY) {
    const { steps, navigation, units } = await plan(scriptDb);
    report(steps, units);
    reportNavigation(navigation, units);
    return;
  }
  const [written, writtenNavigation] = await scriptDb.transaction(
    async (tx) => {
      const { steps, navigation, units } = await plan(tx);
      report(steps, units);
      reportNavigation(navigation, units);
      // One language at a time: a few hundred rows and audit entries per insert, well inside
      // Postgres's limit on the values one statement may carry.
      const own = await write(tx, steps);
      let other = 0;
      for (const locale of NAVIGATION_LOCALES) other += await write(tx, navigation.filter((step) => step.locale === locale));
      return [own, other] as const;
    },
    { timeout: 300_000 }
  );
  console.log(
    `\n${written} translations written in Hindi and Bengali and ${writtenNavigation} in the other twenty ` +
      "languages, each with its audit entry. The language pages pick them up within five minutes (their " +
      "revalidate window), or at once after any save in the studio."
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
