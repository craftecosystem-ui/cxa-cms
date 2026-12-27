import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const as: Translation<typeof en> = {
  pageHero: {
    coverAlt: "বেটুপাতৰ ছবি: {title}"
  },
  breadcrumbs: {
    label: "পথ-নিৰ্দেশিকা"
  },
  toolbar: {
    time: "সময়",
    anyTime: "যিকোনো সময়",
    from: "কেতিয়াৰ পৰা",
    to: "কেতিয়ালৈ",
    apply: "প্ৰয়োগ কৰক",
    filters: "ফিল্টাৰ"
  },
  resultSummary: {
    none: "দেখুৱাবলৈ কোনো {singular} নাই",
    all: { one: "দেখুওৱা হৈছে — {noun}: {total}", other: "সকলো দেখুওৱা হৈছে — {noun}: মুঠ {total}" },
    range: "{noun}: মুঠ {total}ৰ ভিতৰত {first}–{last} দেখুওৱা হৈছে",
    atLeast: "অন্ততঃ {count}",
    capOmitted: {
      one: "এই তালিকাৰ সীমা: {cap} {plural}। {left}: মিল থকা আৰু {omitted}টা ফলাফল ইয়াত দেখুওৱা হোৱা নাই।",
      other: "এই তালিকাৰ সীমা: {cap} {plural}। {left}: মিল থকা আৰু {omitted}টা ফলাফল ইয়াত দেখুওৱা হোৱা নাই।"
    },
    omitted: {
      one: "{left}: মিল থকা আৰু {omitted}টা ফলাফল ইয়াত দেখুওৱা হোৱা নাই।",
      other: "{left}: মিল থকা আৰু {omitted}টা ফলাফল ইয়াত দেখুওৱা হোৱা নাই।"
    },
    capOnly: "এই তালিকাৰ সীমা: {cap} {plural}। মিল থকা আৰু ফলাফল আছে, যিবোৰ ইয়াত দেখুওৱা হোৱা নাই।",
    cut: "এই তালিকাখন মাজতে ৰখোৱা হৈছে। ইয়াত দেখুওৱাতকৈ অধিক {plural} আছে।"
  },
  personCard: {
    since: "{from}ৰ পৰা",
    until: "{to}লৈ",
    interests: "গৱেষণাৰ আগ্ৰহ"
  },
  hero: {
    pictured: "ছবিত",
    plateAlt: "আলোকচিত্ৰৰ সংকলন: {title}"
  },
  sheets: {
    "Textile-based crafts": "বস্ত্ৰ-ভিত্তিক কাৰুশিল্প",
    "Metal crafts": "ধাতুৰ কাৰুশিল্প",
    "Stone crafts": "শিলৰ কাৰুশিল্প",
    "Wood crafts": "কাঠৰ কাৰুশিল্প",
    "Leather crafts": "চামৰাৰ কাৰুশিল্প",
    "Natural fibre and grass crafts": "প্ৰাকৃতিক আঁহ আৰু ঘাঁহৰ কাৰুশিল্প",
    "Mud-based crafts": "মাটি-ভিত্তিক কাৰুশিল্প",
    "Paper crafts": "কাগজৰ কাৰুশিল্প",
    "Miscellaneous crafts": "বিবিধ কাৰুশিল্প",
    Embroidery: "সূচীশিল্প",
    "Hand block printing": "হাতেৰে ব্লক ছপা",
    "Carpets, rugs and durries": "গালিচা, পাৰি আৰু দৰী",
    "Other textile-based crafts": "অন্যান্য বস্ত্ৰ-ভিত্তিক কাৰুশিল্প",
    Silver: "ৰূপ",
    Gold: "সোণ",
    Bronze: "কাঁহ",
    Brass: "পিতল",
    Iron: "লো",
    Copper: "তাম",
    "Other metal crafts": "অন্যান্য ধাতুৰ কাৰুশিল্প",
    "Stone carving": "শিল খোদাই",
    "Stone inlay": "শিলৰ জৰোৱা কাম",
    "Other stone crafts": "অন্যান্য শিলৰ কাৰুশিল্প",
    "Wooden artwares": "কাঠৰ কলা-সামগ্ৰী",
    "Wood carving": "কাঠ খোদাই",
    "Wood inlay and marquetry": "কাঠৰ জৰোৱা কাম আৰু মাৰ্কেট্ৰি",
    "Wood turning and lacquer ware": "কাঠ কুন্দা আৰু লাৰ সামগ্ৰী",
    "Wooden furniture": "কাঠৰ আচবাব",
    "Leather footwear": "চামৰাৰ জোতা-চেণ্ডেল",
    "Other leather articles": "চামৰাৰ অন্যান্য সামগ্ৰী",
    "Natural fibre": "প্ৰাকৃতিক আঁহ",
    "Cane and bamboo": "বেত আৰু বাঁহ",
    "Grass work": "ঘাঁহৰ কাম",
    "Leaf, reed and rattan": "পাত, নল আৰু বেত",
    "Terracotta and pottery": "টেৰাকোটা আৰু মৃৎশিল্প",
    "Other mud-based crafts": "অন্যান্য মাটি-ভিত্তিক কাৰুশিল্প",
    "Folk painting": "লোকচিত্ৰকলা",
    Jewellery: "অলংকাৰ",
    "Bone, horn and shell": "হাড়, শিং আৰু খোলা",
    "Lac and wax": "লা আৰু মম",
    "Figurines and toys": "মূৰ্তি আৰু খেলনা",
    "Musical instruments": "বাদ্যযন্ত্ৰ",
    "Glass and beads": "কাঁচ আৰু মণি"
  },
  craftImages: {
    bandhani: {
      title: "বান্ধনী টাই-ডাই",
      region: "গুজৰাট আৰু ৰাজস্থান"
    },
    bidriware: {
      title: "বিদৰীৰ জৰোৱা কাম",
      region: "বিদৰ, কৰ্ণাটক"
    },
    "block-print": {
      title: "হাতেৰে ব্লক ছপা",
      region: "বাগৰু আৰু সাংগানেৰ, ৰাজস্থান"
    },
    "blue-pottery": {
      title: "নীলা মৃৎশিল্প",
      region: "জয়পুৰ, ৰাজস্থান"
    },
    "brass-casting": {
      title: "পিতল আৰু কাঁহৰ কাম",
      region: "মোৰাদাবাদ, উত্তৰ প্ৰদেশ"
    },
    channapatna: {
      title: "চান্নাপাটনাৰ লাৰ খেলনা",
      region: "চান্নাপাটনা, কৰ্ণাটক"
    },
    chikankari: {
      title: "চিকনকাৰী সূচীশিল্প",
      region: "লক্ষ্ণৌ, উত্তৰ প্ৰদেশ"
    },
    dhokra: {
      title: "ধোকৰা লষ্ট-ৱাক্স ঢালাই",
      region: "বস্তৰ, চত্তিশগড়"
    },
    handloom: {
      title: "হস্ততাঁতৰ বয়ন",
      region: "কাঞ্চিপুৰম, তামিলনাডু"
    },
    "harappan-carnelian": {
      title: "হৰপ্পাৰ কাৰ্নেলিয়ান মণি",
      region: "সিন্ধু সভ্যতাৰ কৰ্মস্থলীত তৈয়াৰী, উৰত পোৱা"
    },
    jaali: {
      title: "শিলৰ জালিৰ পৰ্দা",
      region: "ৰাজস্থান আৰু গুজৰাট"
    },
    kalamkari: {
      title: "কলমকাৰী হাতেৰে অঁকা কাম",
      region: "শ্ৰীকালহস্তি, অন্ধ্ৰপ্ৰদেশ"
    },
    kantha: {
      title: "কেঁথাৰ ৰানিং চিলাই",
      region: "বংগ"
    },
    "khurja-pottery": {
      title: "খুৰ্জাৰ গ্লেজ কৰা মৃৎশিল্প",
      region: "খুৰ্জা, উত্তৰ প্ৰদেশ"
    },
    kolam: {
      title: "কোলাম: মজিয়াত অঁকা নক্সা",
      region: "তামিলনাডু"
    },
    "krishnanagar-clay": {
      title: "কৃষ্ণনগৰৰ মাটিৰ পুতলা",
      region: "ঘূৰ্ণি, কৃষ্ণনগৰ, পশ্চিম বংগ"
    },
    madhubani: {
      title: "মধুবনী চিত্ৰকলা",
      region: "মিথিলা, বিহাৰ"
    },
    "mahabalipuram-sculpture": {
      title: "গ্ৰেনাইট ভাস্কৰ্যৰ কৰ্মস্থলী",
      region: "মহাবলীপুৰম, তামিলনাডু"
    },
    "nartiang-monoliths": {
      title: "নাৰতিয়াঙৰ একশিলা স্তম্ভ",
      region: "পশ্চিম জয়ন্তীয়া পাৰ্বত্য জিলা, মেঘালয়"
    },
    "papier-mache": {
      title: "পেপিয়াৰ-মাশেৰ কলমৰ বাকচ",
      region: "কাশ্মীৰ"
    },
    pashmina: {
      title: "পশমিনাৰ হাতেৰে বয়ন",
      region: "শ্ৰীনগৰ, কাশ্মীৰ"
    },
    patola: {
      title: "পাটোলা ডাবল ইকত",
      region: "পাটন, গুজৰাট"
    },
    pattachitra: {
      title: "পট্টচিত্ৰ স্ক্ৰল চিত্ৰকলা",
      region: "ৰঘুৰাজপুৰ, ওড়িষা"
    },
    phulkari: {
      title: "ফুলকাৰীৰ ডাৰ্ণ চিলাই",
      region: "পঞ্জাৱ"
    },
    pichwai: {
      title: "পিছৱাই: মন্দিৰত ওলোমোৱা পট",
      region: "নাথদ্বাৰা, ৰাজস্থান"
    },
    terracotta: {
      title: "টেৰাকোটাৰ মন্দিৰৰ কাম",
      region: "বিষ্ণুপুৰ, পশ্চিম বংগ"
    },
    thanjavur: {
      title: "থাঞ্জাভুৰৰ সোণৰ পাত লগোৱা চিত্ৰকলা",
      region: "থাঞ্জাভুৰ, তামিলনাডু"
    },
    warli: {
      title: "ৱৰ্লি দেৱালচিত্ৰ",
      region: "পালঘৰ, মহাৰাষ্ট্ৰ"
    },
    "wood-carving": {
      title: "কাঠ খোদাই",
      region: "ওড়িষা"
    },
    zardozi: {
      title: "জাৰ্ডোজি ধাতুৰ সূচীশিল্প",
      region: "হাইদৰাবাদ, তেলেংগানা"
    }
  },
  blocks: {
    researchHeading: "গৱেষণাৰ ক্ষেত্ৰ",
    researchEmptyTitle: "এতিয়ালৈকে দেখুৱাবলৈ কোনো গৱেষণাৰ ক্ষেত্ৰ নাই",
    researchEmptyText: "এই মুহূৰ্তত দেখুৱাবলৈ কোনো গৱেষণাৰ ক্ষেত্ৰ নাই।",
    exploreArea: "এই ক্ষেত্ৰটো চাওক",
    peopleEmptyTitle: "এতিয়ালৈকে দেখুৱাবলৈ কোনো {plural} নাই",
    peopleEmptyText: "এই মুহূৰ্তত দেখুৱাবলৈ কোনো ব্যক্তি নাই।",
    projectsEmptyStage: "এই পৰ্যায়ত এতিয়ালৈকে কোনো প্ৰকল্প নাই",
    projectsEmpty: "এতিয়ালৈকে দেখুৱাবলৈ কোনো প্ৰকল্প নাই",
    projectsEmptyStageText: "এই মুহূৰ্তত এই পৰ্যায়ৰ দেখুৱাবলৈ কোনো প্ৰকল্প নাই।",
    projectsEmptyText: "এই মুহূৰ্তত দেখুৱাবলৈ কোনো প্ৰকল্প নাই।",
    newsEmpty: "এতিয়ালৈকে দেখুৱাবলৈ কোনো বাতৰি নাই",
    newsEmptyText: "এই মুহূৰ্তত দেখুৱাবলৈ কোনো বাতৰি নাই।",
    eventsEmptyPast: "এতিয়ালৈকে দেখুৱাবলৈ কোনো পূৰ্বৰ অনুষ্ঠান নাই",
    eventsEmptyUpcoming: "এই মুহূৰ্তত কোনো আগন্তুক অনুষ্ঠান নাই",
    eventsEmptyPastText: "অনুষ্ঠান সমাপ্ত হোৱাৰ পিছত ইয়ালৈ আহে।",
    eventsEmptyText: "এই মুহূৰ্তত দেখুৱাবলৈ কোনো অনুষ্ঠান নাই।",
    partnersEmpty: "এতিয়ালৈকে দেখুৱাবলৈ কোনো সহযোগী প্ৰতিষ্ঠান নাই",
    partnersEmptyText: "এই মুহূৰ্তত দেখুৱাবলৈ কোনো সহযোগী প্ৰতিষ্ঠান নাই।",
    readMore: "আৰু পঢ়ক",
    statsSuspended: "এই সংখ্যাবোৰ বৰ্তমান দেখুওৱা হোৱা নাই।",
    pictureMissing: "এই অংশৰ বাবে বাছনি কৰা ছবিখন এতিয়া উপলব্ধ নহয়।",
    chapterPictureMissing: "এই অধ্যায়ৰ বাবে এতিয়ালৈকে কোনো আলোকচিত্ৰ বাছনি কৰা হোৱা নাই।",
    researchNote: "{matched}টা গৱেষণাৰ ক্ষেত্ৰৰ ভিতৰত {shown}টা দেখুওৱা হৈছে।",
    peopleNote: "{plural}: মুঠ {matched} জনৰ ভিতৰত {shown} জন দেখুওৱা হৈছে।",
    partnersNote: "{matched}টা সহযোগী প্ৰতিষ্ঠানৰ ভিতৰত {shown}টা দেখুওৱা হৈছে।",
    projectsNote: "{matched}টা প্ৰকল্পৰ ভিতৰত {shown}টা দেখুওৱা হৈছে।",
    newsNote: "{matched}টা বাতৰিৰ ভিতৰত {shown}টা দেখুওৱা হৈছে।",
    eventsNote: "{matched}টা অনুষ্ঠানৰ ভিতৰত {shown}টা দেখুওৱা হৈছে।",
    eventsSplit: "{date} তাৰিখৰ ভিত্তিত ভাগ কৰা: প্ৰথমে আগন্তুক অনুষ্ঠান, তাৰ পিছত পূৰ্বৰ অনুষ্ঠান।",
    eventsBefore: "{date} তাৰিখৰ আগতে সমাপ্ত হোৱা অনুষ্ঠান, আটাইতকৈ শেহতীয়াবোৰ প্ৰথমে।",
    eventsFrom: "{date} বা তাৰ পিছৰ আগন্তুক অনুষ্ঠান, আটাইতকৈ সোনকালে হ’বলগীয়াবোৰ প্ৰথমে।",
    register: "পঞ্জীয়ন কৰক",
    registerFor: "পঞ্জীয়ন কৰক: {title}",
    albumsNote: "{matched}টা এলবামৰ ভিতৰত {shown}টা দেখুওৱা হৈছে।",
    picturesNote: "{matched}খন ছবিৰ ভিতৰত {shown}খন দেখুওৱা হৈছে।",
    picturesRail: "{name} — স্ক্ৰ’ল কৰিব পৰা ছবি",
    pictureCount: { one: "{count}খন ছবি", other: "{count}খন ছবি" },
    opensInNewTab: " (নতুন টেবত খোল খায়)",
    linkUnavailable: "এই লিংকটো এই মুহূৰ্তত উপলব্ধ নহয়।",
    peopleKinds: {
      all: "ব্যক্তি",
      FACULTY: "শিক্ষক",
      SCIENTIST: "বিজ্ঞানী",
      RESEARCHER: "গৱেষক",
      STUDENT: "ছাত্ৰ-ছাত্ৰী",
      STAFF: "কৰ্মচাৰী",
      VISITOR: "অতিথি",
      ALUMNUS: "প্ৰাক্তন সদস্য",
      DC_HANDICRAFTS: "উন্নয়ন আয়ুক্ত (হস্তশিল্প)ৰ প্ৰ’ফাইল"
    },
    bannerPictureMissing: "এই বেনাৰৰ বাবে এতিয়ালৈকে কোনো আলোকচিত্ৰ বাছনি কৰা হোৱা নাই।",
    stagePictureMissing: "এই পৰ্যায়ৰ বাবে এতিয়ালৈকে কোনো আলোকচিত্ৰ বাছনি কৰা হোৱা নাই।",
    cardPictureMissing: "এই কাৰ্ডৰ বাবে বাছনি কৰা আলোকচিত্ৰখন এতিয়া উপলব্ধ নহয়।",
    railEmpty: "এই শাৰীত এতিয়ালৈকে কোনো কাৰ্ড যোগ কৰা হোৱা নাই।",
    railLabel: "{name} — স্ক্ৰ’ল কৰিব পৰা শাৰী",
    railCardNoTitle: "এই কাৰ্ডখনত লিংক আছে কিন্তু শিৰোনাম নাই, সেয়েহে ইয়াক লিংক হিচাপে দেখুওৱা হোৱা নাই।",
    mapUnplaced: {
      one: "{count}টা কাৰুশিল্প এনে ঠাইৰ পৰা অহা, যিটো মানচিত্ৰত দেখুওৱা হোৱা নাই।",
      other: "{count}টা কাৰুশিল্প এনে ঠাইৰ পৰা অহা, যিবোৰ মানচিত্ৰত দেখুওৱা হোৱা নাই।"
    },
    galleryEmptyAlbums: "এতিয়ালৈকে দেখুৱাবলৈ কোনো এলবাম নাই",
    galleryEmptyPictures: "এতিয়ালৈকে দেখুৱাবলৈ কোনো ছবি নাই",
    galleryEmptyAlbumsText: "এই মুহূৰ্তত দেখুৱাবলৈ কোনো এলবাম নাই।",
    galleryEmptyPicturesText: "এই মুহূৰ্তত দেখুৱাবলৈ কোনো ছবি নাই।",
    downloadsEmptyCategory: "{category}: এতিয়ালৈকে কোনো ফাইল নাই",
    downloadsEmpty: "এতিয়ালৈকে ডাউনলোডৰ বাবে কোনো ফাইল নাই",
    downloadsEmptyText: "এই মুহূৰ্তত দেখুৱাবলৈ কোনো ফাইল নাই।",
    publicationsEmptyKind: "{kind}: এতিয়ালৈকে দেখুৱাবলৈ একো নাই",
    publicationsEmpty: "এতিয়ালৈকে দেখুৱাবলৈ কোনো প্ৰকাশন নাই",
    publicationsEmptyText: "এই মুহূৰ্তত দেখুৱাবলৈ কোনো প্ৰকাশন নাই।",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "জাৰ্নেলৰ প্ৰবন্ধ",
      CONFERENCE_PAPER: "সন্মিলনৰ গৱেষণা-পত্ৰ",
      BOOK: "গ্ৰন্থ",
      BOOK_CHAPTER: "গ্ৰন্থৰ অধ্যায়",
      PATENT: "পেটেণ্ট",
      DATASET: "ডেটাছেট",
      SOFTWARE: "চফ্টৱেৰ",
      PREPRINT: "প্ৰিপ্ৰিণ্ট",
      THESIS: "গৱেষণা-গ্ৰন্থ",
      REPORT: "প্ৰতিবেদন",
      FLYER: "প্ৰচাৰপত্ৰ",
      BOOKLET: "পুস্তিকা"
    },
    videoMissing: "এই ভিডিঅ’টো এই মুহূৰ্তত উপলব্ধ নহয়।",
    steps: {
      open: "এতিয়া মুকলি",
      closed: "বন্ধ",
      coming: "এতিয়াও মুকলি হোৱা নাই",
      closingDate: "শেষ তাৰিখ:",
      closesIn: "{count} দিনত বন্ধ হ’ব",
      closesTomorrow: "কাইলৈ বন্ধ হ’ব",
      closesToday: "আজি বন্ধ হ’ব",
      passedYesterday: "এই সময়সীমা যোৱাকালি উকলিল",
      passedAgo: "এই সময়সীমা {count} দিন আগতে উকলিল",
      openStep: "এই পদক্ষেপটো খোলক"
    },
    pillars: {
      bases: "জীৱন্ত সংগ্ৰহ",
      field: "ক্ষেত্ৰ-অভিলেখ",
      systems: "বুদ্ধিমত্তাৰ স্তৰ"
    },
    pillarLines: {
      bases: "কেন্দ্ৰৰ হাতত থকা প্ৰতিটো সামগ্ৰী, কৌশল আৰু নক্সা — গাঁথনিবদ্ধ ৰূপত ৰখা, সন্ধানযোগ্য।",
      field: "ক্ষেত্ৰ-অধ্যয়নে যি লৈ আহে — যি স্থান, যি হাত আৰু যি প্ৰসংগৰ পৰা আহিছে তাৰ সৈতে তালিকাভুক্ত।",
      systems: "সেই স্তৰ, যিয়ে এই সকলোবোৰৰ ওপৰত বিচাৰ কৰে আৰু অভিলেখসমূহ সংযোগ কৰি নতুন প্ৰশ্নৰ উত্তৰ দিয়ে।"
    },
    fallbackHeadings: {
      DOWNLOADS: "ডাউনলোড",
      EVENT_SHOWCASE: "অনুষ্ঠান",
      GALLERY: "গেলেৰী",
      NEWS_SHOWCASE: "বাতৰি",
      PARTNER_LOGOS: "সহযোগী প্ৰতিষ্ঠান",
      PEOPLE_SHOWCASE: "ব্যক্তিসকল",
      PROJECT_SHOWCASE: "প্ৰকল্প",
      PUBLICATION_LIST: "প্ৰকাশন",
      FAQ: "প্ৰশ্ন আৰু উত্তৰ",
      LINK_GRID: "লিংক",
      PLATFORM_PILLARS: "মঞ্চৰ স্তম্ভ",
      PROCESS_STEPS: "এইটো কেনেকৈ তৈয়াৰ হয়",
      STATS: "মুখ্য পৰিসংখ্যা",
      TIMELINE: "সময়ৰেখা",
      HORIZONTAL_RAIL: "কাৰ্ডৰ শাৰী",
      ACTION_STEPS: "অনুসৰণ কৰিবলগীয়া পদক্ষেপ",
      FEATURE_GRID: "মুখ্য বৈশিষ্ট্য"
    },
    timelineLabel: "{heading} — সময়ৰেখা",
    chapterOf: "{total}টা অধ্যায়ৰ ভিতৰত অধ্যায় {index}"
  },
  indiaMap: {
    crafts: { one: "{count}টা কাৰুশিল্প", other: "{count}টা কাৰুশিল্প" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", ইয়াৰ ভিতৰত {name}",
    contactSheet: "কণ্টেক্ট শ্বীট: {title}"
  },
  video: {
    untitled: "ভিডিঅ’",
    frameUntitled: "সংযোজিত মাধ্যম",
    play: "চলাওক: ",
    watch: "এই ভিডিঅ’টো চাওক",
    loadsFrom: "ইয়াক চলালে প্লেয়াৰটো {host}ৰ পৰা লোড হয়।",
    unavailable: "এই ভিডিঅ’টো এই মুহূৰ্তত উপলব্ধ নহয়।",
    stopDocked: "{title} বন্ধ কৰক আৰু চুকৰ প্লেয়াৰটো বন্ধ কৰক",
    captions: "উপশিৰোনাম",
    cannotPlay: "এই ভিডিঅ’টো এই ব্ৰাউজাৰত চলাব নোৱাৰি।",
    downloadInstead: "তাৰ সলনি ফাইলটো ডাউনলোড কৰক",
    speed: "গতি",
    rate: "{rate}×",
    openFile: "ভিডিঅ’ ফাইলটো খোলক",
    docked: "এই ভিডিঅ’টো স্ক্ৰীনৰ চুকত চলি আছে। ইয়াক পুনৰ ইয়ালৈ আনিবলৈ স্ক্ৰ’ল কৰি এই ঠাইলৈ উভতি আহক।"
  },
  richText: {
    callouts: { note: "টোকা", tip: "পৰামৰ্শ", warning: "সতৰ্কবাণী", danger: "গুৰুত্বপূৰ্ণ" },
    linkToSection: "এই অংশৰ লিংক",
    imageMissing: "এই ছবিখন উপলব্ধ নহয়। ইয়াৰ ফাইলটো হয়তো আন ঠাইলৈ নিয়া হৈছে বা আঁতৰোৱা হৈছে।",
    table: "তালিকা",
    seeFootnote: " — পাদটীকা {index} চাওক",
    footnotes: "পাদটীকা",
    backToFootnote: "পাঠত পাদটীকা {index}লৈ উভতি যাওক"
  },
  carousel: {
    turnLeft: "কাৰ্ডবোৰ বাওঁফালে ঘূৰাওক",
    turnRight: "কাৰ্ডবোৰ সোঁফালে ঘূৰাওক",
    noPicture: "এই কাৰ্ডৰ বাবে কোনো আলোকচিত্ৰ বাছনি কৰা হোৱা নাই।"
  },
  select: {
    options: "বিকল্প",
    optionsNamed: "{label}: বিকল্প",
    filter: "বিকল্প ছাঁকক",
    filterNamed: "{label}: বিকল্প ছাঁকক",
    filterPlaceholder: "ছাঁকিবলৈ লিখক",
    noMatches: "কোনো মিল পোৱা নগ’ল",
    count: "{count}টা বিকল্প",
    matching: "{total}টা বিকল্পৰ ভিতৰত {count}টা “{query}”ৰ সৈতে মিলে",
    capped: "{total}টাৰ ভিতৰত প্ৰথম {shown}টা দেখুওৱা হৈছে। তালিকাখন সৰু কৰিবলৈ লিখি থাকক।",
    clearSearch: "সন্ধান মচক"
  },
  tagList: {
    more: "+আৰু {count}টা"
  },
  listing: {
    pages: "পৃষ্ঠা",
    previous: "পূৰ্ববৰ্তী",
    next: "পৰৱৰ্তী",
    page: "পৃষ্ঠা {page}"
  },
  share: {
    heading: "শ্বেয়াৰ কৰক",
    on: "{name}-ত শ্বেয়াৰ কৰক (নতুন টেবত খোল খায়)",
    email: "ইমেইলযোগে শ্বেয়াৰ কৰক",
    copy: "লিংক কপি কৰক",
    copied: "লিংক কপি কৰা হ’ল",
    copyFailed: "লিংকটো কপি কৰিব পৰা নগ’ল",
    copyFailedText: "ঠিকনা বাৰৰ পৰা ইয়াক কপি কৰক: {url}",
    native: "কোনো এপৰ জৰিয়তে শ্বেয়াৰ কৰক"
  },
  lightbox: {
    viewer: "সম্পূৰ্ণ স্ক্ৰীনত আলোকচিত্ৰ",
    viewerOf: "{label}: সম্পূৰ্ণ স্ক্ৰীনত আলোকচিত্ৰ",
    position: "{count}খনৰ ভিতৰত {n}",
    announce: "{count}খন আলোকচিত্ৰৰ ভিতৰত আলোকচিত্ৰ {n}",
    close: "বন্ধ কৰক",
    previous: "পূৰ্ববৰ্তী আলোকচিত্ৰ",
    next: "পৰৱৰ্তী আলোকচিত্ৰ"
  },
  retryAfter: {
    seconds: { one: "{count} ছেকেণ্ড", other: "{count} ছেকেণ্ড" },
    minutes: { one: "প্ৰায় {count} মিনিট", other: "প্ৰায় {count} মিনিট" },
    hours: { one: "প্ৰায় {count} ঘণ্টা", other: "প্ৰায় {count} ঘণ্টা" }
  }
};
