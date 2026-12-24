"use client";

import { ErrorPanel, type ErrorBoundaryProps } from "@/components/site/ErrorPanel";

/** The studio's error boundary, inside the studio's own root layout (components/site/ErrorPanel.tsx). */
export default function StudioError({ error, reset }: ErrorBoundaryProps) {
  return <ErrorPanel error={error} reset={reset} />;
}
