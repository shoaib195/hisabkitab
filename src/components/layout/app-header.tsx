"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { NotificationCenter } from "@/components/notifications/notification-center";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenuAvatar } from "@/components/layout/user-menu";
import { pageKeyFromPath } from "@/components/layout/nav-config";
import { useLanguage } from "@/lib/i18n/language-context";
import { useGetNotificationsQuery } from "@/store/api/hisab-api";

export function AppHeader() {
  const pathname = usePathname();
  const { t, f } = useLanguage();
  const { data: notifs } = useGetNotificationsQuery(undefined, { pollingInterval: 45_000 });
  const [openNotifs, setOpenNotifs] = useState(false);

  const key = pageKeyFromPath(pathname);
  const meta = key ? t.pages[key] : { title: t.brand, subtitle: "" };
  const unread = notifs?.unread ?? 0;

  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/75 backdrop-blur-xl safe-top">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/dashboard" aria-label={t.nav.dashboard} className="shrink-0 lg:hidden">
            <LogoMark className="size-9" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg leading-tight font-extrabold tracking-tight sm:text-xl">
              {meta.title}
            </h1>
            {meta.subtitle && (
              <p className="hidden truncate text-[0.8125rem] text-muted-foreground sm:block">{meta.subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher size="sm" className="hidden md:inline-grid lg:hidden xl:inline-grid" />
          <ThemeToggle className="hidden md:flex lg:hidden xl:flex" />
          <button
            type="button"
            onClick={() => setOpenNotifs(true)}
            aria-label={unread > 0 ? f(t.notifications.ariaUnread, { count: unread }) : t.notifications.aria}
            className="relative flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground/80 shadow-[0_1px_2px_rgb(11_22_40/0.05)] transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <Bell className={unread > 0 ? "size-[18px] origin-top animate-[wiggle_1s_ease-in-out_2]" : "size-[18px]"} />
            {unread > 0 && (
              <span className="num absolute -end-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-expense px-1 text-[10px] font-bold text-white ring-2 ring-background">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>
          <div className="lg:hidden">
            <UserMenuAvatar />
          </div>
        </div>
      </div>

      <NotificationCenter open={openNotifs} onOpenChange={setOpenNotifs} />
    </header>
  );
}
