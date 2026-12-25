import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const gu: Translation<typeof en> = {
  home: "મુખપૃષ્ઠ",
  opensInNewTab: "(નવા ટેબમાં ખૂલે છે)",
  skipToContent: "મુખ્ય વિષયવસ્તુ પર જાઓ",
  languagePicker: {
    title: "ભાષા",
    find: "ભાષા શોધો",
    hint: "ભાષાનું નામ અંગ્રેજીમાં અથવા તેની પોતાની લિપિમાં લખો.",
    found: "{total}માંથી {count} ભાષાઓ",
    count: { one: "{count} ભાષા", other: "{count} ભાષાઓ" },
    noMatches: "કોઈ મેળ મળ્યો નથી",
    noLanguageMatches: "“{query}” સાથે કોઈ ભાષા મેળ ખાતી નથી.",
    showAll: "બધી {count} ભાષાઓ બતાવો",
    list: "ભાષાઓ"
  }
};
