import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/events/en";

export const kn: Translation<typeof en> = {
  metaTitle: "ಕಾರ್ಯಕ್ರಮಗಳು",
  metaTitleYear: "{year} ರ ಕಾರ್ಯಕ್ರಮಗಳು",
  metaTitlePage: "ಕಾರ್ಯಕ್ರಮಗಳು, ಪುಟ {page}",
  metaDescription: "ಕೇಂದ್ರದ ಕಾರ್ಯಾಗಾರಗಳು, ವಿಚಾರಸಂಕಿರಣಗಳು ಮತ್ತು ಉಪನ್ಯಾಸಗಳು: ಮುಂದೆ ನಡೆಯಲಿರುವವು ಮತ್ತು ಈಗಾಗಲೇ ನಡೆದವು.",
  metaDescriptionYear: "{year} ರಲ್ಲಿ ಕೇಂದ್ರ ನಡೆಸಿದ ಅಥವಾ ನಡೆಸಲು ಯೋಜಿಸಿರುವ ಎಲ್ಲವೂ.",
  crumb: "ಕಾರ್ಯಕ್ರಮಗಳು",
  eyebrow: "ದಿನಚರಿ",
  title: "ಕಾರ್ಯಕ್ರಮಗಳು",
  deck: "ಕಾರ್ಯಾಗಾರಗಳು, ವಿಚಾರಸಂಕಿರಣಗಳು ಮತ್ತು ಉಪನ್ಯಾಸಗಳು. ಎಲ್ಲ ಸಮಯಗಳು ಭಾರತೀಯ ಕಾಲಮಾನದಲ್ಲಿವೆ.",
  upcoming: "ಮುಂಬರುವ ಕಾರ್ಯಕ್ರಮಗಳು",
  past: "ಈಗಾಗಲೇ ನಡೆದ ಕಾರ್ಯಕ್ರಮಗಳು",
  albums: "ಛಾಯಾಚಿತ್ರ ಆಲ್ಬಮ್‌ಗಳು",
  soonTitle: "ಮುಂದಿನ ದಿನಾಂಕವನ್ನು ಇನ್ನೂ ಪ್ರಕಟಿಸಿಲ್ಲ.",
  soonText: "ಅದು ನಿಗದಿಯಾದ ನಂತರ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.",
  soonAction: "ಸುದ್ದಿಪತ್ರ ಪಡೆಯಿರಿ",
  running: "ಈಗ ನಡೆಯುತ್ತಿದೆ",
  upcomingNoMatch: "ಹೊಂದಿಕೆಯಾಗುವ ಯಾವುದೇ ಮುಂಬರುವ ಕಾರ್ಯಕ್ರಮವಿಲ್ಲ.",
  upcomingCap: "ಒಟ್ಟು {count}; ಮೊದಲ {shown} ತೋರಿಸಲಾಗುತ್ತಿದೆ. ಉಳಿದವುಗಳನ್ನು ನೋಡಲು ಒಂದು ವರ್ಷವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.",
  showingAll: {
    one: "ಇರುವ ಏಕೈಕ ಹಿಂದಿನ ಕಾರ್ಯಕ್ರಮವನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ",
    other: "ಎಲ್ಲ {count} ಹಿಂದಿನ ಕಾರ್ಯಕ್ರಮಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ"
  },
  showingRange: "ಒಟ್ಟು {count} ಹಿಂದಿನ ಕಾರ್ಯಕ್ರಮಗಳು — ಅವುಗಳಲ್ಲಿ {first}–{last} ತೋರಿಸಲಾಗುತ್ತಿದೆ",
  pastEndTitle: "ಪುಟ {page} ಇಲ್ಲ",
  firstPage: "ಮೊದಲ ಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ",
  noMatchTitle: "ಹೊಂದಿಕೆಯಾಗುವ ಕಾರ್ಯಕ್ರಮಗಳಿಲ್ಲ",
  noMatchText: "ಬೇರೊಂದು ವರ್ಷ ಅಥವಾ ವಿಷಯವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ನೋಡಿ.",
  clear: "ಫಿಲ್ಟರ್‌ಗಳನ್ನು ತೆರವುಗೊಳಿಸಿ",
  event: {
    notFound: "ಕಾರ್ಯಕ್ರಮ ಕಂಡುಬಂದಿಲ್ಲ",
    eyebrow: "ಕಾರ್ಯಕ್ರಮ",
    dateFact: "{year}, ಭಾರತೀಯ ಕಾಲಮಾನ",
    facts: {
      speakers: { one: "ಭಾಷಣಕಾರರು", other: "ಭಾಷಣಕಾರರು" },
      sessions: { one: "ಗೋಷ್ಠಿ", other: "ಗೋಷ್ಠಿಗಳು" },
      photographs: { one: "ಛಾಯಾಚಿತ್ರ", other: "ಛಾಯಾಚಿತ್ರಗಳು" }
    },
    programme: "ಕಾರ್ಯಸೂಚಿ",
    programmeNote: "ಗೋಷ್ಠಿಗಳ ಸಮಯಗಳು ಭಾರತೀಯ ಕಾಲಮಾನದಲ್ಲಿವೆ.",
    timeTbc: "ಸಮಯವನ್ನು ಇನ್ನೂ ದೃಢೀಕರಿಸಿಲ್ಲ",
    speakers: "ಭಾಷಣಕಾರರು",
    videos: { one: "ವಿಡಿಯೋ", other: "ವಿಡಿಯೋಗಳು" },
    videoTitle: "{title} ಕಾರ್ಯಕ್ರಮದ ವಿಡಿಯೋ",
    finished: "ಮುಗಿದಿದೆ",
    finishedTitle: "ಈ ಕಾರ್ಯಕ್ರಮ ಮುಗಿದಿದೆ.",
    finishedText: "ಇದರ ಛಾಯಾಚಿತ್ರಗಳು ಕೆಳಗಿವೆ.",
    photographs: "ಛಾಯಾಚಿತ್ರಗಳು",
    calendar: "ಕ್ಯಾಲೆಂಡರ್‌ಗೆ ಸೇರಿಸಿ",
    details: "ವಿವರಗಳು",
    format: "ಸ್ವರೂಪ",
    venue: "ಸ್ಥಳ",
    address: "ವಿಳಾಸ",
    map: "ನಕ್ಷೆಯಲ್ಲಿ",
    mapLink: "ಸ್ಥಳವನ್ನು ತೆರೆಯಿರಿ",
    online: "ಭಾಗವಹಿಸುವ ಲಿಂಕ್",
    onlineLink: "ಆನ್‌ಲೈನ್ ಕೊಠಡಿಯನ್ನು ತೆರೆಯಿರಿ",
    capacity: "ಆಸನ ಸಾಮರ್ಥ್ಯ",
    places: { one: "{count} ಆಸನ", other: "{count} ಆಸನಗಳು" },
    topics: "ವಿಷಯಗಳು",
    fromEvent: "ಕಾರ್ಯಕ್ರಮದಿಂದ",
    pictures: "ಚಿತ್ರಗಳು",
    openImage: "ಛಾಯಾಚಿತ್ರ {n}, ಒಟ್ಟು {count} — ಪೂರ್ಣ ಪರದೆಯಲ್ಲಿ ತೆರೆಯಿರಿ",
    openImageDescribed: "ಛಾಯಾಚಿತ್ರ {n}, ಒಟ್ಟು {count} — ಪೂರ್ಣ ಪರದೆಯಲ್ಲಿ ತೆರೆಯಿರಿ: {text}",
    switchedOff: "ಜಾಲತಾಣದಾದ್ಯಂತ ಕಾರ್ಯಕ್ರಮ ನೋಂದಣಿಯನ್ನು ಸದ್ಯಕ್ಕೆ ನಿಷ್ಕ್ರಿಯಗೊಳಿಸಲಾಗಿದೆ."
  },
  modes: {
    IN_PERSON: "ಖುದ್ದಾಗಿ",
    ONLINE: "ಆನ್‌ಲೈನ್",
    HYBRID: "ಖುದ್ದಾಗಿ ಮತ್ತು ಆನ್‌ಲೈನ್"
  },
  filters: {
    label: "ದಿನಚರಿಯನ್ನು ಫಿಲ್ಟರ್ ಮಾಡಿ",
    year: "ವರ್ಷ",
    allYears: "ಎಲ್ಲ ವರ್ಷಗಳು",
    remove: "ಈ ಫಿಲ್ಟರ್ ತೆಗೆದುಹಾಕಿ"
  }
};
