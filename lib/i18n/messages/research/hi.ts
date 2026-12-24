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
};
