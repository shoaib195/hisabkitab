import { EventEmitter } from "events";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { books } from "@/db/schema";

const g = globalThis as unknown as { __hisabBookSync?: EventEmitter };
const bus = g.__hisabBookSync ?? (g.__hisabBookSync = new EventEmitter());
bus.setMaxListeners(200);

export function publishBookChange(bookId: string) {
  bus.emit(`book:${bookId}`);
}

export function waitForBookChange(bookId: string, ms: number) {
  return new Promise<void>((resolve) => {
    const onChange = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      bus.off(`book:${bookId}`, onChange);
      resolve();
    }, ms);
    bus.once(`book:${bookId}`, onChange);
  });
}

export async function touchBook(bookId: string) {
  await db.update(books).set({ updatedAt: new Date() }).where(eq(books.id, bookId));
  publishBookChange(bookId);
}

export async function getBookSyncVersion(bookId: string) {
  const [row] = await db
    .select({
      txCount: sql<number>`(select count(*)::int from transactions where book_id = ${bookId}::uuid)`,
      txUpdated: sql<string>`(select coalesce(extract(epoch from max(updated_at))::text, '0') from transactions where book_id = ${bookId}::uuid)`,
      activityAt: sql<string>`(select coalesce(extract(epoch from max(created_at))::text, '0') from book_activity where book_id = ${bookId}::uuid)`,
      memberCount: sql<number>`(select count(*)::int from book_members where book_id = ${bookId}::uuid)`,
      inviteAt: sql<string>`(select coalesce(extract(epoch from max(created_at))::text, '0') from book_invites where book_id = ${bookId}::uuid)`,
      acceptedAt: sql<string>`(select coalesce(extract(epoch from max(accepted_at))::text, '0') from book_invites where book_id = ${bookId}::uuid)`,
      bookUpdated: sql<string>`coalesce(extract(epoch from ${books.updatedAt})::text, '0')`,
    })
    .from(books)
    .where(eq(books.id, bookId))
    .limit(1);

  if (!row) return "0";
  return [
    row.txCount,
    row.txUpdated,
    row.activityAt,
    row.memberCount,
    row.inviteAt,
    row.acceptedAt,
    row.bookUpdated,
  ].join(":");
}
