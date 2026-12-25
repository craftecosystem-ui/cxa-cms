"use client";

import { ErrorStage } from "@/components/site/ds/ErrorStage";
import type { ErrorBoundaryProps } from "@/components/site/ErrorPanel";

export default function SiteError({ error, reset }: ErrorBoundaryProps) {
  return <ErrorStage error={error} reset={reset} />;
}
