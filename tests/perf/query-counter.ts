import pg from "pg";

/**
 * Counts the SQL statements the application sends, for the query-count regression tests in this folder.
 *
 * Prisma 7 talks to Postgres through `@prisma/adapter-pg`, which is node-postgres underneath: every
 * statement — a `findMany`, each relation an `include` loads, `BEGIN` and `COMMIT` of an interactive
 * transaction — ends in `pg.Client.prototype.query`. Wrapping that one method sees all of them without the
 * application's client being built any differently from production's, which is the point: a counter that
 * needed `lib/db.ts` to be configured for it would be measuring a different client.
 *
 * Installed once, on import, and inert until `countStatements` is running. The test runner gives every test
 * FILE its own process, and the tests inside one run in sequence, so there is never a second caller.
 *
 * PRISMA 8'S CONNECTION HOUSEKEEPING IS NOT COUNTED. Its driver (`@prisma/orm-target-postgres`) sends two
 * statements of its own on a pooled client, neither of them the code under test:
 *   • `SELECT set_config($1, $2, false)`, which puts the session's DateStyle to ISO, the first time it
 *     uses a client and again after a transaction has had the client to itself; and
 *   • an empty statement, its liveness check, on a client that sat idle for a second or more.
 * Both are per connection, not per call, so counting them would make a test's number depend on which
 * pooled client it happened to get and how long that client had waited. They are still sent; they are
 * only left out of the list.
 *
 * NOR IS ITS CONTRACT-SIGNATURE CHECK. On the client's first query (`verifyContractSignature:
 * "onFirstUse"`, lib/database.ts) the runtime asks the catalogues whether `prisma.signatures` exists and
 * then reads the signature row: two statements once per process, sent before whichever counted call
 * happens to come first.
 */

type QueryArgument = string | { text?: string } | undefined;

let recording: string[] | null = null;

const SIGNATURE_TABLE_CHECK =
  /^SELECT 1\s+FROM pg_catalog\.pg_class c\s+JOIN pg_catalog\.pg_namespace n ON n\.oid = c\.relnamespace\s+WHERE n\.nspname = \$1 AND c\.relname = \$2/;
const SIGNATURE_READ = /\bFROM\s+"?prisma"?\s*\.\s*"?signatures"?/i;

function isConnectionHousekeeping(text: string): boolean {
  return (
    text.trim() === "" ||
    /^SELECT set_config\(\$1, \$2, false\)/.test(text) ||
    SIGNATURE_TABLE_CHECK.test(text) ||
    SIGNATURE_READ.test(text)
  );
}

const prototype = pg.Client.prototype as unknown as { query: (...args: unknown[]) => unknown };
const original = prototype.query;
prototype.query = function query(this: unknown, ...args: unknown[]) {
  if (recording) {
    const first = args[0] as QueryArgument;
    const text = typeof first === "string" ? first : (first?.text ?? "<unknown>");
    if (!isConnectionHousekeeping(text)) recording.push(text);
  }
  return original.apply(this, args);
};

/** Run `work` and return what it produced together with every statement it sent, in order. */
export async function countStatements<T>(work: () => Promise<T>): Promise<{ result: T; statements: string[] }> {
  if (recording) throw new Error("countStatements does not nest.");
  const statements: string[] = [];
  recording = statements;
  try {
    const result = await work();
    return { result, statements };
  } finally {
    recording = null;
  }
}

/** The statements that are not transaction control — what a reader means by "queries". */
export function dataStatements(statements: readonly string[]): string[] {
  return statements.filter((sql) => !/^\s*(BEGIN|COMMIT|ROLLBACK|SET TRANSACTION)\b/i.test(sql));
}
