import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const ta: Translation<typeof en> = {
  rings: {
    label:
      "பாதுகாத்தல், புரிதல், கண்டறிதல், படைத்தல், இணைத்தல் ஆகிய ஐந்து இலக்குகளின் ஒரே வலையமைப்பைச் சுற்றி மெதுவாகச் சுழலும் கைவினை வடிவங்களின் வளையங்கள்.",
    inscription: "{name} · {institute} · ",
    institute: "கரக்பூர் ஐஐடி",
    aims: {
      preserve: "பாதுகாக்க",
      understand: "அறிக",
      discover: "தேடுக",
      create: "புனைக",
      connect: "இணைக்க"
    }
  }
};
