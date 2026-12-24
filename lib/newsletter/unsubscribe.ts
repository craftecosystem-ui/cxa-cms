import "server-only";

import { prisma } from "@/lib/db";
import type { Locale } from "@/lib/i18n/locales";
import { sendUnsubscribeReceipt, subscriberLocale } from "@/lib/newsletter/delivery";
import type { NewsletterTokenSubscriber } from "@/lib/newsletter/tokens";

/**
 * The unsubscribe write, shared by the two ways in: the form on the unsubscribe page
 * (app/api/public/newsletter/unsubscribe) and the RFC 8058 one-click POST from a mail client
 * (app/api/public/newsletter/one-click). One implementation, so the two cannot drift on the details that
 * matter — that the row is KEPT as a suppression record, that the confirmation nonce is cleared, and that
 * the guarded update lets exactly one of two simultaneous clicks own the transition.
 *
 * The reasoning behind each of those is set out in the unsubscribe route's header; it is not repeated here.
 */

export type UnsubscribeOutcome =
  /** No row for that address, or an erased one. The reader's intent is already true. */
  | "not-found"
  /** It was already UNSUBSCRIBED, or another request made the change a moment earlier. */
  | "already"
  /** This call moved it to UNSUBSCRIBED. */
  | "unsubscribed";

/**
 * The outcome, with the subscriber's stored language when there is a subscriber: the page that answers
 * is in that language, whichever language's page the button was pressed on. `null` exactly when there is
 * no row to read it from.
 */
export type UnsubscribeResult =
  | { outcome: "not-found"; locale: null }
  | { outcome: "already" | "unsubscribed"; locale: Locale };

/**
 * The stored language of the subscriber a token names, for the one-click GET's redirect; `null` for no
 * row or an erased one. Only reads, so a link scanner's fetch changes nothing.
 */
export async function subscriberLanguage(subscriber: NewsletterTokenSubscriber): Promise<Locale | null> {
  const row = await prisma.newsletterSubscriber.findUnique({
    where: subscriber,
    select: { locale: true, deletedAt: true }
  });
  return row && row.deletedAt === null ? subscriberLocale(row.locale) : null;
}

export async function unsubscribeAddress(
  subscriber: NewsletterTokenSubscriber,
  options: {
    /**
     * Send the "you have been unsubscribed" receipt on a CONFIRMED → UNSUBSCRIBED transition.
     *
     * True for the page, where the reader pressed a button and a receipt answers "did it work?". FALSE
     * for one-click: the mail client already shows its own confirmation, and a message arriving straight
     * after the reader pressed "Unsubscribe" in their inbox reads as the sender ignoring them.
     */
    receipt: boolean;
  }
): Promise<UnsubscribeResult> {
  const row = await prisma.newsletterSubscriber.findUnique({
    where: subscriber,
    select: { id: true, email: true, emailKey: true, status: true, deletedAt: true, locale: true }
  });

  if (!row || row.deletedAt !== null) return { outcome: "not-found", locale: null };
  const locale = subscriberLocale(row.locale);
  if (row.status === "UNSUBSCRIBED") return { outcome: "already", locale };

  const changed = await prisma.newsletterSubscriber.updateMany({
    where: { id: row.id, status: { in: ["PENDING", "CONFIRMED"] }, deletedAt: null },
    data: {
      status: "UNSUBSCRIBED",
      unsubscribedAt: new Date(),
      // ⚠ Security-relevant: an unspent confirmation link must not be able to put them back.
      confirmationToken: null,
      confirmationExpiresAt: null
    }
  });

  if (changed.count === 0) return { outcome: "already", locale };

  /**
   * Anything still queued for this address is now addressed to somebody who asked to stop. The drain
   * would suppress each row when it reached it; doing it here means the studio's counts say so at once.
   */
  await prisma.newsletterDelivery.updateMany({
    where: { subscriberId: row.id, state: "RECORDED", kind: { in: ["ISSUE", "WELCOME", "ALREADY_SUBSCRIBED"] } },
    data: { state: "SUPPRESSED", error: "The subscriber unsubscribed before this was sent." }
  });

  if (options.receipt && row.status === "CONFIRMED") {
    await sendUnsubscribeReceipt({ to: row.email, emailKey: row.emailKey, subscriberId: row.id, locale });
  }

  return { outcome: "unsubscribed", locale };
}
