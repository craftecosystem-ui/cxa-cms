import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { Crumbs } from "@/components/site/ds/Crumbs";
import { CENTRE_TIME_ZONE } from "@/components/site/EventDateBlock";
import { liveStatusWhere } from "@/lib/content";
import { livePublishable } from "@/lib/content-live";
import { db } from "@/lib/db";
import { plural } from "@/lib/i18n/format";
import { localizeHref } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { prerenderSafe } from "@/lib/prerender";
import { pageMetadata } from "@/lib/seo";
import type { FeatureFlag, FeaturesSettings } from "@/lib/settings/schema";
import { getSettingCached } from "@/lib/settings/service";

export const revalidate = 300;

type EntryKind = "craft" | "research" | "project" | "person" | "publication" | "event" | "page";
type SectionKey = keyof ReturnType<typeof getMessages>["az"]["sections"];

interface AzSource {
  name: string;
  detail: string | null;
  href: string;
}

interface AzEntry extends AzSource {
  kind: EntryKind;
  key: string;
}

interface IndexRead {
  kind: EntryKind;
  query: () => PromiseLike<unknown>;
  collect(result: unknown): AzEntry[];
}

interface SiteSection {
  href: string;
  key: SectionKey;
  flag?: FeatureFlag;
  fromPage?: boolean;
}

interface RankedEntry extends AzEntry {
  sortName: string;
  bucket: string;
}

const SITE_SECTIONS: readonly SiteSection[] = [
  { href: "/", key: "home", fromPage: true },
  { href: "/about", key: "about", fromPage: true },
  { href: "/research", key: "research" },
  { href: "/projects", key: "projects" },
  { href: "/people", key: "people" },
  { href: "/publications", key: "publications", flag: "publications" },
  { href: "/craft-explorer", key: "craftExplorer", flag: "craftExplorer" },
  { href: "/gallery", key: "gallery", flag: "gallery" },
  { href: "/news", key: "news" },
  { href: "/events", key: "events", flag: "events" },
  { href: "/contact", key: "contact", fromPage: true },
  { href: "/newsletter", key: "newsletter" },
  { href: "/search", key: "search" },
  { href: "/credits", key: "credits" },
  { href: "/a-z", key: "az" }
];

const CODE_OWNED_HREFS: ReadonlySet<string> = new Set(
  SITE_SECTIONS.filter((section) => !section.fromPage).map((section) => section.href)
);

const LETTERS: readonly string[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const OTHER_BUCKET = "#";
const COLLATOR = new Intl.Collator("en", { sensitivity: "base", numeric: true });

const EVENT_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: CENTRE_TIME_ZONE
});

export async function generateMetadata(): Promise<Metadata> {
  const t = getMessages().az;
  return pageMetadata({ title: t.metaTitle, description: t.metaDescription, path: "/a-z" });
}

function read<R>(kind: EntryKind, query: () => PromiseLike<readonly R[]>, toEntry: (row: R) => AzSource): IndexRead {
  return {
    kind,
    query,
    collect: (result) =>
      (result as R[]).map((row) => {
        const source = toEntry(row);
        return { ...source, kind, key: `${kind}:${source.href}` };
      })
  };
}

function pathOf(slug: string): string {
  return slug ? `/${slug}` : "/";
}

function buildReads(features: FeaturesSettings, now: Date): IndexRead[] {
  const live = liveStatusWhere();
  const reads: IndexRead[] = [];
  if (features.craftExplorer) {
    reads.push(
      read(
        "craft",
        () =>
          db.orm.public.Craft.where(live)
            .select("slug", "name")
            .include("region", (region) => region.select("name"))
            .all(),
        (row) => ({ name: row.name, detail: row.region?.name ?? null, href: `/craft-explorer/${row.slug}` })
      )
    );
  }
  reads.push(
    read(
      "research",
      () => db.orm.public.ResearchArea.where(live).select("slug", "title").all(),
      (row) => ({ name: row.title, detail: null, href: `/research/${row.slug}` })
    ),
    read(
      "project",
      () => db.orm.public.Project.where(live).select("slug", "title").all(),
      (row) => ({ name: row.title, detail: null, href: `/projects/${row.slug}` })
    ),
    read(
      "person",
      () => db.orm.public.Person.where({ ...live, isVisible: true }).select("slug", "name", "designation").all(),
      (row) => ({ name: row.name, detail: row.designation?.trim() || null, href: `/people/${row.slug}` })
    )
  );
  if (features.publications) {
    reads.push(
      read(
        "publication",
        () => db.orm.public.Publication.where(live).select("slug", "title", "year").all(),
        (row) => ({ name: row.title, detail: String(row.year), href: `/publications/${row.slug}` })
      )
    );
  }
  if (features.events) {
    reads.push(
      read(
        "event",
        () => db.orm.public.CoeEvent.where(live).select("slug", "title", "startsAt").all(),
        (row) => ({ name: row.title, detail: EVENT_DATE.format(row.startsAt), href: `/events/${row.slug}` })
      )
    );
  }
  reads.push(
    read(
      "page",
      () => db.orm.public.Page.where(livePublishable(now)).where({ seoNoIndex: false }).select("slug", "title").all(),
      (row) => ({ name: row.title, detail: null, href: pathOf(row.slug) })
    )
  );
  return reads;
}

function sortNameOf(name: string): string {
  return name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^[^\p{L}\p{N}]+/u, "");
}

