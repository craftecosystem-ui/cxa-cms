import "server-only";

import { and, or, type Condition } from "@prisma/orm-postgres/orm-client";

import type { Contract } from "@/prisma/contract.d";

/**
 * The public site's visibility rule as a Prisma 8 filter: `isLive` in lib/content.ts, written for the
 * database so the rows that are not live are never read.
 *
 *   db.orm.public.Post.where(livePublishable(now))
 *   db.orm.public.Category.include("posts", (posts) => posts.where(livePublishable(now)).count())
 *
 * A row is live when it is not in the recycle bin, and either PUBLISHED, or SCHEDULED with its
 * `publishAt` reached, and in both cases its `unpublishAt` not yet reached. Every model with those four
 * fields takes it, which in this schema is Post and Page: the filter names the fields it reads rather
 * than a model, so one function serves both, and a model without the publishing window (a project, a
 * publication, a research area, which use `liveStatusWhere()`) is a type error at the call.
 *
 * Its own module, not lib/content.ts, because client components import lib/content.ts for the status
 * labels, and this one brings the query builder with it. `liveStatusWhere()` in lib/content.ts needs no
 * builder: it is a plain object of equalities, which `where()` takes as it is.
 */
type LiveCondition = Condition<Contract>;

interface PublishableColumns {
  readonly deletedAt: { isNull(): LiveCondition };
  readonly status: { eq(value: "PUBLISHED" | "SCHEDULED"): LiveCondition };
  readonly publishAt: { lte(value: Date): LiveCondition };
  readonly unpublishAt: { isNull(): LiveCondition; gt(value: Date): LiveCondition };
}

export function livePublishable(now: Date = new Date()) {
  return (row: PublishableColumns) => {
    const notYetWithdrawn = () => or(row.unpublishAt.isNull(), row.unpublishAt.gt(now));
    return and(
      row.deletedAt.isNull(),
      or(
        and(row.status.eq("PUBLISHED"), notYetWithdrawn()),
        and(row.status.eq("SCHEDULED"), row.publishAt.lte(now), notYetWithdrawn())
      )
    );
  };
}
