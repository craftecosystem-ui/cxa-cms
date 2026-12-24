import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const kok: Translation<typeof en> = {
  home: "मुखेल पान",
  opensInNewTab: "(नव्या टॅबांत उगडटा)",
  skipToContent: "मुखेल मजकुराकडेन वचात",
  languagePicker: {
    title: "भास",
    find: "भास सोदात",
    hint: "भाशेचें नांव इंग्लीश भाशेंत वा तिच्याच लिपींत टायप करात.",
    found: "{total} पैकीं {count} भासो",
    count: { one: "{count} भास", other: "{count} भासो" },
    noMatches: "कांयच जुळना",
    noLanguageMatches: "“{query}” ह्या सोदाक खंयचीच भास जुळना.",
    showAll: "सगळ्यो {count} दाखयात",
    list: "भासांची वळेरी",
    untranslated: "अजून अणकार जावंक नाशिल्लीं पानां इंग्लीश भाशेंतूच उरतात."
  },
  inEnglish: {
    some: "ह्या पानावयलो कांय मजकूर इंग्लीश भाशेंत आसा.",
    all: "ह्या पानावयलो मजकूर इंग्लीश भाशेंत आसा."
  }
};
