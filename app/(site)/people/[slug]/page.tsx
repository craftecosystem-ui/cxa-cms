import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  ExternalLink,
  Fingerprint,
  Globe,
  GraduationCap,
  Mail,
  Phone,
  type LucideIcon
} from "lucide-react";

import { Github, Linkedin } from "@/components/icons/brands";
import { Reveal } from "@/components/motion/Reveal";
import { BreadcrumbJsonLd, Breadcrumbs } from "@/components/site/Breadcrumbs";
import { CardGrid } from "@/components/site/CardGrid";
import { EntityCard } from "@/components/site/EntityCard";
import { CENTRE_TIME_ZONE } from "@/components/site/EventDateBlock";
import { personTenure } from "@/components/site/PersonCard";
import { ProseArticle } from "@/components/site/ProseArticle";
import { SectionHeading } from "@/components/site/SectionHeading";
import { TagList } from "@/components/site/TagList";
import { Badge } from "@/components/ui/Badge";
import { MediaImage } from "@/components/ui/MediaImage";
import { personInitials } from "@/components/site/PersonCard";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import { publicationDisplayVenue } from "@/lib/citation";
import { coverOr, galleryCover } from "@/lib/media/fallback";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import { ogImageUrl } from "@/lib/media/url";
import {
  hasTranslatableFields,
  listSources,
  loadTranslations,
  needsTranslation,
  recordSources,
  translateList,
  translateRecord,
  translateRecords
} from "@/lib/i18n/content";
import { descriptionSources, readDescription, translateDescription } from "@/lib/i18n/descriptions";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { dateFormat, fill, formatCount, plural } from "@/lib/i18n/format";
import { pictureIn, pictureSources, picturesIn } from "@/lib/i18n/lines";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey, type Messages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { voiceOf } from "@/lib/i18n/voice";
import { isEmptyRichText, parseRichText, richTextExcerpt } from "@/lib/richtext";
import { absoluteUrl, pageMetadata, serializeJsonLd } from "@/lib/seo";
import { getSettingCached } from "@/lib/settings/service";
import { truncateWords } from "@/lib/utils";
import { safeExternalHref } from "@/lib/safe-href";

import { doiUrl } from "../../publications/filters";

/**
 * /people/[slug] — one person's profile.
 *
 * A SERVER COMPONENT that reads seven things in two round trips: the person, then their publications,
 * projects and speaking engagements with a count beside each. Nothing here is interactive, so nothing
 * here ships JavaScript beyond the `Reveal` wrappers.
 *
 * EVERY LIST ON THIS PAGE IS CAPPED AND EVERY CAP IS STATED. A profile with sixty publications must not
 * quietly show forty: a list that stops without saying so is indistinguishable from a person who has
 * published forty times (contract §1.6). Each section names its own total and links to the place the
 * rest can be read.
 *
 * THE EMAIL ADDRESS IS A PLAIN `mailto:` LINK. It is not obfuscated, not assembled by JavaScript and
 * not written as "name [at] example.org". Obfuscation breaks copy-and-paste, breaks a screen reader
 * reading the address aloud, breaks the browser's "copy link", and defeats no harvester written in the
 * last fifteen years — every one of them runs a JavaScript engine. The cost is borne entirely by
 * readers and the benefit is zero.
 *
 * `revalidate` IS SET DELIBERATELY. This page reads no request-scoped input, so without it Next would
 * render it once on first request and serve that copy for the life of the deployment — and a profile
 * the editor has hidden, archived or corrected would go on publishing the old name, email address and
 * telephone number until somebody redeployed. Visibility is resolved at read time by `loadPerson`, so
 * the window below is also the longest anything here can be stale.
 */

/** Five minutes. Long enough to be worth caching, short enough that a withdrawal takes effect. */
export const revalidate = 300;

const PUBLICATION_CAP = 50;
const PROJECT_CAP = 12;
const EVENT_CAP = 12;

/**
 * The publication columns a citation line needs.
 *
 * Wider than the row looks: `publicationDisplayVenue` reads volume, issue, publisher, the patent number
 * and the arXiv id to punctuate ONE line correctly (lib/citation.ts). Trimming this to "what is
 * visible" silently degrades every reference on the page.
 */
const publicationSelect = db.orm.public.Publication.fragment((publications) =>
  publications.select(
    "id",
    "slug",
    "kind",
    "title",
    "authorLine",
    "venue",
    "publisher",
    "volume",
    "issue",
    "pages",
    "year",
    "patentNumber",
    "arxivId",
    "doi",
    "url"
  )
);

/**
 * The person, memoised for ONE request.
 *
 * `generateMetadata` and the page body both need the row, and React's `cache()` means they share a
 * single query instead of asking twice for the same profile on every request.
 */
