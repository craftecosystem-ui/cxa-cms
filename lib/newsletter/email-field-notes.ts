import type { RenderedIssueEmail } from "@/lib/newsletter/email-layout";
import {
  C,
  SERIF,
  attr,
  button,
  caption,
  dek,
  emailDocument,
  esc,
  eyebrow,
  font,
  headline,
  masthead,
  para,
  picture,
  PlainText,
  plainDocument,
  rendered,
  row,
  sectionHeading,
  spacer,
  stitchRule,
  subhead,
  table,
  titleRow,
  type EmailFrame,
  type EmailImage,
  type TemplateIssue
} from "@/lib/newsletter/email-kit";

export const FIELD_NOTES_HERO = { width: 536, height: 400 } as const;
export const FIELD_NOTES_PAIR = { width: 262, height: 200 } as const;
export const FIELD_NOTES_MORE = { width: 96, height: 96 } as const;
export const FIELD_NOTES_AVATAR = { width: 40, height: 40 } as const;

export interface FieldNotesView {
  issueNumber: string;
  dateline: string;
  hero: EmailImage | null;
  heroCaption: string;
  eyebrow: string;
  dek: string;
  author: { name: string; role: string; minutes: number | null; avatar: EmailImage | null } | null;
  quote: { text: string; by: string } | null;
  pair: EmailImage[];
  pairCaption: string;
  closing: string[];
  story: { href: string } | null;
  more: { image: EmailImage | null; title: string; text: string; href: string }[];
}

const BODY = font(18, 31, `color:${C.serifInk};`, SERIF);

