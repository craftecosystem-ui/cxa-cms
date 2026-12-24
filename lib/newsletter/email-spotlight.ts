import type { RenderedIssueEmail } from "@/lib/newsletter/email-layout";
import {
  C,
  attr,
  button,
  dek,
  emailDocument,
  esc,
  eyebrow,
  font,
  headline,
  masthead,
  mosaic,
  para,
  picture,
  PlainText,
  plainDocument,
  rendered,
  row,
  sectionHeading,
  spacer,
  statTiles,
  subhead,
  table,
  titleRow,
  type EmailFrame,
  type EmailImage,
  type EmailLink,
  type TemplateIssue
} from "@/lib/newsletter/email-kit";

export const SPOTLIGHT_MOSAIC = { bigWidth: 352, height: 300 } as const;
export const SPOTLIGHT_ARCHIVE_IMAGE = { width: 170, height: 120 } as const;
export const SPOTLIGHT_RELATED_IMAGE = { width: 260, height: 150 } as const;

export interface SpotlightView {
  issueNumber: string;
  dateline: string;
  pictures: EmailImage[];
  eyebrow: string;
  dek: string;
  facts: { label: string; value: string }[];
  stats: { value: string; label: string }[];
  cta: EmailLink | null;
  archive: { image: EmailImage; label: string; href: string | null }[];
  related: { image: EmailImage | null; title: string; text: string; href: string }[];
}

function factsTable(facts: readonly { label: string; value: string }[]): string {
  const cells = facts.map((fact, index) => {
    const border = index === 0 ? "" : `border-left:1px solid ${C.line};`;
    const padding = index === 0 ? "14px 14px 16px 0" : "14px 14px 16px 14px";
    return `<td width="${Math.floor(100 / facts.length)}%" valign="top" style="${border}padding:${padding};"><p style="margin:0;${font(11, 16, `font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:${C.muted};`)}">${esc(fact.label)}</p>${spacer(4)}<p style="margin:0;${font(15, 22, `font-weight:700;color:${C.p950};`)}">${esc(fact.value)}</p></td>`;
  });
  return table(`<tr>${cells.join("")}</tr>`, `border-top:2px solid ${C.p950};border-bottom:1px solid ${C.line};`);
}

export function renderSpotlightEmail(issue: TemplateIssue, view: SpotlightView, frame: EmailFrame): RenderedIssueEmail {
  const rows: string[] = [];
  rows.push(
    masthead(
      frame.siteOrigin,
      titleRow("Craft Spotlight", "One craft, up close", view.issueNumber ? `No. ${view.issueNumber}` : "", view.dateline, 50)
    )
  );
  rows.push(mosaic(view.pictures, SPOTLIGHT_MOSAIC.bigWidth, SPOTLIGHT_MOSAIC.height));

  rows.push(
    row(
      `${view.eyebrow ? `${eyebrow(view.eyebrow)}${spacer(12)}` : ""}${headline(issue.title, 56, 60, "cxa-xl")}${view.dek ? `${spacer(12)}${dek(view.dek, 20, 30)}` : ""}`,
      "32px 32px 0 32px"
    )
  );
  if (view.facts.length > 0) rows.push(row(factsTable(view.facts), "26px 32px 0 32px"));
  if (issue.bodyHtml) rows.push(row(issue.bodyHtml, "26px 32px 0 32px"));
  if (view.stats.length > 0) rows.push(row(statTiles(view.stats, true), issue.bodyHtml ? "10px 32px 0 32px" : "26px 32px 0 32px"));
  rows.push(row(view.cta ? button(view.cta.label, view.cta.href) : "", view.cta ? "28px 32px 34px 32px" : "34px 32px 0 32px"));

  if (view.archive.length > 0) {
    const cells = view.archive.map((item) => {
      const image = picture(item.image, { radius: 10, className: "cxa-img", ...SPOTLIGHT_ARCHIVE_IMAGE });
      return `<td width="${SPOTLIGHT_ARCHIVE_IMAGE.width}" valign="top" style="width:${SPOTLIGHT_ARCHIVE_IMAGE.width}px;">${item.href ? `<a href="${attr(item.href)}">${image}</a>` : image}${
        item.label ? `${spacer(8)}<p style="margin:0;${font(13, 18, `font-weight:700;color:${C.p950};`)}">${esc(item.label)}</p>` : ""
      }</td>`;
    });
    rows.push(
      row(
        `${sectionHeading("From the archive")}${spacer(16)}${table(`<tr>${cells.join(`<td width="13" style="width:13px;font-size:1px;">&nbsp;</td>`)}</tr>`)}`,
        "0 32px 34px 32px"
      )
    );
  }

  if (view.related.length > 0) {
    const cells = view.related.map(
      (craft) =>
        `<td width="${SPOTLIGHT_RELATED_IMAGE.width}" valign="top" class="cxa-stack" style="width:${SPOTLIGHT_RELATED_IMAGE.width}px;"><a href="${attr(craft.href)}" style="text-decoration:none;">${
          craft.image ? `${picture(craft.image, { radius: 10, className: "cxa-img", ...SPOTLIGHT_RELATED_IMAGE })}${spacer(10)}` : ""
        }${subhead(esc(craft.title))}${craft.text ? `${spacer(10)}${para(esc(craft.text), 14, 21)}` : ""}</a></td>`
    );
    rows.push(
      row(
        `${sectionHeading("Related crafts")}${spacer(18)}${table(`<tr>${cells.join(`<td width="16" class="cxa-hide" style="width:16px;font-size:1px;">&nbsp;</td>`)}</tr>`)}`,
        "30px 32px 34px 32px",
        C.p50
      )
    );
  }

  const html = emailDocument({ issue, frame, rows: rows.join("\n") });

  const text = new PlainText()
    .add(`CRAFT SPOTLIGHT${view.issueNumber ? ` · No. ${view.issueNumber}` : ""}${view.dateline ? ` · ${view.dateline}` : ""}`, "One craft, up close")
    .add(view.eyebrow ? view.eyebrow.toUpperCase() : null, issue.title, view.dek)
    .add(...view.facts.map((fact) => `${fact.label}: ${fact.value}`))
    .add(issue.bodyText)
    .add(...view.stats.map((stat) => `${stat.value} ${stat.label}`));
  if (view.cta) text.link(view.cta.label, view.cta.href);
  if (view.archive.length > 0) {
    text.heading("From the archive");
    text.add(...view.archive.map((item) => (item.href ? `${item.label || item.image.alt}: ${item.href}` : item.label || item.image.alt)));
  }
  if (view.related.length > 0) {
    text.heading("Related crafts");
    for (const craft of view.related) text.add(craft.title, craft.text, craft.href);
  }

  return rendered(html, plainDocument(frame, text));
}
