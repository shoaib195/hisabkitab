import { SignJWT, jwtVerify } from "jose";

const ACCESS_TTL = "15m";

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is not configured");
  }
  return new TextEncoder().encode(secret);
}

export async function signAccessToken(params: {
  userId: string;
  email: string;
  name: string;
  sessionId: string;
}) {
  return new SignJWT({
    email: params.email,
    name: params.name,
    sid: params.sessionId,
    typ: "access",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(params.userId)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TTL)
    .sign(getSecret());
}

export async function verifyAccessToken(token: string) {
  const { payload } = await jwtVerify(token, getSecret(), {
    algorithms: ["HS256"],
  });

  if (payload.typ !== "access" || !payload.sub || !payload.sid) {
    throw new Error("Invalid access token");
  }

  return {
    userId: payload.sub,
    email: String(payload.email ?? ""),
    name: String(payload.name ?? ""),
    sessionId: String(payload.sid),
  };
}

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
