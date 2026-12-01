import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { books } from "@/db/schema";
import {
  jsonError,
  jsonOk,
  requireSessionUser,
  withOriginGuard,
} from "@/lib/api";
import { publishBookChange } from "@/lib/book-sync";
import { getBookForUser, toPublicBook } from "@/lib/books";
import { createNotification } from "@/lib/notifications";
import { bookPatchSchema } from "@/lib/validations/book";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const user = await requireSessionUser(request);
    const { id } = await params;
    const existing = await getBookForUser(user.id, id);
    if (!existing) return jsonError("Book not found", 404);

    const body = await request.json();
    const parsed = bookPatchSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid input");
    }

    const [updated] = await db
      .update(books)
      .set({
        ...parsed.data,
        name: parsed.data.name?.trim() ?? existing.name,
        updatedAt: new Date(),
      })
      .where(and(eq(books.id, id), eq(books.userId, user.id)))
      .returning();

    publishBookChange(updated.id);
    return jsonOk(toPublicBook(updated));
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[books:PATCH]", error);
    return jsonError("Failed to update book", 500);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const user = await requireSessionUser(request);
    const { id } = await params;
    const existing = await getBookForUser(user.id, id);
    if (!existing) return jsonError("Book not found", 404);

    const [countRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(books)
      .where(eq(books.userId, user.id));

    if ((countRow?.count ?? 0) <= 1) {
      return jsonError("You need at least one book", 400, { code: "LAST_BOOK" });
    }

    await db.delete(books).where(and(eq(books.id, id), eq(books.userId, user.id)));

    await createNotification({
      userId: user.id,
      title: "Book deleted",
      message: `${existing.name} and its transactions were removed.`,
      type: "warning",
    });

    return jsonOk({ id });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[books:DELETE]", error);
    return jsonError("Failed to delete book", 500);
  }
}
