import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";

import { isExternalHref, isInternalHref, safeHref } from "@/lib/safe-href";
import { socialIcon, socialLabel } from "@/lib/socials";
import type { ContactSettings, SocialSettings } from "@/lib/settings/schema";

export interface FooterLink {
  label: string;
  href: string;
  isExternal?: boolean;
  lang?: string;
}

export interface FooterColumn {
  heading: string;
  headingLang?: string;
  links: readonly FooterLink[];
}

export interface CentreFooterCopy {
  eyebrow: ReactNode;
  tagLead: string;
  tagEmphasis: string;
  newsletterEyebrow: string;
  newsletterTitle: string;
  newsletterNote: string;
  description: string;
  descriptionLang?: string;
  socialLabel: string;
  opensInNewTab: string;
  contactHeading: string;
  writeLabel: string;
  writeHref: string;
  partnersHeading: string;
  partnerName: string;
  partnerLine: string;
  legal: ReactNode;
  legalLang?: string;
  credit?: string;
  referenceLabel: string;
}

export interface CentreFooterProps {
  copy: CentreFooterCopy;
  columns: readonly FooterColumn[];
  reference: readonly FooterLink[];
  contact: ContactSettings;
  social: SocialSettings;
  brand: ReactNode;
  signup?: ReactNode;
  tools?: ReactNode;
}

const CREST = { src: "/logos/iit-kharagpur-white.png", width: 132, height: 148 };

function KeepCompounds({ text }: { text: string }) {
  return text.split(/(\S+-\S+)/).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} className="ds-nw">
        {part}
      </span>
    ) : (
      part
    )
  );
}

export function CentreLockup({ name, institute }: { name: string; institute: string }) {
  return (
    <>
      <Image src={CREST.src} width={CREST.width} height={CREST.height} alt="" unoptimized className="ds-ftr-crest" />
      <span aria-hidden="true" className="ds-lockup-div" />
      <span className="ds-lockup-name">
        <b>
          <KeepCompounds text={name} />
        </b>
        <span>{institute}</span>
      </span>
    </>
  );
}
const PARTNER = { src: "/logos/dc-handicrafts.png", width: 600, height: 253 };

function addressLines(contact: ContactSettings): string[] {
  const locality = [contact.city, contact.state, contact.postalCode].filter(Boolean).join(" ");
  return [contact.addressLine1, contact.addressLine2, locality, contact.country].filter(
    (line) => line.trim().length > 0
  );
}

