import "@/components/site/ds/design-system.css";

import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { and, or, type Condition, type ModelAccessor } from "@prisma/orm-postgres/orm-client";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Download,
  FileArchive,
  FileCode,
  FileSpreadsheet,
  FileText,
  Presentation,
  type LucideIcon
} from "lucide-react";

import { RichText } from "@/components/RichText";
import { LightboxTrigger, MediaLightboxProvider, type LightboxItem } from "@/components/site/MediaLightbox";
import { personInitials } from "@/components/site/PersonCard";
import { MediaFrame } from "@/components/site/ds/MediaFrame";
import { StageHero } from "@/components/site/ds/NightStage";
import { ProjectCard } from "@/components/site/ds/ProjectCard";
import { SectionHead } from "@/components/site/ds/SectionHead";
import { VideoPlayer } from "@/components/sections/lazy-islands";
import { MediaImage } from "@/components/ui/MediaImage";
import { leaveForMovedPage } from "@/lib/moved-page";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import type { MediaKind } from "@/lib/enums";
import { loadTranslations, recordSources, translateRecord, translateRecords } from "@/lib/i18n/content";
import { descriptionSources, readDescription, translateDescription } from "@/lib/i18n/descriptions";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { dateFormat, fill, formatCount } from "@/lib/i18n/format";
import { lineSources, maybeLine, pictureIn, pictureSources, picturesIn } from "@/lib/i18n/lines";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { richTextStrings, voiceOf } from "@/lib/i18n/voice";
import { coverOr } from "@/lib/media/fallback";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_FIGURE, MEDIA_FIGURE_COLUMNS, MEDIA_IMAGE, MEDIA_VARIANTS } from "@/lib/media/select";
import { publicObjectUrl } from "@/lib/media/url";
import { attachedFilmSettings } from "@/lib/media/video";
import { projectCards, projectCardSelect } from "@/lib/projects/card";
import { isLeadRole } from "@/lib/projects/lead";
import { richTextExcerpt } from "@/lib/richtext";
import { safeExternalHref } from "@/lib/safe-href";
import { pageMetadata } from "@/lib/seo";
import { formatBytes, truncateWords } from "@/lib/utils";
import type { Contract } from "@/prisma/contract.d";

export const revalidate = 300;

const TEAM_LIMIT = 16;
const MILESTONE_LIMIT = 24;
const MEDIA_LIMIT = 24;
const FILE_LIMIT = 12;
const PUBLICATION_LIMIT = 12;
const PARTNER_LIMIT = 16;
const FAQ_LIMIT = 20;
const RELATED_LIMIT = 3;
const DETAIL_PARTNERS = 3;

const GALLERY_KINDS: readonly MediaKind[] = ["IMAGE", "PANORAMA"];

const EXTENSION_ICON: Record<string, LucideIcon> = {
  pdf: FileText,
  doc: FileText,
  docx: FileText,
  txt: FileText,
  md: FileText,
  csv: FileSpreadsheet,
  tsv: FileSpreadsheet,
  xls: FileSpreadsheet,
  xlsx: FileSpreadsheet,
  zip: FileArchive,
  gz: FileArchive,
  tar: FileArchive,
  "7z": FileArchive,
  ppt: Presentation,
  pptx: Presentation,
  json: FileCode,
  xml: FileCode,
  geojson: FileCode,
  glb: FileCode,
  gltf: FileCode
};

function extensionOf(fileName: string): string {
  const index = fileName.lastIndexOf(".");
  if (index <= 0 || index === fileName.length - 1) return "";
  return fileName.slice(index + 1).toLowerCase().replace(/[^a-z0-9]/g, "");
}

function framingOf(value: JsonValue | null | undefined): ScreenFraming | null {
  return (value ?? null) as unknown as ScreenFraming | null;
}

function dateLine(locale: Locale, options: Intl.DateTimeFormatOptions): (value: Date | null) => string | null {
  const format = dateFormat(locale, { ...options, timeZone: "UTC" });
  return (value) => (value && !Number.isNaN(value.getTime()) ? format.format(value) : null);
}

function fundingLine(amount: string | null, currency: string | null): string | null {
  const value = amount?.trim() ?? "";
  if (!value) return null;
  const unit = currency?.trim() ?? "";
  return unit ? `${unit} ${value}` : value;
}

