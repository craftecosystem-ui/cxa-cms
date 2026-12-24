import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const bn: Translation<typeof en> = {
  notFound: {
    eyebrow: "ত্রুটি 404",
    title: "এই পাতাটি আর এখানে নেই",
    body: "ঠিকানাটি লিখে রাখার পরে হয়তো বদলে গেছে, অথবা বিষয়টি সরিয়ে নেওয়া হয়েছে। খুঁজলে সাধারণত পাওয়া যায় — বিষয়বস্তু প্রায় সবসময়ই এই সাইটেই অন্য কোনও ঠিকানায় থাকে।",
    search: "সাইটে খুঁজুন",
    home: "মূল পাতায় যান",
    placesHeading: "সবচেয়ে বেশি লিংক করা পাতাগুলি",
    places: {
      research: "গবেষণার ক্ষেত্র",
      projects: "প্রকল্প",
      publications: "প্রকাশনা",
      people: "ব্যক্তিবর্গ",
      craftExplorer: "কারুশিল্প অন্বেষণ",
      news: "সংবাদ",
      events: "অনুষ্ঠান",
      contact: "যোগাযোগ"
    }
  },
  error: {
    eyebrow: "কিছু একটা গোলমাল হয়েছে",
    title: "এই পাতাটি খোলা গেল না",
    body: "ত্রুটিটি আমাদের দিকের, আপনার নয়। আবার চেষ্টা করলে প্রায়ই পাতাটি খুলে যায় — এমন সমস্যা সাধারণত অল্প সময়ের।",
    reference: "সূত্র: {digest}",
    retry: "আবার চেষ্টা করুন",
    home: "মূল পাতায় যান"
  }
};
