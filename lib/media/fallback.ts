import type { JsonValue } from "@prisma/orm-framework/contract";

import type { Picture } from "@/lib/media/screens";
import { mediaSrc, type MediaLike } from "@/lib/media/url";

export interface CoverSlot<M> {
  coverId: string | null;
  coverScreens: JsonValue | null;
  cover: M | null;
}

export function shows(media: MediaLike | null | undefined, picture?: Picture | null): boolean {
  return Boolean(mediaSrc(picture?.[0]?.media ?? media));
}

export function coverOr<M extends MediaLike, R extends CoverSlot<M>>(row: R, ...fallbacks: (CoverSlot<M> | null | undefined)[]): R {
  if (row.coverId && shows(row.cover)) return row;
  for (const slot of fallbacks) {
    if (slot?.coverId && shows(slot.cover)) {
      return { ...row, coverId: slot.coverId, coverScreens: slot.coverScreens, cover: slot.cover };
    }
  }
  return row;
}

export function firstCover<M extends MediaLike>(...slots: (CoverSlot<M> | null | undefined)[]): CoverSlot<M> {
  return coverOr<M, CoverSlot<M>>({ coverId: null, coverScreens: null, cover: null }, ...slots);
}

export function galleryCover<M>(rows: readonly { assetId: string; assetScreens: JsonValue | null; asset: M | null }[] | null | undefined): CoverSlot<M> | null {
  const first = rows?.[0];
  return first ? { coverId: first.assetId, coverScreens: first.assetScreens, cover: first.asset } : null;
}
