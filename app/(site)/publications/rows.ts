import { or, type CollectionRowOf } from "@prisma/orm-postgres/orm-client";

import type { PublicationRowData } from "@/components/site/ds/PublicationRow";
import { publicationDisplayVenue } from "@/lib/citation";
import { db } from "@/lib/db";
import { translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import type { Locale } from "@/lib/i18n/locales";
import { safeExternalHref } from "@/lib/safe-href";

import { doiUrl } from "./filters";

export const publicationRowSelect = db.orm.public.Publication.fragment((publications) =>
  publications
    .select(
      "id",
      "slug",
      "kind",
      "title",
      "authorLine",
      "venue",
      "publisher",
      "volume",
      "issue",
      "pages",
      "year",
      "doi",
      "patentNumber",
      "arxivId",
      "url",
      "pdfFileId"
    )
    .include("researchArea", (area) => area.select("id", "slug", "title", "summary"))
);

type ListRow = CollectionRowOf<ReturnType<typeof publicationRowSelect>>;

export async function publicationRows(locale: Locale, rows: readonly ListRow[]): Promise<PublicationRowData[]> {
  const wanted = [...new Set(rows.flatMap((row) => (row.pdfFileId ? [row.pdfFileId] : [])))];
  const now = new Date();
  const areaRows = rows.flatMap((row) => (row.researchArea ? [row.researchArea] : []));
  const [files, areas] = await Promise.all([
    wanted.length > 0
      ? db.orm.public.FileAsset.where({ deletedAt: null, isPublic: true })
          .where((file) => file.id.in(wanted))
          .where((file) => or(file.expiresAt.isNull(), file.expiresAt.gt(now)))
          .select("id", "slug")
          .all()
      : Promise.resolve([]),
    translateRecords(locale, areaRows, RECORD_FIELDS.researchArea)
  ]);
  const fileById = new Map(files.map((file) => [file.id, file]));
  const areaById = new Map(
    areaRows.map((area, index) => {
      const translated = areas[index];
      return [area.id, { slug: area.slug, title: translated?.value.title ?? area.title, english: translated ? !translated.translated : false }];
    })
  );
  return rows.map((row) => {
    const doi = doiUrl(row.doi);
    const external = doi ?? safeExternalHref(row.url);
    const file = row.pdfFileId ? fileById.get(row.pdfFileId) : undefined;
    return {
      id: row.id,
      slug: row.slug,
      kind: row.kind,
      title: row.title,
      authorLine: row.authorLine,
      venue: publicationDisplayVenue(row),
      year: row.year,
      area: row.researchArea ? areaById.get(row.researchArea.id) ?? null : null,
      external: external ? { href: external, doi: Boolean(doi) } : null,
      pdf: file ? { href: `/api/public/files/${file.slug}` } : null
    };
  });
}

