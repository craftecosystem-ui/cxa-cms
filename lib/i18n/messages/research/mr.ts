import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const mr: Translation<typeof en> = {
  metaTitle: "संशोधन क्षेत्रे",
  metaDescription:
    "केंद्र ज्या क्षेत्रांत काम करते ती क्षेत्रे, प्रत्येक क्षेत्रात सुरू असलेले प्रकल्प, आणि या क्षेत्रांमध्ये काम करणाऱ्या व्यक्ती.",
  crumb: "संशोधन",
  eyebrow: "संशोधन",
  title: "संशोधन क्षेत्रे",
  noun: { singular: "संशोधन क्षेत्र", plural: "संशोधन क्षेत्रे" },
  emptyTitle: "दाखवण्यासाठी कोणतेही संशोधन क्षेत्र नाही",
  emptyText: "सध्या दाखवण्यासाठी कोणतेही संशोधन क्षेत्र नाही.",
  projectCount: { one: "{count} प्रकल्प", other: "{count} प्रकल्प" },
  publicationCount: { one: "{count} प्रकाशन", other: "{count} प्रकाशने" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "प्रकल्प",
    publications: "प्रकाशने",
    explore: "हे क्षेत्र पाहा"
  },
  index: {
    titleThree: "प्रत्येक हस्तकला समजून घेण्याचे तीन मार्ग.",
    deck: "प्रत्येक क्षेत्र स्वतःचे प्रकल्प, प्रकाशने आणि व्यक्ती एकत्र आणते.",
    area: "क्षेत्र {number}",
    projects: { one: "प्रकल्प", other: "प्रकल्प" },
    publications: { one: "प्रकाशन", other: "प्रकाशने" },
    projectsLabel: { one: "या क्षेत्रात {count} प्रकल्प", other: "या क्षेत्रात {count} प्रकल्प" },
    publicationsLabel: { one: "या क्षेत्रात {count} प्रकाशन", other: "या क्षेत्रात {count} प्रकाशने" },
    scienceName: "KalaVigyan",
    scienceTitle: "हस्तकलेमागील विज्ञान",
    scienceText: "प्रत्येक साहित्य काय करते आणि का, हे KalaVigyan वर वाचा."
  },
  area: {
    notFound: "संशोधन क्षेत्र सापडले नाही",
    eyebrow: "संशोधन क्षेत्र {number}",
    atAGlance: "एका दृष्टिक्षेपात",
    scienceTitle: "दाबू छपाईमागील विज्ञान",
    scienceText: "KalaVigyan वर दाबूची नोंद वाचा.",
    peopleEyebrow: "व्यक्ती",
    peopleTitle: "या क्षेत्रात काम करणाऱ्या व्यक्ती",
    peopleMore: "या क्षेत्रातील प्रत्येक प्रकल्पाच्या पानावर त्याचा संपूर्ण चमू दिलेला आहे.",
    othersEyebrow: "संशोधन",
    othersTwo: "इतर दोन क्षेत्रे",
    othersTitle: "इतर संशोधन क्षेत्रे",
    allAreas: "सर्व संशोधन क्षेत्रे"
  },
  network: {
    eyebrow: "व्यक्ती आणि प्रकल्प",
    title: "कोण कशावर काम करतात",
    intro:
      "प्रत्येक चेहरा केंद्राचा एक सदस्य आहे, आणि ते ज्या ज्या प्रकल्पांवर काम करतात त्या प्रत्येकाशी तो धाग्याने जोडलेला आहे. दोन क्षेत्रांच्या मधोमध असलेले चेहरे दोन्ही क्षेत्रांत काम करतात, आणि प्राध्यापक तसेच केंद्राचा चमू संपूर्ण आकृतीभोवती एका वलयात आहेत.",
    label: "संशोधन क्षेत्रे, त्यांचे प्रकल्प आणि त्यांवर काम करणाऱ्या व्यक्ती",
    listLabel: "हीच आकृती, यादीच्या रूपात",
    ringLabel: "प्राध्यापक आणि केंद्राचा चमू",
    legendFaculty: "प्राध्यापक",
    legendScholars: "संशोधक, संशोधक विद्यार्थी आणि कर्मचारी",
    legendProject: "प्रकल्प",
    legendCompleted: "पूर्ण प्रकल्प",
    hintPointer: "ते कोण किंवा काय आहे हे पाहण्यासाठी एखाद्या चेहऱ्यावर किंवा प्रकल्पावर पॉइंटर न्या.",
    hintTouch: "ते कोण किंवा काय आहे हे पाहण्यासाठी एखाद्या चेहऱ्यावर किंवा प्रकल्पावर टॅप करा.",
    hintKeys: "आकृतीत पुढे-मागे जाण्यासाठी बाण की वापरा.",
    project: "प्रकल्प",
    completedIn: "पूर्ण · {area}",
    people: { one: "{count} व्यक्ती", other: "{count} व्यक्ती" },
    withNames: "{names} यांच्यासह",
    withMore: {
      one: "{names} आणि आणखी {count} व्यक्ती यांच्यासह",
      other: "{names} आणि आणखी {count} व्यक्ती यांच्यासह"
    },
    separator: ", ",
    pair: "{name}: {detail}",
    viewProfile: "प्रोफाइल पाहा",
    viewProject: "प्रकल्प पाहा",
    capped: "आकृतीत पहिली {count} प्रकल्प-सदस्यत्वे दाखवली आहेत; प्रत्येक क्षेत्राच्या पानावर सर्वांची यादी आहे."
  }
};
