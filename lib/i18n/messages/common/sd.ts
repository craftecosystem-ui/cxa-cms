import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const sd: Translation<typeof en> = {
  home: "مک صفحو",
  opensInNewTab: "(نئين ٽيب ۾ کلندو)",
  skipToContent: "سڌو مواد ڏانهن وڃو",
  languagePicker: {
    title: "ٻولي",
    find: "ٻولي ڳوليو",
    placeholder: "ڪنهن به لپيءَ ۾ ٻولي ڳوليو",
    count: { one: "{count} ٻولي", other: "{count} ٻوليون" },
    noMatches: "ڪجھ به نه مليو",
    noLanguageMatches: "“{query}” سان ڪا به ٻولي نٿي ملي.",
    showAll: "سڀ {count} ڏيکاريو",
    suggested: "تجويز ڪيل",
    all: "سڀ ٻوليون",
    list: "ٻوليون",
    untranslated: "جن صفحن جو اڃا ترجمو نه ٿيو آهي، اهي انگريزي ۾ ئي رهن ٿا."
  },
  inEnglish: {
    some: "هن صفحي جو ڪجھ متن انگريزي ۾ آهي.",
    all: "هن صفحي جو متن انگريزي ۾ آهي."
  }
};
