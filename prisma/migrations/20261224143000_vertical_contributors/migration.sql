-- Vertical contributors, and the people shown on a research area.
--
-- PURELY ADDITIVE. Three new tables and one nullable column each on "posts" and "events", so every
-- existing row is untouched and it applies to a populated database with no backfill and no downtime.
-- "research_area_contributors" lets a studio user draft and edit one research area's projects,
-- publications, news and events; "research_area_contributor_invites" holds the same grant for an email
-- that has not signed in yet, claimed at the first sign-in; "research_area_members" lists the people a
-- research area's public page shows.

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "researchAreaId" TEXT;

-- AlterTable
ALTER TABLE "events" ADD COLUMN     "researchAreaId" TEXT;

-- CreateTable
CREATE TABLE "research_area_members" (
    "researchAreaId" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "role" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "research_area_members_pkey" PRIMARY KEY ("researchAreaId","personId")
);

-- CreateTable
CREATE TABLE "research_area_contributors" (
    "id" TEXT NOT NULL,
    "researchAreaId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "addedById" TEXT,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "research_area_contributors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "research_area_contributor_invites" (
    "id" TEXT NOT NULL,
    "researchAreaId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "addedById" TEXT,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "research_area_contributor_invites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "research_area_members_researchAreaId_position_idx" ON "research_area_members"("researchAreaId", "position");

-- CreateIndex
CREATE INDEX "research_area_members_personId_idx" ON "research_area_members"("personId");

-- CreateIndex
CREATE INDEX "research_area_contributors_userId_idx" ON "research_area_contributors"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "research_area_contributors_researchAreaId_userId_key" ON "research_area_contributors"("researchAreaId", "userId");

-- CreateIndex
CREATE INDEX "research_area_contributor_invites_email_idx" ON "research_area_contributor_invites"("email");

-- CreateIndex
CREATE UNIQUE INDEX "research_area_contributor_invites_researchAreaId_email_key" ON "research_area_contributor_invites"("researchAreaId", "email");

-- CreateIndex
CREATE INDEX "posts_researchAreaId_idx" ON "posts"("researchAreaId");

-- CreateIndex
CREATE INDEX "events_researchAreaId_idx" ON "events"("researchAreaId");

-- AddForeignKey
ALTER TABLE "research_area_members" ADD CONSTRAINT "research_area_members_researchAreaId_fkey" FOREIGN KEY ("researchAreaId") REFERENCES "research_areas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_area_members" ADD CONSTRAINT "research_area_members_personId_fkey" FOREIGN KEY ("personId") REFERENCES "people"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_area_contributors" ADD CONSTRAINT "research_area_contributors_researchAreaId_fkey" FOREIGN KEY ("researchAreaId") REFERENCES "research_areas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_area_contributors" ADD CONSTRAINT "research_area_contributors_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_area_contributors" ADD CONSTRAINT "research_area_contributors_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_area_contributor_invites" ADD CONSTRAINT "research_area_contributor_invites_researchAreaId_fkey" FOREIGN KEY ("researchAreaId") REFERENCES "research_areas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_area_contributor_invites" ADD CONSTRAINT "research_area_contributor_invites_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_researchAreaId_fkey" FOREIGN KEY ("researchAreaId") REFERENCES "research_areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_researchAreaId_fkey" FOREIGN KEY ("researchAreaId") REFERENCES "research_areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "research_area_members" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "research_area_contributors" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "research_area_contributor_invites" ENABLE ROW LEVEL SECURITY;
