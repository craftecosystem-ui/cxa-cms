import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";

import { RichText } from "@/components/RichText";
import {
  ARTICLE_MEDIA,
  ARTICLE_ORDER,
  articleCoverFraming,
  articlePublishedOn,
  articleReadingMinutes
} from "@/components/site/ArticleMeta";
import { ArticleViewBeacon } from "@/components/site/EventRegistration";
import { NewsletterSignup } from "@/components/site/NewsletterSignup";
import { ProseArticle } from "@/components/site/ProseArticle";
import { DEFAULT_MIN_CHARS, ReadAloud } from "@/components/site/ReadAloud";
import { Crumbs } from "@/components/site/ds/Crumbs";
import { newsDate } from "@/components/site/ds/NewsFeature";
import { ShareButtons } from "@/components/site/ds/ShareButtons";
import { MediaImage } from "@/components/ui/MediaImage";
import { leaveForMovedPage } from "@/lib/moved-page";
import { liveStatusWhere } from "@/lib/content";
import { livePublishable } from "@/lib/content-live";
import { db } from "@/lib/db";
import { loadTranslations, needsTranslation, recordSources, translateRecord, type TranslationBook } from "@/lib/i18n/content";
import { descriptionSources, readDescription, translateDescription } from "@/lib/i18n/descriptions";
import { POST_PAGE_FIELDS, RECORD_FIELDS } from "@/lib/i18n/fields";
import { dateFormat, fill, plural } from "@/lib/i18n/format";
import { pictureIn, pictureSources, picturesIn } from "@/lib/i18n/lines";
import { localeDir, localeTag, localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { richTextStrings, voiceOf } from "@/lib/i18n/voice";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap } from "@/lib/media/screens";
import { MEDIA_FIGURE } from "@/lib/media/select";
import { ogImageUrl } from "@/lib/media/url";
import { prerenderParams } from "@/lib/prerender";
import {
  isEmptyRichText,
  richTextExcerpt,
  richTextHeadings,
  richTextToPlainText,
  tableOfContentsWillRender
} from "@/lib/richtext";
import { absoluteUrl, articleJsonLd, pageMetadata, serializeJsonLd } from "@/lib/seo";
import { getSettingCached } from "@/lib/settings/service";

export const revalidate = 300;

const RELATED_SHOWN = 3;
const PRERENDER_LIMIT = 200;

/** The cover's caption: its translation, or its English marked so. */
function captionIn(locale: Locale, book: TranslationBook, english: string) {
  const text = needsTranslation(english) ? book.text(english) : english;
  return { text: text ?? english, voice: voiceOf(locale, text === null) };
}

function postSelect(now: Date) {
  return db.orm.public.Post.fragment((posts) =>
    posts
      .select(
        "id",
        "slug",
        "title",
        "subtitle",
        "excerpt",
        "body",
        "mdx",
        "readingMinutes",
        "publishedAt",
        "publishAt",
        "updatedAt",
        "coverId",
        "coverScreens"
      )
      .include("cover", (cover) => cover.with(MEDIA_FIGURE))
      .include("author", (author) =>
        author.select("name", "title").include("avatar", (avatar) => avatar.with(ARTICLE_MEDIA))
      )
      .include("category", (category) => category.select("slug", "name"))
      .include("tags", (tags) =>
        tags.orderBy((link) => link.tag.name.asc()).include("tag", (tag) => tag.select("slug", "name"))
      )
      .include("relatedTo", (relatedTo) =>
        relatedTo.where(livePublishable(now)).orderBy(ARTICLE_ORDER).select("id", "slug", "title", "publishedAt", "publishAt")
      )
  );
}

