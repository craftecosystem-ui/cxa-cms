import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const hi: Translation<typeof en> = {
  home: "मुखपृष्ठ",
  beta: "बीटा",
  opensInNewTab: "(नए टैब में खुलता है)",
  skipToContent: "मुख्य सामग्री पर जाएँ",
  languageMenu: {
    trigger: "भाषा",
    title: "इस साइट की भाषा",
    betaNote: "हिन्दी और बांग्ला नए जोड़े गए हैं। जिन हिस्सों का अनुवाद अभी नहीं हुआ है, वे अंग्रेज़ी में दिखाए जाते हैं।",
    close: "भाषा सेटिंग बंद करें",
    remembered: "आपकी पसंद इसी ब्राउज़र में सहेजी जाती है।"
  }
};
