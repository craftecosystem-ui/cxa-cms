import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const hi: Translation<typeof en> = {
  metaTitle: "अनुसंधान क्षेत्र",
  metaDescription:
    "वे क्षेत्र जिनमें केंद्र काम करता है, हर क्षेत्र में चल रही परियोजनाएँ, और वे लोग जो इन सब क्षेत्रों में काम करते हैं।",
  crumb: "अनुसंधान",
  eyebrow: "अनुसंधान",
  title: "अनुसंधान क्षेत्र",
  noun: { singular: "अनुसंधान क्षेत्र", plural: "अनुसंधान क्षेत्र" },
  emptyTitle: "दिखाने के लिए कोई अनुसंधान क्षेत्र नहीं है",
  emptyText: "इस समय दिखाने के लिए कोई अनुसंधान क्षेत्र नहीं है।",
  projectCount: { one: "{count} परियोजना", other: "{count} परियोजनाएँ" },
  publicationCount: { one: "{count} प्रकाशन", other: "{count} प्रकाशन" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "परियोजनाएँ",
    publications: "प्रकाशन",
    explore: "यह क्षेत्र देखें"
  },
  index: {
    titleThree: "हर शिल्प को समझने के तीन तरीके।",
    deck: "हर क्षेत्र अपनी परियोजनाओं, प्रकाशनों और लोगों को एक साथ लाता है।",
    area: "क्षेत्र {number}",
    projects: { one: "परियोजना", other: "परियोजनाएँ" },
    publications: { one: "प्रकाशन", other: "प्रकाशन" },
    projectsLabel: { one: "इस क्षेत्र में {count} परियोजना", other: "इस क्षेत्र में {count} परियोजनाएँ" },
    publicationsLabel: { one: "इस क्षेत्र में {count} प्रकाशन", other: "इस क्षेत्र में {count} प्रकाशन" },
    scienceName: "KalaVigyan",
    scienceTitle: "शिल्प का विज्ञान",
    scienceText: "हर सामग्री क्या करती है और क्यों, यह KalaVigyan पर पढ़ें।"
  },
  area: {
    notFound: "अनुसंधान क्षेत्र नहीं मिला",
    eyebrow: "अनुसंधान क्षेत्र {number}",
    atAGlance: "एक नज़र में",
    scienceTitle: "दाबू छपाई का विज्ञान",
    scienceText: "KalaVigyan पर दाबू की प्रविष्टि पढ़ें।",
    peopleEyebrow: "लोग",
    peopleTitle: "इस क्षेत्र में काम करने वाले लोग",
    peopleMore: "इस क्षेत्र की हर परियोजना के पृष्ठ पर उसकी पूरी टीम दी गई है।",
    othersEyebrow: "अनुसंधान",
    othersTwo: "अन्य दो क्षेत्र",
    othersTitle: "अन्य अनुसंधान क्षेत्र",
    allAreas: "सभी अनुसंधान क्षेत्र"
  }
};
