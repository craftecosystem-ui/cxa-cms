/**
 * ResearchShowcaseSection — the Centre's research areas, as cards.
 *
 * Each card carries its area's emblem, the same drawing the research network uses
 * (`components/site/ds/drawings/AreaMotif.tsx`, chosen by `lib/research/motifs.ts`), so an area looks
 * the same on the home page as it does on /research. `ResearchArea.accentColor` is not drawn here.
 *
 * THE CARD IS BESPOKE RATHER THAN AN `EntityCard`, and deliberately so: an icon above the title and
 * an emblem stage are unique to this one block, and `EntityCard` is documented as the card for
 * projects, people, publications, news, events, crafts and albums — research areas are not on that
 * list. The link overlay below is copied from it verbatim, including the DOM ordering rule, because
 * the alternatives (an `<a>` wrapping the card, or two links) are both wrong for the reasons set out
 * in components/site/EntityCard.tsx.
 *
 * THE `graph` LAYOUT RENDERS THE GRID. The interactive research graph is a separate client component
 * built around a page of its own; until it exists, the honest fallback is the same cards with the
 * same emblems — every record is shown, nothing is hidden, so there is nothing to declare on screen.
 *
 * A Server Component. `Reveal` is the only client piece.
 */

import "@/components/sections/research-area-card.css";

import Link from "next/link";
import type { PageSection } from "@/lib/models";
import { ArrowRight, Microscope } from "lucide-react";

import { Reveal } from "@/components/motion/Reveal";
import { AreaMotif } from "@/components/site/ds/drawings/AreaMotif";
import { SectionHeading } from "@/components/site/SectionHeading";
import { CardGrid } from "@/components/site/CardGrid";
import { LinkButton } from "@/components/ui/Button";
import {
  pickShowcase,
  type ResearchAreaRow,
  type ResolvedSectionData
} from "@/lib/sections/resolve";
import { fill } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, messagesFor } from "@/lib/i18n/messages";
import { areaMotifKind } from "@/lib/research/motifs";
import type { ResearchShowcaseSectionData } from "@/lib/sections/schema";
import { safeHref } from "@/lib/safe-href";
import { stableHash, truncateWords } from "@/lib/utils";

export interface ResearchShowcaseSectionProps {
  /** The block's language: the page's when the block is translated, English otherwise. */
  locale?: Locale;
  data: ResearchShowcaseSectionData;
  section: PageSection;
  /**
   * The whole batched read, as `SectionRenderer` hands it to every block. The rows for THIS block are
   * pulled out by id — nothing is queried here.
   */
  resolved?: ResolvedSectionData;
  /** The rows directly, for a studio preview or a bespoke page. Wins over `resolved` when given. */
  rows?: ResearchAreaRow[];
  /** How many areas match the block's criteria in total. Defaults to the number of rows passed. */
  total?: number;
  /** Hand-picked ids that no longer resolve. */
  droppedIds?: number;
}

