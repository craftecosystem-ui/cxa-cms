import "@/components/site/ds/design-system.css";

import { Fragment, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import {
  blockAnchor,
  blockFrame,
  type SectionSkin,
  type SkinBlock,
  type SkinnedBlock
} from "@/components/sections/SectionRenderer";
import type { BreadcrumbItem } from "@/components/site/Breadcrumbs";
import { CraftFamilies, type CraftPathRowKind } from "@/components/site/about/CraftFamilies";
import { FactStrip, type Fact } from "@/components/site/ds/FactStrip";
import { StageHero } from "@/components/site/ds/NightStage";
import { dataOf, linkHref as href, words } from "@/components/site/ds/skinParts";
import { SectionHead } from "@/components/site/ds/SectionHead";
import { fillNodes } from "@/components/site/text-nodes";
import { personInitials } from "@/components/site/PersonCard";
import { MediaImage } from "@/components/ui/MediaImage";
import { fill, formatCount, plural } from "@/lib/i18n/format";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { messagesFor } from "@/lib/i18n/messages";
import type { CraftSheet } from "@/lib/media/craft-sheets";
import { shows } from "@/lib/media/fallback";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { parseRichText } from "@/lib/richtext";
import { safeHref } from "@/lib/safe-href";
import { pickShowcase } from "@/lib/sections/resolve";
import type { SectionPayloads } from "@/lib/sections/schema";

export const PARTNER_ANCHOR = "supported-by";

const PARTNER_LOGO = { src: "/logos/dc-handicrafts.png", width: 600, height: 253 };

export interface AboutPlate {
  sheet: CraftSheet;
  crafts: number;
  elsewhere: string | null;
}

export interface AboutSkinContext {
  locale: Locale;
  crumbs: readonly BreadcrumbItem[];
  drawing: ReactNode;
  facts: readonly Fact[];
  plates: readonly AboutPlate[];
  peopleCount: number;
}

interface InlineNode {
  type?: string;
  text?: string;
  marks?: { type?: string; attrs?: { href?: unknown } }[];
  content?: InlineNode[];
}

function inline(node: InlineNode, key: number): ReactNode {
  if (node.type === "hardBreak") return <br key={key} />;
  if (node.type !== "text" || !node.text) return null;
  let out: ReactNode = node.text;
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") out = <strong>{out}</strong>;
    else if (mark.type === "italic") out = <em>{out}</em>;
    else if (mark.type === "link") {
      const href = typeof mark.attrs?.href === "string" ? safeHref(mark.attrs.href) : null;
      if (href) out = <a href={href}>{out}</a>;
    }
  }
  return <Fragment key={key}>{out}</Fragment>;
}

function paragraphsOf(value: unknown): ReactNode[][] | null {
  const doc = parseRichText(value) as { content?: InlineNode[] } | null;
  const blocks = doc?.content ?? [];
  if (blocks.some((block) => block.type !== "paragraph")) return null;
  const paragraphs = blocks.map((block) => (block.content ?? []).map(inline).filter((node) => node !== null));
  return paragraphs.filter((paragraph) => paragraph.length > 0);
}


function Opening({ block, data, context }: { block: SkinBlock; data: SectionPayloads["HERO"]; context: AboutSkinContext }) {
  const text = messagesFor(context.locale);
  const primary = data.primaryCta.label.trim() ? href(data.primaryCta.href, context.locale) : null;
  const secondary = data.secondaryCta.label.trim() ? href(data.secondaryCta.href, context.locale) : null;
  const accent = words(block, data.headlineAccent);
  const opening = (
    <StageHero
      crumbs={context.crumbs}
      crumbsLabel={text.shared.breadcrumbs.label}
      eyebrow={words(block, data.eyebrow) ?? undefined}
      titleId="about-title"
      title={
        <>
          {words(block, data.headline)}
          {accent ? <> <span className="text-gold-gradient">{accent}</span></> : null}
        </>
      }
      deck={words(block, data.body) ?? undefined}
      actions={
        primary || secondary ? (
          <>
            {primary ? (
              <Link className="ds-btn is-pri" href={primary}>
                {words(block, data.primaryCta.label)}
                <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
              </Link>
            ) : null}
            {secondary ? (
              <Link className="ds-btn is-gho" href={secondary}>
                {words(block, data.secondaryCta.label)}
              </Link>
            ) : null}
          </>
        ) : undefined
      }
      media={context.drawing}
      mandala={false}
      className="ds-about-stage"
      copyFrame={blockFrame(block)}
    />
  );
  return block.anchor ? <div {...blockAnchor(block)}>{opening}</div> : opening;
}

