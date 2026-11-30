"use client";

import { useState } from "react";
import { CalendarDays, CalendarRange } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { DATE_RANGE_OPTIONS, type DateRangeKey } from "@/lib/date-ranges";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

export function DateRangeFilter({
  value,
  onChange,
  className,
}: {
  value: DateRangeKey;
  onChange: (value: DateRangeKey, from?: Date, to?: Date) => void;
  className?: string;
}) {
  const { t, date } = useLanguage();
  const [range, setRange] = useState<DateRange | undefined>();
  const [open, setOpen] = useState(false);

  const items = DATE_RANGE_OPTIONS.map((o) => ({ value: o.value, label: t.ranges[o.value] }));

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Select
        value={value}
        items={items}
        onValueChange={(v) => {
          const key = v as DateRangeKey;
          if (key === "custom") {
            onChange(key, range?.from, range?.to);
            setOpen(true);
          } else onChange(key);
        }}
      >
        <SelectTrigger aria-label={t.ranges.label} className="w-auto min-w-[170px] bg-card">
          <CalendarDays className="size-4 text-primary" aria-hidden />
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {items.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {value === "custom" && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={<Button variant="outline" className="font-medium" />}
          >
            <CalendarRange className="size-4 text-primary" aria-hidden />
            <span className="num">
              {range?.from ? date(range.from) : t.ranges.from}
              {" – "}
              {range?.to ? date(range.to) : t.ranges.to}
            </span>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              numberOfMonths={1}
              selected={range}
              onSelect={(r) => {
                setRange(r);
                onChange("custom", r?.from, r?.to);
                if (r?.from && r?.to) setOpen(false);
              }}
              disabled={(d) => d > new Date()}
              autoFocus
            />
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
