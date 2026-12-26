/**
 * SectionRenderer — the dispatcher. Every page built out of `PageSection` rows comes through here.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A BAD PAYLOAD MUST NOT TAKE THE PAGE DOWN, AND MUST NOT LEAVE A HOLE.
 *
 * `PageSection.data` is a JSON column. It is validated on write, but a payload can still arrive here
 * broken: a hand-edited row, a restored revision from an older schema, a migration that ran halfway,
 * a deployment rolled back to code that predates a field. Two failure modes, one answer:
 *
 *   1. **The payload does not parse.** Every field in lib/sections/schema.ts carries a default, so
 *      this means something genuinely wrong rather than merely old. In development the block renders
 *      as an outlined card naming the section, its type, its id and the validation message — which
 *      lib/sections/schema.ts has already written as a sentence naming the offending field, so the
 *      editor who broke it can see precisely what. In production it renders NOTHING and logs
 *      server-side: a visitor cannot act on a validation message and should not be shown one.
 *
 *   2. **The type is one this deployment has never heard of** — a row written by a NEWER deployment,
 *      seen after a rollback. Handled identically. A CMS whose renderer throws on an unrecognised
 *      block cannot be rolled back, which turns every bad release into a forward-only emergency.
 *
 * Note the deliberate asymmetry with a block that is merely EMPTY. An empty block states its
 * emptiness on screen (contract §1.6, and rule 4 of lib/sections/schema.ts); a block that is BROKEN
 * says nothing to a visitor, because "this part of the page is misconfigured" is a message for the
 * Centre and not for a reader who came to look at the research.
 *
 * THE MAP IS `{ [K in SectionType]: Renderer<K> }` AND THAT IS THE POINT. Adding a value to the
 * Prisma enum is a compile error here until a renderer exists for it, and wiring a type to the wrong
 * renderer is a compile error too, because each entry is checked against ITS OWN payload and row
 * types. That is the same guarantee `SECTION_SCHEMAS` gives for schemas and `SECTION_REGISTRY` gives
 * for palette entries. A `switch` with a `default` would have compiled happily and shipped a gap.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * NO RENDERER QUERIES. `lib/sections/resolve.ts` fetches every row a page needs in ONE batched pass,
 * and the `EXTRAS` table below is the only place that knows which map in that result belongs to which
 * block type. A renderer receives plain rows and stays pure and testable.
 *
 * IT IS ASYNC, FOR EXACTLY ONE REASON: the contact form's details column comes from the `contact`
 * settings group, and the form is a Client Component that cannot read `server-only` code. The read is
 * `cache()`-deduplicated and is skipped entirely unless the page actually holds a CONTACT_FORM block.
 *
 * A SERVER COMPONENT. It holds no state and no handlers, so the dispatch, the parsing and the error
 * handling all stay on the server; the individual renderers that need the browser carry their own
 * `"use client"`. `console.error` below therefore lands in the server log, where an operator will
 * look for it.
 */

import { Fragment, type ReactNode } from "react";
import type { SectionType } from "@/lib/enums";
import type { PageSection } from "@/lib/models";

import { sectionAnchor } from "@/lib/sections/anchor";
import { CINEMATIC_STORY_KEY, islandsFor, type IslandKey } from "@/lib/sections/block-islands";
import { sectionLabel } from "@/lib/sections/registry";
import {
  galleryRowsFor,
  showcaseFor,
  type AlbumRow,
  type CraftRow,
  type EventRow,
  type FileRow,
  type GalleryImageRow,
  type PartnerRow,
  type PersonRow,
  type PostRow,
  type ProjectRow,
  type PublicationRow,
  type ResearchAreaRow,
  type ResolvedSectionData
} from "@/lib/sections/resolve";
import { parseSectionData, type SectionPayloads } from "@/lib/sections/schema";
import { getSettingCached } from "@/lib/settings/service";
import { getFrameLocale, getRequestLocale } from "@/lib/i18n/request";
import { localizedBlocks } from "@/lib/i18n/section-render";
import { DEFAULT_LOCALE, isRtl, type Locale } from "@/lib/i18n/locales";
import { messagesFor } from "@/lib/i18n/messages";
import type { ContactSettings } from "@/lib/settings/schema";

