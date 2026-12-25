import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/az/en";

export const sa: Translation<typeof en> = {
  metaTitle: "A–Z सूची",
  metaDescription:
    "जालस्थाने विद्यमानं सर्वम् एकस्यां वर्णानुक्रम-सूच्याम्: हस्तकलाः, अनुसन्धानक्षेत्राणि, परियोजनाः, जनाः, प्रकाशनानि, कार्यक्रमाः, पृष्ठानि च।",
  crumb: "A–Z सूची",
  eyebrow: "सूची",
  title: "A–Z सूची",
  deck: {
    one: "जालस्थाने विद्यमानं सर्वम्, एकस्याम् एव सूच्याम्। प्रविष्टि-सङ्ख्या: {count}।",
    other: "जालस्थाने विद्यमानं सर्वम्, एकस्याम् एव सूच्याम्। प्रविष्टि-सङ्ख्या: {count}।"
  },
  letters: "अक्षराणि",
  noEntries: "काऽपि प्रविष्टिः नास्ति",
  otherGloss: "अङ्काः, चिह्नानि, A–Z इत्यस्मात् बहिः स्थितानि अक्षराणि च",
  kinds: {
    craft: "हस्तकला",
    research: "अनुसन्धानक्षेत्रम्",
    project: "परियोजना",
    person: "व्यक्तिः",
    publication: "प्रकाशनम्",
    event: "कार्यक्रमः",
    page: "पृष्ठम्"
  },
  sections: {
    home: "मुख्यपृष्ठम्",
    about: "केन्द्रविषये",
    research: "अनुसन्धानक्षेत्राणि",
    projects: "परियोजनाः",
    people: "जनाः",
    publications: "प्रकाशनानि",
    craftExplorer: "हस्तकला-अन्वेषकः",
    gallery: "चित्रवीथिका",
    news: "वार्ताः",
    events: "कार्यक्रमाः",
    contact: "सम्पर्कः",
    newsletter: "केन्द्रस्य वार्तापत्रम्",
    search: "अन्वेषणम्",
    credits: "छायाचित्र-श्रेयः",
    az: "A–Z सूची"
  },
  elsewhere: {
    news: "वार्ताः दिनाङ्क-क्रमेण {newsroom} इति पृष्ठे सूचीकृताः।",
    newsroom: "‘वार्ताः’",
    gallery: "चित्रसञ्चयाः {gallery} इति पृष्ठे सन्ति।",
    galleryLink: "‘चित्रवीथिका’"
  }
};
