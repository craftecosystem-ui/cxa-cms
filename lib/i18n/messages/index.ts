import "server-only";

import { DEFAULT_LOCALE, type LanguageCode, type Locale, type PrefixedLocale } from "@/lib/i18n/locales";
import { getRequestLocale } from "@/lib/i18n/request";
import type { Plural } from "@/lib/i18n/format";
import type { Translation } from "@/lib/i18n/messages/types";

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
import { hi as drawingsHi } from "@/lib/i18n/messages/drawings/hi";
import { hi as projectsHi } from "@/lib/i18n/messages/projects/hi";
import { hi as publicationsHi } from "@/lib/i18n/messages/publications/hi";
import { hi as searchHi } from "@/lib/i18n/messages/search/hi";
import { hi as newsHi } from "@/lib/i18n/messages/news/hi";
import { hi as eventsHi } from "@/lib/i18n/messages/events/hi";
import { hi as accessibilityHi } from "@/lib/i18n/messages/accessibility/hi";
import { hi as galleryHi } from "@/lib/i18n/messages/gallery/hi";
import { hi as azHi } from "@/lib/i18n/messages/az/hi";
import { hi as craftHi } from "@/lib/i18n/messages/craft/hi";
import { hi as creditsHi } from "@/lib/i18n/messages/credits/hi";
import { bn as sharedBn } from "@/lib/i18n/messages/shared/bn";
import { bn as drawingsBn } from "@/lib/i18n/messages/drawings/bn";
import { bn as projectsBn } from "@/lib/i18n/messages/projects/bn";
import { bn as publicationsBn } from "@/lib/i18n/messages/publications/bn";
import { bn as searchBn } from "@/lib/i18n/messages/search/bn";
import { bn as newsBn } from "@/lib/i18n/messages/news/bn";
import { bn as eventsBn } from "@/lib/i18n/messages/events/bn";
import { bn as accessibilityBn } from "@/lib/i18n/messages/accessibility/bn";
import { bn as galleryBn } from "@/lib/i18n/messages/gallery/bn";
import { bn as azBn } from "@/lib/i18n/messages/az/bn";
import { bn as craftBn } from "@/lib/i18n/messages/craft/bn";
import { bn as creditsBn } from "@/lib/i18n/messages/credits/bn";
import { en as projectsEn } from "@/lib/i18n/messages/projects/en";
import { en as publicationsEn } from "@/lib/i18n/messages/publications/en";
import { en as newsEn } from "@/lib/i18n/messages/news/en";
import { en as eventsEn } from "@/lib/i18n/messages/events/en";
import { en as galleryEn } from "@/lib/i18n/messages/gallery/en";
import { en as craftEn } from "@/lib/i18n/messages/craft/en";
import { en as searchEn } from "@/lib/i18n/messages/search/en";
import { en as azEn } from "@/lib/i18n/messages/az/en";
import { en as accessibilityEn } from "@/lib/i18n/messages/accessibility/en";
import { en as creditsEn } from "@/lib/i18n/messages/credits/en";
import { en as drawingsEn } from "@/lib/i18n/messages/drawings/en";
import { sat as aboutSat } from "@/lib/i18n/messages/about/sat";
import { sat as chromeSat } from "@/lib/i18n/messages/chrome/sat";
import { sat as commonSat } from "@/lib/i18n/messages/common/sat";
import { sat as contactSat } from "@/lib/i18n/messages/contact/sat";
import { sat as craftExplorerSat } from "@/lib/i18n/messages/craftExplorer/sat";
import { sat as errorsSat } from "@/lib/i18n/messages/errors/sat";
import { sat as homeSat } from "@/lib/i18n/messages/home/sat";
import { sat as newsletterSat } from "@/lib/i18n/messages/newsletter/sat";
import { sat as newsletterMailSat } from "@/lib/i18n/messages/newsletterMail/sat";
import { sat as peopleSat } from "@/lib/i18n/messages/people/sat";
import { sat as researchSat } from "@/lib/i18n/messages/research/sat";
import { sat as sharedSat } from "@/lib/i18n/messages/shared/sat";
import { sat as drawingsSat } from "@/lib/i18n/messages/drawings/sat";
import { sat as projectsSat } from "@/lib/i18n/messages/projects/sat";
import { sat as publicationsSat } from "@/lib/i18n/messages/publications/sat";
import { sat as searchSat } from "@/lib/i18n/messages/search/sat";
import { sat as newsSat } from "@/lib/i18n/messages/news/sat";
import { sat as eventsSat } from "@/lib/i18n/messages/events/sat";
import { sat as accessibilitySat } from "@/lib/i18n/messages/accessibility/sat";
import { sat as gallerySat } from "@/lib/i18n/messages/gallery/sat";
import { sat as azSat } from "@/lib/i18n/messages/az/sat";
import { sat as craftSat } from "@/lib/i18n/messages/craft/sat";
import { sat as creditsSat } from "@/lib/i18n/messages/credits/sat";
import { as as aboutAs } from "@/lib/i18n/messages/about/as";
import { as as chromeAs } from "@/lib/i18n/messages/chrome/as";
import { as as commonAs } from "@/lib/i18n/messages/common/as";
import { as as contactAs } from "@/lib/i18n/messages/contact/as";
import { as as craftExplorerAs } from "@/lib/i18n/messages/craftExplorer/as";
import { as as errorsAs } from "@/lib/i18n/messages/errors/as";
import { as as homeAs } from "@/lib/i18n/messages/home/as";
import { as as newsletterAs } from "@/lib/i18n/messages/newsletter/as";
import { as as newsletterMailAs } from "@/lib/i18n/messages/newsletterMail/as";
import { as as peopleAs } from "@/lib/i18n/messages/people/as";
import { as as researchAs } from "@/lib/i18n/messages/research/as";
import { as as sharedAs } from "@/lib/i18n/messages/shared/as";
import { as as drawingsAs } from "@/lib/i18n/messages/drawings/as";
import { as as projectsAs } from "@/lib/i18n/messages/projects/as";
import { as as publicationsAs } from "@/lib/i18n/messages/publications/as";
import { as as searchAs } from "@/lib/i18n/messages/search/as";
import { as as newsAs } from "@/lib/i18n/messages/news/as";
import { as as eventsAs } from "@/lib/i18n/messages/events/as";
import { as as accessibilityAs } from "@/lib/i18n/messages/accessibility/as";
import { as as galleryAs } from "@/lib/i18n/messages/gallery/as";
import { as as azAs } from "@/lib/i18n/messages/az/as";
import { as as craftAs } from "@/lib/i18n/messages/craft/as";
import { as as creditsAs } from "@/lib/i18n/messages/credits/as";
import { or as aboutOr } from "@/lib/i18n/messages/about/or";
import { or as chromeOr } from "@/lib/i18n/messages/chrome/or";
import { or as commonOr } from "@/lib/i18n/messages/common/or";
import { or as contactOr } from "@/lib/i18n/messages/contact/or";
import { or as craftExplorerOr } from "@/lib/i18n/messages/craftExplorer/or";
import { or as errorsOr } from "@/lib/i18n/messages/errors/or";
import { or as homeOr } from "@/lib/i18n/messages/home/or";
import { or as newsletterOr } from "@/lib/i18n/messages/newsletter/or";
import { or as newsletterMailOr } from "@/lib/i18n/messages/newsletterMail/or";
import { or as peopleOr } from "@/lib/i18n/messages/people/or";
import { or as researchOr } from "@/lib/i18n/messages/research/or";
import { or as sharedOr } from "@/lib/i18n/messages/shared/or";
import { or as drawingsOr } from "@/lib/i18n/messages/drawings/or";
import { or as projectsOr } from "@/lib/i18n/messages/projects/or";
import { or as publicationsOr } from "@/lib/i18n/messages/publications/or";
import { or as searchOr } from "@/lib/i18n/messages/search/or";
import { or as newsOr } from "@/lib/i18n/messages/news/or";
import { or as eventsOr } from "@/lib/i18n/messages/events/or";
import { or as accessibilityOr } from "@/lib/i18n/messages/accessibility/or";
import { or as galleryOr } from "@/lib/i18n/messages/gallery/or";
import { or as azOr } from "@/lib/i18n/messages/az/or";
import { or as craftOr } from "@/lib/i18n/messages/craft/or";
import { or as creditsOr } from "@/lib/i18n/messages/credits/or";
import { mni as aboutMni } from "@/lib/i18n/messages/about/mni";
import { mni as chromeMni } from "@/lib/i18n/messages/chrome/mni";
import { mni as commonMni } from "@/lib/i18n/messages/common/mni";
import { mni as contactMni } from "@/lib/i18n/messages/contact/mni";
import { mni as craftExplorerMni } from "@/lib/i18n/messages/craftExplorer/mni";
import { mni as errorsMni } from "@/lib/i18n/messages/errors/mni";
import { mni as homeMni } from "@/lib/i18n/messages/home/mni";
import { mni as newsletterMni } from "@/lib/i18n/messages/newsletter/mni";
import { mni as newsletterMailMni } from "@/lib/i18n/messages/newsletterMail/mni";
import { mni as peopleMni } from "@/lib/i18n/messages/people/mni";
import { mni as researchMni } from "@/lib/i18n/messages/research/mni";
import { mni as sharedMni } from "@/lib/i18n/messages/shared/mni";
import { mni as drawingsMni } from "@/lib/i18n/messages/drawings/mni";
import { mni as projectsMni } from "@/lib/i18n/messages/projects/mni";
import { mni as publicationsMni } from "@/lib/i18n/messages/publications/mni";
import { mni as searchMni } from "@/lib/i18n/messages/search/mni";
import { mni as newsMni } from "@/lib/i18n/messages/news/mni";
import { mni as eventsMni } from "@/lib/i18n/messages/events/mni";
import { mni as accessibilityMni } from "@/lib/i18n/messages/accessibility/mni";
import { mni as galleryMni } from "@/lib/i18n/messages/gallery/mni";
import { mni as azMni } from "@/lib/i18n/messages/az/mni";
import { mni as craftMni } from "@/lib/i18n/messages/craft/mni";
import { mni as creditsMni } from "@/lib/i18n/messages/credits/mni";
import { ta as aboutTa } from "@/lib/i18n/messages/about/ta";
import { ta as chromeTa } from "@/lib/i18n/messages/chrome/ta";
import { ta as commonTa } from "@/lib/i18n/messages/common/ta";
import { ta as contactTa } from "@/lib/i18n/messages/contact/ta";
import { ta as craftExplorerTa } from "@/lib/i18n/messages/craftExplorer/ta";
import { ta as errorsTa } from "@/lib/i18n/messages/errors/ta";
import { ta as homeTa } from "@/lib/i18n/messages/home/ta";
import { ta as newsletterTa } from "@/lib/i18n/messages/newsletter/ta";
import { ta as newsletterMailTa } from "@/lib/i18n/messages/newsletterMail/ta";
import { ta as peopleTa } from "@/lib/i18n/messages/people/ta";
import { ta as researchTa } from "@/lib/i18n/messages/research/ta";
import { ta as sharedTa } from "@/lib/i18n/messages/shared/ta";
import { ta as drawingsTa } from "@/lib/i18n/messages/drawings/ta";
import { ta as projectsTa } from "@/lib/i18n/messages/projects/ta";
import { ta as publicationsTa } from "@/lib/i18n/messages/publications/ta";
import { ta as searchTa } from "@/lib/i18n/messages/search/ta";
import { ta as newsTa } from "@/lib/i18n/messages/news/ta";
import { ta as eventsTa } from "@/lib/i18n/messages/events/ta";
import { ta as accessibilityTa } from "@/lib/i18n/messages/accessibility/ta";
import { ta as galleryTa } from "@/lib/i18n/messages/gallery/ta";
import { ta as azTa } from "@/lib/i18n/messages/az/ta";
import { ta as craftTa } from "@/lib/i18n/messages/craft/ta";
import { ta as creditsTa } from "@/lib/i18n/messages/credits/ta";
import { te as aboutTe } from "@/lib/i18n/messages/about/te";
import { te as chromeTe } from "@/lib/i18n/messages/chrome/te";
import { te as commonTe } from "@/lib/i18n/messages/common/te";
import { te as contactTe } from "@/lib/i18n/messages/contact/te";
import { te as craftExplorerTe } from "@/lib/i18n/messages/craftExplorer/te";
import { te as errorsTe } from "@/lib/i18n/messages/errors/te";
import { te as homeTe } from "@/lib/i18n/messages/home/te";
import { te as newsletterTe } from "@/lib/i18n/messages/newsletter/te";
import { te as newsletterMailTe } from "@/lib/i18n/messages/newsletterMail/te";
import { te as peopleTe } from "@/lib/i18n/messages/people/te";
import { te as researchTe } from "@/lib/i18n/messages/research/te";
import { te as sharedTe } from "@/lib/i18n/messages/shared/te";
import { te as drawingsTe } from "@/lib/i18n/messages/drawings/te";
import { te as projectsTe } from "@/lib/i18n/messages/projects/te";
import { te as publicationsTe } from "@/lib/i18n/messages/publications/te";
import { te as searchTe } from "@/lib/i18n/messages/search/te";
import { te as newsTe } from "@/lib/i18n/messages/news/te";
import { te as eventsTe } from "@/lib/i18n/messages/events/te";
import { te as accessibilityTe } from "@/lib/i18n/messages/accessibility/te";
import { te as galleryTe } from "@/lib/i18n/messages/gallery/te";
import { te as azTe } from "@/lib/i18n/messages/az/te";
import { te as craftTe } from "@/lib/i18n/messages/craft/te";
import { te as creditsTe } from "@/lib/i18n/messages/credits/te";
import { kn as aboutKn } from "@/lib/i18n/messages/about/kn";
import { kn as chromeKn } from "@/lib/i18n/messages/chrome/kn";
import { kn as commonKn } from "@/lib/i18n/messages/common/kn";
import { kn as contactKn } from "@/lib/i18n/messages/contact/kn";
import { kn as craftExplorerKn } from "@/lib/i18n/messages/craftExplorer/kn";
import { kn as errorsKn } from "@/lib/i18n/messages/errors/kn";
import { kn as homeKn } from "@/lib/i18n/messages/home/kn";
import { kn as newsletterKn } from "@/lib/i18n/messages/newsletter/kn";
import { kn as newsletterMailKn } from "@/lib/i18n/messages/newsletterMail/kn";
import { kn as peopleKn } from "@/lib/i18n/messages/people/kn";
import { kn as researchKn } from "@/lib/i18n/messages/research/kn";
import { kn as sharedKn } from "@/lib/i18n/messages/shared/kn";
import { kn as drawingsKn } from "@/lib/i18n/messages/drawings/kn";
import { kn as projectsKn } from "@/lib/i18n/messages/projects/kn";
import { kn as publicationsKn } from "@/lib/i18n/messages/publications/kn";
import { kn as searchKn } from "@/lib/i18n/messages/search/kn";
import { kn as newsKn } from "@/lib/i18n/messages/news/kn";
import { kn as eventsKn } from "@/lib/i18n/messages/events/kn";
import { kn as accessibilityKn } from "@/lib/i18n/messages/accessibility/kn";
import { kn as galleryKn } from "@/lib/i18n/messages/gallery/kn";
import { kn as azKn } from "@/lib/i18n/messages/az/kn";
import { kn as craftKn } from "@/lib/i18n/messages/craft/kn";
import { kn as creditsKn } from "@/lib/i18n/messages/credits/kn";
import { ml as aboutMl } from "@/lib/i18n/messages/about/ml";
import { ml as chromeMl } from "@/lib/i18n/messages/chrome/ml";
import { ml as commonMl } from "@/lib/i18n/messages/common/ml";
import { ml as contactMl } from "@/lib/i18n/messages/contact/ml";
import { ml as craftExplorerMl } from "@/lib/i18n/messages/craftExplorer/ml";
import { ml as errorsMl } from "@/lib/i18n/messages/errors/ml";
import { ml as homeMl } from "@/lib/i18n/messages/home/ml";
import { ml as newsletterMl } from "@/lib/i18n/messages/newsletter/ml";
import { ml as newsletterMailMl } from "@/lib/i18n/messages/newsletterMail/ml";
import { ml as peopleMl } from "@/lib/i18n/messages/people/ml";
import { ml as researchMl } from "@/lib/i18n/messages/research/ml";
import { ml as sharedMl } from "@/lib/i18n/messages/shared/ml";
import { ml as drawingsMl } from "@/lib/i18n/messages/drawings/ml";
import { ml as projectsMl } from "@/lib/i18n/messages/projects/ml";
import { ml as publicationsMl } from "@/lib/i18n/messages/publications/ml";
import { ml as searchMl } from "@/lib/i18n/messages/search/ml";
import { ml as newsMl } from "@/lib/i18n/messages/news/ml";
import { ml as eventsMl } from "@/lib/i18n/messages/events/ml";
import { ml as accessibilityMl } from "@/lib/i18n/messages/accessibility/ml";
import { ml as galleryMl } from "@/lib/i18n/messages/gallery/ml";
import { ml as azMl } from "@/lib/i18n/messages/az/ml";
import { ml as craftMl } from "@/lib/i18n/messages/craft/ml";
import { ml as creditsMl } from "@/lib/i18n/messages/credits/ml";
import { mr as aboutMr } from "@/lib/i18n/messages/about/mr";
import { mr as chromeMr } from "@/lib/i18n/messages/chrome/mr";
import { mr as commonMr } from "@/lib/i18n/messages/common/mr";
import { mr as contactMr } from "@/lib/i18n/messages/contact/mr";
import { mr as craftExplorerMr } from "@/lib/i18n/messages/craftExplorer/mr";
import { mr as errorsMr } from "@/lib/i18n/messages/errors/mr";
import { mr as homeMr } from "@/lib/i18n/messages/home/mr";
import { mr as newsletterMr } from "@/lib/i18n/messages/newsletter/mr";
import { mr as newsletterMailMr } from "@/lib/i18n/messages/newsletterMail/mr";
import { mr as peopleMr } from "@/lib/i18n/messages/people/mr";
import { mr as researchMr } from "@/lib/i18n/messages/research/mr";
import { mr as sharedMr } from "@/lib/i18n/messages/shared/mr";
import { mr as drawingsMr } from "@/lib/i18n/messages/drawings/mr";
import { mr as projectsMr } from "@/lib/i18n/messages/projects/mr";
import { mr as publicationsMr } from "@/lib/i18n/messages/publications/mr";
import { mr as searchMr } from "@/lib/i18n/messages/search/mr";
import { mr as newsMr } from "@/lib/i18n/messages/news/mr";
import { mr as eventsMr } from "@/lib/i18n/messages/events/mr";
import { mr as accessibilityMr } from "@/lib/i18n/messages/accessibility/mr";
import { mr as galleryMr } from "@/lib/i18n/messages/gallery/mr";
import { mr as azMr } from "@/lib/i18n/messages/az/mr";
import { mr as craftMr } from "@/lib/i18n/messages/craft/mr";
import { mr as creditsMr } from "@/lib/i18n/messages/credits/mr";
import { kok as aboutKok } from "@/lib/i18n/messages/about/kok";
import { kok as chromeKok } from "@/lib/i18n/messages/chrome/kok";
import { kok as commonKok } from "@/lib/i18n/messages/common/kok";
import { kok as contactKok } from "@/lib/i18n/messages/contact/kok";
import { kok as craftExplorerKok } from "@/lib/i18n/messages/craftExplorer/kok";
import { kok as errorsKok } from "@/lib/i18n/messages/errors/kok";
import { kok as homeKok } from "@/lib/i18n/messages/home/kok";
import { kok as newsletterKok } from "@/lib/i18n/messages/newsletter/kok";
import { kok as newsletterMailKok } from "@/lib/i18n/messages/newsletterMail/kok";
import { kok as peopleKok } from "@/lib/i18n/messages/people/kok";
import { kok as researchKok } from "@/lib/i18n/messages/research/kok";
import { kok as sharedKok } from "@/lib/i18n/messages/shared/kok";
import { kok as drawingsKok } from "@/lib/i18n/messages/drawings/kok";
import { kok as projectsKok } from "@/lib/i18n/messages/projects/kok";
import { kok as publicationsKok } from "@/lib/i18n/messages/publications/kok";
import { kok as searchKok } from "@/lib/i18n/messages/search/kok";
import { kok as newsKok } from "@/lib/i18n/messages/news/kok";
import { kok as eventsKok } from "@/lib/i18n/messages/events/kok";
import { kok as accessibilityKok } from "@/lib/i18n/messages/accessibility/kok";
import { kok as galleryKok } from "@/lib/i18n/messages/gallery/kok";
import { kok as azKok } from "@/lib/i18n/messages/az/kok";
import { kok as craftKok } from "@/lib/i18n/messages/craft/kok";
import { kok as creditsKok } from "@/lib/i18n/messages/credits/kok";
import { ne as aboutNe } from "@/lib/i18n/messages/about/ne";
import { ne as chromeNe } from "@/lib/i18n/messages/chrome/ne";
import { ne as commonNe } from "@/lib/i18n/messages/common/ne";
import { ne as contactNe } from "@/lib/i18n/messages/contact/ne";
import { ne as craftExplorerNe } from "@/lib/i18n/messages/craftExplorer/ne";
import { ne as errorsNe } from "@/lib/i18n/messages/errors/ne";
import { ne as homeNe } from "@/lib/i18n/messages/home/ne";
import { ne as newsletterNe } from "@/lib/i18n/messages/newsletter/ne";
import { ne as newsletterMailNe } from "@/lib/i18n/messages/newsletterMail/ne";
import { ne as peopleNe } from "@/lib/i18n/messages/people/ne";
import { ne as researchNe } from "@/lib/i18n/messages/research/ne";
import { ne as sharedNe } from "@/lib/i18n/messages/shared/ne";
import { ne as drawingsNe } from "@/lib/i18n/messages/drawings/ne";
import { ne as projectsNe } from "@/lib/i18n/messages/projects/ne";
import { ne as publicationsNe } from "@/lib/i18n/messages/publications/ne";
import { ne as searchNe } from "@/lib/i18n/messages/search/ne";
import { ne as newsNe } from "@/lib/i18n/messages/news/ne";
import { ne as eventsNe } from "@/lib/i18n/messages/events/ne";
import { ne as accessibilityNe } from "@/lib/i18n/messages/accessibility/ne";
import { ne as galleryNe } from "@/lib/i18n/messages/gallery/ne";
import { ne as azNe } from "@/lib/i18n/messages/az/ne";
import { ne as craftNe } from "@/lib/i18n/messages/craft/ne";
import { ne as creditsNe } from "@/lib/i18n/messages/credits/ne";
import { sa as aboutSa } from "@/lib/i18n/messages/about/sa";
import { sa as chromeSa } from "@/lib/i18n/messages/chrome/sa";
import { sa as commonSa } from "@/lib/i18n/messages/common/sa";
import { sa as contactSa } from "@/lib/i18n/messages/contact/sa";
import { sa as craftExplorerSa } from "@/lib/i18n/messages/craftExplorer/sa";
import { sa as errorsSa } from "@/lib/i18n/messages/errors/sa";
import { sa as homeSa } from "@/lib/i18n/messages/home/sa";
import { sa as newsletterSa } from "@/lib/i18n/messages/newsletter/sa";
import { sa as newsletterMailSa } from "@/lib/i18n/messages/newsletterMail/sa";
import { sa as peopleSa } from "@/lib/i18n/messages/people/sa";
import { sa as researchSa } from "@/lib/i18n/messages/research/sa";
import { sa as sharedSa } from "@/lib/i18n/messages/shared/sa";
import { sa as drawingsSa } from "@/lib/i18n/messages/drawings/sa";
import { sa as projectsSa } from "@/lib/i18n/messages/projects/sa";
import { sa as publicationsSa } from "@/lib/i18n/messages/publications/sa";
import { sa as searchSa } from "@/lib/i18n/messages/search/sa";
import { sa as newsSa } from "@/lib/i18n/messages/news/sa";
import { sa as eventsSa } from "@/lib/i18n/messages/events/sa";
import { sa as accessibilitySa } from "@/lib/i18n/messages/accessibility/sa";
import { sa as gallerySa } from "@/lib/i18n/messages/gallery/sa";
import { sa as azSa } from "@/lib/i18n/messages/az/sa";
import { sa as craftSa } from "@/lib/i18n/messages/craft/sa";
import { sa as creditsSa } from "@/lib/i18n/messages/credits/sa";
import { gu as aboutGu } from "@/lib/i18n/messages/about/gu";
import { gu as chromeGu } from "@/lib/i18n/messages/chrome/gu";
import { gu as commonGu } from "@/lib/i18n/messages/common/gu";
import { gu as contactGu } from "@/lib/i18n/messages/contact/gu";
import { gu as craftExplorerGu } from "@/lib/i18n/messages/craftExplorer/gu";
import { gu as errorsGu } from "@/lib/i18n/messages/errors/gu";
import { gu as homeGu } from "@/lib/i18n/messages/home/gu";
import { gu as newsletterGu } from "@/lib/i18n/messages/newsletter/gu";
import { gu as newsletterMailGu } from "@/lib/i18n/messages/newsletterMail/gu";
import { gu as peopleGu } from "@/lib/i18n/messages/people/gu";
import { gu as researchGu } from "@/lib/i18n/messages/research/gu";
import { gu as sharedGu } from "@/lib/i18n/messages/shared/gu";
import { gu as drawingsGu } from "@/lib/i18n/messages/drawings/gu";
import { gu as projectsGu } from "@/lib/i18n/messages/projects/gu";
import { gu as publicationsGu } from "@/lib/i18n/messages/publications/gu";
import { gu as searchGu } from "@/lib/i18n/messages/search/gu";
import { gu as newsGu } from "@/lib/i18n/messages/news/gu";
import { gu as eventsGu } from "@/lib/i18n/messages/events/gu";
import { gu as accessibilityGu } from "@/lib/i18n/messages/accessibility/gu";
import { gu as galleryGu } from "@/lib/i18n/messages/gallery/gu";
import { gu as azGu } from "@/lib/i18n/messages/az/gu";
import { gu as craftGu } from "@/lib/i18n/messages/craft/gu";
import { gu as creditsGu } from "@/lib/i18n/messages/credits/gu";
import { mai as aboutMai } from "@/lib/i18n/messages/about/mai";
import { mai as chromeMai } from "@/lib/i18n/messages/chrome/mai";
import { mai as commonMai } from "@/lib/i18n/messages/common/mai";
import { mai as contactMai } from "@/lib/i18n/messages/contact/mai";
import { mai as craftExplorerMai } from "@/lib/i18n/messages/craftExplorer/mai";
import { mai as errorsMai } from "@/lib/i18n/messages/errors/mai";
import { mai as homeMai } from "@/lib/i18n/messages/home/mai";
import { mai as newsletterMai } from "@/lib/i18n/messages/newsletter/mai";
import { mai as newsletterMailMai } from "@/lib/i18n/messages/newsletterMail/mai";
import { mai as peopleMai } from "@/lib/i18n/messages/people/mai";
import { mai as researchMai } from "@/lib/i18n/messages/research/mai";
import { mai as sharedMai } from "@/lib/i18n/messages/shared/mai";
import { mai as drawingsMai } from "@/lib/i18n/messages/drawings/mai";
import { mai as projectsMai } from "@/lib/i18n/messages/projects/mai";
import { mai as publicationsMai } from "@/lib/i18n/messages/publications/mai";
import { mai as searchMai } from "@/lib/i18n/messages/search/mai";
import { mai as newsMai } from "@/lib/i18n/messages/news/mai";
import { mai as eventsMai } from "@/lib/i18n/messages/events/mai";
import { mai as accessibilityMai } from "@/lib/i18n/messages/accessibility/mai";
import { mai as galleryMai } from "@/lib/i18n/messages/gallery/mai";
import { mai as azMai } from "@/lib/i18n/messages/az/mai";
import { mai as craftMai } from "@/lib/i18n/messages/craft/mai";
import { mai as creditsMai } from "@/lib/i18n/messages/credits/mai";
import { doi as aboutDoi } from "@/lib/i18n/messages/about/doi";
import { doi as chromeDoi } from "@/lib/i18n/messages/chrome/doi";
import { doi as commonDoi } from "@/lib/i18n/messages/common/doi";
import { doi as contactDoi } from "@/lib/i18n/messages/contact/doi";
import { doi as craftExplorerDoi } from "@/lib/i18n/messages/craftExplorer/doi";
import { doi as errorsDoi } from "@/lib/i18n/messages/errors/doi";
import { doi as homeDoi } from "@/lib/i18n/messages/home/doi";
import { doi as newsletterDoi } from "@/lib/i18n/messages/newsletter/doi";
import { doi as newsletterMailDoi } from "@/lib/i18n/messages/newsletterMail/doi";
import { doi as peopleDoi } from "@/lib/i18n/messages/people/doi";
import { doi as researchDoi } from "@/lib/i18n/messages/research/doi";
import { doi as sharedDoi } from "@/lib/i18n/messages/shared/doi";
import { doi as drawingsDoi } from "@/lib/i18n/messages/drawings/doi";
import { doi as projectsDoi } from "@/lib/i18n/messages/projects/doi";
import { doi as publicationsDoi } from "@/lib/i18n/messages/publications/doi";
import { doi as searchDoi } from "@/lib/i18n/messages/search/doi";
import { doi as newsDoi } from "@/lib/i18n/messages/news/doi";
import { doi as eventsDoi } from "@/lib/i18n/messages/events/doi";
import { doi as accessibilityDoi } from "@/lib/i18n/messages/accessibility/doi";
import { doi as galleryDoi } from "@/lib/i18n/messages/gallery/doi";
import { doi as azDoi } from "@/lib/i18n/messages/az/doi";
import { doi as craftDoi } from "@/lib/i18n/messages/craft/doi";
import { doi as creditsDoi } from "@/lib/i18n/messages/credits/doi";
import { brx as aboutBrx } from "@/lib/i18n/messages/about/brx";
import { brx as chromeBrx } from "@/lib/i18n/messages/chrome/brx";
import { brx as commonBrx } from "@/lib/i18n/messages/common/brx";
import { brx as contactBrx } from "@/lib/i18n/messages/contact/brx";
import { brx as craftExplorerBrx } from "@/lib/i18n/messages/craftExplorer/brx";
import { brx as errorsBrx } from "@/lib/i18n/messages/errors/brx";
import { brx as homeBrx } from "@/lib/i18n/messages/home/brx";
import { brx as newsletterBrx } from "@/lib/i18n/messages/newsletter/brx";
import { brx as newsletterMailBrx } from "@/lib/i18n/messages/newsletterMail/brx";
import { brx as peopleBrx } from "@/lib/i18n/messages/people/brx";
import { brx as researchBrx } from "@/lib/i18n/messages/research/brx";
import { brx as sharedBrx } from "@/lib/i18n/messages/shared/brx";
import { brx as drawingsBrx } from "@/lib/i18n/messages/drawings/brx";
import { brx as projectsBrx } from "@/lib/i18n/messages/projects/brx";
import { brx as publicationsBrx } from "@/lib/i18n/messages/publications/brx";
import { brx as searchBrx } from "@/lib/i18n/messages/search/brx";
import { brx as newsBrx } from "@/lib/i18n/messages/news/brx";
import { brx as eventsBrx } from "@/lib/i18n/messages/events/brx";
import { brx as accessibilityBrx } from "@/lib/i18n/messages/accessibility/brx";
import { brx as galleryBrx } from "@/lib/i18n/messages/gallery/brx";
import { brx as azBrx } from "@/lib/i18n/messages/az/brx";
import { brx as craftBrx } from "@/lib/i18n/messages/craft/brx";
import { brx as creditsBrx } from "@/lib/i18n/messages/credits/brx";
import { ur as aboutUr } from "@/lib/i18n/messages/about/ur";
import { ur as chromeUr } from "@/lib/i18n/messages/chrome/ur";
import { ur as commonUr } from "@/lib/i18n/messages/common/ur";
import { ur as contactUr } from "@/lib/i18n/messages/contact/ur";
import { ur as craftExplorerUr } from "@/lib/i18n/messages/craftExplorer/ur";
import { ur as errorsUr } from "@/lib/i18n/messages/errors/ur";
import { ur as homeUr } from "@/lib/i18n/messages/home/ur";
import { ur as newsletterUr } from "@/lib/i18n/messages/newsletter/ur";
import { ur as newsletterMailUr } from "@/lib/i18n/messages/newsletterMail/ur";
import { ur as peopleUr } from "@/lib/i18n/messages/people/ur";
import { ur as researchUr } from "@/lib/i18n/messages/research/ur";
import { ur as sharedUr } from "@/lib/i18n/messages/shared/ur";
import { ur as drawingsUr } from "@/lib/i18n/messages/drawings/ur";
import { ur as projectsUr } from "@/lib/i18n/messages/projects/ur";
import { ur as publicationsUr } from "@/lib/i18n/messages/publications/ur";
import { ur as searchUr } from "@/lib/i18n/messages/search/ur";
import { ur as newsUr } from "@/lib/i18n/messages/news/ur";
import { ur as eventsUr } from "@/lib/i18n/messages/events/ur";
import { ur as accessibilityUr } from "@/lib/i18n/messages/accessibility/ur";
import { ur as galleryUr } from "@/lib/i18n/messages/gallery/ur";
import { ur as azUr } from "@/lib/i18n/messages/az/ur";
import { ur as craftUr } from "@/lib/i18n/messages/craft/ur";
import { ur as creditsUr } from "@/lib/i18n/messages/credits/ur";
import { pa as aboutPa } from "@/lib/i18n/messages/about/pa";
import { pa as chromePa } from "@/lib/i18n/messages/chrome/pa";
import { pa as commonPa } from "@/lib/i18n/messages/common/pa";
import { pa as contactPa } from "@/lib/i18n/messages/contact/pa";
import { pa as craftExplorerPa } from "@/lib/i18n/messages/craftExplorer/pa";
import { pa as errorsPa } from "@/lib/i18n/messages/errors/pa";
import { pa as homePa } from "@/lib/i18n/messages/home/pa";
import { pa as newsletterPa } from "@/lib/i18n/messages/newsletter/pa";
import { pa as newsletterMailPa } from "@/lib/i18n/messages/newsletterMail/pa";
import { pa as peoplePa } from "@/lib/i18n/messages/people/pa";
import { pa as researchPa } from "@/lib/i18n/messages/research/pa";
import { pa as sharedPa } from "@/lib/i18n/messages/shared/pa";
import { pa as drawingsPa } from "@/lib/i18n/messages/drawings/pa";
import { pa as projectsPa } from "@/lib/i18n/messages/projects/pa";
import { pa as publicationsPa } from "@/lib/i18n/messages/publications/pa";
import { pa as searchPa } from "@/lib/i18n/messages/search/pa";
import { pa as newsPa } from "@/lib/i18n/messages/news/pa";
import { pa as eventsPa } from "@/lib/i18n/messages/events/pa";
import { pa as accessibilityPa } from "@/lib/i18n/messages/accessibility/pa";
import { pa as galleryPa } from "@/lib/i18n/messages/gallery/pa";
import { pa as azPa } from "@/lib/i18n/messages/az/pa";
import { pa as craftPa } from "@/lib/i18n/messages/craft/pa";
import { pa as creditsPa } from "@/lib/i18n/messages/credits/pa";
import { ks as aboutKs } from "@/lib/i18n/messages/about/ks";
import { ks as chromeKs } from "@/lib/i18n/messages/chrome/ks";
import { ks as commonKs } from "@/lib/i18n/messages/common/ks";
import { ks as contactKs } from "@/lib/i18n/messages/contact/ks";
import { ks as craftExplorerKs } from "@/lib/i18n/messages/craftExplorer/ks";
import { ks as errorsKs } from "@/lib/i18n/messages/errors/ks";
import { ks as homeKs } from "@/lib/i18n/messages/home/ks";
import { ks as newsletterKs } from "@/lib/i18n/messages/newsletter/ks";
import { ks as newsletterMailKs } from "@/lib/i18n/messages/newsletterMail/ks";
import { ks as peopleKs } from "@/lib/i18n/messages/people/ks";
import { ks as researchKs } from "@/lib/i18n/messages/research/ks";
import { ks as sharedKs } from "@/lib/i18n/messages/shared/ks";
import { ks as drawingsKs } from "@/lib/i18n/messages/drawings/ks";
import { ks as projectsKs } from "@/lib/i18n/messages/projects/ks";
import { ks as publicationsKs } from "@/lib/i18n/messages/publications/ks";
import { ks as searchKs } from "@/lib/i18n/messages/search/ks";
import { ks as newsKs } from "@/lib/i18n/messages/news/ks";
import { ks as eventsKs } from "@/lib/i18n/messages/events/ks";
import { ks as accessibilityKs } from "@/lib/i18n/messages/accessibility/ks";
import { ks as galleryKs } from "@/lib/i18n/messages/gallery/ks";
import { ks as azKs } from "@/lib/i18n/messages/az/ks";
import { ks as craftKs } from "@/lib/i18n/messages/craft/ks";
import { ks as creditsKs } from "@/lib/i18n/messages/credits/ks";
import { sd as aboutSd } from "@/lib/i18n/messages/about/sd";
import { sd as chromeSd } from "@/lib/i18n/messages/chrome/sd";
import { sd as commonSd } from "@/lib/i18n/messages/common/sd";
import { sd as contactSd } from "@/lib/i18n/messages/contact/sd";
import { sd as craftExplorerSd } from "@/lib/i18n/messages/craftExplorer/sd";
import { sd as errorsSd } from "@/lib/i18n/messages/errors/sd";
import { sd as homeSd } from "@/lib/i18n/messages/home/sd";
import { sd as newsletterSd } from "@/lib/i18n/messages/newsletter/sd";
import { sd as newsletterMailSd } from "@/lib/i18n/messages/newsletterMail/sd";
import { sd as peopleSd } from "@/lib/i18n/messages/people/sd";
import { sd as researchSd } from "@/lib/i18n/messages/research/sd";
import { sd as sharedSd } from "@/lib/i18n/messages/shared/sd";
import { sd as drawingsSd } from "@/lib/i18n/messages/drawings/sd";
import { sd as projectsSd } from "@/lib/i18n/messages/projects/sd";
import { sd as publicationsSd } from "@/lib/i18n/messages/publications/sd";
import { sd as searchSd } from "@/lib/i18n/messages/search/sd";
import { sd as newsSd } from "@/lib/i18n/messages/news/sd";
import { sd as eventsSd } from "@/lib/i18n/messages/events/sd";
import { sd as accessibilitySd } from "@/lib/i18n/messages/accessibility/sd";
import { sd as gallerySd } from "@/lib/i18n/messages/gallery/sd";
import { sd as azSd } from "@/lib/i18n/messages/az/sd";
import { sd as craftSd } from "@/lib/i18n/messages/craft/sd";
import { sd as creditsSd } from "@/lib/i18n/messages/credits/sd";

