import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const hi: Translation<typeof en> = {
  metaTitle: "छायाचित्र साभार",
  metaDescription:
    "इस साइट पर प्रयुक्त हर तस्वीर: उसका फ़ोटोग्राफ़र, वह लाइसेंस जिसके अंतर्गत वह प्रकाशित है, और मूल फ़ाइल का लिंक।",
  crumb: "छायाचित्र साभार",
  eyebrow: "स्रोत",
  title: "छायाचित्र साभार",
  deck: "हर तस्वीर, उसका फ़ोटोग्राफ़र और उसका लाइसेंस।",
  facts: {
    credited: "साभार सहित तस्वीरें",
    attribution: "साभार उल्लेख आवश्यक",
    free: "बिना शर्त",
    licences: "लाइसेंस के प्रकार"
  },
  attribution: {
    badge: "साभार उल्लेख आवश्यक",
    text:
      "CC BY और BY-SA। फ़ोटोग्राफ़र और लाइसेंस का नाम दें, और लाइसेंस का लिंक दें। BY-SA वाली कृति को उसी लाइसेंस के अंतर्गत साझा करना होगा।"
  },
  free: {
    badge: "कोई शर्त नहीं",
    text:
      "सार्वजनिक डोमेन और CC0। कुछ भी आवश्यक नहीं है, पर साभार उल्लेख से दूसरों को मूल फ़ाइल तक पहुँचने में मदद मिलती है।"
  },
  photograph: "तस्वीर: {author}",
  noAuthor: "फ़ोटोग्राफ़र का नाम दर्ज नहीं",
  licence: "लाइसेंस: {licence}",
  original: "Wikimedia Commons पर {title} की मूल फ़ाइल",
  originalElsewhere: "{title} की मूल फ़ाइल",
  opensInNewTab: "(नए टैब में खुलता है)"
};
