import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const ks: Translation<typeof en> = {
  notFound: {
    eyebrow: "غلطی 404",
    title: "یہِ صفہٕ چھُنہٕ وُنی یتہِ",
    body: "ممکن چھُ زِ یہِ پتہٕ آسہِ لیٚکھنہٕ پتہٕ بدلیومُت، یا یہِ چیز آسہِ ہٹاونہٕ آمٕژ۔ تلاش کرنہٕ سٟتؠ چھُ " +
    "یہِ عام طور میلان — مواد چھُ تقریباً ہمیشہ سایٹس پؠٹھ کُنہِ بییہِ پتس پؠٹھ موجود۔",
    search: "سایٹس منٛز کٔرِو تلاش",
    home: "اہم صفس پؠٹھ گٔژھِو",
    placesHeading: "سارِوٕے کھوتہٕ زیٛادٕ لِنک گژھنہٕ وٲلؠ صفہٕ",
    places: {
      research: "تحقیقی میدان",
      projects: "پروجیکٹ",
      publications: "مطبوعات",
      people: "افراد",
      craftExplorer: "دستکٲری دریافت",
      news: "خبرہٕ",
      events: "تقریبات",
      contact: "رٲبطہٕ"
    }
  },
  error: {
    eyebrow: "کینٛہہ گوٚو غلط",
    title: "یہِ صفہٕ آو نہٕ لوڈ کرنہٕ",
    body: "غلطی چھےٚ سانہِ طرفہٕ، تُہٕنٛدِ طرفہٕ نہٕ۔ بیٚیہِ کوٗشِش کرنہٕ سٟتؠ چھُ اکثر کٲم سپدان — اصل مسئلہٕ چھُ عام طور عارضی آسان۔",
    reference: "حوالہٕ: {digest}",
    retry: "بیٚیہِ کٔرِو کوٗشِش",
    home: "اہم صفس پؠٹھ گٔژھِو"
  }
};
