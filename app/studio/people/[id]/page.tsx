import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";

import { requireStudioCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { storageConfigured } from "@/lib/env";
import { requestSiteUrl } from "@/lib/request-origin";
import type { ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE_COLUMNS, MEDIA_VARIANTS } from "@/lib/media/select";
import { canManageContent, canPublish } from "@/lib/permissions";
import { LinkButton } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FormSection } from "@/components/studio/FormSection";
import { personProjectOrder, personPublicationOrder } from "@/lib/people/profile-order";
import { ProfileOrderBoard } from "./ProfileOrderBoard";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { PersonEditor, type EditorMedia, type PersonFormValue } from "./PersonEditor";

/**
 * One person's profile — the editor's shell.
 *
 * `requireStudioCapability(canManageContent)` IS THE FIRST STATEMENT: people are an editor-level table
 * because a profile speaks for a person. It throws rather than rendering (contract §1.8).
 *
 * `/studio/people/new` is this same route — the id `new` means "nothing has been created yet".
 *
 * ⚠ NO `loading.tsx` MAY BE ADDED ABOVE THIS SEGMENT: it would turn the `notFound()` below into a
 * `200 OK` carrying 404 content (contract §13a).
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Person"
};

/** A day as `<input type="date">` wants it. UTC throughout, so a date never shifts by one. */
function toDateInput(value: Date | null): string {
  if (!value) return "";
  return value.toISOString().slice(0, 10);
}

function blankValue(): PersonFormValue {
  return {
    name: "",
    slug: "",
    kind: "FACULTY",
    designation: "",
    department: "",
    bio: "",
    bioRich: null,
    interestsText: "",
    email: "",
    phone: "",
    website: "",
    linkedin: "",
    googleScholar: "",
    orcid: "",
    github: "",
    photo: null,
    // Null, never an empty framing: six empty buckets would be written into the column on the next save
    // for a decision nobody made (lib/media/framing-schema.ts).
    photoScreens: null,
    startedOn: "",
    endedOn: "",
    sortOrder: "0",
    isVisible: true,
    status: "DRAFT",
    publishedAt: null,
    // On by default: a broken link is worse than an unnecessary redirect, and the server only acts on
    // this when a published address actually changes.
    createRedirect: true
  };
}

