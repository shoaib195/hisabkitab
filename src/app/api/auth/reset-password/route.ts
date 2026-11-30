import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  sendPasswordChangedEmail,
  sendSecurityAlertEmail,
} from "@/lib/email";
import { createNotification } from "@/lib/notifications";
import { verifyOtp } from "@/lib/otp";
import { checkRateLimit } from "@/lib/rate-limit";
import { jsonError, jsonOk } from "@/lib/api";
import { resetPasswordSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid input");
    }

    const email = parsed.data.email.toLowerCase();
    const rate = await checkRateLimit(`reset:${email}`, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError(
        `Too many attempts. Try again in ${rate.retryAfterSec}s.`,
        429
      );
    }

    const otpResult = await verifyOtp(
      email,
      parsed.data.otp,
      "password_reset"
    );

    if (!otpResult.success) {
      return jsonError(otpResult.error);
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      return jsonError("Account not found", 404);
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    await db
      .update(users)
      .set({
        passwordHash,
        updatedAt: new Date(),
        emailVerified: user.emailVerified ?? new Date(),
      })
      .where(eq(users.id, user.id));

    await createNotification({
      userId: user.id,
      title: "Password changed",
      message: "Your password was updated successfully.",
      type: "security",
    });

    try {
      await sendPasswordChangedEmail(email, user.name);
      await sendSecurityAlertEmail(
        email,
        user.name,
        "Password changed",
        "Your Hisab Kitab account password was recently changed. If this wasn't you, reset your password immediately."
      );
    } catch (e) {
      console.error("[reset-password] email failed", e);
    }

    return jsonOk({ message: "Password updated successfully" });
  } catch (error) {
    console.error("[reset-password]", error);
    return jsonError("Unable to reset password. Please try again.", 500);
  }
}
