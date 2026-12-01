import { Heading, Text } from "@react-email/components";
import * as React from "react";
import { brand, CtaButton, EmailLayout } from "./components/email-layout";

export const INVITE_TTL_DAYS = 3;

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
      <Heading style={heading}>You&apos;re invited, {inviteeName}</Heading>
      <Text style={paragraph}>
        <strong style={strong}>{inviterName}</strong> wants you to share the{" "}
        <strong style={strong}>{bookName}</strong> ledger on Hisab Kitab.
      </Text>
      <Text style={paragraph}>
        You&apos;ll see the same income, expenses and credits for this book only — nothing else.
      </Text>
      <CtaButton href={acceptUrl} label="Accept invite" />
      <Text style={muted}>
        This invite expires in {INVITE_TTL_DAYS} days. If you weren&apos;t expecting this, you can
        ignore the email.
      </Text>
    </EmailLayout>
  );
}

const heading = {
  color: brand.text,
  fontSize: "24px",
  fontWeight: 800,
  letterSpacing: "-0.03em",
  margin: "0 0 16px",
  lineHeight: "1.3",
};

const paragraph = {
  color: "#334155",
  fontSize: "15px",
  lineHeight: "24px",
  margin: "0 0 12px",
};

const strong = {
  color: brand.text,
  fontWeight: 700,
};

const muted = {
  color: brand.muted,
  fontSize: "13px",
  lineHeight: "20px",
  margin: "16px 0 0",
};
