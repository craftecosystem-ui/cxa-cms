import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const ta: Translation<typeof en> = {
  pageHero: {
    coverAlt: "அட்டைப் படம்: {title}"
  },
  breadcrumbs: {
    label: "பக்க வழித்தடம்"
  },
  toolbar: {
    time: "காலம்",
    anyTime: "எந்தக் காலமும்",
    from: "எப்போதிலிருந்து",
    to: "எதுவரை",
    apply: "பயன்படுத்துக",
    filters: "வடிகட்டிகள்"
  },
  resultSummary: {
    none: "காட்டுவதற்கு {plural} எதுவும் இல்லை",
    all: { one: "{total} {noun} காட்டப்படுகிறது", other: "அனைத்து {total} {noun} காட்டப்படுகின்றன" },
    range: "மொத்தம் {total} {noun} — அவற்றில் {first}–{last} காட்டப்படுகின்றன",
    atLeast: "குறைந்தது {count}",
    capOmitted: {
      one: "இந்தப் பட்டியலின் வரம்பு: {cap} {plural}. {left}: பொருந்தும் மேலும் {omitted} முடிவு இங்கே காட்டப்படவில்லை.",
      other: "இந்தப் பட்டியலின் வரம்பு: {cap} {plural}. {left}: பொருந்தும் மேலும் {omitted} முடிவுகள் இங்கே காட்டப்படவில்லை."
    },
    omitted: {
      one: "{left}: பொருந்தும் மேலும் {omitted} முடிவு இங்கே காட்டப்படவில்லை.",
      other: "{left}: பொருந்தும் மேலும் {omitted} முடிவுகள் இங்கே காட்டப்படவில்லை."
    },
    capOnly: "இந்தப் பட்டியலின் வரம்பு: {cap} {plural}. பொருந்தும் மேலும் பல முடிவுகள் உள்ளன; அவை இங்கே காட்டப்படவில்லை.",
    cut: "இந்தப் பட்டியல் இடையிலேயே நிறுத்தப்பட்டது. இங்கே காட்டப்பட்டுள்ளவற்றைவிட அதிகமான {plural} உள்ளன."
  },
  personCard: {
    since: "{from} முதல்",
    until: "{to} வரை",
    interests: "ஆராய்ச்சி ஆர்வங்கள்"
  },
  hero: {
    pictured: "படத்தில்",
    plateAlt: "புகைப்படத் தொகுப்பு: {title}"
  },
  sheets: {
    "Textile-based crafts": "ஜவுளி சார்ந்த கைவினைகள்",
    "Metal crafts": "உலோகக் கைவினைகள்",
    "Stone crafts": "கல் கைவினைகள்",
    "Wood crafts": "மரக் கைவினைகள்",
    "Leather crafts": "தோல் கைவினைகள்",
    "Natural fibre and grass crafts": "இயற்கை நார் மற்றும் புல் கைவினைகள்",
    "Mud-based crafts": "மண் சார்ந்த கைவினைகள்",
    "Paper crafts": "காகிதக் கைவினைகள்",
    "Miscellaneous crafts": "இதர கைவினைகள்",
    Embroidery: "பூத்தையல்",
    "Hand block printing": "கை அச்சுக்கட்டை அச்சிடுதல்",
    "Carpets, rugs and durries": "கம்பளங்கள், விரிப்புகள் மற்றும் ஜமக்காளங்கள்",
    "Other textile-based crafts": "பிற ஜவுளி சார்ந்த கைவினைகள்",
    Silver: "வெள்ளி",
    Gold: "தங்கம்",
    Bronze: "வெண்கலம்",
    Brass: "பித்தளை",
    Iron: "இரும்பு",
    Copper: "செம்பு",
    "Other metal crafts": "பிற உலோகக் கைவினைகள்",
    "Stone carving": "கல் செதுக்குதல்",
    "Stone inlay": "கல் பதிப்பு வேலை",
    "Other stone crafts": "பிற கல் கைவினைகள்",
    "Wooden artwares": "மரக் கலைப்பொருட்கள்",
    "Wood carving": "மரச் செதுக்குதல்",
    "Wood inlay and marquetry": "மரப் பதிப்பு மற்றும் மர ஒட்டுச் சித்திர வேலை",
    "Wood turning and lacquer ware": "மரக் கடைசல் மற்றும் அரக்குப் பொருட்கள்",
    "Wooden furniture": "மரச்சாமான்கள்",
    "Leather footwear": "தோல் காலணிகள்",
    "Other leather articles": "பிற தோல் பொருட்கள்",
    "Natural fibre": "இயற்கை நார்",
    "Cane and bamboo": "பிரம்பு மற்றும் மூங்கில்",
    "Grass work": "புல் வேலை",
    "Leaf, reed and rattan": "இலை, நாணல் மற்றும் பிரம்புக் கொடி",
    "Terracotta and pottery": "சுடுமண் மற்றும் மட்பாண்டங்கள்",
    "Other mud-based crafts": "பிற மண் சார்ந்த கைவினைகள்",
    "Folk painting": "நாட்டுப்புற ஓவியம்",
    Jewellery: "அணிகலன்கள்",
    "Bone, horn and shell": "எலும்பு, கொம்பு மற்றும் சிப்பி",
    "Lac and wax": "அரக்கு மற்றும் மெழுகு",
    "Figurines and toys": "சிறு உருவங்கள் மற்றும் பொம்மைகள்",
    "Musical instruments": "இசைக் கருவிகள்",
    "Glass and beads": "கண்ணாடி மற்றும் மணிகள்"
  },
  craftImages: {
    bandhani: {
      title: "பாந்தனி கட்டுச்சாயம்",
      region: "குஜராத் மற்றும் ராஜஸ்தான்"
    },
    bidriware: {
      title: "பித்ரி பதிப்பு வேலை",
      region: "பிதார், கர்நாடகம்"
    },
    "block-print": {
      title: "கை அச்சுக்கட்டை அச்சிடுதல்",
      region: "பக்ரு மற்றும் சங்கனேர், ராஜஸ்தான்"
    },
    "blue-pottery": {
      title: "நீல மட்பாண்டம்",
      region: "ஜெய்ப்பூர், ராஜஸ்தான்"
    },
    "brass-casting": {
      title: "பித்தளை மற்றும் மணி வெண்கல வேலை",
      region: "மொராதாபாத், உத்தரப்பிரதேசம்"
    },
    channapatna: {
      title: "சென்னப்பட்ணா அரக்குப் பொம்மைகள்",
      region: "சென்னப்பட்ணா, கர்நாடகம்"
    },
    chikankari: {
      title: "சிக்கன்காரி பூத்தையல்",
      region: "லக்னோ, உத்தரப்பிரதேசம்"
    },
    dhokra: {
      title: "தோக்ரா மெழுகு இழப்பு வார்ப்பு",
      region: "பஸ்தர், சட்டீஸ்கர்"
    },
    handloom: {
      title: "கைத்தறி நெசவு",
      region: "காஞ்சிபுரம், தமிழ்நாடு"
    },
    "harappan-carnelian": {
      title: "அரப்பா காலக் கார்னீலியன் மணிகள்",
      region: "சிந்துவெளிப் பணிக்கூடங்கள், ஊர் நகரில் கண்டெடுக்கப்பட்டவை"
    },
    jaali: {
      title: "கல் ஜாலித் திரை",
      region: "ராஜஸ்தான் மற்றும் குஜராத்"
    },
    kalamkari: {
      title: "கலம்காரி கை ஓவியம்",
      region: "ஸ்ரீகாளஹஸ்தி, ஆந்திரப் பிரதேசம்"
    },
    kantha: {
      title: "காந்தா ஓட்டத் தையல்",
      region: "வங்காளம்"
    },
    "khurja-pottery": {
      title: "குர்ஜா மெருகு மட்பாண்டம்",
      region: "குர்ஜா, உத்தரப்பிரதேசம்"
    },
    kolam: {
      title: "கோலம் தரை ஓவியம்",
      region: "தமிழ்நாடு"
    },
    "krishnanagar-clay": {
      title: "கிருஷ்ணாநகர் களிமண் மாதிரிகள்",
      region: "குர்னி, கிருஷ்ணாநகர், மேற்கு வங்காளம்"
    },
    madhubani: {
      title: "மதுபானி ஓவியம்",
      region: "மிதிலை, பீகார்"
    },
    "mahabalipuram-sculpture": {
      title: "கருங்கல் சிற்பப் பணிக்கூடம்",
      region: "மாமல்லபுரம், தமிழ்நாடு"
    },
    "nartiang-monoliths": {
      title: "நார்தியாங் ஒற்றைக்கற்கள்",
      region: "மேற்கு ஜைந்தியா மலை, மேகாலயா"
    },
    "papier-mache": {
      title: "காகிதக்கூழ் எழுதுகோல் பெட்டி",
      region: "காஷ்மீர்"
    },
    pashmina: {
      title: "பஷ்மினா கைநெசவு",
      region: "ஸ்ரீநகர், காஷ்மீர்"
    },
    patola: {
      title: "படோலா இரட்டை இக்கத்",
      region: "பதான், குஜராத்"
    },
    pattachitra: {
      title: "பட்டாச் சித்ரா சுருள் ஓவியம்",
      region: "ரகுராஜ்பூர், ஒடிசா"
    },
    phulkari: {
      title: "பூல்காரி துன்னல் தையல்",
      region: "பஞ்சாப்"
    },
    pichwai: {
      title: "பிச்வாய் கோயில் தொங்கு திரை",
      region: "நாத்துவாரா, ராஜஸ்தான்"
    },
    terracotta: {
      title: "சுடுமண் கோயில் வேலைப்பாடு",
      region: "விஷ்ணுபூர், மேற்கு வங்காளம்"
    },
    thanjavur: {
      title: "தஞ்சாவூர் தங்க முலாம் ஓவியம்",
      region: "தஞ்சாவூர், தமிழ்நாடு"
    },
    warli: {
      title: "வார்லி சுவர் ஓவியம்",
      region: "பால்கர், மகாராஷ்டிரம்"
    },
    "wood-carving": {
      title: "மரச் செதுக்குதல்",
      region: "ஒடிசா"
    },
    zardozi: {
      title: "ஜர்தோசி உலோக இழைப் பூத்தையல்",
      region: "ஹைதராபாத், தெலுங்கானா"
    }
  },
  blocks: {
    researchHeading: "ஆராய்ச்சிப் பகுதிகள்",
    researchEmptyTitle: "இதுவரை காட்டுவதற்கு ஆராய்ச்சிப் பகுதிகள் எதுவும் இல்லை",
    researchEmptyText: "தற்போது காட்டுவதற்கு ஆராய்ச்சிப் பகுதிகள் எதுவும் இல்லை.",
    exploreArea: "இந்தப் பகுதியை ஆராய்க",
    peopleEmptyTitle: "இதுவரை காட்டுவதற்கு {plural} இல்லை",
    peopleEmptyText: "தற்போது காட்டுவதற்கு நபர்கள் யாரும் இல்லை.",
    projectsEmptyStage: "இந்த நிலையில் இன்னும் திட்டங்கள் எதுவும் இல்லை",
    projectsEmpty: "இதுவரை காட்டுவதற்குத் திட்டங்கள் எதுவும் இல்லை",
    projectsEmptyStageText: "தற்போது இந்த நிலையில் காட்டுவதற்குத் திட்டங்கள் எதுவும் இல்லை.",
    projectsEmptyText: "தற்போது காட்டுவதற்குத் திட்டங்கள் எதுவும் இல்லை.",
    newsEmpty: "இதுவரை காட்டுவதற்குச் செய்திகள் எதுவும் இல்லை",
    newsEmptyText: "தற்போது காட்டுவதற்குச் செய்திகள் எதுவும் இல்லை.",
    eventsEmptyPast: "இதுவரை காட்டுவதற்கு முந்தைய நிகழ்வுகள் எதுவும் இல்லை",
    eventsEmptyUpcoming: "தற்போது வரவிருக்கும் நிகழ்வுகள் எதுவும் இல்லை",
    eventsEmptyPastText: "நிகழ்வுகள் நிறைவடைந்ததும் இங்கே இடம்பெறும்.",
    eventsEmptyText: "தற்போது காட்டுவதற்கு நிகழ்வுகள் எதுவும் இல்லை.",
    partnersEmpty: "இதுவரை காட்டுவதற்குக் கூட்டாளர் நிறுவனங்கள் எதுவும் இல்லை",
    partnersEmptyText: "தற்போது காட்டுவதற்குக் கூட்டாளர் நிறுவனங்கள் எதுவும் இல்லை.",
    readMore: "மேலும் வாசிக்க",
    statsSuspended: "இந்த எண்ணிக்கைகள் தற்போது காட்டப்படவில்லை.",
    pictureMissing: "இந்தப் பகுதிக்குத் தேர்ந்தெடுக்கப்பட்ட படம் இப்போது கிடைக்கவில்லை.",
    chapterPictureMissing: "இந்த அத்தியாயத்துக்கு இன்னும் புகைப்படம் தேர்ந்தெடுக்கப்படவில்லை.",
    researchNote: "{matched} ஆராய்ச்சிப் பகுதிகளில் {shown} காட்டப்படுகின்றன.",
    peopleNote: "{plural}: மொத்தம் {matched}; இங்கே காட்டப்படுவது {shown}.",
    partnersNote: "{matched} கூட்டாளர் நிறுவனங்களில் {shown} காட்டப்படுகின்றன.",
    projectsNote: "{matched} திட்டங்களில் {shown} காட்டப்படுகின்றன.",
    newsNote: "{matched} செய்திகளில் {shown} காட்டப்படுகின்றன.",
    eventsNote: "{matched} நிகழ்வுகளில் {shown} காட்டப்படுகின்றன.",
    eventsSplit: "{date} தேதியை எல்லையாகக் கொண்டு பிரிக்கப்பட்டுள்ளது: இனி வரவிருப்பவை, பின்னர் ஏற்கெனவே நடைபெற்றவை.",
    eventsBefore: "{date} தேதிக்கு முன் நிறைவடைந்த நிகழ்வுகள், மிக அண்மையவை முதலில்.",
    eventsFrom: "{date} தேதியிலோ அதற்குப் பின்னரோ இனி வரவிருக்கும் நிகழ்வுகள், மிக விரைவில் நடைபெறுபவை முதலில்.",
    register: "பதிவு செய்க",
    registerFor: "பதிவு செய்க: {title}",
    albumsNote: "{matched} ஆல்பங்களில் {shown} காட்டப்படுகின்றன.",
    picturesNote: "{matched} படங்களில் {shown} காட்டப்படுகின்றன.",
    picturesRail: "{name} — நகர்த்திப் பார்க்கக்கூடிய படங்கள்",
    pictureCount: { one: "{count} படம்", other: "{count} படங்கள்" },
    opensInNewTab: " (புதிய தாவலில் திறக்கும்)",
    linkUnavailable: "இந்த இணைப்பு தற்போது கிடைக்கவில்லை.",
    peopleKinds: {
      all: "நபர்கள்",
      FACULTY: "ஆசிரியர்கள்",
      SCIENTIST: "அறிவியலாளர்கள்",
      RESEARCHER: "ஆராய்ச்சியாளர்கள்",
      STUDENT: "மாணவர்கள்",
      STAFF: "பணியாளர்கள்",
      VISITOR: "வருகையாளர்கள்",
      ALUMNUS: "முன்னாள் உறுப்பினர்கள்",
      DC_HANDICRAFTS: "வளர்ச்சி ஆணையர் (கைவினைப் பொருட்கள்) சுயவிவரங்கள்"
    },
    bannerPictureMissing: "இந்தப் பதாகைக்கு இன்னும் புகைப்படம் தேர்ந்தெடுக்கப்படவில்லை.",
    stagePictureMissing: "இந்த நிலைக்கு இன்னும் புகைப்படம் தேர்ந்தெடுக்கப்படவில்லை.",
    cardPictureMissing: "இந்த அட்டைக்குத் தேர்ந்தெடுக்கப்பட்ட புகைப்படம் இப்போது கிடைக்கவில்லை.",
    railEmpty: "இந்த வரிசையில் இன்னும் அட்டைகள் எதுவும் சேர்க்கப்படவில்லை.",
    railLabel: "{name} — நகர்த்திப் பார்க்கக்கூடிய வரிசை",
    railCardNoTitle: "இந்த அட்டையில் இணைப்பு உள்ளது, ஆனால் தலைப்பு இல்லை; எனவே இது இணைப்பாகக் காட்டப்படவில்லை.",
    mapUnplaced: {
      one: "{count} கைவினை, வரைபடத்தில் காட்டப்படாத ஓர் இடத்தைச் சேர்ந்தது.",
      other: "{count} கைவினைகள், வரைபடத்தில் காட்டப்படாத இடங்களைச் சேர்ந்தவை."
    },
    galleryEmptyAlbums: "இதுவரை காட்டுவதற்கு ஆல்பங்கள் எதுவும் இல்லை",
    galleryEmptyPictures: "இதுவரை காட்டுவதற்குப் படங்கள் எதுவும் இல்லை",
    galleryEmptyAlbumsText: "தற்போது காட்டுவதற்கு ஆல்பங்கள் எதுவும் இல்லை.",
    galleryEmptyPicturesText: "தற்போது காட்டுவதற்குப் படங்கள் எதுவும் இல்லை.",
    downloadsEmptyCategory: "{category}: இன்னும் கோப்புகள் எதுவும் இல்லை",
    downloadsEmpty: "இதுவரை பதிவிறக்குவதற்குக் கோப்புகள் எதுவும் இல்லை",
    downloadsEmptyText: "தற்போது காட்டுவதற்குக் கோப்புகள் எதுவும் இல்லை.",
    publicationsEmptyKind: "{kind}: இதுவரை காட்டுவதற்கு எதுவும் இல்லை",
    publicationsEmpty: "இதுவரை காட்டுவதற்கு வெளியீடுகள் எதுவும் இல்லை",
    publicationsEmptyText: "தற்போது காட்டுவதற்கு வெளியீடுகள் எதுவும் இல்லை.",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "ஆய்விதழ்க் கட்டுரைகள்",
      CONFERENCE_PAPER: "மாநாட்டு ஆய்வுக் கட்டுரைகள்",
      BOOK: "நூல்கள்",
      BOOK_CHAPTER: "நூல் அத்தியாயங்கள்",
      PATENT: "காப்புரிமைகள்",
      DATASET: "தரவுத்தொகுப்புகள்",
      SOFTWARE: "மென்பொருள்",
      PREPRINT: "முன்பதிப்புகள்",
      THESIS: "ஆய்வேடுகள்",
      REPORT: "அறிக்கைகள்",
      FLYER: "துண்டுப்பிரசுரங்கள்",
      BOOKLET: "சிறு கையேடுகள்"
    },
    videoMissing: "இந்தக் காணொளி தற்போது கிடைக்கவில்லை.",
    steps: {
      open: "இப்போது திறந்துள்ளது",
      closed: "மூடப்பட்டது",
      coming: "இன்னும் திறக்கப்படவில்லை",
      closingDate: "இறுதி நாள்:",
      closesIn: "{count} நாட்களில் நிறைவடைகிறது",
      closesTomorrow: "நாளை நிறைவடைகிறது",
      closesToday: "இன்று நிறைவடைகிறது",
      passedYesterday: "இந்தக் காலக்கெடு நேற்று முடிந்தது",
      passedAgo: "இந்தக் காலக்கெடு {count} நாட்களுக்கு முன் முடிந்தது",
      openStep: "இந்தப் படியைத் திறக்க"
    },
    pillars: {
      bases: "உயிர்ப்புள்ள களஞ்சியம்",
      field: "களப் பதிவு",
      systems: "நுண்ணறிவு அடுக்கு"
    },
    pillarLines: {
      bases: "மையம் கொண்டுள்ள ஒவ்வொரு மூலப்பொருளும், நுட்பமும், வடிவமும் — கட்டமைக்கப்பட்டு, தேடக்கூடிய வகையில் வைக்கப்பட்டுள்ளன.",
      field: "களப்பணி கொண்டுவருவது அனைத்தும் — அது வந்த இடம், கைகள், சூழல் ஆகியவற்றுடன் பட்டியலிடப்படுகிறது.",
      systems: "இவை அனைத்தையும் பகுத்தாய்ந்து, பதிவுகளை இணைத்துப் புதிய கேள்விகளுக்கு விடை காணும் அடுக்கு."
    },
    fallbackHeadings: {
      DOWNLOADS: "பதிவிறக்கங்கள்",
      EVENT_SHOWCASE: "நிகழ்வுகள்",
      GALLERY: "படத்தொகுப்பு",
      NEWS_SHOWCASE: "செய்திகள்",
      PARTNER_LOGOS: "கூட்டாளர் நிறுவனங்கள்",
      PEOPLE_SHOWCASE: "நபர்கள்",
      PROJECT_SHOWCASE: "திட்டங்கள்",
      PUBLICATION_LIST: "வெளியீடுகள்",
      FAQ: "கேள்விகளும் பதில்களும்",
      LINK_GRID: "இணைப்புகள்",
      PLATFORM_PILLARS: "தளத்தின் தூண்கள்",
      PROCESS_STEPS: "இது எவ்வாறு உருவாக்கப்படுகிறது",
      STATS: "முக்கிய எண்ணிக்கைகள்",
      TIMELINE: "காலவரிசை",
      HORIZONTAL_RAIL: "அட்டைகளின் வரிசை",
      ACTION_STEPS: "பின்பற்ற வேண்டிய படிகள்",
      FEATURE_GRID: "முக்கிய அம்சங்கள்"
    },
    timelineLabel: "{heading} — காலவரிசை",
    chapterOf: "அத்தியாயம் {index}, மொத்தம் {total}"
  },
  indiaMap: {
    crafts: { one: "{count} கைவினை", other: "{count} கைவினைகள்" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", {name} உட்பட",
    contactSheet: "சிறுபடத் தாள்: {title}"
  },
  video: {
    untitled: "காணொளி",
    frameUntitled: "உட்பொதிக்கப்பட்ட ஊடகம்",
    play: "இயக்குக: ",
    watch: "இந்தக் காணொளியைப் பாருங்கள்",
    loadsFrom: "இதை இயக்கினால், காணொளி இயக்கி {host} தளத்திலிருந்து ஏற்றப்படும்.",
    unavailable: "இந்தக் காணொளி தற்போது கிடைக்கவில்லை.",
    stopDocked: "{title} — நிறுத்தி, மூலையில் உள்ள இயக்கியை மூடுக",
    captions: "வசனங்கள்",
    cannotPlay: "இந்தக் காணொளியை இந்த உலாவியில் இயக்க முடியாது.",
    downloadInstead: "அதற்குப் பதிலாகக் கோப்பைப் பதிவிறக்குக",
    speed: "வேகம்",
    rate: "{rate}×",
    openFile: "காணொளிக் கோப்பைத் திறக்க",
    docked: "இந்தக் காணொளி திரையின் மூலையில் இயங்குகிறது. இதை மீண்டும் இங்கே கொண்டுவர, இந்த இடத்துக்குத் திரும்ப உருட்டுங்கள்."
  },
  richText: {
    callouts: { note: "குறிப்பு", tip: "உதவிக்குறிப்பு", warning: "எச்சரிக்கை", danger: "முக்கியம்" },
    linkToSection: "இந்தப் பிரிவுக்கான இணைப்பு",
    imageMissing: "இந்தப் படம் கிடைக்கவில்லை. அதன் கோப்பு இடம் மாற்றப்பட்டிருக்கலாம் அல்லது நீக்கப்பட்டிருக்கலாம்.",
    table: "அட்டவணை",
    seeFootnote: " — அடிக்குறிப்பு {index} காண்க",
    footnotes: "அடிக்குறிப்புகள்",
    backToFootnote: "உரையில் அடிக்குறிப்பு {index} உள்ள இடத்துக்குத் திரும்புக"
  },
  carousel: {
    turnLeft: "அட்டைகளை இடப்பக்கம் சுழற்றுக",
    turnRight: "அட்டைகளை வலப்பக்கம் சுழற்றுக",
    noPicture: "இந்த அட்டைக்கு இன்னும் புகைப்படம் தேர்ந்தெடுக்கப்படவில்லை."
  },
  select: {
    options: "தேர்வுகள்",
    optionsNamed: "{label}: தேர்வுகள்",
    filter: "தேர்வுகளை வடிகட்டுக",
    filterNamed: "{label}: வடிகட்டுக",
    filterPlaceholder: "வடிகட்டத் தட்டச்சு செய்க",
    noMatches: "பொருத்தம் எதுவும் இல்லை",
    count: "{count} தேர்வுகள்",
    matching: "{total} தேர்வுகளில் {count}, “{query}” என்பதுடன் பொருந்துகின்றன",
    capped: "மொத்தம் {total}; முதல் {shown} காட்டப்படுகின்றன. பட்டியலைச் சுருக்கத் தொடர்ந்து தட்டச்சு செய்யுங்கள்.",
    clearSearch: "தேடலை அழிக்க"
  },
  tagList: {
    more: "+{count} மேலும்"
  },
  listing: {
    pages: "பக்கங்கள்",
    previous: "முந்தையது",
    next: "அடுத்தது",
    page: "பக்கம் {page}"
  },
  share: {
    heading: "பகிர்க",
    on: "{name} தளத்தில் பகிர்க (புதிய தாவலில் திறக்கும்)",
    email: "மின்னஞ்சல் மூலம் பகிர்க",
    copy: "இணைப்பை நகலெடுக்க",
    copied: "இணைப்பு நகலெடுக்கப்பட்டது",
    copyFailed: "இணைப்பை நகலெடுக்க முடியவில்லை",
    copyFailedText: "முகவரிப் பட்டையிலிருந்து அதை நகலெடுங்கள்: {url}",
    native: "ஒரு செயலி மூலம் பகிர்க"
  },
  lightbox: {
    viewer: "புகைப்படக் காட்சி",
    viewerOf: "{label}: புகைப்படக் காட்சி",
    position: "{n}, மொத்தம் {count}",
    announce: "புகைப்படம் {n}, மொத்தம் {count}",
    close: "மூடுக",
    previous: "முந்தைய புகைப்படம்",
    next: "அடுத்த புகைப்படம்"
  },
  retryAfter: {
    seconds: { one: "{count} வினாடி", other: "{count} வினாடிகள்" },
    minutes: { one: "சுமார் {count} நிமிடம்", other: "சுமார் {count} நிமிடங்கள்" },
    hours: { one: "சுமார் {count} மணி நேரம்", other: "சுமார் {count} மணி நேரம்" }
  }
};
