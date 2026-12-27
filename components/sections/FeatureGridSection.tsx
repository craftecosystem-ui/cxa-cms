/**
 * FeatureGridSection — two to four columns of small cards: capabilities, services, themes, audiences.
 *
 * A Server Component. `Reveal` is the only client piece.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE CARD: PICTURE ON THE LEFT, HEADING AND LINE BESIDE IT, "READ MORE" ALONG THE FOOT.
 *
 * Six icon names draw the Centre's audience emblems instead of a glyph — Hammer, Handshake,
 * Microscope, PenTool, GraduationCap and Landmark, the names the home page's "Who it is for" cards
 * store (components/site/ds/drawings/AudienceMotif.tsx). Every other name keeps its lucide glyph, set
 * in a CSS medallion with the emblem frame's proportions, so a grid mixing the two reads as one family;
 * when any card in a block has an emblem, every picture in that block takes the emblem's size.
 *
 * The card is styled by feature-grid-card.css, not by utilities: its layout follows the card's own
 * width through a container query (the `Reveal` wrapper is the container), because three or four
 * across at 1024 px leave too little room beside the picture while a phone's single column has plenty.
 *
 * The whole card is one link through EntityCard's overlay pattern (components/site/EntityCard.tsx):
 * picture, THEN the overlay, THEN the words, in that DOM order, the link named by the heading. A card
 * with no heading is named by its line, and one with neither by "read more".
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE ICON MAP IS EXPLICIT, AND THAT IS THE WHOLE POINT OF IT.
 *
 * The obvious version of this file is `(Icons as any)[item.icon]` after `import * as Icons from
 * "lucide-react"`. That one line puts EVERY icon lucide ships — well over a thousand components —
 * into the bundle of every page carrying a feature grid, because a dynamic index cannot be
 * tree-shaken: the bundler has no way to know which key will be read. A named map costs one line per
 * icon and ships exactly the icons named in it.
 *
 * An unrecognised name falls back to a neutral glyph rather than throwing. Payloads outlive the code
 * that wrote them: a name that was valid when an editor picked it can be renamed upstream (lucide
 * renamed a whole family of chart icons, which is why the aliases below exist), and a page that
 * five-hundreds because of a stale icon name is a far worse failure than a page with a plain circle
 * on one card.
 *
 * `FEATURE_ICON_NAMES` is exported so the studio's icon picker offers exactly what this renderer can
 * draw. A picker with a longer list than the map is a picker that lets an editor choose something
 * that will silently become the fallback.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

import "@/components/sections/feature-grid-card.css";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  Boxes,
  Brain,
  Briefcase,
  Building2,
  CalendarDays,
  Camera,
  ChartColumn,
  ChartLine,
  ChartPie,
  CircleCheckBig,
  CircleHelp,
  Compass,
  Cpu,
  Database,
  Download,
  Feather,
  FileText,
  FlaskConical,
  Gem,
  Globe,
  GraduationCap,
  Hammer,
  Handshake,
  Heart,
  History,
  Images,
  Landmark,
  Languages,
  Layers,
  LayoutGrid,
  Leaf,
  Library,
  Lightbulb,
  Mail,
  Map,
  MapPin,
  Megaphone,
  Microscope,
  Network,
  Newspaper,
  Palette,
  PenTool,
  Presentation,
  Puzzle,
  Recycle,
  Rocket,
  Ruler,
  Scale,
  Scissors,
  Scroll,
  Search,
  Shapes,
  Share2,
  ShieldCheck,
  Shirt,
  Sparkles,
  Sprout,
  Star,
  Target,
  Telescope,
  TrendingUp,
  Trophy,
  Users,
  Video,
  Waves,
  Workflow,
  Wrench,
  Zap,
  type LucideIcon,
  type LucideProps
} from "lucide-react";
import type { PageSection } from "@/lib/models";

import { STAGGER } from "@/components/motion/constants";
import { Reveal } from "@/components/motion/Reveal";
import { AudienceMotif, audienceMotifKind } from "@/components/site/ds/drawings/AudienceMotif";
import { SectionHeading } from "@/components/site/SectionHeading";
import { en as sharedEn } from "@/lib/i18n/messages/shared/en";
import { safeHref } from "@/lib/safe-href";
import type { FeatureGridSectionData } from "@/lib/sections/schema";
import { cn } from "@/lib/utils";

/**
 * Every icon a feature card may draw, by the name the payload stores.
 *
 * Chosen for what this institution actually talks about — craft, material, research, teaching,
 * partnership, archive — rather than as a slice of the alphabet.
 */
