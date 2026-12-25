import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const as: Translation<typeof en> = {
  metaTitle: "বাতৰি",
  metaTitlePage: "বাতৰি, পৃষ্ঠা {page}",
  metaDescription: "কেন্দ্ৰৰ গৱেষণালব্ধ ফলাফল, নিযুক্তি, ক্ষেত্ৰ-অধ্যয়নৰ টোকা আৰু ঘোষণা, নতুনবোৰ প্ৰথমে।",
  feedTitleRss: "বাতৰি (RSS)",
  feedTitleAtom: "বাতৰি (Atom)",
  crumb: "বাতৰি",
  eyebrow: "বাতৰি",
  title: "বাতৰি",
  deck: "কেন্দ্ৰৰ পৰা, নতুনবোৰ প্ৰথমে।",
  category: {
    eyebrow: "বাতৰি",
    deck: "{name} শ্ৰেণীৰ প্ৰবন্ধ, নতুনবোৰ প্ৰথমে।",
    metaTitle: "{name}, বাতৰি",
    notFound: "শ্ৰেণী পোৱা নগ’ল"
  },
  tag: {
    eyebrow: "বাতৰিৰ বিষয়",
    deck: "{name} বিষয়ৰ প্ৰবন্ধ, নতুনবোৰ প্ৰথমে।",
    metaTitle: "{name}, বাতৰি",
    notFound: "বিষয় পোৱা নগ’ল",
    events: { one: "এই বিষয়ত {count}টা অনুষ্ঠান", other: "এই বিষয়ত {count}টা অনুষ্ঠান" }
  },
  filters: {
    label: "বাতৰি ফিল্টাৰ কৰক",
    category: "শ্ৰেণী",
    all: "সকলো",
    remove: "এই ফিল্টাৰ আঁতৰাওক"
  },
  readStory: "সম্পূৰ্ণ বাতৰিটো পঢ়ক",
  minutes: { one: "পঢ়িবলৈ {count} মিনিট", other: "পঢ়িবলৈ {count} মিনিট" },
  showing: {
    one: "{count}টা প্ৰবন্ধৰ ভিতৰত {shown}টা দেখুওৱা হৈছে",
    other: "{count}টা প্ৰবন্ধৰ ভিতৰত {shown}টা দেখুওৱা হৈছে"
  },
  listHeading: "প্ৰবন্ধ",
  allNews: "সকলো বাতৰি",
  emptyTitle: "প্ৰথম বাতৰিটো আহি আছে",
  emptyText: "ই প্ৰকাশ হোৱাৰ লগে লগে জানিবলৈ তলৰ এটা ফিড অনুসৰণ কৰক।",
  scopeEmptyTitle: "ইয়াত এতিয়ালৈকে একো নাই",
  scopeEmptyText: "ইয়াৰ অন্তৰ্গত কোনো প্ৰবন্ধ প্ৰকাশ হোৱাৰ লগে লগে সেয়া ইয়াত দেখা যাব।",
  pastEndTitle: "পৃষ্ঠা {page} নাই",
  firstPage: "প্ৰথম পৃষ্ঠালৈ উভতি যাওক",
  article: {
    notFound: "প্ৰবন্ধ পোৱা নগ’ল",
    updated: "আপডেট: {date}",
    contents: "এই প্ৰবন্ধত",
    listen: "এই প্ৰবন্ধটো শুনক",
    readNext: "ইয়াৰ পিছত পঢ়ক",
    moreIn: "{name} শ্ৰেণীৰ আৰু প্ৰবন্ধ",
    allIn: "{name} শ্ৰেণীৰ সকলো প্ৰবন্ধ",
    newsletterTitle: "পৰৱৰ্তী বাতৰি, আপোনাৰ ইনবক্সত।",
    newsletterNote: "তাৰিখ আৰু প্ৰতিবেদন, বছৰত মাত্ৰ কেইখনমান চিঠি।"
  },
  feedsEyebrow: "বাতৰি অনুসৰণ কৰক",
  feedsTitle: "যিকোনো ফিড ৰিডাৰ। কোনো একাউণ্টৰ প্ৰয়োজন নাই।",
  rss: "RSS ফিড",
  atom: "Atom ফিড"
};
