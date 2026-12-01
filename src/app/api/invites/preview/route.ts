import { jsonError, jsonOk } from "@/lib/api";
import { previewInvite } from "@/lib/invites";

export async function GET(request: Request) {
  try {
    const token = new URL(request.url).searchParams.get("token")?.trim();
    if (!token) return jsonError("Missing invite token");
    const data = await previewInvite(token);
    return jsonOk(data);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[invites:preview]", error);
    return jsonError("Couldn't load this invite", 500);
  }
}
