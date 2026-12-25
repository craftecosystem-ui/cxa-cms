-- Row-level security on every table in schema public, as production has had since 2026-10-14, when
-- Supabase's Data API was shut: RLS on every table with no policy (deny all to anon and authenticated),
-- and the `enable_rls_on_new_tables` event trigger for every table created since (docs/OPERATIONS.md §5).
--
-- Production already has all of this, so there this changes nothing; CI's handover rehearsal proves it
-- against a copy of production's structure. A database without that trigger (CI's, a fresh container's)
-- had it only on the tables whose own migrations enabled it, and Prisma 8, which compares the flag with
-- the contract (`@@rls` on every model, prisma/contract.prisma), would refuse to sign it.
--
-- The role the site connects as owns these tables, so row-level security does not apply to it.
DO $$
DECLARE t regclass;
BEGIN
  FOR t IN
    SELECT c.oid::regclass
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity
       AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e')
  LOOP
    EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
