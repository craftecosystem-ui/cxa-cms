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
};
