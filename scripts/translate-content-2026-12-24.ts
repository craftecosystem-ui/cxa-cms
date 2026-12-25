/**
 * The first translations of the site's stored words, written into the translation memory
 * (`content_translations`, docs/ARCHITECTURE.md §8) on 2026-12-24, from two tables:
 *
 *   • ENTRIES, in Hindi and Bengali: the key pages' blocks, the people's roles, the research areas, the
 *     projects (title, tagline and summary) and their team roles, the menus and the tagline.
 *   • NAVIGATION, in the other twenty languages: the navigation strings — the menus, the tagline and the
 *     pages' titles and descriptions — and the About page's blocks as scripts/content-2026-12-25-about-copy.ts
 *     writes them, keyed by the same English as ENTRIES. A text block is translated paragraph by paragraph
 *     from it, as ENTRIES translates one for Hindi and Bengali. It is
 *     generated from the translators' files between the two GENERATED NAVIGATION markers: regenerate it,
 *     never edit it by hand. Each of the twenty is planned whether or not it is served yet; its rows wait
 *     in the table until the language is switched on.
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
 * IN THE OTHER TWENTY LANGUAGES, A STRING THE NAVIGATION TABLE DOES NOT COVER IS NOT MISSING. Each
 * language gets one line counting those sources, which show in English until translated in the studio.
 * MISSING is reported for Hindi and Bengali, as before: the English has changed, or it is not in
 * ENTRIES at all.
 *
 * RUN scripts/content-2026-12-25-research-network.ts FIRST as well: the projects and their team roles
 * are read from the projects it publishes, and run before it there are none to translate.
 *
 * RUN scripts/content-2026-12-24-workshops-and-copy.ts FIRST. Five English sources below are the words
 * that script leaves: the tagline, the About overview and DCH paragraphs (the Centre's name without "a"),
 * and the two research-area summaries it completes. Run before it, those five are reported MISSING.
 * scripts/content-2026-12-25-about-copy.ts runs next: the About page's opening, overview, Office and
 * leadership rows below translate the words it writes, and stay unused until it has run.
 * scripts/content-2026-12-25-research-areas.ts likewise: the three research-area summaries it shortens are
 * translated below, and the longer ones it replaces stay until it has run.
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
import { LANGUAGES, type LanguageCode, type PrefixedLocale } from "../lib/i18n/locales";
import { sectionStrings } from "../lib/i18n/sections";
import { parseSectionData } from "../lib/sections/schema";
import { brandingSettingsSchema, footerSettingsSchema } from "../lib/settings/schema";
// lib/i18n/content and lib/audit open the app's own client (lib/db): a second pool to close at the end.
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db: scriptDb, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/translate-content-2026-12-24.ts (operator script)";
const KEY_PAGES = ["", "about", "contact", "research", "people", "craft-explorer", "newsletter"];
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
  ["A centre built around a question", "एक प्रश्न के इर्द-गिर्द बना केंद्र", "একটি প্রশ্নকে ঘিরে গড়ে ওঠা কেন্দ্র"],
  [
    "How does a practice that was never written down survive contact with the present? Everything here — the archive, the fieldwork, the teaching and the tools — is an attempt to answer that in a way somebody can use.",
    "जो परिपाटी कभी लिखी ही नहीं गई, वह वर्तमान के संपर्क में आकर कैसे बची रहे? यहाँ का सब कुछ — संग्रह, क्षेत्र-कार्य, शिक्षण और उपकरण — इसी प्रश्न का ऐसा उत्तर देने का प्रयास है जो किसी के काम आ सके।",
    "যে রীতি কখনও লিখে রাখা হয়নি, বর্তমানের সংস্পর্শে এসে তা কীভাবে টিকে থাকবে? এখানকার সবকিছু — সংগ্রহ, ক্ষেত্রসমীক্ষা, শিক্ষাদান আর সরঞ্জাম — এই প্রশ্নের এমন উত্তর খোঁজার চেষ্টা, যা কারও কাজে লাগে।"
  ],
  ["Overview", "अवलोकन", "সংক্ষিপ্ত পরিচয়"],
  [
    `The ${CENTRE} at IIT Kharagpur, supported by the Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India, brings together research, technology, design and traditional knowledge to strengthen India's handicraft ecosystem through documentation, improved tools and processes, digital repositories, AI-enabled learning, design support and market-linked innovation under a unified AI-assisted Digital Portal. The Centre was initiated in March 2026.`,
    `विकास आयुक्त (हस्तशिल्प) कार्यालय, वस्त्र मंत्रालय, भारत सरकार द्वारा समर्थित, आईआईटी खड़गपुर स्थित ${CENTRE} अनुसंधान, प्रौद्योगिकी, डिज़ाइन और पारंपरिक ज्ञान को एक साथ लाता है, ताकि एक एकीकृत एआई-सहायित डिजिटल पोर्टल के अंतर्गत प्रलेखन, उन्नत उपकरणों और प्रक्रियाओं, डिजिटल भंडारों, एआई-सक्षम शिक्षण, डिज़ाइन सहायता और बाज़ार से जुड़े नवाचार के माध्यम से भारत के हस्तशिल्प पारिस्थितिकी तंत्र को सुदृढ़ किया जा सके। केंद्र की शुरुआत मार्च 2026 में हुई।`,
    `ভারত সরকারের বস্ত্র মন্ত্রকের উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয়ের সহায়তায়, আইআইটি খড়্গপুরের ${CENTRE} গবেষণা, প্রযুক্তি, ডিজাইন ও প্রথাগত জ্ঞানকে একত্র করে, যাতে একটি সমন্বিত এআই-সহায়ক ডিজিটাল পোর্টালের অধীনে নথিভুক্তি, উন্নত সরঞ্জাম ও প্রক্রিয়া, ডিজিটাল ভান্ডার, এআই-সক্ষম শিক্ষা, ডিজাইন-সহায়তা এবং বাজারমুখী উদ্ভাবনের মাধ্যমে ভারতের হস্তশিল্প বাস্তুতন্ত্রকে মজবুত করা যায়। কেন্দ্রটির সূচনা হয় 2026 সালের মার্চে।`
  ],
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
  ["About DCH", "विकास आयुक्त (हस्तशिल्प) कार्यालय के बारे में", "উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয় সম্পর্কে"],
  [
    `The Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India, promotes the growth, sustainability and competitiveness of India's handicraft sector. It has sponsored the ${CENTRE} at IIT Kharagpur to develop a unified, AI-enabled ecosystem integrating research, technology, design, knowledge, artisan support and market development.`,
    `विकास आयुक्त (हस्तशिल्प) कार्यालय, वस्त्र मंत्रालय, भारत सरकार, भारत के हस्तशिल्प क्षेत्र की वृद्धि, स्थिरता और प्रतिस्पर्धात्मकता को बढ़ावा देता है। इसने अनुसंधान, प्रौद्योगिकी, डिज़ाइन, ज्ञान, कारीगर सहायता और बाज़ार विकास को समेकित करने वाला एक एकीकृत, एआई-सक्षम पारिस्थितिकी तंत्र विकसित करने के लिए आईआईटी खड़गपुर स्थित ${CENTRE} को प्रायोजित किया है।`,
    `ভারত সরকারের বস্ত্র মন্ত্রকের উন্নয়ন কমিশনার (হস্তশিল্প)-এর কার্যালয় ভারতের হস্তশিল্প ক্ষেত্রের বৃদ্ধি, স্থিতিশীলতা ও প্রতিযোগিতার সক্ষমতা বাড়াতে কাজ করে। গবেষণা, প্রযুক্তি, ডিজাইন, জ্ঞান, কারিগর-সহায়তা ও বাজার উন্নয়নকে একত্র করে একটি সমন্বিত, এআই-সক্ষম বাস্তুতন্ত্র গড়ে তোলার জন্য এই কার্যালয় আইআইটি খড়্গপুরের ${CENTRE}-কে পৃষ্ঠপোষকতা করেছে।`
  ],
  [
    "The people responsible for the Centre's research, its archive and its teaching. The full directory lists everybody, including research assistants, students and visiting fellows.",
    "केंद्र के अनुसंधान, उसके संग्रह और उसके शिक्षण के लिए उत्तरदायी लोग। पूरी निर्देशिका में शोध सहायकों, विद्यार्थियों और अतिथि फ़ेलो सहित सभी के नाम हैं।",
    "কেন্দ্রের গবেষণা, সংগ্রহ ও শিক্ষাদানের দায়িত্বে থাকা মানুষেরা। পূর্ণ তালিকায় গবেষণা সহকারী, শিক্ষার্থী ও অতিথি ফেলোসহ সবার নাম আছে।"
  ],
  [
    "The people responsible for the Centre's research, its archive and its teaching. The full directory lists everybody, including researchers, students and visiting fellows.",
    "केंद्र के अनुसंधान, उसके संग्रह और उसके शिक्षण के लिए उत्तरदायी लोग। पूरी निर्देशिका में शोधकर्ताओं, विद्यार्थियों और अतिथि फ़ेलो सहित सभी के नाम हैं।",
    "কেন্দ্রের গবেষণা, সংগ্রহ ও শিক্ষাদানের দায়িত্বে থাকা মানুষেরা। পূর্ণ তালিকায় গবেষক, শিক্ষার্থী ও অতিথি ফেলোসহ সবার নাম আছে।"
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
  ["Find us", "हमारा पता", "আমাদের ঠিকানা"],

  // ── Research areas ────────────────────────────────────────────────────────
  [
    "Science and Technology Behind Craft",
    "शिल्प के पीछे का विज्ञान और प्रौद्योगिकी",
    "কারুশিল্পের পেছনের বিজ্ঞান ও প্রযুক্তি"
  ],
  [
    "The “Science Behind Craft” research connects traditional artisan knowledge with science and technology. It examines materials, tools, processes, and their properties through experiments to validate traditional practices and develop safe, affordable improvements while preserving craft skills and knowledge.",
    "“शिल्प के पीछे का विज्ञान” अनुसंधान कारीगरों के पारंपरिक ज्ञान को विज्ञान और प्रौद्योगिकी से जोड़ता है। यह प्रयोगों के माध्यम से सामग्रियों, उपकरणों, प्रक्रियाओं और उनके गुणों की जाँच करता है, ताकि पारंपरिक पद्धतियों की पुष्टि हो सके और शिल्प-कौशल तथा ज्ञान को बचाए रखते हुए सुरक्षित, किफ़ायती सुधार विकसित किए जा सकें।",
    "“কারুশিল্পের পেছনের বিজ্ঞান” গবেষণা কারিগরদের প্রথাগত জ্ঞানকে বিজ্ঞান ও প্রযুক্তির সঙ্গে যুক্ত করে। পরীক্ষানিরীক্ষার মাধ্যমে এটি উপকরণ, সরঞ্জাম, প্রক্রিয়া ও সেগুলির বৈশিষ্ট্য খতিয়ে দেখে, যাতে প্রথাগত রীতিগুলির যথার্থতা যাচাই করা যায় এবং কারুশিল্পের দক্ষতা ও জ্ঞান অক্ষুণ্ণ রেখে নিরাপদ, সাশ্রয়ী উন্নতি ঘটানো যায়।"
  ],
  [
    "Toolkit Research, Assessment and Augmentation",
    "टूलकिट अनुसंधान, मूल्यांकन और संवर्धन",
    "টুলকিট গবেষণা, মূল্যায়ন ও সংবর্ধন"
  ],
  // ⚠ The English is this summary as scripts/content-2026-12-24-workshops-and-copy.ts leaves it, so that script
  // runs first. An import had cut the stored text off mid-word ("…and safety without comprom"); that script ends
  // it at the last whole word ("…and safety.").
  [
    "The Centre studies artisan tools, equipment, and workspaces in relation to materials, techniques, ergonomics, safety, and product quality. It documents existing tools and challenges while exploring improved, low-cost prototypes and appropriate technologies to enhance efficiency, productivity, and safety.",
    "केंद्र सामग्रियों, तकनीकों, श्रम-दक्षता विज्ञान (ergonomics), सुरक्षा और उत्पाद की गुणवत्ता के संदर्भ में कारीगरों के उपकरणों, साज़-सामान और कार्यस्थलों का अध्ययन करता है। यह मौजूदा उपकरणों और चुनौतियों का प्रलेखन करता है, और साथ ही दक्षता, उत्पादकता और सुरक्षा बढ़ाने के लिए उन्नत, कम लागत वाले प्रोटोटाइप और उपयुक्त प्रौद्योगिकियों की खोज करता है।",
    "কেন্দ্রটি উপকরণ, কৌশল, শ্রমদক্ষতা-বিজ্ঞান (ergonomics), নিরাপত্তা ও পণ্যের মানের নিরিখে কারিগরদের সরঞ্জাম, যন্ত্রপাতি ও কর্মক্ষেত্র নিয়ে গবেষণা করে। এটি বিদ্যমান সরঞ্জাম ও সমস্যাগুলি নথিভুক্ত করে, পাশাপাশি দক্ষতা, উৎপাদনশীলতা ও নিরাপত্তা বাড়াতে উন্নত, স্বল্প ব্যয়ের প্রোটোটাইপ ও উপযুক্ত প্রযুক্তির সন্ধান করে।"
  ],
  [
    "Craft Process and Traditional Knowledge Documentation",
    "शिल्प प्रक्रिया और पारंपरिक ज्ञान का प्रलेखन",
    "কারুশিল্পের প্রক্রিয়া ও প্রথাগত জ্ঞানের নথিভুক্তি"
  ],
  // ⚠ The English is this summary as scripts/content-2026-12-24-workshops-and-copy.ts leaves it, so that script
  // runs first. An import had cut the stored text off mid-word ("…the complete craft journe"); that script
  // completes it ("…the complete craft journey.").
  [
    "The Centre documents diverse Indian craft traditions through interviews, demonstrations, field observations, and multimedia records. It focuses on both visible techniques and artisans’ tacit knowledge, including material selection, tool control, quality assessment, and process timing, covering the complete craft journey.",
    "केंद्र साक्षात्कारों, प्रदर्शनों, क्षेत्रीय अवलोकनों और मल्टीमीडिया अभिलेखों के माध्यम से भारत की विविध शिल्प परंपराओं का प्रलेखन करता है। इसका ध्यान दिखाई देने वाली तकनीकों और कारीगरों के अंतर्निहित ज्ञान (tacit knowledge), दोनों पर है — जिसमें सामग्री का चयन, उपकरण पर नियंत्रण, गुणवत्ता का आकलन और प्रक्रिया का समय शामिल है — और यह शिल्प की पूरी यात्रा को समेटता है।",
    "কেন্দ্রটি সাক্ষাৎকার, হাতে-কলমে প্রদর্শন, ক্ষেত্র-পর্যবেক্ষণ ও মাল্টিমিডিয়া নথির মাধ্যমে ভারতের বৈচিত্র্যময় কারুশিল্প-ঐতিহ্য নথিভুক্ত করে। দৃশ্যমান কৌশল এবং কারিগরদের অন্তর্নিহিত জ্ঞান (tacit knowledge) — দুয়েরই ওপর এর মনোযোগ, যার মধ্যে রয়েছে উপকরণ বাছাই, সরঞ্জামের নিয়ন্ত্রণ, মান যাচাই ও প্রক্রিয়ার সময়জ্ঞান — এবং এটি কারুশিল্পের সম্পূর্ণ যাত্রাপথকে ধরে রাখে।"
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
  keep("Rajendra Mishra School of Engineering and Entrepreneurship"),
  [
    `${CENTRE} at IIT Kharagpur, Faculty, Rajendra Misra School of Engineering Entrepreneurship`,
    `आईआईटी खड़गपुर स्थित ${CENTRE}; संकाय सदस्य, Rajendra Misra School of Engineering Entrepreneurship`,
    `আইআইটি খড়্গপুরের ${CENTRE}; অধ্যাপক, Rajendra Misra School of Engineering Entrepreneurship`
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
    mni: "ꯃꯔꯨꯑꯣꯢꯕꯥ ꯂꯃꯥꯢ",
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
    mni: "ꯑꯩꯈꯣꯢꯒꯤ ꯃꯔꯝꯗꯥ",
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
    sat: "ᱟᱹᱜᱩᱣᱟᱹᱠᱳ",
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
    mni: "ꯊꯤꯖꯤꯟꯕꯥ",
    mr: "संशोधन",
    ne: "अनुसन्धान",
    or: "ଗବେଷଣା",
    pa: "ਖੋਜ",
    sa: "अनुसन्धानम्",
    sat: "ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ",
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
    sat: "ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱴᱳᱴᱷᱟᱠᱳ",
    sd: "تحقيقي ميدان",
    ta: "ஆராய்ச்சிப் பகுதிகள்",
    te: "పరిశోధన రంగాలు",
    ur: "تحقیقی میدان"
  },
  "Projects": {
    as: "প্ৰকল্প",
    brx: "सानखांखिफोर",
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
    sat: "ᱯᱨᱚᱡᱮᱠᱴᱠᱳ",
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
    sat: "ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤᱠᱳ",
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
    mni: "ꯃꯤꯑꯣꯢꯁꯤꯡ",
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
    mni: "ꯈꯣꯝꯖꯤꯟꯕꯥ",
    mr: "संग्रह",
    ne: "संग्रह",
    or: "ସଂଗ୍ରହ",
    pa: "ਪੁਰਾਲੇਖ",
    sa: "संग्रहः",
    sat: "ᱥᱟᱸᱧᱪᱟᱣ",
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
    mni: "ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ ꯌꯦꯡꯁꯤꯟꯕꯥ",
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
    sat: "ᱠᱷᱚᱵᱚᱨ ᱟᱨ ᱜᱷᱚᱴᱚᱱᱟᱠᱳ",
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
    sat: "ᱜᱷᱚᱴᱚᱱᱟᱠᱳ",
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
    mni: "ꯄꯥꯎ ꯐꯥꯎꯅꯕꯥ",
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
    sat: "ᱵᱮᱵᱷᱟᱨ ᱥᱩᱵᱤᱛᱟ",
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
    ks: "انسان مرکزی طریقہٕ، زمینی حقیقتن سٟتؠ جُڑِتھ ٹیکنالوجی تہٕ اے آئی پؠٹھ مبنی حلن ہٕنٛدِ ذریعہٕ دستکٲری متعلق معلوماتن ہٕنٛز دستاویز بندی تہٕ ترسیل، تہٕ دستکارن ہٕندین مسئلن ہُنٛد حل۔",
    mai: "मानव-संचालित दृष्टिकोण, जमीनसँ जुड़ल प्रौद्योगिकी आ एआई-संचालित समाधानक माध्यमसँ शिल्प संबंधी जानकारीक प्रलेखन आ प्रसार, तथा कारीगर सभक समस्याक समाधान।",
    ml: "മനുഷ്യർ നയിക്കുന്ന സമീപനം, യാഥാർഥ്യത്തിൽ വേരൂന്നിയ സാങ്കേതികവിദ്യ, എഐ അധിഷ്ഠിത പരിഹാരങ്ങൾ എന്നിവയിലൂടെ കരകൗശല വിവരങ്ങളുടെ രേഖപ്പെടുത്തലും പ്രചാരണവും, കരകൗശല കലാകാരന്മാരുടെ പ്രശ്നങ്ങൾക്കുള്ള പരിഹാരവും.",
    mni: "ꯃꯤꯑꯣꯢꯕꯅꯥ ꯂꯝꯖꯤꯡꯕꯥ ꯂꯝꯕꯤ, ꯑꯁꯦꯡꯕꯥ ꯐꯤꯚꯝꯗꯥ ꯌꯨꯝꯐꯝ ꯑꯣꯢꯕꯥ ꯇꯦꯛꯅꯣꯂꯣꯖꯤ ꯑꯃꯁꯨꯡ ꯑꯦꯑꯥꯢꯅꯥ ꯂꯝꯖꯤꯡꯕꯥ ꯁꯣꯜꯌꯨꯁꯟꯁꯤꯡ ꯁꯤꯖꯤꯟꯅꯗꯨꯅꯥ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯃꯔꯣꯜꯁꯤꯡ ꯗꯣꯀꯨꯃꯦꯟꯠ ꯇꯧꯕꯥ ꯑꯃꯁꯨꯡ ꯁꯟꯗꯣꯛꯄꯥ, ꯑꯃꯁꯨꯡ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ ꯃꯤꯑꯣꯢꯁꯤꯡꯒꯤ ꯑꯋꯥꯕꯁꯤꯡ ꯂꯣꯢꯍꯟꯕꯥ꯫",
    mr: "मानवचालित दृष्टिकोन, वास्तवाधारित तंत्रज्ञान आणि एआय-आधारित उपाय यांच्या साहाय्याने हस्तकलेच्या माहितीचे दस्तऐवजीकरण व प्रसार, आणि कारागिरांच्या समस्यांचे निराकरण.",
    ne: "मानवचालित दृष्टिकोण, यथार्थमा आधारित प्रविधि र एआईमा आधारित समाधानमार्फत हस्तकलासम्बन्धी जानकारीको अभिलेखीकरण र प्रसार, र कारीगरहरूका समस्याको समाधान।",
    or: "ମାନବ-ଚାଳିତ ଦୃଷ୍ଟିକୋଣ, ବାସ୍ତବଭିତ୍ତିକ ପ୍ରଯୁକ୍ତି ଏବଂ ଏଆଇ-ଚାଳିତ ସମାଧାନ ମାଧ୍ୟମରେ କାରୁଶିଳ୍ପ ସମ୍ବନ୍ଧୀୟ ତଥ୍ୟର ଲିପିବଦ୍ଧକରଣ ଓ ପ୍ରସାର, ଏବଂ କାରିଗରମାନଙ୍କ ସମସ୍ୟାର ସମାଧାନ।",
    pa: "ਮਨੁੱਖ-ਸੰਚਾਲਿਤ ਪਹੁੰਚ, ਜ਼ਮੀਨੀ ਹਕੀਕਤਾਂ ਨਾਲ ਜੁੜੀ ਟੈਕਨੋਲੋਜੀ ਅਤੇ ਏਆਈ-ਆਧਾਰਿਤ ਹੱਲਾਂ ਰਾਹੀਂ ਦਸਤਕਾਰੀ ਸਬੰਧੀ ਜਾਣਕਾਰੀ ਦਾ ਦਸਤਾਵੇਜ਼ੀਕਰਨ ਅਤੇ ਪਸਾਰ, ਅਤੇ ਕਾਰੀਗਰਾਂ ਦੀਆਂ ਸਮੱਸਿਆਵਾਂ ਦਾ ਹੱਲ।",
    sa: "मानवचालितेन दृष्टिकोणेन, यथार्थाधारितया प्रौद्योगिक्या, एआई-आधारितैः समाधानैः च हस्तकला-सूचनायाः प्रलेखनं प्रसारणं च, शिल्पिनां समस्यानां समाधानं च।",
    sat: "ᱦᱚᱲ ᱛᱮ ᱪᱟᱞᱟᱜ ᱦᱚᱨᱟ, ᱥᱟᱹᱨᱤ ᱠᱟᱹᱢᱤ ᱨᱮ ᱡᱚᱲᱟᱣ ᱴᱮᱠᱱᱚᱞᱚᱡᱤ ᱟᱨ ᱮᱟᱤ ᱛᱮ ᱪᱟᱞᱟᱜ ᱩᱯᱟᱹᱭ ᱦᱚᱛᱮᱛᱮ ᱠᱟᱹᱨᱤ ᱵᱟᱵᱚᱛ ᱠᱷᱚᱵᱚᱨ ᱚᱞ ᱫᱚᱦᱚ ᱟᱨ ᱯᱟᱥᱱᱟᱣ, ᱟᱨ ᱠᱟᱹᱨᱤᱜᱚᱞᱠᱳᱣᱟᱜ ᱟᱱᱟᱴ ᱥᱟᱦᱟ᱾",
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
    mni: "Centre of Excellence-ꯒꯤ ꯊꯤꯖꯤꯟꯕꯥ, ꯃꯤꯑꯣꯢꯁꯤꯡ, ꯄꯥꯕ꯭ꯂꯤꯀꯦꯁꯟꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯍꯤꯡꯂꯤꯕꯥ ꯈꯣꯝꯖꯤꯟꯕꯥ꯫",
    mr: "Centre of Excellence चे संशोधन, व्यक्ती, प्रकाशने आणि जिवंत संग्रह.",
    ne: "Centre of Excellence को अनुसन्धान, व्यक्तिहरू, प्रकाशनहरू र जीवित संग्रह।",
    or: "Centre of Excellence-ର ଗବେଷଣା, ବ୍ୟକ୍ତିବର୍ଗ, ପ୍ରକାଶନ ଏବଂ ଜୀବନ୍ତ ସଂଗ୍ରହ।",
    pa: "Centre of Excellence ਦੀ ਖੋਜ, ਲੋਕ, ਪ੍ਰਕਾਸ਼ਨ ਅਤੇ ਜੀਵੰਤ ਪੁਰਾਲੇਖ।",
    sa: "Centre of Excellence इत्यस्य अनुसन्धानं, जनाः, प्रकाशनानि, जीवन्तः संग्रहः च।",
    sat: "Centre of Excellence ᱨᱮᱭᱟᱜ ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ, ᱦᱚᱲ, ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤ ᱟᱨ ᱡᱤᱣᱤᱫ ᱥᱟᱸᱧᱪᱟᱣ᱾",
    sd: "Centre of Excellence: تحقيق، ماڻهو، اشاعتون ۽ جيئرو ذخيرو.",
    ta: "Centre of Excellence மையத்தின் ஆராய்ச்சி, நபர்கள், வெளியீடுகள் மற்றும் உயிர்ப்புள்ள களஞ்சியம்.",
    te: "Centre of Excellence కేంద్రం పరిశోధన, వ్యక్తులు, ప్రచురణలు మరియు సజీవ భాండాగారం.",
    ur: "Centre of Excellence کی تحقیق، افراد، مطبوعات اور زندہ ذخیرہ۔"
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
    mni: "ꯀꯦꯟꯗ꯭ꯔꯒꯤ ꯃꯔꯝꯗꯥ",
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
    sat: "ᱥᱮᱱᱴᱟᱨ ᱨᱮᱭᱟᱜ ᱢᱟᱲᱟᱝ ᱧᱮᱞ, ᱢᱤᱥᱚᱱ, ᱱᱟᱜᱟᱢ, ᱟᱹᱜᱩᱣᱟᱹᱠᱳ ᱟᱨ ᱥᱟᱡᱟᱣ᱾",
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
    mni: "ꯀꯦꯟꯗ꯭ꯔ, ꯃꯁꯤꯒꯤ ꯗꯤꯄꯥꯔꯠꯃꯦꯟꯠꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯃꯁꯤꯒꯤ ꯃꯤꯑꯣꯢꯁꯤꯡꯒꯥ ꯀꯔꯝꯅꯥ ꯄꯥꯎ ꯐꯥꯎꯅꯒꯗꯒꯦ꯫",
    mr: "केंद्र, त्याचे विभाग आणि तेथील व्यक्तींशी संपर्क कसा साधावा.",
    ne: "केन्द्र, यसका विभाग र यहाँका व्यक्तिहरूसँग कसरी सम्पर्क गर्ने।",
    or: "କେନ୍ଦ୍ର, ଏହାର ବିଭାଗଗୁଡ଼ିକ ଏବଂ ଏହାର ବ୍ୟକ୍ତିବର୍ଗଙ୍କ ସହିତ କିପରି ଯୋଗାଯୋଗ କରିବେ।",
    pa: "ਕੇਂਦਰ, ਇਸ ਦੇ ਵਿਭਾਗਾਂ ਅਤੇ ਇਸ ਦੇ ਲੋਕਾਂ ਤੱਕ ਕਿਵੇਂ ਪਹੁੰਚੀਏ।",
    sa: "केन्द्रेण, तस्य विभागैः, तत्रत्यैः जनैः च सह कथं सम्पर्कः करणीयः।",
    sat: "ᱥᱮᱱᱴᱟᱨ, ᱳᱱᱟ ᱨᱮᱭᱟᱜ ᱵᱤᱵᱷᱟᱜᱽᱠᱳ ᱟᱨ ᱳᱱᱟ ᱨᱮᱱ ᱦᱚᱲ ᱴᱷᱮᱱ ᱪᱮᱫ ᱞᱮᱠᱟ ᱥᱮᱴᱮᱨ ᱫᱟᱲᱮᱭᱟᱜ-ᱟ᱾",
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
    ks: "اکِس سوالس پؠٹھ بناونہٕ آمُت اکھ مرکز۔",
    mai: "एकटा प्रश्नक चारूकात बनल केंद्र।",
    ml: "ഒരു ചോദ്യത്തെ ചുറ്റിപ്പറ്റി കെട്ടിപ്പടുത്ത കേന്ദ്രം.",
    mni: "ꯋꯥꯍꯪ ꯑꯃꯕꯨ ꯃꯌꯥꯏ ꯑꯣꯏꯅ ꯁꯦꯝꯈꯤꯕ ꯀꯦꯟꯗ꯭ꯔ ꯑꯃꯥ꯫",
    mr: "एका प्रश्नाभोवती उभारलेले केंद्र.",
    ne: "एउटा प्रश्नको वरिपरि बनाइएको केन्द्र।",
    or: "ଏକ ପ୍ରଶ୍ନକୁ ଆଧାର କରି ଗଢ଼ାଯାଇଥିବା କେନ୍ଦ୍ର।",
    pa: "ਇੱਕ ਸਵਾਲ ਦੁਆਲੇ ਉਸਰਿਆ ਕੇਂਦਰ।",
    sa: "एकं प्रश्नम् आधृत्य निर्मितं केन्द्रम्।",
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
    ks: "سون تحقیق",
    mai: "हमरा सभक अनुसंधान",
    ml: "ഞങ്ങളുടെ ഗവേഷണം",
    mni: "ꯑꯩꯈꯣꯏꯒꯤ ꯊꯤꯖꯤꯟꯕ",
    mr: "आमचे संशोधन",
    ne: "हाम्रो अनुसन्धान",
    or: "ଆମର ଗବେଷଣା",
    pa: "ਸਾਡੀ ਖੋਜ",
    sa: "अस्माकम् अनुसन्धानम्",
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
    ks: "آئی آئی ٹی کھڑگپورس منٛز قٲیِم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform، یتھ دفتر ترقیاتی کمشنر (دستکٲری)، وزارت ٹیکسٹائل، حکومت ہند مدد دِوان چھُ، چھُ ہندوستٲنی دستکٲری ہُنٛد ماحولیاتی نظام مضبوط بناونہٕ خٲطرٕ تحقیق، ٹیکنالوجی، ڈیزائن تہٕ روایتی علم اکھ جاے اَنان۔",
    mai: "विकास आयुक्त (हस्तशिल्प)क कार्यालय, वस्त्र मंत्रालय, भारत सरकार द्वारा समर्थित, आईआईटी खड़गपुर स्थित Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform भारतक हस्तशिल्प पारिस्थितिकी तंत्रकेँ सुदृढ़ करबाक लेल अनुसंधान, प्रौद्योगिकी, डिजाइन आ पारंपरिक ज्ञानकेँ एक संग अनैत अछि।",
    ml: "കരകൗശല വികസന കമ്മീഷണറുടെ ഓഫീസ്, ടെക്സ്റ്റൈൽസ് മന്ത്രാലയം, ഭാരത സർക്കാർ നൽകുന്ന പിന്തുണയോടെ, ഐഐടി ഖരഗ്പുരിലെ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform കേന്ദ്രം ഇന്ത്യയുടെ കരകൗശല ആവാസവ്യവസ്ഥയെ ശക്തിപ്പെടുത്താൻ ഗവേഷണം, സാങ്കേതികവിദ്യ, ഡിസൈൻ, പരമ്പരാഗത അറിവ് എന്നിവയെ ഒന്നിപ്പിക്കുന്നു.",
    mni: "ꯑꯣꯐꯤꯁ ꯑꯣꯐ ꯗꯤ ꯗꯤꯚꯦꯂꯞꯃꯦꯟꯠ ꯀꯃꯤꯁꯅꯔ (ꯍꯦꯟꯗꯤꯀ꯭ꯔꯥꯐ꯭ꯠꯁ), ꯇꯦꯛꯁꯇꯥꯏꯜꯁ ꯃꯟꯇ꯭ꯔꯥꯂꯌ, ꯚꯥꯔꯠ ꯁꯔꯀꯥꯔꯅ ꯃꯇꯦꯡ ꯄꯥꯡꯂꯤꯕ, ꯑꯥꯏ.ꯑꯥꯏ.ꯇꯤ. ꯈꯔꯒꯄꯨꯔꯗ ꯂꯩꯕ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-ꯅ ꯚꯥꯔꯠꯀꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯏꯀꯣꯁꯤꯁ꯭ꯇꯦꯝ ꯃꯄꯥꯉ꯭ꯒꯜ ꯀꯅꯈꯠꯍꯟꯅꯕ ꯊꯤꯖꯤꯟꯕ, ꯇꯦꯛꯅꯣꯂꯣꯖꯤ, ꯗꯤꯖꯥꯏꯟ ꯑꯃꯁꯨꯡ ꯃꯃꯥꯡꯉꯩꯗꯒꯤ ꯂꯥꯛꯂꯤꯕ ꯂꯧꯁꯤꯡ ꯄꯨꯟꯁꯤꯟꯂꯤ꯫",
    mr: "विकास आयुक्त (हस्तकला) कार्यालय, वस्त्रोद्योग मंत्रालय, भारत सरकार यांच्या पाठबळाने, आयआयटी खरगपूर येथील Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform हे भारताच्या हस्तकला परिसंस्थेला बळकट करण्यासाठी संशोधन, तंत्रज्ञान, डिझाइन आणि पारंपरिक ज्ञान एकत्र आणते.",
    ne: "विकास आयुक्त (हस्तकला) कार्यालय, कपडा मन्त्रालय, भारत सरकारको सहयोगमा, आईआईटी खड्गपुरस्थित Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ले भारतको हस्तकला पारिस्थितिक प्रणालीलाई सुदृढ बनाउन अनुसन्धान, प्रविधि, डिजाइन र परम्परागत ज्ञानलाई एकै ठाउँमा ल्याउँछ।",
    or: "ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ କାର୍ଯ୍ୟାଳୟ, ବୟନ ମନ୍ତ୍ରଣାଳୟ, ଭାରତ ସରକାରଙ୍କ ସହାୟତାରେ, ଆଇଆଇଟି ଖଡ଼ଗପୁରର Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ଭାରତର ହସ୍ତଶିଳ୍ପ ପରିସଂସ୍ଥାକୁ ସୁଦୃଢ଼ କରିବା ପାଇଁ ଗବେଷଣା, ପ୍ରଯୁକ୍ତି, ଡିଜାଇନ୍ ଏବଂ ପାରମ୍ପରିକ ଜ୍ଞାନକୁ ଏକାଠି କରେ।",
    pa: "ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦਫ਼ਤਰ, ਟੈਕਸਟਾਈਲ ਮੰਤਰਾਲਾ, ਭਾਰਤ ਸਰਕਾਰ ਦੀ ਸਹਾਇਤਾ ਨਾਲ, ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਵਿਖੇ ਸਥਿਤ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ਭਾਰਤ ਦੀ ਦਸਤਕਾਰੀ ਵਾਤਾਵਰਨ ਪ੍ਰਣਾਲੀ ਨੂੰ ਮਜ਼ਬੂਤ ਕਰਨ ਲਈ ਖੋਜ, ਟੈਕਨੋਲੋਜੀ, ਡਿਜ਼ਾਈਨ ਅਤੇ ਰਵਾਇਤੀ ਗਿਆਨ ਨੂੰ ਇਕੱਠਾ ਕਰਦਾ ਹੈ।",
    sa: "विकास-आयुक्त (हस्तशिल्प) कार्यालयस्य, वस्त्रमन्त्रालयस्य, भारतसर्वकारस्य समर्थनेन, आईआईटी खड्गपुर इत्यत्र स्थितं Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform इति केन्द्रं भारतस्य हस्तकला-पारिस्थितिकतन्त्रं सुदृढं कर्तुम् अनुसन्धानं, प्रौद्योगिकीं, डिजाइन, पारम्परिकं ज्ञानं च एकत्र आनयति।",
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
    ks: "امہِ ہٕنٛز کٲم چھےٚ دستاویز بندی، بہتر بناونہٕ آمٕتؠ اوزار تہٕ عمل، تہٕ ڈیجیٹل ذخیرن پؠٹھٕ اے آئی پؠٹھ مبنی ہیٚچھنس، ڈیزائنس منٛز مدد تہٕ بازرس سٟتؠ جُڑِتھ جدتس تام واتان، تہٕ یِم سٲری چھِ اکِس یکجا ڈیجیٹل پورٹلس منٛز شٲمل، یُس اے آئی ذریعہٕ مدد دِوان چھُ۔ مرکز آو مارچ 2026 منٛز شروع کرنہٕ۔",
    mai: "एकर काज प्रलेखन, उन्नत औजार आ प्रक्रिया तथा डिजिटल भंडार सभसँ लऽ कऽ एआई-सक्षम अध्ययन, डिजाइन सहायता आ बजारसँ जुड़ल नवाचार धरि पसरल अछि, आ ई सभ एकटा एकीकृत एआई-सहायित डिजिटल पोर्टलमे एक संग जुड़ल अछि। केंद्रक शुरुआत मार्च 2026मे भेल।",
    ml: "രേഖപ്പെടുത്തൽ, മെച്ചപ്പെട്ട പണിയായുധങ്ങളും പ്രക്രിയകളും, ഡിജിറ്റൽ കലവറകൾ എന്നിവ മുതൽ എഐ അധിഷ്ഠിത പഠനം, ഡിസൈൻ പിന്തുണ, വിപണിയുമായി ബന്ധിതമായ നവീകരണം എന്നിവ വരെ ഇതിന്റെ പ്രവർത്തനം വ്യാപിച്ചുകിടക്കുന്നു; ഇവയെല്ലാം എഐ സഹായത്തോടെ പ്രവർത്തിക്കുന്ന ഏകീകൃത ഡിജിറ്റൽ പോർട്ടലിൽ ഒന്നിപ്പിച്ചിരിക്കുന്നു. കേന്ദ്രം 2026 മാർച്ചിൽ ആരംഭിച്ചു.",
    mni: "ꯃꯁꯤꯒꯤ ꯊꯕꯛꯇ ꯗꯣꯀꯨꯃꯦꯟꯠ ꯇꯧꯕ, ꯐꯒꯠꯍꯜꯂꯕ ꯈꯨꯠꯂꯥꯏꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯄ꯭ꯔꯣꯁꯦꯁꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯗꯤꯖꯤꯇꯦꯜ ꯈꯣꯝꯖꯤꯟꯕꯁꯤꯡꯗꯒꯤ ꯍꯧꯔꯒ ꯑꯦꯑꯥꯏ ꯁꯤꯖꯤꯟꯅꯕ ꯇꯝꯕ, ꯗꯤꯖꯥꯏꯟꯗ ꯃꯇꯦꯡ ꯄꯥꯡꯕ ꯑꯃꯁꯨꯡ ꯀꯩꯊꯦꯜꯒ ꯃꯔꯤ ꯂꯩꯅꯕ ꯑꯅꯧꯕ ꯁꯦꯝꯕ ꯐꯥꯎꯕ ꯌꯥꯎꯏ, ꯑꯃꯁꯨꯡ ꯃꯁꯤ ꯄꯨꯝꯅꯃꯛ ꯑꯦꯑꯥꯏꯅ ꯃꯇꯦꯡ ꯄꯥꯡꯕ ꯑꯄꯨꯟꯕ ꯗꯤꯖꯤꯇꯦꯜ ꯄꯣꯔꯇꯦꯜ ꯑꯃꯗ ꯄꯨꯟꯅ ꯂꯩ꯫ ꯀꯦꯟꯗ꯭ꯔ ꯑꯁꯤ ꯃꯥꯔꯆ 2026ꯗ ꯍꯧꯔꯛꯈꯤ꯫",
    mr: "त्याचे कार्य दस्तऐवजीकरण, सुधारित साधने व प्रक्रिया आणि डिजिटल भांडारे यांपासून एआय-सक्षम शिक्षण, डिझाइन साहाय्य आणि बाजारपेठेशी जोडलेला नवोपक्रम यांपर्यंत विस्तारलेले आहे, आणि हे सर्व एका एकीकृत एआय-साहाय्यित डिजिटल पोर्टलमध्ये एकत्र जोडलेले आहे. केंद्राची सुरुवात मार्च 2026 मध्ये झाली.",
    ne: "यसको काम अभिलेखीकरण, सुधारिएका औजार र प्रक्रिया तथा डिजिटल भण्डारदेखि एआई-सक्षम सिकाइ, डिजाइन सहयोग र बजारसँग जोडिएको नवप्रवर्तनसम्म फैलिएको छ, र यी सबै एउटा एकीकृत, एआईको सहायतामा सञ्चालित डिजिटल पोर्टलमा एकसाथ जोडिएका छन्। केन्द्रको सुरुआत मार्च 2026 मा भएको हो।",
    or: "ଏହାର କାମ ଲିପିବଦ୍ଧକରଣ, ଉନ୍ନତ ଉପକରଣ ଓ ପ୍ରକ୍ରିୟା ଏବଂ ଡିଜିଟାଲ ଭଣ୍ଡାରଠାରୁ ଆରମ୍ଭ କରି ଏଆଇ-ସକ୍ଷମ ଶିକ୍ଷଣ, ଡିଜାଇନ୍ ସହାୟତା ଏବଂ ବଜାର ସହିତ ସଂଯୁକ୍ତ ନବସୃଜନ ପର୍ଯ୍ୟନ୍ତ ବିସ୍ତୃତ, ଏବଂ ଏ ସମସ୍ତ ଏକ ଏକୀକୃତ, ଏଆଇର ସହାୟତାରେ ଚାଳିତ ଡିଜିଟାଲ ପୋର୍ଟାଲରେ ଏକାଠି ଯୋଡ଼ାଯାଇଛି। କେନ୍ଦ୍ରର ଆରମ୍ଭ 2026 ମସିହା ମାର୍ଚ୍ଚ ମାସରେ ହୋଇଥିଲା।",
    pa: "ਇਸ ਦਾ ਕੰਮ ਦਸਤਾਵੇਜ਼ੀਕਰਨ, ਬਿਹਤਰ ਸੰਦਾਂ ਅਤੇ ਪ੍ਰਕਿਰਿਆਵਾਂ, ਡਿਜੀਟਲ ਭੰਡਾਰਾਂ ਤੋਂ ਲੈ ਕੇ ਏਆਈ-ਆਧਾਰਿਤ ਸਿੱਖਿਆ, ਡਿਜ਼ਾਈਨ ਸਹਾਇਤਾ ਅਤੇ ਬਾਜ਼ਾਰ ਨਾਲ ਜੁੜੀ ਨਵੀਨਤਾ ਤੱਕ ਫੈਲਿਆ ਹੋਇਆ ਹੈ; ਇਹ ਸਭ ਏਆਈ ਦੀ ਮਦਦ ਨਾਲ ਚੱਲਣ ਵਾਲੇ ਇੱਕ ਏਕੀਕ੍ਰਿਤ ਡਿਜੀਟਲ ਪੋਰਟਲ ਵਿੱਚ ਜੁੜੇ ਹੋਏ ਹਨ। ਕੇਂਦਰ ਦੀ ਸ਼ੁਰੂਆਤ ਮਾਰਚ 2026 ਵਿੱਚ ਹੋਈ।",
    sa: "अस्य कार्यं प्रलेखनात्, उन्नतेभ्यः उपकरणेभ्यः प्रक्रियाभ्यः च, डिजिटल्-भण्डारेभ्यः च आरभ्य एआई-सक्षम-अध्ययनं, डिजाइन-साहाय्यं, विपणि-सम्बद्ध-नवाचारं च यावत् प्रसृतम्, तत् सर्वं च एकस्मिन् एकीकृते एआई-साहाय्ययुक्ते डिजिटल्-पोर्टले संयोजितम्। केन्द्रस्य आरम्भः 2026 तमे वर्षे मार्च मासे अभवत्।",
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
    ks: "یہِ دفتر چھُ ہندوستٲنی دستکٲری شعبس منٛز نشوونما، پائیداری تہٕ مسابقتی صلاحیتس فروغ دِوان، تہٕ دفترن چھُ آئی آئی ٹی کھڑگپورس منٛز قٲیِم Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform سپانسر کوٚرمُت، تاکہِ تحقیق، ٹیکنالوجی، ڈیزائن، علم، دستکارن خٲطرٕ مدد تہٕ بازرٕچ ترقی مربوط کرن وول اکھ یکجا، اے آئی پؠٹھ مبنی ماحولیاتی نظام تیار گژھِ۔",
    mai: "ई कार्यालय भारतक हस्तशिल्प क्षेत्रक वृद्धि, स्थिरता आ प्रतिस्पर्धात्मकताकेँ बढ़ावा दैत अछि, आ अनुसंधान, प्रौद्योगिकी, डिजाइन, ज्ञान, कारीगर सहायता आ बजार विकासकेँ समन्वित करएवला एकटा एकीकृत, एआई-सक्षम पारिस्थितिकी तंत्र विकसित करबाक लेल आईआईटी खड़गपुर स्थित Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform केँ प्रायोजित कएने अछि।",
    ml: "ഇന്ത്യയുടെ കരകൗശല മേഖലയുടെ വളർച്ച, സുസ്ഥിരത, മത്സരക്ഷമത എന്നിവ ഈ ഓഫീസ് പ്രോത്സാഹിപ്പിക്കുന്നു; ഗവേഷണം, സാങ്കേതികവിദ്യ, ഡിസൈൻ, അറിവ്, കരകൗശല കലാകാരന്മാർക്കുള്ള പിന്തുണ, വിപണി വികസനം എന്നിവ സംയോജിപ്പിക്കുന്ന ഏകീകൃതവും എഐ അധിഷ്ഠിതവുമായ ഒരു ആവാസവ്യവസ്ഥ വികസിപ്പിക്കുന്നതിനായി ഐഐടി ഖരഗ്പുരിലെ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform കേന്ദ്രത്തെ സ്പോൺസർ ചെയ്തിട്ടുമുണ്ട്.",
    mni: "ꯑꯣꯐꯤꯁ ꯑꯁꯤꯅ ꯚꯥꯔꯠꯀꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯁꯔꯨꯛꯀꯤ ꯍꯦꯟꯒꯠꯂꯛꯄ, ꯃꯈꯥ ꯆꯠꯊꯕ ꯉꯝꯕ ꯑꯃꯁꯨꯡ ꯀꯝꯄꯤꯇꯤꯁꯟ ꯇꯧꯕ ꯉꯝꯕ ꯃꯃꯥꯡꯗ ꯄꯨꯊꯣꯀꯤ, ꯑꯃꯁꯨꯡ ꯊꯤꯖꯤꯟꯕ, ꯇꯦꯛꯅꯣꯂꯣꯖꯤ, ꯗꯤꯖꯥꯏꯟ, ꯂꯧꯁꯤꯡ, ꯈꯨꯠꯁꯥ ꯍꯩꯕ ꯃꯤꯑꯣꯏꯁꯤꯡꯗ ꯃꯇꯦꯡ ꯄꯥꯡꯕ ꯑꯃꯁꯨꯡ ꯀꯩꯊꯦꯜ ꯆꯥꯎꯈꯠꯍꯟꯕ ꯄꯨꯟꯁꯤꯟꯕ ꯑꯄꯨꯟꯕ, ꯑꯦꯑꯥꯏ ꯁꯤꯖꯤꯟꯅꯕ ꯏꯀꯣꯁꯤꯁ꯭ꯇꯦꯝ ꯑꯃꯥ ꯁꯦꯝꯒꯠꯅꯕ ꯑꯥꯏ.ꯑꯥꯏ.ꯇꯤ. ꯈꯔꯒꯄꯨꯔꯗ ꯂꯩꯕ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-ꯕꯨ ꯁ꯭ꯄꯣꯟꯁꯔ ꯇꯧꯔꯦ꯫",
    mr: "हे कार्यालय भारताच्या हस्तकला क्षेत्राची वाढ, शाश्वतता आणि स्पर्धात्मकता यांना चालना देते, आणि संशोधन, तंत्रज्ञान, डिझाइन, ज्ञान, कारागीर साहाय्य आणि बाजारपेठ विकास यांचे एकात्मीकरण करणारी एकीकृत, एआय-सक्षम परिसंस्था विकसित करण्यासाठी त्याने आयआयटी खरगपूर येथील Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform प्रायोजित केले आहे.",
    ne: "यस कार्यालयले भारतको हस्तकला क्षेत्रको वृद्धि, दिगोपन र प्रतिस्पर्धात्मक क्षमताको प्रवर्द्धन गर्छ, र अनुसन्धान, प्रविधि, डिजाइन, ज्ञान, कारीगर सहयोग र बजार विकासलाई समेट्ने एउटा एकीकृत, एआई-सक्षम पारिस्थितिक प्रणाली विकास गर्न आईआईटी खड्गपुरस्थित Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform लाई प्रायोजन गरेको छ।",
    or: "ଏହି କାର୍ଯ୍ୟାଳୟ ଭାରତର ହସ୍ତଶିଳ୍ପ କ୍ଷେତ୍ରର ଅଭିବୃଦ୍ଧି, ସ୍ଥାୟିତ୍ୱ ଏବଂ ପ୍ରତିଯୋଗିତାମୂଳକ କ୍ଷମତାକୁ ପ୍ରୋତ୍ସାହିତ କରେ, ଏବଂ ଗବେଷଣା, ପ୍ରଯୁକ୍ତି, ଡିଜାଇନ୍, ଜ୍ଞାନ, କାରିଗର ସହାୟତା ଏବଂ ବଜାର ବିକାଶକୁ ସମନ୍ୱିତ କରୁଥିବା ଏକ ଏକୀକୃତ, ଏଆଇ-ସକ୍ଷମ ପରିସଂସ୍ଥା ଗଢ଼ିବା ପାଇଁ ଆଇଆଇଟି ଖଡ଼ଗପୁରର Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform-କୁ ପ୍ରାୟୋଜିତ କରିଛି।",
    pa: "ਇਹ ਦਫ਼ਤਰ ਭਾਰਤ ਦੇ ਦਸਤਕਾਰੀ ਖੇਤਰ ਦੇ ਵਾਧੇ, ਟਿਕਾਊਪਣ ਅਤੇ ਮੁਕਾਬਲੇ ਦੀ ਸਮਰੱਥਾ ਨੂੰ ਉਤਸ਼ਾਹਿਤ ਕਰਦਾ ਹੈ, ਅਤੇ ਇਸ ਨੇ ਖੋਜ, ਟੈਕਨੋਲੋਜੀ, ਡਿਜ਼ਾਈਨ, ਗਿਆਨ, ਕਾਰੀਗਰ ਸਹਾਇਤਾ ਅਤੇ ਬਾਜ਼ਾਰ ਵਿਕਾਸ ਨੂੰ ਆਪਸ ਵਿੱਚ ਜੋੜਨ ਵਾਲੀ ਇੱਕ ਏਕੀਕ੍ਰਿਤ, ਏਆਈ-ਆਧਾਰਿਤ ਵਾਤਾਵਰਨ ਪ੍ਰਣਾਲੀ ਵਿਕਸਿਤ ਕਰਨ ਲਈ ਆਈਆਈਟੀ ਖੜਗਪੁਰ ਵਿਖੇ ਸਥਿਤ Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform ਨੂੰ ਪ੍ਰਾਯੋਜਿਤ ਕੀਤਾ ਹੈ।",
    sa: "इदं कार्यालयं भारतस्य हस्तकला-क्षेत्रस्य वृद्धिं, स्थायित्वं, प्रतिस्पर्धा-क्षमतां च प्रोत्साहयति, अनेन च अनुसन्धान-प्रौद्योगिकी-डिजाइन-ज्ञान-शिल्पिसाहाय्य-विपणिविकासानां समन्वयकस्य एकीकृतस्य एआई-सक्षमस्य पारिस्थितिकतन्त्रस्य विकासाय आईआईटी खड्गपुर इत्यत्र स्थितं Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform इति केन्द्रं प्रायोजितम्।",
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
    sd: "مرڪز جا سڀ ماڻهو",
    ta: "மையத்தைச் சேர்ந்த அனைவரும்",
    te: "కేంద్రంలోని అందరూ",
    ur: "مرکز کے سب افراد"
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

/** A rich-text document with every text node translated, or null when any one has no translation. */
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
    .select("name", "designation", "department")
    .all()) {
    const unit: Unit = { name: `person ${person.name}`, hashes: [] };
    addText(unit, person.designation, `person ${person.name} designation`);
    addText(unit, person.department, `person ${person.name} department`);
    close(unit);
  }
  for (const area of await db.orm.public.ResearchArea.where(LIVE)
    .orderBy((row) => row.title.asc())
    .select("slug", "title", "summary")
    .all()) {
    const unit: Unit = { name: `research area ${area.slug}`, hashes: [] };
    addText(unit, area.title, `research area ${area.slug} title`);
    addText(unit, area.summary, `research area ${area.slug} summary`);
    close(unit);
  }
  for (const project of await db.orm.public.Project.where(LIVE)
    .orderBy([(row) => row.sortOrder.asc(), (row) => row.slug.asc()])
    .select("slug", "title", "tagline", "summary")
    .include("members", (members) => members.orderBy((row) => row.position.asc()).select("role"))
    .all()) {
    const unit: Unit = { name: `project ${project.slug}`, hashes: [] };
    addText(unit, project.title, `project ${project.slug} title`);
    addText(unit, project.tagline, `project ${project.slug} tagline`);
    addText(unit, project.summary, `project ${project.slug} summary`);
    close(unit);
    const roles: Unit = { name: `project ${project.slug} (team roles)`, hashes: [] };
    for (const member of project.members) addText(roles, member.role, `project ${project.slug} role`);
    close(roles);
  }
  for (const craft of await db.orm.public.Craft.where(LIVE)
    .orderBy((row) => row.name.asc())
    .select("slug", "name", "summary")
    .all()) {
    const unit: Unit = { name: `craft ${craft.slug}`, hashes: [] };
    addText(unit, craft.name, `craft ${craft.slug} name`);
    addText(unit, craft.summary, `craft ${craft.slug} summary`);
    close(unit);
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

interface Outside {
  english: number;
  studio: number;
}

interface Plan {
  steps: Step[];
  navigation: Step[];
  outside: Record<NavigationLocale, Outside>;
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
  const outside = Object.fromEntries(NAVIGATION_LOCALES.map((locale) => [locale, { english: 0, studio: 0 }])) as Record<
    NavigationLocale,
    Outside
  >;
  for (const source of sources.values()) {
    const entry = source.kind === "TEXT" ? NAVIGATION_TABLE.get(matchKey(source.value as string)) : undefined;
    for (const locale of NAVIGATION_LOCALES) {
      const text = entry?.[locale] ?? null;
      const doc = source.kind === "DOC" ? translateDoc(source.value, locale) : null;
      const row = existing.get(`${locale}:${source.hash}`);
      if (text === null && !isRichDoc(doc)) {
        if (row) outside[locale].studio += 1;
        else outside[locale].english += 1;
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
  return { steps, navigation, outside, units };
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

function report(steps: readonly Step[], units: readonly Unit[]): void {
  printSteps(steps);

  const tally: Record<string, number> = {};
  for (const step of steps) tally[`${step.locale} ${step.outcome}`] = (tally[`${step.locale} ${step.outcome}`] ?? 0) + 1;
  console.log(`\nstrings: ${JSON.stringify(tally)}`);

  for (const locale of SCRIPT_LOCALES) {
    const ready = new Set(
      steps.filter((step) => step.locale === locale && step.outcome !== "MISSING").map((step) => step.source.hash)
    );
    const english = units.filter((unit) => unit.hashes.some((hash) => !ready.has(hash)));
    console.log(
      `\n${locale}: ${units.length - english.length} of ${units.length} blocks, records and menu items will show translated` +
        (english.length ? "; these stay English (marked lang=\"en\") until translated in the studio:" : ".")
    );
    for (const unit of english) {
      const missing = unit.hashes.filter((hash) => !ready.has(hash)).length;
      console.log(`  ${unit.name} — ${missing} of ${unit.hashes.length} strings untranslated`);
    }
  }

  const unused = [...TABLE.keys()].filter((key) => !used.has(key));
  if (unused.length) {
    console.log(`\n${unused.length} translations in this script match nothing stored (the English has changed, or the block is hidden):`);
    for (const key of unused) console.log(`  ${short(key)}`);
  }
}

function reportNavigation(steps: readonly Step[], outside: Readonly<Record<NavigationLocale, Outside>>): void {
  console.log(`\nThe other languages, for the ${NAVIGATION_TABLE.size} navigation strings in NAVIGATION only:`);
  printSteps(steps);
  console.log("");
  for (const locale of NAVIGATION_LOCALES) {
    const own = steps.filter((step) => step.locale === locale);
    const count = (outcome: Outcome): number => own.filter((step) => step.outcome === outcome).length;
    const planned =
      own.length > 0
        ? `${count("ADD")} ${APPLY ? "added" : "to add"}, ${count("DONE")} done, ${count("SKIPPED")} skipped`
        : "nothing in NAVIGATION yet";
    const studio = outside[locale].studio > 0 ? `, and ${outside[locale].studio} more already translated in the studio` : "";
    console.log(`${locale}: ${planned}; ${outside[locale].english} sources outside this table, shown in English${studio}.`);
  }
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
    const { steps, navigation, outside, units } = await plan(scriptDb);
    report(steps, units);
    reportNavigation(navigation, outside);
    return;
  }
  const [written, writtenNavigation] = await scriptDb.transaction(
    async (tx) => {
      const { steps, navigation, outside, units } = await plan(tx);
      report(steps, units);
      reportNavigation(navigation, outside);
      return [await write(tx, steps), await write(tx, navigation)] as const;
    },
    { timeout: 120_000 }
  );
  console.log(
    `\n${written} translations written, each with its audit entry. The language pages pick them up ` +
      "within five minutes (their revalidate window), or at once after any save in the studio."
  );
  console.log(
    `${writtenNavigation} navigation translations written in the other languages, each with its audit entry. ` +
      "A language's pages show them once it is served (LOCALES in lib/i18n/locales.ts)."
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
