import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const doi: Translation<typeof en> = {
  pageHero: {
    coverAlt: "कवर चित्र: {title}"
  },
  breadcrumbs: {
    label: "रस्ता-सूचक"
  },
  resultSummary: {
    none: "दस्सने लेई कोई {singular} नेईं",
    all: { one: "इत्थै {total} {noun} ऐ", other: "इत्थै सारे {total} {noun} न" },
    range: "{noun}: कुल {total} चा {first}–{last} इत्थै न",
    atLeast: "घट्टोघट्ट {count}",
    capOmitted: {
      one: "इस सूची दी हद: {cap} {plural}। {left}: {omitted} होर नतीजा इस च शामल नेईं ऐ।",
      other: "इस सूची दी हद: {cap} {plural}। {left}: {omitted} होर नतीजे इस च शामल नेईं न।"
    },
    omitted: {
      one: "{left}: {omitted} होर नतीजा इस च शामल नेईं ऐ।",
      other: "{left}: {omitted} होर नतीजे इस च शामल नेईं न।"
    },
    capOnly: "इस सूची दी हद: {cap} {plural}। तलाश कन्नै मेल खंदे होर नतीजे बी न, जेह्ड़े इस च शामल नेईं न।",
    cut: "एह् सूची बिच्चै गै रोकी दित्ती गेई ऐ। इत्थै जिन्ने न, उंदे कोला मते {plural} उपलब्ध न।"
  },
  personCard: {
    since: "{from} थमां",
    until: "{to} तगर",
    interests: "शोध रुचियां"
  },
  hero: {
    pictured: "चित्र च",
    plateAlt: "फोटुएं दा संग्रह: {title}"
  },
  sheets: {
    "Textile-based crafts": "कपड़ा-अधारत शिल्प",
    "Metal crafts": "धात शिल्प",
    "Stone crafts": "पत्थर शिल्प",
    "Wood crafts": "लकड़ी शिल्प",
    "Leather crafts": "चमड़ा शिल्प",
    "Natural fibre and grass crafts": "कुदरती रेशे ते घा शिल्प",
    "Mud-based crafts": "मिट्टी-अधारत शिल्प",
    "Paper crafts": "कागज शिल्प",
    "Miscellaneous crafts": "फुटकल शिल्प",
    Embroidery: "कढ़ाई",
    "Hand block printing": "हत्थें कन्नै ठप्पा छपाई",
    "Carpets, rugs and durries": "कालीन, गलीचे ते दरियां",
    "Other textile-based crafts": "होर कपड़ा-अधारत शिल्प",
    Silver: "चांदी",
    Gold: "सोना",
    Bronze: "कांसा",
    Brass: "पित्तल",
    Iron: "लोहा",
    Copper: "तांबा",
    "Other metal crafts": "होर धात शिल्प",
    "Stone carving": "पत्थर पर नक्काशी",
    "Stone inlay": "पत्थर जड़ाई",
    "Other stone crafts": "होर पत्थर शिल्प",
    "Wooden artwares": "लकड़ी दियां कलाकृतियां",
    "Wood carving": "लकड़ी पर नक्काशी",
    "Wood inlay and marquetry": "लकड़ी जड़ाई ते मार्केट्री",
    "Wood turning and lacquer ware": "लकड़ी खरादी ते लाख दा सामान",
    "Wooden furniture": "लकड़ी दा फर्नीचर",
    "Leather footwear": "चमड़े दे जुत्ते",
    "Other leather articles": "चमड़े दियां होर चीजां",
    "Natural fibre": "कुदरती रेशा",
    "Cane and bamboo": "बेंत ते बांस",
    "Grass work": "घा दा कम्म",
    "Leaf, reed and rattan": "पत्तर, सरकंडा ते बेंत",
    "Terracotta and pottery": "टेराकोटा ते मिट्टी दे भांडे",
    "Other mud-based crafts": "होर मिट्टी-अधारत शिल्प",
    "Folk painting": "लोक चित्रकला",
    Jewellery: "गैह्ने",
    "Bone, horn and shell": "हड्डी, सिंग ते सिप्पी",
    "Lac and wax": "लाख ते मोम",
    "Figurines and toys": "मूर्तियां ते खडौने",
    "Musical instruments": "साज-बाजे",
    "Glass and beads": "कांच ते मनके"
  },
  blocks: {
    researchHeading: "शोध खेत्तर",
    researchEmptyTitle: "अजें दस्सने लेई कोई शोध खेत्तर नेईं",
    researchEmptyText: "इस बेल्लै दस्सने लेई कोई शोध खेत्तर नेईं ऐ।",
    exploreArea: "एह् खेत्तर दिक्खो",
    peopleEmptyTitle: "अजें दस्सने लेई कोई {plural} नेईं",
    peopleEmptyText: "इस बेल्लै दस्सने लेई कोई माह्नू नेईं ऐ।",
    projectsEmptyStage: "इस चरण पर अजें कोई परियोजना नेईं",
    projectsEmpty: "अजें दस्सने लेई कोई परियोजना नेईं",
    projectsEmptyStageText: "इस बेल्लै इस चरण दी दस्सने जोग कोई परियोजना नेईं ऐ।",
    projectsEmptyText: "इस बेल्लै दस्सने लेई कोई परियोजना नेईं ऐ।",
    newsEmpty: "अजें दस्सने लेई कोई खबर नेईं",
    newsEmptyText: "इस बेल्लै दस्सने लेई कोई खबर नेईं ऐ।",
    eventsEmptyPast: "अजें दस्सने लेई कोई पिछला कार्यक्रम नेईं",
    eventsEmptyUpcoming: "इस बेल्लै कोई औने आह्ला कार्यक्रम नेईं",
    eventsEmptyPastText: "कार्यक्रम मुक्कने दे बाद इत्थै आई जंदे न।",
    eventsEmptyText: "इस बेल्लै दस्सने लेई कोई कार्यक्रम नेईं ऐ।",
    partnersEmpty: "अजें दस्सने लेई कोई सहयोगी संस्था नेईं",
    partnersEmptyText: "इस बेल्लै दस्सने लेई कोई सहयोगी संस्था नेईं ऐ।",
    readMore: "होर पढ़ो",
    statsSuspended: "एह् अंकड़े इस बेल्लै नेईं दस्से जा करदे।",
    pictureMissing: "इस हिस्से लेई चुनेआ गेदा चित्र हुन उपलब्ध नेईं ऐ।",
    chapterPictureMissing: "इस अध्याय लेई अजें तगर कोई फोटो नेईं चुनी गेई।",
    researchNote: "इत्थै {matched} शोध खेत्तरें चा {shown} न।",
    peopleNote: "{plural}: कुल {matched} चा {shown} इत्थै न।",
    partnersNote: "इत्थै {matched} सहयोगी संस्थाएं चा {shown} न।",
    opensInNewTab: " (नमें टैब च खुलदा ऐ)",
    linkUnavailable: "एह् लिंक इस बेल्लै उपलब्ध नेईं ऐ।",
    peopleKinds: {
      all: "लोक",
      FACULTY: "अध्यापक",
      SCIENTIST: "वैज्ञानिक",
      RESEARCHER: "शोधकर्ता",
      STUDENT: "विद्यार्थी",
      STAFF: "अमला",
      VISITOR: "मेहमान",
      ALUMNUS: "पराने सदस्य",
      DC_HANDICRAFTS: "विकास आयुक्त (हस्तशिल्प) दे प्रोफाइल"
    },
    bannerPictureMissing: "इस पट्टी लेई अजें तगर कोई फोटो नेईं चुनी गेई।",
    stagePictureMissing: "इस चरण लेई अजें तगर कोई फोटो नेईं चुनी गेई।",
    cardPictureMissing: "इस कार्ड लेई चुनी गेदी फोटो हुन उपलब्ध नेईं ऐ।",
    railEmpty: "इस कतार च अजें तगर कोई कार्ड नेईं जोड़ेआ गेआ।",
    railLabel: "{name} — सरकने आह्ली कतार",
    railCardNoTitle: "इस कार्ड च लिंक ऐ, लेकन सिरलेख नेईं ऐ, इस लेई इसगी लिंक दे रूप च नेईं दस्सेआ गेआ।",
    mapUnplaced: {
      one: "{count} शिल्प ऐसी थां दा ऐ जेह्ड़ी नक्शे पर नेईं दस्सी गेई।",
      other: "{count} शिल्प ऐसियें थाएं दे न जेह्ड़ियां नक्शे पर नेईं दस्सियां गेइयां।"
    },
    galleryEmptyAlbums: "अजें दस्सने लेई कोई एल्बम नेईं",
    galleryEmptyPictures: "अजें दस्सने लेई कोई चित्र नेईं",
    galleryEmptyAlbumsText: "इस बेल्लै दस्सने लेई कोई एल्बम नेईं ऐ।",
    galleryEmptyPicturesText: "इस बेल्लै दस्सने लेई कोई चित्र नेईं ऐ।",
    downloadsEmptyCategory: "{category}: अजें कोई फाइल नेईं",
    downloadsEmpty: "अजें डाउनलोड करने लेई कोई फाइल नेईं",
    downloadsEmptyText: "इस बेल्लै दस्सने लेई कोई फाइल नेईं ऐ।",
    publicationsEmptyKind: "{kind}: अजें दस्सने लेई किश नेईं",
    publicationsEmpty: "अजें दस्सने लेई कोई प्रकाशन नेईं",
    publicationsEmptyText: "इस बेल्लै दस्सने लेई कोई प्रकाशन नेईं ऐ।",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "शोध-पत्रिकाएं दे लेख",
      CONFERENCE_PAPER: "सम्मेलन शोध-पत्तर",
      BOOK: "कताबां",
      BOOK_CHAPTER: "कताबें दे अध्याय",
      PATENT: "पेटेंट",
      DATASET: "डेटासेट",
      SOFTWARE: "सॉफ्टवेयर",
      PREPRINT: "प्रीप्रिंट",
      THESIS: "शोध-प्रबंध",
      REPORT: "रपोटां",
      FLYER: "परचे",
      BOOKLET: "कताबचे"
    },
    videoMissing: "एह् वीडियो इस बेल्लै उपलब्ध नेईं ऐ।",
    steps: {
      open: "हुन खुल्ला ऐ",
      closed: "बंद",
      coming: "अजें खुल्ला नेईं",
      closingDate: "आखरी तरीक:",
      closesIn: "{count} दिन बाकी",
      closesTomorrow: "भलकै आखरी दिन ऐ",
      closesToday: "अज्ज आखरी दिन ऐ",
      passedYesterday: "एह् तरीक कल लंघी गेई",
      passedAgo: "एह् तरीक {count} दिन पैह्लें लंघी गेई",
      openStep: "एह् चरण खोह्‌लो"
    },
    pillars: {
      bases: "जींदा संग्रह",
      field: "खेत्तर-रिकार्ड",
      systems: "बुद्धिमत्ता दी परत"
    },
    pillarLines: {
      bases: "केंदर कोल मजूद हर समग्गरी, तकनीक ते नमूना — ढांचे च रक्खे दा, तोपने जोग।",
      field: "खेत्तर-कार्य थमां जे किश औंदा ऐ — उस थां, उनें हत्थें ते उस संदर्भ समेत सूचीबद्ध, जित्थुआं ओह् आया।",
      systems: "ओह् परत जेह्ड़ी इस सारे पर विचार करदी ऐ ते रिकार्डें गी जोड़ियै नमें सवालें दे जवाब दिंदी ऐ।"
    },
    fallbackHeadings: {
      DOWNLOADS: "डाउनलोड",
      EVENT_SHOWCASE: "कार्यक्रम",
      GALLERY: "गैलरी",
      NEWS_SHOWCASE: "खबरां",
      PARTNER_LOGOS: "सहयोगी संस्थां",
      PEOPLE_SHOWCASE: "लोक",
      PROJECT_SHOWCASE: "परियोजनां",
      PUBLICATION_LIST: "प्रकाशन",
      FAQ: "सवाल ते जवाब",
      LINK_GRID: "लिंक",
      PLATFORM_PILLARS: "मंच दे थम्म",
      PROCESS_STEPS: "एह् कि’यां बनदा ऐ",
      STATS: "मुक्ख अंकड़े",
      TIMELINE: "समां-रेखा",
      HORIZONTAL_RAIL: "कार्डें दी कतार",
      ACTION_STEPS: "अपनाने आह्ले कदम",
      FEATURE_GRID: "मुक्ख खासियतां"
    },
    timelineLabel: "{heading} — समां-रेखा",
    chapterOf: "{total} चा अध्याय {index}"
  },
  indiaMap: {
    crafts: { one: "{count} शिल्प", other: "{count} शिल्प" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", जिंदे च {name} बी ऐ",
    contactSheet: "कॉन्टैक्ट शीट: {title}"
  },
  video: {
    untitled: "वीडियो",
    frameUntitled: "एम्बेड कीता गेदा मीडिया",
    play: "चलाओ: ",
    watch: "एह् वीडियो दिक्खो",
    loadsFrom: "इसगी चलाने पर प्लेयर {host} थमां लोड होंदा ऐ।",
    unavailable: "एह् वीडियो इस बेल्लै उपलब्ध नेईं ऐ।",
    stopDocked: "{title} रोको ते कोने आह्ला प्लेयर बंद करो",
    captions: "कैप्शन",
    cannotPlay: "एह् वीडियो इस ब्राउजर च नेईं चली सकदा।",
    downloadInstead: "इसदी बजाए फाइल डाउनलोड करो",
    speed: "रफ्तार",
    rate: "{rate}×",
    openFile: "वीडियो फाइल खोह्‌लो",
    docked: "एह् वीडियो स्क्रीन दे कोने च चला करदा ऐ। इसगी फ्ही इत्थै आह्नने लेई स्क्रोल करियै इस थां पर परतोई आओ।"
  },
  richText: {
    callouts: { note: "टिप्पणी", tip: "सुझाऽ", warning: "चेतावनी", danger: "जरूरी" },
    linkToSection: "इस हिस्से दा लिंक",
    imageMissing: "एह् चित्र उपलब्ध नेईं ऐ। इसदी फाइल हटाई दित्ती गेई होग जां कुतै होर रक्खी दित्ती गेई होग।",
    table: "तालिका",
    seeFootnote: " — फुटनोट {index} दिक्खो",
    footnotes: "फुटनोट",
    backToFootnote: "पाठ च फुटनोट {index} पर परतोओ"
  },
  carousel: {
    turnLeft: "कार्डें गी खब्बे पासै घुमाओ",
    turnRight: "कार्डें गी सज्जे पासै घुमाओ",
    noPicture: "इस कार्ड लेई अजें तगर कोई फोटो नेईं चुनी गेई।"
  },
  select: {
    options: "विकल्प",
    optionsNamed: "{label}: विकल्प",
    filter: "विकल्प छांटो",
    filterNamed: "{label}: विकल्प छांटो",
    filterPlaceholder: "छांटने लेई लिखो",
    noMatches: "कोई मेल नेईं लब्भा",
    count: "{count} विकल्प",
    matching: "{total} चा {count} विकल्प “{query}” कन्नै मेल खंदे न",
    capped: "{total} चा पैह्ले {shown} दस्से जा करदे न। सूची छोटी करने लेई लिखदे रौह्ओ।",
    clearSearch: "तलाश साफ करो"
  },
  tagList: {
    more: "+{count} होर"
  },
  listing: {
    pages: "सफे",
    previous: "पिछला",
    next: "अगला",
    page: "सफा {page}"
  },
  share: {
    heading: "सांझा करो",
    on: "{name} पर सांझा करो (नमें टैब च खुलदा ऐ)",
    email: "ई-मेल राहें सांझा करो",
    copy: "लिंक कापी करो",
    copied: "लिंक कापी होई गेआ",
    copyFailed: "लिंक कापी नेईं होई सकेआ",
    copyFailedText: "इसगी पता बार थमां कापी करो: {url}",
    native: "कुसै ऐप राहें सांझा करो"
  },
  lightbox: {
    viewer: "पूरी स्क्रीन पर फोटुआं",
    viewerOf: "{label}: पूरी स्क्रीन पर फोटुआं",
    position: "{count} चा {n}",
    announce: "{count} चा फोटो {n}",
    close: "बंद करो",
    previous: "पिछली फोटो",
    next: "अगली फोटो"
  },
  retryAfter: {
    seconds: { one: "{count} सकिंट", other: "{count} सकिंट" },
    minutes: { one: "लगभग {count} मिंट", other: "लगभग {count} मिंट" },
    hours: { one: "लगभग {count} घैंटे", other: "लगभग {count} घैंटे" }
  }
};
