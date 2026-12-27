import "@/components/site/ds/design-system.css";
import "@/components/site/about/craft-families.css";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { KolamMark } from "@/components/craft/KolamMark";
import { SectionHead } from "@/components/site/ds/SectionHead";
import type { CraftSheet } from "@/lib/media/craft-sheets";

/**
 * CraftFamilies — the About page's nine craft families, laid out as a path through what they are made
 * from, on a night band.
 *
 * The owner (27 December 2026) asked first for something more artistic than a plain grid, with the
 * Craft Explorer as the gold shimmer button and two ways on for each family; then for the nine to be
 * arranged in a meaningful order. They now read by where the material comes from: from the earth (mud,
 * stone, metal), from plants (wood, natural fibre and grass, paper), and from cloth, hide and more
 * (textile, leather, the rest). Only this gallery's order is the path's; the families' own numbering
 * and the Craft Explorer's order stay as they are.
 *
 * ⚠ A NIGHT BAND, BECAUSE THAT IS WHERE THE GOLD BUTTON LIVES. The primary button is gold, with its
 * one pass of sheen, only on the public site's dark bands (contract §1.1; `GoldSheen` watches exactly
 * those), so "Open the Craft Explorer" is the approved button as it is.
 *
 * ⚠ EVERY PLATE THE SAME SIZE, AT ITS OWN PROPORTION, NEVER CROPPED. A sheet is a mosaic of six to
 * eight photographs (lib/media/craft-sheets.ts): `object-cover` would cut its cells in half, and under
 * about 380 CSS px its cells are too small to read. Three to a row is therefore the widest layout, and
 * narrower walls take one column.
 *
 * THE THREAD is drawn in CSS from the rows' own boxes (craft-families.css): on a wide wall it runs along
 * each row through the numbered badges, turns down beside the row in the margin, crosses back above the
 * next row's heading and turns down into that row, so it never crosses a picture, a caption or a
 * button; on a narrow wall it runs down the gutter through the badges, with the row headings as its
 * waypoints. It is decoration only, and every piece of it is `aria-hidden`.
 *
 * THE PICTURE OPENS THE CRAFT EXPLORER at its family, as the owner asked on 27 December 2026. It is a
 * pointer's shortcut to the second button, so it stays out of the tab order and nine families do not
 * become twenty-seven stops; its photograph keeps its alternative text.
 *
 * TWO BUTTONS ON ONE LINE, NAMED FOR WHERE THEY GO: "KalaVigyan" and "Craft Explorer", short enough to
 * sit side by side on a phone in every language, each described by its family's title
 * (`aria-describedby`) so nine pairs of links stay distinguishable to a screen reader.
 */

export type CraftPathRowKind = "earth" | "plants" | "cloth";

export interface CraftFamilyPlate {
  sheet: CraftSheet;
  title: string;
  /** The plate's line under its title: how many crafts KalaVigyan holds in the family. */
  meta: string | null;
  kalaVigyan: string | null;
  explorer: string;
  alt: string;
}

export interface CraftPathRow {
  kind: CraftPathRowKind;
  heading: string;
  plates: readonly CraftFamilyPlate[];
}

export interface CraftFamiliesProps {
  eyebrow: string;
  title: string;
  titleId: string;
  cta: { label: string; href: string };
  kalaVigyanLabel: string;
  explorerLabel: string;
  rows: readonly CraftPathRow[];
}

/**
 * A row's mark, in the line language of the area and audience emblems (components/site/ds/drawings):
 * one fine ring and a few strokes inside it. The earth's is strata over a clay coil, the plants' a
 * leaf with its veins, the third a square of warp and weft.
 */
function RowMark({ kind }: { kind: CraftPathRowKind }) {
  return (
    <svg className="cp-mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="18.25" className="cp-mark-ring" />
      {kind === "earth" ? (
        <g>
          <path d="M8.5 15.5q3-2 5.75 0t5.75 0t5.75 0t5.75 0" />
          <path d="M7.5 20.5q3.1-2 6.2 0t6.2 0t6.2 0t6.2 0" />
          <path d="M11 26h18" />
          <path d="M14 29.5h12" />
        </g>
      ) : kind === "plants" ? (
        <g>
          <path d="M12 29c0-9.5 6.5-16 17-17-0.5 10.5-7.5 17-17 17Z" />
          <path d="M12 29 24.5 16.5" />
          <path d="M17 24h4.5M20.5 20.5h4M17 24v-4.5M20.5 20.5v-4" />
        </g>
      ) : (
        <g>
          <path d="M13 11v18M17.5 11v18M22 11v18M26.5 11v18" />
          <path d="M10.5 14.5h19M10.5 19h19M10.5 23.5h19M10.5 28h19" className="cp-mark-weft" />
        </g>
      )}
    </svg>
  );
}

export function CraftFamilies({ eyebrow, title, titleId, cta, kalaVigyanLabel, explorerLabel, rows }: CraftFamiliesProps) {
  const shown = rows.filter((row) => row.plates.length > 0);
  const firsts = shown.map((_, index) => shown.slice(0, index).reduce((sum, row) => sum + row.plates.length, 0));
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
        <div className="cp-wall">
          {shown.map((row, rowIndex) => {
            const headingId = `cp-${row.kind}`;
            return (
              <section
                key={row.kind}
                className="cp-row"
                data-kind={row.kind}
                data-first={rowIndex === 0 ? "" : undefined}
                data-last={rowIndex === shown.length - 1 ? "" : undefined}
                aria-labelledby={headingId}
              >
                <span aria-hidden="true" className="cp-line cp-in" />
                <span aria-hidden="true" className="cp-line cp-across" />
                <span aria-hidden="true" className="cp-line cp-rail" />
                {rowIndex < shown.length - 1 ? <span aria-hidden="true" className="cp-line cp-turn" /> : null}
                <h3 id={headingId} className="cp-head">
                  <RowMark kind={row.kind} />
                  <span>{row.heading}</span>
                </h3>
                <ol className="cp-plates" role="list">
                  {row.plates.map((plate, plateIndex) => {
                    const number = (firsts[rowIndex] ?? 0) + plateIndex + 1;
                    const nameId = `cf-${plate.sheet.slug}`;
                    return (
                      <li key={plate.sheet.slug} className="cf-plate">
                        <span className="cf-num" aria-hidden="true">
                          {String(number).padStart(2, "0")}
                        </span>
                        <div className="cf-frame">
                          <Link className="cf-print" href={plate.explorer} tabIndex={-1}>
                            <Image
                              src={plate.sheet.src}
                              width={plate.sheet.width}
                              height={plate.sheet.height}
                              placeholder="blur"
                              blurDataURL={plate.sheet.blurDataUrl}
                              sizes="(max-width: 700px) 100vw, 420px"
                              alt={plate.alt}
                            />
                          </Link>
                        </div>
                        <div className="cf-cap">
                          <div className="cf-name">
                            <h4 id={nameId}>{plate.title}</h4>
                            {plate.meta ? <p className="cf-meta">{plate.meta}</p> : null}
                          </div>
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
              </section>
            );
          })}
        </div>
      </div>
    </section>
  );
}
