import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/az/en";

export const mr: Translation<typeof en> = {
  metaTitle: "A–Z सूची",
  metaDescription:
    "संकेतस्थळावरील सर्व काही, वर्णानुक्रमे एकाच यादीत: हस्तकला, संशोधन क्षेत्रे, प्रकल्प, व्यक्ती, प्रकाशने, कार्यक्रम आणि पाने.",
  crumb: "A–Z सूची",
  eyebrow: "सूची",
  title: "A–Z सूची",
  deck: {
    one: "संकेतस्थळावरील सर्व काही, एकाच यादीत. {count} नोंद.",
    other: "संकेतस्थळावरील सर्व काही, एकाच यादीत. {count} नोंदी."
  },
  letters: "अक्षरे",
  noEntries: "एकही नोंद नाही",
  otherGloss: "अंक, चिन्हे आणि A–Z च्या बाहेरील अक्षरे",
  kinds: {
    craft: "हस्तकला",
    research: "संशोधन क्षेत्र",
    project: "प्रकल्प",
    person: "व्यक्ती",
    publication: "प्रकाशन",
    event: "कार्यक्रम",
    page: "पान"
  },
  sections: {
    home: "मुख्यपृष्ठ",
    about: "केंद्राविषयी",
    research: "संशोधन क्षेत्रे",
    projects: "प्रकल्प",
    people: "व्यक्ती",
    publications: "प्रकाशने",
    craftExplorer: "हस्तकला अन्वेषक",
    gallery: "दालन",
    news: "बातम्या",
    events: "कार्यक्रम",
    contact: "संपर्क",
    newsletter: "केंद्राचे न्यूजलेटर",
    search: "शोध",
    credits: "छायाचित्र श्रेय",
    az: "A–Z सूची"
  },
  elsewhere: {
    news: "बातम्या तारखेनुसार {newsroom} पानावर दिलेल्या आहेत.",
    newsroom: "‘बातम्या’",
    gallery: "अल्बम {gallery} आहेत.",
    galleryLink: "दालनात"
  }
};
