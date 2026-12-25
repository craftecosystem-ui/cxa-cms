import { Fragment } from "react";
import Link from "next/link";

import { intlLocales } from "@/lib/i18n/format";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { voiceOf } from "@/lib/i18n/voice";

export interface AuthorName {
  name: string;
  slug: string | null;
}

export function AuthorNames({ authors, locale }: { authors: readonly AuthorName[]; locale: Locale }) {
  const record = voiceOf(locale, true);
  const names = authors.map((author, index) =>
    author.slug ? (
      <Link key={`a-${index}`} href={localizeHref(`/people/${author.slug}`, locale)} {...record}>
        {author.name}
      </Link>
    ) : (
      <span key={`a-${index}`} {...record}>
        {author.name}
      </span>
    )
  );
  if (names.length <= 1) return <>{names}</>;
  const parts = new Intl.ListFormat(intlLocales(locale), { type: "conjunction", style: "long" }).formatToParts(
    names.map((_, index) => `\u0000${index}\u0000`)
  );
  return (
    <>
      {parts.map((part, index) =>
        part.type === "literal" ? (
          <Fragment key={`l-${index}`}>{part.value}</Fragment>
        ) : (
          <Fragment key={`n-${index}`}>{names[Number(part.value.replace(/\u0000/g, ""))]}</Fragment>
        )
      )}
    </>
  );
}
