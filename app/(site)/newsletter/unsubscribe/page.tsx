import type { Metadata } from "next";
import Link from "next/link";
import { MailX } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { PageHero } from "@/components/site/PageHero";
import { prisma } from "@/lib/db";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import { getMessages, type Messages } from "@/lib/i18n/messages";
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
import { StateNotice } from "../StateNotice";

/**
 * /newsletter/unsubscribe — where the "stop these emails" link in every message lands.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ██  THE MOST IMPORTANT PAGE IN THIS FEATURE. EVERY DECISION HERE FAVOURS LETTING SOMEBODY OUT.  ██
 *
 * A reader who cannot make the mail stop does not conclude that a website has a bug. They conclude that
 * the institution will not let them leave, and their next action is a spam report or a complaint to a
 * regulator. So:
 *
 *   • **No branch of this page is a dead end.** Every outcome — success, an unreadable link, an address
 *     that is not on the list — names another way out: the link in a newer message, or the contact page,
 *     where somebody will remove the address by hand.
 *   • **"Not on the list" is presented as SUCCESS, not as an error.** The reader clicked "unsubscribe" and
 *     what they wanted is already true. A page headed "not found" after that click reads as a broken link.
 *     (The tone lives in lib/newsletter/states.ts, where the reasoning is written next to the sentence.)
 *   • **The token never expires**, so a message dug out of a three-year-old archive still works. That is a
 *     deliberate trade set out in lib/newsletter/tokens.ts: the worst case for a leaked unsubscribe link is
 *     somebody stops receiving something they can sign up for again in ten seconds, and the worst case for
 *     an expired one is a person who cannot make the mail stop.
 *
 * ⚠ AND IT IS STILL A POST, FOR THE OPPOSITE OF A PEDANTIC REASON. If opening this URL unsubscribed the
 * reader, then every corporate mail gateway and "safe links" scanner that pre-fetches URLs in messages
 * would unsubscribe people who never asked — silent, undetectable data loss wearing the costume of a
 * privacy feature. So the emailed link lands here, this page names the address, and a real form does the
 * work. No scanner performs a POST.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * ⚠ THIS PAGE READS THE ROW ONLY TO NAME THE ADDRESS, AND NOTHING IT READS CAN TAKE THE BUTTON AWAY. Showing
 * the button unconditionally is the SAFER answer: if the row is already UNSUBSCRIBED the handler says so
 * idempotently, and a failed read only leaves the address unnamed. There is no state in which this page
 * should decline to offer the button.
 *
 * ⚠ `noIndex`. The URL carries a signed token. A crawler that indexed it would publish a working
 * unsubscribe link for a real person's address in a search result — where anybody could use it.
 *
 * A non-English subscriber's own messages link to that language's twin of this page
 * (`/hi/newsletter/unsubscribe`, say), and the twins render it in that language
 * (`PRIVATE_TRANSLATED_ROUTES` in lib/i18n/locales.ts) — still `noIndex`, with the English canonical and no
 * sitemap entry. An issue is in English, so its link opens this English page; the form posts with
 * `?locale=`, and once the handler finds the subscriber it answers on their own language's page.
 */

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

type UnsubscribeText = Messages["newsletterMail"]["unsubscribePage"];

