import { Heading, Text } from "@react-email/components";
import * as React from "react";
import { CtaButton, EmailLayout } from "./components/email-layout";

interface SecurityAlertEmailProps {
  name: string;
  title: string;
  message: string;
}

export function SecurityAlertEmail({
  name,
  title,
  message,
}: SecurityAlertEmailProps) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://hisabkitab.app";

  return (
    <EmailLayout preview={`Security alert: ${title}`}>
      <Heading style={heading}>{title}</Heading>
      <Text style={paragraph}>Hi {name},</Text>
      <Text style={paragraph}>{message}</Text>
      <CtaButton href={`${appUrl}/settings`} label="Review Account Security" />
      <Text style={muted}>
        This is an automated security notification from Hisab Kitab. If this
        activity looks unfamiliar, change your password right away.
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

export default SecurityAlertEmail;
