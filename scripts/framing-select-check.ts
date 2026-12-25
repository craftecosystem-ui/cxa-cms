/**
 * framing-select-check — a picture fetched without its framing renders unframed, on one surface, silently.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHY THIS EXISTS. Read the header of `scripts/media-select-check.ts` first: forty-four hand-written media
 * selects each carried their own column list, a crop was added to none of them, and the feature shipped
 * dead with `tsc`, `lint`, `route-check` and `smoke` all green. That script closed the hole for the columns
 * that live ON `MediaAsset`, by giving the list one home and failing anything that spells it out again.
 *
 * ⚠ THE RECORD FRAMING COLUMNS CANNOT BE CLOSED THAT WAY, which is why this is a second script and not
 * three more lines in the first one. `photoScreens`, `coverScreens`, `assetScreens` and `logoScreens` are
 * columns on TWELVE CONTENT MODELS, not on the asset, so no shared fragment can carry them: each is a
 * sibling of the relation it frames, written out per query, exactly the arrangement that failed before.
 * `MEDIA_IMAGE` reaching a query proves nothing about whether the framing beside it came too.
 *
 * AND NOTHING ELSE CAN SEE THE MISS. `screens-check` asserts the resolver, `media-render-check` asserts the
 * component; both are given a framing as a fixture. A query that omits the column hands the renderer
 * `undefined`, which `resolvePicture` reads as "nobody framed this" — the SAME shape as the common case, so
 * TypeScript is satisfied, the page renders, and the picture is simply the wrong shape on that one surface.
 * The editor who set the framing sees it work in the studio and not on the site, or the reverse.
 *
 * WHAT IT CHECKS, over the (model, relation, column) triples READ OUT OF prisma/contract.prisma:
 *
 *  1. `framing-not-selected` — a query writes a relation as `.include("cover", …)` and its columns as
 *     `.select("id", "coverScreens", …)` on the same chain, so a chain that includes a framed relation and
 *     narrows its columns with `.select(...)` must name the framing column in one of them. A chain with no
 *     `.select(...)` returns every column, the framing among them. A `.with(FRAGMENT)` on the chain counts
 *     as a select when the fragment is declared in the same file; its `.select(...)` columns are read from
 *     there, and so are the columns of a same-file `...COLUMNS` array spread into a select.
 *  2. `framing-without-picture` — the reverse. A framing must arrive beside SOMETHING it can be resolved
 *     against: a `.select(...)` naming `"coverScreens"` must name `"coverId"` too, the key `pictureFromMap`
 *     actually resolves by, or sit on a chain that includes `"cover"`. Neither means a framing that
 *     resolves to nothing whatever the editor set.
 *
 * ⚠ THE FIRST VERSION OF THIS SCRIPT FAILED ON EVERYTHING, and the reason is worth keeping: a check that
 * reports every correct select looks exactly like a check that has found something, and the difference is
 * only visible if you read the code it accuses. Its blind spots — rule 2 not knowing that an id resolves a
 * framing, neither rule knowing a chain that returns every column from one that narrows them, and neither
 * seeing through a spread — are each handled by a named helper with the symptom written above it, because
 * the next reader's instinct on a wall of findings will be to suppress rather than to check.
 *
 * ⚠ WHAT IT DELIBERATELY CANNOT SEE, so nobody mistakes a pass for a proof:
 *
 *  • **Whether the framing is RENDERED.** It proves the column is fetched. Whether the page then calls
 *    `framingAssets` and `pictureFromMap`, and whether `MediaImage` receives the `picture`, is the other
 *    half of the same bug — `media-render-check` covers the component, and the page needs a browser.
 *  • **WHICH MODEL a select belongs to.** A grep has no type information: `.include("asset", …)` reads the
 *    same whether the query is on `GalleryItem` (framed) or on `MediaCollectionItem` (no such column,
 *    because a collection row has no picture of its own to frame). The rule therefore flags EVERY select of
 *    a framed relation NAME and the exceptions are listed by hand in `EXEMPTIONS` below, one commented
 *    entry each. That is the deliberate trade: a widened regex would have to guess, and a guess that lets a
 *    real miss through is the failure this whole script exists to prevent. A stale exemption fails too.
 *  • **Whether a query FEEDS A RENDERER.** A select that exists to count rows, to check a checksum or to
 *    name a row in a picker needs no framing, and nothing in the text says which it is. Those are
 *    exemptions as well, with the reason written down, rather than a rule that quietly ignores them.
 *  • **Anything outside a Prisma select.** A framing parsed from a JSON payload, seeded from a fixture or
 *    posted by a form carries itself; `screenFramingColumn` at the API boundary is what guards those.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const ROOTS = ["app", "lib", "components", "scripts"];
const EXTENSIONS = [".ts", ".tsx"];

const SCHEMA = join("prisma", "contract.prisma");
/** Prisma 7's SQL history, then Prisma 8's planned migrations: a framing column arrives in one of them. */
const MIGRATIONS = join("prisma", "migrations");
const PLANNED_MIGRATIONS = join("migrations", "app");

