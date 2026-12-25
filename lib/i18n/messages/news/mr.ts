import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const mr: Translation<typeof en> = {
  metaTitle: "बातम्या",
  metaTitlePage: "बातम्या, पान {page}",
  metaDescription: "केंद्राकडून संशोधनातील निष्कर्ष, नियुक्त्या, क्षेत्रकार्यातील टिपणे आणि घोषणा, नवीन आधी.",
  feedTitleRss: "बातम्या (RSS)",
  feedTitleAtom: "बातम्या (Atom)",
  crumb: "बातम्या",
  eyebrow: "बातम्या",
  title: "बातम्या",
  deck: "केंद्राकडून, नवीन आधी.",
  category: {
    eyebrow: "बातम्या",
    deck: "{name} या प्रवर्गातील लेख, नवीन आधी.",
    metaTitle: "{name}, बातम्या",
    notFound: "प्रवर्ग सापडला नाही"
  },
  tag: {
    eyebrow: "बातम्यांचा विषय",
    deck: "{name} या विषयावरील लेख, नवीन आधी.",
    metaTitle: "{name}, बातम्या",
    notFound: "विषय सापडला नाही",
    events: { one: "या विषयावरील {count} कार्यक्रम", other: "या विषयावरील {count} कार्यक्रम" }
  },
  filters: {
    label: "बातम्या फिल्टर करा",
    category: "प्रवर्ग",
    all: "सर्व",
    remove: "हा फिल्टर काढा"
  },
  readStory: "पूर्ण बातमी वाचा",
  minutes: { one: "वाचनासाठी {count} मिनिट", other: "वाचनासाठी {count} मिनिटे" },
  showing: { one: "{count} लेखापैकी {shown} येथे आहे", other: "{count} लेखांपैकी {shown} येथे आहेत" },
  listHeading: "लेख",
  allNews: "सर्व बातम्या",
  emptyTitle: "पहिली बातमी लवकरच येत आहे",
  emptyText: "ती प्रकाशित झाल्याचे कळण्यासाठी खालीलपैकी एखाद्या फीडचा मागोवा घ्या.",
  scopeEmptyTitle: "येथे अद्याप काहीही नाही",
  scopeEmptyText: "यात लेख समाविष्ट होताच ते येथे दिसू लागतात.",
  pastEndTitle: "पान {page} अस्तित्वात नाही",
  firstPage: "पहिल्या पानावर परत जा",
  article: {
    notFound: "लेख सापडला नाही",
    updated: "{date} रोजी अद्ययावत",
    contents: "या लेखात",
    listen: "हा लेख ऐका",
    readNext: "यानंतर वाचा",
    moreIn: "{name} या प्रवर्गातील आणखी लेख",
    allIn: "{name}: सर्व लेख",
    newsletterTitle: "पुढील बातमी, थेट आपल्या इनबॉक्समध्ये.",
    newsletterNote: "तारखा आणि अहवाल, वर्षातून काही पत्रेच."
  },
  feedsEyebrow: "बातम्यांचा मागोवा घ्या",
  feedsTitle: "कोणताही फीड रीडर. खात्याची गरज नाही.",
  rss: "RSS फीड",
  atom: "Atom फीड"
};
