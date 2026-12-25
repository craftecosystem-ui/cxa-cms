import "server-only";

import { db } from "@/lib/db";
import type { NewsletterIssueStatus, NewsletterMailState, NewsletterTemplate } from "@/lib/enums";
import { siteUrl } from "@/lib/env";
import { siteName } from "@/lib/site-name";
import { parseRichText } from "@/lib/richtext";
import { deliverNewsletterMail, type DeliveryOutcome, type NewsletterMessage } from "@/lib/newsletter/delivery";
import {
  personaliseIssueEmail,
  renderIssueEmail,
  type RenderedIssueEmail
} from "@/lib/newsletter/email-layout";
import { richTextToEmailHtml, richTextToEmailText } from "@/lib/newsletter/email-richtext";
import { designedIssueProblem, renderDesignedIssue, type RenderIssueOptions } from "@/lib/newsletter/template-resolve";
import { listUnsubscribeHeaders } from "@/lib/newsletter/list-unsubscribe";
import { issueSendProblem, type IssueSendProblem } from "@/lib/newsletter/issue-readiness";
import { NEWSLETTER_PATH } from "@/lib/newsletter/paths";
import { mailableSubscriberWhere } from "@/lib/newsletter/subscribers";
import { oneClickUnsubscribeUrlFor, unsubscribeUrlFor } from "@/lib/newsletter/tokens";

/**
 * Newsletter issues: rendering one, queueing it for every confirmed subscriber, cancelling it, and keeping
 * its counts. The drain (lib/newsletter/drain.ts) does the sending.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ██  QUEUEING IS IDEMPOTENT TWICE OVER, AND BOTH HALVES ARE NEEDED.  ██
 *
 *   1. **The issue's status moves DRAFT/SCHEDULED → SENDING in a guarded `updateAndCount`.** Two requests
 *      (a double click, two editors, the scheduler racing a manual send) both run it; Postgres serialises
 *      them on the row lock, the second re-checks the `where` after the first commits, finds SENDING, and
 *      updates nothing. Only the request that moved the status inserts rows.
 *   2. **`(issueId, subscriberId)` is UNIQUE in the outbox, and the insert skips duplicates.** So even a
 *      code path that bypassed step 1 could not put a second copy of an issue in anybody's queue.
 *
 * ⚠ THE AUDIENCE IS `mailableSubscriberWhere()` AND NOTHING ELSE — CONFIRMED, not erased, not bounced, not
 * complained. It is taken at the moment of sending: somebody who confirms afterwards is not added, and
 * somebody who leaves afterwards is suppressed by the drain when it reaches their row.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const ISSUE_TITLE_MAX = 160;
export const ISSUE_SUBJECT_MAX = 150;
export const ISSUE_PREHEADER_MAX = 200;

/** The states an issue can be edited in. Once queued, the words are what was sent. */
export const EDITABLE_ISSUE_STATUSES: readonly NewsletterIssueStatus[] = ["DRAFT", "SCHEDULED"];

export const ISSUE_STATUS_LABELS: Record<NewsletterIssueStatus, string> = {
  DRAFT: "Draft",
  SCHEDULED: "Scheduled",
  SENDING: "Sending",
  SENT: "Sent",
  CANCELLED: "Cancelled"
};

export const ISSUE_STATUS_TONES: Record<NewsletterIssueStatus, "neutral" | "info" | "warn" | "success"> = {
  DRAFT: "neutral",
  SCHEDULED: "info",
  SENDING: "warn",
  SENT: "success",
  CANCELLED: "neutral"
};

/** The two JSON columns are `unknown`: both are parsed before use, so nothing trusts the stored shape. */
interface IssueContent {
  id: string;
  title: string;
  subject: string;
  preheader: string | null;
  body: unknown;
  template: NewsletterTemplate;
  templateData: unknown;
}

/**
 * The issue rendered once — HTML and text, with the unsubscribe URL still a placeholder.
 *
 * A CLASSIC issue renders exactly as every issue did before the designed templates; the others read
 * their chosen records first (lib/newsletter/template-resolve.ts), which is why this is async.
 */
export async function renderIssue(issue: IssueContent, options: RenderIssueOptions = {}): Promise<RenderedIssueEmail> {
  if (issue.template !== "CLASSIC") {
    return renderDesignedIssue({ ...issue, template: issue.template }, options);
  }
  const origin = siteUrl();
  const doc = parseRichText(issue.body);
  return renderIssueEmail({
    title: issue.title,
    preheader: issue.preheader,
    bodyHtml: richTextToEmailHtml(doc, { siteOrigin: origin }),
    bodyText: richTextToEmailText(doc, { siteOrigin: origin }),
    siteName: await siteName(),
    siteOrigin: origin,
    isTest: options.isTest
  });
}