/**
 * How many framed pictures there are. Asserted rather than trusted: the triples are read out of the schema
 * so a rename cannot rot them, and this number is what catches the opposite mistake — a fourteenth picture
 * given a column by somebody who never came here, or a column dropped while its editor stayed.
 *
 * Thirteen since `GalleryAlbum.spineScreens` — the framing of an album's SPINE, the picture the gallery
 * shelf draws on a collapsed card (prisma/migrations/20260818090000_gallery_album_spine). An album is the
 * one record that now has two framed pictures rather than one, which is why the count moved by one while
 * the number of MODELS did not.
 */
const EXPECTED_TRIPLES = 13;

/**
 * Does the migration history create `column` on `table`?
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ⚠ STATEMENT-WISE, NOT LINE-WISE, AND THE DIFFERENCE IS NOT COSMETIC. This used to be a single
 * `"<table>"[^\n]*"<column>"` regex, which silently assumed the table name and the column name land on
 * the SAME LINE. That holds only while a migration adds exactly one column per `ALTER TABLE`. Prisma
 * does not emit that shape: asked for two columns on one table it writes the table once and puts every
 * column after the first on its own continuation line —
 *
 *     ALTER TABLE "gallery_albums" ADD COLUMN     "spineId" TEXT,
 *     ADD COLUMN     "spineScreens" JSONB;
 *
 * — exactly as `20260816190000_media_asset_crop` already does for the five crop columns. So the first
 * framing column added alongside another on the same table reported "no migration adds it" while the
 * migration plainly did, and the only ways to quieten it were to hand-write SQL that `prisma migrate
 * diff` would not have produced, or to delete the assertion. Reading one statement at a time — from
 * `ALTER TABLE` to its terminating semicolon — matches what Prisma actually writes.
 *
 * `CREATE TABLE` counts too: a framed picture on a model added later gets its column in the create
 * rather than in an alter, and that column exists just as much.
 *
 * Table and column names come from the schema parse above and are plain SQL identifiers, so they are
 * interpolated into the patterns directly; anything that could carry a regex metacharacter would not be
 * a legal Prisma field name in the first place.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
function migrationAddsColumn(sql: string, table: string, column: string): boolean {
  /*
    ⚠ COMMENTS COME OUT FIRST, AND SKIPPING THIS STEP BREAKS THE CHECK IN THE MOST MISLEADING WAY.
    Every migration in this repository opens with a long `--` header, and those headers QUOTE SQL — the
    rollback note in 20260817120000 says "ROLLING BACK is `ALTER TABLE … DROP COLUMN` twelve times".
    Scanning the raw text, the statement matcher starts on that sentence and runs to the next semicolon,
    which is the end of the first REAL statement — swallowing it, and reporting a column the migration
    plainly adds as missing. (Observed: `Person.photoScreens`, whose `ALTER TABLE "people"` line is the
    first one after that header.)

    Line comments only. Prisma emits no block comments and no string literal here contains `--`, so
    anything cleverer would be guarding against a case this file cannot produce.
  */
  const statements =
    sql
      .replace(/--[^\n]*/g, "")
      .match(/(?:ALTER|CREATE) TABLE[\s\S]*?;/g) ?? [];
  const names = new RegExp(`^(?:ALTER|CREATE) TABLE(?: IF NOT EXISTS)?\\s+(?:"public"\\.)?"${table}"`);
  const declares = new RegExp(`"${column}"`);
  return statements.some((statement) => names.test(statement) && declares.test(statement));
}