import { EnglishNotice } from "@/components/site/EnglishNotice";
import { ActionStepsSection } from "@/components/sections/ActionStepsSection";
import { CraftExplorerSection } from "@/components/sections/CraftExplorerSection";
import { CtaSection } from "@/components/sections/CtaSection";
import { DocumentEmbedSection } from "@/components/sections/DocumentEmbedSection";
import { DownloadsSection } from "@/components/sections/DownloadsSection";
import { EmbedSection } from "@/components/sections/EmbedSection";
import { EventShowcaseSection } from "@/components/sections/EventShowcaseSection";
import { FaqSection } from "@/components/sections/FaqSection";
import { FeatureGridSection } from "@/components/sections/FeatureGridSection";
import { GallerySection } from "@/components/sections/GallerySection";
import { HeroSection } from "@/components/sections/HeroSection";
// The three block types that are Client Components come through `client-sections.tsx`, where
// `next/dynamic` code-splits them: a page without a contact form no longer downloads the contact form.
// The blocks' own interactive pieces are split the same way, in `lazy-islands.tsx`. The hero is static on
// purpose — it is the top of the page and should hydrate first.
import {
  ContactFormSection,
  FormEmbedSection,
  MapSection
} from "@/components/sections/client-sections";
import { PreloadIslands } from "@/components/sections/lazy-islands";
import { HorizontalRailSection } from "@/components/sections/HorizontalRailSection";
import { LinkGridSection } from "@/components/sections/LinkGridSection";
import { ParallaxBannerSection } from "@/components/sections/ParallaxBannerSection";
import { PlatformPillarsSection } from "@/components/sections/PlatformPillarsSection";
import { IndiaMapSection } from "@/components/sections/IndiaMapSection";
import { ProcessStepsSection } from "@/components/sections/ProcessStepsSection";
import { StoryScrollSection } from "@/components/sections/StoryScrollSection";
import { MediaSplitSection } from "@/components/sections/MediaSplitSection";
import { NewsShowcaseSection } from "@/components/sections/NewsShowcaseSection";
import { PartnerLogosSection } from "@/components/sections/PartnerLogosSection";
import { PeopleShowcaseSection } from "@/components/sections/PeopleShowcaseSection";
import { ProjectShowcaseSection } from "@/components/sections/ProjectShowcaseSection";
import { PublicationListSection } from "@/components/sections/PublicationListSection";
import { QuoteSection } from "@/components/sections/QuoteSection";
import { ResearchShowcaseSection } from "@/components/sections/ResearchShowcaseSection";
import { RichTextSection } from "@/components/sections/RichTextSection";
import { SpacerSection } from "@/components/sections/SpacerSection";
import { StatsSection } from "@/components/sections/StatsSection";
import { TimelineSection } from "@/components/sections/TimelineSection";

// ─────────────────────────────────────────────────────────────────────────────
// What each renderer is called with
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The row type each showcase block is handed.
 *
 * Keys are a SUBSET of `SectionType` deliberately: a block that renders only its own payload appears
 * nowhere here and is handed nothing extra.
 */
interface ShowcaseRowOf {
  RESEARCH_SHOWCASE: ResearchAreaRow;
  PROJECT_SHOWCASE: ProjectRow;
  PEOPLE_SHOWCASE: PersonRow;
  PUBLICATION_LIST: PublicationRow;
  NEWS_SHOWCASE: PostRow;
  EVENT_SHOWCASE: EventRow;
  PARTNER_LOGOS: PartnerRow;
  DOWNLOADS: FileRow;
  CRAFT_EXPLORER: CraftRow;
}

