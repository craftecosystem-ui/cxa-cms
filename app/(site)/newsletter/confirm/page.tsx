import type { Metadata } from "next";
import Link from "next/link";
import { MailCheck } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { PageHero } from "@/components/site/PageHero";
import { prisma } from "@/lib/db";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import { getMessages, type Messages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { maskEmail } from "@/lib/newsletter/address";
import {
  NEWSLETTER_CONFIRM_ENDPOINT,
  NEWSLETTER_CONFIRM_PATH,
  NEWSLETTER_PATH,
  newsletterActionFor
} from "@/lib/newsletter/paths";
import { localizedNewsletterNotice } from "@/lib/newsletter/states";
import { NEWSLETTER_TOKEN_QUERY_KEY, verifyNewsletterToken } from "@/lib/newsletter/tokens";
import { pageMetadata } from "@/lib/seo";
import { StateNotice } from "../StateNotice";

/**
 * /newsletter/confirm — where the link in the confirmation email lands.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ██  THIS PAGE MUTATES NOTHING. THAT IS ITS ENTIRE REASON FOR EXISTING.  ██
 *
 * The obvious design is a link that confirms the subscription when it is opened. It is wrong, and the
 * header of lib/newsletter/tokens.ts sets out why:
 *
 *     A link in an email is fetched by things that are not the recipient. Corporate mail gateways,
 *     "safe links" rewriters and antivirus scanners follow every URL in every message BEFORE a person
 *     sees it. A confirmation that mutated on GET would be opened by a security appliance, the
 *     subscription would confirm itself, and the double opt-in — the entire legal basis for sending
 *     anything — would silently become a single opt-in with nothing in the data to show it.
 *
 * So this page VERIFIES the token, shows the reader which address it is about, and offers a real
 * `<form method="post">`. No scanner performs a POST. The cost is one extra click; what it buys is that
 * the click is a person's.
 *
 * ⚠ THE READ BELOW IS A COURTESY, AND `app/api/public/newsletter/confirm/route.ts` REMAINS THE AUTHORITY.
 * This page asks one question of the database — "is this subscription already confirmed?" — so that a
 * reader who opens the link twice is told so immediately instead of being shown a button whose only
 * possible answer is "already confirmed". It deliberately does NOT re-check the nonce or the expiry: those
 * belong to the handler, and a second copy of them here would be a second implementation to keep in step.
 * A guard that only decides what to RENDER is not a guard (contract §1.7).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * ⚠ `noIndex`, AND IT IS NOT OPTIONAL. The URL carries a credential in its query string. A crawler that
 * indexed it would publish somebody's confirmation token in a search result.
 *
 * ⚠ `force-dynamic`. The page is a function of a token in the query string and of one database row.
 * Anything cached here would be one reader's outcome served to the next.
 *
 * A non-English subscriber's confirmation email links to that language's twin of this page
 * (`/hi/newsletter/confirm`, say), and the twins render it in that language (`PRIVATE_TRANSLATED_ROUTES`
 * in lib/i18n/locales.ts) — still `noIndex`, still with the English canonical and no sitemap entry. The
 * words are in lib/i18n/messages/newsletterMail; the outcome banner keeps the tone `newsletterNotice()`
 * chose. The form posts with `?locale=`, so the handler answers on the same language's page.
 */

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

type ConfirmText = Messages["newsletterMail"]["confirmPage"];

/** `?token=` may legally arrive repeated; take the first, exactly as `newsletterNotice` does with `state`. */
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
  const t = getMessages().newsletterMail.confirmPage;
  const words = locale === DEFAULT_LOCALE ? null : t.notices;

  /**
   * ⚠ A `?state=` CODE WINS OVER THE TOKEN, ALWAYS.
   *
   * After the form is posted, the handler answers `303` to THIS page with a state code and WITHOUT the
   * token — the token is spent, and putting a used credential back in an address bar (and in the browser's
   * history, and in any proxy log) would be careless. So on that pass there is no token to verify, and the
   * page's whole job is to render the outcome. Checking the token first would show "this link could not be
   * read" on top of a perfectly successful confirmation.
   */
  const notice = localizedNewsletterNotice("confirm", params.state, words);
  if (notice) {
    return (
      <ConfirmShell t={t}>
        <StateNotice notice={notice} />
        <NextSteps t={t} locale={locale} />
      </ConfirmShell>
    );
  }

  const token = firstValue(params[NEWSLETTER_TOKEN_QUERY_KEY]);

  // No token and no state: somebody has arrived here directly rather than from a message.
  if (!token) {
    return (
      <ConfirmShell t={t}>
        <div className="panel p-6 sm:p-8">
          <h2 className="display-title text-lg">{t.noToken.heading}</h2>
          <p className="prose-measure mt-3 text-sm leading-relaxed text-ink-700">{t.noToken.body}</p>
          <p className="prose-measure mt-3 text-sm leading-relaxed text-ink-700">
            {t.noToken.againBefore}{" "}
            <Link href={localizeHref(NEWSLETTER_PATH, locale)} className={LINK}>
              {t.noToken.againLink}
            </Link>{" "}
            {t.noToken.againAfter}
          </p>
        </div>
      </ConfirmShell>
    );
  }

  /**
   * ⚠ THE PURPOSE `"confirm"` IS PASSED IN AND NOT READ FROM THE TOKEN. It is inside the signed message,
   * so an unsubscribe token presented here fails the signature check rather than being honoured as a
   * confirmation — the half of domain separation that actually does the work.
   */
  const verified = verifyNewsletterToken("confirm", token);

  if (!verified.ok) {
    /**
     * The token's three failure reasons, mapped onto the two the reader needs.
     *
     * ⚠ THE SAME COLLAPSE THE HANDLER MAKES, AND THE SAME WAY ROUND. Expired is its own sentence because
     * the reader's next step differs — sign up again for a fresh link. Malformed and forged share one,
     * because telling somebody their link was FORGED when their mail client mangled it is both wrong and
     * insulting, and telling an actual forger which attempt failed how is free tuning information.
     */
    const failure = localizedNewsletterNotice(
      "confirm",
      verified.reason === "expired" ? "expired" : "bad-link",
      words
    );

    return (
      <ConfirmShell t={t}>
        {failure ? <StateNotice notice={failure} /> : null}
        <NextSteps t={t} locale={locale} />
      </ConfirmShell>
    );
  }

  /**
   * The courtesy read. See the header: one question, and the handler is still the authority.
   *
   * `deletedAt` is included because every read path filters on it — an erased row must read as absent here
   * too, or this page would offer to confirm a subscription the handler will correctly refuse.
   */
  const row = await prisma.newsletterSubscriber.findUnique({
    where: verified.subscriber,
    select: { emailKey: true, status: true, deletedAt: true }
  });
  const address = row && row.deletedAt === null ? maskEmail(row.emailKey) : null;

  if (row && row.deletedAt === null && row.status === "CONFIRMED") {
    const already = localizedNewsletterNotice("confirm", "already-confirmed", words);
    return (
      <ConfirmShell t={t}>
        {already ? <StateNotice notice={already} /> : null}
        <NextSteps t={t} locale={locale} />
      </ConfirmShell>
    );
  }

  return (
    <ConfirmShell t={t}>
      <div className="panel p-6 sm:p-8">
        <h2 className="display-title text-lg">{t.form.heading}</h2>

        <p className="prose-measure mt-3 text-sm leading-relaxed text-ink-700">
          {/*
            ⚠ THE ADDRESS IS MASKED. This link may have been forwarded, and a forwarded link should not hand
            the whole address to whoever received it. `maskEmail` keeps the first character and the domain so
            the reader can recognise their own address — see its header, which is also clear that this is a
            courtesy and not a security control.
          */}
          {t.form.addressBefore}{" "}
          {address ? <strong className="font-semibold text-ink-900">{address}</strong> : t.form.addressFallback}
          {` ${t.form.addressAfter}`}
        </p>

        {/*
          A PLAIN FORM WITH NO JAVASCRIPT ANYWHERE. There is nothing to keep on this page — no filters, no
          scroll position worth preserving, no partial state — so a `fetch` would buy nothing and would cost
          this page its ability to work in a mail client's built-in browser with scripts disabled. The
          handler answers `303` back to this page with a `?state=` code, which the branch at the top renders.
          In any other language the action carries `?locale=`, so that answer lands on this language's page.
        */}
        <form method="post" action={newsletterActionFor(NEWSLETTER_CONFIRM_ENDPOINT, locale)} className="mt-6">
          {/*
            ⚠ THE FIELD NAME IS `NEWSLETTER_TOKEN_QUERY_KEY`, the same constant the emailed link uses for
            its query parameter and the handler's Zod schema uses for its key. One constant across all three
            is what stops this becoming `token` here and `t` there — a mismatch that presents as every link
            in every message being invalid, with nothing in a log to say why.
          */}
          <input type="hidden" name={NEWSLETTER_TOKEN_QUERY_KEY} value={token} />
          <Button type="submit" icon={MailCheck}>
            {t.form.submit}
          </Button>
        </form>

        <p className="mt-4 text-xs leading-relaxed text-ink-500">{t.form.notYou}</p>
      </div>
    </ConfirmShell>
  );
}

