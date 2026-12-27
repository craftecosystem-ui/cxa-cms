"use client";

/**
 * PillarsStage — the client half of the PLATFORM_PILLARS block, and deliberately the smaller half.
 *
 * `PlatformPillarsSection` (a Server Component) renders every panel, every word, every card, chip
 * and stroke; this wraps that markup and adds ONLY scroll-scrubbed motion, through `useGsapScope` —
 * so reduced motion builds nothing, a failed chunk costs nothing, and teardown is total (that
 * hook's header owns those arguments). Every target is found by `data-pillar-*` attribute: a
 * contract between these two files, never a class somebody will restyle.
 *
 * What the scrub adds — and it RESTS in its final designed state, so the page with no JavaScript is
 * simply the finished page (contract §8):
 *
 *   1. THE RECORD CARDS assemble: each starts scattered and faded (its own `data-dx`/`data-dy`/
 *      `data-rot`, hand-seeded in pillars/ArchiveFigure.tsx) and settles into the neat grid,
 *      staggered by index inside one scrubbed timeline. Opacity never starts below 0.2 — the
 *      resting design is the lit grid; the scrub only rewinds it, never hides it.
 *   0. THE AMBIENT PAUSE: one trigger flips `data-pillars-ambient` on the scope, and
 *      app/platform-pillars.css pauses every CSS loop in the three drawings (the field record's
 *      journey, the intelligence layer's answer, the archive's glint) while the section is off
 *      screen — the cinematic story's own economy. GSAP never touches anything those loops move:
 *      the cards' glint is their title bar's `::after`, and the other two drawings are CSS alone.
 *
 * `ease: "none"` on every scrub, always — an eased scrub moves at a different speed from the
 * reader's hand and reads as lag, not craft (StoryStage says the same).
 */

import type { ReactNode } from "react";

import { useGsapScope } from "@/components/motion/gsap/useGsapScope";

export function PillarsStage({ children }: { children: ReactNode }) {
  const scopeRef = useGsapScope<HTMLDivElement>(({ gsap, ScrollTrigger, q, scope }) => {
    // ── 0. The ambient pause ────────────────────────────────────────────────
    // `onToggle` fires only on CHANGE, so a page that loads with the section off screen would run
    // the loops until the first crossing. Seed the attribute from the trigger's initial state.
    const ambient = ScrollTrigger.create({
      trigger: scope,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => scope.setAttribute("data-pillars-ambient", self.isActive ? "on" : "off")
    });
    scope.setAttribute("data-pillars-ambient", ambient.isActive ? "on" : "off");
    const sign = getComputedStyle(scope).direction === "rtl" ? -1 : 1;

    // ── 1. The record cards assemble ────────────────────────────────────────
    // One scrubbed timeline, a fromTo per card at a position staggered by index — per-card tweens
    // because each card has its OWN scatter, which a single `stagger` option cannot express. The
    // trigger is the panel by data contract, never `closest("div")` (the self-referential-trigger
    // trap CinematicScrollStage documents).
    const cards = q("[data-pillar-card]");
    if (cards.length > 0) {
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: cards[0]?.closest("[data-pillar='bases']") ?? scope,
          start: "top 88%",
          end: "center 45%",
          scrub: true
        }
      });
      cards.forEach((card, index) => {
        const dx = (Number(card.dataset.dx) || 0) * sign;
        const dy = Number(card.dataset.dy) || 0;
        const rot = (Number(card.dataset.rot) || 0) * sign;
        timeline.fromTo(
          card,
          { x: dx, y: dy, rotation: rot, opacity: 0.2 },
          { x: 0, y: 0, rotation: 0, opacity: 1, ease: "none", duration: 1 },
          index * 0.06
        );
      });
    }
  }, []);

  return <div ref={scopeRef}>{children}</div>;
}
