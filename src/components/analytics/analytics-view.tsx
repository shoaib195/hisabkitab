"use client";

import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Lightbulb,
  PiggyBank,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Trophy,
} from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { DateRangeFilter } from "@/components/shared/date-range-filter";
import { IncomeExpenseChart } from "@/components/charts/income-expense-chart";
import { CategoryPieChart } from "@/components/charts/category-pie-chart";
import { SavingsTrendChart } from "@/components/charts/savings-trend-chart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DateRangeKey } from "@/lib/date-ranges";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { useBooks } from "@/components/books/use-books";
import { useGetAnalyticsQuery, useGetProfileQuery } from "@/store/api/hisab-api";

const insightMeta: Record<string, { icon: typeof Lightbulb; className: string }> = {
  overspent: { icon: TriangleAlert, className: "bg-expense/10 text-expense" },
  savedRate: { icon: PiggyBank, className: "bg-savings/12 text-savings" },
  topCategory: { icon: Trophy, className: "bg-info/10 text-info" },
  spendingUp: { icon: TrendingUp, className: "bg-expense/10 text-expense" },
  spendingDown: { icon: TrendingDown, className: "bg-income/10 text-income" },
};

export function AnalyticsView() {
  const { t, f, money, category, msg } = useLanguage();
  const [range, setRange] = useState<DateRangeKey>("last_3_months");
  const [customFrom, setCustomFrom] = useState<Date>();
  const [customTo, setCustomTo] = useState<Date>();
  const { data: profile } = useGetProfileQuery();
  const { active, switching } = useBooks();
  const currency = active?.currency ?? profile?.preferences.currency ?? "PKR";

  const { data, isFetching, isError, error, refetch } = useGetAnalyticsQuery(
    {
      range,
      from: range === "custom" && customFrom ? customFrom.toISOString() : undefined,
      to: range === "custom" && customTo ? customTo.toISOString() : undefined,
      bookId: active?.id,
    },
    { pollingInterval: 30_000, skip: !active }
  );

  const loading = switching || (isFetching && !data);
  const cards = data?.stats.cards;
  const insights = data?.insightItems ?? [];

  return (
    <div className="flex min-h-0 flex-col gap-4 sm:gap-6 lg:flex-1">
      <div className="flex items-center gap-2">
        <DateRangeFilter
          className="min-w-0 flex-1 sm:flex-none"
          value={range}
          onChange={(key, from, to) => {
            setRange(key);
            setCustomFrom(from);
            setCustomTo(to);
          }}
        />
        <Button variant="outline" size="icon" className="shrink-0 sm:h-10 sm:w-auto sm:px-4" onClick={() => refetch()} disabled={isFetching} aria-label={t.common.refresh}>
          <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
          <span className="hidden sm:inline">{t.common.refresh}</span>
        </Button>
      </div>

      {isError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <p className="text-sm font-medium text-destructive">
            {msg((error as { data?: { error?: string } })?.data?.error, t.analytics.loadFailed)}
          </p>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            {t.common.retry}
          </Button>
        </div>
      )}

      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <StatCard tone="brand" title={t.stats.netPosition} value={cards?.netSavings.value ?? 0} change={cards?.netSavings.change ?? 0} icon={Landmark} currency={currency} loading={loading} />
        <StatCard tone="income" title={t.stats.periodIncome} value={cards?.periodIncome.value ?? 0} change={cards?.periodIncome.change ?? 0} icon={ArrowDownLeft} currency={currency} loading={loading} />
        <StatCard tone="expense" title={t.stats.periodExpenses} value={cards?.periodExpenses.value ?? 0} change={cards?.periodExpenses.change ?? 0} icon={ArrowUpRight} currency={currency} invertChange loading={loading} />
        <StatCard tone="savings" title={t.stats.periodSavings} value={cards?.periodSavings.value ?? 0} change={cards?.periodSavings.change ?? 0} icon={PiggyBank} currency={currency} loading={loading} />
        <StatCard tone="info" title={t.stats.allIncome} value={cards?.totalIncome.value ?? 0} change={cards?.totalIncome.change ?? 0} icon={ArrowDownLeft} currency={currency} loading={loading} />
        <StatCard tone="expense" title={t.stats.allExpenses} value={cards?.totalExpenses.value ?? 0} change={cards?.totalExpenses.change ?? 0} icon={ArrowUpRight} currency={currency} invertChange loading={loading} />
      </div>

      {insights.length > 0 && (
        <section
          aria-labelledby="insights-title"
          className="relative isolate overflow-hidden rounded-3xl bg-navy-gradient p-5 text-white shadow-[0_24px_50px_-24px_rgb(11_27_51/0.7)] sm:p-6"
        >
          <div aria-hidden className="bg-grid-light absolute inset-0 -z-10 opacity-40" />
          <div aria-hidden className="absolute -end-10 -top-16 -z-10 size-56 rounded-full bg-amber-300/15 blur-3xl" />
          <h3 id="insights-title" className="flex items-center gap-2.5 font-display text-lg font-bold">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gold-gradient text-[#3b2503]">
              <Lightbulb className="size-[18px]" />
            </span>
            {t.analytics.insights}
          </h3>
          <ul className="stagger mt-4 grid gap-2.5 md:grid-cols-2">
            {insights.map((item) => {
              const meta = insightMeta[item.code] ?? insightMeta.topCategory;
              const template = (t.analytics.insight as Record<string, string>)[item.code];
              if (!template) return null;
              const values = { ...item.values };
              if (item.code === "topCategory" && typeof values.name === "string") values.name = category(values.name);
              return (
                <li key={item.code} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 text-sm leading-relaxed text-white/90 backdrop-blur-sm">
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/90", meta.className)}>
                    <meta.icon className="size-4" />
                  </span>
                  <span className="pt-1">{f(template, values)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="grid min-h-0 gap-4 lg:grid-cols-12 lg:flex-1 [&>*]:min-w-0">
        <div className="lg:col-span-7">
          <IncomeExpenseChart data={data?.series ?? []} currency={currency} loading={loading} />
        </div>
        <div className="lg:col-span-5">
          <SavingsTrendChart data={data?.series ?? []} currency={currency} loading={loading} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <CategoryPieChart data={data?.expenseBreakdown ?? []} currency={currency} loading={loading} title={t.analytics.expenseDistribution} />
        <CategoryPieChart data={data?.incomeBreakdown ?? []} currency={currency} loading={loading} title={t.analytics.incomeDistribution} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">{t.analytics.highestSpending}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {loading && Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-muted" />)}
          {!loading && (data?.topCategories?.length ?? 0) === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">{t.analytics.noSpending}</p>
          )}
          <ol className="stagger grid gap-2 md:grid-cols-2">
            {data?.topCategories?.map((cat, index) => (
              <li
                key={cat.name}
                className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-border/70 p-3.5 transition-[border-color,box-shadow] duration-200 hover:border-primary/30 hover:shadow-card"
              >
                <span
                  aria-hidden
                  className="absolute inset-y-0 start-0 origin-left animate-[grow-x_0.9s_cubic-bezier(0.22,1,0.36,1)_both] opacity-[0.08] rtl:origin-right"
                  style={{ width: `${cat.percentage}%`, background: cat.color }}
                />
                <span
                  className={cn(
                    "num relative flex size-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold",
                    index === 0 ? "bg-gold-gradient text-[#3b2503] shadow-md shadow-amber-500/25" : "bg-muted text-muted-foreground"
                  )}
                >
                  {index + 1}
                </span>
                <span className="relative size-3 shrink-0 rounded-[4px]" style={{ background: cat.color }} />
                <div className="relative min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{category(cat.name)}</p>
                  <p className="text-xs text-muted-foreground">{f(t.analytics.ofExpenses, { pct: cat.percentage })}</p>
                </div>
                <p className="num relative shrink-0 text-sm font-bold tabular-nums sm:text-base">{money(cat.value, currency)}</p>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
