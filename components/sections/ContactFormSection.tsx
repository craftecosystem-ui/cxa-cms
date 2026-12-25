"use client";

/**
 * ContactFormSection — the public enquiry form. Messages land in the studio inbox named by `formKey`.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * `new FormData(event.currentTarget)` IS THE FIRST STATEMENT OF THE SUBMIT HANDLER.
 *
 * React nulls `event.currentTarget` when the handler yields, so reading the form after the first
 * `await` throws — and it throws in the one situation nobody tests, which is the retry after a
 * failure. The values are pulled out of the DOM before anything else happens (contract §10).
 *
 * THE FORM IS UNCONTROLLED, and that is what keeps a failed send from costing somebody a paragraph.
 * The inputs are never unmounted and never re-rendered from state, so a 500 from the server, a
 * dropped connection or a validation failure leaves every character exactly where it was typed.
 * Losing a long message because a request failed is the worst outcome this component has.
 *
 * SUCCESS REPLACES THE FORM. It is not a toast: `aria-live="polite"` waits its turn and never
 * interrupts, so a reader who has already tabbed away may never hear it, and a toast that has faded
 * cannot be re-read by someone wondering whether their message actually went. A panel that stays on
 * screen, says what happens next and takes focus is the only version of this that can be trusted.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * TWO SPAM SIGNALS, BOTH DECIDED ON THE SERVER. This component only carries them:
 *
 *   • a honeypot field, off screen, `tabIndex={-1}`, `autoComplete="off"` and `aria-hidden`, so no
 *     person and no screen reader ever meets it while a form-filling script fills everything it sees;
 *   • how long the form was on screen. A submission completed in under about two seconds was not
 *     typed by a human.
 *
 * Both are posted as ordinary fields. Neither is checked here — a client-side spam check is a check
 * the spammer can read, and refusing a submission in the browser only teaches them which field to
 * leave alone. `elapsedMs` is a DURATION rather than a timestamp on purpose: it is measured against
 * one clock, so a visitor whose device clock is a day out is not silently classified as a bot.
 * `renderedAt` is sent alongside it for the same window, in case the route prefers absolute times.
 */

import type { PageSection } from "@/lib/models";
import { CheckCircle2, Send, TriangleAlert } from "lucide-react";

import { Reveal } from "@/components/motion";
import { HONEYPOT_FIELD, MAX_MESSAGE, useEnquiryForm } from "@/components/sections/useEnquiryForm";
import { SectionHeading } from "@/components/site/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { fill } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, localeDir, type Locale } from "@/lib/i18n/locales";
import { en as contactEn } from "@/lib/i18n/messages/contact/en";
import type { ContactFormSectionData } from "@/lib/sections/schema";
import type { ContactSettings } from "@/lib/settings/schema";
import { cn } from "@/lib/utils";

/** Every word the form prints, in the page's language. `inboxes` mirrors `ContactSubmission.formKey`. */
export type ContactFormStrings = typeof contactEn.form;

export interface ContactFormSectionProps {
  data: ContactFormSectionData;
  section: PageSection;
  /**
   * The Centre's contact details, from the `contact` settings group.
   *
   * Passed in rather than read here, because this is a Client Component and `lib/settings/service.ts`
   * is `server-only` — the page renderer reads the group once and hands it down. Null means "not
   * available", and the details column is then simply absent rather than empty.
   */
  contact?: ContactSettings | null;
  strings?: ContactFormStrings;
  /** Posted with the enquiry, so the route answers in the language the form is shown in. */
  locale?: Locale;
  /** The language of the contact details when it is not the page's, as `lang` on those lines. */
  detailsLang?: string;
  /** The page's direction when it is right to left and `locale` does not say so: an English form there. */
  pageDir?: "rtl";
}

