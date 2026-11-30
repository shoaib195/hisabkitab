import { jsonError, jsonOk, requireSessionUser } from "@/lib/api";
import { ensureDefaultCategories, getUserCategories } from "@/lib/categories";

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);
    await ensureDefaultCategories(user.id);

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") as "income" | "expense" | null;

    const data = await getUserCategories(
      user.id,
      type === "income" || type === "expense" ? type : undefined
    );

    return jsonOk({ data });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[categories]", error);
    return jsonError("Failed to load categories", 500);
  }
}
