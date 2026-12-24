import type { RenderedIssueEmail } from "@/lib/newsletter/email-layout";
import {
  C,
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

export const INVITATION_BANNER = { width: 600, height: 199 } as const;
export const INVITATION_SPEAKER = { width: 72, height: 72 } as const;

export interface InvitationView {
  eyebrow: string;
  bigDate: string;
  whenLine: string;
  banner: EmailImage | null;
  intro: string;
  details: { label: string; value: string }[];
  speakers: { name: string; role: string; photo: EmailImage | null }[];
  programme: { time: string; what: string }[];
  register: EmailLink | null;
  calendarHref: string | null;
  note: string;
}

function speakerCell(speaker: InvitationView["speakers"][number]): string {
  const photo = speaker.photo
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td style="border:2px solid ${C.g300};border-radius:50%;">${picture(speaker.photo, { radius: 36, width: 68, height: 68 })}</td></tr></table>`
    : `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td width="68" height="68" align="center" valign="middle" bgcolor="${C.p100}" style="width:68px;height:68px;border-radius:50%;border:2px solid ${C.g300};background-color:${C.p100};${font(18, 22, `font-weight:800;color:${C.p950};`)}">${esc(
        speaker.name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0]!.toUpperCase())
          .join("")
      )}</td></tr></table>`;
  return table(
    `<tr><td width="72" valign="middle" style="width:72px;">${photo}</td><td width="14" style="width:14px;font-size:1px;">&nbsp;</td><td valign="middle"><p style="margin:0;${font(16, 22, `font-weight:800;color:${C.p950};`)}">${esc(speaker.name)}</p>${
      speaker.role ? `${spacer(2)}<p style="margin:0;${font(13, 19, `color:${C.muted};`)}">${esc(speaker.role)}</p>` : ""
    }</td></tr>`
  );
}

export function renderInvitationEmail(issue: TemplateIssue, view: InvitationView, frame: EmailFrame): RenderedIssueEmail {
  const rows: string[] = [];
  const title =
    `${eyebrow(view.eyebrow || "You are invited", C.g300)}${spacer(8)}` +
    `${view.bigDate ? `<p class="cxa-xl" style="margin:0;${font(66, 68, "font-weight:800;letter-spacing:-0.04em;color:#ffffff;")}">${esc(view.bigDate)}</p>${spacer(8)}` : ""}` +
    `${view.whenLine ? `<p style="margin:0;${font(15, 22, `font-weight:600;color:${C.p200};`)}">${esc(view.whenLine)}</p>${spacer(18)}` : ""}` +
    `<h1 style="margin:0;${font(28, 35, "font-weight:800;letter-spacing:-0.02em;color:#ffffff;")}">${esc(issue.title)}</h1>`;
  rows.push(masthead(frame.siteOrigin, title));

  if (view.banner) rows.push(bleed(picture(view.banner, { className: "cxa-img", ...INVITATION_BANNER })));

  const intro = issue.bodyHtml || (view.intro ? para(esc(view.intro), 17, 28) : "");
  if (intro) rows.push(row(intro, "30px 32px 0 32px"));

  if (view.details.length > 0) {
    const lines = view.details.map((detail, index) => {
      const border = index === view.details.length - 1 ? "" : `border-bottom:1px solid ${C.line};`;
      return `<tr><td width="120" valign="top" style="width:120px;padding:13px 0;${border}${font(12, 22, `font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:${C.muted};`)}">${esc(detail.label)}</td><td valign="top" style="padding:13px 0;${border}${font(15, 22, `font-weight:600;color:${C.p950};`)}">${esc(detail.value)}</td></tr>`;
    });
    rows.push(row(table(lines.join(""), `border-top:2px solid ${C.p950};`), intro ? "26px 32px 0 32px" : "30px 32px 0 32px"));
  }

  if (view.speakers.length > 0) {
    const pairs: string[] = [];
    for (let index = 0; index < view.speakers.length; index += 2) {
      const first = view.speakers[index]!;
      const second = view.speakers[index + 1];
      pairs.push(
        `${index > 0 ? spacer(18) : ""}${table(
          `<tr><td width="259" valign="top" class="cxa-stack" style="width:259px;">${speakerCell(first)}</td><td width="18" class="cxa-hide" style="width:18px;font-size:1px;">&nbsp;</td><td width="259" valign="top" class="cxa-stack cxa-gap-top" style="width:259px;">${second ? speakerCell(second) : "&nbsp;"}</td></tr>`
        )}`
      );
    }
    rows.push(row(`${sectionHeading(view.speakers.length === 1 ? "Speaker" : "Speakers")}${spacer(18)}${pairs.join("")}`, "32px 32px 0 32px"));
  }

  if (view.programme.length > 0) {
    const slots = view.programme.map((slot, index) => {
      const border = index === view.programme.length - 1 ? "" : `border-bottom:1px dashed ${C.stitch};`;
      return `<tr><td width="76" valign="top" style="width:76px;padding:10px 16px 10px 0;${border}${font(14, 22, `font-weight:800;color:${C.brand};`)}">${esc(slot.time)}</td><td valign="top" style="padding:10px 0;${border}${font(15, 22, `color:${C.p950};`)}">${esc(slot.what)}</td></tr>`;
    });
    rows.push(row(`${sectionHeading("Programme")}${spacer(12)}${table(slots.join(""))}`, "32px 32px 0 32px"));
  }

  if (view.register || view.calendarHref || view.note) {
    const actions = [
      view.register ? `<td valign="middle" class="cxa-stack">${button(view.register.label, view.register.href)}</td>` : "",
      view.calendarHref
        ? `<td valign="middle" class="cxa-stack cxa-gap-top" style="padding-left:${view.register ? 20 : 0}px;">${textLink("Add to calendar", view.calendarHref, 15)}</td>`
        : ""
    ].join("");
    rows.push(
      row(
        table(
          `<tr><td bgcolor="${C.p50}" style="padding:24px;border-radius:14px;background-color:${C.p50};">${
            actions ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>${actions}</tr></table>` : ""
          }${view.note ? `${actions ? spacer(14) : ""}${para(esc(view.note), 13, 20, C.muted)}` : ""}</td></tr>`
        ),
        "30px 32px 34px 32px"
      )
    );
  } else {
    rows.push(row(spacer(34)));
  }

  const html = emailDocument({ issue, frame, rows: rows.join("\n") });

  const text = new PlainText()
    .add((view.eyebrow || "You are invited").toUpperCase(), view.bigDate, view.whenLine)
    .add(issue.title)
    .add(issue.bodyText || view.intro)
    .add(...view.details.map((detail) => `${detail.label}: ${detail.value}`));
  if (view.speakers.length > 0) {
    text.heading(view.speakers.length === 1 ? "Speaker" : "Speakers");
    text.add(...view.speakers.map((speaker) => (speaker.role ? `${speaker.name}, ${speaker.role}` : speaker.name)));
  }
  if (view.programme.length > 0) {
    text.heading("Programme");
    text.add(...view.programme.map((slot) => `${slot.time}  ${slot.what}`));
  }
  if (view.register) text.link(view.register.label, view.register.href);
  text.link("Add to calendar", view.calendarHref);
  text.add(view.note);

  return rendered(html, plainDocument(frame, text));
}
