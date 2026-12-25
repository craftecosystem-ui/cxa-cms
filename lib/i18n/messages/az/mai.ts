import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/az/en";

export const mai: Translation<typeof en> = {
  metaTitle: "A–Z सूची",
  metaDescription:
    "साइट परक सभ किछु, वर्णानुक्रममे एके सूचीमे: शिल्प, अनुसंधान क्षेत्र, परियोजना सभ, लोक, प्रकाशन, कार्यक्रम आ पृष्ठ।",
  crumb: "A–Z सूची",
  eyebrow: "सूची",
  title: "A–Z सूची",
  deck: {
    one: "साइट परक सभ किछु, एके सूचीमे। {count} प्रविष्टि।",
    other: "साइट परक सभ किछु, एके सूचीमे। {count} प्रविष्टि।"
  },
  letters: "अक्षर",
  noEntries: "कोनो प्रविष्टि नहि",
  otherGloss: "अंक, चिह्न आ A–Z सँ बाहरक अक्षर",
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
    home: "मुख्य पृष्ठ",
    about: "केंद्रक बारेमे",
    research: "अनुसंधान क्षेत्र",
    projects: "परियोजना सभ",
    people: "लोक",
    publications: "प्रकाशन",
    craftExplorer: "शिल्प अन्वेषक",
    gallery: "गैलरी",
    news: "समाचार",
    events: "कार्यक्रम",
    contact: "संपर्क",
    newsletter: "केंद्रक न्यूजलेटर",
    search: "खोज",
    credits: "छायाचित्र साभार",
    az: "A–Z सूची"
  },
  elsewhere: {
    news: "समाचार तिथिक क्रममे {newsroom} पर देल गेल अछि।",
    newsroom: "‘समाचार’ पृष्ठ",
    gallery: "एल्बम {gallery}मे अछि।",
    galleryLink: "गैलरी"
  }
};
