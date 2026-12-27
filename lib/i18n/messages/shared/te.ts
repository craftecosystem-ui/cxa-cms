import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const te: Translation<typeof en> = {
  pageHero: {
    coverAlt: "ముఖచిత్రం: {title}"
  },
  breadcrumbs: {
    label: "పేజీ మార్గం"
  },
  toolbar: {
    time: "కాలం",
    anyTime: "ఏ కాలమైనా",
    from: "ఎప్పటి నుండి",
    to: "ఎప్పటి వరకు",
    apply: "వర్తింపజేయండి",
    filters: "ఫిల్టర్లు"
  },
  resultSummary: {
    none: "చూపించడానికి {plural} లేవు",
    all: { one: "{total} {noun} చూపబడుతోంది", other: "మొత్తం {total} {noun} చూపబడుతున్నాయి" },
    range: "మొత్తం {total} {noun} — వాటిలో {first}–{last} చూపబడుతున్నాయి",
    atLeast: "కనీసం {count}",
    capOmitted: {
      one: "ఈ జాబితా పరిమితి: {cap} {plural}. {left}: సరిపోలే మరో {omitted} ఫలితం ఇక్కడ చూపబడలేదు.",
      other: "ఈ జాబితా పరిమితి: {cap} {plural}. {left}: సరిపోలే మరో {omitted} ఫలితాలు ఇక్కడ చూపబడలేదు."
    },
    omitted: {
      one: "{left}: సరిపోలే మరో {omitted} ఫలితం ఇక్కడ చూపబడలేదు.",
      other: "{left}: సరిపోలే మరో {omitted} ఫలితాలు ఇక్కడ చూపబడలేదు."
    },
    capOnly: "ఈ జాబితా పరిమితి: {cap} {plural}. సరిపోలే మరిన్ని ఫలితాలు ఉన్నాయి; అవి ఇక్కడ చూపబడలేదు.",
    cut: "ఈ జాబితా మధ్యలోనే ఆపివేయబడింది. ఇక్కడ చూపినవాటి కంటే ఎక్కువ {plural} ఉన్నాయి."
  },
  personCard: {
    since: "{from} నుండి",
    until: "{to} వరకు",
    interests: "పరిశోధన ఆసక్తులు"
  },
  hero: {
    pictured: "చిత్రంలో",
    plateAlt: "ఛాయాచిత్రాల సంకలనం: {title}"
  },
  sheets: {
    "Textile-based crafts": "వస్త్ర ఆధారిత హస్తకళలు",
    "Metal crafts": "లోహ హస్తకళలు",
    "Stone crafts": "రాతి హస్తకళలు",
    "Wood crafts": "చెక్క హస్తకళలు",
    "Leather crafts": "తోలు హస్తకళలు",
    "Natural fibre and grass crafts": "సహజ నార మరియు గడ్డి హస్తకళలు",
    "Mud-based crafts": "మట్టి ఆధారిత హస్తకళలు",
    "Paper crafts": "కాగితపు హస్తకళలు",
    "Miscellaneous crafts": "వివిధ హస్తకళలు",
    Embroidery: "ఎంబ్రాయిడరీ",
    "Hand block printing": "చేతి అచ్చు అద్దకం",
    "Carpets, rugs and durries": "తివాచీలు, రగ్గులు మరియు జంపఖానాలు",
    "Other textile-based crafts": "ఇతర వస్త్ర ఆధారిత హస్తకళలు",
    Silver: "వెండి",
    Gold: "బంగారం",
    Bronze: "కంచు",
    Brass: "ఇత్తడి",
    Iron: "ఇనుము",
    Copper: "రాగి",
    "Other metal crafts": "ఇతర లోహ హస్తకళలు",
    "Stone carving": "రాతి చెక్కడపు పని",
    "Stone inlay": "రాతి పొదుగు పని",
    "Other stone crafts": "ఇతర రాతి హస్తకళలు",
    "Wooden artwares": "చెక్క కళాకృతులు",
    "Wood carving": "చెక్క చెక్కడపు పని",
    "Wood inlay and marquetry": "చెక్క పొదుగు పని మరియు చెక్క పొరల చిత్ర పని",
    "Wood turning and lacquer ware": "చెక్క సాన పని మరియు లక్క వస్తువులు",
    "Wooden furniture": "చెక్క ఫర్నిచర్",
    "Leather footwear": "తోలు పాదరక్షలు",
    "Other leather articles": "ఇతర తోలు వస్తువులు",
    "Natural fibre": "సహజ నార",
    "Cane and bamboo": "బెత్తం మరియు వెదురు",
    "Grass work": "గడ్డి పని",
    "Leaf, reed and rattan": "ఆకు, రెల్లు మరియు పేము",
    "Terracotta and pottery": "టెర్రకోటా మరియు మట్టి పాత్రలు",
    "Other mud-based crafts": "ఇతర మట్టి ఆధారిత హస్తకళలు",
    "Folk painting": "జానపద చిత్రకళ",
    Jewellery: "ఆభరణాలు",
    "Bone, horn and shell": "ఎముక, కొమ్ము మరియు గవ్వలు",
    "Lac and wax": "లక్క మరియు మైనం",
    "Figurines and toys": "ప్రతిమలు మరియు ఆటబొమ్మలు",
    "Musical instruments": "సంగీత వాద్యాలు",
    "Glass and beads": "గాజు మరియు పూసలు"
  },
  craftImages: {
    bandhani: {
      title: "బంధాని టై-డై",
      region: "గుజరాత్ మరియు రాజస్థాన్"
    },
    bidriware: {
      title: "బిద్రీ పొదుగు పని",
      region: "బీదర్, కర్నాటక"
    },
    "block-print": {
      title: "చేతి అచ్చు అద్దకం",
      region: "బగ్రూ మరియు సాంగానేర్, రాజస్థాన్"
    },
    "blue-pottery": {
      title: "నీలిరంగు మట్టి పాత్రలు",
      region: "జైపూర్, రాజస్థాన్"
    },
    "brass-casting": {
      title: "ఇత్తడి మరియు కంచు పని",
      region: "మొరాదాబాద్, ఉత్తర ప్రదేశ్"
    },
    channapatna: {
      title: "చన్నపట్న లక్క ఆటబొమ్మలు",
      region: "చన్నపట్న, కర్నాటక"
    },
    chikankari: {
      title: "చికెంకారీ ఎంబ్రాయిడరీ",
      region: "లక్నో, ఉత్తర ప్రదేశ్"
    },
    dhokra: {
      title: "ఢోక్రా మైనం కరిగించే పోత పద్ధతి",
      region: "బస్తర్, ఛత్తీస్‌ఘర్"
    },
    handloom: {
      title: "చేనేత మగ్గంపై నేత",
      region: "కాంచీపురం, తమిళనాడు"
    },
    "harappan-carnelian": {
      title: "హరప్పా కార్నీలియన్ పూసలు",
      region: "సింధు లోయ నాగరికత పని స్థలాలు, ఉర్‌లో కనుగొనబడినవి"
    },
    jaali: {
      title: "రాతి జాలీ తెర",
      region: "రాజస్థాన్ మరియు గుజరాత్"
    },
    kalamkari: {
      title: "కలంకారీ చేతి చిత్రకళ",
      region: "శ్రీకాళహస్తి, ఆంధ్రప్రదేశ్"
    },
    kantha: {
      title: "కాంథా వరుస కుట్టు",
      region: "బెంగాల్"
    },
    "khurja-pottery": {
      title: "ఖుర్జా గ్లేజ్ మట్టి పాత్రలు",
      region: "ఖుర్జా, ఉత్తర ప్రదేశ్"
    },
    kolam: {
      title: "కోలం ముగ్గు",
      region: "తమిళనాడు"
    },
    "krishnanagar-clay": {
      title: "కృష్ణానగర్ మట్టి బొమ్మలు",
      region: "ఘూర్ణి, కృష్ణానగర్, పశ్చిమ బెంగాల్"
    },
    madhubani: {
      title: "మధుబని చిత్రకళ",
      region: "మిథిల, బీహార్"
    },
    "mahabalipuram-sculpture": {
      title: "గ్రానైట్ శిల్పాల పని స్థలం",
      region: "మహాబలిపురం, తమిళనాడు"
    },
    "nartiang-monoliths": {
      title: "నార్టియాంగ్ ఏకశిలా స్తంభాలు",
      region: "పశ్చిమ జైంతియా హిల్స్, మేఘాలయ"
    },
    "papier-mache": {
      title: "పేపర్ మాషే కలం పెట్టె",
      region: "కాశ్మీరు"
    },
    pashmina: {
      title: "పష్మీనా చేతి నేత",
      region: "శ్రీనగర్, కాశ్మీరు"
    },
    patola: {
      title: "పటోలా డబుల్ ఇక్కత్",
      region: "పాటణ్, గుజరాత్"
    },
    pattachitra: {
      title: "పట్టచిత్ర పటచిత్ర కళ",
      region: "రఘురాజ్‌పూర్, ఒడిషా"
    },
    phulkari: {
      title: "ఫుల్కారీ డార్నింగ్ కుట్టు",
      region: "పంజాబ్"
    },
    pichwai: {
      title: "పిచ్వాయి ఆలయ వస్త్రచిత్రం",
      region: "నాథద్వారా, రాజస్థాన్"
    },
    terracotta: {
      title: "టెర్రకోటా ఆలయ పని",
      region: "బిష్ణుపూర్, పశ్చిమ బెంగాల్"
    },
    thanjavur: {
      title: "తంజావూరు బంగారు రేకు చిత్రకళ",
      region: "తంజావూరు, తమిళనాడు"
    },
    warli: {
      title: "వర్లీ కుడ్యచిత్రకళ",
      region: "పాల్ఘర్, మహారాష్ట్ర"
    },
    "wood-carving": {
      title: "చెక్క చెక్కడపు పని",
      region: "ఒడిషా"
    },
    zardozi: {
      title: "జర్దోజీ లోహ ఎంబ్రాయిడరీ",
      region: "హైదరాబాద్, తెలంగాణ"
    }
  },
  blocks: {
    researchHeading: "పరిశోధన రంగాలు",
    researchEmptyTitle: "ఇంకా చూపించడానికి పరిశోధన రంగాలు లేవు",
    researchEmptyText: "ప్రస్తుతం చూపించడానికి పరిశోధన రంగాలు లేవు.",
    exploreArea: "ఈ రంగాన్ని అన్వేషించండి",
    peopleEmptyTitle: "{plural}: ఇంకా చూపించడానికి ఎవరూ లేరు",
    peopleEmptyText: "ప్రస్తుతం చూపించడానికి వ్యక్తులు ఎవరూ లేరు.",
    projectsEmptyStage: "ఈ దశలో ఇంకా ప్రాజెక్టులు లేవు",
    projectsEmpty: "ఇంకా చూపించడానికి ప్రాజెక్టులు లేవు",
    projectsEmptyStageText: "ప్రస్తుతం ఈ దశలో చూపించడానికి ప్రాజెక్టులు లేవు.",
    projectsEmptyText: "ప్రస్తుతం చూపించడానికి ప్రాజెక్టులు లేవు.",
    newsEmpty: "ఇంకా చూపించడానికి వార్తలు లేవు",
    newsEmptyText: "ప్రస్తుతం చూపించడానికి వార్తలు లేవు.",
    eventsEmptyPast: "ఇంకా చూపించడానికి గత కార్యక్రమాలు లేవు",
    eventsEmptyUpcoming: "ప్రస్తుతం రాబోయే కార్యక్రమాలు లేవు",
    eventsEmptyPastText: "కార్యక్రమాలు ముగిసిన తర్వాత ఇక్కడికి వస్తాయి.",
    eventsEmptyText: "ప్రస్తుతం చూపించడానికి కార్యక్రమాలు లేవు.",
    partnersEmpty: "ఇంకా చూపించడానికి భాగస్వామ్య సంస్థలు లేవు",
    partnersEmptyText: "ప్రస్తుతం చూపించడానికి భాగస్వామ్య సంస్థలు లేవు.",
    readMore: "మరింత చదవండి",
    statsSuspended: "ఈ గణాంకాలు ప్రస్తుతం చూపబడటం లేదు.",
    pictureMissing: "ఈ భాగానికి ఎంచుకున్న చిత్రం ఇప్పుడు అందుబాటులో లేదు.",
    chapterPictureMissing: "ఈ అధ్యాయానికి ఇంకా ఛాయాచిత్రం ఎంచుకోలేదు.",
    researchNote: "{matched} పరిశోధన రంగాలలో {shown} చూపబడుతున్నాయి.",
    peopleNote: "{plural}: మొత్తం {matched}; ఇక్కడ చూపబడుతున్నవి {shown}.",
    partnersNote: "{matched} భాగస్వామ్య సంస్థలలో {shown} చూపబడుతున్నాయి.",
    projectsNote: "{matched} ప్రాజెక్టులలో {shown} చూపబడుతున్నాయి.",
    newsNote: "{matched} వార్తలలో {shown} చూపబడుతున్నాయి.",
    eventsNote: "{matched} కార్యక్రమాలలో {shown} చూపబడుతున్నాయి.",
    eventsSplit: "{date} నాటికి విభజించబడింది: ఇంకా రాబోయేవి, ఆ తర్వాత ఇప్పటికే జరిగినవి.",
    eventsBefore: "{date} కంటే ముందు ముగిసిన కార్యక్రమాలు, అన్నిటికంటే ఇటీవలివి ముందు.",
    eventsFrom: "{date} నాడు లేదా ఆ తర్వాత ఇంకా రాబోయే కార్యక్రమాలు, అన్నిటికంటే త్వరలో జరిగేవి ముందు.",
    register: "నమోదు చేసుకోండి",
    registerFor: "నమోదు చేసుకోండి: {title}",
    albumsNote: "{matched} ఆల్బమ్‌లలో {shown} చూపబడుతున్నాయి.",
    picturesNote: "{matched} చిత్రాలలో {shown} చూపబడుతున్నాయి.",
    picturesRail: "{name} — స్క్రోల్ చేయగల చిత్రాలు",
    pictureCount: { one: "{count} చిత్రం", other: "{count} చిత్రాలు" },
    opensInNewTab: " (కొత్త ట్యాబ్‌లో తెరుచుకుంటుంది)",
    linkUnavailable: "ఈ లింక్ ప్రస్తుతం అందుబాటులో లేదు.",
    peopleKinds: {
      all: "వ్యక్తులు",
      FACULTY: "అధ్యాపకులు",
      SCIENTIST: "శాస్త్రవేత్తలు",
      RESEARCHER: "పరిశోధకులు",
      STUDENT: "విద్యార్థులు",
      STAFF: "సిబ్బంది",
      VISITOR: "సందర్శకులు",
      ALUMNUS: "పూర్వ సభ్యులు",
      DC_HANDICRAFTS: "డెవలప్‌మెంట్ కమిషనర్ (హస్తకళలు) ప్రొఫైళ్లు"
    },
    bannerPictureMissing: "ఈ బ్యానర్‌కు ఇంకా ఛాయాచిత్రం ఎంచుకోలేదు.",
    stagePictureMissing: "ఈ దశకు ఇంకా ఛాయాచిత్రం ఎంచుకోలేదు.",
    cardPictureMissing: "ఈ కార్డుకు ఎంచుకున్న ఛాయాచిత్రం ఇప్పుడు అందుబాటులో లేదు.",
    railEmpty: "ఈ వరుసలో ఇంకా కార్డులు జోడించలేదు.",
    railLabel: "{name} — స్క్రోల్ చేయగల వరుస",
    railCardNoTitle: "ఈ కార్డులో లింక్ ఉంది, కానీ శీర్షిక లేదు; అందువల్ల దీనిని లింక్‌గా చూపించలేదు.",
    mapUnplaced: {
      one: "{count} హస్తకళ మ్యాప్‌లో చూపించని ఒక ప్రదేశానికి చెందినది.",
      other: "{count} హస్తకళలు మ్యాప్‌లో చూపించని ప్రదేశాలకు చెందినవి."
    },
    galleryEmptyAlbums: "ఇంకా చూపించడానికి ఆల్బమ్‌లు లేవు",
    galleryEmptyPictures: "ఇంకా చూపించడానికి చిత్రాలు లేవు",
    galleryEmptyAlbumsText: "ప్రస్తుతం చూపించడానికి ఆల్బమ్‌లు లేవు.",
    galleryEmptyPicturesText: "ప్రస్తుతం చూపించడానికి చిత్రాలు లేవు.",
    downloadsEmptyCategory: "{category}: ఇంకా ఫైళ్లు లేవు",
    downloadsEmpty: "ఇంకా డౌన్‌లోడ్ చేయడానికి ఫైళ్లు లేవు",
    downloadsEmptyText: "ప్రస్తుతం చూపించడానికి ఫైళ్లు లేవు.",
    publicationsEmptyKind: "{kind}: ఇంకా చూపించడానికి ఏమీ లేదు",
    publicationsEmpty: "ఇంకా చూపించడానికి ప్రచురణలు లేవు",
    publicationsEmptyText: "ప్రస్తుతం చూపించడానికి ప్రచురణలు లేవు.",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "జర్నల్ వ్యాసాలు",
      CONFERENCE_PAPER: "సదస్సు పత్రాలు",
      BOOK: "పుస్తకాలు",
      BOOK_CHAPTER: "పుస్తక అధ్యాయాలు",
      PATENT: "పేటెంట్లు",
      DATASET: "డేటాసెట్‌లు",
      SOFTWARE: "సాఫ్ట్‌వేర్",
      PREPRINT: "ప్రిప్రింట్‌లు",
      THESIS: "సిద్ధాంత గ్రంథాలు",
      REPORT: "నివేదికలు",
      FLYER: "కరపత్రాలు",
      BOOKLET: "కరదీపికలు"
    },
    videoMissing: "ఈ వీడియో ప్రస్తుతం అందుబాటులో లేదు.",
    steps: {
      open: "ఇప్పుడు తెరిచి ఉంది",
      closed: "ముగిసింది",
      coming: "ఇంకా ప్రారంభం కాలేదు",
      closingDate: "చివరి తేదీ:",
      closesIn: "{count} రోజుల్లో ముగుస్తుంది",
      closesTomorrow: "రేపు ముగుస్తుంది",
      closesToday: "ఈ రోజు ముగుస్తుంది",
      passedYesterday: "ఈ గడువు నిన్న ముగిసింది",
      passedAgo: "ఈ గడువు {count} రోజుల క్రితం ముగిసింది",
      openStep: "ఈ దశను తెరవండి"
    },
    pillars: {
      bases: "సజీవ భాండాగారం",
      field: "క్షేత్ర రికార్డు",
      systems: "మేధా పొర"
    },
    pillarLines: {
      bases: "కేంద్రం వద్ద ఉన్న ప్రతి పదార్థం, పద్ధతి, నమూనా — నిర్మాణాత్మకంగా, వెతకగలిగే విధంగా భద్రపరచబడింది.",
      field: "క్షేత్ర అధ్యయనం తీసుకువచ్చే ప్రతిదీ — అది వచ్చిన ప్రదేశం, చేతులు, సందర్భంతో సహా జాబితా చేయబడుతుంది.",
      systems: "వీటన్నిటిపై విశ్లేషణ చేసి, రికార్డులను అనుసంధానించి కొత్త ప్రశ్నలకు సమాధానాలు కనుగొనే పొర."
    },
    fallbackHeadings: {
      DOWNLOADS: "డౌన్‌లోడ్‌లు",
      EVENT_SHOWCASE: "కార్యక్రమాలు",
      GALLERY: "గ్యాలరీ",
      NEWS_SHOWCASE: "వార్తలు",
      PARTNER_LOGOS: "భాగస్వామ్య సంస్థలు",
      PEOPLE_SHOWCASE: "వ్యక్తులు",
      PROJECT_SHOWCASE: "ప్రాజెక్టులు",
      PUBLICATION_LIST: "ప్రచురణలు",
      FAQ: "ప్రశ్నలు మరియు సమాధానాలు",
      LINK_GRID: "లింకులు",
      PLATFORM_PILLARS: "వేదిక మూలస్తంభాలు",
      PROCESS_STEPS: "ఇది ఎలా తయారవుతుంది",
      STATS: "ముఖ్య గణాంకాలు",
      TIMELINE: "కాలరేఖ",
      HORIZONTAL_RAIL: "కార్డుల వరుస",
      ACTION_STEPS: "అనుసరించవలసిన దశలు",
      FEATURE_GRID: "ముఖ్య విశేషాలు"
    },
    timelineLabel: "{heading} — కాలరేఖ",
    chapterOf: "అధ్యాయం {index}, మొత్తం {total}"
  },
  indiaMap: {
    crafts: { one: "{count} హస్తకళ", other: "{count} హస్తకళలు" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", {name} సహా",
    contactSheet: "చిన్న చిత్రాల పట్టిక: {title}"
  },
  video: {
    untitled: "వీడియో",
    frameUntitled: "పొందుపరిచిన మాధ్యమం",
    play: "ప్లే చేయండి: ",
    watch: "ఈ వీడియో చూడండి",
    loadsFrom: "దీనిని ప్లే చేస్తే, ప్లేయర్ {host} నుండి లోడ్ అవుతుంది.",
    unavailable: "ఈ వీడియో ప్రస్తుతం అందుబాటులో లేదు.",
    stopDocked: "{title} — ఆపి, మూలలోని ప్లేయర్‌ను మూసివేయండి",
    captions: "ఉపశీర్షికలు",
    cannotPlay: "ఈ వీడియోను ఈ బ్రౌజర్‌లో ప్లే చేయలేము.",
    downloadInstead: "దానికి బదులు ఫైల్‌ను డౌన్‌లోడ్ చేయండి",
    speed: "వేగం",
    rate: "{rate}×",
    openFile: "వీడియో ఫైల్‌ను తెరవండి",
    docked: "ఈ వీడియో స్క్రీన్ మూలలో ప్లే అవుతోంది. దీనిని మళ్ళీ ఇక్కడికి తీసుకురావడానికి, ఈ స్థానానికి తిరిగి స్క్రోల్ చేయండి."
  },
  richText: {
    callouts: { note: "గమనిక", tip: "సూచన", warning: "హెచ్చరిక", danger: "ముఖ్యం" },
    linkToSection: "ఈ విభాగానికి లింక్",
    imageMissing: "ఈ చిత్రం అందుబాటులో లేదు. దాని ఫైల్‌ను వేరే చోటికి మార్చి ఉండవచ్చు లేదా తొలగించి ఉండవచ్చు.",
    table: "పట్టిక",
    seeFootnote: " — అధోసూచిక {index} చూడండి",
    footnotes: "అధోసూచికలు",
    backToFootnote: "పాఠ్యంలో అధోసూచిక {index} ఉన్న చోటికి తిరిగి వెళ్ళండి"
  },
  carousel: {
    turnLeft: "కార్డులను ఎడమవైపుకు తిప్పండి",
    turnRight: "కార్డులను కుడివైపుకు తిప్పండి",
    noPicture: "ఈ కార్డుకు ఇంకా ఛాయాచిత్రం ఎంచుకోలేదు."
  },
  select: {
    options: "ఎంపికలు",
    optionsNamed: "{label}: ఎంపికలు",
    filter: "ఎంపికలను ఫిల్టర్ చేయండి",
    filterNamed: "{label}: ఫిల్టర్ చేయండి",
    filterPlaceholder: "ఫిల్టర్ చేయడానికి టైప్ చేయండి",
    noMatches: "సరిపోలేవి ఏవీ లేవు",
    count: "{count} ఎంపికలు",
    matching: "“{query}” అనే పదానికి {total} ఎంపికలలో {count} సరిపోలుతున్నాయి",
    capped: "మొత్తం {total}; మొదటి {shown} చూపబడుతున్నాయి. జాబితాను కుదించడానికి టైప్ చేస్తూ ఉండండి.",
    clearSearch: "శోధనను తొలగించండి"
  },
  tagList: {
    more: "+{count} మరిన్ని"
  },
  listing: {
    pages: "పేజీలు",
    previous: "మునుపటి",
    next: "తదుపరి",
    page: "పేజీ {page}"
  },
  share: {
    heading: "షేర్ చేయండి",
    on: "{name} ద్వారా షేర్ చేయండి (కొత్త ట్యాబ్‌లో తెరుచుకుంటుంది)",
    email: "ఈమెయిల్ ద్వారా షేర్ చేయండి",
    copy: "లింక్‌ను కాపీ చేయండి",
    copied: "లింక్ కాపీ చేయబడింది",
    copyFailed: "లింక్‌ను కాపీ చేయడం కుదరలేదు",
    copyFailedText: "చిరునామా పట్టీ నుండి దానిని కాపీ చేయండి: {url}",
    native: "ఒక యాప్ ద్వారా షేర్ చేయండి"
  },
  lightbox: {
    viewer: "ఛాయాచిత్ర వీక్షణ",
    viewerOf: "{label}: ఛాయాచిత్ర వీక్షణ",
    position: "{n}, మొత్తం {count}",
    announce: "ఛాయాచిత్రం {n}, మొత్తం {count}",
    close: "మూసివేయండి",
    previous: "మునుపటి ఛాయాచిత్రం",
    next: "తదుపరి ఛాయాచిత్రం"
  },
  retryAfter: {
    seconds: { one: "{count} సెకను", other: "{count} సెకన్ల" },
    minutes: { one: "సుమారు {count} నిమిషం", other: "సుమారు {count} నిమిషాల" },
    hours: { one: "సుమారు {count} గంట", other: "సుమారు {count} గంటల" }
  }
};
