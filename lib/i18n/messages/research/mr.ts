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
};