const loadProject = cache(async (slug: string) => {
  const live = liveStatusWhere();
  const now = new Date();
  const publicFile = (file: ModelAccessor<Contract, "FileAsset", "public">) =>
    and(file.deletedAt.isNull(), file.isPublic.eq(true), or(file.expiresAt.isNull(), file.expiresAt.gt(now)));
  const publishedPerson = { ...live, isVisible: true };

  const row = await db.orm.public.Project.where({ ...live, slug })
    .select(
      "id",
      "slug",
      "title",
      "tagline",
      "summary",
      "body",
      "state",
      "progress",
      "fundingBody",
      "fundingAmount",
      "fundingCurrency",
      "startedOn",
      "endedOn",
      "publishedAt",
      "updatedAt",
      "coverId",
      "coverScreens",
      "researchAreaId"
    )
    .include("cover", (cover) => cover.with(MEDIA_FIGURE))
    .include("researchArea", (area) =>
      area.select("id", "slug", "title", "summary", "coverId", "coverScreens").include("cover", (cover) => cover.with(MEDIA_FIGURE))
    )
    .include("members", (members) => {
      const shown = members.where((member) => member.person.some(publishedPerson));
      return members.combine({
        items: shown
          .orderBy([(member) => member.position.asc(), (member) => member.personId.asc()])
          .limit(TEAM_LIMIT)
          .select("role")
          .include("person", (person) =>
            person
              .select("id", "slug", "name", "designation", "department", "photoId", "photoScreens")
              .include("photo", (photo) => photo.with(MEDIA_IMAGE))
          ),
        total: shown.count()
      });
    })
    .include("milestones", (milestones) =>
      milestones.combine({
        items: milestones
          .orderBy([(milestone) => milestone.position.asc(), (milestone) => milestone.id.asc()])
          .limit(MILESTONE_LIMIT)
          .select("id", "title", "detail", "dueOn", "completedOn"),
        total: milestones.count()
      })
    )
    .include("media", (media) => {
      const shown = media.where((placement) => placement.asset.some({ deletedAt: null }));
      return media.combine({
        items: shown
          .orderBy([(placement) => placement.position.asc(), (placement) => placement.assetId.asc()])
          .limit(MEDIA_LIMIT)
          .select("caption", "assetScreens")
          .include("asset", (asset) =>
            asset
              .select("id", "kind", "mimeType", ...MEDIA_FIGURE_COLUMNS)
              .include("variants", (variants) => variants.with(MEDIA_VARIANTS))
          ),
        total: shown.count()
      });
    })
    .include("files", (files) => {
      const shown = files.where((attachment) => attachment.file.some(publicFile));
      return files.combine({
        items: shown
          .orderBy([(attachment) => attachment.position.asc(), (attachment) => attachment.fileId.asc()])
          .limit(FILE_LIMIT)
          .select("fileId")
          .include("file", (file) =>
            file
              .select("id", "title", "slug", "description", "category")
              .include("versions", (versions) =>
                versions
                  .orderBy((version) => version.version.desc())
                  .limit(1)
                  .select("version", "fileName", "byteSize")
              )
          ),
        total: shown.count()
      });
    })
    .include("publications", (publications) => {
      const shown = publications.where(live);
      return publications.combine({
        items: shown
          .orderBy([
            (publication) => publication.year.desc(),
            (publication) => publication.month.desc({ nulls: "last" }),
            (publication) => publication.title.asc()
          ])
          .limit(PUBLICATION_LIMIT)
          .select("id", "slug", "kind", "title", "authorLine", "year"),
        total: shown.count()
      });
    })
    .include("partners", (partners) => {
      const shown = partners.where((link) => link.partner.some({ deletedAt: null, isVisible: true }));
      return partners.combine({
        items: shown
          .orderBy([(link) => link.position.asc(), (link) => link.partnerId.asc()])
          .limit(PARTNER_LIMIT)
          .select("partnerId")
          .include("partner", (partner) =>
            partner
              .select("id", "name", "url", "category", "logoId", "logoScreens")
              .include("logo", (logo) => logo.with(MEDIA_IMAGE))
          ),
        total: shown.count()
      });
    })
    .include("faqs", (faqs) =>
      faqs.combine({
        items: faqs
          .orderBy([(faq) => faq.position.asc(), (faq) => faq.id.asc()])
          .limit(FAQ_LIMIT)
          .select("id", "question", "answer"),
        total: faqs.count()
      })
    )
    .first();

  if (!row) return null;

  return {
    ...row,
    members: row.members.items.flatMap((member) => (member.person ? [{ ...member, person: member.person }] : [])),
    milestones: row.milestones.items,
    media: row.media.items.flatMap((placement) => (placement.asset ? [{ ...placement, asset: placement.asset }] : [])),
    files: row.files.items.flatMap((attachment) => (attachment.file ? [{ ...attachment, file: attachment.file }] : [])),
    publications: row.publications.items,
    partners: row.partners.items.flatMap((link) => (link.partner ? [{ ...link, partner: link.partner }] : [])),
    faqs: row.faqs.items,
    counts: {
      members: row.members.total,
      milestones: row.milestones.total,
      media: row.media.total,
      files: row.files.total,
      publications: row.publications.total,
      partners: row.partners.total,
      faqs: row.faqs.total
    }
  };
});

