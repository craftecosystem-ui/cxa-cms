import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const kok: Translation<typeof en> = {
  metaTitle: "छायाचित्र श्रेय",
  metaDescription:
    "ह्या संकेतथळार वापरिल्लें दरेक छायाचित्र, ताच्या छायाचित्रकारा, तें ज्या परवान्या खाला उजवाडायलां त्या परवान्या आनी मूळ छायाचित्राच्या लिंके सयत.",
  crumb: "छायाचित्र श्रेय",
  eyebrow: "स्रोत",
  title: "छायाचित्र श्रेय",
  deck: "दरेक छायाचित्र, ताचो छायाचित्रकार आनी ताचो परवानो.",
  facts: {
    credited: "श्रेय दिल्लीं छायाचित्रां",
    attribution: "श्रेय दिवप गरजेचें",
    free: "अटीं बगर",
    licences: "परवान्यांचे प्रकार"
  },
  attribution: {
    badge: "श्रेय दिवप गरजेचें",
    text:
      "CC BY आनी BY-SA. छायाचित्रकाराचें नांव आनी परवानो सांगात, आनी परवान्याची लिंक दियात. BY-SA खाला आशिल्लें काम त्याच परवान्या खाला वांटून घेवंक जाय."
  },
  free: {
    badge: "खंयचीच अट ना",
    text: "सार्वजनीक डोमेन आनी CC0. कांयच गरजेचें ना, पूण श्रेयाक लागून हेरांक मूळ छायाचित्र सोदपाक मदत जाता."
  },
  photograph: "छायाचित्र: {author}",
  noAuthor: "छायाचित्रकाराची नोंद ना",
  licence: "परवानो: {licence}",
  original: "{title}: Wikimedia Commons चेर मूळ छायाचित्र",
  originalElsewhere: "{title}: मूळ छायाचित्र",
  opensInNewTab: "(नव्या टॅबांत उगडटा)"
};
