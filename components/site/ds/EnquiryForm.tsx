"use client";

import "@/components/site/ds/design-system.css";

import type { ReactNode } from "react";
import { ArrowRight, CheckCircle2, TriangleAlert } from "lucide-react";

import { HONEYPOT_FIELD, MAX_MESSAGE, useEnquiryForm, type EnquiryField, type EnquiryStrings } from "@/components/sections/useEnquiryForm";
import { fill } from "@/lib/i18n/format";
import { localeDir, type Locale } from "@/lib/i18n/locales";

type FormKey = keyof EnquiryStrings["inboxes"];

export interface EnquiryFormProps {
  heading: string;
  strings: EnquiryStrings;
  locale: Locale;
  formKey?: FormKey;
  lang?: "en";
  headingLang?: "en";
  privacyLang?: "en";
}

interface FieldProps {
  name: EnquiryField;
  label: string;
  note: string;
  help?: string;
  error?: string;
  children: (describedBy: string | undefined, invalid: boolean) => ReactNode;
}

function Field({ name, label, note, help, error, children }: FieldProps) {
  const helpId = help ? `enquiry-${name}-help` : undefined;
  const errorId = error ? `enquiry-${name}-error` : undefined;
  const describedBy = [errorId, helpId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="ds-field">
      <label className="ds-label" htmlFor={`enquiry-${name}`}>
        {label} <i>{note}</i>
      </label>
      {children(describedBy, Boolean(error))}
      {error ? (
        <p className="ds-help is-bad" id={errorId}>
          {error}
        </p>
      ) : null}
      {help ? (
        <p className="ds-help" id={helpId}>
          {help}
        </p>
      ) : null}
    </div>
  );
}

export function EnquiryForm({ heading, strings, locale, formKey = "general", lang, headingLang, privacyLang }: EnquiryFormProps) {
  const { formRef, confirmationRef, formErrorRef, errors, formError, sending, sent, onSubmit } = useEnquiryForm({
    strings,
    formKey,
    locale
  });
  const rtl = localeDir(locale) === "rtl";

  if (sent) {
    return (
      <div ref={confirmationRef} tabIndex={-1} className="ds-card ds-pad-l ds-stack ds-g16 ds-enquiry-sent" lang={lang}>
        <span className="ds-ring">
          <CheckCircle2 aria-hidden="true" className="ds-ic" />
        </span>
        <h2 className="ds-h3">{strings.sentTitle}</h2>
        <p className="ds-p">{strings.sentBody}</p>
        <p className="ds-help">{fill(strings.sentInbox, { inbox: strings.inboxes[formKey] })}</p>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="ds-card ds-pad-l ds-stack ds-g20 ds-enquiry"
      aria-labelledby="enquiry-title"
    >
      <h2 id="enquiry-title" className="ds-h3" lang={headingLang}>
        {heading}
      </h2>
      <div className="ds-stack ds-g20" lang={lang}>
        {formError ? (
          <p ref={formErrorRef} role="alert" tabIndex={-1} className="ds-form-error">
            <TriangleAlert aria-hidden="true" className="ds-ic is-sm" />
            <span>{formError}</span>
          </p>
        ) : null}
        <div className="ds-cols2 ds-g20">
          <Field name="name" label={strings.name} note={strings.required} error={errors.name}>
            {(describedBy, invalid) => (
              <input
                id="enquiry-name"
                className="ds-input"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={120}
                required
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </Field>
          <Field name="email" label={strings.email} note={strings.required} help={strings.emailHelp} error={errors.email}>
            {(describedBy, invalid) => (
              <input
                id="enquiry-email"
                className="ds-input"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder={strings.emailPlaceholder}
                required
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </Field>
        </div>
        <div className="ds-cols2 ds-g20">
          <Field name="organisation" label={strings.organisation} note={strings.optional} error={errors.organisation}>
            {(describedBy, invalid) => (
              <input
                id="enquiry-organisation"
                className="ds-input"
                name="organisation"
                type="text"
                autoComplete="organization"
                maxLength={160}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </Field>
          <Field name="subject" label={strings.subject} note={strings.optional} error={errors.subject}>
            {(describedBy, invalid) => (
              <input
                id="enquiry-subject"
                className="ds-input"
                name="subject"
                type="text"
                maxLength={200}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </Field>
        </div>
        <Field name="message" label={strings.message} note={strings.required} error={errors.message}>
          {(describedBy, invalid) => (
            <textarea
              id="enquiry-message"
              className="ds-input"
              name="message"
              rows={6}
              maxLength={MAX_MESSAGE}
              placeholder={strings.messagePlaceholder}
              required
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </Field>
        <div aria-hidden="true" className="ds-honeypot" style={rtl ? { right: "-9999px" } : { left: "-9999px" }}>
          <label htmlFor={`${HONEYPOT_FIELD}-field`}>{strings.honeypot}</label>
          <input id={`${HONEYPOT_FIELD}-field`} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" />
        </div>
        <div className="ds-stack ds-g16 ds-form-foot">
          <p className="ds-help" lang={privacyLang}>{strings.privacy}</p>
          <button className="ds-btn is-pri" type="submit" disabled={sending} aria-busy={sending || undefined}>
            {sending ? strings.sending : strings.submit}
            {sending ? null : <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />}
          </button>
        </div>
      </div>
    </form>
  );
}
