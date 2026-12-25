import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const pa: Translation<typeof en> = {
  notFound: "ਦਸਤਕਾਰੀ ਨਹੀਂ ਮਿਲੀ",
  eyebrow: "ਦਸਤਕਾਰੀ ਦਾ ਰਿਕਾਰਡ",
  science: {
    name: "KalaVigyan",
    title: "{name} ਦਾ ਵਿਗਿਆਨ",
    text: "ਇਸ ਨੂੰ KalaVigyan ’ਤੇ ਪੜ੍ਹੋ।"
  },
  record: {
    heading: "ਰਿਕਾਰਡ",
    family: "ਵਰਗ",
    state: "ਰਾਜ",
    place: "ਥਾਂ",
    technique: "ਤਕਨੀਕ",
    lineage: "ਪਰੰਪਰਾ",
    materials: "ਸਮੱਗਰੀ",
    firstRecorded: "ਪਹਿਲੀ ਵਾਰ ਦਰਜ",
    bce: "{year} ਈ.ਪੂ."
  },
  lineageAbout: "ਪਰੰਪਰਾ ਬਾਰੇ",
  restoration: {
    eyebrow: "ਮੁੜ-ਬਹਾਲੀ",
    title: "ਪਹਿਲਾਂ ਅਤੇ ਬਾਅਦ",
    before: "ਪਹਿਲਾਂ",
    after: "ਬਾਅਦ"
  },
  photographs: {
    eyebrow: "ਪੁਰਾਲੇਖ ਵਿੱਚੋਂ",
    title: "ਤਸਵੀਰਾਂ",
    openImage: "ਕੁੱਲ {count} ਵਿੱਚੋਂ ਤਸਵੀਰ {n} ਖੋਲ੍ਹੋ",
    openImageDescribed: "ਕੁੱਲ {count} ਵਿੱਚੋਂ ਤਸਵੀਰ {n} ਖੋਲ੍ਹੋ: {text}",
    alt: "{name}, ਤਸਵੀਰ {n}"
  },
  films: {
    title: "ਫ਼ਿਲਮਾਂ",
    filmOf: "{name} ਦੀ ਫ਼ਿਲਮ"
  },
  model: {
    eyebrow: "ਤਿੰਨ-ਆਯਾਮੀ ਰੂਪ ਵਿੱਚ",
    title: "ਵਸਤੂ, ਜਿਸ ਨੂੰ ਹੱਥਾਂ ਵਿੱਚ ਘੁਮਾ ਕੇ ਦੇਖਿਆ ਜਾ ਸਕੇ"
  },
  related: {
    eyebrow: "ਸਬੰਧਿਤ",
    title: "ਹੋਰ ਦਸਤਕਾਰੀ ਪਰੰਪਰਾਵਾਂ",
    explorer: "ਦਸਤਕਾਰੀ ਦੀ ਪੜਚੋਲ ਖੋਲ੍ਹੋ"
  }
};
