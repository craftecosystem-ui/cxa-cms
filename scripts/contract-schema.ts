import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";

/**
 * Writes prisma/contract.prisma, the Prisma 8 schema the contract is emitted from, out of
 * prisma/schema.prisma, the Prisma 7 schema that is still the one to edit.
 *
 *   npm run prisma:contract-schema           # write prisma/contract.prisma
 *   npx tsx scripts/contract-schema.ts --check   # CI: fail if it is not what this would write
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHY THERE ARE TWO SCHEMA FILES FOR NOW. Every table in production has row-level security (Supabase's
 * Data API is shut: docs/OPERATIONS.md §5), and Prisma 8 compares that flag with the contract when it
 * signs and verifies a database. Prisma 8's own schema language declares it (`@@rls`); the reader of
 * Prisma 7 schemas refuses the attribute (PSL.PRISMA7_UNKNOWN_ATTRIBUTE), and Prisma 7's CLI, which still
 * generates the Prisma 7 client and applies Prisma 7's migrations, would refuse it too. So schema.prisma
 * stays Prisma 7's, and this file is derived from it:
 *
 *   1. `prisma contract print` turns schema.prisma into Prisma 8's schema language, exactly: emitting
 *      the printed file gives the same contract, the same hashes;
 *   2. every model gets `@@rls`, so the contract says what every table has;
 *   3. the `///` and `//` comments of schema.prisma, which print drops, are put back on the same model,
 *      enum, field and value, and the models come back in schema.prisma's order, under its headings.
 *
 * `--check` regenerates the file and fails if the committed one differs, and proves the step changes
 * nothing but row-level security: the contract emitted from it, with `@@rls` taken out, has exactly the
 * hashes of the contract emitted from schema.prisma, and with `@@rls` in, differs from it only by one
 * row-level-security entry per table (and the storage hash those entries feed).
 *
 * When the Prisma 7 client and migrations are gone, contract.prisma becomes the schema to edit, and
 * this script and its check go with schema.prisma.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const ROOT = process.cwd();
const SOURCE = path.join(ROOT, "prisma", "schema.prisma");
const TARGET = path.join(ROOT, "prisma", "contract.prisma");
const CACHE = path.join(ROOT, "node_modules", ".cache", "cxa-contract-schema");

const BLOCK_START = /^(\s*)(model|enum|native_enum|generator|datasource|view|type)\s+(\w+)\s*\{\s*$/;

function prisma(args: readonly string[]): string {
  const result = spawnSync("npx", ["--no-install", "prisma", ...args], {
    cwd: ROOT,
    encoding: "utf8",
    shell: process.platform === "win32",
    maxBuffer: 64 * 1024 * 1024
  });
  if (result.status !== 0) {
    process.stderr.write(result.stdout ?? "");
    process.stderr.write(result.stderr ?? "");
    throw new Error(`prisma ${args.join(" ")} failed (exit ${result.status ?? result.signal})`);
  }
  return result.stdout;
}

function config(file: string, contract: string, output: string): string {
  const contents = `import { defineConfig, postgres17, postgresDriver, prisma7Schema } from "@prisma/orm-postgres/config";
import { definePrismaConfig } from "prisma/config";
void postgres17; void postgresDriver; void prisma7Schema;
export default definePrismaConfig({ orm: defineConfig({ contract: ${contract}, output: ${JSON.stringify(output)} }) });
`;
  writeFileSync(file, contents);
  return file;
}

function prisma7Contract(): string {
  return `prisma7Schema(${JSON.stringify(SOURCE)}, { requiredCapabilities: [...postgres17, ...postgresDriver] })`;
}

/** A comment's text from `//` on, ignoring `//` inside a string ("https://…"). */
function splitComment(line: string): { code: string; comment: string | null } {
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === "\\" && quoted) {
      i += 1;
      continue;
    }
    if (char === '"') quoted = !quoted;
    if (!quoted && char === "/" && line[i + 1] === "/") return { code: line.slice(0, i).trimEnd(), comment: line.slice(i) };
  }
  return { code: line.trimEnd(), comment: null };
}

