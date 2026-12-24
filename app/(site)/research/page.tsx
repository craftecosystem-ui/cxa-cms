/**
 * /research — the research areas index, and the graph of how they connect.
 *
 * A SERVER COMPONENT that reads Prisma directly (contract §9). The only client code on the page is
 * `Reveal` and `ResearchGraph`.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE COUNTS ARE `_count` WITH A FILTER, NOT A LOADED RELATION.
 *
 * Every card states how many projects and publications its area carries. Loading the relations to
 * count them would fetch every project and every paper on the page — hundreds of rows to render two
 * numbers — so the counts are aggregated in the database.
 *
 * And they are FILTERED counts. A bare `_count: { projects: true }` counts drafts, rows in the recycle
 * bin and embargoed papers, so a public page would advertise work that is not public: a number that
 * disagrees with the list it sits above, and a small disclosure of what is in the studio. Every count
 * here carries the same `liveStatusWhere()` the listings use.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * THE GRAPH IS ASSEMBLED HERE, NOT FETCHED BY THE GRAPH. `ResearchGraph` is a pure drawing component
 * that knows nothing about publication state; this page decides what is live, caps the picture so it
 * stays legible, and hands over the sentence that says what was left out. A diagram that quietly draws
 * forty of ninety projects is indistinguishable from a Centre with forty (contract §1.6).
 *
 * ⚠ AND THE SAME RULE GOVERNS THE SECTION'S OWN PROSE, WHICH IS WHERE THIS PAGE WAS WRONG. The
 * "How the areas connect" description promised "every line is a project ... a person sitting between
 * two areas works across both" no matter what the data held, so a Centre with published areas and no
 * published project linked to one rendered a row of isolated circles beneath a sentence describing
 * connections the picture did not contain. The description is now chosen from `edges` — the very list
 * the figure is drawn from — so the caption cannot outrun the drawing.
 *
 * ⚠ BUT THE FIGURE IS NEVER BLANKED TO REPAIR A CAPTION, AND THAT WAS THE SECOND MISTAKE. The first
 * attempt at the above had `ResearchGraph` return an `EmptyState` when `edges.length === 0`, so a
 * Centre with three published research areas rendered NO NODES AT ALL — real, published rows deleted
 * from the page to avoid describing them wrongly. The areas are always drawn; the words give way. See
 * the header of components/site/ResearchGraph.tsx for the drawing half of that rule, and
 * `buildNoLinesNote()` below for the sentence that replaces the claim.
 *
 * Nothing here invents data to fill the gap: when the Centre has no project↔area↔person links, the
 * page says exactly that.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Microscope } from "lucide-react";

import { Reveal } from "@/components/motion/Reveal";
import { CardGrid } from "@/components/site/CardGrid";
import { PageHero } from "@/components/site/PageHero";
import { ResearchAreaIcon } from "@/components/site/ResearchAreaIcon";
import {
  ResearchGraph,
  type ResearchGraphEdge,
  type ResearchGraphNode
} from "@/components/site/ResearchGraph";
import { ResultSummary } from "@/components/site/ResultSummary";
import { SectionHeading } from "@/components/site/SectionHeading";
import { liveStatusWhere } from "@/lib/content";
import { translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill, plural } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, isRtl, localizeHref, type Locale } from "@/lib/i18n/locales";
import { getMessages, type Messages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { prisma } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";
import { cn, stableHash, truncateWords } from "@/lib/utils";
import { prerenderSafe } from "@/lib/prerender";

/**
 * Caps, every one of which is stated on screen where it bites.
 *
 * `AREA_LIMIT` is far above any plausible number of research areas — it exists so a mistake in the
 * studio (a bulk import gone wrong) cannot render a page of nine hundred cards, and so the sentence
 * above the grid is always the truth rather than an assumption.
 */
const AREA_LIMIT = 48;
/** How many projects the diagram may draw. Past this the picture stops being readable. */
const GRAPH_PROJECT_LIMIT = 40;
/** How many people of one project become nodes. A twelve-author project would otherwise be a fan. */
const GRAPH_COLLABORATORS_PER_PROJECT = 4;

export async function generateMetadata(): Promise<Metadata> {
  const text = getMessages().research;
  return pageMetadata({
    title: text.metaTitle,
    description: text.metaDescription,
    path: "/research"
  });
}

/**
 * Accept a value that plausibly IS a colour, and nothing else.
 *
 * Permissive about the colour space — the studio stores OKLCH and editors paste hex, both correct — and
 * strict about the characters, so a pasted stylesheet fragment becomes "no accent" rather than a broken
 * rule. Identical to the guard in ResearchShowcaseSection, because the value is the same column.
 */
