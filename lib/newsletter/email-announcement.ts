import type { RenderedIssueEmail } from "@/lib/newsletter/email-layout";
import {
  C,
  attr,
  bleed,
  button,
  emailDocument,
  esc,
  eyebrow,
  font,
  masthead,
  para,
  picture,
  PlainText,
  plainDocument,
  rendered,
  row,
  sectionHeading,
  spacer,
  table,
  textLink,
  type EmailFrame,
  type EmailImage,
  type EmailLink,
  type TemplateIssue
} from "@/lib/newsletter/email-kit";

export const ANNOUNCEMENT_PICTURE = { width: 296, height: 210 } as const;
/** The picture band when only one picture is chosen. */
export const ANNOUNCEMENT_PICTURE_SINGLE = { width: 600, height: 300 } as const;

export interface AnnouncementView {
  eyebrow: string;
  applyBy: string;
  resultsOn: string;
  pictures: EmailImage[];
  lead: string;
  checklist: string[];
  dates: { label: string; value: string }[];
  apply: EmailLink | null;
  fullCall: EmailLink | null;
  contactEmail: string | null;
  questions: string;
}

function checkLine(text: string): string {
  return table(
    `<tr><td width="22" valign="top" style="width:22px;padding-top:1px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td width="22" height="22" align="center" valign="middle" bgcolor="${C.brand}" style="width:22px;height:22px;border-radius:50%;background-color:${C.brand};${font(13, 22, "font-weight:800;color:#ffffff;")}">&#10003;</td></tr></table></td><td width="12" style="width:12px;font-size:1px;">&nbsp;</td><td valign="top" style="${font(15, 24, `color:${C.p950};`)}">${esc(text)}</td></tr>`
  );
}

export function renderAnnouncementEmail(issue: TemplateIssue, view: AnnouncementView, frame: EmailFrame): RenderedIssueEmail {
  const rows: string[] = [];
  rows.push(
    masthead(
      frame.siteOrigin,
      `${eyebrow(view.eyebrow || "Announcement", C.g300)}${spacer(12)}<h1 class="cxa-h1" style="margin:0;${font(40, 46, "font-weight:800;letter-spacing:-0.03em;color:#ffffff;text-wrap:balance;")}">${esc(issue.title)}</h1>`
    )
  );

  if (view.applyBy || view.resultsOn) {
    rows.push(
      row(
        table(
          `<tr><td valign="middle" class="cxa-stack" style="${font(13, 20, `font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:${C.p950};`)}">${view.applyBy ? `Apply by ${esc(view.applyBy)}` : ""}</td><td valign="middle" align="right" class="cxa-stack cxa-left" style="${font(13, 20, `font-weight:700;color:${C.p950};`)}">${view.resultsOn ? `Results on ${esc(view.resultsOn)}` : ""}</td></tr>`
        ),
        "14px 32px",
        C.g300
      )
    );
  }

  if (view.pictures.length > 0) {
    const [first, second] = view.pictures;
    rows.push(
      bleed(
        second
          ? table(
              `<tr><td width="${ANNOUNCEMENT_PICTURE.width}" valign="top" style="width:${ANNOUNCEMENT_PICTURE.width}px;">${picture(first!, { className: "cxa-img", ...ANNOUNCEMENT_PICTURE })}</td><td width="8" style="width:8px;font-size:1px;">&nbsp;</td><td width="${ANNOUNCEMENT_PICTURE.width}" valign="top" style="width:${ANNOUNCEMENT_PICTURE.width}px;">${picture(second, { className: "cxa-img", ...ANNOUNCEMENT_PICTURE })}</td></tr>`
            )
          : picture(first!, { className: "cxa-img" })
      )
    );
  }

  if (view.lead || issue.bodyHtml) {
    rows.push(
      row(
        `${view.lead ? `<p style="margin:0;${font(21, 31, `font-weight:700;letter-spacing:-0.01em;color:${C.p950};`)}">${esc(view.lead)}</p>` : ""}${issue.bodyHtml ? `${view.lead ? spacer(16) : ""}${issue.bodyHtml}` : ""}`,
        "32px 32px 0 32px"
      )
    );
  }

  if (view.checklist.length > 0) {
    rows.push(
      row(`${sectionHeading("Who can apply")}${view.checklist.map((line) => `${spacer(14)}${checkLine(line)}`).join("")}`, issue.bodyHtml ? "14px 32px 0 32px" : "30px 32px 0 32px")
    );
  }

  if (view.dates.length > 0) {
    const cells = view.dates.map((date, index) => {
      const border = index === 0 ? "" : `border-left:1px solid ${C.bandLine};`;
      return `<td width="${Math.floor(100 / view.dates.length)}%" valign="top" style="${border}padding:18px 20px;"><p style="margin:0;${font(11, 16, `font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${C.g300};`)}">${esc(date.label)}</p>${spacer(4)}<p style="margin:0;${font(19, 25, "font-weight:800;color:#ffffff;")}">${esc(date.value)}</p></td>`;
    });
    rows.push(
      row(
        table(`<tr>${cells.join("")}</tr>`, `background-color:${C.p950};border-radius:14px;border-collapse:separate;`, ` bgcolor="${C.p950}"`),
        "30px 32px 0 32px"
      )
    );
  }

  if (view.apply || view.fullCall) {
    rows.push(
      row(
        `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>${view.apply ? `<td valign="middle">${button(view.apply.label, view.apply.href)}</td>` : ""}${
          view.fullCall ? `<td valign="middle" style="padding-left:${view.apply ? 20 : 0}px;">${textLink(view.fullCall.label, view.fullCall.href, 15)}</td>` : ""
        }</tr></table>`,
        "30px 32px 0 32px"
      )
    );
  }

  const questions = view.contactEmail
    ? `Questions? Write to <a href="mailto:${attr(view.contactEmail)}" style="color:${C.brand};font-weight:800;">${esc(view.contactEmail)}</a>.${view.questions ? ` ${esc(view.questions)}` : ""}`
    : view.questions
      ? esc(view.questions)
      : "";
  rows.push(row(questions ? para(questions, 14, 22, C.muted) : "", questions ? "24px 32px 34px 32px" : "34px 32px 0 32px"));

  const html = emailDocument({ issue, frame, rows: rows.join("\n") });

  const text = new PlainText()
    .add((view.eyebrow || "Announcement").toUpperCase(), issue.title)
    .add(view.applyBy ? `Apply by ${view.applyBy}` : null, view.resultsOn ? `Results on ${view.resultsOn}` : null)
    .add(view.lead)
    .add(issue.bodyText);
  if (view.checklist.length > 0) text.heading("Who can apply").add(...view.checklist.map((line) => `- ${line}`));
  text.add(...view.dates.map((date) => `${date.label}: ${date.value}`));
  if (view.apply) text.link(view.apply.label, view.apply.href);
  if (view.fullCall) text.link(view.fullCall.label, view.fullCall.href);
  text.add(view.contactEmail ? `Questions? Write to ${view.contactEmail}.${view.questions ? ` ${view.questions}` : ""}` : view.questions);

  return rendered(html, plainDocument(frame, text));
}
