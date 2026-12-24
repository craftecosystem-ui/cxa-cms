import "server-only";

import { createHmac } from "node:crypto";

import { db } from "@/lib/db";
import { authEnv } from "@/lib/env";
import type { RateLimitPolicy, RateLimitStore, RateLimitVerdict } from "@/lib/ratelimit";

function storedKey(key: string): string {
  return createHmac("sha256", authEnv().secret).update(`ratelimit:v1:${key}`).digest("hex").slice(0, 32);
}

async function consumeInPostgres(key: string, policy: RateLimitPolicy): Promise<RateLimitVerdict> {
  const limit = Math.max(1, Math.floor(policy.limit));
  const windowSeconds = Math.max(1, policy.windowSeconds);
  const rate = limit / windowSeconds;
  const id = storedKey(key);

  const allowed = await db.query(
    db.raw.sql`
    INSERT INTO "rate_limit_buckets" AS b ("key", "tokens", "refilledAt", "expiresAt")
    VALUES (
      ${id}::text,
      ${limit}::double precision - 1,
      now() AT TIME ZONE 'UTC',
      (now() AT TIME ZONE 'UTC') + make_interval(secs => ${windowSeconds}::double precision)
    )
    ON CONFLICT ("key") DO UPDATE
    SET "tokens" = LEAST(
          ${limit}::double precision,
          b."tokens" + GREATEST(0, EXTRACT(EPOCH FROM (EXCLUDED."refilledAt" - b."refilledAt"))::double precision) * ${rate}::double precision
        ) - 1,
        "refilledAt" = EXCLUDED."refilledAt",
        "expiresAt" = EXCLUDED."expiresAt"
    WHERE LEAST(
          ${limit}::double precision,
          b."tokens" + GREATEST(0, EXTRACT(EPOCH FROM (EXCLUDED."refilledAt" - b."refilledAt"))::double precision) * ${rate}::double precision
        ) >= 1
    RETURNING "tokens"
  `
      .returnsRow({ tokens: db.sql.public.rate_limit_buckets.columns.tokens })
      .build()
  );
  const granted = allowed[0];
  if (granted) {
    return { ok: true, retryAfterSeconds: 0, limit, remaining: Math.max(0, Math.floor(Number(granted.tokens))) };
  }

  const current = await db.query(
    db.raw.sql`
    SELECT LEAST(
             ${limit}::double precision,
             "tokens" + GREATEST(0, EXTRACT(EPOCH FROM ((now() AT TIME ZONE 'UTC') - "refilledAt"))::double precision) * ${rate}::double precision
           ) AS "tokens"
    FROM "rate_limit_buckets"
    WHERE "key" = ${id}::text
  `
      .returnsRow({ tokens: "pg/float8@1" })
      .build()
  );
  const tokens = Number(current[0]?.tokens ?? 0);
  const retryAfterSeconds = Math.max(1, Math.ceil((1 - Math.min(tokens, 1)) / rate));
  return { ok: false, retryAfterSeconds, limit, remaining: 0 };
}

export const postgresRateLimitStore: RateLimitStore = {
  name: "Postgres (shared)",
  shared: true,
  consume: consumeInPostgres
};

export async function pruneExpiredRateLimitBuckets(now: Date = new Date()): Promise<number> {
  return db.orm.public.RateLimitBucket.where((bucket) => bucket.expiresAt.lt(now)).deleteAndCount();
}
