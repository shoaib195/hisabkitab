import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";

const brand = {
  primary: "#7C3AED",
  primaryDark: "#6D28D9",
  bg: "#F7F5FF",
  card: "#FFFFFF",
  text: "#1E1B2E",
  muted: "#6B6680",
  border: "#E8E4F5",
};

interface EmailLayoutProps {
  preview: string;
  children: React.ReactNode;
}

export function EmailLayout({ preview, children }: EmailLayoutProps) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://hisabkitab.app";

  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.header}>
            <Text style={styles.logoMark}>HK</Text>
            <Text style={styles.logoText}>Hisab Kitab</Text>
          </Section>

          <Section style={styles.card}>{children}</Section>

          <Hr style={styles.hr} />

          <Section style={styles.footer}>
            <Text style={styles.footerText}>
              Hisab Kitab — Personal finance, simplified.
            </Text>
            <Text style={styles.footerMuted}>
              This email was sent by{" "}
              <Link href={appUrl} style={styles.link}>
                Hisab Kitab
              </Link>
              . If you didn&apos;t request this, you can safely ignore it.
            </Text>
            <Text style={styles.footerMuted}>
              © {new Date().getFullYear()} Hisab Kitab. All rights reserved.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export function OtpBox({ code }: { code: string }) {
  return (
    <Section style={styles.otpSection}>
      <Text style={styles.otpLabel}>Your verification code</Text>
      <Text style={styles.otpCode}>{code}</Text>
      <Text style={styles.otpExpiry}>Expires in 10 minutes</Text>
    </Section>
  );
}

export function CtaButton({ href, label }: { href: string; label: string }) {
  return (
    <Section style={{ textAlign: "center" as const, margin: "28px 0" }}>
      <Link href={href} style={styles.button}>
        {label}
      </Link>
    </Section>
  );
}

const styles = {
  body: {
    backgroundColor: brand.bg,
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    margin: 0,
    padding: "32px 16px",
  },
  container: {
    maxWidth: "560px",
    margin: "0 auto",
  },
  header: {
    textAlign: "center" as const,
    marginBottom: "24px",
  },
  logoMark: {
    display: "inline-block",
    backgroundColor: brand.primary,
    color: "#FFFFFF",
    fontSize: "14px",
    fontWeight: 700,
    letterSpacing: "0.5px",
    padding: "8px 12px",
    borderRadius: "12px",
    margin: "0 0 8px",
  },
  logoText: {
    color: brand.text,
    fontSize: "20px",
    fontWeight: 700,
    margin: "0",
  },
  card: {
    backgroundColor: brand.card,
    borderRadius: "20px",
    border: `1px solid ${brand.border}`,
    padding: "36px 32px",
    boxShadow: "0 8px 30px rgba(124, 58, 237, 0.08)",
  },
  hr: {
    borderColor: brand.border,
    margin: "28px 0 16px",
  },
  footer: {
    textAlign: "center" as const,
  },
  footerText: {
    color: brand.text,
    fontSize: "13px",
    fontWeight: 600,
    margin: "0 0 8px",
  },
  footerMuted: {
    color: brand.muted,
    fontSize: "12px",
    lineHeight: "18px",
    margin: "0 0 4px",
  },
  link: {
    color: brand.primary,
    textDecoration: "underline",
  },
  otpSection: {
    backgroundColor: brand.bg,
    borderRadius: "16px",
    padding: "24px",
    textAlign: "center" as const,
    margin: "24px 0",
    border: `1px solid ${brand.border}`,
  },
  otpLabel: {
    color: brand.muted,
    fontSize: "13px",
    margin: "0 0 8px",
    textTransform: "uppercase" as const,
    letterSpacing: "1px",
  },
  otpCode: {
    color: brand.primaryDark,
    fontSize: "36px",
    fontWeight: 700,
    letterSpacing: "10px",
    margin: "0 0 8px",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
  otpExpiry: {
    color: brand.muted,
    fontSize: "12px",
    margin: 0,
  },
  button: {
    backgroundColor: brand.primary,
    color: "#FFFFFF",
    borderRadius: "12px",
    display: "inline-block",
    fontSize: "15px",
    fontWeight: 600,
    padding: "14px 28px",
    textDecoration: "none",
  },
};

// Silence unused Img import warning if tree-shaken differently
void Img;
