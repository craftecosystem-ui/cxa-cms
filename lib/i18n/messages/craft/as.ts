import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const as: Translation<typeof en> = {
  notFound: "কাৰুশিল্প পোৱা নগ’ল",
  eyebrow: "কাৰুশিল্পৰ অভিলেখ",
  science: {
    name: "KalaVigyan",
    title: "{name} কাৰুশিল্পৰ বিজ্ঞান",
    text: "ইয়াক KalaVigyan-ত পঢ়ক।"
  },
  record: {
    heading: "অভিলেখ",
    family: "বৰ্গ",
    state: "ৰাজ্য",
    place: "স্থান",
    technique: "কৌশল",
    lineage: "পৰম্পৰা",
    materials: "সামগ্ৰী",
    firstRecorded: "প্ৰথম নথিভুক্ত",
    bce: "খ্ৰীষ্টপূৰ্ব {year}"
  },
  lineageAbout: "পৰম্পৰাৰ বিষয়ে",
  restoration: {
    eyebrow: "পুনৰুদ্ধাৰ",
    title: "আগত আৰু পিছত",
    before: "আগত",
    after: "পিছত"
  },
  photographs: {
    eyebrow: "সংগ্ৰহৰ পৰা",
    title: "আলোকচিত্ৰ",
    openImage: "{count}খন আলোকচিত্ৰৰ ভিতৰত আলোকচিত্ৰ {n} খোলক",
    openImageDescribed: "{count}খন আলোকচিত্ৰৰ ভিতৰত আলোকচিত্ৰ {n} খোলক: {text}",
    alt: "{name}, আলোকচিত্ৰ {n}"
  },
  films: {
    title: "ফিল্ম",
    filmOf: "ফিল্ম: {name}"
  },
  model: {
    eyebrow: "ত্ৰিমাত্ৰিক ৰূপত",
    title: "বস্তুটো, হাতত লৈ ঘূৰাই চাবলৈ"
  },
  related: {
    eyebrow: "সম্পৰ্কীয়",
    title: "অন্যান্য কাৰুশিল্প পৰম্পৰা",
    explorer: "কাৰুশিল্প অন্বেষণ খোলক"
  }
};
