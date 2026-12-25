import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/az/en";

export const ta: Translation<typeof en> = {
  metaTitle: "A–Z அட்டவணை",
  metaDescription:
    "தளத்தில் உள்ள அனைத்தும், அகர வரிசையில் ஒரே பட்டியலில்: கைவினைகள், ஆராய்ச்சிப் பகுதிகள், திட்டங்கள், நபர்கள், வெளியீடுகள், நிகழ்வுகள் மற்றும் பக்கங்கள்.",
  crumb: "A–Z அட்டவணை",
  eyebrow: "அட்டவணை",
  title: "A–Z அட்டவணை",
  deck: {
    one: "தளத்தில் உள்ள அனைத்தும், ஒரே பட்டியலில். {count} பதிவு.",
    other: "தளத்தில் உள்ள அனைத்தும், ஒரே பட்டியலில். {count} பதிவுகள்."
  },
  letters: "எழுத்துகள்",
  noEntries: "பதிவு எதுவும் இல்லை",
  otherGloss: "எண்கள், குறியீடுகள் மற்றும் A–Z வரிசைக்கு வெளியே உள்ள எழுத்துகள்",
  kinds: {
    craft: "கைவினை",
    research: "ஆராய்ச்சிப் பகுதி",
    project: "திட்டம்",
    person: "நபர்",
    publication: "வெளியீடு",
    event: "நிகழ்வு",
    page: "பக்கம்"
  },
  sections: {
    home: "முகப்பு",
    about: "மையத்தைப் பற்றி",
    research: "ஆராய்ச்சிப் பகுதிகள்",
    projects: "திட்டங்கள்",
    people: "நபர்கள்",
    publications: "வெளியீடுகள்",
    craftExplorer: "கைவினை ஆராய்வு",
    gallery: "படத்தொகுப்பு",
    news: "செய்திகள்",
    events: "நிகழ்வுகள்",
    contact: "தொடர்பு கொள்ள",
    newsletter: "மையத்தின் செய்தி மடல்",
    search: "தேடல்",
    credits: "புகைப்பட நன்றி",
    az: "A–Z அட்டவணை"
  },
  elsewhere: {
    news: "செய்திகள் தேதி வரிசைப்படி {newsroom} பக்கத்தில் பட்டியலிடப்பட்டுள்ளன.",
    newsroom: "‘செய்திகள்’",
    gallery: "ஆல்பங்கள் {gallery} பக்கத்தில் உள்ளன.",
    galleryLink: "‘படத்தொகுப்பு’"
  }
};
