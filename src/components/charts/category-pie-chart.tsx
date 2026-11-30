"use client";

import { Cell, Pie, PieChart, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n/language-context";
import { ChartDataTable, ChartEmpty, ChartTooltip } from "@/components/charts/chart-utils";
import type { CategorySlice } from "@/types";

/**
 * Donut with a legend list. More than 5 slices are folded into "other"
 * visually by the legend scroll, but every slice stays in the data table.
 */
export function CategoryPieChart({
  data,
  currency = "PKR",
  loading,
  title,
}: {
  data: CategorySlice[];
  currency?: string;
  loading?: boolean;
  title?: string;
}) {
  const { t, money, compact, category } = useLanguage();
  const heading = title ?? t.dashboard.expenseBreakdown;
  const rows = data.map((d) => ({ ...d, label: category(d.name) }));
  const total = rows.reduce((sum, d) => sum + d.value, 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base sm:text-lg">{heading}</CardTitle>
      </CardHeader>
      <CardContent className="@container flex min-h-0 flex-1 flex-col">
        {loading ? (
          <Skeleton className="h-[180px] w-full rounded-xl sm:h-[220px]" />
        ) : rows.length === 0 ? (
          <ChartEmpty label={t.charts.noCategory} hint={t.charts.tryWider} height="min-h-[140px]" />
        ) : (
          <div className="grid items-center gap-5 @md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="relative mx-auto aspect-square w-full max-w-[180px] sm:max-w-[220px]">
              <PieChart
                data={rows}
                responsive
                style={{ width: "100%", height: "100%" }}
              >
                <Pie
                  data={rows}
                  dataKey="value"
                  nameKey="label"
                  innerRadius="68%"
                  outerRadius="100%"
                  paddingAngle={2.5}
                  cornerRadius={6}
                  stroke="var(--card)"
                  strokeWidth={2}
                  animationDuration={800}
                >
                  {rows.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={(p) => (
                    <ChartTooltip
                      active={p.active}
                      payload={p.payload as never}
                      formatValue={(v) => money(v, currency)}
                    />
                  )}
                />
              </PieChart>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[11px] font-semibold text-muted-foreground">{t.charts.total}</span>
                <span className="num font-display text-xl font-extrabold tracking-tight tabular-nums">
                  {compact(total)}
                </span>
              </div>
            </div>
            <ul className="max-h-[230px] space-y-1 overflow-y-auto pe-1">
              {rows.map((item) => (
                <li
                  key={item.name}
                  className="group flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-muted/60"
                >
                  <span className="size-3 shrink-0 rounded-[4px]" style={{ background: item.color }} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium">{item.label}</span>
                      <span className="num shrink-0 font-bold tabular-nums">{item.percentage}%</span>
                    </span>
                    <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full origin-left animate-[grow-x_0.8s_cubic-bezier(0.22,1,0.36,1)_both] rounded-full rtl:origin-right"
                        style={{ width: `${item.percentage}%`, background: item.color }}
                      />
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <ChartDataTable
          caption={heading}
          columns={["", t.charts.total, "%"]}
          rows={rows.map((r) => [r.label, money(r.value, currency), `${r.percentage}%`])}
        />
      </CardContent>
    </Card>
  );
}
