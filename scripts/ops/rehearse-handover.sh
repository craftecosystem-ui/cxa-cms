#!/usr/bin/env bash
# The Prisma 7 → Prisma 8 migration handover, rehearsed on a throwaway copy of production's STRUCTURE.
# Run by CI's `rehearse-handover` job (.github/workflows/ci.yml), one phase per step:
#
#   rehearse-handover.sh dump      read production's structure (needs PROD_DATABASE_URL; read-only)
#   rehearse-handover.sh restore   rebuild it in the job's own Postgres 17
#   rehearse-handover.sh migrate7  apply this release's Prisma 7 migrations, the last one on its own
#   (the job seeds the copy and backs it up here, as ops-prisma8-handover.yml backs production up)
#   rehearse-handover.sh gate      the deploy step must refuse to sign without that backup
#   rehearse-handover.sh handover  run the production sequence on it and check everything it must keep
#   (the job builds and smoke-tests the release against the signed copy here)
#   rehearse-handover.sh rollback  the way back: the copy must be exactly as Prisma 7 left it
#   rehearse-handover.sh previous  after the previous release has run on it again: still exactly that
#
# ══════════════════════════════════════════════════════════════════════════════════════════════
# NO VISITOR DATA LEAVES PRODUCTION, AND NOTHING IS WRITTEN TO IT. `dump` takes `pg_dump --schema-only`
# of schema `public` (tables, indexes — the full-text and trigram ones included — functions, triggers,
# row-level security and its policies, grants), the rows of `_prisma_migrations` and nothing else, plus
# the extensions, the event triggers that are not Supabase's own, and the default privileges of the
# role the site connects as, read from the catalogues. pg_dump reads in a READ ONLY transaction. The
# files stay on the runner: nothing is uploaded and no SQL is printed, only names and counts. The
# repository is public and so is this log.
#
# THE COPY CONNECTS AS A ROLE LIKE SUPABASE'S `postgres`: `deployer` is not a superuser, owns what it
# restores, and is what the CLI and the application use, so row-level security and grants behave as they
# do in production. `anon`, `authenticated` and `service_role` exist, as on Supabase.
#
# THE SEQUENCE IS PRODUCTION'S: `prisma7 migrate deploy` (this release's Prisma 7 migrations), the
# backup, then scripts/ops/migrate-database.ts, which signs at the baseline contract and applies Prisma
# 8's planned migrations from there. On the way it checks:
#   • the copy matches production (policies, indexes, row-level security, grants of schema public);
#   • the row-level-security migration changes nothing on production's structure;
#   • the deploy step refuses to sign without this run's verified backup, and in a Vercel build;
#   • signing at the baseline contract adds schema `prisma` and nothing else;
#   • backing out (DROP SCHEMA prisma) returns the database exactly to its state before signing;
#   • the deploy script's whole effect is the new schema `prisma` and exactly the objects the planned
#     migrations name (their ops.json), each of which it changed; it applied every planned migration,
#     in order, after signing; and its second run changes nothing;
#   • every policy, index, extension and event trigger the release's migrations left is still there;
#   • `anon`, `authenticated` and PUBLIC have no privilege on schema `prisma` or anything in it, every
#     table there has row-level security, and `deployer` still reads and writes it;
#   • the roll-back refuses to drop a value written into a planned migration's column since the
#     handover unless `--discard` counts it, and changes nothing when it refuses;
#   • after scripts/ops/roll-back-handover.ts (the planned migrations taken back, schema `prisma`
#     dropped) the database is exactly as Prisma 7 left it — every object, catalogue line and default
#     privilege, and `_prisma_migrations` row for row — and stays so when the previous release migrates
#     and runs on it again.
# ══════════════════════════════════════════════════════════════════════════════════════════════
set -euo pipefail

phase="${1:?usage: rehearse-handover.sh dump|restore|migrate7|gate|handover|rollback|previous}"
W="${RUNNER_TEMP:?RUNNER_TEMP is not set}/rehearsal"
IMAGE="postgres:17"
LOCAL_SUPER="postgresql://postgres:postgres@127.0.0.1:5432/rehearsal"
LOCAL_DEPLOYER="postgresql://deployer:deployer@127.0.0.1:5432/rehearsal"
RLS_MIGRATION="20261225090000_row_level_security_everywhere"
mkdir -p "$W"

pgtool() {
  docker run --rm --network host -v "$W:/work" -w /work "$IMAGE" "$@"
}

fail() {
  echo "::error title=Handover rehearsal::$*"
  exit 1
}