const FEATURE_ICONS: Record<string, LucideIcon> = {
  Activity,
  Award,
  BookOpen,
  Boxes,
  Brain,
  Briefcase,
  Building2,
  CalendarDays,
  Camera,
  ChartColumn,
  ChartLine,
  ChartPie,
  CircleCheckBig,
  CircleHelp,
  Compass,
  Cpu,
  Database,
  Download,
  Feather,
  FileText,
  FlaskConical,
  Gem,
  Globe,
  GraduationCap,
  Hammer,
  Handshake,
  Heart,
  History,
  Images,
  Landmark,
  Languages,
  Layers,
  LayoutGrid,
  Leaf,
  Library,
  Lightbulb,
  Mail,
  Map,
  MapPin,
  Megaphone,
  Microscope,
  Network,
  Newspaper,
  Palette,
  PenTool,
  Presentation,
  Puzzle,
  Recycle,
  Rocket,
  Ruler,
  Scale,
  Scissors,
  Scroll,
  Search,
  Shapes,
  Share2,
  ShieldCheck,
  Shirt,
  Sparkles,
  Sprout,
  Star,
  Target,
  Telescope,
  TrendingUp,
  Trophy,
  Users,
  Video,
  Waves,
  Workflow,
  Wrench,
  Zap,

  // ── Names lucide has since renamed ────────────────────────────────────────
  // Kept so a payload written against an older release still draws what its editor chose. They are
  // deliberately absent from FEATURE_ICON_NAMES: the picker should offer the current name only.
  BarChart3: ChartColumn,
  LineChart: ChartLine,
  PieChart: ChartPie,
  CheckCircle2: CircleCheckBig,
  HelpCircle: CircleHelp
};

/** What the studio's picker should offer, in the order it should offer it. */
export const FEATURE_ICON_NAMES: string[] = [
  "Activity",
  "Award",
  "BookOpen",
  "Boxes",
  "Brain",
  "Briefcase",
  "Building2",
  "CalendarDays",
  "Camera",
  "ChartColumn",
  "ChartLine",
  "ChartPie",
  "CircleCheckBig",
  "CircleHelp",
  "Compass",
  "Cpu",
  "Database",
  "Download",
  "Feather",
  "FileText",
  "FlaskConical",
  "Gem",
  "Globe",
  "GraduationCap",
  "Hammer",
  "Handshake",
  "Heart",
  "History",
  "Images",
  "Landmark",
  "Languages",
  "Layers",
  "LayoutGrid",
  "Leaf",
  "Library",
  "Lightbulb",
  "Mail",
  "Map",
  "MapPin",
  "Megaphone",
  "Microscope",
  "Network",
  "Newspaper",
  "Palette",
  "PenTool",
  "Presentation",
  "Puzzle",
  "Recycle",
  "Rocket",
  "Ruler",
  "Scale",
  "Scissors",
  "Scroll",
  "Search",
  "Shapes",
  "Share2",
  "ShieldCheck",
  "Shirt",
  "Sparkles",
  "Sprout",
  "Star",
  "Target",
  "Telescope",
  "TrendingUp",
  "Trophy",
  "Users",
  "Video",
  "Waves",
  "Workflow",
  "Wrench",
  "Zap"
];

/** Neutral on purpose: it claims nothing about the card, which is right when the name is unknown. */
const FALLBACK_ICON: LucideIcon = Shapes;

/** Resolve an icon name to the component that draws it. Never throws, never returns undefined. */
export function featureIcon(name: string): LucideIcon {
  if (!name) return FALLBACK_ICON;
  return FEATURE_ICONS[name] ?? FALLBACK_ICON;
}

/**
 * The icon for a stored name, drawn — for a caller that would otherwise write `const Icon =
 * featureIcon(name)` at the top of its render and then `<Icon />`.
 *
 * React's compiler cannot see that `featureIcon` hands back one of the components in the map above
 * rather than making a new one, and a component made during render is a new type on every render, so
 * React remounts it each time — its DOM and its state thrown away (`react-hooks/static-components`).
 * Here the glyph is a lookup into the map itself, which it can see is the same component every time.
 * Same names, same fallback as `featureIcon`.
 */
export function FeatureIcon({ name, ...props }: Omit<LucideProps, "ref" | "name"> & { name: string }) {
  const Glyph = (name ? FEATURE_ICONS[name] : undefined) ?? FALLBACK_ICON;
  return <Glyph {...props} />;
}

/** Complete literal class strings — a `grid-cols-${n}` assembled from data is purged (contract §5). */
const COLUMN_CLASS: Record<FeatureGridSectionData["columns"], string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
};

