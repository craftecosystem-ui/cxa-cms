import "@/components/site/ds/design-system.css";

import { cache, Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import type { JsonValue } from "@prisma/orm-framework/contract";
import type { CollectionRowOf } from "@prisma/orm-postgres/orm-client";
import { ArrowRight, ArrowUpRight, FlaskConical } from "lucide-react";

import { RichText } from "@/components/RichText";
import { AreaCountPills } from "@/components/site/ds/AreaCountPills";
import { personInitials } from "@/components/site/PersonCard";
import { MediaFrame } from "@/components/site/ds/MediaFrame";
import { StageHero } from "@/components/site/ds/NightStage";
import { SectionHead } from "@/components/site/ds/SectionHead";
import { MediaImage } from "@/components/ui/MediaImage";
import { leaveForMovedPage } from "@/lib/moved-page";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import { loadTranslations, recordSources, translateRecord, translateRecords } from "@/lib/i18n/content";
import { descriptionSources, readDescription, translateDescription } from "@/lib/i18n/descriptions";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill, plural } from "@/lib/i18n/format";
import { pictureIn, pictureSources, picturesIn } from "@/lib/i18n/lines";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { richTextStrings, voiceOf } from "@/lib/i18n/voice";
import { kalaVigyanHref } from "@/lib/crafts/kala-vigyan";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_FIGURE, MEDIA_IMAGE } from "@/lib/media/select";
import { listablePersonWhere } from "@/lib/people/roster";
import { SCIENCE_AREA_SLUG } from "@/lib/research/science-area";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

const AREA_LIMIT = 48;
const MEMBERSHIP_SCAN_LIMIT = 200;
const SCIENCE_PAGE = "Dabu-Hand-Block-Printing";

const personCardSelect = db.orm.public.Person.fragment((people) =>
  people
    .select("id", "slug", "name", "designation", "department", "photoId", "photoScreens")
    .include("photo", (photo) => photo.with(MEDIA_IMAGE))
);

type PersonCardRow = CollectionRowOf<ReturnType<typeof personCardSelect>>;

function framingOf(value: JsonValue | null | undefined): ScreenFraming | null {
  return (value ?? null) as unknown as ScreenFraming | null;
}

const loadArea = cache(async (slug: string) => {
  const live = liveStatusWhere();
  return db.orm.public.ResearchArea.where({ ...live, slug })
    .select("id", "slug", "title", "summary", "body", "publishedAt", "updatedAt", "coverId", "coverScreens")
    .include("cover", (cover) => cover.with(MEDIA_FIGURE))
    .include("projects", (projects) => projects.where(live).count())
    .include("publications", (publications) => publications.where(live).count())
    .first();
});

const localizeArea = cache(async (locale: Locale, slug: string) => {
  const area = await loadArea(slug);
  if (!area) return null;
  const english = readDescription(area.body, true);
  const book = await loadTranslations(locale, [
    ...recordSources([area], RECORD_FIELDS.researchArea),
    ...descriptionSources(english)
  ]);
  const row = translateRecord(book, area, RECORD_FIELDS.researchArea);
  const description = translateDescription(book, english);
  return {
    ...row.value,
    inEnglish: !row.translated,
    description: description.value,
    descriptionInEnglish: !description.translated
  };
});

interface AreaPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: AreaPageProps): Promise<Metadata> {
  const { slug } = await params;
  const area = await localizeArea(getRequestLocale(), slug);
  if (!area) {
    return pageMetadata({
      title: getMessages().research.area.notFound,
      path: `/research/${slug}`,
      noIndex: true
    });
  }
  return pageMetadata({
    title: area.title,
    description: area.summary?.trim() || null,
    path: `/research/${area.slug}`,
    recordInLanguage: !area.inEnglish,
    image: area.cover,
    type: "article",
    publishedTime: area.publishedAt,
    modifiedTime: area.updatedAt
  });
}

