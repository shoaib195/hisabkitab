"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { ChevronsUpDown, Lock, LogOut, Monitor, Moon, Settings, Sun } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useGetProfileQuery } from "@/store/api/hisab-api";
import { clearCredentials } from "@/store/slices/auth-slice";
import { initialsOf } from "@/components/layout/nav-config";
import { useNavLock } from "@/components/layout/app-nav-item";

function useCurrentUser() {
  const authUser = useAppSelector((s) => s.auth.user);
  const { data: profile } = useGetProfileQuery();
  const name = profile?.user.name || authUser?.name || "";
  const email = profile?.user.email || authUser?.email || "";
  return { name, email, image: profile?.user.image ?? null, initials: initialsOf(name) };
}

function MenuBody() {
  const { t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const dispatch = useAppDispatch();
  const { name, email } = useCurrentUser();
  const settingsLock = useNavLock("settings");

  const themes = [
    { value: "light", icon: Sun, label: t.common.light },
    { value: "dark", icon: Moon, label: t.common.dark },
    { value: "system", icon: Monitor, label: t.common.system },
  ];

  return (
    <>
      <div className="px-2.5 py-2">
        <span className="block truncate text-sm font-bold text-foreground">{name}</span>
        <span className="num block truncate text-xs font-normal text-muted-foreground">{email}</span>
      </div>
      <DropdownMenuSeparator />
      <div className="space-y-2 px-2.5 py-2">
        <p className="text-xs font-semibold text-muted-foreground">{t.common.language}</p>
        <LanguageSwitcher size="sm" className="w-full" />
        <p className="pt-1 text-xs font-semibold text-muted-foreground">{t.common.theme}</p>
        <div role="radiogroup" aria-label={t.common.theme} className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
          {themes.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={theme === opt.value}
              aria-label={opt.label}
              onClick={() => setTheme(opt.value)}
              className={cn(
                "flex h-8 items-center justify-center rounded-lg transition-colors",
                theme === opt.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <opt.icon className="size-4" />
            </button>
          ))}
        </div>
      </div>
      <DropdownMenuSeparator />
      {settingsLock.locked ? (
        <DropdownMenuItem onClick={settingsLock.onLocked}>
          <Lock className="size-4" />
          {t.nav.settings}
        </DropdownMenuItem>
      ) : (
        <DropdownMenuItem render={<Link href="/settings" />}>
          <Settings className="size-4" />
          {t.nav.settings}
        </DropdownMenuItem>
      )}
      <DropdownMenuItem
        variant="destructive"
        onClick={() => {
          dispatch(clearCredentials());
          void signOut({ callbackUrl: "/login" });
        }}
      >
        <LogOut className="size-4 flip-rtl" />
        {t.common.signOut}
      </DropdownMenuItem>
    </>
  );
}

/** Compact avatar trigger — used in the mobile header. */
export function UserMenuAvatar({ className }: { className?: string } = {}) {
  const { t } = useLanguage();
  const { image, initials } = useCurrentUser();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t.nav.profileMenu}
        className="flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        <Avatar className={cn("size-9 ring-2 ring-border", className)}>
          <AvatarImage src={image || undefined} alt="" />
          <AvatarFallback className="bg-navy-gradient text-xs font-bold text-white">{initials}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <MenuBody />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Full-width user card — used at the bottom of the sidebar. */
export function UserMenuCard() {
  const { t } = useLanguage();
  const { name, email, image, initials } = useCurrentUser();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t.nav.profileMenu}
        className="flex w-full items-center gap-3 rounded-2xl border border-sidebar-border bg-sidebar-accent p-2.5 text-start outline-none transition-colors hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-sidebar-ring/30"
      >
        <Avatar className="size-10 ring-2 ring-white/10">
          <AvatarImage src={image || undefined} alt="" />
          <AvatarFallback className="bg-brand-gradient text-xs font-bold text-white">{initials}</AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-sidebar-foreground">{name}</span>
          <span className="num block truncate text-xs text-sidebar-muted">{email}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-sidebar-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-64">
        <MenuBody />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
