import "server-only";
import type { CollectionRowOf } from "@prisma/orm-postgres/orm-client";
import { PUBLICATION_KIND_LABELS, doiUrl } from "@/app/(site)/publications/filters";
import { CENTRE_TIME_ZONE, EVENT_MODES, centreYear, centreZoneName, describeEventDates, eventIsUpcoming, formatCentreTime } from "@/components/site/EventDateBlock";
import { liveStatusWhere } from "@/lib/content";
import { livePublishable } from "@/lib/content-live";
import { db } from "@/lib/db";
import type { NewsletterTemplate } from "@/lib/enums";
import { siteUrl } from "@/lib/env";
import { eventCalendarHref } from "@/lib/ical";
import { getNavigation } from "@/lib/navigation-server";
import { REFERENCE_LINKS } from "@/lib/navigation";
import { renderAnnouncementEmail, ANNOUNCEMENT_PICTURE, ANNOUNCEMENT_PICTURE_SINGLE } from "@/lib/newsletter/email-announcement";
import { DISPATCH_CRAFT_IMAGE, DISPATCH_MOSAIC, DISPATCH_STORY_IMAGE, renderDispatchEmail } from "@/lib/newsletter/email-dispatch";
import { FIELD_NOTES_AVATAR, FIELD_NOTES_HERO, FIELD_NOTES_MORE, FIELD_NOTES_PAIR, FIELD_NOTES_PAIR_SINGLE, renderFieldNotesEmail } from "@/lib/newsletter/email-field-notes";
import { EMAIL_MEDIA, emailImage, type EmailImageLinks, type EmailMediaRow, type ImageBox } from "@/lib/newsletter/email-images";
import { INVITATION_BANNER, INVITATION_SPEAKER, renderInvitationEmail } from "@/lib/newsletter/email-invitation";
import { mosaicSlots, type EmailFrame, type EmailImage, type EmailLink, type TemplateIssue } from "@/lib/newsletter/email-kit";
import type { RenderedIssueEmail } from "@/lib/newsletter/email-layout";
import type { IssueSendProblem } from "@/lib/newsletter/issue-readiness";
import { renderResearchEmail } from "@/lib/newsletter/email-research";
import { richTextToEmailHtml, richTextToEmailText, type EmailRenderContext } from "@/lib/newsletter/email-richtext";
import { SPOTLIGHT_ARCHIVE_IMAGE, SPOTLIGHT_MOSAIC, SPOTLIGHT_RELATED_IMAGE, renderSpotlightEmail } from "@/lib/newsletter/email-spotlight";
import { NEWSLETTER_PATH } from "@/lib/newsletter/paths";
import {
  readTemplateData,
  type AnnouncementData,
  type DesignedTemplate,
  type DispatchData,
  type FieldNotesData,
  type InvitationData,
  type ResearchData,
  type SpotlightData
} from "@/lib/newsletter/template-data";
import { isEmptyRichText, parseRichText } from "@/lib/richtext";
import { safeHref } from "@/lib/safe-href";
import { getSetting } from "@/lib/settings/service";
import { socialLabel } from "@/lib/socials";

/**
 * Turns a designed issue's stored choices into the finished email.
 *
 * `templateData` holds record ids. They are read here, at render time, and only LIVE records are used:
 * the studio's pickers offer drafts too, and a story unpublished after the issue was written must not
 * reach thousands of inboxes. A chosen record that is no longer live simply drops out of its block, and
 * a block with nothing left in it is not drawn. Nothing here throws on missing content: the drain calls
 * this mid-batch and has no handler for a render that fails.
 *
 * The footer is the site's own: the contact settings, the footer navigation, the social links and the
 * reference row, so the email and the website cannot disagree about where the Centre is.
 */

export interface RenderIssueOptions {
  /** The test copy: a banner on top, and picture addresses with a preview signature. */
  isTest?: boolean;
  /** Picture addresses with a preview signature but no banner, for the studio preview of a draft. */
  signImages?: boolean;
  /** Filled with the id of every picture the email carries. */
  mediaIds?: Set<string>;
}

