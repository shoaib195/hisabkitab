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

/** Bottom tab bar (≤ 5 destinations) with a centred primary action. */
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
          "flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold transition-colors duration-200",
          active ? "text-primary" : "text-muted-foreground hover:text-foreground"
        )}
      >
        <span
          className={cn(
            "flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-300",
            active && "bg-primary/12"
          )}
        >
          <Icon className="size-[20px]" aria-hidden />
        </span>
        <span className="max-w-full truncate px-1">{item.key === "dashboard" ? t.nav.home : t.nav[item.key]}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label={t.nav.mainNav}
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <div className="glass mx-auto flex max-w-md items-center gap-1 rounded-[1.75rem] border border-border/70 px-2 shadow-[0_18px_40px_-16px_rgb(11_22_40/0.35)]">
        {items.slice(0, 2).map(renderLink)}
        <button
          type="button"
          onClick={() => dispatch(openAddTransaction())}
          aria-label={t.nav.newTransaction}
          className="group -mt-7 flex shrink-0 flex-col items-center px-1"
        >
          <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-[0_12px_24px_-8px_rgb(5_150_105/0.7)] ring-4 ring-background transition-transform duration-200 group-active:scale-95">
            <Plus className="size-6 transition-transform duration-300 group-hover:rotate-90" />
          </span>
        </button>
        {items.slice(2).map(renderLink)}
      </div>
    </nav>
  );
}
