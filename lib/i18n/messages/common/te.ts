import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const te: Translation<typeof en> = {
  home: "హోమ్",
  opensInNewTab: "(కొత్త ట్యాబ్‌లో తెరుచుకుంటుంది)",
  skipToContent: "ప్రధాన విషయానికి వెళ్ళండి",
  languagePicker: {
    title: "భాష",
    find: "భాష కోసం వెతకండి",
    hint: "భాష పేరును ఆంగ్లంలో లేదా ఆ భాష సొంత లిపిలో టైప్ చేయండి.",
    found: "{total} భాషలలో {count}",
    count: { one: "{count} భాష", other: "{count} భాషలు" },
    noMatches: "సరిపోలేవి ఏవీ లేవు",
    noLanguageMatches: "“{query}” అనే పదానికి సరిపోలే భాష ఏదీ లేదు.",
    showAll: "మొత్తం {count} భాషలనూ చూపించండి",
    list: "భాషలు",
    untranslated: "ఇంకా అనువదించని పేజీలు ఆంగ్లంలోనే ఉంటాయి."
  },
  inEnglish: {
    some: "ఈ పేజీలోని కొంత పాఠ్యం ఆంగ్లంలో ఉంది.",
    all: "ఈ పేజీలోని పాఠ్యం ఆంగ్లంలో ఉంది."
  }
};
