import { hasDatabase } from "../newsletter/setup";

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { prisma } from "@/lib/db";
import { attemptSecondFactor, secondFactorLocked } from "@/lib/auth/second-factor-lock";

const LOCAL = /@(127\.0\.0\.1|localhost|\[::1\]|postgres)(:\d+)?\//.test(process.env.DATABASE_URL ?? "");
const skip = !hasDatabase ? "no DATABASE_URL" : !LOCAL ? "DATABASE_URL is not a local database" : false;

const RUN = `sf-${Date.now()}`;
const ids: string[] = [];

function failureRow(userId: string, email: string) {
  return {
    action: "LOGIN_FAILED" as const,
    entityType: "User",
    entityId: userId,
    entityLabel: email,
    after: { email, reason: "second-factor" }
  };
}

describe("the per-account second-factor limit against a real database", { skip }, () => {
  let target: { id: string; email: string };
  let other: { id: string; email: string };
  let parallel: { id: string; email: string };

  async function fail(user: { id: string; email: string }, times: number) {
    for (let i = 0; i < times; i += 1) {
      const outcome = await attemptSecondFactor(
        user.id,
        { actor: { id: user.id, email: user.email }, ipAddress: "198.51.100.7" },
        failureRow(user.id, user.email),
        async () => false
      );
      assert.equal(outcome, "failed");
    }
  }

  before(async () => {
    target = await prisma.user.create({
      data: { email: `${RUN}-target@cxa.example.org`, name: "Target", role: "EDITOR" },
      select: { id: true, email: true }
    });
    other = await prisma.user.create({
      data: { email: `${RUN}-other@cxa.example.org`, name: "Other", role: "EDITOR" },
      select: { id: true, email: true }
    });
    parallel = await prisma.user.create({
      data: { email: `${RUN}-parallel@cxa.example.org`, name: "Parallel", role: "EDITOR" },
      select: { id: true, email: true }
    });
    ids.push(target.id, other.id, parallel.id);
  });

  after(async () => {
    await prisma.auditLog.deleteMany({ where: { entityId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  });

  it("locks one account after ten recorded failures, and only that account", async () => {
    await fail(target, 10);
    assert.equal(await secondFactorLocked(target.id), true);
    assert.equal(await secondFactorLocked(other.id), false);

    let verifyCalls = 0;
    const outcome = await attemptSecondFactor(
      target.id,
      { actor: { id: target.id, email: target.email } },
      failureRow(target.id, target.email),
      async () => {
        verifyCalls += 1;
        return true;
      }
    );
    assert.equal(outcome, "locked");
    assert.equal(verifyCalls, 0);
  });

  it("lets a correct code through for the other account", async () => {
    const outcome = await attemptSecondFactor(
      other.id,
      { actor: { id: other.id, email: other.email } },
      failureRow(other.id, other.email),
      async () => true
    );
    assert.equal(outcome, "verified");
  });

  it("cannot be outrun by twenty attempts started together", async () => {
    let verifyCalls = 0;
    const outcomes = await Promise.all(
      Array.from({ length: 20 }, () =>
        attemptSecondFactor(
          parallel.id,
          { actor: { id: parallel.id, email: parallel.email }, ipAddress: "198.51.100.8" },
          failureRow(parallel.id, parallel.email),
          async () => {
            verifyCalls += 1;
            return false;
          }
        )
      )
    );
    assert.equal(verifyCalls, 10);
    assert.equal(outcomes.filter((outcome) => outcome === "failed").length, 10);
    assert.equal(outcomes.filter((outcome) => outcome === "locked").length, 10);
  });

  it("forgets failures older than fifteen minutes", async () => {
    await prisma.auditLog.updateMany({
      where: { entityId: target.id },
      data: { createdAt: new Date(Date.now() - 16 * 60_000) }
    });
    assert.equal(await secondFactorLocked(target.id), false);
  });
});
