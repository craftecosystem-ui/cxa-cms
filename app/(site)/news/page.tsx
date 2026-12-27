import type { Metadata } from "next";

import { fill } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/messages";
import { ATOM_MEDIA_TYPE, FEED_PATHS, RSS_MEDIA_TYPE } from "@/lib/feed";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

import { NewsListing, one, pageFrom, timeFiltered, timeFrom, type SearchParams } from "./listing";

export const revalidate = 300;

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const params = await searchParams;
  const text = getMessages().news;
  const category = one(params.category);
  const tag = one(params.tag);
  const page = pageFrom(params.page);
  const timed = timeFiltered(timeFrom(params));
  const canonicalOverride =
    timed
      ? undefined
      : page === 1 && category && !tag
      ? absoluteUrl(`/news/category/${category}`)
      : page === 1 && tag && !category
        ? absoluteUrl(`/news/tag/${tag}`)
        : undefined;

  const metadata = await pageMetadata({
    title: page > 1 ? fill(text.metaTitlePage, { page }) : text.metaTitle,
    description: text.metaDescription,
    path: page > 1 ? `/news?page=${page}` : "/news",
    ...(canonicalOverride ? { canonicalOverride } : {}),
    noIndex: timed || ((category !== null || tag !== null) && canonicalOverride === undefined),
    keywords: ["news", "announcements", "research updates"]
  });

  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      types: {
        [RSS_MEDIA_TYPE]: [{ url: absoluteUrl(FEED_PATHS.rss), title: text.feedTitleRss }],
        [ATOM_MEDIA_TYPE]: [{ url: absoluteUrl(FEED_PATHS.atom), title: text.feedTitleAtom }]
      }
    }
  };
}

export default async function NewsIndexPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  return (
    <NewsListing
      scope={{ kind: "all", category: one(params.category), tag: one(params.tag) }}
      page={pageFrom(params.page)}
      time={timeFrom(params)}
    />
  );
}
