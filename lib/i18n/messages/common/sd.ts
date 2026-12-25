import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const sd: Translation<typeof en> = {
  home: "مک صفحو",
  opensInNewTab: "(نئين ٽيب ۾ کلندو)",
  skipToContent: "سڌو مواد ڏانهن وڃو",
  languagePicker: {
    title: "ٻولي",
    find: "ٻولي ڳوليو",
    hint: "ٻوليءَ جو نالو انگريزي ۾ يا ان جي پنهنجي لپيءَ ۾ ٽائيپ ڪريو.",
    found: "{total} ٻولين مان {count}",
    count: { one: "{count} ٻولي", other: "{count} ٻوليون" },
    noMatches: "ڪجھ به نه مليو",
    noLanguageMatches: "“{query}” سان ڪا به ٻولي نٿي ملي.",
    showAll: "سڀ {count} ڏيکاريو",
    list: "ٻوليون"
  }
};
