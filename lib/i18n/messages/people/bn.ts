import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const bn: Translation<typeof en> = {
  metaTitle: "ব্যক্তিবর্গ",
  metaDescription:
    "Centre of Excellence-এর অধ্যাপক, বিজ্ঞানী, গবেষক, শিক্ষার্থী, কর্মী, অতিথি ও প্রাক্তন সদস্যরা, তাঁদের গবেষণার আগ্রহ ও প্রকাশনা-সহ।",
  eyebrow: "নির্দেশিকা",
  title: "ব্যক্তিবর্গ",
  description:
    "কেন্দ্রের গবেষক, শিক্ষার্থী ও কর্মীরা, এবং সেই প্রাক্তন সদস্যরা যাঁরা এখানকার কাজ গড়ে তুলেছেন। নাম দিয়ে খুঁজুন, অথবা ভূমিকা, বিভাগ বা গবেষণার আগ্রহ অনুযায়ী তালিকা ছোট করুন।",
  directory: {
    filterLabel: "তালিকা ছেঁকে নিন",
    searchLabel: "নাম, ভূমিকা, বিভাগ বা গবেষণার আগ্রহ দিয়ে ব্যক্তিদের খুঁজুন",
    searchPlaceholder: "ব্যক্তিদের খুঁজুন",
    role: "ভূমিকা",
    allRoles: "সব ভূমিকা",
    department: "বিভাগ",
    allDepartments: "সব বিভাগ",
    interest: "গবেষণার আগ্রহ",
    allInterests: "গবেষণার সব আগ্রহ",
    kindOption: "{label} ({count})",
    noneMatch: "কারও সঙ্গে মিলল না",
    noneMatchFiltered: "এই ফিল্টারগুলির সঙ্গে কারও মিল নেই",
    matched: { one: "{total} জনের মধ্যে {count} জনের সঙ্গে মিলেছে", other: "{total} জনের মধ্যে {count} জনের সঙ্গে মিলেছে" },
    everyone: { one: "{count} জন", other: "{count} জন" },
    clearAll: "সব ফিল্টার সরান",
    truncated:
      "এই তালিকা একবারে সর্বাধিক {cap}টি প্রোফাইল দেখায়। যাঁকে পাচ্ছেন না, তাঁকে খুঁজতে অনুসন্ধান করুন বা ফিল্টার ব্যবহার করুন।",
    truncatedOmitted: {
      one: "এই তালিকা একবারে সর্বাধিক {cap}টি প্রোফাইল দেখায়, তাই আরও {count} জন এখানে তালিকাভুক্ত নেই। যাঁকে পাচ্ছেন না, তাঁকে খুঁজতে অনুসন্ধান করুন বা ফিল্টার ব্যবহার করুন।",
      other:
        "এই তালিকা একবারে সর্বাধিক {cap}টি প্রোফাইল দেখায়, তাই আরও {count} জন এখানে তালিকাভুক্ত নেই। যাঁকে পাচ্ছেন না, তাঁকে খুঁজতে অনুসন্ধান করুন বা ফিল্টার ব্যবহার করুন।"
    },
    emptyFiltered: "এই ফিল্টারগুলির সঙ্গে কারও মিল নেই",
    emptyFilteredText: "আরও ছোট শব্দে খুঁজে দেখুন, অথবা পুরো তালিকা দেখতে ফিল্টারগুলি সরান।",
    empty: "এখনও কোনও প্রোফাইল প্রকাশিত হয়নি",
    emptyText: "প্রোফাইল প্রকাশিত হলেই ব্যক্তিরা এখানে দেখা যান।"
  },
  person: {
    notFound: "প্রোফাইল পাওয়া যায়নি",
    notFoundText: "এই প্রোফাইলটি পাওয়া যাচ্ছে না।",
    portrait: "{name}-এর প্রতিকৃতি",
    contacts: "{name}: যোগাযোগ ও প্রোফাইল",
    email: "{name}-কে ইমেল করুন",
    phone: "{name}-কে ফোন করুন",
    website: "{name}-এর ব্যক্তিগত সাইট",
    linkedin: "{name}-এর LinkedIn প্রোফাইল",
    scholar: "{name}-এর Google Scholar প্রোফাইল",
    orcid: "{name}-এর ORCID নথি",
    github: "{name}-এর GitHub প্রোফাইল",
    biography: "পরিচিতি",
    interests: "গবেষণার আগ্রহ",
    publications: "প্রকাশনা",
    publicationsCount: {
      one: "{count}টি প্রকাশনা, যার লেখকদের মধ্যে {name} আছেন।",
      other: "{count}টি প্রকাশনা, যেগুলির লেখকদের মধ্যে {name} আছেন।"
    },
    publicationsAll: { one: "প্রকাশনার তালিকায় একমাত্র এন্ট্রি", other: "প্রকাশনার তালিকায় সব {count}টি" },
    publicationsShown: "এই তালিকায় মোট {count}টির মধ্যে সবচেয়ে সাম্প্রতিক {shown}টি আছে।",
    publicationsEvery: "{name}-এর সব প্রকাশনা দেখুন",
    view: "দেখুন",
    viewFor: "প্রকাশনা: {title}",
    projects: "প্রকল্প",
    projectsCount: {
      one: "{count}টি প্রকল্প, যাতে {name} কাজ করেন।",
      other: "{count}টি প্রকল্প, যেগুলিতে {name} কাজ করেন।"
    },
    projectsShown: "মোট {count}টি প্রকল্পের মধ্যে {shown}টি দেখানো হচ্ছে।",
    projectsEvery: "সব প্রকল্প দেখুন",
    talks: "বক্তৃতা ও অনুষ্ঠান",
    talksText: "যেসব অনুষ্ঠানে {name} বক্তৃতা দিয়েছেন।",
    talksShown: "মোট {count}টি অনুষ্ঠানের মধ্যে সবচেয়ে সাম্প্রতিক {shown}টি দেখানো হচ্ছে।"
  }
};
