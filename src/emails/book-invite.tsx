import { Heading, Text } from "@react-email/components";
import * as React from "react";
import { CtaButton, EmailLayout } from "./components/email-layout";

export function BookInviteEmail({
  inviteeName,
  inviterName,
  bookName,
  acceptUrl,
}: {
  inviteeName: string;
  inviterName: string;
  bookName: string;
  acceptUrl: string;
}) {
  return (
    <EmailLayout preview={`${inviterName} invited you to ${bookName} on Hisab Kitab`}>
      <Heading style={heading}>You're invited, {inviteeName}</Heading>
      <Text style={paragraph}>
        {inviterName} wants you to share the <strong>{bookName}</strong> ledger on Hisab Kitab.
        You'll see the same income, expenses and credits — nothing else.
      </Text>
      <CtaButton href={acceptUrl} label="Accept invite" />
      <Text style={muted}>
        The link expires in 7 days. If you weren't expecting this, you can ignore the email.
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
  color: "#3F3B52",
  fontSize: "15px",
  lineHeight: "24px",
  margin: "0 0 16px",
};

const muted = {
  color: "#6B6680",
  fontSize: "13px",
  lineHeight: "20px",
  margin: "16px 0 0",
};