const loadPerson = cache(async (slug: string) => {
  const person = await db.orm.public.Person
    // `isVisible` is checked here as well as on the roster: a profile the editor has hidden must not be
    // reachable by guessing its URL, and hiding it from the listing alone is not a guard.
    .where({ ...liveStatusWhere(), isVisible: true, slug })
    .select(
      "id",
      "slug",
      "name",
      "kind",
      "designation",
      "department",
      "bio",
      "bioRich",
      "email",
      "phone",
      "website",
      "linkedin",
      "googleScholar",
      "orcid",
      "github",
      "researchInterests",
      "startedOn",
      "endedOn",
      "updatedAt",
      "publishedAt",
      /**
       * The portrait, its id and its per-screen framing.
       *
       * `photoId` as well as the joined row because `pictureFromMap` resolves the BASE photograph out of
       * the media map by id, exactly like a bucket that names an alternate (lib/media/screens.ts) — and
       * without `photoScreens` the 4:5 portrait below would draw unframed on the one page it is largest.
       */
      "photoId",
      "photoScreens"
    )
    .include("photo", (photo) => photo.with(MEDIA_IMAGE))
    .first();
  if (!person) return null;
  // A `String[]` column as Prisma 8 types it (the list and each member nullable), as the list it holds.
  const researchInterests = (person.researchInterests ?? []).filter(
    (interest): interest is string => interest !== null
  );
  return { ...person, researchInterests };
});

type PersonRecord = NonNullable<Awaited<ReturnType<typeof loadPerson>>>;

/**
 * The profile's role, biography and research interests in the page's language, read once for the page
 * and its metadata. The role is a record (RECORD_FIELDS.person), the biography a description of its own
 * (docs/ARCHITECTURE.md §8.2), or one text for a profile with only the plain column, and the interests
 * one list: each whole in the language or left in English.
 */
const personWords = cache(async (person: PersonRecord, locale: Locale) => {
  const rich = readDescription(person.bioRich);
  const plain = person.bio?.trim() ?? "";
  const interests = person.researchInterests.filter((interest) => interest.trim().length > 0);
  const book = await loadTranslations(locale, [
    ...recordSources([person], RECORD_FIELDS.person),
    ...descriptionSources(rich),
    ...(plain ? [{ kind: "TEXT" as const, value: plain }] : []),
    ...listSources([interests])
  ]);
  const plainText = book.text(plain);
  return {
    role: translateRecord(book, person, RECORD_FIELDS.person),
    rich: translateDescription(book, rich),
    plain: {
      value: plainText ?? plain,
      translated: locale === DEFAULT_LOCALE || plainText !== null || !needsTranslation(plain)
    },
    interests: translateList(book, interests)
  };
});

// ─────────────────────────────────────────────────────────────────────────────
// Identity links
// ─────────────────────────────────────────────────────────────────────────────

interface ProfileLink {
  key: string;
  icon: LucideIcon;
  /** The visible text, and the first half of the accessible name. */
  label: string;
  /** Spoken after the label, so twenty "LinkedIn" links on a site are still distinguishable. */
  spoken: string;
  href: string;
  /** Opens in a new tab, and says so. `mailto:`/`tel:` hand off to an application instead. */
  external: boolean;
}

/**
 * Turn a stored identity value into a URL.
 *
 * ⚠ EDITORS PASTE BOTH SHAPES. An ORCID field holds "0000-0002-1825-0097" about half the time and
 * "https://orcid.org/0000-0002-1825-0097" the other half; the same is true of every field here. A link
 * built by concatenating a prefix onto whatever the column holds produces
 * `https://orcid.org/https://orcid.org/…`, which resolves to nothing — the identical failure
 * lib/citation.ts normalises DOIs to avoid.
 */
function profileUrl(raw: string | null, build: (handle: string) => string): string | null {
  const value = raw?.trim() ?? "";
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return safeExternalHref(value);
  // A leading slash is what a half-pasted path looks like; stripping it keeps the built URL clean.
  const handle = value.replace(/^\/+/, "");
  // Only a URL that parses as http(s) is ever drawn as a link (lib/safe-href.ts).
  return handle.length > 0 ? safeExternalHref(build(handle)) : null;
}

