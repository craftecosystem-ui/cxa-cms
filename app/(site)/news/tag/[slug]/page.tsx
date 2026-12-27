import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import { fill } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/messages";
import { pageMetadata } from "@/lib/seo";

import { NewsListing, pageFrom, timeFiltered, timeFrom, type SearchParams } from "../../listing";

export const revalidate = 300;

export async function generateMetadata({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const page = pageFrom(query.page);
  const text = getMessages().news;
  const row = await db.orm.public.Tag.where({ slug }).select("name").first();

  if (!row) {
    return pageMetadata({ title: text.tag.notFound, path: `/news/tag/${slug}`, noIndex: true });
  }

  const title = fill(text.tag.metaTitle, { name: row.name });
  return pageMetadata({
    title: page > 1 ? `${title}, ${fill(text.metaTitlePage, { page })}` : title,
    description: fill(text.tag.deck, { name: row.name }),
    path: page > 1 ? `/news/tag/${slug}?page=${page}` : `/news/tag/${slug}`,
    keywords: [row.name],
    noIndex: timeFiltered(timeFrom(query))
  });
}

export default async function NewsTagPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const row = await db.orm.public.Tag.where({ slug }).select("slug", "name").first();
  if (!row) notFound();

  return <NewsListing scope={{ kind: "tag", slug: row.slug, name: row.name }} page={pageFrom(query.page)} time={timeFrom(query)} />;
}
