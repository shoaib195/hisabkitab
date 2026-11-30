import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { jsonError, jsonOk, requireSessionUser } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);

    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(50);

    const unread = rows.filter((n) => !n.read).length;

    return jsonOk({ data: rows, unread });
  } catch (error) {
    if (error instanceof Response) return error;
    return jsonError("Failed to load notifications", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireSessionUser(request);
    const body = await request.json();

    if (body.action === "mark_all_read") {
      await db
        .update(notifications)
        .set({ read: true })
        .where(
          and(
            eq(notifications.userId, user.id),
            eq(notifications.read, false)
          )
        );
      return jsonOk({ message: "All notifications marked as read" });
    }

    if (body.id) {
      await db
        .update(notifications)
        .set({ read: true })
        .where(
          and(
            eq(notifications.id, body.id),
            eq(notifications.userId, user.id)
          )
        );
      return jsonOk({ message: "Marked as read" });
    }

    return jsonError("Invalid request");
  } catch (error) {
    if (error instanceof Response) return error;
    return jsonError("Failed to update notifications", 500);
  }
}
