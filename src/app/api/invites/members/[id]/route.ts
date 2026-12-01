import { jsonError, jsonOk, requireSessionUser, withOriginGuard } from "@/lib/api";
import { removeBookMember, updateMemberAccess } from "@/lib/invites";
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
    const result = await updateMemberAccess(user.id, id, parsed.data);
    return jsonOk(result);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[invites:member:PATCH]", error);
    return jsonError("Couldn't update this person's access", 500);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const user = await requireSessionUser(request);
    const { id } = await params;
    await removeBookMember(user.id, id);
    return jsonOk({ id });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[invites:member:DELETE]", error);
    return jsonError("Couldn't remove this person", 500);
  }
}