/** The two JSON columns are `unknown`: the issue comes from either client, and both are parsed before use. */
export interface DesignedIssue {
  title: string;
  preheader: string | null;
  body: unknown;
  template: DesignedTemplate;
  templateData: unknown;
}

const POST_SELECT = db.orm.public.Post.fragment((post) =>
  post
    .select("id", "slug", "title", "subtitle", "excerpt", "readingMinutes")
    .include("cover", (cover) => cover.with(EMAIL_MEDIA))
    .include("category", (category) => category.select("name"))
    .include("author", (author) => author.select("name").include("avatar", (avatar) => avatar.with(EMAIL_MEDIA)))
);

const EVENT_SELECT = db.orm.public.CoeEvent.fragment((event) =>
  event
    .select(
      "id",
      "slug",
      "title",
      "summary",
      "mode",
      "venue",
      "address",
      "startsAt",
      "endsAt",
      "registrationUrl",
      "isRegistrationOpen",
      "registrationOpensAt",
      "registrationClosesAt",
      "capacity"
    )
    .include("cover", (cover) => cover.with(EMAIL_MEDIA))
    .include("agenda", (agenda) => agenda.orderBy((item) => item.position.asc()).select("title", "speaker", "startsAt"))
    .include("speakers", (speakers) =>
      speakers
        .where((speaker) => speaker.person.some(liveStatusWhere()))
        .orderBy((speaker) => speaker.position.asc())
        .select("role")
        .include("person", (person) =>
          person.select("name", "designation", "department").include("photo", (photo) => photo.with(EMAIL_MEDIA))
        )
    )
);

const CRAFT_SELECT = db.orm.public.Craft.fragment((craft) =>
  craft.select("id", "slug", "name", "summary").include("cover", (cover) => cover.with(EMAIL_MEDIA))
);

const PUBLICATION_SELECT = db.orm.public.Publication.fragment((publication) =>
  publication.select("id", "slug", "kind", "title", "authorLine", "venue", "year", "doi")
);

type PostRow = CollectionRowOf<ReturnType<typeof POST_SELECT>>;
type EventRead = CollectionRowOf<ReturnType<typeof EVENT_SELECT>>;
type SpeakerRead = EventRead["speakers"][number];
type SpeakerRow = SpeakerRead & { person: NonNullable<SpeakerRead["person"]> };
type EventRow = Omit<EventRead, "speakers"> & { speakers: SpeakerRow[] };
type CraftRow = CollectionRowOf<ReturnType<typeof CRAFT_SELECT>>;

function inOrder<T extends { id: string }>(ids: readonly string[], rows: readonly T[]): T[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.map((id) => byId.get(id)).filter((row): row is T => row !== undefined);
}

async function posts(ids: readonly string[]): Promise<PostRow[]> {
  if (ids.length === 0) return [];
  const rows = await db.orm.public.Post.where((post) => post.id.in(ids))
    .where(livePublishable())
    .with(POST_SELECT)
    .all()
    .toArray();
  return inOrder(ids, rows);
}

async function events(ids: readonly string[]): Promise<EventRow[]> {
  if (ids.length === 0) return [];
  const rows = await db.orm.public.CoeEvent.where((event) => event.id.in(ids))
    .where(liveStatusWhere())
    .with(EVENT_SELECT)
    .all()
    .toArray();
  // Every speaker read has a person: the include keeps only those whose person is live. The filter says
  // so to the compiler, which types an included relation as possibly missing.
  return inOrder(
    ids,
    rows.map((event) => ({
      ...event,
      speakers: event.speakers.filter((speaker): speaker is SpeakerRow => speaker.person !== null)
    }))
  );
}

async function crafts(ids: readonly string[]): Promise<CraftRow[]> {
  if (ids.length === 0) return [];
  const rows = await db.orm.public.Craft.where((craft) => craft.id.in(ids))
    .where(liveStatusWhere())
    .with(CRAFT_SELECT)
    .all()
    .toArray();
  return inOrder(ids, rows);
}

