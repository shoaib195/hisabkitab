import { requestLocation } from "@/lib/request-location";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { sendPasswordResetOtpEmail } from "@/lib/email";
import { createOtp } from "@/lib/otp";
import { checkRateLimit } from "@/lib/rate-limit";
import { jsonError, jsonOk } from "@/lib/api";
import { forgotPasswordSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid email");
    }

    const email = parsed.data.email.toLowerCase();
    const rate = await checkRateLimit(`forgot:${email}`, 3, 15 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError(
        `Too many requests. Try again in ${rate.retryAfterSec}s.`,
        429
      );
    }

    const [user] = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      return jsonError("No account found with this email.", 404);
    }

    const otp = await createOtp(email, "password_reset");
    await sendPasswordResetOtpEmail(email, user.name, otp, requestLocation(request));

    return jsonOk({
      message: "A reset code has been sent to your email.",
      email,
    });
  } catch (error) {
    console.error("[forgot-password]", error);
    return jsonError("Unable to process request. Please try again.", 500);
  }
}
