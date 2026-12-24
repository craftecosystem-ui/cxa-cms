/**
 * messages-check — every served language's interface text is complete, and says what the English says.
 *
 * The catalogue files (`lib/i18n/messages/<area>/<code>.ts`) are typed as PARTIAL translations of the
 * English, so an English key added in one change does not fail the typecheck in every language at
 * once, and `messagesFor()` shows the English wherever a translation has a gap. This is what keeps
 * that gap from shipping. For every language in `LOCALES` and every area it fails, naming
 * `<locale> <area>.<key.path>`, on:
 *
 *   • a key the English has and the translation does not (or a whole area file missing);
 *   • a key the translation has and the English does not;
 *   • an empty string;
 *   • `{placeholders}` that differ from the English's (EXCEPTIONS below lists the deliberate ones);
 *   • a plural object without every category the language's plural rules use
 *     (`Intl.PluralRules(...).resolvedOptions().pluralCategories`), or with one they never use;
 *   • a served language whose files are not registered in lib/i18n/messages/index.ts.
 *
 * Languages not yet served are listed with how far along they are (`kn: 412/788 keys`) and never fail
 * the run, so a translator's half-finished file is reported, not punished; a file named for a code the
 * registry does not know does fail it.
 *
 * Plain Node, no build and no path aliases: Node strips the types, and the files are imported by URL.
 *
 *     node scripts/messages-check.ts        # or: npm run messages-check
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

type LocalesModule = typeof import("../lib/i18n/locales");
type PendingModule = typeof import("../lib/i18n/pending-keys");

const ROOT = process.cwd();
const MESSAGES = path.join(ROOT, "lib", "i18n", "messages");
const INDEX = path.join(MESSAGES, "index.ts");

const { LANGUAGES, LOCALES, DEFAULT_LOCALE } = (await import(
  pathToFileURL(path.join(ROOT, "lib", "i18n", "locales.ts")).href
)) as LocalesModule;

const { PENDING_KEYS } = (await import(
  pathToFileURL(path.join(ROOT, "lib", "i18n", "pending-keys.ts")).href
)) as PendingModule;
const pending: ReadonlySet<string> = new Set(PENDING_KEYS);

const PLURAL_CATEGORIES: ReadonlySet<string> = new Set(["zero", "one", "two", "few", "many", "other"]);

/**
 * Placeholders a translation may leave out or add, by key, and why. Strict everywhere else.
 * A key ending in `.*` covers every plural form under it.
 */
const EXCEPTIONS: Readonly<Record<string, { drop?: readonly string[]; add?: readonly string[]; why: string }>> = {
  "chrome.newsletterApi.rateLimited": {
    drop: ["phrase"],
    why: "{phrase} is the wait written in English words, so a translation names the wait without it"
  },
  "newsletterMail.confirmApi.rateLimited": { drop: ["phrase"], why: "the same English wait phrase as above" },
  "newsletterMail.unsubscribeApi.rateLimited": { drop: ["phrase"], why: "the same English wait phrase as above" },
  "contact.api.rateLimited": { drop: ["wait"], why: "{wait} is the wait written in English words, as above" },
  "people.directory.matched.*": {
    add: ["total"],
    why: "the caller (app/(site)/people/PeopleDirectory.tsx) passes the bare count as {total} beside the phrase in {people}"
  },
  "shared.resultSummary.none": {
    drop: ["plural"],
    add: ["singular"],
    why: "the caller (components/site/ResultSummary.tsx) passes both nouns; a language without a plural noun form uses {singular}"
  }
};

type Tree = Record<string, unknown>;

interface Tally {
  total: number;
  done: number;
}

const failures: string[] = [];

/** Records a problem with one key and counts it as not filled. */
function problem(problems: string[], key: string, reason: string): 0 {
  problems.push(`${key}: ${reason}`);
  return 0;
}

function isObject(value: unknown): value is Tree {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isPluralForms(value: unknown): value is Tree {
  if (!isObject(value)) return false;
  const keys = Object.keys(value);
  return keys.includes("other") && keys.every((key) => PLURAL_CATEGORIES.has(key));
}

function placeholders(text: string): Set<string> {
  return new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? ""));
}

function exceptionFor(key: string): (typeof EXCEPTIONS)[string] | undefined {
  return EXCEPTIONS[key] ?? EXCEPTIONS[`${key.slice(0, key.lastIndexOf("."))}.*`];
}

