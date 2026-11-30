"use client";

import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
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
  const { t, isRTL, money, compact, seriesLabel } = useLanguage();
  const rows = data.map((d) => ({ ...d, label: seriesLabel(d) }));
  const heading = title ?? t.dashboard.incomeVsExpense;
  const hasValues = rows.some((r) => r.income > 0 || r.expense > 0);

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
      <CardContent className="flex min-h-0 flex-1 flex-col">
        {loading ? (
          <Skeleton className="h-[220px] w-full rounded-xl sm:h-[280px]" />
        ) : !hasValues ? (
          <ChartEmpty label={t.charts.noData} hint={t.charts.tryWider} height="min-h-[180px]" />
        ) : (
          <div className="h-[220px] w-full sm:h-[280px]">
            <BarChart
              data={rows}
              responsive
              barGap={4}
              margin={{ top: 8, right: 8, left: 4, bottom: 0 }}
              style={{ width: "100%", height: "100%" }}
            >
              <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="label"
                reversed={isRTL}
                tickLine={false}
                axisLine={false}
                tick={axisTick}
                interval="preserveStartEnd"
                minTickGap={12}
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
                cursor={{ fill: "var(--muted)", opacity: 0.7 }}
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
              <Bar dataKey="income" fill="var(--income)" radius={[6, 6, 2, 2]} maxBarSize={28} animationDuration={700} />
              <Bar dataKey="expense" fill="var(--expense)" radius={[6, 6, 2, 2]} maxBarSize={28} animationDuration={700} />
            </BarChart>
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
