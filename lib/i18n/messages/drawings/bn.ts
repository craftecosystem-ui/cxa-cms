import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const bn: Translation<typeof en> = {
  rings: {
    label:
      "কারুশিল্পের নকশার বলয়গুলি, যা পাঁচটি লক্ষ্যের একটি নেটওয়ার্কের চারপাশে ধীরে ধীরে ঘুরছে: সংরক্ষণ, উপলব্ধি, অনুসন্ধান, সৃষ্টি ও সংযোগ।",
    inscription: "{name} · {institute} · ",
    institute: "আইআইটি খড়্গপুর",
    aims: {
      preserve: "বাঁচান",
      understand: "বুঝুন",
      discover: "খুঁজুন",
      create: "গড়ুন",
      connect: "জুড়ুন"
    }
  }
};
