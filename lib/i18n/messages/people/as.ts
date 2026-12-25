import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const as: Translation<typeof en> = {
  metaTitle: "ব্যক্তিসকল",
  metaDescription:
    "Centre of Excellence-ৰ শিক্ষক, বিজ্ঞানী, গৱেষক, ছাত্ৰ-ছাত্ৰী, কৰ্মচাৰী, অতিথি আৰু প্ৰাক্তন সদস্যসকল, তেওঁলোকৰ গৱেষণাৰ আগ্ৰহ আৰু প্ৰকাশনৰ সৈতে।",
  eyebrow: "নিৰ্দেশিকা",
  title: "ব্যক্তিসকল",
  description:
    "কেন্দ্ৰৰ গৱেষক, ছাত্ৰ-ছাত্ৰী আৰু কৰ্মচাৰীসকল, আৰু যিসকল প্ৰাক্তন সদস্যই ইয়াৰ কাম গঢ়ি তুলিছিল। নামেৰে সন্ধান কৰক, বা ভূমিকা, বিভাগ অথবা গৱেষণাৰ আগ্ৰহ অনুসৰি তালিকাখন সীমিত কৰক।",
  directory: {
    filterLabel: "নিৰ্দেশিকা ফিল্টাৰ কৰক",
    searchLabel: "নাম, ভূমিকা, বিভাগ বা গৱেষণাৰ আগ্ৰহেৰে ব্যক্তি সন্ধান কৰক",
    searchPlaceholder: "ব্যক্তি সন্ধান কৰক",
    role: "ভূমিকা",
    allRoles: "সকলো ভূমিকা",
    department: "বিভাগ",
    allDepartments: "সকলো বিভাগ",
    interest: "গৱেষণাৰ আগ্ৰহ",
    allInterests: "সকলো গৱেষণাৰ আগ্ৰহ",
    kindOption: "{label} ({count})",
    noneMatch: "কোনো ব্যক্তিৰ সৈতে মিল নাই",
    noneMatchFiltered: "এই ফিল্টাৰবোৰৰ সৈতে কোনো ব্যক্তিৰ মিল নাই",
    matched: { one: "মিল থকা: {total} জনৰ ভিতৰত {count} জন", other: "মিল থকা: {total} জনৰ ভিতৰত {count} জন" },
    everyone: { one: "{count} জন ব্যক্তি", other: "{count} জন ব্যক্তি" },
    clearAll: "সকলো ফিল্টাৰ আঁতৰাওক",
    truncated:
      "এই নিৰ্দেশিকাই এবাৰত সৰ্বাধিক {cap}টা প্ৰ’ফাইল লোড কৰে। ইয়াত দেখা নোপোৱা কোনো ব্যক্তিক বিচাৰিবলৈ সন্ধান কৰক বা ফিল্টাৰ প্ৰয়োগ কৰক।",
    truncatedOmitted: {
      one: "এই নিৰ্দেশিকাই এবাৰত সৰ্বাধিক {cap}টা প্ৰ’ফাইল লোড কৰে, সেয়েহে আৰু {count} জন ব্যক্তি ইয়াত তালিকাভুক্ত নাই। ইয়াত দেখা নোপোৱা কোনো ব্যক্তিক বিচাৰিবলৈ সন্ধান কৰক বা ফিল্টাৰ প্ৰয়োগ কৰক।",
      other:
        "এই নিৰ্দেশিকাই এবাৰত সৰ্বাধিক {cap}টা প্ৰ’ফাইল লোড কৰে, সেয়েহে আৰু {count} জন ব্যক্তি ইয়াত তালিকাভুক্ত নাই। ইয়াত দেখা নোপোৱা কোনো ব্যক্তিক বিচাৰিবলৈ সন্ধান কৰক বা ফিল্টাৰ প্ৰয়োগ কৰক।"
    },
    emptyFiltered: "এই ফিল্টাৰবোৰৰ সৈতে কোনো ব্যক্তিৰ মিল নাই",
    emptyFilteredText: "চুটি শব্দেৰে সন্ধান কৰি চাওক, বা সম্পূৰ্ণ নিৰ্দেশিকা চাবলৈ ফিল্টাৰবোৰ আঁতৰাওক।",
    empty: "এতিয়ালৈকে কোনো প্ৰ’ফাইল প্ৰকাশ কৰা হোৱা নাই",
    emptyText: "প্ৰ’ফাইল প্ৰকাশ হোৱাৰ লগে লগে ব্যক্তিসকল ইয়াত দেখা যাব।"
  },
  person: {
    notFound: "প্ৰ’ফাইল পোৱা নগ’ল",
    notFoundText: "এই প্ৰ’ফাইলটো উপলব্ধ নহয়।",
    portrait: "{name}-ৰ প্ৰতিকৃতি",
    contacts: "{name}-ৰ যোগাযোগ আৰু প্ৰ’ফাইল",
    email: "{name}-লৈ ইমেইল পঠিয়াওক",
    phone: "{name}-লৈ টেলিফোন কৰক",
    website: "{name}-ৰ ব্যক্তিগত ৱেবছাইট",
    linkedin: "{name}-ৰ LinkedIn প্ৰ’ফাইল",
    scholar: "{name}-ৰ Google Scholar প্ৰ’ফাইল",
    orcid: "{name}-ৰ ORCID অভিলেখ",
    github: "{name}-ৰ GitHub প্ৰ’ফাইল",
    biography: "জীৱনী",
    interests: "গৱেষণাৰ আগ্ৰহ",
    publications: "প্ৰকাশন",
    publicationsCount: {
      one: "{count}টা প্ৰকাশন, য’ত {name} এগৰাকী লেখক।",
      other: "{count}টা প্ৰকাশন, য’ত {name} এগৰাকী লেখক।"
    },
    publicationsAll: { one: "প্ৰকাশনৰ সূচীত একমাত্ৰ প্ৰৱিষ্টি", other: "প্ৰকাশনৰ সূচীত সকলো {count}টা" },
    publicationsShown: "এই তালিকাত {count}টাৰ ভিতৰত আটাইতকৈ শেহতীয়া {shown}টা দেখুওৱা হৈছে।",
    publicationsEvery: "{name}-ৰ সকলো প্ৰকাশন চাওক",
    view: "চাওক",
    viewFor: "প্ৰকাশন: {title}",
    projects: "প্ৰকল্প",
    projectsCount: { one: "{count}টা প্ৰকল্প, য’ত {name} কৰ্মৰত।", other: "{count}টা প্ৰকল্প, য’ত {name} কৰ্মৰত।" },
    projectsShown: "{count}টা প্ৰকল্পৰ ভিতৰত {shown}টা দেখুওৱা হৈছে।",
    projectsEvery: "সকলো প্ৰকল্প চাওক",
    talks: "বক্তৃতা আৰু অনুষ্ঠান",
    talksText: "যিবোৰ অনুষ্ঠানত {name} বক্তা আছিল।",
    talksShown: "{count}টা অনুষ্ঠানৰ ভিতৰত আটাইতকৈ শেহতীয়া {shown}টা দেখুওৱা হৈছে।"
  }
};
