import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/az/en";

export const hi: Translation<typeof en> = {
  metaTitle: "A–Z सूची",
  metaDescription:
    "साइट पर सब कुछ, वर्णानुक्रम में एक ही सूची में: शिल्प, अनुसंधान क्षेत्र, परियोजनाएँ, लोग, प्रकाशन, कार्यक्रम और पृष्ठ।",
  crumb: "A–Z सूची",
  eyebrow: "सूची",
  title: "A–Z सूची",
  deck: {
    one: "साइट पर सब कुछ, एक ही सूची में। {count} प्रविष्टि।",
    other: "साइट पर सब कुछ, एक ही सूची में। {count} प्रविष्टियाँ।"
  },
  letters: "अक्षर",
  noEntries: "कोई प्रविष्टि नहीं",
  otherGloss: "अंक, प्रतीक और A–Z के बाहर के अक्षर",
  kinds: {
    craft: "शिल्प",
    research: "अनुसंधान क्षेत्र",
    project: "परियोजना",
    person: "व्यक्ति",
    publication: "प्रकाशन",
    event: "कार्यक्रम",
    page: "पृष्ठ"
  },
  sections: {
    home: "मुखपृष्ठ",
    about: "केंद्र के बारे में",
    research: "अनुसंधान क्षेत्र",
    projects: "परियोजनाएँ",
    people: "लोग",
    publications: "प्रकाशन",
    craftExplorer: "शिल्प अन्वेषक",
    gallery: "गैलरी",
    news: "समाचार",
    events: "कार्यक्रम",
    contact: "संपर्क",
    newsletter: "केंद्र का न्यूज़लेटर",
    search: "खोज",
    credits: "छायाचित्र साभार",
    az: "A–Z सूची"
  },
  elsewhere: {
    news: "समाचार तिथि के क्रम में {newsroom} पर दिए गए हैं।",
    newsroom: "‘समाचार’ पृष्ठ",
    gallery: "एल्बम {gallery} में हैं।",
    galleryLink: "गैलरी"
  }
};