const COLOUR_SHAPE =
  /^(?:#[0-9a-f]{3,8}|(?:oklch|oklab|lab|lch|rgb|rgba|hsl|hsla|color)\([^;{}()]*\)|[a-z]{3,20})$/i;

function accentOf(value: string | null): string | null {
  const colour = value?.trim() ?? "";
  return colour && COLOUR_SHAPE.test(colour) ? colour : null;
}

interface AreaCardRow {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  icon: string | null;
  accentColor: string | null;
  _count: { projects: number; publications: number };
  /** Title and summary could not be shown in the page's language. */
  inEnglish?: boolean;
}

type ResearchText = Messages["research"];

/**
 * Refreshed every five minutes rather than frozen at build time.
 *
 * ⚠ REQUIRED BY THE `prerenderSafe` GUARD BELOW, not merely nice to have. A page whose data read fell
 * back at build time is prerendered EMPTY, and without a revalidation window that snapshot would be
 * served until the next deploy. It is also right on its own terms: this page reads content an editor
 * publishes without a deploy, so an infinite-lifetime static page is wrong regardless.
 */
export const revalidate = 300;

export default async function ResearchIndexPage() {
  const live = liveStatusWhere();
  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.research;

  const [englishAreas, areaTotal, englishGraphProjects, graphProjectTotal] = await prerenderSafe(
    "research",
    () =>
      Promise.all([
        prisma.researchArea.findMany({
          where: live,
          // The editor's curated order, with a total tiebreak so the page is identical between two
          // requests — an unstable sort reads as data changing by itself.
          orderBy: [{ sortOrder: "asc" }, { title: "asc" }, { id: "asc" }],
          take: AREA_LIMIT,
          select: {
            id: true,
            slug: true,
            title: true,
            summary: true,
            icon: true,
            accentColor: true,
            _count: { select: { projects: { where: live }, publications: { where: live } } }
          }
        }),
        prisma.researchArea.count({ where: live }),
        prisma.project.findMany({
          // A project with no area cannot be an edge between one and its collaborators, so it is not part
          // of this picture. It is still on /projects, which is where the note below points.
          where: { ...live, researchAreaId: { not: null } },
          orderBy: [
            { isFeatured: "desc" },
            { startedOn: { sort: "desc", nulls: "last" } },
            { id: "asc" }
          ],
          take: GRAPH_PROJECT_LIMIT,
          select: {
            id: true,
            title: true,
            researchAreaId: true,
            members: {
              where: { person: { ...live, isVisible: true } },
              orderBy: [{ position: "asc" }, { personId: "asc" }],
              take: GRAPH_COLLABORATORS_PER_PROJECT,
              select: {
                person: { select: { id: true, slug: true, name: true, designation: true } }
              }
            },
            // How many people the project ACTUALLY has, so the per-project cap can be stated rather than
            // guessed at. Filtered to the same people the nodes are drawn from.
            _count: { select: { members: { where: { person: { ...live, isVisible: true } } } } }
          }
        }),
        prisma.project.count({ where: { ...live, researchAreaId: { not: null } } })
      ]),
    [[], 0, [], 0]
  );

  const [areas, graphProjects] = await localizeRecords(locale, englishAreas, englishGraphProjects);

  const areasTruncated = areaTotal > areas.length;

  // ───────────────────────────────────────────────────────────────────────────
  // The graph
  //
  // Areas are nodes; a project is an edge from its area to each person on it. Only areas that are on
  // this page can be endpoints — an edge into an area the cap left out would be a line to nowhere.
  // ───────────────────────────────────────────────────────────────────────────

  const areaIds = new Set(areas.map((area) => area.id));
  const collaboratorNodes = new Map<string, ResearchGraphNode>();
  const edges: ResearchGraphEdge[] = [];
  const edgesByArea = new Map<string, number>();
  let collaboratorsOmitted = 0;
  /** Projects whose area was cut by `AREA_LIMIT` — an edge into it would be a line to nowhere. */
  let projectsOutsideDrawnAreas = 0;
  /**
   * Projects the diagram took in that draw NO LINE, because nobody published and visible is on the
   * team.
   *
   * ⚠ COUNTED SO THE NOTE CAN OWN THE ONE WAY AN AREA'S CARD AND ITS NODE CAN DISAGREE. The node's
   * `detail` states the area's real corpus ("6 projects, 2 publications", the same filtered aggregate
   * the card above shows), while its `weight` — and therefore its size — is the number of LINES drawn
   * from it. Those are two different true facts, and they diverge silently in exactly this case: an
   * area with six published projects, none of which has a published team member, is a node captioned
   * "6 projects" with nothing attached to it. The cap sentences below explain a divergence caused by
   * `GRAPH_PROJECT_LIMIT`; without this counter nothing explains one caused by an empty team, and a
   * reader is left to conclude the diagram is broken (contract §1.6).
   *
   * `members.length === 0` is equivalent to `_count.members === 0` here — both sides apply the same
   * person filter and `take` is 4, so a project with any published visible member returns at least one
   * row. The length is used because it is the value the edges are actually built from.
   */
  let projectsWithNoDrawnTeam = 0;

  for (const project of graphProjects) {
    const areaId = project.researchAreaId;
    if (!areaId || !areaIds.has(areaId)) {
      projectsOutsideDrawnAreas += 1;
      continue;
    }

    collaboratorsOmitted += Math.max(0, project._count.members - project.members.length);
    if (project.members.length === 0) projectsWithNoDrawnTeam += 1;

    for (const member of project.members) {
      const person = member.person;
      const existing = collaboratorNodes.get(person.id);
      if (existing) {
        existing.weight += 1;
      } else {
        collaboratorNodes.set(person.id, {
          id: person.id,
          label: person.name,
          href: localizeHref(`/people/${person.slug}`, locale),
          kind: "collaborator",
          weight: 1,
          detail: person.designation?.trim() || null
        });
      }

      edges.push({
        // Unique per (project, person): the same project appears once per collaborator, and two edges
        // sharing an id would collide as React keys and as layout seeds.
        id: `${project.id}:${person.id}`,
        from: areaId,
        to: person.id,
        label: project.title
      });
      edgesByArea.set(areaId, (edgesByArea.get(areaId) ?? 0) + 1);
    }
  }

  const areaNodes: ResearchGraphNode[] = areas.map((area) => ({
    id: area.id,
    label: area.title,
    href: localizeHref(`/research/${area.slug}`, locale),
    kind: "area",
    accent: accentOf(area.accentColor),
    // Weight is what the DIAGRAM carries, not the area's whole corpus: the node's size has to be
    // honest about the lines drawn from it. The real corpus figures are in `detail` and on the card.
    weight: edgesByArea.get(area.id) ?? 0,
    detail: fill(text.areaDetail, {
      projects: plural(locale, text.projectCount, area._count.projects),
      publications: plural(locale, text.publicationCount, area._count.publications)
    })
  }));

  /** Projects the diagram took in — those whose area survived `AREA_LIMIT`. Two sentences read it. */
  const projectsDrawn = graphProjects.length - projectsOutsideDrawnAreas;

  const graphNote = buildGraphNote(locale, text, {
    projectsDrawn,
    projectTotal: graphProjectTotal,
    collaboratorsOmitted,
    projectsWithNoDrawnTeam,
    areasDrawn: areas.length,
    areaTotal
  });

  /**
   * Whether the diagram has anything to JOIN, decided HERE and from the SAME edge list the figure is
   * handed — not guessed at from `areas.length`.
   *
   * The section's description used to promise "every line is a project ... a person sitting between
   * two areas works across both" unconditionally, which is how three isolated circles came to sit
   * under a sentence describing connections that were not there. The heading TITLE stays fixed
   * ("How the areas connect" is the name of this section, and a title that changes with the data
   * makes the page's own anchors and outline move underneath a reader); only the claim changes.
   *
   * ⚠ THE NODES ARE DRAWN EITHER WAY. This flag chooses words, never whether the figure appears — see
   * the header. `ResearchGraph` reaches the same conclusion from the edges it actually laid out and
   * trims its own legend to match; this decides only the sentence above the drawing and the one below.
   */
  const graphHasLines = edges.length > 0;

  return (
    <>
      <PageHero
        eyebrow={text.eyebrow}
        title={text.title}
        description={text.description}
        breadcrumbs={[
          { name: messages.common.home, href: "/" },
          { name: text.crumb, href: "/research" }
        ]}
      />

      <section className="shell pb-8">
        {/* Only when there is something to summarise: with no areas at all, the grid's own empty state
            says so properly, and "No research areas to show" above it would be the same fact stated
            twice and more weakly. */}
        {areas.length > 0 ? (
          <ResultSummary
            shown={areas.length}
            total={areaTotal}
            noun={text.noun}
            truncated={areasTruncated}
            cap={areasTruncated ? AREA_LIMIT : undefined}
            omitted={areasTruncated ? areaTotal - areas.length : undefined}
            className="mb-8"
          />
        ) : null}

        <CardGrid
          columns={3}
          stagger
          empty={{
            icon: Microscope,
            // The cards are the page's top-level content, so this heading sits directly under the
            // `<h1>` at level 2. Levels never skip (contract §11).
            headingLevel: 2,
            title: text.emptyTitle,
            description: text.emptyText
          }}
        >
          {areas.map((area) => (
            <ResearchAreaCard key={area.id} area={area} locale={locale} text={text} />
          ))}
        </CardGrid>
      </section>

      <section className="shell py-16 md:py-24">
        <Reveal>
          <SectionHeading
            eyebrow={text.graphEyebrow}
            title={text.graphTitle}
            description={
              graphHasLines
                ? text.graphLines
                : // Deliberately makes no claim about WHY it is bare. There are two reasons (no project
                  // names one of these areas; the projects that do have nobody published on them), the
                  // note under the figure states whichever one is true, and a second guess here would
                  // be the same "caption outran the drawing" defect in a new place.
                  text.graphBare
            }
            className="mb-10"
          />
        </Reveal>

        <ResearchGraph
          nodes={[...areaNodes, ...collaboratorNodes.values()]}
          edges={edges}
          note={graphNote}
          // Only read when the figure draws no line, and built unconditionally because it is a couple
          // of string comparisons — cheaper than the branch that would avoid it.
          emptyEdgesNote={buildNoLinesNote(locale, text, { projectsDrawn, areasDrawn: areas.length })}
          label={text.graphLabel}
          {...(locale === DEFAULT_LOCALE ? {} : { locale, strings: text.graph })}
        />
      </section>
    </>
  );
}

/** "1 project" / "4 projects" — pluralised once, used in three places. */
async function localizeRecords<A extends { title: string; summary: string | null }, P extends { members: { person: { designation: string | null } }[] }>(
  locale: Locale,
  areas: A[],
  projects: P[]
): Promise<[(A & { inEnglish?: boolean })[], P[]]> {
  if (locale === DEFAULT_LOCALE) return [areas, projects];

  const people = projects.flatMap((project) => project.members.map((member) => member.person));
  const [areaRows, personRows] = await Promise.all([
    translateRecords(locale, areas, RECORD_FIELDS.researchArea),
    translateRecords(locale, people, ["designation"] as const)
  ]);
  const designations = new Map(people.map((person, index) => [person, personRows[index]?.value.designation ?? person.designation]));

  return [
    areaRows.map(({ value, translated }) => (translated ? value : { ...value, inEnglish: true })),
    projects.map((project) => ({
      ...project,
      members: project.members.map((member) => ({
        ...member,
        person: { ...member.person, designation: designations.get(member.person) ?? member.person.designation }
      }))
    }))
  ];
}

/**
 * The sentence that owns every cap the diagram applied.
 *
 * Assembled from whatever was actually established, and it says nothing at all when nothing was left
 * out — a permanent "this may be incomplete" disclaimer teaches a reader to ignore the one occasion it
 * matters.
 */
function buildGraphNote(
  locale: Locale,
  text: ResearchText,
  facts: {
    projectsDrawn: number;
    projectTotal: number;
    collaboratorsOmitted: number;
    projectsWithNoDrawnTeam: number;
    areasDrawn: number;
    areaTotal: number;
  }
): string | null {
  const sentences: string[] = [];

  if (facts.projectTotal > facts.projectsDrawn) {
    sentences.push(fill(text.notes.capped, { drawn: facts.projectsDrawn, total: facts.projectTotal }));
  }
  if (facts.projectsWithNoDrawnTeam > 0) {
    sentences.push(plural(locale, text.notes.noTeam, facts.projectsWithNoDrawnTeam));
  }
  if (facts.collaboratorsOmitted > 0) {
    sentences.push(
      plural(locale, text.notes.peopleOmitted, facts.collaboratorsOmitted, { max: GRAPH_COLLABORATORS_PER_PROJECT })
    );
  }
  if (facts.areaTotal > facts.areasDrawn) {
    sentences.push(fill(text.notes.areasCapped, { drawn: facts.areasDrawn, total: facts.areaTotal }));
  }

  return sentences.length > 0 ? sentences.join(" ") : null;
}

/**
 * The line under a diagram that drew no line: WHY nothing joins the areas. Rendered by `ResearchGraph`
 * only when it laid out no edge at all.
 *
 * Both halves must be LIVE to draw a line: the query above filters projects with `liveStatusWhere()` and
 * members with `{ person: { ...live, isVisible: true } }`, so a published project whose team has no
 * published, visible profile draws nothing — the second case says so.
 *
 * ⚠ IT IS WRITTEN FOR A VISITOR, BECAUSE THIS PAGE CANNOT TELL A VISITOR FROM AN EDITOR. Telling them
 * apart means reading the session cookie, which would make this ISR page render per request
 * (`export const revalidate = 300` above). So it says what is missing in a visitor's terms and gives
 * no studio instructions; the editor's route to a line (a project's Research area and Team) is in the
 * studio's own help.
 */
function buildNoLinesNote(
  locale: Locale,
  text: ResearchText,
  facts: { projectsDrawn: number; areasDrawn: number }
): string {
  const oneArea = facts.areasDrawn === 1;

  if (facts.projectsDrawn === 0) {
    return oneArea ? text.notes.noProjectsOneArea : text.notes.noProjectsAreas;
  }

  return plural(locale, oneArea ? text.notes.noTeamOneArea : text.notes.noTeamAreas, facts.projectsDrawn);
}

/**
 * One area, as a card.
 *
 * BESPOKE RATHER THAN AN `EntityCard`, and for the same reason ResearchShowcaseSection's card is: an
 * icon above the title and an accent rail are particular to research areas, and `EntityCard` is
 * documented as the card for projects, people, publications, news, events, crafts and albums. The link
 * OVERLAY, and the DOM ordering it depends on, are copied from it verbatim — the two obvious
 * alternatives (an `<a>` wrapping the card, or two links) are both wrong for the reasons set out there.
 */
function ResearchAreaCard({ area, locale, text }: { area: AreaCardRow; locale: Locale; text: ResearchText }) {
  const recordLang = area.inEnglish ? "en" : undefined;
  // An English record on a language page: set left to right on a right-to-left one, and marked so the
  // page's line about English text shows (components/site/EnglishNotice.tsx).
  const recordDir = recordLang && isRtl(locale) ? "ltr" : undefined;
  const recordFrame = recordLang ? "" : undefined;
  const accent = accentOf(area.accentColor);
  // A deterministic id: a Server Component has no `useId`, and `aria-labelledby` needs one.
  const titleId = `research-area-${stableHash(area.slug).toString(36)}`;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-lg border border-line-200 bg-card",
        "transition duration-200 ease-out hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-md",
        "active:translate-y-0 active:shadow-sm"
      )}
    >
      {/* The accent rail. Decorative — the area's name is what identifies it. */}
      <span
        aria-hidden="true"
        style={accent ? { backgroundColor: accent } : undefined}
        className={cn("h-1 w-full", accent ? undefined : "bg-purple-200")}
      />

      {/* THE ONE LINK, as an overlay. Declared after the rail and before the content: positioned
          elements paint in DOM order and nothing here carries a z-index (contract §6). */}
      <Link
        href={localizeHref(`/research/${area.slug}`, locale)}
        aria-labelledby={titleId}
        className="absolute inset-0 rounded-lg"
      />

      <div className="flex flex-1 flex-col p-6">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-purple-50 text-purple-700">
          <ResearchAreaIcon name={area.icon} aria-hidden="true" className="h-5 w-5" />
        </span>

        <h2
          id={titleId}
          lang={recordLang}
          dir={recordDir}
          data-lang-frame={recordFrame}
          className="display-title mt-5 text-balance text-lg leading-snug transition-colors group-hover:text-purple-700"
        >
          {area.title}
        </h2>

        {area.summary ? (
          // Truncated on the SERVER. A CSS line clamp hides text from sighted readers while leaving it
          // in the accessibility tree, so the two disagree about what the card says.
          <p lang={recordLang} dir={recordDir} data-lang-frame={recordFrame} className="mt-2 text-sm leading-relaxed text-ink-500">
            {truncateWords(area.summary, 160)}
          </p>
        ) : null}

        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <div>
            <dt className="field-label">{text.card.projects}</dt>
            <dd className="mt-0.5 font-display text-lg font-semibold tabular-nums text-ink-900">
              {area._count.projects}
            </dd>
          </div>
          <div>
            <dt className="field-label">{text.card.publications}</dt>
            <dd className="mt-0.5 font-display text-lg font-semibold tabular-nums text-ink-900">
              {area._count.publications}
            </dd>
          </div>
        </dl>

        <p className="mt-auto flex items-center gap-2 pt-6 text-sm font-medium text-purple-700">
          <span
            aria-hidden="true"
            style={accent ? { backgroundColor: accent } : undefined}
            className={cn("h-2 w-2 shrink-0 rounded-full", accent ? undefined : "bg-purple-300")}
          />
          {text.card.explore}
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </p>
      </div>
    </article>
  );
}
