import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const ml: Translation<typeof en> = {
  metaTitle: "ഫോട്ടോ കടപ്പാട്",
  metaDescription:
    "ഈ വെബ്സൈറ്റിൽ ഉപയോഗിച്ച ഓരോ ഫോട്ടോയും — അതിന്റെ ഫോട്ടോഗ്രാഫർ, അത് പ്രസിദ്ധീകരിച്ചിരിക്കുന്ന ലൈസൻസ്, മൂലഫയലിലേക്കുള്ള ലിങ്ക് എന്നിവ സഹിതം.",
  crumb: "ഫോട്ടോ കടപ്പാട്",
  eyebrow: "ഫോട്ടോകളുടെ ഉറവിടം",
  title: "ഫോട്ടോ കടപ്പാട്",
  deck: "ഓരോ ഫോട്ടോയും, അതിന്റെ ഫോട്ടോഗ്രാഫറും ലൈസൻസും.",
  facts: {
    credited: "കടപ്പാട് രേഖപ്പെടുത്തിയ ഫോട്ടോകൾ",
    attribution: "കടപ്പാട് നിർബന്ധമായ ഫോട്ടോകൾ",
    free: "നിബന്ധനകളില്ലാത്ത ഫോട്ടോകൾ",
    licences: "ലൈസൻസ് തരങ്ങൾ"
  },
  attribution: {
    badge: "കടപ്പാട് നിർബന്ധം",
    text:
      "CC BY, BY-SA ലൈസൻസുകൾ. ഫോട്ടോഗ്രാഫറുടെ പേരും ലൈസൻസും രേഖപ്പെടുത്തി, ആ ലൈസൻസിലേക്ക് ലിങ്ക് നൽകുക. BY-SA സൃഷ്ടികൾ അതേ ലൈസൻസിൽത്തന്നെ പങ്കിടണം."
  },
  free: {
    badge: "നിബന്ധനകളൊന്നുമില്ല",
    text:
      "പൊതുസഞ്ചയം, CC0. ഒന്നും നിർബന്ധമല്ല; എങ്കിലും കടപ്പാട് രേഖപ്പെടുത്തിയാൽ മൂലഫയൽ കണ്ടെത്താൻ മറ്റുള്ളവർക്ക് സഹായമാകും."
  },
  photograph: "ഫോട്ടോ: {author}",
  noAuthor: "ഫോട്ടോഗ്രാഫറുടെ പേര് രേഖപ്പെടുത്തിയിട്ടില്ല",
  licence: "ലൈസൻസ്: {licence}",
  original: "Wikimedia Commons വെബ്സൈറ്റിലെ മൂലഫയൽ: {title}",
  originalElsewhere: "മൂലഫയൽ: {title}",
  opensInNewTab: "(പുതിയ ടാബിൽ തുറക്കുന്നു)"
};
