import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const ta: Translation<typeof en> = {
  notFound: "கைவினை கிடைக்கவில்லை",
  eyebrow: "கைவினைப் பதிவு",
  science: {
    name: "KalaVigyan",
    title: "{name} கைவினையின் அறிவியல்",
    text: "இதை KalaVigyan தளத்தில் வாசிக்கலாம்."
  },
  record: {
    heading: "பதிவு",
    family: "பிரிவு",
    state: "மாநிலம்",
    place: "இடம்",
    technique: "நுட்பம்",
    lineage: "மரபு",
    materials: "மூலப்பொருட்கள்",
    firstRecorded: "முதன்முதலில் பதிவானது",
    bce: "கி.மு. {year}"
  },
  lineageAbout: "மரபைப் பற்றி",
  restoration: {
    eyebrow: "மீட்டெடுப்பு",
    title: "முன்பும் பின்பும்",
    before: "முன்பு",
    after: "பின்பு"
  },
  photographs: {
    eyebrow: "களஞ்சியத்திலிருந்து",
    title: "புகைப்படங்கள்",
    openImage: "புகைப்படம் {n}, மொத்தம் {count} — திறக்க",
    openImageDescribed: "புகைப்படம் {n}, மொத்தம் {count} — திறக்க: {text}",
    alt: "{name}, புகைப்படம் {n}"
  },
  films: {
    title: "திரைப்படங்கள்",
    filmOf: "திரைப்படம்: {name}"
  },
  model: {
    eyebrow: "முப்பரிமாணத்தில்",
    title: "உங்கள் கைகளில் திருப்பிப் பார்க்கக்கூடிய பொருள்"
  },
  related: {
    eyebrow: "தொடர்புடையவை",
    title: "பிற கைவினை மரபுகள்",
    explorer: "கைவினை ஆராய்வைத் திறக்க"
  }
};
