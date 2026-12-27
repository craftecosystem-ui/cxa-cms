import { CentreFooter, CentreLockup, type FooterColumn, type FooterLink } from "@/components/site/ds/CentreFooter";
import { FooterSignup } from "@/components/site/ds/FooterSignup";
import { NewsletterSignup } from "@/components/site/NewsletterSignup";
import { SiteBrand } from "@/components/site/SiteBrand";
import { fillNodes, markEnglish } from "@/components/site/text-nodes";
import { siteNameLang } from "@/lib/i18n/centre-name";
import { fill } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, messagesFor, type Messages, type MessageKey } from "@/lib/i18n/messages";
import { REFERENCE_LINKS, type NavNode } from "@/lib/navigation";
import type { BrandingSettings, ContactSettings, FooterSettings, SocialSettings } from "@/lib/settings/schema";

export interface SiteFooterProps {
  branding: BrandingSettings;
  contact: ContactSettings;
  social: SocialSettings;
  footer: FooterSettings;
  locale?: Locale;
  messages?: Messages;
  englishLabels?: ReadonlySet<string>;
  taglineTranslated?: boolean;
  legalNoteTranslated?: boolean;
  items: NavNode[];
}

function navLink(node: NavNode): FooterLink {
  return { label: node.label, href: node.href, isExternal: node.isExternal, lang: node.lang };
}

function navColumns(items: readonly NavNode[], explore: string): FooterColumn[] {
  const columns: FooterColumn[] = [];
  let loose: FooterLink[] | null = null;
  for (const item of items) {
    if (item.children.length > 0) {
      columns.push({ heading: item.label, headingLang: item.lang, links: item.children.map(navLink) });
      continue;
    }
    if (!loose) {
      loose = [];
      columns.push({ heading: explore, links: loose });
    }
    loose.push(navLink(item));
  }
  return columns;
}

export function SiteFooter({
  branding,
  contact,
  social,
  footer,
  items,
  locale = DEFAULT_LOCALE,
  messages,
  englishLabels,
  taglineTranslated = true,
  legalNoteTranslated = true
}: SiteFooterProps) {
  const all = messages ?? messagesFor(locale);
  const t = all.chrome;
  const english = locale === DEFAULT_LOCALE ? undefined : "en";
  const untranslated = (label: string) => (english && englishLabels?.has(label) ? english : undefined);
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const referenceLabels: Readonly<Record<string, string>> = t.footer.reference;
  const name = branding.siteName;
  const nameLang = siteNameLang(locale, name);
  const nameNode = nameLang ? <span lang={nameLang}>{name}</span> : name;

  const columns: FooterColumn[] = [
    ...navColumns(items, t.footer.explore),
    ...footer.columns.map((column) => ({
      heading: column.heading,
      headingLang: untranslated(column.heading),
      links: column.links.map((link) => ({ label: link.label, href: link.href, lang: untranslated(link.label) }))
    }))
  ];

  const reference: FooterLink[] = [
    ...REFERENCE_LINKS.map((link) => ({
      href: localizeHref(link.href, locale),
      label: referenceLabels[link.href] ?? link.label,
      lang: lang(`chrome.footer.reference.${link.href}` as MessageKey)
    })),
    { href: localizeHref("/contact", locale), label: t.footer.contact }
  ];

  const copyrightLang = lang("chrome.footer.copyright");
  const legal = footer.legalNote
    ? footer.legalNote
    : fillNodes(t.footer.copyright, { year: String(new Date().getFullYear()), name: copyrightLang ? name : nameNode });
  const legalLang = footer.legalNote ? (legalNoteTranslated ? undefined : english) : copyrightLang;

  const newsletterEyebrow = t.footer.newsletterEyebrow;

  const form = (
    <NewsletterSignup
      source="footer"
      variant="ds"
      eyebrow={newsletterEyebrow}
      heading={t.footer.newsletterTitle}
      blurb={<span lang={lang("chrome.footer.newsletterNote")}>{t.footer.newsletterNote}</span>}
      submitLabel={t.footer.subscribe}
      strings={t.newsletterSignup}
      locale={locale}
    />
  );

  const quiet = (
    <div className="ds-nl">
      <p className="ds-eyebrow is-plain">{newsletterEyebrow}</p>
      <p lang={lang("chrome.footer.newsletterTitle")} className="ds-h3">
        {t.footer.newsletterTitle}
      </p>
      <p lang={lang("chrome.footer.newsletterQuiet")} className="ds-small">
        {t.footer.newsletterQuiet}
      </p>
    </div>
  );

  return (
    <CentreFooter
      copy={{
        eyebrow: markEnglish(t.footer.kicker, locale),
        tagLead: t.footer.resolveLead,
        tagEmphasis: t.footer.resolveAccent,
        newsletterEyebrow,
        newsletterTitle: t.footer.newsletterTitle,
        newsletterNote: t.footer.newsletterQuiet,
        description: branding.tagline,
        descriptionLang: taglineTranslated ? undefined : english,
        socialLabel: t.footer.socialLabel,
        opensInNewTab: t.opensInNewTab,
        contactHeading: t.footer.contact,
        writeLabel: t.footer.write,
        writeHref: localizeHref("/contact", locale),
        partnersHeading: t.footer.partnersHeading,
        partnerName: t.footer.partnerName,
        partnerLine: t.footer.partnerLine,
        legal,
        legalLang,
        credit: footer.showCredit ? t.footer.builtInHouse : undefined,
        referenceLabel: t.footer.referenceLabel
      }}
      columns={columns}
      reference={reference}
      contact={contact}
      social={social}
      brand={
        <SiteBrand
          branding={branding}
          variant="footer"
          asStudioDoor
          locale={locale}
          label={fill(t.footer.homeLabel, { name })}
          className="ds-lockup"
        >
          <CentreLockup name={name} institute={all.home.iitName} />
        </SiteBrand>
      }
      signup={<FooterSignup form={form} quiet={quiet} />}
    />
  );
}
