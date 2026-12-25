import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const bn: Translation<typeof en> = {
  notFound: "কারুশিল্প পাওয়া যায়নি",
  eyebrow: "কারুশিল্পের নথি",
  science: {
    name: "KalaVigyan",
    title: "{name}-এর বিজ্ঞান",
    text: "KalaVigyan-এ এটি পড়ুন।"
  },
  record: {
    heading: "নথি",
    family: "গোষ্ঠী",
    state: "রাজ্য",
    place: "স্থান",
    technique: "কৌশল",
    lineage: "পরম্পরা",
    materials: "উপকরণ",
    firstRecorded: "প্রথম নথিভুক্ত",
    bce: "খ্রিস্টপূর্ব {year}"
  },
  lineageAbout: "পরম্পরা সম্পর্কে",
  restoration: {
    eyebrow: "পুনরুদ্ধার",
    title: "আগে ও পরে",
    before: "আগে",
    after: "পরে"
  },
  photographs: {
    eyebrow: "সংগ্রহ থেকে",
    title: "ছবি",
    openImage: "{count}টির মধ্যে ছবি {n} খুলুন",
    openImageDescribed: "{count}টির মধ্যে ছবি {n} খুলুন: {text}",
    alt: "{name}, ছবি {n}"
  },
  films: {
    title: "ফিল্ম",
    filmOf: "{name}-এর ফিল্ম"
  },
  model: {
    eyebrow: "ত্রিমাত্রিক রূপে",
    title: "বস্তুটি, হাতে নিয়ে ঘুরিয়ে দেখার জন্য"
  },
  related: {
    eyebrow: "সম্পর্কিত",
    title: "অন্যান্য ঐতিহ্য",
    explorer: "কারুশিল্প অন্বেষণ খুলুন"
  }
};