type Rule = "framing-not-selected" | "framing-without-picture";

interface Triple {
  /** The Prisma model, for the report only — the scan cannot tell which model a query is on. */
  model: string;
  /** The relation field: `photo`, `cover`, `asset`, `logo`. */
  relation: string;
  /** The framing column beside it: always `${relation}Screens`. */
  column: string;
  /** The table `@@map` names, so the migration can be cross-checked. */
  table: string;
}

/**
 * A select that is allowed to fetch one side without the other, with the reason.
 *
 * ⚠ EVERY ENTRY MUST STILL MATCH SOMETHING. An exemption for a query somebody has since deleted or wired
 * up properly is an exemption that will one day cover a NEW query nobody looked at, so a stale one fails
 * this script. `relations: ["*"]` covers every framed relation name in that file.
 */
interface Exemption {
  file: string;
  relations: string[];
  rule: Rule;
  why: string;
}

const EXEMPTIONS: Exemption[] = [
  {
    // The album's `generateMetadata`: it reads each item's `asset.objectKey` only to COUNT films apart from
    // photographs for the meta description ("3 photographs and 1 film from …"). Nothing is drawn from
    // these rows; the share card's picture is the album cover, selected with its framing beside it.
    file: "app/(site)/gallery/[slug]/page.tsx",
    relations: ["asset"],
    rule: "framing-not-selected",
    why: "counts films for the meta description; no picture is drawn from these rows"
  },
  {
    // The read side of `EntityPicker`: thirteen searches that answer "which records?" with a title, a
    // subtitle, a status chip and a thumbnail the size of a favicon. Nothing here draws a picture at a
    // screen width — the framing is set in the field the picker FEEDS, not shown in the picker — and one of
    // these selects is on `MediaCollectionItem`, which has no framing column at all.
    file: "app/api/studio/lookup/route.ts",
    relations: ["*"],
    rule: "framing-not-selected",
    why: "picker rows: a title and a thumbnail, no surface that varies by screen width"
  },
  {
    // `generateMetadata`'s own loader. It fetches the cover to build ONE OpenGraph card — a fixed
    // 1200×630 rendition rendered by app/(site)/news/[slug]/opengraph-image.tsx — and a framing is a set of
    // answers to "how wide is the reader's screen", a question a social-media crawler never asks. The page
    // component beside it fetches the framing and draws the article's actual cover.
    file: "app/(site)/news/[slug]/page.tsx",
    relations: ["cover"],
    rule: "framing-not-selected",
    why: "generateMetadata's loader: one fixed-size OpenGraph card, no screen width to answer to"
  },
  {
    // The same, for events.
    file: "app/(site)/events/[slug]/page.tsx",
    relations: ["cover"],
    rule: "framing-not-selected",
    why: "generateMetadata's loader: one fixed-size OpenGraph card, no screen width to answer to"
  },
  {
    // The designed newsletter templates. Every picture goes into a fixed box in a 600px email and is cut
    // to that box once by lib/newsletter/email-images.ts, from the asset's own crop. A mail program has no
    // screen-width buckets to choose between, so there is no framing for it to answer.
    file: "lib/newsletter/template-resolve.ts",
    relations: ["cover", "photo"],
    rule: "framing-not-selected",
    why: "newsletter email slots are fixed boxes cut from the asset's own crop; no screen width to answer to"
  }
];

interface Finding {
  file: string;
  line: number;
  rule: Rule;
  snippet: string;
  detail: string;
}

// ── The twelve triples, read out of the schema ─────────────────────────────────────────────────────
interface SchemaFacts {
  triples: Triple[];
  /** MediaAsset relations with NO framing column, which is what makes a relation NAME ambiguous. */
  unframed: { model: string; relation: string }[];
  problems: string[];
}

/**
 * A capture group the regex beside it makes MANDATORY, as a `string`.
 *
 * ⚠ IT THROWS RATHER THAN DEFAULTING, and the difference matters here. `noUncheckedIndexedAccess` types
 * every group `string | undefined`; the tempting `?? ""` would turn a regex somebody had edited into an
 * empty relation name, and an empty name matches nothing — so every rule below would pass while checking
 * NOTHING. That is precisely the shape of failure this script exists to catch, and it must not be the shape
 * of the script's own failure. A group that is genuinely absent means the pattern above no longer says what
 * the code beneath it assumes, which is a broken gate and has to be loud.
 */
