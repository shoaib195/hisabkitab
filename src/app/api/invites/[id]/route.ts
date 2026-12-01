import { jsonError, jsonOk, requireSessionUser, withOriginGuard } from "@/lib/api";
import { resendInvite, revokeInvite, updateInviteAccess } from "@/lib/invites";
import { accessFlagsSchema } from "@/lib/validations/invite";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const user = await requireSessionUser(request);
    const { id } = await params;
    const body = await request.json();
    const parsed = accessFlagsSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Invalid access");
    const result = await updateInviteAccess(user.id, id, parsed.data);
    return jsonOk(result);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[invites:PATCH]", error);
    return jsonError("Couldn't update this invite", 500);
  }
}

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
