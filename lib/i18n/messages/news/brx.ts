import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const brx: Translation<typeof en> = {
  metaTitle: "खौरां",
  metaTitlePage: "खौरां, बिलाइ {page}",
  metaDescription:
    "मिरुनि बिजिरसंनायनि फिथाय, थिसनथाइ, थिलि-हाबानि लिरनाय आरो मिथिसारहोनायफोर, बयनिख्रुइबो गोदानसिनखौ सिगांआव।",
  feedTitleRss: "खौरां (RSS)",
  feedTitleAtom: "खौरां (Atom)",
  crumb: "खौरां",
  eyebrow: "खौरांफोर",
  title: "खौरां",
  deck: "मिरुनिफ्राय, बयनिख्रुइबो गोदानसिनखौ सिगांआव।",
  category: {
    eyebrow: "खौरांफोर",
    deck: "{name} थाखोनि आर्टिकेलफोर, बयनिख्रुइबो गोदानसिनखौ सिगांआव।",
    metaTitle: "{name}, खौरां",
    notFound: "थाखो मोनाखै"
  },
  tag: {
    eyebrow: "खौरांफोरनि आयदा",
    deck: "{name} आयदानि आर्टिकेलफोर, बयनिख्रुइबो गोदानसिनखौ सिगांआव।",
    metaTitle: "{name}, खौरां",
    notFound: "आयदा मोनाखै",
    events: { one: "बे आयदानि {count} हाबाफारि", other: "बे आयदानि {count} हाबाफारि" }
  },
  filters: {
    label: "खौरांफोरखौ फिल्टार खालाम",
    category: "थाखो",
    all: "गासै",
    remove: "बे फिल्टारखौ बोखार"
  },
  readStory: "खौरांखौ फरा",
  minutes: { one: "फरानो {count} मिनिट", other: "फरानो {count} मिनिट" },
  showing: {
    one: "{count} आर्टिकेलनि गेजेरनिफ्राय {shown} दिन्थिगासिनो दं",
    other: "{count} आर्टिकेलनि गेजेरनिफ्राय {shown} दिन्थिगासिनो दं"
  },
  listHeading: "आर्टिकेलफोर",
  allNews: "गासै खौरां",
  emptyTitle: "गिबि खौरांआ लामायाव दं",
  emptyText: "बेयो दिहुनजाब्ला मिथिनो गाहायनि मोनसे फिडखौ फालि।",
  scopeEmptyTitle: "बेयाव दाबो जेबो गैया",
  scopeEmptyText: "बेनि सिङाव दोननाय आर्टिकेलफोरा गोख्रै बेयाव फैयो।",
  pastEndTitle: "बिलाइ {page} गैया",
  firstPage: "गिबि बिलाइआव फिनफै",
  article: {
    notFound: "आर्टिकेल मोनाखै",
    updated: "{date} आव आपडेट खालामनाय",
    contents: "बे आर्टिकेलआव",
    listen: "बे आर्टिकेलखौ खोनासं",
    readNext: "उननि आर्टिकेल",
    moreIn: "{name} आव गुबुन आर्टिकेलफोर",
    allIn: "{name} नि गासै आर्टिकेल",
    newsletterTitle: "उननि खौरांआ, नोंथांनि इनबक्सआव।",
    newsletterNote: "खालार आरो फोरमायथि, बोसोरआव माखासे लाइजाम।"
  },
  feedsEyebrow: "खौरांफोरखौ फालि",
  feedsTitle: "जायखि फिड फरायग्रा। एकाउन्ट गोनां नङा।",
  rss: "RSS फिड",
  atom: "Atom फिड"
};
