import { eq } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSec: number }> {
  const now = new Date();
  const [existing] = await db
    .select()
    .from(rateLimits)
    .where(eq(rateLimits.key, key))
    .limit(1);

  if (!existing) {
    await db.insert(rateLimits).values({
      key,
      count: 1,
      windowStart: now,
    });
    return { allowed: true, remaining: limit - 1, retryAfterSec: 0 };
  }

  const elapsed = now.getTime() - existing.windowStart.getTime();

  if (elapsed > windowMs) {
    await db
      .update(rateLimits)
      .set({ count: 1, windowStart: now })
      .where(eq(rateLimits.key, key));
    return { allowed: true, remaining: limit - 1, retryAfterSec: 0 };
  }

  if (existing.count >= limit) {
    const retryAfterSec = Math.ceil((windowMs - elapsed) / 1000);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  await db
    .update(rateLimits)
    .set({ count: existing.count + 1 })
    .where(eq(rateLimits.key, key));

  return {
    allowed: true,
    remaining: limit - existing.count - 1,
    retryAfterSec: 0,
  };
}