function bucketOf(sortName: string): string {
  const first = (Array.from(sortName)[0] ?? "").toUpperCase();
  const initial = first.charAt(0);
  if (/^[A-Z]$/.test(initial)) return initial;
  return LETTERS.find((letter) => COLLATOR.compare(first, letter) === 0) ?? OTHER_BUCKET;
}

function anchorOf(bucket: string): string {
  return bucket === OTHER_BUCKET ? "az-other" : `az-${bucket.toLowerCase()}`;
}

function compareEntries(a: RankedEntry, b: RankedEntry): number {
  const byName = COLLATOR.compare(a.sortName, b.sortName);
  if (byName !== 0) return byName;
  if (a.kind !== b.kind) return a.kind < b.kind ? -1 : 1;
  if (a.href === b.href) return 0;
  return a.href < b.href ? -1 : 1;
}

function withLink(template: string, slot: string, link: ReactNode) {
  const [before, after] = template.split(`{${slot}}`);
  return (
    <>
      {before}
      {link}
      {after}
    </>
  );
}

export default async function AzIndexPage() {
  const locale = getRequestLocale();
  const messages = getMessages();
  const t = messages.az;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const features = await getSettingCached("features");
  const reads = buildReads(features, new Date());

  const results = await prerenderSafe<unknown[]>("a-z", () => Promise.all(reads.map((entry) => entry.query())), []);

  const entries: AzEntry[] = [];
  results.forEach((result, index) => {
    const source = reads[index];
    if (!source) return;
    for (const entry of source.collect(result)) {
      if (entry.kind === "page" && CODE_OWNED_HREFS.has(entry.href)) continue;
      entries.push(entry);
    }
  });

  const claimed = new Set(entries.map((entry) => entry.href));
  for (const section of SITE_SECTIONS) {
    if (section.flag && !features[section.flag]) continue;
    if (claimed.has(section.href)) continue;
    claimed.add(section.href);
    entries.push({ kind: "page", key: `page:${section.href}`, name: t.sections[section.key], detail: null, href: section.href });
  }

  const ranked: RankedEntry[] = entries
    .filter((entry) => entry.name.trim().length > 0)
    .map((entry) => {
      const sortName = sortNameOf(entry.name);
      return { ...entry, sortName, bucket: bucketOf(sortName) };
    })
    .sort(compareEntries);

  const byBucket = new Map<string, RankedEntry[]>();
  for (const entry of ranked) {
    const existing = byBucket.get(entry.bucket);
    if (existing) existing.push(entry);
    else byBucket.set(entry.bucket, [entry]);
  }
  const groups = [...LETTERS, OTHER_BUCKET].map((bucket) => ({
    bucket,
    anchorId: anchorOf(bucket),
    entries: byBucket.get(bucket) ?? []
  }));
  const shownGroups = groups.filter((group) => group.bucket !== OTHER_BUCKET || group.entries.length > 0);
  const english = lang("az.title");

  return (
    <div className="ds-page">
      <section className="ds-phero" aria-labelledby="az-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: t.crumb, href: "/a-z" }
            ]}
          />
          <div className="ds-stack ds-g20">
            <p className="ds-eyebrow" lang={english}>
              {t.eyebrow}
            </p>
            <h1 id="az-title" className="ds-h1 ds-measure-wide" lang={english}>
              {t.title}
            </h1>
            <p className="ds-deck" lang={english}>
              {plural(locale, t.deck, ranked.length)}
            </p>
          </div>
          <nav className="ds-letters ds-az-letters" aria-label={t.letters} lang={english}>
            {shownGroups.map((group) =>
              group.entries.length > 0 ? (
                <a key={group.bucket} href={`#${group.anchorId}`}>
                  {group.bucket}
                  {group.bucket === OTHER_BUCKET ? <span className="ds-sr">{` ${t.otherGloss}`}</span> : null}
                </a>
              ) : (
                <span key={group.bucket} className="is-off">
                  {group.bucket}
                  <span className="ds-sr">{`, ${t.noEntries}`}</span>
                </span>
              )
            )}
          </nav>
        </div>
      </section>

      <section className="ds-band ds-az-band" aria-labelledby="az-title">
        <div className="ds-wrap">
          {groups
            .filter((group) => group.entries.length > 0)
            .map((group) => (
              <section key={group.bucket} id={group.anchorId} data-anchor="" className="ds-az-sec" aria-labelledby={`${group.anchorId}-h`}>
                <h2 id={`${group.anchorId}-h`} className="ds-az-l" lang={english}>
                  {group.bucket}
                  {group.bucket === OTHER_BUCKET ? <span className="ds-sr">{` ${t.otherGloss}`}</span> : null}
                </h2>
                <ul className="ds-az-list">
                  {group.entries.map((entry) => (
                    <li key={entry.key}>
                      <Link href={localizeHref(entry.href, locale)}>
                        <b>{entry.name}</b>
                        <span>
                          <span lang={english}>{t.kinds[entry.kind]}</span>
                          {entry.detail ? ` · ${entry.detail}` : null}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          <p className="ds-meta ds-az-foot" lang={english}>
            {withLink(
              t.elsewhere.news,
              "newsroom",
              <Link className="ds-inline-link" href={localizeHref("/news", locale)}>
                {t.elsewhere.newsroom}
              </Link>
            )}
            {features.gallery ? (
              <>
                {" "}
                {withLink(
                  t.elsewhere.gallery,
                  "gallery",
                  <Link className="ds-inline-link" href={localizeHref("/gallery", locale)}>
                    {t.elsewhere.galleryLink}
                  </Link>
                )}
              </>
            ) : null}
          </p>
        </div>
      </section>
    </div>
  );
}
