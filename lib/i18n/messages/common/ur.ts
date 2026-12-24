import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const ur: Translation<typeof en> = {
  home: "ہوم",
  opensInNewTab: "(نئے ٹیب میں کھلتا ہے)",
  skipToContent: "اصل مواد پر جائیں",
  languagePicker: {
    title: "زبان",
    find: "زبان تلاش کریں",
    hint: "زبان کا نام انگریزی میں یا اس کے اپنے رسم الخط میں لکھیں۔",
    found: "{total} زبانوں میں سے {count}",
    count: { one: "{count} زبان", other: "{count} زبانیں" },
    noMatches: "کوئی میل نہیں ملا",
    noLanguageMatches: "”{query}“ سے کوئی زبان میل نہیں کھاتی۔",
    showAll: "تمام {count} دکھائیں",
    list: "زبانیں",
    untranslated: "جن صفحات کا ابھی ترجمہ نہیں ہوا، وہ انگریزی میں ہی رہتے ہیں۔"
  },
  inEnglish: {
    some: "اس صفحے کا کچھ متن انگریزی میں ہے۔",
    all: "اس صفحے کا متن انگریزی میں ہے۔"
  }
};
