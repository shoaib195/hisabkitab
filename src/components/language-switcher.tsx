"use client";

import { useLanguage } from "@/lib/i18n/language-context";
import type { Lang } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/**
 * Two-state language pill: "EN | اردو". Each option is a real radio so
 * screen readers announce the current language.
 */
export function LanguageSwitcher({
  className,
  tone = "light",
  size = "md",
}: {
  className?: string;
  tone?: "light" | "dark";
  size?: "sm" | "md";
}) {
  const { lang, setLang, t } = useLanguage();
  const options: { value: Lang; label: string }[] = [
    { value: "en", label: "EN" },
    { value: "ur", label: "اردو" },
  ];

  return (
    <div
      role="radiogroup"
      aria-label={t.common.language}
      className={cn(
        "relative inline-grid grid-cols-2 items-center rounded-full p-0.5",
        size === "md" ? "h-10" : "h-9",
        tone === "dark"
          ? "border border-white/15 bg-white/8 text-white"
          : "border border-border bg-card text-foreground shadow-[0_1px_2px_rgb(11_22_40/0.05)]",
        className
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0.5 w-[calc(50%-2px)] rounded-full transition-[inset-inline-start] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          tone === "dark" ? "bg-white/18" : "bg-primary",
          // Thumb sits under the active option in both directions.
          lang === "en" ? "start-0.5" : "start-[50%]"
        )}
      />
      {options.map((opt) => {
        const active = lang === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            lang={opt.value}
            onClick={() => setLang(opt.value)}
            className={cn(
              "relative z-10 flex h-full min-w-12 items-center justify-center rounded-full px-3 text-xs font-bold transition-colors duration-200",
              opt.value === "ur" && "font-[family-name:var(--font-urdu)] text-[0.8125rem]",
              active
                ? tone === "dark"
                  ? "text-white"
                  : "text-primary-foreground"
                : tone === "dark"
                  ? "text-white/65 hover:text-white"
                  : "text-muted-foreground hover:text-foreground"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
