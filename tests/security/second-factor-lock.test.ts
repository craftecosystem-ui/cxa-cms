import "../newsletter/setup";

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { secondFactorLocked } from "@/lib/auth/second-factor-lock";

const NOW = new Date("2026-12-19T10:00:00.000Z");

describe("second-factor account lock", () => {
  it("allows nine failures in the window", async () => {
    assert.equal(await secondFactorLocked("u1", NOW, async () => 9), false);
  });

  it("locks at ten failures in the window", async () => {
    assert.equal(await secondFactorLocked("u1", NOW, async () => 10), true);
  });

  it("counts from fifteen minutes before now, for the account asked about", async () => {
    let seen: { userId: string; since: Date } | null = null;
    await secondFactorLocked("u7", NOW, async (userId, since) => {
      seen = { userId, since };
      return 0;
    });
    assert.deepEqual(seen, { userId: "u7", since: new Date("2026-12-19T09:45:00.000Z") });
  });
});
