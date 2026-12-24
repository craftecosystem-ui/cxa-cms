import "server-only";
import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import sharp from "sharp";
import { storedCrop } from "@/lib/media/crop";
import { publicObjectUrl } from "@/lib/media/url";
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
 * The next render of the same picture in the same slot finds the file with one HEAD request. A picture
 * that cannot be cut (no storage, a format sharp cannot read, a network error) falls back to the
 * original when that is a JPEG, PNG or GIF, and to nothing otherwise: the slot is left out of the email
 * instead of drawing a picture most readers cannot see. Nothing here throws.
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
} as const satisfies Prisma.MediaAssetSelect;

export type EmailMediaRow = Prisma.MediaAssetGetPayload<{ select: typeof EMAIL_MEDIA_SELECT }>;

export interface ImageBox {
  width: number;
  height: number;
}

const MAIL_SAFE = new Set(["image/jpeg", "image/png", "image/gif"]);
const DENSITY = 2;
const cut = new Map<string, string>();

function cropTag(media: EmailMediaRow): string {
  const rect = storedCrop(media);
  if (!rect) return "full";
  return createHash("sha1").update(`${rect.x},${rect.y},${rect.width},${rect.height}`).digest("hex").slice(0, 10);
}

async function cutToBox(media: EmailMediaRow, box: ImageBox, key: string): Promise<void> {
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
}

/** The picture for one slot, or null when there is none a mail program can draw. */
export async function emailImage(media: EmailMediaRow | null | undefined, box: ImageBox, alt?: string): Promise<EmailImage | null> {
  if (!media || media.kind !== "IMAGE") return null;
  const altText = (alt ?? media.altText ?? "").trim();
  const original = publicObjectUrl(media.objectKey);
  if (!original) return null;
  const fallback = MAIL_SAFE.has(media.mimeType) ? { src: original, width: box.width, height: box.height, alt: altText } : null;
  if (!storageAvailable()) return fallback;

  const key = buildVariantKey({
    originalKey: media.objectKey,
    label: `email-${box.width * DENSITY}x${box.height * DENSITY}-${cropTag(media)}`,
    format: "jpg"
  });
  const known = cut.get(key);
  if (known) return { src: known, width: box.width, height: box.height, alt: altText };

  try {
    if (!(await headObject(key))) await cutToBox(media, box, key);
    const src = publicObjectUrl(key);
    if (!src) return fallback;
    cut.set(key, src);
    return { src, width: box.width, height: box.height, alt: altText };
  } catch (error) {
    console.warn("[newsletter] could not cut an email picture; using the original where it is mail-safe", {
      mediaId: media.id,
      error: error instanceof Error ? error.message : String(error)
    });
    return fallback;
  }
}
