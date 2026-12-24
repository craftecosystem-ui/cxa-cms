import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const bn: Translation<typeof en> = {
  home: "মূল পাতা",
  opensInNewTab: "(নতুন ট্যাবে খোলে)",
  skipToContent: "মূল বিষয়বস্তুতে যান",
  languagePicker: {
    title: "ভাষা",
    find: "ভাষা খুঁজুন",
    hint: "ভাষার নাম ইংরেজিতে বা তার নিজস্ব লিপিতে লিখুন।",
    found: "{total}টির মধ্যে {count}টি ভাষা",
    count: { one: "{count}টি ভাষা", other: "{count}টি ভাষা" },
    noMatches: "কোনো ফল নেই",
    noLanguageMatches: "“{query}”-এর সঙ্গে মেলে এমন কোনো ভাষা পাওয়া যায়নি।",
    showAll: "সব {count}টি দেখান",
    list: "ভাষাসমূহ",
    untranslated: "যে পাতাগুলি এখনও অনুবাদ হয়নি, সেগুলি ইংরেজিতেই থাকে।"
  },
  inEnglish: {
    some: "এই পাতার কিছু লেখা ইংরেজিতে রয়েছে।",
    all: "এই পাতার লেখা ইংরেজিতে রয়েছে।"
  }
};
