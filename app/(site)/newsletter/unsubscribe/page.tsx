import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";
import { MailX } from "lucide-react";

import { db } from "@/lib/db";
import { DEFAULT_LOCALE, localizeHref } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { maskEmail } from "@/lib/newsletter/address";
import {
  NEWSLETTER_PATH,
  NEWSLETTER_UNSUBSCRIBE_ENDPOINT,
  NEWSLETTER_UNSUBSCRIBE_PATH,
  newsletterActionFor
} from "@/lib/newsletter/paths";
import { localizedNewsletterNotice } from "@/lib/newsletter/states";
import { NEWSLETTER_TOKEN_QUERY_KEY, verifyNewsletterToken } from "@/lib/newsletter/tokens";
import { pageMetadata } from "@/lib/seo";
import { StateStage, type StateLink } from "../StateNotice";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = getMessages().newsletterMail.unsubscribePage;
  return pageMetadata({
    title: t.meta.title,
    description: t.meta.description,
    path: NEWSLETTER_UNSUBSCRIBE_PATH,
    noIndex: true
  });
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function NewsletterUnsubscribePage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const locale = getRequestLocale();
  const messages = getMessages();
  const t = messages.newsletterMail.unsubscribePage;
  const states = messages.newsletter.states;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const words = locale === DEFAULT_LOCALE ? null : t.notices;
  const crumbs = [
    { name: messages.common.home, href: "/" },
    { name: messages.newsletter.hero.breadcrumb, href: NEWSLETTER_PATH },
    { name: t.breadcrumb, href: NEWSLETTER_UNSUBSCRIBE_PATH }
  ];
  const crumbsLabel = messages.shared.breadcrumbs.label;
  const linksLang = lang("newsletter.states.home");
  const home: StateLink = { href: localizeHref("/", locale), label: states.home, primary: true, lang: linksLang };
  const signUp: StateLink = { href: localizeHref(NEWSLETTER_PATH, locale), label: states.changedMind, lang: linksLang };
  const contact: StateLink = { href: localizeHref("/contact", locale), label: states.contact, primary: true, lang: linksLang };

  const otherWays = (
    <div className="ds-card ds-pad ds-stack ds-g12 ds-state-card">
      <h2 className="ds-h4">{t.otherWays.heading}</h2>
      <ul className="ds-state-list">
        <li>{t.otherWays.newer}</li>
        <li>
          <Link className="ds-lnk" href={localizeHref("/contact", locale)}>
            {t.otherWays.contactLink}
          </Link>{" "}
          {t.otherWays.contactAfter}
        </li>
        <li>{t.otherWays.junk}</li>
      </ul>
    </div>
  );

  const code = firstValue(params.state);
  const notice = localizedNewsletterNotice("unsubscribe", params.state, words);
  if (notice) {
    if (code === "unsubscribed") {
      return (
        <StateStage
          crumbs={crumbs}
          crumbsLabel={crumbsLabel}
          tone="left"
          title={states.unsubscribed.title}
          deck={states.unsubscribed.deck}
          lang={lang("newsletter.states.unsubscribed.title")}
          links={[signUp]}
        />
      );
    }
    return (
      <StateStage
        crumbs={crumbs}
        crumbsLabel={crumbsLabel}
        tone={notice.tone}
        title={notice.title}
        deck={notice.body}
        links={notice.tone === "problem" ? [contact] : [home]}
      >
        {notice.tone === "problem" ? otherWays : null}
      </StateStage>
    );
  }

  const token = firstValue(params[NEWSLETTER_TOKEN_QUERY_KEY]);
  if (!token) {
    return (
      <StateStage crumbs={crumbs} crumbsLabel={crumbsLabel} tone="waiting" title={t.noToken.heading} deck={t.noToken.body} links={[contact]}>
        {otherWays}
      </StateStage>
    );
  }

  const verified = verifyNewsletterToken("unsubscribe", token);
  if (!verified.ok) {
    const failure = localizedNewsletterNotice("unsubscribe", "bad-link", words);
    return (
      <StateStage
        crumbs={crumbs}
        crumbsLabel={crumbsLabel}
        tone="problem"
        title={failure?.title ?? t.noToken.heading}
        deck={failure?.body ?? t.noToken.body}
        links={[contact]}
      >
        {otherWays}
      </StateStage>
    );
  }

  const row = await db.orm.public.NewsletterSubscriber.where(verified.subscriber)
    .select("emailKey", "deletedAt")
    .first()
    .catch(() => null);
  const address = row && row.deletedAt === null ? maskEmail(row.emailKey) : null;

  return (
    <StateStage
      crumbs={crumbs}
      crumbsLabel={crumbsLabel}
      tone="waiting"
      title={t.form.heading}
      deck={
        <>
          {t.form.addressBefore} {address ? <strong>{address}</strong> : t.form.addressFallback}
          {` ${t.form.addressAfter}`}
        </>
      }
    >
      <form method="post" action={newsletterActionFor(NEWSLETTER_UNSUBSCRIBE_ENDPOINT, locale)} className="ds-stack ds-g16 ds-state-form">
        <input type="hidden" name={NEWSLETTER_TOKEN_QUERY_KEY} value={token} />
        <button className="ds-btn is-pri" type="submit">
          <MailX aria-hidden="true" className="ds-ic is-sm" />
          {t.form.submit}
        </button>
        <p className="ds-small ds-state-note" lang={lang("newsletterMail.unsubscribePage.form.kept")}>{t.form.kept}</p>
      </form>
    </StateStage>
  );
}
