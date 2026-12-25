export interface FallbackFont {
  family: string;
  regular: readonly string[];
  bold: readonly string[];
  sizes: readonly [number, number, number, number];
}

export interface ScriptFallback {
  ascent: number;
  descent: number;
  range: string;
  fonts: readonly FallbackFont[];
}

export const SCRIPT_FALLBACKS = {
  Deva: {
    ascent: 0.896,
    descent: 0.408,
    range: "U+0900-097F, U+1CD0-1CF4, U+1CF7-1CF9, U+200C-200D, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF, U+11B00-11B0A",
    fonts: [
      {
        family: "Deva Noto Sans Devanagari Fallback",
        regular: ["Noto Sans Devanagari Regular", "NotoSansDevanagari-Regular", "Noto Sans Devanagari", "Noto Sans Devanagari UI"],
        bold: ["Noto Sans Devanagari Bold", "NotoSansDevanagari-Bold", "Noto Sans Devanagari UI Bold"],
        sizes: [1.0009, 0.9719, 0.9994, 1.0213]
      },
      {
        family: "Deva Nirmala UI Fallback",
        regular: ["Nirmala UI"],
        bold: ["Nirmala UI Bold"],
        sizes: [0.9258, 0.9024, 0.928, 0.9482]
      },
      {
        family: "Deva Devanagari Sangam MN Fallback",
        regular: ["Devanagari Sangam MN"],
        bold: ["Devanagari Sangam MN Bold"],
        sizes: [1.0251, 1.0646, 1.0947, 1.1183]
      },
      {
        family: "Deva Kohinoor Devanagari Fallback",
        regular: ["Kohinoor Devanagari Regular"],
        bold: ["Kohinoor Devanagari Bold"],
        sizes: [0.9816, 0.987, 1.015, 1.0369]
      },
      {
        family: "Deva Lohit Devanagari Fallback",
        regular: ["Lohit Devanagari"],
        bold: [],
        sizes: [0.983, 1.0312, 1.0604, 1.0836]
      }
    ]
  },
  Beng: {
    ascent: 0.917,
    descent: 0.408,
    range: "U+0951-0952, U+0964-0965, U+0980-09FE, U+1CD0, U+1CD2, U+1CD5-1CD6, U+1CD8, U+1CE1, U+1CEA, U+1CED, U+1CF2, U+1CF5-1CF7, U+200C-200D, U+25CC, U+A8F1",
    fonts: [
      {
        family: "Beng Noto Sans Bengali Fallback",
        regular: ["Noto Sans Bengali Regular", "NotoSansBengali-Regular", "Noto Sans Bengali", "Noto Sans Bengali UI"],
        bold: ["Noto Sans Bengali Bold", "NotoSansBengali-Bold", "Noto Sans Bengali UI Bold"],
        sizes: [0.9898, 0.9465, 0.9581, 0.9671]
      },
      {
        family: "Beng Nirmala UI Fallback",
        regular: ["Nirmala UI"],
        bold: ["Nirmala UI Bold"],
        sizes: [0.9296, 0.8594, 0.87, 0.8781]
      },
      {
        family: "Beng Bangla Sangam MN Fallback",
        regular: ["Bangla Sangam MN"],
        bold: ["Bangla Sangam MN Bold"],
        sizes: [1.0951, 1.0782, 1.0913, 1.1015]
      },
      {
        family: "Beng Kohinoor Bangla Fallback",
        regular: ["Kohinoor Bangla"],
        bold: ["Kohinoor Bangla Bold"],
        sizes: [1.0333, 0.9937, 1.0057, 1.0152]
      },
      {
        family: "Beng Lohit Bengali Fallback",
        regular: ["Lohit Bengali"],
        bold: [],
        sizes: [0.9979, 1.0182, 1.0308, 1.0404]
      }
    ]
  },
  Gujr: {
    ascent: 0.896,
    descent: 0.408,
    range: "U+0951-0952, U+0964-0965, U+0A80-0AFF, U+200C-200D, U+25CC, U+A830-A839",
    fonts: [
      {
        family: "Gujr Noto Sans Gujarati Fallback",
        regular: ["Noto Sans Gujarati Regular", "NotoSansGujarati-Regular", "Noto Sans Gujarati", "Noto Sans Gujarati UI"],
        bold: ["Noto Sans Gujarati Bold", "NotoSansGujarati-Bold", "Noto Sans Gujarati UI Bold"],
        sizes: [0.9846, 0.9617, 0.9857, 1.0058]
      },
      {
        family: "Gujr Nirmala UI Fallback",
        regular: ["Nirmala UI"],
        bold: ["Nirmala UI Bold"],
        sizes: [0.8876, 0.8722, 0.894, 0.9122]
      },
      {
        family: "Gujr Gujarati Sangam MN Fallback",
        regular: ["Gujarati Sangam MN"],
        bold: ["Gujarati Sangam MN Bold"],
        sizes: [0.932, 0.9605, 0.9847, 1.0048]
      },
      {
        family: "Gujr Kohinoor Gujarati Fallback",
        regular: ["Kohinoor Gujarati Regular"],
        bold: ["Kohinoor Gujarati Bold"],
        sizes: [0.9683, 0.9618, 0.986, 1.0061]
      },
      {
        family: "Gujr Lohit Gujarati Fallback",
        regular: ["Lohit Gujarati"],
        bold: [],
        sizes: [0.9059, 0.9453, 0.9689, 0.9887]
      }
    ]
  },
  Guru: {
    ascent: 0.896,
    descent: 0.408,
    range: "U+0951-0952, U+0964-0965, U+0A01-0A76, U+200C-200D, U+25CC, U+262C, U+A830-A839",
    fonts: [
      {
        family: "Guru Noto Sans Gurmukhi Fallback",
        regular: ["Noto Sans Gurmukhi Regular", "NotoSansGurmukhi-Regular", "Noto Sans Gurmukhi", "Noto Sans Gurmukhi UI"],
        bold: ["Noto Sans Gurmukhi Bold", "NotoSansGurmukhi-Bold", "Noto Sans Gurmukhi UI Bold"],
        sizes: [1, 0.9755, 1, 1.0199]
      },
      {
        family: "Guru Nirmala UI Fallback",
        regular: ["Nirmala UI"],
        bold: ["Nirmala UI Bold"],
        sizes: [0.9205, 0.8883, 0.9106, 0.9287]
      },
      {
        family: "Guru Gurmukhi Sangam MN Fallback",
        regular: ["Gurmukhi Sangam MN"],
        bold: ["Gurmukhi Sangam MN Bold"],
        sizes: [1.031, 1.043, 1.0691, 1.0902]
      },
      {
        family: "Guru Lohit Gurmukhi Fallback",
        regular: ["Lohit Gurmukhi"],
        bold: [],
        sizes: [0.9397, 0.9801, 1.0048, 1.0248]
      }
    ]
  },
  Orya: {
    ascent: 1.069,
    descent: 0.293,
    range: "U+0951-0952, U+0964-0965, U+0B01-0B77, U+1CDA, U+1CF2, U+200C-200D, U+25CC",
    fonts: [
      {
        family: "Orya Noto Sans Oriya Fallback",
        regular: ["Noto Sans Oriya Regular", "NotoSansOriya-Regular", "Noto Sans Oriya", "Noto Sans Oriya UI"],
        bold: ["Noto Sans Oriya Bold", "NotoSansOriya-Bold", "Noto Sans Oriya UI Bold"],
        sizes: [0.9863, 0.9672, 0.9857, 0.9995]
      },
      {
        family: "Orya Nirmala UI Fallback",
        regular: ["Nirmala UI"],
        bold: ["Nirmala UI Bold"],
        sizes: [1.0198, 0.996, 1.015, 1.0292]
      },
      {
        family: "Orya Oriya Sangam MN Fallback",
        regular: ["Oriya Sangam MN"],
        bold: ["Oriya Sangam MN Bold"],
        sizes: [0.9829, 1.0179, 1.0376, 1.052]
      },
      {
        family: "Orya Lohit Odia Fallback",
        regular: ["Lohit Odia"],
        bold: [],
        sizes: [1.0497, 1.0923, 1.1131, 1.1287]
      }
    ]
  },
  Taml: {
    ascent: 0.87,
    descent: 0.37,
    range: "U+0964-0965, U+0B82-0BFA, U+200C-200D, U+25CC",
    fonts: [
      {
        family: "Taml Noto Sans Tamil Fallback",
        regular: ["Noto Sans Tamil Regular", "NotoSansTamil-Regular", "Noto Sans Tamil", "Noto Sans Tamil UI"],
        bold: ["Noto Sans Tamil Bold", "NotoSansTamil-Bold", "Noto Sans Tamil UI Bold"],
        sizes: [1, 0.967, 1, 1.0213]
      },
      {
        family: "Taml Nirmala UI Fallback",
        regular: ["Nirmala UI"],
        bold: ["Nirmala UI Bold"],
        sizes: [0.9611, 0.963, 0.9959, 1.0171]
      },
      {
        family: "Taml Tamil Sangam MN Fallback",
        regular: ["Tamil Sangam MN"],
        bold: ["Tamil Sangam MN Bold"],
        sizes: [1.2472, 1.2992, 1.3435, 1.3721]
      },
      {
        family: "Taml Lohit Tamil Fallback",
        regular: ["Lohit Tamil"],
        bold: [],
        sizes: [1.1463, 1.2148, 1.2563, 1.283]
      }
    ]
  },
  Telu: {
    ascent: 0.869,
    descent: 0.483,
    range: "U+0951-0952, U+0964-0965, U+0C00-0C7F, U+1CDA, U+1CF2, U+200C-200D, U+25CC",
    fonts: [
      {
        family: "Telu Noto Sans Telugu Fallback",
        regular: ["Noto Sans Telugu Regular", "NotoSansTelugu-Regular", "Noto Sans Telugu", "Noto Sans Telugu UI"],
        bold: ["Noto Sans Telugu Bold", "NotoSansTelugu-Bold", "Noto Sans Telugu UI Bold"],
        sizes: [1, 0.9721, 1, 1.0261]
      },
      {
        family: "Telu Nirmala UI Fallback",
        regular: ["Nirmala UI"],
        bold: ["Nirmala UI Bold"],
        sizes: [0.8519, 0.8238, 0.8475, 0.8696]
      },
      {
        family: "Telu Kohinoor Telugu Fallback",
        regular: ["Kohinoor Telugu"],
        bold: ["Kohinoor Telugu Bold"],
        sizes: [0.9445, 0.949, 0.9764, 1.0019]
      },
      {
        family: "Telu Telugu Sangam MN Fallback",
        regular: ["Telugu Sangam MN"],
        bold: ["Telugu Sangam MN Bold"],
        sizes: [0.8905, 0.8894, 0.9151, 0.939]
      },
      {
        family: "Telu Lohit Telugu Fallback",
        regular: ["Lohit Telugu"],
        bold: [],
        sizes: [1.108, 1.1637, 1.1971, 1.2284]
      }
    ]
  },
  Knda: {
    ascent: 0.809,
    descent: 0.54,
    range: "U+0951-0952, U+0964-0965, U+0C80-0CF3, U+1CD0, U+1CD2-1CD3, U+1CDA, U+1CF2, U+1CF4, U+200C-200D, U+25CC, U+A830-A835",
    fonts: [
      {
        family: "Knda Noto Sans Kannada Fallback",
        regular: ["Noto Sans Kannada Regular", "NotoSansKannada-Regular", "Noto Sans Kannada", "Noto Sans Kannada UI"],
        bold: ["Noto Sans Kannada Bold", "NotoSansKannada-Bold", "Noto Sans Kannada UI Bold"],
        sizes: [1, 0.9724, 1, 1.0275]
      },
      {
        family: "Knda Nirmala UI Fallback",
        regular: ["Nirmala UI"],
        bold: ["Nirmala UI Bold"],
        sizes: [0.8585, 0.8331, 0.8568, 0.8803]
      },
      {
        family: "Knda Kannada Sangam MN Fallback",
        regular: ["Kannada Sangam MN"],
        bold: ["Kannada Sangam MN Bold"],
        sizes: [0.9624, 1.0668, 1.0972, 1.1274]
      },
      {
        family: "Knda Lohit Kannada Fallback",
        regular: ["Lohit Kannada"],
        bold: [],
        sizes: [1.0526, 1.1047, 1.1361, 1.1674]
      }
    ]
  },
  Mlym: {
    ascent: 0.864,
    descent: 0.383,
    range: "U+0951-0952, U+0964-0965, U+0D00-0D7F, U+1CDA, U+1CF2, U+200C-200D, U+25CC, U+A830-A832",
    fonts: [
      {
        family: "Mlym Noto Sans Malayalam Fallback",
        regular: ["Noto Sans Malayalam Regular", "NotoSansMalayalam-Regular", "Noto Sans Malayalam", "Noto Sans Malayalam UI"],
        bold: ["Noto Sans Malayalam Bold", "NotoSansMalayalam-Bold", "Noto Sans Malayalam UI Bold"],
        sizes: [1.0021, 0.967, 1.0024, 1.0253]
      },
      {
        family: "Mlym Nirmala UI Fallback",
        regular: ["Nirmala UI"],
        bold: ["Nirmala UI Bold"],
        sizes: [0.8875, 0.8534, 0.8845, 0.9047]
      },
      {
        family: "Mlym Malayalam Sangam MN Fallback",
        regular: ["Malayalam Sangam MN"],
        bold: ["Malayalam Sangam MN Bold"],
        sizes: [1.169, 1.2447, 1.2902, 1.3195]
      },
      {
        family: "Mlym Lohit Malayalam Fallback",
        regular: ["Lohit Malayalam"],
        bold: [],
        sizes: [1.058, 1.126, 1.1672, 1.1938]
      }
    ]
  },
  Mtei: {
    ascent: 1.069,
    descent: 0.321,
    range: "U+200C-200D, U+25CC, U+AAE0-AAF6, U+ABC0-ABFF",
    fonts: [
      {
        family: "Mtei Noto Sans Meetei Mayek Fallback",
        regular: ["Noto Sans Meetei Mayek Regular", "NotoSansMeeteiMayek-Regular", "Noto Sans Meetei Mayek", "Noto Sans Meetei Mayek UI"],
        bold: ["Noto Sans Meetei Mayek Bold", "NotoSansMeeteiMayek-Bold", "Noto Sans Meetei Mayek UI Bold"],
        sizes: [1, 0.9848, 1, 1.0122]
      },
      {
        family: "Mtei Nirmala UI Fallback",
        regular: ["Nirmala UI"],
        bold: ["Nirmala UI Bold"],
        sizes: [0.9068, 0.8962, 0.91, 0.9212]
      }
    ]
  },
  Olck: {
    ascent: 1.069,
    descent: 0.293,
    range: "U+1C50-1C7F",
    fonts: [
      {
        family: "Olck Noto Sans Ol Chiki Fallback",
        regular: ["Noto Sans Ol Chiki Regular", "NotoSansOlChiki-Regular", "Noto Sans Ol Chiki", "Noto Sans Ol Chiki UI"],
        bold: ["Noto Sans Ol Chiki Bold", "NotoSansOlChiki-Bold", "Noto Sans Ol Chiki UI Bold"],
        sizes: [1, 0.9812, 1, 1]
      },
      {
        family: "Olck Nirmala UI Fallback",
        regular: ["Nirmala UI"],
        bold: ["Nirmala UI Bold"],
        sizes: [0.9476, 0.9264, 0.9441, 0.9441]
      }
    ]
  },
  Naskh: {
    ascent: 1.069,
    descent: 0.634,
    range: "U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC, U+102E0-102FB, U+10E60-10E7E, U+10EC2-10EC4, U+10EFC-10EFF, U+1EE00-1EE03, U+1EE05-1EE1F, U+1EE21-1EE22, U+1EE24, U+1EE27, U+1EE29-1EE32, U+1EE34-1EE37, U+1EE39, U+1EE3B, U+1EE42, U+1EE47, U+1EE49, U+1EE4B, U+1EE4D-1EE4F, U+1EE51-1EE52, U+1EE54, U+1EE57, U+1EE59, U+1EE5B, U+1EE5D, U+1EE5F, U+1EE61-1EE62, U+1EE64, U+1EE67-1EE6A, U+1EE6C-1EE72, U+1EE74-1EE77, U+1EE79-1EE7C, U+1EE7E, U+1EE80-1EE89, U+1EE8B-1EE9B, U+1EEA1-1EEA3, U+1EEA5-1EEA9, U+1EEAB-1EEBB, U+1EEF0-1EEF1",
    fonts: [
      {
        family: "Naskh Noto Naskh Arabic Fallback",
        regular: ["Noto Naskh Arabic Regular", "NotoNaskhArabic-Regular", "Noto Naskh Arabic", "Noto Naskh Arabic UI"],
        bold: ["Noto Naskh Arabic Bold", "NotoNaskhArabic-Bold", "Noto Naskh Arabic UI Bold"],
        sizes: [1.0015, 0.9926, 1.001, 1.001]
      },
      {
        family: "Naskh Segoe UI Fallback",
        regular: ["Segoe UI"],
        bold: ["Segoe UI Bold"],
        sizes: [0.8859, 0.9, 0.9076, 0.9076]
      },
      {
        family: "Naskh Geeza Pro Fallback",
        regular: ["Geeza Pro Regular"],
        bold: ["Geeza Pro Bold"],
        sizes: [1.0286, 0.9052, 0.9128, 0.9128]
      },
      {
        family: "Naskh DejaVu Sans Fallback",
        regular: ["DejaVu Sans"],
        bold: ["DejaVu Sans Bold"],
        sizes: [0.8655, 0.7373, 0.7435, 0.7435]
      }
    ]
  },
  Nastaliq: {
    ascent: 1.904,
    descent: 0.596,
    range: "U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC, U+102E0-102FB, U+10E60-10E7E, U+10EC2-10EC4, U+10EFC-10EFF, U+1EE00-1EE03, U+1EE05-1EE1F, U+1EE21-1EE22, U+1EE24, U+1EE27, U+1EE29-1EE32, U+1EE34-1EE37, U+1EE39, U+1EE3B, U+1EE42, U+1EE47, U+1EE49, U+1EE4B, U+1EE4D-1EE4F, U+1EE51-1EE52, U+1EE54, U+1EE57, U+1EE59, U+1EE5B, U+1EE5D, U+1EE5F, U+1EE61-1EE62, U+1EE64, U+1EE67-1EE6A, U+1EE6C-1EE72, U+1EE74-1EE77, U+1EE79-1EE7C, U+1EE7E, U+1EE80-1EE89, U+1EE8B-1EE9B, U+1EEA1-1EEA3, U+1EEA5-1EEA9, U+1EEAB-1EEBB, U+1EEF0-1EEF1",
    fonts: [
      {
        family: "Nastaliq Noto Nastaliq Urdu Fallback",
        regular: ["Noto Nastaliq Urdu Regular", "NotoNastaliqUrdu-Regular", "NotoNastaliqUrdu Regular", "Noto Nastaliq Urdu", "NotoNastaliqUrdu", "Noto Nastaliq Urdu UI"],
        bold: ["Noto Nastaliq Urdu Bold", "NotoNastaliqUrdu Bold", "NotoNastaliqUrdu-Bold", "Noto Nastaliq Urdu UI Bold"],
        sizes: [0.9998, 0.9724, 1.0071, 1.0071]
      },
      {
        family: "Nastaliq Segoe UI Fallback",
        regular: ["Segoe UI"],
        bold: ["Segoe UI Bold"],
        sizes: [0.8322, 0.8929, 0.9248, 0.9248]
      },
      {
        family: "Nastaliq Geeza Pro Fallback",
        regular: ["Geeza Pro Regular"],
        bold: ["Geeza Pro Bold"],
        sizes: [0.9053, 0.8562, 0.8868, 0.8868]
      },
      {
        family: "Nastaliq DejaVu Sans Fallback",
        regular: ["DejaVu Sans"],
        bold: ["DejaVu Sans Bold"],
        sizes: [0.8125, 0.7452, 0.7718, 0.7718]
      }
    ]
  }
} as const satisfies Record<string, ScriptFallback>;

