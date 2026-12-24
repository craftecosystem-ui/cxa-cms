import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import { connect as connectTcp, type Socket } from "node:net";
import { connect as connectTls, rootCertificates, type DetailedPeerCertificate, type TLSSocket } from "node:tls";

/**
 * Checks that the database's pooler still presents a certificate chain the application trusts:
 * the Supabase roots bundled in lib/prisma-adapter.ts, alongside Node's own list, exactly as
 * `DATABASE_TRUST` there. Run by the `DB certificate watch` workflow, with plain `node`: no
 * dependencies, no credentials. It opens TLS and closes; it never logs in.
 *
 *   node scripts/ops/check-db-ca.ts                 the host of $DATABASE_URL, on its port and on 5432
 *   node scripts/ops/check-db-ca.ts host:6543 ...   named hosts instead
 *
 * Exit 1, with a GitHub error annotation naming the issuer, when a chain stops verifying.
 */

const ADAPTER = new URL("../../lib/prisma-adapter.ts", import.meta.url);
const SSL_REQUEST = Buffer.from([0, 0, 0, 8, 0x04, 0xd2, 0x16, 0x2f]);
const TIMEOUT_MS = 10_000;
const ATTEMPTS = 3;
const ANCHOR_EXPIRY_WARNING_DAYS = 180;

const KNOWN_ROOTS: Record<string, string> = {
  "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA":
    "Supabase's 2021 root (prod-ca-2021.crt)",
  "5F:9B:77:95:1A:7A:A1:30:3F:9B:58:EE:A9:BF:A8:9E:35:8C:FD:C1:5F:97:86:FF:10:D4:93:0A:72:2C:9A:E2":
    "Supabase's 2025 root (prod-ca-2025.crt), which carries the same name as the 2021 root and a different key"
};

interface Target {
  label: string;
  host: string;
  port: number;
}

interface Anchor {
  cert: X509Certificate;
  bundled: string | null;
}

class Unreachable extends Error {}

function code(error: Error): string {
  return (error as NodeJS.ErrnoException).code ?? error.name;
}

function bundledRoots(): Array<{ name: string; pem: string }> {
  const source = readFileSync(ADAPTER, "utf8");
  const roots = [...source.matchAll(/const (SUPABASE_ROOT_\d{4}_CA) = (\[[\s\S]*?\])\.join\("\\n"\);/g)].flatMap(
    ([, name, lines]) => (name && lines ? [{ name, pem: (JSON.parse(lines) as string[]).join("\n") }] : [])
  );
  if (roots.length === 0) {
    throw new Error("No SUPABASE_ROOT_<year>_CA constant found in lib/prisma-adapter.ts; this check reads them from there.");
  }
  if (!/\bDATABASE_TRUST\b[^;]*\.\.\.rootCertificates/.test(source)) {
    throw new Error("lib/prisma-adapter.ts no longer builds DATABASE_TRUST from the bundled roots and Node's list; update this check to match.");
  }
  return roots;
}

function targets(argv: string[]): Target[] {
  if (argv.length > 0) {
    return argv.map((value) => {
      const [host, port] = value.split(":");
      if (!host || !port || !/^\d+$/.test(port)) throw new Error(`Expected host:port, got ${JSON.stringify(value)}.`);
      return { label: `${host}:${port}`, host, port: Number(port) };
    });
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set, and no host:port was given.");
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("DATABASE_URL does not parse as a URL.");
  }
  const port = Number(parsed.port || 5432);
  return [...new Set([port, 5432])].map((p) => ({ label: `DATABASE_URL's host, port ${p}`, host: parsed.hostname, port: p }));
}

function startTls(target: Target, trust: string[]): Promise<TLSSocket> {
  return new Promise((resolve, reject) => {
    const tcp: Socket = connectTcp({ host: target.host, port: target.port });
    const fail = (error: Error) => {
      tcp.destroy();
      reject(error);
    };
    tcp.setTimeout(TIMEOUT_MS, () => fail(new Unreachable(`no answer within ${TIMEOUT_MS / 1000} s`)));
    tcp.once("error", (error) => fail(new Unreachable(code(error))));
    tcp.once("connect", () => tcp.write(SSL_REQUEST));
    tcp.once("data", (reply: Buffer | string) => {
      const answer = typeof reply === "string" ? reply.charAt(0) : String.fromCharCode(reply[0] ?? 0);
      if (answer !== "S") {
        fail(new Error(`the server refused TLS (answered ${JSON.stringify(answer)} to SSLRequest)`));
        return;
      }
      tcp.setTimeout(0);
      const tls = connectTls({ socket: tcp, servername: target.host, ca: trust, rejectUnauthorized: false });
      tls.setTimeout(TIMEOUT_MS, () => {
        tls.destroy();
        reject(new Unreachable(`no TLS handshake within ${TIMEOUT_MS / 1000} s`));
      });
      tls.once("error", (error) => reject(new Unreachable(code(error))));
      tls.once("secureConnect", () => {
        tls.setTimeout(0);
        resolve(tls);
      });
    });
  });
}

