import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const ne: Translation<typeof en> = {
  notFound: "हस्तकला भेटिएन",
  eyebrow: "हस्तकलाको अभिलेख",
  science: {
    name: "KalaVigyan",
    title: "{name} हस्तकलाको पछाडिको विज्ञान",
    text: "यो KalaVigyan मा पढ्नुहोस्।"
  },
  record: {
    heading: "अभिलेख",
    family: "समूह",
    state: "राज्य",
    place: "स्थान",
    technique: "विधि",
    lineage: "परम्परा",
    materials: "सामग्री",
    firstRecorded: "पहिलो अभिलेख",
    bce: "ईसापूर्व {year}"
  },
  lineageAbout: "परम्पराको बारेमा",
  restoration: {
    eyebrow: "पुनर्स्थापना",
    title: "पहिले र पछि",
    before: "पहिले",
    after: "पछि"
  },
  photographs: {
    eyebrow: "संग्रहबाट",
    title: "तस्बिरहरू",
    openImage: "{count} मध्ये तस्बिर {n} खोल्नुहोस्",
    openImageDescribed: "{count} मध्ये तस्बिर {n} खोल्नुहोस्: {text}",
    alt: "{name}, तस्बिर {n}"
  },
  films: {
    title: "फिल्महरू",
    filmOf: "फिल्म: {name}"
  },
  model: {
    eyebrow: "त्रिआयामिक रूपमा",
    title: "हातमा लिएर घुमाउँदै हेर्न मिल्ने वस्तु"
  },
  related: {
    eyebrow: "सम्बन्धित",
    title: "अन्य हस्तकला परम्पराहरू",
    explorer: "हस्तकला अन्वेषक खोल्नुहोस्"
  }
};
