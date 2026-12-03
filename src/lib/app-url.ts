export const PUBLIC_APP_URL = "https://hisabkitab-flax.vercel.app";

function isPublicHttpUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return host !== "localhost" && host !== "127.0.0.1";
  } catch {
    return false;
  }
}

/** Public site URL for emails and invite links. Never localhost — recipients cannot open it. */
export function appBaseUrl() {
  const candidates = [process.env.NEXT_PUBLIC_APP_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL];
  for (const raw of candidates) {
    const value = raw?.trim();
    if (!value) continue;
    const url = value.startsWith("http") ? value : `https://${value}`;
    if (isPublicHttpUrl(url)) return url.replace(/\/$/, "");
  }
  return PUBLIC_APP_URL;
}
