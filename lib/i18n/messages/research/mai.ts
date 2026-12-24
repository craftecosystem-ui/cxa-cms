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
};
