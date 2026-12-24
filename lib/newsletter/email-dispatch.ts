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
  stitchRule,
  subhead,
  table,
  textLink,
  titleRow,
  type EmailFrame,
  type EmailImage,
  type EmailLink,
  type TemplateIssue
} from "@/lib/newsletter/email-kit";

export const DISPATCH_MOSAIC = { bigWidth: 352, height: 288 } as const;
export const DISPATCH_STORY_IMAGE = { width: 168, height: 128 } as const;
export const DISPATCH_CRAFT_IMAGE = { width: 125, height: 100 } as const;

export interface StoryCard {
  image: EmailImage | null;
  eyebrow: string;
  title: string;
  text: string;
  href: string;
}

export interface EventLine {
  month: string;
  day: string;
  title: string;
  where: string;
  primary: EmailLink;
  calendarHref: string;
}

export interface CraftTile {
  image: EmailImage | null;
  label: string;
  href: string;
}

export interface DispatchView {
  issueNumber: string;
  dateline: string;
  pictures: EmailImage[];
  lead: { eyebrow: string; dek: string; summary: string; href: string; buttonLabel: string } | null;
  stats: { value: string; label: string }[];
  stories: StoryCard[];
  events: EventLine[];
  crafts: CraftTile[];
}

export function storyItem(story: StoryCard, image: { width: number; height: number }, gap = 20): string {
  const text =
    `${story.eyebrow ? `${eyebrow(story.eyebrow)}${spacer(6)}` : ""}${subhead(esc(story.title))}` +
    `${story.text ? `${spacer(6)}${para(esc(story.text), 14, 22)}` : ""}${spacer(6)}${textLink("Read more", story.href)}`;
  if (!story.image) return table(`<tr><td valign="top">${text}</td></tr>`);
  return table(
    `<tr><td width="${image.width}" valign="top" class="cxa-thumb-cell" style="width:${image.width}px;"><a href="${attr(story.href)}">${picture(story.image, { radius: 10, className: "cxa-thumb", ...image })}</a></td><td width="${gap}" style="width:${gap}px;font-size:1px;">&nbsp;</td><td valign="top" style="padding-top:2px;">${text}</td></tr>`
  );
}

export function eventItem(event: EventLine): string {
  const tile = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td width="64" height="70" align="center" valign="middle" bgcolor="${C.p950}" style="width:64px;height:70px;border-radius:10px;background-color:${C.p950};"><p style="margin:0;${font(11, 14, `font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:${C.g300};`)}">${esc(event.month)}</p>${spacer(2)}<p style="margin:0;${font(26, 28, "font-weight:800;color:#ffffff;")}">${esc(event.day)}</p></td></tr></table>`;
  return table(
    `<tr><td style="padding:14px 0;border-top:1px solid ${C.line};">${table(
      `<tr><td width="64" valign="middle" style="width:64px;">${tile}</td><td width="18" style="width:18px;font-size:1px;">&nbsp;</td><td valign="middle">${table(
        `<tr><td valign="middle" class="cxa-stack"><p style="margin:0;${font(16, 22, `font-weight:800;color:${C.p950};`)}">${esc(event.title)}</p>${spacer(3)}<p style="margin:0;${font(14, 20, `color:${C.muted};`)}">${esc(event.where)}</p></td>` +
          `<td valign="middle" align="right" class="cxa-stack cxa-left cxa-gap-top" style="padding-left:16px;white-space:nowrap;">${textLink(event.primary.label, event.primary.href)}${spacer(4)}<a href="${attr(event.calendarHref)}" style="${font(13, 18, `color:${C.muted};text-decoration:underline;`)}">Add to calendar</a></td></tr>`
      )}</td></tr>`
    )}</td></tr>`
  );
}

