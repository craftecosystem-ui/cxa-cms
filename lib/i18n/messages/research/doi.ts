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
  }
};
