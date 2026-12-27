import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const kn: Translation<typeof en> = {
  pageHero: {
    coverAlt: "{title} — ಮುಖಚಿತ್ರ"
  },
  breadcrumbs: {
    label: "ಪುಟದ ದಾರಿ"
  },
  toolbar: {
    time: "ಸಮಯ",
    anyTime: "ಯಾವುದೇ ಸಮಯ",
    from: "ಯಾವಾಗಿನಿಂದ",
    to: "ಯಾವಾಗಿನವರೆಗೆ",
    apply: "ಅನ್ವಯಿಸಿ",
    filters: "ಫಿಲ್ಟರ್‌ಗಳು"
  },
  resultSummary: {
    none: "ತೋರಿಸಲು {plural} ಇಲ್ಲ",
    all: {
      one: "{total} {noun} ತೋರಿಸಲಾಗುತ್ತಿದೆ",
      other: "ಎಲ್ಲ {total} {noun} ತೋರಿಸಲಾಗುತ್ತಿದೆ"
    },
    range: "ಒಟ್ಟು {total} {noun} — ಅವುಗಳಲ್ಲಿ {first}–{last} ತೋರಿಸಲಾಗುತ್ತಿದೆ",
    atLeast: "ಕನಿಷ್ಠ {count}",
    capOmitted: {
      one: "ಈ ಪಟ್ಟಿಯ ಮಿತಿ: {cap} {plural}. {left}: ಹೊಂದಿಕೆಯಾಗುವ ಇನ್ನೂ {omitted} ಫಲಿತಾಂಶವನ್ನು ಇಲ್ಲಿ ತೋರಿಸಿಲ್ಲ.",
      other: "ಈ ಪಟ್ಟಿಯ ಮಿತಿ: {cap} {plural}. {left}: ಹೊಂದಿಕೆಯಾಗುವ ಇನ್ನೂ {omitted} ಫಲಿತಾಂಶಗಳನ್ನು ಇಲ್ಲಿ ತೋರಿಸಿಲ್ಲ."
    },
    omitted: {
      one: "{left}: ಹೊಂದಿಕೆಯಾಗುವ ಇನ್ನೂ {omitted} ಫಲಿತಾಂಶವನ್ನು ಇಲ್ಲಿ ತೋರಿಸಿಲ್ಲ.",
      other: "{left}: ಹೊಂದಿಕೆಯಾಗುವ ಇನ್ನೂ {omitted} ಫಲಿತಾಂಶಗಳನ್ನು ಇಲ್ಲಿ ತೋರಿಸಿಲ್ಲ."
    },
    capOnly: "ಈ ಪಟ್ಟಿಯ ಮಿತಿ: {cap} {plural}. ಹೊಂದಿಕೆಯಾಗುವ ಇನ್ನಷ್ಟು ಫಲಿತಾಂಶಗಳಿವೆ; ಅವುಗಳನ್ನು ಇಲ್ಲಿ ತೋರಿಸಿಲ್ಲ.",
    cut: "ಈ ಪಟ್ಟಿಯನ್ನು ಅರ್ಧದಲ್ಲೇ ನಿಲ್ಲಿಸಲಾಗಿದೆ. {plural}: ಇಲ್ಲಿ ತೋರಿಸಿರುವುದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಸಂಖ್ಯೆಯಲ್ಲಿ ಲಭ್ಯವಿದೆ."
  },
  personCard: {
    since: "{from} ರಿಂದ",
    until: "{to} ರವರೆಗೆ",
    interests: "ಸಂಶೋಧನಾ ಆಸಕ್ತಿಗಳು"
  },
  hero: {
    pictured: "ಚಿತ್ರದಲ್ಲಿ",
    plateAlt: "{title} — ಛಾಯಾಚಿತ್ರಗಳ ಫಲಕ"
  },
  sheets: {
    "Textile-based crafts": "ಜವಳಿ ಆಧಾರಿತ ಕರಕುಶಲ ಕಲೆಗಳು",
    "Metal crafts": "ಲೋಹದ ಕರಕುಶಲ ಕಲೆಗಳು",
    "Stone crafts": "ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಗಳು",
    "Wood crafts": "ಮರದ ಕರಕುಶಲ ಕಲೆಗಳು",
    "Leather crafts": "ಚರ್ಮದ ಕರಕುಶಲ ಕಲೆಗಳು",
    "Natural fibre and grass crafts": "ನೈಸರ್ಗಿಕ ನಾರು ಮತ್ತು ಹುಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಗಳು",
    "Mud-based crafts": "ಮಣ್ಣು ಆಧಾರಿತ ಕರಕುಶಲ ಕಲೆಗಳು",
    "Paper crafts": "ಕಾಗದದ ಕರಕುಶಲ ಕಲೆಗಳು",
    "Miscellaneous crafts": "ವಿವಿಧ ಕರಕುಶಲ ಕಲೆಗಳು",
    Embroidery: "ಕಸೂತಿ",
    "Hand block printing": "ಕೈ ಅಚ್ಚು ಮುದ್ರಣ",
    "Carpets, rugs and durries": "ರತ್ನಗಂಬಳಿಗಳು, ರಗ್ಗುಗಳು ಮತ್ತು ಜಮಖಾನಗಳು",
    "Other textile-based crafts": "ಇತರ ಜವಳಿ ಆಧಾರಿತ ಕರಕುಶಲ ಕಲೆಗಳು",
    Silver: "ಬೆಳ್ಳಿ",
    Gold: "ಚಿನ್ನ",
    Bronze: "ಕಂಚು",
    Brass: "ಹಿತ್ತಾಳೆ",
    Iron: "ಕಬ್ಬಿಣ",
    Copper: "ತಾಮ್ರ",
    "Other metal crafts": "ಇತರ ಲೋಹದ ಕರಕುಶಲ ಕಲೆಗಳು",
    "Stone carving": "ಕಲ್ಲಿನ ಕೆತ್ತನೆ",
    "Stone inlay": "ಕಲ್ಲಿನ ಜಡಿತ ಕೆಲಸ",
    "Other stone crafts": "ಇತರ ಕಲ್ಲಿನ ಕರಕುಶಲ ಕಲೆಗಳು",
    "Wooden artwares": "ಮರದ ಕಲಾವಸ್ತುಗಳು",
    "Wood carving": "ಮರದ ಕೆತ್ತನೆ",
    "Wood inlay and marquetry": "ಮರದ ಜಡಿತ ಕೆಲಸ ಮತ್ತು ತುಂಡುಜೋಡಣೆ ಚಿತ್ರಕೆಲಸ",
    "Wood turning and lacquer ware": "ಮರ ಕಡೆಯುವ ಕೆಲಸ ಮತ್ತು ಮೆರುಗೆಣ್ಣೆ ವಸ್ತುಗಳು",
    "Wooden furniture": "ಮರದ ಪೀಠೋಪಕರಣಗಳು",
    "Leather footwear": "ಚರ್ಮದ ಪಾದರಕ್ಷೆಗಳು",
    "Other leather articles": "ಇತರ ಚರ್ಮದ ವಸ್ತುಗಳು",
    "Natural fibre": "ನೈಸರ್ಗಿಕ ನಾರು",
    "Cane and bamboo": "ಬೆತ್ತ ಮತ್ತು ಬಿದಿರು",
    "Grass work": "ಹುಲ್ಲಿನ ಕೆಲಸ",
    "Leaf, reed and rattan": "ಎಲೆ, ಜೊಂಡು ಮತ್ತು ಬೆತ್ತದ ಬಳ್ಳಿ",
    "Terracotta and pottery": "ಟೆರಾಕೋಟಾ ಮತ್ತು ಕುಂಬಾರಿಕೆ",
    "Other mud-based crafts": "ಇತರ ಮಣ್ಣು ಆಧಾರಿತ ಕರಕುಶಲ ಕಲೆಗಳು",
    "Folk painting": "ಜಾನಪದ ಚಿತ್ರಕಲೆ",
    Jewellery: "ಆಭರಣಗಳು",
    "Bone, horn and shell": "ಮೂಳೆ, ಕೊಂಬು ಮತ್ತು ಚಿಪ್ಪು",
    "Lac and wax": "ಅರಗು ಮತ್ತು ಮೇಣ",
    "Figurines and toys": "ಗೊಂಬೆಗಳು ಮತ್ತು ಆಟಿಕೆಗಳು",
    "Musical instruments": "ಸಂಗೀತ ವಾದ್ಯಗಳು",
    "Glass and beads": "ಗಾಜು ಮತ್ತು ಮಣಿಗಳು"
  },
  craftImages: {
    bandhani: {
      title: "ಬಂಧನಿ ಕಟ್ಟು-ಬಣ್ಣಗಾರಿಕೆ",
      region: "ಗುಜರಾತ್ ಮತ್ತು ರಾಜಾಸ್ತಾನ"
    },
    bidriware: {
      title: "ಬಿದ್ರಿ ಜಡಿತ ಕೆಲಸ",
      region: "ಬೀದರ್, ಕರ್ನಾಟಕ"
    },
    "block-print": {
      title: "ಕೈ ಅಚ್ಚು ಮುದ್ರಣ",
      region: "ಬಗ್ರು ಮತ್ತು ಸಾಂಗಾನೇರ್, ರಾಜಾಸ್ತಾನ"
    },
    "blue-pottery": {
      title: "ನೀಲಿ ಕುಂಬಾರಿಕೆ",
      region: "ಜೈಪುರ, ರಾಜಾಸ್ತಾನ"
    },
    "brass-casting": {
      title: "ಹಿತ್ತಾಳೆ ಮತ್ತು ಕಂಚಿನ ಕೆಲಸ",
      region: "ಮೊರಾದಾಬಾದ್, ಉತ್ತರ ಪ್ರದೇಶ"
    },
    channapatna: {
      title: "ಚನ್ನಪಟ್ಟಣದ ಮೆರುಗೆಣ್ಣೆ ಹಚ್ಚಿದ ಆಟಿಕೆಗಳು",
      region: "ಚನ್ನಪಟ್ಟಣ, ಕರ್ನಾಟಕ"
    },
    chikankari: {
      title: "ಚಿಕಂಕಾರಿ ಕಸೂತಿ",
      region: "ಲಕ್ನೋ, ಉತ್ತರ ಪ್ರದೇಶ"
    },
    dhokra: {
      title: "ಡೋಕ್ರಾ ಮೇಣ ಕಳೆತದ ಎರಕ",
      region: "ಬಸ್ತರ್, ಛತ್ತೀಸ್‌ಗಢ"
    },
    handloom: {
      title: "ಕೈಮಗ್ಗದ ನೇಯ್ಗೆ",
      region: "ಕಾಂಚೀಪುರಂ, ತಮಿಳುನಾಡು"
    },
    "harappan-carnelian": {
      title: "ಹರಪ್ಪ ಕಾಲದ ಕಾರ್ನೀಲಿಯನ್ ಮಣಿಗಳು",
      region: "ಸಿಂಧೂ ಕಣಿವೆ ನಾಗರಿಕತೆಯ ಕಾರ್ಯಸ್ಥಳಗಳು, ಉರ್‌ನಲ್ಲಿ ದೊರೆತವು"
    },
    jaali: {
      title: "ಕಲ್ಲಿನ ಜಾಲರಿ ತೆರೆ",
      region: "ರಾಜಾಸ್ತಾನ ಮತ್ತು ಗುಜರಾತ್"
    },
    kalamkari: {
      title: "ಕಲಾಂಕಾರಿ ಕೈ ಚಿತ್ರಕಲೆ",
      region: "ಶ್ರೀಕಾಳಹಸ್ತಿ, ಆಂಧ್ರ ಪ್ರದೇಶ"
    },
    kantha: {
      title: "ಕಾಂಥಾ ಸಾಲು ಹೊಲಿಗೆ",
      region: "ಬಂಗಾಳ"
    },
    "khurja-pottery": {
      title: "ಖುರ್ಜಾದ ಮೆರುಗಿನ ಕುಂಬಾರಿಕೆ",
      region: "ಖುರ್ಜಾ, ಉತ್ತರ ಪ್ರದೇಶ"
    },
    kolam: {
      title: "ಕೋಲಂ ರಂಗೋಲಿ",
      region: "ತಮಿಳುನಾಡು"
    },
    "krishnanagar-clay": {
      title: "ಕೃಷ್ಣನಗರದ ಜೇಡಿಮಣ್ಣಿನ ಗೊಂಬೆಗಳು",
      region: "ಘೂರ್ಣಿ, ಕೃಷ್ಣನಗರ, ಪಶ್ಚಿಮ ಬಂಗಾಳ"
    },
    madhubani: {
      title: "ಮಧುಬನಿ ಚಿತ್ರಕಲೆ",
      region: "ಮಿಥಿಲಾ, ಬಿಹಾರ"
    },
    "mahabalipuram-sculpture": {
      title: "ಗ್ರಾನೈಟ್ ಶಿಲ್ಪಕಲೆಯ ಕಾರ್ಯಸ್ಥಳ",
      region: "ಮಹಾಬಲಿಪುರಂ, ತಮಿಳುನಾಡು"
    },
    "nartiang-monoliths": {
      title: "ನಾರ್ತಿಯಾಂಗ್‌ನ ಏಕಶಿಲಾ ಸ್ತಂಭಗಳು",
      region: "ಪಶ್ಚಿಮ ಜೈಂತಿಯಾ ಬೆಟ್ಟಗಳು, ಮೇಘಾಲಯ"
    },
    "papier-mache": {
      title: "ಪೇಪಿಯರ್-ಮಾಶೆ ಲೇಖನಿ ಪೆಟ್ಟಿಗೆ",
      region: "ಕಾಶ್ಮೀರ"
    },
    pashmina: {
      title: "ಪಶ್ಮಿನಾ ಕೈ ನೇಯ್ಗೆ",
      region: "ಶ್ರೀನಗರ, ಕಾಶ್ಮೀರ"
    },
    patola: {
      title: "ಪಟೋಲಾ ಡಬಲ್ ಇಕತ್",
      region: "ಪಾಟನ್, ಗುಜರಾತ್"
    },
    pattachitra: {
      title: "ಪಟ್ಟಚಿತ್ರ ಸುರುಳಿ ಚಿತ್ರಕಲೆ",
      region: "ರಘುರಾಜಪುರ, ಒಡಿಶಾ"
    },
    phulkari: {
      title: "ಫುಲ್ಕಾರಿ ಎಳೆತುಂಬುವ ಹೊಲಿಗೆ",
      region: "ಪಂಜಾಬ್"
    },
    pichwai: {
      title: "ಪಿಚ್ವಾಯಿ ದೇವಾಲಯದ ತೂಗುಪಟ",
      region: "ನಾಥದ್ವಾರ, ರಾಜಾಸ್ತಾನ"
    },
    terracotta: {
      title: "ಟೆರಾಕೋಟಾ ದೇವಾಲಯ ಕೆಲಸ",
      region: "ಬಿಷ್ಣುಪುರ, ಪಶ್ಚಿಮ ಬಂಗಾಳ"
    },
    thanjavur: {
      title: "ತಂಜಾವೂರು ಚಿನ್ನದ ಲೇಪನದ ಚಿತ್ರಕಲೆ",
      region: "ತಂಜಾವೂರು, ತಮಿಳುನಾಡು"
    },
    warli: {
      title: "ವಾರ್ಲಿ ಭಿತ್ತಿಚಿತ್ರ",
      region: "ಪಾಲ್ಘರ್, ಮಹಾರಾಷ್ಟ್ರ"
    },
    "wood-carving": {
      title: "ಮರದ ಕೆತ್ತನೆ",
      region: "ಒಡಿಶಾ"
    },
    zardozi: {
      title: "ಜರ್ದೋಜಿ ಲೋಹದ ಕಸೂತಿ",
      region: "ಹೈದರಾಬಾದ್, ತೆಲಂಗಾಣ"
    }
  },
  blocks: {
    researchHeading: "ಸಂಶೋಧನಾ ಕ್ಷೇತ್ರಗಳು",
    researchEmptyTitle: "ತೋರಿಸಲು ಇನ್ನೂ ಸಂಶೋಧನಾ ಕ್ಷೇತ್ರಗಳಿಲ್ಲ",
    researchEmptyText: "ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲು ಸಂಶೋಧನಾ ಕ್ಷೇತ್ರಗಳಿಲ್ಲ.",
    exploreArea: "ಈ ಕ್ಷೇತ್ರವನ್ನು ಅನ್ವೇಷಿಸಿ",
    peopleEmptyTitle: "{plural}: ತೋರಿಸಲು ಇನ್ನೂ ಯಾರೂ ಇಲ್ಲ",
    peopleEmptyText: "ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲು ವ್ಯಕ್ತಿಗಳು ಯಾರೂ ಇಲ್ಲ.",
    projectsEmptyStage: "ಈ ಹಂತದಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ಯೋಜನೆ ಇಲ್ಲ",
    projectsEmpty: "ತೋರಿಸಲು ಇನ್ನೂ ಯೋಜನೆಗಳಿಲ್ಲ",
    projectsEmptyStageText: "ಈ ಹಂತದ ಯಾವುದೇ ಯೋಜನೆ ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲು ಇಲ್ಲ.",
    projectsEmptyText: "ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲು ಯೋಜನೆಗಳಿಲ್ಲ.",
    newsEmpty: "ತೋರಿಸಲು ಇನ್ನೂ ಸುದ್ದಿ ಇಲ್ಲ",
    newsEmptyText: "ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲು ಸುದ್ದಿ ಇಲ್ಲ.",
    eventsEmptyPast: "ತೋರಿಸಲು ಇನ್ನೂ ಹಿಂದಿನ ಕಾರ್ಯಕ್ರಮಗಳಿಲ್ಲ",
    eventsEmptyUpcoming: "ಸದ್ಯಕ್ಕೆ ಮುಂಬರುವ ಕಾರ್ಯಕ್ರಮಗಳಿಲ್ಲ",
    eventsEmptyPastText: "ಕಾರ್ಯಕ್ರಮಗಳು ಮುಗಿದ ನಂತರ ಇಲ್ಲಿಗೆ ಬರುತ್ತವೆ.",
    eventsEmptyText: "ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲು ಕಾರ್ಯಕ್ರಮಗಳಿಲ್ಲ.",
    partnersEmpty: "ತೋರಿಸಲು ಇನ್ನೂ ಪಾಲುದಾರರಿಲ್ಲ",
    partnersEmptyText: "ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲು ಪಾಲುದಾರರಿಲ್ಲ.",
    readMore: "ಇನ್ನಷ್ಟು ಓದಿ",
    statsSuspended: "ಈ ಅಂಕಿಅಂಶಗಳನ್ನು ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲಾಗುತ್ತಿಲ್ಲ.",
    pictureMissing: "ಈ ಭಾಗಕ್ಕೆ ಆಯ್ಕೆ ಮಾಡಿದ ಚಿತ್ರ ಈಗ ಲಭ್ಯವಿಲ್ಲ.",
    chapterPictureMissing: "ಈ ಅಧ್ಯಾಯಕ್ಕೆ ಇನ್ನೂ ಯಾವುದೇ ಛಾಯಾಚಿತ್ರವನ್ನು ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ.",
    researchNote: "ಒಟ್ಟು {matched} ಸಂಶೋಧನಾ ಕ್ಷೇತ್ರಗಳಲ್ಲಿ {shown} ತೋರಿಸಲಾಗುತ್ತಿದೆ.",
    peopleNote: "{plural}: ಒಟ್ಟು {matched}; ಇಲ್ಲಿ ತೋರಿಸಲಾಗುತ್ತಿರುವುದು {shown}.",
    partnersNote: "ಒಟ್ಟು {matched} ಪಾಲುದಾರರಲ್ಲಿ {shown} ತೋರಿಸಲಾಗುತ್ತಿದೆ.",
    projectsNote: "ಒಟ್ಟು {matched} ಯೋಜನೆಗಳಲ್ಲಿ {shown} ತೋರಿಸಲಾಗುತ್ತಿದೆ.",
    newsNote: "ಒಟ್ಟು {matched} ಸುದ್ದಿಗಳಲ್ಲಿ {shown} ತೋರಿಸಲಾಗುತ್ತಿದೆ.",
    eventsNote: "ಒಟ್ಟು {matched} ಕಾರ್ಯಕ್ರಮಗಳಲ್ಲಿ {shown} ತೋರಿಸಲಾಗುತ್ತಿದೆ.",
    eventsSplit: "{date} ರಂತೆ ವಿಭಜಿಸಲಾಗಿದೆ: ಮುಂಬರುವ ಕಾರ್ಯಕ್ರಮಗಳು, ನಂತರ ಈಗಾಗಲೇ ನಡೆದ ಕಾರ್ಯಕ್ರಮಗಳು.",
    eventsBefore: "{date} ರ ಮುನ್ನ ಮುಗಿದ ಕಾರ್ಯಕ್ರಮಗಳು, ಇತ್ತೀಚಿನವು ಮೊದಲು.",
    eventsFrom: "{date} ರಂದು ಅಥವಾ ಅದರ ನಂತರ ಮುಂಬರುವ ಕಾರ್ಯಕ್ರಮಗಳು, ಬೇಗ ನಡೆಯಲಿರುವವು ಮೊದಲು.",
    register: "ನೋಂದಾಯಿಸಿ",
    registerFor: "ನೋಂದಾಯಿಸಿ: {title}",
    albumsNote: "ಒಟ್ಟು {matched} ಆಲ್ಬಮ್‌ಗಳಲ್ಲಿ {shown} ತೋರಿಸಲಾಗುತ್ತಿದೆ.",
    picturesNote: "ಒಟ್ಟು {matched} ಚಿತ್ರಗಳಲ್ಲಿ {shown} ತೋರಿಸಲಾಗುತ್ತಿದೆ.",
    picturesRail: "{name} — ಸ್ಕ್ರಾಲ್ ಮಾಡಬಹುದಾದ ಚಿತ್ರಗಳು",
    pictureCount: { one: "{count} ಚಿತ್ರ", other: "{count} ಚಿತ್ರಗಳು" },
    opensInNewTab: " (ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯುತ್ತದೆ)",
    linkUnavailable: "ಈ ಲಿಂಕ್ ಸದ್ಯಕ್ಕೆ ಲಭ್ಯವಿಲ್ಲ.",
    peopleKinds: {
      all: "ವ್ಯಕ್ತಿಗಳು",
      FACULTY: "ಅಧ್ಯಾಪಕರು",
      SCIENTIST: "ವಿಜ್ಞಾನಿಗಳು",
      RESEARCHER: "ಸಂಶೋಧಕರು",
      STUDENT: "ವಿದ್ಯಾರ್ಥಿಗಳು",
      STAFF: "ಸಿಬ್ಬಂದಿ",
      VISITOR: "ಸಂದರ್ಶಕರು",
      ALUMNUS: "ಹಿಂದಿನ ಸದಸ್ಯರು",
      DC_HANDICRAFTS: "ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರ (ಕರಕುಶಲ ವಸ್ತುಗಳು) ಪ್ರೊಫೈಲ್‌ಗಳು"
    },
    bannerPictureMissing: "ಈ ಬ್ಯಾನರ್‌ಗೆ ಇನ್ನೂ ಯಾವುದೇ ಛಾಯಾಚಿತ್ರವನ್ನು ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ.",
    stagePictureMissing: "ಈ ಹಂತಕ್ಕೆ ಇನ್ನೂ ಯಾವುದೇ ಛಾಯಾಚಿತ್ರವನ್ನು ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ.",
    cardPictureMissing: "ಈ ಕಾರ್ಡ್‌ಗೆ ಆಯ್ಕೆ ಮಾಡಿದ ಛಾಯಾಚಿತ್ರ ಈಗ ಲಭ್ಯವಿಲ್ಲ.",
    railEmpty: "ಈ ಸಾಲಿಗೆ ಇನ್ನೂ ಯಾವುದೇ ಕಾರ್ಡ್ ಸೇರಿಸಿಲ್ಲ.",
    railLabel: "{name} — ಸ್ಕ್ರಾಲ್ ಮಾಡಬಹುದಾದ ಸಾಲು",
    railCardNoTitle: "ಈ ಕಾರ್ಡ್‌ಗೆ ಲಿಂಕ್ ಇದೆ, ಆದರೆ ಶೀರ್ಷಿಕೆ ಇಲ್ಲ; ಆದ್ದರಿಂದ ಅದನ್ನು ಲಿಂಕ್ ಆಗಿ ತೋರಿಸಿಲ್ಲ.",
    mapUnplaced: {
      one: "ನಕ್ಷೆಯಲ್ಲಿ ತೋರಿಸದ ಸ್ಥಳಕ್ಕೆ ಸೇರಿದ ಕರಕುಶಲ ಕಲೆಗಳು: {count}.",
      other: "{count} ಕರಕುಶಲ ಕಲೆಗಳು ನಕ್ಷೆಯಲ್ಲಿ ತೋರಿಸದ ಸ್ಥಳಗಳಿಗೆ ಸೇರಿವೆ."
    },
    galleryEmptyAlbums: "ತೋರಿಸಲು ಇನ್ನೂ ಆಲ್ಬಮ್‌ಗಳಿಲ್ಲ",
    galleryEmptyPictures: "ತೋರಿಸಲು ಇನ್ನೂ ಚಿತ್ರಗಳಿಲ್ಲ",
    galleryEmptyAlbumsText: "ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲು ಆಲ್ಬಮ್‌ಗಳಿಲ್ಲ.",
    galleryEmptyPicturesText: "ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲು ಚಿತ್ರಗಳಿಲ್ಲ.",
    downloadsEmptyCategory: "{category}: ಇನ್ನೂ ಯಾವುದೇ ಕಡತಗಳಿಲ್ಲ",
    downloadsEmpty: "ಡೌನ್‌ಲೋಡ್ ಮಾಡಲು ಇನ್ನೂ ಕಡತಗಳಿಲ್ಲ",
    downloadsEmptyText: "ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲು ಕಡತಗಳಿಲ್ಲ.",
    publicationsEmptyKind: "{kind}: ತೋರಿಸಲು ಇನ್ನೂ ಏನೂ ಇಲ್ಲ",
    publicationsEmpty: "ತೋರಿಸಲು ಇನ್ನೂ ಪ್ರಕಟಣೆಗಳಿಲ್ಲ",
    publicationsEmptyText: "ಸದ್ಯಕ್ಕೆ ತೋರಿಸಲು ಪ್ರಕಟಣೆಗಳಿಲ್ಲ.",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "ನಿಯತಕಾಲಿಕ ಲೇಖನಗಳು",
      CONFERENCE_PAPER: "ಸಮ್ಮೇಳನ ಲೇಖನಗಳು",
      BOOK: "ಪುಸ್ತಕಗಳು",
      BOOK_CHAPTER: "ಪುಸ್ತಕ ಅಧ್ಯಾಯಗಳು",
      PATENT: "ಪೇಟೆಂಟ್‌ಗಳು",
      DATASET: "ದತ್ತಾಂಶ ಸಂಚಯಗಳು",
      SOFTWARE: "ತಂತ್ರಾಂಶ",
      PREPRINT: "ಮುದ್ರಣಪೂರ್ವ ಪ್ರತಿಗಳು",
      THESIS: "ಮಹಾಪ್ರಬಂಧಗಳು",
      REPORT: "ವರದಿಗಳು",
      FLYER: "ಕರಪತ್ರಗಳು",
      BOOKLET: "ಕಿರುಹೊತ್ತಿಗೆಗಳು"
    },
    videoMissing: "ಈ ವಿಡಿಯೋ ಸದ್ಯಕ್ಕೆ ಲಭ್ಯವಿಲ್ಲ.",
    steps: {
      open: "ಈಗ ತೆರೆದಿದೆ",
      closed: "ಮುಕ್ತಾಯವಾಗಿದೆ",
      coming: "ಇನ್ನೂ ಆರಂಭವಾಗಿಲ್ಲ",
      closingDate: "ಕೊನೆಯ ದಿನಾಂಕ:",
      closesIn: "{count} ದಿನಗಳಲ್ಲಿ ಮುಕ್ತಾಯವಾಗುತ್ತದೆ",
      closesTomorrow: "ನಾಳೆ ಮುಕ್ತಾಯವಾಗುತ್ತದೆ",
      closesToday: "ಇಂದು ಮುಕ್ತಾಯವಾಗುತ್ತದೆ",
      passedYesterday: "ಈ ಗಡುವು ನಿನ್ನೆ ಮುಗಿದಿದೆ",
      passedAgo: "ಈ ಗಡುವು {count} ದಿನಗಳ ಹಿಂದೆ ಮುಗಿದಿದೆ",
      openStep: "ಈ ಹಂತವನ್ನು ತೆರೆಯಿರಿ"
    },
    pillars: {
      bases: "ಜೀವಂತ ಸಂಗ್ರಹ",
      field: "ಕ್ಷೇತ್ರ ದಾಖಲೆ",
      systems: "ಬುದ್ಧಿಮತ್ತೆಯ ಪದರ"
    },
    pillarLines: {
      bases: "ಕೇಂದ್ರದಲ್ಲಿರುವ ಪ್ರತಿಯೊಂದು ಸಾಮಗ್ರಿ, ತಂತ್ರ ಮತ್ತು ಚಿತ್ತಾರ — ವ್ಯವಸ್ಥಿತವಾಗಿ, ಹುಡುಕಿ ಪ್ರಶ್ನಿಸಬಹುದಾದ ರೂಪದಲ್ಲಿ.",
      field: "ಕ್ಷೇತ್ರಕಾರ್ಯದಿಂದ ತಂದದ್ದು — ಅದು ಬಂದ ಸ್ಥಳ, ಕೈಗಳು ಮತ್ತು ಸನ್ನಿವೇಶದೊಂದಿಗೆ ಪಟ್ಟಿಮಾಡಲಾಗಿದೆ.",
      systems: "ಇವೆಲ್ಲದರ ಮೇಲೆ ತರ್ಕಿಸುವ ಪದರ; ಹೊಸ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಲು ದಾಖಲೆಗಳನ್ನು ಜೋಡಿಸುತ್ತದೆ."
    },
    fallbackHeadings: {
      DOWNLOADS: "ಡೌನ್‌ಲೋಡ್‌ಗಳು",
      EVENT_SHOWCASE: "ಕಾರ್ಯಕ್ರಮಗಳು",
      GALLERY: "ಗ್ಯಾಲರಿ",
      NEWS_SHOWCASE: "ಸುದ್ದಿ",
      PARTNER_LOGOS: "ಪಾಲುದಾರರು",
      PEOPLE_SHOWCASE: "ವ್ಯಕ್ತಿಗಳು",
      PROJECT_SHOWCASE: "ಯೋಜನೆಗಳು",
      PUBLICATION_LIST: "ಪ್ರಕಟಣೆಗಳು",
      FAQ: "ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ಉತ್ತರಗಳು",
      LINK_GRID: "ಲಿಂಕ್‌ಗಳ ಜಾಲಕ",
      PLATFORM_PILLARS: "ವೇದಿಕೆಯ ಆಧಾರಸ್ತಂಭಗಳು",
      PROCESS_STEPS: "ಇದನ್ನು ಹೇಗೆ ತಯಾರಿಸಲಾಗುತ್ತದೆ",
      STATS: "ಪ್ರಮುಖ ಅಂಕಿಅಂಶಗಳು",
      TIMELINE: "ಕಾಲರೇಖೆ",
      HORIZONTAL_RAIL: "ಅಡ್ಡ ಸಾಲು",
      ACTION_STEPS: "ಅನುಸರಿಸಬೇಕಾದ ಹಂತಗಳು",
      FEATURE_GRID: "ವೈಶಿಷ್ಟ್ಯಗಳ ಜಾಲಕ"
    },
    timelineLabel: "{heading} — ಕಾಲರೇಖೆ",
    chapterOf: "ಅಧ್ಯಾಯ {index}, ಒಟ್ಟು {total}"
  },
  indiaMap: {
    crafts: { one: "{count} ಕರಕುಶಲ ಕಲೆ", other: "{count} ಕರಕುಶಲ ಕಲೆಗಳು" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", {name} ಸೇರಿದಂತೆ",
    contactSheet: "ಛಾಯಾಚಿತ್ರ ಕಿರುನೋಟ ಹಾಳೆ: {title}"
  },
  video: {
    untitled: "ವಿಡಿಯೋ",
    frameUntitled: "ಅಳವಡಿಸಿದ ಮಾಧ್ಯಮ",
    play: "ಪ್ಲೇ ಮಾಡಿ: ",
    watch: "ಈ ವಿಡಿಯೋ ವೀಕ್ಷಿಸಿ",
    loadsFrom: "ಇದನ್ನು ಪ್ಲೇ ಮಾಡಿದರೆ, {host} ತಾಣದಿಂದ ಪ್ಲೇಯರ್ ಲೋಡ್ ಆಗುತ್ತದೆ.",
    unavailable: "ಈ ವಿಡಿಯೋ ಸದ್ಯಕ್ಕೆ ಲಭ್ಯವಿಲ್ಲ.",
    stopDocked: "{title} ವಿಡಿಯೋವನ್ನು ನಿಲ್ಲಿಸಿ, ಮೂಲೆಯ ಪ್ಲೇಯರ್ ಮುಚ್ಚಿ",
    captions: "ಉಪಶೀರ್ಷಿಕೆಗಳು",
    cannotPlay: "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಈ ವಿಡಿಯೋವನ್ನು ಪ್ಲೇ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.",
    downloadInstead: "ಬದಲಿಗೆ ಕಡತವನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ",
    speed: "ವೇಗ",
    rate: "{rate}×",
    openFile: "ವಿಡಿಯೋ ಕಡತವನ್ನು ತೆರೆಯಿರಿ",
    docked: "ಈ ವಿಡಿಯೋ ಪರದೆಯ ಮೂಲೆಯಲ್ಲಿ ಪ್ಲೇ ಆಗುತ್ತಿದೆ. ಅದನ್ನು ಮತ್ತೆ ಇಲ್ಲಿ ತರಲು ಹಿಂದಕ್ಕೆ ಸ್ಕ್ರಾಲ್ ಮಾಡಿ."
  },
  richText: {
    callouts: {
      note: "ಟಿಪ್ಪಣಿ",
      tip: "ಸಲಹೆ",
      warning: "ಎಚ್ಚರಿಕೆ",
      danger: "ಮುಖ್ಯ"
    },
    linkToSection: "ಈ ವಿಭಾಗದ ಲಿಂಕ್",
    imageMissing: "ಈ ಚಿತ್ರ ಲಭ್ಯವಿಲ್ಲ. ಅದರ ಕಡತವನ್ನು ಸ್ಥಳಾಂತರಿಸಿರಬಹುದು ಅಥವಾ ತೆಗೆದುಹಾಕಿರಬಹುದು.",
    table: "ಕೋಷ್ಟಕ",
    seeFootnote: " — ಅಡಿಟಿಪ್ಪಣಿ {index} ನೋಡಿ",
    footnotes: "ಅಡಿಟಿಪ್ಪಣಿಗಳು",
    backToFootnote: "ಪಠ್ಯದಲ್ಲಿ ಅಡಿಟಿಪ್ಪಣಿ {index} ಇರುವ ಸ್ಥಳಕ್ಕೆ ಹಿಂತಿರುಗಿ"
  },
  carousel: {
    turnLeft: "ಕಾರ್ಡ್ ಚಕ್ರವನ್ನು ಎಡಕ್ಕೆ ತಿರುಗಿಸಿ",
    turnRight: "ಕಾರ್ಡ್ ಚಕ್ರವನ್ನು ಬಲಕ್ಕೆ ತಿರುಗಿಸಿ",
    noPicture: "ಈ ಕಾರ್ಡ್‌ಗೆ ಯಾವುದೇ ಛಾಯಾಚಿತ್ರವನ್ನು ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ."
  },
  select: {
    options: "ಆಯ್ಕೆಗಳು",
    optionsNamed: "{label} ಆಯ್ಕೆಗಳು",
    filter: "ಆಯ್ಕೆಗಳನ್ನು ಫಿಲ್ಟರ್ ಮಾಡಿ",
    filterNamed: "ಫಿಲ್ಟರ್ ಮಾಡಿ: {label}",
    filterPlaceholder: "ಫಿಲ್ಟರ್ ಮಾಡಲು ಟೈಪ್ ಮಾಡಿ",
    noMatches: "ಹೊಂದಿಕೆಗಳಿಲ್ಲ",
    count: "{count} ಆಯ್ಕೆಗಳು",
    matching: "“{query}” ಪದಕ್ಕೆ {total} ಆಯ್ಕೆಗಳಲ್ಲಿ {count} ಹೊಂದಿಕೆಯಾಗುತ್ತವೆ",
    capped: "ಒಟ್ಟು {total}; ಮೊದಲ {shown} ತೋರಿಸಲಾಗುತ್ತಿದೆ. ಪಟ್ಟಿಯನ್ನು ಕಿರಿದಾಗಿಸಲು ಟೈಪ್ ಮಾಡುತ್ತಾ ಇರಿ.",
    clearSearch: "ಹುಡುಕಾಟ ತೆರವುಗೊಳಿಸಿ"
  },
  tagList: {
    more: "+{count} ಇನ್ನಷ್ಟು"
  },
  listing: {
    pages: "ಪುಟಗಳು",
    previous: "ಹಿಂದಿನ ಪುಟ",
    next: "ಮುಂದಿನ ಪುಟ",
    page: "ಪುಟ {page}"
  },
  share: {
    heading: "ಹಂಚಿಕೊಳ್ಳಿ",
    on: "{name} ತಾಣದಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳಿ (ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯುತ್ತದೆ)",
    email: "ಇಮೇಲ್ ಮೂಲಕ ಹಂಚಿಕೊಳ್ಳಿ",
    copy: "ಲಿಂಕ್ ನಕಲಿಸಿ",
    copied: "ಲಿಂಕ್ ನಕಲಿಸಲಾಗಿದೆ",
    copyFailed: "ಲಿಂಕ್ ಅನ್ನು ನಕಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ",
    copyFailedText: "ವಿಳಾಸ ಪಟ್ಟಿಯಿಂದ ಅದನ್ನು ನಕಲಿಸಿ: {url}",
    native: "ಆ್ಯಪ್ ಮೂಲಕ ಹಂಚಿಕೊಳ್ಳಿ"
  },
  lightbox: {
    viewer: "ಛಾಯಾಚಿತ್ರ ವೀಕ್ಷಣೆ",
    viewerOf: "{label}: ಛಾಯಾಚಿತ್ರ ವೀಕ್ಷಣೆ",
    position: "{n}, ಒಟ್ಟು {count}",
    announce: "ಛಾಯಾಚಿತ್ರ {n}, ಒಟ್ಟು {count}",
    close: "ಮುಚ್ಚಿ",
    previous: "ಹಿಂದಿನ ಛಾಯಾಚಿತ್ರ",
    next: "ಮುಂದಿನ ಛಾಯಾಚಿತ್ರ"
  },
  retryAfter: {
    seconds: { one: "{count} ಸೆಕೆಂಡಿನ", other: "{count} ಸೆಕೆಂಡುಗಳ" },
    minutes: { one: "ಸುಮಾರು {count} ನಿಮಿಷದ", other: "ಸುಮಾರು {count} ನಿಮಿಷಗಳ" },
    hours: { one: "ಸುಮಾರು {count} ಗಂಟೆಯ", other: "ಸುಮಾರು {count} ಗಂಟೆಗಳ" }
  }
};
