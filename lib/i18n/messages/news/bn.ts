import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const bn: Translation<typeof en> = {
  metaTitle: "সংবাদ",
  metaTitlePage: "সংবাদ, পাতা {page}",
  metaDescription: "কেন্দ্রের গবেষণালব্ধ ফল, নিয়োগ, ক্ষেত্রসমীক্ষার টীকা ও ঘোষণা, নতুনগুলি আগে।",
  feedTitleRss: "সংবাদ (RSS)",
  feedTitleAtom: "সংবাদ (Atom)",
  crumb: "সংবাদ",
  eyebrow: "সংবাদ",
  title: "সংবাদ",
  deck: "কেন্দ্র থেকে, নতুনগুলি আগে।",
  category: {
    eyebrow: "সংবাদ",
    deck: "{name} শ্রেণির প্রবন্ধ, নতুনগুলি আগে।",
    metaTitle: "{name}, সংবাদ",
    notFound: "শ্রেণি পাওয়া যায়নি"
  },
  tag: {
    eyebrow: "সংবাদের বিষয়",
    deck: "{name} বিষয়ের প্রবন্ধ, নতুনগুলি আগে।",
    metaTitle: "{name}, সংবাদ",
    notFound: "বিষয় পাওয়া যায়নি",
    events: { one: "এই বিষয়ে {count}টি অনুষ্ঠান", other: "এই বিষয়ে {count}টি অনুষ্ঠান" }
  },
  filters: {
    label: "সংবাদ ছেঁকে নিন",
    category: "শ্রেণি",
    all: "সব",
    remove: "এই ফিল্টারটি সরান"
  },
  readStory: "পুরো সংবাদটি পড়ুন",
  minutes: { one: "পড়তে {count} মিনিট", other: "পড়তে {count} মিনিট" },
  showing: {
    one: "মোট {count}টি প্রবন্ধের মধ্যে {shown}টি দেখানো হচ্ছে",
    other: "মোট {count}টি প্রবন্ধের মধ্যে {shown}টি দেখানো হচ্ছে"
  },
  listHeading: "প্রবন্ধ",
  allNews: "সব সংবাদ",
  emptyTitle: "প্রথম সংবাদটি শিগগিরই আসছে",
  emptyText: "সেটি প্রকাশিত হলেই জানতে নিচের যে কোনও ফিড অনুসরণ করুন।",
  scopeEmptyTitle: "এখানে এখনও কিছু নেই",
  scopeEmptyText: "এর অধীনে কোনও প্রবন্ধ রাখা হলেই তা এখানে দেখা যাবে।",
  pastEndTitle: "পাতা {page} নেই",
  firstPage: "প্রথম পাতায় ফিরে যান",
  article: {
    notFound: "প্রবন্ধ পাওয়া যায়নি",
    updated: "আপডেট: {date}",
    contents: "এই প্রবন্ধে",
    listen: "এই প্রবন্ধটি শুনুন",
    readNext: "এরপর পড়ুন",
    moreIn: "{name} শ্রেণির আরও প্রবন্ধ",
    allIn: "{name} শ্রেণির সব প্রবন্ধ",
    newsletterTitle: "পরের সংবাদ, আপনার ইনবক্সে।",
    newsletterNote: "তারিখ ও প্রতিবেদন, বছরে মাত্র কয়েকটি চিঠি।"
  },
  feedsEyebrow: "সংবাদ অনুসরণ করুন",
  feedsTitle: "যে কোনও ফিড রিডার। কোনও অ্যাকাউন্ট লাগে না।",
  rss: "RSS ফিড",
  atom: "Atom ফিড"
};
