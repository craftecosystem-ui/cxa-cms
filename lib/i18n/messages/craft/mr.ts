import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const mr: Translation<typeof en> = {
  notFound: "हस्तकला सापडली नाही",
  eyebrow: "हस्तकलेची नोंद",
  science: {
    name: "KalaVigyan",
    title: "{name} या हस्तकलेमागील विज्ञान",
    text: "हे KalaVigyan वर वाचा."
  },
  record: {
    heading: "नोंद",
    family: "गट",
    state: "राज्य",
    place: "स्थान",
    technique: "तंत्र",
    lineage: "परंपरा",
    materials: "साहित्य",
    firstRecorded: "प्रथम नोंद",
    bce: "इ.स.पू. {year}"
  },
  lineageAbout: "परंपरेविषयी",
  restoration: {
    eyebrow: "पुनर्संचयन",
    title: "आधी आणि नंतर",
    before: "आधी",
    after: "नंतर"
  },
  photographs: {
    eyebrow: "संग्रहातून",
    title: "छायाचित्रे",
    openImage: "{count} पैकी छायाचित्र {n} उघडा",
    openImageDescribed: "{count} पैकी छायाचित्र {n} उघडा: {text}",
    alt: "{name}, छायाचित्र {n}"
  },
  films: {
    title: "चित्रफिती",
    filmOf: "चित्रफीत: {name}"
  },
  model: {
    eyebrow: "त्रिमितीय रूपात",
    title: "ही वस्तू, हातात घेऊन फिरवून पाहण्यासाठी"
  },
  related: {
    eyebrow: "संबंधित",
    title: "इतर हस्तकला परंपरा",
    explorer: "हस्तकला अन्वेषक उघडा"
  }
};
