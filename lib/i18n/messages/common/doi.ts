import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const doi: Translation<typeof en> = {
  home: "मुक्ख सफा",
  opensInNewTab: "(नमें टैब च खुलदा ऐ)",
  skipToContent: "मुक्ख सामग्री पर जाओ",
  languagePicker: {
    title: "भाशा",
    find: "भाशा तोपो",
    placeholder: "कुसै बी लिपि च भाशा तोपो",
    count: { one: "{count} भाशा", other: "{count} भाशां" },
    noMatches: "कोई मेल नेईं लब्भा",
    noLanguageMatches: "“{query}” कन्नै कोई भाशा मेल नेईं खंदी।",
    showAll: "सारियां {count} भाशां दस्सो",
    suggested: "सुझाई गेदियां भाशां",
    all: "सारियां भाशां",
    list: "भाशां",
    untranslated: "जिनें सफें दा अजें अनुवाद नेईं होआ, ओह् अंग्रेजी च गै रौंह्दे न।"
  },
  inEnglish: {
    some: "इस सफे दा किश पाठ अंग्रेजी च ऐ।",
    all: "इस सफे दा पाठ अंग्रेजी च ऐ।"
  }
};
