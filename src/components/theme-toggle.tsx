"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

export function ThemeToggle({
  className,
  tone = "light",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useLanguage();

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label={t.common.toggleTheme}
      className={cn(
        "relative flex size-10 shrink-0 items-center justify-center rounded-full transition-colors duration-200",
        tone === "dark"
          ? "border border-white/15 bg-white/8 text-white hover:bg-white/15"
          : "border border-border bg-card text-foreground/80 shadow-[0_1px_2px_rgb(11_22_40/0.05)] hover:text-foreground hover:border-primary/40",
        className
      )}
    >
      <Sun className="size-[18px] rotate-0 scale-100 transition-transform duration-300 dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute size-[18px] rotate-90 scale-0 transition-transform duration-300 dark:rotate-0 dark:scale-100" />
    </button>
  );
}
