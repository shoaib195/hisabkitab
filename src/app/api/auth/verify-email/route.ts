import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { sendWelcomeEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";
import { verifyOtp } from "@/lib/otp";
import { checkRateLimit } from "@/lib/rate-limit";
import { jsonError, jsonOk } from "@/lib/api";
import { otpSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = otpSchema.safeParse({
      ...body,
      purpose: "email_verification",
    });

    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid input");
    }

    const email = parsed.data.email.toLowerCase();
    const rate = await checkRateLimit(`verify:${email}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError(
        `Too many attempts. Try again in ${rate.retryAfterSec}s.`,
        429
      );
    }

    const result = await verifyOtp(
      email,
      parsed.data.otp,
      "email_verification"
    );

    if (!result.success) {
      return jsonError(result.error, 400);
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      return jsonError("Account not found", 404);
    }

    if (user.emailVerified) {
      return jsonOk({ message: "Email already verified" });
    }

    await db
      .update(users)
      .set({ emailVerified: new Date(), updatedAt: new Date() })
      .where(eq(users.id, user.id));

    await createNotification({
      userId: user.id,
      title: "Email verified",
      message: "Your account is now active. Welcome to Hisab Kitab!",
      type: "success",
    });

    try {
      await sendWelcomeEmail(email, user.name);
    } catch (e) {
      console.error("[verify-email] welcome email failed", e);
    }

    return jsonOk({ message: "Email verified successfully" });
  } catch (error) {
    console.error("[verify-email]", error);
    return jsonError("Verification failed. Please try again.", 500);
  }
}
