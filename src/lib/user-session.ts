import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { publishUserRevoked } from "@/lib/auth-events";

export async function rotateUserSession(userId: string) {
  const sessionId = crypto.randomUUID();
  await db
    .update(users)
    .set({ sessionId, updatedAt: new Date() })
    .where(eq(users.id, userId));
  publishUserRevoked(userId);
  return sessionId;
}
