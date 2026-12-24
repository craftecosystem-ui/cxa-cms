import type { Metadata } from "next";
import Link from "next/link";
import { MailX, ShieldCheck, Timer } from "lucide-react";

import { Reveal } from "@/components/motion/Reveal";
import { NewsletterSignup } from "@/components/site/NewsletterSignup";
import { PageHero } from "@/components/site/PageHero";
import { fill } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, localizeHref } from "@/lib/i18n/locales";
import { getMessages, type Messages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { CONFIRMATION_TTL_HOURS } from "@/lib/newsletter/tokens";
import { newsletterNotice, type NewsletterNotice } from "@/lib/newsletter/states";
import { NEWSLETTER_PATH } from "@/lib/newsletter/paths";
import { pageMetadata } from "@/lib/seo";
import { StateNotice } from "./StateNotice";

/**
 * /newsletter — the sign-up page.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHY THIS PAGE EXISTS WHEN THE FORM IS ALREADY IN THE FOOTER OF EVERY PAGE.
 *
 * Three jobs, and only the first is the obvious one:
 *
 *   1. **An address that can be quoted.** A leaflet, a conference slide or a colleague's email can print
 *      "sign up at …/newsletter". A footer cannot be linked to.
 *   2. **The destination of the no-script sign-up.** A browser with scripting off posts the footer's form
 *      and receives `303 See Other` to THIS page with a `?state=` code — so this page is where the outcome
 *      of that submission is actually explained. Without it, that reader's sign-up would end on a 404 and
 *      they would have no idea whether it worked. `sendUnsubscribeReceipt()` also prints this address as
 *      the way back for somebody who changes their mind.
 *   3. **Room to say what subscribing means**, which a footer has no space for: how often, what arrives,
 *      that it takes two steps, and how to leave. The footer form promises a newsletter; this page is
 *      where the Centre says what it is promising.
 *
 * ⚠ THE `?state=` CODE IS LOOKED UP IN A TABLE AND NEVER RENDERED. `newsletterNotice()` maps a code to a
 * sentence this application wrote; an unrecognised code renders nothing at all. Printing the query
 * parameter would let anybody craft a link showing a reader any message they liked over the Centre's
 * branding — the same rule the studio's `?problem=` codes follow.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * ⚠ `force-dynamic`. The page reads `searchParams`, and a prerendered copy would serve one reader's
 * outcome banner to the next. It also means the consent wording rendered into the form is always the
 * CURRENT one, which matters: a statically cached form would post a version the register may have moved
 * past, and every submission from it would be refused as stale.
 *
 * In every other language the outcome banner keeps the tone `newsletterNotice()` chose and takes its words
 * from the newsletter messages, looked up by the same code.
 */

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = getMessages().newsletter;
  return pageMetadata({
    title: t.meta.title,
    description: t.meta.description,
    path: NEWSLETTER_PATH
  });
}

/**
 * The three promises, each one a fact about the implementation rather than a sentiment.
 *
 * ⚠ THE FIRST ONE IS NO LONGER CONDITIONAL. It used to have a second wording for a deployment that could
 * not send mail, and that wording told readers their confirmation "follows" at some unstated time. The
 * confirmation now goes out inline the moment somebody signs up (lib/newsletter/delivery.ts), and on a
 * deployment without a sender it is queued and sent by the drain once there is one — so the promise below
 * is true in both cases, and a public page has no business describing the operator's configuration.
 */
const PROMISES = [
  { key: "twoSteps", icon: Timer },
  { key: "leaving", icon: MailX },
  { key: "address", icon: ShieldCheck }
] as const;

type NoticeText = Messages["newsletter"]["notices"];

/** The notice in the page's words: the English one, or its translation by the same code. */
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
  const { common, chrome, newsletter: t } = getMessages();
  const notice = translatedNotice(
    newsletterNotice("signup", params.state),
    params.state,
    locale === DEFAULT_LOCALE ? null : t.notices
  );

  const promises = PROMISES.map(({ key, icon }) => ({
    key,
    icon,
    title: t.promises[key].title,
    body: fill(t.promises[key].body, { hours: String(CONFIRMATION_TTL_HOURS) })
  }));

  return (
    <>
      <PageHero
        eyebrow={t.hero.eyebrow}
        title={t.hero.title}
        description={t.hero.description}
        breadcrumbs={[
          { name: common.home, href: "/" },
          { name: t.hero.breadcrumb, href: NEWSLETTER_PATH }
        ]}
      />

      <section className="shell pb-24">
        <div className="shell-narrow px-0">
          {/*
            THE BANNER COMES FIRST, ABOVE THE FORM. It is the answer to something the reader just did, and
            an outcome printed below the form they are looking at is an outcome they will not see. Its id is
            also the target of the redirect's `#outcome` fragment, so focus lands here.
          */}
          {notice ? <StateNotice notice={notice} className="mb-8" /> : null}

          <Reveal>
            {/*
              ⚠ `headingLevel={2}`, not 3. The hero above renders the page's `h1` and nothing between it and
              this is a heading, so an `h3` here would skip a level (contract §11).

              ⚠ `source="newsletter-page"` — from the closed list in lib/newsletter/address.ts, so the
              studio's source filter stays a closed set. This is what lets an administrator tell a sign-up
              made deliberately from this page apart from one made from the footer of an article.
            */}
            <NewsletterSignup
              source="newsletter-page"
              headingLevel={2}
              heading={t.signup.heading}
              blurb={t.signup.blurb}
              strings={chrome.newsletterSignup}
              locale={locale}
            />
          </Reveal>

          <Reveal className="mt-12">
            <h2 className="display-title text-xl">{t.promises.heading}</h2>

            <ul className="mt-6 flex flex-col gap-6">
              {promises.map((promise) => {
                const Icon = promise.icon;
                return (
                  <li key={promise.key} className="flex items-start gap-4">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line-200 bg-surface-50 text-purple-700"
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      {/* h3 under the h2 above. */}
                      <h3 className="font-display text-base font-semibold leading-snug text-ink-900">
                        {promise.title}
                      </h3>
                      <p className="prose-measure mt-1.5 text-sm leading-relaxed text-ink-700">
                        {promise.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Reveal>

          <Reveal className="mt-12">
            <div className="panel p-6 sm:p-8">
              <h2 className="display-title text-lg">{t.trouble.heading}</h2>
              <p className="prose-measure mt-3 text-sm leading-relaxed text-ink-700">{t.trouble.arrival}</p>
              <p className="prose-measure mt-3 text-sm leading-relaxed text-ink-700">
                {t.trouble.stopBefore}{" "}
                <Link
                  href={localizeHref("/contact", locale)}
                  className="underline decoration-purple-300 underline-offset-2 hover:decoration-purple-700"
                >
                  {t.trouble.stopLink}
                </Link>{" "}
                {t.trouble.stopAfter}
              </p>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
