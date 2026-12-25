import { readFileSync } from "node:fs";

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

const [beforeFile, afterFile, flag, schema] = process.argv.slice(2);
if (!beforeFile || !afterFile || (flag && (flag !== "--only" || !schema))) {
  console.error("usage: node scripts/ops/schema-diff.mjs before.sql after.sql [--only <schema>]");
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
  const allowed = flag === "--only" && inSchema(key, schema);
  if (!allowed) refused++;
  console.log(`${allowed ? "  allowed" : "::error::"} ${kind}: ${key}`);
}
console.log(
  `${beforeFile} → ${afterFile}: ${before.size} → ${after.size} object(s), ${changes.length} difference(s), ${refused} not allowed.`
);
process.exitCode = refused > 0 ? 1 : 0;
