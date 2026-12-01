"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { ArrowRight, LayoutDashboard, LogOut, Menu } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { UserMenuAvatar } from "@/components/layout/user-menu";
import { buttonVariants } from "@/components/ui/button";
import { SidePanel } from "@/components/ui/side-panel";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { useLanguage } from "@/lib/i18n/language-context";
import { useAppDispatch } from "@/store/hooks";
import { clearCredentials } from "@/store/slices/auth-slice";
import { cn } from "@/lib/utils";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const { status } = useSession();
  const dispatch = useAppDispatch();
  const signedIn = status === "authenticated";
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "#features", label: t.landing.nav.features },
    { href: "#how", label: t.landing.nav.how },
    { href: "#security", label: t.landing.nav.security },
    { href: "#faq", label: t.landing.nav.faq },
  ];

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-background">
      <a
        href="#main"
        className="sr-only z-[60] rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:start-3"
      >
        {t.common.continue}
      </a>

      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,border-color] duration-300 safe-top",
          scrolled
            ? "border-b border-border/60 bg-background/80 shadow-[0_8px_30px_-20px_rgb(11_22_40/0.3)] backdrop-blur-xl"
            : "border-b border-transparent bg-transparent"
        )}
      >
        <div className="mx-auto flex h-14 w-full min-w-0 max-w-7xl items-center justify-between gap-2 px-4 sm:h-[72px] sm:gap-3 sm:px-6 lg:px-8">
          <Link href="/" aria-label={t.brand} className="min-w-0 shrink rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-primary/25">
            <Logo
              size="sm"
              className={cn(
                "transition-colors sm:[&_[data-slot=logo-mark]]:size-9 sm:[&_[data-slot=logo-wordmark]]:text-lg",
                !scrolled && "[&_[data-slot=logo-wordmark]]:text-white"
              )}
            />
          </Link>

          <nav aria-label={t.nav.mainNav} className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                  scrolled ? "text-muted-foreground hover:bg-muted hover:text-foreground" : "text-white/75 hover:bg-white/10 hover:text-white"
                )}
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher size="sm" tone={scrolled ? "light" : "dark"} className="hidden sm:inline-grid" />
            <ThemeToggle tone={scrolled ? "light" : "dark"} className="hidden size-9 sm:flex" />
            {signedIn ? (
              <>
                <Link
                  href="/dashboard"
                  className={cn(buttonVariants({ variant: "brand", size: "sm" }), "hidden h-10 px-4 sm:inline-flex")}
                >
                  {t.nav.dashboard}
                  <LayoutDashboard className="size-4" />
                </Link>
                <UserMenuAvatar className={!scrolled ? "ring-white/45" : undefined} />
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: scrolled ? "ghost" : "on-dark", size: "sm" }),
                    "hidden h-10 md:inline-flex",
                    !scrolled && "border-transparent bg-transparent"
                  )}
                >
                  {t.landing.nav.signIn}
                </Link>
                <Link href="/register" className={cn(buttonVariants({ variant: "brand", size: "sm" }), "hidden h-10 px-4 sm:inline-flex")}>
                  {t.landing.nav.getStarted}
                  <ArrowRight className="hidden flip-rtl sm:block" />
                </Link>
              </>
            )}
            <button
              type="button"
              aria-label={t.common.openMenu}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
              className={cn(
                "flex size-10 items-center justify-center rounded-xl transition-colors lg:hidden",
                scrolled ? "text-foreground hover:bg-muted" : "text-white hover:bg-white/10"
              )}
            >
              <Menu className="size-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu → side panel */}
      <SidePanel open={menuOpen} onOpenChange={setMenuOpen} size="sm" title={<Logo size="sm" />}>
        <nav aria-label={t.nav.mainNav} className="space-y-1">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              className="flex h-12 items-center rounded-xl px-3 text-base font-semibold hover:bg-muted"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="mt-6 space-y-4 border-t border-border/70 pt-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-muted-foreground">{t.common.language}</span>
            <LanguageSwitcher size="sm" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-muted-foreground">{t.common.theme}</span>
            <ThemeToggle className="size-9" />
          </div>
          <div className="grid gap-2 pt-2">
            {signedIn ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className={cn(buttonVariants({ variant: "brand", size: "lg" }))}
                >
                  {t.nav.dashboard}
                  <LayoutDashboard className="size-4" />
                </Link>
                <button
                  type="button"
                  className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
                  onClick={() => {
                    setMenuOpen(false);
                    dispatch(clearCredentials());
                    void signOut({ callbackUrl: "/" });
                  }}
                >
                  <LogOut className="size-4 flip-rtl" />
                  {t.common.signOut}
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
                  {t.landing.nav.signIn}
                </Link>
                <Link href="/register" className={cn(buttonVariants({ variant: "brand", size: "lg" }))}>
                  {t.landing.nav.getStarted}
                </Link>
              </>
            )}
          </div>
        </div>
      </SidePanel>

      <main id="main" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-border/70 bg-card">
        <div className="mx-auto grid w-full min-w-0 max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr] lg:px-8">
          <div className="space-y-4">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">{t.landing.footer.blurb}</p>
            <LanguageSwitcher size="sm" />
          </div>
          <div>
            <p className="text-sm font-bold">{t.landing.footer.product}</p>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="transition-colors hover:text-foreground">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-bold">{t.landing.footer.account}</p>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              {signedIn ? (
                <>
                  <li>
                    <Link href="/dashboard" className="transition-colors hover:text-foreground">{t.nav.dashboard}</Link>
                  </li>
                  <li>
                    <Link href="/settings" className="transition-colors hover:text-foreground">{t.nav.settings}</Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link href="/login" className="transition-colors hover:text-foreground">{t.auth.signIn}</Link>
                  </li>
                  <li>
                    <Link href="/register" className="transition-colors hover:text-foreground">{t.auth.create}</Link>
                  </li>
                  <li>
                    <Link href="/forgot-password" className="transition-colors hover:text-foreground">{t.auth.forgot}</Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-border/60">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>
              © <span className="num">{new Date().getFullYear()}</span> {t.brand}. {t.landing.footer.rights}
            </p>
            <p>{t.landing.footer.madeFor}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
