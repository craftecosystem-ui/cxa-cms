import "server-only";

import type { AreaMotifKind } from "@/components/site/ds/drawings/AreaMotif";
import type {
  NetworkCardView,
  NetworkLabelView,
  NetworkLinesView,
  NetworkMode,
  NetworkNodeView,
  NetworkSlotted,
  NetworkText,
  ResearchNetworkFigureProps
} from "@/components/site/ResearchNetworkFigure";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import type { PersonKind } from "@/lib/enums";
import { loadTranslations, recordSources, translateRecord, translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill, plural } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, isRtl, localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, messagesFor, type MessageKey } from "@/lib/i18n/messages";
import type { CropRect } from "@/lib/media/crop";
import type { Picture, ScreenBucketId } from "@/lib/media/screens";
import { SCREEN_BUCKET_IDS } from "@/lib/media/screens";
import type { MediaLike } from "@/lib/media/url";
import { listablePersonWhere, loadRoster, translateRoster, type RosterPerson } from "@/lib/people/roster";
import { prerenderSafe } from "@/lib/prerender";
import { layoutNetwork, readingOrder, type NetworkLayout, type NetworkLayoutName } from "@/lib/research/network-layout";

const AREA_LIMIT = 12;
const PROJECT_LIMIT = 120;
const MEMBERSHIP_LIMIT = 1200;
const FACE_PX = 52;
const CARD_NAMES = 3;

const SENIOR: ReadonlySet<PersonKind> = new Set<PersonKind>(["FACULTY", "SCIENTIST"]);
const OFF_RING: ReadonlySet<PersonKind> = new Set<PersonKind>(["DC_HANDICRAFTS", "ALUMNUS"]);
const MOTIFS: readonly AreaMotifKind[] = ["kolam", "weave", "charkha"];
const MOTIF_BY_SLUG: Record<string, AreaMotifKind> = {
  "craft-process-and-traditional-knowledge-documentation": "kolam",
  "science-and-technology-behind-craft": "weave",
  "toolkit-research-assessment-and-augmentation": "charkha"
};
const MODES: readonly NetworkLayoutName[] = ["wide", "mid", "tall"];

async function translateProjectsAndRoles<
  P extends { title: string; tagline: string | null; summary: string | null },
  M extends { role: string | null }
>(locale: Locale, projectRows: readonly P[], memberRows: readonly M[]) {
  const book = await loadTranslations(locale, [
    ...recordSources(projectRows, RECORD_FIELDS.project),
    ...recordSources(memberRows, RECORD_FIELDS.projectMember)
  ]);
  return {
    projects: projectRows.map((row) => translateRecord(book, row, RECORD_FIELDS.project)),
    roles: memberRows.map((row) => translateRecord(book, row, RECORD_FIELDS.projectMember))
  };
}

export interface NetworkFace {
  key: string;
  name: string;
  media: MediaLike | null;
  frames: Record<"wide" | "tall", CropRect>;
}

export interface NetworkListPerson {
  name: string;
  href: string;
  detail: NetworkText | null;
}

export interface NetworkListProject {
  title: NetworkText;
  href: string;
  completed?: NetworkText;
  people: NetworkListPerson[];
}

export interface NetworkListArea {
  title: NetworkText;
  href: string;
  meta: string;
  projects: NetworkListProject[];
  people: NetworkListPerson[];
}

export interface ResearchNetworkView {
  figure: Omit<ResearchNetworkFigureProps, "faces" | "medallions" | "label" | "hintId">;
  faces: NetworkFace[];
  motifs: { key: string; kind: AreaMotifKind }[];
  list: { areas: NetworkListArea[]; team: NetworkListPerson[] };
  ringLabel: NetworkText;
  joined: boolean;
  note: string | null;
  faceSizes: string;
}

function bandAt(picture: Picture, bucket: ScreenBucketId) {
  const wanted = SCREEN_BUCKET_IDS.indexOf(bucket);
  let chosen = picture[0];
  for (const band of picture) if (SCREEN_BUCKET_IDS.indexOf(band.bucket) <= wanted) chosen = band;
  return chosen;
}

