import { jsonError, jsonOk, requireSessionUser } from "@/lib/api";
import { getAnalyticsSummary } from "@/lib/analytics";
import { requireActiveBook, requirePermission } from "@/lib/books";
import { DateRangeKey } from "@/lib/date-ranges";

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);
    const book = await requireActiveBook(request, user.id);
    requirePermission(book, "analytics");
    const { searchParams } = new URL(request.url);
    const range = (searchParams.get("range") || "this_month") as DateRangeKey;
    const from = searchParams.get("from")
      ? new Date(searchParams.get("from")!)
      : undefined;
    const to = searchParams.get("to")
      ? new Date(searchParams.get("to")!)
      : undefined;

    const data = await getAnalyticsSummary(user.id, book.id, range, from, to);
    return jsonOk(data);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[analytics]", error);
    return jsonError("Failed to load analytics", 500);
  }
}
