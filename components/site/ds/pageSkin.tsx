import "@/components/site/ds/design-system.css";

import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Mail } from "lucide-react";

import { RichText } from "@/components/RichText";
import { LightboxTrigger, MediaLightboxProvider } from "@/components/sections/lazy-islands";
import { blockAnchor, blockFrame, type SectionSkin, type SkinBlock, type SkinnedBlock } from "@/components/sections/SectionRenderer";
import type { BreadcrumbItem } from "@/components/site/Breadcrumbs";
import { CraftPhoto } from "@/components/site/CraftPhoto";
import { FrameFilm } from "@/components/site/ds/FrameFilm";
import { MediaFrame } from "@/components/site/ds/MediaFrame";
import { StageHero } from "@/components/site/ds/NightStage";
import { dataOf, linkHref, words } from "@/components/site/ds/skinParts";
import { StoryInvite } from "@/components/site/story/StoryInvite";
import { fill, formatCount } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locales";
import { englishFallback, messagesFor } from "@/lib/i18n/messages";
import { richTextStrings } from "@/lib/i18n/voice";
import { craftImage } from "@/lib/media/craft-imagery";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { mediaAlt, pickVariant, publicObjectUrl, type MediaLike } from "@/lib/media/url";
import { isEmptyRichText, isShortRichText, parseRichText } from "@/lib/richtext";
import { galleryRowsFor, type GalleryImageRow } from "@/lib/sections/resolve";
import type { SectionPayloads } from "@/lib/sections/schema";
import { cn } from "@/lib/utils";

export interface PageSkinContext {
  locale: Locale;
  crumbs: readonly BreadcrumbItem[];
}

type Cta = SectionPayloads["CTA"]["primaryCta"];
type Align = "left" | "center" | "right";

const SPLIT_SIZES = "(max-width: 700px) 100vw, 40vw";

function Button({ block, cta, tone, small, locale }: { block: SkinBlock; cta: Cta; tone: "pri" | "gho"; small?: boolean; locale: Locale }) {
  const target = cta.label.trim() ? linkHref(cta.href, locale) : null;
  if (!target) return null;
  return (
    <Link className={cn("ds-btn", tone === "pri" ? "is-pri" : "is-gho", small && "is-sm")} href={target}>
      {words(block, cta.label)}
      {tone === "pri" && !small ? <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" /> : null}
    </Link>
  );
}

function rowAlign(alignment: Align): string | null {
  if (alignment === "left") return null;
  return alignment === "right" ? "is-end" : "is-center";
}

function filmOf(media: MediaLike): MediaLike {
  return {
    objectKey: media.objectKey,
    width: media.width,
    height: media.height,
    altText: media.altText,
    blurDataUrl: media.blurDataUrl,
    cropX: media.cropX,
    cropY: media.cropY,
    cropWidth: media.cropWidth,
    cropHeight: media.cropHeight,
    variants: media.variants?.map((variant) => ({ label: variant.label, format: variant.format, objectKey: variant.objectKey, width: variant.width }))
  };
}

function openingMedia(block: SkinBlock, data: SectionPayloads["HERO"]): ReactNode {
  const id = data.backgroundMediaId.trim();
  const media = id ? (block.resolved.media[id] ?? null) : null;
  if (!media) return null;
  const credit = media.credit?.trim() || undefined;
  const sizes = "(max-width: 700px) 100vw, 45vw";
  if (data.backgroundKind === "video") {
    return <FrameFilm media={filmOf(media)} src={publicObjectUrl(media.objectKey)} still={pickVariant(media, 1600) !== null} credit={credit} sizes={sizes} />;
  }
  if (data.backgroundKind !== "image") return null;
  return (
    <MediaFrame
      media={media}
      picture={pictureFromMap(id, data.backgroundMediaScreens, block.resolved.media)}
      ratio="a43"
      alt={mediaAlt(media)}
      credit={credit}
      sizes={sizes}
      priority
    />
  );
}

function Opening({ block, data, context }: { block: SkinBlock; data: SectionPayloads["HERO"]; context: PageSkinContext }) {
  const text = messagesFor(context.locale);
  const primary = <Button block={block} cta={data.primaryCta} tone="pri" locale={context.locale} />;
  const secondary = <Button block={block} cta={data.secondaryCta} tone="gho" locale={context.locale} />;
  const accent = words(block, data.headlineAccent);
  const hasActions = Boolean(data.primaryCta.label.trim() || data.secondaryCta.label.trim());
  const media = openingMedia(block, data);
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
        media={media ?? undefined}
        mandala="page"
        copyFrame={blockFrame(block)}
      >
        {data.showStory ? <StoryInvite className="ds-after-h1 ds-story-invite" words={text.home.story} locale={context.locale} /> : null}
      </StageHero>
    </div>
  );
}

