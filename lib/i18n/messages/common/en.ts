/**
 * Words used across the whole site. Each message area is a folder of `en.ts`, `hi.ts` and `bn.ts`, so
 * a client component that needs the English default imports `en.ts` alone and the other two never
 * reach its bundle. `hi.ts` and `bn.ts` are typed against this file (lib/i18n/messages/types.ts).
 */
export const en = {
  home: "Home",
  beta: "Beta",
  opensInNewTab: "(opens in a new tab)",
  skipToContent: "Skip to content",
  languageMenu: {
    trigger: "Language",
    title: "Language of this site",
    betaNote: "Hindi and Bengali are new. Parts not yet translated are shown in English.",
    close: "Close language settings",
    remembered: "Your choice is kept in this browser."
  }
};
