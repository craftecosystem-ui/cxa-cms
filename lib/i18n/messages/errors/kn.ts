import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const kn: Translation<typeof en> = {
  notFound: {
    eyebrow: "ದೋಷ 404",
    title: "ಆ ಪುಟ ಈಗ ಇಲ್ಲಿಲ್ಲ",
    body: "ಈ ವಿಳಾಸವನ್ನು ಬರೆದುಕೊಂಡ ನಂತರ ಅದು ಬದಲಾಗಿರಬಹುದು, ಅಥವಾ ಆ ವಿಷಯವನ್ನು ತೆಗೆದುಹಾಕಿರಬಹುದು. ಹುಡುಕಿದರೆ ಸಾಮಾನ್ಯವಾಗಿ ಸಿಗುತ್ತದೆ — ವಿಷಯವು ಬಹುತೇಕ ಯಾವಾಗಲೂ ಇದೇ ಜಾಲತಾಣದಲ್ಲಿ ಬೇರೊಂದು ವಿಳಾಸದಲ್ಲಿರುತ್ತದೆ.",
    search: "ಜಾಲತಾಣದಲ್ಲಿ ಹುಡುಕಿ",
    home: "ಮುಖಪುಟಕ್ಕೆ ಹೋಗಿ",
    placesHeading: "ಹೆಚ್ಚು ಲಿಂಕ್ ಮಾಡಲಾದ ಪುಟಗಳು",
    places: {
      research: "ಸಂಶೋಧನಾ ಕ್ಷೇತ್ರಗಳು",
      projects: "ಯೋಜನೆಗಳು",
      publications: "ಪ್ರಕಟಣೆಗಳು",
      people: "ವ್ಯಕ್ತಿಗಳು",
      craftExplorer: "ಕರಕುಶಲ ಅನ್ವೇಷಣೆ",
      news: "ಸುದ್ದಿ",
      events: "ಕಾರ್ಯಕ್ರಮಗಳು",
      contact: "ಸಂಪರ್ಕ"
    }
  },
  error: {
    eyebrow: "ಏನೋ ತಪ್ಪಾಗಿದೆ",
    title: "ಈ ಪುಟವನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ",
    body: "ದೋಷ ನಮ್ಮ ಕಡೆಯದು, ನಿಮ್ಮದಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿದರೆ ಹೆಚ್ಚಾಗಿ ಸರಿಹೋಗುತ್ತದೆ — ಮೂಲ ಸಮಸ್ಯೆ ಸಾಮಾನ್ಯವಾಗಿ ಕ್ಷಣಿಕವಾಗಿರುತ್ತದೆ.",
    reference: "ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ: {digest}",
    retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    home: "ಮುಖಪುಟಕ್ಕೆ ಹೋಗಿ"
  }
};
