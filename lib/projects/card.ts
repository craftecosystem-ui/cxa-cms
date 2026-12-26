import type { JsonValue } from "@prisma/orm-framework/contract";
import type { CollectionRowOf } from "@prisma/orm-postgres/orm-client";

import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import type { Locale } from "@/lib/i18n/locales";
import { loadTranslations, translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { pictureIn, pictureSources, picturesIn } from "@/lib/i18n/lines";
import { coverOr, galleryCover } from "@/lib/media/fallback";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type Picture, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import { leadOf } from "@/lib/projects/lead";

const CARD_MEMBER_LIMIT = 8;

export const projectCardSelect = db.orm.public.Project.fragment((projects) =>
  projects
    .select("id", "slug", "title", "tagline", "summary", "state", "startedOn", "coverId", "coverScreens")
    .include("cover", (cover) => cover.with(MEDIA_IMAGE))
    .include("researchArea", (area) =>
      area.select("id", "slug", "title", "summary", "coverId", "coverScreens").include("cover", (cover) => cover.with(MEDIA_IMAGE))
    )
    .include("media", (media) =>
      media
        .where((row) => row.asset.some({ kind: "IMAGE", deletedAt: null }))
        .orderBy([(row) => row.position.asc(), (row) => row.assetId.asc()])
        .limit(1)
        .select("assetId", "assetScreens")
        .include("asset", (asset) => asset.with(MEDIA_IMAGE))
    )
    .include("members", (members) =>
      members
        .where((member) => member.person.some({ ...liveStatusWhere(), isVisible: true }))
        .orderBy([(member) => member.position.asc(), (member) => member.personId.asc()])
        .limit(CARD_MEMBER_LIMIT)
        .select("role")
        .include("person", (person) => person.select("name"))
    )
);

export type ProjectCardRow = CollectionRowOf<ReturnType<typeof projectCardSelect>>;

export interface ProjectCardData {
  id: string;
  slug: string;
  title: string;
  line: string;
  state: ProjectCardRow["state"];
  startYear: number | null;
  lead: string | null;
  english: boolean;
  area: { slug: string; title: string; english: boolean } | null;
  cover: ProjectCardRow["cover"];
  picture: Picture | null;
}

function framingOf(value: JsonValue | null | undefined): ScreenFraming | null {
  return (value ?? null) as unknown as ScreenFraming | null;
}

export async function projectCards(locale: Locale, records: readonly ProjectCardRow[]): Promise<ProjectCardData[]> {
  const rows = records.map((row) => coverOr(row, galleryCover(row.media), row.researchArea));
  const areaRows = rows.flatMap((row) => (row.researchArea ? [row.researchArea] : []));
  const framings = rows.map((row) => framingOf(row.coverScreens));
  const [projects, areas, framingMedia, pictures] = await Promise.all([
    translateRecords(locale, rows, RECORD_FIELDS.project),
    translateRecords(locale, areaRows, RECORD_FIELDS.researchArea),
    framingAssets(...framings).then((framed) => picturesIn(locale, framed)),
    loadTranslations(locale, pictureSources(rows.map((row) => row.cover)))
  ]);
  const areaById = new Map(
    areaRows.map((area, index) => {
      const translated = areas[index];
      return [area.id, { slug: area.slug, title: translated?.value.title ?? area.title, english: translated ? !translated.translated : false }];
    })
  );
  return rows.map((row, index) => {
    const translated = projects[index];
    const value = translated?.value ?? row;
    const cover = pictureIn(pictures, row.cover);
    return {
      id: row.id,
      slug: row.slug,
      title: value.title,
      line: value.tagline?.trim() || value.summary?.trim() || "",
      state: row.state,
      startYear: row.startedOn ? row.startedOn.getUTCFullYear() : null,
      lead: leadOf(row.members)?.person?.name ?? null,
      english: translated ? !translated.translated : false,
      area: row.researchArea ? areaById.get(row.researchArea.id) ?? null : null,
      cover,
      picture: pictureFromMap(row.coverId, framings[index] ?? null, withBaseAsset(framingMedia, row.coverId, cover))
    };
  });
}
