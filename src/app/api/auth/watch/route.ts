import { jsonError, jsonOk, requireSessionUser } from "@/lib/api";
import { userAccountExists } from "@/lib/account";
import { waitForUserRevoked } from "@/lib/auth-events";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);
    const wait = new URL(request.url).searchParams.get("wait") === "1";

    if (wait && !request.signal.aborted) {
      await waitForUserRevoked(user.id, 4_000);
    }

    if (!(await userAccountExists(user.id))) {
      return jsonError("Unauthorized", 401, { code: "ACCOUNT_DELETED" });
    }

    return jsonOk(
      { ok: true },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[auth:watch]", error);
    return jsonError("Unable to watch session", 500);
  }
}
