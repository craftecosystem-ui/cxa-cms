import type { Metadata } from "next";

import { requireStudioCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import type { Role } from "@/lib/enums";
import { storageConfigured } from "@/lib/env";
import { requestSiteUrl } from "@/lib/request-origin";
import { ROLES_DESCENDING, canWorkOnNews, hasRank, verticalScope } from "@/lib/permissions";
import { HelpText } from "@/components/studio/HelpText";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { ArticleEditor, type ArticleValue } from "../[id]/ArticleEditor";

/**
 * The new-article screen.
 *
 * It renders the SAME editor as the screen next door, in `create` mode. Two forms for one set of fields
 * is two places to add the next field to, and the one that gets forgotten is always the one somebody is
 * using.
 *
 * THE AUTHOR DEFAULTS TO WHOEVER IS WRITING. An article with no author is treated as somebody else's by
 * `canEditRecord`, so a draft created without one would need an editor to reopen it — which is exactly
 * backwards for the person who has just written it.
 *
 * ⚠ A STATIC SEGMENT ALONGSIDE `[id]`, and Next matches static segments first, so `/studio/news/new` can
 * never be read as an article whose id is the word "new".
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New article"
};

const TAG_SUGGESTION_LIMIT = 60;

export default async function StudioNewArticlePage() {
  const user = await requireStudioCapability(
    canWorkOnNews,
    "Writing a news article needs author access or higher. An administrator can raise yours."
  );

  /** Roles that may be named as an author, derived through the one rank comparison in the codebase. */
  const authoringRoles: Role[] = ROLES_DESCENDING.filter((role) =>
    hasRank({ id: "role-probe", role }, "AUTHOR")
  );

  const [categories, tagRows, authorRows] = await Promise.all([
    db.orm.public.Category.orderBy([(category) => category.sortOrder.asc(), (category) => category.name.asc()])
      .select("id", "name")
      .all(),
    db.orm.public.Tag.orderBy([(tag) => tag.posts.count().desc(), (tag) => tag.name.asc()])
      .limit(TAG_SUGGESTION_LIMIT + 1)
      .select("name")
      .all(),
    db.orm.public.User.where({ deletedAt: null, isActive: true })
      .where((candidate) => candidate.role.in(authoringRoles))
      .orderBy((candidate) => candidate.name.asc())
      .select("id", "name")
      .all()
  ]);

  const blank: ArticleValue = {
    title: "",
    slug: "",
    subtitle: "",
    excerpt: "",
    // `null`, not an empty document: the editor decides which of the two writing modes a new article
    // starts in, and an empty Tiptap document would be indistinguishable from one somebody had cleared.
    body: null,
    mdx: "",
    coverId: null,
    // Null is the resting state for a framing, and a new article has no cover to frame yet.
    coverScreens: null,
    authorId: user.id,
    categoryId: null,
    researchAreaId: (() => {
      const scope = verticalScope(user, "post");
      return scope && !scope.all ? (scope.areaIds[0] ?? null) : null;
    })(),
    tags: [],
    relatedIds: [],
    isFeatured: false,
    status: "DRAFT",
    publishedAt: null,
    publishAt: null,
    unpublishAt: null,
    seoTitle: "",
    seoDescription: "",
    seoNoIndex: false,
    readingMinutes: 0
  };

  return (
    <div className="mx-auto w-full max-w-384 space-y-6">
      <StudioPageHeader
        title="New article"
        back={{ href: "/studio/news", label: "News" }}
        breadcrumb={[{ label: "News", href: "/studio/news" }, { label: "New article" }]}
        description="Write the headline first — the web address follows it until you change it yourself."
      />

      <HelpText>
        Nothing is created until you choose &ldquo;Create this article&rdquo;. It starts as a draft, so it
        will not appear on the public site until it is published.
      </HelpText>

      <ArticleEditor
        mode="create"
        postId={null}
        initial={blank}
        initialCover={null}
        categories={categories}
        tagSuggestions={tagRows.slice(0, TAG_SUGGESTION_LIMIT).map((tag) => tag.name)}
        tagSuggestionsTruncated={tagRows.length > TAG_SUGGESTION_LIMIT}
        authors={authorRows}
        authorName={user.name}
        user={user}
        storageReady={storageConfigured()}
        siteOrigin={(await requestSiteUrl()).replace(/\/+$/, "")}
      />
    </div>
  );
}
