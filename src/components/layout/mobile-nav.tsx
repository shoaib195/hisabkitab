"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { NAV_GROUPS } from "@/components/layout/nav-config";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { useAppDispatch } from "@/store/hooks";
import { openAddTransaction } from "@/store/slices/ui-slice";

const items = NAV_GROUPS.flatMap((g) => g.items);

/** Full-width iOS-style tab bar with a raised primary action. */
export function MobileNav() {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { t } = useLanguage();

  const renderLink = (item: (typeof items)[number]) => {
    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        prefetch
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl pt-1 text-[10px] font-semibold tracking-tight transition-colors duration-200",
          active ? "text-primary" : "text-muted-foreground"
        )}
      >
        <span
          className={cn(
            "flex size-7 items-center justify-center rounded-full transition-colors duration-200",
            active && "bg-primary/12"
          )}
        >
          <Icon className="size-[20px]" aria-hidden />
        </span>
        <span className="max-w-full truncate px-0.5">
          {item.key === "dashboard" ? t.nav.home : t.nav[item.key]}
        </span>
      </Link>
    );
  };

  return (
    <nav
      aria-label={t.nav.mainNav}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/90 backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto flex max-w-lg items-end px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))]">
        {items.slice(0, 2).map(renderLink)}
        <button
          type="button"
          onClick={() => dispatch(openAddTransaction())}
          aria-label={t.nav.newTransaction}
          className="group relative -mt-5 flex w-16 shrink-0 flex-col items-center"
        >
          <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-[0_10px_24px_-8px_rgb(5_150_105/0.75)] ring-4 ring-background transition-transform duration-200 group-active:scale-95">
            <Plus className="size-6" />
          </span>
        </button>
        {items.slice(2).map(renderLink)}
      </div>
    </nav>
  );
}
