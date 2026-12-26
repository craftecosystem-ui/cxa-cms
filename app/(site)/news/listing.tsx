import "@/components/site/ds/design-system.css";

import Link from "next/link";
import { and, type CollectionRowOf, type Condition, type ModelAccessor } from "@prisma/orm-postgres/orm-client";
import { CalendarDays, Newspaper, Rss, X } from "lucide-react";

import { ARTICLE_MEDIA, ARTICLE_ORDER, articleCoverFraming, articlePublishedOn, articleReadingMinutes } from "@/components/site/ArticleMeta";
import { fillNodes } from "@/components/site/text-nodes";
import { NewsletterSignup } from "@/components/site/NewsletterSignup";
import { Crumbs } from "@/components/site/ds/Crumbs";
import { EmptyNote } from "@/components/site/ds/EmptyNote";
import { ListToolbar } from "@/components/site/ds/ListToolbar";
import { NewsFeature, type NewsCardData } from "@/components/site/ds/NewsFeature";
import { Pager } from "@/components/site/ds/Pager";
import { liveStatusWhere } from "@/lib/content";
import { livePublishable } from "@/lib/content-live";
import { db } from "@/lib/db";
import { ATOM_MEDIA_TYPE, FEED_PATHS, RSS_MEDIA_TYPE } from "@/lib/feed";
import { loadTranslations, translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill, formatCount, plural } from "@/lib/i18n/format";
import { pictureIn, pictureSources, picturesIn } from "@/lib/i18n/lines";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { voiceOf } from "@/lib/i18n/voice";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap } from "@/lib/media/screens";
import type { MediaLike } from "@/lib/media/url";
import type { Contract } from "@/prisma/contract.d";

export const NEWS_PAGE_SIZE = 12;

export type SearchParams = Record<string, string | string[] | undefined>;

export type NewsScope =
  | { kind: "all"; category: string | null; tag: string | null }
  | { kind: "category"; slug: string; name: string; description: string | null }
  | { kind: "tag"; slug: string; name: string };

type PostColumns = ModelAccessor<Contract, "Post", "public">;

const newsCardSelect = db.orm.public.Post.fragment((posts) =>
  posts
    .select("id", "slug", "title", "subtitle", "excerpt", "publishedAt", "publishAt", "readingMinutes", "body", "mdx", "coverId", "coverScreens")
    .include("cover", (cover) => cover.with(ARTICLE_MEDIA))
    .include("category", (category) => category.select("slug", "name"))
    .include("author", (author) => author.select("name").include("avatar", (avatar) => avatar.with(ARTICLE_MEDIA)))
);

type NewsRow = CollectionRowOf<ReturnType<typeof newsCardSelect>>;

export function one(value: string | string[] | undefined): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" && first.length > 0 ? first : null;
}

export function pageFrom(value: string | string[] | undefined): number {
  const raw = one(value);
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 1 ? Math.floor(parsed) : 1;
}

function scopeWhere(scope: NewsScope, now: Date, excludeId: string | null) {
  return (post: PostColumns) => {
    const clauses: Condition<Contract>[] = [livePublishable(now)(post)];
    if (excludeId) clauses.push(post.id.neq(excludeId));
    const category = scope.kind === "category" ? scope.slug : scope.kind === "all" ? scope.category : null;
    const tag = scope.kind === "tag" ? scope.slug : scope.kind === "all" ? scope.tag : null;
    if (category) clauses.push(post.category.some((row) => row.slug.eq(category)));
    if (tag) clauses.push(post.tags.some((link) => link.tag.some((row) => row.slug.eq(tag))));
    return and(...clauses);
  };
}

function basePath(scope: NewsScope): string {
  if (scope.kind === "category") return `/news/category/${scope.slug}`;
  if (scope.kind === "tag") return `/news/tag/${scope.slug}`;
  return "/news";
}

function scopeParams(scope: NewsScope): Record<string, string> {
  const params: Record<string, string> = {};
  if (scope.kind === "all" && scope.category) params.category = scope.category;
  if (scope.kind === "all" && scope.tag) params.tag = scope.tag;
  return params;
}

