"use client"

import * as React from "react"
import { AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"

/**
 * Field — visible label, optional hint, and an inline error tied to the
 * control via aria-describedby (skill: labels visible, errors next to field).
 */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  errorId,
  action,
  children,
  className,
}: {
  label?: React.ReactNode
  htmlFor?: string
  hint?: React.ReactNode
  error?: string
  errorId?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("grid gap-2", className)}>
      {(label || action) && (
        <div className="flex items-center justify-between gap-2">
          {label && <Label htmlFor={htmlFor}>{label}</Label>}
          {action}
        </div>
      )}
      {children}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1.5 text-start text-[0.8125rem] leading-snug font-medium text-destructive animate-in fade-in-0 slide-in-from-top-1"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">{error}</span>
        </p>
      ) : hint ? (
        <p className="text-[0.8125rem] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

/**
 * Segmented — a custom radio group rendered as pills/cards.
 * Keyboard: arrow keys move selection (roving tabindex), RTL-aware.
 */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className,
  size = "md",
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: React.ReactNode; icon?: React.ReactNode; activeClassName?: string }[]
  ariaLabel: string
  className?: string
  size?: "md" | "lg"
}) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    const rtl = document.documentElement.dir === "rtl"
    const forward = rtl ? "ArrowLeft" : "ArrowRight"
    const backward = rtl ? "ArrowRight" : "ArrowLeft"
    let next = index
    if (e.key === forward || e.key === "ArrowDown") next = (index + 1) % options.length
    else if (e.key === backward || e.key === "ArrowUp") next = (index - 1 + options.length) % options.length
    else return
    e.preventDefault()
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        "grid gap-1 rounded-2xl border border-border/70 bg-muted/70 p-1",
        className
      )}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((opt, i) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-[background-color,color,box-shadow] duration-200 outline-none focus-visible:ring-4 focus-visible:ring-primary/20",
              size === "md" ? "h-10" : "h-12 text-[0.9375rem]",
              active
                ? cn(
                    "bg-card text-foreground shadow-[0_1px_3px_rgb(11_22_40/0.12)] dark:bg-white/10",
                    opt.activeClassName
                  )
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {opt.icon}
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
