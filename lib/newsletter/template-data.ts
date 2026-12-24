import { isStorableHref } from "@/lib/safe-href";
import { z } from "@/lib/zod";

/**
 * The designs a newsletter issue can be sent in, and the fields each one stores in
 * `NewsletterIssue.templateData`.
 *
 * Records (stories, events, publications, crafts, pictures) are stored as ids and resolved when the issue
 * is rendered (lib/newsletter/template-resolve.ts), so a mailing always carries the record as it is now
 * and never one that has since been unpublished. Everything else is a short line an editor types.
 *
 * Pure, no `server-only`: the studio's issue screen reads the catalogue and the caps, the save route
 * validates with the schemas, and the renderer reads with `readTemplateData`, which never throws.
 */

export const NEWSLETTER_TEMPLATES = [
  "CLASSIC",
  "DISPATCH",
  "FIELD_NOTES",
  "SPOTLIGHT",
  "INVITATION",
  "RESEARCH",
  "ANNOUNCEMENT"
] as const;

export type NewsletterTemplateName = (typeof NEWSLETTER_TEMPLATES)[number];

export type BodyUse = "required" | "optional" | "none";

export interface TemplateMeta {
  label: string;
  description: string;
  /** Whether the rich-text body is part of this design, and what it is called on screen. */
  body: BodyUse;
  bodyLabel: string;
  bodyHelp: string;
  /** What the issue's title is in this design. */
  titleHelp: string;
}

export const TEMPLATE_CATALOGUE: Record<NewsletterTemplateName, TemplateMeta> = {
  CLASSIC: {
    label: "Plain letter",
    description: "The title and the body on white, as every issue was sent before the designed templates.",
    body: "required",
    bodyLabel: "The issue",
    bodyHelp: "Write it as you would an article. Pictures go out at the width of the email; a film becomes a link to watch it.",
    titleHelp: "The heading at the top of the email."
  },
  DISPATCH: {
    label: "The Dispatch",
    description: "The monthly digest: three photographs, a lead story, figures, more stories, events and craft families.",
    body: "optional",
    bodyLabel: "The lead story, in a few lines",
    bodyHelp: "Shown under the lead story's headline. Leave it empty to use the story's own summary.",
    titleHelp: "The lead story's headline."
  },
  FIELD_NOTES: {
    label: "Field Notes",
    description: "One long read: a photograph, an essay with a drop cap, a pull quote and a pair of pictures.",
    body: "required",
    bodyLabel: "The essay",
    bodyHelp: "The opening of the story. The first letter is set as a drop cap.",
    titleHelp: "The essay's headline."
  },
  SPOTLIGHT: {
    label: "Craft Spotlight",
    description: "One craft family up close: photographs, facts, figures, the archive and related crafts.",
    body: "required",
    bodyLabel: "About the craft",
    bodyHelp: "A few paragraphs on the craft family and what the archive now holds.",
    titleHelp: "The craft family's name, set large."
  },
  INVITATION: {
    label: "Invitation",
    description: "One event: the date, the details, the speakers and programme, and a button to register.",
    body: "optional",
    bodyLabel: "The invitation",
    bodyHelp: "A sentence or two on what people will hear, see or make. Leave it empty to use the event's summary.",
    titleHelp: "The event's name as the invitation states it, for example Seminar: Craft and computation."
  },
  RESEARCH: {
    label: "Research Digest",
    description: "Numbered papers with one line on each, an open data panel, talks and posters, and lab news.",
    body: "none",
    bodyLabel: "",
    bodyHelp: "",
    titleHelp: "The name of this digest in the studio and in the reader's mail program."
  },
  ANNOUNCEMENT: {
    label: "Announcement",
    description: "One message: a deadline band, who can apply, the dates and the buttons to act.",
    body: "optional",
    bodyLabel: "More about it",
    bodyHelp: "One or two paragraphs after the opening sentence.",
    titleHelp: "The announcement's headline, for example Call for applications: Craft Fellowship 2027."
  }
};

export function isNewsletterTemplate(value: unknown): value is NewsletterTemplateName {
  return typeof value === "string" && (NEWSLETTER_TEMPLATES as readonly string[]).includes(value);
}

export const TEMPLATE_LIMITS = {
  pictures: 3,
  stories: 4,
  events: 4,
  crafts: 4,
  stats: 3,
  facts: 3,
  pair: 2,
  more: 3,
  archive: 3,
  related: 2,
  papers: 6,
  talks: 6,
  lab: 6,
  checklist: 8
} as const;