export function ContactFormSection({
  data,
  section,
  contact = null,
  strings = contactEn.form,
  locale = DEFAULT_LOCALE,
  detailsLang,
  pageDir
}: ContactFormSectionProps) {
  const { formRef, confirmationRef, formErrorRef, errors, formError, sending, sent, onSubmit } = useEnquiryForm({
    strings,
    formKey: data.formKey,
    locale
  });

  const hasHeading = data.heading.trim().length > 0;
  /** Is any of the header visible? Only then does it take space above the form. */
  const showsHeader =
    hasHeading || data.eyebrow.trim().length > 0 || data.body.trim().length > 0;
  const showAside = data.showContactDetails && contact !== null;

  return (
    <section id={`block-${section.id}`} className="py-20 md:py-28">
      <div className="shell">
        {/*
          ALWAYS RENDERED. This block already had the right fallback and the wrong condition around it:
          with all three fields blank it rendered no `<h2>` at all, and the confirmation panel and the
          contact-details column below are both `<h3>` — so the page went from `<h1>` straight to `<h3>`,
          a level missing from the outline a screen-reader user navigates by (contract §11).

          "Get in touch" rather than the block's registry name ("Contact form"): this heading can end up
          on screen at level 2 in the outline of a public page, and it should read as something a visitor
          would say. The heading is taken OFF SCREEN where the editor cleared it, and the margin is gated
          on there being something to see so a header that exists only for the outline leaves no gap.
        */}
        <Reveal>
          <SectionHeading
            eyebrow={data.eyebrow || undefined}
            title={hasHeading ? data.heading : strings.fallbackTitle}
            description={data.body || undefined}
            className={showsHeader ? "mb-10" : undefined}
            titleClassName={hasHeading ? undefined : "sr-only"}
          />
        </Reveal>

        <div
          className={cn(
            "grid gap-10",
            showAside ? "lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14" : "max-w-2xl"
          )}
        >
          <Reveal as="div" className="min-w-0">
            {sent ? (
              <div
                ref={confirmationRef}
                tabIndex={-1}
                className="rounded-lg border border-line-200 bg-card p-6 outline-hidden sm:p-8"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-success-100 text-success-600">
                  <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
                </span>

                <h3 className="display-title mt-4 text-xl">{strings.sentTitle}</h3>

                <p className="prose-measure mt-2 text-sm leading-relaxed text-ink-700">
                  {data.successMessage || strings.sentBody}
                </p>

                <p className="mt-4 text-xs text-ink-500">
                  {fill(strings.sentInbox, { inbox: strings.inboxes[data.formKey] })}
                </p>
              </div>
            ) : (
              <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
                {formError ? (
                  // `role="alert"` and not a toast: this is the reason the message did not send, and
                  // it has to stay on screen next to the button that failed.
                  <p
                    ref={formErrorRef}
                    role="alert"
                    tabIndex={-1}
                    className="flex items-start gap-2.5 rounded-md border border-error-200 bg-error-100 px-4 py-3 text-sm text-error-700 outline-hidden"
                  >
                    <TriangleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </p>
                ) : null}

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label={strings.name} required requiredLabel={strings.required} error={errors.name}>
                    <Input name="name" autoComplete="name" maxLength={120} />
                  </Field>

                  <Field
                    label={strings.email}
                    required
                    requiredLabel={strings.required}
                    error={errors.email}
                    help={strings.emailHelp}
                  >
                    <Input name="email" type="email" autoComplete="email" maxLength={254} />
                  </Field>

                  {data.showOrganisationField ? (
                    <Field label={strings.organisation} error={errors.organisation}>
                      <Input name="organisation" autoComplete="organization" maxLength={160} />
                    </Field>
                  ) : null}

                  {data.showPhoneField ? (
                    <Field
                      label={strings.phone}
                      error={errors.phone}
                      help={strings.phoneHelp}
                    >
                      <Input name="phone" type="tel" autoComplete="tel" maxLength={40} />
                    </Field>
                  ) : null}
                </div>

                <Field label={strings.subject} error={errors.subject}>
                  <Input name="subject" maxLength={200} />
                </Field>

                <Field
                  label={strings.message}
                  required
                  requiredLabel={strings.required}
                  error={errors.message}
                  help={strings.messageHelp}
                >
                  <Textarea name="message" rows={7} maxLength={MAX_MESSAGE} />
                </Field>

                {/*
                  THE HONEYPOT. Off screen rather than `display: none`, because the cheapest scripts
                  skip hidden fields but fill everything that has a label. `aria-hidden` and
                  `tabIndex={-1}` together mean no keyboard and no screen reader can reach it.
                  Off the right edge on a right-to-left page: there the left is where the page scrolls to.
                */}
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    ...((pageDir ?? localeDir(locale)) === "rtl" ? { right: "-9999px" } : { left: "-9999px" }),
                    top: 0
                  }}
                  className="h-px w-px overflow-hidden"
                >
                  <label htmlFor={`${HONEYPOT_FIELD}-field`}>{strings.honeypot}</label>
                  <input
                    id={`${HONEYPOT_FIELD}-field`}
                    name={HONEYPOT_FIELD}
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  {/*
                    `isLoading` is deliberately NOT used. `Button` mounts its label inside a polite
                    live region already, so changing the words IS the announcement; `isLoading` would
                    append its own "— working" and the reader would hear "Sending… — working".
                  */}
                  <Button
                    type="submit"
                    disabled={sending}
                    aria-busy={sending || undefined}
                    icon={sending ? undefined : Send}
                  >
                    {sending ? strings.sending : data.submitLabel || strings.submit}
                  </Button>

                  <p className="text-xs leading-relaxed text-ink-500">{strings.privacy}</p>
                </div>
              </form>
            )}
          </Reveal>

          {showAside && contact ? (
            <ContactDetails
              contact={contact}
              title={strings.detailsTitle}
              lang={detailsLang}
              numberDir={localeDir(locale) === "rtl" ? "ltr" : undefined}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}

function ContactDetails({
  contact,
  title,
  lang,
  numberDir
}: {
  contact: ContactSettings;
  title: string;
  lang?: string;
  /** `"ltr"` on a right-to-left page, so a telephone number keeps its `+` and digits in order. */
  numberDir?: "ltr";
}) {
  const addressLines = [
    contact.addressLine1,
    contact.addressLine2,
    [contact.city, contact.state].filter(Boolean).join(", "),
    [contact.postalCode, contact.country].filter(Boolean).join(" ")
  ]
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const departments = contact.departments.filter((department) => department.name.trim().length > 0);

  // Nothing has been filled in yet. An empty bordered column beside the form is a hole; no column at
  // all is simply a one-column form, which is a complete design in itself.
  if (
    addressLines.length === 0 &&
    contact.email.length === 0 &&
    contact.phone.length === 0 &&
    departments.length === 0
  ) {
    return null;
  }

  return (
    <Reveal as="aside" delay={0.08} className="min-w-0">
      <div className="rounded-lg border border-line-200 bg-surface-50 p-6">
        <h3 className="field-label">{title}</h3>

        {addressLines.length > 0 ? (
          <address lang={lang} className="mt-3 text-sm not-italic leading-relaxed text-ink-700">
            {addressLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
        ) : null}

        {contact.email || contact.phone ? (
          <ul className="mt-4 flex flex-col gap-1.5 text-sm">
            {contact.email ? (
              <li>
                <a
                  href={`mailto:${contact.email}`}
                  className="font-medium text-purple-700 transition-colors hover:text-purple-800"
                >
                  {contact.email}
                </a>
              </li>
            ) : null}
            {contact.phone ? (
              <li>
                <a
                  // A telephone number is a link on every device that can dial and harmless on the
                  // ones that cannot.
                  href={`tel:${contact.phone.replace(/\s+/g, "")}`}
                  dir={numberDir}
                  className="font-medium text-purple-700 transition-colors hover:text-purple-800"
                >
                  {contact.phone}
                </a>
              </li>
            ) : null}
          </ul>
        ) : null}

        {departments.length > 0 ? (
          <dl lang={lang} className="mt-5 flex flex-col gap-4 border-t border-line-200 pt-5">
            {departments.map((department) => (
              <div key={department.name}>
                <dt className="text-sm font-semibold text-ink-900">{department.name}</dt>
                <dd className="mt-0.5 text-sm leading-relaxed text-ink-500">
                  {department.note ? <span className="block">{department.note}</span> : null}
                  {department.email ? (
                    <a
                      href={`mailto:${department.email}`}
                      className="text-purple-700 transition-colors hover:text-purple-800"
                    >
                      {department.email}
                    </a>
                  ) : null}
                  {department.email && department.phone ? <span> · </span> : null}
                  {department.phone ? <span dir={numberDir}>{department.phone}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </Reveal>
  );
}