/** Why `text` does not carry exactly the placeholders `allowed` (and `required`) say, or null. */
function placeholderProblem(key: string, text: string, required: Set<string>, allowed: Set<string>): string | null {
  const exception = exceptionFor(key);
  const found = placeholders(text);
  const missing = [...required].filter((name) => !found.has(name) && !exception?.drop?.includes(name));
  const extra = [...found].filter((name) => !allowed.has(name) && !exception?.add?.includes(name));
  if (missing.length === 0 && extra.length === 0) return null;
  const parts = [
    missing.length ? `lacks ${missing.map((name) => `{${name}}`).join(" ")}` : "",
    extra.length ? `has ${extra.map((name) => `{${name}}`).join(" ")}, which the English does not` : ""
  ].filter(Boolean);
  return `placeholders: ${parts.join("; ")}`;
}

/** The number of keys a translation of `english` has to fill. A plural object is one key. */
function countKeys(english: unknown): number {
  if (typeof english === "string") return 1;
  if (Array.isArray(english)) return english.reduce<number>((sum, item) => sum + countKeys(item), 0);
  if (isPluralForms(english)) return 1;
  if (isObject(english)) return Object.values(english).reduce<number>((sum, value) => sum + countKeys(value), 0);
  return 0;
}

/**
 * Walks the English beside the translation, adding each problem to `problems` as `key: reason`, and
 * returns how many of the English keys the translation fills correctly.
 */
function leafKeys(english: unknown, key: string): string[] {
  if (Array.isArray(english)) return english.flatMap((item, index) => leafKeys(item, `${key}.${index}`));
  if (isObject(english) && !isPluralForms(english)) {
    return Object.entries(english).flatMap(([name, value]) => leafKeys(value, `${key}.${name}`));
  }
  return [key];
}

function allPending(english: unknown, key: string): boolean {
  return leafKeys(english, key).every((leaf) => pending.has(leaf));
}

function compare(english: unknown, translation: unknown, key: string, categories: readonly string[], problems: string[]): number {
  if (translation === undefined && allPending(english, key)) return 0;
  if (typeof english === "string") {
    if (translation === undefined) return problem(problems, key, `missing`);
    if (typeof translation !== "string") return problem(problems, key, `should be text, like the English`);
    if (translation.trim().length === 0) return problem(problems, key, `empty`);
    const wanted = placeholders(english);
    const reason = placeholderProblem(key, translation, wanted, wanted);
    return reason ? problem(problems, key, reason) : 1;
  }

  if (Array.isArray(english)) {
    if (translation === undefined) return problem(problems, key, `missing`);
    if (!Array.isArray(translation)) return problem(problems, key, `should be a list, like the English`);
    if (translation.length !== english.length) {
      problems.push(`${key}: has ${translation.length} items where the English has ${english.length}`);
    }
    return english.reduce<number>(
      (sum, item, index) => sum + compare(item, translation[index], `${key}.${index}`, categories, problems),
      0
    );
  }

  if (isPluralForms(english)) {
    if (translation === undefined) return problem(problems, key, `missing`);
    if (!isObject(translation)) return problem(problems, key, `should be plural forms, like the English`);
    const allowed = new Set(Object.values(english).flatMap((form) => (typeof form === "string" ? [...placeholders(form)] : [])));
    const before = problems.length;
    for (const category of categories) {
      if (!(category in translation)) problems.push(`${key}.${category}: missing (the language's plural rules use "${category}")`);
    }
    for (const [category, form] of Object.entries(translation)) {
      const at = `${key}.${category}`;
      if (!categories.includes(category)) {
        problems.push(`${at}: the language's plural rules never use "${category}" (they use ${categories.join(", ")})`);
        continue;
      }
      if (typeof form !== "string") problems.push(`${at}: should be text`);
      else if (form.trim().length === 0) problems.push(`${at}: empty`);
      else {
        const reason = placeholderProblem(at, form, new Set(), allowed);
        if (reason) problems.push(`${at}: ${reason}`);
      }
    }
    return problems.length === before ? 1 : 0;
  }

  if (isObject(english)) {
    if (translation === undefined) return problem(problems, key, "missing");
    if (!isObject(translation)) return problem(problems, key, `should be a group of keys, like the English`);
    let done = 0;
    for (const [name, value] of Object.entries(english)) {
      done += compare(value, translation[name], `${key}.${name}`, categories, problems);
    }
    for (const name of Object.keys(translation)) {
      if (!(name in english)) problems.push(`${key}.${name}: not in the English`);
    }
    return done;
  }

  return 0;
}

function pluralCategories(code: string): string[] {
  const tag = (LANGUAGES as Record<string, { tag: string }>)[code]?.tag ?? code;
  // The same fallback lib/i18n/format.ts gives Intl, so the check holds a language to the rules
  // `plural()` will actually apply to it.
  return new Intl.PluralRules([`${tag}-IN`, "en-IN"]).resolvedOptions().pluralCategories as string[];
}

