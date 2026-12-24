CREATE TABLE "search_reindex_queue" (
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "queuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_reindex_queue_pkey" PRIMARY KEY ("entityType","entityId")
);

CREATE INDEX "search_reindex_queue_queuedAt_idx" ON "search_reindex_queue"("queuedAt");

ALTER TABLE "search_reindex_queue" ENABLE ROW LEVEL SECURITY;
