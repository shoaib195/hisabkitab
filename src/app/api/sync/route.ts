import { jsonError, jsonOk, requireSessionUser } from "@/lib/api";
import { getBookSyncVersion, waitForBookChange } from "@/lib/book-sync";
import { requireActiveBook } from "@/lib/books";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);
    const book = await requireActiveBook(request, user.id);
    const url = new URL(request.url);
    const since = url.searchParams.get("since") ?? "";
    const wait = url.searchParams.get("wait") === "1";

    let version = await getBookSyncVersion(book.id);
    const deadline = Date.now() + 8_000;

    while (
      wait &&
      since &&
      version === since &&
      Date.now() < deadline &&
      !request.signal.aborted
    ) {
      await waitForBookChange(book.id, 400);
      if (request.signal.aborted) break;
      version = await getBookSyncVersion(book.id);
    }

    return jsonOk(
      { version, bookId: book.id },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[sync]", error);
    return jsonError("Failed to sync", 500);
  }
}