/** How many rows matched, and how many hand-picked ids no longer resolve. Every showcase gets both. */
interface ShowcaseCounts {
  total: number;
  droppedIds: number;
}

/**
 * The showcase blocks that are handed the whole batched read as well as their rows.
 *
 * ⚠ STATED IN THE TYPE RATHER THAN LEFT TO THE `EXTRAS` TABLE, because the prop is OPTIONAL on the
 * renderer and an optional prop that stops arriving fails silently: a craft card would go back to drawing
 * its cover unframed, on one surface, with nothing red anywhere. A record's per-screen framing names its
 * alternate photographs as ids in a JSONB column, so they reach the card through `resolved.media` and
 * nowhere else (`attachCraftFraming` in lib/sections/resolve.ts).
 */
type ShowcaseWithMedia = "CRAFT_EXPLORER" | "PARTNER_LOGOS";

/**
 * The props beyond `data` and `section`, per block type.
 *
 * Three shapes, because there are genuinely three kinds of block: one that pulls a list of records,
 * one that pulls named media assets out of `resolved.media`, and the gallery — the only block whose
 * manual ids can name rows in two different tables (see `galleryRowsFor`).
 */
type ExtraPropsOf<T extends SectionType> = T extends keyof ShowcaseRowOf
  ? { rows: ShowcaseRowOf[T][] } &
      ShowcaseCounts &
      (T extends ShowcaseWithMedia ? { resolved: ResolvedSectionData } : object)
  : T extends "GALLERY"
    ? // `resolved` for the same reason `ShowcaseWithMedia` states above: an album card can be framed per
      // screen size, and the alternate photographs a framing names reach it through `resolved.media` and
      // nowhere else (`attachAlbumFraming` in lib/sections/resolve.ts). Required, not optional, so it
      // cannot quietly stop arriving.
      { albums: AlbumRow[]; images: GalleryImageRow[]; resolved: ResolvedSectionData } & ShowcaseCounts
    : T extends "CONTACT_FORM"
      ? { contact: ContactSettings | null }
      : { resolved: ResolvedSectionData };

/**
 * The full call signature for one block type.
 *
 * A renderer may declare FEWER of these — most ignore `section`, several ignore `resolved` — and still
 * satisfy the map, because a function that asks for less than it is handed is assignable to one that
 * asks for more. What it may not do is ask for something else, which is the mistake this catches.
 */
export type SectionRenderProps<T extends SectionType> = {
  data: SectionPayloads[T];
  section: PageSection;
  /** The language the block is drawn in: the page's when the block is translated, English otherwise. */
  locale?: Locale;
} & ExtraPropsOf<T>;

type Renderer<T extends SectionType> = (props: SectionRenderProps<T>) => ReactNode;

/**
 * Every block type to the component that draws it.
 *
 * ⚠ Do NOT annotate this as `Record<SectionType, Renderer<SectionType>>`. That widens every entry's
 * payload and row types to the union of ALL of them and throws away the per-type check that
 * makes a mis-wired entry — HERO pointing at the stats renderer — a compile error.
 */
