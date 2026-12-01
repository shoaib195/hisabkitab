import { render } from "@react-email/components";
import { Resend } from "resend";
import { WelcomeEmail } from "@/emails/welcome";
import { VerificationOtpEmail } from "@/emails/verification-otp";
import { PasswordResetOtpEmail } from "@/emails/password-reset-otp";
import { OTP_EXPIRY_MINUTES } from "@/lib/otp";
import { PasswordChangedEmail } from "@/emails/password-changed";
import { SecurityAlertEmail } from "@/emails/security-alert";
import { BookInviteEmail } from "@/emails/book-invite";

function getResend() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured");
  }
  return new Resend(apiKey);
}

export class EmailSendError extends Error {
  statusCode?: number;
  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = "EmailSendError";
    this.statusCode = statusCode;
  }

  get isTestModeRecipient() {
    return /only send testing emails/i.test(this.message);
  }
}

function fromAddress() {
  return (
    process.env.EMAIL_FROM ||
    "Hisab Kitab <onboarding@resend.dev>"
  );
}

export function appBaseUrl() {
  const url =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.AUTH_URL ||
    (process.env.NODE_ENV === "production" ? "https://hisabkitab.app" : "http://localhost:3000");
  return url.replace(/\/$/, "");
}

async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  // In development without Resend key, log OTP emails instead of failing hard
  if (!process.env.RESEND_API_KEY) {
    console.warn("[email:dev] RESEND_API_KEY missing — email logged only");
    console.info(`[email:dev] To: ${to} | Subject: ${subject}`);
    console.info(html.slice(0, 500));
    return { id: "dev-log" };
  }

  const resend = getResend();
  const { data, error } = await resend.emails.send({
    from: fromAddress(),
    to,
    subject,
    html,
  });

  if (error) {
    console.error("[email] send failed", error);
    throw new EmailSendError(error.message || "Failed to send email", error.statusCode ?? undefined);
  }

  return data;
}

export async function sendWelcomeEmail(to: string, name: string) {
  const html = await render(WelcomeEmail({ name }));
  return sendEmail({
    to,
    subject: "Welcome to Hisab Kitab",
    html,
  });
}

// Subject format "Your … code: 123456" lets Gmail show its native "Copy code" card.
export async function sendVerificationOtpEmail(
  to: string,
  name: string,
  otp: string,
  location?: string
) {
  const html = await render(
    VerificationOtpEmail({ name, otp, location, expiresInMinutes: OTP_EXPIRY_MINUTES })
  );
  return sendEmail({
    to,
    subject: `Your Hisab Kitab verification code: ${otp}`,
    html,
  });
}

export async function sendPasswordResetOtpEmail(
  to: string,
  name: string,
  otp: string,
  location?: string
) {
  const html = await render(
    PasswordResetOtpEmail({ name, otp, location, expiresInMinutes: OTP_EXPIRY_MINUTES })
  );
  return sendEmail({
    to,
    subject: `Your Hisab Kitab security code: ${otp}`,
    html,
  });
}

export async function sendPasswordChangedEmail(to: string, name: string) {
  const html = await render(PasswordChangedEmail({ name }));
  return sendEmail({
    to,
    subject: "Your Hisab Kitab password was changed",
    html,
  });
}

export async function sendBookInviteEmail({
  to,
  inviteeName,
  inviterName,
  bookName,
  token,
}: {
  to: string;
  inviteeName: string;
  inviterName: string;
  bookName: string;
  token: string;
}) {
  const acceptUrl = `${appBaseUrl()}/invite/${token}`;
  const html = await render(
    BookInviteEmail({ inviteeName, inviterName, bookName, acceptUrl })
  );
  return sendEmail({
    to,
    subject: `${inviterName} invited you to ${bookName} on Hisab Kitab`,
    html,
  });
}

export async function sendSecurityAlertEmail(
  to: string,
  name: string,
  title: string,
  message: string
) {
  const html = await render(SecurityAlertEmail({ name, title, message }));
  return sendEmail({
    to,
    subject: `Security alert: ${title}`,
    html,
  });
}
