import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import { cache } from "react";
import { ArrowUpRight, Mail, Phone } from "lucide-react";

import { CraftPinMap } from "@/components/site/ds/CraftPinMap";
import { Crumbs } from "@/components/site/ds/Crumbs";
import { EnquiryForm } from "@/components/site/ds/EnquiryForm";
import { livePublishable } from "@/lib/content-live";
import { db } from "@/lib/db";
import { translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, localeDir } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { MEDIA_IMAGE } from "@/lib/media/select";
import { pageMetadata } from "@/lib/seo";
import type { ContactSettings } from "@/lib/settings/schema";
import { getSettingsCached } from "@/lib/settings/service";
import { socialIcon, socialLabel } from "@/lib/socials";

const CONTACT_PATH = "/contact";

export const revalidate = 300;

const loadContactPage = cache(async () =>
  db.orm.public.Page.where(livePublishable())
    .where({ slug: "contact" })
    .select("title", "seoTitle", "seoDescription", "seoNoIndex")
    .include("seoImage", (image) => image.with(MEDIA_IMAGE))
    .first()
    .catch((error: unknown) => {
      console.error(
        `[contact] the page could not be read, so the built-in default is being shown. ` +
          `Reason: ${error instanceof Error ? error.message : String(error)}`
      );
      return null;
    })
);

export async function generateMetadata(): Promise<Metadata> {
  const locale = getRequestLocale();
  const t = getMessages().contact;
  const [page, settings] = await Promise.all([loadContactPage(), getSettingsCached()]);
  const english = locale === DEFAULT_LOCALE;
  const [translated] = page && !english ? await translateRecords(locale, [page], RECORD_FIELDS.page) : [];
  const seo = english ? page : translated?.translated ? translated.value : null;
  return pageMetadata({
    title: seo?.seoTitle || seo?.title || t.meta.title,
    description: seo?.seoDescription || (english ? settings.contact.addressLine1 : "") || t.meta.description,
    path: CONTACT_PATH,
    image: page?.seoImage,
    noIndex: page?.seoNoIndex === true
  });
}

