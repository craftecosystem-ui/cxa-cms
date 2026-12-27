import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const sd: Translation<typeof en> = {
  pageHero: {
    coverAlt: "{title} جي سرورق تصوير"
  },
  breadcrumbs: {
    label: "صفحن جو رستو"
  },
  toolbar: {
    time: "وقت",
    anyTime: "ڪو به وقت",
    from: "ڪڏهن کان",
    to: "ڪڏهن تائين",
    apply: "لاڳو ڪريو",
    filters: "فلٽر"
  },
  resultSummary: {
    none: "ڏيکارڻ لاءِ هڪ به {singular} ناهي",
    all: { one: "ڏيکاريل: {total} {noun}", other: "ڏيکاريل: سڀ {total} {noun}" },
    range: "{noun}: ڪل {total} مان ⁦{first}–{last}⁩ ڏيکاريل",
    atLeast: "گھٽ ۾ گھٽ {count}",
    capOmitted: {
      one: "هن فهرست جي حد: {cap} {plural}. {left}: {omitted} ٻيو ملندڙ نتيجو ڏيکاريل ناهي.",
      other: "هن فهرست جي حد: {cap} {plural}. {left}: {omitted} ٻيا ملندڙ نتيجا ڏيکاريل ناهن."
    },
    omitted: {
      one: "{left}: {omitted} ٻيو ملندڙ نتيجو ڏيکاريل ناهي.",
      other: "{left}: {omitted} ٻيا ملندڙ نتيجا ڏيکاريل ناهن."
    },
    capOnly: "هن فهرست جي حد: {cap} {plural}. ٻيا ملندڙ نتيجا به آهن جيڪي ڏيکاريل ناهن.",
    cut: "هيءَ فهرست اڌ ۾ ڪٽجي وئي. هتي ڏيکاريل کان وڌيڪ {plural} موجود آهن."
  },
  personCard: {
    since: "{from} کان",
    until: "{to} تائين",
    interests: "تحقيقي دلچسپيون"
  },
  hero: {
    pictured: "تصوير ۾",
    plateAlt: "{title} جي تصويرن جو مجموعو"
  },
  sheets: {
    "Textile-based crafts": "ڪپڙي تي ٻڌل دستڪاريون",
    "Metal crafts": "ڌاتوءَ جون دستڪاريون",
    "Stone crafts": "پٿر جون دستڪاريون",
    "Wood crafts": "ڪاٺ جون دستڪاريون",
    "Leather crafts": "چمڙي جون دستڪاريون",
    "Natural fibre and grass crafts": "قدرتي ريشي ۽ گاهه جون دستڪاريون",
    "Mud-based crafts": "مٽيءَ تي ٻڌل دستڪاريون",
    "Paper crafts": "ڪاغذ جون دستڪاريون",
    "Miscellaneous crafts": "متفرق دستڪاريون",
    Embroidery: "ڀرت",
    "Hand block printing": "هٿ سان ٺپي جي ڇپائي",
    "Carpets, rugs and durries": "قالين، غاليچا ۽ دريون",
    "Other textile-based crafts": "ڪپڙي تي ٻڌل ٻيون دستڪاريون",
    Silver: "چاندي",
    Gold: "سون",
    Bronze: "ڪانسي",
    Brass: "پيتل",
    Iron: "لوهه",
    Copper: "ٽامو",
    "Other metal crafts": "ڌاتوءَ جون ٻيون دستڪاريون",
    "Stone carving": "پٿر تراشي",
    "Stone inlay": "پٿر جي جڙاوت",
    "Other stone crafts": "پٿر جون ٻيون دستڪاريون",
    "Wooden artwares": "ڪاٺ جون فني شيون",
    "Wood carving": "ڪاٺ جي نقاشي",
    "Wood inlay and marquetry": "ڪاٺ جي جڙاوت ۽ مارڪيٽري",
    "Wood turning and lacquer ware": "ڪاٺ جي خراد ۽ جنڊي جو ڪم",
    "Wooden furniture": "ڪاٺ جو فرنيچر",
    "Leather footwear": "چمڙي جا جوتا",
    "Other leather articles": "چمڙي جون ٻيون شيون",
    "Natural fibre": "قدرتي ريشو",
    "Cane and bamboo": "بيد ۽ بانس",
    "Grass work": "گاهه جو ڪم",
    "Leaf, reed and rattan": "پن، ڪانا ۽ رتن",
    "Terracotta and pottery": "ٽيراڪوٽا ۽ ڪنڀاري ڪم",
    "Other mud-based crafts": "مٽيءَ تي ٻڌل ٻيون دستڪاريون",
    "Folk painting": "لوڪ مصوري",
    Jewellery: "زيور",
    "Bone, horn and shell": "هڏي، سڱ ۽ سپ",
    "Lac and wax": "لاک ۽ موم",
    "Figurines and toys": "مورتيون ۽ رانديڪا",
    "Musical instruments": "ساز",
    "Glass and beads": "شيشو ۽ موتي"
  },
  craftImages: {
    bandhani: {
      title: "ٻانڌڻي، ٻڌي ڪيل رنگائي",
      region: "گجرات ۽ راجسٿان"
    },
    bidriware: {
      title: "بدري جڙاوت",
      region: "بيدر، ڪرناٽڪ"
    },
    "block-print": {
      title: "هٿ سان ٺپي جي ڇپائي",
      region: "بگرو ۽ سانگانير، راجسٿان"
    },
    "blue-pottery": {
      title: "نيرو ڪنڀاري ڪم",
      region: "جئپور، راجسٿان"
    },
    "brass-casting": {
      title: "پيتل ۽ گھنڊ ڌاتوءَ جو ڪم",
      region: "مرادآباد، اتر پرديش"
    },
    channapatna: {
      title: "چناپٽنا جا جنڊي وارا رانديڪا",
      region: "چناپٽنا، ڪرناٽڪ"
    },
    chikankari: {
      title: "چڪن ڪاري ڀرت",
      region: "لکنئو، اتر پرديش"
    },
    dhokra: {
      title: "ڍوڪرا، موم جي سانچي سان ڍلائي",
      region: "بستار، ڇتيسڳڙهه"
    },
    handloom: {
      title: "هٿ کڏيءَ جي اڻت",
      region: "ڪانچيپورم، تامل ناڊو"
    },
    "harappan-carnelian": {
      title: "هڙپا جا ڪارنيلين موتي",
      region: "سنڌو ماٿريءَ جي سڀيتا جا ڪارخانا، اُر ۾ مليل"
    },
    jaali: {
      title: "پٿر جي ڄاريءَ جو پردو",
      region: "راجسٿان ۽ گجرات"
    },
    kalamkari: {
      title: "قلمڪاري، هٿ سان مصوري",
      region: "سري ڪالهستي، آنڌر پرديش"
    },
    kantha: {
      title: "ڪانٿا جو سادو ٽوپو",
      region: "بنگال"
    },
    "khurja-pottery": {
      title: "کرجا جو گليز وارو ڪنڀاري ڪم",
      region: "کرجا، اتر پرديش"
    },
    kolam: {
      title: "ڪولم، فرش تي ٺهيل خاڪو",
      region: "تامل ناڊو"
    },
    "krishnanagar-clay": {
      title: "ڪرشن نگر جا مٽيءَ جا مجسما",
      region: "گھورڻي، ڪرشن نگر، اولهه بنگال"
    },
    madhubani: {
      title: "مڌوبني مصوري",
      region: "مٿلا، بهار"
    },
    "mahabalipuram-sculpture": {
      title: "گرينائيٽ جي مجسمه سازيءَ جو ڪارخانو",
      region: "مهابليپورم، تامل ناڊو"
    },
    "nartiang-monoliths": {
      title: "نارتيانگ جون پٿر جون يادگارون",
      region: "اولهه جينتيا هلز، ميگھاليه"
    },
    "papier-mache": {
      title: "پيپر ماشي جو قلمدان",
      region: "ڪشمير"
    },
    pashmina: {
      title: "پشمينا جي هٿ سان اڻت",
      region: "سرينگر، ڪشمير"
    },
    patola: {
      title: "پٽولا ٻٽو اڪت",
      region: "پاٽڻ، گجرات"
    },
    pattachitra: {
      title: "پٽچتر، طومار تي مصوري",
      region: "رگھوراجپور، اوڙيشا"
    },
    phulkari: {
      title: "ڦلڪاريءَ جو رفو ٽوپو",
      region: "پنجاب"
    },
    pichwai: {
      title: "پڇوائي، مندر جو پردو",
      region: "ناٿدوارا، راجسٿان"
    },
    terracotta: {
      title: "مندرن جو ٽيراڪوٽا ڪم",
      region: "بشنوپور، اولهه بنگال"
    },
    thanjavur: {
      title: "تنجاور جي سون جي ورق واري مصوري",
      region: "تنجاور، تامل ناڊو"
    },
    warli: {
      title: "وارلي، ڀتين تي مصوري",
      region: "پالگھر، مهاراشٽرا"
    },
    "wood-carving": {
      title: "ڪاٺ جي نقاشي",
      region: "اوڙيشا"
    },
    zardozi: {
      title: "زردوزي، ڌاتوءَ جي ڀرت",
      region: "حيدرآباد، تيلنگانا"
    }
  },
  blocks: {
    researchHeading: "تحقيقي ميدان",
    researchEmptyTitle: "اڃا ڏيکارڻ لاءِ ڪو به تحقيقي ميدان ناهي",
    researchEmptyText: "هن وقت ڏيکارڻ لاءِ ڪو به تحقيقي ميدان ناهي.",
    exploreArea: "هي ميدان ڏسو",
    peopleEmptyTitle: "اڃا ڏيکارڻ لاءِ ڪي به {plural} ناهن",
    peopleEmptyText: "هن وقت ڏيکارڻ لاءِ ڪو به ماڻهو ناهي.",
    projectsEmptyStage: "هن مرحلي تي اڃا ڪو به منصوبو ناهي",
    projectsEmpty: "اڃا ڏيکارڻ لاءِ ڪو به منصوبو ناهي",
    projectsEmptyStageText: "هن وقت هن مرحلي تي ڏيکارڻ لاءِ ڪو به منصوبو ناهي.",
    projectsEmptyText: "هن وقت ڏيکارڻ لاءِ ڪو به منصوبو ناهي.",
    newsEmpty: "اڃا ڏيکارڻ لاءِ ڪا به خبر ناهي",
    newsEmptyText: "هن وقت ڏيکارڻ لاءِ ڪا به خبر ناهي.",
    eventsEmptyPast: "اڃا ڏيکارڻ لاءِ ڪا به گذريل تقريب ناهي",
    eventsEmptyUpcoming: "هن وقت ڪا به ايندڙ تقريب ناهي",
    eventsEmptyPastText: "تقريبون ختم ٿيڻ کان پوءِ هتي اچي وينديون آهن.",
    eventsEmptyText: "هن وقت ڏيکارڻ لاءِ ڪا به تقريب ناهي.",
    partnersEmpty: "اڃا ڏيکارڻ لاءِ ڪو به ڀائيوار ناهي",
    partnersEmptyText: "هن وقت ڏيکارڻ لاءِ ڪو به ڀائيوار ناهي.",
    readMore: "وڌيڪ پڙهو",
    statsSuspended: "هي انگ هن وقت ڏيکاريا نٿا وڃن.",
    pictureMissing: "هن حصي لاءِ چونڊيل تصوير هاڻي موجود ناهي.",
    chapterPictureMissing: "هن باب لاءِ اڃا ڪا به تصوير چونڊي نه وئي آهي.",
    researchNote: "{matched} تحقيقي ميدانن مان {shown} ڏيکاريا پيا وڃن.",
    peopleNote: "{plural}: ڪل {matched} مان {shown} ڏيکاريا پيا وڃن.",
    partnersNote: "{matched} ڀائيوارن مان {shown} ڏيکاريا پيا وڃن.",
    projectsNote: "{matched} منصوبن مان {shown} ڏيکاريا پيا وڃن.",
    newsNote: "{matched} خبرن مان {shown} ڏيکاريون پيون وڃن.",
    eventsNote: "{matched} تقريبن مان {shown} ڏيکاريون پيون وڃن.",
    eventsSplit: "{date} تي ٻن حصن ۾ ورهايل: ايندڙ تقريبون پهرين، پوءِ گذريل تقريبون.",
    eventsBefore: "{date} کان اڳ ختم ٿيل تقريبون، سڀ کان تازيون پهرين.",
    eventsFrom: "{date} تي يا ان کان پوءِ ايندڙ تقريبون، سڀ کان ويجھيون پهرين.",
    register: "رجسٽريشن ڪريو",
    registerFor: "رجسٽريشن ڪريو: {title}",
    albumsNote: "{matched} البمن مان {shown} ڏيکاريا پيا وڃن.",
    picturesNote: "{matched} تصويرن مان {shown} ڏيکاريون پيون وڃن.",
    picturesRail: "{name} — اسڪرول ٿيندڙ تصويرون",
    pictureCount: { one: "{count} تصوير", other: "{count} تصويرون" },
    opensInNewTab: " (نئين ٽيب ۾ کلندو)",
    linkUnavailable: "هيءَ لنڪ هن وقت موجود ناهي.",
    peopleKinds: {
      all: "ماڻهو",
      FACULTY: "تدريسي عملي جا ميمبر",
      SCIENTIST: "سائنسدان",
      RESEARCHER: "محقق",
      STUDENT: "شاگرد",
      STAFF: "عملو",
      VISITOR: "مهمان",
      ALUMNUS: "اڳوڻا ميمبر",
      DC_HANDICRAFTS: "ترقياتي ڪمشنر (دستڪاري) جا پروفائل"
    },
    bannerPictureMissing: "هن بينر لاءِ اڃا ڪا به تصوير چونڊي نه وئي آهي.",
    stagePictureMissing: "هن مرحلي لاءِ اڃا ڪا به تصوير چونڊي نه وئي آهي.",
    cardPictureMissing: "هن ڪارڊ لاءِ چونڊيل تصوير هاڻي موجود ناهي.",
    railEmpty: "هن قطار ۾ اڃا ڪو به ڪارڊ شامل نه ڪيو ويو آهي.",
    railLabel: "{name} — اسڪرول ٿيندڙ قطار",
    railCardNoTitle: "هن ڪارڊ ۾ لنڪ آهي پر عنوان ناهي، ان ڪري اهو لنڪ ڪارڊ طور نه ڏيکاريو ويو آهي.",
    mapUnplaced: {
      one: "{count} دستڪاري اهڙي جاءِ جي آهي جيڪا نقشي تي ڏيکاريل ناهي.",
      other: "{count} دستڪاريون اهڙين جاين جون آهن جيڪي نقشي تي ڏيکاريل ناهن."
    },
    galleryEmptyAlbums: "اڃا ڏيکارڻ لاءِ ڪو به البم ناهي",
    galleryEmptyPictures: "اڃا ڏيکارڻ لاءِ ڪا به تصوير ناهي",
    galleryEmptyAlbumsText: "هن وقت ڏيکارڻ لاءِ ڪو به البم ناهي.",
    galleryEmptyPicturesText: "هن وقت ڏيکارڻ لاءِ ڪا به تصوير ناهي.",
    downloadsEmptyCategory: "{category} ۾ اڃا ڪا به فائل ناهي",
    downloadsEmpty: "اڃا ڊائون لوڊ ڪرڻ لاءِ ڪا به فائل ناهي",
    downloadsEmptyText: "هن وقت ڏيکارڻ لاءِ ڪا به فائل ناهي.",
    publicationsEmptyKind: "اڃا ڏيکارڻ لاءِ ڪي به {kind} ناهن",
    publicationsEmpty: "اڃا ڏيکارڻ لاءِ ڪا به اشاعت ناهي",
    publicationsEmptyText: "هن وقت ڏيکارڻ لاءِ ڪا به اشاعت ناهي.",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "جرنل جا مضمون",
      CONFERENCE_PAPER: "ڪانفرنس پيپر",
      BOOK: "ڪتاب",
      BOOK_CHAPTER: "ڪتابن جا باب",
      PATENT: "پيٽنٽ",
      DATASET: "ڊيٽا سيٽ",
      SOFTWARE: "سافٽ ويئر",
      PREPRINT: "پري پرنٽ",
      THESIS: "مقالا",
      REPORT: "رپورٽون",
      FLYER: "فلائر",
      BOOKLET: "ڪتابڙا"
    },
    videoMissing: "هيءَ وڊيو هن وقت موجود ناهي.",
    steps: {
      open: "هاڻي کليل",
      closed: "بند",
      coming: "اڃا کليل ناهي",
      closingDate: "آخري تاريخ:",
      closesIn: "{count} ڏينهن ۾ بند ٿيندو",
      closesTomorrow: "سڀاڻي بند ٿيندو",
      closesToday: "اڄ بند ٿيندو",
      passedYesterday: "هيءَ آخري تاريخ ڪالهه گذري وئي",
      passedAgo: "هيءَ آخري تاريخ {count} ڏينهن اڳ گذري وئي",
      openStep: "هي مرحلو کوليو"
    },
    pillars: {
      bases: "جيئرو ذخيرو",
      field: "ميداني رڪارڊ",
      systems: "ذهانت جي پرت"
    },
    pillarLines: {
      bases: "مرڪز وٽ موجود هر مواد، ٽيڪنڪ ۽ نمونو، ترتيب سان ۽ ڳولڻ لائق صورت ۾ محفوظ.",
      field: "ميداني ڪم جيڪو ڪجھ گڏ ڪري آڻي ٿو — ان جاءِ، انهن هٿن ۽ ان حوالي سميت درج، جتان اهو آيو.",
      systems: "اها پرت جيڪا سڄي ذخيري تي غور ڪري ٿي، ۽ نون سوالن جا جواب ڏيڻ لاءِ رڪارڊن کي ڳنڍي ٿي."
    },
    fallbackHeadings: {
      DOWNLOADS: "ڊائون لوڊ",
      EVENT_SHOWCASE: "تقريبون",
      GALLERY: "گيلري",
      NEWS_SHOWCASE: "خبرون",
      PARTNER_LOGOS: "ڀائيوار",
      PEOPLE_SHOWCASE: "ماڻهو",
      PROJECT_SHOWCASE: "منصوبا",
      PUBLICATION_LIST: "اشاعتون",
      FAQ: "سوال ۽ جواب",
      LINK_GRID: "لنڪون",
      PLATFORM_PILLARS: "پليٽ فارم جا ٿنڀا",
      PROCESS_STEPS: "اهو ڪيئن ٺهي ٿو",
      STATS: "اهم انگ اکر",
      TIMELINE: "ٽائيم لائن",
      HORIZONTAL_RAIL: "ڪارڊن جي قطار",
      ACTION_STEPS: "عمل جا قدم",
      FEATURE_GRID: "اهم خاصيتون"
    },
    timelineLabel: "{heading} — ٽائيم لائن",
    chapterOf: "ڪل {total} مان باب {index}"
  },
  indiaMap: {
    crafts: { one: "{count} دستڪاري", other: "{count} دستڪاريون" },
    place: "{ordinal}، {name}، {crafts}",
    including: "، {name} سميت",
    contactSheet: "ڪانٽيڪٽ شيٽ: {title}"
  },
  video: {
    untitled: "وڊيو",
    frameUntitled: "شامل ڪيل ميڊيا",
    play: "هلايو: ",
    watch: "هيءَ وڊيو ڏسو",
    loadsFrom: "هن کي هلائڻ سان پليئر {host} تان لوڊ ٿيندو.",
    unavailable: "هيءَ وڊيو هن وقت موجود ناهي.",
    stopDocked: "{title} بند ڪريو ۽ ڪنڊ وارو پليئر بند ڪريو",
    captions: "ڪيپشن",
    cannotPlay: "هيءَ وڊيو هن برائوزر ۾ هلي نٿي سگھي.",
    downloadInstead: "ان بدران فائل ڊائون لوڊ ڪريو",
    speed: "رفتار",
    rate: "{rate}×",
    openFile: "وڊيو فائل کوليو",
    docked: "هيءَ وڊيو اسڪرين جي ڪنڊ ۾ هلي رهي آهي. ان کي هتي واپس آڻڻ لاءِ واپس اسڪرول ڪريو."
  },
  richText: {
    callouts: { note: "نوٽ", tip: "صلاح", warning: "خبرداري", danger: "اهم" },
    linkToSection: "هن حصي جي لنڪ",
    imageMissing: "هيءَ تصوير موجود ناهي. ٿي سگھي ٿو ته ان جي فائل منتقل يا ختم ڪئي وئي هجي.",
    table: "جدول",
    seeFootnote: " — حاشيو {index} ڏسو",
    footnotes: "حاشيا",
    backToFootnote: "متن ۾ حاشيي {index} ڏانهن واپس"
  },
  carousel: {
    turnLeft: "ڪيروسل کي کاٻي پاسي ڦيرايو",
    turnRight: "ڪيروسل کي ساڄي پاسي ڦيرايو",
    noPicture: "هن ڪارڊ لاءِ ڪا به تصوير چونڊي نه وئي آهي."
  },
  select: {
    options: "اختيار",
    optionsNamed: "{label}: اختيار",
    filter: "اختيار فلٽر ڪريو",
    filterNamed: "{label} فلٽر ڪريو",
    filterPlaceholder: "فلٽر ڪرڻ لاءِ ٽائيپ ڪريو",
    noMatches: "ڪجھ به نه مليو",
    count: "{count} اختيار",
    matching: "{total} مان {count} اختيار “{query}” سان ملن ٿا",
    capped: "{total} مان پهريان {shown} ڏيکاريل آهن. فهرست محدود ڪرڻ لاءِ ٽائيپ ڪندا رهو.",
    clearSearch: "ڳولا صاف ڪريو"
  },
  tagList: {
    more: "⁦+{count}⁩ وڌيڪ"
  },
  listing: {
    pages: "صفحا",
    previous: "پويون",
    next: "اڳيون",
    page: "صفحو {page}"
  },
  share: {
    heading: "ونڊيو",
    on: "{name} تي ونڊيو (نئين ٽيب ۾ کلندو)",
    email: "اي ميل وسيلي ونڊيو",
    copy: "لنڪ ڪاپي ڪريو",
    copied: "لنڪ ڪاپي ٿي وئي",
    copyFailed: "لنڪ ڪاپي نه ٿي سگھي",
    copyFailedText: "ان کي ايڊريس بار مان ڪاپي ڪريو: {url}",
    native: "ڪنهن ايپ وسيلي ونڊيو"
  },
  lightbox: {
    viewer: "پوري اسڪرين تي تصويرون",
    viewerOf: "{label}: پوري اسڪرين تي تصويرون",
    position: "{count} مان {n}",
    announce: "ڪل {count} مان تصوير {n}",
    close: "بند ڪريو",
    previous: "پوئين تصوير",
    next: "اڳين تصوير"
  },
  retryAfter: {
    seconds: { one: "{count} سيڪنڊ", other: "{count} سيڪنڊن" },
    minutes: { one: "لڳ ڀڳ {count} منٽ", other: "لڳ ڀڳ {count} منٽن" },
    hours: { one: "لڳ ڀڳ {count} ڪلاڪ", other: "لڳ ڀڳ {count} ڪلاڪن" }
  }
};
