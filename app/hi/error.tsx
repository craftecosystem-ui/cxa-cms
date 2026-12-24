"use client";

import { ErrorPanel, type ErrorBoundaryProps } from "@/components/site/ErrorPanel";
import { hi } from "@/lib/i18n/messages/errors/hi";

/** The Hindi error boundary, inside the Hindi frame, for the same reason as app/(site)/error.tsx. */
export default function HindiError({ error, reset }: ErrorBoundaryProps) {
  return <ErrorPanel error={error} reset={reset} locale="hi" strings={hi.error} />;
}
