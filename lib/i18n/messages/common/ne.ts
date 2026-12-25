import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const ne: Translation<typeof en> = {
  home: "मुख्य पृष्ठ",
  opensInNewTab: "(नयाँ ट्याबमा खुल्छ)",
  skipToContent: "मुख्य सामग्रीमा जानुहोस्",
  languagePicker: {
    title: "भाषा",
    find: "भाषा खोज्नुहोस्",
    hint: "भाषाको नाम अङ्ग्रेजीमा वा त्यसको आफ्नै लिपिमा टाइप गर्नुहोस्।",
    found: "{total} मध्ये {count} भाषा",
    count: { one: "{count} भाषा", other: "{count} भाषा" },
    noMatches: "कुनै मेल भेटिएन",
    noLanguageMatches: "“{query}” सँग मेल खाने कुनै भाषा छैन।",
    showAll: "सबै {count} देखाउनुहोस्",
    list: "भाषाहरूको सूची"
  }
};
