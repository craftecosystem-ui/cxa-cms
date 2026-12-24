-- The design a newsletter issue is sent in, and that design's own fields.
--
-- PURELY ADDITIVE. One new enum and two new columns on "newsletter_issues". The enum's default is
-- 'CLASSIC', the layout every issue was sent in before this migration, so every existing row (drafts,
-- scheduled issues and the record of what was sent) keeps rendering exactly as it did. Nothing is renamed,
-- dropped or rewritten, so it applies to a populated database with no backfill and no downtime.
--
-- ⚠ Written by hand rather than taken from `prisma migrate diff`, which also proposes dropping
-- "search_documents_title_trgm_idx" (see 20260814120000_restore_search_title_trgm_index).

-- CreateEnum
CREATE TYPE "NewsletterTemplate" AS ENUM ('CLASSIC', 'DISPATCH', 'FIELD_NOTES', 'SPOTLIGHT', 'INVITATION', 'RESEARCH', 'ANNOUNCEMENT');

-- AlterTable
ALTER TABLE "newsletter_issues" ADD COLUMN     "template" "NewsletterTemplate" NOT NULL DEFAULT 'CLASSIC',
ADD COLUMN     "templateData" JSONB;
