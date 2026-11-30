import {
  calendarYmd,
  endOfZonedDay,
  endOfZonedMonth,
  endOfZonedWeek,
  endOfZonedYear,
  startOfZonedDay,
  startOfZonedMonth,
  startOfZonedWeek,
  startOfZonedYear,
} from "@/lib/timezone";

export type DateRangeKey =
  | "today"
  | "yesterday"
  | "this_week"
  | "this_month"
  | "last_month"
  | "last_3_months"
  | "last_6_months"
  | "this_year"
  | "custom";

export const DATE_RANGE_OPTIONS: { value: DateRangeKey; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "this_week", label: "This Week" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "last_3_months", label: "Last 3 Months" },
  { value: "last_6_months", label: "Last 6 Months" },
  { value: "this_year", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

function shiftMonths(date: Date, delta: number) {
  const { year, month, day } = calendarYmd(date);
  const raw = month - 1 + delta;
  const y = year + Math.floor(raw / 12);
  const m = ((raw % 12) + 12) % 12;
  const anchor = new Date(Date.UTC(y, m, Math.min(day, 28), 12, 0, 0));
  return anchor;
}

export function getDateRange(
  key: DateRangeKey,
  customFrom?: Date,
  customTo?: Date
): { from: Date; to: Date; previousFrom: Date; previousTo: Date } {
  const now = new Date();

  switch (key) {
    case "today": {
      const from = startOfZonedDay(now);
      const to = endOfZonedDay(now);
      const y = new Date(from.getTime() - 86_400_000);
      return { from, to, previousFrom: startOfZonedDay(y), previousTo: endOfZonedDay(y) };
    }
    case "yesterday": {
      const day = new Date(startOfZonedDay(now).getTime() - 86_400_000);
      const from = startOfZonedDay(day);
      const to = endOfZonedDay(day);
      const before = new Date(from.getTime() - 86_400_000);
      return { from, to, previousFrom: startOfZonedDay(before), previousTo: endOfZonedDay(before) };
    }
    case "this_week": {
      const from = startOfZonedWeek(now);
      const to = endOfZonedWeek(now);
      const prevEnd = new Date(from.getTime() - 1);
      return {
        from,
        to,
        previousFrom: startOfZonedWeek(prevEnd),
        previousTo: endOfZonedWeek(prevEnd),
      };
    }
    case "this_month": {
      const from = startOfZonedMonth(now);
      const to = endOfZonedMonth(now);
      const prev = shiftMonths(now, -1);
      return {
        from,
        to,
        previousFrom: startOfZonedMonth(prev),
        previousTo: endOfZonedMonth(prev),
      };
    }
    case "last_month": {
      const prev = shiftMonths(now, -1);
      const from = startOfZonedMonth(prev);
      const to = endOfZonedMonth(prev);
      const before = shiftMonths(now, -2);
      return {
        from,
        to,
        previousFrom: startOfZonedMonth(before),
        previousTo: endOfZonedMonth(before),
      };
    }
    case "last_3_months": {
      const from = startOfZonedDay(shiftMonths(now, -3));
      const to = endOfZonedDay(now);
      const previousTo = endOfZonedDay(new Date(from.getTime() - 1));
      const previousFrom = startOfZonedDay(shiftMonths(previousTo, -3));
      return { from, to, previousFrom, previousTo };
    }
    case "last_6_months": {
      const from = startOfZonedDay(shiftMonths(now, -6));
      const to = endOfZonedDay(now);
      const previousTo = endOfZonedDay(new Date(from.getTime() - 1));
      const previousFrom = startOfZonedDay(shiftMonths(previousTo, -6));
      return { from, to, previousFrom, previousTo };
    }
    case "this_year": {
      const from = startOfZonedYear(now);
      const to = endOfZonedYear(now);
      const lastYear = new Date(Date.UTC(calendarYmd(now).year - 1, 6, 1));
      return {
        from,
        to,
        previousFrom: startOfZonedYear(lastYear),
        previousTo: endOfZonedYear(lastYear),
      };
    }
    case "custom": {
      const from = startOfZonedDay(customFrom ?? shiftMonths(now, -1));
      const to = endOfZonedDay(customTo ?? now);
      const duration = Math.max(to.getTime() - from.getTime(), 86_400_000);
      const previousTo = endOfZonedDay(new Date(from.getTime() - 1));
      const previousFrom = startOfZonedDay(new Date(previousTo.getTime() - duration));
      return { from, to, previousFrom, previousTo };
    }
    default:
      return getDateRange("this_month");
  }
}
