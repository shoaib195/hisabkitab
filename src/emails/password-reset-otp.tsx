import { Heading, Text } from "@react-email/components";
import * as React from "react";
import { EmailLayout, OtpBox } from "./components/email-layout";

interface PasswordResetOtpEmailProps {
  name: string;
  otp: string;
}

export function PasswordResetOtpEmail({
  name,
  otp,
}: PasswordResetOtpEmailProps) {
  return (
    <EmailLayout preview={`Password reset code: ${otp}`}>
      <Heading style={heading}>Reset your password</Heading>
      <Text style={paragraph}>Hi {name},</Text>
      <Text style={paragraph}>
        We received a request to reset your Hisab Kitab password. Enter this
        code to continue:
      </Text>
      <OtpBox code={otp} />
      <Text style={muted}>
        If you didn&apos;t request a password reset, ignore this email. Your
        account remains secure.
      </Text>
    </EmailLayout>
  );
}

const heading = {
  color: "#1E1B2E",
  fontSize: "24px",
  fontWeight: 700,
  margin: "0 0 16px",
};

const paragraph = {
  color: "#3F3A52",
  fontSize: "15px",
  lineHeight: "24px",
  margin: "0 0 12px",
};

const muted = {
  color: "#6B6680",
  fontSize: "13px",
  lineHeight: "20px",
  margin: "0",
};

export default PasswordResetOtpEmail;
