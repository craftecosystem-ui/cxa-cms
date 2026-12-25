import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const ur: Translation<typeof en> = {
  metaTitle: "خبریں",
  metaTitlePage: "خبریں، صفحہ {page}",
  metaDescription: "مرکز کی جانب سے تحقیق کے نتائج، تقرریاں، میدانی کام کی یادداشتیں اور اعلانات، تازہ ترین پہلے۔",
  feedTitleRss: "خبریں (RSS)",
  feedTitleAtom: "خبریں (Atom)",
  crumb: "خبریں",
  eyebrow: "خبریں",
  title: "خبریں",
  deck: "مرکز سے، تازہ ترین پہلے۔",
  category: {
    eyebrow: "خبریں",
    deck: "زمرہ {name} میں درج مضامین، تازہ ترین پہلے۔",
    metaTitle: "{name}، خبریں",
    notFound: "زمرہ نہیں ملا"
  },
  tag: {
    eyebrow: "خبروں کا موضوع",
    deck: "{name} کے موضوع پر مضامین، تازہ ترین پہلے۔",
    metaTitle: "{name}، خبریں",
    notFound: "موضوع نہیں ملا",
    events: { one: "اس موضوع پر {count} تقریب", other: "اس موضوع پر {count} تقریبات" }
  },
  filters: {
    label: "خبروں کو فلٹر کریں",
    category: "زمرہ",
    all: "تمام",
    remove: "یہ فلٹر ہٹائیں"
  },
  readStory: "پوری خبر پڑھیں",
  minutes: { one: "پڑھنے میں {count} منٹ", other: "پڑھنے میں {count} منٹ" },
  showing: { one: "یہاں {count} مضمون میں سے {shown} ہے", other: "یہاں {count} مضامین میں سے {shown} ہیں" },
  listHeading: "مضامین",
  allNews: "تمام خبریں",
  emptyTitle: "پہلی خبر جلد آ رہی ہے",
  emptyText: "اس کی اشاعت کی اطلاع پانے کے لیے نیچے دی گئی کوئی فیڈ فالو کریں۔",
  scopeEmptyTitle: "یہاں ابھی کچھ نہیں ہے",
  scopeEmptyText: "جیسے ہی اس کے تحت کوئی مضمون درج ہوگا، وہ یہاں نظر آئے گا۔",
  pastEndTitle: "صفحہ {page} موجود نہیں ہے",
  firstPage: "پہلے صفحے پر واپس جائیں",
  article: {
    notFound: "مضمون نہیں ملا",
    updated: "تازہ کاری: {date}",
    contents: "اس مضمون میں",
    listen: "یہ مضمون سنیں",
    readNext: "اس کے بعد پڑھیں",
    moreIn: "{name} کے مزید مضامین",
    allIn: "{name} کے تمام مضامین",
    newsletterTitle: "اگلی خبر، آپ کے ان باکس میں۔",
    newsletterNote: "تاریخیں اور رپورٹیں، سال میں چند خطوط۔"
  },
  feedsEyebrow: "خبروں کو فالو کریں",
  feedsTitle: "کوئی بھی فیڈ ریڈر۔ کسی اکاؤنٹ کی ضرورت نہیں۔",
  rss: "RSS فیڈ",
  atom: "Atom فیڈ"
};
