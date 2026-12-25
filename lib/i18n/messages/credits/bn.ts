import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const bn: Translation<typeof en> = {
  metaTitle: "আলোকচিত্র-সৌজন্য",
  metaDescription: "এই সাইটে ব্যবহৃত প্রতিটি ছবি: তার আলোকচিত্রী, যে লাইসেন্সে সেটি প্রকাশিত, এবং মূল ফাইলের লিংক।",
  crumb: "আলোকচিত্র-সৌজন্য",
  eyebrow: "উৎস",
  title: "আলোকচিত্র-সৌজন্য",
  deck: "প্রতিটি ছবি, তার আলোকচিত্রী ও তার লাইসেন্স।",
  facts: {
    credited: "সৌজন্য উল্লেখ-সহ ছবি",
    attribution: "সৌজন্য উল্লেখ আবশ্যক",
    free: "শর্তমুক্ত",
    licences: "লাইসেন্সের ধরন"
  },
  attribution: {
    badge: "সৌজন্য উল্লেখ আবশ্যক",
    text:
      "CC BY ও BY-SA। আলোকচিত্রী ও লাইসেন্সের নাম উল্লেখ করুন, এবং লাইসেন্সের লিংক দিন। BY-SA কাজ একই লাইসেন্সে শেয়ার করতে হবে।"
  },
  free: {
    badge: "কোনও শর্ত নেই",
    text: "পাবলিক ডোমেন ও CC0। কিছুই আবশ্যক নয়, তবে সৌজন্য উল্লেখ করলে অন্যরা মূল ফাইলটি খুঁজে পান।"
  },
  photograph: "ছবি: {author}",
  noAuthor: "আলোকচিত্রীর নাম নথিভুক্ত নেই",
  licence: "লাইসেন্স: {licence}",
  original: "Wikimedia Commons-এ {title}-এর মূল ফাইল",
  originalElsewhere: "{title}-এর মূল ফাইল",
  opensInNewTab: "(নতুন ট্যাবে খোলে)"
};
