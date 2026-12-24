import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const ur: Translation<typeof en> = {
  metaTitle: "تحقیقی میدان",
  metaDescription:
    "وہ میدان جن میں مرکز کام کرتا ہے، ہر میدان میں جاری پروجیکٹس، اور وہ افراد جو ان سب میں کام کرتے ہیں۔",
  crumb: "تحقیق",
  eyebrow: "تحقیق",
  title: "تحقیقی میدان",
  noun: { singular: "تحقیقی میدان", plural: "تحقیقی میدان" },
  emptyTitle: "دکھانے کے لیے کوئی تحقیقی میدان نہیں ہے",
  emptyText: "اس وقت دکھانے کے لیے کوئی تحقیقی میدان نہیں ہے۔",
  projectCount: { one: "{count} پروجیکٹ", other: "{count} پروجیکٹس" },
  publicationCount: { one: "{count} اشاعت", other: "{count} مطبوعات" },
  areaDetail: "{projects} اور {publications}",
  card: {
    projects: "پروجیکٹس",
    publications: "مطبوعات",
    explore: "یہ میدان دیکھیں"
  },
};
