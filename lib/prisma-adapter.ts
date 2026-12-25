import { createHash } from "node:crypto";
import { existsSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { rootCertificates } from "node:tls";

import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

/**
 * The database connection: Prisma 7's PostgreSQL driver adapter, configured from the SAME `DATABASE_URL`
 * the application has always used.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHY THERE IS AN ADAPTER AT ALL. From Prisma 7 the client has no query engine of its own: it compiles
 * queries in-process and hands them to a driver, and `new PrismaClient()` without one throws ("A driver
 * adapter is required"). `@prisma/adapter-pg` is node-postgres — one `pg.Pool` under the client.
 *
 * WHY THE URL IS TRANSLATED RATHER THAN PASSED THROUGH. Production's `DATABASE_URL` carries parameters
 * that were PRISMA'S OWN until Prisma 7 (docs/DEPLOYMENT.md §1.4) — `connection_limit`, `pool_timeout`,
 * `pgbouncer`, `schema` — and an `sslmode` that node-postgres reads differently. Handed to node-postgres
 * verbatim they would be ignored or, worse, reinterpreted, and the URL is a deployment secret this
 * upgrade must not need re-issued. So each one is read here and given its node-postgres meaning:
 *
 *   • `connection_limit` → the pool's `max`: ONE pool per copy of the application, of that size, as
 *     before. Absent, node-postgres's own default (10) applies.
 *   • `pool_timeout` (seconds) → `connectionTimeoutMillis`: how long a query waits for a free connection,
 *     or for a new one to open, before failing. Absent, Prisma's old default of 10 s is kept, because
 *     node-postgres's own default is to wait for ever.
 *   • `pgbouncer=true` → nothing to do, and that is the point. Prisma had to be told to stop naming its
 *     prepared statements behind a transaction pooler; the adapter names none unless it is handed a
 *     `statementNameGenerator`, and this file hands it none.
 *   • `schema` → the adapter's own `schema` option.
 *   • `sslmode=require`, `verify-full` → TLS, and the server's certificate and host name are VERIFIED
 *     against `DATABASE_TRUST`: Supabase's root CA, shipped in this file, plus Node's own CA list.
 *     `verify-ca` verifies the chain but not the host name. Node's list alone does not hold the CA
 *     Supabase's pooler presents its certificate from, which is why the root travels with the code
 *     (docs/DEPLOYMENT.md §1.4 has its fingerprint and where it came from). `disable` turns TLS off;
 *     `prefer` and `allow` mean "TLS if offered", which node-postgres cannot do, so they connect in plain
 *     text — what a local Postgres without TLS needs, and why CI's and Docker's URLs, which carry no
 *     `sslmode` at all, are untouched. Prisma's `sslaccept=accept_invalid_certs` is the explicit way to
 *     connect encrypted WITHOUT verifying, and `sslaccept=strict` forces verification.
 *
 * Everything else in the URL — host, port, user, password, database, `application_name`, `options` — is
 * node-postgres's own and goes through untouched.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * NO `server-only`: the seed, the smoke test, the leak check and the maintenance scripts build their
 * clients with this under plain Node, as `lib/db.ts` does inside the application.
 */
export function prismaAdapter(databaseUrl: string | undefined, sharedPool?: pg.Pool): PrismaPg {
  const { connectionString, pool, schema } = translateDatabaseUrl(databaseUrl);
  return new PrismaPg(sharedPool ?? { connectionString, ...pool }, schema ? { schema } : undefined);
}

/**
 * The one `pg.Pool` behind both clients while the queries move to Prisma 8: lib/db.ts builds it once and
 * hands it to the Prisma 8 client (`postgres({ pg })`) and to the Prisma 7 adapter above, so a copy of the
 * application still opens at most `connection_limit` connections. Built from the same translation, so
 * the certificate verification and the pool settings are the ones described at the top of this file.
 */
export function databasePool(databaseUrl: string | undefined): pg.Pool {
  const { connectionString, pool } = translateDatabaseUrl(databaseUrl);
  return new pg.Pool({ connectionString, ...pool });
}

/** Prisma 6's parameters that node-postgres must not see — each is translated above, or meaningless now. */
const PRISMA_ONLY_PARAMETERS = [
  "connection_limit",
  "pool_timeout",
  "connect_timeout",
  "socket_timeout",
  "pgbouncer",
  "statement_cache_size",
  "schema",
  "sslmode",
  "sslaccept",
  "sslcert",
  "sslidentity",
  "sslpassword"
] as const;

const DEFAULT_POOL_TIMEOUT_SECONDS = 10;

interface TranslatedUrl {
  connectionString: string | undefined;
  pool: {
    max?: number;
    connectionTimeoutMillis: number;
    ssl?: false | TlsOptions;
  };
  schema: string | undefined;
}

/** Exported for the adapter check in scripts/; the application only ever calls `prismaAdapter`. */
export function translateDatabaseUrl(databaseUrl: string | undefined): TranslatedUrl {
  if (!databaseUrl) {
    return { connectionString: undefined, pool: { connectionTimeoutMillis: DEFAULT_POOL_TIMEOUT_SECONDS * 1000 }, schema: undefined };
  }

  const url = new URL(databaseUrl);
  const read = (name: string) => url.searchParams.get(name) ?? undefined;
  const seconds = (value: string | undefined) => {
    if (value === undefined) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
  };

  const limit = seconds(read("connection_limit"));
  const poolTimeout = seconds(read("pool_timeout")) ?? DEFAULT_POOL_TIMEOUT_SECONDS;
  const schema = read("schema");
  const ssl = sslFor(read("sslmode"), read("sslaccept"));

  for (const name of PRISMA_ONLY_PARAMETERS) url.searchParams.delete(name);

  return {
    connectionString: url.toString(),
    pool: {
      ...(limit !== undefined && limit > 0 ? { max: Math.floor(limit) } : {}),
      connectionTimeoutMillis: poolTimeout * 1000,
      ...(ssl === undefined ? {} : { ssl })
    },
    schema
  };
}

/**
 * Supabase Root 2021 CA, from the dashboard's SSL Configuration download (prod-ca-2021.crt).
 * SHA-256 80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA,
 * valid until 2031-04-26; docs/DEPLOYMENT.md §1.4 records how it was checked.
 */
const SUPABASE_ROOT_2021_CA = [
  "-----BEGIN CERTIFICATE-----",
  "MIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL",
  "BQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l",
  "dyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh",
  "c2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow",
  "azELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD",
  "YXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug",
  "Um9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW",
  "QyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q",
  "DmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2",
  "GtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi",
  "cvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4",
  "O4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt",
  "NaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX",
  "uXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt",
  "aUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU",
  "tVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b",
  "VW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6",
  "jB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx",
  "Cea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2",
  "CMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P",
  "o/bKiIz+Fq8=",
  "-----END CERTIFICATE-----"
].join("\n");

export const DATABASE_TRUST: readonly string[] = [SUPABASE_ROOT_2021_CA, ...rootCertificates];

interface TlsOptions {
  rejectUnauthorized: boolean;
  ca?: string[];
  checkServerIdentity?: () => undefined;
}

function sslFor(sslmode: string | undefined, sslaccept: string | undefined): false | TlsOptions | undefined {
  const verify =
    sslaccept === "accept_invalid_certs" ? false : sslaccept === "strict" ? true : undefined;
  switch (sslmode) {
    case "require":
    case "verify-full":
      return verify === false ? { rejectUnauthorized: false } : verified(true);
    case "verify-ca":
      return verify === false ? { rejectUnauthorized: false } : verified(false);
    case "disable":
    case "prefer":
    case "allow":
      return false;
    default:
      return verify === undefined ? undefined : verify ? verified(true) : { rejectUnauthorized: false };
  }
}

function verified(checkHostName: boolean): TlsOptions {
  return {
    rejectUnauthorized: true,
    ca: [...DATABASE_TRUST],
    ...(checkHostName ? {} : { checkServerIdentity: () => undefined })
  };
}

/**
 * The same `DATABASE_URL`, rewritten for a tool that parses it itself: the Prisma 8 CLI (`prisma db …`,
 * through prisma.config.ts), which hands it to node-postgres's connection-string parser rather than to
 * this file's pool.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHY IT IS NEEDED. node-postgres reads `sslmode=require` as "verify against Node's CA list", and that
 * list does not hold the root Supabase's pooler chains to, so the CLI would refuse production's
 * certificate where the application accepts it. The rewrite gives the CLI exactly the decision
 * `sslFor` gives the application, in node-postgres's own words:
 *
 *   • verified (`require`, `verify-full`, `verify-ca`, `sslaccept=strict`) → `sslmode=verify-full` and
 *     `sslrootcert=` a file holding `DATABASE_TRUST`, the same roots the pool trusts. `verify-ca` becomes
 *     `verify-full`: the host name is checked too, which is stricter, never weaker.
 *   • `sslaccept=accept_invalid_certs` → `sslmode=no-verify`: encrypted, not verified, as for the pool.
 *   • `disable`, `prefer`, `allow` → `sslmode=disable`, the plain text the pool uses for them.
 *   • no TLS parameter at all → none (CI, Docker, a local database).
 *
 * Prisma's own parameters (`pgbouncer`, `connection_limit`, `schema` …) are stripped, as for the pool.
 * The trust file is written once per content to the temporary folder, under a name that carries its
 * hash, so a stale copy can never be read for a newer one.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
export function cliConnectionString(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  const ssl = sslFor(url.searchParams.get("sslmode") ?? undefined, url.searchParams.get("sslaccept") ?? undefined);

  for (const name of PRISMA_ONLY_PARAMETERS) url.searchParams.delete(name);
  url.searchParams.delete("sslrootcert");

  if (ssl === false) url.searchParams.set("sslmode", "disable");
  else if (ssl !== undefined && !ssl.rejectUnauthorized) url.searchParams.set("sslmode", "no-verify");
  else if (ssl !== undefined) {
    url.searchParams.set("sslmode", "verify-full");
    url.searchParams.set("sslrootcert", databaseTrustFile());
  }

  return url.toString();
}

/** `DATABASE_TRUST` as one PEM file, for a tool that takes its roots from a path (`sslrootcert`). */
export function databaseTrustFile(): string {
  const pem = `${DATABASE_TRUST.join("\n")}\n`;
  const hash = createHash("sha256").update(pem).digest("hex").slice(0, 16);
  const file = path.join(tmpdir(), `cxa-database-trust-${hash}.pem`);
  if (!existsSync(file)) {
    // Written beside the target and renamed into place, so a second process never reads a half-written file.
    const partial = `${file}.${process.pid}.partial`;
    writeFileSync(partial, pem);
    renameSync(partial, file);
  }
  return file;
}
