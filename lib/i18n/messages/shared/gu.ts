import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const gu: Translation<typeof en> = {
  pageHero: {
    coverAlt: "આવરણ ચિત્ર: {title}"
  },
  breadcrumbs: {
    label: "પથદર્શક"
  },
  resultSummary: {
    none: "બતાવવા માટે કોઈ {singular} નથી",
    all: { one: "{total} {noun} દર્શાવેલ છે", other: "તમામ {total} {noun} દર્શાવેલ છે" },
    range: "{noun}: કુલ {total}માંથી {first}–{last} દર્શાવેલ છે",
    atLeast: "ઓછામાં ઓછા {count}",
    capOmitted: {
      one: "આ સૂચિની મર્યાદા: {cap} {plural}. {left}: વધુ {omitted} પરિણામ તેમાં સમાવેલ નથી.",
      other: "આ સૂચિની મર્યાદા: {cap} {plural}. {left}: વધુ {omitted} પરિણામો તેમાં સમાવેલ નથી."
    },
    omitted: {
      one: "{left}: વધુ {omitted} પરિણામ તેમાં સમાવેલ નથી.",
      other: "{left}: વધુ {omitted} પરિણામો તેમાં સમાવેલ નથી."
    },
    capOnly: "આ સૂચિની મર્યાદા: {cap} {plural}. શોધ સાથે મેળ ખાતાં વધુ પરિણામો પણ છે, જે તેમાં સમાવેલ નથી.",
    cut: "આ સૂચિ વચ્ચેથી જ અટકાવી દેવાઈ છે. અહીં દર્શાવેલ છે તેના કરતાં વધુ {plural} ઉપલબ્ધ છે."
  },
  personCard: {
    since: "{from}થી",
    until: "{to} સુધી",
    interests: "સંશોધન રસના વિષયો"
  },
  hero: {
    pictured: "ચિત્રમાં",
    plateAlt: "તસવીરોનો સંગ્રહ: {title}"
  },
  sheets: {
    "Textile-based crafts": "વસ્ત્ર આધારિત હસ્તકલાઓ",
    "Metal crafts": "ધાતુ હસ્તકલાઓ",
    "Stone crafts": "પથ્થર હસ્તકલાઓ",
    "Wood crafts": "કાષ્ઠ હસ્તકલાઓ",
    "Leather crafts": "ચર્મ હસ્તકલાઓ",
    "Natural fibre and grass crafts": "કુદરતી રેસા અને ઘાસની હસ્તકલાઓ",
    "Mud-based crafts": "માટી આધારિત હસ્તકલાઓ",
    "Paper crafts": "કાગળ હસ્તકલાઓ",
    "Miscellaneous crafts": "વિવિધ હસ્તકલાઓ",
    Embroidery: "ભરતકામ",
    "Hand block printing": "હાથ બીબાં છાપકામ",
    "Carpets, rugs and durries": "ગાલીચા, શેતરંજી અને દરી",
    "Other textile-based crafts": "અન્ય વસ્ત્ર આધારિત હસ્તકલાઓ",
    Silver: "ચાંદી",
    Gold: "સોનું",
    Bronze: "કાંસું",
    Brass: "પિત્તળ",
    Iron: "લોખંડ",
    Copper: "તાંબું",
    "Other metal crafts": "અન્ય ધાતુ હસ્તકલાઓ",
    "Stone carving": "પથ્થર પર કોતરણી",
    "Stone inlay": "પથ્થર જડતરકામ",
    "Other stone crafts": "અન્ય પથ્થર હસ્તકલાઓ",
    "Wooden artwares": "લાકડાની કલાકૃતિઓ",
    "Wood carving": "કાષ્ઠ કોતરણી",
    "Wood inlay and marquetry": "કાષ્ઠ જડતરકામ અને માર્કેટ્રી",
    "Wood turning and lacquer ware": "ખરાદીકામ અને લાખની વસ્તુઓ",
    "Wooden furniture": "લાકડાનું ફર્નિચર",
    "Leather footwear": "ચામડાનાં પગરખાં",
    "Other leather articles": "ચામડાની અન્ય વસ્તુઓ",
    "Natural fibre": "કુદરતી રેસા",
    "Cane and bamboo": "નેતર અને વાંસ",
    "Grass work": "ઘાસકામ",
    "Leaf, reed and rattan": "પાન, બરુ અને નેતર",
    "Terracotta and pottery": "ટેરાકોટા અને માટીકામ",
    "Other mud-based crafts": "અન્ય માટી આધારિત હસ્તકલાઓ",
    "Folk painting": "લોક ચિત્રકળા",
    Jewellery: "ઘરેણાં",
    "Bone, horn and shell": "હાડકું, શિંગડું અને છીપ",
    "Lac and wax": "લાખ અને મીણ",
    "Figurines and toys": "પૂતળાં અને રમકડાં",
    "Musical instruments": "વાદ્યો",
    "Glass and beads": "કાચ અને મણકા"
  },
  blocks: {
    researchHeading: "સંશોધન ક્ષેત્રો",
    researchEmptyTitle: "હજી બતાવવા માટે કોઈ સંશોધન ક્ષેત્ર નથી",
    researchEmptyText: "અત્યારે બતાવવા માટે કોઈ સંશોધન ક્ષેત્ર નથી.",
    exploreArea: "આ ક્ષેત્ર જુઓ",
    peopleEmptyTitle: "હજી બતાવવા માટે કોઈ {plural} નથી",
    peopleEmptyText: "અત્યારે બતાવવા માટે કોઈ વ્યક્તિ નથી.",
    projectsEmptyStage: "આ તબક્કે હજી કોઈ પરિયોજના નથી",
    projectsEmpty: "હજી બતાવવા માટે કોઈ પરિયોજના નથી",
    projectsEmptyStageText: "અત્યારે આ તબક્કાની બતાવવા લાયક કોઈ પરિયોજના નથી.",
    projectsEmptyText: "અત્યારે બતાવવા માટે કોઈ પરિયોજના નથી.",
    newsEmpty: "હજી બતાવવા માટે કોઈ સમાચાર નથી",
    newsEmptyText: "અત્યારે બતાવવા માટે કોઈ સમાચાર નથી.",
    eventsEmptyPast: "હજી બતાવવા માટે કોઈ પાછલો કાર્યક્રમ નથી",
    eventsEmptyUpcoming: "અત્યારે કોઈ આગામી કાર્યક્રમ નથી",
    eventsEmptyPastText: "કાર્યક્રમો પૂરા થયા પછી અહીં આવે છે.",
    eventsEmptyText: "અત્યારે બતાવવા માટે કોઈ કાર્યક્રમ નથી.",
    partnersEmpty: "હજી બતાવવા માટે કોઈ ભાગીદાર સંસ્થા નથી",
    partnersEmptyText: "અત્યારે બતાવવા માટે કોઈ ભાગીદાર સંસ્થા નથી.",
    readMore: "વધુ વાંચો",
    statsSuspended: "આ આંકડા હાલ દર્શાવવામાં આવતા નથી.",
    pictureMissing: "આ અંશ માટે પસંદ કરેલું ચિત્ર હવે ઉપલબ્ધ નથી.",
    chapterPictureMissing: "આ પ્રકરણ માટે હજી કોઈ તસવીર પસંદ કરવામાં આવી નથી.",
    researchNote: "{matched} સંશોધન ક્ષેત્રોમાંથી {shown} અહીં દર્શાવેલ છે.",
    peopleNote: "{plural}: કુલ {matched}માંથી {shown} અહીં દર્શાવેલ છે.",
    partnersNote: "{matched} ભાગીદાર સંસ્થાઓમાંથી {shown} અહીં દર્શાવેલ છે.",
    opensInNewTab: " (નવા ટેબમાં ખૂલે છે)",
    linkUnavailable: "આ લિંક અત્યારે ઉપલબ્ધ નથી.",
    peopleKinds: {
      all: "લોકો",
      FACULTY: "અધ્યાપકો",
      SCIENTIST: "વૈજ્ઞાનિકો",
      RESEARCHER: "સંશોધકો",
      STUDENT: "વિદ્યાર્થીઓ",
      STAFF: "કર્મચારીઓ",
      VISITOR: "મુલાકાતીઓ",
      ALUMNUS: "પૂર્વ સભ્યો",
      DC_HANDICRAFTS: "ડેવલપમેન્ટ કમિશનર (હસ્તકલા) પ્રોફાઇલ"
    },
    bannerPictureMissing: "આ પટ્ટી માટે હજી કોઈ તસવીર પસંદ કરવામાં આવી નથી.",
    stagePictureMissing: "આ તબક્કા માટે હજી કોઈ તસવીર પસંદ કરવામાં આવી નથી.",
    cardPictureMissing: "આ કાર્ડ માટે પસંદ કરેલી તસવીર હવે ઉપલબ્ધ નથી.",
    railEmpty: "આ હારમાં હજી કોઈ કાર્ડ ઉમેરવામાં આવ્યું નથી.",
    railLabel: "{name} — ખસેડી શકાય તેવી હાર",
    railCardNoTitle: "આ કાર્ડમાં લિંક છે, પણ શીર્ષક નથી, તેથી તેને લિંક તરીકે દર્શાવાયું નથી.",
    mapUnplaced: {
      one: "{count} હસ્તકલા એવા સ્થળની છે, જે નકશા પર દર્શાવેલ નથી.",
      other: "{count} હસ્તકલાઓ એવાં સ્થળોની છે, જે નકશા પર દર્શાવેલ નથી."
    },
    galleryEmptyAlbums: "હજી બતાવવા માટે કોઈ આલ્બમ નથી",
    galleryEmptyPictures: "હજી બતાવવા માટે કોઈ ચિત્ર નથી",
    galleryEmptyAlbumsText: "અત્યારે બતાવવા માટે કોઈ આલ્બમ નથી.",
    galleryEmptyPicturesText: "અત્યારે બતાવવા માટે કોઈ ચિત્ર નથી.",
    downloadsEmptyCategory: "{category}: હજી કોઈ ફાઇલ નથી",
    downloadsEmpty: "હજી ડાઉનલોડ માટે કોઈ ફાઇલ નથી",
    downloadsEmptyText: "અત્યારે બતાવવા માટે કોઈ ફાઇલ નથી.",
    publicationsEmptyKind: "{kind}: હજી બતાવવા માટે કંઈ નથી",
    publicationsEmpty: "હજી બતાવવા માટે કોઈ પ્રકાશન નથી",
    publicationsEmptyText: "અત્યારે બતાવવા માટે કોઈ પ્રકાશન નથી.",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "સંશોધન સામયિકના લેખો",
      CONFERENCE_PAPER: "પરિષદ સંશોધનપત્રો",
      BOOK: "પુસ્તકો",
      BOOK_CHAPTER: "પુસ્તકનાં પ્રકરણો",
      PATENT: "પેટન્ટ",
      DATASET: "ડેટાસેટ",
      SOFTWARE: "સોફ્ટવેર",
      PREPRINT: "પ્રીપ્રિન્ટ",
      THESIS: "શોધપ્રબંધો",
      REPORT: "અહેવાલો",
      FLYER: "પત્રિકાઓ",
      BOOKLET: "પુસ્તિકાઓ"
    },
    videoMissing: "આ વીડિયો અત્યારે ઉપલબ્ધ નથી.",
    steps: {
      open: "હાલ ખુલ્લું છે",
      closed: "બંધ",
      coming: "હજી ખુલ્યું નથી",
      closingDate: "છેલ્લી તારીખ:",
      closesIn: "{count} દિવસ બાકી",
      closesTomorrow: "આવતીકાલે છેલ્લો દિવસ છે",
      closesToday: "આજે છેલ્લો દિવસ છે",
      passedYesterday: "આ તારીખ ગઈકાલે વીતી ગઈ",
      passedAgo: "આ તારીખ {count} દિવસ પહેલાં વીતી ગઈ",
      openStep: "આ તબક્કો ખોલો"
    },
    pillars: {
      bases: "જીવંત સંગ્રહ",
      field: "ક્ષેત્ર-અભિલેખ",
      systems: "બુદ્ધિમત્તાનું સ્તર"
    },
    pillarLines: {
      bases: "કેન્દ્ર પાસેની દરેક સામગ્રી, તકનીક અને ભાત — માળખાબદ્ધ સ્વરૂપે, શોધી શકાય તે રીતે.",
      field: "ક્ષેત્રકાર્યમાંથી જે કંઈ આવે છે — જે સ્થળ, જે હાથ અને જે સંદર્ભમાંથી તે આવ્યું તેની સાથે સૂચિબદ્ધ.",
      systems: "એ સ્તર જે આ બધા પર વિચાર કરે છે અને અભિલેખોને જોડીને નવા પ્રશ્નોના જવાબ આપે છે."
    },
    fallbackHeadings: {
      DOWNLOADS: "ડાઉનલોડ",
      EVENT_SHOWCASE: "કાર્યક્રમો",
      GALLERY: "ગેલેરી",
      NEWS_SHOWCASE: "સમાચાર",
      PARTNER_LOGOS: "ભાગીદાર સંસ્થાઓ",
      PEOPLE_SHOWCASE: "લોકો",
      PROJECT_SHOWCASE: "પરિયોજનાઓ",
      PUBLICATION_LIST: "પ્રકાશનો",
      FAQ: "પ્રશ્નો અને જવાબો",
      LINK_GRID: "લિંક્સ",
      PLATFORM_PILLARS: "મંચના આધારસ્તંભો",
      PROCESS_STEPS: "તે કેવી રીતે બને છે",
      STATS: "મુખ્ય આંકડા",
      TIMELINE: "સમયરેખા",
      HORIZONTAL_RAIL: "કાર્ડની હાર",
      ACTION_STEPS: "અનુસરવાનાં પગલાં",
      FEATURE_GRID: "મુખ્ય વિશેષતાઓ"
    },
    timelineLabel: "{heading} — સમયરેખા",
    chapterOf: "{total}માંથી પ્રકરણ {index}"
  },
  indiaMap: {
    crafts: { one: "{count} હસ્તકલા", other: "{count} હસ્તકલાઓ" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", જેમાં {name} પણ છે",
    contactSheet: "કોન્ટેક્ટ શીટ: {title}"
  },
  video: {
    untitled: "વીડિયો",
    frameUntitled: "એમ્બેડ કરેલું માધ્યમ",
    play: "ચલાવો: ",
    watch: "આ વીડિયો જુઓ",
    loadsFrom: "તેને ચલાવવાથી પ્લેયર {host} પરથી લોડ થાય છે.",
    unavailable: "આ વીડિયો અત્યારે ઉપલબ્ધ નથી.",
    stopDocked: "{title} રોકો અને ખૂણાનું પ્લેયર બંધ કરો",
    captions: "કેપ્શન",
    cannotPlay: "આ વીડિયો આ બ્રાઉઝરમાં ચાલી શકતો નથી.",
    downloadInstead: "તેના બદલે ફાઇલ ડાઉનલોડ કરો",
    speed: "ઝડપ",
    rate: "{rate}×",
    openFile: "વીડિયો ફાઇલ ખોલો",
    docked: "આ વીડિયો સ્ક્રીનના ખૂણામાં ચાલી રહ્યો છે. તેને ફરી અહીં લાવવા માટે સ્ક્રોલ કરીને આ સ્થાને પાછા આવો."
  },
  richText: {
    callouts: { note: "નોંધ", tip: "સૂચન", warning: "ચેતવણી", danger: "મહત્વપૂર્ણ" },
    linkToSection: "આ ખંડની લિંક",
    imageMissing: "આ ચિત્ર ઉપલબ્ધ નથી. તેની ફાઇલ ખસેડવામાં કે દૂર કરવામાં આવી હોઈ શકે.",
    table: "કોષ્ટક",
    seeFootnote: " — પાદટીપ {index} જુઓ",
    footnotes: "પાદટીપો",
    backToFootnote: "લખાણમાં પાદટીપ {index} પર પાછા જાઓ"
  },
  carousel: {
    turnLeft: "કાર્ડ ડાબી બાજુ ફેરવો",
    turnRight: "કાર્ડ જમણી બાજુ ફેરવો",
    noPicture: "આ કાર્ડ માટે હજી કોઈ તસવીર પસંદ કરવામાં આવી નથી."
  },
  select: {
    options: "વિકલ્પો",
    optionsNamed: "{label}: વિકલ્પો",
    filter: "વિકલ્પોમાં ફિલ્ટર કરો",
    filterNamed: "{label}: વિકલ્પોમાં ફિલ્ટર કરો",
    filterPlaceholder: "ફિલ્ટર કરવા માટે લખો",
    noMatches: "કોઈ મેળ મળ્યો નથી",
    count: "{count} વિકલ્પો",
    matching: "{total}માંથી {count} વિકલ્પો “{query}” સાથે મેળ ખાય છે",
    capped: "{total}માંથી પહેલા {shown} દર્શાવેલ છે. સૂચિ ટૂંકી કરવા માટે લખતા રહો.",
    clearSearch: "શોધ સાફ કરો"
  },
  tagList: {
    more: "+{count} વધુ"
  },
  listing: {
    pages: "પૃષ્ઠો",
    previous: "પાછલું",
    next: "આગળનું",
    page: "પૃષ્ઠ {page}"
  },
  share: {
    heading: "શેર કરો",
    on: "{name} પર શેર કરો (નવા ટેબમાં ખૂલે છે)",
    email: "ઈમેલથી શેર કરો",
    copy: "લિંક કોપી કરો",
    copied: "લિંક કોપી થઈ ગઈ",
    copyFailed: "લિંક કોપી થઈ શકી નથી",
    copyFailedText: "તેને સરનામા બારમાંથી કોપી કરો: {url}",
    native: "કોઈ એપ દ્વારા શેર કરો"
  },
  lightbox: {
    viewer: "પૂર્ણ સ્ક્રીન પર તસવીરો",
    viewerOf: "{label}: પૂર્ણ સ્ક્રીન પર તસવીરો",
    position: "{count}માંથી {n}",
    announce: "{count}માંથી તસવીર {n}",
    close: "બંધ કરો",
    previous: "પાછલી તસવીર",
    next: "આગળની તસવીર"
  },
  retryAfter: {
    seconds: { one: "{count} સેકન્ડ", other: "{count} સેકન્ડ" },
    minutes: { one: "લગભગ {count} મિનિટ", other: "લગભગ {count} મિનિટ" },
    hours: { one: "લગભગ {count} કલાક", other: "લગભગ {count} કલાક" }
  }
};
