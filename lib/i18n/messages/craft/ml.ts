import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const ml: Translation<typeof en> = {
  notFound: "കരകൗശലം കണ്ടെത്തിയില്ല",
  eyebrow: "കരകൗശല രേഖ",
  science: {
    name: "KalaVigyan",
    title: "{name} എന്ന കരകൗശലത്തിന്റെ പിന്നിലെ ശാസ്ത്രം",
    text: "ഇത് KalaVigyan വെബ്സൈറ്റിൽ വായിക്കുക."
  },
  record: {
    heading: "രേഖ",
    family: "ഗ്രൂപ്പ്",
    state: "സംസ്ഥാനം",
    place: "സ്ഥലം",
    technique: "സങ്കേതം",
    lineage: "പാരമ്പര്യം",
    materials: "സാമഗ്രികൾ",
    firstRecorded: "ആദ്യം രേഖപ്പെടുത്തിയ വർഷം",
    bce: "ക്രി.മു. {year}"
  },
  lineageAbout: "ഈ പാരമ്പര്യത്തെക്കുറിച്ച്",
  restoration: {
    eyebrow: "പുനഃസ്ഥാപനം",
    title: "മുമ്പും ശേഷവും",
    before: "മുമ്പ്",
    after: "ശേഷം"
  },
  photographs: {
    eyebrow: "ശേഖരത്തിൽനിന്ന്",
    title: "ഫോട്ടോകൾ",
    openImage: "ഫോട്ടോ {n}, ആകെ {count} — തുറക്കുക",
    openImageDescribed: "ഫോട്ടോ {n}, ആകെ {count} — തുറക്കുക: {text}",
    alt: "{name}, ഫോട്ടോ {n}"
  },
  films: {
    title: "ഫിലിമുകൾ",
    filmOf: "{name} എന്ന കരകൗശലത്തിന്റെ ഫിലിം"
  },
  model: {
    eyebrow: "ത്രിമാന രൂപത്തിൽ",
    title: "കൈയിലെടുത്ത് തിരിച്ചുനോക്കാവുന്ന വസ്തു"
  },
  related: {
    eyebrow: "ബന്ധപ്പെട്ടവ",
    title: "മറ്റ് കരകൗശല പാരമ്പര്യങ്ങൾ",
    explorer: "കരകൗശല പര്യവേക്ഷണം തുറക്കുക"
  }
};
