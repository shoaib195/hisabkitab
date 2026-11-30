"use client";

import { useId } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n/language-context";
import { ChartDataTable, ChartEmpty, ChartTooltip, axisTick } from "@/components/charts/chart-utils";
import type { DashboardResponse } from "@/types";

type Point = DashboardResponse["series"][number];

export function SavingsTrendChart({
  data,
  currency = "PKR",
  loading,
}: {
  data: Point[];
  currency?: string;
  loading?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const { t, isRTL, money, compact, seriesLabel } = useLanguage();
  const rows = data.map((d) => ({ ...d, label: seriesLabel(d) }));
  const total = rows.reduce((s, r) => s + r.savings, 0);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-base sm:text-lg">{t.dashboard.savingsTrend}</CardTitle>
        {!loading && rows.length > 0 && (
          <span
            className={
              "num rounded-full px-2.5 py-1 text-xs font-bold tabular-nums " +
              (total >= 0 ? "bg-savings/12 text-savings" : "bg-expense/10 text-expense")
            }
          >
            {money(total, currency, { sign: true })}
          </span>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-[220px] w-full rounded-xl sm:h-[240px]" />
        ) : rows.length === 0 ? (
          <ChartEmpty label={t.charts.noSavings} height="h-[220px] sm:h-[240px]" />
        ) : (
          <div className="h-[220px] w-full sm:h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rows} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id={`sf-${id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--gold)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--gold)" stopOpacity={0} />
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
                  cursor={{ stroke: "var(--gold)", strokeDasharray: "4 4" }}
                  content={(p) => (
                    <ChartTooltip
                      active={p.active}
                      payload={p.payload as never}
                      label={p.label as string}
                      formatValue={(v) => money(v, currency)}
                      nameFor={() => t.charts.savings}
                    />
                  )}
                />
                <Area
                  type="monotone"
                  dataKey="savings"
                  stroke="var(--gold)"
                  fill={`url(#sf-${id})`}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, strokeWidth: 3, stroke: "var(--card)", fill: "var(--gold)" }}
                  animationDuration={1000}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
        <ChartDataTable
          caption={t.dashboard.savingsTrend}
          columns={["", t.charts.savings]}
          rows={rows.map((r) => [r.label, money(r.savings, currency)])}
        />
      </CardContent>
    </Card>
  );
}
