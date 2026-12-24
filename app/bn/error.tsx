"use client";

import { ErrorPanel, type ErrorBoundaryProps } from "@/app/error";
import { bn } from "@/lib/i18n/messages/errors/bn";

/** The Bengali error boundary, inside the Bengali frame, for the same reason as app/(site)/error.tsx. */
export default function BengaliError({ error, reset }: ErrorBoundaryProps) {
  return <ErrorPanel error={error} reset={reset} locale="bn" strings={bn.error} />;
}
