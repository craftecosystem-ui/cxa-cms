import { hasDatabase } from "../newsletter/setup";

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { db } from "@/lib/db";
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
      db.orm.public.ResearchArea.select("id").create({ slug: `${RUN}-in`, title: `${RUN} inside` }),
      db.orm.public.ResearchArea.select("id").create({ slug: `${RUN}-out`, title: `${RUN} outside` })
    ]);
    areaId = area.id;
    otherAreaId = other.id;
    await db.orm.public.ResearchAreaContributorInvite.create({ researchAreaId: areaId, email: EMAIL });
    const user = await db.orm.public.User.select("id", "email", "name").create({
      email: EMAIL,
      name: account.name,
      role: "VIEWER"
    });
    account = user;
  });

  after(async () => {
    await db.orm.public.AuditLog.where({ entityType: CONTRIBUTOR_ENTITY })
      .where((log) => log.entityId.in([areaId, otherAreaId]))
      .deleteAndCount();
    await db.orm.public.User.where({ email: EMAIL }).deleteAndCount();
    await db.orm.public.ResearchArea.where((area) => area.id.in([areaId, otherAreaId])).deleteAndCount();
  });

  it("claims the invite once, audits it, and never duplicates", async () => {
    const claimed = await db.transaction((tx) => claimVerticalInvites(tx, { actor: null }, account));
    assert.equal(claimed, 1);

    const rows = await db.orm.public.ResearchAreaContributor.where({ userId: account.id }).all();
    assert.deepEqual(rows.map((row) => row.researchAreaId), [areaId]);
    const { invitesLeft } = await db.orm.public.ResearchAreaContributorInvite.where({ email: EMAIL })
      .aggregate((invites) => ({ invitesLeft: invites.count() }));
    assert.equal(invitesLeft, 0);

    const audit = await db.orm.public.AuditLog.where({ entityType: CONTRIBUTOR_ENTITY, entityId: areaId }).all();
    assert.equal(audit.length, 1);
    assert.equal(audit[0]?.action, "PERMISSION_CHANGE");

    const again = await db.transaction((tx) => claimVerticalInvites(tx, { actor: null }, account));
    assert.equal(again, 0);
    const { grants } = await db.orm.public.ResearchAreaContributor.where({ userId: account.id })
      .aggregate((contributors) => ({ grants: contributors.count() }));
    assert.equal(grants, 1);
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