const RENDERERS: { [K in SectionType]: Renderer<K> } = {
  HERO: HeroSection,
  RICH_TEXT: RichTextSection,
  STATS: StatsSection,
  FEATURE_GRID: FeatureGridSection,
  RESEARCH_SHOWCASE: ResearchShowcaseSection,
  PROJECT_SHOWCASE: ProjectShowcaseSection,
  PEOPLE_SHOWCASE: PeopleShowcaseSection,
  PUBLICATION_LIST: PublicationListSection,
  NEWS_SHOWCASE: NewsShowcaseSection,
  EVENT_SHOWCASE: EventShowcaseSection,
  GALLERY: GallerySection,
  MEDIA_SPLIT: MediaSplitSection,
  TIMELINE: TimelineSection,
  PARTNER_LOGOS: PartnerLogosSection,
  QUOTE: QuoteSection,
  CTA: CtaSection,
  FAQ: FaqSection,
  CONTACT_FORM: ContactFormSection,
  MAP: MapSection,
  EMBED: EmbedSection,
  DOWNLOADS: DownloadsSection,
  CRAFT_EXPLORER: CraftExplorerSection,
  SPACER: SpacerSection,
  // None of the three appears in `EXTRAS` below: each renders only its own payload, so each is handed
  // `{ resolved }` and simply does not declare it.
  ACTION_STEPS: ActionStepsSection,
  FORM_EMBED: FormEmbedSection,
  LINK_GRID: LinkGridSection,
  /*
   * The narrative four. Each is handed `{ resolved }` like the three above, and each uses it — a
   * picture in one of these blocks may be an uploaded `MediaAsset` (resolved here, in the batched
   * read) or a slug from the bundled craft manifest (resolved from a compiled-in constant, with no
   * query at all). `components/sections/story/StoryPicture.tsx` owns that precedence so the four
   * renderers cannot disagree about it.
   */
  STORY_SCROLL: StoryScrollSection,
  PARALLAX_BANNER: ParallaxBannerSection,
  HORIZONTAL_RAIL: HorizontalRailSection,
  PROCESS_STEPS: ProcessStepsSection,
  // The platform's three fixed vignettes. All copy and geometry are code (see the schema's note),
  // so it renders only its own payload and is handed `{ resolved }` it does not declare.
  PLATFORM_PILLARS: PlatformPillarsSection,
  INDIA_MAP: IndiaMapSection,
  /*
   * One uploaded document, placed on the page. It is absent from `EXTRAS` below and takes the
   * fall-through `{ resolved }`, which is exactly right: like the hero's backdrop and the picture
   * beside a text block, its document is a `MediaAsset` named BY ID in the payload and keyed by ASSET
   * id in `resolved.media`, not a curated list keyed by block. `lib/sections/resolve.ts` is where that
   * id is collected into the batched read; the renderer states its own case when it resolves to
   * nothing, because an asset can be deleted after a payload has named it.
   */
  DOCUMENT_EMBED: DocumentEmbedSection
};

// ─────────────────────────────────────────────────────────────────────────────
// Which resolved map belongs to which block type
// ─────────────────────────────────────────────────────────────────────────────

interface ExtrasContext {
  sectionId: string;
  resolved: ResolvedSectionData;
  contact: ContactSettings | null;
  locale: Locale;
  /** The block's validated payload, as its renderer receives it. */
  data: unknown;
  home: boolean;
}

/**
 * The one place that knows a NEWS_SHOWCASE reads `resolved.news`.
 *
 * A table rather than a `switch` so the mapping is legible in one screen, and so a block type absent
 * from it visibly falls through to `resolved` — which is what the media-consuming blocks (hero, image
 * beside text, timeline, quote) want, because their assets are keyed by ASSET id and not by block.
 */