function craftTiles(crafts: readonly CraftTile[]): string {
  const cells = crafts.map(
    (craft) =>
      `<td width="${DISPATCH_CRAFT_IMAGE.width}" valign="top" style="width:${DISPATCH_CRAFT_IMAGE.width}px;">${
        craft.image ? `<a href="${attr(craft.href)}">${picture(craft.image, { radius: 10, className: "cxa-img", ...DISPATCH_CRAFT_IMAGE })}</a>${spacer(10)}` : ""
      }<a href="${attr(craft.href)}" style="${font(14, 18, `font-weight:800;color:${C.p950};text-decoration:none;`)}">${esc(craft.label)}</a></td>`
  );
  return table(`<tr>${cells.join(`<td width="12" style="width:12px;font-size:1px;">&nbsp;</td>`)}</tr>`);
}

export function renderDispatchEmail(issue: TemplateIssue, view: DispatchView, frame: EmailFrame): RenderedIssueEmail {
  const rows: string[] = [];
  rows.push(
    masthead(
      frame.siteOrigin,
      titleRow("The Dispatch", "The monthly letter from the Centre", view.issueNumber ? `No. ${view.issueNumber}` : "", view.dateline)
    )
  );
  rows.push(mosaic(view.pictures, DISPATCH_MOSAIC.bigWidth, DISPATCH_MOSAIC.height));

  const lead = view.lead;
  const summary = issue.bodyHtml
    ? `${spacer(14)}${issue.bodyHtml}`
    : lead?.summary
      ? `${spacer(14)}${para(esc(lead.summary))}`
      : "";
  rows.push(
    row(
      `${lead?.eyebrow ? `${eyebrow(lead.eyebrow)}${spacer(14)}` : ""}${headline(issue.title, 36, 42, "cxa-h1")}` +
        `${lead?.dek ? `${spacer(14)}${dek(lead.dek)}` : ""}${summary}` +
        `${lead ? `${spacer(issue.bodyHtml ? 6 : 22)}${button(lead.buttonLabel, lead.href)}` : ""}`,
      "32px 32px 34px 32px"
    )
  );

  if (view.stats.length > 0) rows.push(row(statTiles(view.stats, false)));

  if (view.stories.length > 0) {
    rows.push(
      row(
        `${sectionHeading("In this issue")}${view.stories.map((story) => `${spacer(24)}${storyItem(story, DISPATCH_STORY_IMAGE)}`).join("")}`,
        "34px 32px 32px 32px"
      )
    );
  }

  if (view.events.length > 0) {
    if (view.stories.length > 0) rows.push(row(stitchRule()));
    rows.push(row(`${sectionHeading("Coming up")}${spacer(22)}${view.events.map(eventItem).join(spacer(8))}`, "30px 32px 30px 32px"));
  }

  if (view.crafts.length > 0) {
    rows.push(row(`${sectionHeading("Explore the archive by craft family")}${spacer(18)}${craftTiles(view.crafts)}`, "30px 32px 34px 32px", C.p50));
  }

  const html = emailDocument({ issue, frame, rows: rows.join("\n") });

  const text = new PlainText()
    .add(`THE DISPATCH${view.issueNumber ? ` · No. ${view.issueNumber}` : ""}${view.dateline ? ` · ${view.dateline}` : ""}`, "The monthly letter from the Centre")
    .add(lead?.eyebrow ? lead.eyebrow.toUpperCase() : null, issue.title, lead?.dek)
    .add(issue.bodyText || lead?.summary)
    .link(lead?.buttonLabel ?? "Read the story", lead?.href);
  if (view.stats.length > 0) text.add(...view.stats.map((stat) => `${stat.value} ${stat.label}`));
  if (view.stories.length > 0) {
    text.heading("In this issue");
    for (const story of view.stories) text.add(`${story.eyebrow ? `${story.eyebrow}: ` : ""}${story.title}`, story.text, story.href);
  }
  if (view.events.length > 0) {
    text.heading("Coming up");
    for (const event of view.events) {
      text.add(`${event.day} ${event.month} · ${event.title}`, event.where, `${event.primary.label}: ${event.primary.href}`, `Add to calendar: ${event.calendarHref}`);
    }
  }
  if (view.crafts.length > 0) {
    text.heading("Explore the archive by craft family");
    text.add(...view.crafts.map((craft) => `${craft.label}: ${craft.href}`));
  }

  return rendered(html, plainDocument(frame, text));
}
