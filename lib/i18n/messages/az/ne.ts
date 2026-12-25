import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/az/en";

export const ne: Translation<typeof en> = {
  metaTitle: "A–Z सूची",
  metaDescription:
    "वेबसाइटका सबै कुरा, वर्णानुक्रममा एउटै सूचीमा: हस्तकला, अनुसन्धान क्षेत्र, परियोजना, व्यक्ति, प्रकाशन, कार्यक्रम र पृष्ठ।",
  crumb: "A–Z सूची",
  eyebrow: "सूची",
  title: "A–Z सूची",
  deck: {
    one: "वेबसाइटका सबै कुरा, एउटै सूचीमा। {count} प्रविष्टि।",
    other: "वेबसाइटका सबै कुरा, एउटै सूचीमा। {count} प्रविष्टि।"
  },
  letters: "अक्षरहरू",
  noEntries: "कुनै प्रविष्टि छैन",
  otherGloss: "अङ्क, प्रतीक र A–Z बाहिरका अक्षर",
  kinds: {
    craft: "हस्तकला",
    research: "अनुसन्धान क्षेत्र",
    project: "परियोजना",
    person: "व्यक्ति",
    publication: "प्रकाशन",
    event: "कार्यक्रम",
    page: "पृष्ठ"
  },
  sections: {
    home: "मुख्य पृष्ठ",
    about: "केन्द्रको बारेमा",
    research: "अनुसन्धान क्षेत्रहरू",
    projects: "परियोजनाहरू",
    people: "व्यक्तिहरू",
    publications: "प्रकाशनहरू",
    craftExplorer: "हस्तकला अन्वेषक",
    gallery: "ग्यालरी",
    news: "समाचार",
    events: "कार्यक्रमहरू",
    contact: "सम्पर्क",
    newsletter: "केन्द्रको न्यूजलेटर",
    search: "खोज",
    credits: "फोटो श्रेय",
    az: "A–Z सूची"
  },
  elsewhere: {
    news: "समाचार मितिअनुसार {newsroom} पृष्ठमा सूचीबद्ध छन्।",
    newsroom: "‘समाचार’",
    gallery: "एल्बमहरू {gallery} छन्।",
    galleryLink: "ग्यालरीमा"
  }
};