const EXTRAS: Partial<Record<SectionType, (context: ExtrasContext) => object>> = {
  // The hero is a client component, so it is handed its words rather than reading them; English needs none.
  // The story's words travel only with the hero that invites to it.
  HERO: ({ resolved, locale, data }) => {
    const page = isRtl(getFrameLocale()) ? { pageDir: "rtl" as const } : {};
    if (locale === DEFAULT_LOCALE) return { resolved, ...page };
    const messages = messagesFor(locale);
    const story = (data as Partial<SectionPayloads["HERO"]>).showStory ? { story: messages.home.story } : {};
    return { resolved, ...page, strings: { ...messages.shared.hero, sheets: messages.shared.sheets, ...story } };
  },
  STORY_SCROLL: ({ resolved, home }) => {
    const page = isRtl(getFrameLocale()) ? { pageDir: "rtl" as const } : {};
    return home ? { resolved, kolam: true, ...page } : { resolved, ...page };
  },
  // A server component, but this module is also the studio icon picker's, so its words are handed in.
  FEATURE_GRID: ({ resolved, locale }) =>
    locale === DEFAULT_LOCALE
      ? { resolved }
      : {
          resolved,
          readMore: messagesFor(locale).shared.blocks.readMore,
          fallbackHeading: messagesFor(locale).shared.blocks.fallbackHeadings.FEATURE_GRID
        },
  RESEARCH_SHOWCASE: ({ resolved, sectionId }) => showcaseFor(resolved.research, sectionId),
  PROJECT_SHOWCASE: ({ resolved, sectionId }) => showcaseFor(resolved.projects, sectionId),
  PEOPLE_SHOWCASE: ({ resolved, sectionId }) => showcaseFor(resolved.people, sectionId),
  PUBLICATION_LIST: ({ resolved, sectionId }) => showcaseFor(resolved.publications, sectionId),
  NEWS_SHOWCASE: ({ resolved, sectionId }) => showcaseFor(resolved.news, sectionId),
  EVENT_SHOWCASE: ({ resolved, sectionId }) => showcaseFor(resolved.events, sectionId),
  // The rows, plus the batched read the logos resolve their framing out of — see `ShowcaseWithMedia`
  // above. The ids in `Partner.logoScreens` join no relation, so `resolved.media` is the only way an
  // alternate mark reaches the wall (`attachPartnerFraming` in lib/sections/resolve.ts).
  PARTNER_LOGOS: ({ resolved, sectionId }) => ({
    ...showcaseFor(resolved.partners, sectionId),
    resolved
  }),
  DOWNLOADS: ({ resolved, sectionId }) => showcaseFor(resolved.files, sectionId),
  // The rows, plus the batched read the craft cards resolve their framing out of — see `ShowcaseWithMedia`
  // above. The ids in `Craft.coverScreens` join no relation, so `resolved.media` is the only way they
  // reach a card.
  CRAFT_EXPLORER: ({ resolved, sectionId }) => ({
    ...showcaseFor(resolved.crafts, sectionId),
    resolved
  }),
  // The rows, plus the batched read the album cards resolve their framing out of — see the GALLERY branch
  // of `ExtraPropsOf`. Handing the object over costs nothing; it is already built, and the rows still win.
  GALLERY: ({ resolved, sectionId }) => ({ ...galleryRowsFor(resolved, sectionId), resolved }),
  // Both are client components, handed their words. The Centre's contact details are settings with no
  // translation, so beside a translated form they are marked English.
  MAP: ({ locale }) => (locale === DEFAULT_LOCALE ? {} : { strings: messagesFor(locale).contact.map }),
  // `pageDir` is the address's, which an English form on a right-to-left page sits in too.
  CONTACT_FORM: ({ contact, locale }) => {
    const page = isRtl(getFrameLocale()) ? { pageDir: "rtl" as const } : {};
    return locale === DEFAULT_LOCALE
      ? { contact, ...page }
      : { contact, strings: messagesFor(locale).contact.form, locale, detailsLang: "en", ...page };
  }
};

/**
 * The props for one block, assembled.
 *
 * ⚠ THE RETURN IS DELIBERATELY LOOSE, and this is the single unchecked step in the file. `section.type`
 * is a union here, so nothing in the type system can tie "the extras built for this row" to "the
 * renderer looked up for this row" — the two are only correlated at runtime, through the same key.
 * The `RENDERERS` map above is what proves each renderer matches its own payload and rows; this
 * function is where we assert that the key used to reach both was the same key. Keep the assertion
 * here, in one place, rather than spreading `as` casts across every call site.
 */
type LooseProps = Record<string, unknown>;
type LooseRenderer = (props: LooseProps) => ReactNode;

