import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/**
 * Hisab Kitab button.
 * - 44px default height on touch screens (skill: touch targets ≥ 44px).
 * - Press feedback: 150ms scale(0.97); hover 200ms colour/elevation.
 * - Disabled: 50% opacity + not-allowed cursor.
 */
const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center gap-2 overflow-hidden rounded-xl border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap outline-none select-none transition-[background-color,border-color,color,box-shadow,transform,filter] duration-200 ease-out focus-visible:ring-4 focus-visible:ring-ring/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:not-aria-[haspopup]:scale-[0.97] active:duration-150 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_6px_16px_-6px_color-mix(in_oklab,var(--primary)_70%,transparent)] hover:brightness-110 hover:shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_10px_22px_-8px_color-mix(in_oklab,var(--primary)_80%,transparent)]",
        brand:
          "bg-brand-gradient text-white shadow-[0_1px_0_rgb(255_255_255/0.2)_inset,0_8px_20px_-8px_rgb(5_150_105/0.65)] hover:brightness-110",
        navy:
          "bg-navy text-navy-foreground shadow-[0_1px_0_rgb(255_255_255/0.08)_inset,0_8px_20px_-10px_rgb(11_27_51/0.6)] hover:bg-[color-mix(in_oklab,var(--navy),white_8%)] dark:bg-white dark:text-[#0b1b33] dark:hover:bg-white/90",
        gold:
          "bg-gold-gradient text-[#3b2503] shadow-[0_8px_20px_-8px_rgb(217_154_30/0.6)] hover:brightness-105",
        outline:
          "border-border bg-card text-foreground shadow-[0_1px_2px_rgb(11_22_40/0.05)] hover:border-primary/40 hover:bg-accent hover:text-accent-foreground aria-expanded:border-primary/40 aria-expanded:bg-accent dark:bg-card/60",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklab,var(--secondary),var(--primary)_10%)] aria-expanded:bg-secondary",
        ghost:
          "text-foreground/80 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        destructive:
          "bg-destructive text-white shadow-[0_8px_20px_-10px_rgb(220_38_38/0.7)] hover:brightness-110 focus-visible:ring-destructive/25 focus-visible:outline-destructive",
        "destructive-soft":
          "bg-destructive/10 text-destructive hover:bg-destructive/15 dark:bg-destructive/15 dark:hover:bg-destructive/25",
        link: "h-auto px-0 text-primary underline-offset-4 hover:underline",
        "on-dark":
          "border-white/15 bg-white/10 text-white backdrop-blur-md hover:bg-white/18 hover:border-white/25",
      },
      size: {
        default: "h-11 px-4 sm:h-10",
        xs: "h-7 gap-1 rounded-lg px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-9 gap-1.5 rounded-lg px-3 text-[0.8125rem] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 rounded-2xl px-6 text-base",
        xl: "h-14 gap-2.5 rounded-2xl px-7 text-base",
        icon: "size-11 sm:size-10",
        "icon-xs": "size-7 rounded-lg [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-9 rounded-lg",
        "icon-lg": "size-12 rounded-2xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
