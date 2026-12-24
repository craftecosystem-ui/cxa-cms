import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const ta: Translation<typeof en> = {
  metaTitle: "ஆராய்ச்சிப் பகுதிகள்",
  metaDescription:
    "மையம் பணியாற்றும் பகுதிகள், ஒவ்வொன்றிலும் நடைபெறும் திட்டங்கள், அவை அனைத்திலும் பணியாற்றும் நபர்கள்.",
  crumb: "ஆராய்ச்சி",
  eyebrow: "ஆராய்ச்சி",
  title: "ஆராய்ச்சிப் பகுதிகள்",
  noun: { singular: "ஆராய்ச்சிப் பகுதி", plural: "ஆராய்ச்சிப் பகுதிகள்" },
  emptyTitle: "காட்டுவதற்கு ஆராய்ச்சிப் பகுதிகள் எதுவும் இல்லை",
  emptyText: "தற்போது காட்டுவதற்கு ஆராய்ச்சிப் பகுதிகள் எதுவும் இல்லை.",
  projectCount: { one: "{count} திட்டம்", other: "{count} திட்டங்கள்" },
  publicationCount: { one: "{count} வெளியீடு", other: "{count} வெளியீடுகள்" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "திட்டங்கள்",
    publications: "வெளியீடுகள்",
    explore: "இந்தப் பகுதியை ஆராய்க"
  },
  index: {
    titleThree: "ஒவ்வொரு கைவினையையும் அறிய மூன்று வழிகள்.",
    deck: "ஒவ்வொரு பகுதியும் அதன் சொந்தத் திட்டங்களையும் வெளியீடுகளையும் நபர்களையும் ஒன்றிணைக்கிறது.",
    area: "பகுதி {number}",
    projects: { one: "திட்டம்", other: "திட்டங்கள்" },
    publications: { one: "வெளியீடு", other: "வெளியீடுகள்" },
    projectsLabel: { one: "இந்தப் பகுதியில் {count} திட்டம்", other: "இந்தப் பகுதியில் {count} திட்டங்கள்" },
    publicationsLabel: { one: "இந்தப் பகுதியில் {count} வெளியீடு", other: "இந்தப் பகுதியில் {count} வெளியீடுகள்" },
    scienceName: "KalaVigyan",
    scienceTitle: "கைவினையின் அறிவியல்",
    scienceText: "ஒவ்வொரு மூலப்பொருளும் என்ன செய்கிறது, ஏன் என்பதை KalaVigyan தளத்தில் வாசிக்கலாம்."
  }
};
