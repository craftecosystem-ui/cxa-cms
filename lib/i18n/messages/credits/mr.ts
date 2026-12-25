import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const mr: Translation<typeof en> = {
  metaTitle: "छायाचित्र श्रेय",
  metaDescription:
    "या संकेतस्थळावर वापरलेले प्रत्येक छायाचित्र, त्याचा छायाचित्रकार, ते ज्या परवान्याखाली प्रकाशित झाले तो परवाना, आणि मूळ फाइलची लिंक.",
  crumb: "छायाचित्र श्रेय",
  eyebrow: "स्रोत",
  title: "छायाचित्र श्रेय",
  deck: "प्रत्येक छायाचित्र, त्याचा छायाचित्रकार आणि त्याचा परवाना.",
  facts: {
    credited: "श्रेय दिलेली छायाचित्रे",
    attribution: "श्रेय देणे आवश्यक",
    free: "अटींशिवाय",
    licences: "परवान्यांचे प्रकार"
  },
  attribution: {
    badge: "श्रेय देणे आवश्यक",
    text:
      "CC BY आणि BY-SA. छायाचित्रकाराचे आणि परवान्याचे नाव द्या, आणि परवान्याची लिंक द्या. BY-SA अंतर्गत असलेले काम त्याच परवान्याखाली शेअर करणे आवश्यक आहे."
  },
  free: {
    badge: "कोणतीही अट नाही",
    text: "सार्वजनिक अधिक्षेत्र आणि CC0. काहीही आवश्यक नाही, पण श्रेय दिल्यास इतरांना मूळ फाइल शोधण्यास मदत होते."
  },
  photograph: "छायाचित्र: {author}",
  noAuthor: "छायाचित्रकाराची नोंद नाही",
  licence: "परवाना: {licence}",
  original: "Wikimedia Commons वरील मूळ फाइल: {title}",
  originalElsewhere: "मूळ फाइल: {title}",
  opensInNewTab: "(नवीन टॅबमध्ये उघडते)"
};
