import { createHash, randomBytes } from "crypto";
import { and, desc, eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import {
  bookActivity,
  bookInvites,
  bookMembers,
  books,
  userPreferences,
  users,
  type Book,
} from "@/db/schema";
import { assertEmailNotBlocked, blockEmail, permanentlyDeleteUser } from "@/lib/account";
import { jsonError } from "@/lib/api";
import { normalizeAccessFlags, type AccessFlags } from "@/lib/book-access";
import { touchBook } from "@/lib/book-sync";
import { ensureDefaultCategories } from "@/lib/categories";
import { appBaseUrl, sendBookInviteEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";
import type { InviteInput } from "@/lib/validations/invite";

export const INVITE_TTL_DAYS = 3;
const INVITE_TTL_MS = INVITE_TTL_DAYS * 24 * 60 * 60 * 1000;
const MAX_PENDING_PER_BOOK = 20;

export function hashInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function logBookActivity(input: {
  bookId: string;
  actorId?: string | null;
  actorName: string;
  action: string;
  summary: string;
}) {
  await db.insert(bookActivity).values({
    bookId: input.bookId,
    actorId: input.actorId ?? null,
    actorName: input.actorName,
    action: input.action,
    summary: input.summary,
  });
  await touchBook(input.bookId);
}

export async function sendBookInvite(
  owner: { id: string; name: string; email: string },
  book: Book,
  input: InviteInput
) {
  const email = input.email.trim().toLowerCase();
  if (email === owner.email.toLowerCase()) {
    throw jsonError("You can't invite yourself", 400);
  }

  await assertEmailNotBlocked(email, "This person was removed and can't be invited again.");

  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existingUser) {
    const [already] = await db
      .select({ id: bookMembers.id })
      .from(bookMembers)
      .where(and(eq(bookMembers.bookId, book.id), eq(bookMembers.userId, existingUser.id)))
      .limit(1);
    if (already) throw jsonError("That person already has access to this book", 409);
  }

  const [pending] = await db
    .select({ id: bookInvites.id })
    .from(bookInvites)
    .where(
      and(
        eq(bookInvites.bookId, book.id),
        eq(bookInvites.email, email),
        eq(bookInvites.status, "pending")
      )
    )
    .limit(1);

  const pendingCount = await db
    .select({ id: bookInvites.id })
    .from(bookInvites)
    .where(and(eq(bookInvites.bookId, book.id), eq(bookInvites.status, "pending")));
  if (!pending && pendingCount.length >= MAX_PENDING_PER_BOOK) {
    throw jsonError("Too many pending invites on this book", 400);
  }

  const token = randomBytes(32).toString("hex");
  const phone = input.phone?.trim() || null;
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS);
  let inviteId = pending?.id;
  const createdNew = !pending;

  const access = normalizeAccessFlags(input);

  if (pending) {
    await db
      .update(bookInvites)
      .set({
        name: input.name.trim(),
        phone,
        tokenHash: hashInviteToken(token),
        expiresAt,
        ...access,
      })
      .where(eq(bookInvites.id, pending.id));
  } else {
    const [row] = await db
      .insert(bookInvites)
      .values({
        bookId: book.id,
        inviterId: owner.id,
        name: input.name.trim(),
        email,
        phone,
        tokenHash: hashInviteToken(token),
        expiresAt,
        ...access,
      })
      .returning({ id: bookInvites.id });
    inviteId = row.id;
  }

  const acceptUrl = `${appBaseUrl()}/invite/${token}`;
  let emailSent = false;

  try {
    await sendBookInviteEmail({
      to: email,
      inviteeName: input.name.trim(),
      inviterName: owner.name,
      bookName: book.name,
      token,
    });
    emailSent = true;
  } catch (error) {
    console.warn("[invite] email to invitee failed", error);
    if (createdNew && inviteId) {
      await db.delete(bookInvites).where(eq(bookInvites.id, inviteId));
    }
    throw jsonError("Couldn't send the invite email. Please try again.", 502);
  }

  await logBookActivity({
    bookId: book.id,
    actorId: owner.id,
    actorName: owner.name,
    action: "invite.sent",
    summary: `${owner.name} invited ${input.name.trim()} to ${book.name}`,
  });

  await createNotification({
    userId: owner.id,
    title: emailSent ? "Invite sent" : "Invite saved",
    message: emailSent
      ? `${input.name.trim()} was invited to ${book.name}.`
      : `Invite for ${input.name.trim()} is ready. Copy the link and send it to ${email}.`,
    type: emailSent ? "success" : "warning",
  });

  return {
    email,
    existingAccount: !!existingUser,
    emailSent,
    acceptUrl,
  };
}