const line = (max: number) =>
  z.string().trim().max(max, `Keep this to ${max} characters or fewer.`).default("");

const recordId = z.string().trim().max(40, "That does not look like a record.").default("");

const idList = (max: number) =>
  z
    .array(z.string().trim().min(1).max(40))
    .max(max, `Choose up to ${max} here.`)
    .default([]);

const link = z
  .string()
  .trim()
  .max(500, "That link is too long to be right. Check it and paste it again.")
  .refine((value) => value === "" || isStorableHref(value), {
    message: "Enter a link that starts with / for a page on this site, or with https:// for another site."
  })
  .default("");

const day = z
  .string()
  .trim()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Choose a date from the calendar.")
  .default("");

const stat = z.object({ value: line(16), label: line(48) });

const masthead = { issueNumber: line(12), dateline: line(40) };

export const dispatchDataSchema = z.object({
  ...masthead,
  pictureIds: idList(TEMPLATE_LIMITS.pictures),
  leadId: recordId,
  leadButton: line(40),
  stats: z.array(stat).max(TEMPLATE_LIMITS.stats).default([]),
  storyIds: idList(TEMPLATE_LIMITS.stories),
  eventIds: idList(TEMPLATE_LIMITS.events),
  craftIds: idList(TEMPLATE_LIMITS.crafts)
});

export const fieldNotesDataSchema = z.object({
  ...masthead,
  storyId: recordId,
  heroId: recordId,
  eyebrow: line(60),
  authorRole: line(80),
  quote: line(320),
  quoteBy: line(120),
  pairIds: idList(TEMPLATE_LIMITS.pair),
  pairCaption: line(200),
  closing: line(1500),
  moreIds: idList(TEMPLATE_LIMITS.more)
});

export const spotlightDataSchema = z.object({
  ...masthead,
  pictureIds: idList(TEMPLATE_LIMITS.pictures),
  eyebrow: line(60),
  dek: line(240),
  facts: z.array(z.object({ label: line(30), value: line(90) })).max(TEMPLATE_LIMITS.facts).default([]),
  stats: z.array(stat).max(TEMPLATE_LIMITS.stats).default([]),
  buttonLabel: line(60),
  buttonHref: link,
  archiveIds: idList(TEMPLATE_LIMITS.archive),
  relatedIds: idList(TEMPLATE_LIMITS.related)
});

export const invitationDataSchema = z.object({
  eventId: recordId,
  bannerId: recordId,
  eyebrow: line(40),
  language: line(80),
  note: line(200),
  buttonLabel: line(40)
});

export const researchDataSchema = z.object({
  period: line(20),
  year: line(10),
  intro: line(300),
  papers: z
    .array(z.object({ id: z.string().trim().min(1).max(40), finding: line(300) }))
    .max(TEMPLATE_LIMITS.papers, `Choose up to ${TEMPLATE_LIMITS.papers} papers.`)
    .default([]),
  dataTitle: line(120),
  dataText: line(400),
  dataButton: line(40),
  dataHref: link,
  talks: z.array(z.object({ date: line(20), text: line(200) })).max(TEMPLATE_LIMITS.talks).default([]),
  lab: z.array(line(200)).max(TEMPLATE_LIMITS.lab).default([])
});

export const announcementDataSchema = z.object({
  eyebrow: line(60),
  opensOn: day,
  closesOn: day,
  resultsOn: day,
  pictureIds: idList(TEMPLATE_LIMITS.pair),
  lead: line(320),
  checklist: z.array(line(200)).max(TEMPLATE_LIMITS.checklist).default([]),
  applyLabel: line(40),
  applyHref: link,
  callId: recordId,
  questions: line(200)
});

export const TEMPLATE_DATA_SCHEMAS = {
  DISPATCH: dispatchDataSchema,
  FIELD_NOTES: fieldNotesDataSchema,
  SPOTLIGHT: spotlightDataSchema,
  INVITATION: invitationDataSchema,
  RESEARCH: researchDataSchema,
  ANNOUNCEMENT: announcementDataSchema
} as const;