/** A website field that may or may not carry its scheme. Bare hosts are assumed to be https. */
function websiteUrl(raw: string | null): string | null {
  const value = raw?.trim() ?? "";
  if (!value) return null;
  return safeExternalHref(/^https?:\/\//i.test(value) ? value : `https://${value.replace(/^\/+/, "")}`);
}

/** The visible text for a URL: the host and path, without the scheme nobody reads. */
function shortUrl(url: string): string {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

function profileLinks(person: PersonRecord, strings: Messages["people"]["person"]): ProfileLink[] {
  const named = { name: person.name };
  const links: ProfileLink[] = [];
  const email = person.email?.trim() ?? "";
  const phone = person.phone?.trim() ?? "";

  if (email) {
    links.push({
      key: "email",
      icon: Mail,
      label: email,
      spoken: fill(strings.email, named),
      href: `mailto:${email}`,
      external: false
    });
  }

  if (phone) {
    links.push({
      key: "phone",
      icon: Phone,
      label: phone,
      spoken: fill(strings.phone, named),
      // The dialable form strips everything a keypad cannot send while the LABEL keeps the spacing the
      // editor typed, which is what makes a number readable.
      href: `tel:${phone.replace(/[^\d+]/g, "")}`,
      external: false
    });
  }

  const website = websiteUrl(person.website);
  if (website) {
    links.push({
      key: "website",
      icon: Globe,
      label: shortUrl(website),
      spoken: fill(strings.website, named),
      href: website,
      external: true
    });
  }

  const linkedin = profileUrl(person.linkedin, (handle) => `https://www.linkedin.com/in/${handle}`);
  if (linkedin) {
    links.push({
      key: "linkedin",
      icon: Linkedin,
      label: "LinkedIn",
      spoken: fill(strings.linkedin, named),
      href: linkedin,
      external: true
    });
  }

  const scholar = profileUrl(
    person.googleScholar,
    (handle) => `https://scholar.google.com/citations?user=${encodeURIComponent(handle)}`
  );
  if (scholar) {
    links.push({
      key: "scholar",
      icon: GraduationCap,
      label: "Google Scholar",
      spoken: fill(strings.scholar, named),
      href: scholar,
      external: true
    });
  }

  const orcid = profileUrl(person.orcid, (handle) => `https://orcid.org/${handle}`);
  if (orcid) {
    links.push({
      key: "orcid",
      icon: Fingerprint,
      // The identifier itself is the label: an ORCID is quoted in grant applications, so the number is
      // the useful thing on the page rather than the word "ORCID".
      label: `ORCID ${shortUrl(orcid).replace(/^orcid\.org\//i, "")}`,
      spoken: fill(strings.orcid, named),
      href: orcid,
      external: true
    });
  }

  const github = profileUrl(person.github, (handle) => `https://github.com/${handle}`);
  if (github) {
    links.push({
      key: "github",
      icon: Github,
      label: "GitHub",
      spoken: fill(strings.github, named),
      href: github,
      external: true
    });
  }

  return links;
}

// ─────────────────────────────────────────────────────────────────────────────
// Metadata
// ─────────────────────────────────────────────────────────────────────────────

/** The one-line summary used for the meta description and the JSON-LD. */
function personSummary(
  person: Pick<PersonRecord, "name" | "designation" | "department" | "bio"> & { bioRich: unknown }
): string {
  // Who they are, as a truthful sentence from what the record holds. A card with no description is a
  // card most platforms render as a bare grey rectangle. Nothing is shortened here — `pageMetadata`
  // cuts the finished description at 160 characters (lib/seo.ts), which is one cut in one place rather
  // than two that have to agree about where a sentence ends.
  const role = [person.designation, person.department].filter(Boolean).join(", ");
  // One full stop, never two: "Asst. Prof." and "Ramesh K." already end in one.
  const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);
  const lead = sentence(role ? `${person.name} — ${role}` : person.name);

  const bio =
    person.bio?.trim() || richTextExcerpt(parseRichText(person.bioRich), 200) || "";
  if (!bio) return lead;

  // ⚠ THE BIOGRAPHY ALONE USED TO BE THE WHOLE DESCRIPTION, and a short one ("Research Scholar") made
  // a search snippet that never said whose page it was — five live profiles were under 50 characters.
  // So the name and role lead, unless the biography already names the person (it then introduces them
  // itself) or IS the role (repeating it would say it twice).
  // Matched without case and without a leading honorific: "Dr. Priya Sharma" is named by a biography
  // that begins "Priya Sharma is…", and repeating the name would only spend the 160 characters sooner.
  const bareName = person.name
    // "Prof. X", "Prof X", the live data's "Prof.X", and stacked titles ("Prof. Dr. X") alike.
    .replace(/^((prof|dr|mr|mrs|ms|shri|sri|smt|kumari)(\.\s*|\s+))+/i, "")
    .trim();
  // As a WHOLE name: a plain substring test let "Ram" match "programme" and "Uma" match "human", which
  // dropped the lead and left a snippet that never said whose page it was.
  if (bareName && containsWholeName(bio, bareName)) return bio;
  if (lead.toLowerCase().includes(bio.toLowerCase().replace(/\.$/, ""))) return lead;
  return `${lead} ${bio}`;
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const person = await loadPerson(slug);

  if (!person) {
    // Not `notFound()`: this function only produces `<head>`, and throwing here would replace the
    // page's own 404 with a metadata error. `noIndex` keeps a mistyped or retired profile out of the
    // index while the page below renders the real not-found.
    return pageMetadata({
      title: getMessages().people.person.notFound,
      description: getMessages().people.person.notFoundText,
      path: `/people/${slug}`,
      noIndex: true
    });
  }

  const words = await personWords(person, getRequestLocale());
  const bioTranslated = person.bio?.trim() ? words.plain.translated : words.rich.translated;
  const summary =
    words.role.translated && bioTranslated
      ? { ...words.role.value, bio: words.plain.value, bioRich: words.rich.value.body }
      : person;

  return pageMetadata({
    title: person.name,
    description: personSummary(summary),
    path: `/people/${person.slug}`,
    recordInLanguage: hasTranslatableFields(person, RECORD_FIELDS.person) && words.role.translated,
    image: person.photo,
    type: "profile",
    keywords: words.interests.value
  });
}

// ─────────────────────────────────────────────────────────────────────────────

export default async function PersonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const person = await loadPerson(slug);
  if (!person) notFound();

  const authored = db.orm.public.Publication.where(liveStatusWhere()).where((publication) =>
    publication.authors.some({ personId: person.id })
  );
  const memberOf = db.orm.public.Project.where(liveStatusWhere()).where((project) =>
    project.members.some({ personId: person.id })
  );
  const spokeAt = db.orm.public.CoeEvent.where(liveStatusWhere()).where((event) =>
    event.speakers.some({ personId: person.id })
  );

  const [
    branding,
    publications,
    publicationCount,
    projectRows,
    projectCount,
    events,
    eventCount
  ] = await Promise.all([
    getSettingCached("branding"),
    authored
      // Newest first, by year and then month as on /publications, with a TOTAL order: `id` last so two
      // papers from the same date with the same title cannot swap places between requests.
      .orderBy([
        (publication) => publication.year.desc(),
        (publication) => publication.month.desc({ nulls: "last" }),
        (publication) => publication.title.asc(),
        (publication) => publication.id.asc()
      ])
      .limit(PUBLICATION_CAP)
      .with(publicationSelect)
      .all(),
    authored.aggregate((publications) => ({ n: publications.count() })).then(({ n }) => n),
    memberOf
      // `nulls: "last"` is load-bearing: Postgres sorts NULLs FIRST on a DESC order, so a project with
      // no start date would otherwise lead the list.
      .orderBy([
        (project) => project.sortOrder.asc(),
        (project) => project.startedOn.desc({ nulls: "last" }),
        (project) => project.title.asc(),
        (project) => project.id.asc()
      ])
      .limit(PROJECT_CAP)
      .select(
        "id",
        "slug",
        "title",
        "tagline",
        "summary",
        "startedOn",
        "endedOn",
        // The cover's id and its per-screen framing. `coverId` as well as the joined row because
        // `pictureFromMap` looks the base photograph up by id like any other (lib/media/framing.ts);
        // without `coverScreens` a framed project would draw unframed on this page alone.
        "coverId",
        "coverScreens"
      )
      .include("cover", (cover) => cover.with(MEDIA_IMAGE))
      .include("researchArea", (area) =>
        area.select("title", "summary", "coverId", "coverScreens").include("cover", (cover) => cover.with(MEDIA_IMAGE))
      )
      .include("media", (media) =>
        media
          .where((row) => row.asset.some({ kind: "IMAGE", deletedAt: null }))
          .orderBy([(row) => row.position.asc(), (row) => row.assetId.asc()])
          .limit(1)
          .select("assetId", "assetScreens")
          .include("asset", (asset) => asset.with(MEDIA_IMAGE))
      )
      .include("members", (members) => members.where({ personId: person.id }).select("role"))
      .all(),
    memberOf.aggregate((projects) => ({ n: projects.count() })).then(({ n }) => n),
    spokeAt
      .orderBy([(event) => event.startsAt.desc(), (event) => event.id.asc()])
      .limit(EVENT_CAP)
      .select("id", "slug", "title", "startsAt", "venue")
      .include("speakers", (speakers) => speakers.where({ personId: person.id }).select("role"))
      .all(),
    spokeAt.aggregate((events) => ({ n: events.count() })).then(({ n }) => n)
  ]);

  /**
   * The alternate photographs the project covers' framings name.
   *
   * The framing lives in a JSONB column, so its ids cannot be joined through the `cover` relation. Called
   * unconditionally because it costs NO query when nothing is framed, which is nearly always — guarding
   * it per project is how one project ends up guarded wrongly (lib/media/framing.ts).
   *
   * The cast is deliberate: `JsonValue` carries no shape, the studio's route validates the value
   * with `screenFramingField()` on the way in, and the resolver reads every bucket defensively.
   */
  const projects = projectRows.map((row) => coverOr(row, galleryCover(row.media), row.researchArea));
  const projectFramings = projects.map(
    (project) => (project.coverScreens ?? null) as unknown as ScreenFraming | null
  );
  const projectFramingMedia = await framingAssets(...projectFramings);

  /**
   * The same thing for the PORTRAIT, which is the largest this photograph is drawn anywhere on the site.
   *
   * A separate call rather than one merged with the projects above: the two maps are read by different
   * pictures, and both cost nothing when nothing is framed (lib/media/framing.ts). The cast carries the
   * same reasoning as the one above it.
   */
  const photoFraming = (person.photoScreens ?? null) as unknown as ScreenFraming | null;
  const photoFramingMedia = await framingAssets(photoFraming);
  const photoPicture = pictureFromMap(
    person.photoId,
    photoFraming,
    withBaseAsset(photoFramingMedia, person.photoId, person.photo)
  );

  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.people.person;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const record = voiceOf(locale, true);
  const opensInNewTab = messages.chrome.opensInNewTab;
  const eventDay = dateFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: CENTRE_TIME_ZONE
  });
  const areaRows = projects.map((project) => ({ title: project.researchArea?.title ?? "", summary: null }));
  const roleRows = projects.map((project) => ({ role: project.members[0]?.role?.trim() ?? "" }));
  const talkRoleRows = events.map((event) => ({ role: event.speakers[0]?.role?.trim() ?? "" }));
  const [words, projectText, areaText, roleText, talkTitles, talkRoles, projectPictures, projectAlternates] = await Promise.all([
    personWords(person, locale),
    translateRecords(locale, projects, RECORD_FIELDS.project),
    translateRecords(locale, areaRows, RECORD_FIELDS.researchArea),
    translateRecords(locale, roleRows, RECORD_FIELDS.projectMember),
    translateRecords(locale, events, ["title"]),
    translateRecords(locale, talkRoleRows, RECORD_FIELDS.eventSpeaker),
    loadTranslations(locale, pictureSources(projects.map((project) => project.cover))),
    picturesIn(locale, projectFramingMedia)
  ]);
  const designation = words.role.value.designation;
  const department = words.role.value.department;
  const personVoice = voiceOf(locale, !words.role.translated);
  const richBio = !isEmptyRichText(parseRichText(person.bioRich));
  const hasBio = richBio || Boolean(person.bio?.trim());
  const bioVoice = voiceOf(locale, !(richBio ? words.rich.translated : words.plain.translated));
  const publicationsHref = localizeHref(`/publications?author=${encodeURIComponent(person.slug)}`, locale);
  const links = profileLinks(person, text);
  const tenure = personTenure(person, messages.shared.personCard);
  const interests = words.interests.value;
  const interestsVoice = voiceOf(locale, !words.interests.translated);
  const trail = [
    { name: messages.common.home, href: "/" },
    { name: messages.people.title, href: "/people" },
    { name: person.name, href: `/people/${person.slug}` }
  ];

  /**
   * Person JSON-LD.
   *
   * `sameAs` is the list of external profiles — the property that lets a search engine connect this
   * page to an ORCID record rather than guessing from a name. `serializeJsonLd` (never
   * `JSON.stringify`) because a biography containing `</script>` would otherwise close the element
   * early and everything after it would be parsed as HTML (lib/seo.ts).
   */
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    ...(person.designation ? { jobTitle: person.designation } : {}),
    /*
     * ⚠ THE DEPARTMENT GOES IN WHOLE HERE, AND NOTHING MAY EVER TRUNCATE IT. Every card and credit on
     * the site now shortens this column, because it is free text and the Centre's canonical spelling of
     * its own name runs to 199 characters (components/site/PersonCard.tsx). Structured data is the one
     * place with no layout to protect: it is read by a machine that is trying to match this person to
     * an organisation, and an `Organization.name` ending in an ellipsis matches nothing — worse, it
     * publishes a name the Centre does not have. `description` above is a summary and is cut; this is
     * an identifier and is not.
     */
    ...(person.department ? { department: { "@type": "Organization", name: person.department } } : {}),
    worksFor: {
      "@type": "ResearchOrganization",
      name: branding.siteName,
      url: absoluteUrl("/")
    },
    url: absoluteUrl(`/people/${person.slug}`),
    ...(ogImageUrl(person.photo) ? { image: ogImageUrl(person.photo) } : {}),
    ...(person.email ? { email: `mailto:${person.email.trim()}` } : {}),
    ...(person.phone ? { telephone: person.phone.trim() } : {}),
    description: personSummary(person),
    ...(interests.length > 0 ? { knowsAbout: interests } : {}),
    ...(links.filter((link) => link.external).length > 0
      ? { sameAs: links.filter((link) => link.external).map((link) => link.href) }
      : {})
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      {/* Emitted once. `PageHero` would normally own both halves of the trail, but a profile leads with
          a portrait rather than a banner, so this page renders its own header (see below). */}
      <BreadcrumbJsonLd items={trail} />

      <section className="shell py-10 sm:py-14">
        <Breadcrumbs items={trail} className="mb-8" />

        <div className="grid gap-10 lg:grid-cols-[18rem_1fr] lg:gap-14">
          <div>
            {/* A portrait, so 4/5 rather than the 21/9 banner `PageHero` would give it. The space is
                reserved before the bytes arrive, so nothing below moves as the photograph loads. */}
            {person.photo ? (
              <MediaImage
                media={person.photo}
                /* One band — nobody framed this portrait — and `MediaImage` then takes the exact path it
                   took before the column existed, which is what every unframed portrait relies on. */
                picture={photoPicture}
                aspect="4 / 5"
                rounded="lg"
                priority
                sizes="(min-width: 1024px) 18rem, 100vw"
                alt={person.photo?.altText?.trim() ? undefined : fill(text.portrait, { name: person.name })}
                className="border border-line-200"
              />
            ) : (
              /*
               * ⚠ AN INITIALS PLATE, NOT `MediaImage`'S PLACEHOLDER, and the difference matters far
               * more here than on the card. That placeholder is a DIAGNOSTIC — it says "this asset has
               * no variants" or "no CDN is configured", which is exactly right for a photograph that
               * is MISSING. A person who simply has no portrait is not a fault to report, and at 18rem
               * wide the diagnostic is a grey rectangle the size of a real portrait.
               *
               * `PersonCard` already draws this plate; the helper is shared so the two cannot drift.
               * `aria-hidden` because the `<h1>` beside it carries the name — announcing the initials
               * as well would read it twice.
               */
              <div
                aria-hidden="true"
                style={{ aspectRatio: "4 / 5" }}
                className="flex items-center justify-center rounded-lg border border-line-200 bg-surface-100"
              >
                <span className="font-display text-6xl font-semibold tracking-tight text-purple-700/40">
                  {personInitials(person.name)}
                </span>
              </div>
            )}
          </div>

          <div className="min-w-0">
            <p className="eyebrow" lang={lang(`chrome.personKinds.singular.${person.kind}`)}>
              {messages.chrome.personKinds.singular[person.kind]}
            </p>
            <h1 className="display-title mt-3 text-balance text-4xl md:text-5xl">{person.name}</h1>

            {designation ? (
              <p className="mt-4 text-lg leading-relaxed text-ink-700" {...personVoice}>
                {designation}
              </p>
            ) : null}
            {/*
              ⚠ THE DEPARTMENT IS PRINTED HERE IN FULL, AND THIS IS THE ONLY PLACE ON THE SITE THAT
              DOES. Every card, credit and share card shortens it — it is free text, and the Centre's
              canonical spelling of its own name runs to 199 characters, naming the institute, the
              Office, the Ministry and the Government that fund it (components/site/PersonCard.tsx).
              None of that is padding: it is the placing an author writes under their name on a paper,
              and this is the page ABOUT this person, where a fact about them belongs whole. A profile
              that ended its own department in an ellipsis and offered nowhere to read the rest would
              be the one page on the site where the truncation had no way back.

              SO THE JOB HERE IS LAYOUT, NOT LENGTH. Three classes, each for one line of the three this
              can now run to:

                • `prose-measure` — the site's single reading measure (68ch, globals.css). The `1fr`
                  half of this hero's `[18rem_1fr]` grid is around 850px on a wide screen, which sets
                  16px text to roughly a hundred characters a line; this is the longest string on the
                  page and the one that would show it.
                • `leading-relaxed` — the leading every other paragraph on the site has. Default leading
                  is invisible on the single line this used to be and cramped on three.
                • `text-pretty` — a 199-character value otherwise ends on one orphaned word ("India").
                  Not `text-balance`: that is for headings, and browsers stop applying it past a handful
                  of lines (components/sections/HeroSection.tsx).
            */}
            {department ? (
              <p className="prose-measure mt-1 text-pretty text-base leading-relaxed text-ink-500" {...personVoice}>
                {department}
              </p>
            ) : null}
            {tenure ? (
              <p className="mt-3 text-sm tabular-nums text-ink-500">
                {/* An alumnus reads as a closed range; a current member shows no end date, which is
                    the schema's own convention for `endedOn` (prisma/contract.prisma). */}
                {tenure}
              </p>
            ) : null}

            {links.length > 0 ? (
              <ul
                aria-label={fill(text.contacts, { name: person.name })}
                className="mt-8 flex flex-wrap gap-x-6 gap-y-3"
              >
                {links.map((link) => {
                  const Icon = link.icon;
                  return (
                    <li key={link.key}>
                      {/*
                        `rel="me noopener"` on every one: `me` is the identity claim an ORCID or a
                        Mastodon profile reads back to verify that this page and that account are the
                        same person, and `noopener` denies the destination a handle on this window. It
                        is inert on `mailto:`/`tel:`, which is cheaper than a conditional that could
                        drop it from an http link by mistake.
                      */}
                      <a
                        href={link.href}
                        rel="me noopener"
                        {...(link.external ? { target: "_blank" } : {})}
                        className="inline-flex items-center gap-2 rounded text-sm font-medium text-purple-700 transition-colors hover:text-purple-800"
                      >
                        <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                        <span className="break-all">{link.label}</span>
                        <span className="sr-only">
                          {" "}
                          — <span lang={lang(`people.person.${link.key}` as MessageKey)}>{link.spoken}</span>
                          {link.external ? <span lang={lang("chrome.opensInNewTab")}> {opensInNewTab}</span> : null}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </div>
      </section>

      <div className="shell flex flex-col gap-20 pb-24 sm:gap-24 sm:pb-32">
        {/* ── Biography ─────────────────────────────────────────────────────── */}
        {hasBio ? (
        <Reveal as="section">
          <SectionHeading title={<span lang={lang("people.person.biography")}>{text.biography}</span>} level={2} />
          <div className="mt-8" {...bioVoice}>
            <ProseArticle
              locale={locale}
              value={words.rich.value.body}
              // The plain `bio` column is the fallback for a profile written before the rich editor, and
              // for one imported from a spreadsheet. Blank lines become paragraphs; nothing is
              // interpreted as markup.
              fallback={
                words.plain.value ? (
                  <div className="prose-measure text-base leading-7 text-ink-700">
                    {words.plain.value
                      .split(/\n{2,}/)
                      .map((paragraph) => paragraph.trim())
                      .filter((paragraph) => paragraph.length > 0)
                      .map((paragraph, index) => (
                        <p key={index} className="mt-5 first:mt-0">
                          {paragraph}
                        </p>
                      ))}
                  </div>
                ) : null
              }
            />
          </div>
        </Reveal>
        ) : null}

        {/* ── Research interests ────────────────────────────────────────────── */}
        {interests.length > 0 ? (
          <Reveal as="section">
            <SectionHeading title={<span lang={lang("people.person.interests")}>{text.interests}</span>} level={2} />
            {/* No `max`: this is the page the cards' "+N more" chip links to, so it must be the whole
                list. A second truncation here would be a dead end. */}
            <div {...interestsVoice}>
              <TagList tags={interests} label={text.interests} className="mt-8" />
            </div>
          </Reveal>
        ) : null}

        {/* ── Publications ──────────────────────────────────────────────────── */}
        {publications.length > 0 ? (
          <Reveal as="section">
            <SectionHeading
              title={<span lang={lang("people.person.publications")}>{text.publications}</span>}
              level={2}
              description={
                <span lang={lang("people.person.publicationsCount")}>
                  {plural(locale, text.publicationsCount, publicationCount, {
                    count: formatCount(locale, publicationCount),
                    name: person.name
                  })}
                </span>
              }
              link={{
                href: publicationsHref,
                label: plural(locale, text.publicationsAll, publicationCount)
              }}
            />

            <ul className="mt-8 divide-y divide-line-200 border-t border-line-200">
              {publications.map((publication) => {
                const venue = publicationDisplayVenue(publication);
                const doi = doiUrl(publication.doi);
                const external = doi ?? safeExternalHref(publication.url);

                return (
                  <li key={publication.id} className="py-5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <Badge size="sm">
                        <span lang={lang(`publications.kinds.${publication.kind}`)}>{messages.publications.kinds[publication.kind]}</span>
                      </Badge>
                      <span className="text-xs tabular-nums text-ink-500">{publication.year}</span>
                    </div>

                    <h3 className="mt-2">
                      <Link
                        href={localizeHref(`/publications/${publication.slug}`, locale)}
                        className="display-title text-balance text-base leading-snug transition-colors hover:text-purple-700"
                      >
                        <span {...record}>{publication.title}</span>
                      </Link>
                    </h3>

                    {/* The authoritative author line, exactly as printed. Never rebuilt from the linked
                        people: `PublicationAuthor` holds only the Centre's own authors, so deriving the
                        line from it would drop every external co-author. */}
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-700" {...record}>
                      {publication.authorLine}
                    </p>

                    {venue ? (
                      <p className="mt-1 text-sm text-ink-500" {...record}>
                        {venue}
                      </p>
                    ) : null}

                    {external ? (
                      <p className="mt-2">
                        <a
                          href={external}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-purple-700 transition-colors hover:text-purple-800"
                        >
                          <ExternalLink aria-hidden="true" className="h-4 w-4" />
                          <span lang={doi ? undefined : lang("people.person.view")}>{doi ? "DOI" : text.view}</span>
                          <span className="sr-only">
                            {" "}
                            <span lang={lang("people.person.viewFor")}>{fill(text.viewFor, { title: publication.title })}</span>
                            <span lang={lang("chrome.opensInNewTab")}> {opensInNewTab}</span>
                          </span>
                        </a>
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            {publicationCount > publications.length ? (
              // The cap, stated (contract §1.6). The heading's link is where the rest are.
              <p className="mt-6 text-sm text-ink-500">
                <span lang={lang("people.person.publicationsShown")}>
                  {fill(text.publicationsShown, {
                    shown: formatCount(locale, publications.length),
                    count: formatCount(locale, publicationCount)
                  })}
                </span>{" "}
                <Link href={publicationsHref} className="font-medium text-purple-700 hover:text-purple-800" lang={lang("people.person.publicationsEvery")}>
                  {fill(text.publicationsEvery, { name: person.name })}
                </Link>
              </p>
            ) : null}
          </Reveal>
        ) : null}

        {/* ── Projects ──────────────────────────────────────────────────────── */}
        {projects.length > 0 ? (
          <Reveal as="section">
            <SectionHeading
              title={<span lang={lang("people.person.projects")}>{text.projects}</span>}
              level={2}
              description={
                <span lang={lang("people.person.projectsCount")}>
                  {plural(locale, text.projectsCount, projectCount, {
                    count: formatCount(locale, projectCount),
                    name: person.name
                  })}
                </span>
              }
            />

            <div className="mt-8">
              <CardGrid columns={3}>
                {projects.map((project, index) => {
                  const from = project.startedOn ? project.startedOn.getUTCFullYear() : null;
                  const to = project.endedOn ? project.endedOn.getUTCFullYear() : null;
                  // UTC, for the reason set out in `personTenure`: a local year turns a January date
                  // into the previous year for any reader west of the Centre.
                  const years =
                    from !== null ? (to !== null && to !== from ? `${from}–${to}` : `${from}`) : null;
                  const projectRow = projectText[index];
                  const areaRow = areaText[index];
                  const roleRow = roleText[index];
                  const projectVoice = voiceOf(locale, projectRow ? !projectRow.translated : false);
                  const areaVoice = voiceOf(locale, areaRow ? !areaRow.translated : false);
                  const roleVoice = voiceOf(locale, roleRow ? !roleRow.translated : false);
                  const tagline = projectRow?.value.tagline ?? project.tagline;
                  const summary = projectRow?.value.summary ?? project.summary;
                  const role = roleRow?.value.role?.trim() || project.members[0]?.role?.trim() || "";

                  return (
                    <EntityCard
                      key={project.id}
                      href={localizeHref(`/projects/${project.slug}`, locale)}
                      media={pictureIn(projectPictures, project.cover)}
                      /* A bucket naming a photograph the map does not hold INHERITS rather than blanking
                         the cover — the rule `pictureFromMap` owns so no call site writes its own
                         `assetOf`. Nothing framed resolves to one band, which `MediaImage` ignores. */
                      picture={pictureFromMap(
                        project.coverId,
                        projectFramings[index],
                        withBaseAsset(projectAlternates, project.coverId, pictureIn(projectPictures, project.cover))
                      )}
                      title={<span {...projectVoice}>{projectRow?.value.title ?? project.title}</span>}
                      eyebrow={project.researchArea?.title ? <span {...areaVoice}>{areaRow?.value.title ?? project.researchArea.title}</span> : undefined}
                      // Truncated on the SERVER: a CSS line clamp hides text from sighted readers while
                      // leaving it in the accessibility tree, so the two disagree about what the card
                      // says.
                      description={
                        tagline?.trim() ? (
                          <span {...projectVoice}>{tagline}</span>
                        ) : summary?.trim() ? (
                          <span {...projectVoice}>{truncateWords(summary, 140)}</span>
                        ) : undefined
                      }
                      meta={
                        role || years ? (
                          <>
                            {role ? <span {...roleVoice}>{role}</span> : null}
                            {role && years ? <span aria-hidden="true"> · </span> : null}
                            {years ? <span className="tabular-nums">{years}</span> : null}
                          </>
                        ) : undefined
                      }
                      headingLevel={3}
                    />
                  );
                })}
              </CardGrid>
            </div>

            {projectCount > projects.length ? (
              <p className="mt-6 text-sm text-ink-500">
                <span lang={lang("people.person.projectsShown")}>
                  {fill(text.projectsShown, {
                    shown: formatCount(locale, projects.length),
                    count: formatCount(locale, projectCount)
                  })}
                </span>{" "}
                <Link
                  href={localizeHref("/projects", locale)}
                  className="font-medium text-purple-700 hover:text-purple-800"
                  lang={lang("people.person.projectsEvery")}
                >
                  {text.projectsEvery}
                </Link>
              </p>
            ) : null}
          </Reveal>
        ) : null}

        {/* ── Speaking ──────────────────────────────────────────────────────── */}
        {events.length > 0 ? (
          <Reveal as="section">
            <SectionHeading
              title={<span lang={lang("people.person.talks")}>{text.talks}</span>}
              level={2}
              description={<span lang={lang("people.person.talksText")}>{fill(text.talksText, { name: person.name })}</span>}
            />

            <ul className="mt-8 divide-y divide-line-200 border-t border-line-200">
              {events.map((event, index) => {
                // The `where` on the relation narrowed this to THIS person's row, so the first entry is
                // their role. It may be absent, which is why it is not rendered as an empty chip.
                const role = talkRoles[index]?.value.role ?? "";
                const roleVoice = voiceOf(locale, !(talkRoles[index]?.translated ?? true));
                const title = talkTitles[index];
                const titleVoice = voiceOf(locale, !(title?.translated ?? true));

                return (
                  <li key={event.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-4">
                    <span className="inline-flex items-center gap-1.5 text-sm tabular-nums text-ink-500">
                      <CalendarDays aria-hidden="true" className="h-4 w-4" />
                      {/* Formatted in the Centre's timezone by the one module that owns that decision
                          (components/site/EventDateBlock.tsx), so this page and /events cannot print
                          two different dates for one event. */}
                      {eventDay.format(event.startsAt)}
                    </span>

                    <h3 className="min-w-0 flex-1 text-base">
                      <Link
                        href={localizeHref(`/events/${event.slug}`, locale)}
                        className="display-title text-balance text-base leading-snug transition-colors hover:text-purple-700"
                      >
                        <span {...titleVoice}>{title?.value.title ?? event.title}</span>
                      </Link>
                      {role ? (
                        <span className="ml-2 text-sm font-normal text-ink-500" {...roleVoice}>
                          {role}
                        </span>
                      ) : null}
                    </h3>

                    {event.venue ? (
                      <span className="text-sm text-ink-500" {...record}>
                        {event.venue}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            {eventCount > events.length ? (
              <p className="mt-6 text-sm text-ink-500">
                <span lang={lang("people.person.talksShown")}>
                  {fill(text.talksShown, {
                    shown: formatCount(locale, events.length),
                    count: formatCount(locale, eventCount)
                  })}
                </span>
              </p>
            ) : null}
          </Reveal>
        ) : null}

      </div>
    </>
  );
}

/** Whether `text` contains `name` as a whole name, not inside a longer word, ignoring case. */
function containsWholeName(text: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu").test(text);
}
