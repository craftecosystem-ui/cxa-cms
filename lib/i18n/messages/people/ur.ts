import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const ur: Translation<typeof en> = {
  metaTitle: "افراد",
  metaDescription:
    "Centre of Excellence کے اساتذہ، سائنس داں، محققین، طلبہ، عملہ، مہمان اور سابق اراکین، ان کی تحقیقی دلچسپیوں اور مطبوعات کے ساتھ۔",
  eyebrow: "ڈائرکٹری",
  title: "افراد",
  description:
    "مرکز کے محققین، طلبہ اور عملہ، اور وہ سابق اراکین جنہوں نے یہاں کا کام کھڑا کیا۔ نام سے تلاش کریں، یا کردار، شعبہ یا تحقیقی دلچسپی کے مطابق فہرست مختصر کریں۔",
  directory: {
    filterLabel: "ڈائرکٹری کو فلٹر کریں",
    searchLabel: "نام، کردار، شعبہ یا تحقیقی دلچسپی سے افراد کو تلاش کریں",
    searchPlaceholder: "افراد کو تلاش کریں",
    role: "کردار",
    allRoles: "تمام کردار",
    department: "شعبہ",
    allDepartments: "تمام شعبے",
    interest: "تحقیقی دلچسپی",
    allInterests: "تمام تحقیقی دلچسپیاں",
    kindOption: "{label} ({count})",
    noneMatch: "کوئی فرد میل نہیں کھاتا",
    noneMatchFiltered: "ان فلٹرز سے کوئی فرد میل نہیں کھاتا",
    matched: { one: "میل کھانے والے: {total} میں سے {count}", other: "میل کھانے والے: {total} میں سے {count}" },
    everyone: { one: "{count} فرد", other: "{count} افراد" },
    clearAll: "تمام فلٹر ہٹائیں",
    truncated:
      "یہ ڈائرکٹری ایک وقت میں زیادہ سے زیادہ {cap} پروفائل لوڈ کرتی ہے۔ جو شخص یہاں نظر نہیں آ رہا، اسے ڈھونڈنے کے لیے تلاش کریں یا فلٹر لگائیں۔",
    truncatedOmitted: {
      one: "یہ ڈائرکٹری ایک وقت میں زیادہ سے زیادہ {cap} پروفائل لوڈ کرتی ہے، اس لیے {count} مزید فرد یہاں درج نہیں ہے۔ جو شخص یہاں نظر نہیں آ رہا، اسے ڈھونڈنے کے لیے تلاش کریں یا فلٹر لگائیں۔",
      other:
        "یہ ڈائرکٹری ایک وقت میں زیادہ سے زیادہ {cap} پروفائل لوڈ کرتی ہے، اس لیے {count} مزید افراد یہاں درج نہیں ہیں۔ جو شخص یہاں نظر نہیں آ رہا، اسے ڈھونڈنے کے لیے تلاش کریں یا فلٹر لگائیں۔"
    },
    emptyFiltered: "ان فلٹرز سے کوئی فرد میل نہیں کھاتا",
    emptyFilteredText: "مختصر لفظ تلاش کر کے دیکھیں، یا پوری ڈائرکٹری دیکھنے کے لیے فلٹر ہٹائیں۔",
    empty: "ابھی تک کوئی پروفائل شائع نہیں ہوئی ہے",
    emptyText: "پروفائل شائع ہوتے ہی افراد یہاں نظر آنے لگتے ہیں۔"
  },
  person: {
    notFound: "پروفائل نہیں ملی",
    notFoundText: "یہ پروفائل دستیاب نہیں ہے۔",
    portrait: "{name} کی تصویر",
    contacts: "{name} سے رابطہ اور ان کی پروفائلز",
    email: "{name} کو ای میل کریں",
    phone: "{name} کو ٹیلی فون کریں",
    website: "{name} کی ذاتی ویب سائٹ",
    linkedin: "{name} کی LinkedIn پروفائل",
    scholar: "{name} کی Google Scholar پروفائل",
    orcid: "{name} کا ORCID ریکارڈ",
    github: "{name} کی GitHub پروفائل",
    biography: "سوانحی خاکہ",
    interests: "تحقیقی دلچسپیاں",
    publications: "مطبوعات",
    publicationsCount: {
      one: "{count} اشاعت، جس کے مصنفین میں {name} شامل ہیں۔",
      other: "{count} مطبوعات، جن کے مصنفین میں {name} شامل ہیں۔"
    },
    publicationsAll: { one: "مطبوعات کی فہرست میں واحد اندراج", other: "مطبوعات کی فہرست میں تمام {count}" },
    publicationsShown: "اس فہرست میں {count} میں سے تازہ ترین {shown} دی گئی ہیں۔",
    publicationsEvery: "{name} کی تمام مطبوعات دیکھیں",
    view: "دیکھیں",
    viewFor: "اشاعت: {title}",
    projects: "پروجیکٹس",
    projectsCount: {
      one: "{count} پروجیکٹ، جس میں {name} شامل ہیں۔",
      other: "{count} پروجیکٹس، جن میں {name} شامل ہیں۔"
    },
    projectsShown: "یہاں {count} پروجیکٹس میں سے {shown} ہیں۔",
    projectsEvery: "تمام پروجیکٹس دیکھیں",
    talks: "خطابات اور تقریبات",
    talksText: "وہ تقریبات جن میں {name} نے خطاب کیا۔",
    talksShown: "{count} تقریبات میں سے تازہ ترین {shown} دکھائی جا رہی ہیں۔"
  }
};
