"use client";

export const ACCOUNT_REVOKED_EVENT = "hisab:account-revoked";

const PUBLIC_PREFIXES = [
  "/",
  "/login",
  "/register",
  "/forgot-password",
  "/verify-email",
  "/reset-password",
  "/invite",
];

export function isPublicAuthPath(pathname: string) {
  return PUBLIC_PREFIXES.some((p) => pathname === p || (p !== "/" && pathname.startsWith(`${p}/`)));
}

/** Ask the app shell to clear cookies + Redux. Safe to call from API layers. */
export function requestForceLogout() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(ACCOUNT_REVOKED_EVENT));
}
