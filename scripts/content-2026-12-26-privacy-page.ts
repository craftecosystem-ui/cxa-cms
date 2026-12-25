import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { isDeepStrictEqual } from "node:util";
import type { SectionType } from "../lib/enums";
import { pagePath, pagePublishBlockers, pageRedirectSources, pageSlugConflict } from "../lib/pages";
import { parseSectionData } from "../lib/sections/schema";
import { reindexAll } from "../lib/search/index";
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-privacy-page.ts (operator script)";

const CENTRE = "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform";
const EMAIL = "craftkgp.ai.coe@gmail.com";
const POSTAL = `${CENTRE}, ABIF Building, IIT Kharagpur, Kharagpur, West Bengal 721302, India`;
const LAST_UPDATED = "Last updated 26 December 2026.";

type Outcome = "changed" | "done" | "conflict" | "missing";

interface Mark {
  type: string;
  attrs?: Record<string, unknown>;
}
interface DocNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNode[];
  text?: string;
  marks?: Mark[];
}
type Inline = string | DocNode;

function inline(parts: readonly Inline[]): DocNode[] {
  return parts.map((part) => (typeof part === "string" ? { type: "text", text: part } : part));
}
function link(text: string, href: string): DocNode {
  return {
    type: "text",
    text,
    marks: [{ type: "link", attrs: { rel: null, href, class: null, title: null, target: null } }]
  };
}
function p(...parts: Inline[]): DocNode {
  return { type: "paragraph", attrs: { textAlign: null }, content: inline(parts) };
}
function ul(...items: Inline[][]): DocNode {
  return { type: "bulletList", content: items.map((item) => ({ type: "listItem", content: [p(...item)] })) };
}
function doc(...content: DocNode[]): DocNode {
  return { type: "doc", content };
}

interface WantedSection {
  label: string;
  type: SectionType;
  data: JsonValue;
}

function normalise(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value)) as JsonValue;
}

function section(label: string, type: SectionType, raw: Record<string, unknown>): WantedSection {
  const parsed = parseSectionData(type, raw);
  if (!parsed.ok) throw new Error(`The ${label} block this script writes does not parse: ${parsed.message}`);
  return { label, type, data: normalise(parsed.data) };
}

function passage(label: string, heading: string, ...body: DocNode[]): WantedSection {
  return section(label, "RICH_TEXT", { heading, body: doc(...body) });
}

const PAGE = {
  slug: "privacy",
  title: "Privacy",
  seoDescription:
    "What the Centre's website collects, why, who handles it, how long it is kept and what you can ask."
} as const;

