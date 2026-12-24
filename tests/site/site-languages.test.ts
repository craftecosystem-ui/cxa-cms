import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

/**
 * Every English page has one language page in app/locale/[lang], which serves it in every language
 * but English (lib/i18n/route.tsx), and the language page must keep the English page's caching: Next
 * reads `revalidate`, `dynamic` and `dynamicParams` statically from each file, so they are copied as
 * literals and nothing else keeps the copies in step. A page added under app/(site) without one is an
 * address that 404s in every other language; one whose `revalidate` drifts is a page that goes stale,
 * or costs a render, on a schedule English does not. The route each one names is the English route it
 * stands for, which decides whether its content is translated.
 *
 * One addition: an English page that reads `searchParams` is rendered on every request already, but
 * its language page sits under a layout that returns `[]` from `generateStaticParams`, which makes the
 * route static, so reading `searchParams` there fails the render. Those language pages say
 * `dynamic = "force-dynamic"`, which is how the English page is served anyway.
 */

const ROOT = process.cwd();
const SITE = path.join(ROOT, "app", "(site)");
const LANGUAGES = path.join(ROOT, "app", "locale", "[lang]");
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

function languageConfig(englishFile: string): string[] {
  const english = config(englishFile);
  const readsSearchParams = readFileSync(englishFile, "utf8").includes("searchParams");
  if (!readsSearchParams || english.some((entry) => entry.startsWith("dynamic = "))) return english;
  return [...english, 'dynamic = "force-dynamic"'].sort();
}

const ENGLISH = pageDirs(SITE).filter((rel) => !rel.startsWith("preview"));

describe("site languages", () => {
  it("finds the English pages", () => {
    assert.ok(ENGLISH.length > 20, `only ${ENGLISH.length} English pages found under app/(site)`);
  });

  it("gives every English page a language page with the same caching", () => {
    for (const rel of ENGLISH) {
      const page = path.join(LANGUAGES, ...rel.split("/").filter(Boolean), "page.tsx");
      const shown = `app/locale/[lang]/${rel ? `${rel}/` : ""}page.tsx`;
      assert.ok(existsSync(page), `app/(site)/${rel} has no language page at ${shown}`);
      const source = readFileSync(page, "utf8");
      const english = rel ? `@/app/(site)/${rel}/page` : "@/app/(site)/page";
      assert.ok(source.includes(`from "${english}"`), `${shown} does not render ${english}`);
      const route = `/${rel}`;
      assert.ok(source.includes(`localizedPage("${route}"`), `${shown} does not serve the route ${route}`);
      assert.ok(source.includes(`localizedMetadata("${route}"`), `${shown} does not describe the route ${route}`);
      assert.deepEqual(
        config(page),
        languageConfig(path.join(SITE, ...rel.split("/").filter(Boolean), "page.tsx")),
        `${shown} caches differently from its English page`
      );
    }
  });

  it("has no language page without an English one", () => {
    const english = new Set(ENGLISH);
    for (const rel of pageDirs(LANGUAGES)) {
      assert.ok(english.has(rel), `app/locale/[lang]/${rel}/page.tsx has no English page`);
    }
  });

  it("renders each language on request rather than at build time", () => {
    const layout = path.join(LANGUAGES, "layout.tsx");
    assert.deepEqual(config(layout), ["dynamicParams = true"], "app/locale/[lang]/layout.tsx must keep dynamicParams = true");
    assert.match(
      readFileSync(layout, "utf8"),
      /export function generateStaticParams\(\)[^{]*\{\s*return \[\];\s*\}/,
      "app/locale/[lang]/layout.tsx must prerender no language"
    );
  });
});
