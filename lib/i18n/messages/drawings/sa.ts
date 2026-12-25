import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const sa: Translation<typeof en> = {
  rings: {
    label:
      "हस्तकला-अलङ्करणानां वलयानि संरक्षणम्, अवबोधः, अन्वेषणम्, सर्जनम्, संयोजनम् इति पञ्चानां लक्ष्याणाम् एकं जालं परितः शनैः शनैः परिभ्रमन्ति।",
    inscription: "{name} · {institute} · ",
    institute: "आईआईटी खड्गपुर",
    aims: {
      preserve: "संरक्षतु",
      understand: "अवगच्छतु",
      discover: "अन्विष्यतु",
      create: "सृजतु",
      connect: "संयोजयतु"
    }
  }
};
