import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const bn: Translation<typeof en> = {
  metaTitle: "গবেষণার ক্ষেত্র",
  metaDescription:
    "কেন্দ্র যে যে ক্ষেত্রে কাজ করে, প্রতিটি ক্ষেত্রের মধ্যে চলা প্রকল্প, এবং যাঁরা এই সব ক্ষেত্র জুড়ে কাজ করেন।",
  crumb: "গবেষণা",
  eyebrow: "গবেষণা",
  title: "গবেষণার ক্ষেত্র",
  noun: { singular: "গবেষণার ক্ষেত্র", plural: "গবেষণার ক্ষেত্র" },
  emptyTitle: "দেখানোর মতো কোনও গবেষণার ক্ষেত্র নেই",
  emptyText: "এই মুহূর্তে দেখানোর মতো কোনও গবেষণার ক্ষেত্র নেই।",
  projectCount: { one: "{count}টি প্রকল্প", other: "{count}টি প্রকল্প" },
  publicationCount: { one: "{count}টি প্রকাশনা", other: "{count}টি প্রকাশনা" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "প্রকল্প",
    publications: "প্রকাশনা",
    explore: "এই ক্ষেত্রটি দেখুন"
  },
};
