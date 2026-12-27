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
  const row = await db.orm.public.Category.where({ slug }).select("name", "description").first();

  if (!row) {
    return pageMetadata({ title: text.category.notFound, path: `/news/category/${slug}`, noIndex: true });
  }

  const title = fill(text.category.metaTitle, { name: row.name });
  return pageMetadata({
    title: page > 1 ? `${title}, ${fill(text.metaTitlePage, { page })}` : title,
    description: row.description?.trim() || fill(text.category.deck, { name: row.name }),
    path: page > 1 ? `/news/category/${slug}?page=${page}` : `/news/category/${slug}`,
    keywords: [row.name],
    noIndex: timeFiltered(timeFrom(query))
  });
}

export default async function NewsCategoryPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const row = await db.orm.public.Category.where({ slug }).select("slug", "name", "description").first();
  if (!row) notFound();

  return (
    <NewsListing
      scope={{ kind: "category", slug: row.slug, name: row.name, description: row.description?.trim() || null }}
      page={pageFrom(query.page)}
      time={timeFrom(query)}
    />
  );
}
