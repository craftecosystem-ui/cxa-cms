import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Compares two `pg_dump --schema-only` files object by object, for the handover rehearsal
 * (scripts/ops/rehearse-handover.sh). pg_dump heads every object with a comment naming it:
 *
 *   --
 *   -- Name: signatures; Type: TABLE; Schema: prisma; Owner: -
 *   --
 *
 * so the dump splits into a map from (type, schema, name) to the object's SQL, and the two maps are
 * compared. Plain text diffs of whole dumps are unreadable at this size; this names what changed.
 *
 *   node scripts/ops/schema-diff.mjs before.sql after.sql                 any difference fails
 *   node scripts/ops/schema-diff.mjs before.sql after.sql --only prisma   differences outside schema
 *                                                                          `prisma` fail; inside it they
 *                                                                          are listed
 *   … --planned migrations/app                                             also allows, and REQUIRES, the
 *                                                                          objects Prisma 8's planned
 *                                                                          migrations change (each one's
 *                                                                          ops.json; baselines excluded)
 *
 * Exit 1 when a difference is not allowed. Each one is printed as `added`, `removed` or `changed`
 * with its type, schema and name; the SQL itself is never printed.
 */

const HEADER = /^-- (?:Data for )?Name: (.*?); Type: (.*?); Schema: (.*?); Owner: .*$/;

function objects(file) {
  const lines = readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("\n");
  const map = new Map();
  let key = "(preamble)";
  let body = [];
  const flush = () => {
    const text = body.join("\n").trim();
    if (text) map.set(key, (map.has(key) ? `${map.get(key)}\n` : "") + text);
  };
  for (let i = 0; i < lines.length; i++) {
    const match = HEADER.exec(lines[i]);
    if (match && lines[i - 1] === "--" && lines[i + 1] === "--") {
      body.pop();
      flush();
      key = `${match[2]} | ${match[3]} | ${match[1]}`;
      body = [];
      i++;
      continue;
    }
    if (/^-- Dumped (from database|by pg_dump) version/.test(lines[i])) continue;
    if (/^\\(un)?restrict /.test(lines[i])) continue;
    body.push(lines[i]);
  }
  flush();
  return map;
}

function inSchema(key, schema) {
  const [type, objectSchema, name] = key.split(" | ");
  if (objectSchema === schema) return true;
  if (type === "SCHEMA" && name === schema) return true;
  if (type === "ACL" && name === `SCHEMA ${schema}`) return true;
  if (type === "DEFAULT ACL" && name.includes(`IN SCHEMA ${schema} `)) return true;
  return false;
}

/**
 * The pg_dump objects each planned migration's operations change, from its ops.json. A baseline (a
 * migration from the empty contract) is left out: no database is migrated through it. An operation on
 * an object type not mapped here stops the comparison rather than being waved through.
 */
function plannedKeys(dir) {
  const keys = new Map();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const meta = path.join(dir, entry.name, "migration.json");
    if (!entry.isDirectory() || !existsSync(meta)) continue;
    if (JSON.parse(readFileSync(meta, "utf8")).from === null) continue;
    for (const op of JSON.parse(readFileSync(path.join(dir, entry.name, "ops.json"), "utf8"))) {
      const d = op.target?.details ?? {};
      let key;
      if (d.objectType === "column") key = `TABLE | ${d.schema} | ${d.table}`;
      else if (d.objectType === "table") key = `TABLE | ${d.schema} | ${d.name}`;
      else if (d.objectType === "index") key = `INDEX | ${d.schema} | ${d.name}`;
      else {
        console.error(`${entry.name}: schema-diff.mjs does not know which pg_dump objects a "${d.objectType}" operation changes (${op.id}). Map it in plannedKeys.`);
        process.exit(2);
      }
      keys.set(key, [...(keys.get(key) ?? []), `${entry.name}: ${op.label}`]);
    }
  }
  return keys;
}

const [beforeFile, afterFile, ...flags] = process.argv.slice(2);
let schema = null;
let planned = new Map();
let usage = !beforeFile || !afterFile;
for (let i = 0; i < flags.length; i += 2) {
  if (flags[i] === "--only" && flags[i + 1]) schema = flags[i + 1];
  else if (flags[i] === "--planned" && flags[i + 1]) planned = plannedKeys(flags[i + 1]);
  else usage = true;
}
if (usage) {
  console.error("usage: node scripts/ops/schema-diff.mjs before.sql after.sql [--only <schema>] [--planned <migrations dir>]");
  process.exit(2);
}

const before = objects(beforeFile);
const after = objects(afterFile);
const changes = [];
for (const [key, text] of after) {
  if (!before.has(key)) changes.push(["added", key]);
  else if (before.get(key) !== text) changes.push(["changed", key]);
}
for (const key of before.keys()) if (!after.has(key)) changes.push(["removed", key]);

let refused = 0;
for (const [kind, key] of changes.sort((a, b) => a[1].localeCompare(b[1]))) {
  if (planned.has(key)) {
    console.log(`  planned ${kind}: ${key} (${planned.get(key).join("; ")})`);
    continue;
  }
  const allowed = schema !== null && inSchema(key, schema);
  if (!allowed) refused++;
  console.log(`${allowed ? "  allowed" : "::error::"} ${kind}: ${key}`);
}
for (const [key, why] of planned) {
  if (changes.some(([, changed]) => changed === key)) continue;
  refused++;
  console.log(`::error:: planned, but unchanged: ${key} (${why.join("; ")})`);
}
console.log(
  `${beforeFile} → ${afterFile}: ${before.size} → ${after.size} object(s), ${changes.length} difference(s), ${refused} not allowed.`
);
process.exitCode = refused > 0 ? 1 : 0;
