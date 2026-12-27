import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const ur: Translation<typeof en> = {
  pageHero: {
    coverAlt: "سرورق کی تصویر: {title}"
  },
  breadcrumbs: {
    label: "نشانِ راہ"
  },
  toolbar: {
    time: "وقت",
    anyTime: "کوئی بھی وقت",
    from: "کب سے",
    to: "کب تک",
    apply: "لاگو کریں",
    filters: "فلٹر"
  },
  resultSummary: {
    none: "دکھانے کے لیے کوئی {singular} نہیں ہے",
    all: { one: "یہاں {total} {noun} ہے", other: "یہاں تمام {total} {noun} ہیں" },
    range: "{noun}: کل {total} میں سے ⁦{first}–{last}⁩ یہاں ہیں",
    atLeast: "کم از کم {count}",
    capOmitted: {
      one: "اس فہرست کی حد: {cap} {plural}۔ {left}: {omitted} مزید نتیجہ اس میں شامل نہیں ہے۔",
      other: "اس فہرست کی حد: {cap} {plural}۔ {left}: {omitted} مزید نتائج اس میں شامل نہیں ہیں۔"
    },
    omitted: {
      one: "{left}: {omitted} مزید نتیجہ اس میں شامل نہیں ہے۔",
      other: "{left}: {omitted} مزید نتائج اس میں شامل نہیں ہیں۔"
    },
    capOnly: "اس فہرست کی حد: {cap} {plural}۔ تلاش سے میل کھانے والے مزید نتائج بھی ہیں، جو اس میں شامل نہیں ہیں۔",
    cut: "یہ فہرست بیچ ہی میں روک دی گئی ہے۔ یہاں جتنے ہیں، ان سے زیادہ {plural} موجود ہیں۔"
  },
  personCard: {
    since: "{from} سے",
    until: "{to} تک",
    interests: "تحقیقی دلچسپیاں"
  },
  hero: {
    pictured: "تصویر میں",
    plateAlt: "تصاویر کا مجموعہ: {title}"
  },
  sheets: {
    "Textile-based crafts": "ٹیکسٹائل پر مبنی دستکاریاں",
    "Metal crafts": "دھات کی دستکاریاں",
    "Stone crafts": "پتھر کی دستکاریاں",
    "Wood crafts": "لکڑی کی دستکاریاں",
    "Leather crafts": "چمڑے کی دستکاریاں",
    "Natural fibre and grass crafts": "قدرتی ریشے اور گھاس کی دستکاریاں",
    "Mud-based crafts": "مٹی پر مبنی دستکاریاں",
    "Paper crafts": "کاغذ کی دستکاریاں",
    "Miscellaneous crafts": "متفرق دستکاریاں",
    Embroidery: "کڑھائی",
    "Hand block printing": "ہاتھ سے ٹھپے کی چھپائی",
    "Carpets, rugs and durries": "قالین، غالیچے اور دریاں",
    "Other textile-based crafts": "ٹیکسٹائل پر مبنی دیگر دستکاریاں",
    Silver: "چاندی",
    Gold: "سونا",
    Bronze: "کانسہ",
    Brass: "پیتل",
    Iron: "لوہا",
    Copper: "تانبا",
    "Other metal crafts": "دھات کی دیگر دستکاریاں",
    "Stone carving": "سنگ تراشی",
    "Stone inlay": "پچی کاری",
    "Other stone crafts": "پتھر کی دیگر دستکاریاں",
    "Wooden artwares": "لکڑی کے فن پارے",
    "Wood carving": "لکڑی پر کندہ کاری",
    "Wood inlay and marquetry": "لکڑی کی جڑائی اور مارکیٹری",
    "Wood turning and lacquer ware": "لکڑی کی خرادی اور لاکھ کا سامان",
    "Wooden furniture": "لکڑی کا فرنیچر",
    "Leather footwear": "چمڑے کے جوتے چپل",
    "Other leather articles": "چمڑے کی دیگر اشیا",
    "Natural fibre": "قدرتی ریشہ",
    "Cane and bamboo": "بید اور بانس",
    "Grass work": "گھاس کا کام",
    "Leaf, reed and rattan": "پتے، سرکنڈے اور بید",
    "Terracotta and pottery": "ٹیراکوٹا اور مٹی کے برتن",
    "Other mud-based crafts": "مٹی پر مبنی دیگر دستکاریاں",
    "Folk painting": "لوک مصوری",
    Jewellery: "زیورات",
    "Bone, horn and shell": "ہڈی، سینگ اور سیپ",
    "Lac and wax": "لاکھ اور موم",
    "Figurines and toys": "مورتیاں اور کھلونے",
    "Musical instruments": "موسیقی کے آلات",
    "Glass and beads": "شیشہ اور منکے"
  },
  craftImages: {
    bandhani: {
      title: "بندھنی، باندھ کر رنگنے کا کام",
      region: "گجرات اور راجستھان"
    },
    bidriware: {
      title: "بیدری کی جڑائی",
      region: "بیدر، کرناٹک"
    },
    "block-print": {
      title: "ہاتھ سے ٹھپے کی چھپائی",
      region: "بگرو اور سانگانیر، راجستھان"
    },
    "blue-pottery": {
      title: "بلیو پاٹری",
      region: "جے پور، راجستھان"
    },
    "brass-casting": {
      title: "پیتل اور بیل میٹل کا کام",
      region: "مراد آباد، اتر پردیش"
    },
    channapatna: {
      title: "چنا پٹنا کے لاکھ چڑھے کھلونے",
      region: "چنا پٹنا، کرناٹک"
    },
    chikankari: {
      title: "چکن کاری کی کڑھائی",
      region: "لکھنؤ، اتر پردیش"
    },
    dhokra: {
      title: "ڈھوکرا، موم کے سانچے کی ڈھلائی",
      region: "بستر، چھتیس گڑھ"
    },
    handloom: {
      title: "ہتھ کرگھے کی بُنائی",
      region: "کانچی پورم، تامل ناڈو"
    },
    "harappan-carnelian": {
      title: "ہڑپائی کارنیلین منکے",
      region: "وادیٔ سندھ کی تہذیب کی کارگاہوں میں بنے، اُر میں ملے"
    },
    jaali: {
      title: "پتھر کی جالی",
      region: "راجستھان اور گجرات"
    },
    kalamkari: {
      title: "کلم کاری، ہاتھ سے مصوری",
      region: "سری کالاہستی، آندھرا پردیش"
    },
    kantha: {
      title: "کانتھا کا کچا ٹانکا",
      region: "بنگال"
    },
    "khurja-pottery": {
      title: "خورجہ کی روغن والی پاٹری",
      region: "خورجہ، اتر پردیش"
    },
    kolam: {
      title: "کولم، فرش پر نقش نگاری",
      region: "تامل ناڈو"
    },
    "krishnanagar-clay": {
      title: "کرشن نگر کے مٹی کے ماڈل",
      region: "گھورنی، کرشن نگر، مغربی بنگال"
    },
    madhubani: {
      title: "مدھوبنی کی مصوری",
      region: "متھلا، بہار"
    },
    "mahabalipuram-sculpture": {
      title: "گرینائٹ کی مجسمہ سازی کی کارگاہ",
      region: "مہابلی پورم، تامل ناڈو"
    },
    "nartiang-monoliths": {
      title: "نارتیانگ کی یک سنگی یادگاریں",
      region: "مغربی جینتیا ہلز، میگھالیہ"
    },
    "papier-mache": {
      title: "پیپر ماشی کا قلم دان",
      region: "کشمیر"
    },
    pashmina: {
      title: "پشمینہ کی ہاتھ سے بُنائی",
      region: "سرینگر، کشمیر"
    },
    patola: {
      title: "پٹولا دوہرا اکت",
      region: "پٹن، گجرات"
    },
    pattachitra: {
      title: "پٹ چترا، طومار پر مصوری",
      region: "رگھوراج پور، اوڈیشہ"
    },
    phulkari: {
      title: "پھلکاری میں رفو کا ٹانکا",
      region: "پنجاب"
    },
    pichwai: {
      title: "پچھوائی، مندر کا پردہ",
      region: "ناتھدوارا، راجستھان"
    },
    terracotta: {
      title: "مندروں کا ٹیراکوٹا کام",
      region: "بشنو پور، مغربی بنگال"
    },
    thanjavur: {
      title: "تنجاور کی سونے کے ورق والی مصوری",
      region: "تنجاور، تامل ناڈو"
    },
    warli: {
      title: "ورلی دیواری مصوری",
      region: "پالگھر، مہاراشٹر"
    },
    "wood-carving": {
      title: "لکڑی پر کندہ کاری",
      region: "اوڈیشہ"
    },
    zardozi: {
      title: "زردوزی، دھاتی تار کی کڑھائی",
      region: "حیدرآباد، تلنگانہ"
    }
  },
  blocks: {
    researchHeading: "تحقیقی میدان",
    researchEmptyTitle: "ابھی دکھانے کے لیے کوئی تحقیقی میدان نہیں ہے",
    researchEmptyText: "اس وقت دکھانے کے لیے کوئی تحقیقی میدان نہیں ہے۔",
    exploreArea: "یہ میدان دیکھیں",
    peopleEmptyTitle: "{plural}: ابھی دکھانے کے لیے کوئی نہیں ہے",
    peopleEmptyText: "اس وقت دکھانے کے لیے کوئی فرد نہیں ہے۔",
    projectsEmptyStage: "اس مرحلے میں ابھی کوئی پروجیکٹ نہیں ہے",
    projectsEmpty: "ابھی دکھانے کے لیے کوئی پروجیکٹ نہیں ہے",
    projectsEmptyStageText: "اس وقت اس مرحلے کا دکھانے کے لائق کوئی پروجیکٹ نہیں ہے۔",
    projectsEmptyText: "اس وقت دکھانے کے لیے کوئی پروجیکٹ نہیں ہے۔",
    newsEmpty: "ابھی دکھانے کے لیے کوئی خبر نہیں ہے",
    newsEmptyText: "اس وقت دکھانے کے لیے کوئی خبر نہیں ہے۔",
    eventsEmptyPast: "ابھی دکھانے کے لیے کوئی گزشتہ تقریب نہیں ہے",
    eventsEmptyUpcoming: "اس وقت کوئی آئندہ تقریب نہیں ہے",
    eventsEmptyPastText: "تقریبات ختم ہونے کے بعد یہاں آ جاتی ہیں۔",
    eventsEmptyText: "اس وقت دکھانے کے لیے کوئی تقریب نہیں ہے۔",
    partnersEmpty: "ابھی دکھانے کے لیے کوئی شراکت دار ادارہ نہیں ہے",
    partnersEmptyText: "اس وقت دکھانے کے لیے کوئی شراکت دار ادارہ نہیں ہے۔",
    readMore: "مزید پڑھیں",
    statsSuspended: "یہ اعداد و شمار اس وقت نہیں دکھائے جا رہے۔",
    pictureMissing: "اس حصے کے لیے منتخب کی گئی تصویر اب دستیاب نہیں ہے۔",
    chapterPictureMissing: "اس باب کے لیے ابھی کوئی تصویر منتخب نہیں کی گئی ہے۔",
    researchNote: "یہاں {matched} تحقیقی میدانوں میں سے {shown} ہیں۔",
    peopleNote: "{plural}: کل {matched} میں سے {shown} یہاں ہیں۔",
    partnersNote: "یہاں {matched} شراکت دار اداروں میں سے {shown} ہیں۔",
    projectsNote: "یہاں {matched} پروجیکٹس میں سے {shown} ہیں۔",
    newsNote: "یہاں {matched} خبروں میں سے {shown} ہیں۔",
    eventsNote: "یہاں {matched} تقریبات میں سے {shown} ہیں۔",
    eventsSplit: "{date} کو حدِ فاصل مان کر تقسیم: پہلے آئندہ تقریبات، پھر گزشتہ تقریبات۔",
    eventsBefore: "وہ تقریبات جو {date} سے پہلے ختم ہو چکی ہیں، تازہ ترین پہلے۔",
    eventsFrom: "{date} کو یا اس کے بعد ہونے والی آئندہ تقریبات، قریب ترین پہلے۔",
    register: "اندراج کریں",
    registerFor: "اندراج کریں: {title}",
    albumsNote: "یہاں {matched} البموں میں سے {shown} ہیں۔",
    picturesNote: "یہاں {matched} تصاویر میں سے {shown} ہیں۔",
    picturesRail: "{name} — کھسکائی جا سکنے والی تصاویر",
    pictureCount: { one: "{count} تصویر", other: "{count} تصاویر" },
    opensInNewTab: " (نئے ٹیب میں کھلتا ہے)",
    linkUnavailable: "یہ لنک ابھی دستیاب نہیں ہے۔",
    peopleKinds: {
      all: "افراد",
      FACULTY: "اساتذہ",
      SCIENTIST: "سائنس داں",
      RESEARCHER: "محققین",
      STUDENT: "طلبہ",
      STAFF: "عملہ",
      VISITOR: "مہمان",
      ALUMNUS: "سابق اراکین",
      DC_HANDICRAFTS: "ترقیاتی کمشنر (دستکاری) کی پروفائلز"
    },
    bannerPictureMissing: "اس بینر کے لیے ابھی کوئی تصویر منتخب نہیں کی گئی ہے۔",
    stagePictureMissing: "اس مرحلے کے لیے ابھی کوئی تصویر منتخب نہیں کی گئی ہے۔",
    cardPictureMissing: "اس کارڈ کے لیے منتخب کی گئی تصویر اب دستیاب نہیں ہے۔",
    railEmpty: "اس قطار میں ابھی کوئی کارڈ شامل نہیں کیا گیا ہے۔",
    railLabel: "{name} — کھسکائی جا سکنے والی قطار",
    railCardNoTitle: "اس کارڈ میں لنک ہے مگر عنوان نہیں، اس لیے اسے لنک کے طور پر نہیں دکھایا گیا ہے۔",
    mapUnplaced: {
      one: "{count} دستکاری ایسے مقام سے ہے جو نقشے پر نہیں دکھایا گیا ہے۔",
      other: "{count} دستکاریاں ایسے مقامات سے ہیں جو نقشے پر نہیں دکھائے گئے ہیں۔"
    },
    galleryEmptyAlbums: "ابھی دکھانے کے لیے کوئی البم نہیں ہے",
    galleryEmptyPictures: "ابھی دکھانے کے لیے کوئی تصویر نہیں ہے",
    galleryEmptyAlbumsText: "اس وقت دکھانے کے لیے کوئی البم نہیں ہے۔",
    galleryEmptyPicturesText: "اس وقت دکھانے کے لیے کوئی تصویر نہیں ہے۔",
    downloadsEmptyCategory: "{category}: ابھی کوئی فائل نہیں ہے",
    downloadsEmpty: "ابھی ڈاؤن لوڈ کے لیے کوئی فائل نہیں ہے",
    downloadsEmptyText: "اس وقت دکھانے کے لیے کوئی فائل نہیں ہے۔",
    publicationsEmptyKind: "{kind}: ابھی دکھانے کے لیے کچھ نہیں ہے",
    publicationsEmpty: "ابھی دکھانے کے لیے کوئی اشاعت نہیں ہے",
    publicationsEmptyText: "اس وقت دکھانے کے لیے کوئی اشاعت نہیں ہے۔",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "تحقیقی جریدوں کے مضامین",
      CONFERENCE_PAPER: "کانفرنس کے مقالے",
      BOOK: "کتابیں",
      BOOK_CHAPTER: "کتابوں کے ابواب",
      PATENT: "پیٹنٹ",
      DATASET: "ڈیٹا سیٹ",
      SOFTWARE: "سافٹ ویئر",
      PREPRINT: "پری پرنٹ",
      THESIS: "تحقیقی مقالہ جات",
      REPORT: "رپورٹیں",
      FLYER: "پرچے",
      BOOKLET: "کتابچے"
    },
    videoMissing: "یہ ویڈیو اس وقت دستیاب نہیں ہے۔",
    steps: {
      open: "ابھی کھلا ہے",
      closed: "بند",
      coming: "ابھی کھلا نہیں",
      closingDate: "آخری تاریخ:",
      closesIn: "{count} دن باقی",
      closesTomorrow: "کل آخری دن ہے",
      closesToday: "آج آخری دن ہے",
      passedYesterday: "یہ تاریخ کل گزر گئی",
      passedAgo: "یہ تاریخ {count} دن پہلے گزر گئی",
      openStep: "یہ مرحلہ کھولیں"
    },
    pillars: {
      bases: "زندہ ذخیرہ",
      field: "میدانی ریکارڈ",
      systems: "ذہانت کی پرت"
    },
    pillarLines: {
      bases: "مرکز کے پاس موجود ہر مواد، تکنیک اور نقش — منظم صورت میں، تلاش کے قابل۔",
      field: "میدانی کام سے جو کچھ آتا ہے — اس مقام، ان ہاتھوں اور اس سیاق و سباق کے ساتھ درج، جہاں سے وہ آیا۔",
      systems: "وہ پرت جو ان سب پر غور کرتی ہے اور ریکارڈ کو جوڑ کر نئے سوالوں کے جواب دیتی ہے۔"
    },
    fallbackHeadings: {
      DOWNLOADS: "ڈاؤن لوڈ",
      EVENT_SHOWCASE: "تقریبات",
      GALLERY: "گیلری",
      NEWS_SHOWCASE: "خبریں",
      PARTNER_LOGOS: "شراکت دار ادارے",
      PEOPLE_SHOWCASE: "افراد",
      PROJECT_SHOWCASE: "پروجیکٹس",
      PUBLICATION_LIST: "مطبوعات",
      FAQ: "سوالات اور جوابات",
      LINK_GRID: "لنکس",
      PLATFORM_PILLARS: "پلیٹ فارم کے ستون",
      PROCESS_STEPS: "یہ کیسے بنتا ہے",
      STATS: "اہم اعداد و شمار",
      TIMELINE: "ٹائم لائن",
      HORIZONTAL_RAIL: "کارڈوں کی قطار",
      ACTION_STEPS: "اختیار کیے جانے والے مراحل",
      FEATURE_GRID: "اہم خصوصیات"
    },
    timelineLabel: "{heading} — ٹائم لائن",
    chapterOf: "کل {total} میں سے باب {index}"
  },
  indiaMap: {
    crafts: { one: "{count} دستکاری", other: "{count} دستکاریاں" },
    place: "{ordinal}، {name}، {crafts}",
    including: "، جن میں {name} بھی شامل ہے",
    contactSheet: "کانٹیکٹ شیٹ: {title}"
  },
  video: {
    untitled: "ویڈیو",
    frameUntitled: "شامل کیا گیا میڈیا",
    play: "چلائیں: ",
    watch: "یہ ویڈیو دیکھیں",
    loadsFrom: "اسے چلانے پر پلیئر {host} سے لوڈ ہوتا ہے۔",
    unavailable: "یہ ویڈیو اس وقت دستیاب نہیں ہے۔",
    stopDocked: "{title} روکیں اور کونے کا پلیئر بند کریں",
    captions: "کیپشن",
    cannotPlay: "یہ ویڈیو اس براؤزر میں نہیں چل سکتی۔",
    downloadInstead: "اس کے بجائے فائل ڈاؤن لوڈ کریں",
    speed: "رفتار",
    rate: "{rate}×",
    openFile: "ویڈیو فائل کھولیں",
    docked: "یہ ویڈیو اسکرین کے کونے میں چل رہی ہے۔ اسے دوبارہ یہاں لانے کے لیے اسکرول کر کے اس مقام پر واپس آئیں۔"
  },
  richText: {
    callouts: { note: "نوٹ", tip: "مشورہ", warning: "انتباہ", danger: "اہم" },
    linkToSection: "اس حصے کا لنک",
    imageMissing: "یہ تصویر دستیاب نہیں ہے۔ ممکن ہے اس کی فائل ہٹا دی گئی ہو یا کہیں اور رکھ دی گئی ہو۔",
    table: "جدول",
    seeFootnote: " — حاشیہ {index} دیکھیں",
    footnotes: "حواشی",
    backToFootnote: "متن میں حاشیہ {index} پر واپس جائیں"
  },
  carousel: {
    turnLeft: "کارڈوں کو بائیں جانب گھمائیں",
    turnRight: "کارڈوں کو دائیں جانب گھمائیں",
    noPicture: "اس کارڈ کے لیے ابھی کوئی تصویر منتخب نہیں کی گئی ہے۔"
  },
  select: {
    options: "اختیارات",
    optionsNamed: "{label}: اختیارات",
    filter: "اختیارات چھانٹیں",
    filterNamed: "{label}: اختیارات چھانٹیں",
    filterPlaceholder: "چھانٹنے کے لیے لکھیں",
    noMatches: "کوئی میل نہیں ملا",
    count: "{count} اختیارات",
    matching: "{total} میں سے {count} اختیارات ”{query}“ سے میل کھاتے ہیں",
    capped: "{total} میں سے پہلے {shown} دکھائے جا رہے ہیں۔ فہرست مختصر کرنے کے لیے لکھتے رہیں۔",
    clearSearch: "تلاش صاف کریں"
  },
  tagList: {
    more: "⁦+{count}⁩ مزید"
  },
  listing: {
    pages: "صفحات",
    previous: "پچھلا",
    next: "اگلا",
    page: "صفحہ {page}"
  },
  share: {
    heading: "شیئر کریں",
    on: "{name} پر شیئر کریں (نئے ٹیب میں کھلتا ہے)",
    email: "ای میل کے ذریعے شیئر کریں",
    copy: "لنک کاپی کریں",
    copied: "لنک کاپی ہو گیا",
    copyFailed: "لنک کاپی نہیں ہو سکا",
    copyFailedText: "اسے ایڈریس بار سے کاپی کریں: {url}",
    native: "کسی ایپ کے ذریعے شیئر کریں"
  },
  lightbox: {
    viewer: "پوری اسکرین پر تصاویر",
    viewerOf: "{label}: پوری اسکرین پر تصاویر",
    position: "{count} میں سے {n}",
    announce: "کل {count} میں سے تصویر {n}",
    close: "بند کریں",
    previous: "پچھلی تصویر",
    next: "اگلی تصویر"
  },
  retryAfter: {
    seconds: { one: "{count} سیکنڈ", other: "{count} سیکنڈ" },
    minutes: { one: "تقریباً {count} منٹ", other: "تقریباً {count} منٹ" },
    hours: { one: "تقریباً {count} گھنٹے", other: "تقریباً {count} گھنٹے" }
  }
};
