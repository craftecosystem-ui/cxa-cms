import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { db } from "@/lib/db";
import { storedCrop } from "@/lib/media/crop";
import { MEDIA_FIGURE_COLUMNS } from "@/lib/media/select";
import type { MediaAsset } from "@/lib/models";
import { emailImageUrl } from "@/lib/newsletter/email-image-url";
import type { EmailImage } from "@/lib/newsletter/email-kit";
import { getObjectBytes, headObject, putObject, storageAvailable } from "@/lib/storage/client";
import { buildVariantKey } from "@/lib/storage/keys";

/**
 * Pictures for the designed newsletter templates, cut to the exact box each slot draws.
 *
 * The site's derivatives are AVIF and WebP, which most mail programs do not draw, and a newsletter slot
 * is a fixed box. So each picture an issue uses is cut ONCE to its slot at twice the size (for sharp
 * screens), as a JPEG, honouring the crop chosen in the media library, and stored beside the original
 * under its variant folder: `<original without extension>/email-<w>x<h>-<crop>.jpg`. The purge sweeps
 * that folder with the asset, so nothing outlives the picture it came from.
 *
 * The email does not point at storage. It points at the site's own picture route
 * (lib/newsletter/email-image-url.ts), which reads the same stored cut, so every picture has an https
 * address on the site's domain whether or not the bucket has a public base. The cut is made while the
 * issue renders, so the route only has to read it; a cut that cannot be made (no storage, a format sharp
 * cannot read, a network error) leaves the slot out of the email instead of sending an address that
 * would not load. Nothing here throws.
 */

export const EMAIL_MEDIA_SELECT = {
  id: true,
  kind: true,
  mimeType: true,
  objectKey: true,
  width: true,
  height: true,
  altText: true,
  caption: true,
  credit: true,
  cropX: true,
  cropY: true,
  cropWidth: true,
  cropHeight: true
} as const;

/**
 * `EMAIL_MEDIA_SELECT` on Prisma 8. The picture columns come from lib/media/select.ts, so `blurDataUrl`
 * arrives with them; nothing here reads it.
 */
export const EMAIL_MEDIA = db.orm.public.MediaAsset.fragment((asset) =>
  asset.select("id", "kind", "mimeType", ...MEDIA_FIGURE_COLUMNS)
);

/** The columns an email picture is cut from, as either client reads them. */
export type EmailMediaRow = Pick<MediaAsset, keyof typeof EMAIL_MEDIA_SELECT>;

export interface ImageBox {
  width: number;
  height: number;
}

const DENSITY = 2;
const stored = new Set<string>();

/** What names the crop in a picture's address: `full`, or a short hash of the stored crop rectangle. */
export function emailCropTag(media: EmailMediaRow): string {
  const rect = storedCrop(media);
  if (!rect) return "full";
  return createHash("sha1").update(`${rect.x},${rect.y},${rect.width},${rect.height}`).digest("hex").slice(0, 10);
}

function emailCutKey(media: EmailMediaRow, box: ImageBox, cropTag: string): string {
  return buildVariantKey({
    originalKey: media.objectKey,
    label: `email-${box.width * DENSITY}x${box.height * DENSITY}-${cropTag}`,
    format: "jpg"
  });
}

async function cutToBox(media: EmailMediaRow, box: ImageBox, key: string): Promise<Buffer> {
  const bytes = await getObjectBytes(media.objectKey);
  const upright = await sharp(bytes, { failOn: "none" }).rotate().toBuffer({ resolveWithObject: true });
  let pipeline = sharp(upright.data, { failOn: "none" });
  const rect = storedCrop(media);
  if (rect) {
    const W = upright.info.width;
    const H = upright.info.height;
    const left = Math.min(W - 1, Math.max(0, Math.round(rect.x * W)));
    const top = Math.min(H - 1, Math.max(0, Math.round(rect.y * H)));
    pipeline = pipeline.extract({
      left,
      top,
      width: Math.max(1, Math.min(W - left, Math.round(rect.width * W))),
      height: Math.max(1, Math.min(H - top, Math.round(rect.height * H)))
    });
  }
  const body = await pipeline
    .resize(box.width * DENSITY, box.height * DENSITY, { fit: "cover", position: "centre" })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 80, mozjpeg: true, progressive: true })
    .toBuffer();
  await putObject({ key, body, contentType: "image/jpeg" });
  return body;
}

export interface EmailImageLinks {
  /** `https://example.org`, no trailing slash. */
  origin: string;
  /** A test copy: its addresses carry a preview signature (see lib/newsletter/email-image-url.ts). */
  preview: boolean;
  /** Collects the id of every picture the email carries, for the drain to record on the issue. */
  used?: Set<string>;
}

/** The picture for one slot, or null when there is none to send. */
export async function emailImage(
  media: EmailMediaRow | null | undefined,
  box: ImageBox,
  links: EmailImageLinks,
  alt?: string
): Promise<EmailImage | null> {
  if (!media || media.kind !== "IMAGE" || !storageAvailable()) return null;
  const altText = (alt ?? media.altText ?? "").trim();
  const cropTag = emailCropTag(media);
  const key = emailCutKey(media, box, cropTag);
  try {
    if (!stored.has(key)) {
      if (!(await headObject(key))) await cutToBox(media, box, key);
      stored.add(key);
    }
  } catch (error) {
    console.warn("[newsletter] could not cut an email picture; the slot is left out", {
      mediaId: media.id,
      error: error instanceof Error ? error.message : String(error)
    });
    return null;
  }
  const src = emailImageUrl(links.origin, { mediaId: media.id, box, cropTag }, { preview: links.preview });
  links.used?.add(media.id);
  return { src, width: box.width, height: box.height, alt: altText };
}

/**
 * The bytes the picture route sends: the stored cut for that box and crop, or, when it is missing and
 * the crop is still the asset's current one, a fresh cut. A crop since replaced is served only while its
 * cut is still in storage. Null when there is nothing to send.
 */
export async function storedEmailImage(media: EmailMediaRow, box: ImageBox, cropTag: string): Promise<Buffer | null> {
  const key = emailCutKey(media, box, cropTag);
  if (await headObject(key)) return getObjectBytes(key);
  if (cropTag !== emailCropTag(media)) return null;
  return cutToBox(media, box, key);
}