const localizeProject = cache(async (locale: Locale, slug: string) => {
  const project = await loadProject(slug);
  if (!project) return null;
  const english = readDescription(project.body);
  const book = await loadTranslations(locale, [
    ...recordSources([project], RECORD_FIELDS.project),
    ...descriptionSources(english)
  ]);
  const row = translateRecord(book, project, RECORD_FIELDS.project);
  const description = translateDescription(book, english);
  return {
    ...row.value,
    inEnglish: !row.translated,
    description: description.value.body,
    descriptionInEnglish: !description.translated
  };
});

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await localizeProject(getRequestLocale(), slug);
  if (!project) {
    return pageMetadata({ title: getMessages().projects.project.notFound, path: `/projects/${slug}`, noIndex: true });
  }
  return pageMetadata({
    title: project.title,
    description:
      project.summary?.trim() || project.tagline?.trim() || richTextExcerpt(project.description, 200) || null,
    path: `/projects/${project.slug}`,
    recordInLanguage: !project.inEnglish,
    image: project.cover,
    type: "article",
    publishedTime: project.publishedAt,
    modifiedTime: project.updatedAt
  });
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const locale = getRequestLocale();
  const project = await localizeProject(locale, slug);
  if (!project) return leaveForMovedPage(`projects/${slug}`);

  const messages = getMessages();
  const text = messages.projects;
  const words = text.project;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const count = (value: number) => formatCount(locale, value);
  const monthYear = dateLine(locale, { month: "long", year: "numeric" });
  const fullDate = dateLine(locale, { day: "numeric", month: "long", year: "numeric" });

  const teamIds = project.members.map((member) => member.person.id);
  const relatedClauses: ((row: ModelAccessor<Contract, "Project", "public">) => Condition<Contract>)[] = [];
  const { researchAreaId } = project;
  if (researchAreaId) relatedClauses.push((row) => row.researchAreaId.eq(researchAreaId));
  if (teamIds.length > 0) relatedClauses.push((row) => row.members.some((member) => member.personId.in(teamIds)));

  const [relatedRows, translatedArea, translatedPeople, translatedRoles] = await Promise.all([
    relatedClauses.length > 0
      ? db.orm.public.Project.where(liveStatusWhere())
          .where((row) => row.id.neq(project.id))
          .where((row) => or(...relatedClauses.map((clause) => clause(row))))
          .orderBy([
            (row) => row.sortOrder.asc(),
            (row, { fns }) => fns.raw`${row.isFeatured}::int`.returns("pg/int4@1").desc(),
            (row) => row.startedOn.desc({ nulls: "last" }),
            (row) => row.id.asc()
          ])
          .limit(RELATED_LIMIT)
          .with(projectCardSelect)
          .all()
      : Promise.resolve([]),
    project.researchArea
      ? translateRecords(locale, [project.researchArea], RECORD_FIELDS.researchArea).then(([row]) => row ?? null)
      : Promise.resolve(null),
    translateRecords(
      locale,
      project.members.map((member) => member.person),
      RECORD_FIELDS.person
    ),
    translateRecords(
      locale,
      project.members.map((member) => ({ role: member.role ?? "" })),
      RECORD_FIELDS.projectMember
    )
  ]);
  const related = await projectCards(locale, relatedRows);

  const area = project.researchArea
    ? {
        slug: project.researchArea.slug,
        title: translatedArea?.value.title ?? project.researchArea.title,
        english: translatedArea ? !translatedArea.translated : false
      }
    : null;

  const team = project.members.map((member, index) => {
    const person = translatedPeople[index];
    const role = translatedRoles[index];
    return {
      person: person?.value ?? member.person,
      english: person ? !person.translated : false,
      role: member.role?.trim() ? (role?.value.role ?? member.role) : null,
      roleEnglish: role ? !role.translated : false,
      lead: isLeadRole(member.role)
    };
  });
  const lead = team.find((member) => member.lead) ?? null;

  const gallery = project.media.filter((row) => GALLERY_KINDS.includes(row.asset.kind));
  const videos = project.media.filter((row) => row.asset.kind === "VIDEO");
  const shownMedia = gallery.length + videos.length;

  const hero = coverOr(
    { coverId: project.coverId, coverScreens: project.coverScreens, cover: project.cover },
    gallery[0] ? { coverId: gallery[0].asset.id, coverScreens: gallery[0].assetScreens, cover: gallery[0].asset } : null,
    project.researchArea
  );
  const coverFraming = framingOf(hero.coverScreens);
  const memberFramings = team.map((member) => framingOf(member.person.photoScreens));
  const partnerFramings = project.partners.map((row) => framingOf(row.partner.logoScreens));
  const galleryFramings = gallery.map((row) => framingOf(row.assetScreens));
  const [framingMedia, captions] = await Promise.all([
    framingAssets(coverFraming, ...memberFramings, ...partnerFramings, ...galleryFramings).then((framed) => picturesIn(locale, framed)),
    loadTranslations(locale, [
      ...lineSources([...gallery, ...videos].flatMap((row) => [row.caption, row.asset.caption, row.asset.altText])),
      ...pictureSources([hero.cover])
    ])
  ]);
  const cover = pictureIn(captions, hero.cover);
  const lineOf = (...values: (string | null | undefined)[]) => maybeLine(captions, values.find((value) => value?.trim()));
  const names = voiceOf(locale, true);

  const lightboxItems: LightboxItem[] = gallery.map((row) => {
    const caption = lineOf(row.caption, row.asset.caption);
    return {
      id: row.asset.id,
      objectKey: row.asset.objectKey,
      width: row.asset.width,
      height: row.asset.height,
      altText: lineOf(row.asset.altText)?.text ?? row.asset.altText,
      blurDataUrl: row.asset.blurDataUrl,
      cropX: row.asset.cropX ?? null,
      cropY: row.asset.cropY ?? null,
      cropWidth: row.asset.cropWidth ?? null,
      cropHeight: row.asset.cropHeight ?? null,
      variants: row.asset.variants,
      caption: caption?.text ?? null,
      captionLang: caption?.english ? "en" : undefined,
      credit: row.asset.credit
    };
  });

  const record = voiceOf(locale, project.inEnglish);
  const areaVoice = voiceOf(locale, area?.english ?? false);
  const bodyVoice = voiceOf(locale, true);
  const stage = text.stages[project.state];
  const stageLang = lang(`projects.stages.${project.state}`);
  const started = monthYear(project.startedOn);
  const ended = fullDate(project.endedOn);
  const updated = fullDate(project.updatedAt);
  const funding = project.fundingBody?.trim() || null;
  const awarded = fundingLine(project.fundingAmount, project.fundingCurrency);
  const deck = project.tagline?.trim() || project.summary?.trim() || null;
  const lede = project.tagline?.trim() && project.summary?.trim() ? project.summary.trim() : null;
  const body = project.description;
  const descriptionVoice = voiceOf(locale, project.descriptionInEnglish);
  const hasBody = Boolean(body && body.content.length > 0);
  const progress = Math.max(0, Math.min(100, Math.round(project.progress)));
  const partnerNames = project.partners.slice(0, DETAIL_PARTNERS).map((row) => row.partner.name);
  const morePartners = project.counts.partners - partnerNames.length;

  const facts = [
    started ? { label: words.started, value: started } : null,
    funding ? { label: words.funding, value: funding } : null,
    project.counts.members > 0 ? { label: words.team, value: count(project.counts.members) } : null,
    project.counts.publications > 0 ? { label: words.outputs, value: count(project.counts.publications) } : null
  ].flatMap((fact) => (fact ? [fact] : []));

  const titleId = "project-title";

  return (
    <div className="ds-page">
      <StageHero
        crumbsLabel={messages.shared.breadcrumbs.label}
        crumbs={[
          { name: messages.common.home, href: "/" },
          { name: messages.research.crumb, href: "/research" },
          { name: text.crumb, href: "/projects" },
          { name: project.title, href: `/projects/${project.slug}`, lang: record.lang }
        ]}
        eyebrow={<span lang={lang("projects.project.eyebrow")}>{words.eyebrow}</span>}
        title={<span {...record}>{project.title}</span>}
        titleId={titleId}
        deck={deck ? <span {...record}>{deck}</span> : undefined}
        mandala="page"
        facts={facts}
        media={
          cover ? (
            <MediaFrame
              media={cover}
              picture={pictureFromMap(hero.coverId, coverFraming, withBaseAsset(framingMedia, hero.coverId, cover))}
              ratio="a43"
              credit={cover.credit || undefined}
              sizes="(min-width: 1024px) 520px, 100vw"
              priority
            />
          ) : undefined
        }
      >
        <div className="ds-row ds-g8 ds-wrapr ds-hero-badges">
          <span className="ds-badge is-dot" lang={stageLang}>
            {stage}
          </span>
          {area ? (
            <Link className="ds-badge is-line" href={localizeHref(`/research/${area.slug}`, locale)} {...areaVoice}>
              {area.title}
            </Link>
          ) : null}
        </div>
      </StageHero>

      <section className="ds-band is-after-hero">
        <div className="ds-wrap ds-grid is-top">
          <div className="ds-c7 ds-stack ds-g40">
            {lede ? (
              <p className="ds-lede" {...record}>
                {lede}
              </p>
            ) : null}
            {hasBody ? (
              <div {...descriptionVoice}>
                <RichText value={body} variant="ds" strings={richTextStrings(locale, messages)} locale={locale} />
              </div>
            ) : null}
          </div>
          <aside className="ds-c5 ds-side">
            <div className="ds-card ds-stack ds-g20">
              <p className="ds-eyebrow" lang={lang("projects.project.details")}>
                {words.details}
              </p>
              <dl className="ds-kv">
                {lead ? (
                  <>
                    <dt lang={lang("projects.project.lead")}>{words.lead}</dt>
                    <dd>
                      <Link className="ds-tlink" href={localizeHref(`/people/${lead.person.slug}`, locale)}>
                        {lead.person.name}
                      </Link>
                    </dd>
                  </>
                ) : null}
                {area ? (
                  <>
                    <dt lang={lang("projects.project.area")}>{words.area}</dt>
                    <dd {...areaVoice}>
                      <Link className="ds-tlink" href={localizeHref(`/research/${area.slug}`, locale)}>
                        {area.title}
                      </Link>
                    </dd>
                  </>
                ) : null}
                {partnerNames.length > 0 ? (
                  <>
                    <dt lang={lang("projects.project.partners")}>{words.partners}</dt>
                    <dd>
                      <a className="ds-tlink" href="#partners">
                        {partnerNames.join(", ")}
                        {morePartners > 0 ? ` +${count(morePartners)}` : ""}
                      </a>
                    </dd>
                  </>
                ) : null}
                <dt lang={lang("projects.project.status")}>{words.status}</dt>
                <dd lang={updated ? lang("projects.project.statusLine") : stageLang}>
                  {updated ? fill(words.statusLine, { stage, date: updated }) : stage}
                </dd>
                {ended ? (
                  <>
                    <dt lang={project.state === "COMPLETED" ? lang("projects.project.ended") : lang("projects.project.ends")}>
                      {project.state === "COMPLETED" ? words.ended : words.ends}
                    </dt>
                    <dd>
                      <time dateTime={project.endedOn?.toISOString()}>{ended}</time>
                    </dd>
                  </>
                ) : null}
                {awarded ? (
                  <>
                    <dt lang={lang("projects.project.awarded")}>{words.awarded}</dt>
                    <dd>{awarded}</dd>
                  </>
                ) : null}
                {progress > 0 ? (
                  <>
                    <dt lang={lang("projects.project.progress")}>{words.progress}</dt>
                    <dd>
                      <span lang={lang("projects.project.progressValue")}>
                        {fill(words.progressValue, { percent: count(progress) })}
                      </span>
                      <span aria-hidden="true" className="ds-meter">
                        <span style={{ inlineSize: `${progress}%` }} />
                      </span>
                    </dd>
                  </>
                ) : null}
              </dl>
            </div>
          </aside>
        </div>
      </section>

      {project.milestones.length > 0 ? (
        <section className="ds-band" aria-labelledby="project-milestones">
          <div className="ds-wrap ds-stack ds-g40">
            <SectionHead
              eyebrow={<span lang={lang("projects.project.milestonesEyebrow")}>{words.milestonesEyebrow}</span>}
              title={<span lang={lang("projects.project.milestonesTitle")}>{words.milestonesTitle}</span>}
              titleId="project-milestones"
            />
            <ol className="ds-miles" {...bodyVoice}>
              {project.milestones.map((milestone) => {
                const done = fullDate(milestone.completedOn);
                const due = fullDate(milestone.dueOn);
                return (
                  <li key={milestone.id} className={done ? "is-done" : undefined}>
                    {done || due ? (
                      <p className="ds-meta" lang={lang(done ? "projects.project.milestoneDone" : "projects.project.milestoneDue")}>
                        {fill(done ? words.milestoneDone : words.milestoneDue, { date: (done ?? due) as string })}
                      </p>
                    ) : null}
                    <h3 className="ds-h4">{milestone.title}</h3>
                    {milestone.detail?.trim() ? <p className="ds-p ds-muted">{milestone.detail.trim()}</p> : null}
                  </li>
                );
              })}
            </ol>
            {project.counts.milestones > project.milestones.length ? (
              <p className="ds-small ds-muted" lang={lang("projects.project.milestonesMore")}>
                {fill(words.milestonesMore, { shown: count(project.milestones.length), count: count(project.counts.milestones) })}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {team.length > 0 ? (
        <section className="ds-band is-tint" aria-labelledby="project-team">
          <div className="ds-wrap ds-stack ds-g40">
            <SectionHead
              eyebrow={<span lang={lang("projects.project.teamEyebrow")}>{words.teamEyebrow}</span>}
              title={<span lang={lang("projects.project.teamTitle")}>{words.teamTitle}</span>}
              titleId="project-team"
            />
            <ul className="ds-cols4 is-keep2" role="list">
              {team.map((member, index) => {
                const roleVoice = voiceOf(locale, member.roleEnglish);
                const voice = voiceOf(locale, member.english);
                return (
                  <li key={member.person.id}>
                    <Link className="ds-pcard" href={localizeHref(`/people/${member.person.slug}`, locale)}>
                      <div className="ds-media ds-a34">
                        {member.person.photo ? (
                          <MediaImage
                            media={member.person.photo}
                            picture={pictureFromMap(
                              member.person.photoId,
                              memberFramings[index],
                              withBaseAsset(framingMedia, member.person.photoId, member.person.photo)
                            )}
                            aspect="none"
                            rounded="none"
                            sizes="(max-width: 700px) 50vw, 280px"
                            alt=""
                            className="h-full w-full"
                          />
                        ) : (
                          <span aria-hidden="true" className="ds-pcard-ini">
                            {personInitials(member.person.name)}
                          </span>
                        )}
                      </div>
                      <div className="ds-stack ds-g4">
                        <h3 className="ds-nm">{member.person.name}</h3>
                        {member.role ? (
                          <span className="ds-rl" {...roleVoice}>
                            {member.role}
                          </span>
                        ) : member.person.designation ? (
                          <span className="ds-rl" {...voice}>
                            {member.person.designation}
                          </span>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {project.counts.members > team.length ? (
              <p className="ds-small ds-muted" lang={lang("projects.project.teamMore")}>
                {fill(words.teamMore, { shown: count(team.length), count: count(project.counts.members) })}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {gallery.length > 0 ? (
        <section className="ds-band" aria-labelledby="project-gallery">
          <div className="ds-wrap ds-stack ds-g40">
            <SectionHead
              eyebrow={<span lang={lang("projects.project.galleryEyebrow")}>{words.galleryEyebrow}</span>}
              title={<span lang={lang("projects.project.galleryTitle")}>{words.galleryTitle}</span>}
              titleId="project-gallery"
            />
            <MediaLightboxProvider
              items={lightboxItems}
              label={fill(words.galleryLabel, { title: project.title })}
              strings={{ ...messages.shared.lightbox, lang: lang("shared.lightbox.viewer") }}
            >
              <ul className="ds-cols3 ds-gallery" role="list">
                {gallery.map((row, index) => {
                  const description = lineOf(row.asset.altText, row.caption)?.text ?? "";
                  const position = { index: count(index + 1), count: count(gallery.length) };
                  const caption = lineOf(row.caption);
                  return (
                    <li key={row.asset.id}>
                      <figure className="ds-stack ds-g8">
                        <div className="ds-gallery-frame">
                          <MediaImage
                            media={pictureIn(captions, row.asset)}
                            picture={pictureFromMap(
                              row.asset.id,
                              galleryFramings[index] ?? null,
                              withBaseAsset(framingMedia, row.asset.id, pictureIn(captions, row.asset))
                            )}
                            aspect="4 / 3"
                            rounded="none"
                            sizes="(min-width: 1024px) 400px, (min-width: 701px) 50vw, 100vw"
                          />
                          <LightboxTrigger
                            index={index}
                            label={
                              description
                                ? fill(words.openImageNamed, { ...position, description })
                                : fill(words.openImage, position)
                            }
                            className="ds-gallery-open"
                          />
                        </div>
                        {caption ? (
                          <figcaption className="ds-small ds-muted">
                            <span {...caption.voice}>{caption.text}</span>
                            {row.asset.credit ? <span {...names}> · {row.asset.credit}</span> : null}
                          </figcaption>
                        ) : null}
                      </figure>
                    </li>
                  );
                })}
              </ul>
            </MediaLightboxProvider>
          </div>
        </section>
      ) : null}

      {videos.length > 0 ? (
        <section className="ds-band" aria-labelledby="project-video">
          <div className="ds-wrap ds-stack ds-g40">
            <SectionHead
              eyebrow={<span lang={lang("projects.project.videoEyebrow")}>{words.videoEyebrow}</span>}
              title={<span lang={lang("projects.project.videoTitle")}>{words.videoTitle}</span>}
              titleId="project-video"
            />
            <ul className="ds-cols2" role="list">
              {videos.map((row) => {
                const caption = lineOf(row.caption, row.asset.caption);
                return (
                  <li key={row.asset.id}>
                    <figure className="ds-stack ds-g8">
                      <VideoPlayer
                        src={publicObjectUrl(row.asset.objectKey)}
                        mimeType={row.asset.mimeType}
                        title={caption?.text || fill(words.videoFrom, { title: project.title })}
                        settings={attachedFilmSettings()}
                        strings={{ ...messages.shared.video, opensInNewTab: messages.shared.blocks.opensInNewTab }}
                      />
                      {caption ? (
                        <figcaption className="ds-small ds-muted">
                          <span {...caption.voice}>{caption.text}</span>
                          {row.asset.credit ? <span {...names}> · {row.asset.credit}</span> : null}
                        </figcaption>
                      ) : null}
                    </figure>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {project.counts.media > project.media.length && shownMedia > 0 ? (
        <div className="ds-wrap">
          <p className="ds-small ds-muted" lang={lang("projects.project.mediaMore")}>
            {fill(words.mediaMore, { shown: count(project.media.length), count: count(project.counts.media) })}
          </p>
        </div>
      ) : null}

      {project.files.length > 0 ? (
        <section className="ds-band" aria-labelledby="project-files">
          <div className="ds-wrap ds-stack ds-g40">
            <SectionHead
              eyebrow={<span lang={lang("projects.project.downloadsEyebrow")}>{words.downloadsEyebrow}</span>}
              title={<span lang={lang("projects.project.downloadsTitle")}>{words.downloadsTitle}</span>}
              titleId="project-files"
            />
            <ul className="ds-files" role="list">
              {project.files.map(({ file }) => {
                const latest = file.versions[0];
                const extension = latest ? extensionOf(latest.fileName) : "";
                const Icon = EXTENSION_ICON[extension] ?? FileText;
                return (
                  <li key={file.id}>
                    <a className="ds-file" href={`/api/public/files/${file.slug}`}>
                      <span className="ds-ring">
                        <Icon aria-hidden="true" className="ds-ic" />
                      </span>
                      <span className="ds-stack ds-g4 ds-grow" {...bodyVoice}>
                        <span className="ds-h4">{file.title}</span>
                        {file.description?.trim() ? (
                          <span className="ds-small ds-muted">{truncateWords(file.description, 180)}</span>
                        ) : null}
                        <span className="ds-meta">
                          {[
                            extension ? extension.toUpperCase() : null,
                            latest ? formatBytes(latest.byteSize) : null,
                            file.category?.trim() || null
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                          {latest ? (
                            <span lang={lang("projects.project.version")}>
                              {" · "}
                              {fill(words.version, { version: count(latest.version) })}
                            </span>
                          ) : null}
                        </span>
                      </span>
                      <Download aria-hidden="true" className="ds-ic" />
                    </a>
                  </li>
                );
              })}
            </ul>
            {project.counts.files > project.files.length ? (
              <p className="ds-small ds-muted" lang={lang("projects.project.filesMore")}>
                {fill(words.filesMore, { shown: count(project.files.length), count: count(project.counts.files) })}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {project.publications.length > 0 ? (
        <section className="ds-band" aria-labelledby="project-outputs">
          <div className="ds-wrap ds-stack ds-g40">
            <SectionHead
              eyebrow={<span lang={lang("projects.project.outputsEyebrow")}>{words.outputsEyebrow}</span>}
              title={<span lang={lang("projects.project.outputsTitle")}>{words.outputsTitle}</span>}
              titleId="project-outputs"
              action={
                <Link className="ds-btn is-gho" href={localizeHref("/publications", locale)} lang={lang("projects.project.allPublications")}>
                  {words.allPublications}
                  <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
                </Link>
              }
            />
            <div>
              {project.publications.map((publication) => (
                <article key={publication.id} className="ds-pubx">
                  <div className="ds-stack ds-g12">
                    <div className="ds-row ds-g8">
                      <span className="ds-badge" lang={lang(`publications.kinds.${publication.kind}`)}>
                        {messages.publications.kinds[publication.kind]}
                      </span>
                    </div>
                    <h3 className="ds-h3" {...bodyVoice}>
                      <Link className="ds-tlink" href={localizeHref(`/publications/${publication.slug}`, locale)}>
                        {publication.title}
                      </Link>
                    </h3>
                    <p className="ds-meta">
                      {publication.authorLine}
                      <span aria-hidden="true"> · </span>
                      {publication.year}
                    </p>
                  </div>
                  <Link
                    className="ds-btn is-sm is-gho"
                    href={localizeHref(`/publications/${publication.slug}#cite`, locale)}
                    aria-label={fill(words.citeLabel, { title: publication.title })}
                    lang={lang("projects.project.cite")}
                  >
                    {words.cite}
                  </Link>
                </article>
              ))}
            </div>
            {project.counts.publications > project.publications.length ? (
              <p className="ds-small ds-muted" lang={lang("projects.project.outputsMore")}>
                {fill(words.outputsMore, { shown: count(project.publications.length), count: count(project.counts.publications) })}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {project.partners.length > 0 ? (
        <section id="partners" className="ds-band" aria-labelledby="project-partners">
          <div className="ds-wrap ds-stack ds-g40">
            <SectionHead
              eyebrow={<span lang={lang("projects.project.partnersEyebrow")}>{words.partnersEyebrow}</span>}
              title={<span lang={lang("projects.project.partnersTitle")}>{words.partnersTitle}</span>}
              titleId="project-partners"
            />
            <ul className="ds-logos" role="list">
              {project.partners.map(({ partner }, index) => {
                const external = safeExternalHref(partner.url) ?? "";
                const inner = (
                  <>
                    <MediaImage
                      media={partner.logo}
                      picture={pictureFromMap(
                        partner.logoId,
                        partnerFramings[index] ?? null,
                        withBaseAsset(framingMedia, partner.logoId, partner.logo)
                      )}
                      alt={partner.logo ? partner.name : ""}
                      aspect="3 / 2"
                      rounded="none"
                      sizes="(min-width: 1024px) 260px, 45vw"
                      imageClassName="object-contain!"
                    />
                    <span className="ds-label">{partner.name}</span>
                    {partner.category?.trim() ? <span className="ds-small ds-muted">{partner.category.trim()}</span> : null}
                  </>
                );
                return (
                  <li key={partner.id}>
                    {external ? (
                      <a className="ds-logo" href={external} target="_blank" rel="noopener noreferrer">
                        {inner}
                        <ArrowUpRight aria-hidden="true" className="ds-ic is-sm ds-flip ds-logo-out" />
                        <span className="sr-only" lang={lang("shared.blocks.opensInNewTab")}>
                          {messages.shared.blocks.opensInNewTab}
                        </span>
                      </a>
                    ) : (
                      <span className="ds-logo">{inner}</span>
                    )}
                  </li>
                );
              })}
            </ul>
            {project.counts.partners > project.partners.length ? (
              <p className="ds-small ds-muted" lang={lang("projects.project.partnersMore")}>
                {fill(words.partnersMore, { shown: count(project.partners.length), count: count(project.counts.partners) })}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {project.faqs.length > 0 ? (
        <section className="ds-band" aria-labelledby="project-faqs">
          <div className="ds-wrap ds-stack ds-g40">
            <SectionHead
              title={<span lang={lang("projects.project.faqsTitle")}>{words.faqsTitle}</span>}
              titleId="project-faqs"
            />
            <div className="ds-qas" {...bodyVoice}>
              {project.faqs.map((faq) => (
                <details key={faq.id} className="ds-qa">
                  <summary>
                    <span>{faq.question}</span>
                    <ChevronDown aria-hidden="true" className="ds-ic" />
                  </summary>
                  <p className="ds-p">{faq.answer}</p>
                </details>
              ))}
            </div>
            {project.counts.faqs > project.faqs.length ? (
              <p className="ds-small ds-muted" lang={lang("projects.project.faqsMore")}>
                {fill(words.faqsMore, { shown: count(project.faqs.length), count: count(project.counts.faqs) })}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {related.length > 0 ? (
        <section className="ds-band is-tint" aria-labelledby="project-related">
          <div className="ds-wrap ds-stack ds-g40">
            <SectionHead
              eyebrow={<span lang={lang("projects.project.relatedEyebrow")}>{words.relatedEyebrow}</span>}
              title={<span lang={lang("projects.project.relatedTitle")}>{words.relatedTitle}</span>}
              titleId="project-related"
              action={
                area ? (
                  <Link
                    className="ds-btn is-gho"
                    href={localizeHref(`/projects?area=${encodeURIComponent(area.slug)}`, locale)}
                    lang={lang("projects.project.relatedArea")}
                  >
                    {fill(words.relatedArea, { area: area.title })}
                    <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
                  </Link>
                ) : (
                  <Link className="ds-btn is-gho" href={localizeHref("/projects", locale)} lang={lang("projects.project.allProjects")}>
                    {words.allProjects}
                    <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
                  </Link>
                )
              }
            />
            <ul className="ds-cols3" role="list">
              {related.map((card) => (
                <li key={card.id}>
                  <ProjectCard project={card} locale={locale} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </div>
  );
}