function Paragraphs({ paragraphs, lead }: { paragraphs: ReactNode[][]; lead: boolean }) {
  return (
    <>
      {paragraphs.map((paragraph, index) => (
        <p key={index} className={lead && index === 0 ? "ds-lead" : "ds-p ds-muted"}>
          {paragraph}
        </p>
      ))}
    </>
  );
}

interface Passage {
  data: SectionPayloads["RICH_TEXT"];
  paragraphs: ReactNode[][];
}

function Split({ block, passage, facts }: { block: SkinBlock; passage: Passage; facts: readonly Fact[] }) {
  const titleId = `about-${block.section.id}`;
  return (
    <section className="ds-band" aria-labelledby={titleId} {...blockAnchor(block)}>
      <div className="ds-wrap ds-grid">
        <div className="contents" {...blockFrame(block)}>
          <div className="ds-c5 ds-stack ds-g16">
            {passage.data.eyebrow.trim() ? <p className="ds-eyebrow">{passage.data.eyebrow.trim()}</p> : null}
            <h2 id={titleId} className="ds-h2">
              {passage.data.heading.trim()}
            </h2>
          </div>
          <div className="ds-c7 ds-stack ds-g20">
            <Paragraphs paragraphs={passage.paragraphs} lead />
          </div>
        </div>
        {facts.length > 0 ? (
          <div className="ds-c12">
            <FactStrip facts={facts} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

/**
 * The gallery's path, by where each family's material comes from (owner, 27 December 2026). Only this
 * gallery reads in this order; the families keep their own numbering everywhere else.
 */
const PATH: readonly { kind: CraftPathRowKind; slugs: readonly string[] }[] = [
  { kind: "earth", slugs: ["mud", "stone", "metal"] },
  { kind: "plants", slugs: ["wood", "natural-fibre", "paper"] },
  { kind: "cloth", slugs: ["textile", "leather", "miscellaneous"] }
];

function Plates({ context, plates }: { context: AboutSkinContext; plates: readonly AboutPlate[] }) {
  const messages = messagesFor(context.locale);
  const sheets = messages.shared.sheets as Readonly<Record<string, string>>;
  const named = (title: string) => sheets[title] ?? title;
  const headings: Record<CraftPathRowKind, string> = {
    earth: messages.about.page.rowEarth,
    plants: messages.about.page.rowPlants,
    cloth: messages.about.page.rowCloth
  };
  const plate = ({ sheet, crafts, elsewhere }: AboutPlate) => {
    const title = named(sheet.title);
    return {
      sheet,
      title,
      meta:
        crafts > 0
          ? plural(context.locale, messages.shared.indiaMap.crafts, crafts)
          : elsewhere
            ? messages.craftExplorer.science.where
            : null,
      kalaVigyan: elsewhere,
      explorer: localizeHref(`/craft-explorer?family=${sheet.slug}`, context.locale),
      alt: fill(messages.shared.hero.plateAlt, { title })
    };
  };
  const placed = new Set(PATH.flatMap((row) => row.slugs));
  const rows = PATH.map(({ kind, slugs }) => ({
    kind,
    heading: headings[kind],
    plates: slugs.flatMap((slug) => plates.filter((item) => item.sheet.slug === slug)).map(plate)
  }));
  const stray = plates.filter((item) => !placed.has(item.sheet.slug)).map(plate);
  const last = rows.at(-1);
  if (last && stray.length > 0) last.plates.push(...stray);
  return (
    <CraftFamilies
      eyebrow={messages.shared.hero.pictured}
      title={messages.about.page.platesTitle}
      titleId="about-plates"
      cta={{ label: messages.about.page.platesCta, href: localizeHref("/craft-explorer", context.locale) }}
      kalaVigyanLabel={messages.craft.science.name}
      explorerLabel={messages.craftExplorer.hero.title}
      rows={rows}
    />
  );
}

function PairCard({ block, passage }: { block: SkinBlock; passage: Passage }) {
  return (
    <div className="ds-card ds-pad-l ds-stack ds-g20" {...blockAnchor(block)} {...blockFrame(block)}>
      <h2 className="ds-eyebrow">{passage.data.eyebrow.trim()}</h2>
      {passage.paragraphs.map((paragraph, index) => (
        <p key={index} className="ds-deck is-sm ds-ink">
          {paragraph}
        </p>
      ))}
    </div>
  );
}

function Partner({ block, passage, locale }: { block: SkinBlock; passage: Passage; locale: Locale }) {
  const messages = messagesFor(locale);
  return (
    <section className="ds-band is-tint" {...blockAnchor(block)}>
      <div className="ds-wrap">
        <div className="ds-card is-flat ds-pad-l ds-dchrow">
          <div className="ds-dchlogo">
            <Image
              src={PARTNER_LOGO.src}
              width={PARTNER_LOGO.width}
              height={PARTNER_LOGO.height}
              sizes="150px"
              alt={messages.chrome.footer.partnerName}
            />
          </div>
          <div className="ds-stack ds-g12" {...blockFrame(block)}>
            {passage.data.eyebrow.trim() ? <p className="ds-eyebrow">{passage.data.eyebrow.trim()}</p> : null}
            {passage.data.heading.trim() ? <h2 className="ds-h3">{passage.data.heading.trim()}</h2> : null}
            <Paragraphs paragraphs={passage.paragraphs} lead={false} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Leadership({
  block,
  data,
  context
}: {
  block: SkinBlock;
  data: SectionPayloads["PEOPLE_SHOWCASE"];
  context: AboutSkinContext;
}) {
  const messages = messagesFor(context.locale);
  const rows = leaders(block);
  const label = words(block, data.ctaLabel);
  const target = label ? href(data.ctaHref, context.locale) : null;
  const titleId = `about-${block.section.id}`;
  return (
    <section className="ds-band" aria-labelledby={titleId} {...blockAnchor(block)}>
      <div className="ds-wrap ds-stack ds-g40">
        <SectionHead
          eyebrow={words(block, data.eyebrow) ?? undefined}
          title={words(block, data.heading) ?? messages.about.leadership}
          titleId={titleId}
          action={
            target ? (
              <Link className="ds-btn is-gho" href={target}>
                {context.peopleCount > 0
                  ? fillNodes(messages.about.page.everyone, { label, count: formatCount(context.locale, context.peopleCount) })
                  : label}
                <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
              </Link>
            ) : undefined
          }
        />
        <ul className="ds-pgrid" role="list">
          {rows.map((person) => (
            <li key={person.id}>
              <Link className="ds-pcard is-big" href={localizeHref(`/people/${person.slug}`, context.locale)}>
                <div className="ds-media ds-a34">
                  <LeaderPhoto person={person} block={block} />
                </div>
                <div className="ds-stack ds-g4" {...blockFrame(block)}>
                  <h3 className="ds-nm">{person.name}</h3>
                  {person.designation ? <span className="ds-rl is-r1">{person.designation}</span> : null}
                  {person.department ? <span className="ds-rl">{person.department}</span> : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function LeaderPhoto({ person, block }: { person: ReturnType<typeof leaders>[number]; block: SkinBlock }) {
  const picture = pictureFromMap(
    person.photoId,
    (person.photoScreens ?? null) as unknown as ScreenFraming | null,
    block.resolved.media
  );
  if (!shows(person.photo, picture)) {
    return (
      <span aria-hidden="true" className="ds-dc-ini absolute inset-0">
        {personInitials(person.name)}
      </span>
    );
  }
  return (
    <MediaImage
      media={person.photo}
      picture={picture}
      aspect="none"
      rounded="none"
      sizes="(max-width: 700px) 50vw, 200px"
      alt=""
      className="h-full w-full"
    />
  );
}

function leaders(block: SkinBlock) {
  return pickShowcase(block.resolved.people, block.section.id, {}).rows;
}

function passageOf(block: SkinBlock | undefined): Passage | null {
  if (!block || block.type !== "RICH_TEXT") return null;
  const data = dataOf(block, "RICH_TEXT");
  if (!data) return null;
  const paragraphs = paragraphsOf(data.body);
  if (!paragraphs || paragraphs.length === 0) return null;
  return { data, paragraphs };
}

function cardOf(block: SkinBlock | undefined): Passage | null {
  const passage = passageOf(block);
  if (!passage || block?.anchor === PARTNER_ANCHOR) return null;
  return passage.data.eyebrow.trim() && !passage.data.heading.trim() ? passage : null;
}

export function aboutSkin(context: AboutSkinContext): SectionSkin {
  return (blocks) => {
    const out: SkinnedBlock[] = [];
    let opened = false;
    let split = false;
    let plates = context.plates;
    for (let index = 0; index < blocks.length; index++) {
      const block = blocks[index] as SkinBlock;
      const key = block.section.id;
      if (block.type === "HERO" && !opened) {
        const data = dataOf(block, "HERO");
        if (data && data.headline.trim()) {
          opened = true;
          if ((data.backgroundKind === "image" || data.backgroundKind === "video") && data.backgroundMediaId.trim()) plates = [];
          out.push({ type: block.type, node: <Opening key={key} block={block} data={data} context={context} /> });
          continue;
        }
      }
      const passage = passageOf(block);
      if (passage && block.anchor === PARTNER_ANCHOR) {
        out.push({ type: block.type, node: <Partner key={key} block={block} passage={passage} locale={context.locale} /> });
        continue;
      }
      if (passage && passage.data.heading.trim() && !split) {
        split = true;
        out.push({ type: block.type, node: <Split key={key} block={block} passage={passage} facts={context.facts} /> });
        if (plates.length > 0) {
          out.push({ type: block.type, node: <Plates key="about-plates" context={context} plates={plates} /> });
        }
        continue;
      }
      const first = cardOf(block);
      const next = first ? blocks[index + 1] : undefined;
      const second = cardOf(next);
      if (first && next && second) {
        out.push({
          type: block.type,
          node: (
            <section key={key} className="ds-band">
              <div className="ds-wrap ds-cols2 ds-g24">
                <PairCard block={block} passage={first} />
                <PairCard block={next} passage={second} />
              </div>
            </section>
          )
        });
        index++;
        continue;
      }
      if (block.type === "PEOPLE_SHOWCASE") {
        const data = dataOf(block, "PEOPLE_SHOWCASE");
        if (data && leaders(block).length > 0) {
          out.push({ type: block.type, node: <Leadership key={key} block={block} data={data} context={context} /> });
          continue;
        }
      }
      if (block.type === "FAQ") {
        // The questions span the page's own column, `.ds-wrap`, so their left edge is every other
        // band's (components/sections/faq/faq.css).
        out.push({ type: block.type, node: <div key={key} className="faq-in-ds">{block.node}</div> });
        continue;
      }
      out.push({ type: block.type, node: block.node });
    }
    return out;
  };
}
