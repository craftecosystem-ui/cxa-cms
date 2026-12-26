/**
 * The first translations of the site's stored words, written into the translation memory
 * (`content_translations`, docs/ARCHITECTURE.md §8) on 2026-12-24, from two tables:
 *
 *   • ENTRIES, in Hindi and Bengali: the key pages' blocks, the people's roles, the research areas, the
 *     projects (title, tagline and summary) and their team roles, the menus and the tagline.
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
    as: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, এ বি আই এফ ভৱন, আই আই টি খড়গপুৰ, খড়গপুৰ, পশ্চিমবংগ 721302, ভাৰত",
    brx: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबिआइएफ बिल्डिं, आइआइटि खरगपुर, खरगपुर, सोनाब बेंगल 721302, भारत",
    doi: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआईएफ भवन, आईआईटी खड़गपुर, खड़गपुर, पश्चिमी बंगाल 721302, भारत",
    gu: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, એબીઆઈએફ ભવન, આઈઆઈટી ખડગપુર, ખડગપુર, પશ્ચિમ બંગાળ 721302, ભારત",
    kn: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ಎಬಿಐಎಫ್ ಕಟ್ಟಡ, ಐಐಟಿ ಖರಗ್ಪುರ, ಖರಗ್ಪುರ, ಪಶ್ಚಿಮ ಬಂಗಾಳ 721302, ಭಾರತ",
    kok: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआयएफ इमारत, आयआयटी खरगपूर, खरगपूर, अस्तंत बंगाल 721302, भारत",
    ks: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform، اے بی آئی ایف عمارت، آئی آئی ٹی کھڑگپور، کھڑگپور، مغربی بنگال 721302، ہندوستان",
    mai: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआईएफ भवन, आईआईटी खड़गपुर, खड़गपुर, पश्चिम बंगाल 721302, भारत",
    ml: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, എബിഐഎഫ് കെട്ടിടം, ഐഐടി ഖരഗ്പുർ, ഖരഗ്പുർ, പശ്ചിമ ബംഗാൾ 721302, ഇന്ത്യ",
    mni: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ꯑꯦ.ꯕꯤ.ꯑꯥꯏ.ꯑꯦꯐ. ꯕꯤꯜꯗꯤꯡ, ꯑꯥꯏ.ꯑꯥꯏ.ꯇꯤ. ꯈꯔꯒꯄꯨꯔ, ꯈꯔꯒꯄꯨꯔ, ꯋꯦꯁꯠ ꯕꯦꯡꯒꯜ 721302, ꯚꯥꯔꯠ",
    mr: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआयएफ इमारत, आयआयटी खरगपूर, खरगपूर, पश्चिम बंगाल 721302, भारत",
    ne: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआईएफ भवन, आईआईटी खड्गपुर, खड्गपुर, पश्चिम बङ्गाल 721302, भारत",
    or: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ଏବିଆଇଏଫ ଭବନ, ଆଇଆଇଟି ଖଡ଼ଗପୁର, ଖଡ଼ଗପୁର, ପଶ୍ଚିମବଙ୍ଗ 721302, ଭାରତ",
    pa: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ਏਬੀਆਈਐੱਫ਼ ਭਵਨ, ਆਈਆਈਟੀ ਖੜਗਪੁਰ, ਖੜਗਪੁਰ, ਪੱਛਮੀ ਬੰਗਾਲ 721302, ਭਾਰਤ",
    sa: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, एबीआईएफ-भवनम्, आईआईटी खड्गपुर, खड्गपुरम्, पश्चिमबङ्गालः 721302, भारतम्",
    sat: "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform, ᱮᱵᱤᱟᱭᱤᱮᱯᱷ ᱵᱤᱞᱰᱤᱝ, ᱟᱭᱤᱟᱭᱤᱴᱤ ᱠᱷᱚᱲᱚᱜᱽᱯᱩᱨ, ᱠᱷᱚᱲᱚᱜᱽᱯᱩᱨ, ᱯᱚᱪᱷᱤᱢ ᱵᱟᱝᱞᱟ 721302, ᱵᱷᱟᱨᱚᱛ",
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
