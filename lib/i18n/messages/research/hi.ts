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
  },
  network: {
    eyebrow: "लोग और परियोजनाएँ",
    title: "कौन किस पर काम करता है",
    intro:
      "हर चेहरा केंद्र का एक सदस्य है, जो धागों से उन सभी परियोजनाओं से जुड़ा है जिन पर वे काम करते हैं। दो क्षेत्रों के बीच के चेहरे दोनों क्षेत्रों में काम करते हैं, और संकाय तथा केंद्र की टीम पूरे आरेख के चारों ओर एक वलय बनाते हैं।",
    introAreas:
      "हर चेहरा केंद्र का एक सदस्य है, जो धागों से उन सभी परियोजनाओं या क्षेत्रों से जुड़ा है जिनमें वे काम करते हैं। क्षेत्रों के बीच के चेहरे उन सभी क्षेत्रों में काम करते हैं, और केंद्र की बाकी टीम पूरे आरेख के चारों ओर एक वलय बनाती है।",
    label: "अनुसंधान क्षेत्र, उनकी परियोजनाएँ और उन पर काम करने वाले लोग",
    listLabel: "यही आरेख, सूची के रूप में",
    ringLabel: "संकाय और केंद्र की टीम",
    ringLabelTeam: "केंद्र की टीम",
    legendFaculty: "संकाय",
    legendScholars: "शोधकर्ता, शोधार्थी और कर्मचारी",
    legendProject: "परियोजना",
    legendCompleted: "पूर्ण परियोजना",
    hintPointer: "यह देखने के लिए कि वह कौन या क्या है, किसी चेहरे या परियोजना पर पॉइंटर ले जाएँ।",
    hintTouch: "यह देखने के लिए कि वह कौन या क्या है, किसी चेहरे या परियोजना पर टैप करें।",
    hintKeys: "आरेख में आगे-पीछे जाने के लिए तीर कुंजियों का उपयोग करें।",
    project: "परियोजना",
    completedIn: "पूर्ण · {area}",
    people: { one: "{count} व्यक्ति", other: "{count} लोग" },
    withNames: "{names} के साथ",
    withMore: { one: "{names} और {count} अन्य के साथ", other: "{names} और {count} अन्य के साथ" },
    separator: ", ",
    pair: "{name}: {detail}",
    viewProfile: "प्रोफ़ाइल देखें",
    viewProject: "परियोजना देखें",
    capped: "आरेख में परियोजनाओं की पहली {count} सदस्यताएँ दिखाई गई हैं; हर क्षेत्र के पृष्ठ पर सभी लोग सूचीबद्ध हैं।"
  }
};
