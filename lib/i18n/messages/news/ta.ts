import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const ta: Translation<typeof en> = {
  metaTitle: "செய்திகள்",
  metaTitlePage: "செய்திகள், பக்கம் {page}",
  metaDescription:
    "மையத்தின் ஆராய்ச்சிக் கண்டுபிடிப்புகள், நியமனங்கள், களப்பணிக் குறிப்புகள், அறிவிப்புகள் — புதியவை முதலில்.",
  feedTitleRss: "செய்திகள் (RSS)",
  feedTitleAtom: "செய்திகள் (Atom)",
  crumb: "செய்திகள்",
  eyebrow: "செய்திகள்",
  title: "செய்திகள்",
  deck: "மையத்திடமிருந்து, புதியவை முதலில்.",
  category: {
    eyebrow: "செய்திகள்",
    deck: "{name} வகையில் உள்ள கட்டுரைகள், புதியவை முதலில்.",
    metaTitle: "{name}, செய்திகள்",
    notFound: "வகை கிடைக்கவில்லை"
  },
  tag: {
    eyebrow: "செய்திக் கருப்பொருள்",
    deck: "{name} கருப்பொருளில் உள்ள கட்டுரைகள், புதியவை முதலில்.",
    metaTitle: "{name}, செய்திகள்",
    notFound: "கருப்பொருள் கிடைக்கவில்லை",
    events: { one: "இந்தக் கருப்பொருளில் {count} நிகழ்வு", other: "இந்தக் கருப்பொருளில் {count} நிகழ்வுகள்" }
  },
  filters: {
    label: "செய்திகளை வடிகட்டுக",
    category: "வகை",
    all: "அனைத்தும்",
    remove: "இந்த வடிகட்டியை நீக்குக"
  },
  readStory: "செய்தியை வாசிக்க",
  minutes: { one: "{count} நிமிட வாசிப்பு", other: "{count} நிமிட வாசிப்பு" },
  showing: {
    one: "{count} கட்டுரையில் {shown} காட்டப்படுகிறது",
    other: "{count} கட்டுரைகளில் {shown} காட்டப்படுகின்றன"
  },
  listHeading: "கட்டுரைகள்",
  allNews: "அனைத்துச் செய்திகளும்",
  emptyTitle: "முதல் செய்தி வந்துகொண்டிருக்கிறது",
  emptyText: "அது வெளியானதும் அறிந்துகொள்ள, கீழே உள்ள ஓடைகளில் ஒன்றைப் பின்தொடருங்கள்.",
  scopeEmptyTitle: "இங்கே இன்னும் எதுவும் இல்லை",
  scopeEmptyText: "இதன் கீழ் கட்டுரைகள் சேர்க்கப்பட்டவுடன் அவை இங்கே தோன்றும்.",
  pastEndTitle: "பக்கம் {page} இல்லை",
  firstPage: "முதல் பக்கத்துக்குத் திரும்புக",
  article: {
    notFound: "கட்டுரை கிடைக்கவில்லை",
    updated: "புதுப்பிக்கப்பட்டது: {date}",
    contents: "இந்தக் கட்டுரையில்",
    listen: "இந்தக் கட்டுரையைக் கேட்க",
    readNext: "அடுத்து வாசிக்க",
    moreIn: "{name}: மேலும் கட்டுரைகள்",
    allIn: "{name}: அனைத்துக் கட்டுரைகளும்",
    newsletterTitle: "அடுத்த செய்தி, உங்கள் அஞ்சல் பெட்டியில்.",
    newsletterNote: "நிகழ்வு நாட்களும் அறிக்கைகளும், ஆண்டுக்குச் சில மடல்கள்."
  },
  feedsEyebrow: "செய்திகளைப் பின்தொடர்க",
  feedsTitle: "எந்த ஓடை வாசிப்பானும் போதும். கணக்கு தேவையில்லை.",
  rss: "RSS ஓடை",
  atom: "Atom ஓடை"
};