// ─────────────────────────────────────────────────────────────────────────────
// Does anything on this page own the <h1>?
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Will one of these blocks actually RENDER the page's `<h1>`?
 *
 * ⚠ "A HERO BLOCK EXISTS" IS A DIFFERENT QUESTION, and answering that one instead is how pages shipped
 * with no `<h1>` at all. `HeroSection` draws its heading only when the headline has words in it — a
 * hero whose headline an editor cleared, or has not written yet, still draws its eyebrow, its
 * introduction, its buttons and its backdrop, and no heading. A hidden block draws nothing. A block
 * whose payload fails validation draws nothing in production (see `renderSection`). Each of those is a
 * page whose outline begins at level 2 and whose title exists only in the browser tab — which a
 * screen-reader user, who navigates by the outline, has no way to read at all.
 *
 * `HERO` is the ONLY type that can produce an `<h1>`, and that is enforced elsewhere rather than
 * assumed here: `SectionHeading` starts at level 2 and level 1 is deliberately absent from its union,
 * and `components/RichText.tsx` clamps an editor's level-1 heading down to an `<h2>`.
 *
 * The Zod parse runs twice for a hero — once here and once in `renderSection` — which is one pure
 * re-parse of one small payload per page, and cheaper than a second opinion about what a hero draws.
 *
 * A caller told `false` MUST supply the `<h1>` itself, from the page's own title. See
 * `app/(site)/page.tsx`, `app/(site)/[...slug]/page.tsx` and `app/(site)/about/page.tsx` — the three
 * routes that build a page out of blocks.
 */
