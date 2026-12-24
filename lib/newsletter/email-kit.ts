import { UNSUBSCRIBE_PLACEHOLDER, preheaderBlock, TEST_COPY_LINE, TEST_COPY_TEXT, type RenderedIssueEmail } from "@/lib/newsletter/email-layout";
import { EMAIL_FONTS_PATH, EMAIL_FONT_FACES } from "@/lib/newsletter/email-fonts";
import { escapeAttr, escapeHtml } from "@/lib/newsletter/email-richtext";

/**
 * The pieces every designed newsletter template is built from: the document, the masthead, the footer,
 * type, buttons and pictures, and the plain-text part.
 *
 * It keeps the rules in the header of email-layout.ts, and adds the ones the designs need:
 *
 *   • **Every coloured surface is a solid colour first.** A gradient is written as `background-image`
 *     over a `bgcolor` and `background-color` of the same hue, so a client that drops gradients (Gmail,
 *     Outlook) shows the solid ground and the white type on it stays readable.
 *   • **Pictures are PNG or JPEG with width, height and alt.** The logos are PNGs served from the site;
 *     photographs are cut to their slot by lib/newsletter/email-images.ts. An image that could not be
 *     resolved is left out, with its slot, rather than drawn as a broken box.
 *   • **Columns stack on a phone** through the one `<style>` block; every rule there is progressive and
 *     the 600px layout stands without it.
 *
 * Pure: no database and no environment. The resolver hands every renderer finished strings.
 */

export const CENTRE_NAME = "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform";
export const INSTITUTE_NAME = "Indian Institute of Technology Kharagpur";
export const PARTNER_NAME = "Office of the Development Commissioner (Handicrafts)";
export const CENTRE_DESCRIPTION =
  "Documenting and disseminating craft information and solving artisan problems using a human-driven approach, grounded technology and AI-driven solutions.";

export const IIT_LOGO_PATH = "/logos/iit-kharagpur-white.png";
export const PARTNER_LOGO_PATH = "/logos/dc-handicrafts.png";

export const C = {
  p950: "#2f0d4b",
  p900: "#4b1674",
  brand: "#6b2fa8",
  p50: "#f9f5ff",
  p100: "#f2e9fe",
  p200: "#e7d5fe",
  g200: "#f4dca1",
  g300: "#eec976",
  g400: "#e0af43",
  g500: "#cd9200",
  ink: "#1e1b2e",
  body: "#3a3651",
  muted: "#615d7a",
  line: "#e4e1ee",
  stitch: "#e3cf9a",
  bandLine: "#4a2a66",
  bandSoft: "#cdbce6",
  bandStitch: "#8e6a60",
  bandDivider: "#a27e65",
  ground: "#f1ecf7",
  paperGround: "#efe8dc",
  paper: "#fffdf8",
  serifInk: "#2c2940"
} as const;

/** The @font-face rules, hidden from Outlook for Windows, which falls back to Times New Roman on any web font. */
export function emailFontFaces(origin: string): string {
  const rules = EMAIL_FONT_FACES.map(
    (face) =>
      `@font-face{font-family:'${face.family}';font-style:${face.style};font-weight:${face.weight};font-display:swap;src:url('${origin}${EMAIL_FONTS_PATH}/${face.file}') format('woff2');}`
  ).join("\n");
  return `<!--[if !mso]><!--><style>\n${rules}\n</style><!--<![endif]-->`;
}

export const SANS = "'Plus Jakarta Sans','Segoe UI',Helvetica,Arial,sans-serif";
export const SERIF = "'Fraunces',Georgia,'Times New Roman',serif";

