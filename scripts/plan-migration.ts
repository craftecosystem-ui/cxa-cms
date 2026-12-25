import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Plans the Prisma 8 migration that takes a database from the last planned contract to the one
 * prisma/contract.prisma describes now (docs/DEPLOYMENT.md §1.3, "A schema change").
 *
 *   npm run prisma:plan -- <name> [any other `prisma migration plan` option]
 *
 * Emits the contract, then runs `prisma migration plan --from <head> --name <name>`, where the head is
 * the end contract of the newest planned migration under migrations/app. `prisma migration plan` has to
 * be told where to start (MIGRATION.PLAN_ORIGIN_UNKNOWN): this repository keeps no `db` ref, because
 * the deploy step, CI and the rehearsal never advance one, and a ref a developer's machine advanced
 * would be the wrong origin for everybody else.
 *
 * THE PLANNED MIGRATIONS MUST FORM ONE LINE. Two branches that each plan from the same contract would
 * merge into a graph with two edges out of one node, and `prisma db migrate` could reach only one of
 * their ends. So this refuses when two migrations start from the same contract, and names them: plan
 * the later one again, from the other's end, after merging. It refuses as well when the line does not
 * start at a baseline, or when it does not reach every migration on disk.
 */

interface Planned {
  name: string;
  from: string | null;
  to: string;
}

function fail(message: string): never {
  console.error(`\n${message}`);
  process.exit(1);
}

function planned(dir: string): Planned[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(path.join(dir, entry.name, "migration.json")))
    .map((entry) => {
      const meta = JSON.parse(readFileSync(path.join(dir, entry.name, "migration.json"), "utf8")) as Omit<Planned, "name">;
      return { name: entry.name, from: meta.from, to: meta.to };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The end contract of the line of planned migrations, from the baseline to the newest. */
function head(migrations: readonly Planned[]): string {
  const baselines = migrations.filter((migration) => migration.from === null);
  const baseline = baselines[0];
  if (baselines.length !== 1 || !baseline) {
    fail(`migrations/app holds ${baselines.length} baselines (${baselines.map((m) => m.name).join(", ") || "none"}); it needs exactly one.`);
  }
  const bySource = new Map<string, Planned[]>();
  for (const migration of migrations) {
    if (migration.from === null) continue;
    bySource.set(migration.from, [...(bySource.get(migration.from) ?? []), migration]);
  }
  for (const [from, forks] of bySource) {
    if (forks.length > 1) {
      fail(
        `${forks.map((m) => m.name).join(" and ")} both start at contract ${from.slice(0, 8)}: two branches planned ` +
          "from the same place. Delete the later one and plan it again with this script, so it starts where the other ends."
      );
    }
  }
  let at = baseline;
  const seen = new Set([at.name]);
  for (let next = bySource.get(at.to)?.[0]; next; next = bySource.get(at.to)?.[0]) {
    at = next;
    seen.add(at.name);
  }
  const stray = migrations.filter((migration) => !seen.has(migration.name));
  if (stray.length > 0) {
    fail(`${stray.map((m) => m.name).join(", ")} start(s) from a contract no other planned migration ends at.`);
  }
  return at.to;
}

function run(args: readonly string[]): void {
  console.log(`\n▶ prisma ${args.join(" ")}`);
  const result = spawnSync("npx", ["--no-install", "prisma", ...args], {
    stdio: "inherit",
    shell: process.platform === "win32"
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const [name, ...rest] = process.argv.slice(2);
if (!name || name.startsWith("-")) fail("usage: npm run prisma:plan -- <name> [prisma migration plan options]");

const from = head(planned(path.join(process.cwd(), "migrations", "app")));
run(["contract", "emit"]);
run(["migration", "plan", "--from", from, "--name", name, ...rest]);
