import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const hi: Translation<typeof en> = {
  pageHero: {
    coverAlt: "आवरण चित्र: {title}"
  },
  breadcrumbs: {
    label: "पथ-सूचक"
  },
  toolbar: {
    time: "समय",
    anyTime: "कोई भी समय",
    from: "कब से",
    to: "कब तक",
    apply: "लागू करें",
    filters: "फ़िल्टर"
  },
  resultSummary: {
    none: "दिखाने के लिए कोई {singular} नहीं है",
    all: { one: "यहाँ {total} {noun} है", other: "यहाँ सभी {total} {noun} हैं" },
    range: "{noun}: कुल {total} में से {first}–{last} यहाँ हैं",
    atLeast: "कम से कम {count}",
    capOmitted: {
      one: "इस सूची की सीमा: {cap} {plural}। {left}: {omitted} और परिणाम इसमें शामिल नहीं है।",
      other: "इस सूची की सीमा: {cap} {plural}। {left}: {omitted} और परिणाम इसमें शामिल नहीं हैं।"
    },
    omitted: {
      one: "{left}: {omitted} और परिणाम इसमें शामिल नहीं है।",
      other: "{left}: {omitted} और परिणाम इसमें शामिल नहीं हैं।"
    },
    capOnly: "इस सूची की सीमा: {cap} {plural}। खोज से मेल खाते और परिणाम भी हैं, जो इसमें शामिल नहीं हैं।",
    cut: "यह सूची बीच में ही रोक दी गई है। यहाँ जितने हैं, उनसे अधिक {plural} मौजूद हैं।"
  },
  personCard: {
    since: "{from} से",
    until: "{to} तक",
    interests: "अनुसंधान रुचियाँ"
  },
  hero: {
    pictured: "चित्र में",
    plateAlt: "तस्वीरों का संकलन: {title}"
  },
  sheets: {
    "Textile-based crafts": "वस्त्र-आधारित शिल्प",
    "Metal crafts": "धातु शिल्प",
    "Stone crafts": "पत्थर शिल्प",
    "Wood crafts": "काष्ठ शिल्प",
    "Leather crafts": "चर्म शिल्प",
    "Natural fibre and grass crafts": "प्राकृतिक रेशा और घास शिल्प",
    "Mud-based crafts": "मिट्टी-आधारित शिल्प",
    "Paper crafts": "कागज़ शिल्प",
    "Miscellaneous crafts": "विविध शिल्प",
    Embroidery: "कढ़ाई",
    "Hand block printing": "हस्त ठप्पा छपाई",
    "Carpets, rugs and durries": "कालीन, गलीचे और दरियाँ",
    "Other textile-based crafts": "अन्य वस्त्र-आधारित शिल्प",
    Silver: "चाँदी",
    Gold: "सोना",
    Bronze: "काँसा",
    Brass: "पीतल",
    Iron: "लोहा",
    Copper: "ताँबा",
    "Other metal crafts": "अन्य धातु शिल्प",
    "Stone carving": "पत्थर पर नक्काशी",
    "Stone inlay": "पत्थर जड़ाई",
    "Other stone crafts": "अन्य पत्थर शिल्प",
    "Wooden artwares": "लकड़ी की कलाकृतियाँ",
    "Wood carving": "काष्ठ नक्काशी",
    "Wood inlay and marquetry": "काष्ठ जड़ाई और मार्केट्री",
    "Wood turning and lacquer ware": "काष्ठ खरादी और लाख की वस्तुएँ",
    "Wooden furniture": "लकड़ी का फ़र्नीचर",
    "Leather footwear": "चमड़े के जूते-चप्पल",
    "Other leather articles": "चमड़े की अन्य वस्तुएँ",
    "Natural fibre": "प्राकृतिक रेशा",
    "Cane and bamboo": "बेंत और बाँस",
    "Grass work": "घास का काम",
    "Leaf, reed and rattan": "पत्ती, सरकंडा और बेंत",
    "Terracotta and pottery": "टेराकोटा और मिट्टी के बर्तन",
    "Other mud-based crafts": "अन्य मिट्टी-आधारित शिल्प",
    "Folk painting": "लोक चित्रकला",
    Jewellery: "आभूषण",
    "Bone, horn and shell": "हड्डी, सींग और सीप",
    "Lac and wax": "लाख और मोम",
    "Figurines and toys": "मूर्तियाँ और खिलौने",
    "Musical instruments": "वाद्य यंत्र",
    "Glass and beads": "काँच और मनके"
  },
  craftImages: {
    bandhani: {
      title: "बांधनी टाई-डाई",
      region: "गुजरात और राजस्थान"
    },
    bidriware: {
      title: "बिदरीवेयर जड़ाई",
      region: "बीदर, कर्नाटक"
    },
    "block-print": {
      title: "हस्त ठप्पा छपाई",
      region: "बगरू और सांगानेर, राजस्थान"
    },
    "blue-pottery": {
      title: "ब्लू पॉटरी",
      region: "जयपुर, राजस्थान"
    },
    "brass-casting": {
      title: "पीतल और घंटा धातु का काम",
      region: "मुरादाबाद, उत्तर प्रदेश"
    },
    channapatna: {
      title: "चन्नापटना के लाख चढ़े खिलौने",
      region: "चन्नापटना, कर्नाटक"
    },
    chikankari: {
      title: "चिकनकारी कढ़ाई",
      region: "लखनऊ, उत्तर प्रदेश"
    },
    dhokra: {
      title: "ढोकरा लुप्त-मोम ढलाई",
      region: "बस्तर, छत्तीसगढ़"
    },
    handloom: {
      title: "हथकरघा बुनाई",
      region: "कांचीपुरम, तमिलनाडु"
    },
    "harappan-carnelian": {
      title: "हड़प्पाई कार्नेलियन मनके",
      region: "सिंधु घाटी सभ्यता के कार्यस्थल, उर से प्राप्त"
    },
    jaali: {
      title: "पत्थर की जाली",
      region: "राजस्थान और गुजरात"
    },
    kalamkari: {
      title: "कलमकारी हस्त चित्रकारी",
      region: "श्रीकालहस्ती, आंध्र प्रदेश"
    },
    kantha: {
      title: "कांथा का कच्चा टाँका",
      region: "बंगाल"
    },
    "khurja-pottery": {
      title: "खुर्जा की ग्लेज़ वाली पॉटरी",
      region: "खुर्जा, उत्तर प्रदेश"
    },
    kolam: {
      title: "कोलम, फ़र्श पर रेखांकन",
      region: "तमिलनाडु"
    },
    "krishnanagar-clay": {
      title: "कृष्णनगर की मिट्टी की प्रतिकृतियाँ",
      region: "घूर्णी, कृष्णनगर, पश्चिम बंगाल"
    },
    madhubani: {
      title: "मधुबनी चित्रकला",
      region: "मिथिला, बिहार"
    },
    "mahabalipuram-sculpture": {
      title: "ग्रेनाइट मूर्तिकला का कार्यस्थल",
      region: "महाबलीपुरम, तमिलनाडु"
    },
    "nartiang-monoliths": {
      title: "नार्तियांग के महापाषाण",
      region: "पश्चिम जयंतिया हिल्स, मेघालय"
    },
    "papier-mache": {
      title: "पेपर-माशे का कलमदान",
      region: "कश्मीर"
    },
    pashmina: {
      title: "पश्मीना हस्त बुनाई",
      region: "श्रीनगर, कश्मीर"
    },
    patola: {
      title: "पटोला दोहरा इकत",
      region: "पाटन, गुजरात"
    },
    pattachitra: {
      title: "पट्टचित्र स्क्रॉल चित्रकला",
      region: "रघुराजपुर, ओडिशा"
    },
    phulkari: {
      title: "फुलकारी का रफ़ू टाँका",
      region: "पंजाब"
    },
    pichwai: {
      title: "पिछवाई, मंदिर में टाँगा जाने वाला चित्रपट",
      region: "नाथद्वारा, राजस्थान"
    },
    terracotta: {
      title: "मंदिरों का टेराकोटा काम",
      region: "बिष्णुपुर, पश्चिम बंगाल"
    },
    thanjavur: {
      title: "तंजावुर की स्वर्णमंडित चित्रकला",
      region: "तंजावुर, तमिलनाडु"
    },
    warli: {
      title: "वारली भित्ति चित्रकला",
      region: "पालघर, महाराष्ट्र"
    },
    "wood-carving": {
      title: "काष्ठ नक्काशी",
      region: "ओडिशा"
    },
    zardozi: {
      title: "ज़रदोज़ी धातु-तार कढ़ाई",
      region: "हैदराबाद, तेलंगाना"
    }
  },
  blocks: {
    researchHeading: "अनुसंधान क्षेत्र",
    researchEmptyTitle: "अभी दिखाने के लिए कोई अनुसंधान क्षेत्र नहीं है",
    researchEmptyText: "इस समय दिखाने के लिए कोई अनुसंधान क्षेत्र नहीं है।",
    exploreArea: "यह क्षेत्र देखें",
    peopleEmptyTitle: "अभी दिखाने के लिए कोई {plural} नहीं हैं",
    peopleEmptyText: "इस समय दिखाने के लिए कोई व्यक्ति नहीं है।",
    projectsEmptyStage: "इस चरण में अभी कोई परियोजना नहीं है",
    projectsEmpty: "अभी दिखाने के लिए कोई परियोजना नहीं है",
    projectsEmptyStageText: "इस समय इस चरण की दिखाने लायक कोई परियोजना नहीं है।",
    projectsEmptyText: "इस समय दिखाने के लिए कोई परियोजना नहीं है।",
    newsEmpty: "अभी दिखाने के लिए कोई समाचार नहीं है",
    newsEmptyText: "इस समय दिखाने के लिए कोई समाचार नहीं है।",
    eventsEmptyPast: "अभी दिखाने के लिए कोई पिछला कार्यक्रम नहीं है",
    eventsEmptyUpcoming: "इस समय कोई आगामी कार्यक्रम नहीं है",
    eventsEmptyPastText: "कार्यक्रम समाप्त होने के बाद यहाँ आ जाते हैं।",
    eventsEmptyText: "इस समय दिखाने के लिए कोई कार्यक्रम नहीं है।",
    partnersEmpty: "अभी दिखाने के लिए कोई सहयोगी संस्था नहीं है",
    partnersEmptyText: "इस समय दिखाने के लिए कोई सहयोगी संस्था नहीं है।",
    readMore: "आगे पढ़ें",
    statsSuspended: "ये आँकड़े इस समय नहीं दिखाए जा रहे हैं।",
    pictureMissing: "इस अंश के लिए चुना गया चित्र अब उपलब्ध नहीं है।",
    chapterPictureMissing: "इस अध्याय के लिए अभी कोई तस्वीर नहीं चुनी गई है।",
    researchNote: "यहाँ {matched} अनुसंधान क्षेत्रों में से {shown} हैं।",
    peopleNote: "{plural}: कुल {matched} में से {shown} यहाँ हैं।",
    partnersNote: "यहाँ {matched} सहयोगी संस्थाओं में से {shown} हैं।",
    projectsNote: "यहाँ {matched} परियोजनाओं में से {shown} हैं।",
    newsNote: "यहाँ {matched} समाचारों में से {shown} हैं।",
    eventsNote: "यहाँ {matched} कार्यक्रमों में से {shown} हैं।",
    eventsSplit: "{date} को आधार मानकर विभाजित: पहले आगामी कार्यक्रम, फिर पिछले कार्यक्रम।",
    eventsBefore: "{date} से पहले समाप्त हुए कार्यक्रम, नवीनतम पहले।",
    eventsFrom: "{date} को या उसके बाद के आगामी कार्यक्रम, निकटतम पहले।",
    register: "पंजीकरण करें",
    registerFor: "पंजीकरण करें: {title}",
    albumsNote: "यहाँ {matched} एल्बमों में से {shown} हैं।",
    picturesNote: "यहाँ {matched} तस्वीरों में से {shown} हैं।",
    picturesRail: "{name} — सरकाई जा सकने वाली तस्वीरें",
    pictureCount: { one: "{count} तस्वीर", other: "{count} तस्वीरें" },
    opensInNewTab: " (नए टैब में खुलता है)",
    linkUnavailable: "यह लिंक अभी उपलब्ध नहीं है।",
    peopleKinds: {
      all: "लोग",
      FACULTY: "संकाय सदस्य",
      SCIENTIST: "वैज्ञानिक",
      RESEARCHER: "शोधकर्ता",
      STUDENT: "विद्यार्थी",
      STAFF: "कर्मचारी",
      VISITOR: "अतिथि",
      ALUMNUS: "पूर्व सदस्य",
      DC_HANDICRAFTS: "विकास आयुक्त (हस्तशिल्प) प्रोफ़ाइल"
    },
    bannerPictureMissing: "इस पट्टी के लिए अभी कोई तस्वीर नहीं चुनी गई है।",
    stagePictureMissing: "इस चरण के लिए अभी कोई तस्वीर नहीं चुनी गई है।",
    cardPictureMissing: "इस कार्ड के लिए चुनी गई तस्वीर अब उपलब्ध नहीं है।",
    railEmpty: "इस पंक्ति में अभी कोई कार्ड नहीं जोड़ा गया है।",
    railLabel: "{name} — सरकाई जा सकने वाली पंक्ति",
    railCardNoTitle: "इस कार्ड में लिंक है, पर शीर्षक नहीं है, इसलिए इसे लिंक के रूप में नहीं दिखाया गया है।",
    mapUnplaced: {
      one: "{count} शिल्प ऐसे स्थान से है, जो मानचित्र पर नहीं दिखाया गया है।",
      other: "{count} शिल्प ऐसे स्थानों से हैं, जो मानचित्र पर नहीं दिखाए गए हैं।"
    },
    galleryEmptyAlbums: "अभी दिखाने के लिए कोई एल्बम नहीं है",
    galleryEmptyPictures: "अभी दिखाने के लिए कोई तस्वीर नहीं है",
    galleryEmptyAlbumsText: "इस समय दिखाने के लिए कोई एल्बम नहीं है।",
    galleryEmptyPicturesText: "इस समय दिखाने के लिए कोई तस्वीर नहीं है।",
    downloadsEmptyCategory: "{category}: अभी कोई फ़ाइल नहीं है",
    downloadsEmpty: "अभी डाउनलोड के लिए कोई फ़ाइल नहीं है",
    downloadsEmptyText: "इस समय दिखाने के लिए कोई फ़ाइल नहीं है।",
    publicationsEmptyKind: "{kind}: अभी दिखाने के लिए कुछ नहीं है",
    publicationsEmpty: "अभी दिखाने के लिए कोई प्रकाशन नहीं है",
    publicationsEmptyText: "इस समय दिखाने के लिए कोई प्रकाशन नहीं है।",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "शोध-पत्रिका लेख",
      CONFERENCE_PAPER: "सम्मेलन शोध-पत्र",
      BOOK: "पुस्तकें",
      BOOK_CHAPTER: "पुस्तक अध्याय",
      PATENT: "पेटेंट",
      DATASET: "डेटासेट",
      SOFTWARE: "सॉफ़्टवेयर",
      PREPRINT: "प्रीप्रिंट",
      THESIS: "शोध-प्रबंध",
      REPORT: "रिपोर्ट",
      FLYER: "पर्चे",
      BOOKLET: "पुस्तिकाएँ"
    },
    videoMissing: "यह वीडियो इस समय उपलब्ध नहीं है।",
    steps: {
      open: "अभी खुला है",
      closed: "बंद",
      coming: "अभी खुला नहीं",
      closingDate: "अंतिम तिथि:",
      closesIn: "{count} दिन शेष",
      closesTomorrow: "कल अंतिम दिन है",
      closesToday: "आज अंतिम दिन है",
      passedYesterday: "यह तिथि कल बीत गई",
      passedAgo: "यह तिथि {count} दिन पहले बीत गई",
      openStep: "यह चरण खोलें"
    },
    pillars: {
      bases: "जीवंत संग्रह",
      field: "क्षेत्र-अभिलेख",
      systems: "बुद्धिमत्ता की परत"
    },
    pillarLines: {
      bases: "केंद्र के पास मौजूद हर सामग्री, तकनीक और नमूना — संरचित रूप में, खोजने योग्य।",
      field: "क्षेत्र-कार्य से जो कुछ आता है — उस स्थान, उन हाथों और उस संदर्भ के साथ सूचीबद्ध, जहाँ से वह आया।",
      systems: "वह परत जो इन सब पर विचार करती है और अभिलेखों को जोड़कर नए प्रश्नों के उत्तर देती है।"
    },
    fallbackHeadings: {
      DOWNLOADS: "डाउनलोड",
      EVENT_SHOWCASE: "कार्यक्रम",
      GALLERY: "गैलरी",
      NEWS_SHOWCASE: "समाचार",
      PARTNER_LOGOS: "सहयोगी संस्थाएँ",
      PEOPLE_SHOWCASE: "लोग",
      PROJECT_SHOWCASE: "परियोजनाएँ",
      PUBLICATION_LIST: "प्रकाशन",
      FAQ: "प्रश्न और उत्तर",
      LINK_GRID: "लिंक",
      PLATFORM_PILLARS: "प्लेटफ़ॉर्म के स्तंभ",
      PROCESS_STEPS: "यह कैसे बनता है",
      STATS: "प्रमुख आँकड़े",
      TIMELINE: "समयरेखा",
      HORIZONTAL_RAIL: "कार्डों की पंक्ति",
      ACTION_STEPS: "पालन करने के चरण",
      FEATURE_GRID: "मुख्य विशेषताएँ"
    },
    timelineLabel: "{heading} — समयरेखा",
    chapterOf: "{total} में से अध्याय {index}"
  },
  indiaMap: {
    crafts: { one: "{count} शिल्प", other: "{count} शिल्प" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", जिनमें {name} भी है",
    contactSheet: "कॉन्टैक्ट शीट: {title}"
  },
  video: {
    untitled: "वीडियो",
    frameUntitled: "एम्बेड किया गया मीडिया",
    play: "चलाएँ: ",
    watch: "यह वीडियो देखें",
    loadsFrom: "इसे चलाने पर प्लेयर {host} से लोड होता है।",
    unavailable: "यह वीडियो इस समय उपलब्ध नहीं है।",
    stopDocked: "{title} रोकें और कोने का प्लेयर बंद करें",
    captions: "कैप्शन",
    cannotPlay: "यह वीडियो इस ब्राउज़र में नहीं चल सकता।",
    downloadInstead: "इसके बजाय फ़ाइल डाउनलोड करें",
    speed: "गति",
    rate: "{rate}×",
    openFile: "वीडियो फ़ाइल खोलें",
    docked: "यह वीडियो स्क्रीन के कोने में चल रहा है। इसे फिर यहाँ लाने के लिए स्क्रॉल करके इस स्थान पर लौटें।"
  },
  richText: {
    callouts: { note: "टिप्पणी", tip: "सुझाव", warning: "चेतावनी", danger: "महत्वपूर्ण" },
    linkToSection: "इस खंड का लिंक",
    imageMissing: "यह चित्र उपलब्ध नहीं है। इसकी फ़ाइल हटा दी गई होगी या कहीं और रख दी गई होगी।",
    table: "तालिका",
    seeFootnote: " — पाद-टिप्पणी {index} देखें",
    footnotes: "पाद-टिप्पणियाँ",
    backToFootnote: "पाठ में पाद-टिप्पणी {index} पर लौटें"
  },
  carousel: {
    turnLeft: "कार्डों को बाईं ओर घुमाएँ",
    turnRight: "कार्डों को दाईं ओर घुमाएँ",
    noPicture: "इस कार्ड के लिए अभी कोई तस्वीर नहीं चुनी गई है।"
  },
  select: {
    options: "विकल्प",
    optionsNamed: "{label}: विकल्प",
    filter: "विकल्प छाँटें",
    filterNamed: "{label}: विकल्प छाँटें",
    filterPlaceholder: "छाँटने के लिए लिखें",
    noMatches: "कोई मेल नहीं मिला",
    count: "{count} विकल्प",
    matching: "{total} में से {count} विकल्प “{query}” से मेल खाते हैं",
    capped: "{total} में से पहले {shown} दिखाए जा रहे हैं। सूची छोटी करने के लिए लिखते रहें।",
    clearSearch: "खोज साफ़ करें"
  },
  tagList: {
    more: "+{count} और"
  },
  listing: {
    pages: "पृष्ठ",
    previous: "पिछला",
    next: "अगला",
    page: "पृष्ठ {page}"
  },
  share: {
    heading: "साझा करें",
    on: "{name} पर साझा करें (नए टैब में खुलता है)",
    email: "ईमेल से साझा करें",
    copy: "लिंक कॉपी करें",
    copied: "लिंक कॉपी हो गया",
    copyFailed: "लिंक कॉपी नहीं हो सका",
    copyFailedText: "इसे पता बार से कॉपी करें: {url}",
    native: "किसी ऐप से साझा करें"
  },
  lightbox: {
    viewer: "पूरी स्क्रीन पर तस्वीरें",
    viewerOf: "{label}: पूरी स्क्रीन पर तस्वीरें",
    position: "{count} में से {n}",
    announce: "{count} में से तस्वीर {n}",
    close: "बंद करें",
    previous: "पिछली तस्वीर",
    next: "अगली तस्वीर"
  },
  retryAfter: {
    seconds: { one: "{count} सेकंड", other: "{count} सेकंड" },
    minutes: { one: "लगभग {count} मिनट", other: "लगभग {count} मिनट" },
    hours: { one: "लगभग {count} घंटे", other: "लगभग {count} घंटे" }
  }
};
