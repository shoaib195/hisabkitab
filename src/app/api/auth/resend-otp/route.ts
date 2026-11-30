import { requestLocation } from "@/lib/request-location";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  sendPasswordResetOtpEmail,
  sendVerificationOtpEmail,
} from "@/lib/email";
import { createOtp } from "@/lib/otp";
import { checkRateLimit } from "@/lib/rate-limit";
import { jsonError, jsonOk } from "@/lib/api";

const schema = z.object({
  email: z.string().email(),
  purpose: z.enum(["email_verification", "password_reset"]),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return jsonError("Invalid request");
    }

    const email = parsed.data.email.toLowerCase();
    const rate = await checkRateLimit(`resend:${email}`, 3, 10 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError(
        `Please wait ${rate.retryAfterSec}s before requesting another code.`,
        429
      );
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      return jsonOk({ message: "If an account exists, a new code was sent." });
    }

    const otp = await createOtp(email, parsed.data.purpose);

    if (parsed.data.purpose === "email_verification") {
      await sendVerificationOtpEmail(email, user.name, otp, requestLocation(request));
    } else {
      await sendPasswordResetOtpEmail(email, user.name, otp, requestLocation(request));
    }

    return jsonOk({ message: "A new code has been sent to your email." });
  } catch (error) {
    console.error("[resend-otp]", error);
    return jsonError("Unable to resend code. Please try again.", 500);
  }
}
