import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const bn: Translation<typeof en> = {
  pageHero: {
    coverAlt: "প্রচ্ছদ ছবি: {title}"
  },
  breadcrumbs: {
    label: "পথ-সূচক"
  },
  toolbar: {
    time: "সময়",
    anyTime: "যে কোনও সময়",
    from: "কবে থেকে",
    to: "কবে পর্যন্ত",
    apply: "প্রয়োগ করুন",
    filters: "ফিল্টার"
  },
  resultSummary: {
    none: "দেখানোর মতো কোনও {singular} নেই",
    all: { one: "{total}টি {noun} দেখানো হচ্ছে", other: "সব মিলিয়ে {total}টি {noun} দেখানো হচ্ছে" },
    range: "মোট {total}টি {noun}, দেখানো হচ্ছে {first}–{last}",
    atLeast: "অন্তত {count}",
    capOmitted: {
      one: "এই তালিকায় সর্বাধিক {cap}টি {plural} দেখানো হয়। মিলে যাওয়া আরও {omitted}টি {left} এখানে দেখানো হয়নি।",
      other: "এই তালিকায় সর্বাধিক {cap}টি {plural} দেখানো হয়। মিলে যাওয়া আরও {omitted}টি {left} এখানে দেখানো হয়নি।"
    },
    omitted: {
      one: "মিলে যাওয়া আরও {omitted}টি {left} এখানে দেখানো হয়নি।",
      other: "মিলে যাওয়া আরও {omitted}টি {left} এখানে দেখানো হয়নি।"
    },
    capOnly: "এই তালিকায় সর্বাধিক {cap}টি {plural} দেখানো হয়। আরও মিল আছে, যা এখানে দেখানো হয়নি।",
    cut: "এই তালিকাটি মাঝপথে থামানো হয়েছে। এখানে যা দেখানো হয়েছে, তার চেয়েও বেশি {plural} আছে।"
  },
  personCard: {
    since: "{from} থেকে",
    until: "{to} পর্যন্ত",
    interests: "গবেষণার আগ্রহ"
  },
  hero: {
    pictured: "ছবিতে",
    plateAlt: "আলোকচিত্রের সংকলন: {title}"
  },
  sheets: {
    "Textile-based crafts": "বস্ত্রভিত্তিক কারুশিল্প",
    "Metal crafts": "ধাতুশিল্প",
    "Stone crafts": "পাথরের কারুশিল্প",
    "Wood crafts": "কাঠের কারুশিল্প",
    "Leather crafts": "চর্মশিল্প",
    "Natural fibre and grass crafts": "প্রাকৃতিক তন্তু ও ঘাসের কারুশিল্প",
    "Mud-based crafts": "মাটিভিত্তিক কারুশিল্প",
    "Paper crafts": "কাগজের কারুশিল্প",
    "Miscellaneous crafts": "বিবিধ কারুশিল্প",
    Embroidery: "সূচিকর্ম",
    "Hand block printing": "হাতে ব্লক ছাপাই",
    "Carpets, rugs and durries": "কার্পেট, গালিচা ও শতরঞ্জি",
    "Other textile-based crafts": "অন্যান্য বস্ত্রভিত্তিক কারুশিল্প",
    Silver: "রুপো",
    Gold: "সোনা",
    Bronze: "ব্রোঞ্জ",
    Brass: "পিতল",
    Iron: "লোহা",
    Copper: "তামা",
    "Other metal crafts": "অন্যান্য ধাতুশিল্প",
    "Stone carving": "পাথরে খোদাই",
    "Stone inlay": "পাথরের খচিত কাজ",
    "Other stone crafts": "অন্যান্য পাথরের কারুশিল্প",
    "Wooden artwares": "কাঠের শিল্পসামগ্রী",
    "Wood carving": "কাঠে খোদাই",
    "Wood inlay and marquetry": "কাঠের খচিত কাজ ও মার্কেট্রি",
    "Wood turning and lacquer ware": "কাঠের কুঁদের কাজ ও গালার সামগ্রী",
    "Wooden furniture": "কাঠের আসবাব",
    "Leather footwear": "চামড়ার জুতো",
    "Other leather articles": "চামড়ার অন্যান্য সামগ্রী",
    "Natural fibre": "প্রাকৃতিক তন্তু",
    "Cane and bamboo": "বেত ও বাঁশ",
    "Grass work": "ঘাসের কাজ",
    "Leaf, reed and rattan": "পাতা, নলখাগড়া ও বেত",
    "Terracotta and pottery": "পোড়ামাটি ও মৃৎশিল্প",
    "Other mud-based crafts": "অন্যান্য মাটিভিত্তিক কারুশিল্প",
    "Folk painting": "লোকচিত্রকলা",
    Jewellery: "অলংকার",
    "Bone, horn and shell": "হাড়, শিং ও ঝিনুক",
    "Lac and wax": "গালা ও মোম",
    "Figurines and toys": "মূর্তি ও খেলনা",
    "Musical instruments": "বাদ্যযন্ত্র",
    "Glass and beads": "কাচ ও পুঁতি"
  },
  craftImages: {
    bandhani: {
      title: "বাঁধনী টাই-ডাই",
      region: "গুজরাত ও রাজস্থান"
    },
    bidriware: {
      title: "বিদরির খচিত কাজ",
      region: "বিদার, কর্ণাটক"
    },
    "block-print": {
      title: "হাতে ব্লক ছাপাই",
      region: "বাগ্রু ও সাঙ্গানের, রাজস্থান"
    },
    "blue-pottery": {
      title: "নীল মৃৎশিল্প",
      region: "জয়পুর, রাজস্থান"
    },
    "brass-casting": {
      title: "পিতল ও কাঁসার কাজ",
      region: "মোরাদাবাদ, উত্তরপ্রদেশ"
    },
    channapatna: {
      title: "চান্নপত্তনের গালার খেলনা",
      region: "চান্নপত্তন, কর্ণাটক"
    },
    chikankari: {
      title: "চিকনকারি সূচিকর্ম",
      region: "লখনউ, উত্তরপ্রদেশ"
    },
    dhokra: {
      title: "ডোকরা লুপ্ত-মোম ঢালাই",
      region: "বস্তার, ছত্তিশগড়"
    },
    handloom: {
      title: "হস্তচালিত তাঁতে বুনন",
      region: "কাঞ্চীপুরম, তামিলনাড়ু"
    },
    "harappan-carnelian": {
      title: "হরপ্পার কার্নেলিয়ান পুঁতি",
      region: "সিন্ধু সভ্যতার কর্মস্থলে তৈরি, উরে পাওয়া"
    },
    jaali: {
      title: "পাথরের জালির পর্দা",
      region: "রাজস্থান ও গুজরাত"
    },
    kalamkari: {
      title: "কলমকারি হাতে আঁকার কাজ",
      region: "শ্রীকালহস্তী, অন্ধ্রপ্রদেশ"
    },
    kantha: {
      title: "কাঁথার রান ফোঁড়",
      region: "বঙ্গ"
    },
    "khurja-pottery": {
      title: "খুর্জার গ্লেজ করা মৃৎশিল্প",
      region: "খুর্জা, উত্তরপ্রদেশ"
    },
    kolam: {
      title: "কোলাম: মেঝেতে আঁকা নকশা",
      region: "তামিলনাড়ু"
    },
    "krishnanagar-clay": {
      title: "কৃষ্ণনগরের মাটির পুতুল",
      region: "ঘূর্ণি, কৃষ্ণনগর, পশ্চিমবঙ্গ"
    },
    madhubani: {
      title: "মধুবনী চিত্রকলা",
      region: "মিথিলা, বিহার"
    },
    "mahabalipuram-sculpture": {
      title: "গ্র্যানাইট ভাস্কর্যের কর্মস্থল",
      region: "মহাবলীপুরম, তামিলনাড়ু"
    },
    "nartiang-monoliths": {
      title: "নার্তিয়াংয়ের একশিলা স্তম্ভ",
      region: "পশ্চিম জৈন্তিয়া পাহাড়, মেঘালয়"
    },
    "papier-mache": {
      title: "পেপিয়ার-মাশের কলমদান",
      region: "কাশ্মীর"
    },
    pashmina: {
      title: "পশমিনার হাতে বুনন",
      region: "শ্রীনগর, কাশ্মীর"
    },
    patola: {
      title: "পাটোলা ডবল ইকত",
      region: "পাটন, গুজরাত"
    },
    pattachitra: {
      title: "পটচিত্র: পটে আঁকা চিত্রকলা",
      region: "রঘুরাজপুর, ওড়িশা"
    },
    phulkari: {
      title: "ফুলকারির রিফু ফোঁড়",
      region: "পাঞ্জাব"
    },
    pichwai: {
      title: "পিছওয়াই: মন্দিরে টাঙানো পট",
      region: "নাথদ্বারা, রাজস্থান"
    },
    terracotta: {
      title: "পোড়ামাটির মন্দিরের কাজ",
      region: "বিষ্ণুপুর, পশ্চিমবঙ্গ"
    },
    thanjavur: {
      title: "তাঞ্জাবুরের সোনার পাত বসানো চিত্রকলা",
      region: "তাঞ্জাবুর, তামিলনাড়ু"
    },
    warli: {
      title: "ওয়ারলি দেয়ালচিত্র",
      region: "পালঘর, মহারাষ্ট্র"
    },
    "wood-carving": {
      title: "কাঠে খোদাই",
      region: "ওড়িশা"
    },
    zardozi: {
      title: "জারদোজি ধাতব সূচিকর্ম",
      region: "হায়দ্রাবাদ, তেলেঙ্গানা"
    }
  },
  blocks: {
    researchHeading: "গবেষণার ক্ষেত্র",
    researchEmptyTitle: "এখনও দেখানোর মতো কোনও গবেষণার ক্ষেত্র নেই",
    researchEmptyText: "এই মুহূর্তে দেখানোর মতো কোনও গবেষণার ক্ষেত্র নেই।",
    exploreArea: "এই ক্ষেত্রটি দেখুন",
    peopleEmptyTitle: "এখনও দেখানোর মতো কোনও {plural} নেই",
    peopleEmptyText: "এই মুহূর্তে দেখানোর মতো কেউ নেই।",
    projectsEmptyStage: "এই পর্যায়ে এখনও কোনও প্রকল্প নেই",
    projectsEmpty: "এখনও দেখানোর মতো কোনও প্রকল্প নেই",
    projectsEmptyStageText: "এই মুহূর্তে এই পর্যায়ের দেখানোর মতো কোনও প্রকল্প নেই।",
    projectsEmptyText: "এই মুহূর্তে দেখানোর মতো কোনও প্রকল্প নেই।",
    newsEmpty: "এখনও দেখানোর মতো কোনও সংবাদ নেই",
    newsEmptyText: "এই মুহূর্তে দেখানোর মতো কোনও সংবাদ নেই।",
    eventsEmptyPast: "এখনও দেখানোর মতো কোনও পুরোনো অনুষ্ঠান নেই",
    eventsEmptyUpcoming: "এই মুহূর্তে কোনও আসন্ন অনুষ্ঠান নেই",
    eventsEmptyPastText: "অনুষ্ঠান শেষ হলে সেগুলি এখানে চলে আসে।",
    eventsEmptyText: "এই মুহূর্তে দেখানোর মতো কোনও অনুষ্ঠান নেই।",
    partnersEmpty: "এখনও দেখানোর মতো কোনও সহযোগী প্রতিষ্ঠান নেই",
    partnersEmptyText: "এই মুহূর্তে দেখানোর মতো কোনও সহযোগী প্রতিষ্ঠান নেই।",
    readMore: "আরও পড়ুন",
    statsSuspended: "এই পরিসংখ্যানগুলি এখন দেখানো হচ্ছে না।",
    pictureMissing: "এই অংশের জন্য বেছে নেওয়া ছবিটি আর পাওয়া যাচ্ছে না।",
    chapterPictureMissing: "এই অধ্যায়ের জন্য এখনও কোনও ছবি বেছে নেওয়া হয়নি।",
    researchNote: "মোট {matched}টি গবেষণার ক্ষেত্রের মধ্যে {shown}টি দেখানো হচ্ছে।",
    peopleNote: "{plural}: মোট {matched} জনের মধ্যে {shown} জনকে দেখানো হচ্ছে।",
    partnersNote: "মোট {matched}টি সহযোগী প্রতিষ্ঠানের মধ্যে {shown}টি দেখানো হচ্ছে।",
    projectsNote: "মোট {matched}টি প্রকল্পের মধ্যে {shown}টি দেখানো হচ্ছে।",
    newsNote: "মোট {matched}টি সংবাদের মধ্যে {shown}টি দেখানো হচ্ছে।",
    eventsNote: "মোট {matched}টি অনুষ্ঠানের মধ্যে {shown}টি দেখানো হচ্ছে।",
    eventsSplit: "{date} তারিখ ধরে ভাগ করা: প্রথমে আসন্ন অনুষ্ঠান, তারপর পুরোনো অনুষ্ঠান।",
    eventsBefore: "{date}-এর আগে শেষ হওয়া অনুষ্ঠান, সবচেয়ে সাম্প্রতিকগুলি আগে।",
    eventsFrom: "{date} বা তার পরের আসন্ন অনুষ্ঠান, সবচেয়ে কাছেরগুলি আগে।",
    register: "নিবন্ধন করুন",
    registerFor: "নিবন্ধন করুন: {title}",
    albumsNote: "মোট {matched}টি অ্যালবামের মধ্যে {shown}টি দেখানো হচ্ছে।",
    picturesNote: "মোট {matched}টি ছবির মধ্যে {shown}টি দেখানো হচ্ছে।",
    picturesRail: "{name} — সরিয়ে দেখা যায় এমন ছবি",
    pictureCount: { one: "{count}টি ছবি", other: "{count}টি ছবি" },
    opensInNewTab: " (নতুন ট্যাবে খোলে)",
    linkUnavailable: "এই লিংকটি এখন পাওয়া যাচ্ছে না।",
    peopleKinds: {
      all: "ব্যক্তি",
      FACULTY: "শিক্ষক",
      SCIENTIST: "বিজ্ঞানী",
      RESEARCHER: "গবেষক",
      STUDENT: "শিক্ষার্থী",
      STAFF: "কর্মী",
      VISITOR: "অতিথি",
      ALUMNUS: "প্রাক্তন সদস্য",
      DC_HANDICRAFTS: "উন্নয়ন কমিশনার (হস্তশিল্প)-এর প্রোফাইল"
    },
    bannerPictureMissing: "এই ব্যানারের জন্য এখনও কোনও ছবি বেছে নেওয়া হয়নি।",
    stagePictureMissing: "এই ধাপের জন্য এখনও কোনও ছবি বেছে নেওয়া হয়নি।",
    cardPictureMissing: "এই কার্ডের জন্য বেছে নেওয়া ছবিটি আর পাওয়া যাচ্ছে না।",
    railEmpty: "এই সারিতে এখনও কোনও কার্ড যোগ করা হয়নি।",
    railLabel: "{name} — সরিয়ে দেখা যায় এমন সারি",
    railCardNoTitle: "এই কার্ডে লিংক আছে, কিন্তু শিরোনাম নেই, তাই এটিকে লিংক হিসেবে দেখানো হয়নি।",
    mapUnplaced: {
      one: "{count}টি কারুশিল্প এমন জায়গার, যা মানচিত্রে দেখানো হয়নি।",
      other: "{count}টি কারুশিল্প এমন জায়গার, যা মানচিত্রে দেখানো হয়নি।"
    },
    galleryEmptyAlbums: "এখনও দেখানোর মতো কোনও অ্যালবাম নেই",
    galleryEmptyPictures: "এখনও দেখানোর মতো কোনও ছবি নেই",
    galleryEmptyAlbumsText: "এই মুহূর্তে দেখানোর মতো কোনও অ্যালবাম নেই।",
    galleryEmptyPicturesText: "এই মুহূর্তে দেখানোর মতো কোনও ছবি নেই।",
    downloadsEmptyCategory: "{category}: এখনও কোনও ফাইল নেই",
    downloadsEmpty: "এখনও ডাউনলোড করার মতো কোনও ফাইল নেই",
    downloadsEmptyText: "এই মুহূর্তে দেখানোর মতো কোনও ফাইল নেই।",
    publicationsEmptyKind: "{kind}: এখনও দেখানোর মতো কিছু নেই",
    publicationsEmpty: "এখনও দেখানোর মতো কোনও প্রকাশনা নেই",
    publicationsEmptyText: "এই মুহূর্তে দেখানোর মতো কোনও প্রকাশনা নেই।",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "জার্নাল প্রবন্ধ",
      CONFERENCE_PAPER: "সম্মেলনের গবেষণাপত্র",
      BOOK: "বই",
      BOOK_CHAPTER: "বইয়ের অধ্যায়",
      PATENT: "পেটেন্ট",
      DATASET: "ডেটাসেট",
      SOFTWARE: "সফটওয়্যার",
      PREPRINT: "প্রিপ্রিন্ট",
      THESIS: "গবেষণা অভিসন্দর্ভ",
      REPORT: "প্রতিবেদন",
      FLYER: "প্রচারপত্র",
      BOOKLET: "পুস্তিকা"
    },
    videoMissing: "এই ভিডিওটি এই মুহূর্তে পাওয়া যাচ্ছে না।",
    steps: {
      open: "এখন খোলা",
      closed: "বন্ধ",
      coming: "এখনও খোলেনি",
      closingDate: "শেষ তারিখ:",
      closesIn: "আর {count} দিন বাকি",
      closesTomorrow: "আগামীকাল শেষ দিন",
      closesToday: "আজ শেষ দিন",
      passedYesterday: "এই তারিখ গতকাল পেরিয়ে গেছে",
      passedAgo: "এই তারিখ {count} দিন আগে পেরিয়ে গেছে",
      openStep: "এই ধাপটি খুলুন"
    },
    pillars: {
      bases: "জীবন্ত সংগ্রহ",
      field: "ক্ষেত্রসমীক্ষার নথি",
      systems: "বুদ্ধিমত্তার স্তর"
    },
    pillarLines: {
      bases: "কেন্দ্রের কাছে থাকা প্রতিটি উপকরণ, কৌশল ও নকশা — সুসংগঠিত, অনুসন্ধানযোগ্য।",
      field: "ক্ষেত্রসমীক্ষা যা নিয়ে আসে — যে জায়গা, যে হাত আর যে প্রেক্ষাপট থেকে তা এসেছে, তা-সহ তালিকাভুক্ত।",
      systems: "যে স্তর এই সবকিছু নিয়ে ভাবে এবং নথিগুলিকে জুড়ে নতুন প্রশ্নের উত্তর দেয়।"
    },
    fallbackHeadings: {
      DOWNLOADS: "ডাউনলোড",
      EVENT_SHOWCASE: "অনুষ্ঠান",
      GALLERY: "গ্যালারি",
      NEWS_SHOWCASE: "সংবাদ",
      PARTNER_LOGOS: "সহযোগী প্রতিষ্ঠান",
      PEOPLE_SHOWCASE: "ব্যক্তিবর্গ",
      PROJECT_SHOWCASE: "প্রকল্প",
      PUBLICATION_LIST: "প্রকাশনা",
      FAQ: "প্রশ্ন ও উত্তর",
      LINK_GRID: "লিংক",
      PLATFORM_PILLARS: "প্ল্যাটফর্মের স্তম্ভ",
      PROCESS_STEPS: "এটি কীভাবে তৈরি হয়",
      STATS: "প্রধান পরিসংখ্যান",
      TIMELINE: "সময়রেখা",
      HORIZONTAL_RAIL: "কার্ডের সারি",
      ACTION_STEPS: "অনুসরণ করার ধাপ",
      FEATURE_GRID: "প্রধান বৈশিষ্ট্য"
    },
    timelineLabel: "{heading} — সময়রেখা",
    chapterOf: "{total}টির মধ্যে অধ্যায় {index}"
  },
  indiaMap: {
    crafts: { one: "{count}টি কারুশিল্প", other: "{count}টি কারুশিল্প" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", যার মধ্যে আছে {name}",
    contactSheet: "কন্ট্যাক্ট শিট: {title}"
  },
  video: {
    untitled: "ভিডিও",
    frameUntitled: "এমবেড করা মিডিয়া",
    play: "চালান: ",
    watch: "এই ভিডিওটি দেখুন",
    loadsFrom: "এটি চালালে প্লেয়ারটি {host} থেকে লোড হয়।",
    unavailable: "এই ভিডিওটি এই মুহূর্তে পাওয়া যাচ্ছে না।",
    stopDocked: "{title} থামান এবং কোণের প্লেয়ারটি বন্ধ করুন",
    captions: "ক্যাপশন",
    cannotPlay: "এই ভিডিওটি এই ব্রাউজারে চালানো যাচ্ছে না।",
    downloadInstead: "তার বদলে ফাইলটি ডাউনলোড করুন",
    speed: "গতি",
    rate: "{rate}×",
    openFile: "ভিডিও ফাইলটি খুলুন",
    docked: "এই ভিডিওটি স্ক্রিনের কোণে চলছে। এটিকে আবার এখানে আনতে স্ক্রোল করে এই জায়গায় ফিরে আসুন।"
  },
  richText: {
    callouts: { note: "টীকা", tip: "পরামর্শ", warning: "সতর্কতা", danger: "গুরুত্বপূর্ণ" },
    linkToSection: "এই অংশের লিংক",
    imageMissing: "এই ছবিটি পাওয়া যাচ্ছে না। এর ফাইলটি হয়তো সরানো বা মুছে ফেলা হয়েছে।",
    table: "সারণি",
    seeFootnote: " — পাদটীকা {index} দেখুন",
    footnotes: "পাদটীকা",
    backToFootnote: "লেখায় পাদটীকা {index}-এ ফিরে যান"
  },
  carousel: {
    turnLeft: "কার্ডগুলি বাঁ দিকে ঘোরান",
    turnRight: "কার্ডগুলি ডান দিকে ঘোরান",
    noPicture: "এই কার্ডের জন্য এখনও কোনও ছবি বেছে নেওয়া হয়নি।"
  },
  select: {
    options: "বিকল্প",
    optionsNamed: "{label}: বিকল্প",
    filter: "বিকল্প ছাঁকুন",
    filterNamed: "{label}: বিকল্প ছাঁকুন",
    filterPlaceholder: "ছাঁকতে লিখুন",
    noMatches: "কোনও মিল পাওয়া যায়নি",
    count: "{count}টি বিকল্প",
    matching: "{total}টির মধ্যে {count}টি বিকল্প “{query}”-এর সঙ্গে মেলে",
    capped: "{total}টির মধ্যে প্রথম {shown}টি দেখানো হচ্ছে। তালিকা ছোট করতে লিখতে থাকুন।",
    clearSearch: "খোঁজ মুছুন"
  },
  tagList: {
    more: "+{count}টি আরও"
  },
  listing: {
    pages: "পাতা",
    previous: "আগের",
    next: "পরের",
    page: "পাতা {page}"
  },
  share: {
    heading: "শেয়ার করুন",
    on: "{name}-এ শেয়ার করুন (নতুন ট্যাবে খোলে)",
    email: "ইমেলে শেয়ার করুন",
    copy: "লিংক কপি করুন",
    copied: "লিংক কপি হয়েছে",
    copyFailed: "লিংকটি কপি করা যায়নি",
    copyFailedText: "ঠিকানা-বার থেকে এটি কপি করুন: {url}",
    native: "কোনও অ্যাপের মাধ্যমে শেয়ার করুন"
  },
  lightbox: {
    viewer: "পুরো স্ক্রিনে ছবি",
    viewerOf: "{label}: পুরো স্ক্রিনে ছবি",
    position: "{count}টির মধ্যে {n}",
    announce: "{count}টির মধ্যে ছবি {n}",
    close: "বন্ধ করুন",
    previous: "আগের ছবি",
    next: "পরের ছবি"
  },
  retryAfter: {
    seconds: { one: "{count} সেকেন্ড", other: "{count} সেকেন্ড" },
    minutes: { one: "প্রায় {count} মিনিট", other: "প্রায় {count} মিনিট" },
    hours: { one: "প্রায় {count} ঘণ্টা", other: "প্রায় {count} ঘণ্টা" }
  }
};
