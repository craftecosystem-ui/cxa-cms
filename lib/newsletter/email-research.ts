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
  masthead,
  para,
  PlainText,
  plainDocument,
  rendered,
  row,
  sectionHeading,
  spacer,
  table,
  textLink,
  titleRow,
  type EmailFrame,
  type EmailLink,
  type TemplateIssue
} from "@/lib/newsletter/email-kit";

export interface PaperLine {
  kind: string;
  title: string;
  authors: string;
  finding: string;
  href: string;
  linkLabel: string;
  doiHref: string | null;
}

export interface ResearchView {
  period: string;
  year: string;
  intro: string;
  papers: PaperLine[];
  openData: { title: string; text: string; cta: EmailLink | null } | null;
  talks: { date: string; text: string }[];
  lab: string[];
  allHref: string;
}

function paperBlock(paper: PaperLine, index: number, last: boolean): string {
  const border = last ? "" : `border-bottom:2px dashed ${C.stitch};`;
  const number = String(index + 1).padStart(2, "0");
  const links = `${textLink(paper.linkLabel, paper.href, 13)}${
    paper.doiHref
      ? ` <span style="color:${C.muted};">&middot;</span> <a href="${attr(paper.doiHref)}" style="${font(13, 20, `color:${C.muted};text-decoration:underline;`)}">DOI</a>`
      : ""
  }`;
  return `<tr><td style="padding:24px 0;${border}">${table(
    `<tr><td width="44" valign="top" style="width:44px;${font(30, 32, `font-weight:800;letter-spacing:-0.03em;color:${C.brand};`)}">${number}</td><td width="18" style="width:18px;font-size:1px;">&nbsp;</td><td valign="top">` +
      `${paper.kind ? `<p style="margin:0;${font(11, 16, `font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${C.muted};`)}">${esc(paper.kind)}</p>${spacer(7)}` : ""}` +
      `<a href="${attr(paper.href)}" style="${font(20, 27, `font-weight:800;letter-spacing:-0.01em;color:${C.p950};text-decoration:none;`)}">${esc(paper.title)}</a>` +
      `${paper.authors ? `${spacer(7)}<p style="margin:0;${font(13, 19, `color:${C.muted};`)}">${esc(paper.authors)}</p>` : ""}` +
      `${paper.finding ? `${spacer(7)}${dek(paper.finding, 16, 25)}` : ""}` +
      `${spacer(7)}<p style="margin:0;${font(13, 20, "")}">${links}</p></td></tr>`
  )}</td></tr>`;
}

function listColumn(heading: string, lines: string[]): string {
  return `${sectionHeading(heading)}${lines.map((line) => `${spacer(12)}${para(line, 14, 21)}`).join("")}`;
}

export function renderResearchEmail(issue: TemplateIssue, view: ResearchView, frame: EmailFrame): RenderedIssueEmail {
  const rows: string[] = [];
  rows.push(masthead(frame.siteOrigin, titleRow("Research Digest", "Papers, data and talks from the Centre", view.period, view.year, 50)));

  if (view.intro) rows.push(row(dek(view.intro, 19, 29), "28px 32px 4px 32px"));
  if (view.papers.length > 0) {
    rows.push(row(table(view.papers.map((paper, index) => paperBlock(paper, index, index === view.papers.length - 1)).join("")), view.intro ? "6px 32px 0 32px" : "10px 32px 0 32px"));
  }

  if (view.openData) {
    const data = view.openData;
    rows.push(
      row(
        table(
          `<tr><td bgcolor="${C.p950}" style="padding:28px;border-radius:14px;background-color:${C.p950};">${eyebrow("Open data", C.g300)}${spacer(10)}<p style="margin:0;${font(24, 31, "font-weight:800;letter-spacing:-0.02em;color:#ffffff;")}">${esc(data.title)}</p>${
            data.text ? `${spacer(10)}${para(esc(data.text), 14, 22, C.p200)}` : ""
          }${data.cta ? `${spacer(18)}${button(data.cta.label, data.cta.href, "gold")}` : ""}</td></tr>`
        ),
        "10px 32px 0 32px"
      )
    );
  }

  const talks = view.talks.map((talk) => (talk.date ? `<span style="font-weight:800;color:${C.p950};">${esc(talk.date)}</span> &middot; ${esc(talk.text)}` : esc(talk.text)));
  const lab = view.lab.map(esc);
  if (talks.length > 0 || lab.length > 0) {
    const cells =
      talks.length > 0 && lab.length > 0
        ? `<td width="254" valign="top" class="cxa-stack" style="width:254px;">${listColumn("Talks and posters", talks)}</td><td width="28" class="cxa-hide" style="width:28px;font-size:1px;">&nbsp;</td><td width="254" valign="top" class="cxa-stack cxa-gap-top" style="width:254px;">${listColumn("In the lab", lab)}</td>`
        : `<td valign="top">${talks.length > 0 ? listColumn("Talks and posters", talks) : listColumn("In the lab", lab)}</td>`;
    rows.push(row(table(`<tr>${cells}</tr>`), "32px 32px 0 32px"));
  }

  rows.push(row(textLink("All publications from the Centre", view.allHref, 15), "30px 32px 34px 32px"));

  const html = emailDocument({ issue, frame, rows: rows.join("\n") });

  const text = new PlainText()
    .add(`RESEARCH DIGEST${view.period ? ` · ${view.period}` : ""}${view.year ? ` ${view.year}` : ""}`, "Papers, data and talks from the Centre")
    .add(view.intro);
  view.papers.forEach((paper, index) => {
    text.add(
      `${String(index + 1).padStart(2, "0")}. ${paper.title}`,
      paper.kind,
      paper.authors,
      paper.finding,
      `${paper.linkLabel}: ${paper.href}`,
      paper.doiHref ? `DOI: ${paper.doiHref}` : null
    );
  });
  if (view.openData) {
    text.heading("Open data").add(view.openData.title, view.openData.text);
    if (view.openData.cta) text.link(view.openData.cta.label, view.openData.cta.href);
  }
  if (view.talks.length > 0) {
    text.heading("Talks and posters");
    text.add(...view.talks.map((talk) => (talk.date ? `${talk.date} · ${talk.text}` : talk.text)));
  }
  if (view.lab.length > 0) text.heading("In the lab").add(...view.lab);
  text.link("All publications from the Centre", view.allHref);

  return rendered(html, plainDocument(frame, text));
}
