import { requestLocation } from "@/lib/request-location";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userPreferences, users } from "@/db/schema";
import { ensureDefaultCategories } from "@/lib/categories";
import { sendVerificationOtpEmail } from "@/lib/email";
import { createOtp } from "@/lib/otp";
import { checkRateLimit } from "@/lib/rate-limit";
import { assertEmailNotBlocked } from "@/lib/account";
import { jsonCreated, jsonError, withOriginGuard } from "@/lib/api";
import { registerSchema } from "@/lib/validations/auth";
import { getClientIp } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;

    const ip = getClientIp(request);
    const ipRate = await checkRateLimit(`register-ip:${ip}`, 8, 60 * 60 * 1000);
    if (!ipRate.allowed) {
      return jsonError(
        `Too many registration attempts. Try again in ${ipRate.retryAfterSec}s.`,
        429
      );
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message || "Invalid input",
        400,
        { issues: parsed.error.flatten() }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const rate = await checkRateLimit(`register:${email}`, 5, 60 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError(
        `Too many registration attempts. Try again in ${rate.retryAfterSec}s.`,
        429
      );
    }

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      return jsonError("An account with this email already exists", 409);
    }

    await assertEmailNotBlocked(email, "This email can't be used to create an account.");

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const [user] = await db
      .insert(users)
      .values({
        name: parsed.data.name.trim(),
        email,
        passwordHash,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
      });

    await db.insert(userPreferences).values({ userId: user.id });
    await ensureDefaultCategories(user.id);

    const otp = await createOtp(email, "email_verification");
    await sendVerificationOtpEmail(email, user.name, otp, requestLocation(request));

    return jsonCreated({
      message:
        "Account created. Please verify your email with the OTP we sent.",
      email: user.email,
    });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[register]", error);
    return jsonError("Unable to create account. Please try again.", 500);
  }
}
