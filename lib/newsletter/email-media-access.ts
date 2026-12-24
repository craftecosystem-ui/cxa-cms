import "server-only";
import { liveStatusWhere, livePublishableWhere } from "@/lib/content";
import { prisma } from "@/lib/db";
import { templateReferences } from "@/lib/newsletter/template-data";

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

const COUNTED_ISSUES = {
  template: { not: "CLASSIC" as const },
  status: { in: ["SCHEDULED" as const, "SENDING" as const, "SENT" as const] },
  deletedAt: null
};

/** Adds the pictures an issue's email carries to the issue's record of them. */
export async function recordIssueMedia(issueId: string, mediaIds: ReadonlySet<string>): Promise<void> {
  if (mediaIds.size === 0) return;
  const issue = await prisma.newsletterIssue.findUnique({ where: { id: issueId }, select: { emailMediaIds: true } });
  if (!issue) return;
  const known = new Set(issue.emailMediaIds);
  const missing = [...mediaIds].filter((id) => !known.has(id));
  if (missing.length === 0) return;
  await prisma.newsletterIssue.update({ where: { id: issueId }, data: { emailMediaIds: { push: missing } } });
}

async function recordedInCountedIssue(mediaId: string): Promise<boolean> {
  return (await prisma.newsletterIssue.count({ where: { ...COUNTED_ISSUES, emailMediaIds: { has: mediaId } } })) > 0;
}

async function onPublishedRecord(mediaId: string): Promise<boolean> {
  const now = new Date();
  const counts = await Promise.all([
    prisma.post.count({ where: { ...livePublishableWhere(now), OR: [{ coverId: mediaId }, { author: { avatarId: mediaId } }] } }),
    prisma.coeEvent.count({ where: { ...liveStatusWhere(), coverId: mediaId } }),
    prisma.craft.count({ where: { ...liveStatusWhere(), coverId: mediaId } }),
    prisma.person.count({ where: { ...liveStatusWhere(), photoId: mediaId } })
  ]);
  return counts.some((count) => count > 0);
}

async function inCountedIssue(mediaId: string): Promise<boolean> {
  const issues = await prisma.newsletterIssue.findMany({ where: COUNTED_ISSUES, select: { template: true, templateData: true } });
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
    posts.size ? prisma.post.count({ where: { id: { in: [...posts] }, OR: [{ coverId: mediaId }, { author: { avatarId: mediaId } }] } }) : 0,
    events.size
      ? prisma.coeEvent.count({ where: { id: { in: [...events] }, OR: [{ coverId: mediaId }, { speakers: { some: { person: { photoId: mediaId } } } }] } })
      : 0,
    crafts.size ? prisma.craft.count({ where: { id: { in: [...crafts] }, coverId: mediaId } }) : 0
  ]);
  return counts.some((count) => count > 0);
}

export async function newsletterMayServe(mediaId: string): Promise<boolean> {
  return (await recordedInCountedIssue(mediaId)) || (await onPublishedRecord(mediaId)) || (await inCountedIssue(mediaId));
}
