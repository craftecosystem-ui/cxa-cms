import { db } from "@/lib/db";

/**
 * The order the public site lists projects in, and the order the studio arranges them in: the number an
 * editor sets by dragging on /studio/projects/order, then the keys the Projects page ordered by before that
 * number existed. One definition, because the board, the route that saves it and the script that seeds it
 * must agree with the page about where a tie falls, or the first drag would move projects nobody touched.
 */
export const projectListOrder = db.orm.public.Project.fragment((projects) =>
  projects.orderBy([
    (project) => project.sortOrder.asc(),
    (project, { fns }) => fns.raw`${project.isFeatured}::int`.returns("pg/int4@1").desc(),
    (project) => project.startedOn.desc({ nulls: "last" }),
    (project) => project.publishedAt.desc({ nulls: "last" }),
    (project) => project.id.asc()
  ])
);
