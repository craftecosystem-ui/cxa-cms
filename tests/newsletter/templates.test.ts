import "./setup";

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { renderAnnouncementEmail } from "@/lib/newsletter/email-announcement";
import { renderDispatchEmail } from "@/lib/newsletter/email-dispatch";
import { renderFieldNotesEmail } from "@/lib/newsletter/email-field-notes";
import { renderInvitationEmail } from "@/lib/newsletter/email-invitation";
import type { EmailFrame, EmailImage, TemplateIssue } from "@/lib/newsletter/email-kit";
import { renderIssueEmail, UNSUBSCRIBE_PLACEHOLDER, type RenderedIssueEmail } from "@/lib/newsletter/email-layout";
import { renderResearchEmail } from "@/lib/newsletter/email-research";
import { renderSpotlightEmail } from "@/lib/newsletter/email-spotlight";

const SITE = "https://cxa.example.org";

const frame: EmailFrame = {
  siteOrigin: SITE,
  isTest: false,
  year: 2027,
  footer: {
    addressLines: ["ABIF Building", "IIT Kharagpur"],
    email: "centre@example.org",
    explore: [{ label: "Craft Explorer", href: `${SITE}/craft-explorer` }],
    follow: [{ label: "Instagram", href: "https://www.instagram.com/example" }],
    accessibilityHref: `${SITE}/accessibility`,
    creditsHref: `${SITE}/credits`,
    aboutHref: `${SITE}/newsletter`
  }
};

const issue: TemplateIssue = {
  title: "The thread that tells the story",
  preheader: "Scenes from village life, in running stitch.",
  bodyHtml: "<p>Body.</p>",
  bodyText: "Body."
};

const picture = (width: number, height: number): EmailImage => ({ src: `${SITE}/media/a.jpg`, width, height, alt: "A printer at work" });
const link = { label: "Open", href: `${SITE}/news/a` };

const designs: Record<string, () => RenderedIssueEmail> = {
  CLASSIC: () => renderIssueEmail({ ...issue, siteName: "Centre of Excellence", siteOrigin: SITE }),
  DISPATCH: () =>
    renderDispatchEmail(issue, {
      issueNumber: "12",
      dateline: "January 2027",
      pictures: [picture(352, 288), picture(240, 140), picture(240, 140)],
      lead: { eyebrow: "Lead story", dek: "Dek.", summary: "Summary.", href: link.href, buttonLabel: "Read the story" },
      stats: [{ value: "1,240", label: "new records" }],
      stories: [{ image: picture(168, 128), eyebrow: "Research", title: "Story", text: "Text.", href: link.href }],
      events: [{ month: "JAN", day: "14", title: "Seminar", where: "15:00 IST · Online", primary: link, calendarHref: `${SITE}/events/calendar.ics?event=a` }],
      crafts: [{ image: picture(125, 100), label: "Textile", href: `${SITE}/craft-explorer/a` }]
    }, frame),
  FIELD_NOTES: () =>
    renderFieldNotesEmail(issue, {
      issueNumber: "4",
      dateline: "January 2027",
      hero: picture(536, 400),
      heroCaption: "Caption",
      eyebrow: "Field notes",
      dek: "Dek.",
      author: { name: "A Writer", role: "Field researcher", minutes: 8, avatar: null },
      quote: { text: "A quote.", by: "A printer" },
      pair: [picture(262, 200), picture(262, 200)],
      pairCaption: "Pair",
      closing: ["Closing."],
      story: { href: link.href },
      more: [{ image: picture(96, 96), title: "More", text: "Text.", href: link.href }]
    }, frame),
  SPOTLIGHT: () =>
    renderSpotlightEmail(issue, {
      issueNumber: "3",
      dateline: "January 2027",
      pictures: [picture(352, 300)],
      eyebrow: "This month's craft",
      dek: "Dek.",
      facts: [{ label: "Region", value: "Rajasthan" }],
      stats: [{ value: "86", label: "recordings" }],
      cta: link,
      archive: [{ image: picture(170, 120), label: "Archive", href: null }],
      related: [{ image: picture(260, 150), title: "Paper crafts", text: "Text.", href: link.href }]
    }, frame),
  INVITATION: () =>
    renderInvitationEmail(issue, {
      eyebrow: "",
      bigDate: "14 January",
      whenLine: "Thursday · 15:00 to 17:00 IST · Online",
      banner: picture(600, 199),
      intro: "Join us.",
      details: [{ label: "Date", value: "Thursday 14 January 2027" }],
      speakers: [{ name: "A Speaker", role: "Professor", photo: null }],
      programme: [{ time: "15:00", what: "Welcome" }],
      register: link,
      calendarHref: `${SITE}/events/calendar.ics?event=a`,
      note: "Seats are limited."
    }, frame),
  RESEARCH: () =>
    renderResearchEmail(issue, {
      period: "Winter",
      year: "2027",
      intro: "Intro.",
      papers: [{ kind: "Journal article", title: "Paper", authors: "A, B", finding: "Finding.", href: link.href, linkLabel: "Read the paper", doiHref: "https://doi.org/10.1/x" }],
      openData: { title: "Data", text: "Text.", cta: link },
      talks: [{ date: "12 Feb", text: "Talk" }],
      lab: ["News"],
      allHref: `${SITE}/publications`
    }, frame),
  ANNOUNCEMENT: () =>
    renderAnnouncementEmail(issue, {
      eyebrow: "Announcement",
      applyBy: "15 February 2027",
      resultsOn: "1 March 2027",
      pictures: [picture(296, 210), picture(296, 210)],
      lead: "The Centre invites applications.",
      checklist: ["A condition"],
      dates: [{ label: "Closes", value: "15 February 2027" }],
      apply: link,
      fullCall: link,
      contactEmail: "centre@example.org",
      questions: ""
    }, frame)
};

describe("newsletter templates", () => {
  for (const [name, render] of Object.entries(designs)) {
    it(`${name} carries the unsubscribe placeholder in both parts and has a plain-text part`, () => {
      const { html, text } = render();
      assert.ok(html.includes(UNSUBSCRIBE_PLACEHOLDER), "the HTML part has no unsubscribe link");
      assert.ok(text.trim().length > 0, "there is no plain-text part");
      assert.ok(text.includes(UNSUBSCRIBE_PLACEHOLDER), "the plain-text part has no unsubscribe link");
    });
  }
});
