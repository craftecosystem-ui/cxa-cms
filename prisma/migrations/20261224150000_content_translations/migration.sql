CREATE TYPE "TranslationKind" AS ENUM ('TEXT', 'DOC');

CREATE TABLE "content_translations" (
    "id" TEXT NOT NULL,
    "locale" VARCHAR(8) NOT NULL,
    "kind" "TranslationKind" NOT NULL,
    "sourceHash" VARCHAR(64) NOT NULL,
    "source" TEXT NOT NULL,
    "text" TEXT,
    "doc" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_translations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "content_translations_locale_sourceHash_key" ON "content_translations"("locale", "sourceHash");

ALTER TABLE "content_translations" ENABLE ROW LEVEL SECURITY;
