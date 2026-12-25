import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const hi: Translation<typeof en> = {
  rings: {
    label:
      "शिल्प के नमूनों के वलय, जो पाँच लक्ष्यों के एक नेटवर्क के चारों ओर धीरे-धीरे घूम रहे हैं: संरक्षण, समझ, खोज, सृजन और जुड़ाव।",
    inscription: "{name} · {institute} · ",
    institute: "आईआईटी खड़गपुर",
    aims: {
      preserve: "सहेजें",
      understand: "समझें",
      discover: "खोजें",
      create: "रचें",
      connect: "जोड़ें"
    }
  }
};
