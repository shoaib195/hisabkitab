import { jsonError, jsonOk, requireSessionUser } from "@/lib/api";
import {
  getDashboardStats,
  getIncomeVsExpenseSeries,
  getCategoryBreakdown,
  getRecentTransactions,
  getTopSpendingCategories,
} from "@/lib/analytics";
import { requireActiveBook } from "@/lib/books";
import { DateRangeKey } from "@/lib/date-ranges";

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);
    const book = await requireActiveBook(request, user.id);
    const { searchParams } = new URL(request.url);
    const range = (searchParams.get("range") || "this_month") as DateRangeKey;
    const from = searchParams.get("from")
      ? new Date(searchParams.get("from")!)
      : undefined;
    const to = searchParams.get("to")
      ? new Date(searchParams.get("to")!)
      : undefined;

    const [stats, series, expenseBreakdown, incomeBreakdown, recent, top] =
      await Promise.all([
        getDashboardStats(user.id, book.id, range, from, to),
        getIncomeVsExpenseSeries(user.id, book.id, range, from, to),
        getCategoryBreakdown(user.id, book.id, "expense", range, from, to),
        getCategoryBreakdown(user.id, book.id, "income", range, from, to),
        getRecentTransactions(user.id, book.id, 8),
        getTopSpendingCategories(user.id, book.id, range, 5, from, to),
      ]);

    return jsonOk({
      stats,
      series,
      expenseBreakdown,
      incomeBreakdown,
      recent,
      topCategories: top,
    });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[dashboard]", error);
    return jsonError("Failed to load dashboard", 500);
  }
}