function group(match: RegExpMatchArray, at: number, what: string): string {
  const value = match[at];
  if (value === undefined) {
    throw new Error(
      `framing-select-check: the regex for ${what} matched but group ${at} is missing. The pattern and the code reading it have drifted apart — fix the pattern rather than defaulting the value.`
    );
  }
  return value;
}

function readSchema(): SchemaFacts {
  const triples: Triple[] = [];
  const unframed: { model: string; relation: string }[] = [];
  const problems: string[] = [];

  let source = "";
  try {
    source = readFileSync(join(ROOT, SCHEMA), "utf8");
  } catch {
    problems.push(`${SCHEMA} could not be read. Nothing else this script says means anything.`);
    return { triples, unframed, problems };
  }

  // One pass per model block. The contract nests the models in `namespace public { … }`, so a model opens
  // at two spaces and its fields sit at four; the block ends at the first `}` back at the model's indent.
  const blocks = source.matchAll(/^ {2}model\s+(\w+)\s*\{([\s\S]*?)^ {2}\}/gm);
  for (const block of blocks) {
    const model = group(block, 1, "a model block's name");
    const body = group(block, 2, "a model block's body");
    const mapped = /@@map\("([^"]+)"\)/.exec(body);
    const table = mapped?.[1] ?? model;

    const fields = [...body.matchAll(/^ {4}(\w+)\s+(\w+)/gm)].map((field) => ({
      name: group(field, 1, "a field name"),
      type: group(field, 2, "a field type")
    }));
    const hasField = (name: string, type: string) =>
      fields.some((field) => field.name === name && field.type === type);

    for (const field of fields) {
      if (field.type !== "MediaAsset") continue;
      const column = `${field.name}Screens`;
      if (hasField(column, "Json")) triples.push({ model, relation: field.name, column, table });
      else unframed.push({ model, relation: field.name });
    }

    // A `Json` column named after nothing is a column no relation frames.
    for (const field of fields) {
      if (field.type !== "Json" || !field.name.endsWith("Screens")) continue;
      const relation = field.name.slice(0, -"Screens".length);
      if (!hasField(relation, "MediaAsset")) {
        problems.push(`${model}.${field.name} has no \`${relation} MediaAsset\` relation to frame.`);
      }
    }
  }

  if (triples.length !== EXPECTED_TRIPLES) {
    problems.push(
      `the schema describes ${triples.length} framed picture(s), not ${EXPECTED_TRIPLES}. Either a column ` +
        `was added or removed without touching this script, or the block parse no longer matches the file.`
    );
  }

  /**
   * The columns must exist in the database as well as in the schema, or every select below is a type error
   * rather than a rendering fault — and the migration header explains at length why the two must agree.
   *
   * ⚠ EVERY MIGRATION, NOT ONE NAMED FILE. This used to read only
   * `20260817120000_per_screen_framing_columns`, on the assumption that every framing column arrives in
   * that one change. The thirteenth did not, and could not: `GalleryAlbum.spineScreens` came with the
   * spine itself, in its own migration, months later. A migration that has already run on a deployed
   * database MUST NOT be edited — Prisma records its checksum and refuses the whole `migrate deploy` when
   * it changes — so the only way to satisfy the old rule would have been to break the thing the rule
   * exists to protect. Concatenating the directory keeps the assertion exactly as strong (the column must
   * be created by SOME migration in the history) and stops it forcing a corruption to pass.
   */
  let migration = "";
  try {
    const dir = join(ROOT, MIGRATIONS);
    migration = readdirSync(dir)
      .filter((entry) => statSync(join(dir, entry)).isDirectory())
      .map((entry) => {
        try {
          return readFileSync(join(dir, entry, "migration.sql"), "utf8");
        } catch {
          // A directory with no `migration.sql` is not this check's business to report.
          return "";
        }
      })
      .join("\n");
  } catch {
    migration = "";
  }
  /**
   * Prisma 8's planned migrations keep their SQL in `ops.json`, one statement per `execute` step, written
   * without a closing semicolon and with the schema named (`ALTER TABLE "public"."people" …`). Each is
   * given its semicolon, so `migrationAddsColumn` reads it one statement at a time like the SQL history.
   */
  try {
    const dir = join(ROOT, PLANNED_MIGRATIONS);
    for (const entry of readdirSync(dir)) {
      const ops = join(dir, entry, "ops.json");
      let parsed: unknown;
      try {
        parsed = JSON.parse(readFileSync(ops, "utf8"));
      } catch {
        continue;
      }
      if (!Array.isArray(parsed)) continue;
      for (const op of parsed as { execute?: { sql?: unknown }[] }[]) {
        for (const step of op.execute ?? []) {
          if (typeof step.sql === "string") migration += `\n${step.sql};`;
        }
      }
    }
  } catch {
    // No planned migrations yet is not this check's business to report.
  }
  if (!migration) {
    problems.push(`${MIGRATIONS} could not be read, so the framing columns cannot be confirmed to exist.`);
  }
  if (migration) {
    for (const triple of triples) {
      if (!migrationAddsColumn(migration, triple.table, triple.column)) {
        problems.push(
          `${triple.model}.${triple.column} is in the schema but no migration adds "${triple.column}" to ` +
            `"${triple.table}". Prisma will report drift and the client will not expose the field.`
        );
      }
    }
  }

  return { triples, unframed, problems };
}

