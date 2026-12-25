import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const or: Translation<typeof en> = {
  notFound: "କାରୁଶିଳ୍ପ ମିଳିଲା ନାହିଁ",
  eyebrow: "କାରୁଶିଳ୍ପ ଅଭିଲେଖ",
  science: {
    name: "KalaVigyan",
    title: "{name} କାରୁଶିଳ୍ପର ବିଜ୍ଞାନ",
    text: "KalaVigyan-ରେ ଏହା ପଢ଼ନ୍ତୁ।"
  },
  record: {
    heading: "ଅଭିଲେଖ",
    family: "ବର୍ଗ",
    state: "ରାଜ୍ୟ",
    place: "ସ୍ଥାନ",
    technique: "କୌଶଳ",
    lineage: "ପରମ୍ପରା",
    materials: "ସାମଗ୍ରୀ",
    firstRecorded: "ପ୍ରଥମେ ଲିପିବଦ୍ଧ",
    bce: "ଖ୍ରୀଷ୍ଟପୂର୍ବ {year}"
  },
  lineageAbout: "ପରମ୍ପରା ବିଷୟରେ",
  restoration: {
    eyebrow: "ପୁନରୁଦ୍ଧାର",
    title: "ପୂର୍ବରୁ ଏବଂ ପରେ",
    before: "ପୂର୍ବରୁ",
    after: "ପରେ"
  },
  photographs: {
    eyebrow: "ସଂଗ୍ରହରୁ",
    title: "ଆଲୋକଚିତ୍ର",
    openImage: "{count}ଟି ଆଲୋକଚିତ୍ର ମଧ୍ୟରୁ ଆଲୋକଚିତ୍ର {n} ଖୋଲନ୍ତୁ",
    openImageDescribed: "{count}ଟି ଆଲୋକଚିତ୍ର ମଧ୍ୟରୁ ଆଲୋକଚିତ୍ର {n} ଖୋଲନ୍ତୁ: {text}",
    alt: "{name}, ଆଲୋକଚିତ୍ର {n}"
  },
  films: {
    title: "ଫିଲ୍ମ",
    filmOf: "ଫିଲ୍ମ: {name}"
  },
  model: {
    eyebrow: "ତ୍ରିମାତ୍ରିକ ରୂପରେ",
    title: "ବସ୍ତୁଟି, ହାତରେ ଧରି ଘୁରାଇ ଦେଖିବା ପାଇଁ"
  },
  related: {
    eyebrow: "ସମ୍ବନ୍ଧିତ",
    title: "ଅନ୍ୟାନ୍ୟ କାରୁଶିଳ୍ପ ପରମ୍ପରା",
    explorer: "କାରୁଶିଳ୍ପ ଅନ୍ୱେଷଣ ଖୋଲନ୍ତୁ"
  }
};
