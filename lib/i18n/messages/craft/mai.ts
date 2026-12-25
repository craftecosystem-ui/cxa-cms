import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const mai: Translation<typeof en> = {
  notFound: "शिल्प नहि भेटल",
  eyebrow: "शिल्प अभिलेख",
  science: {
    name: "KalaVigyan",
    title: "{name} क विज्ञान",
    text: "एकरा KalaVigyan पर पढ़ू।"
  },
  record: {
    heading: "अभिलेख",
    family: "वर्ग",
    state: "राज्य",
    place: "स्थान",
    technique: "तकनीक",
    lineage: "परंपरा",
    materials: "सामग्री",
    firstRecorded: "पहिल बेर दर्ज",
    bce: "{year} ई.पू."
  },
  lineageAbout: "परंपराक बारेमे",
  restoration: {
    eyebrow: "पुनर्स्थापन",
    title: "पहिने आ बादमे",
    before: "पहिने",
    after: "बादमे"
  },
  photographs: {
    eyebrow: "संग्रहसँ",
    title: "फोटो",
    openImage: "{count}मेसँ फोटो {n} खोलू",
    openImageDescribed: "{count}मेसँ फोटो {n} खोलू: {text}",
    alt: "{name}, फोटो {n}"
  },
  films: {
    title: "फिल्म",
    filmOf: "{name} क फिल्म"
  },
  model: {
    eyebrow: "त्रि-आयामी रूपमे",
    title: "वस्तु, जकरा अहाँ अपन हाथमे घुमा कऽ देखि सकैत छी"
  },
  related: {
    eyebrow: "संबंधित",
    title: "आन शिल्प परंपरा",
    explorer: "शिल्प अन्वेषक खोलू"
  }
};
