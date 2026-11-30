"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, Loader2, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { AuthCard, FieldError } from "@/components/auth/auth-card";
import { OtpInput } from "@/components/auth/otp-input";
import { PasswordInput, PasswordRequirements } from "@/components/auth/password-input";
import { useCountdown } from "@/components/auth/use-countdown";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { resetPasswordSchema } from "@/lib/validations/auth";

type ResetInput = z.infer<typeof resetPasswordSchema>;
const RESEND_SECONDS = 60;

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const { t, f, msg } = useLanguage();
  const emailParam = (searchParams.get("email") ?? "").trim().toLowerCase();
  const justSent = searchParams.get("sent") === "1";
  const [submitting, setSubmitting] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [serverOtpError, setServerOtpError] = React.useState("");
  const countdown = useCountdown(justSent ? RESEND_SECONDS : 0);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<ResetInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: emailParam, otp: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const email = useWatch({ control, name: "email" }) ?? "";
  const password = useWatch({ control, name: "password" }) ?? "";
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? "");
  const needsEmailInput = !emailParam;
  const em = (m?: string) => (m ? msg(m, m) : undefined);

  const onSubmit = async (values: ResetInput) => {
    setSubmitting(true);
    setServerOtpError("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email.trim().toLowerCase(),
          otp: values.otp,
          password: values.password,
          confirmPassword: values.confirmPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const raw = data?.error || "Unable to reset password. Please try again.";
        toast.error(msg(raw));
        if (/code|otp|expired|invalid/i.test(raw)) setServerOtpError(msg(raw));
        setSubmitting(false);
        return;
      }
      toast.success(t.auth.resetDoneTitle);
      setDone(true);
      setSubmitting(false);
    } catch {
      toast.error(t.common.networkError);
      setSubmitting(false);
    }
  };

  const resend = async () => {
    if (countdown.active || resending) return;
    if (!emailValid) return void toast.error(t.auth.enterEmailFirst);
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), purpose: "password_reset" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(msg(data?.error));
        if (res.status === 429) countdown.start(RESEND_SECONDS);
        return;
      }
      toast.success(msg(data?.message, t.auth.codeSent));
      setValue("otp", "");
      setServerOtpError("");
      countdown.start(RESEND_SECONDS);
    } catch {
      toast.error(t.common.networkError);
    } finally {
      setResending(false);
    }
  };

  if (done) {
    return (
      <AuthCard icon={CheckCircle2} iconTone="success" title={t.auth.resetDoneTitle} description={t.auth.resetDoneBody}>
        <Link
          href={`/login?reset=1&email=${encodeURIComponent(email.trim().toLowerCase())}`}
          className={cn(buttonVariants({ size: "lg" }), "w-full")}
        >
          {t.auth.continueSignIn}
          <ArrowRight className="flip-rtl" />
        </Link>
      </AuthCard>
    );
  }

  const otpMessage = serverOtpError || (errors.otp ? t.auth.enterCode : "");

  return (
    <AuthCard
      icon={ShieldCheck}
      title={t.auth.resetTitle}
      description={
        emailValid ? (
          <>
            {f(t.auth.resetSent, { email: "\u0000" })
              .split("\u0000")
              .map((part, i, arr) => (
                <React.Fragment key={i}>
                  {part}
                  {i < arr.length - 1 && <span className="num font-semibold break-all text-foreground">{email}</span>}
                </React.Fragment>
              ))}
          </>
        ) : (
          t.auth.resetNoEmail
        )
      }
      footer={
        <>
          {t.auth.remembered}{" "}
          <Link href="/login" scroll={false} prefetch className="font-semibold text-primary underline-offset-4 hover:underline">
            {t.auth.backToSignIn}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {needsEmailInput && (
          <Field label={t.auth.email} htmlFor="email" error={em(errors.email?.message)} errorId="email-error">
            <div className="relative">
              <Mail className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-[18px] text-muted-foreground" aria-hidden />
              <Input
                id="email"
                type="email"
                dir="ltr"
                inputMode="email"
                autoComplete="email"
                placeholder={t.auth.emailPlaceholder}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "email-error" : undefined}
                className="ps-11 rtl:text-right"
                disabled={submitting}
                {...register("email")}
              />
            </div>
          </Field>
        )}

        <div>
          <Label className="mb-3 justify-center">{t.auth.code}</Label>
          <Controller
            control={control}
            name="otp"
            render={({ field }) => (
              <OtpInput
                value={field.value}
                onChange={(v) => {
                  field.onChange(v);
                  if (serverOtpError) setServerOtpError("");
                }}
                disabled={submitting}
                invalid={!!otpMessage}
                autoFocus={!needsEmailInput}
              />
            )}
          />
          <div className="text-center">
            <FieldError message={otpMessage} />
          </div>
          <p className="mt-3 text-center text-sm text-muted-foreground">
            {t.auth.noCode}{" "}
            {countdown.active ? (
              <span className="font-semibold text-foreground/80" aria-live="polite">
                {f(t.auth.resendIn, { s: countdown.seconds })}
              </span>
            ) : (
              <button
                type="button"
                onClick={resend}
                disabled={resending || !emailValid}
                className="font-semibold text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resending ? t.auth.sending : t.auth.resend}
              </button>
            )}
          </p>
        </div>

        <Field label={t.auth.newPassword} htmlFor="password" error={em(errors.password?.message)} errorId="password-error">
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder={t.auth.newPasswordPlaceholder}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
            disabled={submitting}
            {...register("password")}
          />
          <PasswordRequirements value={password} />
        </Field>

        <Field label={t.auth.confirmNew} htmlFor="confirmPassword" error={em(errors.confirmPassword?.message)} errorId="confirm-error">
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder={t.auth.confirmPlaceholder}
            aria-invalid={!!errors.confirmPassword}
            aria-describedby={errors.confirmPassword ? "confirm-error" : undefined}
            disabled={submitting}
            {...register("confirmPassword")}
          />
        </Field>

        <Button type="submit" size="lg" disabled={submitting} className="w-full">
          {submitting ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
          {submitting ? t.auth.resetting : t.auth.resetBtn}
        </Button>
      </form>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense fallback={null}>
      <ResetPasswordForm />
    </React.Suspense>
  );
}
