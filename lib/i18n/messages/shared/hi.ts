import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const hi: Translation<typeof en> = {
  pageHero: {
    coverAlt: "आवरण चित्र: {title}"
  },
  breadcrumbs: {
    label: "पथ-सूचक"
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
    until: "{to} तक"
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
    "Hand block printing": "हाथ ठप्पा छपाई",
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
    "Wood turning and lacquer ware": "खराद काष्ठ कार्य और लाख के बर्तन",
    "Wooden furniture": "लकड़ी का फ़र्नीचर",
    "Leather footwear": "चमड़े के जूते-चप्पल",
    "Other leather articles": "चमड़े की अन्य वस्तुएँ",
    "Natural fibre": "प्राकृतिक रेशा",
    "Cane and bamboo": "बेंत और बाँस",
    "Grass work": "घास का काम",
    "Leaf, reed and rattan": "पत्ता, सरकंडा और रतन",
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
    galleryEmptyPictures: "अभी दिखाने के लिए कोई चित्र नहीं है",
    galleryEmptyAlbumsText: "इस समय दिखाने के लिए कोई एल्बम नहीं है।",
    galleryEmptyPicturesText: "इस समय दिखाने के लिए कोई चित्र नहीं है।",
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
    }
  }
};