const SECTIONS: readonly WantedSection[] = [
  section("Opening", "HERO", {
    eyebrow: "Privacy",
    headline: "What this site keeps, and why",
    body: `This notice covers aicraft.iitkgp.ac.in, the website of the ${CENTRE} at IIT Kharagpur. It sets out what the site collects, why, who handles it, how long it is kept and what you can ask.`,
    primaryCta: { label: "", href: "" },
    secondaryCta: { label: "", href: "" },
    backgroundKind: "gradient",
    alignment: "left",
    showScrollCue: false
  }),
  passage(
    "In short",
    "In short",
    ul(
      ["Reading the site needs no account, and what you read is not tied to you."],
      ["There is no advertising, no tracking across sites and no outside analytics service."],
      [
        "The site keeps what you give it — an email address for the newsletter, a message, an event registration — and, for security, a record of some of the requests made to it."
      ],
      [
        "None of it is sold. It is shared only with the companies that run the site for the Centre, listed below, and with IIT Kharagpur or the authorities where their rules or the law require it."
      ]
    )
  ),
  passage(
    "The newsletter",
    "The newsletter",
    p(
      "Signing up stores your email address, the language and page you signed up from, the words you agreed to and when, and the internet address and browser you used."
    ),
    p("Nothing is sent until you confirm. You get one email with a link, which works once and expires after 72 hours."),
    p(
      "Every issue has a link that stops them in one click, without signing in. You get one email confirming that you have left."
    ),
    p(
      "The newsletter is sent through Amazon's email service from newsletter@aicraft.iitkgp.ac.in. It carries no tracking images, and its links are not rewritten to count clicks. If mail to an address bounces for good, or is reported as spam, Amazon tells the site and nothing more is sent to it."
    ),
    p(
      "When you leave, your record is kept, marked as left, so that you are not added back by mistake. At present it still holds the details above."
    )
  ),
  passage(
    "Messages and event registrations",
    "Messages and event registrations",
    p(
      "The contact form stores your name, email address and message, any organisation, phone number and subject you add, and the internet address and browser you used. An automatic check scores each message for spam. Messages are read by the Centre's editors in the site's own inbox; the form sends no email."
    ),
    p(
      "Registering for an event stores your name and email address, the organisation, phone number and note the form asks for, and sends you one email confirming it. The Centre uses these to run the event and to issue certificates."
    ),
    p(
      "A note of each message and each registration, with your name, email address, internet address and browser, also goes into the site's activity record, described below."
    ),
    p("If you email the Centre directly, your message is kept in its Gmail inbox, run by Google.")
  ),
  passage(
    "Editors",
    "Editors",
    p(
      "People who edit the site sign in to its studio with a password, or with a Google, Microsoft or Yahoo account. The studio keeps their name, email address and role. A password is stored only as a one-way hash. Two-step sign-in, when turned on, keeps an encrypted secret and hashed recovery codes."
    ),
    p(
      "Signing in with Google, Microsoft or Yahoo gives the site the account's email address and an account number from that company."
    ),
    p(
      "Each sign-in records the internet address and browser used, and is removed seven days after it ends. Every sign-in attempt, and every change an editor makes, also goes into the activity record, with the email address and internet address used."
    ),
    p(
      "When an editor's account is erased, its personal details are cleared and its sign-ins ended. Its entries in the activity record remain."
    )
  ),
  passage(
    "Security records and counts",
    "Security records and counts",
    p(
      "The activity record notes who signed in or changed what, and when, with the internet address and browser used, along with each contact message and event registration. The Centre keeps it so that it can always say who did what. At present nothing in it is deleted."
    ),
    p(
      "The request log notes every request to the studio and to sign-in, and any request to the public site that fails or is refused: the time, the address requested, the result, the internet address and browser, and the account of a signed-in editor. These records are kept for at least 90 days, as IIT Kharagpur's hosting terms require. At present they are not deleted after that, and a copy is archived each night to the site's storage."
    ),
    p(
      "To slow down floods of requests, the site counts requests from each internet address for a short time. For the newsletter form the count is kept in the database under a one-way code, and old counts are cleared each night."
    ),
    p(
      "The site counts views of news articles and downloads of files by day, page and country. The country comes from Vercel, which works it out from your internet address; the address itself is not kept, and no cookie is used. Searches are counted by day, with the words searched for and how many results they found, and nothing about who searched."
    )
  ),
  passage(
    "Cookies and browser storage",
    "Cookies and browser storage",
    p(
      "The site sets one cookie for visitors, and only if you choose a language: cxa_language, which remembers your choice for a year. Your browser sends it with each request, so that the site can show you that language."
    ),
    p("Your browser also keeps these on your device:"),
    ul(
      ["cxa_language: the language you chose"],
      ["cxa_preferences: your theme, motion, text size and contrast settings"],
      ["cxa.announcement.dismissed: that you closed the announcement bar"],
      ["cxa:video-position: where you stopped in each video"],
      ["cxa:viewed: that an article was counted on this visit, until you close the tab"]
    ),
    p(
      "Editors who sign in get cxa_access, cxa_refresh and cxa_session_hint, which keep them signed in; cxa_oauth, for ten minutes while signing in with another account; and two ten-minute cookies while setting up two-step sign-in. The studio also remembers its layout in the browser."
    ),
    p("None of these is used for advertising or to follow you to other sites.")
  ),
  passage(
    "Maps, videos and the listening orb",
    "Maps, videos and the listening orb",
    p(
      "Videos and embedded forms load only when you press to show them. Then the service that hosts them — YouTube in its no-cookie mode, Vimeo asked not to track, Google Drive, Google Forms, Microsoft Forms or Typeform — receives your request under its own privacy terms."
    ),
    p(
      "Maps fetch their images from MapTiler as soon as a map is shown, which sends MapTiler your internet address and the area on screen."
    ),
    p(
      "The listening orb on the home page uses your microphone only after you press “Let it hear you” and allow it. The site sends nothing it hears anywhere; the words appear only on your screen. Some browsers, Chrome among them, turn speech into text on their maker's servers, so the sound may go to that company. Reading a page aloud also uses your browser's own voices."
    ),
    p("The site's fonts are served from the site itself.")
  ),
  passage(
    "Who handles it, and for how long",
    "Who handles it, and for how long",
    ul(
      ["Vercel serves the site, and runs its code on servers in Mumbai."],
      ["Supabase holds the database, in Mumbai, with daily backups."],
      ["Amazon Web Services stores files, database backups and archived records, and sends the site's email, in Mumbai."],
      ["GitHub runs some of the site's scheduled jobs, including database backups."],
      ["MapTiler supplies the map images."],
      [
        "Google runs the Centre's email inbox. Google, Microsoft and Yahoo handle an editor's sign-in when they use one of those accounts."
      ]
    ),
    p("Some of these companies are based outside India."),
    p(
      "Sign-ins are removed seven days after they end. At present nothing else that identifies you is deleted on a schedule. Newsletter records stay after you leave; messages stay until the Centre deletes them; registrations stay as long as their event; and the activity record and the request log are kept. Copies can stay in backups for some time after a record is deleted."
    )
  ),
  passage(
    "Your rights",
    "Your rights",
    p(
      "The Centre handles personal data under India's Digital Personal Data Protection Act, 2023. The newsletter relies on your consent, which you can withdraw at any time with the link in any issue. Messages and registrations are used for the purpose you gave them for. Editors' details and the security records are kept for the Centre's work and to keep the site safe."
    ),
    p("You can ask the Centre:"),
    ul(
      ["for a summary of the personal data it holds about you, and what it does with it;"],
      ["to correct, complete or update it;"],
      ["to erase it, where it no longer needs to be kept;"],
      ["to stop using it where you gave consent;"],
      ["to let someone you name act for you if you die or can no longer act yourself."]
    ),
    p(
      "Requests are handled by hand. Write from the email address concerned, so that the Centre can tell the request is yours. Some records, such as the activity record, are not deleted at present; if something cannot be erased, the Centre will tell you why."
    ),
    p(
      "If you are under 18, please ask a parent or guardian before you sign up, write to the Centre or register for an event. The site does not ask anyone's age."
    )
  ),
  passage(
    "Questions and complaints",
    "Questions and complaints",
    p("Write to the Centre with any question, request or complaint about your data:"),
    ul([link(EMAIL, `mailto:${EMAIL}`)], [link("The contact form", "/contact")], [POSTAL]),
    p(
      "If you are not satisfied with the Centre's answer, you can take the matter to the Data Protection Board of India."
    ),
    p("This page changes when the site changes what it collects. " + LAST_UPDATED),
    p(
      "This notice is also published in other languages. If a translation differs from this English text, the English text applies."
    )
  )
];

