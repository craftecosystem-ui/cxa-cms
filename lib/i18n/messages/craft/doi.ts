import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const doi: Translation<typeof en> = {
  notFound: "शिल्प नेईं लब्भा",
  eyebrow: "शिल्प दा रिकार्ड",
  science: {
    name: "KalaVigyan",
    title: "{name} दा विज्ञान",
    text: "इसगी KalaVigyan पर पढ़ो।"
  },
  record: {
    heading: "रिकार्ड",
    family: "वर्ग",
    state: "राज्य",
    place: "थां",
    technique: "तकनीक",
    lineage: "परंपरा",
    materials: "समग्गरी",
    firstRecorded: "पैह्ली बारी दर्ज",
    bce: "{year} ई.पू."
  },
  lineageAbout: "परंपरा बारै",
  restoration: {
    eyebrow: "बहाली",
    title: "पैह्लें ते बाद च",
    before: "पैह्लें",
    after: "बाद च"
  },
  photographs: {
    eyebrow: "संग्रह थमां",
    title: "फोटुआं",
    openImage: "{count} चा फोटो {n} खोह्‌लो",
    openImageDescribed: "{count} चा फोटो {n} खोह्‌लो: {text}",
    alt: "{name}, फोटो {n}"
  },
  films: {
    title: "फिल्मां",
    filmOf: "{name} दी फिल्म"
  },
  model: {
    eyebrow: "त्रि-आयामी रूप च",
    title: "चीज, जिसगी तुस अपने हत्थें च घुमाइयै दिक्खी सकदे ओ"
  },
  related: {
    eyebrow: "सरबंधत",
    title: "होर शिल्प परंपरां",
    explorer: "शिल्प खोजी खोह्‌लो"
  }
};