export default async function StudioPersonPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStudioCapability(
    canManageContent,
    "People need editor access or higher. An administrator can raise yours."
  );

  const { id } = await params;
  const isNew = id === "new";

  const person = isNew
    ? null
    : await db.orm.public.Person.where({ id, deletedAt: null })
        .select(
          "id",
          "name",
          "slug",
          "kind",
          "designation",
          "department",
          "bio",
          "bioRich",
          "researchInterests",
          "email",
          "phone",
          "website",
          "linkedin",
          "googleScholar",
          "orcid",
          "github",
          "startedOn",
          "endedOn",
          "sortOrder",
          "isVisible",
          "status",
          "publishedAt",
          // The portrait's per-screen framing, so the panel opens on what is actually stored. Fetched with
          // the photograph it frames — a form handed the picture and not the framing would show an empty
          // panel over a framed portrait and invite an editor to set it again.
          "photoScreens"
        )
        // `fileName` on top of the shared columns: the media picker shows it beside the thumbnail.
        .include("photo", (photo) =>
          photo
            .select("id", "fileName", ...MEDIA_IMAGE_COLUMNS)
            .include("variants", (variants) => variants.with(MEDIA_VARIANTS))
        )
        .include("projects", (projects) => projects.count())
        .include("publications", (publications) => publications.count())
        .include("events", (events) => events.count())
        .include("verticals", (verticals) =>
          verticals
            .where((vertical) => vertical.researchArea.some({ deletedAt: null }))
            .orderBy([
              (vertical) => vertical.researchArea.sortOrder.asc(),
              (vertical) => vertical.researchArea.title.asc()
            ])
            .select("role")
            .include("researchArea", (area) => area.select("id", "title"))
        )
        .first();

  if (!isNew && !person) notFound();

  const photo: EditorMedia | null = person?.photo
    ? { ...person.photo, variants: person.photo.variants }
    : null;

  const initialValue: PersonFormValue = person
    ? {
        name: person.name,
        slug: person.slug,
        kind: person.kind,
        designation: person.designation ?? "",
        department: person.department ?? "",
        bio: person.bio ?? "",
        bioRich: person.bioRich,
        // One per line, which is how the field asks for them and shows them back.
        // The column is a nullable `text[]`; Prisma 8 says so where Prisma 7 typed it as never null.
        interestsText: (person.researchInterests ?? []).join("\n"),
        email: person.email ?? "",
        phone: person.phone ?? "",
        website: person.website ?? "",
        linkedin: person.linkedin ?? "",
        googleScholar: person.googleScholar ?? "",
        orcid: person.orcid ?? "",
        github: person.github ?? "",
        photo,
        /**
         * The stored framing, typed.
         *
         * A cast rather than a parse: Prisma answers a JSONB column as `JsonValue`, and nothing
         * downstream trusts the shape — the panel reads each bucket through `storedCrop` and the API
         * validates the value with `screenFramingField()` on the way back in.
         */
        photoScreens: (person.photoScreens ?? null) as unknown as ScreenFraming | null,
        startedOn: toDateInput(person.startedOn),
        endedOn: toDateInput(person.endedOn),
        sortOrder: String(person.sortOrder),
        isVisible: person.isVisible,
        status: person.status,
        publishedAt: person.publishedAt?.toISOString() ?? null,
        createRedirect: true
      }
    : blankValue();

  const attached = person ? person.projects + person.publications : 0;

  // A refined to-one include is typed nullable; the `where` above already requires the area to exist.
  const verticals = person
    ? person.verticals.flatMap((vertical) =>
        vertical.researchArea ? [{ role: vertical.role, researchArea: vertical.researchArea }] : []
      )
    : [];

  const [arrangedProjects, arrangedPublications] = person
    ? await Promise.all([
        db.orm.public.Project.where({ deletedAt: null })
          .where((project) => project.members.some({ personId: person.id }))
          .with(personProjectOrder(person.id))
          .select("id", "title", "status")
          .include("members", (members) => members.where({ personId: person.id }).select("role"))
          .all(),
        db.orm.public.Publication.where({ deletedAt: null })
          .where((publication) => publication.authors.some({ personId: person.id }))
          .with(personPublicationOrder(person.id))
          .select("id", "title", "status", "year")
          .all()
      ])
    : [[], []];

  return (
    <div className="mx-auto w-full max-w-6xl">
      <StudioPageHeader
        title={isNew ? "New profile" : (person?.name ?? "Person")}
        description={
          isNew
            ? "A profile for somebody shown on the public site. The name and the group are the only two things needed to start."
            : "Everything on this screen appears on this person's page and in the people listings."
        }
        back={{ href: "/studio/people", label: "People" }}
        breadcrumb={[
          { label: "People", href: "/studio/people" },
          { label: isNew ? "New" : (person?.name ?? "Person") }
        ]}
        meta={
          person ? (
            <>
              <StatusBadge status={person.status} size="sm" />
              <span className="text-xs tabular-nums text-ink-500">
                {attached === 0
                  ? "Not named on any project or publication"
                  : `Named on ${attached === 1 ? "1 record" : `${attached} records`}`}
              </span>
            </>
          ) : null
        }
        actions={
          person && person.status === "PUBLISHED" ? (
            <LinkButton
              href={`/people/${person.slug}`}
              variant="secondary"
              icon={ExternalLink}
              newTab
            >
              View on the site
            </LinkButton>
          ) : null
        }
      />

      {person ? (
        <FormSection
          title="Verticals"
          description="The research areas whose pages show this person. Change the list from each area's screen."
          className="mb-6"
        >
          {verticals.length === 0 ? (
            <p className="text-sm text-ink-500">
              Not shown on any research area yet.{" "}
              <Link href="/studio/research" className="font-medium text-purple-700 underline-offset-4 hover:underline">
                Open research areas
              </Link>
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {verticals.map((vertical) => (
                <li key={vertical.researchArea.id}>
                  <Link
                    href={`/studio/research/${encodeURIComponent(vertical.researchArea.id)}`}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3 py-1.5 text-sm font-medium text-purple-700 transition hover:border-purple-300 hover:bg-purple-100"
                  >
                    {vertical.researchArea.title}
                    {vertical.role ? <span className="font-normal text-purple-600">· {vertical.role}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </FormSection>
      ) : null}

      {person && (arrangedProjects.length > 0 || arrangedPublications.length > 0) ? (
        <FormSection
          title="Order on this profile"
          description="Drag a project or a publication, or use the move buttons, to set the order this person's page shows them in. It saves as you move it, and changes nothing on any other page."
          className="mb-6"
        >
          {arrangedProjects.length > 0 ? (
            <ProfileOrderBoard
              personId={person.id}
              list="projects"
              rows={arrangedProjects.map((project) => ({
                id: project.id,
                title: project.title,
                detail: project.members[0]?.role?.trim() ?? "",
                status: project.status
              }))}
            />
          ) : null}
          {arrangedPublications.length > 0 ? (
            <ProfileOrderBoard
              personId={person.id}
              list="publications"
              rows={arrangedPublications.map((publication) => ({
                id: publication.id,
                title: publication.title,
                detail: String(publication.year),
                status: publication.status
              }))}
            />
          ) : null}
        </FormSection>
      ) : null}

      <PersonEditor
        personId={person?.id ?? null}
        initialValue={initialValue}
        siteUrl={await requestSiteUrl()}
        storageReady={storageConfigured()}
        canPublish={canPublish(user)}
        canDelete={canManageContent(user)}
      />
    </div>
  );
}