/**
 * The interface text of the public site, in every served language, for server code.
 *
 * Server components call `getMessages()` and read their area; a client component is handed the slice
 * it needs as a prop. Nothing here may be imported by a client component — that would ship every
 * dictionary in its bundle.
 */

const ENGLISH = {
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
  shared: sharedEn,
  projects: projectsEn,
  publications: publicationsEn,
  news: newsEn,
  events: eventsEn,
  gallery: galleryEn,
  craft: craftEn,
  search: searchEn,
  az: azEn,
  accessibility: accessibilityEn,
  credits: creditsEn,
  drawings: drawingsEn
};

export type Messages = typeof ENGLISH;

type Leaves<T, Prefix extends string> = {
  [K in keyof T & string]: T[K] extends string | Plural
    ? `${Prefix}${K}`
    : T[K] extends readonly unknown[]
      ? never
      : Leaves<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type MessageKey = Leaves<Messages, "">;

/** One language's areas, each typed as a (partial) translation of the English. */
type Catalogue = { [Area in keyof Messages]?: Translation<Messages[Area]> };

/**
 * Every language's catalogue, by code: each area's `<area>/<code>.ts`, registered here.
 *
 * A served language MUST be here — the `satisfies` fails the typecheck the moment a code joins
 * `LOCALES` in lib/i18n/locales.ts without its files — and a catalogue may be registered before its
 * language is switched on. `npm run messages-check` checks the same registration from the files.
 */
const CATALOGUES = {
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
    shared: sharedHi,
    drawings: drawingsHi,
    projects: projectsHi,
    publications: publicationsHi,
    search: searchHi,
    news: newsHi,
    events: eventsHi,
    accessibility: accessibilityHi,
    gallery: galleryHi,
    az: azHi,
    craft: craftHi,
    credits: creditsHi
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
    shared: sharedBn,
    drawings: drawingsBn,
    projects: projectsBn,
    publications: publicationsBn,
    search: searchBn,
    news: newsBn,
    events: eventsBn,
    accessibility: accessibilityBn,
    gallery: galleryBn,
    az: azBn,
    craft: craftBn,
    credits: creditsBn
  },
  mr: {
    about: aboutMr,
    chrome: chromeMr,
    common: commonMr,
    contact: contactMr,
    craftExplorer: craftExplorerMr,
    errors: errorsMr,
    home: homeMr,
    newsletter: newsletterMr,
    newsletterMail: newsletterMailMr,
    people: peopleMr,
    research: researchMr,
    shared: sharedMr,
    drawings: drawingsMr,
    projects: projectsMr,
    publications: publicationsMr,
    search: searchMr,
    news: newsMr,
    events: eventsMr,
    accessibility: accessibilityMr,
    gallery: galleryMr,
    az: azMr,
    craft: craftMr,
    credits: creditsMr
  },
  kok: {
    about: aboutKok,
    chrome: chromeKok,
    common: commonKok,
    contact: contactKok,
    craftExplorer: craftExplorerKok,
    errors: errorsKok,
    home: homeKok,
    newsletter: newsletterKok,
    newsletterMail: newsletterMailKok,
    people: peopleKok,
    research: researchKok,
    shared: sharedKok,
    drawings: drawingsKok,
    projects: projectsKok,
    publications: publicationsKok,
    search: searchKok,
    news: newsKok,
    events: eventsKok,
    accessibility: accessibilityKok,
    gallery: galleryKok,
    az: azKok,
    craft: craftKok,
    credits: creditsKok
  },
  ne: {
    about: aboutNe,
    chrome: chromeNe,
    common: commonNe,
    contact: contactNe,
    craftExplorer: craftExplorerNe,
    errors: errorsNe,
    home: homeNe,
    newsletter: newsletterNe,
    newsletterMail: newsletterMailNe,
    people: peopleNe,
    research: researchNe,
    shared: sharedNe,
    drawings: drawingsNe,
    projects: projectsNe,
    publications: publicationsNe,
    search: searchNe,
    news: newsNe,
    events: eventsNe,
    accessibility: accessibilityNe,
    gallery: galleryNe,
    az: azNe,
    craft: craftNe,
    credits: creditsNe
  },
  sa: {
    about: aboutSa,
    chrome: chromeSa,
    common: commonSa,
    contact: contactSa,
    craftExplorer: craftExplorerSa,
    errors: errorsSa,
    home: homeSa,
    newsletter: newsletterSa,
    newsletterMail: newsletterMailSa,
    people: peopleSa,
    research: researchSa,
    shared: sharedSa,
    drawings: drawingsSa,
    projects: projectsSa,
    publications: publicationsSa,
    search: searchSa,
    news: newsSa,
    events: eventsSa,
    accessibility: accessibilitySa,
    gallery: gallerySa,
    az: azSa,
    craft: craftSa,
    credits: creditsSa
  },
  gu: {
    about: aboutGu,
    chrome: chromeGu,
    common: commonGu,
    contact: contactGu,
    craftExplorer: craftExplorerGu,
    errors: errorsGu,
    home: homeGu,
    newsletter: newsletterGu,
    newsletterMail: newsletterMailGu,
    people: peopleGu,
    research: researchGu,
    shared: sharedGu,
    drawings: drawingsGu,
    projects: projectsGu,
    publications: publicationsGu,
    search: searchGu,
    news: newsGu,
    events: eventsGu,
    accessibility: accessibilityGu,
    gallery: galleryGu,
    az: azGu,
    craft: craftGu,
    credits: creditsGu
  },
  mai: {
    about: aboutMai,
    chrome: chromeMai,
    common: commonMai,
    contact: contactMai,
    craftExplorer: craftExplorerMai,
    errors: errorsMai,
    home: homeMai,
    newsletter: newsletterMai,
    newsletterMail: newsletterMailMai,
    people: peopleMai,
    research: researchMai,
    shared: sharedMai,
    drawings: drawingsMai,
    projects: projectsMai,
    publications: publicationsMai,
    search: searchMai,
    news: newsMai,
    events: eventsMai,
    accessibility: accessibilityMai,
    gallery: galleryMai,
    az: azMai,
    craft: craftMai,
    credits: creditsMai
  },
  doi: {
    about: aboutDoi,
    chrome: chromeDoi,
    common: commonDoi,
    contact: contactDoi,
    craftExplorer: craftExplorerDoi,
    errors: errorsDoi,
    home: homeDoi,
    newsletter: newsletterDoi,
    newsletterMail: newsletterMailDoi,
    people: peopleDoi,
    research: researchDoi,
    shared: sharedDoi,
    drawings: drawingsDoi,
    projects: projectsDoi,
    publications: publicationsDoi,
    search: searchDoi,
    news: newsDoi,
    events: eventsDoi,
    accessibility: accessibilityDoi,
    gallery: galleryDoi,
    az: azDoi,
    craft: craftDoi,
    credits: creditsDoi
  },
  brx: {
    about: aboutBrx,
    chrome: chromeBrx,
    common: commonBrx,
    contact: contactBrx,
    craftExplorer: craftExplorerBrx,
    errors: errorsBrx,
    home: homeBrx,
    newsletter: newsletterBrx,
    newsletterMail: newsletterMailBrx,
    people: peopleBrx,
    research: researchBrx,
    shared: sharedBrx,
    drawings: drawingsBrx,
    projects: projectsBrx,
    publications: publicationsBrx,
    search: searchBrx,
    news: newsBrx,
    events: eventsBrx,
    accessibility: accessibilityBrx,
    gallery: galleryBrx,
    az: azBrx,
    craft: craftBrx,
    credits: creditsBrx
  },
  ur: {
    about: aboutUr,
    chrome: chromeUr,
    common: commonUr,
    contact: contactUr,
    craftExplorer: craftExplorerUr,
    errors: errorsUr,
    home: homeUr,
    newsletter: newsletterUr,
    newsletterMail: newsletterMailUr,
    people: peopleUr,
    research: researchUr,
    shared: sharedUr,
    drawings: drawingsUr,
    projects: projectsUr,
    publications: publicationsUr,
    search: searchUr,
    news: newsUr,
    events: eventsUr,
    accessibility: accessibilityUr,
    gallery: galleryUr,
    az: azUr,
    craft: craftUr,
    credits: creditsUr
  },
  pa: {
    about: aboutPa,
    chrome: chromePa,
    common: commonPa,
    contact: contactPa,
    craftExplorer: craftExplorerPa,
    errors: errorsPa,
    home: homePa,
    newsletter: newsletterPa,
    newsletterMail: newsletterMailPa,
    people: peoplePa,
    research: researchPa,
    shared: sharedPa,
    drawings: drawingsPa,
    projects: projectsPa,
    publications: publicationsPa,
    search: searchPa,
    news: newsPa,
    events: eventsPa,
    accessibility: accessibilityPa,
    gallery: galleryPa,
    az: azPa,
    craft: craftPa,
    credits: creditsPa
  },
  ks: {
    about: aboutKs,
    chrome: chromeKs,
    common: commonKs,
    contact: contactKs,
    craftExplorer: craftExplorerKs,
    errors: errorsKs,
    home: homeKs,
    newsletter: newsletterKs,
    newsletterMail: newsletterMailKs,
    people: peopleKs,
    research: researchKs,
    shared: sharedKs,
    drawings: drawingsKs,
    projects: projectsKs,
    publications: publicationsKs,
    search: searchKs,
    news: newsKs,
    events: eventsKs,
    accessibility: accessibilityKs,
    gallery: galleryKs,
    az: azKs,
    craft: craftKs,
    credits: creditsKs
  },
  sd: {
    about: aboutSd,
    chrome: chromeSd,
    common: commonSd,
    contact: contactSd,
    craftExplorer: craftExplorerSd,
    errors: errorsSd,
    home: homeSd,
    newsletter: newsletterSd,
    newsletterMail: newsletterMailSd,
    people: peopleSd,
    research: researchSd,
    shared: sharedSd,
    drawings: drawingsSd,
    projects: projectsSd,
    publications: publicationsSd,
    search: searchSd,
    news: newsSd,
    events: eventsSd,
    accessibility: accessibilitySd,
    gallery: gallerySd,
    az: azSd,
    craft: craftSd,
    credits: creditsSd
  },
  ta: {
    about: aboutTa,
    chrome: chromeTa,
    common: commonTa,
    contact: contactTa,
    craftExplorer: craftExplorerTa,
    errors: errorsTa,
    home: homeTa,
    newsletter: newsletterTa,
    newsletterMail: newsletterMailTa,
    people: peopleTa,
    research: researchTa,
    shared: sharedTa,
    drawings: drawingsTa,
    projects: projectsTa,
    publications: publicationsTa,
    search: searchTa,
    news: newsTa,
    events: eventsTa,
    accessibility: accessibilityTa,
    gallery: galleryTa,
    az: azTa,
    craft: craftTa,
    credits: creditsTa
  },
  te: {
    about: aboutTe,
    chrome: chromeTe,
    common: commonTe,
    contact: contactTe,
    craftExplorer: craftExplorerTe,
    errors: errorsTe,
    home: homeTe,
    newsletter: newsletterTe,
    newsletterMail: newsletterMailTe,
    people: peopleTe,
    research: researchTe,
    shared: sharedTe,
    drawings: drawingsTe,
    projects: projectsTe,
    publications: publicationsTe,
    search: searchTe,
    news: newsTe,
    events: eventsTe,
    accessibility: accessibilityTe,
    gallery: galleryTe,
    az: azTe,
    craft: craftTe,
    credits: creditsTe
  },
  kn: {
    about: aboutKn,
    chrome: chromeKn,
    common: commonKn,
    contact: contactKn,
    craftExplorer: craftExplorerKn,
    errors: errorsKn,
    home: homeKn,
    newsletter: newsletterKn,
    newsletterMail: newsletterMailKn,
    people: peopleKn,
    research: researchKn,
    shared: sharedKn,
    drawings: drawingsKn,
    projects: projectsKn,
    publications: publicationsKn,
    search: searchKn,
    news: newsKn,
    events: eventsKn,
    accessibility: accessibilityKn,
    gallery: galleryKn,
    az: azKn,
    craft: craftKn,
    credits: creditsKn
  },
  ml: {
    about: aboutMl,
    chrome: chromeMl,
    common: commonMl,
    contact: contactMl,
    craftExplorer: craftExplorerMl,
    errors: errorsMl,
    home: homeMl,
    newsletter: newsletterMl,
    newsletterMail: newsletterMailMl,
    people: peopleMl,
    research: researchMl,
    shared: sharedMl,
    drawings: drawingsMl,
    projects: projectsMl,
    publications: publicationsMl,
    search: searchMl,
    news: newsMl,
    events: eventsMl,
    accessibility: accessibilityMl,
    gallery: galleryMl,
    az: azMl,
    craft: craftMl,
    credits: creditsMl
  },
  as: {
    about: aboutAs,
    chrome: chromeAs,
    common: commonAs,
    contact: contactAs,
    craftExplorer: craftExplorerAs,
    errors: errorsAs,
    home: homeAs,
    newsletter: newsletterAs,
    newsletterMail: newsletterMailAs,
    people: peopleAs,
    research: researchAs,
    shared: sharedAs,
    drawings: drawingsAs,
    projects: projectsAs,
    publications: publicationsAs,
    search: searchAs,
    news: newsAs,
    events: eventsAs,
    accessibility: accessibilityAs,
    gallery: galleryAs,
    az: azAs,
    craft: craftAs,
    credits: creditsAs
  },
  or: {
    about: aboutOr,
    chrome: chromeOr,
    common: commonOr,
    contact: contactOr,
    craftExplorer: craftExplorerOr,
    errors: errorsOr,
    home: homeOr,
    newsletter: newsletterOr,
    newsletterMail: newsletterMailOr,
    people: peopleOr,
    research: researchOr,
    shared: sharedOr,
    drawings: drawingsOr,
    projects: projectsOr,
    publications: publicationsOr,
    search: searchOr,
    news: newsOr,
    events: eventsOr,
    accessibility: accessibilityOr,
    gallery: galleryOr,
    az: azOr,
    craft: craftOr,
    credits: creditsOr
  },
  mni: {
    about: aboutMni,
    chrome: chromeMni,
    common: commonMni,
    contact: contactMni,
    craftExplorer: craftExplorerMni,
    errors: errorsMni,
    home: homeMni,
    newsletter: newsletterMni,
    newsletterMail: newsletterMailMni,
    people: peopleMni,
    research: researchMni,
    shared: sharedMni,
    drawings: drawingsMni,
    projects: projectsMni,
    publications: publicationsMni,
    search: searchMni,
    news: newsMni,
    events: eventsMni,
    accessibility: accessibilityMni,
    gallery: galleryMni,
    az: azMni,
    craft: craftMni,
    credits: creditsMni
  },
  sat: {
    about: aboutSat,
    chrome: chromeSat,
    common: commonSat,
    contact: contactSat,
    craftExplorer: craftExplorerSat,
    errors: errorsSat,
    home: homeSat,
    newsletter: newsletterSat,
    newsletterMail: newsletterMailSat,
    people: peopleSat,
    research: researchSat,
    shared: sharedSat,
    drawings: drawingsSat,
    projects: projectsSat,
    publications: publicationsSat,
    search: searchSat,
    news: newsSat,
    events: eventsSat,
    accessibility: accessibilitySat,
    gallery: gallerySat,
    az: azSat,
    craft: craftSat,
    credits: creditsSat
  }
} satisfies Record<PrefixedLocale, Catalogue> & Partial<Record<Exclude<LanguageCode, "en">, Catalogue>>;

