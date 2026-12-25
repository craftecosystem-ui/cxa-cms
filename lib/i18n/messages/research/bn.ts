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
  index: {
    titleThree: "প্রতিটি কারুশিল্পকে বোঝার তিনটি পথ।",
    deck: "প্রতিটি ক্ষেত্র তার নিজস্ব প্রকল্প, প্রকাশনা ও ব্যক্তিবর্গকে একত্র করে।",
    area: "ক্ষেত্র {number}",
    projects: { one: "প্রকল্প", other: "প্রকল্প" },
    publications: { one: "প্রকাশনা", other: "প্রকাশনা" },
    projectsLabel: { one: "এই ক্ষেত্রে {count}টি প্রকল্প", other: "এই ক্ষেত্রে {count}টি প্রকল্প" },
    publicationsLabel: { one: "এই ক্ষেত্রে {count}টি প্রকাশনা", other: "এই ক্ষেত্রে {count}টি প্রকাশনা" },
    scienceName: "KalaVigyan",
    scienceTitle: "কারুশিল্পের বিজ্ঞান",
    scienceText: "প্রতিটি উপকরণ কী করে ও কেন, তা KalaVigyan-এ পড়ুন।"
  },
  area: {
    notFound: "গবেষণার ক্ষেত্র পাওয়া যায়নি",
    eyebrow: "গবেষণার ক্ষেত্র {number}",
    atAGlance: "এক নজরে",
    scienceTitle: "দাবু ছাপাইয়ের বিজ্ঞান",
    scienceText: "KalaVigyan-এ দাবুর বিবরণ পড়ুন।",
    peopleEyebrow: "ব্যক্তিবর্গ",
    peopleTitle: "এই ক্ষেত্রে কাজ করা ব্যক্তিবর্গ",
    peopleMore: "এই ক্ষেত্রের প্রতিটি প্রকল্পের পাতায় তার পুরো দলের নাম আছে।",
    othersEyebrow: "গবেষণা",
    othersTwo: "অন্য দুটি ক্ষেত্র",
    othersTitle: "গবেষণার অন্যান্য ক্ষেত্র",
    allAreas: "গবেষণার সব ক্ষেত্র"
  }
};