// ── Reading source the way a compiler would, not the way a grep does ───────────────────────────────
/**
 * Blank out comments and string bodies, keeping every byte's position and every newline.
 *
 * A COMMENT IS NOT A QUERY, and in this repository that is not a small distinction: the files being
 * scanned explain per-screen framing at length, several of them quote `.include("cover", …)` and
 * `"coverScreens"` in prose to say why the two travel together, and one of those quotations sits inside
 * the very select it describes. A checker that reads its own documentation as evidence — in either
 * direction, a false pass or a false failure — is a checker people learn to skip.
 */
function blankNonCode(source: string): string {
  const out = source.split("");
  let index = 0;
  const at = (offset: number) => source[index + offset] ?? "";
  const blankTo = (end: number) => {
    for (let cursor = index; cursor < end && cursor < source.length; cursor += 1) {
      if (source[cursor] !== "\n") out[cursor] = " ";
    }
  };

  while (index < source.length) {
    const char = source[index];
    if (char === "/" && at(1) === "/") {
      const end = source.indexOf("\n", index);
      blankTo(end === -1 ? source.length : end);
      index = end === -1 ? source.length : end;
      continue;
    }
    if (char === "/" && at(1) === "*") {
      const end = source.indexOf("*/", index + 2);
      const stop = end === -1 ? source.length : end + 2;
      blankTo(stop);
      index = stop;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      const quote = char;
      let cursor = index + 1;
      while (cursor < source.length) {
        if (source[cursor] === "\\") cursor += 2;
        else if (source[cursor] === quote) break;
        else cursor += 1;
      }
      blankTo(Math.min(cursor + 1, source.length));
      index = Math.min(cursor + 1, source.length);
      continue;
    }
    index += 1;
  }
  return out.join("");
}

/** Comments blanked, strings kept, every index unchanged: Prisma 8 names relations and columns in strings. */
function blankComments(source: string): string {
  const out = source.split("");
  let index = 0;
  const blank = (from: number, to: number) => {
    for (let cursor = from; cursor < to && cursor < source.length; cursor += 1) {
      if (source[cursor] !== "\n") out[cursor] = " ";
    }
  };
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];
    if (char === "/" && next === "/") {
      const end = source.indexOf("\n", index);
      const stop = end === -1 ? source.length : end;
      blank(index, stop);
      index = stop;
    } else if (char === "/" && next === "*") {
      const end = source.indexOf("*/", index + 2);
      const stop = end === -1 ? source.length : end + 2;
      blank(index, stop);
      index = stop;
    } else if (char === '"' || char === "'" || char === "`") {
      let cursor = index + 1;
      while (cursor < source.length && source[cursor] !== char) cursor += source[cursor] === "\\" ? 2 : 1;
      index = cursor + 1;
    } else {
      index += 1;
    }
  }
  return out.join("");
}

const OPENERS = "([{";
const CLOSERS = ")]}";

