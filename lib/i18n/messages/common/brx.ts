import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const brx: Translation<typeof en> = {
  home: "गाहाय बिलाइ",
  opensInNewTab: "(गोदान टेबआव खेवजायो)",
  skipToContent: "गाहाय बाथ्रासिम थां",
  languagePicker: {
    title: "राव",
    find: "राव नागिर",
    placeholder: "जेबो लिपियाव राव नागिर",
    count: { one: "{count} राव", other: "{count} राव" },
    noMatches: "जेबो गोरोबा",
    noLanguageMatches: "“{query}” जों जेबो राव गोरोबा।",
    showAll: "गासै {count} रावखौ दिन्थि",
    suggested: "नोंथांनि थाखाय राव",
    all: "गासै राव",
    list: "रावफोर",
    untranslated: "जाय बिलाइफोरखौ दाबो राव सोलायनाय जायाखै, बेफोरा इंराजि रावआवनो थायो।"
  },
  inEnglish: {
    some: "बे बिलाइनि माखासे बाथ्रा इंराजि रावआव दं।",
    all: "बे बिलाइनि बाथ्राफोर इंराजि रावआव दं।"
  }
};
