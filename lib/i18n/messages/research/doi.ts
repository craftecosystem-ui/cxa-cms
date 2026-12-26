import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const doi: Translation<typeof en> = {
  metaTitle: "शोध खेत्तर",
  metaDescription:
    "ओह् खेत्तर जिंदे च केंदर कम्म करदा ऐ, हर खेत्तर च चला करदियां परियोजनां, ते ओह् लोक जेह्ड़े इनें खेत्तरें च कम्म करदे न।",
  crumb: "शोध",
  eyebrow: "शोध",
  title: "शोध खेत्तर",
  noun: { singular: "शोध खेत्तर", plural: "शोध खेत्तर" },
  emptyTitle: "दस्सने लेई कोई शोध खेत्तर नेईं",
  emptyText: "इस बेल्लै दस्सने लेई कोई शोध खेत्तर नेईं ऐ।",
  projectCount: { one: "{count} परियोजना", other: "{count} परियोजनां" },
  publicationCount: { one: "{count} प्रकाशन", other: "{count} प्रकाशन" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "परियोजनां",
    publications: "प्रकाशन",
    explore: "एह् खेत्तर दिक्खो"
  },
  index: {
    titleThree: "हर शिल्प गी समझने दे त्रै तरीके।",
    deck: "हर खेत्तर अपनियें परियोजनाएं, प्रकाशनें ते लोकें गी इक थां किट्ठा करदा ऐ।",
    area: "खेत्तर {number}",
    projects: { one: "परियोजना", other: "परियोजनां" },
    publications: { one: "प्रकाशन", other: "प्रकाशन" },
    projectsLabel: { one: "इस खेत्तर च {count} परियोजना", other: "इस खेत्तर च {count} परियोजनां" },
    publicationsLabel: { one: "इस खेत्तर च {count} प्रकाशन", other: "इस खेत्तर च {count} प्रकाशन" },
    scienceName: "KalaVigyan",
    scienceTitle: "शिल्प दा विज्ञान",
    scienceText: "हर समग्गरी केह् करदी ऐ ते की, एह् KalaVigyan पर पढ़ो।"
  },
  area: {
    notFound: "शोध खेत्तर नेईं लब्भा",
    eyebrow: "शोध खेत्तर {number}",
    atAGlance: "इक नजर च",
    scienceTitle: "दाबू छपाई दा विज्ञान",
    scienceText: "KalaVigyan पर दाबू दी प्रविश्टी पढ़ो।",
    peopleEyebrow: "लोक",
    peopleTitle: "इस खेत्तर च कम्म करने आह्ले लोक",
    peopleMore: "इस खेत्तर दी हर परियोजना दे सफे पर उसदी पूरी टीम दित्ती दी ऐ।",
    othersEyebrow: "शोध",
    othersTwo: "दूए दो खेत्तर",
    othersTitle: "होर शोध खेत्तर",
    allAreas: "सारे शोध खेत्तर"
  },
  network: {
    eyebrow: "लोक ते परियोजनां",
    title: "कुन केह्दे पर कम्म करदा ऐ",
    intro:
      "हर चेहरा केंदर दा इक सदस्य ऐ, जेह्ड़ा धागे कन्नै उस हर परियोजना कन्नै जुड़े दा ऐ जिस पर ओह् कम्म करदा ऐ। दो खेत्तरें दे बिच्च दे चेहरे दौनें खेत्तरें च कम्म करदे न, ते अध्यापक ते केंदर दी टीम पूरे चित्र गी चौनें पासेआ घेरदे न।",
    introAreas:
      "हर चेहरा केंदर दा इक सदस्य ऐ, जेह्ड़ा धागे कन्नै उस हर परियोजना जां खेत्तर कन्नै जुड़े दा ऐ जिस च ओह् कम्म करदा ऐ। खेत्तरें दे बिच्च दे चेहरे उनें खेत्तरें च कम्म करदे न, ते केंदर दी बाकी टीम पूरे चित्र गी चौनें पासेआ घेरदी ऐ।",
    label: "शोध खेत्तर, उंदियां परियोजनां ते उंदे पर कम्म करने आह्ले लोक",
    listLabel: "उऐ चित्र, सूची दे रूप च",
    ringLabel: "अध्यापक ते केंदर दी टीम",
    ringLabelTeam: "केंदर दी टीम",
    legendFaculty: "अध्यापक",
    legendScholars: "शोधकर्ता, शोधार्थी ते अमला",
    legendProject: "परियोजना",
    legendCompleted: "पूरी होई गेदी परियोजना",
    hintPointer: "कुन ऐ जां केह् ऐ, एह् दिक्खने लेई कुसै चेहरे जां परियोजना पर पॉइंटर रक्खो।",
    hintTouch: "कुन ऐ जां केह् ऐ, एह् दिक्खने लेई कुसै चेहरे जां परियोजना पर टैप करो।",
    hintKeys: "चित्र च अग्गें-पिच्छें जाने लेई तीर कुंजियें दा इस्तेमाल करो।",
    project: "परियोजना",
    completedIn: "पूरी होई गेदी · {area}",
    people: { one: "{count} माह्नू", other: "{count} लोक" },
    withNames: "{names} कन्नै",
    withMore: { one: "{names} ते {count} होर माह्नू कन्नै", other: "{names} ते {count} होर लोकें कन्नै" },
    separator: ", ",
    pair: "{name}: {detail}",
    viewProfile: "प्रोफाइल दिक्खो",
    viewProject: "परियोजना दिक्खो",
    capped: "चित्र च पैह्लियां {count} परियोजना-सदस्यतां दस्सियां गेदियां न; हर खेत्तर दे सफे पर सारे सूचीबद्ध न।"
  }
};
