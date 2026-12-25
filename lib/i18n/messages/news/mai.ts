import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const mai: Translation<typeof en> = {
  metaTitle: "समाचार",
  metaTitlePage: "समाचार, पृष्ठ {page}",
  metaDescription: "केंद्रसँ अनुसंधानक निष्कर्ष, नियुक्ति, क्षेत्र-कार्यक टिप्पणी आ घोषणा, सभसँ नव पहिने।",
  feedTitleRss: "समाचार (RSS)",
  feedTitleAtom: "समाचार (Atom)",
  crumb: "समाचार",
  eyebrow: "समाचार",
  title: "समाचार",
  deck: "केंद्रसँ, सभसँ नव पहिने।",
  category: {
    eyebrow: "समाचार",
    deck: "{name} श्रेणीमे राखल लेख, सभसँ नव पहिने।",
    metaTitle: "{name}, समाचार",
    notFound: "श्रेणी नहि भेटल"
  },
  tag: {
    eyebrow: "समाचारक विषय",
    deck: "{name} विषयसँ जुड़ल लेख, सभसँ नव पहिने।",
    metaTitle: "{name}, समाचार",
    notFound: "विषय नहि भेटल",
    events: { one: "एहि विषय पर {count} कार्यक्रम", other: "एहि विषय पर {count} कार्यक्रम" }
  },
  filters: {
    label: "समाचार छाँटू",
    category: "श्रेणी",
    all: "सभ",
    remove: "ई फिल्टर हटाउ"
  },
  readStory: "पूरा लेख पढ़ू",
  minutes: { one: "पढ़बामे {count} मिनट", other: "पढ़बामे {count} मिनट" },
  showing: { one: "एतय {count} लेखमेसँ {shown} अछि", other: "एतय {count} लेखमेसँ {shown} अछि" },
  listHeading: "लेख",
  allNews: "सभ समाचार",
  emptyTitle: "पहिल लेख आबि रहल अछि",
  emptyText: "ई प्रकाशित होइते अहाँकेँ पता चलय, ताहि लेल नीचाँ देल कोनो फीडसँ जुड़ू।",
  scopeEmptyTitle: "एतय एखन धरि किछु नहि अछि",
  scopeEmptyText: "एहिमे कोनो लेख राखल जाइते ओ एतय देखाइ देत।",
  pastEndTitle: "पृष्ठ {page} नहि अछि",
  firstPage: "पहिल पृष्ठ पर घूरू",
  article: {
    notFound: "लेख नहि भेटल",
    updated: "अद्यतन: {date}",
    contents: "एहि लेखमे",
    listen: "ई लेख सुनू",
    readNext: "एकर बाद पढ़ू",
    moreIn: "{name} श्रेणीक आओर लेख",
    allIn: "{name} श्रेणीक सभ लेख",
    newsletterTitle: "अगिला लेख, अहाँक इनबॉक्समे।",
    newsletterNote: "तिथि आ प्रतिवेदन, सालमे किछुए पत्र।"
  },
  feedsEyebrow: "समाचारसँ जुड़ल रहू",
  feedsTitle: "कोनो फीड रीडर। कोनो खाता नहि।",
  rss: "RSS फीड",
  atom: "Atom फीड"
};
