import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const mr: Translation<typeof en> = {
  home: "मुख्यपृष्ठ",
  opensInNewTab: "(नवीन टॅबमध्ये उघडते)",
  skipToContent: "मुख्य विषयाकडे जा",
  languagePicker: {
    title: "भाषा",
    find: "भाषा शोधा",
    hint: "भाषेचे नाव इंग्रजीत किंवा तिच्या स्वतःच्या लिपीत टाइप करा.",
    found: "{total} पैकी {count} भाषा",
    count: { one: "{count} भाषा", other: "{count} भाषा" },
    noMatches: "काहीही जुळत नाही",
    noLanguageMatches: "“{query}” शी जुळणारी कोणतीही भाषा नाही.",
    showAll: "सर्व {count} दाखवा",
    list: "भाषांची यादी",
    untranslated: "अद्याप अनुवादित न झालेली पाने इंग्रजीतच राहतात."
  },
  inEnglish: {
    some: "या पानावरील काही मजकूर इंग्रजीत आहे.",
    all: "या पानावरील मजकूर इंग्रजीत आहे."
  }
};
