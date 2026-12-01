"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { BookSwitcher } from "@/components/books/book-switcher";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenuCard } from "@/components/layout/user-menu";
import { GuardedNavLink } from "@/components/layout/app-nav-item";
import { NAV_GROUPS } from "@/components/layout/nav-config";
import { useAddTransaction } from "@/components/books/use-book-access";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

/**
 * Desktop navigation rail. Docked to the inline-start edge, so it sits on
 * the left in English and automatically moves to the right in Urdu.
 */
export function Sidebar({ showQuickAdd = true }: { showQuickAdd?: boolean }) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const addTransaction = useAddTransaction();

  return (
    <aside
      className="fixed inset-y-0 start-0 z-40 hidden w-64 flex-col overflow-hidden bg-sidebar text-sidebar-foreground lg:flex xl:w-72"
      aria-label={t.nav.mainNav}
    >
      <div aria-hidden className="bg-grid-light pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_40%)]" />
      <div aria-hidden className="pointer-events-none absolute -top-24 -start-24 size-64 rounded-full bg-emerald-500/15 blur-3xl" />

      <div className="relative px-5 pt-6 pb-5">
        <Link
          href="/dashboard"
          className="inline-flex rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-sidebar-ring/30"
        >
          <Logo wordmarkClassName="text-white" />
        </Link>
      </div>

      <div className="relative space-y-3 px-4">
        <BookSwitcher tone="dark" variant="full" />
        {showQuickAdd && (
          <Button
            variant="brand"
            size="lg"
            className="w-full justify-center"
            onClick={() => addTransaction()}
          >
            <Plus className="size-5" />
            {t.nav.newTransaction}
          </Button>
        )}
      </div>

      <nav className="relative mt-6 flex-1 space-y-6 overflow-y-auto px-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.group}>
            <p className="px-3 pb-2 text-[11px] font-bold tracking-[0.14em] text-sidebar-muted uppercase">
              {t.nav[group.group]}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <GuardedNavLink
                      href={item.href}
                      navKey={item.key}
                      lockClassName="ms-auto text-sidebar-muted"
                      prefetch
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold outline-none transition-colors duration-200 focus-visible:ring-4 focus-visible:ring-sidebar-ring/30",
                        active
                          ? "bg-white/10 text-white"
                          : "text-sidebar-muted hover:bg-sidebar-accent hover:text-white"
                      )}
                    >
                      {/* active rail */}
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-y-2 start-0 w-1 rounded-e-full bg-sidebar-primary transition-opacity duration-200",
                          active ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <Icon
                        className={cn(
                          "size-[18px] transition-colors",
                          active ? "text-sidebar-primary" : "text-sidebar-muted group-hover:text-white"
                        )}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1 text-start">{t.nav[item.key]}</span>
                    </GuardedNavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="relative space-y-3 p-4">
        <div className="flex items-center gap-2">
          <LanguageSwitcher tone="dark" size="sm" className="flex-1" />
          <ThemeToggle tone="dark" className="size-9" />
        </div>
        <UserMenuCard />
        <p className="flex items-center gap-1.5 px-1 text-[11px] text-sidebar-muted">
          <ShieldCheck className="size-3.5 text-sidebar-primary" aria-hidden />
          {t.common.secure}
        </p>
      </div>
    </aside>
  );
}