export function ResearchShowcaseSection({
  data,
  section,
  resolved,
  rows: given,
  total: givenTotal,
  droppedIds: givenDropped,
  locale = DEFAULT_LOCALE
}: ResearchShowcaseSectionProps) {
  const text = messagesFor(locale).shared.blocks;
  const { rows, total: matched } = pickShowcase(resolved?.research, section.id, {
    rows: given,
    total: givenTotal,
    droppedIds: givenDropped
  });

  const heading = data.heading.trim();
  const eyebrow = data.eyebrow.trim();
  const body = data.body.trim();
  const label = data.ctaLabel.trim();
  // lib/safe-href.ts: an href it refuses (`//evil.example`, `javascript:`) means no "see all" link.
  const href = safeHref(data.ctaHref) ?? "";
  const link = label && href ? { href, label } : undefined;
  const showsHeader = Boolean(heading || eyebrow || body || link);
  const hidden = Math.max(0, matched - rows.length);

  return (
    // The block's own id, so a builder's "jump to this block" and any hand-written anchor have
    // something stable to point at. `scroll-margin-top` comes from globals.css; never restate it.
    <section id={`block-${section.id}`} className="py-20 md:py-28">
      <div className="shell">
        <Reveal>
          <SectionHeading
            eyebrow={eyebrow || undefined}
            // An editor who cleared the heading wanted no heading ON SCREEN, not a list with no name
            // in the document outline. `sr-only` keeps the outline intact and the page as asked.
            title={heading || text.researchHeading}
            titleClassName={heading ? undefined : "sr-only"}
            description={body || undefined}
            // ⚠ WITHHELD WHEN THE HEADING IS OFF SCREEN. `SectionHeading` gates its trailing link on
            // the link alone — `titleClassName` never reaches it — so an `sr-only` title still paints
            // the link beside nothing, and the row below would then draw the same words, to the same
            // place, a second time. Exactly one of the two ever renders.
            link={heading ? link : undefined}
          />
        </Reveal>

        <div className={showsHeader ? "mt-12" : undefined}>
          <CardGrid
            columns={3}
            stagger
            empty={{
              icon: Microscope,
              title: text.researchEmptyTitle,
              description: text.researchEmptyText,
              headingLevel: 3
            }}
          >
            {rows.map((area, index) => (
              <ResearchAreaCard
                key={area.id}
                area={area}
                index={index}
                exploreLabel={text.exploreArea}
                locale={locale}
              />
            ))}
          </CardGrid>
        </div>

        <ShowcaseNote hidden={hidden} matched={matched} link={link} note={text.researchNote} />

        {/* The CTA's ONE copy when the heading is off screen: the link was deliberately not handed
            to `SectionHeading` above, so the "see everything" route needs its own row rather than
            disappearing with the heading that would have carried it. */}
        {!heading && link ? (
          <div className="mt-10">
            <LinkButton href={link.href} variant="secondary" icon={ArrowRight} iconPosition="end">
              {link.label}
            </LinkButton>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ResearchAreaCard({
  area,
  index,
  exploreLabel,
  locale
}: {
  area: ResearchAreaRow;
  index: number;
  exploreLabel: string;
  locale: Locale;
}) {
  const titleId = `research-area-${stableHash(area.slug).toString(36)}`;
  const number = fill(messagesFor(locale).research.index.area, { number: String(index + 1).padStart(2, "0") });

  return (
    <article className="ds-acard group">
      <Link
        href={localizeHref(`/research/${area.slug}`, locale)}
        aria-labelledby={titleId}
        className="ds-acard-link"
      />

      <div className="ds-acard-stage" aria-hidden="true">
        <AreaMotif kind={areaMotifKind(area.slug, index)} />
      </div>

      <div className="ds-acard-body">
        <p className="ds-acard-no" lang={englishFallback(locale, "research.index.area")}>
          {number}
        </p>

        <h3 id={titleId} className="display-title ds-acard-title">
          {area.title}
        </h3>

        {area.summary ? <p className="ds-acard-sum">{truncateWords(area.summary, 160)}</p> : null}

        <span className="ds-acard-rule" aria-hidden="true">
          <i />
        </span>

        <p className="ds-acard-go">
          {exploreLabel}
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </p>
      </div>
    </article>
  );
}

/**
 * The honest footnote.
 *
 * A list that quietly stops is indistinguishable from a place with no more records (contract §1.6),
 * and a hand-picked list that has lost two of its items looks like an editor who chose four things.
 * Both facts are stated here or nowhere.
 */
function ShowcaseNote({
  hidden,
  matched,
  link,
  note
}: {
  hidden: number;
  matched: number;
  link?: { href: string; label: string };
  note: string;
}) {
  if (hidden === 0) return null;

  return (
    <p className="mt-8 text-sm text-ink-500">
      {hidden > 0 ? (
        <>
          {fill(note, { shown: matched - hidden, matched })}{" "}
          {link ? (
            <Link href={link.href} className="font-medium text-purple-700 hover:text-purple-800">
              {link.label}
            </Link>
          ) : null}
        </>
      ) : null}
    </p>
  );
}
