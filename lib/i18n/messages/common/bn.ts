import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const bn: Translation<typeof en> = {
  home: "মূল পাতা",
  opensInNewTab: "(নতুন ট্যাবে খোলে)",
  skipToContent: "মূল বিষয়বস্তুতে যান",
  languageMenu: {
    trigger: "ভাষা",
    title: "এই সাইটের ভাষা",
    close: "ভাষার সেটিং বন্ধ করুন",
    remembered: "আপনার পছন্দ এই ব্রাউজারেই রাখা থাকে।"
  },
  inEnglish: {
    some: "এই পাতার কিছু লেখা ইংরেজিতে রয়েছে।",
    all: "এই পাতার লেখা ইংরেজিতে রয়েছে।"
  }
};
