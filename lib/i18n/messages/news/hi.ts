import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const hi: Translation<typeof en> = {
  metaTitle: "समाचार",
  metaTitlePage: "समाचार, पृष्ठ {page}",
  metaDescription: "केंद्र के अनुसंधान निष्कर्ष, नियुक्तियाँ, क्षेत्र-कार्य की टिप्पणियाँ और घोषणाएँ, नवीनतम पहले।",
  feedTitleRss: "समाचार (RSS)",
  feedTitleAtom: "समाचार (Atom)",
  crumb: "समाचार",
  eyebrow: "समाचार",
  title: "समाचार",
  deck: "केंद्र से, नवीनतम पहले।",
  category: {
    eyebrow: "समाचार",
    deck: "{name} श्रेणी के लेख, नवीनतम पहले।",
    metaTitle: "{name}, समाचार",
    notFound: "श्रेणी नहीं मिली"
  },
  tag: {
    eyebrow: "समाचार विषय",
    deck: "{name} विषय के लेख, नवीनतम पहले।",
    metaTitle: "{name}, समाचार",
    notFound: "विषय नहीं मिला",
    events: { one: "इस विषय पर {count} कार्यक्रम", other: "इस विषय पर {count} कार्यक्रम" }
  },
  filters: {
    label: "समाचार छाँटें",
    category: "श्रेणी",
    all: "सभी",
    remove: "यह फ़िल्टर हटाएँ"
  },
  readStory: "पूरा समाचार पढ़ें",
  minutes: { one: "पढ़ने में {count} मिनट", other: "पढ़ने में {count} मिनट" },
  showing: { one: "यहाँ {count} लेख में से {shown} है", other: "यहाँ {count} लेखों में से {shown} हैं" },
  listHeading: "लेख",
  allNews: "सभी समाचार",
  emptyTitle: "पहला समाचार जल्द ही आ रहा है",
  emptyText: "इसके प्रकाशित होते ही जानने के लिए नीचे दी गई कोई फ़ीड फ़ॉलो करें।",
  scopeEmptyTitle: "यहाँ अभी कुछ नहीं है",
  scopeEmptyText: "इसके अंतर्गत कोई लेख रखे जाते ही वह यहाँ दिखाई देगा।",
  pastEndTitle: "पृष्ठ {page} मौजूद नहीं है",
  firstPage: "पहले पृष्ठ पर लौटें",
  article: {
    notFound: "लेख नहीं मिला",
    updated: "{date} को अद्यतन",
    contents: "इस लेख में",
    listen: "यह लेख सुनें",
    readNext: "इसके बाद पढ़ें",
    moreIn: "{name} श्रेणी के और लेख",
    allIn: "{name} श्रेणी के सभी लेख",
    newsletterTitle: "अगला समाचार, आपके इनबॉक्स में।",
    newsletterNote: "तिथियाँ और रिपोर्ट, साल में कुछ ही पत्र।"
  },
  feedsEyebrow: "समाचार फ़ॉलो करें",
  feedsTitle: "कोई भी फ़ीड रीडर। खाते की आवश्यकता नहीं।",
  rss: "RSS फ़ीड",
  atom: "Atom फ़ीड"
};
