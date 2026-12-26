import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const ne: Translation<typeof en> = {
  pageHero: {
    coverAlt: "आवरण चित्र: {title}"
  },
  breadcrumbs: {
    label: "पृष्ठ मार्ग"
  },
  toolbar: {
    time: "समय",
    anyTime: "कुनै पनि समय",
    from: "कहिलेदेखि",
    to: "कहिलेसम्म",
    apply: "लागू गर्नुहोस्",
    filters: "फिल्टरहरू"
  },
  resultSummary: {
    none: "देखाउनका लागि कुनै {singular} छैन",
    all: { one: "देखाइँदै: {total} {noun}", other: "देखाइँदै: सबै {total} {noun}" },
    range: "{noun}: जम्मा {total} मध्ये {first}–{last} देखाइँदै",
    atLeast: "कम्तीमा {count}",
    capOmitted: {
      one: "यो सूचीको सीमा: {cap} {plural}। {left}: मेल खाने थप {omitted} नतिजा यहाँ देखाइएको छैन।",
      other: "यो सूचीको सीमा: {cap} {plural}। {left}: मेल खाने थप {omitted} नतिजा यहाँ देखाइएका छैनन्।"
    },
    omitted: {
      one: "{left}: मेल खाने थप {omitted} नतिजा यहाँ देखाइएको छैन।",
      other: "{left}: मेल खाने थप {omitted} नतिजा यहाँ देखाइएका छैनन्।"
    },
    capOnly: "यो सूचीको सीमा: {cap} {plural}। मेल खाने थप नतिजा छन्, जुन यहाँ देखाइएका छैनन्।",
    cut: "यो सूची बीचमै रोकिएको छ। यहाँ देखाइएभन्दा धेरै {plural} छन्।"
  },
  personCard: {
    since: "{from} देखि",
    until: "{to} सम्म",
    interests: "अनुसन्धान रुचिहरू"
  },
  hero: {
    pictured: "तस्बिरमा",
    plateAlt: "तस्बिरहरूको संग्रह: {title}"
  },
  sheets: {
    "Textile-based crafts": "कपडामा आधारित हस्तकला",
    "Metal crafts": "धातुका हस्तकला",
    "Stone crafts": "ढुङ्गाका हस्तकला",
    "Wood crafts": "काठका हस्तकला",
    "Leather crafts": "छालाका हस्तकला",
    "Natural fibre and grass crafts": "प्राकृतिक रेसा र घाँसका हस्तकला",
    "Mud-based crafts": "माटोमा आधारित हस्तकला",
    "Paper crafts": "कागजका हस्तकला",
    "Miscellaneous crafts": "विविध हस्तकला",
    Embroidery: "कसिदाकारी",
    "Hand block printing": "हाते ब्लक छपाइ",
    "Carpets, rugs and durries": "गलैंचा, राडी र दरी",
    "Other textile-based crafts": "कपडामा आधारित अन्य हस्तकला",
    Silver: "चाँदी",
    Gold: "सुन",
    Bronze: "काँसा",
    Brass: "पित्तल",
    Iron: "फलाम",
    Copper: "तामा",
    "Other metal crafts": "धातुका अन्य हस्तकला",
    "Stone carving": "ढुङ्गा कुँदाइ",
    "Stone inlay": "ढुङ्गाको जडाइ",
    "Other stone crafts": "ढुङ्गाका अन्य हस्तकला",
    "Wooden artwares": "काठका कलात्मक वस्तु",
    "Wood carving": "काठ कुँदाइ",
    "Wood inlay and marquetry": "काठको जडाइ र मार्केट्री",
    "Wood turning and lacquer ware": "काठको खराद काम र लाहाका वस्तु",
    "Wooden furniture": "काठका फर्निचर",
    "Leather footwear": "छालाका जुत्ता",
    "Other leather articles": "छालाका अन्य वस्तु",
    "Natural fibre": "प्राकृतिक रेसा",
    "Cane and bamboo": "बेत र बाँस",
    "Grass work": "घाँसको काम",
    "Leaf, reed and rattan": "पात, नर्कट र बेत",
    "Terracotta and pottery": "टेराकोटा र माटाका भाँडा",
    "Other mud-based crafts": "माटोमा आधारित अन्य हस्तकला",
    "Folk painting": "लोक चित्रकला",
    Jewellery: "गहना",
    "Bone, horn and shell": "हड्डी, सिङ र सिपी",
    "Lac and wax": "लाहा र मैन",
    "Figurines and toys": "मूर्ति र खेलौना",
    "Musical instruments": "वाद्ययन्त्र",
    "Glass and beads": "काँच र मोती"
  },
  craftImages: {
    bandhani: {
      title: "बाँधनी टाई-डाई",
      region: "गुजरात र राजस्थान"
    },
    bidriware: {
      title: "बिदरी जडाइ",
      region: "बीदर, कर्नाटक"
    },
    "block-print": {
      title: "हाते ब्लक छपाइ",
      region: "बगरू र साङ्गानेर, राजस्थान"
    },
    "blue-pottery": {
      title: "ब्लु पोटरी",
      region: "जयपुर, राजस्थान"
    },
    "brass-casting": {
      title: "पित्तल र काँसाको काम",
      region: "मुरादाबाद, उत्तर प्रदेश"
    },
    channapatna: {
      title: "चन्नपटनाका लाहा लगाइएका खेलौना",
      region: "चन्नपटना, कर्नाटक"
    },
    chikankari: {
      title: "चिकनकारी कसिदाकारी",
      region: "लखनऊ, उत्तर प्रदेश"
    },
    dhokra: {
      title: "ढोकरा लुप्त-मैन ढलाइ",
      region: "बस्तर, छत्तीसगढ"
    },
    handloom: {
      title: "हाते तानको बुनाइ",
      region: "कान्चीपुरम, तमिलनाडू"
    },
    "harappan-carnelian": {
      title: "हडप्पाका कार्नेलियन मोती",
      region: "सिन्धु घाटीको सभ्यताका कार्यस्थल, उरमा फेला परेका"
    },
    jaali: {
      title: "ढुङ्गाको जाली",
      region: "राजस्थान र गुजरात"
    },
    kalamkari: {
      title: "कलमकारी हाते चित्रकला",
      region: "श्रीकालहस्ती, आन्ध्रप्रदेश"
    },
    kantha: {
      title: "काँथा कच्चा टाँका",
      region: "बङ्गाल"
    },
    "khurja-pottery": {
      title: "खुर्जाका ग्लेज लगाइएका माटाका भाँडा",
      region: "खुर्जा, उत्तर प्रदेश"
    },
    kolam: {
      title: "कोलम, भुइँमा कोरिने रेखाचित्र",
      region: "तमिलनाडू"
    },
    "krishnanagar-clay": {
      title: "कृष्णनगरका माटाका मूर्ति",
      region: "घूर्णी, कृष्णनगर, पश्चिम बङ्गाल"
    },
    madhubani: {
      title: "मधुबनी चित्रकला",
      region: "मिथिला, बिहार"
    },
    "mahabalipuram-sculpture": {
      title: "ग्रेनाइट मूर्तिकलाको कार्यस्थल",
      region: "महाबलिपुरम, तमिलनाडू"
    },
    "nartiang-monoliths": {
      title: "नार्तियाङका ढुङ्गे स्तम्भ",
      region: "पश्चिम जयन्तिया हिल्स, मेघालय"
    },
    "papier-mache": {
      title: "पेपर-माशेको कलमदान",
      region: "कश्मीर"
    },
    pashmina: {
      title: "पस्मिना हाते बुनाइ",
      region: "श्रीनगर, कश्मीर"
    },
    patola: {
      title: "पटोला दोहोरो इकत",
      region: "पाटन, गुजरात"
    },
    pattachitra: {
      title: "पट्टचित्र स्क्रोल चित्रकला",
      region: "रघुराजपुर, ओडिसा"
    },
    phulkari: {
      title: "फुलकारी रफु टाँका",
      region: "पन्जाब"
    },
    pichwai: {
      title: "पिछवाई, मन्दिरमा झुन्ड्याइने कपडाको चित्र",
      region: "नाथद्वारा, राजस्थान"
    },
    terracotta: {
      title: "मन्दिरको टेराकोटा काम",
      region: "बिष्णुपुर, पश्चिम बङ्गाल"
    },
    thanjavur: {
      title: "तंजावुरको सुनको जलप लगाइएको चित्रकला",
      region: "तंजावुर, तमिलनाडू"
    },
    warli: {
      title: "वारली भित्तेचित्र",
      region: "पालघर, महाराष्ट्र"
    },
    "wood-carving": {
      title: "काठ कुँदाइ",
      region: "ओडिसा"
    },
    zardozi: {
      title: "जरदोजी धातुका धागाको कसिदाकारी",
      region: "हैदराबाद, तेलङ्गना"
    }
  },
  blocks: {
    researchHeading: "अनुसन्धान क्षेत्रहरू",
    researchEmptyTitle: "अहिलेसम्म देखाउनका लागि कुनै अनुसन्धान क्षेत्र छैन",
    researchEmptyText: "हाल देखाउनका लागि कुनै अनुसन्धान क्षेत्र छैन।",
    exploreArea: "यो क्षेत्र हेर्नुहोस्",
    peopleEmptyTitle: "अहिलेसम्म देखाउनका लागि {plural} छैनन्",
    peopleEmptyText: "हाल देखाउनका लागि कोही पनि छैन।",
    projectsEmptyStage: "यस चरणमा अहिलेसम्म कुनै परियोजना छैन",
    projectsEmpty: "अहिलेसम्म देखाउनका लागि कुनै परियोजना छैन",
    projectsEmptyStageText: "हाल यस चरणमा देखाउनका लागि कुनै परियोजना छैन।",
    projectsEmptyText: "हाल देखाउनका लागि कुनै परियोजना छैन।",
    newsEmpty: "अहिलेसम्म देखाउनका लागि कुनै समाचार छैन",
    newsEmptyText: "हाल देखाउनका लागि कुनै समाचार छैन।",
    eventsEmptyPast: "अहिलेसम्म देखाउनका लागि विगतका कुनै कार्यक्रम छैनन्",
    eventsEmptyUpcoming: "हाल कुनै आगामी कार्यक्रम छैन",
    eventsEmptyPastText: "कार्यक्रम सकिएपछि यहाँ आउँछन्।",
    eventsEmptyText: "हाल देखाउनका लागि कुनै कार्यक्रम छैन।",
    partnersEmpty: "अहिलेसम्म देखाउनका लागि कुनै साझेदार संस्था छैन",
    partnersEmptyText: "हाल देखाउनका लागि कुनै साझेदार संस्था छैन।",
    readMore: "पूरा पढ्नुहोस्",
    statsSuspended: "यी अङ्कहरू हाल देखाइएका छैनन्।",
    pictureMissing: "यस अंशका लागि छानिएको चित्र अब उपलब्ध छैन।",
    chapterPictureMissing: "यस अध्यायका लागि अहिलेसम्म कुनै तस्बिर छानिएको छैन।",
    researchNote: "{matched} अनुसन्धान क्षेत्रमध्ये {shown} देखाइँदै।",
    peopleNote: "{plural}: जम्मा {matched} मध्ये {shown} देखाइँदै।",
    partnersNote: "{matched} साझेदार संस्थामध्ये {shown} देखाइँदै।",
    projectsNote: "{matched} परियोजनामध्ये {shown} देखाइँदै।",
    newsNote: "{matched} समाचारमध्ये {shown} देखाइँदै।",
    eventsNote: "{matched} कार्यक्रममध्ये {shown} देखाइँदै।",
    eventsSplit: "{date} को आधारमा छुट्याइएको: पहिले आगामी कार्यक्रमहरू, त्यसपछि विगतका कार्यक्रमहरू।",
    eventsBefore: "{date} भन्दा अघि सकिएका कार्यक्रमहरू, सबैभन्दा पछिल्लो पहिले।",
    eventsFrom: "{date} मा वा त्यसपछि हुन बाँकी कार्यक्रमहरू, सबैभन्दा नजिकको पहिले।",
    register: "दर्ता गर्नुहोस्",
    registerFor: "दर्ता गर्नुहोस्: {title}",
    albumsNote: "{matched} एल्बममध्ये {shown} देखाइँदै।",
    picturesNote: "{matched} तस्बिरमध्ये {shown} देखाइँदै।",
    picturesRail: "{name} — स्क्रोल गर्न मिल्ने तस्बिरहरू",
    pictureCount: { one: "{count} तस्बिर", other: "{count} तस्बिर" },
    opensInNewTab: " (नयाँ ट्याबमा खुल्छ)",
    linkUnavailable: "यो लिङ्क हाल उपलब्ध छैन।",
    peopleKinds: {
      all: "व्यक्तिहरू",
      FACULTY: "शिक्षकहरू",
      SCIENTIST: "वैज्ञानिकहरू",
      RESEARCHER: "अनुसन्धानकर्ताहरू",
      STUDENT: "विद्यार्थीहरू",
      STAFF: "कर्मचारीहरू",
      VISITOR: "अतिथिहरू",
      ALUMNUS: "पूर्व सदस्यहरू",
      DC_HANDICRAFTS: "विकास आयुक्त (हस्तकला) प्रोफाइलहरू"
    },
    bannerPictureMissing: "यस ब्यानरका लागि अहिलेसम्म कुनै तस्बिर छानिएको छैन।",
    stagePictureMissing: "यस चरणका लागि अहिलेसम्म कुनै तस्बिर छानिएको छैन।",
    cardPictureMissing: "यस कार्डका लागि छानिएको तस्बिर अब उपलब्ध छैन।",
    railEmpty: "यस पङ्क्तिमा अहिलेसम्म कुनै कार्ड थपिएको छैन।",
    railLabel: "{name} — स्क्रोल गर्न मिल्ने पङ्क्ति",
    railCardNoTitle: "यस कार्डमा लिङ्क छ तर शीर्षक छैन, त्यसैले यसलाई लिङ्कका रूपमा देखाइएको छैन।",
    mapUnplaced: {
      one: "{count} हस्तकला यस्तो स्थानबाट आएको हो, जुन नक्सामा देखाइएको छैन।",
      other: "{count} हस्तकला यस्ता स्थानबाट आएका हुन्, जुन नक्सामा देखाइएका छैनन्।"
    },
    galleryEmptyAlbums: "अहिलेसम्म देखाउनका लागि कुनै एल्बम छैन",
    galleryEmptyPictures: "अहिलेसम्म देखाउनका लागि कुनै तस्बिर छैन",
    galleryEmptyAlbumsText: "हाल देखाउनका लागि कुनै एल्बम छैन।",
    galleryEmptyPicturesText: "हाल देखाउनका लागि कुनै तस्बिर छैन।",
    downloadsEmptyCategory: "{category}: अहिलेसम्म कुनै फाइल छैन",
    downloadsEmpty: "अहिलेसम्म डाउनलोड गर्नका लागि कुनै फाइल छैन",
    downloadsEmptyText: "हाल देखाउनका लागि कुनै फाइल छैन।",
    publicationsEmptyKind: "{kind}: अहिलेसम्म देखाउनका लागि केही छैन",
    publicationsEmpty: "अहिलेसम्म देखाउनका लागि कुनै प्रकाशन छैन",
    publicationsEmptyText: "हाल देखाउनका लागि कुनै प्रकाशन छैन।",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "जर्नल लेखहरू",
      CONFERENCE_PAPER: "सम्मेलन कार्यपत्रहरू",
      BOOK: "पुस्तकहरू",
      BOOK_CHAPTER: "पुस्तकका अध्यायहरू",
      PATENT: "पेटेन्टहरू",
      DATASET: "डेटासेटहरू",
      SOFTWARE: "सफ्टवेयर",
      PREPRINT: "प्रिप्रिन्टहरू",
      THESIS: "शोधप्रबन्धहरू",
      REPORT: "प्रतिवेदनहरू",
      FLYER: "पर्चाहरू",
      BOOKLET: "पुस्तिकाहरू"
    },
    videoMissing: "यो भिडियो हाल उपलब्ध छैन।",
    steps: {
      open: "अहिले खुला",
      closed: "बन्द",
      coming: "अहिलेसम्म खुलेको छैन",
      closingDate: "अन्तिम मिति:",
      closesIn: "बन्द हुन बाँकी दिन: {count}",
      closesTomorrow: "भोलि अन्तिम दिन",
      closesToday: "आज अन्तिम दिन",
      passedYesterday: "यो म्याद हिजो सकियो",
      passedAgo: "यो म्याद {count} दिनअघि सकियो",
      openStep: "यो चरण खोल्नुहोस्"
    },
    pillars: {
      bases: "जीवित संग्रह",
      field: "क्षेत्रीय अभिलेख",
      systems: "बुद्धिमत्ताको तह"
    },
    pillarLines: {
      bases: "केन्द्रसँग भएका हरेक सामग्री, विधि र बुट्टा — संरचित रूपमा राखिएका र खोज्न मिल्ने।",
      field: "क्षेत्रकार्यले जे ल्याउँछ — त्यो जुन स्थान, जुन हात र जुन सन्दर्भबाट आएको हो, त्यससहित सूचीकृत।",
      systems: "यो तहले यी सबैमाथि तर्क गर्छ, र अभिलेखहरूलाई जोडेर नयाँ प्रश्नको उत्तर दिन्छ।"
    },
    fallbackHeadings: {
      DOWNLOADS: "डाउनलोड",
      EVENT_SHOWCASE: "कार्यक्रमहरू",
      GALLERY: "ग्यालरी",
      NEWS_SHOWCASE: "समाचार",
      PARTNER_LOGOS: "साझेदार संस्थाहरू",
      PEOPLE_SHOWCASE: "व्यक्तिहरू",
      PROJECT_SHOWCASE: "परियोजनाहरू",
      PUBLICATION_LIST: "प्रकाशनहरू",
      FAQ: "प्रश्न र उत्तर",
      LINK_GRID: "लिङ्कहरूको समूह",
      PLATFORM_PILLARS: "मञ्चका आधारस्तम्भ",
      PROCESS_STEPS: "यो कसरी बनाइन्छ",
      STATS: "मुख्य अङ्कहरू",
      TIMELINE: "समयरेखा",
      HORIZONTAL_RAIL: "तेर्सो पङ्क्ति",
      ACTION_STEPS: "पालना गर्नुपर्ने चरणहरू",
      FEATURE_GRID: "मुख्य विशेषताहरू"
    },
    timelineLabel: "{heading} — समयरेखा",
    chapterOf: "{total} मध्ये अध्याय {index}"
  },
  indiaMap: {
    crafts: { one: "{count} हस्तकला", other: "{count} हस्तकला" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", जसमा {name} पनि छ",
    contactSheet: "कन्ट्याक्ट सिट: {title}"
  },
  video: {
    untitled: "भिडियो",
    frameUntitled: "समावेश गरिएको मिडिया",
    play: "चलाउनुहोस्: ",
    watch: "यो भिडियो हेर्नुहोस्",
    loadsFrom: "यो चलाउँदा प्लेयर यहाँबाट लोड हुन्छ: {host}।",
    unavailable: "यो भिडियो हाल उपलब्ध छैन।",
    stopDocked: "{title} रोक्नुहोस् र कुनाको प्लेयर बन्द गर्नुहोस्",
    captions: "क्याप्सन",
    cannotPlay: "यो भिडियो यस ब्राउजरमा चल्न सक्दैन।",
    downloadInstead: "बरु फाइल डाउनलोड गर्नुहोस्",
    speed: "गति",
    rate: "{rate}×",
    openFile: "भिडियो फाइल खोल्नुहोस्",
    docked: "यो भिडियो स्क्रिनको कुनामा चलिरहेको छ। यसलाई फेरि यहाँ ल्याउन स्क्रोल गरेर यस स्थानमा फर्कनुहोस्।"
  },
  richText: {
    callouts: { note: "टिप्पणी", tip: "सुझाव", warning: "चेतावनी", danger: "महत्त्वपूर्ण" },
    linkToSection: "यस खण्डको लिङ्क",
    imageMissing: "यो चित्र उपलब्ध छैन। यसको फाइल सारिएको वा हटाइएको हुन सक्छ।",
    table: "तालिका",
    seeFootnote: " — पादटिप्पणी {index} हेर्नुहोस्",
    footnotes: "पादटिप्पणीहरू",
    backToFootnote: "पाठमा पादटिप्पणी {index} मा फर्कनुहोस्"
  },
  carousel: {
    turnLeft: "कार्डहरू बायाँतिर घुमाउनुहोस्",
    turnRight: "कार्डहरू दायाँतिर घुमाउनुहोस्",
    noPicture: "यस कार्डका लागि कुनै तस्बिर छानिएको छैन।"
  },
  select: {
    options: "विकल्पहरू",
    optionsNamed: "{label}: विकल्पहरू",
    filter: "विकल्पहरू फिल्टर गर्नुहोस्",
    filterNamed: "{label}: फिल्टर गर्नुहोस्",
    filterPlaceholder: "फिल्टर गर्न टाइप गर्नुहोस्",
    noMatches: "कुनै मेल भेटिएन",
    count: "{count} विकल्प",
    matching: "मेल खाने विकल्प: {total} मध्ये {count} (“{query}”)",
    capped: "{total} मध्ये पहिलो {shown} देखाइँदै। सूची छोट्याउन टाइप गरिरहनुहोस्।",
    clearSearch: "खोज हटाउनुहोस्"
  },
  tagList: {
    more: "+{count} थप"
  },
  listing: {
    pages: "पृष्ठहरू",
    previous: "अघिल्लो",
    next: "अर्को",
    page: "पृष्ठ {page}"
  },
  share: {
    heading: "सेयर गर्नुहोस्",
    on: "{name} मा सेयर गर्नुहोस् (नयाँ ट्याबमा खुल्छ)",
    email: "इमेलमार्फत सेयर गर्नुहोस्",
    copy: "लिङ्क प्रतिलिपि गर्नुहोस्",
    copied: "लिङ्क प्रतिलिपि गरियो",
    copyFailed: "लिङ्क प्रतिलिपि हुन सकेन",
    copyFailedText: "ठेगाना पट्टीबाट यसलाई प्रतिलिपि गर्नुहोस्: {url}",
    native: "कुनै एपमार्फत सेयर गर्नुहोस्"
  },
  lightbox: {
    viewer: "पूरा स्क्रिनमा तस्बिरहरू",
    viewerOf: "{label}: पूरा स्क्रिनमा तस्बिरहरू",
    position: "{count} मध्ये {n}",
    announce: "{count} मध्ये तस्बिर {n}",
    close: "बन्द गर्नुहोस्",
    previous: "अघिल्लो तस्बिर",
    next: "अर्को तस्बिर"
  },
  retryAfter: {
    seconds: { one: "{count} सेकेन्ड", other: "{count} सेकेन्ड" },
    minutes: { one: "करिब {count} मिनेट", other: "करिब {count} मिनेट" },
    hours: { one: "करिब {count} घण्टा", other: "करिब {count} घण्टा" }
  }
};
