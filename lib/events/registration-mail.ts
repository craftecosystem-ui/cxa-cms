import "server-only";

import type { RegistrationStatus } from "@prisma/client";

import { activeAuthMailer, type RenderedAccountEmail } from "@/lib/auth/auth-mail";
import { siteUrl } from "@/lib/env";
import { CENTRE_NAME } from "@/lib/newsletter/email-kit";
import { MailSendError } from "@/lib/newsletter/mail-errors";
import { renderAccountEmail } from "@/lib/newsletter/email-layout";

/**
 * The receipt a registration sends to the address it was made with.
 *
 * ⚠ IT CARRIES NOTHING THE VISITOR TYPED. The form is public and needs no sign-in, so any address can be
 * entered; a receipt that repeated the name or the notes would let anybody send words of their choosing
 * from the Centre's domain to a stranger. It says only which event (from the database), the day, and
 * what state the registration is in. Each address can be registered once per event, so this is at most
 * one message per address per event.
 */
export function renderRegistrationReceipt(input: {
  eventTitle: string;
  eventDay: string;
  eventPath: string;
  state: RegistrationStatus;
}): RenderedAccountEmail {
  const origin = siteUrl();
  const waitlisted = input.state === "WAITLISTED";
  const title = waitlisted ? `On the waiting list: ${input.eventTitle}` : `Registration received: ${input.eventTitle}`;

  const rendered = renderAccountEmail({
    title,
    preheader: waitlisted
      ? `${input.eventTitle} is full, and this address is on its waiting list.`
      : `This address is registered for ${input.eventTitle}, ${input.eventDay}.`,
    intro: waitlisted
      ? [
          `This email address has been put on the waiting list for ${input.eventTitle}, on ${input.eventDay}. Every place is booked, so nothing is held yet.`,
          "If a place frees up, the Centre's team will be in touch. There is no need to register again."
        ]
      : [
          `This email address has been registered for ${input.eventTitle}, on ${input.eventDay}.`,
          "The place is provisional until the Centre's team confirms it with you. There is nothing else to do in the meantime."
        ],
    action: { label: "See the event", url: `${origin}${input.eventPath}` },
    outro: [
      "If you did not register, you can ignore this email; nothing else will be sent unless the Centre's team writes to you about it.",
      "To change or cancel a registration, write to the Centre through the contact page rather than registering again."
    ],
    reason: `Sent because this address was registered for an event on the ${CENTRE_NAME} website.`,
    siteName: CENTRE_NAME,
    siteOrigin: origin
  });

  return { subject: title, text: rendered.text, html: rendered.html };
}

/** True when a receipt was handed to Amazon SES; false when account mail is not set up or the send failed. */
export async function sendRegistrationReceipt(
  to: string,
  input: Parameters<typeof renderRegistrationReceipt>[0]
): Promise<boolean> {
  const mailer = activeAuthMailer();
  if (!mailer) return false;
  const receipt = renderRegistrationReceipt(input);
  try {
    await mailer.send({
      to,
      subject: receipt.subject,
      bodyText: receipt.text,
      bodyHtml: receipt.html,
      tag: "event-registration"
    });
    return true;
  } catch (error) {
    console.warn("[events] the registration receipt was not sent", error instanceof MailSendError ? error.code : "unknown");
    return false;
  }
}
