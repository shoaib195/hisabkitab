import * as React from "react";
import { OtpEmail } from "./components/otp-email";

interface PasswordResetOtpEmailProps {
  name: string;
  otp: string;
  location?: string;
  expiresInMinutes?: number;
}

export function PasswordResetOtpEmail({ name, otp, location, expiresInMinutes = 10 }: PasswordResetOtpEmailProps) {
  return (
    <OtpEmail
      preview={`Your Hisab Kitab password reset code: ${otp}`}
      name={name}
      code={otp}
      action="reset your password"
      location={location}
      expiresInMinutes={expiresInMinutes}
    />
  );
}

PasswordResetOtpEmail.PreviewProps = {
  name: "Ayesha",
  otp: "319384",
  location: "Karachi, Pakistan",
} satisfies PasswordResetOtpEmailProps;

export default PasswordResetOtpEmail;
