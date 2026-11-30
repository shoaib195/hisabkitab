"use client";

import { useId } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n/language-context";
import {
  ChartDataTable,
  ChartEmpty,
  ChartLegendDot,
  ChartTooltip,
  axisTick,
} from "@/components/charts/chart-utils";
import type { DashboardResponse } from "@/types";

type Point = DashboardResponse["series"][number];

export function IncomeExpenseChart({
  data,
  currency = "PKR",
  loading,
  title,
  action,
}: {
  data: Point[];
  currency?: string;
  loading?: boolean;
  title?: string;
  action?: React.ReactNode;
}) {
  const id = useId().replace(/:/g, "");
  const { t, isRTL, money, compact, seriesLabel } = useLanguage();
  const rows = data.map((d) => ({ ...d, label: seriesLabel(d) }));
  const heading = title ?? t.dashboard.incomeVsExpense;

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle className="text-base sm:text-lg">{heading}</CardTitle>
        <div className="flex items-center gap-4">
          <ChartLegendDot className="bg-income" label={t.charts.income} />
          <ChartLegendDot className="bg-expense" label={t.charts.expense} />
          {action}
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-[240px] w-full rounded-xl sm:h-[280px]" />
        ) : rows.length === 0 ? (
          <ChartEmpty label={t.charts.noData} height="h-[240px] sm:h-[280px]" />
        ) : (
          <div className="h-[240px] w-full sm:h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} barGap={4} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id={`inc-${id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--income)" />
                    <stop offset="100%" stopColor="var(--income)" stopOpacity={0.55} />
                  </linearGradient>
                  <linearGradient id={`exp-${id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--expense)" />
                    <stop offset="100%" stopColor="var(--expense)" stopOpacity={0.55} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="label"
                  reversed={isRTL}
                  tickLine={false}
                  axisLine={false}
                  tick={axisTick}
                  interval="preserveStartEnd"
                  minTickGap={10}
                />
                <YAxis
                  orientation={isRTL ? "right" : "left"}
                  tickLine={false}
                  axisLine={false}
                  width={isRTL ? 56 : 44}
                  tick={axisTick}
                  tickFormatter={(v) => compact(Number(v))}
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.7, radius: 8 }}
                  content={(p) => (
                    <ChartTooltip
                      active={p.active}
                      payload={p.payload as never}
                      label={p.label as string}
                      formatValue={(v) => money(v, currency)}
                      nameFor={(k) => (k === "income" ? t.charts.income : t.charts.expense)}
                    />
                  )}
                />
                <Bar dataKey="income" fill={`url(#inc-${id})`} radius={[7, 7, 2, 2]} maxBarSize={24} animationDuration={800} />
                <Bar
                  dataKey="expense"
                  fill={`url(#exp-${id})`}
                  radius={[7, 7, 2, 2]}
                  maxBarSize={24}
                  animationDuration={800}
                  animationBegin={120}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        <ChartDataTable
          caption={heading}
          columns={["", t.charts.income, t.charts.expense]}
          rows={rows.map((r) => [r.label, money(r.income, currency), money(r.expense, currency)])}
        />
      </CardContent>
    </Card>
  );
}
