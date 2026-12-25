import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const doi: Translation<typeof en> = {
  rings: {
    label:
      "शिल्प दे नमूनें दे घेरे, जेह्ड़े पंज मकसदें दे इक नेटवर्क दे आले-दुआले बल्लें-बल्लें घुमदे न: सांभ-संभाल, समझ, खोज, सिरजना ते जोड़।",
    inscription: "{name} · {institute} · ",
    institute: "आईआईटी खड़गपुर",
    aims: {
      preserve: "सांभो",
      understand: "समझो",
      discover: "तोपो",
      create: "सिरजो",
      connect: "जोड़ो"
    }
  }
};
