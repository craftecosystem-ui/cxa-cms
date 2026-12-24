-- The pictures each newsletter issue's email carried.
--
-- PURELY ADDITIVE. One new column on "newsletter_issues", an empty list by default, so every existing
-- row is untouched and it applies to a populated database with no backfill and no downtime. The drain
-- fills it as it renders the copy it sends (lib/newsletter/drain.ts), and /newsletter/media serves any
-- picture listed for a scheduled, sending or sent issue that is not deleted
-- (lib/newsletter/email-media-access.ts).

-- AlterTable
ALTER TABLE "newsletter_issues" ADD COLUMN     "emailMediaIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
