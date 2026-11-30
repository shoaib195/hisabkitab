"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  PiggyBank,
  Plus,
  Receipt,
  Sparkles,
  TrendingUp,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { useAppDispatch } from "@/store/hooks";
import { openAddTransaction } from "@/store/slices/ui-slice";
import type { DashboardResponse } from "@/types";

const STORAGE_KEY = "hk:dashBanner";
const SNOOZE_MS = 2 * 60 * 60 * 1000;

type BannerCode =
  | "empty"
  | "quietPeriod"
  | "inTheRed"
  | "overspent"
  | "spendingUp"
  | "topCategory"
  | "savedRate"
  | "recentIncome"
  | "recentExpense"
  | "inCredit"
  | "healthy";

type Cta = "addIncome" | "addExpense" | "history" | "analytics";

type Banner = {
  code: BannerCode;
  tone: "navy" | "income" | "expense" | "savings" | "info";
  cta: Cta;
  values?: Record<string, string | number>;
};

type DismissState = { bookId: string; code: BannerCode; at: number };

const ICONS: Record<BannerCode, typeof Sparkles> = {
  empty: Sparkles,
  quietPeriod: Wallet,
  inTheRed: TriangleAlert,
  overspent: TriangleAlert,
  spendingUp: TrendingUp,
  topCategory: Receipt,
  savedRate: PiggyBank,
  recentIncome: ArrowDownLeft,
  recentExpense: ArrowUpRight,
  inCredit: Wallet,
  healthy: Sparkles,
};

const TONE: Record<Banner["tone"], string> = {
  navy: "border-navy/20 bg-navy text-navy-foreground dark:bg-white/8 dark:text-foreground",
  income: "border-income/25 bg-income/10 text-foreground",
  expense: "border-expense/25 bg-expense/10 text-foreground",
  savings: "border-savings/30 bg-savings/10 text-foreground",
  info: "border-info/25 bg-info/10 text-foreground",
};

const ICON_TONE: Record<Banner["tone"], string> = {
  navy: "bg-white/12 text-white dark:bg-primary/15 dark:text-primary",
  income: "bg-income/15 text-income",
  expense: "bg-expense/15 text-expense",
  savings: "bg-savings/15 text-savings",
  info: "bg-info/15 text-info",
};

