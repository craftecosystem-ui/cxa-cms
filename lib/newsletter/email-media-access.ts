import "server-only";
import { or } from "@prisma/orm-postgres/orm-client";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import { templateReferences } from "@/lib/newsletter/template-data";
import { textList } from "@/lib/sql";

/**
 * Which pictures the public newsletter picture route may send.
 *
 * Only a picture that a reader could already see, or that an issue has gone out with:
 *   • the cover of a live story, event or craft, the photo of a live person, or the avatar of a live
 *     story's author; or
 *   • a picture a scheduled, sending or sent issue carries: recorded on the issue by the drain as it
 *     rendered the copy it sent (`emailMediaIds`), whatever has happened to its record since; or, for an
 *     issue not yet rendered, chosen in its fields or the cover, photo or avatar of a record it chose.
 * A cancelled or deleted issue counts for nothing. Anything else is a 404, so the route cannot be used to
 * fetch a draft's pictures by guessing ids.
 */

const COUNTED_ISSUES = db.orm.public.NewsletterIssue.fragment((issues) =>
  issues
    .where({ deletedAt: null })
    .where((issue) => issue.template.neq("CLASSIC"))
    .where((issue) => issue.status.in(["SCHEDULED", "SENDING", "SENT"]))
);

/** Adds the pictures an issue's email carries to the issue's record of them. */
export async function recordIssueMedia(issueId: string, mediaIds: ReadonlySet<string>): Promise<void> {
  if (mediaIds.size === 0) return;
  const issue = await db.orm.public.NewsletterIssue.where({ id: issueId }).select("emailMediaIds").first();
  if (!issue) return;
  const known = new Set(issue.emailMediaIds);
  const missing = [...mediaIds].filter((id) => !known.has(id));
  if (missing.length === 0) return;
  // An append in the one statement, as Prisma 7's `push` was, so two drains recording at once both land.
  await db.orm.public.NewsletterIssue.where({ id: issueId }).updateAndCount((row, { fns }) => ({
    emailMediaIds: fns.raw`array_cat(${row.emailMediaIds}, ${textList(missing)})`.returns("pg/text@1")
  }));
}

async function recordedInCountedIssue(mediaId: string): Promise<boolean> {
  const { n } = await db.orm.public.NewsletterIssue.with(COUNTED_ISSUES)
    .where((issue, { fns }) => fns.raw`${mediaId} = ANY(${issue.emailMediaIds})`.returns("pg/bool@1"))
    .aggregate((count) => ({ n: count.count() }));
  return n > 0;
}

async function onPublishedRecord(mediaId: string): Promise<boolean> {
  const counts = await Promise.all([
    // ⚠ No publication test on the story: this is the query Prisma 7 ran, whose `OR` replaced the one
    // `livePublishableWhere()` spread in, so it asked only for a story not in the recycle bin.
    db.orm.public.Post.where({ deletedAt: null })
      .where((post) => or(post.coverId.eq(mediaId), post.author.some((author) => author.avatarId.eq(mediaId))))
      .aggregate((count) => ({ n: count.count() })),
    db.orm.public.CoeEvent.where({ ...liveStatusWhere(), coverId: mediaId }).aggregate((count) => ({ n: count.count() })),
    db.orm.public.Craft.where({ ...liveStatusWhere(), coverId: mediaId }).aggregate((count) => ({ n: count.count() })),
    db.orm.public.Person.where({ ...liveStatusWhere(), photoId: mediaId }).aggregate((count) => ({ n: count.count() }))
  ]);
  return counts.some(({ n }) => n > 0);
}

async function inCountedIssue(mediaId: string): Promise<boolean> {
  const issues = await db.orm.public.NewsletterIssue.with(COUNTED_ISSUES).select("template", "templateData").all();
  const posts = new Set<string>();
  const events = new Set<string>();
  const crafts = new Set<string>();
  for (const issue of issues) {
    const refs = templateReferences(issue.template, issue.templateData);
    if (refs.mediaIds.includes(mediaId)) return true;
    refs.postIds.forEach((id) => posts.add(id));
    refs.eventIds.forEach((id) => events.add(id));
    refs.craftIds.forEach((id) => crafts.add(id));
  }
  const counts = await Promise.all([
    posts.size
      ? db.orm.public.Post.where((post) => post.id.in([...posts]))
          .where((post) => or(post.coverId.eq(mediaId), post.author.some((author) => author.avatarId.eq(mediaId))))
          .aggregate((count) => ({ n: count.count() }))
      : { n: 0 },
    events.size
      ? db.orm.public.CoeEvent.where((event) => event.id.in([...events]))
          .where((event) =>
            or(
              event.coverId.eq(mediaId),
              event.speakers.some((speaker) => speaker.person.some((person) => person.photoId.eq(mediaId)))
            )
          )
          .aggregate((count) => ({ n: count.count() }))
      : { n: 0 },
    crafts.size
      ? db.orm.public.Craft.where((craft) => craft.id.in([...crafts]))
          .where({ coverId: mediaId })
          .aggregate((count) => ({ n: count.count() }))
      : { n: 0 }
  ]);
  return counts.some(({ n }) => n > 0);
}

export async function newsletterMayServe(mediaId: string): Promise<boolean> {
  return (await recordedInCountedIssue(mediaId)) || (await onPublishedRecord(mediaId)) || (await inCountedIssue(mediaId));
}
