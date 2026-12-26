import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const mai: Translation<typeof en> = {
  metaTitle: "अनुसंधान क्षेत्र",
  metaDescription:
    "ओ क्षेत्र जाहिमे केंद्र काज करैत अछि, प्रत्येक क्षेत्रमे चलि रहल परियोजना सभ, आ ओ लोक जे एहि सभ क्षेत्रमे काज करैत छथि।",
  crumb: "अनुसंधान",
  eyebrow: "अनुसंधान",
  title: "अनुसंधान क्षेत्र",
  noun: { singular: "अनुसंधान क्षेत्र", plural: "अनुसंधान क्षेत्र" },
  emptyTitle: "देखएबाक लेल कोनो अनुसंधान क्षेत्र नहि अछि",
  emptyText: "एखन देखएबाक लेल कोनो अनुसंधान क्षेत्र नहि अछि।",
  projectCount: { one: "{count} परियोजना", other: "{count} परियोजना" },
  publicationCount: { one: "{count} प्रकाशन", other: "{count} प्रकाशन" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "परियोजना सभ",
    publications: "प्रकाशन",
    explore: "ई क्षेत्र देखू"
  },
  index: {
    titleThree: "प्रत्येक शिल्पकेँ बुझबाक तीन तरीका।",
    deck: "प्रत्येक क्षेत्र अपन परियोजना सभ, प्रकाशन आ लोककेँ एक संग अनैत अछि।",
    area: "क्षेत्र {number}",
    projects: { one: "परियोजना", other: "परियोजना" },
    publications: { one: "प्रकाशन", other: "प्रकाशन" },
    projectsLabel: { one: "एहि क्षेत्रमे {count} परियोजना", other: "एहि क्षेत्रमे {count} परियोजना" },
    publicationsLabel: { one: "एहि क्षेत्रमे {count} प्रकाशन", other: "एहि क्षेत्रमे {count} प्रकाशन" },
    scienceName: "KalaVigyan",
    scienceTitle: "शिल्पक विज्ञान",
    scienceText: "प्रत्येक सामग्री की करैत अछि आ किएक, से KalaVigyan पर पढ़ू।"
  },
  area: {
    notFound: "अनुसंधान क्षेत्र नहि भेटल",
    eyebrow: "अनुसंधान क्षेत्र {number}",
    atAGlance: "एक नजरिमे",
    scienceTitle: "दाबू छपाइक विज्ञान",
    scienceText: "KalaVigyan पर दाबूक प्रविष्टि पढ़ू।",
    peopleEyebrow: "लोक",
    peopleTitle: "एहि क्षेत्रमे काज करएवला लोक",
    peopleMore: "एहि क्षेत्रक प्रत्येक परियोजनाक पृष्ठ पर ओकर पूरा टीम देल गेल अछि।",
    othersEyebrow: "अनुसंधान",
    othersTwo: "आन दू क्षेत्र",
    othersTitle: "आन अनुसंधान क्षेत्र",
    allAreas: "सभ अनुसंधान क्षेत्र"
  },
  network: {
    eyebrow: "लोक आ परियोजना",
    title: "के कथी पर काज करैत छथि",
    intro:
      "प्रत्येक चेहरा केंद्रक एकटा सदस्य अछि, जे धागासँ ओहि प्रत्येक परियोजनासँ जुड़ल अछि जाहि पर ओ काज करैत छथि। दू क्षेत्रक बीचक चेहरा दुनू क्षेत्रमे काज करैत छथि, आ संकाय सदस्य तथा केंद्रक टीम पूरा रेखाचित्रकेँ चारूकातसँ घेरने छथि।",
    introAreas:
      "प्रत्येक चेहरा केंद्रक एकटा सदस्य अछि, जे धागासँ ओहि प्रत्येक परियोजना वा क्षेत्रसँ जुड़ल अछि जाहिमे ओ काज करैत छथि। क्षेत्र सभक बीचक चेहरा ओहि सभ क्षेत्रमे काज करैत छथि, आ केंद्रक टीमक शेष सदस्य पूरा रेखाचित्रकेँ चारूकातसँ घेरने छथि।",
    label: "अनुसंधान क्षेत्र, ओकर परियोजना सभ आ ओहि पर काज करएवला लोक",
    listLabel: "वैह रेखाचित्र, सूचीक रूपमे",
    ringLabel: "संकाय सदस्य आ केंद्रक टीम",
    ringLabelTeam: "केंद्रक टीम",
    legendFaculty: "संकाय सदस्य",
    legendScholars: "शोधकर्ता, शोधार्थी आ कर्मचारी",
    legendProject: "परियोजना",
    legendCompleted: "पूर्ण परियोजना",
    hintPointer: "के छथि वा की अछि, से देखबाक लेल कोनो चेहरा वा परियोजना पर पॉइंटर राखू।",
    hintTouch: "के छथि वा की अछि, से देखबाक लेल कोनो चेहरा वा परियोजना पर टैप करू।",
    hintKeys: "रेखाचित्रमे आगाँ-पाछाँ जएबाक लेल तीर कुंजीक उपयोग करू।",
    project: "परियोजना",
    completedIn: "पूर्ण · {area}",
    people: { one: "{count} व्यक्ति", other: "{count} लोक" },
    withNames: "{names} क संग",
    withMore: { one: "{names} आ {count} आओर व्यक्तिक संग", other: "{names} आ {count} आओर लोकक संग" },
    separator: ", ",
    pair: "{name}: {detail}",
    viewProfile: "प्रोफाइल देखू",
    viewProject: "परियोजना देखू",
    capped: "रेखाचित्रमे पहिल {count} परियोजना-सदस्यता देखाओल गेल अछि; प्रत्येक क्षेत्रक पृष्ठ पर सभ सूचीबद्ध छथि।"
  }
};
