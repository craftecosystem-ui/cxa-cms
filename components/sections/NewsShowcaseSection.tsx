/**
 * NewsShowcaseSection — recent pieces from the newsroom.
 *
 * THREE LAYOUTS, AND THE FEATURE ONE HAS A CONDITION. "Feature" gives the first piece a large card
 * and the rest small ones, which only reads as a hierarchy when there is something to be at the top
 * OF — with one or two items it is a big card and an orphan, so below three the block falls back to
 * the even grid. That is a presentation fallback, not a truncation: every row is still shown, so
 * there is nothing to declare on screen (contract §1.6 covers rows that disappear, not rows that
 * change shape).
 *
 * DATES ARE FORMATTED ON THE SERVER, in one zone, for every reader. These pages are prerendered, so
 * there is no hydration mismatch to guard against — and a publication date that read differently by
 * the reader's own zone would make the same article look a day older in Delhi than in London.
 *
 * A Server Component. The row lists (feature's side column and the "list" layout) enter and react
 * through `AnimatedList` — a client leaf that takes the server-rendered rows as children, exactly
 * as `Reveal` is used — so the hovered row lifts while its siblings recede as one group.
 */

import Link from "next/link";
import type { PageSection } from "@/lib/models";
import { ArrowRight, Newspaper } from "lucide-react";

import { AnimatedList, AnimatedListItem } from "@/components/sections/lazy-islands";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { CardGrid } from "@/components/site/CardGrid";
import { EntityCard } from "@/components/site/EntityCard";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { newsDate } from "@/components/site/ds/NewsFeature";
import { translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill, plural } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, messagesFor } from "@/lib/i18n/messages";
import { voiceOf } from "@/lib/i18n/voice";
import { pictureFromMap, type Picture, type ScreenFraming } from "@/lib/media/screens";
import { pickShowcase, type PostRow, type ResolvedSectionData } from "@/lib/sections/resolve";
import type { NewsShowcaseSectionData } from "@/lib/sections/schema";
import { truncateWords } from "@/lib/utils";
import { safeHref } from "@/lib/safe-href";

export interface NewsShowcaseSectionProps {
  /** The block's language: the page's when the block is translated, English otherwise. */
  locale?: Locale;
  data: NewsShowcaseSectionData;
  section: PageSection;
  /** The whole batched read from `lib/sections/resolve.ts`; this block's rows are pulled out by id. */
  resolved?: ResolvedSectionData;
  /** The rows directly, for a studio preview or a bespoke page. Wins over `resolved` when given. */
  rows?: PostRow[];
  total?: number;
  droppedIds?: number;
}

/** Below this, "feature" has nothing to be featured against. See the header. */
const FEATURE_MINIMUM = 3;

/**
 * The date a reader should see.
 *
 * `publishedAt` is stamped when a piece goes live; a SCHEDULED piece that has passed its `publishAt`
 * is already public but may not have been stamped yet, because the cron that does it is a convenience
 * rather than the mechanism (lib/content.ts). Falling back to `publishAt` means a piece that went
 * live an hour ago is dated today rather than not dated at all.
 */
function publishedOn(post: PostRow): Date | null {
  return post.publishedAt ?? post.publishAt ?? null;
}

/**
 * One cover, framed per screen size where an editor has framed it.
 *
 * `attachNewsFraming` in lib/sections/resolve.ts puts both the cover and every alternate a framing names
 * into `resolved.media`, so this is the same one-line lookup the hero makes. On the `rows` path — a studio
 * preview, a bespoke page — there is no map and the cover simply draws unframed.
 *
 * The column is `Json?`, so its shape is a claim rather than a proof. That is safe because the resolver
 * reads a framing defensively, which is what makes a hand-edited row degrade to no framing.
 */
function coverPicture(post: PostRow, resolved: ResolvedSectionData | undefined): Picture | null {
  return pictureFromMap(
    post.coverId,
    post.coverScreens as unknown as ScreenFraming | null,
    resolved?.media
  );
}

function PostMeta({ post, locale }: { post: PostRow; locale: Locale }) {
  const date = publishedOn(post);
  return (
    <>
      {date ? (
        // A machine-readable date beside the human one, so a reader's tooling and a search engine
        // read the same day the page shows.
        <time dateTime={date.toISOString()}>{newsDate(locale, date)}</time>
      ) : null}
      {post.readingMinutes ? (
        <span lang={englishFallback(locale, "news.minutes")}>
          {plural(locale, messagesFor(locale).news.minutes, post.readingMinutes)}
        </span>
      ) : null}
    </>
  );
}