const BANDS = ["100 549", "550 649", "650 749", "750 900"] as const;

const percent = (value: number) => `${(value * 100).toFixed(2)}%`;

type FallbackKey = keyof typeof SCRIPT_FALLBACKS;

function fallbackKey(script: string, language: string): FallbackKey | null {
  if (script === "Arab") return language === "ur" || language === "ks" ? "Nastaliq" : "Naskh";
  return script in SCRIPT_FALLBACKS ? (script as FallbackKey) : null;
}

export function scriptFallbackStyle(script: string, language: string): { key: string; css: string } | null {
  const key = fallbackKey(script, language);
  if (!key) return null;
  const fallback: ScriptFallback = SCRIPT_FALLBACKS[key];
  const faces = fallback.fonts.flatMap((font) =>
    BANDS.map((weights, band) => {
      const size = font.sizes[band] ?? font.sizes[0];
      const names = band > 0 && font.bold.length > 0 ? font.bold : font.regular;
      return (
        `@font-face{font-family:"${font.family}";src:${names.map((name) => `local("${name}")`).join(",")};` +
        `font-weight:${weights};size-adjust:${percent(size)};ascent-override:${percent(fallback.ascent / size)};` +
        `descent-override:${percent(fallback.descent / size)};line-gap-override:0%;unicode-range:${fallback.range}}`
      );
    })
  );
  const families = fallback.fonts.map((font) => `"${font.family}"`).join(",");
  return { key, css: `${faces.join("")}html{--script-fallback:${families}}` };
}
