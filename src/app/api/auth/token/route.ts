import { signAccessToken, ACCESS_TOKEN_TTL_SECONDS } from "@/lib/access-token";
import { jsonError, jsonOk, requireSessionUser } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);
    const accessToken = await signAccessToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      sessionId: user.sessionId,
    });

    return jsonOk({
      accessToken,
      tokenType: "Bearer",
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image ?? null,
      },
    });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[auth:token]", error);
    return jsonError("Unable to issue access token", 500);
  }
}
