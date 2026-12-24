import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const as: Translation<typeof en> = {
  notFound: {
    eyebrow: "ত্ৰুটি 404",
    title: "এই পৃষ্ঠাটো এতিয়া ইয়াত নাই",
    body: "ঠিকনাটো লিখি ৰখাৰ পিছত হয়তো সলনি হৈছে, বা বিষয়বস্তুটো আঁতৰোৱা হৈছে। সন্ধান কৰিলে সাধাৰণতে পোৱা যায় — বিষয়বস্তু প্ৰায় সদায় এই ৱেবছাইটতে বেলেগ ঠিকনাত থাকে।",
    search: "ৱেবছাইটত সন্ধান কৰক",
    home: "মূল পৃষ্ঠালৈ যাওক",
    placesHeading: "আটাইতকৈ বেছি লিংক কৰা পৃষ্ঠাসমূহ",
    places: {
      research: "গৱেষণাৰ ক্ষেত্ৰ",
      projects: "প্ৰকল্প",
      publications: "প্ৰকাশন",
      people: "ব্যক্তিসকল",
      craftExplorer: "কাৰুশিল্প অন্বেষণ",
      news: "বাতৰি",
      events: "অনুষ্ঠান",
      contact: "যোগাযোগ"
    }
  },
  error: {
    eyebrow: "কিবা এটা ভুল হ’ল",
    title: "এই পৃষ্ঠাটো লোড কৰিব পৰা নগ’ল",
    body: "ত্ৰুটিটো আমাৰ ফালৰ, আপোনাৰ ফালৰ নহয়। পুনৰ চেষ্টা কৰিলে প্ৰায়ে পৃষ্ঠাটো খোল খায় — এনে সমস্যা সাধাৰণতে ক্ষন্তেকীয়া।",
    reference: "সূত্ৰ: {digest}",
    retry: "পুনৰ চেষ্টা কৰক",
    home: "মূল পৃষ্ঠালৈ যাওক"
  }
};
