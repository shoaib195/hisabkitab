import type { Lang } from "./config";

const UR_MONTHS = [
  "جنوری",
  "فروری",
  "مارچ",
  "اپریل",
  "مئی",
  "جون",
  "جولائی",
  "اگست",
  "ستمبر",
  "اکتوبر",
  "نومبر",
  "دسمبر",
];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const EN_MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const UR_DAYS = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];
const EN_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EN_DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const pad = (n: number) => String(n).padStart(2, "0");

/** Replace {name} placeholders. */
export function interpolate(template: string, values?: Record<string, string | number>) {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in values ? String(values[k]) : `{${k}}`));
}

function toDate(input: Date | string | number) {
  return input instanceof Date ? input : new Date(input);
}

/**
 * Format a date honouring the user's saved preference ("DD MMM YYYY",
 * "DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"). Urdu uses Urdu month names.
 */
export function formatDate(input: Date | string | number, lang: Lang, pref = "DD MMM YYYY") {
  const d = toDate(input);
  if (Number.isNaN(d.getTime())) return "—";
  const day = d.getDate();
  const m = d.getMonth();
  const y = d.getFullYear();
  switch (pref) {
    case "DD/MM/YYYY":
      return `${pad(day)}/${pad(m + 1)}/${y}`;
    case "MM/DD/YYYY":
      return `${pad(m + 1)}/${pad(day)}/${y}`;
    case "YYYY-MM-DD":
      return `${y}-${pad(m + 1)}-${pad(day)}`;
    default:
      return lang === "ur" ? `${day} ${UR_MONTHS[m]} ${y}` : `${pad(day)} ${EN_MONTHS[m]} ${y}`;
  }
}

/** "Tuesday, 1 December" / "منگل، 1 دسمبر" */
export function formatLongDay(input: Date | string | number, lang: Lang) {
  const d = toDate(input);
  return lang === "ur"
    ? `${UR_DAYS[d.getDay()]}، ${d.getDate()} ${UR_MONTHS[d.getMonth()]}`
    : `${EN_DAYS_LONG[d.getDay()]}, ${d.getDate()} ${EN_MONTHS_LONG[d.getMonth()]}`;
}

export function monthName(index: number, lang: Lang, long = false) {
  if (lang === "ur") return UR_MONTHS[index];
  return long ? EN_MONTHS_LONG[index] : EN_MONTHS[index];
}

export function weekdayName(index: number, lang: Lang) {
  return lang === "ur" ? UR_DAYS[index] : EN_DAYS[index];
}

/** Format a chart series key produced by the analytics API. */
export function formatSeriesKey(
  key: string | undefined,
  granularity: "month" | "day" | "weekday" | undefined,
  fallback: string,
  lang: Lang
) {
  if (!key) return fallback;
  const [y, m, d] = key.split("-").map(Number);
  if (granularity === "month") {
    return lang === "ur" ? `${UR_MONTHS[m - 1]} ${String(y).slice(2)}` : `${EN_MONTHS[m - 1]} '${String(y).slice(2)}`;
  }
  const date = new Date(y, m - 1, d);
  if (granularity === "weekday") return weekdayName(date.getDay(), lang);
  return lang === "ur" ? `${d} ${UR_MONTHS[m - 1]}` : `${pad(d)} ${EN_MONTHS[m - 1]}`;
}

/** "just now", "5 min ago"… */
export function relativeTime(input: Date | string | number, lang: Lang) {
  const diff = Math.max(0, Date.now() - toDate(input).getTime());
  const min = Math.floor(diff / 60000);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  if (lang === "ur") {
    if (min < 1) return "ابھی ابھی";
    if (min < 60) return `${min} منٹ پہلے`;
    if (hr < 24) return `${hr} گھنٹے پہلے`;
    if (day < 30) return `${day} دن پہلے`;
    return formatDate(input, lang);
  }
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  if (hr < 24) return `${hr} h ago`;
  if (day < 30) return `${day} d ago`;
  return formatDate(input, lang);
}

const SYMBOLS: Record<string, { en: string; ur: string; suffixUr?: boolean; space?: boolean }> = {
  PKR: { en: "Rs", ur: "روپے", suffixUr: true, space: true },
  INR: { en: "₹", ur: "₹" },
  USD: { en: "$", ur: "$" },
  EUR: { en: "€", ur: "€" },
  GBP: { en: "£", ur: "£" },
  AED: { en: "AED", ur: "درہم", suffixUr: true, space: true },
  SAR: { en: "SAR", ur: "ریال", suffixUr: true, space: true },
  CAD: { en: "C$", ur: "C$" },
  AUD: { en: "A$", ur: "A$" },
};

/** Money with Western digits in both languages. */
export function formatMoney(
  amount: number | string,
  currency: string,
  lang: Lang,
  opts: { decimals?: boolean; sign?: boolean } = {}
) {
  const value = typeof amount === "string" ? Number(amount) : amount;
  if (Number.isNaN(value)) return "—";
  const num = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: opts.decimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  const neg = value < 0 ? "−" : opts.sign && value > 0 ? "+" : "";
  const sym = SYMBOLS[currency] ?? { en: currency, ur: currency, space: true };
  if (lang === "ur" && sym.suffixUr) return `${neg}${num} ${sym.ur}`;
  const s = lang === "ur" ? sym.ur : sym.en;
  return `${neg}${s}${sym.space ? " " : ""}${num}`;
}

/** 1500 → 1.5k (en) / 1.5 ہزار (ur). Keeps chart axes narrow. */
export function compactNumber(value: number, lang: Lang) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  const trim = (n: number) => (n >= 100 ? n.toFixed(0) : n.toFixed(1).replace(/\.0$/, ""));
  if (lang === "ur") {
    if (abs >= 10_000_000) return `${sign}${trim(abs / 10_000_000)} کروڑ`;
    if (abs >= 100_000) return `${sign}${trim(abs / 100_000)} لاکھ`;
    if (abs >= 1_000) return `${sign}${trim(abs / 1_000)} ہزار`;
    return `${sign}${Math.round(abs)}`;
  }
  if (abs >= 1_000_000_000) return `${sign}${trim(abs / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${sign}${trim(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}${trim(abs / 1_000)}k`;
  return `${sign}${Math.round(abs)}`;
}

export function formatPercent(n: number) {
  return `${Math.abs(n).toFixed(1)}%`;
}
