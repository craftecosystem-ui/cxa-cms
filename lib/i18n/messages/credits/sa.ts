import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const sa: Translation<typeof en> = {
  metaTitle: "छायाचित्र-श्रेयः",
  metaDescription:
    "अस्मिन् जालस्थाने उपयुक्तं प्रत्येकं छायाचित्रं, तस्य छायाचित्रकारः, तस्य प्रकाशनस्य अनुज्ञापत्रं, मूलस्य लिङ्कं च।",
  crumb: "छायाचित्र-श्रेयः",
  eyebrow: "स्रोतः",
  title: "छायाचित्र-श्रेयः",
  deck: "प्रत्येकं छायाचित्रं, तस्य छायाचित्रकारः, तस्य अनुज्ञापत्रं च।",
  facts: {
    credited: "श्रेयोनिर्दिष्टानि छायाचित्राणि",
    attribution: "नामोल्लेखम् अपेक्षमाणानि",
    free: "प्रतिबन्ध-रहितानि",
    licences: "अनुज्ञापत्र-प्रकाराः"
  },
  attribution: {
    badge: "नामोल्लेखः अनिवार्यः",
    text:
      "CC BY, BY-SA च। छायाचित्रकारस्य अनुज्ञापत्रस्य च नाम उल्लिखतु, अनुज्ञापत्रस्य लिङ्कं च योजयतु। BY-SA इत्यस्य अन्तर्गता कृतिः समानेन अनुज्ञापत्रेण एव वितरणीया।"
  },
  free: {
    badge: "कोऽपि प्रतिबन्धः नास्ति",
    text:
      "सार्वजनिक-डोमेन् CC0 च। किमपि न अपेक्षितम्, किन्तु श्रेयसः निर्देशः अन्येभ्यः मूलं प्राप्तुं साहाय्यं करोति।"
  },
  photograph: "छायाचित्रम्: {author}",
  noAuthor: "छायाचित्रकारः न अभिलिखितः",
  licence: "अनुज्ञापत्रम्: {licence}",
  original: "Wikimedia Commons इत्यत्र {title} इत्यस्य मूलम्",
  originalElsewhere: "{title} इत्यस्य मूलम्",
  opensInNewTab: "(नूतने पटले उद्घाट्यते)"
};
