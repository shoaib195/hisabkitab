"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "@/lib/utils"

/** iOS-style switch, 44×26, direction-aware thumb travel. */
function Switch({
  className,
  ...props
}: SwitchPrimitive.Root.Props & { size?: "sm" | "default" }) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer group/switch relative inline-flex h-[26px] w-11 shrink-0 items-center rounded-full p-[3px] outline-none transition-colors duration-200 after:absolute after:-inset-2 focus-visible:ring-4 focus-visible:ring-primary/20 data-checked:bg-primary data-unchecked:bg-[color-mix(in_oklab,var(--input),var(--foreground)_12%)] data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] data-checked:translate-x-[18px] rtl:data-checked:-translate-x-[18px]"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