# The catalogue lines two databases are compared on: policies, indexes, row-level security and the
# grants of every schema but `prisma` (and Postgres's own). Owner-independent, so production's and
# the copy's lines match.
CATALOGUE_SQL="
SELECT line FROM (
  SELECT format('policy | %s.%s | %s | %s | %s | %s | %s | %s', schemaname, tablename, policyname, permissive,
                array_to_string(roles, ','), cmd, coalesce(qual, ''), coalesce(with_check, '')) AS line
    FROM pg_policies WHERE schemaname = ANY(:'schemas'::text[])
  UNION ALL
  SELECT format('index | %s.%s | %s', schemaname, indexname, indexdef)
    FROM pg_indexes WHERE schemaname = ANY(:'schemas'::text[])
  UNION ALL
  SELECT format('rls | %s.%s | %s | %s', n.nspname, c.relname, c.relrowsecurity::text, c.relforcerowsecurity::text)
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE c.relkind IN ('r', 'p') AND n.nspname = ANY(:'schemas'::text[])
  UNION ALL
  SELECT format('grant | %s.%s | %s | %s', n.nspname, c.relname,
                CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END, a.privilege_type)
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace, aclexplode(c.relacl) a
   WHERE n.nspname = ANY(:'schemas'::text[]) AND a.grantee <> c.relowner
  UNION ALL
  SELECT format('schema grant | %s | %s | %s', n.nspname,
                CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END, a.privilege_type)
    FROM pg_namespace n, aclexplode(n.nspacl) a
   WHERE n.nspname = ANY(:'schemas'::text[]) AND a.grantee <> n.nspowner
) lines ORDER BY line"

# psql interpolates `:'schemas'` only in a file, never in `-c`.
printf '%s;\n' "$CATALOGUE_SQL" > "$W/catalogue.sql"

catalogue() {
  local url="$1" schemas="$2" out="$3"
  pgtool psql "$url" -X -q -At -v ON_ERROR_STOP=1 -v schemas="$schemas" -f /work/catalogue.sql > "$W/$out"
}

# Every schema of the database except Postgres's own and `prisma`.
other_schemas() {
  pgtool psql "$LOCAL_SUPER" -X -q -At -v ON_ERROR_STOP=1 -c \
    "SELECT '{' || string_agg(nspname, ',') || '}' FROM pg_namespace WHERE nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast', 'prisma') AND nspname NOT LIKE 'pg_temp%' AND nspname NOT LIKE 'pg_toast_temp%'"
}

snapshot() {
  local name="$1"
  pgtool pg_dump "$LOCAL_SUPER" --schema-only --no-owner --quote-all-identifiers -f "/work/$name.sql"
  pgtool pg_dump "$LOCAL_SUPER" --data-only --schema=prisma --quote-all-identifiers -f "/work/$name.prisma-data.sql" 2>/dev/null || true
  # pg_dump 17.6 and later fence a dump with `\restrict <key>` and `\unrestrict <key>`, a random key per
  # run; two dumps of the same database differ only there, so the snapshots leave those two lines out.
  sed -i -E '/^\\(un)?restrict /d' "$W/$name.sql"
  [ -f "$W/$name.prisma-data.sql" ] && sed -i -E '/^\\(un)?restrict /d' "$W/$name.prisma-data.sql"
  catalogue "$LOCAL_SUPER" "$(other_schemas)" "$name.catalogue"
  pgtool psql "$LOCAL_SUPER" -X -q -At -v ON_ERROR_STOP=1 -c \
    "SELECT format('extension | %s | %s', extname, extnamespace::regnamespace) FROM pg_extension ORDER BY 1" > "$W/$name.extensions"
  pgtool psql "$LOCAL_SUPER" -X -q -At -v ON_ERROR_STOP=1 -c \
    "SELECT format('event trigger | %s | %s | %s | %s', evtname, evtevent, evtenabled, evtfoid::regprocedure) FROM pg_event_trigger ORDER BY 1" > "$W/$name.event-triggers"
  pgtool psql "$LOCAL_SUPER" -X -q -At -v ON_ERROR_STOP=1 -c \
    "SELECT format('default acl | %s | %s | %s | %s', pg_get_userbyid(defaclrole), CASE WHEN defaclnamespace = 0 THEN '-' ELSE defaclnamespace::regnamespace::text END, defaclobjtype, defaclacl::text) FROM pg_default_acl ORDER BY 1" > "$W/$name.default-acl"
  pgtool psql "$LOCAL_SUPER" -X -q -At -v ON_ERROR_STOP=1 -c \
    "SELECT concat_ws(' | ', id, checksum, migration_name, finished_at, rolled_back_at, applied_steps_count) FROM _prisma_migrations ORDER BY migration_name" > "$W/$name.prisma7-migrations"
  echo "snapshot $name: $(grep -c '^-- Name:' "$W/$name.sql") objects, $(wc -l < "$W/$name.catalogue") catalogue lines, $(wc -l < "$W/$name.default-acl") default privileges, $(wc -l < "$W/$name.prisma7-migrations") Prisma 7 migrations"
}

# Everything a snapshot holds, compared: the state Prisma 7 left is the state after a roll-back.
same_state() {
  local a="$1" b="$2" what="$3"
  same "$a.sql" "$b.sql" "$what: every object"
  same "$a.catalogue" "$b.catalogue" "$what: policies, indexes, row-level security and grants"
  same "$a.default-acl" "$b.default-acl" "$what: default privileges"
  same "$a.extensions" "$b.extensions" "$what: extensions"
  same "$a.event-triggers" "$b.event-triggers" "$what: event triggers"
  same "$a.prisma7-migrations" "$b.prisma7-migrations" "$what: _prisma_migrations, row for row"
}

