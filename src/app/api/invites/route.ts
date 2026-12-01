import {
  jsonCreated,
  jsonError,
  jsonOk,
  requireSessionUser,
  withOriginGuard,
} from "@/lib/api";
import { requireOwnedBook } from "@/lib/books";
import { listBookSharing, sendBookInvite } from "@/lib/invites";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";
import { inviteSchema } from "@/lib/validations/invite";

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);
    const bookId = new URL(request.url).searchParams.get("bookId");
    if (!bookId) return jsonError("bookId is required");
    await requireOwnedBook(user.id, bookId);
    const data = await listBookSharing(user.id, bookId);
    return jsonOk(data);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[invites:GET]", error);
    return jsonError("Failed to load invites", 500);
  }
}

export async function POST(request: Request) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const user = await requireSessionUser(request);

    const ip = getClientIp(request);
    const rate = await checkRateLimit(`invite:${user.id}:${ip}`, 12, 60 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError(`Too many invites. Try again in ${rate.retryAfterSec}s.`, 429);
    }

    const body = await request.json();
    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid input");
    }

    const book = await requireOwnedBook(user.id, parsed.data.bookId);
    const result = await sendBookInvite(user, book, parsed.data);
    return jsonCreated(result);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[invites:POST]", error);
    return jsonError("Couldn't send the invite. Please try again.", 500);
  }
}
