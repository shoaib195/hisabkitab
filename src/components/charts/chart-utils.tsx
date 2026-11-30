"use client";

import { cn } from "@/lib/utils";

export const axisTick = { fill: "var(--muted-foreground)", fontSize: 11 };

type TooltipEntry = {
  name?: string | number;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
  payload?: { fill?: string; color?: string };
};

/** Shared, theme- and direction-aware chart tooltip. */
export function ChartTooltip({
  active,
  payload,
  label,
  formatValue,
  formatLabel,
  nameFor,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  formatValue: (v: number) => string;
  formatLabel?: (l: string | number | undefined) => string;
  nameFor?: (key: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-40 rounded-xl border border-border/70 bg-popover/95 px-3 py-2.5 text-popover-foreground shadow-lift backdrop-blur">
      {label !== undefined && label !== "" && (
        <p className="mb-1.5 text-xs font-semibold text-muted-foreground">
          {formatLabel ? formatLabel(label) : label}
        </p>
      )}
      <ul className="space-y-1">
        {payload.map((p, i) => (
          <li key={i} className="flex items-center justify-between gap-4 text-sm">
            <span className="flex items-center gap-2">
              <span
                className="size-2.5 rounded-full"
                style={{ background: p.payload?.fill ?? p.color ?? p.payload?.color }}
              />
              {nameFor ? nameFor(String(p.dataKey ?? p.name)) : p.name}
            </span>
            <span className="num font-bold tabular-nums">{formatValue(Number(p.value ?? 0))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Visually hidden table so screen readers get the chart's data. */
export function ChartDataTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: string[];
  rows: (string | number)[][];
}) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((cell, j) => (
              <td key={j}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ChartLegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
      <span className={cn("size-2.5 rounded-full", className)} />
      {label}
    </span>
  );
}

export function ChartEmpty({ label, hint, height }: { label: string; hint?: string; height: string }) {
  return (
    <div className={cn("flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-xl bg-muted/40 px-4 text-center text-sm text-muted-foreground lg:flex-1", height)}>
      <svg viewBox="0 0 64 32" className="h-8 w-16 text-muted-foreground/40" aria-hidden>
        <path d="M2 28 L16 18 L28 22 L42 8 L62 14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 5" />
      </svg>
      <p className="font-medium text-foreground/80">{label}</p>
      {hint ? <p className="max-w-xs text-xs leading-relaxed">{hint}</p> : null}
    </div>
  );
}
