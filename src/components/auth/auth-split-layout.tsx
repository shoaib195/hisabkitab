"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { ProductScene } from "@/components/auth/product-scene";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

/**
 * Auth frame. Desktop: brand story + live product scene on the
 * inline-start half, form on the other. Mobile: compact animated balance
 * banner above a full-width form card. Mirrors automatically in Urdu.
 */
export function AuthSplitLayout({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();

  return (
    <div className="relative min-h-dvh bg-background lg:grid lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-navy-gradient text-white lg:flex lg:flex-col">
        <div aria-hidden className="bg-grid-light absolute inset-0 opacity-50" />
        <div aria-hidden className="absolute -top-40 -start-40 size-[34rem] animate-blob rounded-full bg-emerald-500/20 blur-3xl" />
        <div aria-hidden className="absolute -bottom-40 -end-24 size-[28rem] animate-blob rounded-full bg-amber-400/10 blur-3xl [animation-delay:-9s]" />

        <div className="relative z-10 flex min-h-dvh flex-col p-10 xl:p-14">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-white/30">
              <Logo wordmarkClassName="text-white" />
            </Link>
          </div>

          <div className="mt-12 max-w-lg">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-semibold text-white/80">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-300" />
              {t.auth.panelKicker}
            </p>
            <h2 className="mt-5 font-display text-4xl leading-[1.12] font-extrabold tracking-tight xl:text-[2.75rem]">
              {t.auth.panelHeadline}
            </h2>
            <p className="mt-4 max-w-md text-[0.9375rem] leading-relaxed text-white/70">{t.auth.panelBody}</p>
          </div>

          <div className="flex flex-1 items-center py-12">
            <ProductScene />
          </div>

          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-white/60">
            <li className="flex items-center gap-1.5">
              <LockKeyhole className="size-3.5 text-emerald-300" /> {t.auth.trust1}
            </li>
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-emerald-300" /> {t.auth.trust2}
            </li>
            <li className="flex items-center gap-1.5">
              <KeyRound className="size-3.5 text-emerald-300" /> {t.auth.trust3}
            </li>
          </ul>
        </div>
      </section>

      {/* Form panel */}
      <section className="relative flex min-h-dvh flex-col">
        <div aria-hidden className="bg-mesh pointer-events-none absolute inset-0" />
        <header className="relative z-10 flex items-center justify-between gap-3 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8 lg:px-12 lg:pt-8">
          <Link href="/" className="rounded-xl lg:invisible">
            <Logo size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher size="sm" />
            <ThemeToggle className="size-9" />
          </div>
        </header>

        <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-8 sm:py-12">
          <div className="w-full max-w-[440px] space-y-5">
            <div className="lg:hidden">
              <ProductScene compact />
            </div>
            <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-lift sm:p-8 lg:border-transparent lg:bg-transparent lg:p-0 lg:shadow-none">
              {children}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function AuthTabs() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const active = pathname.startsWith("/register") ? "register" : "login";

  return (
    <nav aria-label={t.auth.signIn} className="relative mb-7 grid h-12 grid-cols-2 rounded-2xl border border-border/70 bg-muted/70 p-1">
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 w-[calc(50%-0.25rem)] rounded-xl bg-card shadow-[0_1px_3px_rgb(11_22_40/0.12)] transition-[inset-inline-start] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-white/10",
          active === "register" ? "start-[50%]" : "start-1"
        )}
      />
      {(
        [
          { key: "login", href: "/login", label: t.auth.signIn },
          { key: "register", href: "/register", label: t.auth.create },
        ] as const
      ).map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          scroll={false}
          prefetch
          replace
          aria-current={active === tab.key ? "page" : undefined}
          className={cn(
            "relative z-10 flex items-center justify-center rounded-xl text-sm font-bold transition-colors",
            active === tab.key ? "text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
