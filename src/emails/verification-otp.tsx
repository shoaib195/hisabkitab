import * as React from "react";
import { OtpEmail } from "./components/otp-email";

interface VerificationOtpEmailProps {
  name: string;
  otp: string;
  location?: string;
  expiresInMinutes?: number;
}

export function VerificationOtpEmail({ name, otp, location, expiresInMinutes = 10 }: VerificationOtpEmailProps) {
  return (
    <OtpEmail
      preview={`Your Hisab Kitab verification code: ${otp}`}
      name={name}
      code={otp}
      action="verify your email address"
      location={location}
      expiresInMinutes={expiresInMinutes}
    />
  );
}

VerificationOtpEmail.PreviewProps = {
  name: "Ayesha",
  otp: "319384",
  location: "Karachi, Pakistan",
} satisfies VerificationOtpEmailProps;

export default VerificationOtpEmail;
