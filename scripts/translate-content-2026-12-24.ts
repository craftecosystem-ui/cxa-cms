/**
 * The first Hindi and Bengali translations of the site's stored words — the key pages' blocks, the
 * people's roles, the research areas, the menus and the tagline — written into the translation memory
 * (`content_translations`, docs/ARCHITECTURE.md §8) on 2026-12-24.
 *
 *   npx tsx scripts/translate-content-2026-12-24.ts            # preview: prints the plan, writes nothing
 *   npx tsx scripts/translate-content-2026-12-24.ts --apply    # writes the rows and their audit entries
 *
 * Reads DATABASE_URL from the environment. ⚠ `.env` here is the LOCAL database; pass production's URL
 * on the command line to write there.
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
 * RUN scripts/content-2026-12-24-workshops-and-copy.ts FIRST. Five English sources below are the words
 * that script leaves: the tagline, the About overview and DCH paragraphs (the Centre's name without "a"),
 * and the two research-area summaries it completes. Run before it, those five are reported MISSING.
 *
 * The Centre's own name stays in English (no Hindi or Bengali form appears on the Centre's or IIT
 * Kharagpur's materials); people's names are never translated and are not in this table.
 */

// First: loads .env before anything below reads the environment (see scripts/db.ts).
import { createScriptClient } from "./db";
import type { Prisma, SectionType } from "@prisma/client";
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
import { LOCALE_META, type PrefixedLocale } from "../lib/i18n/locales";
import { sectionStrings } from "../lib/i18n/sections";
import { parseSectionData } from "../lib/sections/schema";
import { brandingSettingsSchema, footerSettingsSchema } from "../lib/settings/schema";
// lib/i18n/content opens the app's own client (lib/db): a second pool to close at the end.
import { prisma as appPrisma } from "../lib/db";

const prisma = createScriptClient();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/translate-content-2026-12-24.ts (operator script)";
const KEY_PAGES = ["", "about", "contact", "research", "people", "craft-explorer", "newsletter"];
/** Only what the public site lists, as the studio's Translations screen counts it. */
const LIVE = { deletedAt: null, status: "PUBLISHED" as const };
const CENTRE = "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform";

type Db = Prisma.TransactionClient;

/**
 * The two languages this script's table is written in. Fixed here rather than read from
 * `PREFIXED_LOCALES`, so switching another language on neither breaks the table nor makes this script
 * plan rows it has no words for; a later language gets its own script or the studio.
 */
const SCRIPT_LOCALES = ["hi", "bn"] as const satisfies readonly PrefixedLocale[];
type ScriptLocale = (typeof SCRIPT_LOCALES)[number];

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
const used = new Set<string>();

function lookup(english: string, locale: ScriptLocale): string | null {
  const key = matchKey(english);
  const hit = TABLE.get(key);
  if (!hit) return null;
  used.add(key);
  return hit[locale];
}

