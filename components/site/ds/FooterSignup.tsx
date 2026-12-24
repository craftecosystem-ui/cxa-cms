"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { stripLocale } from "@/lib/i18n/locales";
import { NEWSLETTER_PATH } from "@/lib/newsletter/paths";

export function FooterSignup({ form, quiet }: { form: ReactNode; quiet: ReactNode }) {
  const path = stripLocale(usePathname());
  const onNewsletter = path === NEWSLETTER_PATH || path.startsWith(`${NEWSLETTER_PATH}/`);
  return <>{onNewsletter ? quiet : form}</>;
}
