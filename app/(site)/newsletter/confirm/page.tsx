import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import { MailCheck } from "lucide-react";

import { db } from "@/lib/db";
import { DEFAULT_LOCALE, localizeHref } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { maskEmail } from "@/lib/newsletter/address";
import {
  NEWSLETTER_CONFIRM_ENDPOINT,
  NEWSLETTER_CONFIRM_PATH,
  NEWSLETTER_PATH,
  newsletterActionFor
} from "@/lib/newsletter/paths";
import { localizedNewsletterNotice, type NewsletterNotice } from "@/lib/newsletter/states";
import { NEWSLETTER_TOKEN_QUERY_KEY, verifyNewsletterToken } from "@/lib/newsletter/tokens";
import { pageMetadata } from "@/lib/seo";
import { StateStage, type StateLink } from "../StateNotice";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = getMessages().newsletterMail.confirmPage;
  return pageMetadata({
    title: t.meta.title,
    description: t.meta.description,
    path: NEWSLETTER_CONFIRM_PATH,
    noIndex: true
  });
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function NewsletterConfirmPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const locale = getRequestLocale();
  const messages = getMessages();
  const t = messages.newsletterMail.confirmPage;
  const states = messages.newsletter.states;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const words = locale === DEFAULT_LOCALE ? null : t.notices;
  const crumbs = [
    { name: messages.common.home, href: "/" },
    { name: messages.newsletter.hero.breadcrumb, href: NEWSLETTER_PATH },
    { name: t.breadcrumb, href: NEWSLETTER_CONFIRM_PATH }
  ];
  const crumbsLabel = messages.shared.breadcrumbs.label;
  const linksLang = lang("newsletter.states.home");
  const home: StateLink = { href: localizeHref("/", locale), label: states.home, primary: true, lang: linksLang };
  const again: StateLink = { href: localizeHref(NEWSLETTER_PATH, locale), label: states.again, primary: true, lang: linksLang };
  const contact: StateLink = { href: localizeHref("/contact", locale), label: states.contact, lang: linksLang };

  const outcome = (notice: NewsletterNotice, code: string | undefined) => {
    if (code === "confirmed") {
      return (
        <StateStage
          crumbs={crumbs}
          crumbsLabel={crumbsLabel}
          tone="done"
          title={states.confirmed.title}
          deck={states.confirmed.deck}
          lang={lang("newsletter.states.confirmed.title")}
          links={[home]}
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
        links={notice.tone === "problem" ? [again, contact] : [home]}
      />
    );
  };

  const code = firstValue(params.state);
  const notice = localizedNewsletterNotice("confirm", params.state, words);
  if (notice) return outcome(notice, code);

  const token = firstValue(params[NEWSLETTER_TOKEN_QUERY_KEY]);
  if (!token) {
    return (
      <StateStage
        crumbs={crumbs}
        crumbsLabel={crumbsLabel}
        tone="waiting"
        title={t.noToken.heading}
        deck={t.noToken.body}
        links={[again]}
      />
    );
  }

  const verified = verifyNewsletterToken("confirm", token);
  if (!verified.ok) {
    const failureCode = verified.reason === "expired" ? "expired" : "bad-link";
    const failure = localizedNewsletterNotice("confirm", failureCode, words);
    if (failure) return outcome(failure, failureCode);
    return <StateStage crumbs={crumbs} crumbsLabel={crumbsLabel} tone="problem" title={t.noToken.heading} deck={t.noToken.body} links={[again, contact]} />;
  }

  const row = await db.orm.public.NewsletterSubscriber.where(verified.subscriber)
    .select("emailKey", "status", "deletedAt")
    .first();
  const address = row && row.deletedAt === null ? maskEmail(row.emailKey) : null;

  if (row && row.deletedAt === null && row.status === "CONFIRMED") {
    const already = localizedNewsletterNotice("confirm", "already-confirmed", words);
    if (already) return outcome(already, "already-confirmed");
  }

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
      <form method="post" action={newsletterActionFor(NEWSLETTER_CONFIRM_ENDPOINT, locale)} className="ds-stack ds-g16 ds-state-form">
        <input type="hidden" name={NEWSLETTER_TOKEN_QUERY_KEY} value={token} />
        <button className="ds-btn is-pri" type="submit">
          <MailCheck aria-hidden="true" className="ds-ic is-sm" />
          {t.form.submit}
        </button>
        <p className="ds-small ds-state-note">{t.form.notYou}</p>
      </form>
    </StateStage>
  );
}
