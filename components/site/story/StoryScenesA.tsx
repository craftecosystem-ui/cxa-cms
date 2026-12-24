"use client";

/**
 * StoryScenesA — the first half of the cinematic story: chapters 02–08 of the owner's script.
 *
 * Every scene is a pure choreography of the SUPPLIED copy — the words are the owner's, verbatim, in
 * `home.story` of lib/i18n/messages and handed in as `words`, with the script's ALL-CAPS realised as
 * a type treatment in `BigLine` rather than typed into the strings (see storyShared). A scene
 * renders everything it will ever say in the HTML immediately;
 * only opacity and transform arrive late. Under reduced motion every displacement collapses to
 * zero and the phrases simply fade in on the same clock (the factories in storyShared gate it).
 *
 * The delays inside each scene are the choreography — the "beats" the script asks for ("Give them
 * one strong statement… Then… And finally") — and each scene's total runtime lives beside its
 * entry in CinematicStory's SCENES table. Change one and the other must move with it, or a scene
 * will be cut off mid-thought / sit finished and dead.
 */

import { motion } from "framer-motion";

import { markEnglish } from "@/components/site/text-nodes";
import { cn } from "@/lib/utils";
import {
  AMBIENT,
  BigLine,
  CENTRE_NAME,
  Chip,
  EASE,
  FlowArrow,
  Kicker,
  phrase,
  quiet,
  Stage,
  SupportLine,
  type SceneProps
} from "@/components/site/story/storyShared";

// ─────────────────────────────────────────────────────────────────────────────
// 02 · The opening statement
// ─────────────────────────────────────────────────────────────────────────────