const LINK = "underline decoration-purple-300 underline-offset-2 hover:decoration-purple-700";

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
  const t = getMessages().newsletterMail.unsubscribePage;
  const words = locale === DEFAULT_LOCALE ? null : t.notices;

  /**
   * ⚠ A `?state=` CODE WINS OVER THE TOKEN. After the form is posted the handler answers `303` back to this
   * page with a state code and without the token, so on that pass there is nothing to verify and the page's
   * whole job is to render the outcome. Verifying first would print "that link could not be read" over a
   * successful unsubscribe — which, on this page of all pages, is the worst possible thing to say.
   */
  const notice = localizedNewsletterNotice("unsubscribe", params.state, words);
  if (notice) {
    return (
      <UnsubscribeShell t={t}>
        <StateNotice notice={notice} />
        <OtherWaysOut t={t} locale={locale} />
      </UnsubscribeShell>
    );
  }

  const token = firstValue(params[NEWSLETTER_TOKEN_QUERY_KEY]);

  if (!token) {
    return (
      <UnsubscribeShell t={t}>
        <div className="panel p-6 sm:p-8">
          <h2 className="display-title text-lg">{t.noToken.heading}</h2>
          <p className="prose-measure mt-3 text-sm leading-relaxed text-ink-700">{t.noToken.body}</p>
          <p className="prose-measure mt-3 text-sm leading-relaxed text-ink-700">
            {t.noToken.contactBefore}{" "}
            <Link href={localizeHref("/contact", locale)} className={LINK}>
              {t.noToken.contactLink}
            </Link>{" "}
            {t.noToken.contactAfter}
          </p>
        </div>
        <OtherWaysOut t={t} locale={locale} />
      </UnsubscribeShell>
    );
  }

  /** ⚠ Purpose passed IN, never read from the token — a confirmation token must not work here. */
  const verified = verifyNewsletterToken("unsubscribe", token);

  if (!verified.ok) {
    /**
     * ⚠ ONE ANSWER FOR ALL THREE REASONS, unlike the confirmation page.
     *
     * An unsubscribe token carries no expiry at all, so `"expired"` is unreachable by construction and a
     * branch for it would be a sentence about a deadline that does not exist. Malformed and forged are
     * collapsed because the only thing worth telling this reader is how to get out anyway — which the
     * sentence in lib/newsletter/states.ts does, and which `OtherWaysOut` below repeats in full.
     */
    const failure = localizedNewsletterNotice("unsubscribe", "bad-link", words);
    return (
      <UnsubscribeShell t={t}>
        {failure ? <StateNotice notice={failure} /> : null}
        <OtherWaysOut t={t} locale={locale} />
      </UnsubscribeShell>
    );
  }

  const row = await prisma.newsletterSubscriber
    .findUnique({ where: verified.subscriber, select: { emailKey: true, deletedAt: true } })
    .catch(() => null);
  const address = row && row.deletedAt === null ? maskEmail(row.emailKey) : null;

  return (
    <UnsubscribeShell t={t}>
      <div className="panel p-6 sm:p-8">
        <h2 className="display-title text-lg">{t.form.heading}</h2>

        <p className="prose-measure mt-3 text-sm leading-relaxed text-ink-700">
          {/*
            ⚠ MASKED. This link may have been forwarded — that is exactly the case `maskEmail` was written
            for — so the page proves it has the right address without printing it in full for whoever else
            received the message.
          */}
          {t.form.addressBefore}{" "}
          {address ? <strong className="font-semibold text-ink-900">{address}</strong> : t.form.addressFallback}
          {` ${t.form.addressAfter}`}
        </p>

        <form method="post" action={newsletterActionFor(NEWSLETTER_UNSUBSCRIBE_ENDPOINT, locale)} className="mt-6">
          <input type="hidden" name={NEWSLETTER_TOKEN_QUERY_KEY} value={token} />
          {/*
            ⚠ `variant="danger"` WOULD BE WRONG HERE, and the choice is worth a line. Red is the colour this
            application uses for a refusal or a destructive mistake; unsubscribing is neither. It is a
            perfectly ordinary thing a reader is entitled to do, and dressing it as a hazard is a small piece
            of pressure not to. The same argument is why `SUBSCRIBER_STATUS_TONES` colours UNSUBSCRIBED
            neutral rather than error.
          */}
          <Button type="submit" icon={MailX}>
            {t.form.submit}
          </Button>
        </form>

        <p className="mt-4 text-xs leading-relaxed text-ink-500">{t.form.kept}</p>
      </div>
    </UnsubscribeShell>
  );
}

/** The frame, so every branch shares one layout and one heading structure. */
function UnsubscribeShell({ t, children }: { t: UnsubscribeText; children: React.ReactNode }) {
  const { common, newsletter } = getMessages();
  return (
    <>
      <PageHero
        eyebrow={t.hero.eyebrow}
        title={t.hero.title}
        description={t.hero.description}
        breadcrumbs={[
          { name: common.home, href: "/" },
          { name: newsletter.hero.breadcrumb, href: NEWSLETTER_PATH },
          { name: t.breadcrumb, href: NEWSLETTER_UNSUBSCRIBE_PATH }
        ]}
      />
      <section className="shell pb-24">
        <div className="shell-narrow flex flex-col gap-8 px-0">{children}</div>
      </section>
    </>
  );
}

/**
 * The other ways out, under every branch.
 *
 * ⚠ THIS IS NOT BOILERPLATE. It is rendered under the failure states as well as the successful ones,
 * because the whole argument of this page is that no branch may be a dead end: a reader whose link will not
 * work has to leave this page knowing two things that still would.
 */
function OtherWaysOut({ t, locale }: { t: UnsubscribeText; locale: Locale }) {
  return (
    <div className="panel p-6 sm:p-8">
      <h2 className="display-title text-lg">{t.otherWays.heading}</h2>
      <ul className="prose-measure mt-3 flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-ink-700">
        <li>{t.otherWays.newer}</li>
        <li>
          <Link href={localizeHref("/contact", locale)} className={LINK}>
            {t.otherWays.contactLink}
          </Link>{" "}
          {t.otherWays.contactAfter}
        </li>
        <li>{t.otherWays.junk}</li>
      </ul>
    </div>
  );
}
