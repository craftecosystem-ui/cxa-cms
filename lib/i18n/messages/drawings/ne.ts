import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const ne: Translation<typeof en> = {
  rings: {
    label:
      "हस्तकलाका बुट्टाका घेराहरू, जुन पाँच लक्ष्यको एउटै सञ्जालको वरिपरि बिस्तारै घुमिरहेका छन्: संरक्षण, बुझाइ, खोज, सिर्जना र सम्बन्ध।",
    inscription: "{name} · {institute} · ",
    institute: "आईआईटी खड्गपुर",
    aims: {
      preserve: "जोगाउनुस्",
      understand: "बुझ्नुस्",
      discover: "खोज्नुस्",
      create: "रच्नुस्",
      connect: "जोड्नुस्"
    }
  }
};
