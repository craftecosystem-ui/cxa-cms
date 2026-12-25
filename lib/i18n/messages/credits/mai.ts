import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const mai: Translation<typeof en> = {
  metaTitle: "छायाचित्र साभार",
  metaDescription:
    "एहि साइट पर उपयोग कएल गेल प्रत्येक फोटो: ओकर फोटोग्राफर, ओ लाइसेंस जकर अंतर्गत ओ प्रकाशित अछि, आ मूल फाइलक लिंक।",
  crumb: "छायाचित्र साभार",
  eyebrow: "स्रोत",
  title: "छायाचित्र साभार",
  deck: "प्रत्येक फोटो, ओकर फोटोग्राफर आ ओकर लाइसेंस।",
  facts: {
    credited: "साभार सहित फोटो",
    attribution: "साभार देब आवश्यक",
    free: "शर्तसँ मुक्त",
    licences: "लाइसेंसक प्रकार"
  },
  attribution: {
    badge: "साभार देब आवश्यक",
    text:
      "CC BY आ BY-SA। फोटोग्राफर आ लाइसेंसक नाम दिअ, आ लाइसेंसक लिंक दिअ। BY-SA कृतिकेँ ओही लाइसेंसक अंतर्गत साझा करब आवश्यक अछि।"
  },
  free: {
    badge: "कोनो शर्त नहि",
    text: "सार्वजनिक डोमेन आ CC0। किछु आवश्यक नहि अछि, मुदा साभार देलासँ आन लोककेँ मूल फाइल ताकबामे सहायता भेटैत अछि।"
  },
  photograph: "फोटो: {author}",
  noAuthor: "फोटोग्राफरक नाम दर्ज नहि",
  licence: "लाइसेंस: {licence}",
  original: "Wikimedia Commons पर {title} क मूल फाइल",
  originalElsewhere: "{title} क मूल फाइल",
  opensInNewTab: "(नव टैबमे खुजैत अछि)"
};
