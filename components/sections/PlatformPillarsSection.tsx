/**
 * PlatformPillarsSection — the platform, in three instruments.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THREE SIDE-BY-SIDE PANELS ON THE LIGHT PAGE, EACH DOMINATED BY ITS OWN ANIMATED DRAWING, each
 * captioned by one title and ONE short sentence. The owner's brief: more visual element than text
 * element — and then, of the field record and the intelligence layer, "interactive dynamic
 * diagrams". Each drawing tells its panel's sentence, and each lives in its own file:
 *
 *   1. THE LIVING ARCHIVE (pillars/ArchiveFigure.tsx) — "the shelf that remembers". Twelve record
 *      cards that ASSEMBLE under the reader's scroll over a faint jaali, a glint walking the shelf.
 *   2. THE FIELD RECORD (pillars/FieldRecordFigure.tsx) — a recording, a photograph and a measured
 *      sketch travel from a pinned village on a contour map into a record card, whose place, hands
 *      and context fields then light, and a seal catalogues it.
 *   3. THE INTELLIGENCE LAYER (pillars/ReasoningFigure.tsx) — a question travels into a kolam core
 *      among archive tiles and field beads; gold threads reach the records that answer, tie them to
 *      one another and carry them back into an answer card that assembles row by row.
 *
 * Hover or keyboard focus inside a panel lights its path (app/platform-pillars.css); the pointer
 * steers the drawing a few pixels through PointerDrift. Every drawing's MARKUP is its finished
 * picture, so reduced motion, a tablet, no script and no animation support all show a complete still.
 *
 * ⚠ THE PILLARS ARE CODE, NOT CMS FIELDS, on purpose — see `platformPillarsSectionSchema`. The copy
 * and the drawings are one composition; only the header above them is editable.
 *
 * THE ARCHITECTURE IS THE NARRATIVE BLOCKS', DELIBERATELY: a SERVER COMPONENT holding every word
 * and every stroke, wrapped by `PillarsStage` — a thin client stage that adds only the archive's
 * scroll-scrubbed assembly over a layout that is already complete. The other two drawings move in
 * CSS alone. Everything RESTS in its final designed state: no JavaScript, a failed chunk and
 * reduced motion all leave three composed, readable panels (contract §8's invariant).
 *
 * ⚠ EVERY DRAWING IS `aria-hidden` AND THE MEANING IS IN THE TEXT beside it — the title and the
 * sentence say everything the picture says (contract §11).
 */

import "@/app/platform-pillars.css";

import type { ReactNode } from "react";

import type { PageSection } from "@/lib/models";

import { STAGGER } from "@/components/motion/constants";
import { Reveal } from "@/components/motion/Reveal";
import { ArchiveFigure } from "@/components/sections/pillars/ArchiveFigure";
import { FieldRecordFigure } from "@/components/sections/pillars/FieldRecordFigure";
import { ReasoningFigure } from "@/components/sections/pillars/ReasoningFigure";
import { PillarsStage, PointerDrift } from "@/components/sections/lazy-islands";
import { SectionHeading } from "@/components/site/SectionHeading";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";
import { messagesFor } from "@/lib/i18n/messages";
import type { PlatformPillarsSectionData } from "@/lib/sections/schema";

// ─────────────────────────────────────────────────────────────────────────────
// The copy — fixed, and kept exactly this terse (the drawings do the talking).
// ─────────────────────────────────────────────────────────────────────────────

/*
 * The names were recast by the owner's direction ("not just these systems in particular, but
 * something better that really makes sense"): system-architecture nouns became the three things a
 * VISITOR can hold — the archive that keeps, the record that arrives, the layer that answers. The
 * drawings were composed for exactly these meanings, so only the words moved.
 */
type Pillar = "bases" | "field" | "systems";
type PillarWordsText = { pillars: Record<Pillar, string>; pillarLines: Record<Pillar, string> };

// ─────────────────────────────────────────────────────────────────────────────

/**
 * The drawing well every panel shares: 208px tall at every width, `aria-hidden` because the words
 * under it carry the meaning (contract §11). The drawing leans a few pixels toward the pointer —
 * PointerDrift, the story's own, which never moves for a coarse pointer or under reduced motion and
 * never shares an element with GSAP (the archive's cards are scrubbed INSIDE it, on their own nodes).
 */
