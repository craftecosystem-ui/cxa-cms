import "@/components/site/ds/design-system.css";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Mail } from "lucide-react";

import { RichText } from "@/components/RichText";
import { blockAnchor, blockFrame, type SectionSkin, type SkinBlock, type SkinnedBlock } from "@/components/sections/SectionRenderer";
import type { BreadcrumbItem } from "@/components/site/Breadcrumbs";
import { MediaFrame } from "@/components/site/ds/MediaFrame";
import { StageHero } from "@/components/site/ds/NightStage";
import { dataOf, linkHref, words } from "@/components/site/ds/skinParts";
import type { Locale } from "@/lib/i18n/locales";
import { messagesFor } from "@/lib/i18n/messages";
import { richTextStrings } from "@/lib/i18n/voice";
import { pictureFromMap } from "@/lib/media/screens";
import { mediaAlt } from "@/lib/media/url";
import { isEmptyRichText, parseRichText } from "@/lib/richtext";
import type { SectionPayloads } from "@/lib/sections/schema";
import { cn } from "@/lib/utils";

export interface PageSkinContext {
  locale: Locale;
  crumbs: readonly BreadcrumbItem[];
}

type Cta = SectionPayloads["CTA"]["primaryCta"];

function Button({ block, cta, tone, small, locale }: { block: SkinBlock; cta: Cta; tone: "pri" | "gho"; small?: boolean; locale: Locale }) {
  const target = cta.label.trim() ? linkHref(cta.href, locale) : null;
  if (!target) return null;
  return (
    <Link className={cn("ds-btn", tone === "pri" ? "is-pri" : "is-gho", small && "is-sm")} href={target}>
      {words(block, cta.label)}
      {tone === "pri" ? <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" /> : null}
    </Link>
  );
}

function Opening({ block, data, context }: { block: SkinBlock; data: SectionPayloads["HERO"]; context: PageSkinContext }) {
  const text = messagesFor(context.locale);
  const media = data.backgroundKind === "image" && data.backgroundMediaId.trim() ? (block.resolved.media[data.backgroundMediaId] ?? null) : null;
  const picture = media ? pictureFromMap(data.backgroundMediaId, data.backgroundMediaScreens, block.resolved.media) : null;
  const primary = <Button block={block} cta={data.primaryCta} tone="pri" locale={context.locale} />;
  const secondary = <Button block={block} cta={data.secondaryCta} tone="gho" locale={context.locale} />;
  const accent = words(block, data.headlineAccent);
  const hasActions = Boolean(data.primaryCta.label.trim() || data.secondaryCta.label.trim());
  return (
    <div {...blockAnchor(block)}>
      <StageHero
        crumbs={context.crumbs}
        crumbsLabel={text.shared.breadcrumbs.label}
        eyebrow={words(block, data.eyebrow) ?? undefined}
        titleId="page-title"
        title={
          <>
            {words(block, data.headline)}
            {accent ? (
              <>
                {" "}
                <span className="ds-accent">{accent}</span>
              </>
            ) : null}
          </>
        }
        deck={words(block, data.body) ?? undefined}
        actions={
          hasActions ? (
            <>
              {primary}
              {secondary}
            </>
          ) : undefined
        }
        media={
          media ? (
            <MediaFrame
              media={media}
              picture={picture}
              ratio="a43"
              alt={mediaAlt(media)}
              credit={media.credit?.trim() || undefined}
              sizes="(max-width: 700px) 100vw, 45vw"
              priority
            />
          ) : undefined
        }
        mandala="page"
        copyFrame={blockFrame(block)}
      />
    </div>
  );
}

function Prose({ block, data, locale }: { block: SkinBlock; data: SectionPayloads["RICH_TEXT"]; locale: Locale }) {
  const doc = parseRichText(data.body);
  const eyebrow = words(block, data.eyebrow);
  const heading = words(block, data.heading);
  return (
    <div className={cn(data.width === "wide" && "ds-c12", "ds-stack ds-g16")} {...blockAnchor(block)} {...blockFrame(block)}>
      {eyebrow ? <p className="ds-eyebrow">{eyebrow}</p> : null}
      {heading ? <h2 className="ds-h3">{heading}</h2> : null}
      {isEmptyRichText(doc) ? null : <RichText value={doc} variant="ds" strings={richTextStrings(locale, messagesFor(locale))} />}
    </div>
  );
}

function Quote({ block, data }: { block: SkinBlock; data: SectionPayloads["QUOTE"] }) {
  const who = [data.attribution.trim(), data.role.trim()].filter(Boolean).join(", ");
  return (
    <div className="ds-prose" {...blockAnchor(block)} {...blockFrame(block)}>
      <blockquote>
        “{data.quote.trim()}”{who ? <cite>{who}</cite> : null}
      </blockquote>
    </div>
  );
}

function Callout({ block, data, locale }: { block: SkinBlock; data: SectionPayloads["CTA"]; locale: Locale }) {
  const Icon = /newsletter/.test(data.primaryCta.href) ? Mail : Compass;
  const eyebrow = words(block, data.eyebrow);
  const body = words(block, data.body);
  return (
    <aside className="ds-c5 ds-side" {...blockAnchor(block)}>
      <div className="ds-cms-callout" {...blockFrame(block)}>
        <span className="ds-ring is-s">
          <Icon aria-hidden="true" className="ds-ic" />
        </span>
        <div className="ds-stack ds-g12">
          {eyebrow ? <p className="ds-eyebrow">{eyebrow}</p> : null}
          <h2 className="ds-h4">{words(block, data.heading)}</h2>
          {body ? <p className="ds-p ds-muted">{body}</p> : null}
          <div className="ds-btn-row is-center">
            <Button block={block} cta={data.primaryCta} tone="pri" small locale={locale} />
            <Button block={block} cta={data.secondaryCta} tone="gho" small locale={locale} />
          </div>
        </div>
      </div>
    </aside>
  );
}

function Actions({ block, data, locale }: { block: SkinBlock; data: SectionPayloads["CTA"]; locale: Locale }) {
  return (
    <div className="ds-c12" {...blockAnchor(block)}>
      <div className="ds-btn-row is-center ds-cms-actions">
        <Button block={block} cta={data.primaryCta} tone="pri" locale={locale} />
        <Button block={block} cta={data.secondaryCta} tone="gho" locale={locale} />
      </div>
    </div>
  );
}

function Timeline({ block, data }: { block: SkinBlock; data: SectionPayloads["TIMELINE"] }) {
  const eyebrow = words(block, data.eyebrow);
  const heading = words(block, data.heading);
  const body = words(block, data.body);
  const entries = data.entries.filter((entry) => entry.title.trim() || entry.year.trim());
  return (
    <div className="ds-stack ds-g20" {...blockAnchor(block)} {...blockFrame(block)}>
      {eyebrow ? <p className="ds-eyebrow">{eyebrow}</p> : null}
      {heading ? <h2 className="ds-h3">{heading}</h2> : null}
      {body ? <p className="ds-p ds-muted">{body}</p> : null}
      <ol className="ds-cms-tl">
        {entries.map((entry, index) => (
          <li key={`${index}-${entry.year}`}>
            <span className="ds-n">{entry.year.trim()}</span>
            <div className="ds-stack ds-g4">
              <b>{entry.title.trim()}</b>
              {entry.body.trim() ? <span className="ds-meta">{entry.body.trim()}</span> : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

type Span = "narrow" | "wide" | "side";

function bandPiece(block: SkinBlock, locale: Locale, calloutUsed: boolean): { node: ReactNode; span: Span } | null {
  if (block.type === "RICH_TEXT") {
    const data = dataOf(block, "RICH_TEXT");
    if (!data || data.layout !== "left" || data.alignment !== "left") return null;
    return { node: <Prose key={block.section.id} block={block} data={data} locale={locale} />, span: data.width === "wide" ? "wide" : "narrow" };
  }
  if (block.type === "QUOTE") {
    const data = dataOf(block, "QUOTE");
    if (!data || !data.quote.trim() || data.portraitMediaId.trim() || data.alignment === "right") return null;
    return { node: <Quote key={block.section.id} block={block} data={data} />, span: "narrow" };
  }
  if (block.type === "TIMELINE") {
    const data = dataOf(block, "TIMELINE");
    if (!data || data.orientation !== "vertical" || data.entries.length === 0 || data.entries.some((entry) => entry.mediaId.trim())) return null;
    return { node: <Timeline key={block.section.id} block={block} data={data} />, span: "narrow" };
  }
  if (block.type === "CTA") {
    const data = dataOf(block, "CTA");
    if (!data || !(data.primaryCta.label.trim() || data.secondaryCta.label.trim()) || data.alignment === "right") return null;
    if (!data.heading.trim() && !data.eyebrow.trim() && !data.body.trim() && data.alignment === "center") return { node: <Actions key={block.section.id} block={block} data={data} locale={locale} />, span: "wide" };
    if (data.heading.trim() && data.tone === "quiet" && !calloutUsed) {
      return { node: <Callout key={block.section.id} block={block} data={data} locale={locale} />, span: "side" };
    }
  }
  return null;
}

export function pageSkin(context: PageSkinContext): SectionSkin {
  return (blocks) => {
    const out: SkinnedBlock[] = [];
    let opened = false;
    let band: { node: ReactNode; span: Span; key: string }[] = [];
    let calloutUsed = false;
    const close = () => {
      const lead = band[0];
      if (!lead) return;
      const cells: ReactNode[] = [];
      let column: { node: ReactNode; key: string }[] = [];
      let side: ReactNode = null;
      const settle = () => {
        const first = column[0];
        if (first) {
          cells.push(
            <div key={`col-${first.key}`} className="ds-c7 ds-cms-col">
              {column.map((piece) => piece.node)}
            </div>
          );
        }
        if (side) cells.push(side);
        column = [];
        side = null;
      };
      for (const piece of band) {
        if (piece.span === "narrow") column.push(piece);
        else if (piece.span === "side") side = piece.node;
        else {
          settle();
          cells.push(piece.node);
        }
      }
      settle();
      out.push({
        type: "RICH_TEXT",
        node: (
          <section key={`band-${lead.key}`} className="ds-band">
            <div className="ds-wrap ds-grid ds-cms-band">{cells}</div>
          </section>
        )
      });
      band = [];
    };
    for (const block of blocks) {
      if (block.type === "HERO" && !opened) {
        const data = dataOf(block, "HERO");
        if (data && data.headline.trim() && data.backgroundKind !== "video" && !data.showStory) {
          opened = true;
          close();
          out.push({ type: block.type, node: <Opening key={block.section.id} block={block} data={data} context={context} /> });
          continue;
        }
      }
      const piece = bandPiece(block, context.locale, calloutUsed);
      if (piece) {
        band.push({ node: piece.node, span: piece.span, key: block.section.id });
        if (piece.span === "side") calloutUsed = true;
        continue;
      }
      close();
      out.push({ type: block.type, node: block.node });
    }
    close();
    return out;
  };
}