function faceFrame(media: MediaLike, crop: CropRect | null): CropRect {
  const width = media.width ?? 0;
  const height = media.height ?? 0;
  if (width <= 0 || height <= 0) return crop ?? { x: 0, y: 0, width: 1, height: 1 };
  const rect = crop ?? { x: 0, y: 0, width: 1, height: 1 };
  const need = FACE_PX * 2;
  const inset = crop ? 1 : 0.84;
  const side = Math.min(Math.max(Math.min(rect.width * width, rect.height * height) * inset, need), width, height);
  const cx = (rect.x + rect.width / 2) * width;
  const cy = crop ? (rect.y + rect.height / 2) * height : height * 0.4;
  const x = Math.min(Math.max(cx - side / 2, 0), width - side);
  const y = Math.min(Math.max(cy - side / 2, 0), height - side);
  return { x: x / width, y: y / height, width: side / width, height: side / height };
}

function percent(value: number, total: number): string {
  return `${Number.parseFloat(((value / total) * 100).toFixed(2))}%`;
}

function tidy(d: string): string {
  return d.replace(/-?\d+\.\d+/g, (value) => String(Math.round(Number(value))));
}

function initialsOf(name: string): string {
  const words = name
    .replace(/^(prof|dr|mr|ms|mrs)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "")).toUpperCase();
}

