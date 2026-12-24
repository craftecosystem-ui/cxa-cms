import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const hi: Translation<typeof en> = {
  home: "मुखपृष्ठ",
  opensInNewTab: "(नए टैब में खुलता है)",
  skipToContent: "मुख्य सामग्री पर जाएँ",
  languageMenu: {
    trigger: "भाषा",
    title: "इस साइट की भाषा",
    close: "भाषा सेटिंग बंद करें",
    remembered: "आपकी पसंद इसी ब्राउज़र में सहेजी जाती है।"
  }
};
