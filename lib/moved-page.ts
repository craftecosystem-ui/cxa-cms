import { notFound, permanentRedirect, redirect } from "next/navigation";

import { findPageRedirect, movedAddress } from "@/lib/pages";

/**
 * What a public address with nothing published behind it does: follow the redirect an editor, a rename or a
 * content script left for it, or answer 404. Every record page ends here as well as the pages an editor
 * composes, because a more specific route never falls through to the catch-all, so a renamed project's old
 * address would otherwise answer 404 with its redirect saved and unused.
 *
 * 308 for a permanent move, so the new address replaces the old one in caches, bookmarks and search
 * indexes; 307 for a temporary one, so it does not. Both go through `/moved`, which counts the visit and
 * answers with the same status (lib/pages.ts, `MOVED_PATH`).
 */
export async function leaveForMovedPage(path: string): Promise<never> {
  const moved = await findPageRedirect(path);
  if (moved?.permanent) permanentRedirect(movedAddress(path));
  if (moved) redirect(movedAddress(path));
  notFound();
}
