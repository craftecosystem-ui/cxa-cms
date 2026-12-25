import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/events/en";

export const bn: Translation<typeof en> = {
  metaTitle: "অনুষ্ঠান",
  metaTitleYear: "{year} সালের অনুষ্ঠান",
  metaTitlePage: "অনুষ্ঠান, পাতা {page}",
  metaDescription: "কেন্দ্রের কর্মশালা, আলোচনাসভা ও বক্তৃতা: যা এখনও হবে, আর যা ইতিমধ্যে হয়ে গেছে।",
  metaDescriptionYear: "{year} সালে কেন্দ্র যা আয়োজন করেছে বা যার পরিকল্পনা করেছে, তার সবকিছু।",
  crumb: "অনুষ্ঠান",
  eyebrow: "দিনপঞ্জি",
  title: "অনুষ্ঠান",
  deck: "কর্মশালা, আলোচনাসভা ও বক্তৃতা। সময়গুলি ভারতীয় প্রমাণ সময় অনুযায়ী দেওয়া হয়েছে।",
  upcoming: "আসন্ন অনুষ্ঠান",
  past: "পুরোনো অনুষ্ঠান",
  albums: "ছবির অ্যালবাম",
  soonTitle: "পরের তারিখ এখনও ঘোষণা করা হয়নি।",
  soonText: "তারিখ ঠিক হলেই তা এখানে দেখা যাবে।",
  soonAction: "নিউজলেটার পান",
  running: "এখন চলছে",
  upcomingNoMatch: "কোনও আসন্ন অনুষ্ঠান মেলে না।",
  upcomingCap: "মোট {count}টির মধ্যে প্রথম {shown}টি দেখানো হচ্ছে। বাকিগুলি দেখতে একটি বছর বেছে নিন।",
  showingAll: {
    one: "একটিমাত্র পুরোনো অনুষ্ঠান দেখানো হচ্ছে",
    other: "সব মিলিয়ে {count}টি পুরোনো অনুষ্ঠান দেখানো হচ্ছে"
  },
  showingRange: "মোট {count}টি পুরোনো অনুষ্ঠান, দেখানো হচ্ছে {first}–{last}",
  pastEndTitle: "পাতা {page} নেই",
  firstPage: "প্রথম পাতায় ফিরে যান",
  noMatchTitle: "কোনও অনুষ্ঠান মেলে না",
  noMatchText: "অন্য কোনও বছর বা বিষয় বেছে দেখুন।",
  clear: "ফিল্টার সরান",
  event: {
    notFound: "অনুষ্ঠান পাওয়া যায়নি",
    eyebrow: "অনুষ্ঠান",
    dateFact: "{year}, ভারতীয় প্রমাণ সময়",
    facts: {
      speakers: { one: "বক্তা", other: "বক্তা" },
      sessions: { one: "অধিবেশন", other: "অধিবেশন" },
      photographs: { one: "ছবি", other: "ছবি" }
    },
    programme: "অনুষ্ঠানসূচি",
    programmeNote: "অধিবেশনের সময়গুলি ভারতীয় প্রমাণ সময় অনুযায়ী।",
    timeTbc: "সময় এখনও নিশ্চিত হয়নি",
    speakers: "বক্তারা",
    videos: { one: "ভিডিও", other: "ভিডিও" },
    videoTitle: "{title}-এর ভিডিও",
    finished: "সমাপ্ত",
    finishedTitle: "এই অনুষ্ঠানটি শেষ হয়েছে।",
    finishedText: "এর ছবিগুলি নিচে আছে।",
    photographs: "ছবি",
    calendar: "ক্যালেন্ডারে যোগ করুন",
    details: "বিবরণ",
    format: "মাধ্যম",
    venue: "অনুষ্ঠানস্থল",
    address: "ঠিকানা",
    map: "মানচিত্র",
    mapLink: "অবস্থানটি খুলুন",
    online: "যোগ দেওয়ার লিংক",
    onlineLink: "অনলাইন কক্ষটি খুলুন",
    capacity: "ধারণক্ষমতা",
    places: { one: "{count}টি আসন", other: "{count}টি আসন" },
    topics: "বিষয়",
    fromEvent: "অনুষ্ঠান থেকে",
    pictures: "ছবি",
    openImage: "{count}টির মধ্যে ছবি {n} পুরো স্ক্রিনে খুলুন",
    openImageDescribed: "{count}টির মধ্যে ছবি {n} পুরো স্ক্রিনে খুলুন: {text}",
    switchedOff: "এই মুহূর্তে পুরো সাইটে নিবন্ধন বন্ধ রাখা হয়েছে।"
  },
  modes: {
    IN_PERSON: "সশরীরে",
    ONLINE: "অনলাইন",
    HYBRID: "হাইব্রিড"
  },
  filters: {
    label: "দিনপঞ্জি ছেঁকে নিন",
    year: "বছর",
    allYears: "সব বছর",
    remove: "এই ফিল্টারটি সরান"
  }
};
