import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";

/**
 * Minimal, transactional OTP email (Vercel-style):
 * plain white page, logo, one sentence of context, the code in large bold
 * spaced digits, and an expiry note. The code also sits in the subject and
 * preview so Gmail can show its native "Copy code" card.
 */
export function OtpEmail({
  preview,
  name,
  code,
  action,
  location,
  expiresInMinutes,
}: {
  preview: string;
  name?: string;
  code: string;
  /** e.g. "verify your email address" */
  action: string;
  /** e.g. "Karachi, Pakistan" — omitted when unknown */
  location?: string;
  expiresInMinutes: number;
}) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          {/* Logo */}
          <Section style={styles.logoRow}>
            <table role="presentation" cellPadding={0} cellSpacing={0}>
              <tbody>
                <tr>
                  <td style={styles.logoMark}>
                    <span style={styles.bar1} />
                    <span style={styles.bar2} />
                    <span style={styles.bar3} />
                  </td>
                  <td style={styles.logoText}>Hisab Kitab</td>
                </tr>
              </tbody>
            </table>
          </Section>

          {name ? <Text style={styles.text}>Hi {name},</Text> : null}

          <Text style={styles.text}>
            We received a request
            {location ? (
              <>
                {" "}from <strong style={styles.strong}>{location}</strong>
              </>
            ) : null}{" "}
            to <strong style={styles.strong}>{action}</strong> on your Hisab Kitab account. Use this code:
          </Text>

          <Text style={styles.code}>{code}</Text>

          <Text style={styles.text}>
            This code expires in {expiresInMinutes} minutes. If you did not request it, you can safely ignore this
            email.
          </Text>

          <Hr style={styles.hr} />

          <Text style={styles.footer}>
            Never share this code with anyone. Hisab Kitab will never ask for your code or password by phone or
            message.
          </Text>
          <Text style={styles.footer}>© {new Date().getFullYear()} Hisab Kitab</Text>
        </Container>
      </Body>
    </Html>
  );
}

const font =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';

const bar = {
  display: "inline-block",
  width: "5px",
  borderRadius: "2px",
  marginRight: "2px",
  verticalAlign: "bottom",
};

const styles = {
  body: {
    backgroundColor: "#ffffff",
    fontFamily: font,
    margin: 0,
    padding: "40px 16px",
  },
  container: {
    maxWidth: "520px",
    margin: "0 auto",
  },
  logoRow: {
    marginBottom: "32px",
  },
  logoMark: {
    width: "32px",
    height: "32px",
    backgroundColor: "#0b1b33",
    borderRadius: "8px",
    textAlign: "center" as const,
    verticalAlign: "middle",
    lineHeight: "0",
    padding: "7px 0 0",
  },
  bar1: { ...bar, height: "8px", backgroundColor: "#34d399", opacity: 0.6 },
  bar2: { ...bar, height: "12px", backgroundColor: "#34d399" },
  bar3: { ...bar, height: "17px", backgroundColor: "#f5b83d", marginRight: 0 },
  logoText: {
    paddingLeft: "10px",
    fontSize: "18px",
    fontWeight: 700,
    color: "#0b1628",
    verticalAlign: "middle",
  },
  text: {
    color: "#1f2937",
    fontSize: "14px",
    lineHeight: "22px",
    margin: "0 0 16px",
  },
  strong: {
    color: "#0b1628",
    fontWeight: 700,
  },
  code: {
    color: "#0b1628",
    fontSize: "24px",
    fontWeight: 700,
    letterSpacing: "4px",
    lineHeight: "32px",
    margin: "8px 0 24px",
    fontFamily: font,
  },
  hr: {
    borderColor: "#e5e7eb",
    margin: "32px 0 16px",
  },
  footer: {
    color: "#6b7280",
    fontSize: "12px",
    lineHeight: "18px",
    margin: "0 0 6px",
  },
};
