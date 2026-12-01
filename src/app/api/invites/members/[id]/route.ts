import { jsonError, jsonOk, requireSessionUser, withOriginGuard } from "@/lib/api";
import { removeBookMember } from "@/lib/invites";

type Params = { params: Promise<{ id: string }> };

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
