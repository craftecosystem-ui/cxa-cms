import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Crumbs } from "@/components/site/ds/Crumbs";
import { LanguageGrid } from "@/components/site/ds/LanguageGrid";
import { ReadingControls } from "@/components/site/ds/ReadingControls";
import { fillNodes } from "@/components/site/text-nodes";
import { fill, formatCount } from "@/lib/i18n/format";
import { LOCALES, localizeHref } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

const SECTIONS = ["controls", "motion", "keyboard", "images", "languages", "print", "limits", "reporting"] as const;
const LIMITS = ["map", "script", "targets", "settings", "audit"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = getMessages().accessibility;
  return pageMetadata({ title: t.metaTitle, description: t.metaDescription, path: "/accessibility" });
}

export default function AccessibilityPage() {
  const locale = getRequestLocale();
  const messages = getMessages();
  const t = messages.accessibility;
  const picker = messages.common.languagePicker;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const english = lang("accessibility.title");
  const pickerLang = lang("common.languagePicker.title");

  return (
    <div className="ds-page">
      <section className="ds-phero" aria-labelledby="a11y-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: t.crumb, href: "/accessibility" }
            ]}
          />
          <div className="ds-stack ds-g20">
            <p className="ds-eyebrow" lang={english}>
              {t.eyebrow}
            </p>
            <h1 id="a11y-title" className="ds-h1 ds-measure-wide" lang={english}>
              {t.title}
            </h1>
            <p className="ds-deck" lang={english}>
              {t.deck}
            </p>
          </div>
        </div>
      </section>

      <section className="ds-band ds-a11y-band">
        <div className="ds-wrap ds-grid is-top">
          <nav className="ds-c3 ds-toc ds-stick ds-a11y-toc" aria-label={t.toc.label} lang={english}>
            {SECTIONS.map((id) => (
              <a key={id} href={`#${id}`}>
                {t.toc[id]}
              </a>
            ))}
          </nav>

          <div className="ds-c8 is-offset ds-stack ds-g48">
            <div className="ds-stack ds-g24">
              <ReadingControls
                id="controls"
                heading={t.controls.title}
                meta={t.controls.meta}
                lang={english}
                strings={messages.chrome.accessibility}
                stringsLang={lang("chrome.accessibility.theme")}
              />
              <section className="ds-card ds-pad-l ds-stack ds-g16" aria-labelledby="a11y-language">
                <div className="ds-row ds-between ds-wrapr ds-g8">
                  <h2 id="a11y-language" className="ds-h4" lang={pickerLang}>
                    {picker.title}
                  </h2>
                  <span className="ds-meta" lang={english}>
                    {fill(t.language.meta, { count: formatCount(locale, LOCALES.length - 1) })}
                  </span>
                </div>
                <LanguageGrid
                  current={locale}
                  path="/accessibility"
                  lang={pickerLang}
                  strings={{
                    find: picker.find,
                    placeholder: t.language.placeholder,
                    list: picker.list,
                    found: picker.found,
                    noLanguageMatches: picker.noLanguageMatches
                  }}
                />
                <p className="ds-help" lang={english}>
                  {t.language.help}
                </p>
              </section>
            </div>

            <div className="ds-prose ds-a11y-prose" lang={english}>
              <h2 id="motion" data-anchor="">
                {t.toc.motion}
              </h2>
              <p>{t.motion.text}</p>
              <h2 id="keyboard" data-anchor="">
                {t.toc.keyboard}
              </h2>
              <p>{t.keyboard.text}</p>
              <h2 id="images" data-anchor="">
                {t.toc.images}
              </h2>
              <p>{t.images.text}</p>
              <p>
                {fillNodes(t.images.credits, {
                  link: <Link href={localizeHref("/credits", locale)}>{t.images.creditsLink}</Link>
                })}
              </p>
              <h2 id="languages" data-anchor="">
                {t.toc.languages}
              </h2>
              <p>{t.languages.text}</p>
              <p>{t.languages.voice}</p>
              <p lang={lang("accessibility.languages.cookie")}>{t.languages.cookie}</p>
              <h2 id="print" data-anchor="">
                {t.toc.print}
              </h2>
              <p>{t.print.text}</p>
              <h2 id="limits" data-anchor="">
                {t.toc.limits}
              </h2>
            </div>

            <ul className="ds-limits" lang={english}>
              {LIMITS.map((key) => (
                <li key={key}>
                  <b>{t.limits[key].title}</b>
                  <span>{t.limits[key].text}</span>
                </li>
              ))}
            </ul>

            <section
              id="reporting"
              data-anchor=""
              className="ds-card is-flat ds-pad ds-stack ds-g16 ds-center-card"
              aria-labelledby="a11y-reporting"
              lang={english}
            >
              <div className="ds-stack ds-g4">
                <h2 id="a11y-reporting" className="ds-h4">
                  {t.reporting.title}
                </h2>
                <p className="ds-p ds-muted">{t.reporting.text}</p>
              </div>
              <Link className="ds-btn is-pri" href={localizeHref("/contact", locale)}>
                {t.reporting.action}
                <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
              </Link>
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}
