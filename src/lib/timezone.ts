/** App calendar timezone. Ledgers are Pakistan-first (PKR, JazzCash). */
export const APP_TZ = "Asia/Karachi";

function tzParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? "0");
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

/** Offset of `timeZone` relative to UTC at `date`, in milliseconds (Karachi = +5h). */
function tzOffsetMs(date: Date, timeZone: string) {
  const p = tzParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - date.getTime();
}

/** Instant for a wall-clock time in `timeZone`. */
export function fromZonedTime(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  ms = 0,
  timeZone = APP_TZ
) {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  const once = utcGuess - tzOffsetMs(new Date(utcGuess), timeZone);
  return new Date(utcGuess - tzOffsetMs(new Date(once), timeZone));
}

export function calendarYmd(date = new Date(), timeZone = APP_TZ) {
  const p = tzParts(date, timeZone);
  return { year: p.year, month: p.month, day: p.day };
}

export function startOfZonedDay(date = new Date(), timeZone = APP_TZ) {
  const { year, month, day } = calendarYmd(date, timeZone);
  return fromZonedTime(year, month, day, 0, 0, 0, 0, timeZone);
}

export function endOfZonedDay(date = new Date(), timeZone = APP_TZ) {
  const { year, month, day } = calendarYmd(date, timeZone);
  return fromZonedTime(year, month, day, 23, 59, 59, 999, timeZone);
}

export function startOfZonedMonth(date = new Date(), timeZone = APP_TZ) {
  const { year, month } = calendarYmd(date, timeZone);
  return fromZonedTime(year, month, 1, 0, 0, 0, 0, timeZone);
}

export function endOfZonedMonth(date = new Date(), timeZone = APP_TZ) {
  const { year, month } = calendarYmd(date, timeZone);
  const next = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  return new Date(fromZonedTime(next.year, next.month, 1, 0, 0, 0, 0, timeZone).getTime() - 1);
}

export function startOfZonedYear(date = new Date(), timeZone = APP_TZ) {
  const { year } = calendarYmd(date, timeZone);
  return fromZonedTime(year, 1, 1, 0, 0, 0, 0, timeZone);
}

export function endOfZonedYear(date = new Date(), timeZone = APP_TZ) {
  const { year } = calendarYmd(date, timeZone);
  return new Date(fromZonedTime(year + 1, 1, 1, 0, 0, 0, 0, timeZone).getTime() - 1);
}

export function startOfZonedWeek(date = new Date(), timeZone = APP_TZ) {
  const start = startOfZonedDay(date, timeZone);
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short" }).format(start);
  const map: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  const offset = map[weekday] ?? 0;
  return new Date(start.getTime() - offset * 86_400_000);
}

export function endOfZonedWeek(date = new Date(), timeZone = APP_TZ) {
  const start = startOfZonedWeek(date, timeZone);
  return endOfZonedDay(new Date(start.getTime() + 6 * 86_400_000), timeZone);
}

/** Persist a picked calendar day as noon UTC so it never slips across a month boundary. */
export function toCalendarUtc(input: Date, timeZone = APP_TZ) {
  const { year, month, day } = calendarYmd(input, timeZone);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0, 0));
}