function addressLines(contact: ContactSettings): string[] {
  return [
    contact.addressLine1,
    contact.addressLine2,
    [contact.city, contact.state].filter((part) => part.trim().length > 0).join(", "),
    [contact.postalCode, contact.country].filter((part) => part.trim().length > 0).join(" ")
  ]
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export default async function ContactPage() {
  const locale = getRequestLocale();
  const messages = getMessages();
  const t = messages.contact;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const english = locale === DEFAULT_LOCALE ? undefined : ("en" as const);
  const numberDir = localeDir(locale) === "rtl" ? ("ltr" as const) : undefined;
  const { contact, social, features } = await getSettingsCached();

  const lines = addressLines(contact);
  const departments = contact.departments.filter((department) => department.name.trim().length > 0);
  const socialLinks = social.links.filter((link) => link.url.trim().length > 0);
  const located = typeof contact.mapLatitude === "number" && typeof contact.mapLongitude === "number";
  const place = [contact.city, contact.state].map((part) => part.trim()).filter(Boolean).join(", ");
  const osm = located
    ? `https://www.openstreetmap.org/?mlat=${contact.mapLatitude}&mlon=${contact.mapLongitude}#map=${contact.mapZoom}/${contact.mapLatitude}/${contact.mapLongitude}`
    : null;
  const mapLink = contact.mapLink || osm;
  const mapWords: MessageKey = contact.mapLink ? "contact.map.directions" : "contact.map.openStreetMap";
  const opensNew = t.map.opensInNewTab.trim();

  return (
    <div className="ds-page">
      <section className="ds-phero" aria-labelledby="contact-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: t.hero.breadcrumb, href: CONTACT_PATH }
            ]}
          />
          <div className="ds-stack ds-g20">
            <p className="ds-eyebrow" lang={lang("contact.hero.eyebrow")}>
              {t.hero.eyebrow}
            </p>
            <h1 id="contact-title" className="ds-h1 ds-measure-wide" lang={lang("contact.page.title")}>
              {t.page.title}
            </h1>
            <p className="ds-deck" lang={lang("contact.page.deck")}>
              {t.page.deck}
            </p>
          </div>
        </div>
      </section>

      <section className="ds-band ds-contact-band">
        <div className="ds-wrap ds-grid is-top">
          <div className="ds-c7">
            {features.contactForm ? (
              <EnquiryForm
                heading={t.enquiry.heading}
                headingLang={lang("contact.enquiry.heading")}
                strings={t.form}
                locale={locale}
                lang={lang("contact.form.name")}
                privacyLang={lang("contact.form.privacy")}
              />
            ) : (
              <div className="ds-card ds-pad-l ds-stack ds-g12">
                <h2 className="ds-h3" lang={lang("contact.noForm.title")}>
                  {t.noForm.title}
                </h2>
                <p className="ds-p" lang={lang("contact.noForm.description")}>
                  {t.noForm.description}
                </p>
              </div>
            )}
          </div>

          <aside className="ds-c5 ds-side">
            {contact.email || contact.phone ? (
              <div className="ds-card ds-pad ds-stack ds-g12">
                <h2 className="ds-eyebrow" lang={lang("contact.inboxes.generalTitle")}>
                  {t.inboxes.generalTitle}
                </h2>
                {contact.email ? (
                  <a className="ds-lnk ds-contact-mail" href={`mailto:${contact.email}`}>
                    <Mail aria-hidden="true" className="ds-ic is-sm" />
                    {contact.email}
                  </a>
                ) : null}
                {contact.phone ? (
                  <a className="ds-lnk" href={`tel:${contact.phone.replace(/\s+/g, "")}`} dir={numberDir}>
                    <Phone aria-hidden="true" className="ds-ic is-sm" />
                    {contact.phone}
                  </a>
                ) : null}
                <p className="ds-small ds-muted" lang={lang("contact.inboxes.generalNote")}>
                  {t.inboxes.generalNote}
                </p>
              </div>
            ) : null}

            {departments.map((department, index) => (
              <div key={`${department.name}-${index}`} className="ds-card ds-pad ds-stack ds-g12">
                <h2 className="ds-eyebrow" lang={english}>
                  {department.name}
                </h2>
                {department.email ? (
                  <a className="ds-lnk" href={`mailto:${department.email}`}>
                    <Mail aria-hidden="true" className="ds-ic is-sm" />
                    {department.email}
                  </a>
                ) : null}
                {department.phone ? (
                  <a className="ds-lnk" href={`tel:${department.phone.replace(/\s+/g, "")}`} dir={numberDir}>
                    <Phone aria-hidden="true" className="ds-ic is-sm" />
                    {department.phone}
                  </a>
                ) : null}
                {department.note ? (
                  <p className="ds-small ds-muted" lang={english}>
                    {department.note}
                  </p>
                ) : null}
              </div>
            ))}

            {lines.length > 0 || located ? (
              <div id="map" data-anchor="" className="ds-card ds-contact-map">
                {located && contact.mapLatitude !== null && contact.mapLongitude !== null ? (
                  <CraftPinMap
                    crafts={[]}
                    centre={{ latitude: contact.mapLatitude, longitude: contact.mapLongitude }}
                    strings={{
                      alt: place ? fill(t.location.mapAlt, { place }) : messages.craftExplorer.atlas.altPlain,
                      craft: messages.craftExplorer.atlas.craft,
                      centre: messages.craftExplorer.atlas.centre,
                      centreName: messages.craftExplorer.atlas.centreName,
                      group: messages.craftExplorer.atlas.group,
                      pinGroup: messages.craftExplorer.atlas.pinGroup,
                      lang: lang("contact.location.mapAlt")
                    }}
                    idPrefix="contact-pin"
                    renderedWidth={420}
                    mini
                  />
                ) : null}
                <div className="ds-pad ds-stack ds-g12">
                  <h2 className="ds-eyebrow" lang={lang("contact.location.heading")}>
                    {t.location.heading}
                  </h2>
                  {lines.length > 0 ? (
                    <address className="ds-p ds-contact-address" lang={english}>
                      {lines.map((line) => (
                        <span key={line}>{line}</span>
                      ))}
                    </address>
                  ) : null}
                  {mapLink ? (
                    <a className="ds-lnk" href={mapLink} target="_blank" rel="noopener noreferrer">
                      <span lang={lang(mapWords)}>{contact.mapLink ? t.map.directions : t.map.openStreetMap}</span>
                      <ArrowUpRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
                      <span className="ds-sr" lang={lang("contact.map.opensInNewTab")}>
                        {` ${opensNew}`}
                      </span>
                    </a>
                  ) : null}
                </div>
              </div>
            ) : null}

            {socialLinks.length > 0 ? (
              <div className="ds-stack ds-g12">
                <h2 className="ds-eyebrow is-plain" lang={lang("contact.elsewhere.title")}>
                  {t.elsewhere.title}
                </h2>
                <ul className="ds-row ds-g8 ds-wrapr ds-plain-list">
                  {socialLinks.map((link, index) => {
                    const Icon = socialIcon(link.platform);
                    return (
                      <li key={`${link.platform}-${index}`}>
                        <a className="ds-pill-link" href={link.url} target="_blank" rel="noopener noreferrer">
                          <Icon aria-hidden="true" className="ds-ic is-sm" />
                          <span lang={english}>{socialLabel(link)}</span>
                          <span className="ds-sr" lang={lang("contact.elsewhere.opensInNewTab")}>
                            {` ${t.elsewhere.opensInNewTab}`}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </aside>
        </div>
      </section>
    </div>
  );
}
