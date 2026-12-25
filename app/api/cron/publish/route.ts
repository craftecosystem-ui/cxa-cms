import { db } from "@/lib/db";
import { ok, route } from "@/lib/api";
import { assertCronAuthorised, runCronJob } from "@/lib/cron";
import { recordEvent } from "@/lib/audit";
import { resyncPublishedFlags } from "@/lib/search/index";
import { drainReindexQueue } from "@/lib/search/reindex-queue";
import { refreshPublicSite } from "@/lib/public-refresh";
import { pageRedirectSources } from "@/lib/pages";

/**
 * Scheduled publishing and automatic retirement.
 *
 * THIS JOB IS A CONVENIENCE, NOT THE MECHANISM. `livePublishable()` in lib/content-live.ts already
 * compares `publishAt` / `unpublishAt` against `now` on every read, so:
 *
 *   • a scheduled article goes live at its minute even if this has not run since yesterday, and
 *   • a stalled cron cannot leave an expired embargo readable.
 *
 * What the job actually buys is honesty in the STUDIO: without it, the status column would read
 * "Scheduled" for a piece that has been public for a week, and the audit log would have no record of
 * the moment it changed. Both of those matter to the person who has to answer "when did this go up?"
 *
 * Suggested schedule: every 10 minutes. Running it more often costs two indexed updates.
 */
export const dynamic = "force-dynamic";