function Passage({ block, data, locale, centre }: { block: SkinBlock; data: SectionPayloads["RICH_TEXT"]; locale: Locale; centre?: boolean }) {
  const doc = parseRichText(data.body);
  const eyebrow = words(block, data.eyebrow);
  const heading = words(block, data.heading);
  return (
    <>
      {eyebrow ? <p className="ds-eyebrow">{eyebrow}</p> : null}
      {heading ? <h2 className="ds-h3">{heading}</h2> : null}
      {isEmptyRichText(doc) ? null : (
        <div className={cn(centre === false && "ds-cms-long")}>
          <RichText value={doc} variant="ds" strings={richTextStrings(locale, messagesFor(locale))} />
        </div>
      )}
    </>
  );
}

function Prose({ block, data, locale }: { block: SkinBlock; data: SectionPayloads["RICH_TEXT"]; locale: Locale }) {
  const align = rowAlign(data.alignment);
  return (
    <div className={cn(data.width === "wide" && "ds-c12", "ds-stack ds-g16", align && cn("ds-cms-text", align))} {...blockAnchor(block)} {...blockFrame(block)}>
      <Passage block={block} data={data} locale={locale} />
    </div>
  );
}

function Pushed({ block, data, locale }: { block: SkinBlock; data: SectionPayloads["RICH_TEXT"]; locale: Locale }) {
  return (
    <div className="ds-c7 ds-cms-push ds-stack ds-g16" {...blockAnchor(block)} {...blockFrame(block)}>
      <Passage block={block} data={data} locale={locale} />
    </div>
  );
}

function Centred({ block, data, locale }: { block: SkinBlock; data: SectionPayloads["RICH_TEXT"]; locale: Locale }) {
  return (
    <div className="ds-c8 ds-cms-mid ds-stack ds-g16" {...blockAnchor(block)} {...blockFrame(block)}>
      <Passage block={block} data={data} locale={locale} centre={isShortRichText(parseRichText(data.body))} />
    </div>
  );
}

function blockPicture(block: SkinBlock, mediaId: string, craftSlug: string, screens: ScreenFraming | null | undefined): ReactNode {
  const id = mediaId.trim();
  const media = id ? block.resolved.media[id] : undefined;
  if (media) {
    return (
      <MediaFrame
        media={media}
        picture={pictureFromMap(id, screens, block.resolved.media)}
        ratio="a32"
        radius={16}
        alt={mediaAlt(media)}
        credit={media.credit?.trim() || undefined}
        sizes={SPLIT_SIZES}
      />
    );
  }
  const craft = craftSlug.trim() ? craftImage(craftSlug.trim()) : null;
  if (craft) return <CraftPhoto image={craft} aspect="3 / 2" sizes={SPLIT_SIZES} showRegion={false} creditOverlay />;
  return null;
}

function Split({ block, data, locale, picture }: { block: SkinBlock; data: SectionPayloads["RICH_TEXT"]; locale: Locale; picture: ReactNode }) {
  return (
    <div className={cn("ds-c12 ds-cms-split", data.layout === "text-left-media-right" && "is-end")} {...blockAnchor(block)}>
      <div className="ds-cms-pic">{picture}</div>
      <div className="ds-stack ds-g16" {...blockFrame(block)}>
        <Passage block={block} data={data} locale={locale} />
      </div>
    </div>
  );
}

