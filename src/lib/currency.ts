const currencyLocales: Record<string, string> = {
  PKR: "en-PK",
  USD: "en-US",
  EUR: "de-DE",
  GBP: "en-GB",
  INR: "en-IN",
  AED: "ar-AE",
  SAR: "ar-SA",
  CAD: "en-CA",
  AUD: "en-AU",
};

export const SUPPORTED_CURRENCIES = [
  { code: "PKR", label: "Pakistani Rupee (PKR)", symbol: "Rs" },
  { code: "USD", label: "US Dollar (USD)", symbol: "$" },
  { code: "EUR", label: "Euro (EUR)", symbol: "€" },
  { code: "GBP", label: "British Pound (GBP)", symbol: "£" },
  { code: "INR", label: "Indian Rupee (INR)", symbol: "₹" },
  { code: "AED", label: "UAE Dirham (AED)", symbol: "د.إ" },
  { code: "SAR", label: "Saudi Riyal (SAR)", symbol: "﷼" },
  { code: "CAD", label: "Canadian Dollar (CAD)", symbol: "C$" },
  { code: "AUD", label: "Australian Dollar (AUD)", symbol: "A$" },
] as const;

export function formatCurrency(
  amount: number | string,
  currency = "PKR",
  options?: Intl.NumberFormatOptions
): string {
  const value = typeof amount === "string" ? Number(amount) : amount;
  if (Number.isNaN(value)) return "—";

  const locale = currencyLocales[currency] ?? "en-US";

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      ...options,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function parseAmount(value: string | number): number {
  const n = typeof value === "string" ? Number(value) : value;
  return Math.round(n * 100) / 100;
}

export function percentChange(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100;
  return ((current - previous) / Math.abs(previous)) * 100;
}
