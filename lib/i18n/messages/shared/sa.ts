import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const sa: Translation<typeof en> = {
  pageHero: {
    coverAlt: "आवरणचित्रम्: {title}"
  },
  breadcrumbs: {
    label: "पृष्ठमार्गः"
  },
  toolbar: {
    time: "कालः",
    anyTime: "कोऽपि कालः",
    from: "कदा आरभ्य",
    to: "कदा पर्यन्तम्",
    apply: "प्रयुनक्तु",
    filters: "फिल्टराः"
  },
  resultSummary: {
    none: "{singular}: दर्शयितुं किमपि नास्ति",
    all: { one: "{noun} — दर्शित-सङ्ख्या: {total}", other: "{noun} — सर्वं दर्शितम् (सङ्ख्या: {total})" },
    range: "{noun} — आहत्य: {total}; दर्शिताः क्रमाङ्काः: {first}–{last}",
    atLeast: "न्यूनातिन्यूनं {count}",
    capOmitted: {
      one: "अस्याः सूच्याः सीमा — {plural}: {cap}। {left}: अन्यः अनुरूपः परिणामः अत्र न दर्शितः (सङ्ख्या: {omitted})।",
      other: "अस्याः सूच्याः सीमा — {plural}: {cap}। {left}: अन्ये अनुरूपाः परिणामाः अत्र न दर्शिताः (सङ्ख्या: {omitted})।"
    },
    omitted: {
      one: "{left}: अन्यः अनुरूपः परिणामः अत्र न दर्शितः (सङ्ख्या: {omitted})।",
      other: "{left}: अन्ये अनुरूपाः परिणामाः अत्र न दर्शिताः (सङ्ख्या: {omitted})।"
    },
    capOnly: "अस्याः सूच्याः सीमा — {plural}: {cap}। अन्ये अपि अनुरूपाः परिणामाः सन्ति, ये अत्र न दर्शिताः।",
    cut: "इयं सूची मध्ये एव समापिता। {plural}: वास्तविकी सङ्ख्या अत्र दर्शितायाः सङ्ख्यायाः अधिका।"
  },
  personCard: {
    since: "{from} तः",
    until: "{to} पर्यन्तम्",
    interests: "अनुसन्धान-रुचयः"
  },
  hero: {
    pictured: "चित्रे",
    plateAlt: "छायाचित्र-फलकम्: {title}"
  },
  sheets: {
    "Textile-based crafts": "वस्त्राधारिताः हस्तकलाः",
    "Metal crafts": "धातु-हस्तकलाः",
    "Stone crafts": "प्रस्तर-हस्तकलाः",
    "Wood crafts": "काष्ठ-हस्तकलाः",
    "Leather crafts": "चर्म-हस्तकलाः",
    "Natural fibre and grass crafts": "प्राकृतिक-तन्तु-तृण-हस्तकलाः",
    "Mud-based crafts": "मृत्तिकाधारिताः हस्तकलाः",
    "Paper crafts": "कर्गद-हस्तकलाः",
    "Miscellaneous crafts": "विविधाः हस्तकलाः",
    Embroidery: "सूचीकर्म",
    "Hand block printing": "काष्ठमुद्रया हस्तमुद्रणम्",
    "Carpets, rugs and durries": "आस्तरणानि, कुथाः, कार्पास-आस्तरणानि च",
    "Other textile-based crafts": "अन्याः वस्त्राधारिताः हस्तकलाः",
    Silver: "रजतम्",
    Gold: "सुवर्णम्",
    Bronze: "कांस्यम्",
    Brass: "पित्तलम्",
    Iron: "लोहम्",
    Copper: "ताम्रम्",
    "Other metal crafts": "अन्याः धातु-हस्तकलाः",
    "Stone carving": "प्रस्तर-तक्षणम्",
    "Stone inlay": "प्रस्तर-खचनम्",
    "Other stone crafts": "अन्याः प्रस्तर-हस्तकलाः",
    "Wooden artwares": "काष्ठ-कलावस्तूनि",
    "Wood carving": "काष्ठ-तक्षणम्",
    "Wood inlay and marquetry": "काष्ठ-खचनं काष्ठपत्र-खचनं च",
    "Wood turning and lacquer ware": "काष्ठ-भ्रमिकर्म लाक्षा-वस्तूनि च",
    "Wooden furniture": "काष्ठ-उपस्करः",
    "Leather footwear": "चर्म-पादुकाः",
    "Other leather articles": "अन्यानि चर्म-वस्तूनि",
    "Natural fibre": "प्राकृतिक-तन्तवः",
    "Cane and bamboo": "वेत्रं वंशः च",
    "Grass work": "तृण-कर्म",
    "Leaf, reed and rattan": "पत्राणि, नडाः, वेत्रलताः च",
    "Terracotta and pottery": "पक्वमृत्तिका मृद्भाण्डानि च",
    "Other mud-based crafts": "अन्याः मृत्तिकाधारिताः हस्तकलाः",
    "Folk painting": "लोकचित्रकला",
    Jewellery: "आभूषणानि",
    "Bone, horn and shell": "अस्थीनि, शृङ्गाणि, शुक्तयः च",
    "Lac and wax": "लाक्षा सिक्थकं च",
    "Figurines and toys": "प्रतिमाः क्रीडनकानि च",
    "Musical instruments": "वाद्ययन्त्राणि",
    "Glass and beads": "काचः मणयः च"
  },
  craftImages: {
    bandhani: {
      title: "बान्धनी-बन्धरञ्जनम्",
      region: "गुजरातराज्यं राजस्थानराज्यं च"
    },
    bidriware: {
      title: "बिदरी-खचनम्",
      region: "बीदरनगरम्, कर्णाटकराज्यम्"
    },
    "block-print": {
      title: "काष्ठमुद्रया हस्तमुद्रणम्",
      region: "बगरू साङ्गानेरः च, राजस्थानराज्यम्"
    },
    "blue-pottery": {
      title: "नील-मृद्भाण्डानि",
      region: "जयपुरम्, राजस्थानराज्यम्"
    },
    "brass-casting": {
      title: "पित्तल-कांस्य-कर्म",
      region: "मोरादाबाद्, उत्तरप्रदेशराज्यम्"
    },
    channapatna: {
      title: "चन्नपट्टण-लाक्षालिप्त-क्रीडनकानि",
      region: "चन्नपट्टणम्, कर्णाटकराज्यम्"
    },
    chikankari: {
      title: "चिकनकारी-सूचीकर्म",
      region: "लखनऊनगरम्, उत्तरप्रदेशराज्यम्"
    },
    dhokra: {
      title: "ढोकरा-मधूच्छिष्टक्रिया",
      region: "बस्तरमण्डलम्, छत्तीसगढ़ः"
    },
    handloom: {
      title: "हस्तवेम-वयनम्",
      region: "काञ्चिपुरम्, तमिलनाडुराज्यम्"
    },
    "harappan-carnelian": {
      title: "हरप्पासंस्कृतेः कार्नेलियन्-मणयः",
      region: "सिन्धुसंस्कृतेः शिल्पशालाभ्यः, उर्-नगरे प्राप्ताः"
    },
    jaali: {
      title: "प्रस्तर-जालकम्",
      region: "राजस्थानराज्यं गुजरातराज्यं च"
    },
    kalamkari: {
      title: "कलमकारी-हस्तचित्रणम्",
      region: "श्रीकालहस्ति, आन्ध्रप्रदेशराज्यम्"
    },
    kantha: {
      title: "कन्था-ऋजुसीवनम्",
      region: "वङ्गः"
    },
    "khurja-pottery": {
      title: "खुर्जा-काचलिप्त-मृद्भाण्डानि",
      region: "खुर्जा, उत्तरप्रदेशराज्यम्"
    },
    kolam: {
      title: "कोलम्-भूमिरेखाचित्रम्",
      region: "तमिलनाडुराज्यम्"
    },
    "krishnanagar-clay": {
      title: "कृष्णनगर-मृत्तिकाप्रतिकृतयः",
      region: "घूर्णि, कृष्णनगरम्, पश्चिमबङ्गालराज्यम्"
    },
    madhubani: {
      title: "मधुबनी-चित्रकला",
      region: "मिथिला, बिहारराज्यम्"
    },
    "mahabalipuram-sculpture": {
      title: "ग्रनैट्-मूर्ति-शिल्पशाला",
      region: "महाबलिपुरम्, तमिलनाडुराज्यम्"
    },
    "nartiang-monoliths": {
      title: "नर्तियाङ्ग-शिलास्तम्भाः",
      region: "पश्चिमजैनतियाहिल्स्-मण्डलम्, मेघालयराज्यम्"
    },
    "papier-mache": {
      title: "कर्गदपिष्ट-लेखनीपेटिका",
      region: "कश्मीरः"
    },
    pashmina: {
      title: "पश्मीना-हस्तवयनम्",
      region: "श्रीनगरम्, कश्मीरः"
    },
    patola: {
      title: "पटोला-द्विगुण-इकत्",
      region: "पाटण, गुजरातराज्यम्"
    },
    pattachitra: {
      title: "पट्टचित्र-पटचित्रकला",
      region: "रघुराजपुरम्, ओडिशाराज्यम्"
    },
    phulkari: {
      title: "फुलकारी-तुन्नसीवनम्",
      region: "पञ्जाबराज्यम्"
    },
    pichwai: {
      title: "पिछवाई-मन्दिरलम्बपटः",
      region: "नाथद्वारम्, राजस्थानराज्यम्"
    },
    terracotta: {
      title: "पक्वमृत्तिका-मन्दिरकर्म",
      region: "विष्णुपुरम्, पश्चिमबङ्गालराज्यम्"
    },
    thanjavur: {
      title: "तञ्जावूरु-सुवर्णमण्डित-चित्रकला",
      region: "तञ्जावूरु, तमिलनाडुराज्यम्"
    },
    warli: {
      title: "वारली-भित्तिचित्रकला",
      region: "पालघर, महाराष्ट्रराज्यम्"
    },
    "wood-carving": {
      title: "काष्ठ-तक्षणम्",
      region: "ओडिशाराज्यम्"
    },
    zardozi: {
      title: "जरदोजी-धातु-सूचीकर्म",
      region: "हैदराबादनगरम्, तेलंगाना"
    }
  },
  blocks: {
    researchHeading: "अनुसन्धानक्षेत्राणि",
    researchEmptyTitle: "अद्यापि दर्शयितुं किमपि अनुसन्धानक्षेत्रं नास्ति",
    researchEmptyText: "अधुना दर्शयितुं किमपि अनुसन्धानक्षेत्रं नास्ति।",
    exploreArea: "इदं क्षेत्रं पश्यतु",
    peopleEmptyTitle: "{plural}: अद्यापि दर्शयितुं कोऽपि नास्ति",
    peopleEmptyText: "अधुना दर्शयितुं कोऽपि नास्ति।",
    projectsEmptyStage: "अस्मिन् चरणे अद्यापि काऽपि परियोजना नास्ति",
    projectsEmpty: "अद्यापि दर्शयितुं काऽपि परियोजना नास्ति",
    projectsEmptyStageText: "अधुना अस्मिन् चरणे दर्शयितुं काऽपि परियोजना नास्ति।",
    projectsEmptyText: "अधुना दर्शयितुं काऽपि परियोजना नास्ति।",
    newsEmpty: "अद्यापि दर्शयितुं काऽपि वार्ता नास्ति",
    newsEmptyText: "अधुना दर्शयितुं काऽपि वार्ता नास्ति।",
    eventsEmptyPast: "अद्यापि दर्शयितुं कोऽपि अतीतः कार्यक्रमः नास्ति",
    eventsEmptyUpcoming: "अधुना कोऽपि आगामी कार्यक्रमः नास्ति",
    eventsEmptyPastText: "कार्यक्रमाः समाप्त्यनन्तरम् अत्र आगच्छन्ति।",
    eventsEmptyText: "अधुना दर्शयितुं कोऽपि कार्यक्रमः नास्ति।",
    partnersEmpty: "अद्यापि दर्शयितुं काऽपि सहयोगि-संस्था नास्ति",
    partnersEmptyText: "अधुना दर्शयितुं काऽपि सहयोगि-संस्था नास्ति।",
    readMore: "अधिकवाचनाय",
    statsSuspended: "एताः सङ्ख्याः अधुना न दर्श्यन्ते।",
    pictureMissing: "अस्य खण्डस्य कृते चितं चित्रम् इदानीं न उपलभ्यते।",
    chapterPictureMissing: "अस्य अध्यायस्य कृते अद्यापि किमपि छायाचित्रं न चितम्।",
    researchNote: "अनुसन्धानक्षेत्राणि — {matched} मध्ये दर्शित-सङ्ख्या: {shown}।",
    peopleNote: "{plural} — {matched} मध्ये दर्शित-सङ्ख्या: {shown}।",
    partnersNote: "सहयोगि-संस्थाः — {matched} मध्ये दर्शित-सङ्ख्या: {shown}।",
    projectsNote: "परियोजनाः — {matched} मध्ये दर्शित-सङ्ख्या: {shown}।",
    newsNote: "वार्ताः — {matched} मध्ये दर्शित-सङ्ख्या: {shown}।",
    eventsNote: "कार्यक्रमाः — {matched} मध्ये दर्शित-सङ्ख्या: {shown}।",
    eventsSplit: "{date} दिनाङ्के विभक्तम्: प्रथमम् आगामिनः कार्यक्रमाः, ततः सम्पन्नाः कार्यक्रमाः।",
    eventsBefore: "{date} दिनाङ्कात् पूर्वं सम्पन्नाः कार्यक्रमाः, नवीनतमाः प्रथमम्।",
    eventsFrom: "{date} दिनाङ्के तदनन्तरं वा आगामिनः कार्यक्रमाः, आसन्नतमाः प्रथमम्।",
    register: "पञ्जीकरणं करोतु",
    registerFor: "पञ्जीकरणं करोतु: {title}",
    albumsNote: "चित्रसञ्चयाः — {matched} मध्ये दर्शित-सङ्ख्या: {shown}।",
    picturesNote: "चित्राणि — {matched} मध्ये दर्शित-सङ्ख्या: {shown}।",
    picturesRail: "{name} — स्क्रोल्-योग्यानि चित्राणि",
    pictureCount: { one: "चित्र-सङ्ख्या: {count}", other: "चित्र-सङ्ख्या: {count}" },
    opensInNewTab: " (नूतने पटले उद्घाट्यते)",
    linkUnavailable: "इदं लिङ्कम् अधुना न उपलभ्यते।",
    peopleKinds: {
      all: "जनाः",
      FACULTY: "अध्यापकाः",
      SCIENTIST: "वैज्ञानिकाः",
      RESEARCHER: "अनुसन्धातारः",
      STUDENT: "छात्राः",
      STAFF: "कर्मचारिणः",
      VISITOR: "अतिथयः",
      ALUMNUS: "पूर्वसदस्याः",
      DC_HANDICRAFTS: "विकास-आयुक्त (हस्तशिल्प) परिचयाः"
    },
    bannerPictureMissing: "अस्य पताकाफलकस्य कृते अद्यापि किमपि छायाचित्रं न चितम्।",
    stagePictureMissing: "अस्य चरणस्य कृते अद्यापि किमपि छायाचित्रं न चितम्।",
    cardPictureMissing: "अस्य पत्रकस्य कृते चितं छायाचित्रम् इदानीं न उपलभ्यते।",
    railEmpty: "अस्यां पङ्क्तौ अद्यापि किमपि पत्रकं न योजितम्।",
    railLabel: "{name} — स्क्रोल्-योग्या पङ्क्तिः",
    railCardNoTitle: "अस्मिन् पत्रके लिङ्कम् अस्ति, किन्तु शीर्षकं नास्ति, अतः इदं लिङ्करूपेण न दर्शितम्।",
    mapUnplaced: {
      one: "हस्तकला-सङ्ख्या: {count} — एषा यस्मात् स्थानात् आगता, तत् मानचित्रे न दर्शितम्।",
      other: "हस्तकला-सङ्ख्या: {count} — एताः येभ्यः स्थानेभ्यः आगताः, तानि मानचित्रे न दर्शितानि।"
    },
    galleryEmptyAlbums: "अद्यापि दर्शयितुं कोऽपि चित्रसञ्चयः नास्ति",
    galleryEmptyPictures: "अद्यापि दर्शयितुं किमपि चित्रं नास्ति",
    galleryEmptyAlbumsText: "अधुना दर्शयितुं कोऽपि चित्रसञ्चयः नास्ति।",
    galleryEmptyPicturesText: "अधुना दर्शयितुं किमपि चित्रं नास्ति।",
    downloadsEmptyCategory: "{category}: अद्यापि काऽपि सञ्चिका नास्ति",
    downloadsEmpty: "अद्यापि अवतारयितुं काऽपि सञ्चिका नास्ति",
    downloadsEmptyText: "अधुना दर्शयितुं काऽपि सञ्चिका नास्ति।",
    publicationsEmptyKind: "{kind}: अद्यापि दर्शयितुं किमपि नास्ति",
    publicationsEmpty: "अद्यापि दर्शयितुं किमपि प्रकाशनं नास्ति",
    publicationsEmptyText: "अधुना दर्शयितुं किमपि प्रकाशनं नास्ति।",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "शोधपत्रिका-लेखाः",
      CONFERENCE_PAPER: "सम्मेलन-शोधपत्राणि",
      BOOK: "पुस्तकानि",
      BOOK_CHAPTER: "पुस्तक-अध्यायाः",
      PATENT: "एकस्वाधिकाराः",
      DATASET: "दत्तांश-सङ्ग्रहाः",
      SOFTWARE: "तन्त्रांशाः",
      PREPRINT: "पूर्वमुद्रणानि",
      THESIS: "शोधप्रबन्धाः",
      REPORT: "प्रतिवेदनानि",
      FLYER: "प्रचारपत्राणि",
      BOOKLET: "पुस्तिकाः"
    },
    videoMissing: "इदं चलच्चित्रम् अधुना न उपलभ्यते।",
    steps: {
      open: "अधुना उद्घाटितम्",
      closed: "पिहितम्",
      coming: "अद्यापि न उद्घाटितम्",
      closingDate: "अन्तिमतिथिः:",
      closesIn: "समाप्तये अवशिष्ट-दिवसाः: {count}",
      closesTomorrow: "श्वः अन्तिमदिनम्",
      closesToday: "अद्य अन्तिमदिनम्",
      passedYesterday: "इयम् अन्तिमतिथिः ह्यः व्यतीता",
      passedAgo: "अन्तिमतिथेः अनन्तरं व्यतीत-दिवसाः: {count}",
      openStep: "इदं चरणम् उद्घाटयतु"
    },
    pillars: {
      bases: "जीवन्तः संग्रहः",
      field: "क्षेत्राभिलेखः",
      systems: "बुद्धि-स्तरः"
    },
    pillarLines: {
      bases: "केन्द्रे विद्यमानाः सर्वाः सामग्र्यः, सर्वे प्रविधयः, सर्वाणि अलङ्करणानि च — संरचितरूपेण रक्षितानि, अन्वेषणयोग्यानि च।",
      field: "क्षेत्रकार्यं यत् आनयति — तत् यस्मात् स्थानात्, येभ्यः हस्तेभ्यः, यस्मात् सन्दर्भात् च आगतं, तेन सह सूचीकृतम्।",
      systems: "अयं स्तरः एतेषु सर्वेषु तर्कं करोति, अभिलेखान् संयोज्य नूतनानां प्रश्नानाम् उत्तराणि ददाति।"
    },
    fallbackHeadings: {
      DOWNLOADS: "अवतारणानि",
      EVENT_SHOWCASE: "कार्यक्रमाः",
      GALLERY: "चित्रवीथिका",
      NEWS_SHOWCASE: "वार्ताः",
      PARTNER_LOGOS: "सहयोगि-संस्थाः",
      PEOPLE_SHOWCASE: "जनाः",
      PROJECT_SHOWCASE: "परियोजनाः",
      PUBLICATION_LIST: "प्रकाशनानि",
      FAQ: "प्रश्नाः उत्तराणि च",
      LINK_GRID: "लिङ्क-जालिका",
      PLATFORM_PILLARS: "मञ्चस्य आधारस्तम्भाः",
      PROCESS_STEPS: "इदं कथं निर्मीयते",
      STATS: "मुख्यसङ्ख्याः",
      TIMELINE: "कालरेखा",
      HORIZONTAL_RAIL: "तिर्यक्-पङ्क्तिः",
      ACTION_STEPS: "अनुसरणीयानि सोपानानि",
      FEATURE_GRID: "विशेषता-जालिका"
    },
    timelineLabel: "{heading} — कालरेखा",
    chapterOf: "अध्यायः {index} (आहत्य: {total})"
  },
  indiaMap: {
    crafts: { one: "हस्तकला-सङ्ख्या: {count}", other: "हस्तकला-सङ्ख्या: {count}" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", यासु {name} अपि अन्तर्भवति",
    contactSheet: "लघुचित्र-फलकम्: {title}"
  },
  video: {
    untitled: "चलच्चित्रम्",
    frameUntitled: "अन्तःस्थापितं माध्यमम्",
    play: "चालयतु: ",
    watch: "इदं चलच्चित्रं पश्यतु",
    loadsFrom: "अस्य चालनेन चलच्चित्र-चालकः अस्मात् स्रोतसः आनीयते: {host}।",
    unavailable: "इदं चलच्चित्रम् अधुना न उपलभ्यते।",
    stopDocked: "स्थगयतु: {title}, कोणस्थं चालकं च पिदधातु",
    captions: "उपशीर्षकाणि",
    cannotPlay: "इदं चलच्चित्रम् अस्मिन् ब्राउजरे चालयितुं न शक्यते।",
    downloadInstead: "तस्य स्थाने सञ्चिकाम् अवतारयतु",
    speed: "वेगः",
    rate: "{rate}×",
    openFile: "चलच्चित्र-सञ्चिकाम् उद्घाटयतु",
    docked: "इदं चलच्चित्रं दर्शनपटलस्य कोणे चलति। पुनः अत्र आनेतुं स्क्रोल् कृत्वा अस्मिन् स्थाने प्रत्यागच्छतु।"
  },
  richText: {
    callouts: { note: "टिप्पणी", tip: "परामर्शः", warning: "सावधानता", danger: "महत्त्वपूर्णम्" },
    linkToSection: "अस्य खण्डस्य लिङ्कम्",
    imageMissing: "इदं चित्रं न उपलभ्यते। तस्य सञ्चिका स्थानान्तरिता अपाकृता वा स्यात्।",
    table: "सारणी",
    seeFootnote: " — पादटिप्पणी {index} पश्यतु",
    footnotes: "पादटिप्पण्यः",
    backToFootnote: "पाठे स्थितां पादटिप्पणीं {index} प्रति प्रत्यागच्छतु"
  },
  carousel: {
    turnLeft: "पत्रकाणि वामतः भ्रामयतु",
    turnRight: "पत्रकाणि दक्षिणतः भ्रामयतु",
    noPicture: "अस्य पत्रकस्य कृते किमपि छायाचित्रं न चितम्।"
  },
  select: {
    options: "विकल्पाः",
    optionsNamed: "{label}: विकल्पाः",
    filter: "विकल्पेषु फिल्टरस्य प्रयोगं करोतु",
    filterNamed: "{label}: फिल्टरस्य प्रयोगं करोतु",
    filterPlaceholder: "फिल्टरार्थं टङ्कयतु",
    noMatches: "किमपि अनुरूपं नास्ति",
    count: "विकल्प-सङ्ख्या: {count}",
    matching: "अनुरूपाः विकल्पाः: {total} मध्ये {count} (“{query}”)",
    capped: "{total} मध्ये प्रथमाः {shown} दर्शिताः। सूचीं सीमितां कर्तुं टङ्कनं चालयतु।",
    clearSearch: "अन्वेषणम् अपाकरोतु"
  },
  tagList: {
    more: "+{count} अधिकम्"
  },
  listing: {
    pages: "पृष्ठानि",
    previous: "पूर्वतनम्",
    next: "अग्रिमम्",
    page: "पृष्ठम् {page}"
  },
  share: {
    heading: "प्रसारयतु",
    on: "{name} इत्यत्र प्रसारयतु (नूतने पटले उद्घाट्यते)",
    email: "ई-पत्रेण प्रसारयतु",
    copy: "लिङ्कं प्रतिलिखतु",
    copied: "लिङ्कं प्रतिलिखितम्",
    copyFailed: "लिङ्कस्य प्रतिलेखनं न सिद्धम्",
    copyFailedText: "सङ्केतपट्टिकातः तत् प्रतिलिखतु: {url}",
    native: "अनुप्रयोगेण प्रसारयतु"
  },
  lightbox: {
    viewer: "छायाचित्र-दर्शकः",
    viewerOf: "{label}: छायाचित्र-दर्शकः",
    position: "{n} (आहत्य: {count})",
    announce: "छायाचित्रम् {n} (आहत्य: {count})",
    close: "पिदधातु",
    previous: "पूर्वतनं छायाचित्रम्",
    next: "अग्रिमं छायाचित्रम्"
  },
  retryAfter: {
    seconds: { one: "क्षण-सङ्ख्या: {count}", other: "क्षण-सङ्ख्या: {count}" },
    minutes: { one: "निमेष-सङ्ख्या: प्रायः {count}", other: "निमेष-सङ्ख्या: प्रायः {count}" },
    hours: { one: "होरा-सङ्ख्या: प्रायः {count}", other: "होरा-सङ्ख्या: प्रायः {count}" }
  }
};