function Between({ block, data, locale, picture }: { block: SkinBlock; data: SectionPayloads["RICH_TEXT"]; locale: Locale; picture: ReactNode }) {
  const doc = parseRichText(data.body);
  const eyebrow = words(block, data.eyebrow);
  const heading = words(block, data.heading);
  return (
    <div className="ds-c12 ds-cms-between" {...blockAnchor(block)}>
      {eyebrow || heading ? (
        <div className="ds-stack ds-g16 ds-cms-mid" {...blockFrame(block)}>
          {eyebrow ? <p className="ds-eyebrow">{eyebrow}</p> : null}
          {heading ? <h2 className="ds-h3">{heading}</h2> : null}
        </div>
      ) : null}
      <div className="ds-cms-pic">{picture}</div>
      {isEmptyRichText(doc) ? null : (
        <div className={cn(isShortRichText(doc) && "ds-cms-mid")} {...blockFrame(block)}>
          <RichText value={doc} variant="ds" strings={richTextStrings(locale, messagesFor(locale))} />
        </div>
      )}
    </div>
  );
}

function Quote({ block, data }: { block: SkinBlock; data: SectionPayloads["QUOTE"] }) {
  const who = [data.attribution.trim(), data.role.trim()].filter(Boolean).join(", ");
  const id = data.portraitMediaId.trim();
  const face = id ? block.resolved.media[id] : undefined;
  return (
    <div className={cn("ds-prose", data.alignment === "right" && "ds-cms-text is-end")} {...blockAnchor(block)} {...blockFrame(block)}>
      <blockquote>
        “{data.quote.trim()}”
        {face ? (
          <div className="ds-cms-who">
            <MediaFrame
              media={face}
              picture={pictureFromMap(id, data.portraitMediaScreens, block.resolved.media)}
              ratio="a11"
              alt=""
              sizes="48px"
              className="ds-cms-face"
            />
            {who ? <cite>{who}</cite> : null}
          </div>
        ) : who ? (
          <cite>{who}</cite>
        ) : null}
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
      <div className={cn("ds-cms-callout", data.alignment === "left" && "is-start", data.alignment === "right" && "is-end")} {...blockFrame(block)}>
        <span className="ds-ring is-s">
          <Icon aria-hidden="true" className="ds-ic" />
        </span>
        <div className="ds-stack ds-g12">
          {eyebrow ? <p className="ds-eyebrow">{eyebrow}</p> : null}
          <h2 className="ds-h4">{words(block, data.heading)}</h2>
          {body ? <p className="ds-p ds-muted">{body}</p> : null}
          <div className={cn("ds-btn-row is-hug", rowAlign(data.alignment))}>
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
      <div className={cn("ds-btn-row ds-cms-actions", rowAlign(data.alignment))}>
        <Button block={block} cta={data.primaryCta} tone="pri" locale={locale} />
        <Button block={block} cta={data.secondaryCta} tone="gho" locale={locale} />
      </div>
    </div>
  );
}

function Call({ block, data, locale }: { block: SkinBlock; data: SectionPayloads["CTA"]; locale: Locale }) {
  const eyebrow = words(block, data.eyebrow);
  const heading = words(block, data.heading);
  const body = words(block, data.body);
  return (
    <section className="ds-band ds-call" {...blockAnchor(block)}>
      <div className={cn("ds-wrap ds-stack ds-g24 ds-call-in", data.alignment === "left" && "is-start", data.alignment === "right" && "is-end")} {...blockFrame(block)}>
        {eyebrow ? <p className="ds-eyebrow is-plain">{eyebrow}</p> : null}
        {heading ? <h2 className="ds-h1">{heading}</h2> : null}
        {body ? <p className="ds-lead">{body}</p> : null}
        <div className={cn("ds-btn-row", rowAlign(data.alignment))}>
          <Button block={block} cta={data.primaryCta} tone="pri" locale={locale} />
          <Button block={block} cta={data.secondaryCta} tone="gho" locale={locale} />
        </div>
      </div>
    </section>
  );
}

