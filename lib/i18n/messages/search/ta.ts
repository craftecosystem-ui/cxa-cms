import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/search/en";

export const ta: Translation<typeof en> = {
  metaTitle: "தேடல்",
  metaTitleQuery: "தேடல்: {query}",
  metaDescription:
    "மையத்தின் ஆராய்ச்சி, வெளியீடுகள், செய்திகள், நிகழ்வுகள், நபர்கள், கைவினைக் களஞ்சியம் ஆகியவற்றில் தேடுக.",
  metaDescriptionQuery: "“{query}” என்பதுடன் பொருந்தும், தளத்தில் உள்ள அனைத்தும்.",
  crumb: "தேடல்",
  eyebrow: "தேடல்",
  title: "தளத்தில் தேடுக",
  deck: "கைவினைகள், நபர்கள், வெளியீடுகள், நிகழ்வுகள் மற்றும் பக்கங்கள்.",
  label: "தளத்தில் தேடுக",
  placeholder: "ஒரு கைவினை, ஒரு நபர், ஒரு வெளியீடு, ஓர் இடம்…",
  submit: "தேடுக",
  filterLabel: "முடிவின் வகை",
  all: "அனைத்தும்",
  facets: {
    page: "பக்கங்கள்",
    person: "நபர்கள்",
    researchArea: "ஆராய்ச்சி",
    project: "திட்டங்கள்",
    publication: "வெளியீடுகள்",
    post: "செய்திகள்",
    event: "நிகழ்வுகள்",
    craft: "கைவினைகள்",
    album: "ஆல்பங்கள்",
    file: "கோப்புகள்",
    content: "பிற"
  },
  types: {
    page: "பக்கம்",
    person: "நபர்",
    researchArea: "ஆராய்ச்சிப் பகுதி",
    project: "திட்டம்",
    publication: "வெளியீடு",
    post: "செய்தி",
    event: "நிகழ்வு",
    craft: "கைவினை",
    album: "ஆல்பம்",
    file: "கோப்பு",
    content: "உள்ளடக்கம்"
  },
  results: { one: "“{query}” என்பதற்கான {count} முடிவு", other: "“{query}” என்பதற்கான {count} முடிவுகள்" },
  resultsHeading: "முடிவுகள்",
  showingAll: { one: "உள்ள ஒரே முடிவு காட்டப்படுகிறது.", other: "அனைத்து {count} முடிவுகளும் காட்டப்படுகின்றன." },
  showingFirst: "மொத்தம் {count}; முதல் {shown} காட்டப்படுகின்றன. பட்டியலைச் சுருக்க இன்னொரு சொல்லைச் சேருங்கள்.",
  notWhat: "நீங்கள் தேடுவது இது இல்லையா?",
  browseAz: "A–Z அட்டவணையைக் காண்க",
  photographs: { one: "{count} புகைப்படம்", other: "{count} புகைப்படங்கள்" },
  noneTitle: "“{query}” என்பதுடன் எதுவும் பொருந்தவில்லை",
  noneText: "வேறு சொல்லைத் தேடிப் பாருங்கள், அல்லது A–Z அட்டவணையைக் காணுங்கள்.",
  noneTyped: "இந்த வகையில் “{query}” என்பதுடன் எதுவும் பொருந்தவில்லை.",
  allTypes: "அனைத்து வகைகளிலும் தேடுக",
  latestNews: "அண்மைச் செய்திகள்",
  featuredProjects: "முன்னிலைப்படுத்தப்பட்ட திட்டங்கள்"
};
