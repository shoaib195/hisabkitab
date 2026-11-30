import { db } from "@/db";
import { notifications } from "@/db/schema";

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type?: "success" | "error" | "warning" | "info" | "security";
}) {
  const [row] = await db
    .insert(notifications)
    .values({
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type ?? "info",
    })
    .returning();

  return row;
}
