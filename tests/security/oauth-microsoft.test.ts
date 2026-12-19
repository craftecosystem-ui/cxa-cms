import "../newsletter/setup";

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { SignJWT, generateKeyPair } from "jose";

import { providerConfig, verifyIdToken } from "@/lib/auth/oauth";

const saved = {
  id: process.env.MICROSOFT_CLIENT_ID,
  secret: process.env.MICROSOFT_CLIENT_SECRET,
  tenant: process.env.MICROSOFT_TENANT_ID
};

function configure(tenant: string | undefined) {
  process.env.MICROSOFT_CLIENT_ID = "client-id";
  process.env.MICROSOFT_CLIENT_SECRET = "client-secret";
  if (tenant === undefined) delete process.env.MICROSOFT_TENANT_ID;
  else process.env.MICROSOFT_TENANT_ID = tenant;
}

afterEach(() => {
  for (const [name, value] of [
    ["MICROSOFT_CLIENT_ID", saved.id],
    ["MICROSOFT_CLIENT_SECRET", saved.secret],
    ["MICROSOFT_TENANT_ID", saved.tenant]
  ] as const) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

describe("Microsoft sign-in tenant", () => {
  it("is off without a tenant", () => {
    configure(undefined);
    assert.equal(providerConfig("MICROSOFT"), null);
  });

  it("is off for the shared tenants", () => {
    for (const tenant of ["common", "organizations", "consumers"]) {
      configure(tenant);
      assert.equal(providerConfig("MICROSOFT"), null);
    }
  });

  it("pins the issuer to a directory GUID", () => {
    configure("11111111-2222-3333-4444-555555555555");
    const config = providerConfig("MICROSOFT");
    assert.deepEqual(config?.issuers, [
      "https://login.microsoftonline.com/11111111-2222-3333-4444-555555555555/v2.0"
    ]);
  });
});

describe("Microsoft id token", () => {
  const TENANT = "11111111-2222-3333-4444-555555555555";
  const OBJECT = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

  async function token(claims: Record<string, unknown>) {
    const { privateKey, publicKey } = await generateKeyPair("RS256");
    const jwt = await new SignJWT({ nonce: "n-1", ...claims })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer(`https://login.microsoftonline.com/${TENANT}/v2.0`)
      .setAudience("client-id")
      .setSubject("pairwise-sub")
      .setExpirationTime("5m")
      .sign(privateKey);
    return { jwt, publicKey };
  }

  async function verify(claims: Record<string, unknown>) {
    configure(TENANT);
    const config = providerConfig("MICROSOFT");
    assert.ok(config);
    const { jwt, publicKey } = await token(claims);
    return verifyIdToken({ config, idToken: jwt, nonce: "n-1", keys: publicKey });
  }

  it("keys the account by tenant and object id, and reads the address from preferred_username", async () => {
    const identity = await verify({
      tid: TENANT,
      oid: OBJECT,
      preferred_username: "Person@Contoso.example",
      email: "someone.else@attacker.example"
    });
    assert.equal(identity.subject, "11111111-2222-3333-4444-555555555555:aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee");
    assert.equal(identity.email, "person@contoso.example");
  });

  it("refuses a token from a different tenant", async () => {
    await assert.rejects(
      verify({ tid: "99999999-2222-3333-4444-555555555555", oid: OBJECT, preferred_username: "p@contoso.example" })
    );
  });

  it("refuses a token with no object id", async () => {
    await assert.rejects(verify({ tid: TENANT, preferred_username: "p@contoso.example" }));
  });
});
