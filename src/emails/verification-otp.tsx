import { Heading, Text } from "@react-email/components";
import * as React from "react";
import { EmailLayout, OtpBox } from "./components/email-layout";

interface VerificationOtpEmailProps {
  name: string;
  otp: string;
}

export function VerificationOtpEmail({ name, otp }: VerificationOtpEmailProps) {
  return (
    <EmailLayout preview={`Your Hisab Kitab verification code is ${otp}`}>
      <Heading style={heading}>Verify your email</Heading>
      <Text style={paragraph}>Hi {name},</Text>
      <Text style={paragraph}>
        Use the code below to verify your email address and activate your Hisab
        Kitab account.
      </Text>
      <OtpBox code={otp} />
      <Text style={muted}>
        For your security, never share this code with anyone. Hisab Kitab will
        never ask for your password or OTP over the phone.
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

export default VerificationOtpEmail;
