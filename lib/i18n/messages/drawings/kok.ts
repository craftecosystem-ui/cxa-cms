import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const kok: Translation<typeof en> = {
  rings: {
    label:
      "हस्तकलेच्या नक्शीचीं वलयां, जीं पांच उद्देशांच्या एका जाळ्या भोंवतणी ल्हव ल्हव भोंवतात: जतन, समजणी, सोद, सर्जन आनी जोडणी.",
    inscription: "{name} · {institute} · ",
    institute: "आयआयटी खरगपूर",
    aims: {
      preserve: "सांबाळात",
      understand: "समजात",
      discover: "सोदात",
      create: "घडयात",
      connect: "जोडात"
    }
  }
};
