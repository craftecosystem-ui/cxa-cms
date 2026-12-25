import "@/components/site/ds/design-system.css";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { MediaImage } from "@/components/ui/MediaImage";
import { dateFormat, plural } from "@/lib/i18n/format";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages } from "@/lib/i18n/messages";
import { voiceOf } from "@/lib/i18n/voice";
import type { Picture } from "@/lib/media/screens";
import type { MediaLike } from "@/lib/media/url";
import { truncateWords } from "@/lib/utils";

export interface NewsCardData {
  id: string;
  slug: string;
  title: string;
  line: string | null;
  category: { slug: string; name: string } | null;
  date: Date | null;
  minutes: number | null;
  cover: MediaLike | null;
  picture: Picture | null;
  author: { name: string; avatar: MediaLike | null } | null;
  /** The article's title and line are English: no translation into the page's language. */
  english: boolean;
}

export interface NewsFeatureProps {
  post: NewsCardData;
  locale: Locale;
  big?: boolean;
  priority?: boolean;
}

const LINE_LIMIT = { big: 260, small: 180 } as const;

export function newsDate(locale: Locale, date: Date): string {
  return dateFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(date);
}

export function NewsFeature({ post, locale, big = false, priority = false }: NewsFeatureProps) {
  const text = getMessages().news;
  const record = voiceOf(locale, post.english);
  const names = voiceOf(locale, true);
  const titleId = `news-${post.slug}`;
  const line = post.line ? truncateWords(post.line, big ? LINE_LIMIT.big : LINE_LIMIT.small) : null;

  return (
    <Link
      className={big ? "ds-news-feature is-big ds-card" : "ds-news-feature ds-card"}
      href={localizeHref(`/news/${post.slug}`, locale)}
      aria-labelledby={titleId}
    >
      <div className="ds-media">
        {post.cover ? (
          <div className="absolute inset-0">
            <MediaImage
              media={post.cover}
              picture={post.picture}
              alt=""
              aspect="none"
              rounded="none"
              sizes={big ? "(min-width: 701px) 440px, 100vw" : "(min-width: 701px) 260px, 100vw"}
              priority={priority}
              className="h-full w-full"
            />
          </div>
        ) : null}
      </div>
      <div className={big ? "ds-pad-l ds-stack ds-g20" : "ds-pad-l ds-stack ds-g16"}>
        {post.category || post.date || post.minutes !== null ? (
          <span className="ds-row ds-g8 ds-wrapr">
            {post.category ? (
              <span className="ds-badge" {...names}>
                {post.category.name}
              </span>
            ) : null}
            {post.date || post.minutes !== null ? (
              <span className="ds-meta">
                {post.date ? <time dateTime={post.date.toISOString()}>{newsDate(locale, post.date)}</time> : null}
                {post.date && post.minutes !== null ? <span aria-hidden="true"> · </span> : null}
                {post.minutes !== null ? (
                  <span lang={englishFallback(locale, "news.minutes")}>{plural(locale, text.minutes, post.minutes)}</span>
                ) : null}
              </span>
            ) : null}
          </span>
        ) : null}
        <h2 id={titleId} className={big ? "ds-h2" : "ds-h3"} {...record}>
          {post.title}
        </h2>
        {line ? (
          <p className={big ? "ds-lead" : "ds-p ds-muted"} {...record}>
            {line}
          </p>
        ) : null}
        {big && post.author ? (
          <span className="ds-row ds-g12">
            {post.author.avatar ? (
              <span className="ds-avatar is-sm">
                <MediaImage media={post.author.avatar} alt="" aspect="none" rounded="none" sizes="36px" className="h-full w-full" />
              </span>
            ) : null}
            <span className="ds-meta" {...names}>
              {post.author.name}
            </span>
          </span>
        ) : null}
        <span className="ds-lnk is-plain" lang={englishFallback(locale, "news.readStory")}>
          {text.readStory}
          <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
        </span>
      </div>
    </Link>
  );
}
