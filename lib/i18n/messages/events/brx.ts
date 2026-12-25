import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/events/en";

export const brx: Translation<typeof en> = {
  metaTitle: "हाबाफारिफोर",
  metaTitleYear: "{year} नि हाबाफारिफोर",
  metaTitlePage: "हाबाफारिफोर, बिलाइ {page}",
  metaDescription: "मिरुनि वर्कशप, सावरायमेल आरो बिबुंथिफोर: जायफोर दाबो फैगोन, आरो जायफोर जाबाय।",
  metaDescriptionYear: "{year} आव मिरुनि जानाय आरो फैगोन गासै हाबाफारि।",
  crumb: "हाबाफारिफोर",
  eyebrow: "समफारि",
  title: "हाबाफारिफोर",
  deck: "वर्कशप, सावरायमेल आरो बिबुंथिफोर। गासै समफोरा भारतारि मानगोनां समाव।",
  upcoming: "दाबो फैगोन",
  past: "जाबाय",
  albums: "सावगारिनि एलबामफोर",
  soonTitle: "उननि खालारखौ दाबो मिथिसारहोनाय जायाखै।",
  soonText: "थिरां जानायनि उनाव बेयो बेयाव फैगोन।",
  soonAction: "खौरां लाइजाम मोन",
  running: "दानो जागासिनो दं",
  upcomingNoMatch: "दाबो फैगोन जेबो हाबाफारि गोरोबा।",
  upcomingCap: "{count} नि गेजेरनिफ्राय गिबि {shown} दिन्थिगासिनो दं। बाखिफोरखौ नुनो मोनसे बोसोर सायख।",
  showingAll: {
    one: "सिगांनि मोनसेसो हाबाफारिखौ दिन्थिगासिनो दं",
    other: "सिगांनि गासै {count} हाबाफारिखौ दिन्थिगासिनो दं"
  },
  showingRange: "सिगांनि {count} हाबाफारिनि गेजेरनिफ्राय {first}–{last} दिन्थिगासिनो दं",
  pastEndTitle: "बिलाइ {page} गैया",
  firstPage: "गिबि बिलाइआव फिनफै",
  noMatchTitle: "जेबो हाबाफारि गोरोबा",
  noMatchText: "गुबुन बोसोर एबा आयदा नाजा।",
  clear: "फिल्टारफोरखौ बोखार",
  event: {
    notFound: "हाबाफारि मोनाखै",
    eyebrow: "हाबाफारि",
    dateFact: "{year}, भारतारि मानगोनां सम",
    facts: {
      speakers: { one: "बिबुंथिगिरि", other: "बिबुंथिगिरिफोर" },
      sessions: { one: "सेसन", other: "सेसनफोर" },
      photographs: { one: "सावगारि", other: "सावगारिफोर" }
    },
    programme: "हाबाफारि फारिलाइ",
    programmeNote: "सेसननि समफोरा भारतारि मानगोनां समाव।",
    timeTbc: "समखौ दाबो फोगोमनाय जायाखै",
    speakers: "बिबुंथिगिरिफोर",
    videos: { one: "भिडियो", other: "भिडियोफोर" },
    videoTitle: "{title} नि भिडियो",
    finished: "जोबनाय",
    finishedTitle: "बे हाबाफारिआ जोबबाय।",
    finishedText: "बेनि सावगारिफोरा गाहायाव दं।",
    photographs: "सावगारिफोर",
    calendar: "केलेन्डारआव दाजाब",
    details: "गुदि-खिथा",
    format: "रोखोम",
    venue: "जायगा",
    address: "थं",
    map: "मानसावगारिआव",
    mapLink: "जायगाखौ खेव",
    online: "बाहागो लानायनि लिंक",
    onlineLink: "अनलाइन जथुमखौ खेव",
    capacity: "जायगानि अनजिमा",
    places: { one: "{count} जायगा", other: "{count} जायगा" },
    topics: "आयदाफोर",
    fromEvent: "हाबाफारिनिफ्राय",
    pictures: "सावगारिफोर",
    openImage: "{count} सावगारिनि गेजेरनिफ्राय सावगारि {n} खौ गासै स्क्रिनआव खेव",
    openImageDescribed: "{count} सावगारिनि गेजेरनिफ्राय सावगारि {n} खौ गासै स्क्रिनआव खेव: {text}",
    switchedOff: "दानो गासै वेबसाइटआव रेबथुमनायखौ बन्द खालामनाय जाबाय।"
  },
  modes: {
    IN_PERSON: "गावनो फैनानै",
    ONLINE: "अनलाइन",
    HYBRID: "गावनो फैनानै आरो अनलाइन"
  },
  filters: {
    label: "समफारिखौ फिल्टार खालाम",
    year: "बोसोर",
    allYears: "गासै बोसोर",
    remove: "बे फिल्टारखौ बोखार"
  }
};
