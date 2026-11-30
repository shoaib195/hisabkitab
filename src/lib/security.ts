import { headers } from "next/headers";
import { jsonError } from "@/lib/api";

export function getClientIp(request?: Request): string {
  if (request) {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0]!.trim();
    const real = request.headers.get("x-real-ip");
    if (real) return real.trim();
  }
  return "unknown";
}

export function assertSameOrigin(request: Request): Response | null {
  if (request.method === "GET" || request.method === "HEAD") return null;

  const origin = request.headers.get("origin");
  if (!origin) return null;

  const appUrl =
    process.env.AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    new URL(request.url).origin;

  let allowed: string;
  try {
    allowed = new URL(appUrl).origin;
  } catch {
    allowed = new URL(request.url).origin;
  }

  const requestOrigin = new URL(request.url).origin;
  if (origin !== allowed && origin !== requestOrigin) {
    return jsonError("Invalid request origin", 403);
  }

  return null;
}

export async function getRequestIpFromHeaders() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return h.get("x-real-ip") ?? "unknown";
}

const DUMMY_HASH =
  "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYqTqHqHqHa";

export { DUMMY_HASH };
