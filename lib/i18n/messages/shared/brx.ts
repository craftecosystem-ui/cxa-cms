import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const brx: Translation<typeof en> = {
  pageHero: {
    coverAlt: "{title}: गाहाय सावगारि"
  },
  breadcrumbs: {
    label: "लामानि चिन"
  },
  toolbar: {
    time: "सम",
    anyTime: "जेबो सम",
    from: "जागायनाय",
    to: "जोबनाय",
    apply: "बाहाय",
    filters: "फिल्टार"
  },
  resultSummary: {
    none: "दिन्थिनो थाखाय जेबो {singular} गैया",
    all: { one: "{noun}: {total} दिन्थिगासिनो दं", other: "{noun}: गासै {total} दिन्थिगासिनो दं" },
    range: "{noun}: {total} नि गेजेरनिफ्राय {first}–{last} दिन्थिगासिनो दं",
    atLeast: "खमैबो {count}",
    capOmitted: {
      one: "बे फारिनि सिमा: {cap} {plural}। {left}: गुबुन {omitted} गोरोबो, नाथाय बेखौ दिन्थिजाया।",
      other: "बे फारिनि सिमा: {cap} {plural}। {left}: गुबुन {omitted} गोरोबो, नाथाय बेफोरखौ दिन्थिजाया।"
    },
    omitted: {
      one: "{left}: गुबुन {omitted} गोरोबो, नाथाय बेखौ दिन्थिजाया।",
      other: "{left}: गुबुन {omitted} गोरोबो, नाथाय बेफोरखौ दिन्थिजाया।"
    },
    capOnly: "बे फारिनि सिमा: {cap} {plural}। गुबुन गोरोबनायफोरबो दं, बेफोरखौ दिन्थिजाया।",
    cut: "बे फारिखौ गेजेरावनो थाफायनाय जाबाय। बेयाव दिन्थिनायनिख्रुइ बांसिन {plural} दं।"
  },
  personCard: {
    since: "{from} निफ्राय",
    until: "{to} सिम",
    interests: "बिजिरसंनायनि गोसो थानाय आयदाफोर"
  },
  hero: {
    pictured: "सावगारियाव",
    plateAlt: "{title}: सावगारिफोरनि मोनसे बिलाइ"
  },
  sheets: {
    "Textile-based crafts": "जि-जोमनि सिल्प",
    "Metal crafts": "धातुनि सिल्प",
    "Stone crafts": "अन्थाइनि सिल्प",
    "Wood crafts": "बिफांनि सिल्प",
    "Leather crafts": "बिगुरनि सिल्प",
    "Natural fibre and grass crafts": "मिथिंगायारि खुन्दुं आरो गांसोनि सिल्प",
    "Mud-based crafts": "हानि सिल्प",
    "Paper crafts": "खाख्रिनि सिल्प",
    "Miscellaneous crafts": "गुबुन गुबुन सिल्प",
    Embroidery: "आगर सुनाय",
    "Hand block printing": "आखायजों ब्लक छापा",
    "Carpets, rugs and durries": "कारपेट, रग आरो दरि",
    "Other textile-based crafts": "जि-जोमनि गुबुन सिल्प",
    Silver: "रुफा",
    Gold: "सना",
    Bronze: "कांसा",
    Brass: "पितल",
    Iron: "लोहा",
    Copper: "तामा",
    "Other metal crafts": "धातुनि गुबुन सिल्प",
    "Stone carving": "अन्थाइ खोदायनाय",
    "Stone inlay": "अन्थाइनि इनले",
    "Other stone crafts": "अन्थाइनि गुबुन सिल्प",
    "Wooden artwares": "बिफांनि आरिमु मुवा",
    "Wood carving": "बिफां खोदायनाय",
    "Wood inlay and marquetry": "बिफांनि इनले आरो मार्केट्रि",
    "Wood turning and lacquer ware": "बिफां गिदिंनाय आरो लाखनि मुवा",
    "Wooden furniture": "बिफांनि फार्निचार",
    "Leather footwear": "बिगुरनि जुता",
    "Other leather articles": "बिगुरनि गुबुन मुवा",
    "Natural fibre": "मिथिंगायारि खुन्दुं",
    "Cane and bamboo": "बेत आरो औवा",
    "Grass work": "गांसोनि हाबा",
    "Leaf, reed and rattan": "बिलाइ, नल आरो बेत",
    "Terracotta and pottery": "टेराकोटा आरो हानि बासन",
    "Other mud-based crafts": "हानि गुबुन सिल्प",
    "Folk painting": "राइजोनि सावगारि बोनाय",
    Jewellery: "गोहोना",
    "Bone, horn and shell": "बेगेर, गुं आरो सामुख",
    "Lac and wax": "लाख आरो मम",
    "Figurines and toys": "मुर्ति आरो गेलेनाय मुवा",
    "Musical instruments": "बाजाय मुवा",
    "Glass and beads": "कांच आरो मनि"
  },
  craftImages: {
    bandhani: {
      title: "बान्धनि टाइ-डाइ",
      region: "गुजरात आरो राजस्थान"
    },
    bidriware: {
      title: "बिदरि इनले",
      region: "बिदर, कार्नाटक"
    },
    "block-print": {
      title: "आखायजों ब्लक छापा",
      region: "बगरु आरो सांगानेर, राजस्थान"
    },
    "blue-pottery": {
      title: "नीला हानि बासन",
      region: "जयपुर, राजस्थान"
    },
    "brass-casting": {
      title: "पितल आरो कांसानि हाबा",
      region: "मुरादाबाद, उत्तर प्रदेश"
    },
    channapatna: {
      title: "चन्नपटनानि लाखनि गेलेनाय मुवा",
      region: "चन्नपटना, कार्नाटक"
    },
    chikankari: {
      title: "चिकनकारि आगर सुनाय",
      region: "लोखनौ, उत्तर प्रदेश"
    },
    dhokra: {
      title: "ढोकरा लस्ट-वाक्स कास्टिं",
      region: "बस्तर, छत्तीसगढ़"
    },
    handloom: {
      title: "हेन्डलुम दानाय",
      region: "कान्चिपुरम, तामिलनाडु"
    },
    "harappan-carnelian": {
      title: "हरप्पानि कार्नेलियान मनि",
      region: "हरप्पानि हारिमुनि खामानि मावनाय जायगाफोर, उरआव मोननाय"
    },
    jaali: {
      title: "अन्थाइनि जालि",
      region: "राजस्थान आरो गुजरात"
    },
    kalamkari: {
      title: "कलमकारि आखायजों सावगारि बोनाय",
      region: "श्रीकालहस्ति, अनध्र प्रदेश"
    },
    kantha: {
      title: "कान्था रानिं सुथाब",
      region: "बेंगल"
    },
    "khurja-pottery": {
      title: "खुर्जानि ग्लेज खालामनाय हानि बासन",
      region: "खुर्जा, उत्तर प्रदेश"
    },
    kolam: {
      title: "कोलम हानि सायाव सावगारि बोनाय",
      region: "तामिलनाडु"
    },
    "krishnanagar-clay": {
      title: "कृष्णनगरनि हानि मुर्ति",
      region: "घूर्णि, कृष्णनगर, सोनाब बेंगल"
    },
    madhubani: {
      title: "मधुबनि सावगारि बोनाय",
      region: "मिथिला, बिहार"
    },
    "mahabalipuram-sculpture": {
      title: "ग्रेनाइट मुर्ति खोदायनायनि खामानि मावनाय जायगा",
      region: "महाबलिपुरम, तामिलनाडु"
    },
    "nartiang-monoliths": {
      title: "नार्तियांनि अन्थाइ खाम्फाफोर",
      region: "सोनाब जयन्तिया हाजो, मेघालय"
    },
    "papier-mache": {
      title: "पेपियार-माशे खोलोम बागसु",
      region: "काश्मिर"
    },
    pashmina: {
      title: "पश्मिना आखायजों दानाय",
      region: "श्रीनगर, काश्मिर"
    },
    patola: {
      title: "पाटोला डाबल इकत",
      region: "पाटन, गुजरात"
    },
    pattachitra: {
      title: "पट्टचित्र स्क्रल सावगारि बोनाय",
      region: "रघुराजपुर, अड़िशा"
    },
    phulkari: {
      title: "फुलकारि डार्निं सुथाब",
      region: "पानजाब"
    },
    pichwai: {
      title: "पिछवाइ मन्दिरआव आलायनाय सावगारि",
      region: "नाथद्वारा, राजस्थान"
    },
    terracotta: {
      title: "मन्दिरनि टेराकोटा हाबा",
      region: "बिष्णुपुर, सोनाब बेंगल"
    },
    thanjavur: {
      title: "तन्जावुरनि सनाजों साजायनाय सावगारि",
      region: "तन्जावुर, तामिलनाडु"
    },
    warli: {
      title: "वार्लि इन्जुरआव सावगारि बोनाय",
      region: "पालघर, महाराष्ट्र"
    },
    "wood-carving": {
      title: "बिफां खोदायनाय",
      region: "अड़िशा"
    },
    zardozi: {
      title: "जरदोजि धातुनि आगर सुनाय",
      region: "हायद्राबाद, तेलेंगाना"
    }
  },
  blocks: {
    researchHeading: "बिजिरसंनायनि बिथिंफोर",
    researchEmptyTitle: "दाबो दिन्थिनो थाखाय बिजिरसंनायनि जेबो बिथिं गैया",
    researchEmptyText: "दानो दिन्थिनो थाखाय बिजिरसंनायनि जेबो बिथिं गैया।",
    exploreArea: "बे बिथिंखौ नायसं",
    peopleEmptyTitle: "दाबो दिन्थिनो थाखाय जेबो {plural} गैया",
    peopleEmptyText: "दानो दिन्थिनो थाखाय जेबो सुबुं गैया।",
    projectsEmptyStage: "बे आगानआव दाबो जेबो मावथांखि गैया",
    projectsEmpty: "दाबो दिन्थिनो थाखाय जेबो मावथांखि गैया",
    projectsEmptyStageText: "दानो बे आगाननि दिन्थिनो थाखाय जेबो मावथांखि गैया।",
    projectsEmptyText: "दानो दिन्थिनो थाखाय जेबो मावथांखि गैया।",
    newsEmpty: "दाबो दिन्थिनो थाखाय जेबो खौरां गैया",
    newsEmptyText: "दानो दिन्थिनो थाखाय जेबो खौरां गैया।",
    eventsEmptyPast: "दाबो दिन्थिनो थाखाय सिगांनि जेबो हाबाफारि गैया",
    eventsEmptyUpcoming: "दानो फैगोन जेबो हाबाफारि गैया",
    eventsEmptyPastText: "हाबाफारिफोरा जोबनायनि उनाव बेयाव फैयो।",
    eventsEmptyText: "दानो दिन्थिनो थाखाय जेबो हाबाफारि गैया।",
    partnersEmpty: "दाबो दिन्थिनो थाखाय जेबो बाहागोदार गैया",
    partnersEmptyText: "दानो दिन्थिनो थाखाय जेबो बाहागोदार गैया।",
    readMore: "बांसिन फरा",
    statsSuspended: "बे अनजिमाफोरखौ दानो दिन्थिजाया।",
    pictureMissing: "बे बाथ्रा खोन्दोनि थाखाय सायखनाय सावगारिआ गैलिया।",
    chapterPictureMissing: "बे खोन्दोनि थाखाय दाबो जेबो सावगारि सायखजायाखै।",
    researchNote: "बिजिरसंनायनि {matched} बिथिंनि गेजेरनिफ्राय {shown} दिन्थिगासिनो दं।",
    peopleNote: "{plural}: {matched} नि गेजेरनिफ्राय {shown} दिन्थिगासिनो दं।",
    partnersNote: "{matched} बाहागोदारनि गेजेरनिफ्राय {shown} दिन्थिगासिनो दं।",
    projectsNote: "{matched} मावथांखिनि गेजेरनिफ्राय {shown} दिन्थिगासिनो दं।",
    newsNote: "{matched} खौरांनि गेजेरनिफ्राय {shown} दिन्थिगासिनो दं।",
    eventsNote: "{matched} हाबाफारिनि गेजेरनिफ्राय {shown} दिन्थिगासिनो दं।",
    eventsSplit: "{date} आव मोननै बाहागोआव बोखावनाय: गिबियाव जायफोर दाबो फैगोन, बेनि उनाव जायफोर जाबाय।",
    eventsBefore: "{date} नि सिगां जोबनाय हाबाफारिफोर, बयनिख्रुइबो गोदानसिनखौ सिगांआव।",
    eventsFrom: "{date} आव एबा बेनि उनाव दाबो फैगोन हाबाफारिफोर, बयनिख्रुइबो खाथिसिनखौ सिगांआव।",
    register: "रेबथुम",
    registerFor: "रेबथुम: {title}",
    albumsNote: "{matched} एलबामनि गेजेरनिफ्राय {shown} दिन्थिगासिनो दं।",
    picturesNote: "{matched} सावगारिनि गेजेरनिफ्राय {shown} दिन्थिगासिनो दं।",
    picturesRail: "{name} — स्क्रल खालामनो हाथाव सावगारिफोर",
    pictureCount: { one: "{count} सावगारि", other: "{count} सावगारि" },
    opensInNewTab: " (गोदान टेबआव खेवजायो)",
    linkUnavailable: "बे लिंकआ दानो मोननो हाया।",
    peopleKinds: {
      all: "सुबुंफोर",
      FACULTY: "फोरोंगिरिफोर",
      SCIENTIST: "बिगियानगिरिफोर",
      RESEARCHER: "बिजिरसंगिरिफोर",
      STUDENT: "फरायसाफोर",
      STAFF: "मावफारियाफोर",
      VISITOR: "नायदिंगिरिफोर",
      ALUMNUS: "सिगांनि सोद्रोमाफोर",
      DC_HANDICRAFTS: "जौगाखांनाय कमिसनार (आखाय सिल्प)नि प्रफाइलफोर"
    },
    bannerPictureMissing: "बे बेनारनि थाखाय दाबो जेबो सावगारि सायखजायाखै।",
    stagePictureMissing: "बे आगाननि थाखाय दाबो जेबो सावगारि सायखजायाखै।",
    cardPictureMissing: "बे कार्डनि थाखाय सायखनाय सावगारिआ गैलिया।",
    railEmpty: "बे सारियाव दाबो जेबो कार्ड दाजाबजायाखै।",
    railLabel: "{name} — स्क्रल खालामनो हाथाव सारि",
    railCardNoTitle: "बे कार्डनि लिंक दं नाथाय बिमुं गैया, बेनिखायनो बेखौ लिंक महरै दिन्थिजाया।",
    mapUnplaced: {
      one: "{count} सिल्पआ मानसावगारियाव दिन्थिजायि जायगानिफ्राय फैनाय।",
      other: "{count} सिल्पआ मानसावगारियाव दिन्थिजायि जायगाफोरनिफ्राय फैनाय।"
    },
    galleryEmptyAlbums: "दाबो दिन्थिनो थाखाय जेबो एलबाम गैया",
    galleryEmptyPictures: "दाबो दिन्थिनो थाखाय जेबो सावगारि गैया",
    galleryEmptyAlbumsText: "दानो दिन्थिनो थाखाय जेबो एलबाम गैया।",
    galleryEmptyPicturesText: "दानो दिन्थिनो थाखाय जेबो सावगारि गैया।",
    downloadsEmptyCategory: "{category}: दाबो जेबो फाइल गैया",
    downloadsEmpty: "दाबो डाउनलोड खालामनो थाखाय जेबो फाइल गैया",
    downloadsEmptyText: "दानो दिन्थिनो थाखाय जेबो फाइल गैया।",
    publicationsEmptyKind: "{kind}: दाबो दिन्थिनो थाखाय जेबो गैया",
    publicationsEmpty: "दाबो दिन्थिनो थाखाय जेबो दिहुन्नाय गैया",
    publicationsEmptyText: "दानो दिन्थिनो थाखाय जेबो दिहुन्नाय गैया।",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "जर्नेल आर्टिकेलफोर",
      CONFERENCE_PAPER: "कनफारेन्स पेपारफोर",
      BOOK: "बिजाबफोर",
      BOOK_CHAPTER: "बिजाबनि खोन्दोफोर",
      PATENT: "पेटेन्टफोर",
      DATASET: "डेटासेटफोर",
      SOFTWARE: "सफ्टवेर",
      PREPRINT: "प्रिप्रिन्टफोर",
      THESIS: "थेसिसफोर",
      REPORT: "फोरमायथिफोर",
      FLYER: "फ्लायारफोर",
      BOOKLET: "फिसा बिजाबफोर"
    },
    videoMissing: "बे भिडियोआ दानो मोननो हाया।",
    steps: {
      open: "दानो खेवनानै दं",
      closed: "बन्द",
      coming: "दाबो खेवजायाखै",
      closingDate: "बन्द जानाय खालार:",
      closesIn: "{count} सानाव बन्द जागोन",
      closesTomorrow: "गाबोन बन्द जागोन",
      closesToday: "दिनै बन्द जागोन",
      passedYesterday: "बे सिमा समआ मैया जोबबाय",
      passedAgo: "बे सिमा समआ {count} सान सिगां जोबबाय",
      openStep: "बे आगानखौ खेव"
    },
    pillars: {
      bases: "जिउ गोनां बुथुमनाय",
      field: "थिलि-रेबगान्थि",
      systems: "बुद्धिनि थाखो"
    },
    pillarLines: {
      bases: "मिरुआ लाखिनाय गासै मुवा, आरोंदा आरो आगर, फारि खालामनानै आरो नागिरनो हाथावै लाखिनाय।",
      field: "थिलि-हाबाआ लाबोनाय गासैबो — बेयो फैनाय जायगा, आखाय आरो हालोदजों लोगोसे फारियाव दाजाबनाय।",
      systems: "बेफोर गासैनि सायाव सानग्रा थाखो, जाय गोदान सोंथिफोरनि फिननाय होनो रेबगान्थिफोरखौ सोमोन्दो होयो।"
    },
    fallbackHeadings: {
      DOWNLOADS: "डाउनलोड",
      EVENT_SHOWCASE: "हाबाफारिफोर",
      GALLERY: "सावगारिफोर",
      NEWS_SHOWCASE: "खौरांफोर",
      PARTNER_LOGOS: "बाहागोदारफोर",
      PEOPLE_SHOWCASE: "सुबुंफोर",
      PROJECT_SHOWCASE: "मावथांखिफोर",
      PUBLICATION_LIST: "दिहुन्नायफोर",
      FAQ: "सोंथि आरो फिननाय",
      LINK_GRID: "लिंकफोरनि फारि",
      PLATFORM_PILLARS: "प्लेटफर्मनि खुंथाफोर",
      PROCESS_STEPS: "बेखौ माबोरै बानायो",
      STATS: "गाहाय अनजिमाफोर",
      TIMELINE: "सम-सारि",
      HORIZONTAL_RAIL: "फारसेथिं सारि",
      ACTION_STEPS: "फालिनांगौ आगानफोर",
      FEATURE_GRID: "गाहाय मुवाफोरनि फारि"
    },
    timelineLabel: "{heading} — सम-सारि",
    chapterOf: "{total} नि गेजेरनिफ्राय खोन्दो {index}"
  },
  indiaMap: {
    crafts: { one: "{count} सिल्प", other: "{count} सिल्प" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", बेनि गेजेराव {name}",
    contactSheet: "सावगारि फारि: {title}"
  },
  video: {
    untitled: "भिडियो",
    frameUntitled: "बिलाइआव दाजाबनाय मिडिया",
    play: "प्ले खालाम: ",
    watch: "बे भिडियोखौ नाय",
    loadsFrom: "बेखौ प्ले खालामब्ला {host} निफ्राय प्लेयार लोड जायो।",
    unavailable: "बे भिडियोआ दानो मोननो हाया।",
    stopDocked: "{title} बन्द खालाम आरो स्क्रिननि फारसेआव थानाय प्लेयारखौ बन्द खालाम",
    captions: "केप्सन",
    cannotPlay: "बे भिडियोखौ बे ब्राउजारआव प्ले खालामनो हाया।",
    downloadInstead: "बेनि सोलायाव फाइलखौ डाउनलोड खालाम",
    speed: "खारथाइ",
    rate: "{rate}×",
    openFile: "भिडियो फाइलखौ खेव",
    docked: "बे भिडियोआ स्क्रिननि फारसेआव प्ले जागासिनो दं। बेखौ बेयाव फिन दिन्थिनो बेनिसिम स्क्रल खालामना फिनफै।"
  },
  richText: {
    callouts: { note: "रेबसुं", tip: "सुबुरुन", warning: "नोजोर हो", danger: "गोनां बाथ्रा" },
    linkToSection: "बे खोन्दोनि लिंक",
    imageMissing: "बे सावगारिआ मोननो हाया। बेनि फाइलखौ सोलायनाय एबा बोखारनाय जानो हागौ।",
    table: "टेबुल",
    seeFootnote: " — सिंथारनि रेबसुं {index} नाय",
    footnotes: "सिंथारनि रेबसुंफोर",
    backToFootnote: "बाथ्रायाव सिंथारनि रेबसुं {index} आव फिनफै"
  },
  carousel: {
    turnLeft: "केरसेलखौ आगसि फारसेथिं गिदिं",
    turnRight: "केरसेलखौ आगदा फारसेथिं गिदिं",
    noPicture: "बे कार्डनि थाखाय जेबो सावगारि सायखजायाखै।"
  },
  select: {
    options: "सायखनायफोर",
    optionsNamed: "{label}: सायखनायफोर",
    filter: "सायखनायफोरखौ फिल्टार खालाम",
    filterNamed: "{label} खौ फिल्टार खालाम",
    filterPlaceholder: "फिल्टार खालामनो लिर",
    noMatches: "जेबो गोरोबा",
    count: "{count} सायखनाय",
    matching: "{total} सायखनायनि गेजेरनिफ्राय {count} आ “{query}” जों गोरोबो",
    capped: "{total} नि गेजेरनिफ्राय गिबि {shown} दिन्थिगासिनो दं। फारिखौ फिसा खालामनो लिरबाय था।",
    clearSearch: "नागिरनायखौ बोखार"
  },
  tagList: {
    more: "+{count} गुबुन"
  },
  listing: {
    pages: "बिलाइफोर",
    previous: "सिगांनि बिलाइ",
    next: "उननि बिलाइ",
    page: "बिलाइ {page}"
  },
  share: {
    heading: "शेयार खालाम",
    on: "{name} आव शेयार खालाम (गोदान टेबआव खेवजायो)",
    email: "इमेइलजों शेयार खालाम",
    copy: "लिंक कपि खालाम",
    copied: "लिंक कपि खालामनाय जाबाय",
    copyFailed: "लिंकखौ कपि खालामनो हायाखै",
    copyFailedText: "बेखौ थं बारनिफ्राय कपि खालाम: {url}",
    native: "मोनसे एपजों शेयार खालाम"
  },
  lightbox: {
    viewer: "सावगारि नायग्रा",
    viewerOf: "{label}: सावगारि नायग्रा",
    position: "{count} नि गेजेरनिफ्राय {n}",
    announce: "{count} सावगारिनि गेजेरनिफ्राय सावगारि {n}",
    close: "बन्द खालाम",
    previous: "सिगांनि सावगारि",
    next: "उननि सावगारि"
  },
  retryAfter: {
    seconds: { one: "{count} सेकेन्ड", other: "{count} सेकेन्ड" },
    minutes: { one: "प्राय {count} मिनिट", other: "प्राय {count} मिनिट" },
    hours: { one: "प्राय {count} घन्टा", other: "प्राय {count} घन्टा" }
  }
};
