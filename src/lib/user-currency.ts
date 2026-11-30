import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userPreferences } from "@/db/schema";
import { auth } from "@/lib/auth";

export const DEFAULT_CURRENCY = "PKR";

/**
 * Resolves the signed-in user's preferred currency on the server so pages can
 * pass it to their client views. Falls back to PKR on any failure.
 */
export async function getUserCurrency(): Promise<string> {
  try {
    const session = await auth();
    if (!session?.user?.id) return DEFAULT_CURRENCY;

    const [prefs] = await db
      .select({ currency: userPreferences.currency })
      .from(userPreferences)
      .where(eq(userPreferences.userId, session.user.id))
      .limit(1);

    return prefs?.currency || DEFAULT_CURRENCY;
  } catch {
    return DEFAULT_CURRENCY;
  }
}
