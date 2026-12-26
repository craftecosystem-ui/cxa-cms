import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const ml: Translation<typeof en> = {
  pageHero: {
    coverAlt: "{title} — മുഖചിത്രം"
  },
  breadcrumbs: {
    label: "പേജിലേക്കുള്ള വഴി"
  },
  toolbar: {
    time: "സമയം",
    anyTime: "ഏതു സമയവും",
    from: "എന്നു മുതൽ",
    to: "എന്നു വരെ",
    apply: "പ്രയോഗിക്കുക",
    filters: "ഫിൽട്ടറുകൾ"
  },
  resultSummary: {
    none: "കാണിക്കാൻ {plural} ഇല്ല",
    all: {
      one: "{total} {noun} കാണിക്കുന്നു",
      other: "{total} {noun} എല്ലാം കാണിക്കുന്നു"
    },
    range: "ആകെ {total} {noun} — അവയിൽ {first}–{last} കാണിക്കുന്നു",
    atLeast: "കുറഞ്ഞത് {count}",
    capOmitted: {
      one: "ഈ പട്ടികയുടെ പരിധി: {cap} {plural}. {left}: പൊരുത്തപ്പെടുന്ന {omitted} ഫലം കൂടി ഇവിടെ കാണിക്കുന്നില്ല.",
      other: "ഈ പട്ടികയുടെ പരിധി: {cap} {plural}. {left}: പൊരുത്തപ്പെടുന്ന {omitted} ഫലങ്ങൾ കൂടി ഇവിടെ കാണിക്കുന്നില്ല."
    },
    omitted: {
      one: "{left}: പൊരുത്തപ്പെടുന്ന {omitted} ഫലം കൂടി ഇവിടെ കാണിക്കുന്നില്ല.",
      other: "{left}: പൊരുത്തപ്പെടുന്ന {omitted} ഫലങ്ങൾ കൂടി ഇവിടെ കാണിക്കുന്നില്ല."
    },
    capOnly: "ഈ പട്ടികയുടെ പരിധി: {cap} {plural}. പൊരുത്തപ്പെടുന്ന കൂടുതൽ ഫലങ്ങളുണ്ട്; അവ ഇവിടെ കാണിക്കുന്നില്ല.",
    cut: "ഈ പട്ടിക ഇടയ്ക്കുവച്ച് നിർത്തിയിരിക്കുന്നു. {plural}: ഇവിടെ കാണിച്ചതിനേക്കാൾ കൂടുതൽ എണ്ണമുണ്ട്."
  },
  personCard: {
    since: "{from} മുതൽ",
    until: "{to} വരെ",
    interests: "ഗവേഷണ താൽപ്പര്യങ്ങൾ"
  },
  hero: {
    pictured: "ചിത്രത്തിൽ",
    plateAlt: "{title} — ഫോട്ടോകളുടെ ഫലകം"
  },
  sheets: {
    "Textile-based crafts": "തുണി അധിഷ്ഠിത കരകൗശലങ്ങൾ",
    "Metal crafts": "ലോഹം കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    "Stone crafts": "കല്ലു കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    "Wood crafts": "തടി കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    "Leather crafts": "തുകൽ കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    "Natural fibre and grass crafts": "പ്രകൃതിദത്ത നാരും പുല്ലും കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    "Mud-based crafts": "മണ്ണ് അധിഷ്ഠിത കരകൗശലങ്ങൾ",
    "Paper crafts": "കടലാസ് കൊണ്ടുള്ള കരകൗശലങ്ങൾ",
    "Miscellaneous crafts": "വിവിധ കരകൗശലങ്ങൾ",
    Embroidery: "ചിത്രത്തുന്നൽ",
    "Hand block printing": "കൈകൊണ്ടുള്ള അച്ചുമുദ്രണം",
    "Carpets, rugs and durries": "പരവതാനികൾ, റഗ്ഗുകൾ, ജമുക്കാളങ്ങൾ",
    "Other textile-based crafts": "മറ്റ് തുണി അധിഷ്ഠിത കരകൗശലങ്ങൾ",
    Silver: "വെള്ളി",
    Gold: "സ്വർണം",
    Bronze: "വെങ്കലം",
    Brass: "പിച്ചള",
    Iron: "ഇരുമ്പ്",
    Copper: "ചെമ്പ്",
    "Other metal crafts": "മറ്റ് ലോഹ കരകൗശലങ്ങൾ",
    "Stone carving": "കല്ലിലെ കൊത്തുപണി",
    "Stone inlay": "കല്ലിലെ പതിപ്പുപണി",
    "Other stone crafts": "കല്ലു കൊണ്ടുള്ള മറ്റ് കരകൗശലങ്ങൾ",
    "Wooden artwares": "തടിയിലെ കലാവസ്തുക്കൾ",
    "Wood carving": "തടിയിലെ കൊത്തുപണി",
    "Wood inlay and marquetry": "തടിയിലെ പതിപ്പുപണിയും ചിത്രപ്പതിപ്പും",
    "Wood turning and lacquer ware": "തടി കടച്ചിൽപ്പണിയും അരക്കുപണി വസ്തുക്കളും",
    "Wooden furniture": "തടി കൊണ്ടുള്ള ഗൃഹോപകരണങ്ങൾ",
    "Leather footwear": "തുകൽ പാദരക്ഷകൾ",
    "Other leather articles": "മറ്റ് തുകൽ വസ്തുക്കൾ",
    "Natural fibre": "പ്രകൃതിദത്ത നാര്",
    "Cane and bamboo": "ചൂരലും മുളയും",
    "Grass work": "പുൽപ്പണി",
    "Leaf, reed and rattan": "ഇല, ഈറ്റ, ചൂരൽവള്ളി",
    "Terracotta and pottery": "ടെറാക്കോട്ടയും മൺപാത്ര നിർമാണവും",
    "Other mud-based crafts": "മറ്റ് മണ്ണ് അധിഷ്ഠിത കരകൗശലങ്ങൾ",
    "Folk painting": "നാടൻ ചിത്രകല",
    Jewellery: "ആഭരണങ്ങൾ",
    "Bone, horn and shell": "എല്ല്, കൊമ്പ്, ചിപ്പി",
    "Lac and wax": "അരക്കും മെഴുകും",
    "Figurines and toys": "പ്രതിമകളും കളിപ്പാട്ടങ്ങളും",
    "Musical instruments": "സംഗീതോപകരണങ്ങൾ",
    "Glass and beads": "ചില്ലും മണികളും"
  },
  craftImages: {
    bandhani: {
      title: "ബാന്ധനി കെട്ടി ചായംമുക്കൽ",
      region: "ഗുജറാത്തും രാജസ്ഥാനും"
    },
    bidriware: {
      title: "ബിദ്രി പതിപ്പുപണി",
      region: "ബീദർ, കർണ്ണാടക"
    },
    "block-print": {
      title: "കൈകൊണ്ടുള്ള അച്ചുമുദ്രണം",
      region: "ബഗ്രുവും സാംഗാനേരും, രാജസ്ഥാൻ"
    },
    "blue-pottery": {
      title: "നീല മൺപാത്രങ്ങൾ",
      region: "ജയ്പൂർ, രാജസ്ഥാൻ"
    },
    "brass-casting": {
      title: "പിച്ചളയും ഓടും കൊണ്ടുള്ള പണി",
      region: "മൊറാദാബാദ്, ഉത്തർപ്രദേശ്"
    },
    channapatna: {
      title: "ചന്നപട്ടണം അരക്കു പൂശിയ കളിപ്പാട്ടങ്ങൾ",
      region: "ചന്നപട്ടണം, കർണ്ണാടക"
    },
    chikankari: {
      title: "ചിക്കൻകാരി ചിത്രത്തുന്നൽ",
      region: "ലഖ്നൗ, ഉത്തർപ്രദേശ്"
    },
    dhokra: {
      title: "ഢോക്ര മെഴുകുരുക്കി വാർപ്പ്",
      region: "ബസ്തർ, ഛത്തീസ്ഗഡ്"
    },
    handloom: {
      title: "കൈത്തറി നെയ്ത്ത്",
      region: "കാഞ്ചീപുരം, തമിഴ്നാട്"
    },
    "harappan-carnelian": {
      title: "ഹരപ്പൻ കാർനീലിയൻ മണികൾ",
      region: "സിന്ധു നദീതട പണിശാലകൾ, ഊർ നഗരത്തിൽ കണ്ടെത്തിയവ"
    },
    jaali: {
      title: "കല്ലിലെ ജാലി മറ",
      region: "രാജസ്ഥാനും ഗുജറാത്തും"
    },
    kalamkari: {
      title: "കലംകാരി കൈകൊണ്ടുള്ള ചിത്രരചന",
      region: "ശ്രീകാളഹസ്തി, ആന്ധ്രാപ്രദേശ്"
    },
    kantha: {
      title: "കാന്ത റണ്ണിങ് സ്റ്റിച്ച്",
      region: "ബംഗാൾ"
    },
    "khurja-pottery": {
      title: "ഖുർജ ഗ്ലേസുള്ള മൺപാത്രങ്ങൾ",
      region: "ഖുർജ, ഉത്തർപ്രദേശ്"
    },
    kolam: {
      title: "കോലം തറയിലെ ചിത്രരചന",
      region: "തമിഴ്നാട്"
    },
    "krishnanagar-clay": {
      title: "കൃഷ്ണനഗർ കളിമൺ രൂപങ്ങൾ",
      region: "ഘൂർണി, കൃഷ്ണനഗർ, പശ്ചിമ ബംഗാൾ"
    },
    madhubani: {
      title: "മധുബാനി ചിത്രകല",
      region: "മിഥില, ബീഹാർ"
    },
    "mahabalipuram-sculpture": {
      title: "ഗ്രാനൈറ്റ് ശിൽപങ്ങളുടെ പണിശാല",
      region: "മഹാബലിപുരം, തമിഴ്നാട്"
    },
    "nartiang-monoliths": {
      title: "നാർതിയാങ് ഏകശിലാസ്മാരകങ്ങൾ",
      region: "പശ്ചിമ ജയന്തിയ ഹിൽസ്, മേഘാലയ"
    },
    "papier-mache": {
      title: "പേപ്പിയർ മാഷെ പേനപ്പെട്ടി",
      region: "കശ്മീർ"
    },
    pashmina: {
      title: "പശ്മിന കൈനെയ്ത്ത്",
      region: "ശ്രീനഗർ, കശ്മീർ"
    },
    patola: {
      title: "പടോള ഇരട്ട ഇക്കത്ത്",
      region: "പാടൻ, ഗുജറാത്ത്"
    },
    pattachitra: {
      title: "പട്ടചിത്ര ചുരുൾച്ചിത്രകല",
      region: "രഘുരാജ്പുർ, ഒഡീഷ"
    },
    phulkari: {
      title: "ഫുൽകാരി ഡാർണിങ് സ്റ്റിച്ച്",
      region: "പഞ്ചാബ്"
    },
    pichwai: {
      title: "പിച്ച്വായി ക്ഷേത്രത്തിരശ്ശീല",
      region: "നാഥ്ദ്വാര, രാജസ്ഥാൻ"
    },
    terracotta: {
      title: "ടെറാക്കോട്ട ക്ഷേത്രപ്പണി",
      region: "ബിഷ്ണുപുർ, പശ്ചിമ ബംഗാൾ"
    },
    thanjavur: {
      title: "തഞ്ചാവൂർ സ്വർണം പൂശിയ ചിത്രകല",
      region: "തഞ്ചാവൂർ, തമിഴ്നാട്"
    },
    warli: {
      title: "വാർളി ചുവർചിത്രകല",
      region: "പാൽഘർ, മഹാരാഷ്ട്ര"
    },
    "wood-carving": {
      title: "തടിയിലെ കൊത്തുപണി",
      region: "ഒഡീഷ"
    },
    zardozi: {
      title: "സർദോസി ലോഹനൂൽ ചിത്രത്തുന്നൽ",
      region: "ഹൈദരാബാദ്, തെലങ്കാന"
    }
  },
  blocks: {
    researchHeading: "ഗവേഷണ മേഖലകൾ",
    researchEmptyTitle: "കാണിക്കാൻ ഇതുവരെ ഗവേഷണ മേഖലകളില്ല",
    researchEmptyText: "ഇപ്പോൾ കാണിക്കാൻ ഗവേഷണ മേഖലകളൊന്നുമില്ല.",
    exploreArea: "ഈ മേഖല അടുത്തറിയുക",
    peopleEmptyTitle: "{plural}: കാണിക്കാൻ ഇതുവരെ ആരുമില്ല",
    peopleEmptyText: "ഇപ്പോൾ കാണിക്കാൻ വ്യക്തികളാരുമില്ല.",
    projectsEmptyStage: "ഈ ഘട്ടത്തിൽ ഇതുവരെ പദ്ധതികളൊന്നുമില്ല",
    projectsEmpty: "കാണിക്കാൻ ഇതുവരെ പദ്ധതികളൊന്നുമില്ല",
    projectsEmptyStageText: "ഈ ഘട്ടത്തിലുള്ള പദ്ധതികളൊന്നും ഇപ്പോൾ കാണിക്കാനില്ല.",
    projectsEmptyText: "ഇപ്പോൾ കാണിക്കാൻ പദ്ധതികളൊന്നുമില്ല.",
    newsEmpty: "കാണിക്കാൻ ഇതുവരെ വാർത്തകളൊന്നുമില്ല",
    newsEmptyText: "ഇപ്പോൾ കാണിക്കാൻ വാർത്തകളൊന്നുമില്ല.",
    eventsEmptyPast: "കാണിക്കാൻ ഇതുവരെ കഴിഞ്ഞ പരിപാടികളൊന്നുമില്ല",
    eventsEmptyUpcoming: "നിലവിൽ വരാനിരിക്കുന്ന പരിപാടികളൊന്നുമില്ല",
    eventsEmptyPastText: "പരിപാടികൾ കഴിഞ്ഞാൽ ഇവിടേക്കു മാറും.",
    eventsEmptyText: "ഇപ്പോൾ കാണിക്കാൻ പരിപാടികളൊന്നുമില്ല.",
    partnersEmpty: "കാണിക്കാൻ ഇതുവരെ പങ്കാളികളില്ല",
    partnersEmptyText: "ഇപ്പോൾ കാണിക്കാൻ പങ്കാളികളാരുമില്ല.",
    readMore: "കൂടുതൽ വായിക്കുക",
    statsSuspended: "ഈ കണക്കുകൾ ഇപ്പോൾ കാണിക്കുന്നില്ല.",
    pictureMissing: "ഈ ഭാഗത്തിനായി തിരഞ്ഞെടുത്ത ചിത്രം ഇപ്പോൾ ലഭ്യമല്ല.",
    chapterPictureMissing: "ഈ അധ്യായത്തിന് ഇതുവരെ ഫോട്ടോ തിരഞ്ഞെടുത്തിട്ടില്ല.",
    researchNote: "ആകെ {matched} ഗവേഷണ മേഖലകളിൽ {shown} എണ്ണം കാണിക്കുന്നു.",
    peopleNote: "{plural}: ആകെ {matched}; ഇവിടെ കാണിക്കുന്നത് {shown}.",
    partnersNote: "ആകെ {matched} പങ്കാളികളിൽ {shown} എണ്ണം കാണിക്കുന്നു.",
    projectsNote: "ആകെ {matched} പദ്ധതികളിൽ {shown} എണ്ണം കാണിക്കുന്നു.",
    newsNote: "ആകെ {matched} വാർത്തകളിൽ {shown} എണ്ണം കാണിക്കുന്നു.",
    eventsNote: "ആകെ {matched} പരിപാടികളിൽ {shown} എണ്ണം കാണിക്കുന്നു.",
    eventsSplit:
      "{date} എന്ന തീയതിയെ അതിരാക്കി രണ്ടായി തിരിച്ചിരിക്കുന്നു: വരാനിരിക്കുന്ന പരിപാടികൾ, തുടർന്ന് ഇതിനകം നടന്ന പരിപാടികൾ.",
    eventsBefore: "{date} എന്ന തീയതിക്കു മുമ്പ് അവസാനിച്ച പരിപാടികൾ, ഏറ്റവും ഒടുവിൽ നടന്നവ ആദ്യം.",
    eventsFrom: "{date} എന്ന തീയതിയിലോ അതിനുശേഷമോ വരാനിരിക്കുന്ന പരിപാടികൾ, ഏറ്റവും അടുത്തവ ആദ്യം.",
    register: "രജിസ്റ്റർ ചെയ്യുക",
    registerFor: "രജിസ്റ്റർ ചെയ്യുക: {title}",
    albumsNote: "ആകെ {matched} ആൽബങ്ങളിൽ {shown} എണ്ണം കാണിക്കുന്നു.",
    picturesNote: "ആകെ {matched} ചിത്രങ്ങളിൽ {shown} എണ്ണം കാണിക്കുന്നു.",
    picturesRail: "{name} — സ്ക്രോൾ ചെയ്യാവുന്ന ചിത്രങ്ങൾ",
    pictureCount: { one: "{count} ചിത്രം", other: "{count} ചിത്രങ്ങൾ" },
    opensInNewTab: " (പുതിയ ടാബിൽ തുറക്കുന്നു)",
    linkUnavailable: "ഈ ലിങ്ക് ഇപ്പോൾ ലഭ്യമല്ല.",
    peopleKinds: {
      all: "വ്യക്തികൾ",
      FACULTY: "അധ്യാപകർ",
      SCIENTIST: "ശാസ്ത്രജ്ഞർ",
      RESEARCHER: "ഗവേഷകർ",
      STUDENT: "വിദ്യാർഥികൾ",
      STAFF: "ജീവനക്കാർ",
      VISITOR: "സന്ദർശകർ",
      ALUMNUS: "മുൻ അംഗങ്ങൾ",
      DC_HANDICRAFTS: "കരകൗശല വികസന കമ്മീഷണറുടെ പ്രൊഫൈലുകൾ"
    },
    bannerPictureMissing: "ഈ ബാനറിന് ഇതുവരെ ഫോട്ടോ തിരഞ്ഞെടുത്തിട്ടില്ല.",
    stagePictureMissing: "ഈ ഘട്ടത്തിന് ഇതുവരെ ഫോട്ടോ തിരഞ്ഞെടുത്തിട്ടില്ല.",
    cardPictureMissing: "ഈ കാർഡിനായി തിരഞ്ഞെടുത്ത ഫോട്ടോ ഇപ്പോൾ ലഭ്യമല്ല.",
    railEmpty: "ഈ നിരയിൽ ഇതുവരെ കാർഡുകളൊന്നും ചേർത്തിട്ടില്ല.",
    railLabel: "{name} — സ്ക്രോൾ ചെയ്യാവുന്ന നിര",
    railCardNoTitle: "ഈ കാർഡിന് ലിങ്കുണ്ട്, പക്ഷേ തലക്കെട്ടില്ല; അതിനാൽ അത് ലിങ്കായി കാണിക്കുന്നില്ല.",
    mapUnplaced: {
      one: "{count} കരകൗശലം ഭൂപടത്തിൽ കാണിക്കാത്ത ഒരു സ്ഥലത്തുനിന്നുള്ളതാണ്.",
      other: "{count} കരകൗശലങ്ങൾ ഭൂപടത്തിൽ കാണിക്കാത്ത സ്ഥലങ്ങളിൽനിന്നുള്ളവയാണ്."
    },
    galleryEmptyAlbums: "കാണിക്കാൻ ഇതുവരെ ആൽബങ്ങളൊന്നുമില്ല",
    galleryEmptyPictures: "കാണിക്കാൻ ഇതുവരെ ചിത്രങ്ങളൊന്നുമില്ല",
    galleryEmptyAlbumsText: "ഇപ്പോൾ കാണിക്കാൻ ആൽബങ്ങളൊന്നുമില്ല.",
    galleryEmptyPicturesText: "ഇപ്പോൾ കാണിക്കാൻ ചിത്രങ്ങളൊന്നുമില്ല.",
    downloadsEmptyCategory: "{category}: ഇതുവരെ ഫയലുകളൊന്നുമില്ല",
    downloadsEmpty: "ഡൗൺലോഡ് ചെയ്യാൻ ഇതുവരെ ഫയലുകളൊന്നുമില്ല",
    downloadsEmptyText: "ഇപ്പോൾ കാണിക്കാൻ ഫയലുകളൊന്നുമില്ല.",
    publicationsEmptyKind: "{kind}: കാണിക്കാൻ ഇതുവരെ ഒന്നുമില്ല",
    publicationsEmpty: "കാണിക്കാൻ ഇതുവരെ പ്രസിദ്ധീകരണങ്ങളൊന്നുമില്ല",
    publicationsEmptyText: "ഇപ്പോൾ കാണിക്കാൻ പ്രസിദ്ധീകരണങ്ങളൊന്നുമില്ല.",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "ജേണൽ ലേഖനങ്ങൾ",
      CONFERENCE_PAPER: "കോൺഫറൻസ് പ്രബന്ധങ്ങൾ",
      BOOK: "പുസ്തകങ്ങൾ",
      BOOK_CHAPTER: "പുസ്തക അധ്യായങ്ങൾ",
      PATENT: "പേറ്റന്റുകൾ",
      DATASET: "ഡേറ്റാസെറ്റുകൾ",
      SOFTWARE: "സോഫ്റ്റ്‌വെയർ",
      PREPRINT: "പ്രീപ്രിന്റുകൾ",
      THESIS: "ഗവേഷണ പ്രബന്ധങ്ങൾ",
      REPORT: "റിപ്പോർട്ടുകൾ",
      FLYER: "ലഘുലേഖകൾ",
      BOOKLET: "കൈപ്പുസ്തകങ്ങൾ"
    },
    videoMissing: "ഈ വീഡിയോ ഇപ്പോൾ ലഭ്യമല്ല.",
    steps: {
      open: "ഇപ്പോൾ തുറന്നിരിക്കുന്നു",
      closed: "അവസാനിച്ചു",
      coming: "ഇതുവരെ തുറന്നിട്ടില്ല",
      closingDate: "അവസാന തീയതി:",
      closesIn: "{count} ദിവസത്തിനുള്ളിൽ അവസാനിക്കും",
      closesTomorrow: "നാളെ അവസാനിക്കും",
      closesToday: "ഇന്ന് അവസാനിക്കും",
      passedYesterday: "ഈ സമയപരിധി ഇന്നലെ കഴിഞ്ഞു",
      passedAgo: "ഈ സമയപരിധി {count} ദിവസം മുമ്പ് കഴിഞ്ഞു",
      openStep: "ഈ ഘട്ടം തുറക്കുക"
    },
    pillars: {
      bases: "സജീവ ശേഖരം",
      field: "ഫീൽഡ് രേഖ",
      systems: "ബുദ്ധിയുടെ പാളി"
    },
    pillarLines: {
      bases: "കേന്ദ്രത്തിലുള്ള ഓരോ സാമഗ്രിയും സങ്കേതവും രൂപമാതൃകയും — ചിട്ടപ്പെടുത്തി, തിരഞ്ഞു ചോദിക്കാവുന്ന രൂപത്തിൽ.",
      field: "ഫീൽഡ് പഠനം കൊണ്ടുവരുന്നത് — അത് വന്ന സ്ഥലവും കൈകളും സന്ദർഭവും സഹിതം പട്ടികപ്പെടുത്തിയത്.",
      systems: "ഇവയെല്ലാം വിശകലനം ചെയ്യുന്ന പാളി; പുതിയ ചോദ്യങ്ങൾക്ക് ഉത്തരം നൽകാൻ രേഖകളെ ബന്ധിപ്പിക്കുന്നു."
    },
    fallbackHeadings: {
      DOWNLOADS: "ഡൗൺലോഡുകൾ",
      EVENT_SHOWCASE: "പരിപാടികൾ",
      GALLERY: "ഗാലറി",
      NEWS_SHOWCASE: "വാർത്തകൾ",
      PARTNER_LOGOS: "പങ്കാളികൾ",
      PEOPLE_SHOWCASE: "വ്യക്തികൾ",
      PROJECT_SHOWCASE: "പദ്ധതികൾ",
      PUBLICATION_LIST: "പ്രസിദ്ധീകരണങ്ങൾ",
      FAQ: "ചോദ്യങ്ങളും ഉത്തരങ്ങളും",
      LINK_GRID: "ലിങ്കുകളുടെ നിര",
      PLATFORM_PILLARS: "വേദിയുടെ അടിസ്ഥാനസ്തംഭങ്ങൾ",
      PROCESS_STEPS: "ഇത് എങ്ങനെ നിർമിക്കുന്നു",
      STATS: "പ്രധാന കണക്കുകൾ",
      TIMELINE: "കാലരേഖ",
      HORIZONTAL_RAIL: "തിരശ്ചീന നിര",
      ACTION_STEPS: "പിന്തുടരേണ്ട ഘട്ടങ്ങൾ",
      FEATURE_GRID: "സവിശേഷതകളുടെ നിര"
    },
    timelineLabel: "{heading} — കാലരേഖ",
    chapterOf: "അധ്യായം {index}, ആകെ {total}"
  },
  indiaMap: {
    crafts: { one: "{count} കരകൗശലം", other: "{count} കരകൗശലങ്ങൾ" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", {name} ഉൾപ്പെടെ",
    contactSheet: "ലഘുചിത്രങ്ങളുടെ ഷീറ്റ്: {title}"
  },
  video: {
    untitled: "വീഡിയോ",
    frameUntitled: "ഉൾച്ചേർത്ത മാധ്യമം",
    play: "പ്ലേ ചെയ്യുക: ",
    watch: "ഈ വീഡിയോ കാണുക",
    loadsFrom: "ഇത് പ്ലേ ചെയ്താൽ {host} വെബ്സൈറ്റിൽനിന്ന് പ്ലേയർ ലോഡ് ചെയ്യും.",
    unavailable: "ഈ വീഡിയോ ഇപ്പോൾ ലഭ്യമല്ല.",
    stopDocked: "{title} വീഡിയോ നിർത്തി മൂലയിലെ പ്ലേയർ അടയ്ക്കുക",
    captions: "സബ്ടൈറ്റിലുകൾ",
    cannotPlay: "ഈ ബ്രൗസറിൽ ഈ വീഡിയോ പ്ലേ ചെയ്യാനാവില്ല.",
    downloadInstead: "പകരം ഫയൽ ഡൗൺലോഡ് ചെയ്യുക",
    speed: "വേഗം",
    rate: "{rate}×",
    openFile: "വീഡിയോ ഫയൽ തുറക്കുക",
    docked: "ഈ വീഡിയോ സ്ക്രീനിന്റെ മൂലയിൽ പ്ലേ ചെയ്യുന്നു. ഇതിനെ വീണ്ടും ഇവിടെ കൊണ്ടുവരാൻ തിരികെ സ്ക്രോൾ ചെയ്യുക."
  },
  richText: {
    callouts: {
      note: "കുറിപ്പ്",
      tip: "നുറുങ്ങ്",
      warning: "മുന്നറിയിപ്പ്",
      danger: "പ്രധാനം"
    },
    linkToSection: "ഈ ഭാഗത്തേക്കുള്ള ലിങ്ക്",
    imageMissing: "ഈ ചിത്രം ലഭ്യമല്ല. അതിന്റെ ഫയൽ മാറ്റിയിരിക്കാം, അല്ലെങ്കിൽ നീക്കം ചെയ്തിരിക്കാം.",
    table: "പട്ടിക",
    seeFootnote: " — അടിക്കുറിപ്പ് {index} കാണുക",
    footnotes: "അടിക്കുറിപ്പുകൾ",
    backToFootnote: "പാഠത്തിൽ അടിക്കുറിപ്പ് {index} ഉള്ള ഭാഗത്തേക്ക് മടങ്ങുക"
  },
  carousel: {
    turnLeft: "കാർഡ് ചക്രം ഇടത്തേക്കു തിരിക്കുക",
    turnRight: "കാർഡ് ചക്രം വലത്തേക്കു തിരിക്കുക",
    noPicture: "ഈ കാർഡിന് ഫോട്ടോ തിരഞ്ഞെടുത്തിട്ടില്ല."
  },
  select: {
    options: "ഓപ്ഷനുകൾ",
    optionsNamed: "{label} ഓപ്ഷനുകൾ",
    filter: "ഓപ്ഷനുകൾ ഫിൽട്ടർ ചെയ്യുക",
    filterNamed: "ഫിൽട്ടർ ചെയ്യുക: {label}",
    filterPlaceholder: "ഫിൽട്ടർ ചെയ്യാൻ ടൈപ്പ് ചെയ്യുക",
    noMatches: "പൊരുത്തങ്ങളൊന്നുമില്ല",
    count: "{count} ഓപ്ഷനുകൾ",
    matching: "“{query}” എന്ന വാക്കുമായി {total} ഓപ്ഷനുകളിൽ {count} എണ്ണം പൊരുത്തപ്പെടുന്നു",
    capped: "ആകെ {total}; ആദ്യത്തെ {shown} എണ്ണം കാണിക്കുന്നു. പട്ടിക ചുരുക്കാൻ ടൈപ്പ് ചെയ്തുകൊണ്ടിരിക്കുക.",
    clearSearch: "തിരയൽ മായ്ക്കുക"
  },
  tagList: {
    more: "+{count} കൂടി"
  },
  listing: {
    pages: "പേജുകൾ",
    previous: "മുമ്പത്തെ പേജ്",
    next: "അടുത്ത പേജ്",
    page: "പേജ് {page}"
  },
  share: {
    heading: "പങ്കിടുക",
    on: "{name} വെബ്സൈറ്റിൽ പങ്കിടുക (പുതിയ ടാബിൽ തുറക്കുന്നു)",
    email: "ഇമെയിൽ വഴി പങ്കിടുക",
    copy: "ലിങ്ക് പകർത്തുക",
    copied: "ലിങ്ക് പകർത്തി",
    copyFailed: "ലിങ്ക് പകർത്താൻ കഴിഞ്ഞില്ല",
    copyFailedText: "വിലാസ ബാറിൽനിന്ന് അത് പകർത്തുക: {url}",
    native: "ഒരു ആപ്പ് വഴി പങ്കിടുക"
  },
  lightbox: {
    viewer: "ഫോട്ടോ വ്യൂവർ",
    viewerOf: "{label}: ഫോട്ടോ വ്യൂവർ",
    position: "{n}, ആകെ {count}",
    announce: "ഫോട്ടോ {n}, ആകെ {count}",
    close: "അടയ്ക്കുക",
    previous: "മുമ്പത്തെ ഫോട്ടോ",
    next: "അടുത്ത ഫോട്ടോ"
  },
  retryAfter: {
    seconds: { one: "{count} സെക്കൻഡ്", other: "{count} സെക്കൻഡ്" },
    minutes: { one: "ഏകദേശം {count} മിനിറ്റ്", other: "ഏകദേശം {count} മിനിറ്റ്" },
    hours: { one: "ഏകദേശം {count} മണിക്കൂർ", other: "ഏകദേശം {count} മണിക്കൂർ" }
  }
};
