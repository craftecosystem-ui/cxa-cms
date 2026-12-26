import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const ks: Translation<typeof en> = {
  pageHero: {
    coverAlt: "سرورق تصویر: {title}"
  },
  breadcrumbs: {
    label: "صفن ہٕنٛز وتھ"
  },
  resultSummary: {
    none: "ہاونہٕ خٲطرٕ کانٛہہ {singular} نہٕ",
    all: { one: "ہاونہٕ یِوان: {total} {noun}", other: "ہاونہٕ یِوان: سٲری {total} {noun}" },
    range: "{noun}: کُل {total} منٛزٕ ⁦{first}–{last}⁩ ہاونہٕ یِوان",
    atLeast: "کم از کم {count}",
    capOmitted: {
      one: "یہِ فہرست چھُ {cap} {plural} پؠٹھ ختم گژھان۔ {left}: {omitted} مزید نتیجہٕ چھُنہٕ امہِ منٛز شٲمل۔",
      other: "یہِ فہرست چھُ {cap} {plural} پؠٹھ ختم گژھان۔ {left}: {omitted} مزید نتیجہٕ چھِنہٕ امہِ منٛز شٲمل۔"
    },
    omitted: {
      one: "{left}: {omitted} مزید نتیجہٕ چھُنہٕ امہِ منٛز شٲمل۔",
      other: "{left}: {omitted} مزید نتیجہٕ چھِنہٕ امہِ منٛز شٲمل۔"
    },
    capOnly: "یہِ فہرست چھُ {cap} {plural} پؠٹھ ختم گژھان۔ تلاشس مطٲبق چھِ مزید نتیجہٕ تہِ، یِم امہِ منٛز شٲمل چھِنہٕ۔",
    cut: "یہِ فہرست آو درمیانہٕ ژٹنہٕ۔ یتہِ ہاونہٕ آمتیٚن کھوتہٕ چھِ زیٛادٕ {plural} موجود۔"
  },
  personCard: {
    since: "{from} پؠٹھٕ",
    until: "{to} تام",
    interests: "تحقیقی دلچسپیہِ"
  },
  hero: {
    pictured: "تصویرس منٛز",
    plateAlt: "تصویرن ہُنٛد مجموعہٕ: {title}"
  },
  sheets: {
    "Textile-based crafts": "ٹیکسٹائل دستکٲری",
    "Metal crafts": "دھات دستکٲری",
    "Stone crafts": "پتھر دستکٲری",
    "Wood crafts": "لکڑی دستکٲری",
    "Leather crafts": "چمڑٕ دستکٲری",
    "Natural fibre and grass crafts": "قدرتی ریشہٕ تہٕ گاسہٕ دستکٲری",
    "Mud-based crafts": "مٹی پؠٹھ مبنی دستکٲری",
    "Paper crafts": "کاغذ دستکٲری",
    "Miscellaneous crafts": "متفرق دستکٲری",
    Embroidery: "کشیدہ کٲری",
    "Hand block printing": "اتھہٕ بلاک چھانپ",
    "Carpets, rugs and durries": "قالین، غالیچہٕ تہٕ دری",
    "Other textile-based crafts": "باقی ٹیکسٹائل دستکٲری",
    Silver: "رۄپ",
    Gold: "سۄن",
    Bronze: "کانسی",
    Brass: "پیتل",
    Iron: "شٲستُر",
    Copper: "ترٛام",
    "Other metal crafts": "باقی دھات دستکٲری",
    "Stone carving": "پتھر تراشی",
    "Stone inlay": "پتھر جڑٲئی",
    "Other stone crafts": "باقی پتھر دستکٲری",
    "Wooden artwares": "لکڑی فن پارہٕ",
    "Wood carving": "لکڑی نقاشی",
    "Wood inlay and marquetry": "لکڑی جڑٲئی تہٕ مارکیٹری",
    "Wood turning and lacquer ware": "لکڑی خراد تہٕ لاکھ کٲم",
    "Wooden furniture": "لکڑی فرنیچر",
    "Leather footwear": "چمڑٕ جوتہٕ",
    "Other leather articles": "باقی چمڑٕ چیزہٕ",
    "Natural fibre": "قدرتی ریشہٕ",
    "Cane and bamboo": "بید تہٕ بانس",
    "Grass work": "گاسہٕ کٲم",
    "Leaf, reed and rattan": "برگ، نَے تہٕ رتن",
    "Terracotta and pottery": "ٹیراکوٹا تہٕ برتن سازی",
    "Other mud-based crafts": "باقی مٹی پؠٹھ مبنی دستکٲری",
    "Folk painting": "لوک مصوری",
    Jewellery: "زیور",
    "Bone, horn and shell": "ہڈی، سینگ تہٕ سیپ",
    "Lac and wax": "لاکھ تہٕ موم",
    "Figurines and toys": "مورتہٕ تہٕ کھلونہٕ",
    "Musical instruments": "ساز",
    "Glass and beads": "شیشہٕ تہٕ موتی"
  },
  blocks: {
    researchHeading: "تحقیقی میدان",
    researchEmptyTitle: "وُنی چھُنہٕ ہاونہٕ خٲطرٕ کانٛہہ تحقیقی میدان",
    researchEmptyText: "وُنی چھُنہٕ ہاونہٕ خٲطرٕ کانٛہہ تحقیقی میدان۔",
    exploreArea: "یہِ میدان دریافت کٔرِو",
    peopleEmptyTitle: "وُنی چھُنہٕ ہاونہٕ خٲطرٕ کانٛہہ {plural}",
    peopleEmptyText: "وُنی چھُنہٕ ہاونہٕ خٲطرٕ کانٛہہ فرد۔",
    projectsEmptyStage: "یتھ مرحلس پؠٹھ چھُنہٕ وُنی کانٛہہ پروجیکٹ",
    projectsEmpty: "وُنی چھُنہٕ ہاونہٕ خٲطرٕ کانٛہہ پروجیکٹ",
    projectsEmptyStageText: "وُنی چھُنہٕ یتھ مرحلس پؠٹھ ہاونہٕ خٲطرٕ کانٛہہ پروجیکٹ۔",
    projectsEmptyText: "وُنی چھُنہٕ ہاونہٕ خٲطرٕ کانٛہہ پروجیکٹ۔",
    newsEmpty: "وُنی چھےٚ نہٕ ہاونہٕ خٲطرٕ کانٛہہ خبر",
    newsEmptyText: "وُنی چھےٚ نہٕ ہاونہٕ خٲطرٕ کانٛہہ خبر۔",
    eventsEmptyPast: "وُنی چھےٚ نہٕ ہاونہٕ خٲطرٕ کانٛہہ گُزرمٕژ تقریب",
    eventsEmptyUpcoming: "وُنی چھےٚ نہٕ کانٛہہ آینٛدٕ تقریب",
    eventsEmptyPastText: "تقریبات چھےٚ ختم گژھنہٕ پتہٕ یتہِ یِوان۔",
    eventsEmptyText: "وُنی چھےٚ نہٕ ہاونہٕ خٲطرٕ کانٛہہ تقریب۔",
    partnersEmpty: "وُنی چھُنہٕ ہاونہٕ خٲطرٕ کانٛہہ شراکت دار",
    partnersEmptyText: "وُنی چھُنہٕ ہاونہٕ خٲطرٕ کانٛہہ شراکت دار۔",
    readMore: "مزید پٔرِو",
    statsSuspended: "یِم اعداد چھِنہٕ وُنی ہاونہٕ یِوان۔",
    pictureMissing: "یتھ حصس خٲطرٕ ژارنہٕ آمٕژ تصویر چھےٚ نہٕ وُنی دستیاب۔",
    chapterPictureMissing: "یتھ بابس خٲطرٕ چھےٚ نہٕ وُنی کانٛہہ تصویر ژارنہٕ آمٕژ۔",
    researchNote: "{matched} تحقیقی میدانن منٛزٕ چھِ {shown} ہاونہٕ یِوان۔",
    peopleNote: "{matched} {plural} منٛزٕ چھِ {shown} ہاونہٕ یِوان۔",
    partnersNote: "{matched} شراکت دارن منٛزٕ چھِ {shown} ہاونہٕ یِوان۔",
    opensInNewTab: " (نٔوِس ٹیبس منٛز کھُلان)",
    linkUnavailable: "یہِ لِنک چھُنہٕ وُنی دستیاب۔",
    peopleKinds: {
      all: "افراد",
      FACULTY: "فیکلٹی ممبر",
      SCIENTIST: "سائنسدان",
      RESEARCHER: "محقق",
      STUDENT: "طالب علم",
      STAFF: "عملہٕ",
      VISITOR: "مہمان",
      ALUMNUS: "سابق ممبر",
      DC_HANDICRAFTS: "ترقیاتی کمشنر (دستکٲری) پروفائل"
    },
    bannerPictureMissing: "یتھ بینرس خٲطرٕ چھےٚ نہٕ وُنی کانٛہہ تصویر ژارنہٕ آمٕژ۔",
    stagePictureMissing: "یتھ مرحلس خٲطرٕ چھےٚ نہٕ وُنی کانٛہہ تصویر ژارنہٕ آمٕژ۔",
    cardPictureMissing: "یتھ کارڈس خٲطرٕ ژارنہٕ آمٕژ تصویر چھےٚ نہٕ وُنی دستیاب۔",
    railEmpty: "یتھ قطارس منٛز چھُنہٕ وُنی کانٛہہ کارڈ شٲمل کرنہٕ آمُت۔",
    railLabel: "{name} — سکرول کرنہٕ لایق قطار",
    railCardNoTitle: "یتھ کارڈس چھُ لِنک مگر عنوان چھُنہٕ، تیٚلہِ چھُنہٕ یہِ لِنک کارڈٕ صورتس منٛز ہاونہٕ یِوان۔",
    mapUnplaced: {
      one: "{count} دستکٲری ہٕنٛز جاے چھےٚ نہٕ نقشس پؠٹھ ہاونہٕ آمٕژ۔",
      other: "{count} دستکٲرین ہٕنٛز جاے چھےٚ نہٕ نقشس پؠٹھ ہاونہٕ آمٕژ۔"
    },
    galleryEmptyAlbums: "وُنی چھُنہٕ ہاونہٕ خٲطرٕ کانٛہہ البم",
    galleryEmptyPictures: "وُنی چھےٚ نہٕ ہاونہٕ خٲطرٕ کانٛہہ تصویر",
    galleryEmptyAlbumsText: "وُنی چھُنہٕ ہاونہٕ خٲطرٕ کانٛہہ البم۔",
    galleryEmptyPicturesText: "وُنی چھےٚ نہٕ ہاونہٕ خٲطرٕ کانٛہہ تصویر۔",
    downloadsEmptyCategory: "{category} منٛز چھےٚ نہٕ وُنی کانٛہہ فائل",
    downloadsEmpty: "وُنی چھےٚ نہٕ ڈاوُنلوڈ کرنہٕ خٲطرٕ کانٛہہ فائل",
    downloadsEmptyText: "وُنی چھےٚ نہٕ ہاونہٕ خٲطرٕ کانٛہہ فائل۔",
    publicationsEmptyKind: "وُنی کانٛہہ {kind} ہاونہٕ خٲطرٕ موجود نہٕ",
    publicationsEmpty: "وُنی چھےٚ نہٕ ہاونہٕ خٲطرٕ کانٛہہ اشاعت",
    publicationsEmptyText: "وُنی چھےٚ نہٕ ہاونہٕ خٲطرٕ کانٛہہ اشاعت۔",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "جرنل مضمون",
      CONFERENCE_PAPER: "کانفرنس پیپر",
      BOOK: "کتابہٕ",
      BOOK_CHAPTER: "کتاب باب",
      PATENT: "پیٹنٹ",
      DATASET: "ڈیٹا سیٹ",
      SOFTWARE: "سافٹ ویئر",
      PREPRINT: "پری پرنٹ",
      THESIS: "مقالہٕ",
      REPORT: "رپورٹہٕ",
      FLYER: "فلائر",
      BOOKLET: "کتابچہٕ"
    },
    videoMissing: "یہِ ویڈیو چھےٚ نہٕ وُنی دستیاب۔",
    steps: {
      open: "وُنی کھُلِتھ",
      closed: "بنٛد",
      coming: "وُنی نہٕ کھُلمُت",
      closingDate: "ٲخری تٲریخ:",
      closesIn: "{count} دۄہن منٛز گژھِ بنٛد",
      closesTomorrow: "پگاہ گژھِ بنٛد",
      closesToday: "اَز گژھِ بنٛد",
      passedYesterday: "یہِ ٲخری تٲریخ گٔیہِ راتھ ختم",
      passedAgo: "یہِ ٲخری تٲریخ گٔیہِ {count} دۄہ برٛونٛہہ ختم",
      openStep: "یہِ مرحلہٕ کھولِو"
    },
    pillars: {
      bases: "زِندٕ ذخیرٕ",
      field: "فیلڈ ریکارڈ",
      systems: "ذہانتٕچ سطح"
    },
    pillarLines: {
      bases: "مرکزس نِش موجود ہر مواد، تکنیک تہٕ نمونہٕ، منظم تہٕ تلاش کرنہٕ لایق صورتس منٛز محفوظ۔",
      field: "یُس کینٛہہ فیلڈ ورک گرٕ اَنان چھُ — تتھ جایہِ، تِمن اتھن تہٕ تتھ سیاقس سٟتؠ درٕج یتھ پؠٹھٕ یہِ آو۔",
      systems: "سُہ سطح یُس یتھ پوٗرِس ذخیرس پؠٹھ غور کران چھُ، تہٕ نَوین سوالن ہٕنٛدؠ جواب دِنہٕ خٲطرٕ ریکارڈ " +
      "جوڑان چھُ۔"
    },
    fallbackHeadings: {
      DOWNLOADS: "ڈاوُنلوڈ",
      EVENT_SHOWCASE: "تقریبات",
      GALLERY: "گیلری",
      NEWS_SHOWCASE: "خبرہٕ",
      PARTNER_LOGOS: "شراکت دار",
      PEOPLE_SHOWCASE: "افراد",
      PROJECT_SHOWCASE: "پروجیکٹ",
      PUBLICATION_LIST: "مطبوعات",
      FAQ: "سوال تہٕ جواب",
      LINK_GRID: "لِنک",
      PLATFORM_PILLARS: "پلیٹ فارمٕکؠ ستون",
      PROCESS_STEPS: "یہِ کِتھ کٔنؠ چھُ بنان",
      STATS: "اہم اعداد و شمار",
      TIMELINE: "ٹائم لائن",
      HORIZONTAL_RAIL: "کارڈن ہٕنٛز قطار",
      ACTION_STEPS: "اختیار کرنہٕ یِنہٕ وٲلؠ مرحلہٕ",
      FEATURE_GRID: "اہم خصوصیات"
    },
    timelineLabel: "{heading} — ٹائم لائن",
    chapterOf: "کُل {total} منٛزٕ باب {index}"
  },
  indiaMap: {
    crafts: { one: "{count} دستکٲری", other: "{count} دستکٲریہِ" },
    place: "{ordinal}, {name}, {crafts}",
    including: "، {name} تہِ شٲمل کٔرِتھ",
    contactSheet: "کانٹیکٹ شیٹ: {title}"
  },
  video: {
    untitled: "ویڈیو",
    frameUntitled: "ایمبیڈ کرنہٕ آمُت میڈیا",
    play: "چلٲیو: ",
    watch: "یہِ ویڈیو وُچھِو",
    loadsFrom: "یہِ چلاونہٕ سٟتؠ چھُ پلیئر {host} پؠٹھٕ لوڈ گژھان۔",
    unavailable: "یہِ ویڈیو چھےٚ نہٕ وُنی دستیاب۔",
    stopDocked: "{title} بنٛد کٔرِو تہٕ کونَس منٛز چلن وول پلیئر بنٛد کٔرِو",
    captions: "کیپشن",
    cannotPlay: "یہِ ویڈیو ہیٚکہِ نہٕ یتھ براؤزرس منٛز چٔلِتھ۔",
    downloadInstead: "امہِ بجایہِ فائل کٔرِو ڈاوُنلوڈ",
    speed: "رفتار",
    rate: "{rate}×",
    openFile: "ویڈیو فائل کھولِو",
    docked: "یہِ ویڈیو چھےٚ سکرینہِ ہٕنٛدِس کونَس منٛز چلان۔ امہِ یتہِ واپس اَننہٕ خٲطرٕ کٔرِو واپس سکرول۔"
  },
  richText: {
    callouts: { note: "نوٹ", tip: "مشورٕ", warning: "انتباہ", danger: "اہم" },
    linkToSection: "یتھ حصس کُن لِنک",
    imageMissing: "یہِ تصویر چھےٚ نہٕ دستیاب۔ ممکن چھُ زِ فائل آسہِ منتقل یا ختم کرنہٕ آمٕژ۔",
    table: "جدول",
    seeFootnote: " — حاشیہٕ {index} وُچھِو",
    footnotes: "حواشی",
    backToFootnote: "متنس منٛز حاشیہٕ {index} کُن واپس"
  },
  carousel: {
    turnLeft: "کیروسل پھیرِو کھوورِ طرفہٕ",
    turnRight: "کیروسل پھیرِو دٔچھنہِ طرفہٕ",
    noPicture: "یتھ کارڈس خٲطرٕ چھےٚ نہٕ کانٛہہ تصویر ژارنہٕ آمٕژ۔"
  },
  select: {
    options: "اختیارات",
    optionsNamed: "{label} اختیارات",
    filter: "اختیارات فلٹر کٔرِو",
    filterNamed: "{label} فلٹر کٔرِو",
    filterPlaceholder: "فلٹر کرنہٕ خٲطرٕ ٹائپ کٔرِو",
    noMatches: "کانٛہہ مطٲبق نتیجہٕ نہٕ",
    count: "{count} اختیارات",
    matching: "{total} منٛزٕ {count} اختیارات چھِ “{query}” مطٲبق",
    capped: "{total} منٛزٕ چھِ صِرف {shown} ہاونہٕ یِوان۔ فہرست محدود کرنہٕ خٲطرٕ کٔرِو مزید ٹائپ۔",
    clearSearch: "تلاش صاف کٔرِو"
  },
  tagList: {
    more: "⁦+{count}⁩ مزید"
  },
  listing: {
    pages: "صفہٕ",
    previous: "پٔتِم",
    next: "برٛونٛہِم",
    page: "صفہٕ {page}"
  },
  share: {
    heading: "شیئر کٔرِو",
    on: "{name} پؠٹھ شیئر کٔرِو (نٔوِس ٹیبس منٛز کھُلان)",
    email: "ای میلہِ ذریعہٕ شیئر کٔرِو",
    copy: "لِنک کاپی کٔرِو",
    copied: "لِنک آو کاپی کرنہٕ",
    copyFailed: "لِنک آو نہٕ کاپی کرنہٕ",
    copyFailedText: "براؤزر ایڈریس بارہٕ منٛزٕ کٔرِو کاپی: {url}",
    native: "کُنہِ ایپہِ ذریعہٕ شیئر کٔرِو"
  },
  lightbox: {
    viewer: "پوٗرٕ سکرینہِ پؠٹھ تصویرہٕ",
    viewerOf: "{label}: پوٗرٕ سکرینہِ پؠٹھ تصویرہٕ",
    position: "کُل {count} منٛزٕ {n}",
    announce: "کُل {count} منٛزٕ تصویر {n}",
    close: "بنٛد کٔرِو",
    previous: "پٔتِم تصویر",
    next: "برٛونٛہِم تصویر"
  },
  retryAfter: {
    seconds: { one: "{count} سیکنڈ", other: "{count} سیکنڈ" },
    minutes: { one: "تقریباً {count} منٹ", other: "تقریباً {count} منٹ" },
    hours: { one: "تقریباً {count} گٲنٛٹہٕ", other: "تقریباً {count} گٲنٛٹہٕ" }
  }
};
