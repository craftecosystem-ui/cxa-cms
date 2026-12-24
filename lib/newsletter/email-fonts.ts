/**
 * The two faces the designs are drawn in, served for mail programs at a fixed public address.
 *
 * The site's own copies go through next/font, whose URLs carry a build hash and change with every
 * deploy, so an email cannot point at them. These are byte-for-byte the files in fonts/, with their
 * licences beside them (scripts/font-check.ts holds both to that), and next.config.ts lets any origin
 * load them. Apple Mail and iOS draw them; Gmail, Outlook and most others ignore @font-face and use the
 * fallbacks in SANS and SERIF, which every design is checked against.
 */
export const EMAIL_FONTS_PATH = "/email-fonts";

export const EMAIL_FONT_FACES = [
  { family: "Plus Jakarta Sans", file: "jakarta-latin-var.woff2", style: "normal", weight: "400 800" },
  { family: "Fraunces", file: "fraunces-latin-var.woff2", style: "normal", weight: "100 900" },
  { family: "Fraunces", file: "fraunces-latin-var-italic.woff2", style: "italic", weight: "100 900" }
] as const;