/** One recipient's copy of a rendered issue. */
export function composeIssueMessage(
  rendered: RenderedIssueEmail,
  issue: { subject: string },
  recipient: { to: string; emailKey: string; subscriberId: string | null },
  kind: "ISSUE" | "ISSUE_TEST"
): NewsletterMessage {
  // The visible link opens the unsubscribe PAGE (a person confirms with a button); the header carries the
  // one-click endpoint a mail client POSTs to. Both are the same signed, non-expiring token.
  const personal = personaliseIssueEmail(
    rendered,
    recipient.subscriberId ? unsubscribeUrlFor(recipient.subscriberId) : `${siteUrl()}${NEWSLETTER_PATH}`
  );
  return {
    to: recipient.to,
    emailKey: recipient.emailKey,
    subscriberId: recipient.subscriberId,
    kind,
    subject: kind === "ISSUE_TEST" ? `[Test] ${issue.subject}` : issue.subject,
    bodyText: personal.text,
    bodyHtml: personal.html,
    headers: recipient.subscriberId ? listUnsubscribeHeaders(oneClickUnsubscribeUrlFor(recipient.subscriberId)) : [],
    actionUrl: null
  };
}

/** How many people a send would go to right now. */
export async function countIssueAudience(): Promise<number> {
  const { n } = await db.orm.public.NewsletterSubscriber.where(mailableSubscriberWhere()).aggregate((count) => ({
    n: count.count()
  }));
  return n;
}

/** Rows are inserted in slices this size, so one statement never carries an unbounded parameter list. */
const ENQUEUE_SLICE = 1000;

export type EnqueueOutcome =
  | { queued: true; recipients: number }
  /** Somebody else already queued it, or it is no longer a draft or scheduled. */
  | { queued: false; status: NewsletterIssueStatus | null; problem?: IssueSendProblem };

/**
 * Queue an issue for every mailable subscriber. Safe to call any number of times — see the header.
 *
 * `allowFrom` says which statuses may be queued from: a manual send accepts DRAFT and SCHEDULED, the
 * scheduler accepts SCHEDULED only (so a schedule withdrawn a moment ago is not sent anyway).
 */
export async function enqueueIssue(
  issueId: string,
  actorId: string | null,
  allowFrom: readonly NewsletterIssueStatus[] = ["DRAFT", "SCHEDULED"]
): Promise<EnqueueOutcome> {
  return db.transaction(
    async (tx) => {
      const columns = tx.sql.public.newsletter_issues.columns;
      const [issue] = await tx.query(
        tx.raw.sql`SELECT "subject", "body", "template", "templateData", "status", "deletedAt" FROM "newsletter_issues" WHERE "id" = ${issueId} FOR UPDATE`
          .returnsRow({
            subject: columns.subject,
            body: columns.body,
            template: columns.template,
            templateData: columns.templateData,
            status: columns.status,
            deletedAt: columns.deletedAt
          })
          .build()
      );
      if (!issue || issue.deletedAt) return { queued: false, status: null } as const;
      if (!allowFrom.includes(issue.status)) return { queued: false, status: issue.status } as const;
      const problem = issueSendProblem(issue) ?? (await designedIssueProblem(issue));
      if (problem) return { queued: false, status: issue.status, problem } as const;

      const now = new Date();
      const moved = await tx.orm.public.NewsletterIssue.where({ id: issueId, deletedAt: null })
        .where((row) => row.status.in([...allowFrom]))
        .updateAndCount({ status: "SENDING", sendStartedAt: now, sentById: actorId, cancelledAt: null });
      if (moved === 0) {
        const current = await tx.orm.public.NewsletterIssue.where({ id: issueId }).select("status").first();
        return { queued: false, status: current?.status ?? null } as const;
      }

      const audience = await tx.orm.public.NewsletterSubscriber.where(mailableSubscriberWhere())
        .select("id", "emailKey")
        .orderBy((subscriber) => subscriber.id.asc())
        .all();

      let inserted = 0;
      for (let start = 0; start < audience.length; start += ENQUEUE_SLICE) {
        const slice = audience.slice(start, start + ENQUEUE_SLICE);
        inserted += await tx.orm.public.NewsletterDelivery.createAndCount(
          slice.map((subscriber) => ({
            subscriberId: subscriber.id,
            emailKey: subscriber.emailKey,
            kind: "ISSUE" as const,
            state: "RECORDED" as const,
            subject: issue.subject,
            issueId
          })),
          // ON CONFLICT DO NOTHING, which (issueId, subscriberId) trips — the second idempotency guard.
          { onConflict: "skip" }
        );
      }

      // The row is held FOR UPDATE since the first statement, so it is there to update.
      await tx.orm.public.NewsletterIssue.where({ id: issueId }).updateAndCount({
        recipientCount: inserted,
        sentCount: 0,
        failedCount: 0,
        suppressedCount: 0,
        // An issue with nobody to send to is finished the moment it starts.
        ...(inserted === 0 ? { status: "SENT" as const, sentAt: now } : {})
      });

      return { queued: true, recipients: inserted } as const;
    },
    // A large list is thousands of inserts; the client's default twenty-second timeout (lib/database.ts) is
    // too short. The wait for a connection is the pool's `pool_timeout`.
    { timeout: 60_000 }
  );
}