same() {
  local a="$1" b="$2" what="$3"
  if ! cmp -s "$W/$a" "$W/$b"; then
    diff "$W/$a" "$W/$b" | sed -n '1,40p' | sed 's/^/    /' || true
    fail "$what: $a and $b differ"
  fi
  echo "✓ $what"
}

case "$phase" in
  dump)
    : "${PROD_DATABASE_URL:?PROD_DATABASE_URL is not set}"
    npx tsx -e 'import { DATABASE_TRUST } from "./lib/prisma-adapter"; process.stdout.write(DATABASE_TRUST.join("\n") + "\n")' > "$W/trust.pem"

    # Production's session pooler (port 5432 of the same host: pg_dump needs one session), as libpq
    # environment variables in a file only this phase reads. The user carries the project reference and
    # is masked with the password.
    W="$W" node -e '
      const u = new URL(process.env.PROD_DATABASE_URL);
      const user = decodeURIComponent(u.username), password = decodeURIComponent(u.password);
      console.log(`::add-mask::${user}`);
      console.log(`::add-mask::${password}`);
      const env = { PGHOST: u.hostname, PGPORT: "5432", PGUSER: user, PGPASSWORD: password,
        PGDATABASE: decodeURIComponent(u.pathname.slice(1)) || "postgres", PGSSLMODE: "verify-full",
        PGSSLROOTCERT: "/work/trust.pem", PGAPPNAME: "cxa-handover-rehearsal" };
      require("node:fs").writeFileSync(process.env.W + "/prod.env",
        Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n") + "\n", { mode: 0o600 });
    '
    trap 'rm -f "$W/prod.env"' EXIT
    prod() { docker run --rm --network host --env-file "$W/prod.env" -v "$W:/work" -w /work "$IMAGE" "$@"; }
    prodsql() { prod psql -X -q -At -v ON_ERROR_STOP=1 -c "BEGIN TRANSACTION READ ONLY; $1; COMMIT"; }

    echo "production: PostgreSQL $(prodsql 'SHOW server_version'), connecting as $(prodsql 'SELECT current_user')"
    # Whether the site's role bypasses row-level security; `deployer` is given the same.
    prodsql "SELECT CASE WHEN rolbypassrls THEN 'BYPASSRLS' ELSE 'NOBYPASSRLS' END FROM pg_roles WHERE rolname = current_user" > "$W/prod.role"
    echo "the site's role: $(cat "$W/prod.role"), superuser $(prodsql 'SELECT rolsuper FROM pg_roles WHERE rolname = current_user')"
    prodsql "SELECT format('extension | %s | %s', extname, extnamespace::regnamespace) FROM pg_extension ORDER BY 1" > "$W/prod.extensions"
    echo "extensions:"; sed 's/^/  /' "$W/prod.extensions"

    # Event triggers that are not Supabase's own, with their functions when those live outside schema
    # public (pg_dump of public carries the rest).
    prodsql "
      SELECT format('event trigger | %s | %s | %s | %s | owner %s', e.evtname, e.evtevent, e.evtenabled, e.evtfoid::regprocedure, pg_get_userbyid(e.evtowner))
        FROM pg_event_trigger e ORDER BY 1" > "$W/prod.event-triggers.all"
    echo "event triggers:"; sed 's/^/  /' "$W/prod.event-triggers.all"
    prodsql "
      SELECT string_agg(stmt, E'\n' ORDER BY evtname) FROM (
        SELECT e.evtname,
               CASE WHEN n.nspname <> 'public'
                    THEN format(E'CREATE SCHEMA IF NOT EXISTS %I;\n', n.nspname) || pg_get_functiondef(f.oid) || E';\n'
                    ELSE '' END
               || format(E'CREATE EVENT TRIGGER %I ON %s%s EXECUTE FUNCTION %s;\n', e.evtname, e.evtevent,
                         CASE WHEN e.evttags IS NULL THEN ''
                              ELSE format(' WHEN TAG IN (%s)', (SELECT string_agg(quote_literal(t), ', ') FROM unnest(e.evttags) t)) END,
                         f.oid::regprocedure)
               || CASE e.evtenabled WHEN 'D' THEN format(E'ALTER EVENT TRIGGER %I DISABLE;\n', e.evtname)
                                    WHEN 'R' THEN format(E'ALTER EVENT TRIGGER %I ENABLE REPLICA;\n', e.evtname)
                                    WHEN 'A' THEN format(E'ALTER EVENT TRIGGER %I ENABLE ALWAYS;\n', e.evtname)
                                    ELSE '' END AS stmt
          FROM pg_event_trigger e JOIN pg_proc f ON f.oid = e.evtfoid JOIN pg_namespace n ON n.oid = f.pronamespace
         WHERE pg_get_userbyid(e.evtowner) <> 'supabase_admin') s" > "$W/prod.event-triggers.sql"

    # The default privileges of the role the site connects as, with that role left as a placeholder:
    # in the copy it is `deployer`. A global entry replaces Postgres's built-in default, so it starts
    # by taking PUBLIC's away and then grants what the entry holds.
    prodsql "
      WITH d AS (
        SELECT d.*, CASE d.defaclobjtype WHEN 'r' THEN 'TABLES' WHEN 'S' THEN 'SEQUENCES' WHEN 'f' THEN 'FUNCTIONS'
                                         WHEN 'T' THEN 'TYPES' WHEN 'n' THEN 'SCHEMAS' END AS objects,
               CASE WHEN d.defaclnamespace = 0 THEN '' ELSE ' IN SCHEMA ' || quote_ident(d.defaclnamespace::regnamespace::text) END AS scope
          FROM pg_default_acl d WHERE d.defaclrole = (SELECT oid FROM pg_roles WHERE rolname = current_user))
      SELECT format('ALTER DEFAULT PRIVILEGES FOR ROLE \"{{DEPLOYER}}\"%s REVOKE ALL ON %s FROM PUBLIC;', scope, objects)
        FROM d WHERE defaclnamespace = 0
      UNION ALL
      SELECT format('ALTER DEFAULT PRIVILEGES FOR ROLE \"{{DEPLOYER}}\"%s GRANT %s ON %s TO %s;', scope, a.privilege_type, objects,
                    CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE quote_ident(pg_get_userbyid(a.grantee)) END)
        FROM d, aclexplode(d.defaclacl) a WHERE a.grantee <> d.defaclrole" > "$W/prod.default-acl.sql"
    echo "default privileges of the site's role: $(wc -l < "$W/prod.default-acl.sql") statement(s)"

    prod pg_dump --schema-only --no-owner --quote-all-identifiers --schema=public -f /work/prod-public.raw.sql
    # Without the schema's default privileges: they name production's roles (`FOR ROLE "postgres"`), and
    # the site's role's are reproduced for `deployer` from prod.default-acl.sql instead.
    awk '
      /^-- (Data for )?Name: .*; Type: DEFAULT ACL; / { held = ""; skip = 1; next }
      /^-- (Data for )?Name: / { skip = 0 }
      /^--$/ { if (held != "" && !skip) print held; held = $0; next }
      { if (held != "") { if (!skip) print held; held = "" } if (!skip) print }
      END { if (held != "" && !skip) print held }
    ' "$W/prod-public.raw.sql" \
      | sed -E 's/^CREATE SCHEMA "public";$/CREATE SCHEMA IF NOT EXISTS "public";/' > "$W/prod-public.sql"
    rm -f "$W/prod-public.raw.sql"
    echo "default privileges left out of the schema dump: $(grep -c 'ALTER DEFAULT PRIVILEGES' "$W/prod-public.sql" || true) remain (must be 0)"
    prod pg_dump --data-only --quote-all-identifiers --table=public._prisma_migrations -f /work/prod-prisma-migrations.sql
    catalogue_prod() { prod psql -X -q -At -v ON_ERROR_STOP=1 -v schemas='{public}' -f /work/catalogue.sql; }
    catalogue_prod > "$W/prod.catalogue"
    echo "production schema public: $(grep -c '^-- Name:' "$W/prod-public.sql") objects; $(grep -c '^policy' "$W/prod.catalogue") policies, $(grep -c '^index' "$W/prod.catalogue") indexes ($(grep -c 'gin_trgm_ops' "$W/prod.catalogue") trigram, $(grep -ciE 'to_tsvector|tsvector' "$W/prod.catalogue") full-text), $(grep -c '| true |' <(grep '^rls' "$W/prod.catalogue")) tables with row-level security"
    echo "_prisma_migrations rows: $(grep -c '^INSERT\|^[0-9a-f-]\{36\}' "$W/prod-prisma-migrations.sql" || true)"
    node -e 'const c = require("./prisma/contract.json"); for (const t of Object.keys(c.storage.namespaces.public.entries.table)) console.log(t)' | sort > "$W/contract.tables"
    { grep '^rls | public\.' "$W/prod.catalogue" || true; } | sed -E 's/^rls \| public\.([^ ]+) \| .*/\1/' | sort > "$W/prod.tables"
    echo "production tables the contract does not declare: $(comm -13 "$W/contract.tables" "$W/prod.tables" | tr '\n' ' ')"
    echo "contract tables production does not have yet (this release's): $(comm -23 "$W/contract.tables" "$W/prod.tables" | tr '\n' ' ')"
    echo "production tables without row-level security: $({ grep '^rls | public\.' "$W/prod.catalogue" || true; } | { grep '| false |' || true; } | sed -E 's/^rls \| public\.([^ ]+) \| .*/\1/' | tr '\n' ' ')"
    ;;

  restore)
    psql_super() { pgtool psql "$LOCAL_SUPER" -X -q -v ON_ERROR_STOP=1 "$@"; }
    psql_deployer() { pgtool psql "$LOCAL_DEPLOYER" -X -q -v ON_ERROR_STOP=1 "$@"; }

    # Supabase's roles, the site's role, and any other role production's grants name.
    roles=$( { cat "$W/prod-public.sql" "$W/prod.default-acl.sql"; } \
      | grep -oE '(TO|FROM) "[A-Za-z_][A-Za-z0-9_$]*"' | sed -E 's/^(TO|FROM) "//; s/"$//' | sort -u)
    psql_super -c "CREATE ROLE deployer LOGIN PASSWORD 'deployer' NOSUPERUSER NOCREATEROLE $(cat "$W/prod.role")"
    for role in anon authenticated service_role $roles; do
      case "$role" in deployer|postgres|PUBLIC|'{{DEPLOYER}}') continue ;; esac
      psql_super -c "DO \$\$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '$role') THEN CREATE ROLE \"$role\" NOLOGIN; END IF; END \$\$"
    done
    psql_super -c "GRANT CREATE ON DATABASE rehearsal TO deployer" -c "ALTER SCHEMA public OWNER TO deployer"

    # Production's extensions, in their schemas, where this image has them. One the restore needs and
    # the image lacks fails the restore below, loudly.
    available=$(pgtool psql "$LOCAL_SUPER" -X -q -At -c "SELECT name FROM pg_available_extensions")
    while IFS='|' read -r _ name schema; do
      name=$(echo "$name" | xargs); schema=$(echo "$schema" | xargs)
      [ "$name" = "plpgsql" ] && continue
      if grep -qx "$name" <<< "$available"; then
        psql_super -c "CREATE SCHEMA IF NOT EXISTS \"$schema\"" -c "CREATE EXTENSION IF NOT EXISTS \"$name\" WITH SCHEMA \"$schema\""
        echo "extension $name in $schema: created"
      else
        echo "extension $name in $schema: not in the postgres:17 image (Supabase's own); skipped"
      fi
    done < "$W/prod.extensions"

    # The global defaults and schema public's: the copy has no `storage`, `graphql` or `realtime`.
    { grep -vE ' IN SCHEMA ' "$W/prod.default-acl.sql" || true; } | sed 's/{{DEPLOYER}}/deployer/g' > "$W/default-acl.sql"
    { grep -E ' IN SCHEMA "?public"? ' "$W/prod.default-acl.sql" || true; } | sed 's/{{DEPLOYER}}/deployer/g' >> "$W/default-acl.sql"
    echo "default privileges reproduced for deployer: $(wc -l < "$W/default-acl.sql") of $(wc -l < "$W/prod.default-acl.sql") (the rest are for Supabase's own schemas)"
    psql_super -f /work/default-acl.sql
    # Restored by the superuser, which pg_dump's grants by other grantors need, then handed to
    # `deployer` object by object, as production's objects belong to the site's role. (REASSIGN OWNED
    # cannot move objects off the bootstrap superuser.) Extension members stay where they are.
    psql_super -f /work/prod-public.sql
    psql_super -f /work/prod-prisma-migrations.sql
    psql_super -c "
      DO \$\$
      DECLARE r record;
      BEGIN
        FOR r IN SELECT c.oid::regclass AS o, c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
                    AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e') LOOP
          EXECUTE format('ALTER %s %s OWNER TO deployer',
                         CASE r.relkind WHEN 'v' THEN 'VIEW' WHEN 'm' THEN 'MATERIALIZED VIEW' WHEN 'f' THEN 'FOREIGN TABLE' ELSE 'TABLE' END, r.o);
        END LOOP;
        FOR r IN SELECT c.oid::regclass AS o FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                  WHERE n.nspname = 'public' AND c.relkind = 'S' AND pg_get_userbyid(c.relowner) <> 'deployer'
                    AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype IN ('a', 'i', 'e')) LOOP
          EXECUTE format('ALTER SEQUENCE %s OWNER TO deployer', r.o);
        END LOOP;
        FOR r IN SELECT p.oid::regprocedure AS o, p.prokind FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                  WHERE n.nspname = 'public'
                    AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_proc'::regclass AND d.objid = p.oid AND d.deptype = 'e') LOOP
          EXECUTE format('ALTER %s %s OWNER TO deployer', CASE r.prokind WHEN 'p' THEN 'PROCEDURE' WHEN 'a' THEN 'AGGREGATE' ELSE 'FUNCTION' END, r.o);
        END LOOP;
        FOR r IN SELECT t.oid::regtype AS o FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                  WHERE n.nspname = 'public' AND t.typtype IN ('e', 'd', 'r')
                    AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_type'::regclass AND d.objid = t.oid AND d.deptype = 'e') LOOP
          EXECUTE format('ALTER TYPE %s OWNER TO deployer', r.o);
        END LOOP;
      END \$\$"
    if [ -s "$W/prod.event-triggers.sql" ]; then psql_super -f /work/prod.event-triggers.sql; fi
    echo "objects in schema public not owned by deployer (extension members): $(pgtool psql "$LOCAL_SUPER" -X -q -At -c "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND pg_get_userbyid(c.relowner) <> 'deployer'")"

    catalogue "$LOCAL_SUPER" '{public}' restored.catalogue
    same prod.catalogue restored.catalogue "the copy has production's policies, indexes, row-level security and grants"
    ;;

  migrate7)
    export DATABASE_URL="$LOCAL_DEPLOYER" DIRECT_DATABASE_URL="$LOCAL_DEPLOYER"
    applied() { pgtool psql "$LOCAL_SUPER" -X -q -At -c "SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL ORDER BY 1"; }
    snapshot S0
    applied > "$W/S0.migrations"

    # The row-level-security migration on its own, after the rest of this release's: on production's
    # structure, where every table has row-level security already, it must change nothing at all.
    last=$(find prisma/migrations -mindepth 1 -maxdepth 1 -type d -name '[0-9]*_*' -printf '%f\n' | sort | tail -1)
    [ "$last" = "$RLS_MIGRATION" ] || fail "$RLS_MIGRATION must be the last Prisma 7 migration; the last is $last"
    rm -rf .rehearsal-migrations && cp -r prisma/migrations .rehearsal-migrations && rm -rf ".rehearsal-migrations/$last"
    cat > .rehearsal-prisma7.config.ts <<'EOF'
