/**
 * ArchiveFigure — "every material, technique and pattern the Centre holds, kept structured and
 * queryable": the shelf that remembers.
 *
 * A lattice of twelve record cards over a faint star-and-hexagon jaali (the pierced screen a record
 * shelf stands behind). PillarsStage scatters the cards and lets the reader's scroll ASSEMBLE them
 * into the neat grid; the markup is the neat grid, so with no script, a failed chunk or reduced
 * motion the shelf is simply standing (contract §8).
 *
 * The two quieter motions are CSS, in app/platform-pillars.css, and make it one family with the
 * field record and the intelligence layer beside it: a glint that walks the shelf, one card's title
 * at a time (a record being read), and on hover or focus a band of light that sweeps the shelf like
 * a query passing over it. Neither touches the cards' own transform or opacity, which the stage
 * owns — the glint lives on the title bar's `::after`, the sweep on a layer of its own.
 */

import type { CSSProperties } from "react";

import { jaaliTile } from "@/components/craft/motifs";

/**
 * Where each of the twelve cards is scattered TO at the start of the scrub (px and degrees, read by
 * PillarsStage as `data-dx`/`data-dy`/`data-rot`). Hand-seeded and deterministic — no Math.random,
 * for the hydration and re-render reasons components/craft/motifs.ts spells out. PIXELS, not
 * percentages: these are ~4rem cards, and a percentage of their own size is a drift of nothing
 * (the cinematic stage learnt this the measured way). The RESTING state is the neat grid below;
 * these offsets exist only while the reader is mid-scrub.
 */
const CARD_SCATTER: readonly { dx: number; dy: number; rot: number }[] = [
  { dx: -64, dy: -38, rot: -9 },
  { dx: 22, dy: -66, rot: 6 },
  { dx: -18, dy: -52, rot: -4 },
  { dx: 58, dy: -44, rot: 10 },
  { dx: -76, dy: 10, rot: 7 },
  { dx: 44, dy: -12, rot: -8 },
  { dx: -30, dy: 26, rot: 5 },
  { dx: 70, dy: 18, rot: -6 },
  { dx: -52, dy: 54, rot: -10 },
  { dx: 16, dy: 62, rot: 8 },
  { dx: -8, dy: 44, rot: -3 },
  { dx: 62, dy: 50, rot: 4 }
];

/**
 * The order the glint reads the shelf in — a reader's wander, not a raster scan, so it never looks
 * like a loading bar. Index into CARD_SCATTER's twelve cards.
 */
const GLINT_ORDER = [5, 0, 10, 3, 8, 1, 6, 11, 2, 9, 4, 7] as const;

/**
 * The pierced screen behind the shelf: one `<pattern>` repeat of the star-and-hexagon lattice,
 * faint, in the story's own gold on the night panel — used exactly as its geometry file
 * instructs, as voids over a wash.
 * The radial mask fades it out so the texture never paints a hard rectangle inside the panel.
 */
function JaaliBackdrop() {
  const tile = jaaliTile(24, 0.22);
  return (
    <div
      className="pointer-events-none absolute inset-0 text-gold-300"
      style={{
        maskImage: "radial-gradient(85% 85% at 50% 42%, black 35%, transparent 88%)",
        WebkitMaskImage: "radial-gradient(85% 85% at 50% 42%, black 35%, transparent 88%)"
      }}
    >
      <svg className="h-full w-full" role="presentation">
        <defs>
          {/* One PLATFORM_PILLARS per page (registry `allowMultiple: false`), so this id is unique. */}
          <pattern
            id="pillars-jaali"
            width={tile.width}
            height={tile.height}
            patternUnits="userSpaceOnUse"
          >
            {tile.stars.map((d, index) => (
              <path key={`star-${index}`} d={d} fill="currentColor" opacity={0.1} />
            ))}
            {tile.hexes.map((d, index) => (
              <path key={`hex-${index}`} d={d} fill="currentColor" opacity={0.06} />
            ))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pillars-jaali)" />
      </svg>
    </div>
  );
}

export function ArchiveFigure() {
  return (
    <>
      <JaaliBackdrop />
      <div className="absolute inset-0 flex items-center justify-center p-3">
        <div className="relative grid w-full grid-cols-4 gap-2">
          {CARD_SCATTER.map((seat, index) => (
            <span
              key={index}
              data-pillar-card
              data-dx={seat.dx}
              data-dy={seat.dy}
              data-rot={seat.rot}
              className="cxa-pillars-tile block rounded border border-gold-300/25 bg-white/5 p-1.5 shadow-sm backdrop-blur-[1px]"
            >
              {/* The delay rides a custom property because the glint is the `::after`, which an
                  inline `animation-delay` cannot reach; a negative delay starts every card
                  mid-cycle, so the walk is already under way on the first frame. */}
              <span
                className="cxa-pillars-glint relative block h-1 w-2/3 rounded-full bg-gold-300/80"
                style={
                  {
                    "--glint-delay": `${GLINT_ORDER.indexOf(index as (typeof GLINT_ORDER)[number]) * -0.8}s`
                  } as CSSProperties
                }
              />
              <span className="mt-1 block h-0.5 w-full rounded-full bg-white/20" />
              <span className="mt-0.5 block h-0.5 w-4/5 rounded-full bg-white/15" />
            </span>
          ))}
          <span className="cxa-pillars-sweep" />
        </div>
      </div>
    </>
  );
}
