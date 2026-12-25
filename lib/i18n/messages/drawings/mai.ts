import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const mai: Translation<typeof en> = {
  rings: {
    label:
      "शिल्पक नमूनाक वलय, जे पाँच उद्देश्यक एकटा नेटवर्कक चारूकात मंद गतिसँ घुमैत अछि: संरक्षण, बुझब, खोज, सृजन आ जुड़ाव।",
    inscription: "{name} · {institute} · ",
    institute: "आईआईटी खड़गपुर",
    aims: {
      preserve: "सहेजू",
      understand: "बुझू",
      discover: "ताकू",
      create: "रचू",
      connect: "जोड़ू"
    }
  }
};
