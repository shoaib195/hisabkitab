import { eq, or, isNull, and } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { DEFAULT_CATEGORIES } from "@/db/seed-categories";

export async function ensureDefaultCategories(userId: string) {
  const existing = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.userId, userId))
    .limit(1);

  if (existing.length > 0) return;

  await db.insert(categories).values(
    DEFAULT_CATEGORIES.map((c) => ({
      userId,
      name: c.name,
      type: c.type,
      icon: c.icon,
      color: c.color,
      isDefault: true,
    }))
  );
}

export async function getUserCategories(
  userId: string,
  type?: "income" | "expense"
) {
  const conditions = [
    or(eq(categories.userId, userId), isNull(categories.userId))!,
  ];

  if (type) {
    conditions.push(eq(categories.type, type));
  }

  return db
    .select()
    .from(categories)
    .where(and(...conditions))
    .orderBy(categories.name);
}