/**
 * Stop an issue that is sending (or withdraw one that is scheduled). Rows already sent stay sent; rows
 * still waiting are marked CANCELLED. Returns false when there was nothing to cancel.
 */
export async function cancelIssue(issueId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const moved = await tx.orm.public.NewsletterIssue.where({ id: issueId, deletedAt: null })
      .where((row) => row.status.in(["SENDING", "SCHEDULED"]))
      .updateAndCount({ status: "CANCELLED", cancelledAt: new Date() });
    if (moved === 0) return false;
    await tx.orm.public.NewsletterDelivery.where({ issueId, kind: "ISSUE", state: "RECORDED" }).updateAndCount({
      state: "CANCELLED",
      error: "The issue was cancelled before this was sent."
    });
    return true;
  });
}

export interface IssueDeliveryCounts {
  /** Waiting in the queue, or being handed to the provider right now. */
  queued: number;
  sent: number;
  failed: number;
  suppressed: number;
  cancelled: number;
  total: number;
}

/** Live counts for one issue, from the outbox. Test copies are not counted. */
export async function issueDeliveryCounts(issueId: string): Promise<IssueDeliveryCounts> {
  const groups = await db.orm.public.NewsletterDelivery.where({ issueId, kind: "ISSUE" })
    .groupBy("state")
    .aggregate((count) => ({ count: count.count() }));
  const by = (states: NewsletterMailState[]) =>
    groups.filter((group) => states.includes(group.state)).reduce((sum, group) => sum + group.count, 0);
  return {
    queued: by(["RECORDED", "SENDING"]),
    sent: by(["SENT"]),
    failed: by(["FAILED"]),
    suppressed: by(["SUPPRESSED"]),
    cancelled: by(["CANCELLED"]),
    total: by(["RECORDED", "SENDING", "SENT", "FAILED", "SUPPRESSED", "CANCELLED"])
  };
}

/**
 * Copy the live counts onto the issue, and mark it SENT once nothing is left waiting.
 *
 * The SENT transition is guarded on SENDING, so a cancellation that lands in between wins.
 */
export async function refreshIssue(issueId: string): Promise<void> {
  const counts = await issueDeliveryCounts(issueId);
  const updated = await db.orm.public.NewsletterIssue.where({ id: issueId }).updateAndCount({
    sentCount: counts.sent,
    failedCount: counts.failed,
    suppressedCount: counts.suppressed
  });
  // Issues are tombstoned, never deleted; a missing row failed here before, and still does.
  if (updated === 0) throw new Error(`Newsletter issue ${issueId} does not exist.`);
  if (counts.queued === 0) {
    await db.orm.public.NewsletterIssue.where({ id: issueId, status: "SENDING" }).updateAndCount({
      status: "SENT",
      sentAt: new Date()
    });
  }
}

/** Every issue still SENDING — refreshed by the drain after each batch. */
export async function refreshSendingIssues(): Promise<number> {
  const sending = await db.orm.public.NewsletterIssue.where({ status: "SENDING", deletedAt: null }).select("id").all().toArray();
  for (const issue of sending) await refreshIssue(issue.id);
  return sending.length;
}

/** Queue every SCHEDULED issue whose time has come. Returns how many this call queued and how many are on hold. */
export async function enqueueDueIssues(now: Date = new Date()): Promise<{ queued: number; held: number }> {
  const due = await db.orm.public.NewsletterIssue.where({ status: "SCHEDULED", deletedAt: null })
    .where((issue) => issue.scheduledAt.lte(now))
    .select("id", "sentById")
    .all()
    .toArray();
  let queued = 0;
  let held = 0;
  for (const issue of due) {
    const outcome = await enqueueIssue(issue.id, issue.sentById, ["SCHEDULED"]);
    if (outcome.queued) queued += 1;
    else if (outcome.problem) held += 1;
  }
  return { queued, held };
}

/**
 * Send one copy of an issue to a member of staff, now.
 *
 * Recorded in the outbox as ISSUE_TEST with no subscriber, so it never counts towards the issue's figures
 * and never touches the idempotency key.
 */
export async function sendIssueTest(
  issue: IssueContent,
  recipient: { email: string; emailKey: string }
): Promise<DeliveryOutcome> {
  const rendered = await renderIssue(issue, { isTest: true });
  const message = composeIssueMessage(
    rendered,
    issue,
    { to: recipient.email, emailKey: recipient.emailKey, subscriberId: null },
    "ISSUE_TEST"
  );
  return deliverNewsletterMail(message, { issueId: issue.id });
}
