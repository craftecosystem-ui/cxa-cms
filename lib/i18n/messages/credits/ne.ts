import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const ne: Translation<typeof en> = {
  metaTitle: "फोटो श्रेय",
  metaDescription:
    "यस वेबसाइटमा प्रयोग गरिएको हरेक तस्बिर, त्यसका फोटोग्राफर, त्यो प्रकाशित गरिएको अनुमतिपत्र र मूल फाइलको लिङ्कसहित।",
  crumb: "फोटो श्रेय",
  eyebrow: "स्रोत",
  title: "फोटो श्रेय",
  deck: "हरेक तस्बिर, त्यसका फोटोग्राफर र त्यसको अनुमतिपत्र।",
  facts: {
    credited: "श्रेय दिइएका तस्बिरहरू",
    attribution: "श्रेय दिनु अनिवार्य",
    free: "सर्तरहित",
    licences: "अनुमतिपत्रका प्रकारहरू"
  },
  attribution: {
    badge: "श्रेय दिनु अनिवार्य",
    text:
      "CC BY र BY-SA। फोटोग्राफर र अनुमतिपत्रको नाम उल्लेख गर्नुहोस्, र अनुमतिपत्रको लिङ्क दिनुहोस्। BY-SA अन्तर्गतको कृति उही अनुमतिपत्रअन्तर्गत सेयर गर्नुपर्छ।"
  },
  free: {
    badge: "कुनै सर्त छैन",
    text: "सार्वजनिक डोमेन र CC0। केही पनि अनिवार्य छैन, तर श्रेय दिँदा अरूलाई मूल फाइल भेट्टाउन सजिलो हुन्छ।"
  },
  photograph: "तस्बिर: {author}",
  noAuthor: "फोटोग्राफरको नाम अभिलेख गरिएको छैन",
  licence: "अनुमतिपत्र: {licence}",
  original: "Wikimedia Commons मा रहेको मूल फाइल: {title}",
  originalElsewhere: "मूल फाइल: {title}",
  opensInNewTab: "(नयाँ ट्याबमा खुल्छ)"
};
