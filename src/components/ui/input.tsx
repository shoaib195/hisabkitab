import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "@/lib/utils"

/**
 * Custom text field: 48px tall on phones (44px+ touch target, 16px text so
 * iOS never zooms), soft inset surface, emerald focus halo, red invalid state.
 */
export const fieldBase =
  "w-full min-w-0 rounded-xl border border-input bg-card px-3.5 text-base text-foreground shadow-[0_1px_2px_rgb(11_22_40/0.04)] outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-muted-foreground/70 hover:border-[color-mix(in_oklab,var(--input),var(--foreground)_18%)] focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-muted/60 disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-4 aria-invalid:ring-destructive/12 sm:text-sm dark:bg-white/[0.03] dark:hover:bg-white/[0.05]"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        fieldBase,
        "h-12 py-2 file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground sm:h-11",
        className
      )}
      {...props}
    />
  )
}

export { Input }