function readDismiss(): DismissState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DismissState;
    if (!parsed?.bookId || !parsed.code || typeof parsed.at !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeDismiss(state: DismissState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

export function pickInsightBanner(data: DashboardResponse): Banner {
  const cards = data.stats.cards;
  const allIn = cards.totalIncome.value;
  const allOut = cards.totalExpenses.value;
  const periodIn = cards.periodIncome.value;
  const periodOut = cards.periodExpenses.value;
  const recent = data.recent[0];
  const top = data.topCategories[0];

  if (allIn === 0 && allOut === 0) {
    return { code: "empty", tone: "navy", cta: "addIncome" };
  }
  if (allOut > allIn) {
    return {
      code: "inTheRed",
      tone: "expense",
      cta: "addIncome",
      values: { amount: allOut - allIn },
    };
  }
  if (periodIn === 0 && periodOut === 0) {
    return { code: "quietPeriod", tone: "info", cta: "addExpense" };
  }
  if (periodOut > periodIn) {
    return {
      code: "overspent",
      tone: "expense",
      cta: "history",
      values: { amount: periodOut - periodIn },
    };
  }
  if (cards.periodExpenses.change > 20) {
    return {
      code: "spendingUp",
      tone: "expense",
      cta: "analytics",
      values: { pct: Math.round(cards.periodExpenses.change) },
    };
  }
  if (top && top.percentage >= 40) {
    return {
      code: "topCategory",
      tone: "savings",
      cta: "analytics",
      values: { name: top.name, pct: top.percentage },
    };
  }
  if (periodIn > 0 && periodIn - periodOut > 0) {
    return {
      code: "savedRate",
      tone: "income",
      cta: "analytics",
      values: { rate: Math.round(((periodIn - periodOut) / periodIn) * 100) },
    };
  }
  if (recent?.type === "income") {
    return {
      code: "recentIncome",
      tone: "income",
      cta: "history",
      values: { title: recent.title, amount: Number(recent.amount) },
    };
  }
  if (recent?.type === "expense") {
    return {
      code: "recentExpense",
      tone: "info",
      cta: "history",
      values: { title: recent.title, amount: Number(recent.amount) },
    };
  }
  if (cards.totalBalance.value > 0) {
    return {
      code: "inCredit",
      tone: "income",
      cta: "history",
      values: { amount: cards.totalBalance.value },
    };
  }
  return { code: "healthy", tone: "navy", cta: "analytics" };
}

export function InsightBanner({
  data,
  bookId,
  bookName,
  currency,
}: {
  data: DashboardResponse;
  bookId: string;
  bookName?: string;
  currency: string;
}) {
  const { t, f, money, category } = useLanguage();
  const dispatch = useAppDispatch();
  const banner = useMemo(() => pickInsightBanner(data), [data]);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const dismissed = readDismiss();
    const snoozed =
      dismissed &&
      dismissed.bookId === bookId &&
      dismissed.code === banner.code &&
      Date.now() - dismissed.at < SNOOZE_MS;
    setHidden(!!snoozed);
  }, [bookId, banner.code, data]);

  if (hidden) return null;

  const copy = t.dashboard.banner;
  const titles: Record<BannerCode, string> = {
    empty: copy.emptyTitle,
    quietPeriod: copy.quietPeriodTitle,
    inTheRed: copy.inTheRedTitle,
    overspent: copy.overspentTitle,
    spendingUp: copy.spendingUpTitle,
    topCategory: copy.topCategoryTitle,
    savedRate: copy.savedRateTitle,
    recentIncome: copy.recentIncomeTitle,
    recentExpense: copy.recentExpenseTitle,
    inCredit: copy.inCreditTitle,
    healthy: copy.healthyTitle,
  };
  const bodies: Record<BannerCode, string> = {
    empty: copy.emptyBody,
    quietPeriod: copy.quietPeriodBody,
    inTheRed: copy.inTheRedBody,
    overspent: copy.overspentBody,
    spendingUp: copy.spendingUpBody,
    topCategory: copy.topCategoryBody,
    savedRate: copy.savedRateBody,
    recentIncome: copy.recentIncomeBody,
    recentExpense: copy.recentExpenseBody,
    inCredit: copy.inCreditBody,
    healthy: copy.healthyBody,
  };

  const Icon = ICONS[banner.code];
  const values: Record<string, string | number> = {
    ...banner.values,
    book: bookName ?? t.books.label,
  };
  if (typeof values.name === "string") values.name = category(values.name);
  if (typeof values.amount === "number") values.amount = money(values.amount, currency);

  const ctaLabel =
    banner.cta === "addIncome"
      ? t.dashboard.addIncome
      : banner.cta === "addExpense"
        ? t.dashboard.addExpense
        : banner.cta === "history"
          ? t.dashboard.openHistory
          : t.dashboard.openAnalytics;

  return (
    <aside
      role="status"
      aria-live="polite"
      className={cn(
        "relative isolate flex flex-col gap-3 overflow-hidden rounded-2xl border p-3.5 shadow-card sm:flex-row sm:items-center sm:gap-4 sm:p-4",
        TONE[banner.tone]
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className={cn("mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl", ICON_TONE[banner.tone])}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 pe-8 sm:pe-0">
          <p className="font-display text-sm font-bold tracking-tight sm:text-base">{titles[banner.code]}</p>
          <p
            className={cn(
              "mt-0.5 text-sm leading-relaxed",
              banner.tone === "navy" ? "text-white/75 dark:text-muted-foreground" : "text-muted-foreground"
            )}
          >
            {f(bodies[banner.code], values)}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 ps-[3.25rem] sm:ps-0">
        {banner.cta === "addIncome" || banner.cta === "addExpense" ? (
          <Button
            size="sm"
            variant={banner.tone === "navy" ? "brand" : "outline"}
            className="h-10 sm:h-9"
            onClick={() => dispatch(openAddTransaction(banner.cta === "addIncome" ? "income" : "expense"))}
          >
            <Plus />
            {ctaLabel}
          </Button>
        ) : (
          <Link
            href={banner.cta === "history" ? "/history" : "/analytics"}
            className={cn(
              buttonVariants({ variant: banner.tone === "navy" ? "brand" : "outline", size: "sm" }),
              "h-10 sm:h-9"
            )}
          >
            {banner.cta === "history" ? <Receipt /> : <BarChart3 />}
            {ctaLabel}
          </Link>
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          writeDismiss({ bookId, code: banner.code, at: Date.now() });
          setHidden(true);
        }}
        aria-label={t.common.close}
        className={cn(
          "absolute top-2.5 end-2.5 flex size-9 items-center justify-center rounded-lg transition-colors sm:static sm:ms-0",
          banner.tone === "navy"
            ? "text-white/70 hover:bg-white/10 hover:text-white"
            : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
        )}
      >
        <X className="size-4" />
      </button>
    </aside>
  );
}
