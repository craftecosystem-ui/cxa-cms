import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const doi: Translation<typeof en> = {
  metaTitle: "शोध खेत्तर",
  metaDescription:
    "ओह् खेत्तर जिंदे च केंदर कम्म करदा ऐ, हर खेत्तर च चला करदियां परियोजनां, ते ओह् लोक जेह्ड़े इनें खेत्तरें च कम्म करदे न।",
  crumb: "शोध",
  eyebrow: "शोध",
  title: "शोध खेत्तर",
  noun: { singular: "शोध खेत्तर", plural: "शोध खेत्तर" },
  emptyTitle: "दस्सने लेई कोई शोध खेत्तर नेईं",
  emptyText: "इस बेल्लै दस्सने लेई कोई शोध खेत्तर नेईं ऐ।",
  projectCount: { one: "{count} परियोजना", other: "{count} परियोजनां" },
  publicationCount: { one: "{count} प्रकाशन", other: "{count} प्रकाशन" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "परियोजनां",
    publications: "प्रकाशन",
    explore: "एह् खेत्तर दिक्खो"
  },
};
