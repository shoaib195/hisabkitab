import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { books, transactions, type Book } from "@/db/schema";
import { jsonError } from "@/lib/api";
import type { BookInput } from "@/lib/validations/book";

export type PublicBook = {
  id: string;
  name: string;
  type: Book["type"];
  currency: string;
  color: string;
  createdAt: string;
};

export function toPublicBook(row: Book): PublicBook {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    currency: row.currency,
    color: row.color,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listBooks(userId: string): Promise<Book[]> {
  let rows = await db
    .select()
    .from(books)
    .where(eq(books.userId, userId))
    .orderBy(books.createdAt);

  if (rows.length === 0) {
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
      rows = [book];
    }
  } else {
    await db
      .update(transactions)
      .set({ bookId: rows[0].id })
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

export async function getBookForUser(userId: string, bookId: string) {
  const [row] = await db
    .select()
    .from(books)
    .where(and(eq(books.id, bookId), eq(books.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function requireActiveBook(request: Request, userId: string): Promise<Book> {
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
