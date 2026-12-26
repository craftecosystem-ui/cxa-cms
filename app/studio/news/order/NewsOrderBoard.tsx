"use client";

import Link from "next/link";
import { Newspaper, Star } from "lucide-react";

import { post } from "@/lib/client/fetcher";
import type { ContentStatus } from "@/lib/enums";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { HelpText } from "@/components/studio/HelpText";
import { SortableList, SortableRow, useListOrder } from "@/components/studio/SortableList";

export interface NewsOrderRow {
  id: string;
  title: string;
  status: ContentStatus;
  isFeatured: boolean;
  /** Category and publication date, already in words. */
  line: string;
}

export interface NewsOrderBoardProps {
  articles: readonly NewsOrderRow[];
  canReorder: boolean;
  /** Why ordering is off, in words. Required whenever `canReorder` is false. */
  reorderStandDownReason: string | null;
}

const EVERY_ARTICLE = "news";

const everyArticle = () => EVERY_ARTICLE;

const saveOrder = (_group: string, ids: string[]) => post("/api/studio/news/reorder", { ids });

const orderNotSaved = () => "The order of news has not been saved";

const articleMoved = (moved: NewsOrderRow | undefined, from: number, to: number, count: number) =>
  `${moved?.title ?? "That article"} moved from position ${from + 1} to position ${to + 1} of ${count}.`;

export function NewsOrderBoard({ articles, canReorder, reorderStandDownReason }: NewsOrderBoardProps) {
  const { rows, move, savingGroup, announcement } = useListOrder({
    rows: articles,
    groupOf: everyArticle,
    save: saveOrder,
    failureTitle: orderNotSaved,
    moveAnnouncement: articleMoved
  });

  if (rows.length === 0) {
    return (
      <EmptyState
        headingLevel={2}
        icon={Newspaper}
        title="No articles have been written yet"
        description="Once there are articles, this is where you set the order the News page lists them in."
        action={
          <LinkButton href="/studio/news/new" icon={Newspaper}>
            New article
          </LinkButton>
        }
      />
    );
  }

  const onMove = (from: number, to: number) => move(EVERY_ARTICLE, from, to);
  const featured = rows.some((row) => row.isFeatured && row.status === "PUBLISHED");

  return (
    <div className="space-y-4">
      <span role="status" className="sr-only">
        {announcement}
      </span>

      {!canReorder && reorderStandDownReason !== null ? (
        <HelpText>{reorderStandDownReason}</HelpText>
      ) : (
        <HelpText>
          Every article is here, drafts included, because the order is one list for the whole page. An
          article published later starts at the top. The first one here opens the News page as its large card
          {featured ? ", unless an article is featured: the first featured one takes that place" : ""}.
        </HelpText>
      )}

      <section aria-labelledby="news-order-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="news-order-heading" className="font-display text-base font-semibold text-ink-900">
            First to last
          </h2>
          <p className="text-xs tabular-nums text-ink-500">
            {rows.length === 1 ? "1 article" : `${rows.length} articles`}
            {savingGroup !== null ? " · saving the new order…" : ""}
          </p>
        </div>

        <SortableList ids={rows.map((row) => row.id)} onMove={onMove} className="mt-2">
          {rows.map((article, index) => (
            <SortableRow
              key={article.id}
              id={article.id}
              index={index}
              count={rows.length}
              label={article.title}
              canReorder={canReorder}
              onMove={onMove}
            >
              <span className="min-w-48 flex-1">
                <Link
                  href={`/studio/news/${article.id}`}
                  className="rounded font-medium text-ink-900 underline-offset-4 transition-colors hover:text-purple-700 hover:underline"
                >
                  {article.title}
                </Link>
                <span className="mt-0.5 block truncate text-xs text-ink-500">{article.line}</span>
              </span>

              {article.isFeatured ? (
                <Badge tone="info" size="sm" icon={Star} className="shrink-0">
                  Featured
                </Badge>
              ) : null}

              <StatusBadge status={article.status} size="sm" className="shrink-0" />
            </SortableRow>
          ))}
        </SortableList>
      </section>
    </div>
  );
}
