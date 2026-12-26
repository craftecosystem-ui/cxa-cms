/**
 * FaqSection — questions that open to reveal their answers, plus the structured data that lets a
 * search engine show them without the reader ever arriving here.
 *
 * A Server Component. The disclosure state lives in `./faq/FaqList`, which is the client half; this
 * file stays on the server because `serializeJsonLd` comes from `lib/seo.ts`, and that module is
 * `server-only`. `Reveal` is the only other client piece.
 *
 * IT ENTERS ON THE HOUSE REVEAL, like every other content block. A page built as call to action →
 * questions → text where only the middle block snaps into place fully formed reads as a rendering
 * fault rather than as restraint, and there is no reason for this one to be the exception.
 *
 * ⚠ IT ASKS FOR `amount="some"` RATHER THAN THE DEFAULT, and that is the one thing to preserve if this
 * ever moves. How tall the block is belongs to the editor — a Centre's FAQ can easily run to thirty
 * questions — and framer hands `amount` to an IntersectionObserver as a threshold: an element more
 * than about three viewports tall can NEVER reach the default 0.3, because it can never have that
 * much of itself on screen at once. The reveal would then never fire and the whole set of questions
 * would sit at `opacity: 0` for ever, present in the DOM and invisible on the page.
 *
 * ⚠ THE JSON-LD GOES THROUGH `serializeJsonLd`, NEVER `JSON.stringify`. An answer containing
 * `</script>` — and an answer about writing HTML very well might — would otherwise close the element
 * early, and everything after it would be parsed as page markup. The helper escapes `<`, `>` and `&`
 * for exactly that (contract §9 / lib/seo.ts).
 *
 * ONLY COMPLETE PAIRS ARE DESCRIBED TO A CRAWLER. A `Question` with an empty `acceptedAnswer` is
 * invalid structured data and gets the whole block ignored, so a half-written entry is drawn on the
 * page and left out of the graph rather than taking the rest of the questions down with it.
 *
 * ⚠ THE HEADING IS STRUCTURALLY REQUIRED HERE AND IS THEREFORE ALWAYS RENDERED. `FaqList` wraps every
 * question's trigger in an `<h3>` (components/sections/faq/FaqList.tsx), so a block with no `<h2>` of its own
 * takes the page from `<h1>` straight to `<h3>`: a level missing from the outline a screen-reader user
 * navigates by (contract §11). The heading is also the only thing that NAMES the set of questions —
 * without it the accordion is a run of unrelated triggers with nothing saying what they have in common.
 * A heading an editor cleared is taken OFF SCREEN rather than invented; see the comment on it below.
 */

import "@/components/sections/faq/faq.css";

import type { PageSection } from "@/lib/models";

import { Reveal } from "@/components/motion/Reveal";
import { FaqList } from "@/components/sections/lazy-islands";
import { SectionHeading } from "@/components/site/SectionHeading";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";
import { messagesFor } from "@/lib/i18n/messages";
import type { FaqSectionData } from "@/lib/sections/schema";
import { serializeJsonLd } from "@/lib/seo";
import { slugify } from "@/lib/utils";

/**
 * Each question's anchor, so `/about#who-leads-the-centre` opens it. Made from the question, and
 * numbered when two questions slug alike or when the question has no Latin letters to slug from (a
 * Hindi or Bengali page), so every id on the block is present, unique and in the server markup.
 */
function questionIds(questions: readonly string[]): string[] {
  const taken = new Set<string>();
  return questions.map((question, index) => {
    const base = slugify(question) || `question-${index + 1}`;
    let id = base;
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
    taken.add(id);
    return id;
  });
}

export interface FaqSectionProps {
  /** The block's language: the page's when the block is translated, English otherwise. */
  locale?: Locale;
  data: FaqSectionData;
  section: PageSection;
}

export function FaqSection({ data, section, locale = DEFAULT_LOCALE }: FaqSectionProps) {
  // A question with no wording cannot be a trigger — there would be nothing to press or announce.
  const asked = data.items.filter((item) => item.question.length > 0);
  if (asked.length === 0) return null;
  const ids = questionIds(asked.map((item) => item.question));
  const items = asked.map((item, index) => ({ ...item, id: ids[index] ?? `question-${index + 1}` }));

  const answered = items.filter((item) => item.answer.length > 0);

  const heading = data.heading.trim();
  const eyebrow = data.eyebrow.trim();
  const body = data.body.trim();
  /** Is any of the header visible? Only then does it take space above the questions. */
  const showsHeader = Boolean(heading || eyebrow || body);

  return (
    <section id={`s-${section.id}`} data-anchor="" className="py-20 md:py-28">
      {answered.length > 0 ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: answered.map((item) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: { "@type": "Answer", text: item.answer }
              }))
            })
          }}
        />
      ) : null}

      {/*
        The page's content column, not the narrow measure: the owner asked for the questions to span the
        page so they are easier to read (27 December 2026). The answers keep their own line length in
        faq.css, and a wide screen sets the questions in two columns. `faq-wrap` is the hook a skinned
        page uses to put the column on its own grid (`aboutSkin` does, for `.ds-wrap`).
      */}
      <div className="shell faq-wrap">
        {/*
          The heading and the questions rise together, as one block: they are one thought, and the
          JSON-LD above stays outside so a crawler is never asked to read a `<script>` out of an
          animated box. See the header for why the threshold is `some`.
        */}
        <Reveal amount="some">
          {/*
            The fallback is the block's own name — "Questions and answers", its `SECTION_REGISTRY`
            label — in the page's language (`shared.blocks.fallbackHeadings`). `sr-only` is what honours the editor's decision: they wanted no heading ON THE
            PAGE, and putting visible copy there that nobody wrote is the worse of the two failures.

            The margin is gated on there being something to see, so a header that exists only for the
            outline does not leave 40px of empty space above the first question.
          */}
          <SectionHeading
            eyebrow={eyebrow || undefined}
            title={heading || messagesFor(locale).shared.blocks.fallbackHeadings.FAQ}
            titleClassName={heading ? undefined : "sr-only"}
            description={body || undefined}
            className={showsHeader ? "mb-10" : undefined}
          />

          <FaqList items={items} allowMultipleOpen={data.allowMultipleOpen} locale={locale} />
        </Reveal>
      </div>
    </section>
  );
}
