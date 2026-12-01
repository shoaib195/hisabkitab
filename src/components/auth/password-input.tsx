"use client";

import * as React from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  Omit<React.ComponentProps<"input">, "type" | "ref">
>(function PasswordInput({ className, ...props }, ref) {
  const [visible, setVisible] = React.useState(false);
  const { t } = useLanguage();

  return (
    <div className="relative" dir="ltr">
      <Input
        ref={ref}
        type={visible ? "text" : "password"}
        dir="ltr"
        className={cn("pe-12", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
        aria-pressed={visible}
        className="absolute inset-y-0 end-1 my-auto flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        {visible ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
      </button>
    </div>
  );
});

/** Live password strength checklist + 5-step meter. */
export function PasswordRequirements({ value }: { value: string }) {
  const { t } = useLanguage();
  const rules = [
    { label: t.auth.rules.length, ok: value.length >= 8 },
    { label: t.auth.rules.upper, ok: /[A-Z]/.test(value) },
    { label: t.auth.rules.lower, ok: /[a-z]/.test(value) },
    { label: t.auth.rules.number, ok: /[0-9]/.test(value) },
    { label: t.auth.rules.special, ok: /[^A-Za-z0-9]/.test(value) },
  ];
  const score = rules.filter((r) => r.ok).length;
  const meter = score <= 2 ? "bg-expense" : score <= 4 ? "bg-savings" : "bg-income";

  return (
    <div className="mt-1">
      <div className="flex gap-1" aria-hidden>
        {rules.map((_, i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-300", i < score ? meter : "bg-muted")} />
        ))}
      </div>
      <ul className="mt-2 flex flex-nowrap items-center gap-1.5 overflow-hidden sm:gap-2" aria-label={t.auth.rules.aria}>
        {rules.map((rule) => (
          <li
            key={rule.label}
            className={cn(
              "flex min-w-0 items-center gap-1 text-[10px] leading-none font-medium whitespace-nowrap transition-colors sm:text-[11px]",
              rule.ok ? "text-income" : "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "flex size-3 shrink-0 items-center justify-center rounded-full border transition-colors",
                rule.ok ? "border-income bg-income text-white" : "border-border"
              )}
            >
              {rule.ok && <Check className="size-2" strokeWidth={3} aria-hidden />}
            </span>
            {rule.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
