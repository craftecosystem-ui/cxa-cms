"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, CircleDashed, PencilLine } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Field, FieldBlock } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/ToastProvider";
import { FormSection } from "@/components/studio/FormSection";
import { RichTextEditor } from "@/components/studio/editor/RichTextEditor";
import { useLeaveGuard } from "@/components/studio/useUnsavedChanges";
import { apiFetch, asApiClientError } from "@/lib/client/fetcher";
import { LOCALE_META, PREFIXED_LOCALES, languageList, localeDir, localeTag, type PrefixedLocale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

/**
 * The Translations screen's editor (app/studio/translations/page.tsx renders the rows).
 *
 * Each row is one piece of English with the chosen language's field beside it, one language of
 * `PREFIXED_LOCALES` at a time, and its own Save, which sends one `PUT /api/studio/translations` per
 * language that changed (a draft typed before switching language is kept and saved with it). Saved translations live in one map
 * keyed by language and English, so a line that appears in two places on the screen (a menu label that
 * is also a page title) shows the same state in both the moment either is saved.
 */

const ENDPOINT = "/api/studio/translations";

export type TranslationEntry =
  | { kind: "TEXT"; hash: string; english: string; preview: string }
  | { kind: "DOC"; hash: string; english: unknown; preview: string };

export interface TranslationRow {
  key: string;
  label: string;
  entry: TranslationEntry;
}

export interface TranslationGroup {
  id: string;
  title: string;
  description: string;
  sections: { heading: string | null; anchor: string | null; rows: TranslationRow[] }[];
}

export interface StoredTranslation {
  text: string | null;
  doc: unknown;
}

export type SavedTranslations = Record<string, StoredTranslation>;

interface SaveResponse {
  translation: { locale: string; hash: string; text: string | null; doc: unknown } | null;
  message: string;
}

const storeKey = (locale: PrefixedLocale, hash: string) => `${locale}:${hash}`;

/** One value per served language. */
function perLocale<T>(value: (locale: PrefixedLocale) => T): Record<PrefixedLocale, T> {
  return Object.fromEntries(PREFIXED_LOCALES.map((locale) => [locale, value(locale)])) as Record<PrefixedLocale, T>;
}

function isTranslated(store: SavedTranslations, locale: PrefixedLocale, hash: string): boolean {
  const saved = store[storeKey(locale, hash)];
  return Boolean(saved && (saved.text?.trim() || saved.doc));
}

export function TranslationsEditor({ groups, saved }: { groups: TranslationGroup[]; saved: SavedTranslations }) {
  const [store, setStore] = useState<SavedTranslations>(saved);
  const [missingOnly, setMissingOnly] = useState(false);
  const [language, setLanguage] = useState<PrefixedLocale>(PREFIXED_LOCALES[0]);
  const [dirtyRows, setDirtyRows] = useState<ReadonlySet<string>>(() => new Set());

  useLeaveGuard(dirtyRows.size > 0);

  const onDirtyChange = useCallback((key: string, dirty: boolean) => {
    setDirtyRows((current) => {
      if (current.has(key) === dirty) return current;
      const next = new Set(current);
      if (dirty) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);

  const onSaved = useCallback((locale: PrefixedLocale, hash: string, value: StoredTranslation | null) => {
    setStore((current) => {
      const next = { ...current };
      if (value) next[storeKey(locale, hash)] = value;
      else delete next[storeKey(locale, hash)];
      return next;
    });
  }, []);

  const coverage = useMemo(
    () =>
      groups.map((group) => {
        const rows = group.sections.flatMap((section) => section.rows);
        const done = perLocale((locale) => rows.filter((row) => isTranslated(store, locale, row.entry.hash)).length);
        return { id: group.id, title: group.title, total: rows.length, done };
      }),
    [groups, store]
  );

  const languageName = LOCALE_META[language].englishName;
  const lineCount = coverage.reduce((sum, group) => sum + group.total, 0);
  const languageOptions = PREFIXED_LOCALES.map((locale) => ({
    value: locale,
    label: `${LOCALE_META[locale].englishName} · ${coverage.reduce((sum, group) => sum + group.done[locale], 0)} of ${lineCount}`
  }));

  return (
    <div className="mt-6 space-y-6">
      <Field label="Language" className="max-w-sm">
        <Select
          value={language}
          options={languageOptions}
          onChange={(event) => {
            const next = event.target.value;
            const chosen = PREFIXED_LOCALES.find((locale) => locale === next);
            if (chosen) setLanguage(chosen);
          }}
        />
      </Field>

      <nav aria-label="Groups on this screen" className="flex flex-wrap gap-2">
        {coverage.map((group) => (
          <a
            key={group.id}
            href={`#${group.id}`}
            className={cn(buttonClasses({ variant: "secondary", size: "sm" }), "gap-2")}
          >
            <span>{group.title}</span>
            <span className="text-ink-500 tabular-nums">
              {group.done[language]}/{group.total}
            </span>
          </a>
        ))}
      </nav>

      <Switch
        label="Show only lines that still need a translation"
        description={`A line counts as done once it has its ${languageName}.`}
        checked={missingOnly}
        onCheckedChange={setMissingOnly}
      />

      {groups.map((group, groupIndex) => {
        const stats = coverage[groupIndex];
        const sections = group.sections
          .map((section) => ({
            ...section,
            rows: missingOnly ? section.rows.filter((row) => !isTranslated(store, language, row.entry.hash)) : section.rows
          }))
          .filter((section) => section.rows.length > 0 || section.anchor !== null);
        const visible = sections.reduce((sum, section) => sum + section.rows.length, 0);

        return (
          <FormSection
            key={group.id}
            id={group.id}
            title={group.title}
            description={group.description}
            className="scroll-mt-24"
            actions={
              <span className="text-xs text-ink-500 tabular-nums">
                {stats ? `${languageName} ${stats.done[language]} of ${stats.total}` : null}
              </span>
            }
          >
            {stats?.total === 0 ? (
              <p className="text-sm text-ink-500">Nothing here has English to translate yet.</p>
            ) : visible === 0 && missingOnly ? (
              <p className="text-sm text-ink-500">Every line here is translated into {languageName}.</p>
            ) : (
              <div className="space-y-6">
                {sections.map((section, sectionIndex) => (
                  <div
                    key={section.anchor ?? `${group.id}-${sectionIndex}`}
                    id={section.anchor ?? undefined}
                    className={cn(
                      "scroll-mt-24 space-y-4",
                      section.anchor && "rounded-xl target:ring-2 target:ring-purple-600 target:ring-offset-4"
                    )}
                  >
                    {section.heading ? (
                      <h3 className="border-b border-line-200 pb-2 text-sm font-semibold text-ink-900">
                        {section.heading}
                      </h3>
                    ) : null}
                    {section.rows.length === 0 ? (
                      <p className="text-sm text-ink-500">Every line in this block is translated into {languageName}.</p>
                    ) : (
                      section.rows.map((row) => (
                        <TranslationRowEditor
                          key={row.key}
                          row={row}
                          language={language}
                          store={store}
                          onSaved={onSaved}
                          onDirtyChange={onDirtyChange}
                        />
                      ))
                    )}
                  </div>
                ))}
              </div>
            )}
          </FormSection>
        );
      })}
    </div>
  );
}

type Drafts = Record<PrefixedLocale, string>;
type DocDrafts = Record<PrefixedLocale, unknown>;

function savedText(store: SavedTranslations, locale: PrefixedLocale, hash: string): string {
  return store[storeKey(locale, hash)]?.text ?? "";
}

function savedDoc(store: SavedTranslations, locale: PrefixedLocale, hash: string): unknown {
  return store[storeKey(locale, hash)]?.doc ?? null;
}

function TranslationRowEditor({
  row,
  language,
  store,
  onSaved,
  onDirtyChange
}: {
  row: TranslationRow;
  language: PrefixedLocale;
  store: SavedTranslations;
  onSaved: (locale: PrefixedLocale, hash: string, value: StoredTranslation | null) => void;
  onDirtyChange: (key: string, dirty: boolean) => void;
}) {
  const { toast } = useToast();
  const { entry } = row;
  const [texts, setTexts] = useState<Drafts>(() => perLocale((locale) => savedText(store, locale, entry.hash)));
  const [docs, setDocs] = useState<DocDrafts>(() => perLocale((locale) => savedDoc(store, locale, entry.hash)));
  const [docDirty, setDocDirty] = useState<Record<PrefixedLocale, boolean>>(() => perLocale(() => false));
  const [revision, setRevision] = useState(0);
  const [saving, setSaving] = useState(false);

  const stored: Record<PrefixedLocale, StoredTranslation | undefined> = perLocale((locale) => store[storeKey(locale, entry.hash)]);
  const [seen, setSeen] = useState(stored);
  if (PREFIXED_LOCALES.some((locale) => seen[locale] !== stored[locale])) {
    setSeen(stored);
    setTexts((current) => {
      const next = { ...current };
      for (const locale of PREFIXED_LOCALES) {
        if (current[locale].trim() === (seen[locale]?.text ?? "").trim()) next[locale] = stored[locale]?.text ?? "";
      }
      return next;
    });
    if (entry.kind === "DOC") {
      const follow = PREFIXED_LOCALES.filter((locale) => seen[locale] !== stored[locale] && !docDirty[locale]);
      if (follow.length > 0) {
        setDocs((current) => {
          const next = { ...current };
          for (const locale of follow) next[locale] = stored[locale]?.doc ?? null;
          return next;
        });
        setRevision((value) => value + 1);
      }
    }
  }

  const dirty = (locale: PrefixedLocale) =>
    entry.kind === "TEXT" ? texts[locale].trim() !== savedText(store, locale, entry.hash).trim() : docDirty[locale];
  const anyDirty = PREFIXED_LOCALES.some(dirty);
  const otherDrafts = PREFIXED_LOCALES.filter((locale) => locale !== language && dirty(locale));

  useEffect(() => {
    onDirtyChange(row.key, anyDirty);
  }, [anyDirty, onDirtyChange, row.key]);

  useEffect(() => () => onDirtyChange(row.key, false), [onDirtyChange, row.key]);

  const discard = () => {
    setTexts(perLocale((locale) => savedText(store, locale, entry.hash)));
    setDocs(perLocale((locale) => savedDoc(store, locale, entry.hash)));
    setDocDirty(perLocale(() => false));
    setRevision((value) => value + 1);
  };

  const startFromEnglish = (locale: PrefixedLocale) => {
    setDocs((current) => ({ ...current, [locale]: entry.english }));
    setDocDirty((current) => ({ ...current, [locale]: true }));
    setRevision((value) => value + 1);
  };

  const save = async () => {
    const changed = PREFIXED_LOCALES.filter(dirty);
    if (changed.length === 0) return;
    setSaving(true);
    try {
      for (const locale of changed) {
        const body =
          entry.kind === "TEXT"
            ? { locale, kind: "TEXT", source: entry.english, text: texts[locale] }
            : { locale, kind: "DOC", source: entry.english, doc: docs[locale] ?? null };
        const result = await apiFetch<SaveResponse>(ENDPOINT, { method: "PUT", body });
        const saved = result.translation ? { text: result.translation.text, doc: result.translation.doc } : null;
        onSaved(locale, entry.hash, saved);
        if (entry.kind === "TEXT") setTexts((current) => ({ ...current, [locale]: saved?.text ?? "" }));
        else setDocDirty((current) => ({ ...current, [locale]: false }));
        if (changed.length === 1) toast({ tone: "success", title: result.message });
      }
      if (changed.length > 1) toast({ tone: "success", title: `The ${languageList(changed)} translations are saved.` });
    } catch (thrown) {
      toast({ tone: "error", title: "That translation was not saved", description: asApiClientError(thrown).message });
    } finally {
      setSaving(false);
    }
  };

  const long = entry.kind === "TEXT" && (entry.english.length > 90 || entry.english.includes("\n"));

  const field = (locale: PrefixedLocale) => {
    const meta = LOCALE_META[locale];
    const translated = isTranslated(store, locale, entry.hash);
    const label = (
      <>
        {meta.englishName}{" "}
        <span
          lang={localeTag(locale)}
          dir={localeDir(locale)}
          data-language-name=""
          className="font-normal text-ink-500"
        >
          {meta.nativeName}
        </span>
        <StateBadge dirty={dirty(locale)} translated={translated} />
      </>
    );
    if (entry.kind === "DOC") {
      return (
        <FieldBlock key={locale} label={label} className="min-w-0">
          <div lang={localeTag(locale)} dir={localeDir(locale)}>
            <RichTextEditor
              key={`${locale}-${revision}`}
              value={docs[locale]}
              onChange={(doc) => setDocs((current) => ({ ...current, [locale]: doc }))}
              onDirty={() => setDocDirty((current) => ({ ...current, [locale]: true }))}
              editable={!saving}
              minHeight={120}
              label={`${meta.englishName} · ${row.label}`}
            />
          </div>
          {!translated && !docDirty[locale] ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-2"
              disabled={saving}
              onClick={() => startFromEnglish(locale)}
            >
              Start from the English
            </Button>
          ) : null}
        </FieldBlock>
      );
    }
    return (
      <Field key={locale} label={label} className="min-w-0">
        {long ? (
          <Textarea
            lang={localeTag(locale)}
            dir={localeDir(locale)}
            rows={3}
            value={texts[locale]}
            disabled={saving}
            onChange={(event) => {
              const value = event.currentTarget.value;
              setTexts((current) => ({ ...current, [locale]: value }));
            }}
          />
        ) : (
          <Input
            lang={localeTag(locale)}
            dir={localeDir(locale)}
            value={texts[locale]}
            disabled={saving}
            onChange={(event) => {
              const value = event.currentTarget.value;
              setTexts((current) => ({ ...current, [locale]: value }));
            }}
          />
        )}
      </Field>
    );
  };

  return (
    <div className="rounded-xl border border-line-200 p-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="field-label">
            English <span className="font-normal text-ink-500">· {row.label}</span>
          </p>
          {entry.kind === "TEXT" ? (
            <p lang="en" className="mt-2 rounded-lg bg-surface-100 px-3 py-2 text-sm leading-relaxed whitespace-pre-line text-ink-900">
              {entry.english}
            </p>
          ) : (
            <div lang="en" className="mt-2">
              <RichTextEditor value={entry.english} onChange={() => undefined} editable={false} minHeight={80} label={`English · ${row.label}`} />
            </div>
          )}
        </div>

        {field(language)}
      </div>

      <div className="mt-4 flex items-center justify-end gap-2">
        {otherDrafts.length > 0 ? (
          <p className="mr-auto text-xs text-ink-500">Also not saved: {languageList(otherDrafts)}</p>
        ) : null}
        {anyDirty ? (
          <Button type="button" variant="ghost" size="sm" onClick={discard} disabled={saving}>
            Discard
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          onClick={() => void save()}
          disabled={!anyDirty}
          isLoading={saving}
          loadingLabel="Saving…"
        >
          Save
        </Button>
      </div>
    </div>
  );
}

function StateBadge({ dirty, translated }: { dirty: boolean; translated: boolean }) {
  if (dirty) {
    return (
      <Badge size="sm" tone="info" icon={PencilLine}>
        Not saved
      </Badge>
    );
  }
  return translated ? (
    <Badge size="sm" tone="success" icon={Check}>
      Translated
    </Badge>
  ) : (
    <Badge size="sm" tone="warn" icon={CircleDashed}>
      Missing
    </Badge>
  );
}