function presentedChain(tls: TLSSocket): X509Certificate[] {
  const chain: X509Certificate[] = [];
  const seen = new Set<string>();
  let entry: DetailedPeerCertificate | undefined = tls.getPeerCertificate(true);
  while (entry?.raw && !seen.has(entry.fingerprint256)) {
    seen.add(entry.fingerprint256);
    chain.push(new X509Certificate(entry.raw));
    entry = entry.issuerCertificate;
  }
  return chain;
}

function field(dn: string, key: string): string {
  return dn.split("\n").find((line) => line.startsWith(`${key}=`))?.slice(key.length + 1) ?? "?";
}

function describe(cert: X509Certificate): string {
  const known = KNOWN_ROOTS[cert.fingerprint256];
  return `${field(cert.subject, "CN")} (to ${new Date(cert.validTo).toISOString().slice(0, 10)}${known ? `, ${known}` : ""})`;
}

function anchorFor(top: X509Certificate, anchors: Anchor[]): Anchor | undefined {
  return (
    anchors.find((anchor) => anchor.cert.fingerprint256 === top.fingerprint256) ??
    anchors.find((anchor) => top.checkIssued(anchor.cert) && top.verify(anchor.cert.publicKey))
  );
}

async function check(target: Target, trust: string[], anchors: Anchor[]): Promise<boolean> {
  let tls: TLSSocket | undefined;
  let lastError = "";
  for (let attempt = 1; attempt <= ATTEMPTS && !tls; attempt += 1) {
    try {
      tls = await startTls(target, trust);
    } catch (error) {
      if (!(error instanceof Unreachable)) {
        console.log(`::error title=Database TLS::${target.label}: ${(error as Error).message}.`);
        return false;
      }
      lastError = error.message;
      if (attempt < ATTEMPTS) await new Promise((done) => setTimeout(done, attempt * 5_000));
    }
  }
  if (!tls) {
    console.log(`::error title=Database unreachable::${target.label}: ${lastError} after ${ATTEMPTS} attempts. The certificate was not checked.`);
    return false;
  }

  const chain = presentedChain(tls);
  const authorized = tls.authorized;
  const reason = String(tls.authorizationError ?? "");
  tls.destroy();

  const top = chain.at(-1);
  if (!top) {
    console.log(`::error title=Database certificate::${target.label}: the server presented no certificate.`);
    return false;
  }
  const path = chain.map(describe).join(" <- ");
  const anchor = anchorFor(top, anchors);

  if (!authorized || !anchor) {
    const issuer = top.checkIssued(top) ? describe(top) : `${field(top.issuer, "CN")} (${field(top.issuer, "O")}), not sent by the server`;
    console.log(
      `::error title=Database certificate no longer verifies::${target.label}: the chain is issued by ${issuer}, which the application does not trust (${reason || "no trusted anchor"}). Queries through this pooler fail with a certificate error. Bundle the new root by docs/DEPLOYMENT.md §1.4; sslaccept=accept_invalid_certs on DATABASE_URL is the stopgap.`
    );
    console.log(`  presented: ${path}`);
    for (const cert of chain) console.log(`  ${field(cert.subject, "CN")}: SHA-256 ${cert.fingerprint256}, issued by ${field(cert.issuer, "CN")}`);
    return false;
  }

  const anchorName = anchor.bundled ? `${anchor.bundled}, bundled` : "a root in Node's list";
  console.log(`${target.label}: verified. ${path}; trusted through ${anchorName}.`);
  const daysLeft = Math.floor((new Date(anchor.cert.validTo).getTime() - Date.now()) / 86_400_000);
  if (daysLeft < ANCHOR_EXPIRY_WARNING_DAYS) {
    console.log(`::warning title=Database root expires soon::${field(anchor.cert.subject, "CN")} expires in ${daysLeft} days (${anchor.cert.validTo}).`);
  }
  return true;
}

const roots = bundledRoots();
const trust = [...roots.map((root) => root.pem), ...rootCertificates];
const anchors: Anchor[] = [
  ...roots.map((root) => ({ cert: new X509Certificate(root.pem), bundled: root.name })),
  ...rootCertificates.map((pem) => ({ cert: new X509Certificate(pem), bundled: null }))
];
for (const root of roots) console.log(`bundled: ${root.name}, ${describe(new X509Certificate(root.pem))}, SHA-256 ${new X509Certificate(root.pem).fingerprint256}`);

let ok = true;
for (const target of targets(process.argv.slice(2))) {
  if (!(await check(target, trust, anchors))) ok = false;
}
process.exit(ok ? 0 : 1);
