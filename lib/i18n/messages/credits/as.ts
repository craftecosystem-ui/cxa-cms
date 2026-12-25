import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const as: Translation<typeof en> = {
  metaTitle: "আলোকচিত্ৰৰ সৌজন্য",
  metaDescription:
    "এই ৱেবছাইটত ব্যৱহাৰ কৰা প্ৰতিখন আলোকচিত্ৰ: ইয়াৰ আলোকচিত্ৰশিল্পী, ই কোন লাইচেঞ্চৰ অধীনত প্ৰকাশিত, আৰু মূল ফাইলৰ লিংক।",
  crumb: "আলোকচিত্ৰৰ সৌজন্য",
  eyebrow: "উৎস",
  title: "আলোকচিত্ৰৰ সৌজন্য",
  deck: "প্ৰতিখন আলোকচিত্ৰ, তাৰ আলোকচিত্ৰশিল্পী আৰু তাৰ লাইচেঞ্চ।",
  facts: {
    credited: "সৌজন্য উল্লেখ কৰা আলোকচিত্ৰ",
    attribution: "সৌজন্য উল্লেখ বাধ্যতামূলক",
    free: "চৰ্তমুক্ত",
    licences: "লাইচেঞ্চৰ প্ৰকাৰ"
  },
  attribution: {
    badge: "সৌজন্য উল্লেখ বাধ্যতামূলক",
    text:
      "CC BY আৰু BY-SA। আলোকচিত্ৰশিল্পী আৰু লাইচেঞ্চৰ নাম উল্লেখ কৰক, আৰু লাইচেঞ্চৰ লিংক দিয়ক। BY-SA কাম একে লাইচেঞ্চৰ অধীনতেই শ্বেয়াৰ কৰিব লাগিব।"
  },
  free: {
    badge: "কোনো চৰ্ত নাই",
    text: "ৰাজহুৱা ক্ষেত্ৰ আৰু CC0। একো বাধ্যতামূলক নহয়, কিন্তু সৌজন্য উল্লেখে আনক মূল ফাইলটো বিচাৰি পোৱাত সহায় কৰে।"
  },
  photograph: "আলোকচিত্ৰ: {author}",
  noAuthor: "আলোকচিত্ৰশিল্পীৰ নাম নথিভুক্ত নাই",
  licence: "লাইচেঞ্চ: {licence}",
  original: "Wikimedia Commons-ত {title}-ৰ মূল ফাইল",
  originalElsewhere: "{title}-ৰ মূল ফাইল",
  opensInNewTab: "(নতুন টেবত খোল খায়)"
};
