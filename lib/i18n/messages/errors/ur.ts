import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const ur: Translation<typeof en> = {
  notFound: {
    eyebrow: "خرابی 404",
    title: "یہ صفحہ اب یہاں نہیں ہے",
    body: "ممکن ہے یہ پتہ لکھے جانے کے بعد بدل گیا ہو، یا وہ مواد ہٹا دیا گیا ہو۔ تلاش کرنے پر عموماً مل جاتا ہے — مواد تقریباً ہمیشہ کسی دوسرے پتے پر اسی سائٹ پر موجود رہتا ہے۔",
    search: "سائٹ میں تلاش کریں",
    home: "ہوم پیج پر جائیں",
    placesHeading: "سب سے زیادہ لنک کیے گئے صفحات",
    places: {
      research: "تحقیقی میدان",
      projects: "پروجیکٹس",
      publications: "مطبوعات",
      people: "افراد",
      craftExplorer: "دستکاری کی دریافت",
      news: "خبریں",
      events: "تقریبات",
      contact: "رابطہ"
    }
  },
  error: {
    eyebrow: "کچھ غلط ہو گیا",
    title: "یہ صفحہ لوڈ نہیں ہو سکا",
    body: "خرابی ہماری طرف سے ہے، آپ کی طرف سے نہیں۔ دوبارہ کوشش کرنے پر اکثر صفحہ کھل جاتا ہے — ایسی خرابی عموماً چند لمحوں کی ہوتی ہے۔",
    reference: "حوالہ: {digest}",
    retry: "دوبارہ کوشش کریں",
    home: "ہوم پیج پر جائیں"
  }
};
