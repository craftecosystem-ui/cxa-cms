import { after, type NextRequest } from "next/server";

import { db } from "@/lib/db";
import { findPageRedirect } from "@/lib/pages";

/**
 * The counted hop of a page redirect: `/old-page` → `/moved?from=/old-page` → the destination.
 *
 * Looks the redirect up again from the old address alone, counts the visit in `Redirect.hits` after the
 * answer has gone, and sends the visitor on with the row's own 307 or 308. `no-store`, so a browser
 * that remembered the first hop still comes back here and is counted. When the row has gone it answers
 * 404 rather than sending the visitor back to the old address, which a browser holding the first 308
 * would loop on. See `MOVED_PATH` in lib/pages.ts.
 */
export const dynamic = "force-dynamic";

const NOT_FOUND_PAGE = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found</title></head>
<body style="font-family: system-ui, sans-serif; max-width: 36rem; margin: 4rem auto; padding: 0 1.5rem; line-height: 1.6; color: #1f1d2b">
<h1 style="font-size: 1.5rem">Page not found</h1>
<p>The page this address used to lead to has been taken down.</p>
<p><a href="/">Go to the home page</a> or <a href="/search">search the site</a>.</p>
</body>
</html>`;

/** A prefetch, not a visit. The same three headers proxy.ts checks. */
function isSpeculative(request: NextRequest): boolean {
  const headers = request.headers;
  if (headers.get("next-router-prefetch") === "1") return true;
  if (headers.get("purpose") === "prefetch") return true;
  const secPurpose = headers.get("sec-purpose");
  return secPurpose !== null && secPurpose.includes("prefetch");
}

async function follow(request: NextRequest, count: boolean): Promise<Response> {
  const from = request.nextUrl.searchParams.get("from") ?? "";
  const moved = from ? await findPageRedirect(from) : null;

  if (!moved) {
    return new Response(NOT_FOUND_PAGE, {
      status: 404,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }
    });
  }

  if (count && !isSpeculative(request)) {
    after(async () => {
      try {
        await db.orm.public.Redirect.where({ id: moved.id }).updateAndCount((redirect, { fns }) => ({
          hits: fns.add(redirect.hits, 1)
        }));
      } catch (error) {
        console.error("[moved] the visit was not counted:", error instanceof Error ? error.message : String(error));
      }
    });
  }

  return new Response(null, {
    status: moved.permanent ? 308 : 307,
    headers: { location: locationFor(moved.destination), "cache-control": "no-store" }
  });
}

/**
 * A site path stays relative, as Next's own redirects are: `request.url` carries the server's own host
 * (`localhost` under `next start`), not the one the visitor asked for. Encoded through `URL` so a
 * destination with spaces or non-ASCII letters is still a valid header.
 */
function locationFor(destination: string): string {
  if (!destination.startsWith("/")) return new URL(destination).toString();
  const url = new URL(destination, "http://site.invalid");
  return `${url.pathname}${url.search}${url.hash}`;
}

export function GET(request: NextRequest): Promise<Response> {
  return follow(request, true);
}

export function HEAD(request: NextRequest): Promise<Response> {
  return follow(request, false);
}