export interface EmailImage {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface EmailLink {
  label: string;
  href: string;
}

export interface EmailFooter {
  addressLines: string[];
  email: string | null;
  explore: EmailLink[];
  follow: EmailLink[];
  accessibilityHref: string;
  creditsHref: string;
  aboutHref: string;
}

export interface EmailFrame {
  siteOrigin: string;
  isTest: boolean;
  year: number;
  footer: EmailFooter;
}

export interface TemplateIssue {
  title: string;
  preheader: string | null;
  bodyHtml: string;
  bodyText: string;
}

export const esc = escapeHtml;
export const attr = escapeAttr;

const LH = "mso-line-height-rule:exactly;";

export function font(size: number, lineHeight: number, extra = "", family = SANS): string {
  return `font-family:${family};font-size:${size}px;line-height:${lineHeight}px;${LH}${extra}`;
}

export function spacer(height: number): string {
  return `<div style="height:${height}px;line-height:${height}px;font-size:1px;${LH}">&nbsp;</div>`;
}

export function table(inner: string, extra = "", attrs = ""): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${attrs} style="border-collapse:collapse;${extra}">${inner}</table>`;
}

export function picture(image: EmailImage, options: { radius?: number; className?: string; width?: number; height?: number } = {}): string {
  const width = options.width ?? image.width;
  const height = options.height ?? image.height;
  const radius = options.radius ? `border-radius:${options.radius}px;` : "";
  const cls = options.className ? ` class="${options.className}"` : "";
  return `<img src="${attr(image.src)}" alt="${attr(image.alt)}" width="${width}" height="${height}"${cls} style="display:block;width:${width}px;max-width:100%;height:auto;border:0;outline:none;text-decoration:none;${radius}">`;
}

export function para(html: string, size = 16, lineHeight = 27, colour: string = C.body, extra = ""): string {
  return `<p style="margin:0;${font(size, lineHeight, `color:${colour};${extra}`)}">${html}</p>`;
}

export function eyebrow(text: string, colour: string = C.brand): string {
  return `<p style="margin:0;${font(12, 16, `font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:${colour};`)}">${esc(text)}</p>`;
}

export function headline(text: string, size = 36, lineHeight = 42, extraClass = ""): string {
  const cls = extraClass ? ` class="${extraClass}"` : "";
  return `<h1${cls} style="margin:0;${font(size, lineHeight, `font-weight:800;letter-spacing:-0.03em;color:${C.p950};text-wrap:balance;`)}">${esc(text)}</h1>`;
}

export function subhead(html: string, size = 18, lineHeight = 24): string {
  return `<h3 style="margin:0;${font(size, lineHeight, `font-weight:800;letter-spacing:-0.01em;color:${C.p950};`)}">${html}</h3>`;
}

export function dek(text: string, size = 19, lineHeight = 29, colour: string = C.body): string {
  return `<p style="margin:0;${font(size, lineHeight, `font-style:italic;color:${colour};`, SERIF)}">${esc(text)}</p>`;
}

export function caption(text: string): string {
  return `<p style="margin:0;${font(12, 18, `color:${C.muted};`)}">${esc(text)}</p>`;
}

export function sectionHeading(text: string): string {
  return table(
    `<tr><td width="20" valign="middle" style="width:20px;"><div style="width:20px;height:2px;line-height:2px;font-size:1px;background-color:${C.g500};">&nbsp;</div></td><td width="12" style="width:12px;font-size:1px;">&nbsp;</td><td valign="middle"><h2 style="margin:0;${font(12, 18, `font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:${C.p950};`)}">${esc(text)}</h2></td></tr>`
  );
}

export function stitchRule(colour: string = C.stitch): string {
  return `<div style="border-top:2px dashed ${colour};height:0;line-height:0;font-size:0;">&nbsp;</div>`;
}

export function button(label: string, href: string, variant: "solid" | "gold" = "solid"): string {
  const background = variant === "gold" ? C.g300 : C.brand;
  const colour = variant === "gold" ? C.p950 : "#ffffff";
  const padding = variant === "gold" ? "14px 26px" : "15px 28px";
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td bgcolor="${background}" style="border-radius:999px;background-color:${background};"><a href="${attr(href)}" style="display:inline-block;padding:${padding};border-radius:999px;${font(15, 20, `font-weight:800;color:${colour};text-decoration:none;`)}">${esc(label)}</a></td></tr></table>`;
}

export function textLink(label: string, href: string, size = 14, colour: string = C.brand): string {
  return `<a href="${attr(href)}" style="${font(size, 20, `font-weight:800;color:${colour};text-decoration:underline;text-underline-offset:3px;`)}">${esc(label)}</a>`;
}

export function statTiles(stats: readonly { value: string; label: string }[], dark: boolean): string {
  if (stats.length === 0) return "";
  const background = dark ? C.p950 : C.p50;
  const number = dark ? C.g300 : C.brand;
  const label = dark ? "#ffffff" : C.body;
  const width = Math.floor((536 - 12 * (stats.length - 1)) / stats.length) - 36;
  const cells = stats.map(
    (stat) =>
      `<td width="${width}" valign="top" bgcolor="${background}" class="cxa-stat" style="width:${width}px;padding:18px 18px 16px 18px;border-radius:12px;background-color:${background};"><p style="margin:0;${font(32, 36, `font-weight:800;letter-spacing:-0.02em;color:${number};`)}">${esc(stat.value)}</p>${spacer(4)}<p style="margin:0;${font(13, 18, `font-weight:600;color:${label};`)}">${esc(stat.label)}</p></td>`
  );
  return table(`<tr>${cells.join(`<td width="12" style="width:12px;font-size:1px;">&nbsp;</td>`)}</tr>`);
}

