"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/language-context";

const LENGTH = 6;

/**
 * Six-box one-time-code input. Supports typing, backspace, arrow keys,
 * paste of a full code, and mobile/OS one-time-code autofill.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
  autoFocus,
  id,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  id?: string;
}) {
  const { t, f } = useLanguage();
  const refs = React.useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: LENGTH }, (_, i) => value[i] ?? "");

  React.useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const commit = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, LENGTH);
    onChange(clean);
    if (clean.length === LENGTH) onComplete?.(clean);
    return clean;
  };

  const focusAt = (i: number) => {
    const el = refs.current[Math.max(0, Math.min(LENGTH - 1, i))];
    el?.focus();
    el?.select();
  };

  const handleChange = (i: number, raw: string) => {
    let incoming = raw.replace(/\D/g, "");
    // Typing over an already-filled box: keep only the newly typed digit.
    if (digits[i] && incoming.length === 2) incoming = incoming.replace(digits[i], "");
    if (!incoming) {
      const arr = [...digits];
      arr[i] = "";
      onChange(arr.join("").replace(/\s/g, ""));
      return;
    }
    // Multi-char input (autofill / paste into a single box)
    const arr = [...digits];
    let pos = i;
    for (const ch of incoming) {
      if (pos >= LENGTH) break;
      arr[pos++] = ch;
    }
    const clean = commit(arr.join(""));
    focusAt(Math.min(clean.length, LENGTH - 1));
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[i]) {
        const arr = [...digits];
        arr[i] = "";
        onChange(arr.join(""));
      } else if (i > 0) {
        const arr = [...digits];
        arr[i - 1] = "";
        onChange(arr.join(""));
        focusAt(i - 1);
      }
      e.preventDefault();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusAt(i + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text");
    if (!text) return;
    e.preventDefault();
    const clean = commit(text);
    focusAt(Math.min(clean.length, LENGTH - 1));
  };

  return (
    <div
      id={id}
      role="group"
      aria-label={t.auth.otpGroup}
      dir="ltr"
      className="flex justify-center gap-2 sm:gap-2.5"
    >
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="\d*"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={LENGTH}
          value={digit}
          disabled={disabled}
          aria-label={f(t.auth.otpDigit, { n: i + 1 })}
          aria-invalid={invalid || undefined}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={cn(
            "num h-14 w-11 rounded-2xl border-2 border-input bg-card text-center font-display text-2xl font-extrabold text-foreground caret-primary outline-none transition-[border-color,box-shadow,background-color,transform] duration-200 sm:w-13",
            "focus:-translate-y-0.5 focus:border-primary focus:ring-4 focus:ring-primary/15",
            digit && "border-primary/60 bg-accent",
            invalid && "border-destructive bg-destructive/5 focus:border-destructive focus:ring-destructive/15",
            "disabled:cursor-not-allowed disabled:opacity-50"
          )}
        />
      ))}
    </div>
  );
}