const isComment = (line: string): boolean => /^\s*\/\//.test(line);
const isBlank = (line: string): boolean => line.trim() === "";

/** The key a body line is matched on across the two files: a field or value name, or an attribute's columns. */
function keyOf(code: string): string {
  const text = code.trim();
  if (text.startsWith("@@")) {
    const name = /^@@(\w+)/.exec(text)?.[1] ?? "";
    const columns = /\[([^\]]*)\]/.exec(text)?.[1]?.replace(/\s+/g, "") ?? "";
    return name === "map" || name === "schema" ? `@@${name}` : `@@[${columns}]`;
  }
  return text.split(/[\s=]/)[0] ?? text;
}

interface Block {
  kind: string;
  name: string;
  header: string;
  doc: string[];
  body: string[];
}

interface Parsed {
  /** Lines outside blocks, in order, with the blocks' places marked. */
  items: ({ type: "lines"; lines: string[] } | { type: "block"; block: Block })[];
  blocks: Map<string, Block>;
}

function parse(text: string): Parsed {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const items: Parsed["items"] = [];
  const blocks = new Map<string, Block>();
  let loose: string[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    const start = BLOCK_START.exec(line);
    if (!start) {
      loose.push(line);
      continue;
    }
    let docStart = loose.length;
    while (docStart > 0 && isComment(loose[docStart - 1]!)) docStart -= 1;
    const doc = loose.slice(docStart);
    items.push({ type: "lines", lines: loose.slice(0, docStart) });
    loose = [];
    const indent = start[1]!;
    const body: string[] = [];
    i += 1;
    while (i < lines.length && lines[i] !== `${indent}}`) {
      body.push(lines[i]!);
      i += 1;
    }
    const block: Block = { kind: start[2]!, name: start[3]!, header: line, doc, body };
    blocks.set(block.name, block);
    items.push({ type: "block", block });
  }
  items.push({ type: "lines", lines: loose });
  return { items, blocks };
}

/** schema.prisma's comments of one block, keyed by the line they sit on. */
function commentsOf(block: Block): {
  order: string[];
  before: Map<string, string[]>;
  inline: Map<string, string>;
  gap: Set<string>;
  tail: string[];
} {
  const order: string[] = [];
  const before = new Map<string, string[]>();
  const inline = new Map<string, string>();
  const gap = new Set<string>();
  let pending: string[] = [];
  let blank = false;
  for (const line of block.body) {
    if (isBlank(line)) {
      if (pending.length === 0) blank = true;
      else pending.push("");
      continue;
    }
    if (isComment(line)) {
      pending.push(line.trim());
      continue;
    }
    const { code, comment } = splitComment(line);
    const key = keyOf(code);
    order.push(key);
    if (pending.length) before.set(key, pending);
    if (comment) inline.set(key, comment);
    if (blank && order.length > 1) gap.add(key);
    pending = [];
    blank = false;
  }
  return { order, before, inline, gap, tail: pending };
}

