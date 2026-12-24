import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const bn: Translation<typeof en> = {
  home: "মূল পাতা",
  beta: "বিটা",
  opensInNewTab: "(নতুন ট্যাবে খোলে)",
  skipToContent: "মূল বিষয়বস্তুতে যান",
  languageMenu: {
    trigger: "ভাষা",
    title: "এই সাইটের ভাষা",
    betaNote: "হিন্দি ও বাংলা সদ্য যোগ করা হয়েছে। যে অংশগুলির অনুবাদ এখনও হয়নি, সেগুলি ইংরেজিতে দেখানো হয়।",
    close: "ভাষার সেটিং বন্ধ করুন",
    remembered: "আপনার পছন্দ এই ব্রাউজারেই রাখা থাকে।"
  }
};
