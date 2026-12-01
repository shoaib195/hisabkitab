import { db } from "@/db";
import { books } from "@/db/schema";
import {
  jsonCreated,
  jsonError,
  jsonOk,
  requireSessionUser,
  withOriginGuard,
} from "@/lib/api";
import { createBook, listBooks, toPublicBook } from "@/lib/books";
import { createNotification } from "@/lib/notifications";
import { bookSchema } from "@/lib/validations/book";
import { eq } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);
    const rows = await listBooks(user.id);
    return jsonOk({ data: rows.map((row) => toPublicBook(row, row.role, row.permissions)) });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[books:GET]", error);
    return jsonError("Failed to load books", 500);
  }
}

export async function POST(request: Request) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const user = await requireSessionUser(request);
    const body = await request.json();
    const parsed = bookSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid input");
    }

    const existing = await db
      .select({ id: books.id })
      .from(books)
      .where(eq(books.userId, user.id));

    if (existing.length >= 20) {
      return jsonError("You can have at most 20 books", 400);
    }

    const row = await createBook(user.id, parsed.data);

    await createNotification({
      userId: user.id,
      title: "Book added",
      message: `${row.name} is ready. Switch books any time from the sidebar.`,
      type: "success",
    });

    return jsonCreated(toPublicBook(row, "owner"));
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[books:POST]", error);
    return jsonError("Failed to create book", 500);
  }
}
