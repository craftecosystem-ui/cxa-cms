import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const pa: Translation<typeof en> = {
  metaTitle: "ਖੋਜ ਖੇਤਰ",
  metaDescription:
    "ਉਹ ਖੇਤਰ ਜਿਨ੍ਹਾਂ ਵਿੱਚ ਕੇਂਦਰ ਕੰਮ ਕਰਦਾ ਹੈ, ਹਰ ਖੇਤਰ ਵਿੱਚ ਚੱਲ ਰਹੇ ਪ੍ਰੋਜੈਕਟ, ਅਤੇ ਉਹ ਲੋਕ ਜੋ ਇਨ੍ਹਾਂ ਸਾਰਿਆਂ ਵਿੱਚ ਕੰਮ ਕਰਦੇ ਹਨ।",
  crumb: "ਖੋਜ",
  eyebrow: "ਖੋਜ",
  title: "ਖੋਜ ਖੇਤਰ",
  noun: { singular: "ਖੋਜ ਖੇਤਰ", plural: "ਖੋਜ ਖੇਤਰ" },
  emptyTitle: "ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਖੋਜ ਖੇਤਰ ਨਹੀਂ ਹੈ",
  emptyText: "ਇਸ ਸਮੇਂ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਖੋਜ ਖੇਤਰ ਨਹੀਂ ਹੈ।",
  projectCount: { one: "{count} ਪ੍ਰੋਜੈਕਟ", other: "{count} ਪ੍ਰੋਜੈਕਟ" },
  publicationCount: { one: "{count} ਪ੍ਰਕਾਸ਼ਨ", other: "{count} ਪ੍ਰਕਾਸ਼ਨ" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "ਪ੍ਰੋਜੈਕਟ",
    publications: "ਪ੍ਰਕਾਸ਼ਨ",
    explore: "ਇਸ ਖੇਤਰ ਦੀ ਪੜਚੋਲ ਕਰੋ"
  },
};
