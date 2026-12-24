import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const ks: Translation<typeof en> = {
  home: "اہم صفہٕ",
  opensInNewTab: "(نَوِ ٹیبس منٛز کھُلان)",
  skipToContent: "اہم مواد کُن گٔژھِو",
  languagePicker: {
    title: "زبان",
    find: "زبان کٔرِو تلاش",
    placeholder: "کُنہِ تہِ رسم الخطس منٛز کٔرِو زبان تلاش",
    count: { one: "{count} زبان", other: "{count} زبانہٕ" },
    noMatches: "کانٛہہ مطٲبق نتیجہٕ نہٕ",
    noLanguageMatches: "“{query}” سٟتؠ چھےٚ نہٕ کانٛہہ زبان مطٲبق۔",
    showAll: "سٲری {count} ہٲوِو",
    suggested: "تجویز شُدہ",
    all: "سٲری زبانہٕ",
    list: "زبانہٕ",
    untranslated: "یِمن صفن ہُنٛد ترجمہٕ وُنی چھُنہٕ کرنہٕ آمُت، تِم چھِ انگریٖزی منٛز روزان۔"
  },
  inEnglish: {
    some: "یتھ صفُک کینٛہہ متن چھُ انگریٖزی منٛز۔",
    all: "یتھ صفُک متن چھُ انگریٖزی منٛز۔"
  }
};
