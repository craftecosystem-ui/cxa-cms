-- The language a newsletter subscriber signed up in, so the messages about their own subscription and
-- the pages their links open are in that language (docs/ARCHITECTURE.md §8).
--
-- PURELY ADDITIVE. One column on "newsletter_subscribers" with a default of 'en', the language every
-- message was written in before this migration, so every existing row keeps receiving exactly the
-- English it did. Nothing is renamed, dropped or rewritten, so it applies to a populated database with
-- no backfill and no downtime.

-- AlterTable
ALTER TABLE "newsletter_subscribers" ADD COLUMN "locale" VARCHAR(8) NOT NULL DEFAULT 'en';