async function media(ids: readonly string[]): Promise<EmailMediaRow[]> {
  if (ids.length === 0) return [];
  const rows = await db.orm.public.MediaAsset.where((asset) => asset.id.in(ids))
    .where({ deletedAt: null })
    .with(EMAIL_MEDIA)
    .all()
    .toArray();
  return inOrder(ids, rows);
}

/** Cut a set of pictures whose slot sizes depend on how many there are, and recut once if any drop out. */
async function pictureSet(links: EmailImageLinks, rows: readonly EmailMediaRow[], boxesFor: (count: number) => ImageBox[]): Promise<EmailImage[]> {
  let kept = [...rows];
  for (let pass = 0; pass < 2; pass += 1) {
    const boxes = boxesFor(kept.length);
    const images = await Promise.all(kept.map((row, index) => emailImage(row, boxes[index] ?? boxes[boxes.length - 1]!, links)));
    if (images.every((image) => image !== null)) return images as EmailImage[];
    kept = kept.filter((_, index) => images[index] !== null);
    if (kept.length === 0) return [];
  }
  return [];
}

function absolute(origin: string, raw: string): string | null {
  const href = safeHref(raw);
  if (!href) return null;
  return href.startsWith("/") ? `${origin}${href}` : href;
}

function figureCaption(row: EmailMediaRow | null | undefined): string {
  if (!row) return "";
  return [row.caption?.trim(), row.credit?.trim()].filter(Boolean).join(" · ");
}

const FMT_DAY_MONTH = new Intl.DateTimeFormat("en-GB", { timeZone: CENTRE_TIME_ZONE, day: "numeric", month: "long" });
const FMT_WEEKDAY = new Intl.DateTimeFormat("en-GB", { timeZone: CENTRE_TIME_ZONE, weekday: "long" });
const FMT_FULL = new Intl.DateTimeFormat("en-GB", { timeZone: CENTRE_TIME_ZONE, weekday: "long", day: "numeric", month: "long", year: "numeric" });
const FMT_CALENDAR_DAY = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });

/** A `YYYY-MM-DD` the editor picked, as words. It is a calendar day, so no zone can move it. */
function calendarDay(value: string): string {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(date.getTime()) ? "" : FMT_CALENDAR_DAY.format(date);
}

function timeRange(event: EventRow): string {
  const from = formatCentreTime(event.startsAt);
  const to = event.endsAt ? formatCentreTime(event.endsAt) : null;
  const zone = centreZoneName(event.startsAt);
  return to && to !== from ? `${from} to ${to} ${zone}` : `${from} ${zone}`;
}

function eventPlace(event: EventRow): string {
  const mode = EVENT_MODES[event.mode].label;
  if (event.mode === "ONLINE") return mode;
  return event.venue?.trim() || mode;
}

function registrationOpen(event: EventRow, now: Date): boolean {
  if (!event.isRegistrationOpen) return false;
  if (event.registrationOpensAt && event.registrationOpensAt.getTime() > now.getTime()) return false;
  if (event.registrationClosesAt && event.registrationClosesAt.getTime() <= now.getTime()) return false;
  return true;
}

function registerLink(origin: string, event: EventRow, now: Date, label: string): EmailLink {
  const page = `${origin}/events/${event.slug}`;
  if (!registrationOpen(event, now)) return { label: "Details", href: page };
  const external = event.registrationUrl?.trim() ? absolute(origin, event.registrationUrl.trim()) : null;
  return { label, href: external ?? page };
}

function addressLines(contact: { addressLine1: string; addressLine2: string; city: string; state: string; postalCode: string; country: string }): string[] {
  const locality = [contact.city, contact.state, contact.postalCode].filter(Boolean).join(" ");
  return [contact.addressLine1, contact.addressLine2, locality, contact.country].filter((line) => line.trim().length > 0);
}