export type DesignedTemplate = keyof typeof TEMPLATE_DATA_SCHEMAS;
export type DispatchData = z.infer<typeof dispatchDataSchema>;
export type FieldNotesData = z.infer<typeof fieldNotesDataSchema>;
export type SpotlightData = z.infer<typeof spotlightDataSchema>;
export type InvitationData = z.infer<typeof invitationDataSchema>;
export type ResearchData = z.infer<typeof researchDataSchema>;
export type AnnouncementData = z.infer<typeof announcementDataSchema>;

export interface TemplateDataMap {
  DISPATCH: DispatchData;
  FIELD_NOTES: FieldNotesData;
  SPOTLIGHT: SpotlightData;
  INVITATION: InvitationData;
  RESEARCH: ResearchData;
  ANNOUNCEMENT: AnnouncementData;
}

export function isDesignedTemplate(template: NewsletterTemplateName): template is DesignedTemplate {
  return template !== "CLASSIC";
}

export function emptyTemplateData<T extends DesignedTemplate>(template: T): TemplateDataMap[T] {
  return TEMPLATE_DATA_SCHEMAS[template].parse({}) as TemplateDataMap[T];
}

/** Stored data for rendering: whatever does not parse falls back to the empty fields, never a throw. */
export function readTemplateData<T extends DesignedTemplate>(template: T, raw: unknown): TemplateDataMap[T] {
  const parsed = TEMPLATE_DATA_SCHEMAS[template].safeParse(raw ?? {});
  return (parsed.success ? parsed.data : emptyTemplateData(template)) as TemplateDataMap[T];
}

/**
 * What a design's stored fields point at, for the public picture route: the media chosen directly, and
 * the stories, events and crafts whose covers, photos and avatars the email draws.
 */
export interface TemplateReferences {
  mediaIds: string[];
  postIds: string[];
  eventIds: string[];
  craftIds: string[];
}

export function templateReferences(template: NewsletterTemplateName, raw: unknown): TemplateReferences {
  const none: TemplateReferences = { mediaIds: [], postIds: [], eventIds: [], craftIds: [] };
  const present = (ids: readonly string[]) => ids.filter(Boolean);
  switch (template) {
    case "DISPATCH": {
      const data = readTemplateData(template, raw);
      return { ...none, mediaIds: data.pictureIds, postIds: present([data.leadId, ...data.storyIds]), eventIds: data.eventIds, craftIds: data.craftIds };
    }
    case "FIELD_NOTES": {
      const data = readTemplateData(template, raw);
      return { ...none, mediaIds: present([data.heroId, ...data.pairIds]), postIds: present([data.storyId, ...data.moreIds]) };
    }
    case "SPOTLIGHT": {
      const data = readTemplateData(template, raw);
      return { ...none, mediaIds: [...data.pictureIds, ...data.archiveIds], craftIds: data.relatedIds };
    }
    case "INVITATION": {
      const data = readTemplateData(template, raw);
      return { ...none, mediaIds: present([data.bannerId]), eventIds: present([data.eventId]) };
    }
    case "ANNOUNCEMENT": {
      const data = readTemplateData(template, raw);
      return { ...none, mediaIds: data.pictureIds, postIds: present([data.callId]) };
    }
    default:
      return none;
  }
}

export interface TemplateProblem {
  field: string;
  message: string;
}

/** What a design needs before an issue in it can be sent, the test copy included. */
export function templateProblem(
  template: NewsletterTemplateName,
  raw: unknown,
  hasBody: boolean
): TemplateProblem | null {
  const meta = TEMPLATE_CATALOGUE[template];
  if (meta.body === "required" && !hasBody) {
    return {
      field: "body",
      message:
        template === "CLASSIC"
          ? "The issue has no body yet. Write something before sending it."
          : `${meta.bodyLabel} is empty. Write it before sending the issue.`
    };
  }
  switch (template) {
    case "DISPATCH":
      return readTemplateData(template, raw).leadId
        ? null
        : { field: "templateData.leadId", message: "Choose the lead story before sending the issue." };
    case "INVITATION":
      return readTemplateData(template, raw).eventId
        ? null
        : { field: "templateData.eventId", message: "Choose the event this invitation is for before sending it." };
    case "RESEARCH":
      return readTemplateData(template, raw).papers.length > 0
        ? null
        : { field: "templateData.papers", message: "Choose at least one paper before sending the digest." };
    case "ANNOUNCEMENT": {
      const data = readTemplateData(template, raw);
      return data.lead || hasBody
        ? null
        : { field: "templateData.lead", message: "Write the opening sentence before sending the announcement." };
    }
    default:
      return null;
  }
}
