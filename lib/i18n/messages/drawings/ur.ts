import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/drawings/en";

export const ur: Translation<typeof en> = {
  rings: {
    label:
      "دستکاری کے نقوش کے حلقے، جو پانچ مقاصد کے ایک ہی نیٹ ورک کے گرد آہستہ آہستہ گھومتے ہیں: تحفظ، تفہیم، دریافت، تخلیق اور ربط۔",
    inscription: "{name} · {institute} · ",
    institute: "آئی آئی ٹی کھڑگپور",
    aims: {
      preserve: "سنبھالیں",
      understand: "سمجھیں",
      discover: "کھوجیں",
      create: "بنائیں",
      connect: "جوڑیں"
    }
  }
};
