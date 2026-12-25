/**
 * Imported for its effect, straight after `./db` (which loads .env) and before anything that opens a
 * pool: it stops the process unless it can prove it is on CI's throwaway database. A script that
 * publishes fixtures or deletes rows imports it so that it cannot touch production, even by mistake.
 *
 * Proof, all of it, failing closed:
 *   • GitHub Actions: `CI` and `GITHUB_ACTIONS` both "true";
 *   • not a production build: `NODE_ENV` is not "production";
 *   • `DATABASE_URL` parses and names the runner's own loopback address, where CI's Postgres service
 *     listens; production's database is never on the machine that runs the script.
 */
const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);

function refusal(): string | null {
  if (process.env.CI !== "true" || process.env.GITHUB_ACTIONS !== "true") return "it is not running on GitHub Actions";
  if (process.env.NODE_ENV === "production") return "NODE_ENV is production";
  let host: string;
  try {
    host = new URL(process.env.DATABASE_URL ?? "").hostname.toLowerCase();
  } catch {
    return "DATABASE_URL is missing or does not parse";
  }
  return LOOPBACK.has(host) ? null : `DATABASE_URL points at ${host || "no host"}, not the runner's own database`;
}

const reason = refusal();
if (reason) {
  console.error(`Refusing to run: this script writes fixtures and deletes rows, which only CI's throwaway database may take (${reason}).`);
  process.exit(1);
}

export {};
