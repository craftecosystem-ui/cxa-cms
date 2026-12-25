import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const sa: Translation<typeof en> = {
  metaTitle: "अनुसन्धानक्षेत्राणि",
  metaDescription:
    "केन्द्रं येषु क्षेत्रेषु कार्यं करोति तानि, प्रत्येकस्मिन् क्षेत्रे प्रचलन्त्यः परियोजनाः, तेषु क्षेत्रेषु कार्यं कुर्वन्तः जनाः च।",
  crumb: "अनुसन्धानम्",
  eyebrow: "अनुसन्धानम्",
  title: "अनुसन्धानक्षेत्राणि",
  noun: { singular: "अनुसन्धानक्षेत्रम्", plural: "अनुसन्धानक्षेत्राणि" },
  emptyTitle: "दर्शयितुं किमपि अनुसन्धानक्षेत्रं नास्ति",
  emptyText: "अधुना दर्शयितुं किमपि अनुसन्धानक्षेत्रं नास्ति।",
  projectCount: { one: "परियोजना-सङ्ख्या: {count}", other: "परियोजना-सङ्ख्या: {count}" },
  publicationCount: { one: "प्रकाशन-सङ्ख्या: {count}", other: "प्रकाशन-सङ्ख्या: {count}" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "परियोजनाः",
    publications: "प्रकाशनानि",
    explore: "इदं क्षेत्रं पश्यतु"
  },
  index: {
    titleThree: "प्रत्येकस्याः हस्तकलायाः अवबोधाय त्रयः मार्गाः।",
    deck: "प्रत्येकं क्षेत्रं स्वस्य परियोजनाः, प्रकाशनानि, जनान् च एकत्र आनयति।",
    area: "क्षेत्रम् {number}",
    projects: { one: "परियोजना-सङ्ख्या", other: "परियोजना-सङ्ख्या" },
    publications: { one: "प्रकाशन-सङ्ख्या", other: "प्रकाशन-सङ्ख्या" },
    projectsLabel: {
      one: "अस्मिन् क्षेत्रे परियोजना-सङ्ख्या: {count}",
      other: "अस्मिन् क्षेत्रे परियोजना-सङ्ख्या: {count}"
    },
    publicationsLabel: {
      one: "अस्मिन् क्षेत्रे प्रकाशन-सङ्ख्या: {count}",
      other: "अस्मिन् क्षेत्रे प्रकाशन-सङ्ख्या: {count}"
    },
    scienceName: "KalaVigyan",
    scienceTitle: "हस्तकलायाः विज्ञानम्",
    scienceText: "प्रत्येका सामग्री किं करोति किमर्थं च, इति KalaVigyan इत्यत्र पठतु।"
  },
  area: {
    notFound: "अनुसन्धानक्षेत्रं न लब्धम्",
    eyebrow: "अनुसन्धानक्षेत्रम् {number}",
    atAGlance: "सङ्क्षेपेण",
    scienceTitle: "दाबू-मुद्रणस्य विज्ञानम्",
    scienceText: "KalaVigyan इत्यत्र दाबू इत्यस्य प्रविष्टिं पठतु।",
    peopleEyebrow: "जनाः",
    peopleTitle: "अस्मिन् क्षेत्रे कार्यं कुर्वन्तः जनाः",
    peopleMore: "अस्य क्षेत्रस्य प्रत्येकस्मिन् परियोजना-पृष्ठे तस्याः सम्पूर्णं दलं सूचीकृतम्।",
    othersEyebrow: "अनुसन्धानम्",
    othersTwo: "अन्ये द्वे क्षेत्रे",
    othersTitle: "अन्यानि अनुसन्धानक्षेत्राणि",
    allAreas: "सर्वाणि अनुसन्धानक्षेत्राणि"
  }
};
