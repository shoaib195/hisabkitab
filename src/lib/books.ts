import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookMembers, books, transactions, type Book } from "@/db/schema";
import { jsonError } from "@/lib/api";
import {
  FULL_BOOK_PERMISSIONS,
  hasBookAccess,
  type BookPermissionKey,
  type BookPermissions,
} from "@/lib/book-access";
import type { BookInput } from "@/lib/validations/book";

export type BookRole = "owner" | "collaborator";
export type { BookPermissionKey, BookPermissions };

export type PublicBook = {
  id: string;
  name: string;
  type: Book["type"];
  currency: string;
  color: string;
  createdAt: string;
  role: BookRole;
  permissions: BookPermissions;
};

export type BookWithAccess = Book & { role: BookRole; permissions: BookPermissions };

export function toPublicBook(
  row: Book,
  role: BookRole = "owner",
  permissions?: BookPermissions
): PublicBook {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    currency: row.currency,
    color: row.color,
    createdAt: row.createdAt.toISOString(),
    role,
    permissions: role === "owner" ? FULL_BOOK_PERMISSIONS : (permissions ?? FULL_BOOK_PERMISSIONS),
  };
}

export async function listBooks(userId: string): Promise<BookWithAccess[]> {
  const owned = await db
    .select()
    .from(books)
    .where(eq(books.userId, userId))
    .orderBy(books.createdAt);

  const sharedRows = await db
    .select({
      book: books,
      canTransactions: bookMembers.canTransactions,
      canIncome: bookMembers.canIncome,
      canExpense: bookMembers.canExpense,
      canAnalytics: bookMembers.canAnalytics,
      canSettings: bookMembers.canSettings,
    })
    .from(bookMembers)
    .innerJoin(books, eq(bookMembers.bookId, books.id))
    .where(eq(bookMembers.userId, userId))
    .orderBy(desc(bookMembers.createdAt));

  const ownedIds = new Set(owned.map((b) => b.id));
  const shared = sharedRows.filter((r) => !ownedIds.has(r.book.id));

  let rows: BookWithAccess[] = [
    ...owned.map((b) => ({ ...b, role: "owner" as const, permissions: FULL_BOOK_PERMISSIONS })),
    ...shared.map((r) => ({
      ...r.book,
      role: "collaborator" as const,
      permissions: {
        transactions: r.canTransactions,
        income: r.canIncome,
        expense: r.canExpense,
        analytics: r.canAnalytics,
        settings: r.canSettings,
      },
    })),
  ];

  if (owned.length === 0 && shared.length === 0) {
    const [countRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(transactions)
      .where(eq(transactions.userId, userId));

    if ((countRow?.count ?? 0) > 0) {
      const book = await createBook(userId, {
        name: "Personal",
        type: "personal",
        currency: "PKR",
        color: "#047857",
      });
      await db
        .update(transactions)
        .set({ bookId: book.id })
        .where(and(eq(transactions.userId, userId), isNull(transactions.bookId)));
      rows = [{ ...book, role: "owner", permissions: FULL_BOOK_PERMISSIONS }];
    }
  } else if (owned.length > 0) {
    await db
      .update(transactions)
      .set({ bookId: owned[0].id })
      .where(and(eq(transactions.userId, userId), isNull(transactions.bookId)));
  }

  return rows;
}

export async function createBook(userId: string, input: BookInput): Promise<Book> {
  const [row] = await db
    .insert(books)
    .values({
      userId,
      name: input.name.trim(),
      type: input.type,
      currency: input.currency ?? "PKR",
      color: input.color ?? "#047857",
    })
    .returning();
  return row;
}

export async function getBookAccess(userId: string, bookId: string) {
  const [owned] = await db
    .select()
    .from(books)
    .where(and(eq(books.id, bookId), eq(books.userId, userId)))
    .limit(1);
  if (owned) {
    return { book: owned, role: "owner" as const, permissions: FULL_BOOK_PERMISSIONS };
  }

  const [member] = await db
    .select({
      book: books,
      canTransactions: bookMembers.canTransactions,
      canIncome: bookMembers.canIncome,
      canExpense: bookMembers.canExpense,
      canAnalytics: bookMembers.canAnalytics,
      canSettings: bookMembers.canSettings,
    })
    .from(bookMembers)
    .innerJoin(books, eq(bookMembers.bookId, books.id))
    .where(and(eq(bookMembers.bookId, bookId), eq(bookMembers.userId, userId)))
    .limit(1);
  if (member) {
    return {
      book: member.book,
      role: "collaborator" as const,
      permissions: {
        transactions: member.canTransactions,
        income: member.canIncome,
        expense: member.canExpense,
        analytics: member.canAnalytics,
        settings: member.canSettings,
      } satisfies BookPermissions,
    };
  }

  return null;
}

export function requirePermission(
  access: { role: BookRole; permissions?: BookPermissions },
  key: BookPermissionKey
) {
  if (hasBookAccess(access.role, access.permissions, key)) return;
  throw jsonError("You don't have access to this", 403, { code: "FORBIDDEN" });
}

export async function getBookForUser(userId: string, bookId: string) {
  const access = await getBookAccess(userId, bookId);
  return access?.role === "owner" ? access.book : null;
}

export async function requireActiveBook(request: Request, userId: string): Promise<BookWithAccess> {
  const rows = await listBooks(userId);
  if (rows.length === 0) {
    throw jsonError("Create a book first", 409, { code: "BOOK_REQUIRED" });
  }

  const requested =
    request.headers.get("x-book-id") ||
    new URL(request.url).searchParams.get("bookId");

  if (requested) {
    const match = rows.find((b) => b.id === requested);
    if (!match) throw jsonError("Book not found", 404, { code: "BOOK_NOT_FOUND" });
    return match;
  }

  return rows[0];
}

export async function notifyBookOwner(
  book: Book,
  actorId: string,
  title: string,
  message: string
) {
  if (book.userId === actorId) return;
  const { createNotification } = await import("@/lib/notifications");
  await createNotification({
    userId: book.userId,
    title,
    message,
    type: "info",
  });
}

export async function requireOwnedBook(userId: string, bookId: string): Promise<Book> {
  const book = await getBookForUser(userId, bookId);
  if (!book) throw jsonError("Only the book owner can do that", 403, { code: "OWNER_REQUIRED" });
  return book;
}
