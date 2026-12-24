import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { parseEmailImagePath, previewAllows } from "@/lib/newsletter/email-image-url";
import { EMAIL_MEDIA, storedEmailImage } from "@/lib/newsletter/email-images";
import { newsletterMayServe } from "@/lib/newsletter/email-media-access";
import { isEmailImageBox } from "@/lib/newsletter/email-slots";
import { storageAvailable } from "@/lib/storage/client";

/**
 * A newsletter picture, on the site's own domain: `/newsletter/media/<media id>/<w>x<h>-<crop>.jpg`.
 *
 * The designed templates point every `<img>` here (lib/newsletter/email-image-url.ts), so a picture in
 * a sent email never depends on the bucket having a public address. The bytes are the JPEG cut the
 * render stored beside the original (lib/newsletter/email-images.ts).
 *
 * WHAT IT WILL SEND. Only a size some design actually draws (lib/newsletter/email-slots.ts), and only a
 * picture lib/newsletter/email-media-access.ts allows: on a published record, or in a scheduled or sent
 * issue. A test copy's addresses carry a preview signature instead. Everything else is a 404, cached for
 * a minute so a picture that has just been published is not refused for long.
 *
 * THE ALLOWANCE IS DECIDED BEFORE STORAGE IS CONSULTED. A picture the route may send, on a deployment with
 * no object storage (CI, a preview without a bucket), is a 503: storage being absent is a deployment state,
 * as `requireStorage` treats it, not a refusal. So the 404 always means the allowance said no, and the
 * smoke run (scripts/smoke.ts, "newsletter pictures") can tell a draft's refused cover from a live one's.
 *
 * CACHING. One address always means the same bytes (the size and crop are in the name), so a success is
 * cacheable for a year, by mail programs' image proxies and by Vercel's edge alike. `s-maxage` is what
 * the edge reads.
 */

export const dynamic = "force-dynamic";

const YEAR = 31_536_000;

function unavailable(): Response {
  return new Response("Picture unavailable", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

function refused(): Response {
  return new Response("Not found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=60, s-maxage=60" }
  });
}

type Context = { params: Promise<{ id: string; file: string }> };

export async function GET(request: NextRequest, context: Context): Promise<Response> {
  const { id, file } = await context.params;
  const wanted = parseEmailImagePath(id, file);
  if (!wanted || !isEmailImageBox(wanted.box)) return refused();

  const media = await db.orm.public.MediaAsset.where({ id: wanted.mediaId, deletedAt: null, kind: "IMAGE" })
    .with(EMAIL_MEDIA)
    .first();
  if (!media) return refused();

  const preview = previewAllows(wanted, request.nextUrl.searchParams.get("preview"));
  if (!preview && !(await newsletterMayServe(media.id))) return refused();
  if (!storageAvailable()) return unavailable();

  let bytes: Buffer | null;
  try {
    bytes = await storedEmailImage(media, wanted.box, wanted.cropTag);
  } catch (error) {
    console.warn("[newsletter] a picture could not be read from storage", {
      mediaId: media.id,
      error: error instanceof Error ? error.message : String(error)
    });
    return unavailable();
  }
  if (!bytes) return refused();

  const lifetime = preview ? 86_400 : YEAR;
  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(bytes.length),
      "Cache-Control": `public, max-age=${lifetime}, s-maxage=${lifetime}${preview ? "" : ", immutable"}`,
      "Cross-Origin-Resource-Policy": "cross-origin",
      "X-Robots-Tag": "noindex"
    }
  });
}
