import bcrypt from "bcryptjs";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { otps } from "@/db/schema";

const OTP_EXPIRY_MINUTES = 10;
const MAX_ATTEMPTS = 5;

export function generateOtpCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function createOtp(
  email: string,
  purpose: "email_verification" | "password_reset"
): Promise<string> {
  const code = generateOtpCode();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Invalidate previous unused OTPs for same email/purpose
  await db
    .update(otps)
    .set({ consumedAt: new Date() })
    .where(
      and(
        eq(otps.email, email.toLowerCase()),
        eq(otps.purpose, purpose),
        isNull(otps.consumedAt)
      )
    );

  await db.insert(otps).values({
    email: email.toLowerCase(),
    codeHash,
    purpose,
    expiresAt,
    maxAttempts: MAX_ATTEMPTS,
  });

  return code;
}

export type VerifyOtpResult =
  | { success: true }
  | { success: false; error: string };

export async function verifyOtp(
  email: string,
  code: string,
  purpose: "email_verification" | "password_reset",
  consume = true
): Promise<VerifyOtpResult> {
  const [record] = await db
    .select()
    .from(otps)
    .where(
      and(
        eq(otps.email, email.toLowerCase()),
        eq(otps.purpose, purpose),
        isNull(otps.consumedAt),
        gt(otps.expiresAt, new Date())
      )
    )
    .limit(1);

  if (!record) {
    return { success: false, error: "OTP expired or not found. Request a new one." };
  }

  if (record.attempts >= record.maxAttempts) {
    await db
      .update(otps)
      .set({ consumedAt: new Date() })
      .where(eq(otps.id, record.id));
    return {
      success: false,
      error: "Too many incorrect attempts. Please request a new OTP.",
    };
  }

  const valid = await bcrypt.compare(code, record.codeHash);

  if (!valid) {
    await db
      .update(otps)
      .set({ attempts: record.attempts + 1 })
      .where(eq(otps.id, record.id));

    const remaining = record.maxAttempts - record.attempts - 1;
    return {
      success: false,
      error:
        remaining > 0
          ? `Invalid OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "Too many incorrect attempts. Please request a new OTP.",
    };
  }

  if (consume) {
    await db
      .update(otps)
      .set({ consumedAt: new Date() })
      .where(eq(otps.id, record.id));
  }

  return { success: true };
}

export { OTP_EXPIRY_MINUTES };
