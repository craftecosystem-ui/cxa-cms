import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const pa: Translation<typeof en> = {
  metaTitle: "ਖ਼ਬਰਾਂ",
  metaTitlePage: "ਖ਼ਬਰਾਂ, ਪੰਨਾ {page}",
  metaDescription: "ਕੇਂਦਰ ਵੱਲੋਂ ਖੋਜ ਕਾਰਜ ਦੇ ਸਿੱਟੇ, ਨਿਯੁਕਤੀਆਂ, ਫ਼ੀਲਡ ਦੇ ਕੰਮ ਬਾਰੇ ਨੋਟ ਅਤੇ ਐਲਾਨ, ਸਭ ਤੋਂ ਨਵੇਂ ਪਹਿਲਾਂ।",
  feedTitleRss: "ਖ਼ਬਰਾਂ (RSS)",
  feedTitleAtom: "ਖ਼ਬਰਾਂ (Atom)",
  crumb: "ਖ਼ਬਰਾਂ",
  eyebrow: "ਖ਼ਬਰਾਂ",
  title: "ਖ਼ਬਰਾਂ",
  deck: "ਕੇਂਦਰ ਵੱਲੋਂ, ਸਭ ਤੋਂ ਨਵੀਆਂ ਪਹਿਲਾਂ।",
  category: {
    eyebrow: "ਖ਼ਬਰਾਂ",
    deck: "{name} ਸ਼੍ਰੇਣੀ ਵਿੱਚ ਰੱਖੇ ਗਏ ਲੇਖ, ਸਭ ਤੋਂ ਨਵੇਂ ਪਹਿਲਾਂ।",
    metaTitle: "{name}, ਖ਼ਬਰਾਂ",
    notFound: "ਸ਼੍ਰੇਣੀ ਨਹੀਂ ਮਿਲੀ"
  },
  tag: {
    eyebrow: "ਖ਼ਬਰਾਂ ਦਾ ਵਿਸ਼ਾ",
    deck: "{name} ਵਿਸ਼ੇ ਨਾਲ ਜੁੜੇ ਲੇਖ, ਸਭ ਤੋਂ ਨਵੇਂ ਪਹਿਲਾਂ।",
    metaTitle: "{name}, ਖ਼ਬਰਾਂ",
    notFound: "ਵਿਸ਼ਾ ਨਹੀਂ ਮਿਲਿਆ",
    events: { one: "ਇਸ ਵਿਸ਼ੇ ’ਤੇ {count} ਸਮਾਗਮ", other: "ਇਸ ਵਿਸ਼ੇ ’ਤੇ {count} ਸਮਾਗਮ" }
  },
  filters: {
    label: "ਖ਼ਬਰਾਂ ਨੂੰ ਫ਼ਿਲਟਰ ਕਰੋ",
    category: "ਸ਼੍ਰੇਣੀ",
    all: "ਸਭ",
    remove: "ਇਹ ਫ਼ਿਲਟਰ ਹਟਾਓ"
  },
  readStory: "ਪੂਰਾ ਲੇਖ ਪੜ੍ਹੋ",
  minutes: { one: "ਪੜ੍ਹਨ ਲਈ {count} ਮਿੰਟ", other: "ਪੜ੍ਹਨ ਲਈ {count} ਮਿੰਟ" },
  showing: { one: "ਇੱਥੇ {count} ਲੇਖ ਵਿੱਚੋਂ {shown} ਹੈ", other: "ਇੱਥੇ {count} ਲੇਖਾਂ ਵਿੱਚੋਂ {shown} ਹਨ" },
  listHeading: "ਲੇਖ",
  allNews: "ਸਾਰੀਆਂ ਖ਼ਬਰਾਂ",
  emptyTitle: "ਪਹਿਲਾ ਲੇਖ ਆ ਰਿਹਾ ਹੈ",
  emptyText: "ਇਸ ਦੇ ਪ੍ਰਕਾਸ਼ਿਤ ਹੋਣ ’ਤੇ ਪਤਾ ਲੱਗਣ ਲਈ ਹੇਠਾਂ ਦਿੱਤੀ ਕਿਸੇ ਫ਼ੀਡ ਨਾਲ ਜੁੜੋ।",
  scopeEmptyTitle: "ਇੱਥੇ ਹਾਲੇ ਕੁਝ ਨਹੀਂ ਹੈ",
  scopeEmptyText: "ਇਸ ਹੇਠ ਲੇਖ ਰੱਖੇ ਜਾਂਦੇ ਹੀ ਇੱਥੇ ਦਿਖਾਈ ਦੇਣ ਲੱਗਦੇ ਹਨ।",
  pastEndTitle: "ਪੰਨਾ {page} ਮੌਜੂਦ ਨਹੀਂ ਹੈ",
  firstPage: "ਪਹਿਲੇ ਪੰਨੇ ’ਤੇ ਵਾਪਸ ਜਾਓ",
  article: {
    notFound: "ਲੇਖ ਨਹੀਂ ਮਿਲਿਆ",
    updated: "ਅੱਪਡੇਟ: {date}",
    contents: "ਇਸ ਲੇਖ ਵਿੱਚ",
    listen: "ਇਹ ਲੇਖ ਸੁਣੋ",
    readNext: "ਅੱਗੇ ਇਹ ਪੜ੍ਹੋ",
    moreIn: "{name} ਸ਼੍ਰੇਣੀ ਦੇ ਹੋਰ ਲੇਖ",
    allIn: "{name} ਸ਼੍ਰੇਣੀ ਦੇ ਸਾਰੇ ਲੇਖ",
    newsletterTitle: "ਅਗਲਾ ਲੇਖ, ਤੁਹਾਡੇ ਇਨਬਾਕਸ ਵਿੱਚ।",
    newsletterNote: "ਤਾਰੀਖ਼ਾਂ ਅਤੇ ਰਿਪੋਰਟਾਂ, ਸਾਲ ਵਿੱਚ ਕੁਝ ਚਿੱਠੀਆਂ।"
  },
  feedsEyebrow: "ਖ਼ਬਰਾਂ ਨਾਲ ਜੁੜੇ ਰਹੋ",
  feedsTitle: "ਕੋਈ ਵੀ ਫ਼ੀਡ ਰੀਡਰ। ਕਿਸੇ ਖਾਤੇ ਦੀ ਲੋੜ ਨਹੀਂ।",
  rss: "RSS ਫ਼ੀਡ",
  atom: "Atom ਫ਼ੀਡ"
};