function hrefOf(scope: NewsScope, page: number, override: Partial<Record<"category" | "tag", string | null>> = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...scopeParams(scope), ...override })) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query.length > 0 ? `${basePath(scope)}?${query}` : basePath(scope);
}

async function cardsOf(locale: Locale, rows: readonly NewsRow[]): Promise<NewsCardData[]> {
  const [alternates, shown, pictures] = await Promise.all([
    framingAssets(...rows.map(articleCoverFraming)).then((framed) => picturesIn(locale, framed)),
    translateRecords(locale, rows, RECORD_FIELDS.post),
    loadTranslations(locale, pictureSources(rows.map((row) => row.cover)))
  ]);
  const assets = rows.reduce<Record<string, MediaLike | undefined>>(
    (into, row) => withBaseAsset(into, row.coverId, pictureIn(pictures, row.cover)),
    alternates
  );
  return rows.map((english, index) => {
    const { value: row, translated } = shown[index] ?? { value: english, translated: false };
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      line: row.excerpt?.trim() || row.subtitle?.trim() || null,
      english: !translated,
      category: row.category ?? null,
      date: articlePublishedOn(row),
      minutes: articleReadingMinutes(row),
      cover: pictureIn(pictures, row.cover) ?? null,
      picture: pictureFromMap(row.coverId, articleCoverFraming(row), assets),
      author: row.author ? { name: row.author.name, avatar: row.author.avatar ?? null } : null
    };
  });
}

export interface NewsListingProps {
  scope: NewsScope;
  page: number;
}

