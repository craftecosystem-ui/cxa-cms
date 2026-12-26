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
  },
  network: {
    eyebrow: "افراد اور پروجیکٹس",
    title: "کون کس پر کام کرتا ہے",
    intro:
      "ہر چہرہ مرکز کا ایک رکن ہے، جو دھاگوں سے ان سب پروجیکٹس سے جڑا ہے جن پر وہ کام کرتے ہیں۔ دو میدانوں کے بیچ کے چہرے دونوں میدانوں میں کام کرتے ہیں۔ اساتذہ اور مرکز کی ٹیم پورے خاکے کے گرد ایک حلقہ بناتے ہیں۔",
    introAreas:
      "ہر چہرہ مرکز کا ایک رکن ہے، جو دھاگوں سے ان سب پروجیکٹس یا میدانوں سے جڑا ہے جن میں وہ کام کرتے ہیں۔ میدانوں کے بیچ کے چہرے ان سب میدانوں میں کام کرتے ہیں۔ مرکز کی ٹیم کے باقی اراکین پورے خاکے کے گرد ایک حلقہ بناتے ہیں۔",
    label: "تحقیقی میدان، ان کے پروجیکٹس اور ان پر کام کرنے والے افراد",
    listLabel: "یہی خاکہ، فہرست کی صورت میں",
    ringLabel: "اساتذہ اور مرکز کی ٹیم",
    ringLabelTeam: "مرکز کی ٹیم",
    legendFaculty: "اساتذہ",
    legendScholars: "محققین، اسکالرز اور عملہ",
    legendProject: "پروجیکٹ",
    legendCompleted: "مکمل پروجیکٹ",
    hintPointer: "کسی چہرے یا پروجیکٹ پر پوائنٹر لے جائیں تاکہ معلوم ہو کہ وہ کون یا کیا ہے۔",
    hintTouch: "کسی چہرے یا پروجیکٹ پر ٹیپ کریں تاکہ معلوم ہو کہ وہ کون یا کیا ہے۔",
    hintKeys: "تیر والی کلیدوں سے خاکے میں آگے پیچھے جائیں۔",
    project: "پروجیکٹ",
    completedIn: "مکمل · {area}",
    people: { one: "{count} فرد", other: "{count} افراد" },
    withNames: "{names} کے ساتھ",
    withMore: { one: "{names} اور {count} مزید فرد کے ساتھ", other: "{names} اور {count} مزید افراد کے ساتھ" },
    separator: "، ",
    pair: "{name}: {detail}",
    viewProfile: "پروفائل دیکھیں",
    viewProject: "پروجیکٹ دیکھیں",
    capped: "خاکے میں پروجیکٹس کی پہلی {count} رکنیتیں دکھائی گئی ہیں؛ ہر میدان کے صفحے پر سب افراد درج ہیں۔"
  }
};
