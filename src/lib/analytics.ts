import {
  and,
  desc,
  eq,
  gte,
  lte,
  sql,
  sum,
} from "drizzle-orm";
import { db } from "@/db";
import { categories, transactions } from "@/db/schema";
import { DateRangeKey, getDateRange } from "@/lib/date-ranges";
import { percentChange } from "@/lib/currency";
import { calendarYmd } from "@/lib/timezone";

function toNumber(value: string | null | undefined): number {
  if (!value) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function scoped(_userId: string, bookId: string) {
  return eq(transactions.bookId, bookId);
}

async function sumByType(
  userId: string,
  bookId: string,
  type: "income" | "expense",
  from: Date,
  to: Date
) {
  const [row] = await db
    .select({ total: sum(transactions.amount) })
    .from(transactions)
    .where(
      and(
        scoped(userId, bookId),
        eq(transactions.type, type),
        gte(transactions.date, from),
        lte(transactions.date, to)
      )
    );

  return toNumber(row?.total);
}

async function sumAllByType(bookId: string, type: "income" | "expense") {
  const [row] = await db
    .select({ total: sum(transactions.amount) })
    .from(transactions)
    .where(and(eq(transactions.bookId, bookId), eq(transactions.type, type)));

  return toNumber(row?.total);
}

export async function getDashboardStats(
  userId: string,
  bookId: string,
  rangeKey: DateRangeKey = "this_month",
  customFrom?: Date,
  customTo?: Date
) {
  const { from, to, previousFrom, previousTo } = getDateRange(
    rangeKey,
    customFrom,
    customTo
  );

  const [
    income,
    expense,
    prevIncome,
    prevExpense,
    allIncome,
    allExpense,
    monthIncome,
    monthExpense,
  ] = await Promise.all([
    sumByType(userId, bookId, "income", from, to),
    sumByType(userId, bookId, "expense", from, to),
    sumByType(userId, bookId, "income", previousFrom, previousTo),
    sumByType(userId, bookId, "expense", previousFrom, previousTo),
    sumAllByType(bookId, "income"),
    sumAllByType(bookId, "expense"),
    sumByType(userId, bookId, "income", getDateRange("this_month").from, getDateRange("this_month").to),
    sumByType(userId, bookId, "expense", getDateRange("this_month").from, getDateRange("this_month").to),
  ]);

  const savings = income - expense;
  const prevSavings = prevIncome - prevExpense;
  const balance = allIncome - allExpense;
  const netSavingsAll = balance;

  return {
    range: { from: from.toISOString(), to: to.toISOString(), key: rangeKey },
    cards: {
      totalBalance: {
        value: balance,
        change: percentChange(balance, allIncome - allExpense - savings + prevSavings),
      },
      totalIncome: {
        value: allIncome,
        change: percentChange(income, prevIncome),
      },
      totalExpenses: {
        value: allExpense,
        change: percentChange(expense, prevExpense),
      },
      netSavings: {
        value: netSavingsAll,
        change: percentChange(savings, prevSavings),
      },
      monthIncome: {
        value: monthIncome,
        change: percentChange(monthIncome, prevIncome),
      },
      monthExpenses: {
        value: monthExpense,
        change: percentChange(monthExpense, prevExpense),
      },
      periodIncome: { value: income, change: percentChange(income, prevIncome) },
      periodExpenses: {
        value: expense,
        change: percentChange(expense, prevExpense),
      },
      periodSavings: {
        value: savings,
        change: percentChange(savings, prevSavings),
      },
    },
  };
}

export async function getIncomeVsExpenseSeries(
  userId: string,
  bookId: string,
  rangeKey: DateRangeKey = "this_month",
  customFrom?: Date,
  customTo?: Date
) {
  const bounds = getDateRange(rangeKey, customFrom, customTo);
  let from = bounds.from;
  let to = bounds.to;
  const now = new Date();
  if (to > now && rangeKey !== "custom") to = now;

  const dayCount = Math.max(1, Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1);
  const useMonthly = dayCount > 45;
  const bucketExpr = useMonthly
    ? sql<string>`to_char(date_trunc('month', ${transactions.date} AT TIME ZONE 'Asia/Karachi'), 'YYYY-MM')`
    : sql<string>`to_char((${transactions.date} AT TIME ZONE 'Asia/Karachi')::date, 'YYYY-MM-DD')`;

  const rows = await db
    .select({
      bucket: bucketExpr,
      type: transactions.type,
      total: sql<string>`coalesce(sum(${transactions.amount}), 0)::text`,
    })
    .from(transactions)
    .where(and(scoped(userId, bookId), gte(transactions.date, from), lte(transactions.date, to)))
    .groupBy(bucketExpr, transactions.type);

  const totals = new Map<string, { income: number; expense: number }>();
  for (const row of rows) {
    const cur = totals.get(row.bucket) ?? { income: 0, expense: 0 };
    if (row.type === "income") cur.income += toNumber(row.total);
    else cur.expense += toNumber(row.total);
    totals.set(row.bucket, cur);
  }

  const round = (n: number) => Math.round(n * 100) / 100;
  const pad = (n: number) => String(n).padStart(2, "0");

  if (useMonthly) {
    const start = calendarYmd(from);
    const end = calendarYmd(to);
    const points: {
      label: string;
      key: string;
      granularity: "month";
      income: number;
      expense: number;
      savings: number;
    }[] = [];
    let y = start.year;
    let m = start.month;
    while (y < end.year || (y === end.year && m <= end.month)) {
      const key = `${y}-${pad(m)}`;
      const point = totals.get(key) ?? { income: 0, expense: 0 };
      points.push({
        label: key,
        key,
        granularity: "month",
        income: round(point.income),
        expense: round(point.expense),
        savings: round(point.income - point.expense),
      });
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
    return points;
  }

  const points: {
    label: string;
    key: string;
    granularity: "day" | "weekday";
    income: number;
    expense: number;
    savings: number;
  }[] = [];
  const granularity = dayCount <= 7 ? "weekday" : "day";
  for (let t = from.getTime(); t <= to.getTime(); t += 86_400_000) {
    const { year, month, day } = calendarYmd(new Date(t));
    const key = `${year}-${pad(month)}-${pad(day)}`;
    const point = totals.get(key) ?? { income: 0, expense: 0 };
    points.push({
      label: key,
      key,
      granularity,
      income: round(point.income),
      expense: round(point.expense),
      savings: round(point.income - point.expense),
    });
  }
  return points;
}

export async function getCategoryBreakdown(
  userId: string,
  bookId: string,
  type: "income" | "expense",
  rangeKey: DateRangeKey = "this_month",
  customFrom?: Date,
  customTo?: Date
) {
  const { from, to } = getDateRange(rangeKey, customFrom, customTo);

  const rows = await db
    .select({
      categoryId: transactions.categoryId,
      categoryName: categories.name,
      categoryColor: categories.color,
      total: sum(transactions.amount),
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(
      and(
        scoped(userId, bookId),
        eq(transactions.type, type),
        gte(transactions.date, from),
        lte(transactions.date, to)
      )
    )
    .groupBy(transactions.categoryId, categories.name, categories.color)
    .orderBy(desc(sum(transactions.amount)));

  const total = rows.reduce((acc, r) => acc + toNumber(r.total), 0);

  return rows.map((r) => {
    const value = toNumber(r.total);
    return {
      categoryId: r.categoryId,
      name: r.categoryName || "Uncategorized",
      color: r.categoryColor || "#94A3B8",
      value,
      percentage: total === 0 ? 0 : Math.round((value / total) * 1000) / 10,
    };
  });
}

export async function getRecentTransactions(
  userId: string,
  bookId: string,
  limit = 8
) {
  return db
    .select({
      id: transactions.id,
      title: transactions.title,
      amount: transactions.amount,
      type: transactions.type,
      date: transactions.date,
      paymentMethod: transactions.paymentMethod,
      categoryName: categories.name,
      categoryColor: categories.color,
      categoryIcon: categories.icon,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(scoped(userId, bookId))
    .orderBy(desc(transactions.date))
    .limit(limit);
}

export async function getTopSpendingCategories(
  userId: string,
  bookId: string,
  rangeKey: DateRangeKey = "this_month",
  limit = 5,
  customFrom?: Date,
  customTo?: Date
) {
  const breakdown = await getCategoryBreakdown(userId, bookId, "expense", rangeKey, customFrom, customTo);
  return breakdown.slice(0, limit);
}

export async function getAnalyticsSummary(
  userId: string,
  bookId: string,
  rangeKey: DateRangeKey = "this_month",
  customFrom?: Date,
  customTo?: Date
) {
  const [stats, series, expenseBreakdown, incomeBreakdown, topCategories] =
    await Promise.all([
      getDashboardStats(userId, bookId, rangeKey, customFrom, customTo),
      getIncomeVsExpenseSeries(userId, bookId, rangeKey, customFrom, customTo),
      getCategoryBreakdown(userId, bookId, "expense", rangeKey, customFrom, customTo),
      getCategoryBreakdown(userId, bookId, "income", rangeKey, customFrom, customTo),
      getTopSpendingCategories(userId, bookId, rangeKey, 8, customFrom, customTo),
    ]);

  const insights: string[] = [];
  // Structured insights so the client can render them in any language.
  const insightItems: { code: string; values?: Record<string, string | number> }[] = [];
  const periodIncome = stats.cards.periodIncome.value;
  const periodExpense = stats.cards.periodExpenses.value;
  const savings = stats.cards.periodSavings.value;

  if (periodExpense > periodIncome) {
    insights.push(
      "Expenses exceeded income in this period. Consider reviewing top spending categories."
    );
    insightItems.push({ code: "overspent" });
  } else if (savings > 0) {
    const rate = periodIncome === 0 ? 0 : Math.round((savings / periodIncome) * 100);
    insights.push(
      `You saved ${rate}% of your income in this period. Keep the momentum going.`
    );
    insightItems.push({ code: "savedRate", values: { rate } });
  }

  if (topCategories[0]) {
    insights.push(
      `${topCategories[0].name} is your highest expense category at ${topCategories[0].percentage}% of spending.`
    );
    insightItems.push({
      code: "topCategory",
      values: { name: topCategories[0].name, pct: topCategories[0].percentage },
    });
  }

  if (stats.cards.periodExpenses.change > 20) {
    insights.push(
      "Spending is up more than 20% versus the previous period."
    );
    insightItems.push({ code: "spendingUp" });
  } else if (stats.cards.periodExpenses.change < -10) {
    insights.push(
      "Nice work — spending is down compared with the previous period."
    );
    insightItems.push({ code: "spendingDown" });
  }

  return {
    stats,
    series,
    expenseBreakdown,
    incomeBreakdown,
    topCategories,
    insights,
    insightItems,
  };
}

export async function getTransactionCount(userId: string, bookId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(transactions)
    .where(scoped(userId, bookId));
  return row?.count ?? 0;
}
