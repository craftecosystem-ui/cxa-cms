import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";

import { Crumbs } from "@/components/site/ds/Crumbs";
import { NightStage } from "@/components/site/ds/NightStage";
import { NewsletterSignup } from "@/components/site/NewsletterSignup";
import { fill, formatCount } from "@/lib/i18n/format";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey, type Messages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { CONFIRMATION_TTL_HOURS } from "@/lib/newsletter/tokens";
import { newsletterNotice, type NewsletterNotice } from "@/lib/newsletter/states";
import { NEWSLETTER_PATH } from "@/lib/newsletter/paths";
import { pageMetadata } from "@/lib/seo";
import { StateNotice } from "./StateNotice";

export const dynamic = "force-dynamic";

const PROMISES = ["confirm", "few", "leave"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = getMessages().newsletter;
  return pageMetadata({
    title: t.meta.title,
    description: t.meta.description,
    path: NEWSLETTER_PATH
  });
}

type NoticeText = Messages["newsletter"]["notices"];

function translatedNotice(
  notice: NewsletterNotice | null,
  state: string | string[] | undefined,
  notices: NoticeText | null
): NewsletterNotice | null {
  const code = Array.isArray(state) ? state[0] : state;
  if (!notice || !notices || typeof code !== "string" || !Object.hasOwn(notices, code)) return notice;
  return { ...notice, ...notices[code as keyof NoticeText] };
}

export default async function NewsletterPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const locale = getRequestLocale();
  const messages = getMessages();
  const t = messages.newsletter;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const pageLang = lang("newsletter.page.title");
  const notice = translatedNotice(
    newsletterNotice("signup", params.state),
    params.state,
    locale === DEFAULT_LOCALE ? null : t.notices
  );

  return (
    <div className="ds-page">
      <NightStage mandala="page" labelledBy="newsletter-title" className="ds-nlpage">
        <div className="ds-wrap ds-rel ds-nl-grid">
          <div className="ds-stack ds-g24">
            <Crumbs
              label={messages.shared.breadcrumbs.label}
              items={[
                { name: messages.common.home, href: "/" },
                { name: t.hero.breadcrumb, href: NEWSLETTER_PATH }
              ]}
            />
            <p className="ds-eyebrow" lang={lang("newsletter.hero.breadcrumb")}>
              {t.hero.breadcrumb}
            </p>
            <h1 id="newsletter-title" className="ds-display ds-nl-display" lang={pageLang}>
              {t.page.title}
            </h1>
            <p className="ds-deck ds-after-h1" lang={lang("newsletter.page.deck")}>
              {t.page.deck}
            </p>
          </div>
          <div className="ds-stack ds-g16">
            {notice ? <StateNotice notice={notice} /> : null}
            <NewsletterSignup
              source="newsletter-page"
              variant="ds"
              tone="paper"
              layout="stacked"
              headingLevel={2}
              eyebrow={t.signup.heading}
              heading={t.page.formTitle}
              strings={messages.chrome.newsletterSignup}
              locale={locale}
              className="ds-nl-hero"
            />
          </div>
        </div>
      </NightStage>

      <section className="ds-band" aria-labelledby="newsletter-promises">
        <div className="ds-wrap">
          <div className="ds-sec-head">
            <div className="ds-stack ds-g16">
              <p className="ds-eyebrow" lang={lang("newsletter.page.howEyebrow")}>
                {t.page.howEyebrow}
              </p>
              <h2 id="newsletter-promises" className="ds-h2" lang={lang("newsletter.page.howTitle")}>
                {t.page.howTitle}
              </h2>
            </div>
          </div>
          <ol className="ds-cols3 ds-plain-list" lang={lang("newsletter.page.promises.confirm.title")}>
            {PROMISES.map((key, index) => (
              <li key={key} className="ds-card ds-pad-l ds-stack ds-g16">
                <span className="ds-stepn" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="ds-h3">{t.page.promises[key].title}</h3>
                <p className="ds-p ds-muted">{fill(t.page.promises[key].text, { hours: formatCount(locale, CONFIRMATION_TTL_HOURS) })}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
