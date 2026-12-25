import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const mr: Translation<typeof en> = {
  rings: {
    label:
      "हस्तकलेच्या नक्षीची वलये, जी पाच उद्दिष्टांच्या एका जाळ्याभोवती हळूहळू फिरत आहेत: जतन, आकलन, शोध, सर्जन आणि जोडणी.",
    inscription: "{name} · {institute} · ",
    institute: "आयआयटी खरगपूर",
    aims: {
      preserve: "जपा",
      understand: "जाणा",
      discover: "शोधा",
      create: "घडवा",
      connect: "जोडा"
    }
  }
};
