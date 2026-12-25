"use client";

import { usePathname } from "next/navigation";

import { ErrorStage } from "@/components/site/ds/ErrorStage";
import type { ErrorBoundaryProps } from "@/components/site/ErrorPanel";
import { useFrameErrorStrings } from "@/components/site/LocaleFrame";
import { localeOfPath } from "@/lib/i18n/locales";

/**
 * The error boundary of every language page, inside its frame, for the same reason as
 * app/(site)/error.tsx. The language comes from the address and the words from the frame around it
 * (components/site/LocaleFrame.tsx), so no catalogue is imported into this client file.
 */
export default function LanguageError({ error, reset }: ErrorBoundaryProps) {
  const locale = localeOfPath(usePathname());
  const strings = useFrameErrorStrings();
  return <ErrorStage error={error} reset={reset} locale={locale} strings={strings} />;
}
