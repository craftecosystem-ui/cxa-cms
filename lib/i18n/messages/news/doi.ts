import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const doi: Translation<typeof en> = {
  metaTitle: "खबरां",
  metaTitlePage: "खबरां, सफा {page}",
  metaDescription:
    "केंदर थमां शोध दे नतीजे, नियुक्तियां, खेत्तर-कार्य दियां टिप्पणियां ते ऐलान, सब्भै शा नमें पैह्लें।",
  feedTitleRss: "खबरां (RSS)",
  feedTitleAtom: "खबरां (Atom)",
  crumb: "खबरां",
  eyebrow: "खबरां",
  title: "खबरां",
  deck: "केंदर थमां, सब्भै शा नमें पैह्लें।",
  category: {
    eyebrow: "खबरां",
    deck: "{name} श्रेणी च रक्खे दे लेख, सब्भै शा नमें पैह्लें।",
    metaTitle: "{name}, खबरां",
    notFound: "श्रेणी नेईं लब्भी"
  },
  tag: {
    eyebrow: "खबरें दा विशे",
    deck: "{name} विशे कन्नै जुड़े दे लेख, सब्भै शा नमें पैह्लें।",
    metaTitle: "{name}, खबरां",
    notFound: "विशे नेईं लब्भा",
    events: { one: "इस विशे पर {count} कार्यक्रम", other: "इस विशे पर {count} कार्यक्रम" }
  },
  filters: {
    label: "खबरां छांटो",
    category: "श्रेणी",
    all: "सारियां",
    remove: "एह् फिल्टर हटाओ"
  },
  readStory: "पूरा लेख पढ़ो",
  minutes: { one: "पढ़ने च {count} मिंट", other: "पढ़ने च {count} मिंट" },
  showing: { one: "इत्थै {count} लेख चा {shown} ऐ", other: "इत्थै {count} लेखें चा {shown} न" },
  listHeading: "लेख",
  allNews: "सारियां खबरां",
  emptyTitle: "पैह्ला लेख रस्ते च ऐ",
  emptyText: "थल्लै कुसै फीड कन्नै जुड़ो, तां जे इसदे प्रकाशत होंदे गै तुसें गी पता लग्गै।",
  scopeEmptyTitle: "इत्थै अजें तगर किश नेईं ऐ",
  scopeEmptyText: "इस च लेख रक्खे जंदे गै इत्थै नजर औन लगदे न।",
  pastEndTitle: "सफा {page} नेईं ऐ",
  firstPage: "पैह्ले सफे पर परतोओ",
  article: {
    notFound: "लेख नेईं लब्भा",
    updated: "अपडेट: {date}",
    contents: "इस लेख च",
    listen: "एह् लेख सुनो",
    readNext: "इसदे बाद पढ़ो",
    moreIn: "{name} श्रेणी दे होर लेख",
    allIn: "{name} श्रेणी दे सारे लेख",
    newsletterTitle: "अगला लेख, तुंदे इनबाक्स च।",
    newsletterNote: "तरीकां ते रपोटां, साल च किश चिट्ठियां।"
  },
  feedsEyebrow: "खबरें कन्नै जुड़े दे रौह्ओ",
  feedsTitle: "कोई बी फीड रीडर। कोई खाता नेईं।",
  rss: "RSS फीड",
  atom: "Atom फीड"
};