export async function NewsShowcaseSection({
  data,
  section,
  resolved,
  rows: given,
  total: givenTotal,
  droppedIds: givenDropped,
  locale = DEFAULT_LOCALE
}: NewsShowcaseSectionProps) {
  const text = messagesFor(locale).shared.blocks;
  const { rows: englishRows, total: matched } = pickShowcase(resolved?.news, section.id, {
    rows: given,
    total: givenTotal,
    droppedIds: givenDropped
  });
  const translated = await translateRecords(locale, englishRows, RECORD_FIELDS.post);
  const names = voiceOf(locale, true);
  const rows = englishRows.map((english, index) => {
    const row = translated[index];
    return { ...(row?.value ?? english), voice: voiceOf(locale, row ? !row.translated : false) };
  });
  const hrefOf = (post: PostRow) => localizeHref(`/news/${post.slug}`, locale);

  const heading = data.heading.trim();
  const eyebrow = data.eyebrow.trim();
  const body = data.body.trim();
  const label = data.ctaLabel.trim();
  // lib/safe-href.ts: an href it refuses (`//evil.example`, `javascript:`) means no "see all" link.
  const href = safeHref(data.ctaHref) ?? "";
  const link = label && href ? { href, label } : undefined;
  const showsHeader = Boolean(heading || eyebrow || body || link);
  const hidden = Math.max(0, matched - rows.length);

  const lead = rows[0];
  const featured = data.layout === "feature" && rows.length >= FEATURE_MINIMUM && lead !== undefined;
  const rest = featured ? rows.slice(1) : rows;

  const empty = {
    icon: Newspaper,
    title: text.newsEmpty,
    description: text.newsEmptyText,
    headingLevel: 3 as const
  };

  return (
    <section id={`block-${section.id}`} className="py-20 md:py-28">
      <div className="shell">
        <Reveal>
          <SectionHeading
            eyebrow={eyebrow || undefined}
            title={heading || text.fallbackHeadings.NEWS_SHOWCASE}
            titleClassName={heading ? undefined : "sr-only"}
            description={body || undefined}
            // ⚠ Withheld when the heading is off screen: `SectionHeading` gates its trailing link on
            // the link alone, so an `sr-only` title still paints it — and the row below would draw
            // the same call to action a second time. Exactly one of the two ever renders.
            link={heading ? link : undefined}
          />
        </Reveal>

        <div className={showsHeader ? "mt-12" : undefined}>
          {rows.length === 0 ? (
            <EmptyState {...empty} />
          ) : featured && lead ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <Reveal className="h-full">
                <EntityCard
                  href={hrefOf(lead)}
                  media={lead.cover}
                  picture={coverPicture(lead, resolved)}
                  variant="cover"
                  aspect="16 / 9"
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  eyebrow={lead.category ? <span {...names}>{lead.category.name}</span> : undefined}
                  title={<span {...lead.voice}>{lead.title}</span>}
                  description={
                    lead.excerpt?.trim() || lead.subtitle?.trim() ? (
                      <span {...lead.voice}>
                        {lead.excerpt?.trim() ? truncateWords(lead.excerpt, 260) : lead.subtitle}
                      </span>
                    ) : undefined
                  }
                  meta={<PostMeta post={lead} locale={locale} />}
                />
              </Reveal>

              {/* The stagger is AnimatedList's own — a Reveal around each row on top of it would
                  animate the same entrance twice. The lead card is not part of the organism, so it
                  keeps its Reveal above. */}
              <AnimatedList className="grid content-start gap-4">
                {rest.map((post, index) => (
                  <AnimatedListItem key={post.id} index={index}>
                    <EntityCard
                      href={hrefOf(post)}
                      media={post.cover}
                      picture={coverPicture(post, resolved)}
                      variant="compact"
                      eyebrow={post.category ? <span {...names}>{post.category.name}</span> : undefined}
                      title={<span {...post.voice}>{post.title}</span>}
                      meta={<PostMeta post={post} locale={locale} />}
                    />
                  </AnimatedListItem>
                ))}
              </AnimatedList>
            </div>
          ) : data.layout === "list" ? (
            <AnimatedList className="divide-y divide-line-200 border-t border-line-200">
              {rows.map((post, index) => (
                <AnimatedListItem key={post.id} index={index} className="py-5">
                  <h3 className="display-title text-balance text-lg leading-snug">
                    <Link
                      href={hrefOf(post)}
                      className="transition-colors hover:text-purple-700"
                      {...post.voice}
                    >
                      {post.title}
                    </Link>
                  </h3>
                  {post.excerpt?.trim() ? (
                    <p className="prose-measure mt-1.5 text-sm leading-relaxed text-ink-500" {...post.voice}>
                      {truncateWords(post.excerpt, 200)}
                    </p>
                  ) : null}
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
                    <PostMeta post={post} locale={locale} />
                  </p>
                </AnimatedListItem>
              ))}
            </AnimatedList>
          ) : (
            <CardGrid columns={3} stagger empty={empty}>
              {rows.map((post) => (
                <EntityCard
                  key={post.id}
                  href={hrefOf(post)}
                  media={post.cover}
                  picture={coverPicture(post, resolved)}
                  variant="cover"
                  eyebrow={post.category ? <span {...names}>{post.category.name}</span> : undefined}
                  title={<span {...post.voice}>{post.title}</span>}
                  description={post.excerpt?.trim() ? <span {...post.voice}>{truncateWords(post.excerpt, 180)}</span> : undefined}
                  meta={<PostMeta post={post} locale={locale} />}
                />
              ))}
            </CardGrid>
          )}
        </div>

        <ShowcaseNote hidden={hidden} matched={matched} link={link} note={text.newsNote} />

        {/* The CTA's one copy when the heading is off screen — see the note beside `SectionHeading`. */}
        {!heading && link ? (
          <div className="mt-10">
            <LinkButton href={link.href} variant="secondary" icon={ArrowRight} iconPosition="end">
              {link.label}
            </LinkButton>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** The honest footnote — contract §1.6. */
function ShowcaseNote({
  hidden,
  matched,
  link,
  note
}: {
  hidden: number;
  matched: number;
  link?: { href: string; label: string };
  note: string;
}) {
  if (hidden === 0) return null;

  return (
    <p className="mt-8 text-sm text-ink-500">
      {hidden > 0 ? (
        <>
          {fill(note, { shown: matched - hidden, matched })}{" "}
          {link ? (
            <Link href={link.href} className="font-medium text-purple-700 hover:text-purple-800">
              {link.label}
            </Link>
          ) : null}
        </>
      ) : null}
    </p>
  );
}
