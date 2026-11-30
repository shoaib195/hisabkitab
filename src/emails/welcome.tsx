import { Heading, Text } from "@react-email/components";
import * as React from "react";
import { CtaButton, EmailLayout } from "./components/email-layout";

interface WelcomeEmailProps {
  name: string;
}

export function WelcomeEmail({ name }: WelcomeEmailProps) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://hisabkitab.app";

  return (
    <EmailLayout preview={`Welcome to Hisab Kitab, ${name}`}>
      <Heading style={heading}>Welcome aboard, {name}</Heading>
      <Text style={paragraph}>
        Your Hisab Kitab account is ready. Track income, manage expenses, and
        understand your finances with clarity — every day.
      </Text>
      <Text style={paragraph}>
        Start by adding your first transaction, or explore the dashboard to see
        how your money moves.
      </Text>
      <CtaButton href={`${appUrl}/dashboard`} label="Open Dashboard" />
      <Text style={muted}>
        Tip: Set your preferred currency in Settings so every amount displays
        the way you expect.
      </Text>
    </EmailLayout>
  );
}

const heading = {
  color: "#1E1B2E",
  fontSize: "24px",
  fontWeight: 700,
  margin: "0 0 16px",
  lineHeight: "1.3",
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

export default WelcomeEmail;
