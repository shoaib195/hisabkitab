import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionIcon: ActionIcon,
  className,
  compact,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: LucideIcon;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "page-enter relative isolate flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border bg-card/60 px-6 text-center",
        compact ? "py-10" : "py-14 sm:py-16",
        className
      )}
    >
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(closest-side,black,transparent)]" />
      <div className="relative mb-5">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-navy-gradient text-emerald-300 shadow-lg shadow-slate-900/20 ring-1 ring-white/10">
          <Icon className="size-7" aria-hidden />
        </div>
        <span aria-hidden className="absolute -end-1.5 -top-1.5 size-4 rounded-full bg-gold-gradient ring-4 ring-card" />
      </div>
      <h3 className="font-display text-lg font-bold tracking-tight">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {actionLabel && onAction && (
        <Button className="mt-6" onClick={onAction}>
          {ActionIcon && <ActionIcon />}
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
