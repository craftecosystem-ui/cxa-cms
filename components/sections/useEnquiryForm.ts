"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { asApiClientError, post } from "@/lib/client/fetcher";
import { fill } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locales";
import type { en as contactEn } from "@/lib/i18n/messages/contact/en";

export const HONEYPOT_FIELD = "website";
export const MAX_MESSAGE = 4000;

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FIELDS = ["name", "email", "organisation", "phone", "subject", "message"] as const;

export type EnquiryField = (typeof FIELDS)[number];
export type EnquiryStrings = typeof contactEn.form;

export function useEnquiryForm({ strings, formKey, locale }: { strings: EnquiryStrings; formKey: string; locale: Locale }) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const confirmationRef = useRef<HTMLDivElement | null>(null);
  const formErrorRef = useRef<HTMLParagraphElement | null>(null);
  const shownAtRef = useRef<number | null>(null);

  const [errors, setErrors] = useState<Partial<Record<EnquiryField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    shownAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (attempt === 0) return;
    const form = formRef.current;
    if (!form) return;
    const firstInvalid = form.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    if (document.activeElement === null || document.activeElement === document.body) {
      formErrorRef.current?.focus();
    }
  }, [attempt]);

  useEffect(() => {
    if (!sent) return;
    confirmationRef.current?.focus();
  }, [sent]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    const entries = new FormData(event.currentTarget);
    event.preventDefault();
    if (sending) return;

    const read = (field: string) => String(entries.get(field) ?? "").trim();
    const values = {
      name: read("name"),
      email: read("email"),
      organisation: read("organisation"),
      phone: read("phone"),
      subject: read("subject"),
      message: read("message")
    };

    const nextErrors: Partial<Record<EnquiryField, string>> = {};
    if (values.name.length === 0) nextErrors.name = strings.errors.nameRequired;
    if (values.email.length === 0) nextErrors.email = strings.errors.emailRequired;
    else if (!EMAIL_SHAPE.test(values.email)) nextErrors.email = strings.errors.emailShape;
    if (values.message.length === 0) nextErrors.message = strings.errors.messageRequired;
    else if (values.message.length > MAX_MESSAGE) {
      nextErrors.message = fill(strings.errors.messageTooLong, { max: String(MAX_MESSAGE) });
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError(null);
      setAttempt((count) => count + 1);
      return;
    }

    setErrors({});
    setFormError(null);
    setSending(true);
    const shownAt = shownAtRef.current;

    try {
      await post(
        "/api/public/contact",
        {
          ...values,
          formKey,
          locale,
          [HONEYPOT_FIELD]: String(entries.get(HONEYPOT_FIELD) ?? ""),
          elapsedMs: shownAt === null ? null : Math.max(0, Date.now() - shownAt),
          renderedAt: shownAt
        },
        { retryUnauthorized: false }
      );
      setSent(true);
    } catch (thrown) {
      const failure = asApiClientError(thrown);
      setFormError(failure.message);
      const serverFields = failure.fieldErrors;
      if (serverFields) {
        const mapped: Partial<Record<EnquiryField, string>> = {};
        for (const field of FIELDS) {
          const first = serverFields[field]?.[0];
          if (first) mapped[field] = first;
        }
        setErrors(mapped);
      }
      setAttempt((count) => count + 1);
    } finally {
      setSending(false);
    }
  };

  return { formRef, confirmationRef, formErrorRef, errors, formError, sending, sent, onSubmit };
}
