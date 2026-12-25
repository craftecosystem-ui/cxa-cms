import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const hi: Translation<typeof en> = {
  notFound: "शिल्प नहीं मिला",
  eyebrow: "शिल्प अभिलेख",
  science: {
    name: "KalaVigyan",
    title: "{name} का विज्ञान",
    text: "इसे KalaVigyan पर पढ़ें।"
  },
  record: {
    heading: "अभिलेख",
    family: "वर्ग",
    state: "राज्य",
    place: "स्थान",
    technique: "तकनीक",
    lineage: "परंपरा",
    materials: "सामग्री",
    firstRecorded: "पहली बार दर्ज",
    bce: "{year} ई.पू."
  },
  lineageAbout: "परंपरा के बारे में",
  restoration: {
    eyebrow: "पुनर्स्थापन",
    title: "पहले और बाद में",
    before: "पहले",
    after: "बाद में"
  },
  photographs: {
    eyebrow: "संग्रह से",
    title: "तस्वीरें",
    openImage: "{count} में से तस्वीर {n} खोलें",
    openImageDescribed: "{count} में से तस्वीर {n} खोलें: {text}",
    alt: "{name}, तस्वीर {n}"
  },
  films: {
    title: "फ़िल्में",
    filmOf: "{name} की फ़िल्म"
  },
  model: {
    eyebrow: "त्रि-आयामी रूप में",
    title: "वस्तु, जिसे हाथों में घुमाकर देखा जा सके"
  },
  related: {
    eyebrow: "संबंधित",
    title: "अन्य शिल्प परंपराएँ",
    explorer: "शिल्प अन्वेषक खोलें"
  }
};
