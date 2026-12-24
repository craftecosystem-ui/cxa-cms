import type { Metadata } from "next";
import { forbidden, notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";

import { requireStudioCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { requestSiteUrl } from "@/lib/request-origin";
import {
  belongsToVertical,
  canManageResearch,
  canPublish,
  canWorkOnPublications,
  holdsLiveEditForReview,
  verticalScope
} from "@/lib/permissions";
import { PendingEditPanel } from "@/components/studio/PendingEditPanel";
import { attachedFileIds, fileOpeningNote, filesOpenedOnPublish } from "@/lib/verticals";
import { HelpText } from "@/components/studio/HelpText";
import { heldText, ownHeldChanges, pendingEditFor, withHeldValues } from "@/lib/pending-edits";
import { LinkButton } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { PublicationEditor, type PublicationFormValue } from "./PublicationEditor";

/**
 * One publication — the editor's shell.
 *
 * `/studio/publications/new` is this same route: the id `new` means "nothing has been created yet",
 * which is what the dashboard's quick-create link already points at.
 *
 * THE GUARD IS THE FIRST STATEMENT and it throws rather than rendering (contract §1.8).
 *
 * THE PROJECTS A PUBLICATION BELONGS TO ARE READ HERE BUT NOT EDITED HERE. That link is owned by the
 * project's own screen, where the whole list of a project's outputs is visible at once. Offering the
 * same relation from both ends would give two screens the power to disagree about it, so this one
 * states the fact and says where to change it.
 *
 * ⚠ NO `loading.tsx` MAY BE ADDED ABOVE THIS SEGMENT: it would turn the `notFound()` below into a
 * `200 OK` carrying 404 content, and a citation pointing at a withdrawn publication would appear to
 * resolve to every machine that checked (contract §13a).
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Publication"
};

function blankValue(): PublicationFormValue {
  return {
    title: "",
    slug: "",
    kind: "JOURNAL_ARTICLE",
    abstract: "",
    authorLine: "",
    venue: "",
    publisher: "",
    volume: "",
    issue: "",
    pages: "",
    // The current year, because that is the answer nine times out of ten. Held as text — a half-typed
    // year is a real state.
    year: String(new Date().getUTCFullYear()),
    month: "",
    doi: "",
    isbn: "",
    issn: "",
    patentNumber: "",
    arxivId: "",
    url: "",
    bibtex: "",
    keywordsText: "",
    pdfFileIds: [],
    researchAreaIds: [],
    authorPersonIds: [],
    isFeatured: false,
    status: "DRAFT",
    publishedAt: null,
    // On by default: a citation that stops resolving is worse than an unnecessary redirect, and the
    // server only acts on this when a published address actually changes.
    createRedirect: true
  };
}

const ids = (sent: unknown): string[] => (Array.isArray(sent) ? sent.filter((id): id is string => typeof id === "string") : []);

const HELD_PUBLICATION_FIELDS = {
  ...Object.fromEntries(
    (["abstract", "venue", "publisher", "volume", "issue", "pages", "year", "month", "doi", "isbn", "issn", "patentNumber", "arxivId", "url", "bibtex"] as const).map(
      (key) => [key, heldText(key)]
    )
  ),
  keywords: (sent: unknown) => ({ keywordsText: ids(sent).join("\n") }),
  pdfFileId: (sent: unknown) => ({ pdfFileIds: typeof sent === "string" ? [sent] : [] }),
  researchAreaId: (sent: unknown) => ({ researchAreaIds: typeof sent === "string" ? [sent] : [] }),
  authorIds: (sent: unknown) => ({ authorPersonIds: ids(sent) })
};

export default async function StudioPublicationPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStudioCapability(
    canWorkOnPublications,
    "Publications need researcher access or higher. An administrator can raise yours."
  );

  const { id } = await params;
  const isNew = id === "new";

  const publication = isNew
    ? null
    : await db.orm.public.Publication.where({ id, deletedAt: null })
        .select(
          "id",
          "title",
          "slug",
          "kind",
          "abstract",
          "authorLine",
          "venue",
          "publisher",
          "volume",
          "issue",
          "pages",
          "year",
          "month",
          "doi",
          "isbn",
          "issn",
          "patentNumber",
          "arxivId",
          "url",
          "bibtex",
          "pdfFileId",
          "keywords",
          "researchAreaId",
          "isFeatured",
          "status",
          "publishedAt"
        )
        .include("authors", (authors) => authors.orderBy((author) => author.position.asc()).select("personId"))
        .include("projects", (projects) =>
          projects
            .where({ deletedAt: null })
            .orderBy((project) => project.title.asc())
            .select("id", "title")
        )
        .first();

  if (!isNew && !publication) notFound();
  const scope = verticalScope(user, "publication") ?? { all: false, areaIds: [] };
  if (publication && !scope.all && !belongsToVertical(publication, scope.areaIds)) forbidden();
  const live = publication?.status === "PUBLISHED" || publication?.status === "SCHEDULED";
  const holdForReview = publication ? holdsLiveEditForReview(user, "publication", publication) : false;
  const pending = publication ? await pendingEditFor("publication", publication.id, user.id) : null;
  const held = publication && holdForReview ? await ownHeldChanges("publication", publication.id, user.id) : null;
  const publishNote =
    publication && publication.status !== "PUBLISHED" && canPublish(user)
      ? fileOpeningNote((await filesOpenedOnPublish(await attachedFileIds("publication", publication.id))).map((file) => file.title))
      : null;

  const initialValue: PublicationFormValue = publication
    ? withHeldValues<PublicationFormValue>({
        title: publication.title,
        slug: publication.slug,
        kind: publication.kind,
        abstract: publication.abstract ?? "",
        authorLine: publication.authorLine,
        venue: publication.venue ?? "",
        publisher: publication.publisher ?? "",
        volume: publication.volume ?? "",
        issue: publication.issue ?? "",
        pages: publication.pages ?? "",
        year: String(publication.year),
        month: publication.month === null ? "" : String(publication.month),
        doi: publication.doi ?? "",
        isbn: publication.isbn ?? "",
        issn: publication.issn ?? "",
        patentNumber: publication.patentNumber ?? "",
        arxivId: publication.arxivId ?? "",
        url: publication.url ?? "",
        bibtex: publication.bibtex ?? "",
        // One per line, which is how the field asks for them and how it shows them back.
        // The column is a nullable `text[]`; Prisma 8 says so where Prisma 7 typed it as never null.
        keywordsText: (publication.keywords ?? []).join("\n"),
        pdfFileIds: publication.pdfFileId ? [publication.pdfFileId] : [],
        researchAreaIds: publication.researchAreaId ? [publication.researchAreaId] : [],
        authorPersonIds: publication.authors.map((author) => author.personId),
        isFeatured: publication.isFeatured,
        status: publication.status,
        publishedAt: publication.publishedAt?.toISOString() ?? null,
        createRedirect: true
      }, held, HELD_PUBLICATION_FIELDS)
    : { ...blankValue(), researchAreaIds: scope.all ? [] : scope.areaIds.slice(0, 1) };

  return (
    <div className="mx-auto w-full max-w-304">
      <StudioPageHeader
        title={isNew ? "New publication" : (publication?.title ?? "Publication")}
        description={
          isNew
            ? "The title, the author line and the year are the three fields a citation cannot do without. Everything else can be filled in later."
            : "Every field here appears in the citations other people copy from the public page, so a mistake in one is a mistake in their bibliography."
        }
        back={{ href: "/studio/publications", label: "Publications" }}
        breadcrumb={[
          { label: "Publications", href: "/studio/publications" },
          { label: isNew ? "New" : (publication?.title ?? "Publication") }
        ]}
        meta={publication ? <StatusBadge status={publication.status} size="sm" /> : null}
        actions={
          publication && publication.status === "PUBLISHED" ? (
            <LinkButton
              href={`/publications/${publication.slug}`}
              variant="secondary"
              icon={ExternalLink}
              newTab
            >
              View on the site
            </LinkButton>
          ) : null
        }
      />

      {pending ? (
        <PendingEditPanel
          view={held ? { ...pending, fields: [] } : pending}
          canDecide={canPublish(user)}
          formShowsHeld={held !== null}
        />
      ) : null}

      {publishNote ? <HelpText className="mb-6">{publishNote}</HelpText> : null}

      <PublicationEditor
        holdForReview={holdForReview}
        publicationId={publication?.id ?? null}
        initialValue={initialValue}
        siteUrl={await requestSiteUrl()}
        projects={publication?.projects ?? []}
        canPublish={canPublish(user)}
        canDelete={scope.all ? canManageResearch(user) : !live || canPublish(user)}
      />
    </div>
  );
}
