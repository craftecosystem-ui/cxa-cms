import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/events/en";

export const as: Translation<typeof en> = {
  metaTitle: "অনুষ্ঠান",
  metaTitleYear: "{year} চনৰ অনুষ্ঠান",
  metaTitlePage: "অনুষ্ঠান, পৃষ্ঠা {page}",
  metaDescription:
    "কেন্দ্ৰৰ কৰ্মশালা, আলোচনাচক্ৰ আৰু বক্তৃতা: যিবোৰ এতিয়াও অনুষ্ঠিত হ’বলৈ বাকী, আৰু যিবোৰ ইতিমধ্যে অনুষ্ঠিত হৈছে।",
  metaDescriptionYear: "{year} চনত কেন্দ্ৰই আয়োজন কৰা বা আয়োজনৰ পৰিকল্পনা কৰা সকলো অনুষ্ঠান।",
  crumb: "অনুষ্ঠান",
  eyebrow: "দিনলিপি",
  title: "অনুষ্ঠান",
  deck: "কৰ্মশালা, আলোচনাচক্ৰ আৰু বক্তৃতা। সকলো সময় ভাৰতীয় মান সময় অনুসৰি।",
  upcoming: "আগন্তুক অনুষ্ঠান",
  past: "পূৰ্বৰ অনুষ্ঠান",
  albums: "আলোকচিত্ৰৰ এলবাম",
  soonTitle: "পৰৱৰ্তী তাৰিখ এতিয়াও ঘোষণা কৰা হোৱা নাই।",
  soonText: "তাৰিখ নিৰ্ধাৰণ হোৱাৰ লগে লগে ইয়াত দেখা যাব।",
  soonAction: "নিউজলেটাৰৰ গ্ৰাহক হওক",
  running: "এতিয়া চলি আছে",
  upcomingNoMatch: "কোনো আগন্তুক অনুষ্ঠান মিলা নাই।",
  upcomingCap: "{count}টাৰ ভিতৰত প্ৰথম {shown}টা দেখুওৱা হৈছে। বাকীবোৰ চাবলৈ এটা বছৰ বাছনি কৰক।",
  showingAll: { one: "একমাত্ৰ পূৰ্বৰ অনুষ্ঠানটো দেখুওৱা হৈছে", other: "সকলো {count}টা পূৰ্বৰ অনুষ্ঠান দেখুওৱা হৈছে" },
  showingRange: "{count}টা পূৰ্বৰ অনুষ্ঠানৰ ভিতৰত {first}–{last} দেখুওৱা হৈছে",
  pastEndTitle: "পৃষ্ঠা {page} নাই",
  firstPage: "প্ৰথম পৃষ্ঠালৈ উভতি যাওক",
  noMatchTitle: "কোনো অনুষ্ঠান মিলা নাই",
  noMatchText: "আন এটা বছৰ বা বিষয় বাছি চাওক।",
  clear: "ফিল্টাৰবোৰ আঁতৰাওক",
  event: {
    notFound: "অনুষ্ঠান পোৱা নগ’ল",
    eyebrow: "অনুষ্ঠান",
    dateFact: "{year}, ভাৰতীয় মান সময়",
    facts: {
      speakers: { one: "বক্তা", other: "বক্তা" },
      sessions: { one: "অধিৱেশন", other: "অধিৱেশন" },
      photographs: { one: "আলোকচিত্ৰ", other: "আলোকচিত্ৰ" }
    },
    programme: "কাৰ্যসূচী",
    programmeNote: "অধিৱেশনৰ সময় ভাৰতীয় মান সময় অনুসৰি।",
    timeTbc: "সময় এতিয়াও নিশ্চিত কৰা হোৱা নাই",
    speakers: "বক্তাসকল",
    videos: { one: "ভিডিঅ’", other: "ভিডিঅ’" },
    videoTitle: "ভিডিঅ’: {title}",
    finished: "সমাপ্ত",
    finishedTitle: "এই অনুষ্ঠান সমাপ্ত হৈছে।",
    finishedText: "ইয়াৰ আলোকচিত্ৰ তলত আছে।",
    photographs: "আলোকচিত্ৰ",
    calendar: "কেলেণ্ডাৰত যোগ কৰক",
    details: "বিৱৰণ",
    format: "মাধ্যম",
    venue: "অনুষ্ঠানস্থলী",
    address: "ঠিকনা",
    map: "মানচিত্ৰত",
    mapLink: "অৱস্থানটো খোলক",
    online: "যোগদানৰ লিংক",
    onlineLink: "অনলাইন কক্ষটো খোলক",
    capacity: "ধাৰণক্ষমতা",
    places: { one: "{count}খন আসন", other: "{count}খন আসন" },
    topics: "বিষয়",
    fromEvent: "অনুষ্ঠানৰ পৰা",
    pictures: "ছবি",
    openImage: "{count}খন আলোকচিত্ৰৰ ভিতৰত আলোকচিত্ৰ {n} সম্পূৰ্ণ স্ক্ৰীনত খোলক",
    openImageDescribed: "{count}খন আলোকচিত্ৰৰ ভিতৰত আলোকচিত্ৰ {n} সম্পূৰ্ণ স্ক্ৰীনত খোলক: {text}",
    switchedOff: "এই মুহূৰ্তত সমগ্ৰ ৱেবছাইটত পঞ্জীয়ন বন্ধ আছে।"
  },
  modes: {
    IN_PERSON: "সশৰীৰে",
    ONLINE: "অনলাইন",
    HYBRID: "হাইব্ৰিড"
  },
  filters: {
    label: "দিনলিপি ফিল্টাৰ কৰক",
    year: "বছৰ",
    allYears: "সকলো বছৰ",
    remove: "এই ফিল্টাৰ আঁতৰাওক"
  }
};
