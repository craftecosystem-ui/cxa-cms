/**
 * Fails CI when the server logged a database-client error while smoke and the leak check drove it.
 *
 * Smoke asserts on statuses and bodies. A query that throws on a screen it opens without asserting much,
 * or that throws and is caught into a friendly 500 or an empty list, leaves its only trace in the server
 * log, and a typecheck cannot see it: Prisma 8 refuses some queries only at run time (`ORM.*` for an
 * argument it will not take, `RUNTIME.*` for a transaction or a row count that went wrong, `CONTRACT.*`
 * for a database that does not match the contract, `SqlQueryError` and `SqlConnectionError` from the
 * driver). Prisma 7's `PrismaClient…Error`s are caught too while it is still installed.
 *
 * THE ALLOWLIST (scripts/server-errors-allowed.txt) is for errors smoke provokes ON PURPOSE, one per line:
 *
 *     <the smoke check that provokes it> | <a regular expression the line matches>
 *
 * Keep it short. An entry whose error did not appear is reported as a warning, so an allowance does not
 * outlive the check that needed it.
 *
 * Other lines that name an error (`Error:`, Next's `⨯`) are printed as warnings, not failures: the app
 * logs refusals it handled, and those are not bugs.
 *
 * Usage: `npx tsx scripts/server-errors.ts /tmp/next.log`
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const FAILING = /RUNTIME\.[A-Z_]+|ORM\.[A-Z_]+|CONTRACT\.[A-Z_]+|SqlQueryError|SqlConnectionError|PrismaClient[A-Za-z]*Error/;
const NOTED = /Error:|⨯/;
const ALLOWLIST = path.join(import.meta.dirname, "server-errors-allowed.txt");

interface Allowance {
  check: string;
  pattern: RegExp;
  used: number;
}

function annotation(kind: "error" | "warning", title: string, text: string): string {
  const escaped = text.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
  return `::${kind} title=${title}::${escaped}`;
}

function readAllowlist(): Allowance[] {
  if (!existsSync(ALLOWLIST)) return [];
  return readFileSync(ALLOWLIST, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"))
    .map((line) => {
      const bar = line.indexOf(" | ");
      if (bar < 0) throw new Error(`${ALLOWLIST}: "${line}" is not "<check> | <pattern>".`);
      return { check: line.slice(0, bar).trim(), pattern: new RegExp(line.slice(bar + 3).trim()), used: 0 };
    });
}

function main(): void {
  const logPath = process.argv[2];
  if (!logPath) throw new Error("Name the server log: npx tsx scripts/server-errors.ts /tmp/next.log");
  if (!existsSync(logPath)) {
    console.log(annotation("error", "Server log missing", `${logPath} does not exist, so nothing the server logged was checked.`));
    process.exitCode = 1;
    return;
  }

  const lines = readFileSync(logPath, "utf8").split(/\r?\n/);
  if (lines.filter((line) => line.trim().length > 0).length === 0) {
    console.log(annotation("error", "Server log empty", `${logPath} is empty, so nothing the server logged was checked.`));
    process.exitCode = 1;
    return;
  }

  const allowances = readAllowlist();
  const failing: string[] = [];
  let noted = 0;
  for (const line of lines) {
    if (FAILING.test(line)) {
      const allowed = allowances.find((entry) => entry.pattern.test(line));
      if (allowed) allowed.used++;
      else failing.push(line);
    } else if (NOTED.test(line)) {
      noted++;
      if (noted <= 40) console.log(annotation("warning", "Server logged an error", line));
    }
  }

  for (const entry of allowances) {
    if (entry.used === 0) console.log(annotation("warning", "Unused allowance", `${entry.check}: ${entry.pattern.source} did not appear in this run.`));
  }

  console.log(`Server log: ${lines.length} lines, ${failing.length} database-client error line(s), ${noted} other error line(s), ${allowances.length} allowance(s).`);
  if (failing.length === 0) return;
  for (const line of failing.slice(0, 60)) console.log(annotation("error", "Database-client error in the server log", line));
  process.exitCode = 1;
}

main();
