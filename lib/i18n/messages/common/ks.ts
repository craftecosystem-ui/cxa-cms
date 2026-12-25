import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const ks: Translation<typeof en> = {
  home: "اہم صفہٕ",
  opensInNewTab: "(نٔوِس ٹیبس منٛز کھُلان)",
  skipToContent: "اہم مواد کُن گٔژھِو",
  languagePicker: {
    title: "زبان",
    find: "زبان کٔرِو تلاش",
    hint: "زبانہِ ہُنٛد ناو انگریٖزی منٛز یا تمہِ زبانہِ ہٕنٛدِس پنٕنِس رسم الخطس منٛز ٹائپ کٔرِو۔",
    found: "{total} زبانن منٛزٕ {count}",
    count: { one: "{count} زبان", other: "{count} زبانہٕ" },
    noMatches: "کانٛہہ مطٲبق نتیجہٕ نہٕ",
    noLanguageMatches: "“{query}” سٟتؠ چھےٚ نہٕ کانٛہہ زبان مطٲبق۔",
    showAll: "سٲری {count} ہٲوِو",
    list: "زبانہٕ",
    untranslated: "یِمن صفن ہُنٛد ترجمہٕ وُنی چھُنہٕ کرنہٕ آمُت، تِم چھِ انگریٖزی منٛز روزان۔"
  },
  inEnglish: {
    some: "یتھ صفُک کینٛہہ متن چھُ انگریٖزی منٛز۔",
    all: "یتھ صفُک متن چھُ انگریٖزی منٛز۔"
  }
};
