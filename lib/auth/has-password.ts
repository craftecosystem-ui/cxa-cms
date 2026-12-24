import "server-only";
import { db } from "@/lib/db";

export async function hasPassword(userId: string): Promise<boolean> {
  const row = await db.orm.public.User.where({ id: userId }).select("passwordHash").first();
  return typeof row?.passwordHash === "string" && row.passwordHash.length > 0;
}
