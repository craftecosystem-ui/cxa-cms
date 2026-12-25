import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const gu: Translation<typeof en> = {
  rings: {
    label:
      "હસ્તકલાની ભાતોનાં વલયો, જે પાંચ લક્ષ્યોના એક જ નેટવર્કની આસપાસ ધીમે ધીમે ફરે છે: સંરક્ષણ, સમજ, શોધ, સર્જન અને જોડાણ.",
    inscription: "{name} · {institute} · ",
    institute: "આઈઆઈટી ખડગપુર",
    aims: {
      preserve: "સાચવો",
      understand: "સમજો",
      discover: "શોધો",
      create: "સર્જો",
      connect: "જોડો"
    }
  }
};
