import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  lte,
  or,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import { categories, transactions } from "@/db/schema";
import {
  jsonCreated,
  jsonError,
  jsonOk,
  requireSessionUser,
  withOriginGuard,
} from "@/lib/api";
import { notifyBookOwner, requireActiveBook, requirePermission } from "@/lib/books";
import { logBookActivity } from "@/lib/invites";
import { toCalendarUtc } from "@/lib/timezone";
import { createNotification } from "@/lib/notifications";
import {
  transactionQuerySchema,
  transactionSchema,
} from "@/lib/validations/transaction";

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);
    const book = await requireActiveBook(request, user.id);
    requirePermission(book, "transactions");
    const { searchParams } = new URL(request.url);
    const parsed = transactionQuerySchema.safeParse(
      Object.fromEntries(searchParams.entries())
    );

    if (!parsed.success) {
      return jsonError("Invalid query parameters");
    }

    const {
      search,
      type,
      categoryId,
      sortBy,
      sortOrder,
      page,
      pageSize,
      from,
      to,
    } = parsed.data;

    const conditions = [eq(transactions.bookId, book.id)];

    if (type && type !== "all") {
      conditions.push(eq(transactions.type, type));
    }
    if (categoryId) {
      conditions.push(eq(transactions.categoryId, categoryId));
    }
    if (from) {
      conditions.push(gte(transactions.date, new Date(from)));
    }
    if (to) {
      conditions.push(lte(transactions.date, new Date(to)));
    }
    if (search) {
      conditions.push(
        or(
          ilike(transactions.title, `%${search}%`),
          ilike(transactions.description, `%${search}%`)
        )!
      );
    }

    const where = and(...conditions);

    const sortColumn =
      sortBy === "amount"
        ? transactions.amount
        : sortBy === "title"
          ? transactions.title
          : transactions.date;

    const orderFn = sortOrder === "asc" ? asc : desc;

    const [rows, [totalRow], [totals]] = await Promise.all([
      db
        .select({
          id: transactions.id,
          title: transactions.title,
          amount: transactions.amount,
          type: transactions.type,
          date: transactions.date,
          paymentMethod: transactions.paymentMethod,
          description: transactions.description,
          categoryId: transactions.categoryId,
          categoryName: categories.name,
          categoryColor: categories.color,
          categoryIcon: categories.icon,
          createdAt: transactions.createdAt,
        })
        .from(transactions)
        .leftJoin(categories, eq(transactions.categoryId, categories.id))
        .where(where)
        .orderBy(orderFn(sortColumn))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db.select({ total: count() }).from(transactions).where(where),
      db
        .select({
          income: sql<string>`coalesce(sum(case when ${transactions.type} = 'income' then ${transactions.amount} else 0 end), 0)`,
          expense: sql<string>`coalesce(sum(case when ${transactions.type} = 'expense' then ${transactions.amount} else 0 end), 0)`,
        })
        .from(transactions)
        .where(where),
    ]);

    return jsonOk({
      data: rows,
      pagination: {
        page,
        pageSize,
        total: totalRow.total,
        totalPages: Math.max(1, Math.ceil(totalRow.total / pageSize)),
      },
      totals: {
        income: Number(totals.income),
        expense: Number(totals.expense),
        net: Number(totals.income) - Number(totals.expense),
      },
    });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[transactions:GET]", error);
    return jsonError("Failed to load transactions", 500);
  }
}

export async function POST(request: Request) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const user = await requireSessionUser(request);
    const book = await requireActiveBook(request, user.id);
    const body = await request.json();
    const parsed = transactionSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid input");
    }

    requirePermission(book, parsed.data.type === "income" ? "income" : "expense");

    const [row] = await db
      .insert(transactions)
      .values({
        userId: user.id,
        bookId: book.id,
        title: parsed.data.title.trim(),
        amount: parsed.data.amount.toFixed(2),
        type: parsed.data.type,
        categoryId: parsed.data.categoryId,
        date: toCalendarUtc(parsed.data.date),
        paymentMethod: parsed.data.paymentMethod,
        description: parsed.data.description || null,
      })
      .returning();

    const kind = parsed.data.type === "income" ? "Income" : "Expense";
    await createNotification({
      userId: user.id,
      title: `${kind} added`,
      message: `${parsed.data.title} · ${parsed.data.amount.toFixed(2)}`,
      type: "success",
    });
    await notifyBookOwner(
      book,
      user.id,
      `${kind} added`,
      `${user.name} added ${parsed.data.title} · ${parsed.data.amount.toFixed(2)}`
    );
    await logBookActivity({
      bookId: book.id,
      actorId: user.id,
      actorName: user.name,
      action: "transaction.created",
      summary: `${user.name} added ${kind.toLowerCase()} · ${parsed.data.title}`,
    });

    return jsonCreated(row);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[transactions:POST]", error);
    return jsonError("Failed to create transaction", 500);
  }
}
