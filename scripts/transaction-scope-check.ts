import fs from "node:fs";
import path from "node:path";

import ts from "typescript";

/**
 * transaction-scope-check: every query inside a transaction goes through that transaction.
 *
 *   npm run transaction-scope-check                      # app, lib, scripts, prisma, tests
 *   npx tsx scripts/transaction-scope-check.ts <files…>  # only these
 *
 * Prisma 8 hands a transaction's callback its own client, `tx`, and nothing stops the callback from
 * reaching past it for the application's `db`. A query sent on `db` from inside the callback runs on
 * ANOTHER pooled connection, outside the transaction: it does not see the transaction's own writes, it
 * is not rolled back with them, and if the transaction holds a lock that query needs, the two wait on
 * each other until the transaction times out. A typecheck cannot see any of it, because `db` and `tx`
 * have the same type (`DbClient`).
 *
 * What it reports, with file and line:
 *
 *  1. `db.<anything>` (except `db.raw` and `db.sql`, which build a statement without sending it) or
 *     `prisma.<anything>` inside:
 *     - a callback passed to `.transaction(...)`, `.$transaction(...)` or `mutateWithHistory(...)`;
 *     - a function with a parameter named `tx`, or typed `TxClient`, `DbClient`, `DbTransaction` or
 *       `TransactionClient`, which is handed a client and must use it, not `db`. A parameter that
 *       DEFAULTS to `db` (`client: DbClient = db`) is how such a function is called outside a
 *       transaction, and is not reported.
 *  2. `Promise.all(...)` (or `allSettled`) over that transaction client inside such a function. One
 *     transaction is one connection, and node-postgres queues what is sent on it; statements sent
 *     "in parallel" on `tx` run one after another anyway, and if one fails the others are still in
 *     flight on a connection that is about to roll back. Await them in order.
 *
 * It reads the source with the TypeScript parser, not a regular expression, so a `db.` in a comment or
 * a string is not reported, and a function nested inside a transaction callback is checked with it. It
 * does not follow a call into another function: a helper that uses `db`, called from a transaction, is
 * reported only if the helper itself takes a client. Exits 1 on any finding.
 */

const root = process.cwd();
const listed = process.argv.slice(2);

function walk(dir: string, out: string[]): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".d.ts")) out.push(full);
  }
  return out;
}

const files =
  listed.length > 0
    ? listed.map((file) => path.resolve(root, file))
    : ["app", "lib", "scripts", "prisma", "tests"].flatMap((dir) =>
        fs.existsSync(path.join(root, dir)) ? walk(path.join(root, dir), []) : []
      );

const TX_TYPES = /\b(TxClient|DbClient|DbTransaction|TransactionClient)\b/;
/** Members of `db` that build a statement without sending it. */
const STATIC_MEMBERS = new Set(["raw", "sql"]);
const findings: string[] = [];

type FunctionNode = ts.FunctionDeclaration | ts.FunctionExpression | ts.ArrowFunction | ts.MethodDeclaration;

function isFunctionNode(node: ts.Node): node is FunctionNode {
  return ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node) || ts.isMethodDeclaration(node);
}

function isTransactionCallback(fn: FunctionNode): boolean {
  const call = fn.parent;
  if (!call || !ts.isCallExpression(call) || !call.arguments.some((argument) => argument === fn)) return false;
  const callee = call.expression;
  if (ts.isPropertyAccessExpression(callee) && (callee.name.text === "transaction" || callee.name.text === "$transaction")) {
    return true;
  }
  return ts.isIdentifier(callee) && callee.text === "mutateWithHistory";
}

function isTxType(type: ts.TypeNode | undefined, sourceFile: ts.SourceFile): boolean {
  return type !== undefined && !ts.isFunctionTypeNode(type) && TX_TYPES.test(type.getText(sourceFile));
}

function hasTxParameter(fn: FunctionNode, sourceFile: ts.SourceFile): boolean {
  return fn.parameters.some(
    (parameter) => isTxType(parameter.type, sourceFile) || (ts.isIdentifier(parameter.name) && parameter.name.text === "tx")
  );
}

function txNames(fn: FunctionNode, sourceFile: ts.SourceFile): Set<string> {
  const names = new Set<string>();
  for (const parameter of fn.parameters) {
    if (!ts.isIdentifier(parameter.name)) continue;
    if (isTxType(parameter.type, sourceFile) || parameter.name.text === "tx" || isTransactionCallback(fn)) {
      names.add(parameter.name.text);
    }
  }
  return names;
}

function at(sourceFile: ts.SourceFile, node: ts.Node): string {
  const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
  return `${path.relative(root, sourceFile.fileName).replaceAll("\\", "/")}:${line + 1}`;
}

function usesAny(node: ts.Node, names: ReadonlySet<string>): boolean {
  let found = false;
  const visit = (child: ts.Node): void => {
    if (found) return;
    if (ts.isIdentifier(child) && names.has(child.text)) found = true;
    else ts.forEachChild(child, visit);
  };
  visit(node);
  return found;
}

function scanBody(fn: FunctionNode, sourceFile: ts.SourceFile, scope: string): void {
  const names = txNames(fn, sourceFile);
  const visit = (node: ts.Node): void => {
    if (ts.isParameter(node)) return;
    if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression)) {
      const base = node.expression.text;
      if ((base === "db" && !STATIC_MEMBERS.has(node.name.text)) || base === "prisma") {
        findings.push(`${at(sourceFile, node)}  ${base}.${node.name.text} inside ${scope}`);
      }
    }
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      ts.isIdentifier(node.expression.expression) &&
      node.expression.expression.text === "Promise" &&
      /^all/.test(node.expression.name.text) &&
      names.size > 0 &&
      node.arguments.some((argument) => usesAny(argument, names))
    ) {
      findings.push(`${at(sourceFile, node)}  Promise.${node.expression.name.text} over ${[...names].join("/")} inside ${scope}`);
    }
    ts.forEachChild(node, visit);
  };
  if (fn.body) visit(fn.body);
}

for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  const sourceFile = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );
  const visit = (node: ts.Node): void => {
    if (isFunctionNode(node)) {
      if (isTransactionCallback(node)) {
        scanBody(node, sourceFile, `a transaction callback (${at(sourceFile, node)})`);
        return;
      }
      if (hasTxParameter(node, sourceFile)) {
        const name = node.name && ts.isIdentifier(node.name) ? node.name.text : "a function";
        scanBody(node, sourceFile, `${name}, which takes a transaction (${at(sourceFile, node)})`);
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
}

for (const finding of findings) console.log(finding);
console.log(`transaction-scope-check — ${files.length} files`);
if (findings.length > 0) {
  console.log(`FAIL — ${findings.length} quer${findings.length === 1 ? "y reaches" : "ies reach"} past a transaction's client.`);
  process.exitCode = 1;
} else {
  console.log("PASS — every query inside a transaction goes through that transaction's client.");
}
