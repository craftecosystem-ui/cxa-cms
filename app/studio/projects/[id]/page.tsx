import type { Metadata } from "next";
import { forbidden, notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";

import { requireStudioCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { storageConfigured } from "@/lib/env";
import { requestSiteUrl } from "@/lib/request-origin";
import type { ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE_COLUMNS, MEDIA_VARIANTS } from "@/lib/media/select";
import {
  belongsToVertical,
  canManageResearch,
  canPublish,
  canWorkOnProjects,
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
import { ProjectEditor, type EditorMedia, type ProjectFormValue } from "./ProjectEditor";

/**
 * One project — the editor's shell.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * `/studio/projects/new` IS THIS SAME ROUTE: the id `new` means "nothing has been created yet", which
 * is how the dashboard's quick-create links already work. One screen, one set of rules.
 *
 * THE GUARD IS THE FIRST STATEMENT and it throws rather than rendering (contract §1.8).
 *
 * ONE QUERY WITH EVERY RELATION THE FORM OWNS. A project's screen edits eight related lists — team,
 * milestones, photographs, files, publications, partners, questions — and reading them one at a time
 * would be eight round trips before the first paint.
 *
 * ⚠ WHAT IS *NOT* READ HERE: the names of the chosen people, files, publications and partners. Those
 * lists are `EntityPicker`s, which resolve their own ids to titles through `/api/studio/lookup` — one
 * endpoint that already knows how to show a draft, a deleted record and a truncated search. Reading
 * the names here as well would be a second source of the same strings.
 *
 * DATES CROSS AS `YYYY-MM-DD`, IN UTC. `startedOn` is a day, not an instant, and
 * `new Date("2026-07-30")` is parsed as UTC by the specification while `new Date("2026-07-30T00:00")`
 * is parsed as local time — the two spellings look alike and mean different days either side of
 * midnight. Formatting from `toISOString()` keeps the whole path in UTC.
 *
 * ⚠ NO `loading.tsx` MAY BE ADDED ABOVE THIS SEGMENT — it would turn the `notFound()` below into a
 * `200 OK` with 404 content (contract §13a).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Project"
};

/** The shared image columns plus `fileName`, which the picker prints beside the thumbnail. */
const MEDIA = db.orm.public.MediaAsset.fragment((asset) =>
  asset.select("id", "fileName", ...MEDIA_IMAGE_COLUMNS).include("variants", (variants) => variants.with(MEDIA_VARIANTS))
);

/** A day as a `<input type="date">` wants it. UTC throughout — see the header. */
function toDateInput(value: Date | null): string {
  if (!value) return "";
  return value.toISOString().slice(0, 10);
}

function blankValue(): ProjectFormValue {
  return {
    title: "",
    slug: "",
    tagline: "",
    summary: "",
    body: null,
    state: "ACTIVE",
    researchAreaIds: [],
    fundingBody: "",
    fundingAmount: "",
    // The schema's own default. An editor working in one currency should not have to type it every time.
    fundingCurrency: "INR",
    startedOn: "",
    endedOn: "",
    progress: "0",
    cover: null,
    // Null, never an empty framing: six blank buckets and "nobody has framed this" must look the same
    // to the autosave snapshot, or opening the panel would queue a save (lib/media/screens.ts).
    coverScreens: null,
    members: [],
    milestones: [],
    gallery: [],
    fileIds: [],
    publicationIds: [],
    partnerIds: [],
    faqs: [],
    isFeatured: false,
    sortOrder: "0",
    status: "DRAFT",
    publishedAt: null,
    // On by default: a broken link is worse than an unnecessary redirect, and the server only acts on
    // this when a published address actually changes.
    createRedirect: true
  };
}

type HeldRow = Record<string, unknown>;
const rows = (sent: unknown): HeldRow[] =>
  Array.isArray(sent) ? sent.filter((row): row is HeldRow => typeof row === "object" && row !== null) : [];
const textOf = (value: unknown): string => (typeof value === "string" ? value : "");

async function heldProjectFields(held: Record<string, unknown>) {
  const assetIds = [
    ...(typeof held.coverId === "string" ? [held.coverId] : []),
    ...rows(held.media).map((entry) => textOf(entry.assetId))
  ].filter((id) => id.length > 0);
  const assets = new Map(
    (assetIds.length > 0
      ? await db.orm.public.MediaAsset.where({ deletedAt: null })
          .where((asset) => asset.id.in(assetIds))
          .with(MEDIA)
          .all()
      : []
    ).map((asset) => [asset.id, asset])
  );
  return {
    ...Object.fromEntries(
      (["tagline", "summary", "fundingBody", "fundingAmount", "fundingCurrency", "startedOn", "endedOn", "progress", "sortOrder"] as const).map(
        (key) => [key, heldText(key)]
      )
    ),
    researchAreaId: (sent: unknown) => ({ researchAreaIds: typeof sent === "string" ? [sent] : [] }),
    coverId: (sent: unknown): Partial<ProjectFormValue> => {
      const asset = typeof sent === "string" ? assets.get(sent) : undefined;
      return { cover: asset ? { ...asset, variants: asset.variants } : null };
    },
    members: (sent: unknown): Partial<ProjectFormValue> => ({
      members: rows(sent).map((member) => ({ personId: textOf(member.personId), role: textOf(member.role) }))
    }),
    milestones: (sent: unknown): Partial<ProjectFormValue> => ({
      milestones: rows(sent).map((milestone) => ({
        title: textOf(milestone.title),
        detail: textOf(milestone.detail),
        dueOn: textOf(milestone.dueOn),
        completedOn: textOf(milestone.completedOn)
      }))
    }),
    media: (sent: unknown): Partial<ProjectFormValue> => ({
      gallery: rows(sent).flatMap((entry) => {
        const asset = assets.get(textOf(entry.assetId));
        return asset
          ? [
              {
                asset: { ...asset, variants: asset.variants },
                caption: textOf(entry.caption),
                assetScreens: (entry.assetScreens ?? null) as unknown as ScreenFraming | null
              }
            ]
          : [];
      })
    }),
    faqs: (sent: unknown): Partial<ProjectFormValue> => ({
      faqs: rows(sent).map((faq) => ({ question: textOf(faq.question), answer: textOf(faq.answer) }))
    })
  };
}

export default async function StudioProjectPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStudioCapability(
    canWorkOnProjects,
    "Projects need researcher access or higher. An administrator can raise yours."
  );

  const { id } = await params;
  const isNew = id === "new";

  const project = isNew
    ? null
    : await db.orm.public.Project.where({ id, deletedAt: null })
        .select(
          "id",
          "title",
          "slug",
          "tagline",
          "summary",
          "body",
          "state",
          "researchAreaId",
          "fundingBody",
          "fundingAmount",
          "fundingCurrency",
          "startedOn",
          "endedOn",
          "progress",
          "isFeatured",
          "sortOrder",
          "status",
          "publishedAt",
          // The stored framing, so the panel opens on what is in force rather than on six empty rows.
          "coverScreens"
        )
        .include("cover", (cover) => cover.with(MEDIA))
        .include("members", (members) =>
          members.orderBy((member) => member.position.asc()).select("personId", "role")
        )
        .include("milestones", (milestones) =>
          milestones
            .orderBy((milestone) => milestone.position.asc())
            .select("title", "detail", "dueOn", "completedOn")
        )
        .include("media", (media) =>
          media
            .orderBy((entry) => entry.position.asc())
            // Each row's own framing beside its picture, for the same reason `coverScreens` is above: the
            // panel has to open on what is stored, or the next save posts null back and clears it.
            .select("caption", "assetScreens")
            .include("asset", (asset) => asset.with(MEDIA))
        )
        .include("files", (files) => files.orderBy((entry) => entry.position.asc()).select("fileId"))
        .include("partners", (partners) => partners.orderBy((entry) => entry.position.asc()).select("partnerId"))
        .include("faqs", (faqs) => faqs.orderBy((faq) => faq.position.asc()).select("question", "answer"))
        // The implicit many-to-many has no position column of its own, so the order here is the
        // publication's own — newest first, which is the order a reader expects to see them in.
        .include("publications", (publications) =>
          publications
            .where({ deletedAt: null })
            .orderBy([(publication) => publication.year.desc(), (publication) => publication.title.asc()])
            .select("id")
        )
        .first();

  if (!isNew && !project) notFound();
  const scope = verticalScope(user, "project") ?? { all: false, areaIds: [] };
  if (project && !scope.all && !belongsToVertical(project, scope.areaIds)) forbidden();
  const live = project?.status === "PUBLISHED" || project?.status === "SCHEDULED";
  const holdForReview = project ? holdsLiveEditForReview(user, "project", project) : false;
  const pending = project ? await pendingEditFor("project", project.id, user.id) : null;
  const held = project && holdForReview ? await ownHeldChanges("project", project.id, user.id) : null;
  const publishNote =
    project && project.status !== "PUBLISHED" && canPublish(user)
      ? fileOpeningNote((await filesOpenedOnPublish(await attachedFileIds("project", project.id))).map((file) => file.title))
      : null;
  const heldFields = held ? await heldProjectFields(held) : undefined;

  const cover: EditorMedia | null = project?.cover
    ? { ...project.cover, variants: project.cover.variants }
    : null;

  const initialValue: ProjectFormValue = project
    ? withHeldValues<ProjectFormValue>({
        title: project.title,
        slug: project.slug,
        tagline: project.tagline ?? "",
        summary: project.summary ?? "",
        body: project.body,
        state: project.state,
        // A single-choice `EntityPicker` still holds an array — one code path for one and for many.
        researchAreaIds: project.researchAreaId ? [project.researchAreaId] : [],
        fundingBody: project.fundingBody ?? "",
        fundingAmount: project.fundingAmount ?? "",
        fundingCurrency: project.fundingCurrency ?? "",
        startedOn: toDateInput(project.startedOn),
        endedOn: toDateInput(project.endedOn),
        progress: String(project.progress),
        cover,
        /**
         * The stored framing, out of its JSONB column.
         *
         * A cast rather than a parse. The API validates it with `screenFramingField()` on the way in, and
         * both the panel and the public renderer read every bucket defensively — so a hand-edited row
         * shows as "nothing framed" rather than breaking the editor (lib/media/screens.ts).
         */
        coverScreens: (project.coverScreens ?? null) as unknown as ScreenFraming | null,
        members: project.members.map((member) => ({
          personId: member.personId,
          role: member.role ?? ""
        })),
        milestones: project.milestones.map((milestone) => ({
          title: milestone.title,
          detail: milestone.detail ?? "",
          dueOn: toDateInput(milestone.dueOn),
          completedOn: toDateInput(milestone.completedOn)
        })),
        // A refined to-one include is typed nullable; a gallery row's asset always exists (its foreign key).
        gallery: project.media.flatMap((entry) =>
          entry.asset
            ? [
                {
                  asset: { ...entry.asset, variants: entry.asset.variants },
                  caption: entry.caption ?? "",
                  // A cast rather than a parse, on the same terms as `coverScreens` below it.
                  assetScreens: (entry.assetScreens ?? null) as unknown as ScreenFraming | null
                }
              ]
            : []
        ),
        fileIds: project.files.map((entry) => entry.fileId),
        publicationIds: project.publications.map((entry) => entry.id),
        partnerIds: project.partners.map((entry) => entry.partnerId),
        faqs: project.faqs.map((faq) => ({ question: faq.question, answer: faq.answer })),
        isFeatured: project.isFeatured,
        sortOrder: String(project.sortOrder),
        status: project.status,
        publishedAt: project.publishedAt?.toISOString() ?? null,
        createRedirect: true
      }, held, heldFields)
    : { ...blankValue(), researchAreaIds: scope.all ? [] : scope.areaIds.slice(0, 1) };

  return (
    <div className="mx-auto w-full max-w-304">
      <StudioPageHeader
        title={isNew ? "New project" : (project?.title ?? "Project")}
        description={
          isNew
            ? "Start with the title, the summary and the research area it belongs to. The team, milestones and photographs can be added at any time."
            : "Everything on this screen appears on the project's page on the public site."
        }
        back={{ href: "/studio/projects", label: "Projects" }}
        breadcrumb={[
          { label: "Projects", href: "/studio/projects" },
          { label: isNew ? "New" : (project?.title ?? "Project") }
        ]}
        meta={project ? <StatusBadge status={project.status} size="sm" /> : null}
        actions={
          project && project.status === "PUBLISHED" ? (
            <LinkButton
              href={`/projects/${project.slug}`}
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

      <ProjectEditor
        holdForReview={holdForReview}
        projectId={project?.id ?? null}
        initialValue={initialValue}
        siteUrl={await requestSiteUrl()}
        storageReady={storageConfigured()}
        canPublish={canPublish(user)}
        canDelete={scope.all ? canManageResearch(user) : !live || canPublish(user)}
      />
    </div>
  );
}