export default async function ResearchAreaPage({ params }: AreaPageProps) {
  const { slug } = await params;
  const locale = getRequestLocale();
  const area = await localizeArea(locale, slug);
  if (!area) return leaveForMovedPage(`research/${slug}`);

  const live = liveStatusWhere();
  const messages = getMessages();
  const text = messages.research;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const inThisArea = { ...live, researchAreaId: area.id };

  const [allAreas, membershipRows, areaMemberRows] = await Promise.all([
    db.orm.public.ResearchArea.where(live)
      .orderBy([(other) => other.sortOrder.asc(), (other) => other.title.asc(), (other) => other.id.asc()])
      .limit(AREA_LIMIT)
      .select("id", "slug", "title", "summary", "coverId", "coverScreens")
      .include("cover", (cover) => cover.with(MEDIA_FIGURE))
      .all(),
    db.orm.public.ProjectMember.where((member) => member.project.some(inThisArea))
      .where((member) => member.person.some({ ...live, isVisible: true }))
      .orderBy([
        (member) => member.person.sortOrder.asc(),
        (member) => member.person.name.asc(),
        (member) => member.personId.asc()
      ])
      .limit(MEMBERSHIP_SCAN_LIMIT + 1)
      .select("personId")
      .include("person", (person) => person.with(personCardSelect))
      .all(),
    db.orm.public.ResearchAreaMember.where({ researchAreaId: area.id })
      .where((member) => member.person.some(listablePersonWhere()))
      .orderBy([(member) => member.position.asc(), (member) => member.personId.asc()])
      .select("personId", "role")
      .include("person", (person) => person.with(personCardSelect))
      .all()
  ]);

  const memberships = membershipRows.flatMap((row) => (row.person ? [{ personId: row.personId, person: row.person }] : []));
  const membershipsTruncated = memberships.length > MEMBERSHIP_SCAN_LIMIT;
  const peopleById = new Map<string, { person: PersonCardRow; projectCount: number; role: string | null }>();
  for (const row of areaMemberRows) {
    if (row.person) peopleById.set(row.personId, { person: row.person, projectCount: 0, role: row.role });
  }
  for (const row of memberships.slice(0, MEMBERSHIP_SCAN_LIMIT)) {
    const existing = peopleById.get(row.personId);
    if (existing) existing.projectCount += 1;
    else peopleById.set(row.personId, { person: row.person, projectCount: 1, role: null });
  }
  const englishPeople = [...peopleById.values()];
  const [translatedPeople, translatedRoles] = await Promise.all([
    translateRecords(
      locale,
      englishPeople.map(({ person }) => person),
      RECORD_FIELDS.person
    ),
    translateRecords(
      locale,
      englishPeople.map(({ role }) => ({ role: role ?? "" })),
      RECORD_FIELDS.projectMember
    )
  ]);
  const people = englishPeople.map((entry, index) => {
    const translated = translatedPeople[index];
    const role = translatedRoles[index];
    return {
      ...entry,
      person: translated?.value ?? entry.person,
      english: translated ? !translated.translated : false,
      role: entry.role ? (role?.value.role ?? entry.role) : null,
      roleEnglish: role ? !role.translated : false
    };
  });

  const position = allAreas.findIndex((other) => other.id === area.id);
  const otherRows = allAreas.filter((other) => other.id !== area.id);
  const [translatedOthers, pictures] = await Promise.all([
    translateRecords(locale, otherRows, RECORD_FIELDS.researchArea),
    loadTranslations(locale, pictureSources([area.cover, ...otherRows.map((other) => other.cover)]))
  ]);
  const cover = pictureIn(pictures, area.cover);
  const others = otherRows.map((other, index) => {
    const translated = translatedOthers[index];
    return {
      ...(translated?.value ?? other),
      cover: pictureIn(pictures, other.cover),
      number: allAreas.indexOf(other) + 1,
      english: translated ? !translated.translated : false
    };
  });

  const areaFraming = framingOf(area.coverScreens);
  const otherFramings = others.map((other) => framingOf(other.coverScreens));
  const personFramings = people.map(({ person }) => framingOf(person.photoScreens));
  const framingMedia = await framingAssets(areaFraming, ...otherFramings, ...personFramings).then((framed) =>
    picturesIn(locale, framed)
  );

  const { body, glance } = area.description;
  const hasBody = Boolean(body && body.content.length > 0);
  const isScience = area.slug === SCIENCE_AREA_SLUG;
  const record = voiceOf(locale, area.inEnglish);
  const descriptionVoice = voiceOf(locale, area.descriptionInEnglish);
  const number = String((position < 0 ? allAreas.length : position) + 1).padStart(2, "0");
  const titleId = "area-title";
  const peopleId = "area-people";
  const othersId = "area-others";

  return (
    <div className="ds-page">
      <StageHero
        crumbsLabel={messages.shared.breadcrumbs.label}
        crumbs={[
          { name: messages.common.home, href: "/" },
          { name: text.crumb, href: "/research" },
          { name: area.title, href: `/research/${area.slug}`, lang: record.lang }
        ]}
        eyebrow={<span lang={lang("research.area.eyebrow")}>{fill(text.area.eyebrow, { number })}</span>}
        title={
          <span {...record}>
            {area.title}
          </span>
        }
        titleId={titleId}
        deck={
          area.summary ? (
            <span {...record}>
              {area.summary}
            </span>
          ) : undefined
        }
        mandala="page"
        media={
          cover ? (
            <MediaFrame
              media={cover}
              picture={pictureFromMap(area.coverId, areaFraming, withBaseAsset(framingMedia, area.coverId, cover))}
              ratio="a43"
              credit={cover.credit || undefined}
              sizes="(min-width: 1024px) 520px, 100vw"
              priority
            />
          ) : undefined
        }
      >
        <AreaCountPills
          slug={area.slug}
          projects={area.projects}
          publications={area.publications}
          locale={locale}
          text={text}
          night
        />
      </StageHero>

      {hasBody || glance || isScience ? (
        <section className="ds-band">
          <div className="ds-wrap ds-grid is-top">
            {hasBody ? (
              <div className="ds-c7 ds-area-body" {...descriptionVoice}>
                <RichText value={body} variant="ds" strings={richTextStrings(locale, messages)} locale={locale} />
              </div>
            ) : null}
            {glance || isScience ? (
              <aside className="ds-c5 ds-side">
                {glance ? (
                  <div className="ds-card ds-stack ds-g20">
                    <p className="ds-eyebrow" lang={lang("research.area.atAGlance")}>
                      {text.area.atAGlance}
                    </p>
                    <dl className="ds-kv" {...descriptionVoice}>
                      {glance.facts.map((fact) => (
                        <Fragment key={fact.label}>
                          <dt>{fact.label}</dt>
                          <dd>{fact.value}</dd>
                        </Fragment>
                      ))}
                    </dl>
                  </div>
                ) : null}
                {isScience ? (
                  <a className="ds-sci" href={kalaVigyanHref(SCIENCE_PAGE)}>
                    <span className="ds-ring">
                      <FlaskConical aria-hidden="true" className="ds-ic" />
                    </span>
                    <span className="ds-stack ds-g4 ds-grow">
                      <span className="ds-eyebrow is-plain" lang={lang("research.index.scienceName")}>
                        {text.index.scienceName}
                      </span>
                      <span className="ds-h4" lang={lang("research.area.scienceTitle")}>
                        {text.area.scienceTitle}
                      </span>
                      <span className="ds-small" lang={lang("research.area.scienceText")}>
                        {text.area.scienceText}
                      </span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="ds-ic ds-flip" />
                  </a>
                ) : null}
              </aside>
            ) : null}
          </div>
        </section>
      ) : null}

      {people.length > 0 ? (
        <section className="ds-band" aria-labelledby={peopleId}>
          <div className="ds-wrap ds-stack ds-g40">
            <SectionHead
              eyebrow={<span lang={lang("research.area.peopleEyebrow")}>{text.area.peopleEyebrow}</span>}
              title={<span lang={lang("research.area.peopleTitle")}>{text.area.peopleTitle}</span>}
              titleId={peopleId}
            />
            <ul className="ds-pgrid" role="list">
              {people.map(({ person, projectCount, role, english, roleEnglish }, index) => {
                const voice = voiceOf(locale, english);
                const roleVoice = voiceOf(locale, roleEnglish);
                return (
                  <li key={person.id}>
                    <Link className="ds-pcard" href={localizeHref(`/people/${person.slug}`, locale)}>
                      <div className="ds-media ds-a34">
                        {person.photo ? (
                          <MediaImage
                            media={person.photo}
                            picture={pictureFromMap(
                              person.photoId,
                              personFramings[index],
                              withBaseAsset(framingMedia, person.photoId, person.photo)
                            )}
                            aspect="none"
                            rounded="none"
                            sizes="(max-width: 700px) 50vw, 200px"
                            alt=""
                            className="h-full w-full"
                          />
                        ) : (
                          <span aria-hidden="true" className="ds-pcard-ini">
                            {personInitials(person.name)}
                          </span>
                        )}
                      </div>
                      <div className="ds-stack ds-g4">
                        <h3 className="ds-nm">{person.name}</h3>
                        {person.designation ? (
                          <span className="ds-rl is-r1" {...voice}>
                            {person.designation}
                          </span>
                        ) : null}
                        {role ? (
                          <span className="ds-rl" {...roleVoice}>
                            {role}
                          </span>
                        ) : null}
                        {projectCount > 0 ? (
                          <span className="ds-rl" lang={lang("research.index.projectsLabel")}>
                            {plural(locale, text.index.projectsLabel, projectCount)}
                          </span>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {membershipsTruncated ? (
              <Link
                className="ds-lnk"
                href={localizeHref(`/projects?area=${encodeURIComponent(area.slug)}`, locale)}
                lang={lang("research.area.peopleMore")}
              >
                {text.area.peopleMore}
                <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}

      {others.length > 0 ? (
        <section className="ds-band is-tint" aria-labelledby={othersId}>
          <div className="ds-wrap ds-stack ds-g40">
            <SectionHead
              eyebrow={<span lang={lang("research.area.othersEyebrow")}>{text.area.othersEyebrow}</span>}
              title={
                others.length === 2 ? (
                  <span lang={lang("research.area.othersTwo")}>{text.area.othersTwo}</span>
                ) : (
                  <span lang={lang("research.area.othersTitle")}>{text.area.othersTitle}</span>
                )
              }
              titleId={othersId}
              action={
                <Link className="ds-btn is-gho" href={localizeHref("/research", locale)} lang={lang("research.area.allAreas")}>
                  {text.area.allAreas}
                  <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
                </Link>
              }
            />
            <ul className="ds-cols2" role="list">
              {others.map((other, index) => {
                const voice = voiceOf(locale, other.english);
                const cardTitleId = `area-card-${other.slug}`;
                return (
                  <li key={other.id}>
                    <Link
                      className="ds-card ds-area"
                      href={localizeHref(`/research/${other.slug}`, locale)}
                      aria-labelledby={cardTitleId}
                    >
                      {other.cover ? (
                        <MediaFrame
                          media={other.cover}
                          picture={pictureFromMap(
                            other.coverId,
                            otherFramings[index],
                            withBaseAsset(framingMedia, other.coverId, other.cover)
                          )}
                          ratio="a169"
                          credit={other.cover.credit || undefined}
                          sizes="(min-width: 1024px) 600px, 100vw"
                        />
                      ) : null}
                      <div className="ds-pad ds-stack ds-g12">
                        <span className="ds-area-n" lang={lang("research.index.area")}>
                          {fill(text.index.area, { number: String(other.number).padStart(2, "0") })}
                        </span>
                        <h3 id={cardTitleId} className="ds-h3" {...voice}>
                          {other.title}
                        </h3>
                        {other.summary ? (
                          <p className="ds-p ds-muted" {...voice}>
                            {other.summary}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}
    </div>
  );
}
