"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Percent,
  PiggyBank,
  Plus,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { StatCard, DeltaChip } from "@/components/shared/stat-card";
import { DateRangeFilter } from "@/components/shared/date-range-filter";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { IncomeExpenseChart } from "@/components/charts/income-expense-chart";
import { CategoryPieChart } from "@/components/charts/category-pie-chart";
import { SavingsTrendChart } from "@/components/charts/savings-trend-chart";
import { EmptyState } from "@/components/shared/empty-state";
import { InsightBanner } from "@/components/dashboard/insight-banner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DateRangeKey } from "@/lib/date-ranges";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { useBooks } from "@/components/books/use-books";
import { useGetDashboardQuery, useGetProfileQuery } from "@/store/api/hisab-api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { openAddTransaction } from "@/store/slices/ui-slice";
import type { TransactionListItem } from "@/types";

function useGreeting() {
  const { t } = useLanguage();
  const h = new Date().getHours();
  return h < 12 ? t.dashboard.morning : h < 17 ? t.dashboard.afternoon : t.dashboard.evening;
}

export function TxRow({
  tx,
  currency,
  dateFormat,
  onClick,
}: {
  tx: TransactionListItem;
  currency: string;
  dateFormat?: string;
  onClick?: () => void;
}) {
  const { money, date, category } = useLanguage();
  const income = tx.type === "income";
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      {...(onClick ? { type: "button" as const, onClick } : {})}
      className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-start transition-colors hover:bg-muted/60"
    >
      <span
        className="relative flex size-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
        style={{ background: tx.categoryColor || (income ? "var(--income)" : "var(--expense)") }}
      >
        {category(tx.categoryName).slice(0, 1)}
        <span
          className={cn(
            "absolute -end-1 -bottom-1 flex size-5 items-center justify-center rounded-full ring-2 ring-card",
            income ? "bg-income text-white" : "bg-expense text-white"
          )}
        >
          {income ? <ArrowDownLeft className="size-3" /> : <ArrowUpRight className="size-3" />}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{tx.title}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {category(tx.categoryName)} · <span className="num">{date(tx.date, dateFormat)}</span>
        </span>
      </span>
      <span className={cn("num shrink-0 text-sm font-bold tabular-nums", income ? "text-income" : "text-foreground")}>
        {money(income ? Number(tx.amount) : -Number(tx.amount), currency, { sign: true })}
      </span>
    </Comp>
  );
}

