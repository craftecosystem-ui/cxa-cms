import "server-only";

import type { Locale } from "@/lib/i18n/locales";
import { getRequestLocale } from "@/lib/i18n/request";

import { en as aboutEn } from "@/lib/i18n/messages/about/en";
import { hi as aboutHi } from "@/lib/i18n/messages/about/hi";
import { bn as aboutBn } from "@/lib/i18n/messages/about/bn";
import { en as chromeEn } from "@/lib/i18n/messages/chrome/en";
import { hi as chromeHi } from "@/lib/i18n/messages/chrome/hi";
import { bn as chromeBn } from "@/lib/i18n/messages/chrome/bn";
import { en as commonEn } from "@/lib/i18n/messages/common/en";
import { hi as commonHi } from "@/lib/i18n/messages/common/hi";
import { bn as commonBn } from "@/lib/i18n/messages/common/bn";
import { en as contactEn } from "@/lib/i18n/messages/contact/en";
import { hi as contactHi } from "@/lib/i18n/messages/contact/hi";
import { bn as contactBn } from "@/lib/i18n/messages/contact/bn";
import { en as craftExplorerEn } from "@/lib/i18n/messages/craftExplorer/en";
import { hi as craftExplorerHi } from "@/lib/i18n/messages/craftExplorer/hi";
import { bn as craftExplorerBn } from "@/lib/i18n/messages/craftExplorer/bn";
import { en as errorsEn } from "@/lib/i18n/messages/errors/en";
import { hi as errorsHi } from "@/lib/i18n/messages/errors/hi";
import { bn as errorsBn } from "@/lib/i18n/messages/errors/bn";
import { en as homeEn } from "@/lib/i18n/messages/home/en";
import { hi as homeHi } from "@/lib/i18n/messages/home/hi";
import { bn as homeBn } from "@/lib/i18n/messages/home/bn";
import { en as newsletterEn } from "@/lib/i18n/messages/newsletter/en";
import { hi as newsletterHi } from "@/lib/i18n/messages/newsletter/hi";
import { bn as newsletterBn } from "@/lib/i18n/messages/newsletter/bn";
import { en as newsletterMailEn } from "@/lib/i18n/messages/newsletterMail/en";
import { hi as newsletterMailHi } from "@/lib/i18n/messages/newsletterMail/hi";
import { bn as newsletterMailBn } from "@/lib/i18n/messages/newsletterMail/bn";
import { en as peopleEn } from "@/lib/i18n/messages/people/en";
import { hi as peopleHi } from "@/lib/i18n/messages/people/hi";
import { bn as peopleBn } from "@/lib/i18n/messages/people/bn";
import { en as researchEn } from "@/lib/i18n/messages/research/en";
import { hi as researchHi } from "@/lib/i18n/messages/research/hi";
import { bn as researchBn } from "@/lib/i18n/messages/research/bn";
import { en as sharedEn } from "@/lib/i18n/messages/shared/en";
import { hi as sharedHi } from "@/lib/i18n/messages/shared/hi";
import { bn as sharedBn } from "@/lib/i18n/messages/shared/bn";

/**
 * The interface text of the public site, in all three languages, for server code.
 *
 * Server components call `getMessages()` and read their area; a client component is handed the slice
 * it needs as a prop. Nothing here may be imported by a client component — that would ship all three
 * dictionaries in its bundle.
 */

const MESSAGES = {
  en: {
    about: aboutEn,
    chrome: chromeEn,
    common: commonEn,
    contact: contactEn,
    craftExplorer: craftExplorerEn,
    errors: errorsEn,
    home: homeEn,
    newsletter: newsletterEn,
    newsletterMail: newsletterMailEn,
    people: peopleEn,
    research: researchEn,
    shared: sharedEn
  },
  hi: {
    about: aboutHi,
    chrome: chromeHi,
    common: commonHi,
    contact: contactHi,
    craftExplorer: craftExplorerHi,
    errors: errorsHi,
    home: homeHi,
    newsletter: newsletterHi,
    newsletterMail: newsletterMailHi,
    people: peopleHi,
    research: researchHi,
    shared: sharedHi
  },
  bn: {
    about: aboutBn,
    chrome: chromeBn,
    common: commonBn,
    contact: contactBn,
    craftExplorer: craftExplorerBn,
    errors: errorsBn,
    home: homeBn,
    newsletter: newsletterBn,
    newsletterMail: newsletterMailBn,
    people: peopleBn,
    research: researchBn,
    shared: sharedBn
  }
} satisfies Record<Locale, unknown>;

export type Messages = (typeof MESSAGES)["en"];

export function messagesFor(locale: Locale): Messages {
  return MESSAGES[locale];
}

/** The messages for the page being rendered (lib/i18n/request.ts). */
export function getMessages(): Messages {
  return MESSAGES[getRequestLocale()];
}