function show(value: unknown): string {
  return value === null || value === undefined ? "(empty)" : JSON.stringify(value);
}

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function storedData(type: SectionType, data: unknown): JsonValue | null {
  const parsed = parseSectionData(type, data);
  return parsed.ok ? normalise(parsed.data) : null;
}

function differences(
  page: { title: string; status: string; deletedAt: Date | null; isSystem: boolean; seoDescription: string | null },
  sections: readonly { type: SectionType; data: JsonValue; isVisible: boolean }[]
): string[] {
  const differs: string[] = [];
  if (page.deletedAt !== null) differs.push("it is deleted");
  if (page.status !== "PUBLISHED") differs.push(`status ${page.status}`);
  if (page.title !== PAGE.title) differs.push(`title ${show(page.title)}`);
  if (page.seoDescription !== PAGE.seoDescription) differs.push(`description ${show(page.seoDescription)}`);
  if (!page.isSystem) differs.push("it is not a system page");
  if (sections.length !== SECTIONS.length) differs.push(`${sections.length} blocks, not ${SECTIONS.length}`);
  SECTIONS.forEach((wanted, index) => {
    const stored = sections[index];
    if (!stored) return;
    if (stored.type !== wanted.type) differs.push(`block ${index + 1} is ${stored.type}`);
    else if (!stored.isVisible) differs.push(`block ${index + 1} (${wanted.label}) is hidden`);
    else if (!isDeepStrictEqual(storedData(stored.type, stored.data), wanted.data))
      differs.push(`block ${index + 1} (${wanted.label}) reads differently`);
  });
  return differs;
}