export function DashboardView() {
  const dispatch = useAppDispatch();
  const { t, lang, money, longDay, msg } = useLanguage();
  const greeting = useGreeting();
  const [range, setRange] = useState<DateRangeKey>("last_3_months");
  const [customFrom, setCustomFrom] = useState<Date>();
  const [customTo, setCustomTo] = useState<Date>();

  const authUser = useAppSelector((s) => s.auth.user);
  const { data: profile } = useGetProfileQuery();
  const { active, switching } = useBooks();
  const currency = active?.currency ?? profile?.preferences.currency ?? "PKR";
  const dateFormat = profile?.preferences.dateFormat;
  const firstName = (profile?.user.name || authUser?.name || "").split(" ")[0];

  const { data, isFetching, isError, error, refetch } = useGetDashboardQuery(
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
  const monthIn = cards?.monthIncome.value ?? 0;
  const monthOut = cards?.monthExpenses.value ?? 0;
  const savingsRate = monthIn > 0 ? Math.max(0, Math.round(((monthIn - monthOut) / monthIn) * 100)) : 0;
  const totalIncome = cards?.totalIncome.value ?? 0;
  const overallRate = totalIncome > 0 ? ((cards?.netSavings.value ?? 0) / totalIncome) * 100 : 0;

  return (
    <div className="flex min-h-0 flex-col gap-4 sm:gap-6 lg:flex-1">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p suppressHydrationWarning className="text-[0.8125rem] font-medium text-muted-foreground">
            {longDay(new Date())}
          </p>
          <h2 suppressHydrationWarning className="font-display text-xl font-extrabold tracking-tight sm:text-[1.75rem]">
            {greeting}
            {firstName ? `${lang === "ur" ? "، " : ", "}${firstName}` : ""}
          </h2>
          <p className="mt-0.5 hidden text-sm text-muted-foreground sm:block">{t.dashboard.intro}</p>
        </div>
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
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label={t.common.refresh}
          >
            <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>

      {isError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <p className="text-sm font-medium text-destructive">
            {msg((error as { data?: { error?: string } })?.data?.error, t.dashboard.loadFailed)}
          </p>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            {t.common.retry}
          </Button>
        </div>
      )}

      {/* Row 1 — hero balance card + KPIs */}
      <div className="grid gap-4 lg:grid-cols-12">
        <section
          aria-label={t.stats.totalBalance}
          className="shine relative isolate overflow-hidden rounded-3xl bg-navy-gradient p-4 text-white shadow-[0_24px_50px_-24px_rgb(11_27_51/0.75)] sm:p-7 lg:col-span-7"
        >
          <div aria-hidden className="bg-grid-light absolute inset-0 -z-10 opacity-50 [mask-image:linear-gradient(to_bottom_left,black,transparent_70%)]" />
          <div aria-hidden className="absolute -end-16 -top-20 -z-10 size-64 rounded-full bg-emerald-400/20 blur-3xl" />
          <div aria-hidden className="absolute -bottom-24 start-10 -z-10 size-56 rounded-full bg-amber-300/10 blur-3xl" />

          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-white/70">
                <Wallet className="size-4" aria-hidden />
                {t.stats.totalBalance}
              </p>
              {loading ? (
                <div className="mt-3 h-10 w-52 animate-pulse rounded-xl bg-white/10" />
              ) : (
                <p className="mt-2 font-display text-[1.75rem] leading-none font-extrabold tracking-tight sm:text-5xl">
                  <AnimatedNumber value={cards?.totalBalance.value ?? 0} format={(n) => money(n, currency)} className="num tabular-nums" />
                </p>
              )}
              <div className="mt-3">
                <DeltaChip change={cards?.totalBalance.change ?? 0} onDark />
              </div>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-2.5 py-1 text-[11px] font-semibold text-white/75 sm:flex">
              <ShieldCheck className="size-3.5 text-emerald-300" aria-hidden />
              {active?.name ?? t.dashboard.cardHolder}
            </span>
          </div>

          {/* This month split */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-sm">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-white/65">
                <ArrowDownLeft className="size-3.5 text-emerald-300" aria-hidden />
                {t.stats.monthIncome}
              </p>
              <p className="num mt-1 font-display text-lg font-bold tabular-nums sm:text-xl">{money(monthIn, currency)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-sm">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-white/65">
                <ArrowUpRight className="size-3.5 text-rose-300" aria-hidden />
                {t.stats.monthExpenses}
              </p>
              <p className="num mt-1 font-display text-lg font-bold tabular-nums sm:text-xl">{money(monthOut, currency)}</p>
            </div>
          </div>

          {/* Savings-rate meter */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-semibold text-white/70">
              <span>{t.stats.savingsRate}</span>
              <span className="num text-amber-200">{savingsRate}%</span>
            </div>
            <div
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={savingsRate}
              aria-label={t.stats.savingsRate}
            >
              <div
                className="h-full origin-left animate-[grow-x_1s_cubic-bezier(0.22,1,0.36,1)_both] rounded-full bg-gold-gradient rtl:origin-right"
                style={{ width: `${savingsRate}%` }}
              />
            </div>
          </div>

          {/* Quick actions */}
          <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Button variant="brand" className="w-full sm:w-auto" onClick={() => dispatch(openAddTransaction("income"))}>
              <Plus />
              {t.dashboard.addIncome}
            </Button>
            <Button variant="on-dark" className="w-full sm:w-auto" onClick={() => dispatch(openAddTransaction("expense"))}>
              <ArrowUpRight />
              {t.dashboard.addExpense}
            </Button>
            <Link href="/analytics" className={cn(buttonVariants({ variant: "on-dark" }), "hidden sm:inline-flex")}>
              <BarChart3 />
              {t.dashboard.openAnalytics}
            </Link>
          </div>
        </section>

        <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-5">
          <StatCard tone="income" title={t.stats.totalIncome} value={totalIncome} change={cards?.totalIncome.change ?? 0} icon={ArrowDownLeft} currency={currency} loading={loading} />
          <StatCard tone="expense" title={t.stats.totalExpenses} value={cards?.totalExpenses.value ?? 0} change={cards?.totalExpenses.change ?? 0} icon={ArrowUpRight} currency={currency} invertChange loading={loading} />
          <StatCard tone="savings" title={t.stats.netSavings} value={cards?.netSavings.value ?? 0} change={cards?.netSavings.change ?? 0} icon={PiggyBank} currency={currency} loading={loading} />
          {loading ? (
            <StatCard tone="info" title="" value={0} change={0} icon={Percent} loading />
          ) : (
            <div className="group relative isolate overflow-hidden rounded-2xl border border-border/70 bg-card p-3 shadow-card hover-lift sm:p-5">
              <span aria-hidden className="absolute inset-y-4 start-0 w-1 rounded-e-full bg-info opacity-80" />
              <div className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-info/10 text-info sm:size-10">
                  <Percent className="size-4 sm:size-5" aria-hidden />
                </span>
                <p className="text-[0.8125rem] font-semibold text-muted-foreground">{t.stats.savingsRate}</p>
              </div>
              <p className="num mt-3 font-display text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl">
                {overallRate.toFixed(1)}%
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-info-gradient" style={{ width: `${Math.min(100, Math.max(0, overallRate))}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>

      {!loading && data && active ? (
        <InsightBanner data={data} bookId={active.id} bookName={active.name} currency={currency} />
      ) : null}

      {/* Row 2 — trend + recent activity */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <IncomeExpenseChart data={data?.series ?? []} currency={currency} loading={loading} />
        </div>
        <Card className="min-w-0 lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base sm:text-lg">{t.dashboard.recent}</CardTitle>
            <Link href="/history" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-primary")}>
              {t.common.viewAll}
              <ArrowRight className="flip-rtl" />
            </Link>
          </CardHeader>
          <CardContent className="pt-0">
            {loading && (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />
                ))}
              </div>
            )}
            {!loading && (data?.recent?.length ?? 0) === 0 && (
              <EmptyState
                compact
                icon={Receipt}
                title={t.dashboard.noTxTitle}
                description={t.dashboard.noTxBody}
                actionLabel={t.nav.newTransaction}
                actionIcon={Plus}
                onAction={() => dispatch(openAddTransaction())}
              />
            )}
            <ul className="-mx-2 stagger">
              {data?.recent?.slice(0, 6).map((tx) => (
                <li key={tx.id}>
                  <TxRow tx={tx} currency={currency} dateFormat={dateFormat} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Row 3 — composition + top + savings (fills leftover viewport) */}
      <div className="grid min-h-0 gap-4 md:grid-cols-2 xl:grid-cols-3 lg:flex-1">
        <div className="min-w-0">
          <CategoryPieChart data={data?.expenseBreakdown ?? []} currency={currency} loading={loading} />
        </div>
        <Card className="flex h-full min-w-0 flex-col">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">{t.dashboard.topSpending}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col space-y-4">
            {loading &&
              Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-11 animate-pulse rounded-xl bg-muted" />)}
            {!loading && (data?.topCategories?.length ?? 0) === 0 && (
              <p className="flex flex-1 items-center justify-center py-6 text-center text-sm text-muted-foreground">
                {t.dashboard.noSpending}
              </p>
            )}
            {data?.topCategories?.map((cat, i) => (
              <TopRow key={cat.name} rank={i + 1} name={cat.name} color={cat.color} value={cat.value} pct={cat.percentage} currency={currency} />
            ))}
          </CardContent>
        </Card>
        <div className="min-w-0 md:col-span-2 xl:col-span-1">
          <SavingsTrendChart data={data?.series ?? []} currency={currency} loading={loading} />
        </div>
      </div>
    </div>
  );
}

function TopRow({
  rank,
  name,
  color,
  value,
  pct,
  currency,
}: {
  rank: number;
  name: string;
  color: string;
  value: number;
  pct: number;
  currency: string;
}) {
  const { money, category } = useLanguage();
  return (
    <div className="flex items-center gap-3">
      <span className="num flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-xs font-bold text-muted-foreground">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2 text-sm">
          <span className="truncate font-semibold">{category(name)}</span>
          <span className="num shrink-0 font-bold tabular-nums">{money(value, currency)}</span>
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full origin-left animate-[grow-x_0.9s_cubic-bezier(0.22,1,0.36,1)_both] rounded-full rtl:origin-right"
              style={{ width: `${pct}%`, background: color }}
            />
          </div>
          <span className="num w-9 text-end text-xs font-semibold text-muted-foreground tabular-nums">{pct}%</span>
        </div>
      </div>
    </div>
  );
}
