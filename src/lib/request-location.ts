/**
 * Best-effort "City, Country" for the request, using the geo headers Vercel
 * adds to every request. Returns undefined locally or when headers are absent,
 * in which case the email simply omits the "from …" part.
 */
export function requestLocation(request: Request): string | undefined {
  const h = request.headers;
  const rawCity = h.get("x-vercel-ip-city");
  const countryCode = h.get("x-vercel-ip-country");

  let city: string | undefined;
  if (rawCity) {
    try {
      city = decodeURIComponent(rawCity);
    } catch {
      city = rawCity;
    }
  }

  let country: string | undefined;
  if (countryCode) {
    try {
      country = new Intl.DisplayNames(["en"], { type: "region" }).of(countryCode.toUpperCase()) ?? countryCode;
    } catch {
      country = countryCode;
    }
  }

  const parts = [city, country].filter(Boolean);
  return parts.length ? parts.join(", ") : undefined;
}
