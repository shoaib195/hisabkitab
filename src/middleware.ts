import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const publicPaths = [
  "/",
  "/login",
  "/register",
  "/forgot-password",
  "/verify-email",
  "/reset-password",
  "/icon",
  "/icon.svg",
  "/apple-icon",
  "/favicon.ico",
  "/invite",
];

const authPaths = [
  "/login",
  "/register",
  "/forgot-password",
  "/verify-email",
  "/reset-password",
];

const publicApiPrefixes = [
  "/api/auth/register",
  "/api/auth/forgot-password",
  "/api/auth/verify-email",
  "/api/auth/reset-password",
  "/api/auth/resend-otp",
  "/api/auth/",
  "/api/invites/preview",
  "/api/invites/accept",
];

function isPublicApi(pathname: string) {
  return publicApiPrefixes.some(
    (p) => pathname === p || pathname.startsWith(p)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.includes(".") ||
    pathname === "/icon" ||
    pathname.startsWith("/icon/") ||
    pathname === "/apple-icon" ||
    pathname.startsWith("/apple-icon/")
  ) {
    return NextResponse.next();
  }

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
  });
  const isAuthenticated = !!token;

  if (pathname.startsWith("/api")) {
    if (isPublicApi(pathname)) return NextResponse.next();

    const hasBearer = request.headers
      .get("authorization")
      ?.startsWith("Bearer ");

    if (!isAuthenticated && !hasBearer) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.next();
  }

  const isAuthPath = authPaths.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  const isInvitePath = pathname === "/invite" || pathname.startsWith("/invite/");
  const isPublic =
    publicPaths.some((p) => pathname === p) || isAuthPath || isInvitePath;

  if (!isAuthenticated && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  if (isAuthenticated && isAuthPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|apple-icon).*)"],
};
