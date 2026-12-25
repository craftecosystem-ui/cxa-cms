import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const kn: Translation<typeof en> = {
  home: "ಮುಖಪುಟ",
  opensInNewTab: "(ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯುತ್ತದೆ)",
  skipToContent: "ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ತೆರಳಿ",
  languagePicker: {
    title: "ಭಾಷೆ",
    find: "ಭಾಷೆಯನ್ನು ಹುಡುಕಿ",
    hint: "ಭಾಷೆಯ ಹೆಸರನ್ನು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಅಥವಾ ಆ ಭಾಷೆಯದೇ ಲಿಪಿಯಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ.",
    found: "{total} ಭಾಷೆಗಳಲ್ಲಿ {count}",
    count: { one: "{count} ಭಾಷೆ", other: "{count} ಭಾಷೆಗಳು" },
    noMatches: "ಹೊಂದಿಕೆಗಳಿಲ್ಲ",
    noLanguageMatches: "“{query}” ಎಂಬುದಕ್ಕೆ ಹೊಂದುವ ಯಾವುದೇ ಭಾಷೆ ಇಲ್ಲ.",
    showAll: "ಎಲ್ಲ {count} ಭಾಷೆಗಳನ್ನು ತೋರಿಸಿ",
    list: "ಭಾಷೆಗಳು"
  }
};