/** A rich-text document with every text node translated, or null when any one has no translation. */
function translateDoc(node: unknown, locale: ScriptLocale): unknown {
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

  const pages = await db.page.findMany({
    where: { slug: { in: KEY_PAGES }, deletedAt: null },
    orderBy: { slug: "asc" },
    select: {
      slug: true,
      title: true,
      seoTitle: true,
      seoDescription: true,
      sections: {
        where: { isVisible: true },
        orderBy: { position: "asc" },
        select: { id: true, type: true, label: true, data: true }
      }
    }
  });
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

  for (const person of await db.person.findMany({
    where: { ...LIVE, isVisible: true },
    orderBy: { name: "asc" },
    select: { name: true, designation: true, department: true }
  })) {
    const unit: Unit = { name: `person ${person.name}`, hashes: [] };
    addText(unit, person.designation, `person ${person.name} designation`);
    addText(unit, person.department, `person ${person.name} department`);
    close(unit);
  }
  for (const area of await db.researchArea.findMany({
    where: LIVE,
    orderBy: { title: "asc" },
    select: { slug: true, title: true, summary: true }
  })) {
    const unit: Unit = { name: `research area ${area.slug}`, hashes: [] };
    addText(unit, area.title, `research area ${area.slug} title`);
    addText(unit, area.summary, `research area ${area.slug} summary`);
    close(unit);
  }
  for (const craft of await db.craft.findMany({
    where: LIVE,
    orderBy: { name: "asc" },
    select: { slug: true, name: true, summary: true }
  })) {
    const unit: Unit = { name: `craft ${craft.slug}`, hashes: [] };
    addText(unit, craft.name, `craft ${craft.slug} name`);
    addText(unit, craft.summary, `craft ${craft.slug} summary`);
    close(unit);
  }
  for (const region of await db.craftRegion.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } })) {
    const unit: Unit = { name: `region ${region.slug}`, hashes: [] };
    addText(unit, region.name, `region ${region.slug} name`);
    close(unit);
  }
  for (const item of await db.navigationItem.findMany({
    where: { isVisible: true },
    orderBy: [{ location: "asc" }, { position: "asc" }],
    select: { location: true, label: true, href: true }
  })) {
    const unit: Unit = { name: `${item.location} menu “${item.label}” → ${item.href}`, hashes: [] };
    addText(unit, item.label, `${item.location} menu ${item.href}`);
    close(unit);
  }

  for (const notice of await db.announcement.findMany({
    where: { deletedAt: null, isActive: true, OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }] },
    orderBy: { createdAt: "asc" },
    select: { id: true, message: true, linkLabel: true }
  })) {
    const unit: Unit = { name: `announcement ${short(notice.message, 48)}`, hashes: [] };
    addText(unit, notice.message, `announcement ${notice.id} message`);
    addText(unit, notice.linkLabel, `announcement ${notice.id} link label`);
    close(unit);
  }

  const settings = new Map(
    (await db.setting.findMany({ where: { key: { in: ["branding", "footer"] } } })).map((row) => [row.key, row.value])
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
  locale: ScriptLocale;
  outcome: Outcome;
  text: string | null;
  doc: unknown;
}

async function plan(db: Db): Promise<{ steps: Step[]; units: Unit[] }> {
  const { sources, units } = await collect(db);
  const stored = await db.contentTranslation.findMany({
    where: { locale: { in: [...SCRIPT_LOCALES] }, sourceHash: { in: [...sources.keys()] } },
    select: { locale: true, sourceHash: true, text: true, doc: true }
  });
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
  return { steps, units };
}

function report(steps: readonly Step[], units: readonly Unit[]): void {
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

async function write(db: Db, steps: readonly Step[]): Promise<number> {
  const rows: Prisma.ContentTranslationCreateManyInput[] = steps
    .filter((step) => step.outcome === "ADD")
    .map((step) => ({
      locale: step.locale,
      kind: step.source.kind,
      sourceHash: step.source.hash,
      source: step.source.source,
      text: step.source.kind === "TEXT" ? step.text : null,
      ...(step.source.kind === "DOC" ? { doc: step.doc as Prisma.InputJsonValue } : {})
    }));
  if (rows.length === 0) return 0;
  const english = new Map(
    steps.map((step) => [step.source.hash, step.source.kind === "TEXT" ? (step.source.value as string) : docText(step.source.value)])
  );
  // The same label the studio's Translations screen writes, so both read alike in the audit log.
  const label = (locale: ScriptLocale, hash: string): string => {
    const line = normaliseText(english.get(hash) ?? "");
    return `${LOCALE_META[locale].englishName}: ${line.length > 80 ? `${line.slice(0, 79)}…` : line}`;
  };
  const created = await db.contentTranslation.createManyAndReturn({ data: rows, skipDuplicates: true });
  await db.auditLog.createMany({
    data: created.map((row) => ({
      action: "CREATE" as const,
      entityType: "ContentTranslation",
      entityId: row.id,
      entityLabel: label(row.locale as ScriptLocale, row.sourceHash),
      after: JSON.parse(JSON.stringify(row)) as Prisma.InputJsonValue,
      userAgent: USER_AGENT
    }))
  });
  return created.length;
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  if (!APPLY) {
    const { steps, units } = await plan(prisma);
    report(steps, units);
    return;
  }
  const written = await prisma.$transaction(
    async (tx) => {
      const { steps, units } = await plan(tx);
      report(steps, units);
      return write(tx, steps);
    },
    { timeout: 120_000, maxWait: 10_000 }
  );
  console.log(
    `\n${written} translations written, each with its audit entry. The Hindi and Bengali pages pick them up ` +
      "within five minutes (their revalidate window), or at once after any save in the studio."
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([prisma.$disconnect(), appPrisma.$disconnect()]));