const PLURAL_CATEGORIES: ReadonlySet<string> = new Set(["zero", "one", "two", "few", "many", "other"]);

/** An English plural object (`{ one, other }`): a leaf, replaced whole, because languages differ in their forms. */
function isPluralForms(value: object): boolean {
  const keys = Object.keys(value);
  return keys.includes("other") && keys.every((key) => PLURAL_CATEGORIES.has(key));
}

function isFilled(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * The English with the translation laid over it: every string the translation has, and the English
 * for every one it lacks. A catalogue that passes `messages-check` comes back exactly as written.
 */
function complete(english: unknown, translation: unknown): unknown {
  if (typeof english === "string") return isFilled(translation) ? translation : english;
  if (english === null || typeof english !== "object") return english;
  if (Array.isArray(english)) {
    if (!Array.isArray(translation) || translation.length !== english.length) return english;
    return english.map((item, index) => complete(item, translation[index]));
  }
  if (isPluralForms(english)) {
    const forms = translation !== null && typeof translation === "object" ? (translation as Record<string, unknown>) : null;
    return forms && isFilled(forms.other) && Object.values(forms).every(isFilled) ? forms : english;
  }
  const own = translation !== null && typeof translation === "object" ? (translation as Record<string, unknown>) : {};
  return Object.fromEntries(Object.entries(english).map(([key, value]) => [key, complete(value, own[key])]));
}

const completed = new Map<Locale, Messages>();

export function messagesFor(locale: Locale): Messages {
  if (locale === DEFAULT_LOCALE) return ENGLISH;
  let messages = completed.get(locale);
  if (!messages) {
    messages = complete(ENGLISH, CATALOGUES[locale]) as Messages;
    completed.set(locale, messages);
  }
  return messages;
}

/** The messages for the page being rendered (lib/i18n/request.ts). */
export function getMessages(): Messages {
  return messagesFor(getRequestLocale());
}

export function englishFallback(locale: Locale, key: MessageKey): "en" | undefined {
  if (locale === DEFAULT_LOCALE) return undefined;
  let node: unknown = (CATALOGUES as Partial<Record<Locale, unknown>>)[locale];
  for (const part of key.split(".")) {
    node = node !== null && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined;
  }
  if (isFilled(node)) return undefined;
  if (node !== null && typeof node === "object" && isPluralForms(node) && Object.values(node).every(isFilled)) return undefined;
  return "en";
}

const standIns = new Map<Locale, ReadonlySet<string>>();

function untranslated(english: unknown, translation: unknown, out: Set<string>): void {
  if (typeof english === "string") {
    if (!isFilled(translation)) out.add(english);
    return;
  }
  if (english === null || typeof english !== "object" || Array.isArray(english) || isPluralForms(english)) return;
  const own = translation !== null && typeof translation === "object" ? (translation as Record<string, unknown>) : {};
  for (const [key, value] of Object.entries(english)) untranslated(value, own[key], out);
}

/**
 * Whether a label is the English of a catalogue string `locale` does not have yet, for a component
 * that is handed words rather than keys (a crumb trail): it marks them `lang="en"` as
 * `englishFallback` marks a keyed one.
 */
export function isEnglishStandIn(locale: Locale, text: string): boolean {
  if (locale === DEFAULT_LOCALE) return false;
  let set = standIns.get(locale);
  if (!set) {
    const found = new Set<string>();
    untranslated(ENGLISH, CATALOGUES[locale], found);
    set = found;
    standIns.set(locale, set);
  }
  return set.has(text);
}
