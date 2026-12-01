import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

export async function getAuthUser(userId: string) {
  const [row] = await db
    .select({ id: users.id, sessionId: users.sessionId })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row ?? null;
}

export async function userAccountExists(userId: string) {
  return Boolean(await getAuthUser(userId));
}

export function isSessionMatch(tokenSid: unknown, liveSid: string | null | undefined) {
  return Boolean(tokenSid && liveSid && String(tokenSid) === liveSid);
}
