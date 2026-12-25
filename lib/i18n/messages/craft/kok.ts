import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const kok: Translation<typeof en> = {
  notFound: "हस्तकला मेळ्ळी ना",
  eyebrow: "हस्तकलेची नोंद",
  science: {
    name: "KalaVigyan",
    title: "{name} ह्या हस्तकले फाटलें विज्ञान",
    text: "तें KalaVigyan चेर वाचात."
  },
  record: {
    heading: "नोंद",
    family: "गट",
    state: "राज्य",
    place: "सुवात",
    technique: "तंत्र",
    lineage: "परंपरा",
    materials: "साहित्य",
    firstRecorded: "पयली नोंद",
    bce: "इ.स.पू. {year}"
  },
  lineageAbout: "परंपरे विशीं",
  restoration: {
    eyebrow: "पुनर्स्थापन",
    title: "आदीं आनी उपरांत",
    before: "आदीं",
    after: "उपरांत"
  },
  photographs: {
    eyebrow: "संग्रहांतल्यान",
    title: "छायाचित्रां",
    openImage: "{count} पैकीं छायाचित्र {n} उगडात",
    openImageDescribed: "{count} पैकीं छायाचित्र {n} उगडात: {text}",
    alt: "{name}, छायाचित्र {n}"
  },
  films: {
    title: "फिल्मां",
    filmOf: "{name}: फिल्म"
  },
  model: {
    eyebrow: "त्रिमितीय रुपांत",
    title: "ही वस्तू, तुमच्या हातांत घेवन घुंवडावपाक"
  },
  related: {
    eyebrow: "संबंधीत",
    title: "हेर हस्तकला परंपरा",
    explorer: "हस्तकला अन्वेशक उगडात"
  }
};