function render(source: Parsed, printed: Parsed, printedText: string): string {
  const indent = (lines: string[], by: string): string[] => lines.map((line) => (isBlank(line) ? "" : `${by}${line.trim()}`));
  const out: string[] = [];
  const firstLine = printedText.split(/\r?\n/)[0]!;
  out.push(
    firstLine,
    "// ⚠ GENERATED from prisma/schema.prisma by scripts/contract-schema.ts. Edit schema.prisma, then run",
    "// `npm run prisma:contract-schema`; `npm run check` fails while this file is not what the script writes.",
    "// It is schema.prisma in Prisma 8's schema language, with row-level security declared on every model",
    "// (`@@rls`: every table has it, in production and on CI). The script says why there are two files.",
    ""
  );

  const capabilities = /\ncapabilities \{[\s\S]*?\n\}\n/.exec(`\n${printedText.replace(/\r\n/g, "\n")}`)?.[0]?.trim();
  if (!capabilities) throw new Error("the printed schema has no capabilities block");

  const used = new Set<string>();
  const sourceBlocks: string[] = [];
  let leading: string[] | null = null;
  for (const item of source.items) {
    if (item.type === "lines") {
      if (leading === null) {
        leading = item.lines;
        continue;
      }
      sourceBlocks.push(...indent(item.lines, "  "));
      continue;
    }
    const block = item.block;
    if (block.kind === "generator" || block.kind === "datasource") {
      // Prisma 7's client generator and connection: neither exists in a Prisma 8 schema. Their comments go too.
      continue;
    }
    const twin = printed.blocks.get(block.name);
    if (!twin) throw new Error(`${block.kind} ${block.name} of schema.prisma is not in the printed schema`);
    used.add(block.name);
    sourceBlocks.push(...indent(block.doc, "  "), twin.header);
    sourceBlocks.push(...renderBody(block, twin));
    sourceBlocks.push("  }");
  }

  out.push(...(leading ?? []).filter((line, index, all) => !(isBlank(line) && index === all.length - 1)));
  out.push("", capabilities, "", "namespace public {");
  while (sourceBlocks.length && isBlank(sourceBlocks[0]!)) sourceBlocks.shift();
  out.push(...sourceBlocks);

  const extra = [...printed.blocks.values()].filter((block) => !used.has(block.name));
  for (const block of extra) {
    out.push(
      "",
      `  /// The join table of an implicit many-to-many relation in schema.prisma, which Prisma 8 names as a model.`,
      block.header,
      ...block.body.map((line) => (isBlank(line) ? "" : line)),
      ...(block.kind === "model" ? ["", "    @@rls"] : []),
      "  }"
    );
  }
  out.push("}", "");
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

function renderBody(source: Block, printed: Block): string[] {
  const comments = commentsOf(source);
  const printedLines = new Map<string, string>();
  const printedOrder: string[] = [];
  for (const line of printed.body) {
    if (isBlank(line)) continue;
    const key = keyOf(line);
    printedLines.set(key, line.trimEnd());
    printedOrder.push(key);
  }
  const fieldKeys = (keys: string[]): string[] => keys.filter((key) => !key.startsWith("@@"));
  const out: string[] = [];
  const placed = new Set<string>();
  const emit = (key: string, line: string): void => {
    for (const comment of comments.before.get(key) ?? []) out.push(comment === "" ? "" : `    ${comment}`);
    const inline = comments.inline.get(key);
    out.push(inline ? `${line} ${inline}` : line);
    placed.add(key);
  };

  for (const key of fieldKeys(comments.order)) {
    const line = printedLines.get(key);
    if (!line) throw new Error(`${source.name}.${key} of schema.prisma is not in the printed schema`);
    if (comments.gap.has(key) && out.length) out.push("");
    emit(key, line);
  }
  for (const key of fieldKeys(printedOrder)) if (!placed.has(key)) emit(key, printedLines.get(key)!);

  const attributes = printedOrder.filter((key) => key.startsWith("@@"));
  const loose = comments.order.filter((key) => key.startsWith("@@") && !printedLines.has(key));
  if (attributes.length || printed.kind === "model") out.push("");
  attributes.forEach((key, index) => {
    if (index === 0) for (const orphan of loose) for (const comment of comments.before.get(orphan) ?? []) out.push(`    ${comment}`);
    emit(key, printedLines.get(key)!);
  });
  if (printed.kind === "model") out.push("    @@rls");
  for (const comment of comments.tail) out.push(comment === "" ? "" : `    ${comment}`);
  return out;
}

function generate(): string {
  rmSync(CACHE, { recursive: true, force: true });
  mkdirSync(CACHE, { recursive: true });
  const printedFile = path.join(CACHE, "printed.prisma");
  prisma(["contract", "print", "--config", config(path.join(CACHE, "print.config.ts"), prisma7Contract(), path.join(CACHE, "print")), "--output", printedFile]);
  const printedText = readFileSync(printedFile, "utf8");
  return render(parse(readFileSync(SOURCE, "utf8")), parse(printedText), printedText);
}

type Json = { [key: string]: Json } | Json[] | string | number | boolean | null;

function emit(name: string, contract: string): Record<string, Json> {
  const output = path.join(CACHE, name);
  prisma(["contract", "emit", "--config", config(path.join(CACHE, `${name}.config.ts`), contract, output)]);
  return JSON.parse(readFileSync(path.join(output, "contract.json"), "utf8")) as Record<string, Json>;
}

function hashes(contract: Record<string, Json>): { profile: Json; storage: Json; execution: Json } {
  const storage = contract.storage as Record<string, Json>;
  const execution = contract.execution as Record<string, Json>;
  return { profile: contract.profileHash ?? null, storage: storage.storageHash ?? null, execution: execution.executionHash ?? null };
}

function withoutRls(contract: Record<string, Json>): Record<string, Json> {
  const copy = JSON.parse(JSON.stringify(contract)) as Record<string, Json>;
  const storage = copy.storage as Record<string, Json>;
  delete storage.storageHash;
  for (const namespace of Object.values(storage.namespaces as Record<string, Json>)) {
    delete ((namespace as Record<string, Json>).entries as Record<string, Json>).rls;
  }
  delete copy._generated;
  return copy;
}

function prove(written: string): void {
  const withRls = path.join(CACHE, "with-rls.prisma");
  const noRls = path.join(CACHE, "no-rls.prisma");
  writeFileSync(withRls, written);
  writeFileSync(noRls, written.replace(/^\s*@@rls\s*$\n/gm, ""));
  const prisma7 = emit("from-schema-prisma", prisma7Contract());
  const plain = emit("without-rls", JSON.stringify(noRls));
  const declared = emit("with-rls", JSON.stringify(withRls));

  const a = hashes(prisma7);
  const c = hashes(plain);
  const b = hashes(declared);
  console.log(`  schema.prisma:                     profile ${a.profile} storage ${a.storage} execution ${a.execution}`);
  console.log(`  contract.prisma without @@rls:     profile ${c.profile} storage ${c.storage} execution ${c.execution}`);
  console.log(`  contract.prisma (with @@rls):      profile ${b.profile} storage ${b.storage} execution ${b.execution}`);
  if (!isDeepStrictEqual(a, c)) throw new Error("contract.prisma without @@rls does not emit schema.prisma's hashes");
  if (a.profile !== b.profile || a.execution !== b.execution) throw new Error("@@rls changed a hash other than the storage hash");
  if (!isDeepStrictEqual(withoutRls(prisma7), withoutRls(declared))) throw new Error("contract.prisma differs from schema.prisma by more than row-level security");

  const tables = Object.keys(((((declared.storage as Record<string, Json>).namespaces as Record<string, Json>).public as Record<string, Json>).entries as Record<string, Json>).table as Record<string, Json>);
  const rls = Object.keys((((((declared.storage as Record<string, Json>).namespaces as Record<string, Json>).public as Record<string, Json>).entries as Record<string, Json>).rls ?? {}) as Record<string, Json>);
  const missing = tables.filter((table) => !rls.includes(table));
  if (missing.length) throw new Error(`no row-level security declared for: ${missing.join(", ")}`);
  console.log(`✓ the contract differs from schema.prisma's only by row-level security, declared on all ${tables.length} tables`);
}

function main(): void {
  if (!existsSync(SOURCE)) throw new Error(`${SOURCE} does not exist`);
  const written = generate();
  if (process.argv.includes("--check")) {
    const committed = existsSync(TARGET) ? readFileSync(TARGET, "utf8").replace(/\r\n/g, "\n") : "";
    if (committed !== written) {
      console.error("::error title=prisma/contract.prisma is stale::It is not what scripts/contract-schema.ts writes from prisma/schema.prisma. Run `npm run prisma:contract-schema` and commit the result.");
      process.exitCode = 1;
      return;
    }
    console.log("✓ prisma/contract.prisma is what scripts/contract-schema.ts writes from prisma/schema.prisma");
    prove(written);
    return;
  }
  writeFileSync(TARGET, written);
  console.log(`wrote ${path.relative(ROOT, TARGET)}`);
}

try {
  main();
} catch (error) {
  console.error(`::error title=contract-schema::${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