async function emailFrame(origin: string, isTest: boolean): Promise<{ frame: EmailFrame; contactEmail: string | null }> {
  const [contact, social, navigation] = await Promise.all([getSetting("contact"), getSetting("social"), getNavigation()]);
  const explore = navigation.footer
    .map((node) => {
      const href = absolute(origin, node.href);
      return href ? { label: node.label, href } : null;
    })
    .filter((link): link is EmailLink => link !== null)
    .slice(0, 6);
  const follow = social.links
    .map((link) => {
      const href = safeHref(link.url);
      return href ? { label: socialLabel(link), href } : null;
    })
    .filter((link): link is EmailLink => link !== null);
  const reference = (path: string) => `${origin}${REFERENCE_LINKS.find((link) => link.href === path)?.href ?? path}`;
  const email = contact.email?.trim() || null;
  return {
    contactEmail: email,
    frame: {
      siteOrigin: origin,
      isTest,
      year: Number(centreYear(new Date())),
      footer: {
        addressLines: addressLines(contact),
        email,
        explore,
        follow,
        accessibilityHref: reference("/accessibility"),
        creditsHref: reference("/credits"),
        aboutHref: `${origin}${NEWSLETTER_PATH}`
      }
    }
  };
}

async function dispatch(data: DispatchData, origin: string, links: EmailImageLinks) {
  const now = new Date();
  const [pictureRows, [lead], stories, coming, families] = await Promise.all([
    media(data.pictureIds),
    posts(data.leadId ? [data.leadId] : []),
    posts(data.storyIds),
    events(data.eventIds),
    crafts(data.craftIds)
  ]);
  const [pictures, storyImages, craftImages] = await Promise.all([
    pictureSet(links, pictureRows, (count) => mosaicSlots(count, DISPATCH_MOSAIC.bigWidth, DISPATCH_MOSAIC.height)),
    Promise.all(stories.map((story) => emailImage(story.cover, DISPATCH_STORY_IMAGE, links))),
    Promise.all(families.map((craft) => emailImage(craft.cover, DISPATCH_CRAFT_IMAGE, links, craft.name)))
  ]);
  return {
    issueNumber: data.issueNumber,
    dateline: data.dateline,
    pictures,
    lead: lead
      ? {
          eyebrow: lead.category ? `Lead story · ${lead.category.name}` : "Lead story",
          dek: lead.subtitle ?? "",
          summary: lead.excerpt ?? "",
          href: `${origin}/news/${lead.slug}`,
          buttonLabel: data.leadButton || "Read the story"
        }
      : null,
    stats: data.stats.filter((stat) => stat.value && stat.label),
    stories: stories.map((story, index) => ({
      image: storyImages[index] ?? null,
      eyebrow: story.category?.name ?? "",
      title: story.title,
      text: story.excerpt ?? "",
      href: `${origin}/news/${story.slug}`
    })),
    events: coming
      .filter((event) => eventIsUpcoming(event.startsAt, event.endsAt, now))
      .map((event) => {
        const dates = describeEventDates(event.startsAt, event.endsAt);
        return {
          month: dates.block.middle.toUpperCase(),
          day: dates.block.top,
          title: event.title,
          where: `${dates.time ?? dates.sentence} · ${eventPlace(event)}`,
          primary: registerLink(origin, event, now, "Register"),
          calendarHref: `${origin}${eventCalendarHref(event.slug)}`
        };
      }),
    crafts: families.map((craft, index) => ({
      image: craftImages[index] ?? null,
      label: craft.name,
      href: `${origin}/craft-explorer/${craft.slug}`
    }))
  };
}

