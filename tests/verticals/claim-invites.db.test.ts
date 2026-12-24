import { hasDatabase } from "../newsletter/setup";

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { prisma } from "@/lib/db";
import { canPublish, canWriteVerticalRecord } from "@/lib/permissions";
import { CONTRIBUTOR_ENTITY, claimVerticalInvites } from "@/lib/verticals";

const LOCAL = /@(127\.0\.0\.1|localhost|\[::1\]|postgres)(:\d+)?\//.test(process.env.DATABASE_URL ?? "");
const skip = !hasDatabase ? "no DATABASE_URL" : !LOCAL ? "DATABASE_URL is not a local database" : false;

const RUN = `vertical-${Date.now()}`;
const EMAIL = `${RUN}@cxa.local`;

describe("a pending vertical invite becomes a contributor row at the first account", { skip }, () => {
  let areaId = "";
  let otherAreaId = "";
  let account = { id: "", email: EMAIL, name: "Invited Contributor" };

  before(async () => {
    const [area, other] = await Promise.all([
      prisma.researchArea.create({ data: { slug: `${RUN}-in`, title: `${RUN} inside` }, select: { id: true } }),
      prisma.researchArea.create({ data: { slug: `${RUN}-out`, title: `${RUN} outside` }, select: { id: true } })
    ]);
    areaId = area.id;
    otherAreaId = other.id;
    await prisma.researchAreaContributorInvite.create({ data: { researchAreaId: areaId, email: EMAIL } });
    const user = await prisma.user.create({
      data: { email: EMAIL, name: account.name, role: "VIEWER" },
      select: { id: true, email: true, name: true }
    });
    account = user;
  });

  after(async () => {
    await prisma.auditLog.deleteMany({ where: { entityType: CONTRIBUTOR_ENTITY, entityId: { in: [areaId, otherAreaId] } } });
    await prisma.user.deleteMany({ where: { email: EMAIL } });
    await prisma.researchArea.deleteMany({ where: { id: { in: [areaId, otherAreaId] } } });
  });

  it("claims the invite once, audits it, and never duplicates", async () => {
    const claimed = await prisma.$transaction((tx) => claimVerticalInvites(tx, { actor: null }, account));
    assert.equal(claimed, 1);

    const rows = await prisma.researchAreaContributor.findMany({ where: { userId: account.id } });
    assert.deepEqual(rows.map((row) => row.researchAreaId), [areaId]);
    assert.equal(await prisma.researchAreaContributorInvite.count({ where: { email: EMAIL } }), 0);

    const audit = await prisma.auditLog.findMany({ where: { entityType: CONTRIBUTOR_ENTITY, entityId: areaId } });
    assert.equal(audit.length, 1);
    assert.equal(audit[0]?.action, "PERMISSION_CHANGE");

    const again = await prisma.$transaction((tx) => claimVerticalInvites(tx, { actor: null }, account));
    assert.equal(again, 0);
    assert.equal(await prisma.researchAreaContributor.count({ where: { userId: account.id } }), 1);
  });

  it("the grant widens a viewer inside its area only, and never to publishing", () => {
    const subject = { id: account.id, role: "VIEWER" as const, verticalAreaIds: [areaId] };
    assert.equal(canWriteVerticalRecord(subject, "project", { researchAreaId: areaId }), true);
    assert.equal(canWriteVerticalRecord(subject, "project", { researchAreaId: otherAreaId }), false);
    assert.equal(canWriteVerticalRecord(subject, "project", { researchAreaId: areaId }, otherAreaId), false);
    assert.equal(canWriteVerticalRecord(subject, "post", null, null), false);
    assert.equal(canPublish(subject), false);
  });
});
