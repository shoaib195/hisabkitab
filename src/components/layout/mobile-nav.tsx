"use client";

import { Plus } from "lucide-react";
import { GuardedNavLink, NavLockIcon, useNavLock } from "@/components/layout/app-nav-item";
import { NAV_GROUPS } from "@/components/layout/nav-config";
import { useAddTransaction } from "@/components/books/use-book-access";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";

const items = NAV_GROUPS.flatMap((g) => g.items);

function MobileLink({ item }: { item: (typeof items)[number] }) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { locked } = useNavLock(item.key);
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
  const Icon = item.icon;
  return (
    <GuardedNavLink
      href={item.href}
      navKey={item.key}
      showLock={false}
      prefetch
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl pt-1 text-[10px] font-semibold tracking-tight transition-colors duration-200",
        active ? "text-primary" : "text-muted-foreground"
      )}
    >
      <span
        className={cn(
          "relative flex size-7 items-center justify-center rounded-full transition-colors duration-200",
          active && "bg-primary/12"
        )}
      >
        <Icon className="size-[20px]" aria-hidden />
        {locked ? <NavLockIcon className="absolute -end-1 -top-0.5 size-3 text-muted-foreground" /> : null}
      </span>
      <span className="max-w-full truncate px-0.5">
        {item.key === "dashboard" ? t.nav.home : t.nav[item.key]}
      </span>
    </GuardedNavLink>
  );
}

/** Full-width iOS-style tab bar with a raised primary action. */
export function MobileNav() {
  const { t } = useLanguage();
  const addTransaction = useAddTransaction();

  return (
    <nav
      aria-label={t.nav.mainNav}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/90 backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto flex max-w-lg items-end px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))]">
        {items.slice(0, 2).map((item) => (
          <MobileLink key={item.href} item={item} />
        ))}
        <button
          type="button"
          onClick={() => addTransaction()}
          aria-label={t.nav.newTransaction}
          className="group relative -mt-5 flex w-16 shrink-0 flex-col items-center"
        >
          <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-[0_10px_24px_-8px_rgb(5_150_105/0.75)] ring-4 ring-background transition-transform duration-200 group-active:scale-95">
            <Plus className="size-6" />
          </span>
        </button>
        {items.slice(2).map((item) => (
          <MobileLink key={item.href} item={item} />
        ))}
      </div>
    </nav>
  );
}
