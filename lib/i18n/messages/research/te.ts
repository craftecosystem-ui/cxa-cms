import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const te: Translation<typeof en> = {
  metaTitle: "పరిశోధన రంగాలు",
  metaDescription:
    "కేంద్రం పని చేసే రంగాలు, ఒక్కో రంగంలో జరుగుతున్న ప్రాజెక్టులు, వాటన్నిటిలో పని చేసే వ్యక్తులు.",
  crumb: "పరిశోధన",
  eyebrow: "పరిశోధన",
  title: "పరిశోధన రంగాలు",
  noun: { singular: "పరిశోధన రంగం", plural: "పరిశోధన రంగాలు" },
  emptyTitle: "చూపించడానికి పరిశోధన రంగాలు లేవు",
  emptyText: "ప్రస్తుతం చూపించడానికి పరిశోధన రంగాలు లేవు.",
  projectCount: { one: "{count} ప్రాజెక్టు", other: "{count} ప్రాజెక్టులు" },
  publicationCount: { one: "{count} ప్రచురణ", other: "{count} ప్రచురణలు" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "ప్రాజెక్టులు",
    publications: "ప్రచురణలు",
    explore: "ఈ రంగాన్ని అన్వేషించండి"
  },
};
