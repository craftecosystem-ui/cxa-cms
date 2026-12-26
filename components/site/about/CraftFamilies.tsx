import "@/components/site/ds/design-system.css";
import "@/components/site/about/craft-families.css";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { KolamMark } from "@/components/craft/KolamMark";
import { SectionHead } from "@/components/site/ds/SectionHead";
import type { CraftSheet } from "@/lib/media/craft-sheets";

/**
 * CraftFamilies — the About page's nine craft families, hung as a gallery wall on a night band.
 *
 * The owner (27 December 2026): the plain three-by-three grid was "too bland", the Craft Explorer is
 * an important feature and should be the gold shimmer button, and each family wants two ways on, one to
 * KalaVigyan and one into the Craft Explorer.
 *
 * ⚠ A NIGHT BAND, BECAUSE THAT IS WHERE THE GOLD BUTTON LIVES. The primary button is gold, with its
 * one pass of sheen, only on the public site's dark bands (contract §1.1; `GoldSheen` watches exactly
 * those). Setting the section on `.ds-night` gives "Open the Craft Explorer" the approved button as it
 * is, and gives the gold frames a ground to read against, without a second gold anywhere.
 *
 * ⚠ EVERY PLATE AT ITS OWN PROPORTION, NEVER CROPPED. A sheet is a mosaic of six to eight photographs
 * (lib/media/craft-sheets.ts): `object-cover` would cut its cells in half, and under about 380 CSS px
 * its cells are too small to read. So the plates vary by how many columns they span, never by shape:
 * on a wide screen two are featured across two columns and two rows, beside a pair stacked on the
 * other side, and the composition turns from left to right and back. The order stays the Centre's own
 * numbering, which each plate wears as a badge, so the eye can follow 01 to 09 whatever the layout.
 * craft-families.css sets the three layouts by the container's width.
 *
 * TWO BUTTONS ON ONE LINE, NAMED FOR WHERE THEY GO. "KalaVigyan" and "Craft Explorer" are the two
 * destinations' names, short enough to sit side by side on a phone in every language, and each is
 * described by its family's title (`aria-describedby`) so nine pairs of links stay distinguishable to a
 * screen reader. A family with no craft on this site yet still has both: the Craft Explorer's filtered
 * view points on to the family on KalaVigyan (app/(site)/craft-explorer/page.tsx).
 */

export interface CraftFamilyPlate {
  sheet: CraftSheet;
  title: string;
  /** The plate's line under its title: its craft count, or where it is read. */
  meta: string | null;
  /** The family's sub-traditions, shown on the two featured plates. */
  traditions: readonly string[];
  kalaVigyan: string | null;
  explorer: string;
  alt: string;
}

export interface CraftFamiliesProps {
  eyebrow: string;
  title: string;
  titleId: string;
  cta: { label: string; href: string };
  kalaVigyanLabel: string;
  explorerLabel: string;
  plates: readonly CraftFamilyPlate[];
}

/** The two plates featured on a wide screen: the first, and the last of the middle three. */
const FEATURED = new Set([0, 5]);

export function CraftFamilies({ eyebrow, title, titleId, cta, kalaVigyanLabel, explorerLabel, plates }: CraftFamiliesProps) {
  return (
    <section className="ds-night ds-band cf-band" aria-labelledby={titleId}>
      <span aria-hidden="true" className="ds-thread" />
      <KolamMark cols={19} rows={9} className="cf-kolam" />
      <div className="ds-wrap">
        <SectionHead
          eyebrow={eyebrow}
          title={title}
          titleId={titleId}
          action={
            <Link className="ds-btn is-pri" href={cta.href}>
              {cta.label}
              <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
            </Link>
          }
        />
        <ol className="cf-wall" role="list" data-count={plates.length}>
          {plates.map((plate, index) => {
            const nameId = `cf-${plate.sheet.slug}`;
            const featured = FEATURED.has(index) && plates.length === 9;
            return (
              <li key={plate.sheet.slug} className="cf-plate" data-featured={featured ? (index === 0 ? "lead" : "second") : undefined}>
                <div className="cf-frame">
                  <span className="cf-num" aria-hidden="true">
                    {String(plate.sheet.categoryId).padStart(2, "0")}
                  </span>
                  <div className="cf-print">
                    <Image
                      src={plate.sheet.src}
                      width={plate.sheet.width}
                      height={plate.sheet.height}
                      placeholder="blur"
                      blurDataURL={plate.sheet.blurDataUrl}
                      sizes={featured ? "(max-width: 700px) 100vw, 820px" : "(max-width: 700px) 100vw, 420px"}
                      alt={plate.alt}
                    />
                  </div>
                </div>
                <div className="cf-cap">
                  <div className="cf-name">
                    <h3 id={nameId}>{plate.title}</h3>
                    {plate.meta ? <p className="cf-meta">{plate.meta}</p> : null}
                  </div>
                  {featured && plate.traditions.length > 0 ? (
                    <ul className="cf-trads" role="list">
                      {plate.traditions.map((tradition) => (
                        <li key={tradition}>{tradition}</li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="cf-btns">
                    {plate.kalaVigyan ? (
                      <a className="ds-btn is-gho is-sm" href={plate.kalaVigyan} rel="noopener" aria-describedby={nameId}>
                        {kalaVigyanLabel}
                        <ArrowUpRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
                      </a>
                    ) : null}
                    <Link className="ds-btn is-gho is-sm" href={plate.explorer} aria-describedby={nameId}>
                      {explorerLabel}
                      <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
