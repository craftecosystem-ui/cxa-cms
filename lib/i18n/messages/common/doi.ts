import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const doi: Translation<typeof en> = {
  home: "मुक्ख सफा",
  opensInNewTab: "(नमें टैब च खुलदा ऐ)",
  skipToContent: "मुक्ख सामग्री पर जाओ",
  languagePicker: {
    title: "भाशा",
    find: "भाशा तोपो",
    hint: "भाशा दा नां अंग्रेजी च जां उसदी अपनी लिपि च लिखो।",
    found: "{total} चा {count} भाशां",
    count: { one: "{count} भाशा", other: "{count} भाशां" },
    noMatches: "कोई मेल नेईं लब्भा",
    noLanguageMatches: "“{query}” कन्नै कोई भाशा मेल नेईं खंदी।",
    showAll: "सारियां {count} भाशां दस्सो",
    list: "भाशां"
  }
};
