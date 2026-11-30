"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { BookSwitcher } from "@/components/books/book-switcher";
import { useBooks } from "@/components/books/use-books";
import { NotificationCenter } from "@/components/notifications/notification-center";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { pageKeyFromPath } from "@/components/layout/nav-config";
import { useLanguage } from "@/lib/i18n/language-context";
import { useGetNotificationsQuery } from "@/store/api/hisab-api";

export function AppHeader() {
  const pathname = usePathname();
  const { t, f } = useLanguage();
  const { active, switching } = useBooks();
  const { data: notifs } = useGetNotificationsQuery(undefined, { pollingInterval: 45_000 });
  const [openNotifs, setOpenNotifs] = useState(false);

  const key = pageKeyFromPath(pathname);
  const meta = key ? t.pages[key] : { title: t.brand, subtitle: "" };
  const unread = notifs?.unread ?? 0;

  return (
    <header
      className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl safe-top"
      aria-busy={switching || undefined}
    >
      <div className="mx-auto flex h-14 w-full max-w-[1440px] items-center gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6 lg:h-[72px] lg:px-8">
        <BookSwitcher variant="icon" className="shrink-0 lg:hidden" />

        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[1.0625rem] leading-tight font-extrabold tracking-tight sm:text-xl">
            {meta.title}
          </h1>
          {active?.name ? (
            <p className="truncate text-[11px] leading-tight text-muted-foreground lg:hidden">{active.name}</p>
          ) : null}
          {meta.subtitle ? (
            <p className="mt-0.5 hidden truncate text-[0.8125rem] text-muted-foreground lg:block">{meta.subtitle}</p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageSwitcher size="sm" className="hidden md:inline-grid lg:hidden xl:inline-grid" />
          <ThemeToggle className="hidden md:flex lg:hidden xl:flex" />
          <button
            type="button"
            onClick={() => setOpenNotifs(true)}
            aria-label={unread > 0 ? f(t.notifications.ariaUnread, { count: unread }) : t.notifications.aria}
            className="relative flex size-11 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted hover:text-foreground sm:size-10 sm:border sm:border-border sm:bg-card sm:shadow-[0_1px_2px_rgb(11_22_40/0.05)] sm:hover:border-primary/40"
          >
            <Bell className={unread > 0 ? "size-5 origin-top animate-[wiggle_1s_ease-in-out_2]" : "size-5"} />
            {unread > 0 && (
              <span className="num absolute top-1.5 end-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-expense px-1 text-[10px] font-bold text-white ring-2 ring-background sm:top-0 sm:end-0">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>
        </div>
      </div>

      {switching && (
        <>
          <span className="sr-only">
            {active?.name ? f(t.books.loadingLedger, { name: active.name }) : t.common.loading}
          </span>
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden bg-primary/20" aria-hidden>
            <span className="absolute inset-y-0 w-1/3 rounded-full bg-primary [animation:load-bar_1.05s_ease-in-out_infinite] rtl:[animation-direction:reverse]" />
          </span>
        </>
      )}
      <NotificationCenter open={openNotifs} onOpenChange={setOpenNotifs} />
    </header>
  );
}
