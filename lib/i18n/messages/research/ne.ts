import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const ne: Translation<typeof en> = {
  metaTitle: "अनुसन्धान क्षेत्रहरू",
  metaDescription:
    "केन्द्रले काम गर्ने क्षेत्रहरू, हरेक क्षेत्रभित्र चलिरहेका परियोजनाहरू, र ती क्षेत्रहरूमा काम गर्ने व्यक्तिहरू।",
  crumb: "अनुसन्धान",
  eyebrow: "अनुसन्धान",
  title: "अनुसन्धान क्षेत्रहरू",
  noun: { singular: "अनुसन्धान क्षेत्र", plural: "अनुसन्धान क्षेत्रहरू" },
  emptyTitle: "देखाउनका लागि कुनै अनुसन्धान क्षेत्र छैन",
  emptyText: "हाल देखाउनका लागि कुनै अनुसन्धान क्षेत्र छैन।",
  projectCount: { one: "{count} परियोजना", other: "{count} परियोजना" },
  publicationCount: { one: "{count} प्रकाशन", other: "{count} प्रकाशन" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "परियोजनाहरू",
    publications: "प्रकाशनहरू",
    explore: "यो क्षेत्र हेर्नुहोस्"
  },
};