async function fieldNotes(data: FieldNotesData, origin: string, links: EmailImageLinks) {
  const [[story], heroRows, pairRows, more] = await Promise.all([
    posts(data.storyId ? [data.storyId] : []),
    media(data.heroId ? [data.heroId] : []),
    media(data.pairIds),
    posts(data.moreIds)
  ]);
  const heroRow = heroRows[0] ?? story?.cover ?? null;
  const [hero, avatar, pair, moreImages] = await Promise.all([
    emailImage(heroRow, FIELD_NOTES_HERO, links),
    story?.author ? emailImage(story.author.avatar, FIELD_NOTES_AVATAR, links, story.author.name) : Promise.resolve(null),
    pictureSet(links, pairRows, (count) => (count === 1 ? [FIELD_NOTES_PAIR_SINGLE] : [FIELD_NOTES_PAIR, FIELD_NOTES_PAIR])),
    Promise.all(more.map((item) => emailImage(item.cover, FIELD_NOTES_MORE, links)))
  ]);
  return {
    issueNumber: data.issueNumber,
    dateline: data.dateline,
    hero,
    heroCaption: hero ? figureCaption(heroRow) : "",
    eyebrow: data.eyebrow || story?.category?.name || "",
    dek: story?.subtitle ?? "",
    author: story?.author ? { name: story.author.name, role: data.authorRole, minutes: story.readingMinutes, avatar } : null,
    quote: data.quote ? { text: data.quote, by: data.quoteBy } : null,
    pair,
    pairCaption: data.pairCaption,
    closing: data.closing
      .split(/\n\s*\n/)
      .map((text) => text.replace(/\s+/g, " ").trim())
      .filter(Boolean),
    story: story ? { href: `${origin}/news/${story.slug}` } : null,
    more: more.map((item, index) => ({
      image: moreImages[index] ?? null,
      title: item.title,
      text: item.excerpt ?? "",
      href: `${origin}/news/${item.slug}`
    }))
  };
}

async function spotlight(data: SpotlightData, origin: string, links: EmailImageLinks) {
  const [pictureRows, archiveRows, related] = await Promise.all([media(data.pictureIds), media(data.archiveIds), crafts(data.relatedIds)]);
  const [pictures, archive, relatedImages] = await Promise.all([
    pictureSet(links, pictureRows, (count) => mosaicSlots(count, SPOTLIGHT_MOSAIC.bigWidth, SPOTLIGHT_MOSAIC.height)),
    Promise.all(archiveRows.map((row) => emailImage(row, SPOTLIGHT_ARCHIVE_IMAGE, links))),
    Promise.all(related.map((craft) => emailImage(craft.cover, SPOTLIGHT_RELATED_IMAGE, links, craft.name)))
  ]);
  const ctaHref = data.buttonHref ? absolute(origin, data.buttonHref) : null;
  return {
    issueNumber: data.issueNumber,
    dateline: data.dateline,
    pictures,
    eyebrow: data.eyebrow,
    dek: data.dek,
    facts: data.facts.filter((fact) => fact.label && fact.value),
    stats: data.stats.filter((stat) => stat.value && stat.label),
    cta: ctaHref ? { label: data.buttonLabel || "Explore the archive", href: ctaHref } : null,
    archive: archiveRows
      .map((row, index) => {
        const image = archive[index];
        return image ? { image, label: row.caption?.trim() || "", href: null } : null;
      })
      .filter((item): item is { image: EmailImage; label: string; href: null } => item !== null),
    related: related.map((craft, index) => ({
      image: relatedImages[index] ?? null,
      title: craft.name,
      text: craft.summary ?? "",
      href: `${origin}/craft-explorer/${craft.slug}`
    }))
  };
}

