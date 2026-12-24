import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const ta: Translation<typeof en> = {
  home: "முகப்பு",
  opensInNewTab: "(புதிய தாவலில் திறக்கும்)",
  skipToContent: "உள்ளடக்கத்திற்குச் செல்ல",
  languagePicker: {
    title: "மொழி",
    find: "மொழியைத் தேடுக",
    hint: "மொழியின் பெயரை ஆங்கிலத்திலோ அதன் சொந்த எழுத்துமுறையிலோ தட்டச்சு செய்க.",
    found: "{total} மொழிகளில் {count}",
    count: { one: "{count} மொழி", other: "{count} மொழிகள்" },
    noMatches: "பொருத்தம் எதுவும் இல்லை",
    noLanguageMatches: "“{query}” என்பதுடன் பொருந்தும் மொழி எதுவும் இல்லை.",
    showAll: "அனைத்து {count} மொழிகளையும் காட்டுக",
    list: "மொழிகள்",
    untranslated: "இன்னும் மொழிபெயர்க்கப்படாத பக்கங்கள் ஆங்கிலத்திலேயே இருக்கும்."
  },
  inEnglish: {
    some: "இந்தப் பக்கத்தின் உரையில் ஒரு பகுதி ஆங்கிலத்தில் உள்ளது.",
    all: "இந்தப் பக்கத்தின் உரை ஆங்கிலத்தில் உள்ளது."
  }
};