export async function loadResearchNetwork(locale: Locale): Promise<ResearchNetworkView | null> {
  const live = liveStatusWhere();
  const [areaRows, projectRows, membershipRows, areaMemberRows] = await prerenderSafe(
    "research network",
    () =>
      Promise.all([
        db.orm.public.ResearchArea.where(live)
          .orderBy([(area) => area.sortOrder.asc(), (area) => area.title.asc(), (area) => area.id.asc()])
          .limit(AREA_LIMIT)
          .select("id", "slug", "title", "summary")
          .all(),
        db.orm.public.Project.where(live)
          .where((project) => project.researchArea.some(live))
          .orderBy([(project) => project.sortOrder.asc(), (project) => project.title.asc(), (project) => project.id.asc()])
          .limit(PROJECT_LIMIT + 1)
          .select("id", "slug", "title", "tagline", "summary", "researchAreaId", "state")
          .all(),
        db.orm.public.ProjectMember.where((member) => member.project.some(live))
          .where((member) => member.project.some((project) => project.researchArea.some(live)))
          .where((member) => member.person.some(listablePersonWhere()))
          .orderBy([(member) => member.position.asc(), (member) => member.personId.asc(), (member) => member.projectId.asc()])
          .limit(MEMBERSHIP_LIMIT + 1)
          .select("projectId", "personId", "role")
          .all(),
        db.orm.public.ResearchAreaMember.where((member) => member.researchArea.some(live))
          .where((member) => member.person.some(listablePersonWhere()))
          .orderBy([(member) => member.position.asc(), (member) => member.personId.asc(), (member) => member.researchAreaId.asc()])
          .limit(MEMBERSHIP_LIMIT + 1)
          .select("researchAreaId", "personId")
          .all()
      ]),
    [[], [], [], []] as [
      { id: string; slug: string; title: string; summary: string | null }[],
      { id: string; slug: string; title: string; tagline: string | null; summary: string | null; researchAreaId: string | null; state: string }[],
      { projectId: string; personId: string; role: string | null }[],
      { researchAreaId: string; personId: string }[]
    ]
  );

  const areaIds = new Set(areaRows.map((area) => area.id));
  const projectsCapped = projectRows.length > PROJECT_LIMIT;
  const membershipsCapped = membershipRows.length > MEMBERSHIP_LIMIT;
  const projectList = projectRows.slice(0, PROJECT_LIMIT).filter((project) => project.researchAreaId && areaIds.has(project.researchAreaId));
  const projectIds = new Set(projectList.map((project) => project.id));
  const memberships = membershipRows.slice(0, MEMBERSHIP_LIMIT).filter((row) => projectIds.has(row.projectId));
  const areaLinks = areaMemberRows.slice(0, MEMBERSHIP_LIMIT).filter((row) => areaIds.has(row.researchAreaId));
  if (memberships.length === 0 && areaLinks.length === 0) return null;

  const roster = await loadRoster();
  const personById = new Map(roster.people.map((person) => [person.id, person]));
  const linkedRows = memberships.filter((row) => personById.has(row.personId));
  const linkedAreaRows = areaLinks.filter((row) => personById.has(row.personId));
  if (linkedRows.length === 0 && linkedAreaRows.length === 0) return null;

  const [areas, { projects, roles }, designations] = await Promise.all([
    translateRecords(locale, areaRows, RECORD_FIELDS.researchArea),
    translateProjectsAndRoles(locale, projectList, linkedRows),
    translateRoster(locale, roster.people)
  ]);

  const rtl = isRtl(locale);
  const english = (translated: boolean): Pick<NetworkText, "lang" | "dir"> =>
    locale === DEFAULT_LOCALE || translated ? {} : { lang: "en", dir: rtl ? "ltr" : undefined };
  const messages = messagesFor(locale);
  const text = messages.research.network;
  const said = (key: MessageKey, value: string): NetworkText => {
    const lang = englishFallback(locale, key);
    return lang ? { text: value, lang, dir: rtl ? "ltr" : undefined } : { text: value };
  };
  const around = (template: NetworkText, slot: string, value: NetworkText): NetworkSlotted => {
    const at = template.text.indexOf(slot);
    const own = template.lang && !value.lang ? { ...value, lang: locale, dir: rtl ? ("rtl" as const) : undefined } : value;
    if (at < 0) return { ...template, value: { text: "" }, after: "" };
    return { ...template, text: template.text.slice(0, at), value: own, after: template.text.slice(at + slot.length) };
  };

  const areaOf = new Map(areas.map(({ value, translated }) => [value.id, { row: value, translated }]));
  const projectOf = new Map(projects.map(({ value, translated }) => [value.id, { row: value, translated }]));
  const designationOf = new Map(designations.map(({ value, translated }) => [value.id, { text: value.designation, translated }]));
  const interestsOf = new Map(
    designations.map(({ value, interestsTranslated }) => [value.id, { list: value.researchInterests, translated: interestsTranslated }])
  );

  const projectsOfPerson = new Map<string, string[]>();
  const rolesOfPerson = new Map<string, { text: string; translated: boolean }[]>();
  const peopleOfProject = new Map<string, string[]>();
  roles.forEach(({ value, translated }) => {
    const list = projectsOfPerson.get(value.personId) ?? [];
    if (!list.includes(value.projectId)) list.push(value.projectId);
    projectsOfPerson.set(value.personId, list);
    const members = peopleOfProject.get(value.projectId) ?? [];
    if (!members.includes(value.personId)) members.push(value.personId);
    peopleOfProject.set(value.projectId, members);
    const role = value.role?.trim();
    if (role) {
      const known = rolesOfPerson.get(value.personId) ?? [];
      if (!known.some((entry) => entry.text === role)) known.push({ text: role, translated });
      rolesOfPerson.set(value.personId, known);
    }
  });

  const areasOfPerson = new Map<string, string[]>();
  const membersOfArea = new Map<string, string[]>();
  for (const row of linkedAreaRows) {
    const areas = areasOfPerson.get(row.personId) ?? [];
    if (!areas.includes(row.researchAreaId)) areas.push(row.researchAreaId);
    areasOfPerson.set(row.personId, areas);
    const members = membersOfArea.get(row.researchAreaId) ?? [];
    if (!members.includes(row.personId)) members.push(row.personId);
    membersOfArea.set(row.researchAreaId, members);
  }

  const isLinked = (id: string) => projectsOfPerson.has(id) || areasOfPerson.has(id);
  const linkedPeople = roster.people.filter((person) => isLinked(person.id));
  const teamPeople = [
    ...roster.people.filter((person) => !isLinked(person.id) && !OFF_RING.has(person.kind) && SENIOR.has(person.kind)),
    ...roster.people.filter((person) => !isLinked(person.id) && !OFF_RING.has(person.kind) && !SENIOR.has(person.kind))
  ];

  const shortIds = (ids: readonly string[], prefix: string) => new Map(ids.map((id, index) => [id, `${prefix}${index.toString(36)}`]));
  const areaKeys = shortIds(areaRows.map((area) => area.id), "a");
  const projectKeys = shortIds(projectList.map((project) => project.id), "p");
  const personKeys = shortIds(roster.people.map((person) => person.id), "f");
  const key = {
    area: (id: string) => areaKeys.get(id) ?? `a-${id}`,
    project: (id: string) => projectKeys.get(id) ?? `p-${id}`,
    person: (id: string) => personKeys.get(id) ?? `f-${id}`
  };

  const layoutInput = {
    areas: areaRows.map((area) => ({ id: area.id })),
    projects: projectList.map((project) => ({ id: project.id, areaId: project.researchAreaId! })),
    people: linkedPeople.map((person) => ({
      id: person.id,
      projectIds: projectsOfPerson.get(person.id) ?? [],
      areaIds: areasOfPerson.get(person.id) ?? []
    })),
    team: teamPeople.map((person) => ({ id: person.id }))
  };
  const layouts = Object.fromEntries(MODES.map((mode) => [mode, layoutNetwork(layoutInput, mode)])) as Record<
    NetworkLayoutName,
    NetworkLayout
  >;

  const position = (id: string, kind: "area" | "project" | "person" | "label") => {
    const vars: Record<string, string> = {};
    for (const mode of MODES) {
      const layout = layouts[mode];
      const suffix = mode === "wide" ? "w" : mode === "mid" ? "m" : "t";
      let point: { x: number; y: number } | undefined;
      let below = true;
      if (kind === "area") point = layout.areas.find((area) => area.id === id);
      else if (kind === "project") point = layout.projects.find((project) => project.id === id);
      else if (kind === "label") {
        const area = layout.areas.find((entry) => entry.id === id);
        point = area?.label;
        below = area?.label.below ?? true;
      } else point = layout.people.find((person) => person.id === id) ?? layout.team.find((person) => person.id === id);
      if (!point) continue;
      const x = rtl ? layout.width - point.x : point.x;
      vars[`--x${suffix}`] = percent(x, layout.width);
      vars[`--y${suffix}`] = percent(point.y, layout.height);
      if (kind === "label") vars[`--ty${suffix}`] = below ? "0%" : "-100%";
    }
    return vars;
  };

  const areaTitle = (id: string): NetworkText => {
    const entry = areaOf.get(id);
    return { text: entry?.row.title ?? "", ...english(entry?.translated ?? true) };
  };
  const projectTitle = (id: string): NetworkText => {
    const entry = projectOf.get(id);
    return { text: entry?.row.title ?? "", ...english(entry?.translated ?? true) };
  };

  const workOf = (person: RosterPerson): NetworkText | null => {
    const known = (rolesOfPerson.get(person.id) ?? []).filter((entry) => entry.translated);
    if (known.length > 0) return { text: known.map((entry) => entry.text).join(" · ") };
    const interests = interestsOf.get(person.id);
    const shown = (interests?.list ?? person.researchInterests).slice(0, 2);
    if (shown.length > 0) return { text: shown.join(" · "), ...english(interests?.translated ?? false) };
    return designationText(person);
  };
  const designationText = (person: RosterPerson): NetworkText | null => {
    const entry = designationOf.get(person.id);
    const value = entry?.text?.trim();
    return value ? { text: value, ...english(entry?.translated ?? true) } : null;
  };

  const peopleOfArea = (areaId: string) => {
    const own = projectList.filter((project) => project.researchAreaId === areaId);
    return [...new Set([...(membersOfArea.get(areaId) ?? []), ...own.flatMap((project) => peopleOfProject.get(project.id) ?? [])])];
  };
  const counts = (areaId: string) => ({
    projects: projectList.filter((project) => project.researchAreaId === areaId).length,
    people: peopleOfArea(areaId).length
  });
  const areaMeta = (areaId: string) => {
    const { projects: projectCount, people } = counts(areaId);
    return `${plural(locale, messages.research.projectCount, projectCount)} · ${plural(locale, text.people, people)}`;
  };

  const areaNumber = (index: number) => fill(messages.research.index.area, { number: String(index + 1).padStart(2, "0") });

  const nodes: NetworkNodeView[] = [];
  const cards: Record<string, NetworkCardView> = {};
  const neighbours: Record<string, string[]> = {};
  const labels: NetworkLabelView[] = [];
  const motifs: { key: string; kind: AreaMotifKind }[] = [];

  areaRows.forEach((area, index) => {
    const nodeKey = key.area(area.id);
    const title = areaTitle(area.id);
    const meta = areaMeta(area.id);
    const number = areaNumber(index);
    const own = projectList.filter((project) => project.researchAreaId === area.id);
    nodes.push({
      key: nodeKey,
      kind: "area",
      href: localizeHref(`/research/${area.slug}`, locale),
      aria: fill(text.pair, { name: title.text, detail: meta }),
      style: position(area.id, "area")
    });
    labels.push({ key: nodeKey, style: position(area.id, "label"), number: said("research.index.area", number), title });
    motifs.push({ key: nodeKey, kind: MOTIF_BY_SLUG[area.slug] ?? MOTIFS[index % MOTIFS.length]! });
    cards[nodeKey] = {
      eyebrow: said("research.index.area", number),
      title,
      lines: [{ text: meta }],
      action: said("research.card.explore", messages.research.card.explore)
    };
    neighbours[nodeKey] = [...own.map((project) => key.project(project.id)), ...peopleOfArea(area.id).map(key.person)];
  });

  for (const project of projectList) {
    const nodeKey = key.project(project.id);
    const members = (peopleOfProject.get(project.id) ?? []).filter((id) => personById.has(id));
    const title = projectTitle(project.id);
    const area = areaTitle(project.researchAreaId!);
    const completed = project.state === "COMPLETED";
    nodes.push({
      key: nodeKey,
      kind: "project",
      href: localizeHref(`/projects/${project.slug}`, locale),
      aria: fill(text.pair, { name: title.text, detail: completed ? fill(text.completedIn, { area: area.text }) : area.text }),
      style: position(project.id, "project"),
      completed
    });
    cards[nodeKey] = {
      eyebrow: said("research.network.project", text.project),
      title,
      lines: completed ? [] : [area],
      status: completed ? around(said("research.network.completedIn", text.completedIn), "{area}", area) : undefined,
      muted:
        members.length === 0
          ? undefined
          : members.length <= CARD_NAMES + 1
            ? said(
                "research.network.withNames",
                fill(text.withNames, { names: members.map((id) => personById.get(id)!.name).join(text.separator) })
              )
            : said(
                "research.network.withMore",
                plural(locale, text.withMore, members.length - CARD_NAMES, {
                  names: members
                    .slice(0, CARD_NAMES)
                    .map((id) => personById.get(id)!.name)
                    .join(text.separator)
                })
              ),
      action: said("research.network.viewProject", text.viewProject)
    };
    neighbours[nodeKey] = [key.area(project.researchAreaId!), ...members.map(key.person)];
  }

  const faces: NetworkFace[] = [];
  const faceOf = (person: RosterPerson): NetworkFace => {
    const picture = person.picture;
    const wide = picture ? bandAt(picture, "lg") : null;
    const tall = picture ? bandAt(picture, "base") : null;
    const media = tall?.media ?? person.photo ?? null;
    return {
      key: key.person(person.id),
      name: person.name,
      media,
      frames: {
        wide: media ? faceFrame(media, wide && wide.media.objectKey === media.objectKey ? wide.crop : (tall?.crop ?? null)) : { x: 0, y: 0, width: 1, height: 1 },
        tall: media ? faceFrame(media, tall?.crop ?? null) : { x: 0, y: 0, width: 1, height: 1 }
      }
    };
  };

  for (const person of linkedPeople) {
    const nodeKey = key.person(person.id);
    const work = workOf(person);
    const own = projectsOfPerson.get(person.id) ?? [];
    const ownAreas = [
      ...new Set([
        ...(own.map((id) => projectList.find((project) => project.id === id)?.researchAreaId).filter(Boolean) as string[]),
        ...(areasOfPerson.get(person.id) ?? [])
      ])
    ];
    const areaLine = areaRows
      .map((area, index) => (ownAreas.includes(area.id) ? said("research.index.area", areaNumber(index)) : null))
      .filter((entry): entry is NetworkText => entry !== null);
    nodes.push({
      key: nodeKey,
      kind: "person",
      href: localizeHref(`/people/${person.slug}`, locale),
      aria: work ? fill(text.pair, { name: person.name, detail: work.text }) : person.name,
      style: position(person.id, "person"),
      senior: SENIOR.has(person.kind)
    });
    const designation = designationText(person);
    cards[nodeKey] = {
      eyebrow: designation ?? undefined,
      title: { text: person.name, dir: rtl ? "ltr" : undefined },
      lines: work ? [work] : [],
      muted: areaLine.length > 0 ? { text: areaLine.map((entry) => entry.text).join(" · "), lang: areaLine[0]!.lang, dir: areaLine[0]!.dir } : undefined,
      action: said("research.network.viewProfile", text.viewProfile)
    };
    neighbours[nodeKey] = [...own.map(key.project), ...ownAreas.map(key.area)];
    faces.push(faceOf(person));
  }

  const ringText = teamPeople.some((person) => SENIOR.has(person.kind))
    ? said("research.network.ringLabel", text.ringLabel)
    : said("research.network.ringLabelTeam", text.ringLabelTeam);

  for (const person of teamPeople) {
    const nodeKey = key.person(person.id);
    const designation = designationText(person);
    nodes.push({
      key: nodeKey,
      kind: "person",
      href: localizeHref(`/people/${person.slug}`, locale),
      aria: designation ? fill(text.pair, { name: person.name, detail: designation.text }) : person.name,
      style: position(person.id, "person"),
      senior: SENIOR.has(person.kind),
      team: true
    });
    cards[nodeKey] = {
      eyebrow: ringText,
      title: { text: person.name, dir: rtl ? "ltr" : undefined },
      lines: designation ? [designation] : [],
      action: said("research.network.viewProfile", text.viewProfile)
    };
    neighbours[nodeKey] = [];
    faces.push(faceOf(person));
  }

  const lines = Object.fromEntries(
    MODES.map((mode) => {
      const layout = layouts[mode];
      const view: NetworkLinesView = {
        width: layout.width,
        height: layout.height,
        ring: layout.ring ? tidy(layout.ring) : null,
        rings: layout.rings.map((ring) => ({ areaKey: key.area(ring.areaId), d: tidy(ring.d) })),
        spokes: layout.spokes.map((spoke) => ({ projectKey: key.project(spoke.projectId), areaKey: key.area(spoke.areaId), d: tidy(spoke.d) })),
        threads: [
          ...layout.threads.map((thread) => ({ personKey: key.person(thread.personId), projectKey: key.project(thread.projectId), d: tidy(thread.d) })),
          ...layout.links.map((link) => ({ personKey: key.person(link.personId), projectKey: key.area(link.areaId), d: tidy(link.d), join: true }))
        ]
      };
      return [mode, view];
    })
  ) as Record<NetworkMode, NetworkLinesView>;

  const orders = Object.fromEntries(MODES.map((mode) => [mode, readingOrder(layouts[mode], key, rtl)])) as Record<NetworkMode, string[]>;

  const canvasStyle: Record<string, string> = {};
  for (const mode of MODES) {
    const layout = layouts[mode];
    canvasStyle[`--rn-ar-${mode}`] = `${layout.width} / ${layout.height}`;
    canvasStyle[`--rn-w-${mode}`] = String(layout.width);
    canvasStyle[`--rn-face-${mode}`] = String(layout.face);
    canvasStyle[`--rn-med-${mode}`] = String(layout.medallion);
    canvasStyle[`--rn-bead-${mode}`] = String(layout.bead);
    canvasStyle[`--rn-label-${mode}`] = String(layout.label.width);
  }

  const ringPoint = (mode: NetworkLayoutName) => layouts[mode].ringLabel;
  const ringStyle: Record<string, string> = {};
  for (const mode of MODES) {
    const point = ringPoint(mode);
    if (!point) continue;
    const suffix = mode === "wide" ? "w" : mode === "mid" ? "m" : "t";
    ringStyle[`--x${suffix}`] = percent(rtl ? layouts[mode].width - point.x : point.x, layouts[mode].width);
    ringStyle[`--y${suffix}`] = percent(point.y, layouts[mode].height);
  }

  const listPerson = (id: string): NetworkListPerson => {
    const person = personById.get(id)!;
    return {
      name: person.name,
      href: localizeHref(`/people/${person.slug}`, locale),
      detail: projectsOfPerson.has(id) ? workOf(person) : designationText(person)
    };
  };

  const list = {
    areas: areaRows.map((area) => ({
      title: areaTitle(area.id),
      href: localizeHref(`/research/${area.slug}`, locale),
      meta: areaMeta(area.id),
      projects: projectList
        .filter((project) => project.researchAreaId === area.id)
        .map((project) => ({
          title: projectTitle(project.id),
          href: localizeHref(`/projects/${project.slug}`, locale),
          completed: project.state === "COMPLETED" ? said("research.network.legendCompleted", text.legendCompleted) : undefined,
          people: (peopleOfProject.get(project.id) ?? []).filter((id) => personById.has(id)).map(listPerson)
        })),
      people: (membersOfArea.get(area.id) ?? [])
        .filter(
          (id) =>
            personById.has(id) &&
            !projectList.some((project) => project.researchAreaId === area.id && (peopleOfProject.get(project.id) ?? []).includes(id))
        )
        .map(listPerson)
    })),
    team: teamPeople.map((person) => listPerson(person.id))
  };

  const note =
    projectsCapped || membershipsCapped ? fill(text.capped, { count: String(Math.min(memberships.length, MEMBERSHIP_LIMIT)) }) : null;

  return {
    figure: {
      nodes,
      labels,
      ringLabel: teamPeople.length > 0 ? { ...ringText, style: ringStyle } : null,
      cards,
      neighbours,
      lines,
      orders,
      canvasStyle,
      rtl
    },
    faces,
    motifs,
    list,
    ringLabel: ringText,
    joined: linkedAreaRows.length > 0,
    note,
    faceSizes: `${FACE_PX}px`
  };
}

export function faceInitials(name: string): string {
  return initialsOf(name);
}