function glow(): string {
  return `background-image:radial-gradient(42% 130px at 50% 0%, rgba(205,146,0,0.20), transparent),radial-gradient(75% 230px at 50% 0%, rgba(118,44,177,0.42), transparent);background-repeat:no-repeat;`;
}

function crown(): string {
  return table(
    `<tr><td width="58" style="width:58px;font-size:1px;line-height:2px;">&nbsp;</td><td height="2" bgcolor="${C.g400}" style="height:2px;font-size:1px;line-height:2px;background-color:${C.g400};background-image:linear-gradient(90deg, ${C.p950}, #8e5a13 18%, ${C.g400} 36%, ${C.g200} 50%, ${C.g400} 62%, #8145bc 80%, ${C.p950});">&nbsp;</td><td width="58" style="width:58px;font-size:1px;line-height:2px;">&nbsp;</td></tr>`
  );
}

export function lockup(origin: string, size: "lg" | "sm" = "lg"): string {
  const [logoW, logoH, namePx, nameLh] = size === "lg" ? [44, 49, 15, 20] : [38, 43, 14, 19];
  return table(
    `<tr><td width="${logoW}" valign="middle" style="width:${logoW}px;"><img src="${attr(`${origin}${IIT_LOGO_PATH}`)}" alt="${attr(INSTITUTE_NAME)}" width="${logoW}" height="${logoH}" style="display:block;width:${logoW}px;height:${logoH}px;border:0;"></td>` +
      `<td width="16" style="width:16px;font-size:1px;">&nbsp;</td>` +
      `<td width="1" bgcolor="${C.bandDivider}" style="width:1px;background-color:${C.bandDivider};font-size:1px;">&nbsp;</td>` +
      `<td width="16" style="width:16px;font-size:1px;">&nbsp;</td>` +
      `<td valign="middle"><a href="${attr(`${origin}/`)}" style="${font(namePx, nameLh, "font-weight:700;color:#ffffff;text-decoration:none;")}">${esc(CENTRE_NAME).replace("AI-Enabled ", `<span style="white-space:nowrap;">AI-Enabled</span><br>`)}</a>${spacer(6)}<p style="margin:0;${font(10, 14, `font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:${C.g300};`)}">${esc(INSTITUTE_NAME)}</p></td></tr>`
  );
}

/** The dark band at the top of every design: crown, lockup, a gold stitch, then the design's own title block. */
export function masthead(origin: string, titleBlock: string): string {
  return `<tr><td class="cxa-pad" bgcolor="${C.p950}" style="padding:0 32px;background-color:${C.p950};${glow()}">${crown()}${spacer(26)}${lockup(origin)}${spacer(22)}${stitchRule(C.bandStitch)}<div style="padding:24px 0 30px 0;">${titleBlock}</div></td></tr>`;
}

export function titleRow(title: string, sub: string, rightTop: string, rightBottom: string, size = 54): string {
  const right =
    rightTop || rightBottom
      ? `<td valign="bottom" align="right" class="cxa-stack cxa-left" style="padding:0 0 3px 20px;white-space:nowrap;">${rightTop ? `<p style="margin:0;${font(11, 16, `font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${C.g300};`)}">${esc(rightTop)}</p>` : ""}${rightBottom ? `${spacer(3)}<p style="margin:0;${font(13, 18, "font-weight:600;color:#ffffff;")}">${esc(rightBottom)}</p>` : ""}</td>`
      : "";
  return table(
    `<tr><td valign="bottom" class="cxa-stack"><p class="cxa-display" style="margin:0;${font(size, size + 2, "font-weight:800;letter-spacing:-0.035em;color:#ffffff;text-wrap:balance;")}">${esc(title)}</p>${spacer(8)}<p style="margin:0;${font(16, 22, `font-style:italic;color:${C.p200};`, SERIF)}">${esc(sub)}</p></td>${right}</tr>`
  );
}

function footerHeading(text: string): string {
  return `<p style="margin:0 0 4px 0;${font(11, 16, `font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${C.g300};`)}">${esc(text)}</p>`;
}