import { defineConfig } from "@prisma/prisma7/config";
export default defineConfig({ schema: "prisma/schema.prisma", migrations: { path: ".rehearsal-migrations" }, datasource: { url: process.env.DIRECT_DATABASE_URL ?? "" } });
EOF
    echo "── prisma7 migrate deploy: this release's Prisma 7 migrations but $last"
    npx --no-install prisma7 migrate deploy --config .rehearsal-prisma7.config.ts
    rm -rf .rehearsal-migrations .rehearsal-prisma7.config.ts
    snapshot S1a
    echo "── prisma7 migrate deploy: $last"
    npx --no-install prisma7 migrate deploy
    snapshot S1
    applied > "$W/S1.migrations"
    grep -qx "$last" "$W/S1.migrations" || fail "$last was not applied"
    same S1a.sql S1.sql "$last changes no object on production's structure"
    same S1a.catalogue S1.catalogue "… no policy, index, row-level security flag or grant"
    same S1a.default-acl S1.default-acl "… no default privilege"

    echo "applied by this release:"; comm -13 "$W/S0.migrations" "$W/S1.migrations" | sed 's/^/  /'
    echo "objects the release's migrations change (for review; not a failure):"
    node scripts/ops/schema-diff.mjs "$W/S0.sql" "$W/S1.sql" | sed 's/^::error::/  release/' || true
    removed=$(comm -23 <(sort "$W/S0.catalogue") <(sort "$W/S1.catalogue") || true)
    if [ -n "$removed" ]; then echo "$removed" | sed 's/^/    /' | cut -c1-200; fail "this release's migrations removed or changed the catalogue lines above"; fi
    echo "✓ the release's migrations removed no policy, index, row-level security flag or grant"
    off=$(pgtool psql "$LOCAL_SUPER" -X -q -At -c "SELECT string_agg(c.relname, ' ') FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind IN ('r','p') AND NOT c.relrowsecurity")
    [ -z "$off" ] || fail "tables without row-level security after the release's migrations: $off"
    echo "✓ every table in schema public has row-level security"
    ;;

  gate)
    export DATABASE_URL="$LOCAL_DEPLOYER" DIRECT_DATABASE_URL="$LOCAL_DEPLOYER"
    : "${HANDOVER_BACKUP_RECEIPT:?HANDOVER_BACKUP_RECEIPT is not set}"
    refused() {
      local log="$1" expected="$2"; shift 2
      if env "$@" npx tsx scripts/ops/migrate-database.ts > "$W/$log" 2>&1; then
        sed 's/^/    /' "$W/$log"; fail "the deploy step signed when it had to refuse ($log)"
      fi
      grep -q "$expected" "$W/$log" || { sed 's/^/    /' "$W/$log"; fail "the deploy step stopped, but not with \"$expected\" ($log)"; }
      echo "✓ refused: $expected"
    }
    refused gate-no-backup.log "HANDOVER_BACKUP_RECEIPT is not set" HANDOVER_BACKUP_RECEIPT=
    node -e 'const fs = require("node:fs"); const r = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); delete r.verifiedAt; fs.writeFileSync(process.argv[2], JSON.stringify(r))' \
      "$HANDOVER_BACKUP_RECEIPT" "$W/unverified-receipt.json"
    refused gate-unverified.log "is not verified" HANDOVER_BACKUP_RECEIPT="$W/unverified-receipt.json"
    node -e 'const fs = require("node:fs"); const r = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); r.database.oid += 1; fs.writeFileSync(process.argv[2], JSON.stringify(r))' \
      "$HANDOVER_BACKUP_RECEIPT" "$W/other-receipt.json"
    refused gate-other-database.log "is for another database" HANDOVER_BACKUP_RECEIPT="$W/other-receipt.json"
    node -e 'const fs = require("node:fs"); const r = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); r.takenAt = new Date(Date.now() - 2 * 3600e3).toISOString(); fs.writeFileSync(process.argv[2], JSON.stringify(r))' \
      "$HANDOVER_BACKUP_RECEIPT" "$W/old-receipt.json"
    refused gate-old.log "not within the last hour" HANDOVER_BACKUP_RECEIPT="$W/old-receipt.json"
    refused gate-vercel.log "a Vercel build cannot back it up" VERCEL=1 VERCEL_ENV=production
    snapshot S1g
    same_state S1 S1g "the refusals changed nothing"
    ;;

  handover)
    export DATABASE_URL="$LOCAL_DEPLOYER" DIRECT_DATABASE_URL="$LOCAL_DEPLOYER"
    : "${HANDOVER_BACKUP_RECEIPT:?HANDOVER_BACKUP_RECEIPT is not set}"

    baseline=$(npx tsx -e 'import { baselineContract } from "./scripts/ops/database-ops"; process.stdout.write(baselineContract())')
    echo "── prisma db sign at the baseline contract (${baseline:0:8}), by hand"
    npx --no-install prisma db sign --no-advance-ref --contract "$baseline"
    snapshot S1b
    node scripts/ops/schema-diff.mjs "$W/S1.sql" "$W/S1b.sql" --only prisma
    echo "✓ signing at the baseline contract adds schema prisma and nothing else"
    echo "── the route prisma db migrate takes from there (a dry run)"
    npx --no-install prisma db migrate --no-advance-ref --dry-run

    echo "── backing out with scripts/ops/roll-back-handover.ts (signed, nothing migrated yet)"
    npx tsx scripts/ops/roll-back-handover.ts --confirm rehearsal
    snapshot S1d
    same_state S1 S1d "backing out returns the database to its state before signing"

    echo "── scripts/ops/migrate-database.ts, the production deploy step (unsigned path, with the backup)"
    npx tsx scripts/ops/migrate-database.ts | tee "$W/deploy-1.log"
    grep -q "not signed by Prisma 8 yet" "$W/deploy-1.log" || fail "the first run did not take the unsigned path"
    grep -q "Backup before signing: s3://" "$W/deploy-1.log" || fail "the first run did not check the backup"
    snapshot S2
    node scripts/ops/schema-diff.mjs "$W/S1.sql" "$W/S2.sql" --only prisma --planned migrations/app
    echo "✓ outside schema prisma, the deploy step changed exactly what the planned migrations name"
    expected=$(node -e '
      const fs = require("node:fs"), path = require("node:path");
      const dir = "migrations/app";
      for (const name of fs.readdirSync(dir).sort()) {
        const meta = path.join(dir, name, "migration.json");
        if (!fs.existsSync(meta)) continue;
        const m = JSON.parse(fs.readFileSync(meta, "utf8"));
        if (m.from !== null) console.log(`${m.migrationHash} ${name}`);
      }')
    applied=$(pgtool psql "$LOCAL_SUPER" -X -q -At -c "SELECT migration_hash || ' ' || migration_name FROM prisma.ledger WHERE space <> '_prisma' ORDER BY id")
    echo "planned after the baseline:"; echo "$expected" | sed 's/^[0-9a-f]* /  /'
    echo "applied after signing:"; echo "$applied" | sed 's/^[0-9a-f]* /  /'
    [ "$(echo "$expected" | cut -d' ' -f1)" = "$(echo "$applied" | cut -d' ' -f1)" ] \
      || fail "the deploy step did not apply every planned migration, in order, after signing"
    echo "✓ every planned migration applied after signing, in order, each once"
    same S1.catalogue S2.catalogue "policies, indexes, row-level security and grants are exactly as Prisma 7 left them"
    same S1.extensions S2.extensions "every extension is still there"
    same S1.event-triggers S2.event-triggers "every event trigger is still there, unchanged"
    same S1.prisma7-migrations S2.prisma7-migrations "_prisma_migrations is untouched"
    grep -q 'extension | pg_trgm' "$W/S2.extensions" || fail "pg_trgm is missing"
    echo "✓ pg_trgm, $(grep -c 'gin_trgm_ops' "$W/S2.catalogue") trigram and $(grep -ciE 'tsvector' "$W/S2.catalogue") full-text index line(s), $(grep -c '^policy' "$W/S2.catalogue") policies kept"

    echo "── scripts/ops/migrate-database.ts again (signed path)"
    npx tsx scripts/ops/migrate-database.ts | tee "$W/deploy-2.log"
    grep -q "signed by Prisma 8. Applying" "$W/deploy-2.log" || fail "the second run did not take the signed path"
    snapshot S3
    same S2.sql S3.sql "the second run changes no schema"

    echo "── who may touch schema prisma"
    pgtool psql "$LOCAL_SUPER" -X -q -At -v ON_ERROR_STOP=1 -c "
      SELECT format('%s: usage %s, create %s', r, has_schema_privilege(r, 'prisma', 'USAGE'), has_schema_privilege(r, 'prisma', 'CREATE'))
        FROM unnest(ARRAY['anon', 'authenticated', 'public', 'service_role', 'deployer']) r" | sed 's/^/  /'
    leaks=$(pgtool psql "$LOCAL_SUPER" -X -q -At -v ON_ERROR_STOP=1 -c "
      SELECT format('%s %s %s', r, p, c.oid::regclass)
        FROM unnest(ARRAY['anon', 'authenticated', 'public']) r
        CROSS JOIN pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        CROSS JOIN unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) p
       WHERE n.nspname = 'prisma' AND c.relkind IN ('r', 'p', 'v', 'm') AND has_table_privilege(r, c.oid, p)
      UNION ALL
      SELECT format('%s schema %s', r, p) FROM unnest(ARRAY['anon', 'authenticated', 'public']) r
        CROSS JOIN unnest(ARRAY['USAGE', 'CREATE']) p WHERE has_schema_privilege(r, 'prisma', p)
      UNION ALL
      SELECT format('row-level security off on %s', c.oid::regclass) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'prisma' AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity")
    [ -z "$leaks" ] || { echo "$leaks" | sed 's/^/    /'; fail "schema prisma is open to a Data API role"; }
    echo "✓ anon, authenticated and PUBLIC hold no privilege on schema prisma or its $(pgtool psql "$LOCAL_SUPER" -X -q -At -c "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'prisma' AND c.relkind IN ('r','p')") table(s), each with row-level security"
    for role in anon authenticated; do
      if pgtool psql "$LOCAL_SUPER" -X -q -At -c "SET ROLE $role; SELECT count(*) FROM prisma.signatures" > /dev/null 2>&1; then
        fail "$role can read prisma.signatures"
      fi
    done
    echo "✓ reading prisma.signatures as anon or authenticated is refused"

    echo "── the CLI role still reads and writes schema prisma"
    pgtool psql "$LOCAL_DEPLOYER" -X -q -At -v ON_ERROR_STOP=1 -c "SELECT format('deployer reads %s signature row(s)', count(*)) FROM prisma.signatures"
    npx --no-install prisma db sign --no-advance-ref
    npx --no-install prisma db verify
    echo "✓ deployer signs again (a write) and verifies (a read)"
    echo "── tables Prisma 8 created, and its ledger of applied migrations"
    pgtool psql "$LOCAL_SUPER" -X -q -At -c "SELECT '  ' || c.oid::regclass FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'prisma' AND c.relkind IN ('r','p') ORDER BY 1"
    pgtool psql "$LOCAL_SUPER" -X -q -At -c "SELECT format('  prisma.ledger: %s %s', space, migration_name) FROM prisma.ledger ORDER BY id" || true
    ;;

  rollback)
    export DATABASE_URL="$LOCAL_DEPLOYER" DIRECT_DATABASE_URL="$LOCAL_DEPLOYER"
    echo "── an editor gives a craft a family after the handover; the roll-back must not drop it unasked"
    pgtool psql "$LOCAL_DEPLOYER" -X -q -v ON_ERROR_STOP=1 -c \
      "INSERT INTO crafts (id, slug, name, family, \"updatedAt\") VALUES ('rehearsal-family', 'rehearsal-family', 'Rehearsal family', 'Textiles', now())"
    snapshot S3r
    if npx tsx scripts/ops/roll-back-handover.ts --confirm rehearsal > "$W/rollback-refused.log" 2>&1; then
      sed 's/^/    /' "$W/rollback-refused.log"; fail "the roll-back dropped a family without --discard"
    fi
    grep -q "Pass --discard 1 to drop them" "$W/rollback-refused.log" \
      || { sed 's/^/    /' "$W/rollback-refused.log"; fail "the roll-back stopped, but not for the family"; }
    echo "✓ refused: $(grep -o 'Taking the release.*' "$W/rollback-refused.log" | head -1)"
    snapshot S3s
    same S3r.sql S3s.sql "the refusal changed no schema"
    same S3r.prisma-data.sql S3s.prisma-data.sql "… and no row in schema prisma"
    echo "── scripts/ops/roll-back-handover.ts --discard 1, after the release has run on the signed database"
    npx tsx scripts/ops/roll-back-handover.ts --confirm rehearsal --discard 1 | tee "$W/rollback.log"
    grep -q "taken back" "$W/rollback.log" || fail "the roll-back took no planned migration back"
    grep -q "schema prisma dropped" "$W/rollback.log" || fail "the roll-back did not drop schema prisma"
    pgtool psql "$LOCAL_DEPLOYER" -X -q -v ON_ERROR_STOP=1 -c "DELETE FROM crafts WHERE id = 'rehearsal-family'"
    snapshot S4
    same_state S1 S4 "after the roll-back the database is exactly as Prisma 7 left it"
    ;;

  previous)
    snapshot S5
    same_state S4 S5 "the previous release migrating and running on it changed nothing"
    ;;

  *)
    fail "unknown phase $phase"
    ;;
esac
