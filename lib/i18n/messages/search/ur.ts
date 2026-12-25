import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/search/en";

export const ur: Translation<typeof en> = {
  metaTitle: "تلاش",
  metaTitleQuery: "تلاش: {query}",
  metaDescription: "مرکز کی تحقیق، مطبوعات، خبروں، تقریبات، افراد اور دستکاری کے ذخیرے میں تلاش کریں۔",
  metaDescriptionQuery: "سائٹ پر وہ سب کچھ جو ”{query}“ سے میل کھاتا ہے۔",
  crumb: "تلاش",
  eyebrow: "تلاش",
  title: "سائٹ میں تلاش کریں",
  deck: "دستکاریاں، افراد، مطبوعات، تقریبات اور صفحات۔",
  label: "سائٹ میں تلاش کریں",
  placeholder: "کوئی دستکاری، فرد، اشاعت، مقام…",
  submit: "تلاش کریں",
  filterLabel: "نتیجے کی قسم",
  all: "تمام",
  facets: {
    page: "صفحات",
    person: "افراد",
    researchArea: "تحقیق",
    project: "پروجیکٹس",
    publication: "مطبوعات",
    post: "خبریں",
    event: "تقریبات",
    craft: "دستکاریاں",
    album: "البم",
    file: "فائلیں",
    content: "دیگر"
  },
  types: {
    page: "صفحہ",
    person: "فرد",
    researchArea: "تحقیقی میدان",
    project: "پروجیکٹ",
    publication: "اشاعت",
    post: "خبر",
    event: "تقریب",
    craft: "دستکاری",
    album: "البم",
    file: "فائل",
    content: "مواد"
  },
  results: { one: "”{query}“ کے لیے {count} نتیجہ", other: "”{query}“ کے لیے {count} نتائج" },
  resultsHeading: "نتائج",
  showingAll: { one: "یہاں واحد نتیجہ ہے۔", other: "یہاں تمام {count} نتائج ہیں۔" },
  showingFirst:
    "{count} میں سے پہلے {shown} نتائج دکھائے جا رہے ہیں۔ تلاش کو محدود کرنے کے لیے کوئی اور لفظ شامل کریں۔",
  notWhat: "جو چاہیے تھا، وہ نہیں ملا؟",
  browseAz: "A–Z فہرست دیکھیں",
  photographs: { one: "{count} تصویر", other: "{count} تصاویر" },
  noneTitle: "”{query}“ سے کچھ بھی میل نہیں کھاتا",
  noneText: "کوئی اور لفظ تلاش کر کے دیکھیں، یا A–Z فہرست دیکھیں۔",
  noneTyped: "اس قسم کی کوئی چیز ”{query}“ سے میل نہیں کھاتی۔",
  allTypes: "تمام اقسام میں تلاش کریں",
  latestNews: "تازہ ترین خبریں",
  featuredProjects: "منتخب پروجیکٹس"
};
