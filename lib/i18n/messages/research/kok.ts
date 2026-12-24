import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const kok: Translation<typeof en> = {
  metaTitle: "संशोधन क्षेत्रां",
  metaDescription:
    "केंद्र ज्या क्षेत्रांनी काम करता तीं क्षेत्रां, दरेक क्षेत्रांत चालू आशिल्ले प्रकल्प, आनी ह्या क्षेत्रांनी काम करपी मनशां.",
  crumb: "संशोधन",
  eyebrow: "संशोधन",
  title: "संशोधन क्षेत्रां",
  noun: { singular: "संशोधन क्षेत्र", plural: "संशोधन क्षेत्रां" },
  emptyTitle: "दाखोवपाक खंयचेंच संशोधन क्षेत्र ना",
  emptyText: "सद्या दाखोवपाक खंयचेंच संशोधन क्षेत्र ना.",
  projectCount: { one: "{count} प्रकल्प", other: "{count} प्रकल्प" },
  publicationCount: { one: "{count} प्रकाशन", other: "{count} प्रकाशनां" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "प्रकल्प",
    publications: "प्रकाशनां",
    explore: "हें क्षेत्र पळयात"
  },
};