/**
 * The method chain an index sits on, as [start, end): back to the `=`, `;`, `,`, `return` or unbalanced
 * opener that begins the expression, forward to the `;`, `,` or unbalanced closer that ends it. Depth is
 * counted on `code`, where strings and comments are blank, so a parenthesis in a string cannot move it.
 */
function chainAround(code: string, index: number): [number, number] {
  let depth = 0;
  let start = index;
  for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
    const char = code[cursor] ?? "";
    if (CLOSERS.includes(char)) depth += 1;
    else if (OPENERS.includes(char)) {
      if (depth === 0) break;
      depth -= 1;
    } else if (depth === 0 && (char === ";" || char === "," || char === "=" || char === ":")) break;
    start = cursor;
  }
  depth = 0;
  let end = index;
  for (let cursor = index; cursor < code.length; cursor += 1) {
    const char = code[cursor] ?? "";
    if (OPENERS.includes(char)) depth += 1;
    else if (CLOSERS.includes(char)) {
      if (depth === 0) break;
      depth -= 1;
    } else if (depth === 0 && (char === ";" || char === ",")) break;
    end = cursor + 1;
  }
  return [start, end];
}

/** The calls `.<method>(…)` made at the chain's own level, with their argument text (strings kept). */
function chainCalls(code: string, kept: string, [start, end]: [number, number], method: string): string[] {
  const out: string[] = [];
  let depth = 0;
  for (let cursor = start; cursor < end; cursor += 1) {
    const char = code[cursor] ?? "";
    if (depth === 0 && code.startsWith(`.${method}(`, cursor)) {
      const open = cursor + method.length + 1;
      let inner = 0;
      for (let close = open; close < end; close += 1) {
        const c = code[close] ?? "";
        if (c === "(") inner += 1;
        else if (c === ")") {
          inner -= 1;
          if (inner === 0) {
            out.push(kept.slice(open + 1, close));
            break;
          }
        }
      }
    }
    if (OPENERS.includes(char)) depth += 1;
    else if (CLOSERS.includes(char)) depth -= 1;
  }
  return out;
}

/** The `.select(...)` columns of a fragment declared in this file, or null when it is not declared here. */
function fragmentSelects(code: string, kept: string, name: string): string[] | null {
  const declaration = new RegExp(`\\bconst\\s+${name}\\s*(?::[^=]*)?=`).exec(code);
  if (!declaration) return null;
  const at = declaration.index + declaration[0].length;
  const body = chainAround(code, at + 1);
  const selects: string[] = [];
  for (let cursor = body[0]; cursor < body[1]; cursor += 1) {
    if (code.startsWith(".select(", cursor)) {
      const inner = chainAround(code, cursor);
      selects.push(...chainCalls(code, kept, inner, "select"));
    }
  }
  return [...new Set(selects)];
}

/**
 * A `.select(...)` argument list with every same-file `...COLUMNS` spread of an array literal pasted in.
 *
 * A route that reads the same columns from several handlers names them once, `const EVENT_COLUMNS = [
 * "id", …, "coverScreens", … ] as const`, and selects `.select(...EVENT_COLUMNS)`. Reading only the
 * literal arguments sees a spread and no framing column, and calls a framed query unframed. Same file and
 * one level only, as `expandSpreads` is, for the same reasons.
 */
function withArraySpreads(code: string, kept: string, args: string): string {
  let out = args;
  for (const spread of args.matchAll(/\.\.\.([A-Za-z_$][\w$]*)/g)) {
    const declaration = new RegExp(`\\bconst\\s+${spread[1]}\\s*(?::[^=]*)?=\\s*\\[`).exec(code);
    if (!declaration) continue;
    const open = declaration.index + declaration[0].length - 1;
    let depth = 0;
    for (let close = open; close < code.length; close += 1) {
      const char = code[close];
      if (char === "[") depth += 1;
      else if (char === "]") {
        depth -= 1;
        if (depth === 0) {
          out += `, ${kept.slice(open + 1, close)}`;
          break;
        }
      }
    }
  }
  return out;
}






function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (EXTENSIONS.some((ext) => entry.endsWith(ext))) out.push(full);
  }
  return out;
}

// ── The scan ───────────────────────────────────────────────────────────────────────────────────────
const { triples, unframed, problems } = readSchema();
const RELATIONS = [...new Set(triples.map((triple) => triple.relation))];
const COLUMNS = [...new Set(triples.map((triple) => triple.column))];

