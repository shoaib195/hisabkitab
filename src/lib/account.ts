import { eq, or } from "drizzle-orm";
import { db } from "@/db";
import {
  accounts,
  blockedEmails,
  bookActivity,
  bookInvites,
  bookMembers,
  books,
  categories,
  notifications,
  otps,
  sessions,
  transactions,
  userPreferences,
  users,
  verificationTokens,
} from "@/db/schema";
import { jsonError } from "@/lib/api";
import { publishUserRevoked } from "@/lib/auth-events";

export { userAccountExists } from "@/lib/user-exists";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function blockEmail(email: string) {
  await db.insert(blockedEmails).values({ email: normalizeEmail(email) }).onConflictDoNothing();
}

export async function isEmailBlocked(email: string) {
  const [row] = await db
    .select({ email: blockedEmails.email })
    .from(blockedEmails)
    .where(eq(blockedEmails.email, normalizeEmail(email)))
    .limit(1);
  return Boolean(row);
}

export async function assertEmailNotBlocked(
  email: string,
  message = "This email was removed and can't be used again."
) {
  if (await isEmailBlocked(email)) {
    throw jsonError(message, 409, { code: "EMAIL_BLOCKED" });
  }
}

/** Wipe the user row and every row that belongs to them. */
export async function permanentlyDeleteUser(userId: string) {
  const [row] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!row) return false;

  publishUserRevoked(userId);

  await db.delete(otps).where(eq(otps.email, row.email));
  await db.delete(verificationTokens).where(eq(verificationTokens.identifier, row.email));
  await db.delete(bookInvites).where(
    or(eq(bookInvites.email, row.email), eq(bookInvites.acceptedUserId, userId), eq(bookInvites.inviterId, userId))
  );
  await db.update(bookActivity).set({ actorId: null }).where(eq(bookActivity.actorId, userId));
  await db.delete(notifications).where(eq(notifications.userId, userId));
  await db.delete(bookMembers).where(eq(bookMembers.userId, userId));
  await db.delete(userPreferences).where(eq(userPreferences.userId, userId));
  await db.delete(accounts).where(eq(accounts.userId, userId));
  await db.delete(sessions).where(eq(sessions.userId, userId));
  await db.delete(transactions).where(eq(transactions.userId, userId));
  await db.delete(categories).where(eq(categories.userId, userId));
  await db.delete(books).where(eq(books.userId, userId));

  const deleted = await db.delete(users).where(eq(users.id, userId)).returning({ id: users.id });
  if (!deleted[0]) {
    throw jsonError("Couldn't delete this account from the database", 500);
  }

  return true;
}
