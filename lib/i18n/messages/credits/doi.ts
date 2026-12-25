import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const doi: Translation<typeof en> = {
  metaTitle: "फोटुएं दा आभार",
  metaDescription:
    "इस साइट पर बरती गेदी हर फोटो: उसदा फोटोग्राफर, ओह् लाइसेंस जिसदे अधीन ओह् प्रकाशत ऐ, ते मूल फाइल दा लिंक।",
  crumb: "फोटुएं दा आभार",
  eyebrow: "स्रोत",
  title: "फोटुएं दा आभार",
  deck: "हर फोटो, उसदा फोटोग्राफर ते उसदा लाइसेंस।",
  facts: {
    credited: "आभार समेत फोटुआं",
    attribution: "आभार देना जरूरी",
    free: "शर्तें दे बगैर",
    licences: "लाइसेंस दियां किसमां"
  },
  attribution: {
    badge: "आभार देना जरूरी",
    text:
      "CC BY ते BY-SA। फोटोग्राफर ते लाइसेंस दा नां देओ, ते लाइसेंस दा लिंक देओ। BY-SA कम्म गी उऐ लाइसेंस दे अधीन सांझा करना जरूरी ऐ।"
  },
  free: {
    badge: "कोई शर्त नेईं",
    text: "सार्वजनिक डोमेन ते CC0। किश बी जरूरी नेईं, लेकन आभार देने कन्नै दूए लोकें गी मूल फाइल तोपने च मदद मिलदी ऐ।"
  },
  photograph: "फोटो: {author}",
  noAuthor: "फोटोग्राफर दा नां दर्ज नेईं",
  licence: "लाइसेंस: {licence}",
  original: "Wikimedia Commons पर {title} दी मूल फाइल",
  originalElsewhere: "{title} दी मूल फाइल",
  opensInNewTab: "(नमें टैब च खुलदा ऐ)"
};
