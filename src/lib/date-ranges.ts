import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  endOfYear,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
  subMonths,
} from "date-fns";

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

export function getDateRange(
  key: DateRangeKey,
  customFrom?: Date,
  customTo?: Date
): { from: Date; to: Date; previousFrom: Date; previousTo: Date } {
  const now = new Date();

  switch (key) {
    case "today": {
      const from = startOfDay(now);
      const to = endOfDay(now);
      const previousFrom = startOfDay(subDays(now, 1));
      const previousTo = endOfDay(subDays(now, 1));
      return { from, to, previousFrom, previousTo };
    }
    case "yesterday": {
      const day = subDays(now, 1);
      const from = startOfDay(day);
      const to = endOfDay(day);
      const previousFrom = startOfDay(subDays(now, 2));
      const previousTo = endOfDay(subDays(now, 2));
      return { from, to, previousFrom, previousTo };
    }
    case "this_week": {
      const from = startOfWeek(now, { weekStartsOn: 1 });
      const to = endOfWeek(now, { weekStartsOn: 1 });
      const prevEnd = subDays(from, 1);
      const previousFrom = startOfWeek(prevEnd, { weekStartsOn: 1 });
      const previousTo = endOfWeek(prevEnd, { weekStartsOn: 1 });
      return { from, to, previousFrom, previousTo };
    }
    case "this_month": {
      const from = startOfMonth(now);
      const to = endOfMonth(now);
      const prev = subMonths(now, 1);
      return {
        from,
        to,
        previousFrom: startOfMonth(prev),
        previousTo: endOfMonth(prev),
      };
    }
    case "last_month": {
      const prev = subMonths(now, 1);
      const from = startOfMonth(prev);
      const to = endOfMonth(prev);
      const before = subMonths(now, 2);
      return {
        from,
        to,
        previousFrom: startOfMonth(before),
        previousTo: endOfMonth(before),
      };
    }
    case "last_3_months": {
      const from = startOfDay(subMonths(now, 3));
      const to = endOfDay(now);
      const previousTo = endOfDay(subDays(from, 1));
      const previousFrom = startOfDay(subMonths(previousTo, 3));
      return { from, to, previousFrom, previousTo };
    }
    case "last_6_months": {
      const from = startOfDay(subMonths(now, 6));
      const to = endOfDay(now);
      const previousTo = endOfDay(subDays(from, 1));
      const previousFrom = startOfDay(subMonths(previousTo, 6));
      return { from, to, previousFrom, previousTo };
    }
    case "this_year": {
      const from = startOfYear(now);
      const to = endOfYear(now);
      const prevYear = new Date(now.getFullYear() - 1, 0, 1);
      return {
        from,
        to,
        previousFrom: startOfYear(prevYear),
        previousTo: endOfYear(prevYear),
      };
    }
    case "custom": {
      const from = startOfDay(customFrom ?? subMonths(now, 1));
      const to = endOfDay(customTo ?? now);
      const duration = to.getTime() - from.getTime();
      const previousTo = endOfDay(subDays(from, 1));
      const previousFrom = startOfDay(
        new Date(previousTo.getTime() - duration)
      );
      return { from, to, previousFrom, previousTo };
    }
    default:
      return getDateRange("this_month");
  }
}