function FooterAnchor({ link, opensInNewTab }: { link: FooterLink; opensInNewTab: string }) {
  const href = safeHref(link.href);
  const label = link.lang ? <span lang={link.lang}>{link.label}</span> : link.label;
  if (href === null) return <span>{label}</span>;
  if (!link.isExternal && isInternalHref(href)) return <Link href={href}>{label}</Link>;
  const web = link.isExternal || isExternalHref(href);
  return (
    <a href={href} {...(web ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {label}
      {web ? <span className="ds-sr"> {opensInNewTab}</span> : null}
    </a>
  );
}

export function CentreFooter({
  copy,
  columns,
  reference,
  contact,
  social,
  brand,
  signup,
  tools
}: CentreFooterProps) {
  const lines = addressLines(contact);
  const hasContact = lines.length > 0 || Boolean(contact.email) || Boolean(contact.phone);
  const columnCount = columns.length + (hasContact ? 1 : 0);
  const gridStyle = { "--ds-ftr-n": String(Math.max(columnCount, 1)) } as CSSProperties;
  const hasMeta = Boolean(copy.description) || social.links.length > 0;

  return (
    <footer className="ds-ftr">
      <div data-splash-off="" className="ds-ftr-band">
        <div aria-hidden="true" className="ds-glow" />
        <div aria-hidden="true" className="ds-thread" />
        <div className="ds-wrap ds-rel">
          <div className="ds-grid ds-ftr-hook">
            <div className="ds-c6 ds-stack ds-g24 ds-ftr-lead">
              <p className="ds-eyebrow">{copy.eyebrow}</p>
              <p className="ds-ftr-tag">
                {copy.tagLead} <em className="text-gold-gradient">{copy.tagEmphasis}</em>
              </p>
              {hasMeta ? (
                <div className="ds-stack ds-g24 ds-ftr-meta">
                  {copy.description ? (
                    <p lang={copy.descriptionLang} className="ds-small ds-ftr-about">
                      {copy.description}
                    </p>
                  ) : null}
                  {social.links.length > 0 ? (
                    <nav aria-label={copy.socialLabel}>
                      <ul className="ds-social">
                        {social.links.map((link, index) => {
                          const Icon = socialIcon(link.platform);
                          return (
                            <li key={`${index}-${link.url}`}>
                              <a href={link.url} target="_blank" rel="noopener noreferrer">
                                <Icon aria-hidden="true" className="ds-ic" />
                                <span className="ds-sr">
                                  {socialLabel(link)} {copy.opensInNewTab}
                                </span>
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </nav>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="ds-c6">
              {signup ?? (
                <div className="ds-nl">
                  <p className="ds-eyebrow is-plain">{copy.newsletterEyebrow}</p>
                  <p className="ds-h3">{copy.newsletterTitle}</p>
                  <p className="ds-small">{copy.newsletterNote}</p>
                </div>
              )}
            </div>
          </div>

          <div className="ds-ftr-cols" style={gridStyle}>
            <div className="ds-stack ds-g24">{brand}</div>

            {columns.map((column, columnIndex) => (
              <div key={`${columnIndex}-${column.heading}`}>
                <h2 lang={column.headingLang} className="ds-ftr-ch">
                  {column.heading}
                </h2>
                <nav aria-label={column.heading}>
                  <ul className="ds-ftr-links">
                    {column.links.map((link, linkIndex) => (
                      <li key={`${linkIndex}-${link.href}`}>
                        <FooterAnchor link={link} opensInNewTab={copy.opensInNewTab} />
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            ))}

            {hasContact ? (
              <div>
                <h2 className="ds-ftr-ch">{copy.contactHeading}</h2>
                <address className="ds-ftr-address">
                  {lines.length > 0 ? (
                    <span className="ds-row ds-startx">
                      <MapPin aria-hidden="true" className="ds-ic" />
                      <span>
                        {lines.map((line) => (
                          <span key={line} className="ds-ftr-line">
                            {line}
                          </span>
                        ))}
                      </span>
                    </span>
                  ) : null}
                  {contact.email ? (
                    <a className="ds-row" href={`mailto:${contact.email}`}>
                      <Mail aria-hidden="true" className="ds-ic" />
                      <span>{contact.email}</span>
                    </a>
                  ) : null}
                  {contact.phone ? (
                    <a className="ds-row" href={`tel:${contact.phone.replace(/\s+/g, "")}`}>
                      <Phone aria-hidden="true" className="ds-ic" />
                      <span>{contact.phone}</span>
                    </a>
                  ) : null}
                  <Link className="ds-lnk" href={copy.writeHref}>
                    {copy.writeLabel}
                    <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
                  </Link>
                </address>
              </div>
            ) : null}
          </div>

          <div className="ds-ftr-partners">
            <h2 className="ds-ftr-ch">{copy.partnersHeading}</h2>
            <span className="ds-ftr-chipw">
              <Image
                src={PARTNER.src}
                width={PARTNER.width}
                height={PARTNER.height}
                alt={copy.partnerName}
                unoptimized
                className="ds-ftr-partner"
              />
            </span>
            <span className="ds-small ds-ftr-partner-line">{copy.partnerLine}</span>
          </div>

          <div className="ds-ftr-legal">
            <div>
              <p lang={copy.legalLang}>{copy.legal}</p>
              {copy.credit ? <p>{copy.credit}</p> : null}
            </div>
            <div className="ds-row ds-wrapr ds-g24">
              <nav aria-label={copy.referenceLabel}>
                <ul>
                  {reference.map((link) => (
                    <li key={link.href}>
                      <FooterAnchor link={link} opensInNewTab={copy.opensInNewTab} />
                    </li>
                  ))}
                </ul>
              </nav>
              {tools}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