export async function previewInvite(token: string) {
  const [row] = await db
    .select({
      invite: bookInvites,
      bookName: books.name,
      inviterName: users.name,
    })
    .from(bookInvites)
    .innerJoin(books, eq(bookInvites.bookId, books.id))
    .innerJoin(users, eq(bookInvites.inviterId, users.id))
    .where(eq(bookInvites.tokenHash, hashInviteToken(token)))
    .limit(1);

  if (!row) throw jsonError("Invite not found", 404, { code: "INVITE_NOT_FOUND" });
  if (row.invite.status === "revoked") throw jsonError("This invite was cancelled", 410, { code: "INVITE_REVOKED" });
  if (row.invite.status === "accepted") throw jsonError("This invite was already accepted", 410, { code: "INVITE_USED" });
  if (row.invite.expiresAt.getTime() < Date.now()) {
    throw jsonError("This invite has expired", 410, { code: "INVITE_EXPIRED" });
  }

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, row.invite.email))
    .limit(1);

  return {
    name: row.invite.name,
    email: row.invite.email,
    bookName: row.bookName,
    inviterName: row.inviterName,
    expiresAt: row.invite.expiresAt.toISOString(),
    existingAccount: !!existing,
  };
}

export async function acceptInvite(
  token: string,
  opts: { password?: string; sessionUserId?: string }
) {
  const [row] = await db
    .select()
    .from(bookInvites)
    .where(eq(bookInvites.tokenHash, hashInviteToken(token)))
    .limit(1);

  if (!row) throw jsonError("Invite not found", 404, { code: "INVITE_NOT_FOUND" });
  if (row.status !== "pending") throw jsonError("This invite is no longer valid", 410);
  if (row.expiresAt.getTime() < Date.now()) throw jsonError("This invite has expired", 410);

  await assertEmailNotBlocked(row.email, "This person was removed and can't be invited again.");

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, row.email))
    .limit(1);

  let userId: string;
  let userName = row.name;

  if (existing) {
    if (opts.sessionUserId && opts.sessionUserId !== existing.id) {
      throw jsonError("Sign in with the invited email to join this book", 403);
    }
    if (!opts.sessionUserId) {
      throw jsonError("An account with this email already exists. Sign in to join the book.", 409, {
        code: "ACCOUNT_EXISTS",
      });
    }
    userId = existing.id;
    userName = existing.name;
  } else {
    if (!opts.password) throw jsonError("Password is required", 400);
    const passwordHash = await bcrypt.hash(opts.password, 12);
    const [created] = await db
      .insert(users)
      .values({
        name: row.name,
        email: row.email,
        passwordHash,
        emailVerified: new Date(),
      })
      .returning({ id: users.id, name: users.name });
    await db.insert(userPreferences).values({ userId: created.id });
    await ensureDefaultCategories(created.id);
    userId = created.id;
    userName = created.name;
  }

  const [already] = await db
    .select({ id: bookMembers.id })
    .from(bookMembers)
    .where(and(eq(bookMembers.bookId, row.bookId), eq(bookMembers.userId, userId)))
    .limit(1);

  if (!already) {
    await db.insert(bookMembers).values({
      bookId: row.bookId,
      userId,
      role: "collaborator",
      canTransactions: row.canTransactions,
      canIncome: row.canIncome,
      canExpense: row.canExpense,
      canAnalytics: row.canAnalytics,
      canSettings: row.canSettings,
    });
  }

  await db
    .update(bookInvites)
    .set({
      status: "accepted",
      acceptedAt: new Date(),
      acceptedUserId: userId,
    })
    .where(eq(bookInvites.id, row.id));

  const [book] = await db.select().from(books).where(eq(books.id, row.bookId)).limit(1);

  await logBookActivity({
    bookId: row.bookId,
    actorId: userId,
    actorName: userName,
    action: "invite.accepted",
    summary: `${userName} joined ${book?.name ?? "the book"}`,
  });

  if (book) {
    await createNotification({
      userId: book.userId,
      title: "Invite accepted",
      message: `${userName} can now see ${book.name}.`,
      type: "success",
    });
    await createNotification({
      userId,
      title: "You're in",
      message: `You now have access to ${book.name}.`,
      type: "success",
    });
  }

  return { email: row.email, bookId: row.bookId, created: !existing };
}