export const GET = route(async (request: Request) => {
  assertCronAuthorised(request);

  const result = await runCronJob("publish", async (notes) => {
    const now = new Date();
    const failed: { id: string; reason: string }[] = [];
    let processed = 0;

    // ── SCHEDULED → PUBLISHED ────────────────────────────────────────────────
    // `publishedAt` is set to the SCHEDULED time, not to `now`. The article's own claim about when it
    // was published must not drift by however late the job happened to run.
    const duePages = await db.orm.public.Page.where({ status: "SCHEDULED", deletedAt: null })
      .where((page) => page.publishAt.lte(now))
      .select("id", "slug", "title", "publishAt", "publishedAt")
      .all();

    for (const page of duePages) {
      try {
        // A page going live for the first time takes over its address: a redirect left at that path
        // would come back the day the page is withdrawn. Its earlier renames, as a draft, wrote none.
        await db.transaction(async (tx) => {
          const published = await tx.orm.public.Page.where({ id: page.id }).updateFirst({
            status: "PUBLISHED",
            publishedAt: page.publishAt ?? now
          });
          // A page deleted for good since the read above: nothing to publish, so the pair rolls back and
          // the page is reported as failed, as it was when the update threw.
          if (!published) throw new Error(`The page ${page.id} is no longer there to publish.`);
          if (page.publishedAt === null) {
            await tx.orm.public.Redirect.where((redirect) =>
              redirect.source.in(pageRedirectSources(page.slug))
            ).deleteAndCount();
          }
        });
        await recordEvent(
          { actor: null },
          {
            action: "PUBLISH",
            entityType: "Page",
            entityId: page.id,
            entityLabel: page.title,
            after: { status: "PUBLISHED", by: "scheduler" }
          }
        );
        processed += 1;
      } catch (error) {
        failed.push({ id: page.id, reason: error instanceof Error ? error.message : String(error) });
      }
    }

    const duePosts = await db.orm.public.Post.where({ status: "SCHEDULED", deletedAt: null })
      .where((post) => post.publishAt.lte(now))
      .select("id", "slug", "title", "publishAt")
      .all();

    for (const post of duePosts) {
      try {
        const published = await db.orm.public.Post.where({ id: post.id }).updateFirst({
          status: "PUBLISHED",
          publishedAt: post.publishAt ?? now
        });
        if (!published) throw new Error(`The article ${post.id} is no longer there to publish.`);
        await recordEvent(
          { actor: null },
          {
            action: "PUBLISH",
            entityType: "Post",
            entityId: post.id,
            entityLabel: post.title,
            after: { status: "PUBLISHED", by: "scheduler" }
          }
        );
        processed += 1;
      } catch (error) {
        failed.push({ id: post.id, reason: error instanceof Error ? error.message : String(error) });
      }
    }

    // ── PUBLISHED → ARCHIVED, at `unpublishAt` ───────────────────────────────
    // ARCHIVED rather than DRAFT: the piece WAS published and its history should say so. Sending it
    // back to draft would make the revision log read as though it had never gone out.
    const expiredPages = await db.orm.public.Page.where({ status: "PUBLISHED", deletedAt: null })
      .where((page) => page.unpublishAt.lte(now))
      .updateAndCount({ status: "ARCHIVED" });
    const expiredPosts = await db.orm.public.Post.where({ status: "PUBLISHED", deletedAt: null })
      .where((post) => post.unpublishAt.lte(now))
      .updateAndCount({ status: "ARCHIVED" });

    processed += expiredPages + expiredPosts;

    if (expiredPages + expiredPosts > 0) {
      notes.push(
        `Retired ${expiredPages} page(s) and ${expiredPosts} article(s) that reached their unpublish date.`
      );
    }

    // ── Events that have finished ────────────────────────────────────────────
    // Events are NOT archived when they end. A past event is a record of what the Centre did, and the
    // /events page shows past events deliberately. This note exists so nobody adds that "missing"
    // behaviour later thinking it was an oversight.
    const { finished } = await db.orm.public.CoeEvent.where({ status: "PUBLISHED", deletedAt: null })
      .where((event) => event.endsAt.lt(now))
      .aggregate((events) => ({ finished: events.count() }));
    if (finished > 0) {
      notes.push(
        `${finished} event(s) have finished. They stay published on purpose — a past event is part of the record.`
      );
    }

    /**
     * Bring the search index's `isPublished` flag back in step.
     *
     * NOT an afterthought, and not covered by the transitions above. `isPublished` is computed at WRITE
     * time, but publication state is resolved at READ time from `publishAt`/`unpublishAt` — so it can go
     * stale with nothing more than the clock advancing:
     *
     *   • a page past its `unpublishAt` 404s at its own URL while its title keeps coming back from
     *     /search and /api/public/suggest — a withdrawn page still findable by name;
     *   • a scheduled article goes live at its minute but stays missing from the site's own search
     *     until somebody re-saves it.
     *
     * `resyncPublishedFlags` recomputes from the source rows rather than from what this pass happened to
     * transition, so a deployment whose cron has been down converges on its first run afterwards.
     */
    const resync = await resyncPublishedFlags(now);
    if (resync.corrected > 0) {
      notes.push(
        `Corrected the search index's published flag on ${resync.corrected} of ${resync.checked} indexed page(s) and article(s).`
      );
    }

    // What a category or tag rename left queued past its first 500 (lib/search/reindex-queue.ts).
    try {
      const queue = await drainReindexQueue();
      if (queue.indexed > 0) {
        notes.push(`Re-indexed ${queue.indexed} record(s) a rename left queued; ${queue.remaining} still queued.`);
      }
    } catch (error) {
      failed.push({ id: "search-reindex-queue", reason: error instanceof Error ? error.message : String(error) });
    }

    // Something went live or came down, so mark the cached pages stale the way a studio save does
    // (lib/public-refresh.ts). A small gain, stated as such: publication is resolved when a page
    // RENDERS, and a cached page re-renders on the first visit after its five-minute window (that one
    // visit is still served the previous render — stale-while-revalidate), so a due article reaches the
    // site without this job. Marking the pages stale here only
    // makes the next visit render fresh rather than the one after. `resync.corrected` counts too: it
    // means publication changed with the clock, whether or not this pass flipped it.
    if (processed > 0 || resync.corrected > 0) {
      refreshPublicSite();
      notes.push("Marked the public site's cached pages stale so the change shows on the next visit.");
    }

    return { processed, skipped: 0, failed };
  });

  return ok(result);
});
