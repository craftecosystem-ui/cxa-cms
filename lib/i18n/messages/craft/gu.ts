import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const gu: Translation<typeof en> = {
  notFound: "હસ્તકલા મળી નથી",
  eyebrow: "હસ્તકલા અભિલેખ",
  science: {
    name: "KalaVigyan",
    title: "{name} નું વિજ્ઞાન",
    text: "તેને KalaVigyan પર વાંચો."
  },
  record: {
    heading: "અભિલેખ",
    family: "વર્ગ",
    state: "રાજ્ય",
    place: "સ્થળ",
    technique: "તકનીક",
    lineage: "પરંપરા",
    materials: "સામગ્રી",
    firstRecorded: "પહેલી વાર નોંધાયેલ",
    bce: "ઈ.સ.પૂ. {year}"
  },
  lineageAbout: "પરંપરા વિશે",
  restoration: {
    eyebrow: "પુનઃસ્થાપન",
    title: "પહેલાં અને પછી",
    before: "પહેલાં",
    after: "પછી"
  },
  photographs: {
    eyebrow: "સંગ્રહમાંથી",
    title: "તસવીરો",
    openImage: "{count}માંથી તસવીર {n} ખોલો",
    openImageDescribed: "{count}માંથી તસવીર {n} ખોલો: {text}",
    alt: "{name}, તસવીર {n}"
  },
  films: {
    title: "ફિલ્મો",
    filmOf: "{name} ની ફિલ્મ"
  },
  model: {
    eyebrow: "ત્રિપરિમાણીય રૂપમાં",
    title: "વસ્તુ, જેને હાથમાં ફેરવીને જોઈ શકાય"
  },
  related: {
    eyebrow: "સંબંધિત",
    title: "અન્ય હસ્તકલા પરંપરાઓ",
    explorer: "હસ્તકલા અન્વેષણ ખોલો"
  }
};
