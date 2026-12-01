import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Heading block + body for single-purpose auth screens (verify, reset…). */
export function AuthCard({
  title,
  description,
  icon: Icon,
  iconTone = "primary",
  children,
  footer,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  icon?: LucideIcon;
  iconTone?: "primary" | "success";
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("page-enter w-full", className)}>
      <div className="mb-7">
        {Icon && (
          <div
            className={cn(
              "mb-5 flex size-14 items-center justify-center rounded-2xl text-white shadow-lg ring-1 ring-white/10",
              iconTone === "success" ? "bg-income-gradient shadow-emerald-600/25" : "bg-navy-gradient shadow-slate-900/25"
            )}
          >
            <Icon className={cn("size-6", iconTone !== "success" && "text-emerald-300")} aria-hidden />
          </div>
        )}
        <h1 className="font-display text-2xl leading-tight font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
          {title}
        </h1>
        {description && <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {children}
      {footer && <div className="mt-7 border-t border-border/60 pt-5 text-center text-sm text-muted-foreground">{footer}</div>}
    </div>
  );
}

export function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 text-start text-[0.8125rem] leading-snug font-medium text-destructive">
      {message}
    </p>
  );
}

/** Kept for backwards compatibility — inputs are already auth-sized. */
export const authInputClass = "";
