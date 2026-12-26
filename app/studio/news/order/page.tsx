import type { Metadata } from "next";

import { requireStudioCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { canManageContent } from "@/lib/permissions";
import { newsListOrder } from "@/lib/news/order";
import { CENTRE_TIME_ZONE } from "@/components/site/EventDateBlock";
import { HelpText } from "@/components/studio/HelpText";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { NewsOrderBoard, type NewsOrderRow } from "./NewsOrderBoard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order of news"
};

/** As many as `app/api/studio/news/reorder/route.ts` accepts in one request. */
const ORDER_LIMIT = 400;

const PUBLISHED_ON = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: CENTRE_TIME_ZONE
});

export default async function StudioNewsOrderPage() {
  await requireStudioCapability(
    canManageContent,
    "Changing the order news appears in needs editor access or higher. An administrator can raise yours."
  );

  const rows = await db.orm.public.Post.where({ deletedAt: null })
    .with(newsListOrder)
    .limit(ORDER_LIMIT + 1)
    .select("id", "title", "status", "isFeatured", "publishedAt", "publishAt")
    .include("category", (category) => category.select("name"))
    .all();

  const truncated = rows.length > ORDER_LIMIT;
  const articles: NewsOrderRow[] = rows.slice(0, ORDER_LIMIT).map((row) => {
    const on = row.publishedAt ?? row.publishAt;
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      isFeatured: row.isFeatured,
      line: [row.category?.name, on ? PUBLISHED_ON.format(on) : "Not yet published"].filter(Boolean).join(" · ")
    };
  });

  return (
    <div className="mx-auto w-full max-w-336 space-y-6">
      <StudioPageHeader
        title="Order on the site"
        back={{ href: "/studio/news", label: "News" }}
        breadcrumb={[{ label: "News", href: "/studio/news" }, { label: "Order on the site" }]}
        description="The order the News page lists articles in. Drag an article, or use the move buttons, and the site shows the new order straight away."
        meta={
          <span className="text-xs tabular-nums text-ink-500">
            {articles.length === 1 ? "1 article" : `${articles.length} articles`}
          </span>
        }
      >
        {truncated ? (
          <HelpText tone="warn" className="mt-3">
            There are more than {ORDER_LIMIT} articles, so only the first {ORDER_LIMIT} are shown here and
            the order cannot be changed while that is true.
          </HelpText>
        ) : null}
      </StudioPageHeader>

      <NewsOrderBoard
        articles={articles}
        canReorder={!truncated}
        reorderStandDownReason={
          truncated
            ? `The order can only be changed when every article is on screen, and there are more than ${ORDER_LIMIT}.`
            : null
        }
      />
    </div>
  );
}
