import { jsonError, jsonOk, requireSessionUser, withOriginGuard } from "@/lib/api";
import { resendInvite, revokeInvite } from "@/lib/invites";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const user = await requireSessionUser(request);
    const { id } = await params;
    const result = await resendInvite(user, id);
    return jsonOk(result);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[invites:resend]", error);
    return jsonError("Couldn't resend the invite", 500);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const user = await requireSessionUser(request);
    const { id } = await params;
    await revokeInvite(user.id, id);
    return jsonOk({ id });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[invites:DELETE]", error);
    return jsonError("Couldn't cancel the invite", 500);
  }
}
