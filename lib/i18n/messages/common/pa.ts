import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const pa: Translation<typeof en> = {
  home: "ਮੁੱਖ ਪੰਨਾ",
  opensInNewTab: "(ਨਵੀਂ ਟੈਬ ਵਿੱਚ ਖੁੱਲ੍ਹਦਾ ਹੈ)",
  skipToContent: "ਮੁੱਖ ਸਮੱਗਰੀ ਵੱਲ ਜਾਓ",
  languagePicker: {
    title: "ਭਾਸ਼ਾ",
    find: "ਭਾਸ਼ਾ ਲੱਭੋ",
    hint: "ਭਾਸ਼ਾ ਦਾ ਨਾਮ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ ਜਾਂ ਉਸ ਦੀ ਆਪਣੀ ਲਿਪੀ ਵਿੱਚ ਲਿਖੋ।",
    found: "{total} ਭਾਸ਼ਾਵਾਂ ਵਿੱਚੋਂ {count}",
    count: { one: "{count} ਭਾਸ਼ਾ", other: "{count} ਭਾਸ਼ਾਵਾਂ" },
    noMatches: "ਕੋਈ ਮੇਲ ਨਹੀਂ ਮਿਲਿਆ",
    noLanguageMatches: "“{query}” ਨਾਲ ਕੋਈ ਭਾਸ਼ਾ ਮੇਲ ਨਹੀਂ ਖਾਂਦੀ।",
    showAll: "ਸਾਰੀਆਂ {count} ਦਿਖਾਓ",
    list: "ਭਾਸ਼ਾਵਾਂ",
    untranslated: "ਜਿਨ੍ਹਾਂ ਪੰਨਿਆਂ ਦਾ ਅਜੇ ਅਨੁਵਾਦ ਨਹੀਂ ਹੋਇਆ, ਉਹ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ ਹੀ ਰਹਿੰਦੇ ਹਨ।"
  },
  inEnglish: {
    some: "ਇਸ ਪੰਨੇ ਦਾ ਕੁਝ ਪਾਠ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ ਹੈ।",
    all: "ਇਸ ਪੰਨੇ ਦਾ ਪਾਠ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ ਹੈ।"
  }
};