function Steps({ block, data }: { block: SkinBlock; data: SectionPayloads["TIMELINE"] }) {
  const eyebrow = words(block, data.eyebrow);
  const heading = words(block, data.heading);
  const body = words(block, data.body);
  const entries = data.entries.filter((entry) => entry.title.trim() || entry.year.trim());
  const pictureOf = (entry: (typeof entries)[number]) => {
    const id = entry.mediaId.trim();
    return id ? block.resolved.media[id] : undefined;
  };
  const pictured = entries.some((entry) => pictureOf(entry));
  return (
    <section className="ds-night ds-band" {...blockAnchor(block)}>
      <div className="ds-glow" aria-hidden="true" />
      <div className="ds-wrap ds-rel">
        {eyebrow || heading || body ? (
          <div className="ds-sec-head" {...blockFrame(block)}>
            <div className="ds-stack ds-g16">
              {eyebrow ? <p className="ds-eyebrow">{eyebrow}</p> : null}
              {heading ? <h2 className="ds-h2">{heading}</h2> : null}
            </div>
            {body ? <p className="ds-lead ds-tl-lead">{body}</p> : null}
          </div>
        ) : null}
        <ol className="ds-tl" style={{ "--ds-tl-n": Math.min(Math.max(entries.length, 1), 4) } as CSSProperties} {...blockFrame(block)}>
          {entries.map((entry, index) => {
            const media = pictureOf(entry);
            const id = entry.mediaId.trim();
            return (
              <li key={`${index}-${entry.year}`} className="ds-tl-step">
                {media ? (
                  <div className="ds-poster">
                    <MediaFrame
                      media={media}
                      picture={pictureFromMap(id, entry.mediaScreens, block.resolved.media)}
                      alt={mediaAlt(media)}
                      credit={media.credit?.trim() || undefined}
                      sizes="(max-width: 700px) 80vw, 280px"
                    />
                  </div>
                ) : pictured ? (
                  <div className="ds-poster is-type" aria-hidden="true">
                    <span className={cn("ds-yr", entry.year.trim().length > 8 && "is-long")}>{entry.year.trim()}</span>
                  </div>
                ) : null}
                <p className="ds-tl-dot">{entry.year.trim()}</p>
                {entry.title.trim() ? <h3 className="ds-h4">{entry.title.trim()}</h3> : null}
                {entry.body.trim() ? <p className="ds-small">{entry.body.trim()}</p> : null}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function timelineHead(block: SkinBlock, data: SectionPayloads["TIMELINE"]): ReactNode {
  const eyebrow = words(block, data.eyebrow);
  const heading = words(block, data.heading);
  const body = words(block, data.body);
  if (!eyebrow && !heading && !body) return null;
  return (
    <>
      {eyebrow ? <p className="ds-eyebrow">{eyebrow}</p> : null}
      {heading ? <h2 className="ds-h3">{heading}</h2> : null}
      {body ? <p className="ds-p ds-muted">{body}</p> : null}
    </>
  );
}

function TimelineList({ block, data }: { block: SkinBlock; data: SectionPayloads["TIMELINE"] }) {
  const entries = data.entries.filter((entry) => entry.title.trim() || entry.year.trim());
  return (
    <ol className="ds-cms-tl">
      {entries.map((entry, index) => {
        const id = entry.mediaId.trim();
        const media = id ? block.resolved.media[id] : undefined;
        return (
          <li key={`${index}-${entry.year}`}>
            <span className="ds-n">{entry.year.trim()}</span>
            <div className="ds-stack ds-g4">
              <b>{entry.title.trim()}</b>
              {entry.body.trim() ? <span className="ds-meta">{entry.body.trim()}</span> : null}
              {media ? (
                <MediaFrame
                  media={media}
                  picture={pictureFromMap(id, entry.mediaScreens, block.resolved.media)}
                  ratio="a32"
                  radius={12}
                  alt={mediaAlt(media)}
                  credit={media.credit?.trim() || undefined}
                  sizes="(max-width: 700px) 70vw, 320px"
                  className="ds-cms-tl-pic"
                />
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Pair({ block, data, images, locale }: { block: SkinBlock; data: SectionPayloads["GALLERY"]; images: readonly GalleryImageRow[]; locale: Locale }) {
  const eyebrow = words(block, data.eyebrow);
  const heading = words(block, data.heading);
  const captions = images.map((image) => image.caption?.trim()).filter(Boolean).join(" · ");
  const caption = words(block, data.body) ?? (captions || null);
  const text = messagesFor(locale);
  const count = (value: number) => formatCount(locale, value);
  const opener = (image: GalleryImageRow, index: number) => {
    const described = image.altText?.trim() || image.caption?.trim() || "";
    const numbers = { n: count(index + 1), count: count(images.length) };
    return described ? fill(text.gallery.album.openImageDescribed, { ...numbers, text: described }) : fill(text.gallery.album.openImage, numbers);
  };
  const figure = (
    <figure className="ds-qfig">
      {images.map((image, index) => (
        <div key={image.id} className="ds-qfig-pic">
          <MediaFrame
            media={image}
            picture={pictureFromMap(image.assetId, image.assetScreens as unknown as ScreenFraming | null, block.resolved.media)}
            ratio="a32"
            radius={16}
            alt={mediaAlt(image) || image.caption?.trim() || ""}
            credit={image.credit?.trim() || undefined}
            sizes={SPLIT_SIZES}
          />
          {data.lightbox ? <LightboxTrigger index={index} label={opener(image, index)} className="ds-tile-open" /> : null}
        </div>
      ))}
    </figure>
  );
  return (
    <div className="ds-c12" {...blockAnchor(block)} {...blockFrame(block)}>
      {eyebrow || heading ? (
        <div className="ds-stack ds-g16 ds-cms-pair-head">
          {eyebrow ? <p className="ds-eyebrow">{eyebrow}</p> : null}
          {heading ? <h2 className="ds-h3">{heading}</h2> : null}
        </div>
      ) : null}
      {data.lightbox ? (
        <MediaLightboxProvider
          items={images}
          label={data.heading.trim() || data.body.trim() || captions || undefined}
          strings={{ ...text.shared.lightbox, lang: englishFallback(locale, "shared.lightbox.viewer") }}
        >
          {figure}
        </MediaLightboxProvider>
      ) : (
        figure
      )}
      {caption ? <p className="ds-cap">{caption}</p> : null}
    </div>
  );
}

type Span = "narrow" | "wide" | "side" | "own";

interface Piece {
  node: ReactNode;
  span: Span;
  head?: ReactNode;
  tail?: ReactNode;
}

function richTextPiece(block: SkinBlock, data: SectionPayloads["RICH_TEXT"], locale: Locale): Piece | null {
  const key = block.section.id;
  const hasText = Boolean(data.heading.trim() || data.eyebrow.trim() || !isEmptyRichText(parseRichText(data.body)));
  const pictured = data.layout === "text-left-media-right" || data.layout === "text-right-media-left" || data.layout === "center-media-between";
  const picture = pictured ? blockPicture(block, data.mediaId, data.craftImage, data.mediaScreens) : null;
  if (!hasText && !picture) return null;
  if (picture && data.layout === "center-media-between") return { node: <Between key={key} block={block} data={data} locale={locale} picture={picture} />, span: "wide" };
  if (picture) return { node: <Split key={key} block={block} data={data} locale={locale} picture={picture} />, span: "wide" };
  if (data.layout === "right") return { node: <Pushed key={key} block={block} data={data} locale={locale} />, span: "wide" };
  if (data.layout === "center") return { node: <Centred key={key} block={block} data={data} locale={locale} />, span: "wide" };
  return { node: <Prose key={key} block={block} data={data} locale={locale} />, span: data.width === "wide" ? "wide" : "narrow" };
}

function timelinePiece(block: SkinBlock, data: SectionPayloads["TIMELINE"]): Piece {
  const key = block.section.id;
  const head = timelineHead(block, data);
  const list = <TimelineList block={block} data={data} />;
  return {
    node: (
      <div key={key} className="ds-stack ds-g20" {...blockAnchor(block)} {...blockFrame(block)}>
        {head}
        {list}
      </div>
    ),
    span: "narrow",
    head: head ? (
      <div key={`${key}-head`} className="ds-stack ds-g20" {...blockAnchor(block)} {...blockFrame(block)}>
        {head}
      </div>
    ) : undefined,
    tail: head ? <div {...blockFrame(block)}>{list}</div> : undefined
  };
}

function bandPiece(block: SkinBlock, locale: Locale): Piece | null {
  const key = block.section.id;
  if (block.type === "RICH_TEXT") {
    const data = dataOf(block, "RICH_TEXT");
    return data ? richTextPiece(block, data, locale) : null;
  }
  if (block.type === "QUOTE") {
    const data = dataOf(block, "QUOTE");
    if (!data || !data.quote.trim()) return null;
    return { node: <Quote key={key} block={block} data={data} />, span: "narrow" };
  }
  if (block.type === "TIMELINE") {
    const data = dataOf(block, "TIMELINE");
    if (!data || data.entries.length === 0) return null;
    if (data.orientation === "horizontal") return { node: <Steps key={key} block={block} data={data} />, span: "own" };
    return timelinePiece(block, data);
  }
  if (block.type === "CTA") {
    const data = dataOf(block, "CTA");
    if (!data || !(data.primaryCta.label.trim() || data.secondaryCta.label.trim())) return null;
    if (!data.heading.trim() && !data.eyebrow.trim() && !data.body.trim()) return { node: <Actions key={key} block={block} data={data} locale={locale} />, span: "wide" };
    if (data.heading.trim() && data.tone === "quiet") {
      return { node: <Callout key={key} block={block} data={data} locale={locale} />, span: "side" };
    }
    return { node: <Call key={key} block={block} data={data} locale={locale} />, span: "own" };
  }
  if (block.type === "GALLERY") {
    const data = dataOf(block, "GALLERY");
    if (!data || data.source !== "images") return null;
    const { images } = galleryRowsFor(block.resolved, block.section.id);
    if (images.length !== 2 || images.some((image) => image.presentation !== "image")) return null;
    return { node: <Pair key={key} block={block} data={data} images={images} locale={locale} />, span: "wide" };
  }
  return null;
}

type Keyed = Piece & { key: string };

function bandCells(band: readonly Keyed[]): ReactNode[] {
  const cells: ReactNode[] = [];
  let column: Keyed[] = [];
  let side: ReactNode = null;
  let sideAt = 0;
  const settle = () => {
    const first = column[0];
    const last = column[column.length - 1];
    if (first && last) {
      const split = side && last.head && last.tail ? last : null;
      cells.push(
        <div key={`col-${first.key}`} className={cn("ds-c7 ds-cms-col", split && "ds-cms-lead")}>
          {split ? [...column.slice(0, -1).map((piece) => piece.node), split.head] : column.map((piece) => piece.node)}
        </div>
      );
      if (side) cells.push(side);
      if (split) {
        cells.push(
          <div key={`tail-${split.key}`} className="ds-c7 ds-cms-col ds-cms-tail">
            {split.tail}
          </div>
        );
      }
    } else if (side) {
      cells.push(side);
    }
    column = [];
    side = null;
  };
  for (const piece of band) {
    if (piece.span === "narrow") column.push(piece);
    else if (piece.span === "side") {
      if (side) {
        const cut = sideAt > 0 ? sideAt : column.length;
        const rest = column.slice(cut);
        column = column.slice(0, cut);
        settle();
        column = rest;
      }
      side = piece.node;
      sideAt = column.length;
    }
    else {
      settle();
      cells.push(piece.node);
    }
  }
  settle();
  return cells;
}

export function pageSkin(context: PageSkinContext): SectionSkin {
  return (blocks) => {
    const out: SkinnedBlock[] = [];
    let opened = false;
    let band: Keyed[] = [];
    const close = () => {
      const lead = band[0];
      if (!lead) return;
      out.push({
        type: "RICH_TEXT",
        node: (
          <section key={`band-${lead.key}`} className="ds-band">
            <div className="ds-wrap ds-grid ds-cms-band">{bandCells(band)}</div>
          </section>
        )
      });
      band = [];
    };
    for (const block of blocks) {
      if (block.type === "HERO" && !opened) {
        const data = dataOf(block, "HERO");
        if (data && data.headline.trim()) {
          opened = true;
          close();
          out.push({ type: block.type, node: <Opening key={block.section.id} block={block} data={data} context={context} /> });
          continue;
        }
      }
      const piece = bandPiece(block, context.locale);
      if (piece?.span === "own") {
        close();
        out.push({ type: block.type, node: piece.node });
        continue;
      }
      if (piece) {
        band.push({ ...piece, key: block.section.id });
        continue;
      }
      close();
      out.push({ type: block.type, node: block.node });
    }
    close();
    return out;
  };
}
