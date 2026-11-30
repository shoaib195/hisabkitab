"use client";

import Link from "next/link";
import { Home, LayoutDashboard, RotateCcw } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

/** Shared full-screen layout for 404 and error pages. */
export function StatusScreen({
  variant,
  digest,
  onRetry,
}: {
  variant: "not-found" | "error";
  digest?: string;
  onRetry?: () => void;
}) {
  const { t } = useLanguage();
  const notFound = variant === "not-found";

  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-6 py-16 text-center">
      <div aria-hidden className="bg-grid absolute inset-0 -z-10 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div aria-hidden className="absolute top-1/4 start-1/2 -z-10 size-[26rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl rtl:translate-x-1/2" />

      <Link href="/" className="rounded-xl">
        <Logo />
      </Link>

      <div className="page-enter mt-12">
        {notFound ? (
          <p className="num font-display text-[7rem] leading-none font-extrabold tracking-tighter text-gradient sm:text-[9rem]">404</p>
        ) : (
          <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-destructive/10 text-destructive">
            <RotateCcw className="size-9" />
          </div>
        )}
        <h1 className="mt-6 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          {notFound ? t.errors.notFoundTitle : t.errors.errorTitle}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-muted-foreground">
          {notFound ? t.errors.notFoundBody : t.errors.errorBody}
        </p>
        {digest && (
          <p className="mx-auto mt-4 w-fit rounded-lg bg-muted px-3 py-1.5 font-mono text-xs text-muted-foreground">
            {t.errors.reference}: {digest}
          </p>
        )}
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          {onRetry && (
            <Button size="lg" onClick={onRetry}>
              <RotateCcw />
              {t.common.retry}
            </Button>
          )}
          <Link href="/dashboard" className={cn(buttonVariants({ size: "lg", variant: onRetry ? "outline" : "default" }))}>
            <LayoutDashboard />
            {t.errors.goDashboard}
          </Link>
          {!onRetry && (
            <Link href="/" className={cn(buttonVariants({ size: "lg", variant: "outline" }))}>
              <Home />
              {t.errors.goHome}
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
