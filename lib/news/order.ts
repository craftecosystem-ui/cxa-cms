import { db } from "@/lib/db";

/**
 * The order the News page lists articles in, and the order the studio arranges them in: the number an
 * editor sets by dragging on /studio/news/order, then the publication date, newest first, which is all the
 * page ordered by before that number existed. Every article starts at 0, so until somebody drags, the page
 * reads exactly as it did, and an article published later ties at 0 and so starts at the top. One
 * definition for the page, the board, the route that saves it and the script that seeds it, so they agree
 * about where a tie falls. The feeds, search and related reading stay on `ARTICLE_ORDER`, by date.
 */
export const newsListOrder = db.orm.public.Post.fragment((posts) =>
  posts.orderBy([
    (post) => post.sortOrder.asc(),
    (post) => post.publishedAt.desc({ nulls: "last" }),
    (post) => post.publishAt.desc({ nulls: "last" }),
    (post) => post.createdAt.desc(),
    (post) => post.id.asc()
  ])
);
