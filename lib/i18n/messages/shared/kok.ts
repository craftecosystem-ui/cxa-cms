import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const kok: Translation<typeof en> = {
  pageHero: {
    coverAlt: "आवरण चित्र: {title}"
  },
  breadcrumbs: {
    label: "पथदर्शक"
  },
  toolbar: {
    time: "काळ",
    anyTime: "खंयचोय काळ",
    from: "केन्नाथावन",
    to: "केन्नामेरेन",
    apply: "लागू करात",
    filters: "फिल्टर"
  },
  resultSummary: {
    none: "दाखोवपाक एकूय {singular} ना",
    all: { one: "दाखयतात: {total} {noun}", other: "दाखयतात: {total} {noun} (पुराय वळेरी)" },
    range: "{noun}: एकूण {total} पैकीं {first}–{last} दाखयतात",
    atLeast: "उण्यांत उणें {count}",
    capOmitted: {
      one: "ह्या वळेरेची मर्यादा: {cap} {plural}. {left}: आनीक {omitted} जुळपी निकाल हांगा दाखयल्लो ना.",
      other: "ह्या वळेरेची मर्यादा: {cap} {plural}. {left}: आनीक {omitted} जुळपी निकाल हांगा दाखयल्ले नात."
    },
    omitted: {
      one: "{left}: आनीक {omitted} जुळपी निकाल हांगा दाखयल्लो ना.",
      other: "{left}: आनीक {omitted} जुळपी निकाल हांगा दाखयल्ले नात."
    },
    capOnly: "ह्या वळेरेची मर्यादा: {cap} {plural}. आनीक जुळपी निकाल आसात, जे हांगा दाखयल्ले नात.",
    cut: "ही वळेरी मदींच थांबयल्या. हांगा दाखयल्या परस चड {plural} आसात."
  },
  personCard: {
    since: "{from} सावन",
    until: "{to} मेरेन",
    interests: "संशोधनाच्यो आवडी"
  },
  hero: {
    pictured: "छायाचित्रांत",
    plateAlt: "छायाचित्रांचो संच: {title}"
  },
  sheets: {
    "Textile-based crafts": "वस्त्राचेर आदारीत हस्तकला",
    "Metal crafts": "धातूच्यो हस्तकला",
    "Stone crafts": "फातराच्यो हस्तकला",
    "Wood crafts": "लांकडाच्यो हस्तकला",
    "Leather crafts": "चामड्याच्यो हस्तकला",
    "Natural fibre and grass crafts": "नैसर्गीक तंतू आनी तणाच्यो हस्तकला",
    "Mud-based crafts": "मातयेचेर आदारीत हस्तकला",
    "Paper crafts": "कागदाच्यो हस्तकला",
    "Miscellaneous crafts": "विविध हस्तकला",
    Embroidery: "भरतकाम",
    "Hand block printing": "हातान ठशांची छपाय",
    "Carpets, rugs and durries": "गालिचे, जाजमां आनी सतरंज्यो",
    "Other textile-based crafts": "वस्त्राचेर आदारीत हेर हस्तकला",
    Silver: "रुपें",
    Gold: "भांगर",
    Bronze: "कांसें",
    Brass: "पितूळ",
    Iron: "लोखण",
    Copper: "तांबें",
    "Other metal crafts": "धातूच्यो हेर हस्तकला",
    "Stone carving": "फातराचें कोरीवकाम",
    "Stone inlay": "फातराचें जडावकाम",
    "Other stone crafts": "फातराच्यो हेर हस्तकला",
    "Wooden artwares": "लांकडाच्यो कलावस्तू",
    "Wood carving": "लांकडाचें कोरीवकाम",
    "Wood inlay and marquetry": "लांकडाचें जडावकाम आनी मार्केट्री",
    "Wood turning and lacquer ware": "लांकडाचें खरादकाम आनी लाखेच्यो वस्तू",
    "Wooden furniture": "लांकडी फर्निचर",
    "Leather footwear": "चामड्याचीं पादत्राणां",
    "Other leather articles": "चामड्याच्यो हेर वस्तू",
    "Natural fibre": "नैसर्गीक तंतू",
    "Cane and bamboo": "वेत आनी बांबू",
    "Grass work": "तणाचें काम",
    "Leaf, reed and rattan": "पानां, लव्हाळो आनी वेत",
    "Terracotta and pottery": "टेराकोटा आनी मातयेचीं आयदनां",
    "Other mud-based crafts": "मातयेचेर आदारीत हेर हस्तकला",
    "Folk painting": "लोकचित्रकला",
    Jewellery: "दागिने",
    "Bone, horn and shell": "हाड, शिंग आनी शिंपले",
    "Lac and wax": "लाख आनी मेण",
    "Figurines and toys": "मूर्ती आनी खेळणीं",
    "Musical instruments": "वाद्यां",
    "Glass and beads": "कांच आनी मणी"
  },
  craftImages: {
    bandhani: {
      title: "बांदणी: बांदून रंगोवपाचें काम",
      region: "गुजरात आनी राजस्थान"
    },
    bidriware: {
      title: "बिदरी जडावकाम",
      region: "बीदर, कर्नाटक"
    },
    "block-print": {
      title: "हातान ठशांची छपाय",
      region: "बगरू आनी सांगानेर, राजस्थान"
    },
    "blue-pottery": {
      title: "निळीं मातयेचीं आयदनां",
      region: "जयपूर, राजस्थान"
    },
    "brass-casting": {
      title: "पितूळ आनी कांसें हांचें काम",
      region: "मुरादाबाद, उत्तर प्रदेश"
    },
    channapatna: {
      title: "चन्नपट्टणाचीं लाखेचीं खेळणीं",
      region: "चन्नपट्टण, कर्नाटक"
    },
    chikankari: {
      title: "चिकनकारी भरतकाम",
      region: "लखनौ, उत्तर प्रदेश"
    },
    dhokra: {
      title: "ढोकरा: मेण वितळून केल्लें ओतीव धातूकाम",
      region: "बस्तर, छत्तीसगढ"
    },
    handloom: {
      title: "हातमागाचें विणकाम",
      region: "कांचीपुरम, तामिळनाडू"
    },
    "harappan-carnelian": {
      title: "हडप्पा काळांतले कार्नेलियन मणी",
      region: "सिंधू संस्कृतायेच्या कारखान्यांतले, उर हांगा मेळिल्ले"
    },
    jaali: {
      title: "फातराचो जाळयेचो पडदो",
      region: "राजस्थान आनी गुजरात"
    },
    kalamkari: {
      title: "कलमकारी: हातान केल्लें चित्रकाम",
      region: "श्रीकालहस्ती, आंध्र प्रदेश"
    },
    kantha: {
      title: "कांथा: धांवतो टांको",
      region: "बंगाल"
    },
    "khurja-pottery": {
      title: "खुर्जाचीं ग्लेज दिल्लीं मातयेचीं आयदनां",
      region: "खुर्जा, उत्तर प्रदेश"
    },
    kolam: {
      title: "कोलम रांगोळी",
      region: "तामिळनाडू"
    },
    "krishnanagar-clay": {
      title: "कृष्णनगराच्यो मातयेच्यो मूर्ती",
      region: "घूर्णी, कृष्णनगर, अस्तंत बंगाल"
    },
    madhubani: {
      title: "मधुबनी चित्रकला",
      region: "मिथिला, बिहार"
    },
    "mahabalipuram-sculpture": {
      title: "ग्रॅनायटाच्या शिल्पांचो कारखानो",
      region: "महाबलीपुर, तामिळनाडू"
    },
    "nartiang-monoliths": {
      title: "नार्तियांगाचे उबे फातर",
      region: "अस्तंत जैंतिया हिल्स, मेघालय"
    },
    "papier-mache": {
      title: "पेपर-मॅशेचें कलमदान",
      region: "काश्मीर"
    },
    pashmina: {
      title: "पश्मीनाचें हातान विणकाम",
      region: "श्रीनगर, काश्मीर"
    },
    patola: {
      title: "पटोला दुहेरी इकत",
      region: "पाटण, गुजरात"
    },
    pattachitra: {
      title: "पट्टचित्र: पटाचेर केल्ली चित्रकला",
      region: "रघुराजपूर, ओडिशा"
    },
    phulkari: {
      title: "फुलकारी: रफू टांको",
      region: "पंजाब"
    },
    pichwai: {
      title: "पिछवाई: देवळांतलो रंगयिल्लो पडदो",
      region: "नाथद्वारा, राजस्थान"
    },
    terracotta: {
      title: "देवळांवयलें टेराकोटाचें काम",
      region: "विष्णुपूर, अस्तंत बंगाल"
    },
    thanjavur: {
      title: "तंजावरची भांगराचो वर्ख दिल्ली चित्रकला",
      region: "तंजावर, तामिळनाडू"
    },
    warli: {
      title: "वारली: वण्टीवयली चित्रकला",
      region: "पालघर, महाराष्ट्र"
    },
    "wood-carving": {
      title: "लांकडाचें कोरीवकाम",
      region: "ओडिशा"
    },
    zardozi: {
      title: "जरदोजी: धातूच्या दोऱ्यांचें भरतकाम",
      region: "हैदराबाद, तेलंगणा"
    }
  },
  blocks: {
    researchHeading: "संशोधन क्षेत्रां",
    researchEmptyTitle: "अजून दाखोवपाक खंयचेंच संशोधन क्षेत्र ना",
    researchEmptyText: "सद्या दाखोवपाक खंयचेंच संशोधन क्षेत्र ना.",
    exploreArea: "हें क्षेत्र पळयात",
    peopleEmptyTitle: "अजून दाखोवपाक {plural} नात",
    peopleEmptyText: "सद्या दाखोवपाक कोणूच ना.",
    projectsEmptyStage: "ह्या टप्प्यार अजून खंयचोच प्रकल्प ना",
    projectsEmpty: "अजून दाखोवपाक खंयचोच प्रकल्प ना",
    projectsEmptyStageText: "सद्या ह्या टप्प्यार दाखोवपासारको खंयचोच प्रकल्प ना.",
    projectsEmptyText: "सद्या दाखोवपाक खंयचोच प्रकल्प ना.",
    newsEmpty: "अजून दाखोवपाक खंयचीच खबर ना",
    newsEmptyText: "सद्या दाखोवपाक खंयचीच खबर ना.",
    eventsEmptyPast: "अजून दाखोवपाक खंयचोच आदलो कार्यक्रम ना",
    eventsEmptyUpcoming: "सद्या खंयचोच फुडलो कार्यक्रम ना",
    eventsEmptyPastText: "कार्यक्रम सोंपल्या उपरांत ते हांगा येतात.",
    eventsEmptyText: "सद्या दाखोवपाक खंयचोच कार्यक्रम ना.",
    partnersEmpty: "अजून दाखोवपाक खंयचीच भागीदार संस्था ना",
    partnersEmptyText: "सद्या दाखोवपाक खंयचीच भागीदार संस्था ना.",
    readMore: "आनीक वाचात",
    statsSuspended: "हे आंकडे सद्या दाखयनात.",
    pictureMissing: "ह्या उताऱ्या खातीर निवडिल्लें चित्र आतां उपलब्ध ना.",
    chapterPictureMissing: "ह्या प्रकरणा खातीर अजून खंयचेंच छायाचित्र निवडूंक ना.",
    researchNote: "{matched} संशोधन क्षेत्रां पैकीं {shown} दाखयतात.",
    peopleNote: "{plural}: एकूण {matched} पैकीं {shown} दाखयतात.",
    partnersNote: "{matched} भागीदार संस्थां पैकीं {shown} दाखयतात.",
    projectsNote: "{matched} प्रकल्पां पैकीं {shown} दाखयतात.",
    newsNote: "{matched} खबरां पैकीं {shown} दाखयतात.",
    eventsNote: "{matched} कार्यक्रमां पैकीं {shown} दाखयतात.",
    eventsSplit: "{date} ह्या दिसा प्रमाण दोन गट: पयलीं फुडले कार्यक्रम, मागीर आदले कार्यक्रम.",
    eventsBefore: "{date} ह्या दिसा आदीं सोंपिल्ले कार्यक्रम, सगळ्यांत हालींचे पयलीं.",
    eventsFrom: "{date} ह्या दिसा वा त्या उपरांत अजून जावपाचे कार्यक्रम, सगळ्यांत लागींच्या तारखेचे पयलीं.",
    register: "नोंदणी करात",
    registerFor: "नोंदणी करात: {title}",
    albumsNote: "{matched} अल्बमां पैकीं {shown} दाखयतात.",
    picturesNote: "{matched} छायाचित्रां पैकीं {shown} दाखयतात.",
    picturesRail: "{name} — स्क्रोल करूं येता अशीं छायाचित्रां",
    pictureCount: { one: "{count} छायाचित्र", other: "{count} छायाचित्रां" },
    opensInNewTab: " (नव्या टॅबांत उगडटा)",
    linkUnavailable: "ही लिंक सद्या उपलब्ध ना.",
    peopleKinds: {
      all: "मनशां",
      FACULTY: "शिक्षक",
      SCIENTIST: "शास्त्रज्ञ",
      RESEARCHER: "संशोधक",
      STUDENT: "विद्यार्थी",
      STAFF: "कर्मचारी",
      VISITOR: "अतिथी",
      ALUMNUS: "आदले सदस्य",
      DC_HANDICRAFTS: "विकास आयुक्त (हस्तकला) प्रोफायलां"
    },
    bannerPictureMissing: "ह्या पट्टे खातीर अजून खंयचेंच छायाचित्र निवडूंक ना.",
    stagePictureMissing: "ह्या टप्प्या खातीर अजून खंयचेंच छायाचित्र निवडूंक ना.",
    cardPictureMissing: "ह्या कार्डा खातीर निवडिल्लें छायाचित्र आतां उपलब्ध ना.",
    railEmpty: "ह्या ओळींत अजून खंयचेंच कार्ड जोडूंक ना.",
    railLabel: "{name} — स्क्रोल करूं येता अशी ओळ",
    railCardNoTitle: "ह्या कार्डाक लिंक आसा पूण माथाळें ना, देखून तें लिंक म्हूण दाखयनात.",
    mapUnplaced: {
      one: "{count} हस्तकला अशा सुवातेवयल्यान आसा, जी नकाशार दाखयल्ली ना.",
      other: "{count} हस्तकला अशा सुवातींवयल्यान आसात, ज्यो नकाशार दाखयल्ल्यो नात."
    },
    galleryEmptyAlbums: "अजून दाखोवपाक खंयचोच अल्बम ना",
    galleryEmptyPictures: "अजून दाखोवपाक खंयचेंच छायाचित्र ना",
    galleryEmptyAlbumsText: "सद्या दाखोवपाक खंयचोच अल्बम ना.",
    galleryEmptyPicturesText: "सद्या दाखोवपाक खंयचेंच छायाचित्र ना.",
    downloadsEmptyCategory: "{category}: अजून खंयचीच फायल ना",
    downloadsEmpty: "अजून डाउनलोड करपाक खंयचीच फायल ना",
    downloadsEmptyText: "सद्या दाखोवपाक खंयचीच फायल ना.",
    publicationsEmptyKind: "{kind}: अजून दाखोवपाक कांयच ना",
    publicationsEmpty: "अजून दाखोवपाक खंयचेंच प्रकाशन ना",
    publicationsEmptyText: "सद्या दाखोवपाक खंयचेंच प्रकाशन ना.",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "नेमाळ्यांतले लेख",
      CONFERENCE_PAPER: "परिशदेंतले शोधनिबंध",
      BOOK: "पुस्तकां",
      BOOK_CHAPTER: "पुस्तकांतलीं प्रकरणां",
      PATENT: "पेटंट",
      DATASET: "डेटासेट",
      SOFTWARE: "सॉफ्टवेअर",
      PREPRINT: "प्रीप्रिंट",
      THESIS: "प्रबंध",
      REPORT: "अहवाल",
      FLYER: "पत्रकां",
      BOOKLET: "पुस्तिका"
    },
    videoMissing: "हो व्हिडिओ सद्या उपलब्ध ना.",
    steps: {
      open: "आतां उगडें",
      closed: "बंद",
      coming: "अजून उगडूंक ना",
      closingDate: "निमाणी तारीख:",
      closesIn: "बंद जावपाक उरिल्ले दीस: {count}",
      closesTomorrow: "फाल्यां निमाणो दीस",
      closesToday: "आयज निमाणो दीस",
      passedYesterday: "ही मुदत काल सोंपली",
      passedAgo: "ही मुदत {count} दीस आदीं सोंपली",
      openStep: "हो टप्पो उगडात"
    },
    pillars: {
      bases: "जिवो संग्रह",
      field: "क्षेत्रीय अभिलेख",
      systems: "बुद्धिमत्तेचो थर"
    },
    pillarLines: {
      bases: "केंद्रा कडलें दरेक साहित्य, तंत्र आनी नक्शी — रचणुकेंत दवरिल्लें आनी सोदूं येता अशें.",
      field: "क्षेत्रकाम जें कितें घरा हाडटा — तें खंयच्या सुवातेवयल्यान, खंयच्या हातांतल्यान आनी खंयच्या संदर्भांतल्यान आयलें ताचे सयत सुचीबद्ध केल्लें.",
      systems: "हो थर ह्या सगळ्याचेर विचार करता आनी नोंदी जोडून नव्या प्रस्नांक जाप दिता."
    },
    fallbackHeadings: {
      DOWNLOADS: "डाउनलोड",
      EVENT_SHOWCASE: "कार्यक्रम",
      GALLERY: "गॅलरी",
      NEWS_SHOWCASE: "खबरो",
      PARTNER_LOGOS: "भागीदार संस्था",
      PEOPLE_SHOWCASE: "मनशां",
      PROJECT_SHOWCASE: "प्रकल्प",
      PUBLICATION_LIST: "प्रकाशनां",
      FAQ: "प्रस्न आनी जापो",
      LINK_GRID: "लिंकांचो संच",
      PLATFORM_PILLARS: "व्यासपीठाचे खांबे",
      PROCESS_STEPS: "हें कशें घडयतात",
      STATS: "मुखेल आंकडे",
      TIMELINE: "काळरेशा",
      HORIZONTAL_RAIL: "आडवी ओळ",
      ACTION_STEPS: "पाळपाचीं पावलां",
      FEATURE_GRID: "वैशिश्ट्यांचो संच"
    },
    timelineLabel: "{heading} — काळरेशा",
    chapterOf: "{total} पैकीं प्रकरण {index}"
  },
  indiaMap: {
    crafts: { one: "{count} हस्तकला", other: "{count} हस्तकला" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", जातूंत {name} आसा",
    contactSheet: "कॉन्टॅक्ट शीट: {title}"
  },
  video: {
    untitled: "व्हिडिओ",
    frameUntitled: "भितर घाल्लें माध्यम",
    play: "चालू करात: ",
    watch: "हो व्हिडिओ पळयात",
    loadsFrom: "हो व्हिडिओ चालू केल्यार प्लेयर ह्या थळावयल्यान लोड जाता: {host}.",
    unavailable: "हो व्हिडिओ सद्या उपलब्ध ना.",
    stopDocked: "{title} थांबयात आनी कोनशांतलो प्लेयर बंद करात",
    captions: "उपशीर्शकां",
    cannotPlay: "हो व्हिडिओ ह्या ब्राउझरांत चलूंक शकना.",
    downloadInstead: "ताचे बदला फायल डाउनलोड करात",
    speed: "वेग",
    rate: "{rate}×",
    openFile: "व्हिडिओ फायल उगडात",
    docked: "हो व्हिडिओ स्क्रीनाच्या कोनशांत चालू आसा. तो परत हांगा हाडपाक फाटीं स्क्रोल करून ह्या सुवातेर येयात."
  },
  richText: {
    callouts: { note: "टीप", tip: "सल्लो", warning: "शिटकावणी", danger: "म्हत्वाचें" },
    linkToSection: "ह्या विभागाची लिंक",
    imageMissing: "हें चित्र उपलब्ध ना. ताची फायल हालयल्या वा काडून उडयल्या आसूं येता.",
    table: "तक्तो",
    seeFootnote: " — तळटीप {index} पळयात",
    footnotes: "तळटिपो",
    backToFootnote: "मजकुरांतल्या तळटीप {index} कडेन परत वचात"
  },
  carousel: {
    turnLeft: "कार्डां दाव्यान भोंवडायात",
    turnRight: "कार्डां उजव्यान भोंवडायात",
    noPicture: "ह्या कार्डा खातीर खंयचेंच छायाचित्र निवडूंक ना."
  },
  select: {
    options: "पर्याय",
    optionsNamed: "{label}: पर्याय",
    filter: "पर्याय फिल्टर करात",
    filterNamed: "{label}: फिल्टर करात",
    filterPlaceholder: "फिल्टर करपाक टायप करात",
    noMatches: "कांयच जुळना",
    count: "{count} पर्याय",
    matching: "जुळपी पर्याय: {total} पैकीं {count} (“{query}”)",
    capped: "{total} पैकीं पयले {shown} दाखयतात. वळेरी ल्हान करपाक टायप करीत रावात.",
    clearSearch: "सोद पुसून उडयात"
  },
  tagList: {
    more: "+{count} आनीक"
  },
  listing: {
    pages: "पानां",
    previous: "फाटलें",
    next: "फुडलें",
    page: "पान {page}"
  },
  share: {
    heading: "वांटून घेयात",
    on: "{name} चेर वांटून घेयात (नव्या टॅबांत उगडटा)",
    email: "ईमेलान वांटून घेयात",
    copy: "लिंक कॉपी करात",
    copied: "लिंक कॉपी केली",
    copyFailed: "लिंक कॉपी जावंक ना",
    copyFailedText: "ती ब्राउझराच्या पत्त्याच्या पट्टेंतल्यान कॉपी करात: {url}",
    native: "एखाद्या अॅपान वांटून घेयात"
  },
  lightbox: {
    viewer: "पुराय स्क्रीनार छायाचित्रां",
    viewerOf: "{label}: पुराय स्क्रीनार छायाचित्रां",
    position: "{count} पैकीं {n}",
    announce: "{count} पैकीं छायाचित्र {n}",
    close: "बंद करात",
    previous: "फाटलें छायाचित्र",
    next: "फुडलें छायाचित्र"
  },
  retryAfter: {
    seconds: { one: "{count} सेकंदा", other: "{count} सेकंदां" },
    minutes: { one: "सुमार {count} मिनटा", other: "सुमार {count} मिनटां" },
    hours: { one: "सुमार {count} वरा", other: "सुमार {count} वरां" }
  }
};
