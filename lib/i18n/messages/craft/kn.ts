import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const kn: Translation<typeof en> = {
  notFound: "ಕರಕುಶಲ ಕಲೆ ಕಂಡುಬಂದಿಲ್ಲ",
  eyebrow: "ಕರಕುಶಲ ದಾಖಲೆ",
  science: {
    name: "KalaVigyan",
    title: "{name} ಕರಕುಶಲ ಕಲೆಯ ಹಿಂದಿನ ವಿಜ್ಞಾನ",
    text: "ಇದನ್ನು KalaVigyan ಜಾಲತಾಣದಲ್ಲಿ ಓದಿ."
  },
  record: {
    heading: "ದಾಖಲೆ",
    family: "ಗುಂಪು",
    state: "ರಾಜ್ಯ",
    place: "ಸ್ಥಳ",
    technique: "ತಂತ್ರ",
    lineage: "ಸಂಪ್ರದಾಯ",
    materials: "ಸಾಮಗ್ರಿಗಳು",
    firstRecorded: "ಮೊದಲು ದಾಖಲಾದ ವರ್ಷ",
    bce: "ಕ್ರಿ.ಪೂ. {year}"
  },
  lineageAbout: "ಈ ಸಂಪ್ರದಾಯದ ಬಗ್ಗೆ",
  restoration: {
    eyebrow: "ಪುನಃಸ್ಥಾಪನೆ",
    title: "ಮೊದಲು ಮತ್ತು ನಂತರ",
    before: "ಮೊದಲು",
    after: "ನಂತರ"
  },
  photographs: {
    eyebrow: "ಸಂಗ್ರಹದಿಂದ",
    title: "ಛಾಯಾಚಿತ್ರಗಳು",
    openImage: "ಛಾಯಾಚಿತ್ರ {n}, ಒಟ್ಟು {count} — ತೆರೆಯಿರಿ",
    openImageDescribed: "ಛಾಯಾಚಿತ್ರ {n}, ಒಟ್ಟು {count} — ತೆರೆಯಿರಿ: {text}",
    alt: "{name}, ಛಾಯಾಚಿತ್ರ {n}"
  },
  films: {
    title: "ಚಲನಚಿತ್ರಗಳು",
    filmOf: "{name} ಕರಕುಶಲ ಕಲೆಯ ಚಲನಚಿತ್ರ"
  },
  model: {
    eyebrow: "ಮೂರು ಆಯಾಮಗಳಲ್ಲಿ",
    title: "ನಿಮ್ಮ ಕೈಯಲ್ಲೇ ತಿರುಗಿಸಿ ನೋಡಬಹುದಾದ ವಸ್ತು"
  },
  related: {
    eyebrow: "ಸಂಬಂಧಿತ",
    title: "ಇತರ ಕರಕುಶಲ ಸಂಪ್ರದಾಯಗಳು",
    explorer: "ಕರಕುಶಲ ಅನ್ವೇಷಣೆಯನ್ನು ತೆರೆಯಿರಿ"
  }
};
