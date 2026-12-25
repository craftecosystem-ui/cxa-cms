import { or, type CollectionRowOf } from "@prisma/orm-postgres/orm-client";

import type { PublicationRowData } from "@/components/site/ds/PublicationRow";
import { publicationDisplayVenue } from "@/lib/citation";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import { translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { firstCover } from "@/lib/media/fallback";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import { fullAuthorList } from "@/lib/publications/authors";
import type { Locale } from "@/lib/i18n/locales";
import { safeExternalHref } from "@/lib/safe-href";

import { doiUrl } from "./filters";

const COVER_PROJECTS = 4;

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
    .include("researchArea", (area) =>
      area.select("id", "slug", "title", "summary", "coverId", "coverScreens").include("cover", (cover) => cover.with(MEDIA_IMAGE))
    )
    .include("projects", (projects) =>
      projects
        .where(liveStatusWhere())
        .orderBy([(project) => project.sortOrder.asc(), (project) => project.id.asc()])
        .limit(COVER_PROJECTS)
        .select("coverId", "coverScreens")
        .include("cover", (cover) => cover.with(MEDIA_IMAGE))
    )
    .include("authors", (authors) =>
      authors
        .where((author) => author.person.some({ ...liveStatusWhere(), isVisible: true }))
        .orderBy((author) => author.position.asc())
        .select("position")
        .include("person", (person) => person.select("slug", "name"))
    )
);

type ListRow = CollectionRowOf<ReturnType<typeof publicationRowSelect>>;

function authorsOf(row: ListRow): { name: string; slug: string | null }[] {
  const centre = row.authors.flatMap((author) => (author.person ? [author.person] : []));
  const { authors, unplaced } = fullAuthorList(row.authorLine, centre);
  return [...authors, ...unplaced.map((person) => ({ name: person.name, person }))].map((author) => ({
    name: author.name,
    slug: author.person?.slug ?? null
  }));
}

export async function publicationRows(locale: Locale, rows: readonly ListRow[]): Promise<PublicationRowData[]> {
  const wanted = [...new Set(rows.flatMap((row) => (row.pdfFileId ? [row.pdfFileId] : [])))];
  const now = new Date();
  const areaRows = rows.flatMap((row) => (row.researchArea ? [row.researchArea] : []));
  const covers = rows.map((row) => firstCover(...row.projects, row.researchArea));
  const framings = covers.map((cover) => (cover.coverScreens ?? null) as unknown as ScreenFraming | null);
  const [files, areas, framingMedia] = await Promise.all([
    wanted.length > 0
      ? db.orm.public.FileAsset.where({ deletedAt: null, isPublic: true })
          .where((file) => file.id.in(wanted))
          .where((file) => or(file.expiresAt.isNull(), file.expiresAt.gt(now)))
          .select("id", "slug")
          .all()
      : Promise.resolve([]),
    translateRecords(locale, areaRows, RECORD_FIELDS.researchArea),
    framingAssets(...framings)
  ]);
  const fileById = new Map(files.map((file) => [file.id, file]));
  const areaById = new Map(
    areaRows.map((area, index) => {
      const translated = areas[index];
      return [area.id, { slug: area.slug, title: translated?.value.title ?? area.title, english: translated ? !translated.translated : false }];
    })
  );
  return rows.map((row, index) => {
    const cover = covers[index];
    const doi = doiUrl(row.doi);
    const external = doi ?? safeExternalHref(row.url);
    const file = row.pdfFileId ? fileById.get(row.pdfFileId) : undefined;
    return {
      id: row.id,
      slug: row.slug,
      kind: row.kind,
      title: row.title,
      authors: authorsOf(row),
      venue: publicationDisplayVenue(row),
      year: row.year,
      area: row.researchArea ? areaById.get(row.researchArea.id) ?? null : null,
      external: external ? { href: external, doi: Boolean(doi) } : null,
      pdf: file ? { href: `/api/public/files/${file.slug}` } : null,
      cover:
        cover?.coverId && cover.cover
          ? {
              media: cover.cover,
              picture: pictureFromMap(cover.coverId, framings[index] ?? null, withBaseAsset(framingMedia, cover.coverId, cover.cover))
            }
          : null
    };
  });
}