/** The entrance delay stops growing here; twelve cards at a full stagger arrive a second apart. */
const MAX_STAGGER_STEPS = 8;

export interface FeatureGridSectionProps {
  data: FeatureGridSectionData;
  section: PageSection;
  /**
   * The cards' "read more", in the block's language; English when absent. Handed in by
   * SectionRenderer rather than looked up here, because this module is also imported by the studio's
   * icon picker, which should carry no language but English.
   */
  readMore?: string;
  /** The heading it is given out of sight when the editor has left its own empty; handed in the same way. */
  fallbackHeading?: string;
}

export function FeatureGridSection({
  data,
  section,
  readMore = sharedEn.blocks.readMore,
  fallbackHeading = sharedEn.blocks.fallbackHeadings.FEATURE_GRID
}: FeatureGridSectionProps) {
  if (data.items.length === 0) return null;

  const heading = data.heading.trim();
  const eyebrow = data.eyebrow.trim();
  const body = data.body.trim();
  /** Is any of the header visible? Only then does it take space above the cards. */
  const showsHeader = Boolean(heading || eyebrow || body);
  /** One emblem gives every picture in the block the emblem's size, so the headings line up. */
  const hasEmblems = data.items.some((item) => audienceMotifKind(item.icon) !== null);

  return (
    <section id={`s-${section.id}`} data-anchor="" className="py-20 md:py-28">
      <div className="shell">
        {/*
          ALWAYS RENDERED. Every card below carries an `<h3>`, so a grid with no `<h2>` of its own takes
          the page from `<h1>` straight to `<h3>` — a level missing from the outline a screen-reader user
          navigates by (contract §11). The cards cannot simply be promoted to `<h2>` the way a showcase
          block's can: there are up to twelve of them and they are captions on a picture-and-a-line card,
          not sections of the page.

          A heading an editor cleared is taken OFF SCREEN rather than invented, and the fallback words
          are the block's own name, in the page's language (`shared.blocks.fallbackHeadings`). The margin is
          gated on there being something to see, so a header that exists only for the outline does not
          leave 48px of empty space above the first card.
        */}
        <SectionHeading
          eyebrow={eyebrow || undefined}
          title={heading || fallbackHeading}
          titleClassName={heading ? undefined : "sr-only"}
          description={body || undefined}
          className={showsHeader ? "mb-12" : undefined}
        />

        <div className={cn("ds-fgrid grid gap-6", COLUMN_CLASS[data.columns], hasEmblems ? "has-emblems" : undefined)}>
          {data.items.map((item, index) => {
            const emblem = audienceMotifKind(item.icon);
            // lib/safe-href.ts: an href it refuses (`javascript:`, `//evil.example`) is treated as no
            // link, so `next/link` never renders another site as an internal-looking card.
            const href = safeHref(item.href);
            const title = item.title.trim();
            const body = item.body.trim();
            // Unique per block and card: two grids on one page, or one card twice, never share an id.
            const titleId = title ? `fg-${section.id}-${index}-t` : undefined;
            const bodyId = body ? `fg-${section.id}-${index}-b` : undefined;

            return (
              <Reveal
                key={`${index}-${item.title}`}
                delay={Math.min(index, MAX_STAGGER_STEPS) * STAGGER.cards}
                className="ds-fcard-box h-full"
              >
                <article className="ds-fcard bg-card">
                  <div className="ds-fcard-art" aria-hidden="true">
                    {emblem ? (
                      <AudienceMotif kind={emblem} />
                    ) : (
                      <span className="ds-fcard-glyph">
                        <FeatureIcon name={item.icon} />
                      </span>
                    )}
                  </div>

                  {href ? (
                    <Link
                      href={href}
                      aria-labelledby={titleId ?? bodyId}
                      aria-label={titleId || bodyId ? undefined : readMore}
                      className="ds-fcard-link"
                    />
                  ) : null}

                  {title ? (
                    <h3 id={titleId} className={cn("display-title ds-fcard-title", body ? undefined : "is-solo")}>
                      {title}
                    </h3>
                  ) : null}

                  {body ? (
                    <p id={bodyId} className={cn("ds-fcard-sum", title ? undefined : "is-solo")}>
                      {body}
                    </p>
                  ) : null}

                  {href ? (
                    // The affordance is a static one — a word and an arrow that are always there. The
                    // hover treatment on the card is decoration on top of it (contract §1.4).
                    <p className="ds-fcard-foot">
                      <span className="ds-fcard-go">
                        {readMore}
                        <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </span>
                      <span className="ds-fcard-rule" aria-hidden="true">
                        <i />
                      </span>
                    </p>
                  ) : null}
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
