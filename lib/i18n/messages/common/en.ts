/**
 * Words used across the whole site. Each message area is a folder of `en.ts` and one `<code>.ts` per
 * language, so a client component that needs the English default imports `en.ts` alone and no other
 * language reaches its bundle. Each translation is typed against this file (lib/i18n/messages/types.ts)
 * and checked against it by `npm run messages-check`.
 */
export const en = {
  home: "Home",
  opensInNewTab: "(opens in a new tab)",
  skipToContent: "Skip to content",
  languageMenu: {
    trigger: "Language",
    title: "Language of this site",
    close: "Close language settings",
    remembered: "Your choice is kept in this browser."
  },
  inEnglish: {
    some: "Some of this page's text is in English.",
    all: "This page's text is in English."
  }
};