export function SceneCraft({ reduce, words }: SceneProps) {
  return (
    <Stage>
      <motion.div variants={phrase(reduce, 0.3)} initial="hidden" animate="visible">
        <BigLine as="h2">{words.opening}</BigLine>
      </motion.div>
      <motion.div variants={quiet(reduce, 2.0)} initial="hidden" animate="visible">
        <SupportLine className="mt-6">{words.carries}</SupportLine>
      </motion.div>
    </Stage>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 02 · …progressively — the five ways of knowing, then the landing
// ─────────────────────────────────────────────────────────────────────────────

export function SceneKnowing({ reduce, words }: SceneProps) {
  const KNOWING_LINES = words.knowing;
  return (
    <Stage>
      <div className="flex flex-col items-center gap-2">
        {KNOWING_LINES.map((line, index) => (
          <motion.p
            key={line}
            variants={phrase(reduce, 0.3 + index * 0.55, 14)}
            initial="hidden"
            animate="visible"
            className={cn(
              "font-display text-xl font-semibold text-white/85 sm:text-2xl",
              // The last of the five is the turn of the thought, so it carries the accent.
              index === KNOWING_LINES.length - 1 && "text-gold-300"
            )}
          >
            {line}
          </motion.p>
        ))}
      </div>
      <motion.div variants={phrase(reduce, 3.6)} initial="hidden" animate="visible">
        <BigLine as="h2" className="mt-9">{words.livingBody}</BigLine>
      </motion.div>
    </Stage>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 03 · The human element
// ─────────────────────────────────────────────────────────────────────────────

export function SceneHands({ reduce, words }: SceneProps) {
  return (
    <Stage>
      <motion.div variants={phrase(reduce, 0.3)} initial="hidden" animate="visible">
        <BigLine as="h2">{words.behind}</BigLine>
      </motion.div>
      <motion.div variants={quiet(reduce, 1.5)} initial="hidden" animate="visible">
        <SupportLine className="mt-6">{words.passed}</SupportLine>
      </motion.div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
        {words.transmission.map((word, index) => (
          <motion.span
            key={word}
            variants={phrase(reduce, 3.0 + index * 0.4, 10)}
            initial="hidden"
            animate="visible"
          >
            <Chip>{word}</Chip>
          </motion.span>
        ))}
      </div>

      <motion.div variants={quiet(reduce, 5.2)} initial="hidden" animate="visible">
        <SupportLine className="mt-8 text-white/60">{words.dispersed}</SupportLine>
      </motion.div>
    </Stage>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 04 · The problem — the disconnected constellation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Where the four disconnected fields of `words.apart` sit, by position, as viewport offsets from the
 * stage centre. Hand-placed rather than computed so the composition can be judged as a picture;
 * deliberately asymmetric, because "scattered" drawn symmetrically reads as arranged. `drift` is the
 * same seat pushed ~12% further out — the "all initially disconnected" told as a slow outward drift.
 * Precomputed numbers in ONE unit, because framer interpolates "-30vw → -33.6vw" and cannot
 * interpolate into `calc()`.
 */
const APART_SEATS = [
  { x: -30, y: -16, driftX: -33.6, driftY: -17.9 },
  { x: 30, y: -10, driftX: 33.6, driftY: -11.2 },
  { x: -26, y: 16, driftX: -29.1, driftY: 17.9 },
  { x: 28, y: 18, driftX: 31.4, driftY: 20.2 }
] as const;

export function SceneFragments({ reduce, words }: SceneProps) {
  return (
    <Stage>
      <motion.div variants={phrase(reduce, 0.3)} initial="hidden" animate="visible">
        <BigLine as="h2">{words.fragmented}</BigLine>
      </motion.div>
      <motion.div variants={quiet(reduce, 1.6)} initial="hidden" animate="visible">
        <SupportLine className="mt-6">{words.exists}</SupportLine>
      </motion.div>

      {/* The connected chain: the one line of transmission that DOES exist today. */}
      <div className="mt-9 flex flex-col items-center">
        {words.chain.map((word, index) => (
          <div key={word} className="flex flex-col items-center">
            {index > 0 ? <FlowArrow reduce={reduce} delay={3.6 + index * 0.45} /> : null}
            <motion.span
              variants={phrase(reduce, 3.4 + index * 0.45, 10)}
              initial="hidden"
              animate="visible"
            >
              <Chip className="border-gold-300/30 text-gold-200">{word}</Chip>
            </motion.span>
          </div>
        ))}
      </div>

      {/* The four fields, adrift. They drift OUTWARD a little as they appear — disconnection told
          as motion — and under reduced motion they are simply seated apart, which says the same
          thing standing still. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden items-center justify-center sm:flex">
        {words.apart.map((word, index) => {
          const seat = APART_SEATS[index] ?? APART_SEATS[0];
          return (
            <motion.span
              key={word}
              initial={{
                opacity: 0,
                x: `${seat.x}vw`,
                y: `${seat.y}vh`,
                scale: reduce ? 1 : 0.94
              }}
              animate={{
                opacity: 0.55,
                scale: 1,
                x: `${reduce ? seat.x : seat.driftX}vw`,
                y: `${reduce ? seat.y : seat.driftY}vh`
              }}
              transition={{
                duration: reduce ? 0 : AMBIENT.drift,
                ease: EASE,
                delay: 4.6 + index * 0.2
              }}
              className="absolute"
            >
              <Chip className="border-white/10 text-white/60">{word}</Chip>
            </motion.span>
          );
        })}
      </div>

      {/* What the picture says, said — the four names repeat for a reader who cannot see the
          constellation (it is hidden on small screens and aria-hidden everywhere). */}
      <motion.p
        variants={quiet(reduce, 5.4)}
        initial="hidden"
        animate="visible"
        className="mt-8 text-sm text-white/50 sm:sr-only"
      >
        {words.apartLine}
      </motion.p>
    </Stage>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 05 · The question
// ─────────────────────────────────────────────────────────────────────────────

export function SceneQuestion({ reduce, words }: SceneProps) {
  return (
    <Stage>
      <motion.div variants={phrase(reduce, 0.3)} initial="hidden" animate="visible">
        <BigLine as="h2">{words.connectIt}</BigLine>
      </motion.div>

      <div className="mt-8 flex flex-col items-center gap-3">
        {words.whatIfs.map((question, index) => (
          <motion.p
            key={question}
            variants={phrase(reduce, 1.7 + index * 1.15, 12)}
            initial="hidden"
            animate="visible"
            className="max-w-[52ch] text-base leading-relaxed text-white/70 sm:text-lg sm:leading-7"
          >
            {question}
          </motion.p>
        ))}
      </div>

      {/* Where AI enters the narrative — the script's own stage direction. Gold, because the story
          has been saving the accent for exactly this turn. */}
      <motion.div variants={phrase(reduce, 5.6)} initial="hidden" animate="visible">
        <BigLine className="mt-10 text-gold-300">{words.aiConnection}</BigLine>
      </motion.div>
    </Stage>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 06 · The Centre appears
// ─────────────────────────────────────────────────────────────────────────────

export function SceneCentre({ reduce, words, locale }: SceneProps) {
  const POSITIONING = words.positioning;
  return (
    <Stage>
      <motion.div variants={phrase(reduce, 0.3)} initial="hidden" animate="visible">
        <Kicker>{words.appears}</Kicker>
        <BigLine as="h2" className="mt-4">{markEnglish(words.begins, locale)}</BigLine>
      </motion.div>
      <motion.div variants={quiet(reduce, 1.8)} initial="hidden" animate="visible">
        <SupportLine className="mt-6">{words.platform}</SupportLine>
      </motion.div>

      {/* The positioning the owner called out as particularly important. The two "not"s land
          first and quiet; the extension lands last, gold and larger — the sentence the Centre
          stands on. */}
      <div className="mt-9 flex flex-col items-center gap-2.5">
        {POSITIONING.map((line, index) => {
          const last = index === POSITIONING.length - 1;
          return (
            <motion.p
              key={line}
              variants={phrase(reduce, 3.6 + index * 0.85, 12)}
              initial="hidden"
              animate="visible"
              className={cn(
                "font-display font-semibold",
                last ? "text-xl text-gold-300 sm:text-2xl" : "text-lg text-white/70 sm:text-xl"
              )}
            >
              {line}
            </motion.p>
          );
        })}
      </div>
    </Stage>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 07 · The core idea
// ─────────────────────────────────────────────────────────────────────────────

export function SceneIdea({ reduce, words }: SceneProps) {
  return (
    <Stage>
      <motion.div variants={phrase(reduce, 0.3)} initial="hidden" animate="visible">
        <BigLine as="h2">{words.connectExists}</BigLine>
      </motion.div>
      <motion.div variants={phrase(reduce, 1.2)} initial="hidden" animate="visible">
        <BigLine className="mt-2 text-gold-300">{words.discoverPossible}</BigLine>
      </motion.div>
      <motion.div variants={quiet(reduce, 2.5)} initial="hidden" animate="visible">
        <SupportLine className="mt-7">{words.seeks}</SupportLine>
      </motion.div>
    </Stage>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 08 · The ecosystem — many perspectives around one centre
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A member's seat on an ellipse around the centre plate, computed rather than measured. `vmin` keeps
 * the ring inside every viewport; the ellipse is wider than tall because the words are.
 */
function ringSeat(index: number, count: number): { x: string; y: string } {
  const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
  return {
    x: `${(Math.cos(angle) * 38).toFixed(2)}vmin`,
    y: `${(Math.sin(angle) * 27).toFixed(2)}vmin`
  };
}

export function SceneEcosystem({ reduce, words, locale }: SceneProps) {
  const ECOSYSTEM = words.ecosystem;
  return (
    <Stage>
      {/* The centre plate. */}
      <motion.div
        variants={phrase(reduce, 0.3, 12)}
        initial="hidden"
        animate="visible"
        className="rounded-2xl border border-gold-300/30 bg-white/5 px-7 py-4"
      >
        <p className="font-display text-lg font-extrabold uppercase tracking-[0.06em] text-white sm:text-xl">
          {markEnglish(CENTRE_NAME, locale)}
        </p>
      </motion.div>

      {/* The ring. Hidden from the accessibility tree — the list below is the readable account —
          and absent on small screens, where ten orbiting chips would collide with the plate. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden items-center justify-center sm:flex">
        {ECOSYSTEM.map((member, index) => {
          const seat = ringSeat(index, ECOSYSTEM.length);
          return (
            <motion.span
              key={member}
              initial={{
                opacity: 0,
                x: reduce ? seat.x : "0vmin",
                y: reduce ? seat.y : "0vmin",
                scale: reduce ? 1 : 0.9
              }}
              animate={{ opacity: 0.9, x: seat.x, y: seat.y, scale: 1 }}
              transition={{
                duration: reduce ? 0 : AMBIENT.ringArrive,
                ease: EASE,
                delay: 1.3 + index * 0.14
              }}
              className="absolute"
            >
              <Chip>{member}</Chip>
            </motion.span>
          );
        })}
      </div>

      {/* The readable account of the ring, and the phones' whole version of it. */}
      <motion.p
        variants={quiet(reduce, 1.6)}
        initial="hidden"
        animate="visible"
        className="mt-6 max-w-[44ch] text-sm leading-relaxed text-white/60 sm:sr-only"
      >
        {words.everyone}
      </motion.p>

      <motion.div variants={phrase(reduce, 3.6)} initial="hidden" animate="visible">
        <SupportLine className="mt-8 font-display text-lg font-semibold text-white sm:text-xl">
          {words.perspectives}
        </SupportLine>
      </motion.div>
    </Stage>
  );
}