export async function NewsListing({ scope, page }: NewsListingProps) {
  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.news;
  const listing = messages.shared.listing;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const count = (value: number) => formatCount(locale, value);
  const record = voiceOf(locale, true);
  const now = new Date();
  const live = livePublishable(now);
  const filtered = scope.kind !== "all" || scope.category !== null || scope.tag !== null;

  const featured = filtered
    ? null
    : await db.orm.public.Post.where(live).where({ isFeatured: true }).orderBy(ARTICLE_ORDER).with(newsCardSelect).first();

  const where = db.orm.public.Post.where(scopeWhere(scope, now, featured?.id ?? null));

  const [total, rows, categories, activeTag, eventCount] = await Promise.all([
    where.aggregate((posts) => ({ n: posts.count() })).then(({ n }) => n),
    where
      .orderBy(ARTICLE_ORDER)
      .offset((page - 1) * NEWS_PAGE_SIZE)
      .limit(NEWS_PAGE_SIZE)
      .with(newsCardSelect)
      .all(),
    scope.kind === "all"
      ? db.orm.public.Category.where((category) => category.posts.some(live))
          .orderBy([(category) => category.sortOrder.asc(), (category) => category.name.asc()])
          .select("slug", "name")
          .include("posts", (posts) => posts.where(live).count())
          .all()
      : Promise.resolve([]),
    scope.kind === "all" && scope.tag
      ? db.orm.public.Tag.where({ slug: scope.tag }).select("slug", "name").first()
      : Promise.resolve(null),
    scope.kind === "tag"
      ? db.orm.public.CoeEvent.where(liveStatusWhere())
          .where((event) => event.tags.some((link) => link.tag.some((row) => row.slug.eq(scope.slug))))
          .aggregate((events) => ({ n: events.count() }))
          .then(({ n }) => n)
      : Promise.resolve(0)
  ]);

  const lead = page === 1 ? (featured ?? rows[0] ?? null) : null;
  const rest = lead && lead !== featured ? rows.slice(1) : rows;
  const [cards, leadCards] = await Promise.all([cardsOf(locale, rest), cardsOf(locale, lead ? [lead] : [])]);
  const leadCard = leadCards[0] ?? null;

  const extra = featured ? 1 : 0;
  const newsroomTotal = total + extra;
  const totalPages = Math.max(1, Math.ceil(total / NEWS_PAGE_SIZE));
  const pastEnd = total > 0 && rows.length === 0;
  const first = page === 1 ? 1 : (page - 1) * NEWS_PAGE_SIZE + 1 + extra;
  const shownCount = rows.length + (page === 1 ? extra : 0);
  const last = first + shownCount - 1;
  const showing = plural(locale, text.showing, newsroomTotal, {
    shown: first === last ? count(first) : `${count(first)}–${count(last)}`,
    count: count(newsroomTotal)
  });

  const scopeName = scope.kind === "all" ? null : scope.name;
  const titleId = "news-title";
  const crumbs = [
    { name: messages.common.home, href: "/" },
    { name: text.crumb, href: "/news" },
    ...(scope.kind === "all" ? [] : [{ name: scope.name, href: basePath(scope), lang: record.lang }])
  ];

  const totalCategoryPosts = categories.reduce((sum, row) => sum + row.posts, 0);
  const showCategories = scope.kind === "all" && categories.length > 1 && scope.tag === null;

  return (
    <div className="ds-page">
      <section className="ds-phero" aria-labelledby={titleId}>
        <div className="ds-wrap">
          <Crumbs label={messages.shared.breadcrumbs.label} items={crumbs} />
          <div className="ds-stack ds-g20">
            <p className="ds-eyebrow" lang={lang(scope.kind === "tag" ? "news.tag.eyebrow" : "news.eyebrow")}>
              {scope.kind === "tag" ? text.tag.eyebrow : scope.kind === "category" ? text.category.eyebrow : text.eyebrow}
            </p>
            <h1 id={titleId} className="ds-h1 ds-measure-wide" {...(scopeName ? record : { lang: lang("news.title") })}>
              {scopeName ?? text.title}
            </h1>
            <p className="ds-deck" lang={lang(scope.kind === "tag" ? "news.tag.deck" : scope.kind === "category" ? "news.category.deck" : "news.deck")}>
              {scope.kind === "tag"
                ? fillNodes(text.tag.deck, { name: <span {...record}>{scope.name}</span> })
                : scope.kind === "category"
                  ? fillNodes(text.category.deck, { name: <span {...record}>{scope.name}</span> })
                  : text.deck}
            </p>
            {scope.kind === "category" && scope.description ? (
              <p className="ds-p ds-muted ds-measure" {...record}>
                {scope.description}
              </p>
            ) : null}
            {scope.kind !== "all" ? (
              <div className="ds-btn-row">
                <Link className="ds-btn is-gho" href={localizeHref("/news", locale)} lang={lang("news.allNews")}>
                  {text.allNews}
                </Link>
                {eventCount > 0 ? (
                  <Link
                    className="ds-btn is-gho"
                    href={localizeHref(`/events?tag=${encodeURIComponent(scope.slug)}`, locale)}
                    lang={lang("news.tag.events")}
                  >
                    <CalendarDays aria-hidden="true" className="ds-ic is-sm" />
                    {plural(locale, text.tag.events, eventCount, { count: count(eventCount) })}
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
          {showCategories ? (
            <ListToolbar
              action={localizeHref("/news", locale)}
              params={scopeParams(scope)}
              label={text.filters.label}
              apply={listing.apply}
              applyLang={lang("shared.listing.apply")}
              formatCount={count}
              className="ds-hero-tools"
              groups={[
                {
                  kind: "chips",
                  name: "category",
                  label: text.filters.category,
                  labelLang: lang("news.filters.category"),
                  allLabel: text.filters.all,
                  allLang: lang("news.filters.all"),
                  allCount: totalCategoryPosts,
                  value: scope.kind === "all" ? scope.category : null,
                  options: categories.map((row) => ({ value: row.slug, label: row.name, count: row.posts, lang: record.lang }))
                }
              ]}
            />
          ) : null}
          {activeTag ? (
            <div className="ds-active">
              <Link className="ds-chip is-on" href={localizeHref(hrefOf(scope, 1, { tag: null }), locale)} scroll={false} {...record}>
                {activeTag.name}
                <X aria-hidden="true" className="ds-ic is-sm" />
                <span className="ds-sr" lang={lang("news.filters.remove")}>
                  {text.filters.remove}
                </span>
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      <section className="ds-band is-after-hero is-close" aria-labelledby="news-list">
        <div className="ds-wrap ds-stack ds-g24">
          <h2 id="news-list" className="ds-sr" lang={lang("news.listHeading")}>
            {text.listHeading}
          </h2>
          {pastEnd ? (
            <EmptyNote
              icon={Newspaper}
              headingLevel={3}
              title={fill(text.pastEndTitle, { page: count(page) })}
              titleLang={lang("news.pastEndTitle")}
              action={
                <Link className="ds-btn is-gho" href={localizeHref(hrefOf(scope, 1), locale)} lang={lang("news.firstPage")}>
                  {text.firstPage}
                </Link>
              }
            />
          ) : !leadCard && cards.length === 0 ? (
            filtered ? (
              <EmptyNote
                icon={Newspaper}
                headingLevel={3}
                title={text.scopeEmptyTitle}
              titleLang={lang("news.scopeEmptyTitle")}
                text={<span lang={lang("news.scopeEmptyText")}>{text.scopeEmptyText}</span>}
                action={
                  <Link className="ds-btn is-gho" href={localizeHref("/news", locale)} lang={lang("news.allNews")}>
                    {text.allNews}
                  </Link>
                }
              />
            ) : (
              <EmptyNote
                icon={Newspaper}
                headingLevel={3}
                title={text.emptyTitle}
              titleLang={lang("news.emptyTitle")}
                text={<span lang={lang("news.emptyText")}>{text.emptyText}</span>}
              />
            )
          ) : (
            <>
              {leadCard ? <NewsFeature post={leadCard} locale={locale} big priority /> : null}
              {cards.map((card) => (
                <NewsFeature key={card.id} post={card} locale={locale} />
              ))}
              <p className="ds-meta" role="status" lang={lang("news.showing")}>
                {showing}
              </p>
              {totalPages > 1 ? (
                <Pager
                  page={page}
                  totalPages={totalPages}
                  href={(target) => localizeHref(hrefOf(scope, target), locale)}
                  strings={{
                    pages: listing.pages,
                    previous: listing.previous,
                    next: listing.next,
                    page: (target) => fill(listing.page, { page: count(target) }),
                    number: count,
                    lang: lang("shared.listing.pages")
                  }}
                />
              ) : null}
            </>
          )}
        </div>
      </section>

      <section className="ds-band is-tint" aria-labelledby="news-feeds">
        <div className="ds-wrap ds-grid">
          <div className="ds-c5 ds-stack ds-g20">
            <p className="ds-eyebrow" lang={lang("news.feedsEyebrow")}>
              {text.feedsEyebrow}
            </p>
            <h2 id="news-feeds" className="ds-h3" lang={lang("news.feedsTitle")}>
              {text.feedsTitle}
            </h2>
            <div className="ds-row ds-g8 ds-wrapr">
              <a className="ds-pill-link" href={FEED_PATHS.rss} type={RSS_MEDIA_TYPE} lang={lang("news.rss")}>
                <Rss aria-hidden="true" className="ds-ic is-sm" />
                {text.rss}
              </a>
              <a className="ds-pill-link" href={FEED_PATHS.atom} type={ATOM_MEDIA_TYPE} lang={lang("news.atom")}>
                <Rss aria-hidden="true" className="ds-ic is-sm" />
                {text.atom}
              </a>
            </div>
          </div>
          <div className="ds-c7">
            <NewsletterSignup
              source="article"
              variant="ds"
              tone="paper"
              headingLevel={2}
              eyebrow={messages.chrome.footer.newsletterEyebrow}
              heading={messages.chrome.footer.newsletterTitle}
              blurb={messages.chrome.footer.newsletterNote}
              submitLabel={messages.chrome.footer.subscribe}
              strings={messages.chrome.newsletterSignup}
              locale={locale}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
