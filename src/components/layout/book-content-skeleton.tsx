"use client";

import { usePathname } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

function PulseCard({ className }: { className?: string }) {
  return <Skeleton className={cn("rounded-2xl", className)} />;
}

function DashboardSkeleton() {
  return (
    <div className="stagger space-y-4 sm:space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-32 rounded-full" />
        <Skeleton className="h-8 w-56 max-w-full rounded-xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="h-64 animate-pulse rounded-3xl bg-navy-gradient opacity-55 sm:h-72 lg:col-span-7" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <PulseCard key={i} className="h-28 sm:h-32" />
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <PulseCard className="h-56 lg:col-span-7 sm:h-72" />
        <PulseCard className="h-56 lg:col-span-5 sm:h-72" />
      </div>
    </div>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="stagger space-y-4 sm:space-y-6">
      <Skeleton className="h-11 w-full max-w-xs rounded-xl" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <PulseCard key={i} className="h-28" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <PulseCard className="h-56 lg:col-span-7 sm:h-64" />
        <PulseCard className="h-56 lg:col-span-5 sm:h-64" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <PulseCard className="h-52" />
        <PulseCard className="h-52" />
      </div>
    </div>
  );
}

function HistorySkeleton() {
  return (
    <div className="stagger space-y-4 sm:space-y-5">
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <PulseCard key={i} className="h-20 sm:h-24" />
        ))}
      </div>
      <PulseCard className="h-28 sm:h-24" />
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <PulseCard key={i} className="h-[4.5rem]" />
        ))}
      </div>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="stagger mx-auto grid max-w-5xl gap-3 sm:gap-6 lg:grid-cols-[220px_1fr]">
      <PulseCard className="h-14 lg:h-52" />
      <div className="space-y-4">
        <PulseCard className="h-48" />
        <PulseCard className="h-64" />
      </div>
    </div>
  );
}

/** Route-aware placeholder for the main pane only — never the sidebar. */
export function BookContentSkeleton({ className }: { className?: string }) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const body = pathname.startsWith("/history")
    ? <HistorySkeleton />
    : pathname.startsWith("/analytics")
      ? <AnalyticsSkeleton />
      : pathname.startsWith("/settings")
        ? <SettingsSkeleton />
        : <DashboardSkeleton />;

  return (
    <div className={cn("page-enter", className)} aria-busy="true" aria-live="polite" aria-label={t.common.loading}>
      {body}
    </div>
  );
}