function footerLinks(links: readonly EmailLink[]): string {
  return links
    .map((link) => `<a href="${attr(link.href)}" style="display:block;${font(13, 22, "color:#ffffff;text-decoration:none;")}">${esc(link.label)}</a>`)
    .join("");
}

/** Up to two capitals for a portrait that has no photograph: "Asha Devi" is AD. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => /\p{L}/u.exec(word)?.[0] ?? "")
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** A round portrait with a gold ring, or the person's initials in the same ring when there is no photograph. */
export function portrait(photo: EmailImage | null, name: string, size: number, initialsSize: number): string {
  const inner = photo
    ? `<td width="${size}" height="${size}" style="width:${size}px;height:${size}px;border:2px solid ${C.g300};border-radius:50%;padding:0;">${picture(photo, { radius: size / 2, width: size, height: size })}</td>`
    : `<td width="${size}" height="${size}" align="center" valign="middle" bgcolor="${C.p100}" style="width:${size}px;height:${size}px;border:2px solid ${C.g300};border-radius:50%;background-color:${C.p100};${font(initialsSize, initialsSize + 4, `font-weight:800;color:${C.p950};`)}">${esc(initials(name))}</td>`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr>${inner}</tr></table>`;
}

export function siteHost(origin: string): string {
  return origin.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/** The closing band every design ends with: resolve line, lockup, columns, partner, why and how to leave. */
export function footer(frame: EmailFrame): string {
  const origin = frame.siteOrigin;
  const f = frame.footer;
  const divider = `border-bottom:1px solid ${C.bandLine};`;

  const columns: string[] = [];
  if (f.addressLines.length > 0 || f.email) {
    columns.push(
      `<td width="220" valign="top" class="cxa-stack" style="width:220px;padding:0 24px 0 0;">${footerHeading("Contact")}${
        f.addressLines.length > 0
          ? `<p style="margin:0;${font(13, 21, "color:#ffffff;")}">${f.addressLines.map(esc).join("<br>")}</p>`
          : ""
      }${
        f.email
          ? `${spacer(6)}<a href="mailto:${attr(f.email)}" style="${font(13, 21, `font-weight:700;color:${C.g300};text-decoration:underline;text-underline-offset:3px;`)}">${esc(f.email)}</a>`
          : ""
      }</td>`
    );
  }
  if (f.explore.length > 0) {
    columns.push(`<td width="134" valign="top" class="cxa-stack cxa-gap-top" style="width:134px;padding:0 24px 0 0;">${footerHeading("Explore")}${footerLinks(f.explore)}</td>`);
  }
  if (f.follow.length > 0) {
    columns.push(`<td width="134" valign="top" class="cxa-stack cxa-gap-top" style="width:134px;">${footerHeading("Follow")}${footerLinks(f.follow)}</td>`);
  }

  const resolve = `<div style="padding:42px 0 32px 0;${divider}"><p style="margin:0;${font(11, 16, `font-weight:800;letter-spacing:0.24em;text-transform:uppercase;color:${C.g300};`)}">IIT Kharagpur &middot; Centre of Excellence</p>${spacer(12)}<p style="margin:0;${font(34, 40, "font-weight:800;letter-spacing:-0.03em;color:#ffffff;")}">Where heritage meets <span style="color:${C.g400};">intelligence.</span></p></div>`;
  const identity = `<div style="padding:28px 0 26px 0;${divider}">${lockup(origin, "sm")}${spacer(14)}<p style="margin:0;${font(13, 21, `color:${C.bandSoft};`)}">${esc(CENTRE_DESCRIPTION)}</p></div>`;
  const columnRow = columns.length > 0 ? `<div style="padding:26px 0;${divider}">${table(`<tr>${columns.join("")}</tr>`)}</div>` : "";
  const partner = `<div style="padding:20px 0;${divider}">${table(
    `<tr><td valign="middle" class="cxa-stack" style="padding:0 14px 0 0;white-space:nowrap;"><p style="margin:0;${font(11, 16, `font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${C.g300};`)}">In partnership with</p></td>` +
      `<td valign="middle" width="91" class="cxa-stack cxa-gap-top" style="width:91px;padding:0 14px 0 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td bgcolor="#ffffff" style="padding:6px 10px;border-radius:6px;background-color:#ffffff;"><img src="${attr(`${origin}${PARTNER_LOGO_PATH}`)}" alt="${attr(PARTNER_NAME)}" width="71" height="30" style="display:block;width:71px;height:30px;border:0;"></td></tr></table></td>` +
      `<td valign="middle" class="cxa-stack cxa-gap-top"><p style="margin:0;${font(13, 19, "color:#ffffff;")}">${esc(PARTNER_NAME)}</p></td></tr>`
  )}</div>`;
  const legal = `<div style="padding:22px 0 30px 0;">` +
    `<p style="margin:0;${font(12, 19, `color:${C.bandSoft};`)}">You are receiving this because you subscribed to the Centre&rsquo;s newsletter at ${esc(siteHost(origin))} and confirmed your address.</p>${spacer(10)}` +
    `<p style="margin:0;${font(12, 19, `color:${C.bandSoft};`)}"><a href="${UNSUBSCRIBE_PLACEHOLDER}" style="color:${C.g300};font-weight:800;text-decoration:underline;text-underline-offset:3px;">Unsubscribe</a> in one click, no account needed &middot; <a href="${attr(f.aboutHref)}" style="color:#ffffff;text-decoration:underline;text-underline-offset:3px;">About this newsletter</a></p>${spacer(10)}` +
    `<div style="padding-top:8px;border-top:1px solid ${C.bandLine};"><p style="margin:0;${font(12, 19, `color:${C.bandSoft};`)}">&copy; ${frame.year} ${esc(CENTRE_NAME)}. All rights reserved. &middot; <a href="${attr(f.accessibilityHref)}" style="color:${C.bandSoft};text-decoration:underline;">Accessibility</a> &middot; <a href="${attr(f.creditsHref)}" style="color:${C.bandSoft};text-decoration:underline;">Photography credits</a></p></div></div>`;

  return `<tr><td class="cxa-pad" bgcolor="${C.p950}" style="padding:0 32px;background-color:${C.p950};${glow()}">${crown()}${resolve}${identity}${columnRow}${partner}${legal}</td></tr>`;
}

const MOBILE_CSS = [
  ".cxa-outer{padding:0 !important;}",
  ".cxa-container{width:100% !important;max-width:100% !important;}",
  ".cxa-pad{padding-left:20px !important;padding-right:20px !important;}",
  ".cxa-stack{display:block !important;width:100% !important;max-width:100% !important;box-sizing:border-box;padding-left:0 !important;padding-right:0 !important;}",
  ".cxa-gap-top{padding-top:14px !important;}",
  ".cxa-left{text-align:left !important;}",
  ".cxa-img{width:100% !important;height:auto !important;}",
  ".cxa-half{display:inline-block !important;vertical-align:top;width:49.2% !important;height:auto !important;}",
  ".cxa-half-gap{display:inline-block !important;vertical-align:top;width:1.6% !important;height:1px !important;}",
  ".cxa-hide{display:none !important;}",
  ".cxa-stat{width:auto !important;padding:14px 12px 12px 12px !important;}",
  ".cxa-thumb{width:112px !important;height:auto !important;}",
  ".cxa-thumb-cell{width:112px !important;}",
  ".cxa-display{font-size:40px !important;line-height:44px !important;}",
  ".cxa-h1{font-size:30px !important;line-height:36px !important;}",
  ".cxa-xl{font-size:48px !important;line-height:52px !important;}"
].join("");

export interface DocumentInput {
  issue: TemplateIssue;
  frame: EmailFrame;
  ground?: string;
  card?: string;
  rows: string;
}

/** The whole HTML document around a design's rows: head, preheader, the 600px card, the test note and the footer. */
export function emailDocument(input: DocumentInput): string {
  const ground = input.ground ?? C.ground;
  const card = input.card ?? "#ffffff";
  const testRow = input.frame.isTest
    ? `<tr><td class="cxa-pad" bgcolor="#fff1b8" style="padding:10px 32px;background-color:#fff1b8;${font(13, 20, `color:${C.ink};`)}">${esc(TEST_COPY_LINE)}</td></tr>`
    : "";
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(input.issue.title)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<!--[if mso]><style>table,td,h1,h2,h3,p,a,span{font-family:Arial,sans-serif !important;}</style><![endif]-->
${emailFontFaces(input.frame.siteOrigin)}
<style>
@media only screen and (max-width:620px){${MOBILE_CSS}}
</style>
</head>
<body style="margin:0;padding:0;background-color:${ground};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;" bgcolor="${ground}">
${preheaderBlock(input.issue.preheader, ground)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${ground}" style="background-color:${ground};border-collapse:collapse;">
<tr><td align="center" class="cxa-outer" style="padding:32px 12px 40px 12px;">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" class="cxa-container" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${card}" style="width:600px;max-width:600px;background-color:${card};border-collapse:collapse;box-shadow:0 1px 2px rgba(47,13,75,0.06),0 18px 40px rgba(47,13,75,0.12);">
${testRow}${input.rows}
${footer(input.frame)}
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;
}

/** A content row of the card: padded on both sides like every other, with an optional ground of its own. */
export function row(inner: string, padding = "0 32px", background?: string): string {
  const bg = background ? ` bgcolor="${background}"` : "";
  const style = background ? `background-color:${background};` : "";
  return `<tr><td class="cxa-pad"${bg} style="padding:${padding};${style}">${inner}</td></tr>`;
}

/** A row with no side padding, for pictures that run to the edges of the card. */
export function bleed(inner: string, background = "#ffffff"): string {
  return `<tr><td bgcolor="${background}" style="padding:0;background-color:${background};">${inner}</td></tr>`;
}

/** Three photographs: one tall on the left, two stacked on the right. Fewer collapse to what there is. */
export function mosaic(pictures: readonly EmailImage[], bigWidth: number, height: number): string {
  if (pictures.length === 0) return "";
  const [big, first, second] = pictures;
  if (!first) return bleed(picture(big!, { className: "cxa-img" }));
  const smallWidth = 600 - bigWidth - 8;
  const small = (image: EmailImage) =>
    picture(image, { className: second ? "cxa-half" : "cxa-img", width: smallWidth, height: second ? Math.floor((height - 8) / 2) : height });
  const right = second
    ? `${small(first)}<div class="cxa-half-gap" style="height:8px;line-height:8px;font-size:1px;">&nbsp;</div>${small(second)}`
    : small(first);
  return bleed(
    table(
      `<tr><td width="${bigWidth}" valign="top" class="cxa-stack" style="width:${bigWidth}px;">${picture(big!, { className: "cxa-img", width: bigWidth, height })}</td><td width="8" class="cxa-hide" style="width:8px;font-size:1px;">&nbsp;</td><td width="${smallWidth}" valign="top" class="cxa-stack" style="width:${smallWidth}px;padding-top:0;">${right}</td></tr>`
    )
  );
}

/** The slot sizes `mosaic` draws at, so the resolver can cut each photograph to fit. */
export function mosaicSlots(count: number, bigWidth: number, height: number): { width: number; height: number }[] {
  const smallWidth = 600 - bigWidth - 8;
  if (count <= 1) return [{ width: 600, height: Math.round((600 * height) / bigWidth) }];
  if (count === 2) return [{ width: bigWidth, height }, { width: smallWidth, height }];
  const smallHeight = Math.floor((height - 8) / 2);
  return [
    { width: bigWidth, height },
    { width: smallWidth, height: smallHeight },
    { width: smallWidth, height: smallHeight }
  ];
}

// ── The plain-text part ─────────────────────────────────────────────────────────────────────────────

export class PlainText {
  private readonly blocks: string[] = [];

  add(...lines: (string | null | undefined | false)[]): this {
    const kept = lines.filter((line): line is string => typeof line === "string" && line.trim().length > 0);
    if (kept.length > 0) this.blocks.push(kept.join("\n"));
    return this;
  }

  heading(text: string): this {
    return this.add(text.toUpperCase());
  }

  link(label: string, href: string | null | undefined): this {
    return href ? this.add(`${label}: ${href}`) : this;
  }

  toString(): string {
    return this.blocks.join("\n\n");
  }
}

/** The text part: a test note if any, the design's own blocks, then the same footer the classic layout ends with. */
export function plainDocument(frame: EmailFrame, body: PlainText): string {
  const f = frame.footer;
  const footerText = new PlainText()
    .add(CENTRE_NAME, INSTITUTE_NAME)
    .add(...f.addressLines, f.email)
    .add(`In partnership with the ${PARTNER_NAME}`)
    .add(`You are receiving this because you subscribed to the Centre's newsletter at ${siteHost(frame.siteOrigin)} and confirmed your address.`)
    .add(`Unsubscribe in one click, no account needed: ${UNSUBSCRIBE_PLACEHOLDER}`)
    .link("About this newsletter", f.aboutHref)
    .add(`© ${frame.year} ${CENTRE_NAME}. All rights reserved.`);
  return [frame.isTest ? TEST_COPY_TEXT : null, body.toString(), "-".repeat(40), footerText.toString()]
    .filter((part): part is string => Boolean(part))
    .join("\n\n");
}

export function rendered(html: string, text: string): RenderedIssueEmail {
  return { html, text };
}
