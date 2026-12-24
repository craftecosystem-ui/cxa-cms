import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { authEnv } from "@/lib/auth/config";
import type { EmailImageBox } from "@/lib/newsletter/email-slots";

/**
 * The address a newsletter picture is fetched from: `/newsletter/media/<media id>/<w>x<h>-<crop>.jpg`
 * on the site's own domain, served by app/(site)/newsletter/media/[id]/[file]/route.ts.
 *
 * The size and the crop are in the name, so one address always means the same bytes and can be cached
 * for a year. A new crop chosen in the media library is a new address; an issue already sent keeps the
 * one it went out with, and the route still serves it while the old cut is in storage.
 *
 * A TEST COPY carries a `preview` signature. A test is usually sent from a draft, whose pictures are not
 * yet in anything published or scheduled, so without it the route would refuse every picture in the copy
 * the editor sent to check them. The signature names the one address and a date thirty days on; it is
 * an HMAC under the session secret with its own purpose string, so it can stand for nothing else.
 */

export const EMAIL_IMAGE_ROUTE = "/newsletter/media";

const FILE_NAME = /^(\d{2,3})x(\d{2,3})-(full|[0-9a-f]{10})\.jpg$/;
const MEDIA_ID = /^[A-Za-z0-9_-]{1,40}$/;
const PREVIEW_DAYS = 30;

export interface EmailImageRequest {
  mediaId: string;
  box: EmailImageBox;
  cropTag: string;
}

export function emailImagePath(request: EmailImageRequest): string {
  return `${EMAIL_IMAGE_ROUTE}/${request.mediaId}/${request.box.width}x${request.box.height}-${request.cropTag}.jpg`;
}

/** The address's parts, or null when it is not one this route could ever have issued. */
export function parseEmailImagePath(mediaId: string, fileName: string): EmailImageRequest | null {
  if (!MEDIA_ID.test(mediaId)) return null;
  const match = FILE_NAME.exec(fileName);
  if (!match) return null;
  return { mediaId, box: { width: Number(match[1]), height: Number(match[2]) }, cropTag: match[3]! };
}

function mac(path: string, expires: number): string {
  return createHmac("sha256", authEnv().secret)
    .update(`newsletter-email-image\u0000v1\u0000${path}\u0000${expires}`)
    .digest("base64url")
    .slice(0, 32);
}

/** The absolute address a design puts in its `<img>`. */
export function emailImageUrl(origin: string, request: EmailImageRequest, options: { preview: boolean; now?: Date }): string {
  const path = emailImagePath(request);
  if (!options.preview) return `${origin}${path}`;
  const expires = Math.floor((options.now ?? new Date()).getTime() / 1000) + PREVIEW_DAYS * 86_400;
  return `${origin}${path}?preview=${expires}.${mac(path, expires)}`;
}

/** True when `value` is an unexpired preview signature for exactly this address. */
export function previewAllows(request: EmailImageRequest, value: string | null, now: Date = new Date()): boolean {
  if (!value) return false;
  const [rawExpires, signature] = value.split(".");
  const expires = Number(rawExpires);
  if (!signature || !Number.isInteger(expires) || expires * 1000 < now.getTime()) return false;
  const expected = Buffer.from(mac(emailImagePath(request), expires));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