export function sectionsOwnPageTitle(sections: readonly PageSection[]): boolean {
  return sections.some((section) => {
    if (!section.isVisible) return false;
    if (section.type !== "HERO") return false;
    const parsed = parseSectionData("HERO", section.data);
    return parsed.ok && parsed.data.headline.trim().length > 0;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// The component
// ─────────────────────────────────────────────────────────────────────────────

export interface SectionRendererProps {
  sections: readonly PageSection[];
  /** The batched read from `lib/sections/resolve.ts` for THESE sections. */
  resolved: ResolvedSectionData;
  skin?: SectionSkin;
  home?: boolean;
}

export interface SkinBlock {
  type: SectionType;
  section: PageSection;
  localized: unknown;
  english: boolean;
  resolved: ResolvedSectionData;
  locale: Locale;
  anchor: string | null;
  node: ReactNode;
}

export interface SkinnedBlock {
  type: SectionType;
  node: ReactNode;
}

export type SectionSkin = (blocks: readonly SkinBlock[]) => SkinnedBlock[];

const MIRRORED_IN_ENGLISH: ReadonlySet<SectionType> = new Set<SectionType>([
  "HERO",
  "STORY_SCROLL",
  "STATS",
  "PLATFORM_PILLARS",
  "PARALLAX_BANNER",
  "FEATURE_GRID",
  "RESEARCH_SHOWCASE",
  "PROJECT_SHOWCASE",
  "NEWS_SHOWCASE",
  "EVENT_SHOWCASE",
  "PARTNER_LOGOS",
  "CTA"
]);

function mirroredInEnglish(section: PageSection): boolean {
  if (MIRRORED_IN_ENGLISH.has(section.type)) return true;
  if (section.type !== "HORIZONTAL_RAIL") return false;
  const data = section.data as { presentation?: unknown } | null;
  return Boolean(data && typeof data === "object" && data.presentation === "arc");
}

export function blockFrame(block: SkinBlock): { lang?: "en"; dir?: "ltr"; "data-lang-frame"?: "" } {
  return block.english ? { lang: "en", dir: isRtl(getFrameLocale()) ? "ltr" : undefined, "data-lang-frame": "" } : {};
}

export function blockAnchor(block: SkinBlock): { id?: string; "data-anchor"?: "" } {
  return block.anchor ? { id: block.anchor, "data-anchor": "" } : {};
}

/**
 * The key a block's pieces are listed under. Read off the RAW `data`, like the anchor: it is only a hint
 * for what to fetch early, and a payload that fails validation renders its error state, which needs none.
 */
function islandKeyOf(section: PageSection): IslandKey {
  if (section.type === "STORY_SCROLL") {
    const data = section.data as { presentation?: unknown } | null;
    if (data && typeof data === "object" && data.presentation === "cinematic") return CINEMATIC_STORY_KEY;
  }
  return section.type;
}

export async function SectionRenderer({ sections, resolved, skin, home = false }: SectionRendererProps) {
  // Copied before sorting: `sections` is a prop, and sorting it in place would mutate the caller's
  // array. The query that produced it is already ordered; this makes the guarantee local rather than
  // distributed across every page that renders a page body.
  const ordered = [...sections].sort((a, b) => a.position - b.position);

  // Read once, and only when something on the page needs it. `getSettingCached` is `cache()`-wrapped,
  // so a layout that has already read the group pays nothing here.
  const needsContact = ordered.some(
    (section) => section.type === "CONTACT_FORM" && section.isVisible
  );
  const contact: ContactSettings | null = needsContact ? await getSettingCached("contact") : null;

  // The code-split pieces the visible blocks render, started together on a client-side navigation
  // (lib/sections/block-islands.ts). Rendered first so it runs before React reaches the first piece; it
  // renders nothing, and on a full page load it does nothing.
  const islands = islandsFor(ordered.filter((section) => section.isVisible).map(islandKeyOf));

  // Null on an English render, which therefore costs nothing extra. On a language page: one lookup for
  // the page, then each block whole in the language or whole in English (lib/i18n/section-render.ts).
  const pageLocale = getRequestLocale();
  const localized = await localizedBlocks(pageLocale, sections, resolved);
  // The address's language, which a block shown in English sits inside: on a right-to-left page it is
  // set left to right within its `lang="en"` frame.
  const frameLocale = getFrameLocale();
  const rtlFrame = isRtl(frameLocale);

  const prepared = ordered.flatMap((section): SkinBlock[] => {
    const plan = localized?.get(section.id);
    const blockLocale = plan?.translated ? pageLocale : DEFAULT_LOCALE;
    const blockResolved = plan?.resolved ?? resolved;
    const translated = renderSection(section, blockResolved, contact, home, plan?.data, blockLocale);
    if (translated === null) return [];
    const rendered =
      plan && !plan.translated ? (
        <div
          lang="en"
          dir={rtlFrame ? (mirroredInEnglish(section) ? "rtl" : "ltr") : undefined}
          data-lang-frame=""
          className="contents"
        >
          {translated}
        </div>
      ) : (
        translated
      );

    /**
     * A NAMED ANCHOR, so a menu entry can point at a passage rather than a page —
     * `/about#history` is exactly what the shipped default navigation does.
     *
     * Read off the RAW `data` (see lib/sections/anchor.ts): the anchor is addressing rather than
     * content, so it lives outside the validated payload and a block whose content failed
     * validation is still reachable by its anchor. A link that lands and a block that shows an
     * editor an error beats a link that goes nowhere.
     *
     * The wrapper is a plain `<div>` and NOT a `<section>`: every renderer already emits its own
     * `<section>` with its own vertical rhythm, and nesting one inside another would add a second
     * landmark to the accessibility tree for one visual band. `scroll-margin-top` comes from
     * globals.css's `[id][data-anchor]` rule, so the header clearance is not restated here.
     */
    const anchor = sectionAnchor(section.data);

    return [
      {
        type: section.type,
        section,
        localized: plan?.data,
        english: Boolean(plan && !plan.translated),
        resolved: blockResolved,
        locale: blockLocale,
        anchor,
        node: anchor ? (
          <div key={section.id} id={anchor} data-anchor="">
            {rendered}
          </div>
        ) : (
          <Fragment key={section.id}>{rendered}</Fragment>
        )
      }
    ];
  });
  const blocks: SkinnedBlock[] = skin ? skin(prepared) : prepared;

  /**
   * On a language page, the one line saying its text is partly or wholly English
   * (components/site/EnglishNotice.tsx): before the first block, or after it when that is a hero, which
   * must stay the first thing on the page to bleed to its top. Nothing on an English page.
   */
  const noticeAt = blocks[0]?.type === "HERO" ? 1 : 0;
  const notice =
    frameLocale === DEFAULT_LOCALE ? null : (
      <EnglishNotice key="english-notice" locale={frameLocale} whole={pageLocale === DEFAULT_LOCALE} />
    );

  return (
    <>
      {islands.length > 0 ? <PreloadIslands names={islands} /> : null}
      {blocks.slice(0, noticeAt).map((block) => block.node)}
      {notice}
      {blocks.slice(noticeAt).map((block) => block.node)}
    </>
  );
}

function renderSection(
  section: PageSection,
  resolved: ResolvedSectionData,
  contact: ContactSettings | null,
  home: boolean,
  localizedData?: unknown,
  locale: Locale = DEFAULT_LOCALE
): ReactNode {
  // Hidden is not deleted: an editor turning a block off expects it gone from the page and still
  // there in the builder.
  if (!section.isVisible) return null;

  /**
   * `RENDERERS[section.type]` can never be undefined according to the types, and CAN be undefined in
   * fact — `section.type` arrives from a database that may be one deployment ahead of this code. The
   * `Partial` view is what turns "undefined is not a function" into a message.
   */
  const lookup: Partial<Record<string, LooseRenderer>> = RENDERERS as unknown as Partial<
    Record<string, LooseRenderer>
  >;
  const Renderer = lookup[section.type];

  if (!Renderer) {
    return (
      <SectionProblem
        section={section}
        reason={`This deployment has no renderer for a "${String(section.type)}" block. It was most likely written by a newer release.`}
      />
    );
  }

  const parsed = parseSectionData(section.type, section.data);
  if (!parsed.ok) return <SectionProblem section={section} reason={parsed.message} />;

  const data = localizedData ?? parsed.data;
  const buildExtras = EXTRAS[section.type];
  const extras = buildExtras
    ? buildExtras({ sectionId: section.id, resolved, contact, locale, data, home })
    : // Everything not in the table reads named media assets out of `resolved.media`, keyed by asset
      // id. Handing the whole object over costs nothing — it is already built.
      { resolved };

  return <Renderer data={data} section={section} locale={locale} {...extras} />;
}

/**
 * What a broken block looks like.
 *
 * Production returns `null` rather than an empty wrapper: an empty `<section className="py-20">` would
 * leave a visible gap that reads as a design mistake rather than as a block that failed.
 */
function SectionProblem({ section, reason }: { section: PageSection; reason: string }): ReactNode {
  // Logged in BOTH environments. In development the card is easy to miss on a long page; in
  // production the log is the only trace there is.
  console.error(
    `[sections] ${String(section.type)} block ${section.id} on page ${section.pageId} was not rendered: ${reason}`
  );

  if (process.env.NODE_ENV === "production") return null;

  return (
    <section className="py-8" data-section-error={String(section.type)}>
      <div className="shell">
        {/* amber-100 with amber-800 as a PAIR — amber-50 and amber-200 are stock Tailwind here and do
            not pair correctly (contract §1). */}
        <div className="rounded-lg border border-dashed border-amber-800/40 bg-amber-100 p-4 text-amber-800">
          <p className="text-sm font-semibold">
            {section.label?.trim() || sectionLabel(section.type)} — this block could not be rendered
          </p>
          <p className="mt-1.5 text-sm leading-relaxed">{reason}</p>
          <p className="mt-2 font-mono text-xs opacity-80">
            {String(section.type)} · {section.id}
          </p>
          <p className="mt-2 text-xs">
            This card appears in development only. In production the block is left out of the page
            entirely and the failure is written to the server log.
          </p>
        </div>
      </div>
    </section>
  );
}
