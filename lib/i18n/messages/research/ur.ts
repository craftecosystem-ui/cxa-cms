import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const ur: Translation<typeof en> = {
  metaTitle: "تحقیقی میدان",
  metaDescription:
    "وہ میدان جن میں مرکز کام کرتا ہے، ہر میدان میں جاری پروجیکٹس، اور وہ افراد جو ان سب میں کام کرتے ہیں۔",
  crumb: "تحقیق",
  eyebrow: "تحقیق",
  title: "تحقیقی میدان",
  noun: { singular: "تحقیقی میدان", plural: "تحقیقی میدان" },
  emptyTitle: "دکھانے کے لیے کوئی تحقیقی میدان نہیں ہے",
  emptyText: "اس وقت دکھانے کے لیے کوئی تحقیقی میدان نہیں ہے۔",
  projectCount: { one: "{count} پروجیکٹ", other: "{count} پروجیکٹس" },
  publicationCount: { one: "{count} اشاعت", other: "{count} مطبوعات" },
  areaDetail: "{projects} اور {publications}",
  card: {
    projects: "پروجیکٹس",
    publications: "مطبوعات",
    explore: "یہ میدان دیکھیں"
  },
  index: {
    titleThree: "ہر دستکاری کو سمجھنے کے تین طریقے۔",
    deck: "ہر میدان اپنے پروجیکٹس، مطبوعات اور افراد کو یکجا کرتا ہے۔",
    area: "میدان {number}",
    projects: { one: "پروجیکٹ", other: "پروجیکٹس" },
    publications: { one: "اشاعت", other: "مطبوعات" },
    projectsLabel: { one: "اس میدان میں {count} پروجیکٹ", other: "اس میدان میں {count} پروجیکٹس" },
    publicationsLabel: { one: "اس میدان میں {count} اشاعت", other: "اس میدان میں {count} مطبوعات" },
    scienceName: "KalaVigyan",
    scienceTitle: "دستکاری کی سائنس",
    scienceText: "ہر مواد کیا کرتا ہے اور کیوں، یہ KalaVigyan پر پڑھیں۔"
  },
  area: {
    notFound: "تحقیقی میدان نہیں ملا",
    eyebrow: "تحقیقی میدان {number}",
    atAGlance: "ایک نظر میں",
    scienceTitle: "دابو چھپائی کی سائنس",
    scienceText: "دابو کا اندراج KalaVigyan پر پڑھیں۔",
    peopleEyebrow: "افراد",
    peopleTitle: "اس میدان میں کام کرنے والے افراد",
    peopleMore: "اس میدان کے ہر پروجیکٹ کے صفحے پر اس کی پوری ٹیم دی گئی ہے۔",
    othersEyebrow: "تحقیق",
    othersTwo: "دیگر دو میدان",
    othersTitle: "دیگر تحقیقی میدان",
    allAreas: "تمام تحقیقی میدان"
  }
};
