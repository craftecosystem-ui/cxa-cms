import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const sa: Translation<typeof en> = {
  notFound: "हस्तकला न लब्धा",
  eyebrow: "हस्तकला-अभिलेखः",
  science: {
    name: "KalaVigyan",
    title: "{name} इत्यस्य विज्ञानम्",
    text: "KalaVigyan इत्यत्र पठतु।"
  },
  record: {
    heading: "अभिलेखः",
    family: "समूहः",
    state: "राज्यम्",
    place: "स्थानम्",
    technique: "प्रविधिः",
    lineage: "परम्परा",
    materials: "सामग्र्यः",
    firstRecorded: "प्रथमः अभिलेखः",
    bce: "क्रि.पू. {year}"
  },
  lineageAbout: "परम्परा-विषये",
  restoration: {
    eyebrow: "पुनःस्थापनम्",
    title: "पूर्वं पश्चात् च",
    before: "पूर्वम्",
    after: "पश्चात्"
  },
  photographs: {
    eyebrow: "संग्रहात्",
    title: "छायाचित्राणि",
    openImage: "छायाचित्रम् {n} (आहत्य: {count}) उद्घाटयतु",
    openImageDescribed: "छायाचित्रम् {n} (आहत्य: {count}) उद्घाटयतु: {text}",
    alt: "{name}, छायाचित्रम् {n}"
  },
  films: {
    title: "चित्रपटाः",
    filmOf: "{name} इत्यस्य चित्रपटः"
  },
  model: {
    eyebrow: "त्रिविमीय-रूपेण",
    title: "इदं वस्तु, स्वहस्तयोः परिभ्रामयितुम्"
  },
  related: {
    eyebrow: "सम्बद्धम्",
    title: "अन्याः हस्तकला-परम्पराः",
    explorer: "हस्तकला-अन्वेषकम् उद्घाटयतु"
  }
};
