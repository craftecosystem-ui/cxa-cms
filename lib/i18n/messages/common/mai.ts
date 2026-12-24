import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const mai: Translation<typeof en> = {
  home: "मुख्य पृष्ठ",
  opensInNewTab: "(नव टैबमे खुजैत अछि)",
  skipToContent: "मुख्य सामग्री पर जाउ",
  languagePicker: {
    title: "भाषा",
    find: "भाषा ताकू",
    hint: "भाषाक नाम अंग्रेजीमे वा ओकर अपन लिपिमे लिखू।",
    found: "{total}मेसँ {count} भाषा",
    count: { one: "{count} भाषा", other: "{count} भाषा" },
    noMatches: "कोनो मेल नहि भेटल",
    noLanguageMatches: "“{query}”सँ कोनो भाषा मेल नहि खाइत अछि।",
    showAll: "सभ {count} भाषा देखाउ",
    list: "भाषा सभ",
    untranslated: "जे पृष्ठ एखन धरि अनूदित नहि भेल अछि, से अंग्रेजीमे रहैत अछि।"
  },
  inEnglish: {
    some: "एहि पृष्ठक किछु पाठ अंग्रेजीमे अछि।",
    all: "एहि पृष्ठक पाठ अंग्रेजीमे अछि।"
  }
};
