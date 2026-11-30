import {
  and,
  asc,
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
import {
  eachDayOfInterval,
  eachMonthOfInterval,
  format,
  startOfMonth,
} from "date-fns";

function toNumber(value: string | null | undefined): number {
  if (!value) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

async function sumByType(
  userId: string,
  type: "income" | "expense",
  from: Date,
  to: Date
) {
  const [row] = await db
    .select({ total: sum(transactions.amount) })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        eq(transactions.type, type),
        gte(transactions.date, from),
        lte(transactions.date, to)
      )
    );

  return toNumber(row?.total);
}

export async function getDashboardStats(
  userId: string,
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
    sumByType(userId, "income", from, to),
    sumByType(userId, "expense", from, to),
    sumByType(userId, "income", previousFrom, previousTo),
    sumByType(userId, "expense", previousFrom, previousTo),
    sumByType(userId, "income", new Date(0), new Date()),
    sumByType(userId, "expense", new Date(0), new Date()),
    sumByType(
      userId,
      "income",
      startOfMonth(new Date()),
      getDateRange("this_month").to
    ),
    sumByType(
      userId,
      "expense",
      startOfMonth(new Date()),
      getDateRange("this_month").to
    ),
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
  rangeKey: DateRangeKey = "this_month",
  customFrom?: Date,
  customTo?: Date
) {
  const { from, to } = getDateRange(rangeKey, customFrom, customTo);
  const days = eachDayOfInterval({ start: from, end: to });
  const useMonthly = days.length > 45;

  const rows = await db
    .select({
      date: transactions.date,
      type: transactions.type,
      amount: transactions.amount,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        gte(transactions.date, from),
        lte(transactions.date, to)
      )
    )
    .orderBy(asc(transactions.date));

  if (useMonthly) {
    const months = eachMonthOfInterval({ start: from, end: to });
    return months.map((month) => {
      const key = format(month, "yyyy-MM");
      let income = 0;
      let expense = 0;
      for (const row of rows) {
        if (format(row.date, "yyyy-MM") === key) {
          if (row.type === "income") income += toNumber(row.amount);
          else expense += toNumber(row.amount);
        }
      }
      return {
        label: format(month, "MMM yyyy"),
        key,
        granularity: "month" as const,
        income: Math.round(income * 100) / 100,
        expense: Math.round(expense * 100) / 100,
        savings: Math.round((income - expense) * 100) / 100,
      };
    });
  }

  return days.map((day) => {
    const key = format(day, "yyyy-MM-dd");
    let income = 0;
    let expense = 0;
    for (const row of rows) {
      if (format(row.date, "yyyy-MM-dd") === key) {
        if (row.type === "income") income += toNumber(row.amount);
        else expense += toNumber(row.amount);
      }
    }
    return {
      label: format(day, days.length <= 7 ? "EEE" : "dd MMM"),
      key,
      granularity: (days.length <= 7 ? "weekday" : "day") as "weekday" | "day",
      income: Math.round(income * 100) / 100,
      expense: Math.round(expense * 100) / 100,
      savings: Math.round((income - expense) * 100) / 100,
    };
  });
}

export async function getCategoryBreakdown(
  userId: string,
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
        eq(transactions.userId, userId),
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

export async function getRecentTransactions(userId: string, limit = 8) {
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
    .where(eq(transactions.userId, userId))
    .orderBy(desc(transactions.date))
    .limit(limit);
}

export async function getTopSpendingCategories(
  userId: string,
  rangeKey: DateRangeKey = "this_month",
  limit = 5
) {
  const breakdown = await getCategoryBreakdown(userId, "expense", rangeKey);
  return breakdown.slice(0, limit);
}

export async function getAnalyticsSummary(
  userId: string,
  rangeKey: DateRangeKey = "this_month",
  customFrom?: Date,
  customTo?: Date
) {
  const [stats, series, expenseBreakdown, incomeBreakdown, topCategories] =
    await Promise.all([
      getDashboardStats(userId, rangeKey, customFrom, customTo),
      getIncomeVsExpenseSeries(userId, rangeKey, customFrom, customTo),
      getCategoryBreakdown(userId, "expense", rangeKey, customFrom, customTo),
      getCategoryBreakdown(userId, "income", rangeKey, customFrom, customTo),
      getTopSpendingCategories(userId, rangeKey, 8),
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

export async function getTransactionCount(userId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(transactions)
    .where(eq(transactions.userId, userId));
  return row?.count ?? 0;
}
