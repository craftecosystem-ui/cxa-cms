import type { JsonValue } from "@prisma/orm-framework/contract";
import type { ModelAccessor } from "@prisma/orm-postgres/orm-client";

import { MEDIA_IMAGE } from "@/lib/media/select";
import type { ScreenFraming } from "@/lib/media/screens";
import { parseRichText, richTextToPlainText } from "@/lib/richtext";
import { readingMinutes } from "@/lib/utils";
import type { Contract } from "@/prisma/contract.d";

export const ARTICLE_MEDIA = MEDIA_IMAGE;

export function articleCoverFraming(post: { coverScreens: JsonValue }): ScreenFraming | null {
  return (post.coverScreens ?? null) as unknown as ScreenFraming | null;
}

type PostColumns = ModelAccessor<Contract, "Post", "public">;

export const ARTICLE_ORDER = [
  (post: PostColumns) => post.publishedAt.desc({ nulls: "last" }),
  (post: PostColumns) => post.publishAt.desc({ nulls: "last" }),
  (post: PostColumns) => post.createdAt.desc()
] as const;

export function articlePublishedOn(post: { publishedAt: Date | null; publishAt: Date | null }): Date | null {
  return post.publishedAt ?? post.publishAt ?? null;
}

function mdxToPlainText(source: string): string {
  return source
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/[*_>#|~\-[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function articleReadingMinutes(post: {
  readingMinutes?: number | null;
  body?: unknown;
  mdx?: string | null;
}): number | null {
  if (typeof post.readingMinutes === "number" && post.readingMinutes > 0) return post.readingMinutes;

  const mdx = typeof post.mdx === "string" ? post.mdx.trim() : "";
  const text = mdx.length > 0 ? mdxToPlainText(mdx) : richTextToPlainText(parseRichText(post.body));
  if (text.trim().length === 0) return null;
  return readingMinutes(text);
}
