import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const gu: Translation<typeof en> = {
  home: "મુખપૃષ્ઠ",
  opensInNewTab: "(નવા ટેબમાં ખૂલે છે)",
  skipToContent: "મુખ્ય વિષયવસ્તુ પર જાઓ",
  languagePicker: {
    title: "ભાષા",
    find: "ભાષા શોધો",
    placeholder: "કોઈ પણ લિપિમાં ભાષા શોધો",
    count: { one: "{count} ભાષા", other: "{count} ભાષાઓ" },
    noMatches: "કોઈ મેળ મળ્યો નથી",
    noLanguageMatches: "“{query}” સાથે કોઈ ભાષા મેળ ખાતી નથી.",
    showAll: "બધી {count} ભાષાઓ બતાવો",
    suggested: "સૂચવેલી ભાષાઓ",
    all: "બધી ભાષાઓ",
    list: "ભાષાઓ",
    untranslated: "જે પૃષ્ઠોનો હજી અનુવાદ થયો નથી તે અંગ્રેજીમાં જ રહે છે."
  },
  inEnglish: {
    some: "આ પૃષ્ઠનું કેટલુંક લખાણ અંગ્રેજીમાં છે.",
    all: "આ પૃષ્ઠનું લખાણ અંગ્રેજીમાં છે."
  }
};
