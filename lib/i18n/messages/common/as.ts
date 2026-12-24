import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const as: Translation<typeof en> = {
  home: "মূল পৃষ্ঠা",
  opensInNewTab: "(নতুন টেবত খোল খায়)",
  skipToContent: "মূল বিষয়বস্তুলৈ যাওক",
  languagePicker: {
    title: "ভাষা",
    find: "ভাষা বিচাৰক",
    placeholder: "যিকোনো লিপিত ভাষা বিচাৰক",
    count: { one: "{count}টা ভাষা", other: "{count}টা ভাষা" },
    noMatches: "কোনো মিল পোৱা নগ’ল",
    noLanguageMatches: "“{query}”ৰ সৈতে মিলা কোনো ভাষা পোৱা নগ’ল।",
    showAll: "আটাইকেইটা দেখুৱাওক ({count})",
    suggested: "পৰামৰ্শ দিয়া ভাষা",
    all: "সকলো ভাষা",
    list: "ভাষাসমূহ",
    untranslated: "যিবোৰ পৃষ্ঠা এতিয়াও অনুবাদ কৰা হোৱা নাই, সেইবোৰ ইংৰাজীতে থাকে।"
  },
  inEnglish: {
    some: "এই পৃষ্ঠাৰ কিছু পাঠ ইংৰাজীত আছে।",
    all: "এই পৃষ্ঠাৰ পাঠ ইংৰাজীত আছে।"
  }
};
