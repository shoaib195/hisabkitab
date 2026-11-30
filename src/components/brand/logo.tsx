"use client";

import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/language-context";

/** Ledger mark: three rising bars on a navy tile — growth you can read. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      data-slot="logo-mark"
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-navy-gradient shadow-[0_6px_16px_-6px_rgb(11_27_51/0.6)] ring-1 ring-white/10",
        className
      )}
    >
      <svg viewBox="0 0 32 32" className="size-[62%]" aria-hidden>
        <rect x="5" y="17" width="5.5" height="10" rx="1.6" fill="#34d399" opacity="0.55" />
        <rect x="13.25" y="11" width="5.5" height="16" rx="1.6" fill="#34d399" opacity="0.8" />
        <rect x="21.5" y="5" width="5.5" height="22" rx="1.6" fill="#f5b83d" />
      </svg>
      <span aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/12 to-transparent" />
    </span>
  );
}

export function Logo({
  className,
  showWordmark = true,
  wordmarkClassName,
  size = "md",
}: {
  className?: string;
  showWordmark?: boolean;
  wordmarkClassName?: string;
  size?: "sm" | "md" | "lg";
}) {
  const { t } = useLanguage();
  const mark = size === "sm" ? "size-8" : size === "lg" ? "size-12" : "size-9";
  const text = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className={mark} />
      {showWordmark && (
        <span
          data-slot="logo-wordmark"
          className={cn("font-display leading-none font-extrabold tracking-tight text-foreground", text, wordmarkClassName)}
        >
          {t.brand}
        </span>
      )}
    </span>
  );
}
