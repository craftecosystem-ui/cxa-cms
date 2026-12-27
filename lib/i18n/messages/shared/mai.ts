import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const mai: Translation<typeof en> = {
  pageHero: {
    coverAlt: "आवरण चित्र: {title}"
  },
  breadcrumbs: {
    label: "पथ-सूचक"
  },
  toolbar: {
    time: "समय",
    anyTime: "कोनो समय",
    from: "कहियासँ",
    to: "कहिया धरि",
    apply: "लागू करू",
    filters: "फिल्टर"
  },
  resultSummary: {
    none: "देखएबाक लेल कोनो {singular} नहि अछि",
    all: { one: "एतय {total} {noun} अछि", other: "एतय सभ {total} {noun} अछि" },
    range: "{noun}: कुल {total}मेसँ {first}–{last} एतय अछि",
    atLeast: "कमसँ कम {count}",
    capOmitted: {
      one: "एहि सूचीक सीमा: {cap} {plural}। {left}: {omitted} आओर परिणाम एहिमे सम्मिलित नहि अछि।",
      other: "एहि सूचीक सीमा: {cap} {plural}। {left}: {omitted} आओर परिणाम एहिमे सम्मिलित नहि अछि।"
    },
    omitted: {
      one: "{left}: {omitted} आओर परिणाम एहिमे सम्मिलित नहि अछि।",
      other: "{left}: {omitted} आओर परिणाम एहिमे सम्मिलित नहि अछि।"
    },
    capOnly: "एहि सूचीक सीमा: {cap} {plural}। खोजसँ मेल खाएवला आओर परिणाम सेहो अछि, जे एहिमे सम्मिलित नहि अछि।",
    cut: "ई सूची बीचेमे रोकि देल गेल अछि। एतय जतेक अछि, ताहिसँ बेसी {plural} उपलब्ध अछि।"
  },
  personCard: {
    since: "{from}सँ",
    until: "{to} धरि",
    interests: "अनुसंधान रुचि"
  },
  hero: {
    pictured: "चित्रमे",
    plateAlt: "फोटोक संकलन: {title}"
  },
  sheets: {
    "Textile-based crafts": "वस्त्र-आधारित शिल्प",
    "Metal crafts": "धातु शिल्प",
    "Stone crafts": "पाथर शिल्प",
    "Wood crafts": "काष्ठ शिल्प",
    "Leather crafts": "चर्म शिल्प",
    "Natural fibre and grass crafts": "प्राकृतिक रेशा आ घास शिल्प",
    "Mud-based crafts": "माटि-आधारित शिल्प",
    "Paper crafts": "कागज शिल्प",
    "Miscellaneous crafts": "विविध शिल्प",
    Embroidery: "कसीदाकारी",
    "Hand block printing": "हाथसँ ठप्पा छपाइ",
    "Carpets, rugs and durries": "कालीन, गलीचा आ दरी",
    "Other textile-based crafts": "आन वस्त्र-आधारित शिल्प",
    Silver: "चानी",
    Gold: "सोना",
    Bronze: "काँस",
    Brass: "पीतर",
    Iron: "लोहा",
    Copper: "ताम",
    "Other metal crafts": "आन धातु शिल्प",
    "Stone carving": "पाथर पर नक्काशी",
    "Stone inlay": "पाथर जड़ाइ",
    "Other stone crafts": "आन पाथर शिल्प",
    "Wooden artwares": "काठक कलाकृति",
    "Wood carving": "काष्ठ नक्काशी",
    "Wood inlay and marquetry": "काष्ठ जड़ाइ आ मार्केट्री",
    "Wood turning and lacquer ware": "काष्ठ खरादी आ लाहक वस्तु",
    "Wooden furniture": "काठक फर्नीचर",
    "Leather footwear": "चामक जुत्ता-चप्पल",
    "Other leather articles": "चामक आन वस्तु",
    "Natural fibre": "प्राकृतिक रेशा",
    "Cane and bamboo": "बेंत आ बाँस",
    "Grass work": "घासक काज",
    "Leaf, reed and rattan": "पात, सरकंडा आ बेंत",
    "Terracotta and pottery": "टेराकोटा आ माटिक बरतन",
    "Other mud-based crafts": "आन माटि-आधारित शिल्प",
    "Folk painting": "लोक चित्रकला",
    Jewellery: "आभूषण",
    "Bone, horn and shell": "हड्डी, सींग आ सीप",
    "Lac and wax": "लाह आ मोम",
    "Figurines and toys": "मूर्ति आ खेलौना",
    "Musical instruments": "वाद्य यंत्र",
    "Glass and beads": "काँच आ मोती"
  },
  craftImages: {
    bandhani: {
      title: "बांधनी टाई-डाई",
      region: "गुजरात आ राजस्थान"
    },
    bidriware: {
      title: "बिदरीवेयर जड़ाइ",
      region: "बीदर, कर्नाटक"
    },
    "block-print": {
      title: "हाथसँ ठप्पा छपाइ",
      region: "बगरू आ सांगानेर, राजस्थान"
    },
    "blue-pottery": {
      title: "ब्लू पॉटरी",
      region: "जयपुर, राजस्थान"
    },
    "brass-casting": {
      title: "पीतर आ काँसक काज",
      region: "मुरादाबाद, उत्तर प्रदेश"
    },
    channapatna: {
      title: "चन्नापटनाक लाह चढ़ल खेलौना",
      region: "चन्नापटना, कर्नाटक"
    },
    chikankari: {
      title: "चिकनकारी कसीदाकारी",
      region: "लखनऊ, उत्तर प्रदेश"
    },
    dhokra: {
      title: "ढोकरा लुप्त-मोम ढलाइ",
      region: "बस्तर, छत्तीसगढ़"
    },
    handloom: {
      title: "हथकरघा बुनाइ",
      region: "कांचीपुरम, तमिलनाडु"
    },
    "harappan-carnelian": {
      title: "हड़प्पाक कार्नेलियन मोती",
      region: "सिंधु घाटी सभ्यताक कार्यस्थल, उरमे भेटल"
    },
    jaali: {
      title: "पाथरक जाली",
      region: "राजस्थान आ गुजरात"
    },
    kalamkari: {
      title: "कलमकारी हाथसँ चित्रकारी",
      region: "श्रीकालहस्ती, आंध्र प्रदेश"
    },
    kantha: {
      title: "कांथाक कच्चा टाँका",
      region: "बंगाल"
    },
    "khurja-pottery": {
      title: "खुर्जाक ग्लेजवला माटिक बरतन",
      region: "खुर्जा, उत्तर प्रदेश"
    },
    kolam: {
      title: "कोलम, फर्श पर रेखाचित्र",
      region: "तमिलनाडु"
    },
    "krishnanagar-clay": {
      title: "कृष्णनगरक माटिक मूर्ति",
      region: "घूर्णी, कृष्णनगर, पश्चिमी बंगाल"
    },
    madhubani: {
      title: "मधुबनी चित्रकला",
      region: "मिथिला, बिहार"
    },
    "mahabalipuram-sculpture": {
      title: "ग्रेनाइट मूर्तिकलाक कार्यस्थल",
      region: "महाबलीपुरम, तमिलनाडु"
    },
    "nartiang-monoliths": {
      title: "नार्तियांगक महापाषाण",
      region: "पश्चिम जयंतिया हिल्स, मेघालय"
    },
    "papier-mache": {
      title: "पेपर-माशेक कलमदान",
      region: "कश्मीर"
    },
    pashmina: {
      title: "पश्मीना हाथसँ बुनाइ",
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
      title: "फुलकारीक रफू टाँका",
      region: "पंजाब"
    },
    pichwai: {
      title: "पिछवाई, मंदिरमे टाँगल चित्रपट",
      region: "नाथद्वारा, राजस्थान"
    },
    terracotta: {
      title: "मंदिरक टेराकोटा काज",
      region: "बिष्णुपुर, पश्चिमी बंगाल"
    },
    thanjavur: {
      title: "तंजावुरक स्वर्णमंडित चित्रकला",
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
      title: "जरदोजी धातु-तार कसीदाकारी",
      region: "हैदराबाद, तेलंगाना"
    }
  },
  blocks: {
    researchHeading: "अनुसंधान क्षेत्र",
    researchEmptyTitle: "एखन देखएबाक लेल कोनो अनुसंधान क्षेत्र नहि अछि",
    researchEmptyText: "एखन देखएबाक लेल कोनो अनुसंधान क्षेत्र नहि अछि।",
    exploreArea: "ई क्षेत्र देखू",
    peopleEmptyTitle: "एखन देखएबाक लेल कोनो {plural} नहि छथि",
    peopleEmptyText: "एखन देखएबाक लेल कोनो व्यक्ति नहि छथि।",
    projectsEmptyStage: "एहि चरणमे एखन कोनो परियोजना नहि अछि",
    projectsEmpty: "एखन देखएबाक लेल कोनो परियोजना नहि अछि",
    projectsEmptyStageText: "एखन एहि चरणक देखएबा योग्य कोनो परियोजना नहि अछि।",
    projectsEmptyText: "एखन देखएबाक लेल कोनो परियोजना नहि अछि।",
    newsEmpty: "एखन देखएबाक लेल कोनो समाचार नहि अछि",
    newsEmptyText: "एखन देखएबाक लेल कोनो समाचार नहि अछि।",
    eventsEmptyPast: "एखन देखएबाक लेल कोनो पछिला कार्यक्रम नहि अछि",
    eventsEmptyUpcoming: "एखन कोनो आगामी कार्यक्रम नहि अछि",
    eventsEmptyPastText: "कार्यक्रम समाप्त भेलाक बाद एतय आबि जाइत अछि।",
    eventsEmptyText: "एखन देखएबाक लेल कोनो कार्यक्रम नहि अछि।",
    partnersEmpty: "एखन देखएबाक लेल कोनो सहयोगी संस्था नहि अछि",
    partnersEmptyText: "एखन देखएबाक लेल कोनो सहयोगी संस्था नहि अछि।",
    readMore: "आगाँ पढ़ू",
    statsSuspended: "ई आँकड़ा एखन नहि देखाओल जा रहल अछि।",
    pictureMissing: "एहि अंशक लेल चुनल गेल चित्र आब उपलब्ध नहि अछि।",
    chapterPictureMissing: "एहि अध्यायक लेल एखन धरि कोनो फोटो नहि चुनल गेल अछि।",
    researchNote: "एतय {matched} अनुसंधान क्षेत्रमेसँ {shown} अछि।",
    peopleNote: "{plural}: कुल {matched}मेसँ {shown} एतय छथि।",
    partnersNote: "एतय {matched} सहयोगी संस्थामेसँ {shown} अछि।",
    projectsNote: "एतय {matched} परियोजनामेसँ {shown} अछि।",
    newsNote: "एतय {matched} समाचारमेसँ {shown} अछि।",
    eventsNote: "एतय {matched} कार्यक्रममेसँ {shown} अछि।",
    eventsSplit: "{date}केँ आधार मानि कऽ विभाजित: पहिने आगामी कार्यक्रम, तखन पछिला कार्यक्रम।",
    eventsBefore: "{date}सँ पहिने समाप्त भेल कार्यक्रम, सभसँ नव पहिने।",
    eventsFrom: "{date}केँ वा ओकर बादक आगामी कार्यक्रम, सभसँ निकट पहिने।",
    register: "पंजीकरण करू",
    registerFor: "पंजीकरण करू: {title}",
    albumsNote: "एतय {matched} एल्बममेसँ {shown} अछि।",
    picturesNote: "एतय {matched} फोटोमेसँ {shown} अछि।",
    picturesRail: "{name} — घुसकाओल जा सकयवला फोटो",
    pictureCount: { one: "{count} फोटो", other: "{count} फोटो" },
    opensInNewTab: " (नव टैबमे खुजैत अछि)",
    linkUnavailable: "ई लिंक एखन उपलब्ध नहि अछि।",
    peopleKinds: {
      all: "लोक",
      FACULTY: "संकाय सदस्य",
      SCIENTIST: "वैज्ञानिक",
      RESEARCHER: "शोधकर्ता",
      STUDENT: "विद्यार्थी",
      STAFF: "कर्मचारी",
      VISITOR: "अतिथि",
      ALUMNUS: "पूर्व सदस्य",
      DC_HANDICRAFTS: "विकास आयुक्त (हस्तशिल्प) प्रोफाइल"
    },
    bannerPictureMissing: "एहि पट्टीक लेल एखन धरि कोनो फोटो नहि चुनल गेल अछि।",
    stagePictureMissing: "एहि चरणक लेल एखन धरि कोनो फोटो नहि चुनल गेल अछि।",
    cardPictureMissing: "एहि कार्डक लेल चुनल गेल फोटो आब उपलब्ध नहि अछि।",
    railEmpty: "एहि पाँतिमे एखन धरि कोनो कार्ड नहि जोड़ल गेल अछि।",
    railLabel: "{name} — घुसकाओल जा सकयवला पाँति",
    railCardNoTitle: "एहि कार्डमे लिंक अछि, मुदा शीर्षक नहि अछि, तेँ एकरा लिंकक रूपमे नहि देखाओल गेल अछि।",
    mapUnplaced: {
      one: "{count} शिल्प एहन स्थानसँ अछि, जे मानचित्र पर नहि देखाओल गेल अछि।",
      other: "{count} शिल्प एहन स्थान सभसँ अछि, जे मानचित्र पर नहि देखाओल गेल अछि।"
    },
    galleryEmptyAlbums: "एखन देखएबाक लेल कोनो एल्बम नहि अछि",
    galleryEmptyPictures: "एखन देखएबाक लेल कोनो फोटो नहि अछि",
    galleryEmptyAlbumsText: "एखन देखएबाक लेल कोनो एल्बम नहि अछि।",
    galleryEmptyPicturesText: "एखन देखएबाक लेल कोनो फोटो नहि अछि।",
    downloadsEmptyCategory: "{category}: एखन कोनो फाइल नहि अछि",
    downloadsEmpty: "एखन डाउनलोड करबाक लेल कोनो फाइल नहि अछि",
    downloadsEmptyText: "एखन देखएबाक लेल कोनो फाइल नहि अछि।",
    publicationsEmptyKind: "{kind}: एखन देखएबाक लेल किछु नहि अछि",
    publicationsEmpty: "एखन देखएबाक लेल कोनो प्रकाशन नहि अछि",
    publicationsEmptyText: "एखन देखएबाक लेल कोनो प्रकाशन नहि अछि।",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "शोध-पत्रिकाक लेख",
      CONFERENCE_PAPER: "सम्मेलन शोध-पत्र",
      BOOK: "पोथी",
      BOOK_CHAPTER: "पोथीक अध्याय",
      PATENT: "पेटेंट",
      DATASET: "डेटासेट",
      SOFTWARE: "सॉफ्टवेयर",
      PREPRINT: "प्रीप्रिंट",
      THESIS: "शोध-प्रबंध",
      REPORT: "प्रतिवेदन",
      FLYER: "पर्चा",
      BOOKLET: "पुस्तिका"
    },
    videoMissing: "ई वीडियो एखन उपलब्ध नहि अछि।",
    steps: {
      open: "एखन खुजल अछि",
      closed: "बन्न",
      coming: "एखन खुजल नहि",
      closingDate: "अंतिम तिथि:",
      closesIn: "{count} दिन शेष",
      closesTomorrow: "काल्हि अंतिम दिन अछि",
      closesToday: "आइ अंतिम दिन अछि",
      passedYesterday: "ई तिथि काल्हि बीति गेल",
      passedAgo: "ई तिथि {count} दिन पहिने बीति गेल",
      openStep: "ई चरण खोलू"
    },
    pillars: {
      bases: "जीवंत संग्रह",
      field: "क्षेत्र-अभिलेख",
      systems: "बुद्धिमत्ताक परत"
    },
    pillarLines: {
      bases: "केंद्रक लग उपलब्ध प्रत्येक सामग्री, तकनीक आ नमूना — संरचित रूपमे, ताकबा योग्य।",
      field: "क्षेत्र-कार्यसँ जे किछु अबैत अछि — ओहि स्थान, ओहि हाथ आ ओहि संदर्भक संग सूचीबद्ध, जतयसँ ओ आएल।",
      systems: "ओ परत जे एहि सभ पर विचार करैत अछि आ अभिलेख सभकेँ जोड़ि कऽ नव प्रश्नक उत्तर दैत अछि।"
    },
    fallbackHeadings: {
      DOWNLOADS: "डाउनलोड",
      EVENT_SHOWCASE: "कार्यक्रम",
      GALLERY: "गैलरी",
      NEWS_SHOWCASE: "समाचार",
      PARTNER_LOGOS: "सहयोगी संस्था",
      PEOPLE_SHOWCASE: "लोक",
      PROJECT_SHOWCASE: "परियोजना सभ",
      PUBLICATION_LIST: "प्रकाशन",
      FAQ: "प्रश्न आ उत्तर",
      LINK_GRID: "लिंक",
      PLATFORM_PILLARS: "मंचक स्तंभ",
      PROCESS_STEPS: "ई कोना बनैत अछि",
      STATS: "प्रमुख आँकड़ा",
      TIMELINE: "समयरेखा",
      HORIZONTAL_RAIL: "कार्डक पाँति",
      ACTION_STEPS: "पालन करबाक चरण",
      FEATURE_GRID: "मुख्य विशेषता"
    },
    timelineLabel: "{heading} — समयरेखा",
    chapterOf: "{total}मेसँ अध्याय {index}"
  },
  indiaMap: {
    crafts: { one: "{count} शिल्प", other: "{count} शिल्प" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", जाहिमे {name} सेहो अछि",
    contactSheet: "कॉन्टैक्ट शीट: {title}"
  },
  video: {
    untitled: "वीडियो",
    frameUntitled: "एम्बेड कएल गेल मीडिया",
    play: "चलाउ: ",
    watch: "ई वीडियो देखू",
    loadsFrom: "एकरा चलौला पर प्लेयर {host}सँ लोड होइत अछि।",
    unavailable: "ई वीडियो एखन उपलब्ध नहि अछि।",
    stopDocked: "{title} रोकू आ कोनक प्लेयर बन्न करू",
    captions: "कैप्शन",
    cannotPlay: "ई वीडियो एहि ब्राउजरमे नहि चलि सकैत अछि।",
    downloadInstead: "एकर बदला फाइल डाउनलोड करू",
    speed: "गति",
    rate: "{rate}×",
    openFile: "वीडियो फाइल खोलू",
    docked: "ई वीडियो स्क्रीनक कोनमे चलि रहल अछि। एकरा फेर एतय अनबाक लेल स्क्रॉल कऽ कऽ एहि स्थान पर घूरि आउ।"
  },
  richText: {
    callouts: { note: "टिप्पणी", tip: "सुझाव", warning: "चेतावनी", danger: "महत्वपूर्ण" },
    linkToSection: "एहि खंडक लिंक",
    imageMissing: "ई चित्र उपलब्ध नहि अछि। एकर फाइल हटा देल गेल होएत वा कतहु आन ठाम राखि देल गेल होएत।",
    table: "तालिका",
    seeFootnote: " — पाद-टिप्पणी {index} देखू",
    footnotes: "पाद-टिप्पणी",
    backToFootnote: "पाठमे पाद-टिप्पणी {index} पर घूरू"
  },
  carousel: {
    turnLeft: "कार्ड सभकेँ बामा दिस घुमाउ",
    turnRight: "कार्ड सभकेँ दहिना दिस घुमाउ",
    noPicture: "एहि कार्डक लेल एखन धरि कोनो फोटो नहि चुनल गेल अछि।"
  },
  select: {
    options: "विकल्प",
    optionsNamed: "{label}: विकल्प",
    filter: "विकल्प छाँटू",
    filterNamed: "{label}: विकल्प छाँटू",
    filterPlaceholder: "छाँटबाक लेल लिखू",
    noMatches: "कोनो मेल नहि भेटल",
    count: "{count} विकल्प",
    matching: "{total}मेसँ {count} विकल्प “{query}”सँ मेल खाइत अछि",
    capped: "{total}मेसँ पहिल {shown} देखाओल जा रहल अछि। सूची छोट करबाक लेल लिखैत रहू।",
    clearSearch: "खोज साफ करू"
  },
  tagList: {
    more: "+{count} आओर"
  },
  listing: {
    pages: "पृष्ठ",
    previous: "पछिला",
    next: "अगिला",
    page: "पृष्ठ {page}"
  },
  share: {
    heading: "साझा करू",
    on: "{name} पर साझा करू (नव टैबमे खुजैत अछि)",
    email: "ईमेलसँ साझा करू",
    copy: "लिंक कॉपी करू",
    copied: "लिंक कॉपी भऽ गेल",
    copyFailed: "लिंक कॉपी नहि भऽ सकल",
    copyFailedText: "एकरा पता बारसँ कॉपी करू: {url}",
    native: "कोनो ऐपसँ साझा करू"
  },
  lightbox: {
    viewer: "पूरा स्क्रीन पर फोटो",
    viewerOf: "{label}: पूरा स्क्रीन पर फोटो",
    position: "{count}मेसँ {n}",
    announce: "{count}मेसँ फोटो {n}",
    close: "बन्न करू",
    previous: "पछिला फोटो",
    next: "अगिला फोटो"
  },
  retryAfter: {
    seconds: { one: "{count} सेकेंड", other: "{count} सेकेंड" },
    minutes: { one: "लगभग {count} मिनट", other: "लगभग {count} मिनट" },
    hours: { one: "लगभग {count} घंटा", other: "लगभग {count} घंटा" }
  }
};
