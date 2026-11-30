"use client";

import { LucideIcon, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/language-context";
import { AnimatedNumber } from "@/components/shared/animated-number";

export type StatTone = "brand" | "income" | "expense" | "savings" | "info";

const toneChip: Record<StatTone, string> = {
  brand: "bg-primary/10 text-primary",
  income: "bg-income/10 text-income",
  expense: "bg-expense/10 text-expense",
  savings: "bg-savings/12 text-savings",
  info: "bg-info/10 text-info",
};

const toneBar: Record<StatTone, string> = {
  brand: "bg-primary",
  income: "bg-income",
  expense: "bg-expense",
  savings: "bg-savings",
  info: "bg-info",
};

/** Change chip — always icon + number + words, never colour alone. */
export function DeltaChip({
  change,
  invert,
  onDark,
}: {
  change: number;
  invert?: boolean;
  onDark?: boolean;
}) {
  const { t } = useLanguage();
  const good = invert ? change <= 0 : change >= 0;
  const Trend = change >= 0 ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        onDark
          ? good
            ? "bg-emerald-400/15 text-emerald-200"
            : "bg-rose-400/15 text-rose-200"
          : good
            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            : "bg-rose-500/10 text-rose-700 dark:text-rose-300"
      )}
    >
      <Trend className="size-3.5" aria-hidden />
      <span className="num tabular-nums">{Math.abs(change).toFixed(1)}%</span>
      <span className="hidden font-medium opacity-80 min-[400px]:inline">{t.common.vsPrior}</span>
    </span>
  );
}

export function StatCard({
  title,
  value,
  change,
  icon: Icon,
  currency = "PKR",
  invertChange,
  loading,
  tone = "brand",
  className,
}: {
  title: string;
  value: number;
  change: number;
  icon: LucideIcon;
  currency?: string;
  invertChange?: boolean;
  loading?: boolean;
  tone?: StatTone;
  className?: string;
}) {
  const { money } = useLanguage();

  if (loading) {
    return (
      <div className={cn("rounded-2xl border border-border/70 bg-card p-3 shadow-card sm:p-5", className)}>
        <div className="flex items-center gap-3">
          <div className="size-10 animate-pulse rounded-xl bg-muted" />
          <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
        </div>
        <div className="mt-4 h-7 w-32 animate-pulse rounded-lg bg-muted" />
        <div className="mt-3 h-5 w-28 animate-pulse rounded-full bg-muted" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "group relative isolate overflow-hidden rounded-2xl border border-border/70 bg-card p-3 shadow-card hover-lift sm:p-5",
        className
      )}
    >
      {/* tone accent rail on the inline-start edge */}
      <span aria-hidden className={cn("absolute inset-y-4 start-0 w-1 rounded-e-full opacity-80", toneBar[tone])} />
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 sm:size-10",
            toneChip[tone]
          )}
        >
          <Icon className="size-4 sm:size-5" aria-hidden />
        </span>
        <p className="min-w-0 text-[0.8125rem] leading-snug font-semibold text-muted-foreground">{title}</p>
      </div>
      <p className="mt-3 font-display text-xl leading-tight font-extrabold tracking-tight break-words sm:text-2xl">
        <AnimatedNumber value={value} format={(n) => money(n, currency)} className="num tabular-nums" />
      </p>
      <div className="mt-2.5">
        <DeltaChip change={change} invert={invertChange} />
      </div>
    </div>
  );
}
