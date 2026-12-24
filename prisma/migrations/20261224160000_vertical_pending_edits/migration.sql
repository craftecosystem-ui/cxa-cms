-- A contributor's change to a live record, held for an editor. Purely additive.
CREATE TABLE "pending_edits" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "researchAreaId" TEXT,
    "changes" JSONB NOT NULL,
    "authorId" TEXT,
    "baseUpdatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pending_edits_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "pending_edits_researchAreaId_idx" ON "pending_edits"("researchAreaId");

CREATE UNIQUE INDEX "pending_edits_entityType_entityId_key" ON "pending_edits"("entityType", "entityId");

ALTER TABLE "pending_edits" ADD CONSTRAINT "pending_edits_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "pending_edits" ENABLE ROW LEVEL SECURITY;