async function publishPage(): Promise<Outcome> {
  const reserved = pageSlugConflict(PAGE.slug);
  if (reserved) throw new Error(`/${PAGE.slug} cannot be a page: ${reserved}`);
  const blockers = pagePublishBlockers(SECTIONS.map((wanted) => ({ ...wanted, isVisible: true })));
  if (blockers.length > 0) throw new Error(`Blocks still carry studio prompts: ${JSON.stringify(blockers)}`);

  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.Page.where({ slug: PAGE.slug })
      .include("sections", (rows) =>
        rows.orderBy((row) => row.position.asc()).select("type", "data", "isVisible", "position")
      )
      .first();
    if (existing) {
      const differs = differences(existing, existing.sections);
      if (differs.length === 0) return "done";
      console.log(`  SKIPPED   page ${pagePath(PAGE.slug)}: edited since (${differs.join("; ")}); left alone`);
      return "conflict";
    }

    const redirect = await tx.orm.public.Redirect.where((row) => row.source.in(pageRedirectSources(PAGE.slug)))
      .select("source", "destination")
      .first();
    if (redirect) {
      console.log(
        `  SKIPPED   page ${pagePath(PAGE.slug)}: a redirect sends ${redirect.source} to ${redirect.destination}; left alone`
      );
      return "conflict";
    }

    console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} page ${pagePath(PAGE.slug)} — ${PAGE.title}`);
    console.log(`      description: ${PAGE.seoDescription}`);
    SECTIONS.forEach((wanted, index) => console.log(`      block ${index + 1}: ${wanted.type} ${wanted.label}`));
    if (!APPLY) return "changed";

    const page = await tx.orm.public.Page.create({
      slug: PAGE.slug,
      title: PAGE.title,
      navLabel: null,
      seoDescription: PAGE.seoDescription,
      isSystem: true,
      status: "PUBLISHED",
      publishedAt: new Date()
    });
    const rows = SECTIONS.map((wanted, position) => ({
      pageId: page.id,
      type: wanted.type,
      label: wanted.label,
      position,
      data: wanted.data
    }));
    await tx.orm.public.PageSection.createAndCount(rows);
    await tx.orm.public.AuditLog.create({
      action: "PUBLISH",
      entityType: "Page",
      entityId: page.id,
      entityLabel: page.title,
      after: snapshot({ ...page, sections: rows }),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Record<string, number> = {};
  const outcome = await publishPage();
  tally[outcome] = (tally[outcome] ?? 0) + 1;
  console.log(`\nrecords: ${JSON.stringify(tally)}`);

  const audited = await db.orm.public.AuditLog.where({ userAgent: USER_AGENT }).aggregate((rows) => ({ n: rows.count() }));
  console.log(`audit entries written by this script so far: ${audited.n}`);

  if (APPLY && (tally.changed ?? 0) > 0) {
    const result = await reindexAll();
    console.log(`search index rebuilt: ${result.indexed} documents ${JSON.stringify(result.byType)}`);
  }
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
