import {
  Body,
  Column,
  Container,
  Head,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";

export const EMAIL_LOGO_CID = "hisabkitab-logo";

export const brand = {
  navy: "#0b1b33",
  navyMid: "#12305a",
  emerald: "#047857",
  emeraldBright: "#34d399",
  gold: "#f5b83d",
  bg: "#f5f7fa",
  card: "#FFFFFF",
  text: "#0b1628",
  muted: "#556275",
  border: "#e2e8f0",
};

export function BrandLockup({ onNavy = false }: { onNavy?: boolean }) {
  const appName = process.env.NEXT_PUBLIC_APP_NAME || "Hisab Kitab";
  return (
    <Row>
      <Column style={{ width: 44, verticalAlign: "middle" }}>
        <Img
          src={`cid:${EMAIL_LOGO_CID}`}
          width="40"
          height="40"
          alt={appName}
          style={styles.logoImg}
        />
      </Column>
      <Column style={{ verticalAlign: "middle", paddingLeft: 12 }}>
        <Text style={{ ...styles.logoText, color: onNavy ? "#ffffff" : brand.text }}>
          {appName}
        </Text>
        <Text style={{ ...styles.logoTag, color: onNavy ? "#8fa0b8" : brand.muted }}>
          Personal finance, simplified.
        </Text>
      </Column>
    </Row>
  );
}

interface EmailLayoutProps {
  preview: string;
  children: React.ReactNode;
}

export function EmailLayout({ preview, children }: EmailLayoutProps) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://hisabkitab.app";
  const appName = process.env.NEXT_PUBLIC_APP_NAME || "Hisab Kitab";

  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.header}>
            <BrandLockup onNavy />
          </Section>

          <Section style={styles.card}>{children}</Section>

          <Section style={styles.footer}>
            <Text style={styles.footerText}>{appName} — Personal finance, simplified.</Text>
            <Text style={styles.footerMuted}>
              This email was sent by{" "}
              <Link href={appUrl} style={styles.link}>
                {appName}
              </Link>
              . If you didn&apos;t request this, you can safely ignore it.
            </Text>
            <Text style={styles.footerMuted}>
              © {new Date().getFullYear()} {appName}. All rights reserved.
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
    <Section style={{ textAlign: "center" as const, margin: "28px 0 8px" }}>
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
    backgroundColor: brand.navy,
    backgroundImage: `linear-gradient(135deg, ${brand.navy} 0%, ${brand.navyMid} 55%, #0f4c5c 100%)`,
    borderRadius: "20px 20px 0 0",
    padding: "28px 32px 24px",
  },
  logoImg: {
    display: "block",
    borderRadius: "10px",
    border: "1px solid rgba(255,255,255,0.12)",
  },
  logoText: {
    fontSize: "20px",
    fontWeight: 800,
    letterSpacing: "-0.03em",
    margin: "0 0 2px",
    lineHeight: "1.2",
  },
  logoTag: {
    fontSize: "12px",
    fontWeight: 500,
    margin: 0,
    lineHeight: "1.3",
  },
  card: {
    backgroundColor: brand.card,
    borderRadius: "0 0 20px 20px",
    border: `1px solid ${brand.border}`,
    borderTop: "none",
    padding: "36px 32px",
  },
  hr: {
    borderColor: brand.border,
    margin: "28px 0 16px",
  },
  footer: {
    textAlign: "center" as const,
    padding: "24px 12px 8px",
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
    color: brand.emerald,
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
    color: brand.navy,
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
    backgroundColor: brand.emerald,
    color: "#FFFFFF",
    borderRadius: "14px",
    display: "inline-block",
    fontSize: "15px",
    fontWeight: 700,
    padding: "14px 28px",
    textDecoration: "none",
  },
};

void Hr;
