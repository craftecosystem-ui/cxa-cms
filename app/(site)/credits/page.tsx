import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

import { Crumbs } from "@/components/site/ds/Crumbs";
import { FactStrip } from "@/components/site/ds/FactStrip";
import { craftImageIn } from "@/lib/i18n/craft-images";
import { fill, formatCount } from "@/lib/i18n/format";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { CRAFT_IMAGES, type CraftImage } from "@/lib/media/craft-imagery";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-static";
export const revalidate = 300;

const UNCONDITIONAL = new Set(["Public domain", "CC0", "CC PDM 1.0", "PD-USGov"]);
const UNKNOWN_AUTHOR = "Unknown";
const EAGER_ROWS = 3;

export async function generateMetadata(): Promise<Metadata> {
  const t = getMessages().credits;
  return pageMetadata({ title: t.metaTitle, description: t.metaDescription, path: "/credits" });
}

function onCommons(url: string): boolean {
  try {
    return new URL(url).hostname.endsWith("wikimedia.org");
  } catch {
    return false;
  }
}

export default function CreditsPage() {
  const locale = getRequestLocale();
  const messages = getMessages();
  const t = messages.credits;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const english = lang("credits.title");
  const count = (value: number) => formatCount(locale, value);

  const images = [...CRAFT_IMAGES].sort((a, b) => a.title.localeCompare(b.title, "en"));
  const attributed = images.filter((image) => !UNCONDITIONAL.has(image.licence));
  const free = images.filter((image) => UNCONDITIONAL.has(image.licence));
  const licences = new Set(images.map((image) => image.licence)).size;

  const group = (id: string, heading: string, list: readonly CraftImage[], offset: number) =>
    list.length > 0 ? (
      <section className="ds-credit-group" aria-labelledby={id}>
        <div className="ds-group-h">
          <h2 id={id} className="ds-h3" lang={english}>
            {heading}
          </h2>
          <span className="ds-n">{count(list.length)}</span>
        </div>
        <ul className="ds-plain-list">
          {list.map((image, index) => {
            const named = image.author !== UNKNOWN_AUTHOR && image.author.trim().length > 0;
            const shown = craftImageIn(locale, image);
            const original = fill(onCommons(image.sourceUrl) ? t.original : t.originalElsewhere, { title: shown.title });
            return (
              <li key={image.slug} className="ds-credrow">
                <div className="ds-media ds-a32">
                  <Image
                    src={image.src}
                    alt=""
                    fill
                    sizes="(min-width: 701px) 120px, 72px"
                    priority={offset + index < EAGER_ROWS}
                  />
                </div>
                <div className="ds-stack ds-g4 ds-credrow-text">
                  <b className="ds-h4" lang={shown.lang}>
                    {shown.title}
                  </b>
                  <span className="ds-meta">
                    <span lang={shown.lang}>{shown.region}</span>
                    {" · "}
                    <span lang={english}>{named ? fill(t.photograph, { author: image.author }) : t.noAuthor}</span>
                  </span>
                </div>
                <span className="ds-row ds-g12">
                  {image.licenceUrl ? (
                    <a className="ds-lic" href={image.licenceUrl} target="_blank" rel="license noopener noreferrer" lang="en">
                      {image.licence}
                      <span className="ds-sr" lang={english}>
                        {` ${t.opensInNewTab}`}
                      </span>
                    </a>
                  ) : (
                    <span className="ds-lic" lang="en">
                      {image.licence}
                    </span>
                  )}
                  <a className="ds-icon-btn is-line" href={image.sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ArrowUpRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
                    <span className="ds-sr" lang={english}>
                      {`${original} ${t.opensInNewTab}`}
                    </span>
                  </a>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    ) : null;

  return (
    <div className="ds-page">
      <section className="ds-phero" aria-labelledby="credits-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: t.crumb, href: "/credits" }
            ]}
          />
          <div className="ds-stack ds-g20">
            <p className="ds-eyebrow" lang={english}>
              {t.eyebrow}
            </p>
            <h1 id="credits-title" className="ds-h1 ds-measure-wide" lang={english}>
              {t.title}
            </h1>
            <p className="ds-deck" lang={english}>
              {t.deck}
            </p>
          </div>
          {images.length > 0 ? (
            <div lang={english}>
              <FactStrip
                facts={[
                  { label: t.facts.credited, value: count(images.length) },
                  { label: t.facts.attribution, value: count(attributed.length) },
                  { label: t.facts.free, value: count(free.length) },
                  { label: t.facts.licences, value: count(licences) }
                ]}
              />
            </div>
          ) : null}
        </div>
      </section>

      <section className="ds-band ds-credits-band">
        <div className="ds-wrap">
          <div className="ds-cols2 ds-g24 ds-credit-keys" lang={english}>
            <div className="ds-card ds-pad ds-stack ds-g12">
              <span className="ds-badge">{t.attribution.badge}</span>
              <p className="ds-p">{t.attribution.text}</p>
            </div>
            <div className="ds-card ds-pad ds-stack ds-g12">
              <span className="ds-badge is-ok">{t.free.badge}</span>
              <p className="ds-p">{t.free.text}</p>
            </div>
          </div>
          {group("credits-attribution", t.attribution.badge, attributed, 0)}
          {group("credits-free", t.free.badge, free, attributed.length)}
        </div>
      </section>
    </div>
  );
}
