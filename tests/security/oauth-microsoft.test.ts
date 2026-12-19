import "../newsletter/setup";

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { providerConfig } from "@/lib/auth/oauth";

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
