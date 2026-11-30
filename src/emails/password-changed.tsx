import { Heading, Text } from "@react-email/components";
import * as React from "react";
import { CtaButton, EmailLayout } from "./components/email-layout";

interface PasswordChangedEmailProps {
  name: string;
}

export function PasswordChangedEmail({ name }: PasswordChangedEmailProps) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://hisabkitab.app";

  return (
    <EmailLayout preview="Your Hisab Kitab password was changed">
      <Heading style={heading}>Password updated</Heading>
      <Text style={paragraph}>Hi {name},</Text>
      <Text style={paragraph}>
        Your Hisab Kitab password was changed successfully. You can now sign in
        with your new credentials.
      </Text>
      <CtaButton href={`${appUrl}/login`} label="Sign In" />
      <Text style={warning}>
        Didn&apos;t make this change? Reset your password immediately and
        contact support if you notice any unusual activity.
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

const warning = {
  color: "#B45309",
  fontSize: "13px",
  lineHeight: "20px",
  margin: "0",
  backgroundColor: "#FFFBEB",
  padding: "12px 14px",
  borderRadius: "12px",
};

export default PasswordChangedEmail;