function DrawingWell({ figure }: { figure: ReactNode }) {
  return (
    <div aria-hidden="true" className="relative h-52">
      <PointerDrift depth={5} className="absolute inset-0">
        {figure}
      </PointerDrift>
    </div>
  );
}

/** The shared panel frame — the light half's card idiom, same as FeatureGridSection's. */
/*
 * ⚠ THE PANELS ARE NIGHT MINIATURES OF THE STORY'S WORLD, NOT CARDS. The first draft set three
 * white cards with grey wireframe drawings and the owner called them what they were. LITERAL
 * purple-950 (the story's own ground — never a themed token under this unconditional white text,
 * theme-check's rule), a per-pillar dye glow from NATURAL_DYES, and every drawing in the gold the
 * story taught the reader to follow. The section sits on the light page, so three deep panels
 * read as three windows back into the night the story was told in.
 */
const PANEL =
  "relative flex h-full flex-col overflow-hidden rounded-2xl bg-purple-950 p-6 shadow-xl ring-1 ring-purple-800/40";

function PillarWords({ pillar, text }: { pillar: Pillar; text: PillarWordsText }) {
  return (
    <>
      {/* A gold hairline leads the words in — the thread's own gesture, one panel wide. */}
      <span aria-hidden="true" className="mt-6 block h-px w-10 bg-linear-to-r from-gold-300/80 to-transparent rtl:bg-linear-to-l" />
      <h3 className="display-title mt-3 text-lg text-white">{text.pillars[pillar]}</h3>
      <p className="mt-2.5 text-sm leading-relaxed text-white/65">{text.pillarLines[pillar]}</p>
    </>
  );
}

export interface PlatformPillarsSectionProps {
  /** The block's language: the page's when the block is translated, English otherwise. */
  locale?: Locale;
  data: PlatformPillarsSectionData;
  section: PageSection;
}

export function PlatformPillarsSection({ data, section, locale = DEFAULT_LOCALE }: PlatformPillarsSectionProps) {
  const text = messagesFor(locale).shared.blocks;
  const heading = data.heading.trim();
  const eyebrow = data.eyebrow.trim();
  const body = data.body.trim();
  const showsHeader = Boolean(heading || eyebrow || body);

  return (
    <section id={`s-${section.id}`} data-anchor="" className="py-20 md:py-28">
      <div className="shell">
        {/*
          ALWAYS RENDERED — each panel carries an `<h3>`, so a block with no `<h2>` of its own would
          skip a level of the outline (contract §11). A heading the editor cleared goes off screen
          rather than being invented, with the block's registry name as the sr-only fallback —
          the same treatment as FeatureGridSection.
        */}
        <SectionHeading
          eyebrow={eyebrow || undefined}
          title={heading || text.fallbackHeadings.PLATFORM_PILLARS}
          titleClassName={heading ? undefined : "sr-only"}
          description={body || undefined}
          className={showsHeader ? "mb-12" : undefined}
        />

        <PillarsStage>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* ── 1. The living archive — the shelf that remembers ─────────── */}
            <Reveal className="h-full">
              <div data-pillar="bases" className={PANEL}>
                <DrawingWell figure={<ArchiveFigure />} />
                <PillarWords pillar="bases" text={text} />
              </div>
            </Reveal>

            {/* ── 2. The field record — what the field brings home ──────────── */}
            <Reveal delay={STAGGER.cards} className="h-full">
              <div data-pillar="field" className={PANEL}>
                <DrawingWell figure={<FieldRecordFigure />} />
                <PillarWords pillar="field" text={text} />
              </div>
            </Reveal>

            {/* ── 3. The intelligence layer — connections that answer ───────── */}
            <Reveal delay={STAGGER.cards * 2} className="h-full">
              <div data-pillar="systems" className={PANEL}>
                <DrawingWell figure={<ReasoningFigure />} />
                <PillarWords pillar="systems" text={text} />
              </div>
            </Reveal>
          </div>
        </PillarsStage>
      </div>
    </section>
  );
}
