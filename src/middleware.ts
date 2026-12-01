import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { getAuthUser, isSessionMatch } from "@/lib/user-exists";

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

function expireAuthCookies(request: NextRequest, response: NextResponse) {
  for (const cookie of request.cookies.getAll()) {
    if (
      cookie.name.includes("authjs.session-token") ||
      cookie.name.includes("next-auth.session-token")
    ) {
      response.cookies.set({
        name: cookie.name,
        value: "",
        path: "/",
        maxAge: 0,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
    }
  }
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
  let isAuthenticated = Boolean(token);
  let staleSession = false;
  let sessionReplaced = false;

  const finish = (response: NextResponse) => {
    if (staleSession) expireAuthCookies(request, response);
    return response;
  };

  if (pathname.startsWith("/api")) {
    if (isPublicApi(pathname)) return NextResponse.next();

    const hasBearer = request.headers
      .get("authorization")
      ?.startsWith("Bearer ");

    if (!isAuthenticated && !hasBearer) {
      return finish(NextResponse.json({ error: "Unauthorized" }, { status: 401 }));
    }

    return NextResponse.next();
  }

  const userId = token ? String(token.id ?? token.sub ?? "") : "";
  if (isAuthenticated && userId) {
    try {
      const live = await getAuthUser(userId);
      if (!live) {
        isAuthenticated = false;
        staleSession = true;
      } else if (!isSessionMatch(token?.sid, live.sessionId)) {
        isAuthenticated = false;
        staleSession = true;
        sessionReplaced = true;
      }
    } catch {
      // If the lookup blips, keep the cookie — APIs still re-check the user row.
    }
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
    if (sessionReplaced) url.searchParams.set("session", "1");
    else if (staleSession) url.searchParams.set("removed", "1");
    return finish(NextResponse.redirect(url));
  }

  if (isAuthenticated && isAuthPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return finish(NextResponse.redirect(url));
  }

  return finish(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|apple-icon).*)"],
};
