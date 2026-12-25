import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const ks: Translation<typeof en> = {
  notFound: "دستکٲری چھےٚ نہٕ میلان",
  eyebrow: "دستکٲری ریکارڈ",
  science: {
    name: "KalaVigyan",
    title: "{name} ہٕنٛز سائنس",
    text: "یہِ پٔرِو KalaVigyan پؠٹھ۔"
  },
  record: {
    heading: "ریکارڈ",
    family: "خاندان",
    state: "ریاست",
    place: "جاے",
    technique: "تکنیک",
    lineage: "روایت",
    materials: "مواد",
    firstRecorded: "گۄڈٕ درٕج",
    bce: "{year} عام دورٕ برونٹھ"
  },
  lineageAbout: "روایتہِ متعلق",
  restoration: {
    eyebrow: "بحالی",
    title: "برٛونٛہہ تہٕ پتہٕ",
    before: "بحال کرنہٕ برٛونٛہہ",
    after: "بحال کرنہٕ پتہٕ"
  },
  photographs: {
    eyebrow: "ذخیرٕ منٛزٕ",
    title: "تصویرہٕ",
    openImage: "کُل {count} منٛزٕ تصویر {n} کھولِو",
    openImageDescribed: "کُل {count} منٛزٕ تصویر {n} کھولِو: {text}",
    alt: "{name}، تصویر {n}"
  },
  films: {
    title: "فلمہٕ",
    filmOf: "فلم: {name}"
  },
  model: {
    eyebrow: "ترٛےٚ جہتی شکلہِ منٛز",
    title: "یہِ چیز، اتھن منٛز پھیرنہٕ خٲطرٕ"
  },
  related: {
    eyebrow: "وابستہٕ",
    title: "بییہِ دستکٲری روایات",
    explorer: "دستکٲری دریافت کھولِو"
  }
};
