import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const ml: Translation<typeof en> = {
  rings: {
    label:
      "സംരക്ഷിക്കുക, മനസ്സിലാക്കുക, കണ്ടെത്തുക, സൃഷ്ടിക്കുക, ബന്ധിപ്പിക്കുക എന്നീ അഞ്ച് ലക്ഷ്യങ്ങളുടെ ഒരൊറ്റ ശൃംഖലയ്ക്കു ചുറ്റും പതുക്കെ കറങ്ങുന്ന കരകൗശല രൂപമാതൃകകളുടെ വലയങ്ങൾ.",
    inscription: "{name} · {institute} · ",
    institute: "ഐഐടി ഖരഗ്പുർ",
    aims: {
      preserve: "രക്ഷിക്കൂ",
      understand: "അറിയൂ",
      discover: "തിരയൂ",
      create: "മെനയൂ",
      connect: "ചേർക്കൂ"
    }
  }
};
