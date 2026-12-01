import { existsSync } from "fs";
import path from "path";
import { render } from "@react-email/components";
import nodemailer from "nodemailer";
import { EMAIL_LOGO_CID } from "@/emails/components/email-layout";
import { WelcomeEmail } from "@/emails/welcome";
import { VerificationOtpEmail } from "@/emails/verification-otp";
import { PasswordResetOtpEmail } from "@/emails/password-reset-otp";
import { OTP_EXPIRY_MINUTES } from "@/lib/otp";
import { PasswordChangedEmail } from "@/emails/password-changed";
import { SecurityAlertEmail } from "@/emails/security-alert";
import { BookInviteEmail } from "@/emails/book-invite";

export class EmailSendError extends Error {
  statusCode?: number;
  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = "EmailSendError";
    this.statusCode = statusCode;
  }
}

let transporter: nodemailer.Transporter | null = null;

function smtpAuth() {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.replace(/\s/g, "");
  if (!user || !pass) {
    throw new EmailSendError(
      "SMTP is not configured. Add SMTP_USER and SMTP_PASS (Gmail App Password) to .env.local."
    );
  }
  return { user, pass };
}

function getTransporter() {
  if (transporter) return transporter;
  const { user, pass } = smtpAuth();
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  return transporter;
}

function fromAddress() {
  const { user } = smtpAuth();
  const from = process.env.EMAIL_FROM?.trim();
  if (from && !/resend\.dev|your-gmail@gmail\.com/i.test(from)) return from;
  const appName = process.env.NEXT_PUBLIC_APP_NAME || "Hisab Kitab";
  return `${appName} <${user}>`;
}

export function appBaseUrl() {
  const url =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.AUTH_URL ||
    (process.env.NODE_ENV === "production" ? "https://hisabkitab.app" : "http://localhost:3000");
  return url.replace(/\/$/, "");
}

function logoAttachment() {
  const file = path.join(process.cwd(), "src", "emails", "assets", "logo.png");
  if (!existsSync(file)) return [];
  return [
    {
      filename: "hisabkitab-logo.png",
      path: file,
      cid: EMAIL_LOGO_CID,
      contentType: "image/png",
      contentDisposition: "inline" as const,
    },
  ];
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
  try {
    const info = await getTransporter().sendMail({
      from: fromAddress(),
      to,
      subject,
      html,
      attachments: logoAttachment(),
    });
    return { id: info.messageId };
  } catch (error) {
    if (error instanceof EmailSendError) throw error;
    console.error("[email] send failed", error);
    throw new EmailSendError(error instanceof Error ? error.message : "Failed to send email");
  }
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