async function load(file: string, name: string): Promise<{ value?: unknown; error?: string }> {
  try {
    const loaded = (await import(pathToFileURL(file).href)) as Record<string, unknown>;
    if (!(name in loaded)) return { error: `does not export \`${name}\`` };
    return { value: loaded[name] };
  } catch (thrown) {
    return { error: `could not be read: ${(thrown as Error).message.split("\n")[0]}` };
  }
}

const areas = readdirSync(MESSAGES)
  .filter((entry) => statSync(path.join(MESSAGES, entry)).isDirectory())
  .sort();

const english = new Map<string, unknown>();
for (const area of areas) {
  const file = path.join(MESSAGES, area, "en.ts");
  if (!existsSync(file)) {
    failures.push(`en ${area}: lib/i18n/messages/${area}/en.ts is missing; every area starts in English`);
    continue;
  }
  const loaded = await load(file, "en");
  if (loaded.error) failures.push(`en ${area}: lib/i18n/messages/${area}/en.ts ${loaded.error}`);
  else english.set(area, loaded.value);
}

const totalKeys = [...english.values()].reduce<number>((sum, tree) => sum + countKeys(tree), 0);
const routed = new Set<string>(LOCALES);
const index = readFileSync(INDEX, "utf8");

const present = new Map<string, string[]>();
for (const area of english.keys()) {
  for (const entry of readdirSync(path.join(MESSAGES, area))) {
    const match = /^([a-z]{2,3})\.ts$/.exec(entry);
    if (!match || match[1] === DEFAULT_LOCALE) continue;
    const code = match[1] as string;
    if (!(code in LANGUAGES)) {
      failures.push(`${code} ${area}: lib/i18n/messages/${area}/${entry} is named for a language the registry does not know (lib/i18n/locales.ts)`);
      continue;
    }
    present.set(code, [...(present.get(code) ?? []), area]);
  }
}

const englishLeaves = new Set([...english].flatMap(([area, tree]) => leafKeys(tree, area)));
for (const key of PENDING_KEYS) {
  if (!englishLeaves.has(key)) failures.push(`pending ${key}: listed in lib/i18n/pending-keys.ts but not an English key`);
}

const building = process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME || "";
const into = process.env.GITHUB_BASE_REF ?? "";
const shipping = building === "main" || building.startsWith("release/") || into === "main";
if (PENDING_KEYS.length > 0 && shipping) {
  failures.push(
    `pending: ${PENDING_KEYS.length} key${PENDING_KEYS.length === 1 ? " is" : "s are"} still English only (lib/i18n/pending-keys.ts), and ${building} ships only complete languages${into === "main" && building !== "main" ? ` (this branch merges into main)` : ""}`
  );
}

const lines: string[] = [];
for (const code of Object.keys(LANGUAGES).sort()) {
  if (code === DEFAULT_LOCALE) continue;
  const isRouted = routed.has(code);
  const areasPresent = present.get(code) ?? [];
  if (!isRouted && areasPresent.length === 0) continue;

  const categories = pluralCategories(code);
  const tally: Tally = { total: totalKeys, done: 0 };
  const problems: string[] = [];

  for (const [area, tree] of english) {
    const file = path.join(MESSAGES, area, `${code}.ts`);
    if (!existsSync(file)) {
      if (allPending(tree, area)) continue;
      problems.push(`${area}: lib/i18n/messages/${area}/${code}.ts is missing`);
      continue;
    }
    const loaded = await load(file, code);
    if (loaded.error) {
      problems.push(`${area}: lib/i18n/messages/${area}/${code}.ts ${loaded.error}`);
      continue;
    }
    tally.done += compare(tree, loaded.value, area, categories, problems);
    if (isRouted && !index.includes(`"@/lib/i18n/messages/${area}/${code}"`)) {
      problems.push(`${area}: lib/i18n/messages/${area}/${code}.ts is not registered in lib/i18n/messages/index.ts`);
    }
  }

  const summary = `${code}: ${tally.done}/${tally.total} keys (${areasPresent.length} of ${english.size} areas, plural forms ${categories.join("/")})`;
  if (isRouted) {
    lines.push(`${summary}${problems.length ? "" : tally.done === tally.total ? " — served, complete" : " — served; the rest is pending and shows in English"}`);
    for (const problem of problems) failures.push(`${code} ${problem}`);
  } else {
    lines.push(`${summary} — not served yet${problems.length ? "" : "; complete, so it can join LOCALES"}`);
  }
}

console.log(`English: ${totalKeys} keys in ${english.size} areas, ${PENDING_KEYS.length} pending translation.`);
for (const line of lines) console.log(line);

if (failures.length > 0) {
  console.error(`\n${failures.length} problem${failures.length === 1 ? "" : "s"}:`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}
console.log("\nEvery served language is complete.");