export async function generateStaticParams() {
  return prerenderParams("news/[slug]", async () => {
    const posts = await db.orm.public.Post.where(livePublishable())
      .orderBy(ARTICLE_ORDER)
      .limit(PRERENDER_LIMIT)
      .select("slug")
      .all();
    return posts.map((post) => ({ slug: post.slug }));
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;

  const post = await db.orm.public.Post.where({ slug })
    .where(livePublishable())
    .select(
      "title",
      "subtitle",
      "excerpt",
      "body",
      "seoTitle",
      "seoDescription",
      "seoNoIndex",
      "publishedAt",
      "publishAt",
      "updatedAt"
    )
    .include("cover", (cover) => cover.with(ARTICLE_MEDIA))
    .include("author", (author) => author.select("name"))
    .first();

  if (!post) {
    return pageMetadata({ title: getMessages().news.article.notFound, path: `/news/${slug}`, noIndex: true });
  }

  const locale = getRequestLocale();
  const english = readDescription(post.body);
  const book = await loadTranslations(locale, [...recordSources([post], POST_PAGE_FIELDS), ...descriptionSources(english)]);
  const head = translateRecord(book, post, POST_PAGE_FIELDS);
  const body = translateDescription(book, english);
  const shown = head.value;

  const description =
    shown.seoDescription?.trim() ||
    shown.excerpt?.trim() ||
    shown.subtitle?.trim() ||
    richTextExcerpt(head.translated === body.translated ? body.value.body : head.translated ? null : english.body, 200);

  return pageMetadata({
    title: shown.seoTitle?.trim() || shown.title,
    description,
    path: `/news/${slug}`,
    recordInLanguage: head.translated,
    image: post.cover,
    noIndex: post.seoNoIndex,
    type: "article",
    publishedTime: articlePublishedOn(post),
    modifiedTime: post.updatedAt,
    authors: post.author?.name ? [post.author.name] : undefined
  });
}

function sameDay(a: Date, b: Date): boolean {
  return a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const now = new Date();

  const post = await db.orm.public.Post.where({ slug }).where(livePublishable(now)).with(postSelect(now)).first();
  if (!post) return leaveForMovedPage(`news/${slug}`);

  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.news;
  const words = text.article;
  const share = messages.shared.share;
  const lang = (key: MessageKey) => englishFallback(locale, key);

  const branding = await getSettingCached("branding");
  const publishedAt = articlePublishedOn(post);
  const minutes = articleReadingMinutes(post);
  const path = `/news/${post.slug}`;
  const url = absoluteUrl(path);

  const usesMdx = typeof post.mdx === "string" && post.mdx.trim().length > 0;
  const english = usesMdx ? null : readDescription(post.body);

  const category = post.category;
  const [person, sameCategory] = await Promise.all([
    post.author?.name
      ? db.orm.public.Person.where({ name: post.author.name, isVisible: true, ...liveStatusWhere() }).select("slug").first()
      : Promise.resolve(null),
    post.relatedTo.length === 0 && category
      ? db.orm.public.Post.where(livePublishable(now))
          .where((row) => row.category.some((link) => link.slug.eq(category.slug)))
          .where((row) => row.id.neq(post.id))
          .orderBy(ARTICLE_ORDER)
          .limit(RELATED_SHOWN)
          .select("id", "slug", "title", "publishedAt", "publishAt")
          .all()
      : Promise.resolve([])
  ]);

  const editorial = post.relatedTo.length > 0;
  const related = editorial ? post.relatedTo.slice(0, RELATED_SHOWN) : sameCategory;

  const tags = post.tags.flatMap((link) => (link.tag ? [link.tag] : []));
  const caption = post.cover?.caption?.trim() || null;

  const coverFraming = articleCoverFraming(post);
  const [framed, book] = await Promise.all([
    framingAssets(coverFraming).then((framed) => picturesIn(locale, framed)),
    loadTranslations(locale, [
      ...recordSources([post], RECORD_FIELDS.post),
      ...(english ? descriptionSources(english) : []),
      ...recordSources(related, ["title"]),
      ...(caption ? [{ kind: "TEXT" as const, value: caption }] : []),
      ...pictureSources([post.cover])
    ])
  ]);
  const cover = pictureIn(book, post.cover);
  const coverPicture = pictureFromMap(post.coverId, coverFraming, withBaseAsset(framed, post.coverId, cover));

  const row = translateRecord(book, post, RECORD_FIELDS.post);
  const shown = row.value;
  const record = voiceOf(locale, !row.translated);
  const body = english ? translateDescription(book, english) : null;
  const doc = body ? body.value.body : null;
  const bodyVoice = voiceOf(locale, !body?.translated);
  const hasBody = doc !== null && !isEmptyRichText(doc);
  const headings = doc ? richTextHeadings(doc) : [];
  const showContents = tableOfContentsWillRender(headings);
  const listenable = usesMdx || (hasBody && richTextToPlainText(doc).length >= DEFAULT_MIN_CHARS);
  const standfirst = shown.excerpt?.trim() || null;
  const sourceVoice = hasBody ? bodyVoice : record;
  const leadVoice =
    record.lang === sourceVoice.lang ? {} : record.lang ? record : { lang: localeTag(locale), dir: localeDir(locale) };
  const names = voiceOf(locale, true);
  const captionLabel = caption ? captionIn(locale, book, caption) : null;
  const relatedShown = related.map((entry) => {
    const title = translateRecord(book, entry, ["title"]);
    return { ...title.value, voice: voiceOf(locale, !title.translated) };
  });
  const updated = publishedAt && !sameDay(publishedAt, post.updatedAt) && post.updatedAt > publishedAt ? post.updatedAt : null;

  const jsonLd = articleJsonLd({
    title: shown.title,
    description: standfirst || shown.subtitle?.trim() || null,
    path,
    imageUrl: ogImageUrl(post.cover),
    publishedAt,
    updatedAt: post.updatedAt,
    authorName: post.author?.name ?? null,
    publisherName: branding.siteName
  });

  const monthOf = dateFormat(locale, { month: "short", timeZone: "UTC" });

  const contents = showContents ? (
    <nav className="ds-article-contents ds-toc" aria-labelledby="article-contents">
      <p id="article-contents" className="ds-eyebrow" lang={lang("news.article.contents")}>
        {words.contents}
      </p>
      <ol {...bodyVoice}>
        {headings
          .filter((heading) => heading.id.length > 0)
          .map((heading) => (
            <li key={heading.id} data-depth={Math.min(Math.max(heading.level - 2, 0), 2)}>
              <a href={`#${heading.id}`}>{heading.text}</a>
            </li>
          ))}
      </ol>
    </nav>
  ) : null;

  return (
    <div className="ds-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <ArticleViewBeacon entityId={post.id} path={path} />

      <section className="ds-phero" aria-labelledby="article-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: text.crumb, href: "/news" },
              { name: shown.title, href: path, lang: record.lang }
            ]}
          />
          <div className="ds-stack ds-g24 ds-measure-wide">
            {category || tags.length > 0 ? (
              <div className="ds-row ds-g8 ds-wrapr">
                {category ? (
                  <Link className="ds-badge" href={localizeHref(`/news/category/${category.slug}`, locale)} {...names}>
                    {category.name}
                  </Link>
                ) : null}
                {tags.map((tag) => (
                  <Link key={tag.slug} className="ds-badge is-line" href={localizeHref(`/news/tag/${tag.slug}`, locale)} {...names}>
                    {tag.name}
                  </Link>
                ))}
              </div>
            ) : null}
            <h1 id="article-title" className="ds-h1 is-long" {...record}>
              {shown.title}
            </h1>
            {shown.subtitle?.trim() ? (
              <p className="ds-deck" {...record}>
                {shown.subtitle.trim()}
              </p>
            ) : null}
            {post.author || publishedAt || minutes !== null ? (
              <div className="ds-byline">
                {post.author?.avatar ? (
                  <span className="ds-avatar">
                    <MediaImage media={post.author.avatar} alt="" aspect="none" rounded="none" sizes="56px" className="h-full w-full" />
                  </span>
                ) : null}
                <span className="ds-stack ds-g4">
                  {post.author ? (
                    person ? (
                      <Link className="ds-byline-name" href={localizeHref(`/people/${person.slug}`, locale)}>
                        <b>{post.author.name}</b>
                      </Link>
                    ) : (
                      <b>{post.author.name}</b>
                    )
                  ) : null}
                  <span className="ds-meta">
                    {publishedAt ? <time dateTime={publishedAt.toISOString()}>{newsDate(locale, publishedAt)}</time> : null}
                    {publishedAt && updated ? <span aria-hidden="true"> · </span> : null}
                    {updated ? (
                      <span lang={lang("news.article.updated")}>
                        {words.updated.split("{date}")[0]}
                        <time dateTime={updated.toISOString()}>{newsDate(locale, updated)}</time>
                        {words.updated.split("{date}")[1]}
                      </span>
                    ) : null}
                    {(publishedAt || updated) && minutes !== null ? <span aria-hidden="true"> · </span> : null}
                    {minutes !== null ? <span lang={lang("news.minutes")}>{plural(locale, text.minutes, minutes)}</span> : null}
                  </span>
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="ds-band ds-article-band">
        <div className="ds-wrap ds-grid is-top">
          <div className="ds-c7 ds-stack ds-g40" data-read-aloud-scope="">
            {usesMdx ? (
              <div {...voiceOf(locale, true)}>
                <ProseArticle mdx={post.mdx} standfirst={post.excerpt?.trim() || null} locale={locale} />
              </div>
            ) : standfirst || hasBody ? (
              <div className="ds-stack ds-g24" data-read-aloud-source="" {...sourceVoice}>
                {standfirst ? (
                  <p className="ds-lead" {...leadVoice}>
                    {standfirst}
                  </p>
                ) : null}
                {hasBody ? <RichText value={doc} variant="ds" strings={richTextStrings(locale, messages)} locale={locale} /> : null}
              </div>
            ) : null}
            {listenable && !usesMdx ? (
              <div className="ds-listen" lang={lang("news.article.listen")}>
                <ReadAloud label={words.listen} />
              </div>
            ) : null}
            <ShareButtons
              url={url}
              title={shown.title}
              text={standfirst || shown.subtitle?.trim() || undefined}
              headingId="article-share"
              strings={{ ...share, lang: lang("shared.share.heading") }}
            />
          </div>
          <aside className="ds-c5 ds-side">
            {post.cover ? (
              <figure className="ds-figure">
                <div className="ds-media ds-a45 ds-r16">
                  <div className="absolute inset-0">
                    <MediaImage
                      media={cover ?? post.cover}
                      picture={coverPicture}
                      aspect="none"
                      rounded="none"
                      sizes="(min-width: 701px) 40vw, 100vw"
                      priority
                      className="h-full w-full"
                    />
                  </div>
                </div>
                {captionLabel || post.cover.credit?.trim() ? (
                  <figcaption className="ds-cap">
                    {captionLabel ? <span {...captionLabel.voice}>{captionLabel.text}</span> : null}
                    {captionLabel && post.cover.credit?.trim() ? <span aria-hidden="true"> · </span> : null}
                    {post.cover.credit?.trim() ? <span {...voiceOf(locale, true)}>{post.cover.credit.trim()}</span> : null}
                  </figcaption>
                ) : null}
              </figure>
            ) : null}
            {contents}
            {relatedShown.length > 0 ? (
              <nav className="ds-stack ds-g12" aria-labelledby="article-related">
                <p id="article-related" className="ds-eyebrow" lang={editorial ? lang("news.article.readNext") : lang("news.article.moreIn")}>
                  {editorial ? words.readNext : fill(words.moreIn, { name: category?.name ?? "" })}
                </p>
                <div className="ds-series">
                  {relatedShown.map((entry) => {
                    const date = articlePublishedOn(entry);
                    return (
                      <Link key={entry.id} className="ds-ser" href={localizeHref(`/news/${entry.slug}`, locale)}>
                        <b>{date ? monthOf.format(date) : ""}</b>
                        <span {...entry.voice}>{entry.title}</span>
                      </Link>
                    );
                  })}
                </div>
                {!editorial && category ? (
                  <Link className="ds-lnk" href={localizeHref(`/news/category/${category.slug}`, locale)} lang={lang("news.article.allIn")}>
                    {fill(words.allIn, { name: category.name })}
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </aside>
        </div>
      </section>

      <section className="ds-band is-tint">
        <div className="ds-wrap">
          <NewsletterSignup
            source="article"
            variant="ds"
            tone="paper"
            className="is-inline"
            headingLevel={2}
            eyebrow={messages.chrome.footer.newsletterEyebrow}
            heading={words.newsletterTitle}
            blurb={<span lang={lang("news.article.newsletterNote")}>{words.newsletterNote}</span>}
            submitLabel={messages.chrome.footer.subscribe}
            strings={messages.chrome.newsletterSignup}
            locale={locale}
          />
        </div>
      </section>
    </div>
  );
}
