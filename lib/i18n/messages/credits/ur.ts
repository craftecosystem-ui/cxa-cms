import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const ur: Translation<typeof en> = {
  metaTitle: "تصاویر بشکریہ",
  metaDescription:
    "اس سائٹ پر استعمال ہونے والی ہر تصویر: اس کے فوٹوگرافر، وہ لائسنس جس کے تحت وہ شائع کی گئی ہے، اور اصل فائل کا لنک۔",
  crumb: "تصاویر بشکریہ",
  eyebrow: "ماخذ",
  title: "تصاویر بشکریہ",
  deck: "ہر تصویر، اس کے فوٹوگرافر اور اس کا لائسنس۔",
  facts: {
    credited: "بشکریہ کے ساتھ تصاویر",
    attribution: "بشکریہ درج کرنا لازمی",
    free: "شرائط سے آزاد",
    licences: "لائسنس کی اقسام"
  },
  attribution: {
    badge: "بشکریہ درج کرنا لازمی",
    text:
      "CC BY اور BY-SA۔ فوٹوگرافر اور لائسنس کا نام دیں، اور لائسنس کا لنک دیں۔ BY-SA کے تحت آنے والا کام اسی لائسنس کے تحت شیئر کرنا لازمی ہے۔"
  },
  free: {
    badge: "کوئی شرط نہیں",
    text:
      "دائرۂ عام اور CC0۔ کچھ بھی لازمی نہیں، لیکن بشکریہ درج کرنے سے دوسروں کو اصل فائل تک پہنچنے میں مدد ملتی ہے۔"
  },
  photograph: "تصویر: {author}",
  noAuthor: "فوٹوگرافر کا نام درج نہیں",
  licence: "لائسنس: {licence}",
  original: "Wikimedia Commons پر {title} کی اصل فائل",
  originalElsewhere: "{title} کی اصل فائل",
  opensInNewTab: "(نئے ٹیب میں کھلتا ہے)"
};
