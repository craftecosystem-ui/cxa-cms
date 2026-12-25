import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const ur: Translation<typeof en> = {
  notFound: "دستکاری نہیں ملی",
  eyebrow: "دستکاری کا ریکارڈ",
  science: {
    name: "KalaVigyan",
    title: "{name} کی سائنس",
    text: "اسے KalaVigyan پر پڑھیں۔"
  },
  record: {
    heading: "ریکارڈ",
    family: "صنف",
    state: "ریاست",
    place: "مقام",
    technique: "تکنیک",
    lineage: "روایت",
    materials: "مواد",
    firstRecorded: "پہلی بار درج",
    bce: "{year} ق م"
  },
  lineageAbout: "روایت کے بارے میں",
  restoration: {
    eyebrow: "بحالی",
    title: "پہلے اور بعد میں",
    before: "پہلے",
    after: "بعد میں"
  },
  photographs: {
    eyebrow: "ذخیرے سے",
    title: "تصاویر",
    openImage: "کل {count} میں سے تصویر {n} کھولیں",
    openImageDescribed: "کل {count} میں سے تصویر {n} کھولیں: {text}",
    alt: "{name}، تصویر {n}"
  },
  films: {
    title: "فلمیں",
    filmOf: "{name} کی فلم"
  },
  model: {
    eyebrow: "سہ جہتی صورت میں",
    title: "شے، جسے آپ ہاتھوں میں گھما کر دیکھ سکتے ہیں"
  },
  related: {
    eyebrow: "متعلقہ",
    title: "دستکاری کی دیگر روایات",
    explorer: "دستکاری کی دریافت کھولیں"
  }
};
