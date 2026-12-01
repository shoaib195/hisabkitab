import { eq } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { jsonError, jsonOk, requireSessionUser, withOriginGuard } from "@/lib/api";
import { getBookAccess, notifyBookOwner, requirePermission } from "@/lib/books";
import { logBookActivity } from "@/lib/invites";
import { toCalendarUtc } from "@/lib/timezone";
import { createNotification } from "@/lib/notifications";
import { transactionSchema } from "@/lib/validations/transaction";

type Params = { params: Promise<{ id: string }> };

async function requireTxAccess(userId: string, txId: string) {
  const [tx] = await db.select().from(transactions).where(eq(transactions.id, txId)).limit(1);
  if (!tx?.bookId) return null;
  const access = await getBookAccess(userId, tx.bookId);
  if (!access) return null;
  requirePermission(access, "transactions");
  return { tx, book: access.book };
}

export async function GET(request: Request, { params }: Params) {
  try {
    const user = await requireSessionUser(request);
    const { id } = await params;
    const found = await requireTxAccess(user.id, id);
    if (!found) return jsonError("Transaction not found", 404);
    return jsonOk(found.tx);
  } catch (error) {
    if (error instanceof Response) return error;
    return jsonError("Failed to load transaction", 500);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const user = await requireSessionUser(request);
    const { id } = await params;
    const found = await requireTxAccess(user.id, id);
    if (!found) return jsonError("Transaction not found", 404);

    const body = await request.json();
    const parsed = transactionSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid input");
    }

    const [updated] = await db
      .update(transactions)
      .set({
        title: parsed.data.title.trim(),
        amount: parsed.data.amount.toFixed(2),
        type: parsed.data.type,
        categoryId: parsed.data.categoryId,
        date: toCalendarUtc(parsed.data.date),
        paymentMethod: parsed.data.paymentMethod,
        description: parsed.data.description || null,
        updatedAt: new Date(),
      })
      .where(eq(transactions.id, id))
      .returning();

    if (!updated) return jsonError("Transaction not found", 404);

    await createNotification({
      userId: user.id,
      title: "Transaction updated",
      message: `${updated.title} was updated successfully.`,
      type: "info",
    });
    await notifyBookOwner(found.book, user.id, "Transaction updated", `${user.name} updated ${updated.title}`);
    await logBookActivity({
      bookId: found.book.id,
      actorId: user.id,
      actorName: user.name,
      action: "transaction.updated",
      summary: `${user.name} updated ${updated.title}`,
    });

    return jsonOk(updated);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[transactions:PATCH]", error);
    return jsonError("Failed to update transaction", 500);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const user = await requireSessionUser(request);
    const { id } = await params;
    const found = await requireTxAccess(user.id, id);
    if (!found) return jsonError("Transaction not found", 404);

    const [deleted] = await db.delete(transactions).where(eq(transactions.id, id)).returning();
    if (!deleted) return jsonError("Transaction not found", 404);

    await createNotification({
      userId: user.id,
      title: "Transaction deleted",
      message: `${deleted.title} was removed.`,
      type: "warning",
    });
    await notifyBookOwner(found.book, user.id, "Transaction deleted", `${user.name} removed ${deleted.title}`);
    await logBookActivity({
      bookId: found.book.id,
      actorId: user.id,
      actorName: user.name,
      action: "transaction.deleted",
      summary: `${user.name} removed ${deleted.title}`,
    });

    return jsonOk({ message: "Deleted", id });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[transactions:DELETE]", error);
    return jsonError("Failed to delete transaction", 500);
  }
}
