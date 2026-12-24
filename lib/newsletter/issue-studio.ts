import "server-only";

import type { Prisma } from "@prisma/client";

import { conflict, forbidden, notFound } from "@/lib/api";
import type { SessionUser } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import type { NewsletterIssueStatus, NewsletterTemplate } from "@/lib/enums";
import type { NewsletterIssue } from "@/lib/models";
import { canEditRecord, canPublish } from "@/lib/permissions";
import { isEmptyRichText, parseRichText } from "@/lib/richtext";
import { SCHEDULED_EDIT_NEEDS_PUBLISHING, issueSendProblem } from "@/lib/newsletter/issue-readiness";
import { fieldProblem, optionalText, requiredText } from "@/lib/studio/crud";
import { z } from "@/lib/zod";
import { richTextLinksAreSafe, UNSAFE_RICH_TEXT_LINK_MESSAGE } from "@/lib/safe-href";
import {
  EDITABLE_ISSUE_STATUSES,
  ISSUE_PREHEADER_MAX,
  ISSUE_SUBJECT_MAX,
  ISSUE_TITLE_MAX
} from "@/lib/newsletter/issues";

/**
 * The studio's side of newsletter issues: the shape the screens read, the body they write, and the two
 * permission questions every issue route asks.
 *
 * ══ WHO MAY DO WHAT — THE NEWSROOM'S RULES, BECAUSE AN ISSUE IS AN ARTICLE THAT GOES TO INBOXES ══
 *
 *   • **Write a draft, and send a test of it to yourself:** an author, for their own issue; an editor for
 *     anybody's (`canEditRecord`, exactly as a news article).
 *   • **Send it to every subscriber, schedule it, or cancel a send:** whoever may publish (`canPublish` —
 *     an editor, or anybody granted publishing). Sending a newsletter IS publishing, to a list of people
 *     who cannot un-receive it, so it takes the publishing permission and nothing less.
 *
 * Both are asked of the SERVER by every route; the screen asks the same predicates only to decide what
 * to draw (contract §1.7).
 */

/** The columns the studio's issue screens read: `.select(...ISSUE_COLUMNS)` or `.with(ISSUE)` on Prisma 8. */
export const ISSUE_COLUMNS = [
  "id",
  "title",
  "subject",
  "preheader",
  "body",
  "template",
  "templateData",
  "status",
  "scheduledAt",
  "sendStartedAt",
  "sentAt",
  "cancelledAt",
  "recipientCount",
  "sentCount",
  "failedCount",
  "suppressedCount",
  "createdById",
  "sentById",
  "createdAt",
  "updatedAt"
] as const;

type IssueColumn = (typeof ISSUE_COLUMNS)[number];

export const ISSUE = db.orm.public.NewsletterIssue.fragment((issues) => issues.select(...ISSUE_COLUMNS));

/** The same columns as a Prisma 7 `select`, built from the one list so the two cannot differ. */
export const ISSUE_SELECT = Object.fromEntries(ISSUE_COLUMNS.map((column) => [column, true])) as {
  readonly [Column in IssueColumn]: true;
};

/**
 * An issue as the screens read it, from either client. The two JSON columns are `unknown` because the
 * clients type JSON differently, and everything that reads them takes `unknown` and parses it.
 */
export type IssueRow = Omit<Pick<NewsletterIssue, IssueColumn>, "body" | "templateData"> & {
  body: unknown;
  templateData: unknown;
};

const LINE_BREAKS = /[\r\n\v\f\u0085\u2028\u2029]+/g;

function oneLine(value: string): string {
  return value.replace(LINE_BREAKS, " ").trim();
}

function oneLineOrNull(value: string | null): string | null {
  if (value === null) return null;
  const line = oneLine(value);
  return line.length > 0 ? line : null;
}

export const IssueCreateBody = z.object({
  title: requiredText(ISSUE_TITLE_MAX, "Give the issue a title. It is the heading readers see at the top.").transform(oneLine),
  subject: optionalText(ISSUE_SUBJECT_MAX).transform(oneLineOrNull),
  preheader: optionalText(ISSUE_PREHEADER_MAX).transform(oneLineOrNull),
  body: z.unknown().refine(richTextLinksAreSafe, { message: UNSAFE_RICH_TEXT_LINK_MESSAGE }).optional()
});

export const IssuePatchBody = z.object({
  title: requiredText(ISSUE_TITLE_MAX, "Give the issue a title. It is the heading readers see at the top.")
    .transform(oneLine)
    .optional(),
  subject: requiredText(ISSUE_SUBJECT_MAX, "Give the issue a subject line. It is what readers see in their inbox.")
    .transform(oneLine)
    .optional(),
  // Not `optionalText(...)`: its `.default(null)` would turn an ABSENT key into "clear the preheader".
  preheader: z
    .union([
      z.string().trim().max(ISSUE_PREHEADER_MAX, `Keep this to ${ISSUE_PREHEADER_MAX} characters or fewer.`).transform(oneLine),
      z.null()
    ])
    .optional(),
  body: z.unknown().refine(richTextLinksAreSafe, { message: UNSAFE_RICH_TEXT_LINK_MESSAGE }).optional(),
  /** The `updatedAt` the editor loaded, so two people saving the same draft cannot silently overwrite. */
  expectedUpdatedAt: z.string().trim().optional()
});

/** A body value as it should be stored: a parsed document, or null for an empty one. */
export function storedBody(value: unknown): Prisma.InputJsonValue | null {
  const doc = parseRichText(value ?? null);
  if (!doc || isEmptyRichText(doc)) return null;
  return doc as unknown as Prisma.InputJsonValue;
}

export async function loadIssue(id: string): Promise<IssueRow> {
  const issue = await db.orm.public.NewsletterIssue.where({ id, deletedAt: null }).with(ISSUE).first();
  if (!issue) throw notFound("That newsletter issue");
  return issue;
}

/** The author of the issue, or an editor. Throws the house 403 otherwise. */
export function assertMayEdit(user: SessionUser, issue: { createdById: string | null }): void {
  if (!canEditRecord(user, issue.createdById)) {
    throw forbidden("Only the issue's author or an editor can change it.");
  }
}

export function assertMaySend(user: SessionUser): void {
  if (!canPublish(user)) {
    throw forbidden("Sending a newsletter to subscribers needs publishing access. An editor can send it for you.");
  }
}

export function assertMayChangeScheduled(user: SessionUser, status: NewsletterIssueStatus): void {
  if (status === "SCHEDULED" && !canPublish(user)) throw forbidden(SCHEDULED_EDIT_NEEDS_PUBLISHING);
}

export function issueStatusesEditableBy(user: SessionUser): NewsletterIssueStatus[] {
  return canPublish(user) ? [...EDITABLE_ISSUE_STATUSES] : ["DRAFT"];
}

export function assertEditable(status: NewsletterIssueStatus): void {
  if (!EDITABLE_ISSUE_STATUSES.includes(status)) {
    throw conflict("This issue has already been sent or cancelled, so its words are fixed as they went out.");
  }
}

/**
 * An issue must have something to say before it can be sent anywhere, including to a test inbox. What
 * that means depends on its design; lib/newsletter/issue-readiness.ts says, for the studio list too.
 */
export function assertSendable(issue: {
  subject: string;
  body: unknown;
  template: NewsletterTemplate;
  templateData: unknown;
}): void {
  const problem = issueSendProblem(issue);
  if (problem) throw fieldProblem(problem.field, problem.message);
}
