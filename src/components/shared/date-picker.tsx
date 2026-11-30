"use client";

import { useState } from "react";
import { CalendarIcon, X } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fieldBase } from "@/components/ui/input";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

/** A text-field-styled date picker with an optional inline clear button. */
export function DatePicker({
  id,
  value,
  onChange,
  placeholder,
  disabled,
  clearable,
  clearLabel,
  invalid,
  className,
}: {
  id?: string;
  value?: Date;
  onChange: (date?: Date) => void;
  placeholder: string;
  disabled?: (date: Date) => boolean;
  clearable?: boolean;
  clearLabel?: string;
  invalid?: boolean;
  className?: string;
}) {
  const { date } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <div className={cn("relative", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          aria-invalid={invalid || undefined}
          className={cn(
            fieldBase,
            "flex h-12 items-center gap-2.5 text-start sm:h-11",
            !value && "text-muted-foreground/80",
            clearable && value && "pe-11"
          )}
        >
          <CalendarIcon className="size-4 shrink-0 text-primary" aria-hidden />
          <span className={cn("truncate", value && "num font-medium")}>{value ? date(value) : placeholder}</span>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={value}
            onSelect={(d) => {
              onChange(d);
              setOpen(false);
            }}
            disabled={disabled}
            autoFocus
          />
        </PopoverContent>
      </Popover>
      {clearable && value && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => onChange(undefined)}
          className="absolute inset-y-0 end-1 my-auto flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
