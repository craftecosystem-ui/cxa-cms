import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const mr: Translation<typeof en> = {
  pageHero: {
    coverAlt: "आवरण चित्र: {title}"
  },
  breadcrumbs: {
    label: "पथदर्शक"
  },
  toolbar: {
    time: "वेळ",
    anyTime: "कोणतीही वेळ",
    from: "केव्हापासून",
    to: "केव्हापर्यंत",
    apply: "लागू करा",
    filters: "फिल्टर"
  },
  resultSummary: {
    none: "दाखवण्यासाठी एकही {singular} नाही",
    all: { one: "येथे {total} {noun} आहे", other: "येथे सर्व {total} {noun} आहेत" },
    range: "{noun}: एकूण {total} पैकी {first}–{last} येथे आहेत",
    atLeast: "किमान {count}",
    capOmitted: {
      one: "या यादीची मर्यादा: {cap} {plural}. {left}: आणखी {omitted} जुळणारा निकाल यात समाविष्ट नाही.",
      other: "या यादीची मर्यादा: {cap} {plural}. {left}: आणखी {omitted} जुळणारे निकाल यात समाविष्ट नाहीत."
    },
    omitted: {
      one: "{left}: आणखी {omitted} जुळणारा निकाल यात समाविष्ट नाही.",
      other: "{left}: आणखी {omitted} जुळणारे निकाल यात समाविष्ट नाहीत."
    },
    capOnly: "या यादीची मर्यादा: {cap} {plural}. आणखी जुळणारे निकाल आहेत, जे यात समाविष्ट नाहीत.",
    cut: "ही यादी मध्येच थांबवली आहे. येथे दाखवलेल्यांपेक्षा अधिक {plural} उपलब्ध आहेत."
  },
  personCard: {
    since: "{from} पासून",
    until: "{to} पर्यंत",
    interests: "संशोधन रुची"
  },
  hero: {
    pictured: "छायाचित्रात",
    plateAlt: "छायाचित्रांचा संच: {title}"
  },
  sheets: {
    "Textile-based crafts": "वस्त्राधारित हस्तकला",
    "Metal crafts": "धातू हस्तकला",
    "Stone crafts": "दगडी हस्तकला",
    "Wood crafts": "लाकडी हस्तकला",
    "Leather crafts": "चर्म हस्तकला",
    "Natural fibre and grass crafts": "नैसर्गिक तंतू आणि गवताच्या हस्तकला",
    "Mud-based crafts": "मातीआधारित हस्तकला",
    "Paper crafts": "कागदी हस्तकला",
    "Miscellaneous crafts": "विविध हस्तकला",
    Embroidery: "भरतकाम",
    "Hand block printing": "हाताने ठसा छपाई",
    "Carpets, rugs and durries": "गालिचे, जाजम आणि सतरंज्या",
    "Other textile-based crafts": "इतर वस्त्राधारित हस्तकला",
    Silver: "चांदी",
    Gold: "सोने",
    Bronze: "कांस्य",
    Brass: "पितळ",
    Iron: "लोखंड",
    Copper: "तांबे",
    "Other metal crafts": "इतर धातू हस्तकला",
    "Stone carving": "दगडावरील कोरीवकाम",
    "Stone inlay": "दगडी जडावकाम",
    "Other stone crafts": "इतर दगडी हस्तकला",
    "Wooden artwares": "लाकडी कलावस्तू",
    "Wood carving": "लाकडी कोरीवकाम",
    "Wood inlay and marquetry": "लाकडी जडावकाम आणि मार्केट्री",
    "Wood turning and lacquer ware": "लाकडी खरादकाम आणि लाखेच्या वस्तू",
    "Wooden furniture": "लाकडी फर्निचर",
    "Leather footwear": "चामड्याची पादत्राणे",
    "Other leather articles": "चामड्याच्या इतर वस्तू",
    "Natural fibre": "नैसर्गिक तंतू",
    "Cane and bamboo": "वेत आणि बांबू",
    "Grass work": "गवताचे काम",
    "Leaf, reed and rattan": "पाने, लव्हाळा आणि वेत",
    "Terracotta and pottery": "टेराकोटा आणि मातीची भांडी",
    "Other mud-based crafts": "इतर मातीआधारित हस्तकला",
    "Folk painting": "लोकचित्रकला",
    Jewellery: "दागिने",
    "Bone, horn and shell": "हाड, शिंग आणि शिंपले",
    "Lac and wax": "लाख आणि मेण",
    "Figurines and toys": "मूर्ती आणि खेळणी",
    "Musical instruments": "वाद्ये",
    "Glass and beads": "काच आणि मणी"
  },
  craftImages: {
    bandhani: {
      title: "बांधणी रंगाई",
      region: "गुजरात आणि राजस्थान"
    },
    bidriware: {
      title: "बिद्री जडावकाम",
      region: "बीदर, कर्नाटक"
    },
    "block-print": {
      title: "हाताने ठसा छपाई",
      region: "बगरू आणि सांगानेर, राजस्थान"
    },
    "blue-pottery": {
      title: "निळी मातीची भांडी",
      region: "जयपूर, राजस्थान"
    },
    "brass-casting": {
      title: "पितळ आणि कांसे यांचे काम",
      region: "मुरादाबाद, उत्तर प्रदेश"
    },
    channapatna: {
      title: "चन्नपटना येथील लाखेची खेळणी",
      region: "चन्नपटना, कर्नाटक"
    },
    chikankari: {
      title: "चिकनकारी भरतकाम",
      region: "लखनौ, उत्तर प्रदेश"
    },
    dhokra: {
      title: "ढोकरा लुप्त-मेण ओतकाम",
      region: "बस्तर, छत्तीसगड"
    },
    handloom: {
      title: "हातमाग विणकाम",
      region: "कांचीपुरम, तामिळनाडू"
    },
    "harappan-carnelian": {
      title: "हडप्पाकालीन कार्नेलियन मणी",
      region: "सिंधू संस्कृतीच्या कार्यस्थळांतील, उर येथे सापडलेले"
    },
    jaali: {
      title: "दगडी जाळीचा पडदा",
      region: "राजस्थान आणि गुजरात"
    },
    kalamkari: {
      title: "कलमकारी हाताने रंगकाम",
      region: "श्रीकलाहस्ती, आंध्र प्रदेश"
    },
    kantha: {
      title: "कंथा धावदोऱ्याचा टाका",
      region: "बंगाल"
    },
    "khurja-pottery": {
      title: "खुर्जा येथील ग्लेझची मातीची भांडी",
      region: "खुर्जा, उत्तर प्रदेश"
    },
    kolam: {
      title: "कोलम रांगोळी",
      region: "तामिळनाडू"
    },
    "krishnanagar-clay": {
      title: "कृष्णनगरच्या मातीच्या प्रतिकृती",
      region: "घूर्णी, कृष्णनगर, पश्चिम बंगाल"
    },
    madhubani: {
      title: "मधुबनी चित्रकला",
      region: "मिथिला, बिहार"
    },
    "mahabalipuram-sculpture": {
      title: "ग्रॅनाइट शिल्पकलेचे कार्यस्थळ",
      region: "महाबलिपुरम, तामिळनाडू"
    },
    "nartiang-monoliths": {
      title: "नार्तियांग येथील महापाषाण",
      region: "पश्चिम जैंतिया हिल्स, मेघालय"
    },
    "papier-mache": {
      title: "पेपर-मॅशेचे कलमदान",
      region: "काश्मीर"
    },
    pashmina: {
      title: "पश्मीना हाताने विणकाम",
      region: "श्रीनगर, काश्मीर"
    },
    patola: {
      title: "पटोला दुहेरी इकत",
      region: "पाटण, गुजरात"
    },
    pattachitra: {
      title: "पट्टचित्र: कापडी पटावरील चित्रकला",
      region: "रघुराजपूर, ओडिशा"
    },
    phulkari: {
      title: "फुलकरी रफूचा टाका",
      region: "पंजाब"
    },
    pichwai: {
      title: "पिछवाई: मंदिरातील चित्रित पडदा",
      region: "नाथद्वारा, राजस्थान"
    },
    terracotta: {
      title: "मंदिरांवरील टेराकोटा काम",
      region: "बिष्णुपूर, पश्चिम बंगाल"
    },
    thanjavur: {
      title: "तंजावर येथील सोन्याच्या वर्खाची चित्रकला",
      region: "तंजावर, तामिळनाडू"
    },
    warli: {
      title: "वारली भित्तिचित्रकला",
      region: "पालघर, महाराष्ट्र"
    },
    "wood-carving": {
      title: "लाकडी कोरीवकाम",
      region: "ओडिशा"
    },
    zardozi: {
      title: "जरदोजी धातूच्या धाग्यांचे भरतकाम",
      region: "हैदराबाद, तेलंगणा"
    }
  },
  blocks: {
    researchHeading: "संशोधन क्षेत्रे",
    researchEmptyTitle: "अद्याप दाखवण्यासाठी कोणतेही संशोधन क्षेत्र नाही",
    researchEmptyText: "सध्या दाखवण्यासाठी कोणतेही संशोधन क्षेत्र नाही.",
    exploreArea: "हे क्षेत्र पाहा",
    peopleEmptyTitle: "अद्याप दाखवण्यासाठी एकही {plural} नाही",
    peopleEmptyText: "सध्या दाखवण्यासाठी कोणतीही व्यक्ती नाही.",
    projectsEmptyStage: "या टप्प्यात अद्याप कोणताही प्रकल्प नाही",
    projectsEmpty: "अद्याप दाखवण्यासाठी कोणताही प्रकल्प नाही",
    projectsEmptyStageText: "सध्या या टप्प्यातील दाखवण्यासारखा कोणताही प्रकल्प नाही.",
    projectsEmptyText: "सध्या दाखवण्यासाठी कोणताही प्रकल्प नाही.",
    newsEmpty: "अद्याप दाखवण्यासाठी कोणतीही बातमी नाही",
    newsEmptyText: "सध्या दाखवण्यासाठी कोणतीही बातमी नाही.",
    eventsEmptyPast: "अद्याप दाखवण्यासाठी कोणताही मागील कार्यक्रम नाही",
    eventsEmptyUpcoming: "सध्या कोणताही आगामी कार्यक्रम नाही",
    eventsEmptyPastText: "कार्यक्रम संपल्यानंतर ते येथे येतात.",
    eventsEmptyText: "सध्या दाखवण्यासाठी कोणताही कार्यक्रम नाही.",
    partnersEmpty: "अद्याप दाखवण्यासाठी कोणतीही भागीदार संस्था नाही",
    partnersEmptyText: "सध्या दाखवण्यासाठी कोणतीही भागीदार संस्था नाही.",
    readMore: "पुढे वाचा",
    statsSuspended: "ही आकडेवारी सध्या दाखवली जात नाही.",
    pictureMissing: "या उताऱ्यासाठी निवडलेले चित्र आता उपलब्ध नाही.",
    chapterPictureMissing: "या प्रकरणासाठी अद्याप कोणतेही छायाचित्र निवडलेले नाही.",
    researchNote: "{matched} संशोधन क्षेत्रांपैकी {shown} येथे आहेत.",
    peopleNote: "{plural}: एकूण {matched} पैकी {shown} येथे आहेत.",
    partnersNote: "{matched} भागीदार संस्थांपैकी {shown} येथे आहेत.",
    projectsNote: "{matched} प्रकल्पांपैकी {shown} येथे आहेत.",
    newsNote: "{matched} बातम्यांपैकी {shown} येथे आहेत.",
    eventsNote: "{matched} कार्यक्रमांपैकी {shown} येथे आहेत.",
    eventsSplit: "{date} या तारखेनुसार विभागणी: आधी आगामी कार्यक्रम, नंतर मागील कार्यक्रम.",
    eventsBefore: "{date} पूर्वी संपलेले कार्यक्रम, सर्वांत अलीकडील आधी.",
    eventsFrom: "{date} रोजी किंवा त्यानंतर होणारे आगामी कार्यक्रम, सर्वांत जवळच्या तारखेचे आधी.",
    register: "नोंदणी करा",
    registerFor: "नोंदणी करा: {title}",
    albumsNote: "{matched} अल्बमांपैकी {shown} येथे आहेत.",
    picturesNote: "{matched} छायाचित्रांपैकी {shown} येथे आहेत.",
    picturesRail: "{name} — सरकवता येणारी छायाचित्रे",
    pictureCount: { one: "{count} छायाचित्र", other: "{count} छायाचित्रे" },
    opensInNewTab: " (नवीन टॅबमध्ये उघडते)",
    linkUnavailable: "ही लिंक सध्या उपलब्ध नाही.",
    peopleKinds: {
      all: "व्यक्ती",
      FACULTY: "अध्यापक",
      SCIENTIST: "शास्त्रज्ञ",
      RESEARCHER: "संशोधक",
      STUDENT: "विद्यार्थी",
      STAFF: "कर्मचारी",
      VISITOR: "अतिथी",
      ALUMNUS: "माजी सदस्य",
      DC_HANDICRAFTS: "विकास आयुक्त (हस्तकला) प्रोफाइल"
    },
    bannerPictureMissing: "या पट्टीसाठी अद्याप कोणतेही छायाचित्र निवडलेले नाही.",
    stagePictureMissing: "या टप्प्यासाठी अद्याप कोणतेही छायाचित्र निवडलेले नाही.",
    cardPictureMissing: "या कार्डसाठी निवडलेले छायाचित्र आता उपलब्ध नाही.",
    railEmpty: "या ओळीत अद्याप कोणतेही कार्ड जोडलेले नाही.",
    railLabel: "{name} — सरकवता येणारी ओळ",
    railCardNoTitle: "या कार्डमध्ये लिंक आहे पण शीर्षक नाही, त्यामुळे ते लिंक म्हणून दाखवलेले नाही.",
    mapUnplaced: {
      one: "{count} हस्तकला अशा ठिकाणाहून आहे, जे नकाशावर दाखवलेले नाही.",
      other: "{count} हस्तकला अशा ठिकाणांहून आहेत, जी नकाशावर दाखवलेली नाहीत."
    },
    galleryEmptyAlbums: "अद्याप दाखवण्यासाठी कोणताही अल्बम नाही",
    galleryEmptyPictures: "अद्याप दाखवण्यासाठी कोणतेही छायाचित्र नाही",
    galleryEmptyAlbumsText: "सध्या दाखवण्यासाठी कोणताही अल्बम नाही.",
    galleryEmptyPicturesText: "सध्या दाखवण्यासाठी कोणतेही छायाचित्र नाही.",
    downloadsEmptyCategory: "{category}: अद्याप कोणतीही फाइल नाही",
    downloadsEmpty: "अद्याप डाउनलोडसाठी कोणतीही फाइल नाही",
    downloadsEmptyText: "सध्या दाखवण्यासाठी कोणतीही फाइल नाही.",
    publicationsEmptyKind: "{kind}: अद्याप दाखवण्यासाठी काहीही नाही",
    publicationsEmpty: "अद्याप दाखवण्यासाठी कोणतेही प्रकाशन नाही",
    publicationsEmptyText: "सध्या दाखवण्यासाठी कोणतेही प्रकाशन नाही.",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "शोधपत्रिकांतील लेख",
      CONFERENCE_PAPER: "परिषद शोधनिबंध",
      BOOK: "पुस्तके",
      BOOK_CHAPTER: "पुस्तकातील प्रकरणे",
      PATENT: "पेटंट",
      DATASET: "डेटासेट",
      SOFTWARE: "सॉफ्टवेअर",
      PREPRINT: "प्रीप्रिंट",
      THESIS: "प्रबंध",
      REPORT: "अहवाल",
      FLYER: "पत्रके",
      BOOKLET: "पुस्तिका"
    },
    videoMissing: "हा व्हिडिओ सध्या उपलब्ध नाही.",
    steps: {
      open: "आता खुले",
      closed: "बंद",
      coming: "अद्याप खुले नाही",
      closingDate: "अंतिम तारीख:",
      closesIn: "{count} दिवस शिल्लक",
      closesTomorrow: "उद्या अखेरचा दिवस",
      closesToday: "आज अखेरचा दिवस",
      passedYesterday: "ही मुदत काल संपली",
      passedAgo: "ही मुदत {count} दिवसांपूर्वी संपली",
      openStep: "हा टप्पा उघडा"
    },
    pillars: {
      bases: "जिवंत संग्रह",
      field: "क्षेत्रीय अभिलेख",
      systems: "बुद्धिमत्तेचा स्तर"
    },
    pillarLines: {
      bases: "केंद्राकडील प्रत्येक साहित्य, तंत्र आणि नक्षी — संरचित स्वरूपात, शोधता येण्याजोगी.",
      field: "क्षेत्रकार्यातून जे काही येते — ते ज्या ठिकाणाहून, ज्या हातांतून आणि ज्या संदर्भातून आले त्यासह सूचीबद्ध.",
      systems: "हा स्तर या सर्वांवर विचार करतो आणि नोंदी जोडून नव्या प्रश्नांची उत्तरे देतो."
    },
    fallbackHeadings: {
      DOWNLOADS: "डाउनलोड",
      EVENT_SHOWCASE: "कार्यक्रम",
      GALLERY: "दालन",
      NEWS_SHOWCASE: "बातम्या",
      PARTNER_LOGOS: "भागीदार संस्था",
      PEOPLE_SHOWCASE: "व्यक्ती",
      PROJECT_SHOWCASE: "प्रकल्प",
      PUBLICATION_LIST: "प्रकाशने",
      FAQ: "प्रश्न आणि उत्तरे",
      LINK_GRID: "लिंकचा संच",
      PLATFORM_PILLARS: "व्यासपीठाचे आधारस्तंभ",
      PROCESS_STEPS: "हे कसे घडवले जाते",
      STATS: "प्रमुख आकडेवारी",
      TIMELINE: "कालरेषा",
      HORIZONTAL_RAIL: "आडवी ओळ",
      ACTION_STEPS: "पाळायच्या पायऱ्या",
      FEATURE_GRID: "वैशिष्ट्यांचा संच"
    },
    timelineLabel: "{heading} — कालरेषा",
    chapterOf: "{total} पैकी प्रकरण {index}"
  },
  indiaMap: {
    crafts: { one: "{count} हस्तकला", other: "{count} हस्तकला" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", ज्यात {name} समाविष्ट आहे",
    contactSheet: "कॉन्टॅक्ट शीट: {title}"
  },
  video: {
    untitled: "व्हिडिओ",
    frameUntitled: "अंतर्भूत माध्यम",
    play: "चालू करा: ",
    watch: "हा व्हिडिओ पाहा",
    loadsFrom: "हा व्हिडिओ चालू केल्यावर प्लेयर येथून लोड होतो: {host}.",
    unavailable: "हा व्हिडिओ सध्या उपलब्ध नाही.",
    stopDocked: "{title} थांबवा आणि कोपऱ्यातील प्लेयर बंद करा",
    captions: "उपशीर्षके",
    cannotPlay: "हा व्हिडिओ या ब्राउझरमध्ये चालू शकत नाही.",
    downloadInstead: "त्याऐवजी फाइल डाउनलोड करा",
    speed: "वेग",
    rate: "{rate}×",
    openFile: "व्हिडिओ फाइल उघडा",
    docked: "हा व्हिडिओ स्क्रीनच्या कोपऱ्यात चालू आहे. तो पुन्हा येथे आणण्यासाठी मागे स्क्रोल करून या ठिकाणी या."
  },
  richText: {
    callouts: { note: "टीप", tip: "सल्ला", warning: "इशारा", danger: "महत्त्वाचे" },
    linkToSection: "या विभागाची लिंक",
    imageMissing: "हे चित्र उपलब्ध नाही. त्याची फाइल हलवली किंवा काढून टाकली गेली असावी.",
    table: "तक्ता",
    seeFootnote: " — तळटीप {index} पाहा",
    footnotes: "तळटीपा",
    backToFootnote: "मजकुरातील तळटीप {index} वर परत जा"
  },
  carousel: {
    turnLeft: "कार्डे डावीकडे फिरवा",
    turnRight: "कार्डे उजवीकडे फिरवा",
    noPicture: "या कार्डसाठी कोणतेही छायाचित्र निवडलेले नाही."
  },
  select: {
    options: "पर्याय",
    optionsNamed: "{label}: पर्याय",
    filter: "पर्याय फिल्टर करा",
    filterNamed: "{label}: फिल्टर करा",
    filterPlaceholder: "फिल्टर करण्यासाठी टाइप करा",
    noMatches: "काहीही जुळत नाही",
    count: "{count} पर्याय",
    matching: "जुळणारे पर्याय: {total} पैकी {count} (“{query}”)",
    capped: "{total} पैकी पहिले {shown} येथे आहेत. यादी लहान करण्यासाठी टाइप करत राहा.",
    clearSearch: "शोध पुसा"
  },
  tagList: {
    more: "+{count} आणखी"
  },
  listing: {
    pages: "पाने",
    previous: "मागील",
    next: "पुढील",
    page: "पान {page}"
  },
  share: {
    heading: "शेअर करा",
    on: "{name} वर शेअर करा (नवीन टॅबमध्ये उघडते)",
    email: "ईमेलने शेअर करा",
    copy: "लिंक कॉपी करा",
    copied: "लिंक कॉपी झाली",
    copyFailed: "लिंक कॉपी होऊ शकली नाही",
    copyFailedText: "ती पत्ता पट्टीतून कॉपी करा: {url}",
    native: "एखाद्या अॅपद्वारे शेअर करा"
  },
  lightbox: {
    viewer: "पूर्ण स्क्रीनवर छायाचित्रे",
    viewerOf: "{label}: पूर्ण स्क्रीनवर छायाचित्रे",
    position: "{count} पैकी {n}",
    announce: "{count} पैकी छायाचित्र {n}",
    close: "बंद करा",
    previous: "मागील छायाचित्र",
    next: "पुढील छायाचित्र"
  },
  retryAfter: {
    seconds: { one: "{count} सेकंद", other: "{count} सेकंद" },
    minutes: { one: "सुमारे {count} मिनिट", other: "सुमारे {count} मिनिटे" },
    hours: { one: "सुमारे {count} तास", other: "सुमारे {count} तास" }
  }
};
