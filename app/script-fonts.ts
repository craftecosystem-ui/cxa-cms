import localFont from "next/font/local";

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE SCRIPT FACES — one Noto family per script of the twenty-two languages, and only on their pages.
 *
 * Imported by `app/locale/[lang]/layout.tsx` and by nothing else. That is the whole of the rule that
 * keeps an English page exactly as it was: `next/font` puts a face's `@font-face` in the CSS of the
 * layout that imports it, so the English and studio root layouts, which never import this module,
 * carry none of these faces in their CSS or in `<html class>`. ⚠ Importing it anywhere else — the root
 * document, a shared component — adds all thirteen to every page of that tree.
 *
 * Nobody picks these faces: they are role `script` in lib/typography/fonts.ts, with no usage, so no
 * picker offers them. app/globals.css puts the page's own face at the head of every stack under
 * `html[data-script]`, and every other script face after it, so a word in a second script (a language's
 * name in the menu, a craft's local name) is drawn in its own face.
 *
 * ⚠ THE `unicode-range` IS WHAT KEEPS A PAGE FROM PAYING FOR THE OTHER TWELVE. The browser fetches a
 * face only to paint a character inside its range, so a Tamil page with no Bengali on it never
 * downloads the Bengali file, whatever the stack lists. Each range is Fontsource's own for the subset
 * file, less what a Latin sentence uses: the rupee signs (U+20A8, U+20B9), because a price sits among
 * Latin figures; the two hyphens in the Arabic range (U+2010, U+2011); and Malayalam's combining dot
 * above and below (U+0307, U+0323), which a transliteration types after a Latin letter. Every face
 * sits in every stack on every language page, so a Latin character left in one range would be drawn
 * in that script's face on all of them. ZWJ and ZWNJ stay in, because a joiner drawn from another
 * font splits the conjunct it was there to form.
 *
 * `preload: false` on all of them: a page needs one at most for its own text, and a preload is fetched
 * whether a glyph is painted or not. `adjustFontFallback: false`, because the metric-matched fallback is
 * built from Arial, which has none of these scripts. No `fallback` list either: a generic family in a
 * face's variable would end the stack there and hide every face after it.
 *
 * ⚠ A NEW SCRIPT FACE IS THREE EDITS, AS IN app/root-document.tsx: the `ROSTER` in
 * scripts/fetch-fonts.ts, a `localFont()` call and the list below, and a `--font-<key>` in the `@theme`
 * block of app/globals.css together with its line in the script block there. The weight ranges are
 * written out here as literals for the reason given in the root document; the fetcher cross-checks
 * them against this file.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const notoDevanagari = localFont({
  src: [{ path: "../fonts/noto-sans-devanagari-devanagari-var.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-noto-devanagari",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0900-097F, U+1CD0-1CF4, U+1CF7-1CF9, U+200C-200D, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF, U+11B00-11B0A"
    }
  ]
});

/** Bengali, and Assamese, which writes ৰ and ৱ in the same block; both are in this file. */
const notoBengali = localFont({
  src: [{ path: "../fonts/noto-sans-bengali-bengali-var.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-noto-bengali",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0951-0952, U+0964-0965, U+0980-09FE, U+1CD0, U+1CD2, U+1CD5-1CD6, U+1CD8, U+1CE1, U+1CEA, U+1CED, U+1CF2, U+1CF5-1CF7, U+200C-200D, U+25CC, U+A8F1"
    }
  ]
});

const notoGujarati = localFont({
  src: [{ path: "../fonts/noto-sans-gujarati-gujarati-var.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-noto-gujarati",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "unicode-range", value: "U+0951-0952, U+0964-0965, U+0A80-0AFF, U+200C-200D, U+25CC, U+A830-A839" }
  ]
});

const notoGurmukhi = localFont({
  src: [{ path: "../fonts/noto-sans-gurmukhi-gurmukhi-var.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-noto-gurmukhi",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value: "U+0951-0952, U+0964-0965, U+0A01-0A76, U+200C-200D, U+25CC, U+262C, U+A830-A839"
    }
  ]
});

const notoOriya = localFont({
  src: [{ path: "../fonts/noto-sans-oriya-oriya-var.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-noto-oriya",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "unicode-range", value: "U+0951-0952, U+0964-0965, U+0B01-0B77, U+1CDA, U+1CF2, U+200C-200D, U+25CC" }
  ]
});

const notoTamil = localFont({
  src: [{ path: "../fonts/noto-sans-tamil-tamil-var.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-noto-tamil",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0964-0965, U+0B82-0BFA, U+200C-200D, U+25CC" }]
});

const notoTelugu = localFont({
  src: [{ path: "../fonts/noto-sans-telugu-telugu-var.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-noto-telugu",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "unicode-range", value: "U+0951-0952, U+0964-0965, U+0C00-0C7F, U+1CDA, U+1CF2, U+200C-200D, U+25CC" }
  ]
});

const notoKannada = localFont({
  src: [{ path: "../fonts/noto-sans-kannada-kannada-var.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-noto-kannada",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0951-0952, U+0964-0965, U+0C80-0CF3, U+1CD0, U+1CD2-1CD3, U+1CDA, U+1CF2, U+1CF4, U+200C-200D, U+25CC, U+A830-A835"
    }
  ]
});

const notoMalayalam = localFont({
  src: [{ path: "../fonts/noto-sans-malayalam-malayalam-var.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-noto-malayalam",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value: "U+0951-0952, U+0964-0965, U+0D00-0D7F, U+1CDA, U+1CF2, U+200C-200D, U+25CC, U+A830-A832"
    }
  ]
});

const notoMeeteiMayek = localFont({
  src: [{ path: "../fonts/noto-sans-meetei-mayek-meetei-mayek-var.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-noto-meetei-mayek",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+200C-200D, U+25CC, U+AAE0-AAF6, U+ABC0-ABFF" }]
});

const notoOlChiki = localFont({
  src: [{ path: "../fonts/noto-sans-ol-chiki-ol-chiki-var.woff2", weight: "400 700", style: "normal" }],
  variable: "--font-noto-ol-chiki",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+1C50-1C7F" }]
});

/**
 * Arabic is one script and two faces. Naskh for Sindhi: it has every letter, ڄ ڃ ڇ ڌ ڏ ڙ ڪ ڱ ڻ ھ and ۾,
 * in 94 KB. Nastaliq for Urdu and Kashmiri, which are read in it, and which app/globals.css chooses under
 * `:lang(ur)` and `:lang(ks)`: 239 KB, with Kashmiri's ٲ ٳ ۄ ۆ, but without Sindhi's ڪ and ۾, which is
 * why it is not the face for all three. The two ranges are the same block, so whichever comes first
 * in a stack draws the text, and a letter Nastaliq lacks falls to Naskh after it.
 */
const notoNaskhArabic = localFont({
  src: [{ path: "../fonts/noto-naskh-arabic-arabic-var.woff2", weight: "400 700", style: "normal" }],
  variable: "--font-noto-naskh-arabic",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC, U+102E0-102FB, U+10E60-10E7E, U+10EC2-10EC4, U+10EFC-10EFF, U+1EE00-1EE03, U+1EE05-1EE1F, U+1EE21-1EE22, U+1EE24, U+1EE27, U+1EE29-1EE32, U+1EE34-1EE37, U+1EE39, U+1EE3B, U+1EE42, U+1EE47, U+1EE49, U+1EE4B, U+1EE4D-1EE4F, U+1EE51-1EE52, U+1EE54, U+1EE57, U+1EE59, U+1EE5B, U+1EE5D, U+1EE5F, U+1EE61-1EE62, U+1EE64, U+1EE67-1EE6A, U+1EE6C-1EE72, U+1EE74-1EE77, U+1EE79-1EE7C, U+1EE7E, U+1EE80-1EE89, U+1EE8B-1EE9B, U+1EEA1-1EEA3, U+1EEA5-1EEA9, U+1EEAB-1EEBB, U+1EEF0-1EEF1"
    }
  ]
});

const notoNastaliqUrdu = localFont({
  src: [{ path: "../fonts/noto-nastaliq-urdu-arabic-var.woff2", weight: "400 700", style: "normal" }],
  variable: "--font-noto-nastaliq-urdu",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC, U+102E0-102FB, U+10E60-10E7E, U+10EC2-10EC4, U+10EFC-10EFF, U+1EE00-1EE03, U+1EE05-1EE1F, U+1EE21-1EE22, U+1EE24, U+1EE27, U+1EE29-1EE32, U+1EE34-1EE37, U+1EE39, U+1EE3B, U+1EE42, U+1EE47, U+1EE49, U+1EE4B, U+1EE4D-1EE4F, U+1EE51-1EE52, U+1EE54, U+1EE57, U+1EE59, U+1EE5B, U+1EE5D, U+1EE5F, U+1EE61-1EE62, U+1EE64, U+1EE67-1EE6A, U+1EE6C-1EE72, U+1EE74-1EE77, U+1EE79-1EE7C, U+1EE7E, U+1EE80-1EE89, U+1EE8B-1EE9B, U+1EEA1-1EEA3, U+1EEA5-1EEA9, U+1EEAB-1EEBB, U+1EEF0-1EEF1"
    }
  ]
});

const SCRIPT_FACES = [
  notoDevanagari,
  notoBengali,
  notoGujarati,
  notoGurmukhi,
  notoOriya,
  notoTamil,
  notoTelugu,
  notoKannada,
  notoMalayalam,
  notoMeeteiMayek,
  notoOlChiki,
  notoNaskhArabic,
  notoNastaliqUrdu
];

/** The ISO 15924 codes app/globals.css has a face for — every script in lib/i18n/locales.ts but Latin. */
const SCRIPTS = new Set(["Beng", "Deva", "Gujr", "Guru", "Knda", "Mlym", "Mtei", "Olck", "Orya", "Taml", "Telu", "Arab"]);

const scriptFaceClasses = SCRIPT_FACES.map((face) => face.variable).join(" ");

/**
 * The classes a language page adds to `<html class>`, beside `data-script` with the same code.
 *
 * Every script face's variable, not only the page's own: the stacks in app/globals.css name all
 * thirteen, so that a name in another script is drawn in its own face, and a variable missing from
 * `<html>` would leave its face out of every stack. A class costs a few bytes of HTML and fetches
 * nothing. `""` for Latin and for any code with no face here, and those pages carry no `data-script`.
 */
export function scriptFontClass(script: string): string {
  return SCRIPTS.has(script) ? scriptFaceClasses : "";
}
