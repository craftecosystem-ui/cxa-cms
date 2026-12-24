import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const hi: Translation<typeof en> = {
  home: "मुखपृष्ठ",
  opensInNewTab: "(नए टैब में खुलता है)",
  skipToContent: "मुख्य सामग्री पर जाएँ",
  languagePicker: {
    title: "भाषा",
    find: "भाषा खोजें",
    hint: "भाषा का नाम अंग्रेज़ी में या उसकी अपनी लिपि में लिखें।",
    found: "{total} में से {count} भाषाएँ",
    count: { one: "{count} भाषा", other: "{count} भाषाएँ" },
    noMatches: "कोई परिणाम नहीं",
    noLanguageMatches: "“{query}” से मेल खाती कोई भाषा नहीं मिली।",
    showAll: "सभी {count} दिखाएँ",
    list: "भाषाएँ",
    untranslated: "जिन पृष्ठों का अनुवाद अभी नहीं हुआ है, वे अंग्रेज़ी में ही रहते हैं।"
  },
  inEnglish: {
    some: "इस पृष्ठ का कुछ पाठ अंग्रेज़ी में है।",
    all: "इस पृष्ठ का पाठ अंग्रेज़ी में है।"
  }
};
