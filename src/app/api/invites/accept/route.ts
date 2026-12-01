import { jsonError, jsonOk, getSessionUser, withOriginGuard } from "@/lib/api";
import { acceptInvite } from "@/lib/invites";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";
import { acceptInviteSchema } from "@/lib/validations/invite";

export async function POST(request: Request) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;

    const ip = getClientIp(request);
    const rate = await checkRateLimit(`invite-accept:${ip}`, 10, 60 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError(`Too many attempts. Try again in ${rate.retryAfterSec}s.`, 429);
    }

    const body = await request.json();
    const parsed = acceptInviteSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid input");
    }

    const session = await getSessionUser(request);
    const result = await acceptInvite(parsed.data.token, {
      password: parsed.data.password,
      sessionUserId: session?.id,
    });
    return jsonOk({
      message: result.created ? "Account created. You can sign in now." : "You've joined the book.",
      email: result.email,
      created: result.created,
    });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[invites:accept]", error);
    return jsonError("Couldn't accept this invite", 500);
  }
}
