import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const sd: Translation<typeof en> = {
  notFound: "دستڪاري نه ملي",
  eyebrow: "دستڪاريءَ جو رڪارڊ",
  science: {
    name: "KalaVigyan",
    title: "{name} جي سائنس",
    text: "ان بابت KalaVigyan تي پڙهو."
  },
  record: {
    heading: "رڪارڊ",
    family: "صنف",
    state: "رياست",
    place: "جاءِ",
    technique: "ٽيڪنڪ",
    lineage: "روايت",
    materials: "مواد",
    firstRecorded: "پهريون ڀيرو رڪارڊ ٿيل",
    bce: "{year} عام دور کان پهرين"
  },
  lineageAbout: "روايت بابت",
  restoration: {
    eyebrow: "بحالي",
    title: "اڳ ۽ پوءِ",
    before: "اڳ",
    after: "پوءِ"
  },
  photographs: {
    eyebrow: "ذخيري مان",
    title: "تصويرون",
    openImage: "ڪل {count} مان تصوير {n} کوليو",
    openImageDescribed: "ڪل {count} مان تصوير {n} کوليو: {text}",
    alt: "{name}، تصوير {n}"
  },
  films: {
    title: "فلمون",
    filmOf: "{name} جي فلم"
  },
  model: {
    eyebrow: "ٽه رخي صورت ۾",
    title: "شيءِ، جنهن کي توهان هٿن ۾ ڦيرائي ڏسي سگھو ٿا"
  },
  related: {
    eyebrow: "لاڳاپيل",
    title: "دستڪاريءَ جون ٻيون روايتون",
    explorer: "دستڪاريءَ جي دريافت کوليو"
  }
};
