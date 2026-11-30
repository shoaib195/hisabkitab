"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { ArrowLeft, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/lib/i18n/language-context"

/**
 * SidePanel — replaces centred modal popups across the product.
 *
 * • ≥ 640px: a floating drawer docked to the inline-end edge (right in
 *   English, left in Urdu) so the page behind stays visible for context.
 * • < 640px: a full-screen "screen" that slides up, with a back button —
 *   behaves like a native page, never a cramped popup.
 *
 * Focus is trapped, Escape closes, focus returns to the trigger (base-ui).
 */
export function SidePanel({
  open,
  onOpenChange,
  title,
  description,
  icon,
  children,
  footer,
  size = "md",
  className,
  bodyClassName,
  dismissible = true,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  size?: "sm" | "md" | "lg"
  className?: string
  bodyClassName?: string
  /** When false, outside clicks / Escape are ignored (e.g. while saving). */
  dismissible?: boolean
}) {
  const { t } = useLanguage()

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && !dismissible) return
        onOpenChange(next)
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop
          data-slot="side-panel-overlay"
          className="fixed inset-0 z-50 bg-[#050b16]/45 backdrop-blur-[3px] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0"
        />
        <DialogPrimitive.Popup
          data-slot="side-panel"
          className={cn(
            "fixed z-50 flex flex-col bg-popover text-popover-foreground outline-none",
            // Mobile: full-screen sheet from the bottom
            "inset-0 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-ending-style:translate-y-8 data-ending-style:opacity-0 data-starting-style:translate-y-full",
            // Desktop: floating drawer on the inline-end side
            "sm:inset-y-3 sm:start-auto sm:end-3 sm:h-auto sm:w-full sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-[0_30px_80px_-20px_rgb(5_11_22/0.55)] sm:data-ending-style:translate-y-0 sm:data-ending-style:translate-x-10 sm:data-starting-style:translate-y-0 sm:data-starting-style:translate-x-[110%] rtl:sm:data-ending-style:-translate-x-10 rtl:sm:data-starting-style:-translate-x-[110%]",
            size === "sm" && "sm:max-w-[420px]",
            size === "md" && "sm:max-w-[480px]",
            size === "lg" && "sm:max-w-[600px]",
            className
          )}
        >
          {/* Header */}
          <header className="flex shrink-0 items-start gap-3 border-b border-border/70 px-4 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3.5 sm:px-6 sm:pt-5 sm:pb-4">
            <DialogPrimitive.Close
              aria-label={t.common.back}
              className="-ms-1 flex size-10 shrink-0 items-center justify-center rounded-xl text-foreground/80 transition-colors hover:bg-muted sm:hidden"
            >
              <ArrowLeft className="size-5 flip-rtl" />
            </DialogPrimitive.Close>
            {icon && <div className="hidden shrink-0 sm:block">{icon}</div>}
            <div className="min-w-0 flex-1 pt-1.5 sm:pt-0.5">
              <DialogPrimitive.Title className="font-display text-lg leading-tight font-bold tracking-tight">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="mt-1 text-sm text-muted-foreground">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label={t.common.close}
              className="hidden size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:flex"
            >
              <X className="size-5" />
            </DialogPrimitive.Close>
          </header>

          {/* Body */}
          <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6", bodyClassName)}>
            {children}
          </div>

          {/* Sticky footer for primary actions */}
          {footer && (
            <footer className="shrink-0 border-t border-border/70 bg-popover/95 px-4 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur sm:rounded-b-3xl sm:px-6 sm:pb-5">
              {footer}
            </footer>
          )}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

/** Round tinted icon badge used in panel headers. */
export function PanelIcon({
  tone = "brand",
  children,
}: {
  tone?: "brand" | "income" | "expense" | "danger" | "navy" | "gold"
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        "flex size-11 items-center justify-center rounded-2xl text-white shadow-md [&_svg]:size-5",
        tone === "brand" && "bg-brand-gradient shadow-emerald-600/25",
        tone === "income" && "bg-income-gradient shadow-emerald-600/25",
        tone === "expense" && "bg-expense-gradient shadow-rose-600/25",
        tone === "danger" && "bg-destructive shadow-red-600/25",
        tone === "navy" && "bg-navy-gradient shadow-slate-900/30",
        tone === "gold" && "bg-gold-gradient text-[#3b2503] shadow-amber-600/25"
      )}
    >
      {children}
    </span>
  )
}