/** The first letter of the essay, set as a drop cap where the first paragraph opens with plain text. */
export function withDropCap(html: string): string {
  const match = /^(\s*<p style="[^"]*">)([A-Za-z\u00C0-\u024F])/.exec(html);
  if (!match) return html;
  const cap = `<span style="float:left;${font(64, 54, `font-weight:800;color:${C.brand};padding:4px 10px 0 0;`)}">${match[2]}</span>`;
  return `${match[1]}${cap}${html.slice(match[0].length)}`;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function renderFieldNotesEmail(issue: TemplateIssue, view: FieldNotesView, frame: EmailFrame): RenderedIssueEmail {
  const rows: string[] = [];
  rows.push(
    masthead(
      frame.siteOrigin,
      titleRow("Field Notes", "Long reads from the craft ecosystem", view.issueNumber ? `No. ${view.issueNumber}` : "", view.dateline)
    )
  );

  if (view.hero) {
    rows.push(
      row(`${picture(view.hero, { radius: 4, className: "cxa-img", ...FIELD_NOTES_HERO })}${view.heroCaption ? `${spacer(10)}${caption(view.heroCaption)}` : ""}`, "32px 32px 0 32px")
    );
  }

  const author = view.author;
  const byline = author
    ? (() => {
        const avatar = author.avatar
          ? picture(author.avatar, { radius: 20, ...FIELD_NOTES_AVATAR })
          : `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td width="36" height="36" align="center" valign="middle" bgcolor="${C.p100}" style="width:36px;height:36px;border-radius:50%;border:2px solid ${C.g300};background-color:${C.p100};${font(13, 16, `font-weight:800;color:${C.p950};`)}">${esc(initials(author.name))}</td></tr></table>`;
        const parts = [author.role, author.minutes ? `${author.minutes} min read` : ""].filter(Boolean).map(esc);
        return `${spacer(18)}${table(
          `<tr><td width="40" valign="middle" style="width:40px;">${avatar}</td><td width="12" style="width:12px;font-size:1px;">&nbsp;</td><td valign="middle"><p style="margin:0;${font(13, 19, `color:${C.muted};`)}"><span style="font-weight:800;color:${C.p950};">${esc(author.name)}</span>${parts.length > 0 ? ` &middot; ${parts.join(" &middot; ")}` : ""}</p></td></tr>`
        )}`;
      })()
    : "";

  rows.push(
    row(
      `${view.eyebrow ? `${eyebrow(view.eyebrow)}${spacer(14)}` : ""}${headline(issue.title, 40, 46, "cxa-h1")}${view.dek ? `${spacer(14)}${dek(view.dek, 20, 30)}` : ""}${byline}`,
      view.hero ? "28px 32px 0 32px" : "32px 32px 0 32px"
    )
  );
  rows.push(row(stitchRule(), "26px 32px 0 32px"));
  rows.push(row(withDropCap(issue.bodyHtml), "26px 32px 0 32px"));

  if (view.quote) {
    rows.push(
      row(
        table(
          `<tr><td bgcolor="${C.p950}" style="padding:30px 30px 28px 30px;border-radius:14px;background-color:${C.p950};"><p aria-hidden="true" style="margin:0;${font(64, 40, `font-weight:600;color:${C.g300};`, SERIF)}">&ldquo;</p>${spacer(10)}<p style="margin:0;${font(25, 36, "font-style:italic;font-weight:500;color:#ffffff;", SERIF)}">${esc(view.quote.text)}</p>${
            view.quote.by ? `${spacer(10)}<p style="margin:0;${font(12, 18, `font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${C.g300};`)}">${esc(view.quote.by)}</p>` : ""
          }</td></tr>`
        ),
        "16px 32px 32px 32px"
      )
    );
  }

  if (view.pair.length > 0) {
    const [first, second] = view.pair;
    const pictures = second
      ? table(
          `<tr><td width="${FIELD_NOTES_PAIR.width}" valign="top" style="width:${FIELD_NOTES_PAIR.width}px;">${picture(first!, { radius: 4, className: "cxa-img", ...FIELD_NOTES_PAIR })}</td><td width="12" style="width:12px;font-size:1px;">&nbsp;</td><td width="${FIELD_NOTES_PAIR.width}" valign="top" style="width:${FIELD_NOTES_PAIR.width}px;">${picture(second, { radius: 4, className: "cxa-img", ...FIELD_NOTES_PAIR })}</td></tr>`
        )
      : picture(first!, { radius: 4, className: "cxa-img" });
    rows.push(row(`${pictures}${view.pairCaption ? `${spacer(10)}${caption(view.pairCaption)}` : ""}`, view.quote ? "0 32px" : "32px 32px 0 32px"));
  }

  if (view.closing.length > 0) {
    rows.push(row(view.closing.map((text) => `<p style="margin:0 0 18px 0;${BODY}">${esc(text)}</p>`).join(""), "26px 32px 0 32px"));
  }

  if (view.story) rows.push(row(button("Continue reading", view.story.href), "10px 32px 34px 32px"));
  else rows.push(row(spacer(34)));

  if (view.more.length > 0) {
    const items = view.more.map((item) => {
      const text = `${subhead(esc(item.title), 18, 24)}${item.text ? `${spacer(4)}${para(esc(item.text), 14, 21)}` : ""}`;
      return table(
        `<tr><td style="padding:14px 0;border-top:1px solid ${C.line};"><a href="${attr(item.href)}" style="text-decoration:none;">${table(
          `<tr>${item.image ? `<td width="${FIELD_NOTES_MORE.width}" valign="middle" style="width:${FIELD_NOTES_MORE.width}px;">${picture(item.image, { radius: 10, ...FIELD_NOTES_MORE })}</td><td width="18" style="width:18px;font-size:1px;">&nbsp;</td>` : ""}<td valign="middle">${text}</td></tr>`
        )}</a></td></tr>`
      );
    });
    rows.push(row(`${sectionHeading("Also from the field")}${spacer(14)}${items.join("")}`, "0 32px 32px 32px"));
  }

  const html = emailDocument({ issue, frame, ground: C.paperGround, card: C.paper, rows: rows.join("\n") });

  const text = new PlainText()
    .add(`FIELD NOTES${view.issueNumber ? ` · No. ${view.issueNumber}` : ""}${view.dateline ? ` · ${view.dateline}` : ""}`, "Long reads from the craft ecosystem")
    .add(view.eyebrow ? view.eyebrow.toUpperCase() : null, issue.title, view.dek)
    .add(author ? [author.name, author.role, author.minutes ? `${author.minutes} min read` : ""].filter(Boolean).join(" · ") : null)
    .add(view.heroCaption)
    .add(issue.bodyText)
    .add(view.quote ? `“${view.quote.text}”` : null, view.quote?.by ? `— ${view.quote.by}` : null)
    .add(view.pairCaption)
    .add(...view.closing)
    .link("Continue reading", view.story?.href);
  if (view.more.length > 0) {
    text.heading("Also from the field");
    for (const item of view.more) text.add(item.title, item.text, item.href);
  }

  return rendered(html, plainDocument(frame, text));
}