async function invitation(data: InvitationData, origin: string, links: EmailImageLinks) {
  const now = new Date();
  const [[event], bannerRows] = await Promise.all([events(data.eventId ? [data.eventId] : []), media(data.bannerId ? [data.bannerId] : [])]);
  const bannerRow = bannerRows[0] ?? event?.cover ?? null;
  const [banner, photos] = await Promise.all([
    emailImage(bannerRow, INVITATION_BANNER, links),
    Promise.all((event?.speakers ?? []).map((speaker) => emailImage(speaker.person.photo, INVITATION_SPEAKER, links, speaker.person.name)))
  ]);
  if (!event) {
    return { eyebrow: data.eyebrow, bigDate: "", whenLine: "", banner, intro: "", details: [], speakers: [], programme: [], register: null, calendarHref: null, note: data.note };
  }

  const dates = describeEventDates(event.startsAt, event.endsAt);
  const time = dates.multiDay ? null : timeRange(event);
  const place = event.mode === "ONLINE" ? "Online" : [event.venue?.trim(), event.mode === "HYBRID" ? "and online" : null].filter(Boolean).join(" ");
  const details = [
    { label: "Date", value: dates.multiDay ? dates.sentence : FMT_FULL.format(event.startsAt) },
    time ? { label: "Time", value: time } : null,
    event.mode !== "ONLINE" && (event.venue?.trim() || event.address?.trim())
      ? { label: "Venue", value: [event.venue?.trim(), event.address?.trim()].filter(Boolean).join(", ") }
      : null,
    event.mode !== "IN_PERSON" ? { label: "Online", value: "Streamed live, link sent on registering" } : null,
    data.language ? { label: "Language", value: data.language } : null
  ].filter((detail): detail is { label: string; value: string } => detail !== null);

  const register = registerLink(origin, event, now, data.buttonLabel || "Register to attend");
  return {
    eyebrow: data.eyebrow,
    bigDate: dates.multiDay ? dates.block.top + " " + dates.block.middle : FMT_DAY_MONTH.format(event.startsAt),
    whenLine: [dates.multiDay ? null : FMT_WEEKDAY.format(event.startsAt), time ?? dates.sentence, place].filter(Boolean).join(" · "),
    banner,
    intro: event.summary ?? "",
    details,
    speakers: event.speakers.map((speaker, index) => ({
      name: speaker.person.name,
      role: speaker.role?.trim() || [speaker.person.designation, speaker.person.department].filter(Boolean).join(", "),
      photo: photos[index] ?? null
    })),
    programme: event.agenda.map((slot) => ({
      time: slot.startsAt ? formatCentreTime(slot.startsAt) : "",
      what: slot.speaker ? `${slot.title}, ${slot.speaker}` : slot.title
    })),
    register: register.label === "Details" ? { label: "See the event", href: register.href } : register,
    calendarHref: eventIsUpcoming(event.startsAt, event.endsAt, now) ? `${origin}${eventCalendarHref(event.slug)}` : null,
    note: data.note
  };
}

async function research(data: ResearchData, origin: string) {
  const ids = data.papers.map((paper) => paper.id);
  const rows =
    ids.length === 0
      ? []
      : inOrder(
          ids,
          await db.orm.public.Publication.where((publication) => publication.id.in(ids))
            .where(liveStatusWhere())
            .with(PUBLICATION_SELECT)
            .all()
            .toArray()
        );
  const findings = new Map(data.papers.map((paper) => [paper.id, paper.finding]));
  const dataHref = data.dataHref ? absolute(origin, data.dataHref) : null;
  return {
    period: data.period,
    year: data.year,
    intro: data.intro,
    papers: rows.map((row) => ({
      kind: [PUBLICATION_KIND_LABELS[row.kind], row.venue?.trim()].filter(Boolean).join(" · "),
      title: row.title,
      authors: [row.authorLine, String(row.year)].filter(Boolean).join(" · "),
      finding: findings.get(row.id) ?? "",
      href: `${origin}/publications/${row.slug}`,
      linkLabel: "Read the paper",
      doiHref: doiUrl(row.doi)
    })),
    openData: data.dataTitle
      ? { title: data.dataTitle, text: data.dataText, cta: dataHref ? { label: data.dataButton || "Explore the data", href: dataHref } : null }
      : null,
    talks: data.talks.filter((talk) => talk.text),
    lab: data.lab.filter(Boolean),
    allHref: `${origin}/publications`
  };
}

async function announcement(data: AnnouncementData, origin: string, contactEmail: string | null, links: EmailImageLinks) {
  const [pictureRows, [call]] = await Promise.all([media(data.pictureIds), posts(data.callId ? [data.callId] : [])]);
  const pictures = await pictureSet(links, pictureRows, (count) => (count === 1 ? [ANNOUNCEMENT_PICTURE_SINGLE] : [ANNOUNCEMENT_PICTURE, ANNOUNCEMENT_PICTURE]));
  const callHref = call ? `${origin}/news/${call.slug}` : null;
  const applyHref = data.applyHref ? absolute(origin, data.applyHref) : callHref;
  return {
    eyebrow: data.eyebrow,
    applyBy: calendarDay(data.closesOn),
    resultsOn: calendarDay(data.resultsOn),
    pictures,
    lead: data.lead,
    checklist: data.checklist.filter(Boolean),
    dates: [
      { label: "Opens", value: calendarDay(data.opensOn) },
      { label: "Closes", value: calendarDay(data.closesOn) },
      { label: "Results", value: calendarDay(data.resultsOn) }
    ].filter((date) => date.value),
    apply: applyHref ? { label: data.applyLabel || "Apply now", href: applyHref } : null,
    fullCall: callHref ? { label: "Read the full call", href: callHref } : null,
    contactEmail,
    questions: data.questions
  };
}