const files: string[] = [];
for (const root of ROOTS) {
  const full = join(ROOT, root);
  try {
    if (statSync(full).isDirectory()) walk(full, files);
  } catch {
    // A root that does not exist is not this script's problem to report.
  }
}

const findings: Finding[] = [];
const usedExemptions = new Set<Exemption>();
let filesScanned = 0;
let relationSelects = 0;
let framedSelects = 0;
let framingColumnSelects = 0;

/** The exemption covering this hit, if one does. */
function exemptionFor(file: string, relation: string, rule: Rule): Exemption | undefined {
  return EXEMPTIONS.find(
    (entry) =>
      entry.file === file &&
      entry.rule === rule &&
      (entry.relations.includes("*") || entry.relations.includes(relation))
  );
}

const SELF = join("scripts", "framing-select-check.ts");

for (const file of files) {
  const rel = relative(ROOT, file).split(sep).join("/");
  // This script's own source names every pattern it hunts for, in its comments and in its regexes.
  if (relative(ROOT, file) === SELF) continue;

  const source = readFileSync(file, "utf8");
  filesScanned += 1;
  if (RELATIONS.length === 0) continue;

  const code = blankNonCode(source);
  const lineOf = (index: number) => code.slice(0, index).split("\n").length;
  const textOf = (index: number) => source.split(/\r?\n/)[lineOf(index) - 1]?.trim() ?? "";

  /** 1. `.include("cover", …)` on a chain whose `.select(...)` names the framing. */
  const kept = blankComments(source);
  const includes = kept.matchAll(new RegExp(`\\.include\\(\\s*["'\`](${RELATIONS.join("|")})["'\`]`, "g"));
  for (const match of includes) {
    if (code[match.index] !== ".") continue;
    const relation = group(match, 1, "a Prisma 8 relation include");
    relationSelects += 1;
    const chain = chainAround(code, match.index);
    const selects = chainCalls(code, kept, chain, "select").map((args) => withArraySpreads(code, kept, args));
    let narrowed = selects.length > 0;
    for (const withArgs of chainCalls(code, kept, chain, "with")) {
      const name = /^\s*([A-Za-z_$][\w$]*)\s*$/.exec(withArgs)?.[1];
      if (!name) continue;
      const fromFragment = fragmentSelects(code, kept, name);
      if (fromFragment && fromFragment.length > 0) {
        narrowed = true;
        selects.push(...fromFragment);
      }
    }
    const column = `${relation}Screens`;
    if (!narrowed || selects.some((args) => new RegExp(`["'\`]${column}["'\`]`).test(args))) {
      framedSelects += 1;
      continue;
    }
    const exemption = exemptionFor(rel, relation, "framing-not-selected");
    if (exemption) {
      usedExemptions.add(exemption);
      continue;
    }
    const models = triples
      .filter((triple) => triple.relation === relation)
      .map((triple) => triple.model)
      .join(", ");
    findings.push({
      file: rel,
      line: lineOf(match.index),
      rule: "framing-not-selected",
      snippet: textOf(match.index),
      detail:
        `This includes the \`${relation}\` picture on a chain whose .select(...) does not name "${column}". ` +
        `On ${models} that column is the per-screen framing, so whatever this query feeds draws every framed ` +
        `picture unframed. Add "${column}" (and "${relation}Id") to the select. If this surface genuinely ` +
        `cannot use a framing, say so in EXEMPTIONS with the reason.`
    });
  }

  /**
   * 2. And the reverse: a framing with no picture to resolve it against. A `.select(...)` naming the framing
   * names the id too, or the chain includes the relation.
   *
   * ⚠ EITHER THE RELATION OR THE ID SATISFIES THIS, AND THE ID IS THE COMMONER OF THE TWO.
   * `resolvePicture` takes a base media ID and a map of assets, so `pictureFromMap(coverId, coverScreens,
   * media)` is how every page in this repository resolves one — rule 1's own message above says as much.
   * The frequent and CORRECT shape `.select("coverId", "coverScreens")` therefore has no nested relation and
   * needs none: it is a scalar payload for an editor, a revision snapshot, an API answer. Demanding
   * `.include("cover", …)` here flagged fifteen correct selects on this script's first run, which is the
   * number at which a gate stops being read and starts being switched off.
   *
   * What is left is the genuine miss: a framing fetched with NEITHER the photograph nor its id, which
   * resolves to nothing whatever the editor set.
   */
  if (COLUMNS.length > 0) {
    for (const call of kept.matchAll(/\.select\(/g)) {
      if (code[call.index] !== ".") continue;
      const chain = chainAround(code, call.index);
      const own = chainCalls(code, kept, [call.index, chain[1]], "select")[0] ?? "";
      for (const named of own.matchAll(new RegExp(`["'\`](${COLUMNS.join("|")})["'\`]`, "g"))) {
        framingColumnSelects += 1;
        const column = group(named, 1, "a Prisma 8 framing column select");
        const relation = column.slice(0, -"Screens".length);
        if (new RegExp(`["'\`]${relation}Id["'\`]`).test(own)) continue;
        const included = chainCalls(code, kept, chain, "include").some((args) =>
          new RegExp(`^\\s*["'\`]${relation}["'\`]`).test(args)
        );
        if (included) continue;
        const exemption = exemptionFor(rel, relation, "framing-without-picture");
        if (exemption) {
          usedExemptions.add(exemption);
          continue;
        }
        findings.push({
          file: rel,
          line: lineOf(call.index),
          rule: "framing-without-picture",
          snippet: textOf(call.index),
          detail:
            `This selects "${column}" with neither "${relation}Id" in the same select nor .include("${relation}", …) ` +
            `on the chain, so the framing arrives with nothing to resolve it against. Add "${relation}Id".`
        });
      }
    }
  }

}

// ── Report ─────────────────────────────────────────────────────────────────────────────────────────
let failed = false;

if (problems.length > 0) {
  console.error(`\nFAIL — the schema this script reads its rules out of is wrong:\n`);
  for (const problem of problems) console.error(`  • ${problem}`);
  failed = true;
}

if (findings.length > 0) {
  console.error(`\nFAIL — ${findings.length} framing select problem(s):\n`);
  for (const finding of findings) {
    console.error(`  ${finding.file}:${finding.line}  [${finding.rule}]`);
    console.error(`    ${finding.snippet}`);
    console.error(`    ${finding.detail}\n`);
  }
  failed = true;
}

const stale = EXEMPTIONS.filter((entry) => !usedExemptions.has(entry));
if (stale.length > 0) {
  console.error(`\nFAIL — ${stale.length} exemption(s) match nothing any more:\n`);
  for (const entry of stale) {
    console.error(`  ${entry.file}  [${entry.rule}]  ${entry.relations.join(", ")}`);
    console.error(
      `    Exempted because: ${entry.why}. Nothing there matches now, so this entry is standing ready to ` +
        `excuse a query nobody has read. Delete it.\n`
    );
  }
  failed = true;
}

// A scan that examined almost nothing is not a pass, whatever it printed.
if (filesScanned < 100) {
  console.error(
    `\nFAIL — only ${filesScanned} files were scanned. Something is wrong with this script, not the queries.`
  );
  failed = true;
}
if (relationSelects < 30) {
  console.error(
    `\nFAIL — only ${relationSelects} relation select(s) were recognised. Every framed picture in this CMS is ` +
      `fetched somewhere, so a number this low means the pattern this script matches is no longer the ` +
      `pattern the queries are written in.`
  );
  failed = true;
}
if (framedSelects < 20) {
  console.error(
    `\nFAIL — only ${framedSelects} select(s) carry a framing column. Either the record wiring was reverted ` +
      `or the columns were renamed and this script is now watching names nobody uses.`
  );
  failed = true;
}

const ambiguous = [...new Set(unframed.map((entry) => entry.relation))].filter((name) =>
  RELATIONS.includes(name)
);
console.log(
  `framing-select-check — ${filesScanned} files, ${triples.length} framed picture(s), ` +
    `${relationSelects} relation select(s) of which ${framedSelects} carry the framing, ` +
    `${framingColumnSelects} framing column select(s)` +
    (ambiguous.length > 0
      ? `, ${ambiguous.length} ambiguous relation name(s) [${ambiguous.join(", ")}] a grep cannot attribute`
      : "")
);

if (failed) process.exit(1);

console.log("PASS — every query that fetches a framed picture fetches the framing beside it.");
