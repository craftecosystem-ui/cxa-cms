import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const brx: Translation<typeof en> = {
  notFound: "सिल्प मोनाखै",
  eyebrow: "सिल्पनि रेबगान्थि",
  science: {
    name: "KalaVigyan",
    title: "{name} नि बिगियान",
    text: "KalaVigyan आव बेखौ फरा।"
  },
  record: {
    heading: "रेबगान्थि",
    family: "हान्जा",
    state: "हादोरसा",
    place: "जायगा",
    technique: "आरोंदा",
    lineage: "दोरोङारि राहा",
    materials: "मुवाफोर",
    firstRecorded: "गिबियावनो रेबगान्थि खालामनाय",
    bce: "{year} खृष्टनि सिगां"
  },
  lineageAbout: "बे दोरोङारि राहानि सोमोन्दै",
  restoration: {
    eyebrow: "फिन मोजां खालामनाय",
    title: "सिगां आरो उनाव",
    before: "सिगां",
    after: "उनाव"
  },
  photographs: {
    eyebrow: "बुथुमनायनिफ्राय",
    title: "सावगारिफोर",
    openImage: "{count} सावगारिनि गेजेरनिफ्राय सावगारि {n} खौ खेव",
    openImageDescribed: "{count} सावगारिनि गेजेरनिफ्राय सावगारि {n} खौ खेव: {text}",
    alt: "{name}, सावगारि {n}"
  },
  films: {
    title: "फिल्मफोर",
    filmOf: "{name} नि फिल्म"
  },
  model: {
    eyebrow: "गोलाव, गुवार आरो गोजौ",
    title: "नोंथांनि आखायाव गिदिंनो हानाय मुवा"
  },
  related: {
    eyebrow: "सोमोन्दो गोनां",
    title: "गुबुन दोरोङारि सिल्पफोर",
    explorer: "सिल्प नायसंग्राखौ खेव"
  }
};