/**
 * What stops a designed issue going to the whole list once its records are read: the record its design is
 * built round (the lead story, the event, the papers) is no longer published. The readiness check in
 * lib/newsletter/issue-readiness.ts only sees ids, so the enqueue and the studio's held reasons ask this too.
 */
export async function designedIssueProblem(issue: { template: NewsletterTemplate; templateData: unknown }): Promise<IssueSendProblem | null> {
  switch (issue.template) {
    case "DISPATCH": {
      const { leadId } = readTemplateData("DISPATCH", issue.templateData);
      if (!leadId || (await db.orm.public.Post.where({ id: leadId }).where(livePublishable()).aggregate((count) => ({ n: count.count() }))).n > 0) return null;
      return { field: "templateData.leadId", message: "The lead story is not published. Publish it or choose another." };
    }
    case "INVITATION": {
      const { eventId } = readTemplateData("INVITATION", issue.templateData);
      if (!eventId || (await db.orm.public.CoeEvent.where({ id: eventId, ...liveStatusWhere() }).aggregate((count) => ({ n: count.count() }))).n > 0) return null;
      return { field: "templateData.eventId", message: "The event is not published. Publish it or choose another." };
    }
    case "RESEARCH": {
      const ids = readTemplateData("RESEARCH", issue.templateData).papers.map((paper) => paper.id);
      if (
        ids.length === 0 ||
        (
          await db.orm.public.Publication.where((publication) => publication.id.in(ids))
            .where(liveStatusWhere())
            .aggregate((count) => ({ n: count.count() }))
        ).n > 0
      )
        return null;
      return { field: "templateData.papers", message: "None of the chosen papers is published. Publish one or choose others." };
    }
    default:
      return null;
  }
}

/** The finished email for an issue in one of the designed templates. The unsubscribe URL stays a placeholder. */
export async function renderDesignedIssue(issue: DesignedIssue, options: RenderIssueOptions = {}): Promise<RenderedIssueEmail> {
  const origin = siteUrl();
  const doc = parseRichText(issue.body);
  const ctx: EmailRenderContext = { siteOrigin: origin, prose: issue.template === "FIELD_NOTES" ? "serif" : "designed" };
  const hasBody = doc !== null && !isEmptyRichText(doc);
  const content: TemplateIssue = {
    title: issue.title,
    preheader: issue.preheader,
    bodyHtml: hasBody ? richTextToEmailHtml(doc, ctx) : "",
    bodyText: hasBody ? richTextToEmailText(doc, ctx) : ""
  };
  const { frame, contactEmail } = await emailFrame(origin, options.isTest === true);
  const links: EmailImageLinks = { origin, preview: options.isTest === true || options.signImages === true, used: options.mediaIds };

  switch (issue.template) {
    case "DISPATCH":
      return renderDispatchEmail(content, await dispatch(readTemplateData("DISPATCH", issue.templateData), origin, links), frame);
    case "FIELD_NOTES":
      return renderFieldNotesEmail(content, await fieldNotes(readTemplateData("FIELD_NOTES", issue.templateData), origin, links), frame);
    case "SPOTLIGHT":
      return renderSpotlightEmail(content, await spotlight(readTemplateData("SPOTLIGHT", issue.templateData), origin, links), frame);
    case "INVITATION":
      return renderInvitationEmail(content, await invitation(readTemplateData("INVITATION", issue.templateData), origin, links), frame);
    case "RESEARCH":
      return renderResearchEmail(content, await research(readTemplateData("RESEARCH", issue.templateData), origin), frame);
    case "ANNOUNCEMENT":
      return renderAnnouncementEmail(content, await announcement(readTemplateData("ANNOUNCEMENT", issue.templateData), origin, contactEmail, links), frame);
  }
}