const LINK = "underline decoration-purple-300 underline-offset-2 hover:decoration-purple-700";

/** The page frame, so the four branches above cannot drift apart in layout or in heading structure. */
function ConfirmShell({ t, children }: { t: ConfirmText; children: React.ReactNode }) {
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
          { name: t.breadcrumb, href: NEWSLETTER_CONFIRM_PATH }
        ]}
      />
      <section className="shell pb-24">
        <div className="shell-narrow flex flex-col gap-8 px-0">{children}</div>
      </section>
    </>
  );
}

/** Shown under every outcome: the two things a reader might want next. */
function NextSteps({ t, locale }: { t: ConfirmText; locale: Locale }) {
  return (
    <div className="panel p-6 sm:p-8">
      <h2 className="display-title text-lg">{t.nextSteps.heading}</h2>
      <p className="prose-measure mt-3 text-sm leading-relaxed text-ink-700">
        {t.nextSteps.againBefore}{" "}
        <Link href={localizeHref(NEWSLETTER_PATH, locale)} className={LINK}>
          {t.nextSteps.againLink}
        </Link>{" "}
        {t.nextSteps.againAfter}
      </p>
      <p className="prose-measure mt-3 text-sm leading-relaxed text-ink-700">
        {t.nextSteps.contactBefore}{" "}
        <Link href={localizeHref("/contact", locale)} className={LINK}>
          {t.nextSteps.contactLink}
        </Link>{" "}
        {t.nextSteps.contactAfter}
      </p>
    </div>
  );
}
