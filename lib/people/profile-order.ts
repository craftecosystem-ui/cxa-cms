import { db } from "@/lib/db";
import type { TxClient } from "@/lib/audit";

/**
 * The order one person's projects and publications stand in on their profile: the order an editor set by
 * dragging on the person's studio screen (`personOrder` on the link rows), then the order the profile used
 * before anyone arranged it. One definition, because the profile and the studio's board must agree about
 * where every row falls, or the first drag would move rows nobody touched.
 *
 * A project nobody has placed yet goes after the arranged ones. A publication nobody has placed yet goes
 * before them, because it is new, and a profile's newest work must not be hidden below an older list.
 */
export function personProjectOrder(personId: string) {
  return db.orm.public.Project.fragment((projects) =>
    projects.orderBy([
      (project, { fns }) =>
        fns.raw`(SELECT m."personOrder" FROM "project_members" AS m WHERE m."projectId" = ${project.id} AND m."personId" = ${personId})`
          .returns("pg/int4@1")
          .asc({ nulls: "last" }),
      (project) => project.sortOrder.asc(),
      (project) => project.startedOn.desc({ nulls: "last" }),
      (project) => project.title.asc(),
      (project) => project.id.asc()
    ])
  );
}

export function personPublicationOrder(personId: string) {
  return db.orm.public.Publication.fragment((publications) =>
    publications.orderBy([
      (publication, { fns }) =>
        fns.raw`(SELECT a."personOrder" FROM "publication_authors" AS a WHERE a."publicationId" = ${publication.id} AND a."personId" = ${personId})`
          .returns("pg/int4@1")
          .asc({ nulls: "first" }),
      (publication) => publication.year.desc(),
      (publication) => publication.month.desc({ nulls: "last" }),
      (publication) => publication.title.asc(),
      (publication) => publication.id.asc()
    ])
  );
}

/**
 * Where a project stands on each member's profile, read before its team is replaced. The team is saved by
 * deleting its rows and writing them again, which would otherwise wipe every arranged profile it is on.
 */
export async function projectProfileOrders(tx: TxClient, projectId: string): Promise<ReadonlyMap<string, number | null>> {
  const rows = await tx.orm.public.ProjectMember.where({ projectId }).select("personId", "personOrder").all();
  return new Map(rows.map((row) => [row.personId, row.personOrder]));
}

/** The same for a publication's authors. */
export async function publicationProfileOrders(tx: TxClient, publicationId: string): Promise<ReadonlyMap<string, number | null>> {
  const rows = await tx.orm.public.PublicationAuthor.where({ publicationId }).select("personId", "personOrder").all();
  return new Map(rows.map((row) => [row.personId, row.personOrder]));
}
