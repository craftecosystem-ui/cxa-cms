import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { PREFIXED_LOCALES } from "@/lib/i18n/locales";

/**
 * Every English page has a Hindi and a Bengali twin (lib/i18n/route.tsx), and the twin must keep the
 * English page's caching: Next reads `revalidate`, `dynamic` and `dynamicParams` statically from each
 * file, so they are copied as literals and nothing else keeps the copies in step. A page added under
 * app/(site) without twins is an address that 404s in two languages; a twin whose `revalidate` drifts
 * is a page that goes stale, or costs a render, on a schedule English does not.
 */

const ROOT = process.cwd();
const SITE = path.join(ROOT, "app", "(site)");
const CONFIG = /^export const (revalidate|dynamic|dynamicParams) = ([^;]+);/gm;

function pageDirs(dir: string, rel = ""): string[] {
  const out: string[] = [];
  if (existsSync(path.join(dir, "page.tsx"))) out.push(rel);
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...pageDirs(full, rel ? `${rel}/${entry}` : entry));
  }
  return out;
}

function config(file: string): string[] {
  return [...readFileSync(file, "utf8").matchAll(CONFIG)].map(([, name, value]) => `${name} = ${value}`).sort();
}

const ENGLISH = pageDirs(SITE).filter((rel) => !rel.startsWith("preview"));

describe("site languages", () => {
  it("finds the English pages", () => {
    assert.ok(ENGLISH.length > 20, `only ${ENGLISH.length} English pages found under app/(site)`);
  });

  for (const locale of PREFIXED_LOCALES) {
    it(`gives every English page a /${locale} twin with the same caching`, () => {
      for (const rel of ENGLISH) {
        const twin = path.join(ROOT, "app", locale, ...rel.split("/").filter(Boolean), "page.tsx");
        assert.ok(existsSync(twin), `app/(site)/${rel} has no twin at app/${locale}/${rel}`);
        const source = readFileSync(twin, "utf8");
        const english = rel ? `@/app/(site)/${rel}/page` : "@/app/(site)/page";
        assert.ok(source.includes(`from "${english}"`), `app/${locale}/${rel}/page.tsx does not render ${english}`);
        assert.ok(source.includes(`localizedPage("${locale}"`), `app/${locale}/${rel}/page.tsx is not a ${locale} page`);
        assert.deepEqual(
          config(twin),
          config(path.join(SITE, ...rel.split("/").filter(Boolean), "page.tsx")),
          `app/${locale}/${rel}/page.tsx caches differently from its English page`
        );
      }
    });

    it(`has no /${locale} page without an English one`, () => {
      const english = new Set(ENGLISH);
      for (const rel of pageDirs(path.join(ROOT, "app", locale))) {
        assert.ok(english.has(rel), `app/${locale}/${rel}/page.tsx has no English page`);
      }
    });
  }
});
