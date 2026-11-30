"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, Mail, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { AuthCard, FieldError } from "@/components/auth/auth-card";
import { OtpInput } from "@/components/auth/otp-input";
import { useCountdown } from "@/components/auth/use-countdown";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

const RESEND_SECONDS = 60;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, f, msg } = useLanguage();
  const emailParam = (searchParams.get("email") ?? "").trim().toLowerCase();
  const justSent = searchParams.get("sent") === "1";

  const [email, setEmail] = React.useState(emailParam);
  const [otp, setOtp] = React.useState("");
  const [otpError, setOtpError] = React.useState("");
  const [verifying, setVerifying] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [verified, setVerified] = React.useState(false);
  const countdown = useCountdown(justSent ? RESEND_SECONDS : 0);

  const hasEmail = emailPattern.test(email);
  const needsEmailInput = !emailParam;

  const redirectTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    if (redirectTimer.current) clearTimeout(redirectTimer.current);
  }, []);

  const verify = async (code: string) => {
    if (verifying || verified) return;
    if (!hasEmail) return void toast.error(t.auth.enterEmailFirst);
    if (code.length !== 6) return void setOtpError(t.auth.enterCode);

    setVerifying(true);
    setOtpError("");
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = msg(data?.error);
        setOtpError(message);
        toast.error(message);
        setOtp("");
        setVerifying(false);
        return;
      }
      setVerified(true);
      setVerifying(false);
      toast.success(t.auth.verifiedTitle);
      redirectTimer.current = setTimeout(() => {
        router.push(`/login?verified=1&email=${encodeURIComponent(email)}`);
      }, 2000);
    } catch {
      toast.error(t.common.networkError);
      setVerifying(false);
    }
  };

  const resend = async () => {
    if (countdown.active || resending) return;
    if (!hasEmail) return void toast.error(t.auth.enterEmailFirst);
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "email_verification" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(msg(data?.error));
        if (res.status === 429) countdown.start(RESEND_SECONDS);
        return;
      }
      toast.success(msg(data?.message, t.auth.codeSent));
      setOtp("");
      setOtpError("");
      countdown.start(RESEND_SECONDS);
    } catch {
      toast.error(t.common.networkError);
    } finally {
      setResending(false);
    }
  };

  if (verified) {
    return (
      <AuthCard icon={CheckCircle2} iconTone="success" title={t.auth.verifiedTitle} description={t.auth.verifiedBody}>
        <Link href={`/login?verified=1&email=${encodeURIComponent(email)}`} className={cn(buttonVariants({ size: "lg" }), "w-full")}>
          {t.auth.continueSignIn}
          <ArrowRight className="flip-rtl" />
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={MailCheck}
      title={t.auth.verifyTitle}
      description={
        hasEmail ? (
          <>
            {f(t.auth.verifySent, { email: "\u0000" })
              .split("\u0000")
              .map((part, i, arr) => (
                <React.Fragment key={i}>
                  {part}
                  {i < arr.length - 1 && <span className="num font-semibold break-all text-foreground">{email}</span>}
                </React.Fragment>
              ))}
          </>
        ) : (
          t.auth.verifyNoEmail
        )
      }
      footer={
        <>
          {t.auth.wrongAccount}{" "}
          <Link href="/register" scroll={false} prefetch className="font-semibold text-primary underline-offset-4 hover:underline">
            {t.auth.startOver}
          </Link>{" "}
          {t.common.or}{" "}
          <Link href="/login" scroll={false} prefetch className="font-semibold text-primary underline-offset-4 hover:underline">
            {t.auth.signIn}
          </Link>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void verify(otp);
        }}
        className="space-y-6"
        noValidate
      >
        {needsEmailInput && (
          <Field label={t.auth.email} htmlFor="email">
            <div className="relative">
              <Mail className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-[18px] text-muted-foreground" aria-hidden />
              <Input
                id="email"
                type="email"
                dir="ltr"
                inputMode="email"
                autoComplete="email"
                placeholder={t.auth.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value.trim().toLowerCase())}
                className="ps-11 rtl:text-right"
                disabled={verifying}
              />
            </div>
          </Field>
        )}

        <div>
          <OtpInput
            value={otp}
            onChange={(v) => {
              setOtp(v);
              if (otpError) setOtpError("");
            }}
            onComplete={(code) => {
              if (hasEmail) void verify(code);
            }}
            disabled={verifying}
            invalid={!!otpError}
            autoFocus={!needsEmailInput}
          />
          <div className="text-center">
            <FieldError message={otpError} />
          </div>
        </div>

        <Button type="submit" size="lg" disabled={verifying || otp.length !== 6 || !hasEmail} className="w-full">
          {verifying ? <Loader2 className="animate-spin" /> : <MailCheck />}
          {verifying ? t.auth.verifying : t.auth.verifyBtn}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          {t.auth.noCode}{" "}
          {countdown.active ? (
            <span className="font-semibold text-foreground/80" aria-live="polite">
              {f(t.auth.resendIn, { s: countdown.seconds })}
            </span>
          ) : (
            <button
              type="button"
              onClick={resend}
              disabled={resending || !hasEmail}
              className="font-semibold text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resending ? t.auth.sending : t.auth.resend}
            </button>
          )}
        </p>
      </form>
    </AuthCard>
  );
}

export default function VerifyEmailPage() {
  return (
    <React.Suspense fallback={null}>
      <VerifyEmailForm />
    </React.Suspense>
  );
}
