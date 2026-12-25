import type { Locale } from "@/lib/i18n/locales";

export type SpeechFallback = "hi" | "ur" | "bn" | "en";

export type SpeechChoice = { own: string; fallback?: SpeechFallback } | { own?: undefined; fallback: SpeechFallback };

export const SPEECH_FALLBACK_TAGS: Readonly<Record<SpeechFallback, string>> = {
  hi: "hi-IN",
  ur: "ur-IN",
  bn: "bn-IN",
  en: "en-IN"
};

export const SPEECH_RECOGNITION: Readonly<Record<Locale, SpeechChoice>> = {
  en: { own: "en-IN" },
  hi: { own: "hi-IN" },
  bn: { own: "bn-IN" },
  gu: { own: "gu-IN" },
  kn: { own: "kn-IN" },
  ml: { own: "ml-IN" },
  mr: { own: "mr-IN" },
  ta: { own: "ta-IN" },
  te: { own: "te-IN" },
  ur: { own: "ur-IN" },
  ne: { own: "ne-NP", fallback: "hi" },
  pa: { own: "pa-Guru-IN", fallback: "hi" },
  as: { own: "as-IN", fallback: "bn" },
  or: { own: "or-IN", fallback: "hi" },
  sd: { own: "sd-IN", fallback: "ur" },
  brx: { fallback: "hi" },
  doi: { fallback: "hi" },
  kok: { fallback: "hi" },
  mai: { fallback: "hi" },
  sa: { fallback: "hi" },
  sat: { fallback: "hi" },
  ks: { fallback: "ur" },
  mni: { fallback: "en" }
};