export async function listBookSharing(ownerId: string, bookId: string) {
  const members = await db
    .select({
      id: bookMembers.id,
      userId: bookMembers.userId,
      name: users.name,
      email: users.email,
      joinedAt: bookMembers.createdAt,
      canTransactions: bookMembers.canTransactions,
      canIncome: bookMembers.canIncome,
      canExpense: bookMembers.canExpense,
      canAnalytics: bookMembers.canAnalytics,
      canSettings: bookMembers.canSettings,
    })
    .from(bookMembers)
    .innerJoin(users, eq(bookMembers.userId, users.id))
    .where(eq(bookMembers.bookId, bookId))
    .orderBy(desc(bookMembers.createdAt));

  const invites = await db
    .select({
      id: bookInvites.id,
      name: bookInvites.name,
      email: bookInvites.email,
      phone: bookInvites.phone,
      status: bookInvites.status,
      createdAt: bookInvites.createdAt,
      expiresAt: bookInvites.expiresAt,
      canTransactions: bookInvites.canTransactions,
      canIncome: bookInvites.canIncome,
      canExpense: bookInvites.canExpense,
      canAnalytics: bookInvites.canAnalytics,
      canSettings: bookInvites.canSettings,
    })
    .from(bookInvites)
    .where(and(eq(bookInvites.bookId, bookId), eq(bookInvites.inviterId, ownerId)))
    .orderBy(desc(bookInvites.createdAt))
    .limit(50);

  const activity = await db
    .select({
      id: bookActivity.id,
      actorName: bookActivity.actorName,
      action: bookActivity.action,
      summary: bookActivity.summary,
      createdAt: bookActivity.createdAt,
    })
    .from(bookActivity)
    .where(eq(bookActivity.bookId, bookId))
    .orderBy(desc(bookActivity.createdAt))
    .limit(40);

  return {
    members: members.map((m) => ({
      ...m,
      joinedAt: m.joinedAt.toISOString(),
    })),
    invites: invites.map((i) => ({
      ...i,
      createdAt: i.createdAt.toISOString(),
      expiresAt: i.expiresAt.toISOString(),
    })),
    activity: activity.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

export async function resendInvite(owner: { id: string; name: string; email: string }, inviteId: string) {
  const [row] = await db
    .select()
    .from(bookInvites)
    .where(and(eq(bookInvites.id, inviteId), eq(bookInvites.inviterId, owner.id)))
    .limit(1);
  if (!row) throw jsonError("Invite not found", 404);
  if (row.status !== "pending") throw jsonError("Only pending invites can be resent", 400);

  const [book] = await db.select().from(books).where(eq(books.id, row.bookId)).limit(1);
  if (!book) throw jsonError("Book not found", 404);

  return sendBookInvite(owner, book, {
    bookId: book.id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? "",
    canTransactions: row.canTransactions,
    canIncome: row.canIncome,
    canExpense: row.canExpense,
    canAnalytics: row.canAnalytics,
    canSettings: row.canSettings,
  });
}

export async function removeBookMember(ownerId: string, memberId: string) {
  const [row] = await db
    .select({
      memberId: bookMembers.id,
      userId: bookMembers.userId,
      bookId: bookMembers.bookId,
      bookName: books.name,
      ownerUserId: books.userId,
      name: users.name,
      email: users.email,
    })
    .from(bookMembers)
    .innerJoin(books, eq(bookMembers.bookId, books.id))
    .innerJoin(users, eq(bookMembers.userId, users.id))
    .where(eq(bookMembers.id, memberId))
    .limit(1);

  if (!row || row.ownerUserId !== ownerId) throw jsonError("Member not found", 404);
  if (row.userId === ownerId) throw jsonError("You can't remove yourself", 400);

  const [owner] = await db.select({ name: users.name }).from(users).where(eq(users.id, ownerId)).limit(1);

  await logBookActivity({
    bookId: row.bookId,
    actorId: ownerId,
    actorName: owner?.name ?? "Owner",
    action: "member.removed",
    summary: `${owner?.name ?? "Owner"} removed ${row.name} from ${row.bookName}`,
  });

  await createNotification({
    userId: ownerId,
    title: "Member removed",
    message: `${row.name} was permanently deleted from Hisab Kitab.`,
    type: "warning",
  });

  await blockEmail(row.email);
  const wiped = await permanentlyDeleteUser(row.userId);
  if (!wiped) throw jsonError("Couldn't delete this account from the database", 500);

  return { id: memberId };
}

export async function updateMemberAccess(ownerId: string, memberId: string, flags: AccessFlags) {
  const [row] = await db
    .select({
      memberId: bookMembers.id,
      userId: bookMembers.userId,
      bookId: bookMembers.bookId,
      bookName: books.name,
      ownerUserId: books.userId,
      name: users.name,
    })
    .from(bookMembers)
    .innerJoin(books, eq(bookMembers.bookId, books.id))
    .innerJoin(users, eq(bookMembers.userId, users.id))
    .where(eq(bookMembers.id, memberId))
    .limit(1);

  if (!row || row.ownerUserId !== ownerId) throw jsonError("Member not found", 404);
  if (row.userId === ownerId) throw jsonError("You can't edit your own access this way", 400);

  const access = normalizeAccessFlags(flags);
  await db.update(bookMembers).set(access).where(eq(bookMembers.id, memberId));

  const [owner] = await db.select({ name: users.name }).from(users).where(eq(users.id, ownerId)).limit(1);
  await logBookActivity({
    bookId: row.bookId,
    actorId: ownerId,
    actorName: owner?.name ?? "Owner",
    action: "member.updated",
    summary: `${owner?.name ?? "Owner"} updated ${row.name}'s access on ${row.bookName}`,
  });
  await touchBook(row.bookId);

  return { id: memberId, ...access };
}

export async function updateInviteAccess(ownerId: string, inviteId: string, flags: AccessFlags) {
  const [row] = await db
    .select()
    .from(bookInvites)
    .where(and(eq(bookInvites.id, inviteId), eq(bookInvites.inviterId, ownerId)))
    .limit(1);
  if (!row) throw jsonError("Invite not found", 404);
  if (row.status !== "pending") throw jsonError("Only pending invites can be edited", 400);

  const access = normalizeAccessFlags(flags);
  await db.update(bookInvites).set(access).where(eq(bookInvites.id, inviteId));
  await logBookActivity({
    bookId: row.bookId,
    actorId: ownerId,
    actorName: "Owner",
    action: "invite.updated",
    summary: `Access for ${row.name} was updated`,
  });
  await touchBook(row.bookId);

  return { id: inviteId, ...access };
}

export async function revokeInvite(ownerId: string, inviteId: string) {
  const [row] = await db
    .select()
    .from(bookInvites)
    .where(and(eq(bookInvites.id, inviteId), eq(bookInvites.inviterId, ownerId)))
    .limit(1);
  if (!row) throw jsonError("Invite not found", 404);
  if (row.status !== "pending") throw jsonError("Only pending invites can be cancelled", 400);

  await db.update(bookInvites).set({ status: "revoked" }).where(eq(bookInvites.id, inviteId));

  await logBookActivity({
    bookId: row.bookId,
    actorId: ownerId,
    actorName: "Owner",
    action: "invite.revoked",
    summary: `Invite to ${row.name} was cancelled`,
  });
}
