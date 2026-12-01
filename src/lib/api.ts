import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { verifyAccessToken } from "@/lib/access-token";
import { auth } from "@/lib/auth";
import { isSessionMatch } from "@/lib/user-exists";
import { assertSameOrigin } from "@/lib/security";

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, { status: 200, ...init });
}

export function jsonCreated<T>(data: T) {
  return NextResponse.json(data, { status: 201 });
}

export function jsonError(
  message: string,
  status = 400,
  extra?: Record<string, unknown>
) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  sessionId: string;
};

async function userFromId(id: string, sessionId?: string): Promise<SessionUser | null> {
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      image: users.image,
      sessionId: users.sessionId,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  if (!user) return null;
  if (sessionId && !isSessionMatch(sessionId, user.sessionId)) return null;
  return user;
}

export async function getSessionUser(request?: Request) {
  if (request) {
    const header = request.headers.get("authorization");
    const bearer = header?.startsWith("Bearer ") ? header.slice(7) : null;
    if (bearer) {
      try {
        const payload = await verifyAccessToken(bearer);
        const user = await userFromId(payload.userId, payload.sessionId);
        if (user) return user;
        return null;
      } catch {
        // Invalid/expired bearer — try the cookie session
      }
    }
  }

  const session = await auth();
  if (!session?.user?.id) return null;
  return userFromId(session.user.id, session.sessionId);
}

export async function requireSessionUser(request?: Request) {
  const user = await getSessionUser(request);
  if (!user) {
    throw new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return user;
}

export function withOriginGuard(request: Request) {
  return assertSameOrigin(request);
}
