"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, KeyRound, Loader2, Mail, Send } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { useLanguage } from "@/lib/i18n/language-context";
import { forgotPasswordSchema } from "@/lib/validations/auth";

type ForgotInput = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { t, msg } = useLanguage();
  const [submitting, setSubmitting] = React.useState(false);

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<ForgotInput>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  const onSubmit = async (values: ForgotInput) => {
    setSubmitting(true);
    const email = values.email.trim().toLowerCase();
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const raw = typeof data?.error === "string" ? data.error : t.auth.noAccount;
        toast.error(msg(raw, t.auth.noAccount));
        if (res.status === 404) {
          setError("email", { type: "server", message: raw });
          setFocus("email");
        }
        setSubmitting(false);
        return;
      }
      toast.success(msg(data?.message, t.auth.resetCodeSent));
      router.push(`/reset-password?email=${encodeURIComponent(email)}&sent=1`);
    } catch {
      toast.error(t.common.networkError);
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      icon={KeyRound}
      title={t.auth.forgotTitle}
      description={t.auth.forgotBody}
      footer={
        <Link href="/login" scroll={false} prefetch className="inline-flex items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline">
          <ArrowLeft className="size-4 flip-rtl" aria-hidden />
          {t.auth.backToSignIn}
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label={t.auth.email} htmlFor="email" error={errors.email?.message ? msg(errors.email.message, errors.email.message) : undefined} errorId="email-error">
          <div className="relative" dir="ltr">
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
              className="ps-11"
              disabled={submitting}
              autoFocus
              {...register("email")}
            />
          </div>
        </Field>
        <Button type="submit" size="lg" disabled={submitting} className="w-full">
          {submitting ? <Loader2 className="animate-spin" /> : <Send className="flip-rtl" />}
          {submitting ? t.auth.sendingCode : t.auth.sendCode}
        </Button>
      </form>
    </AuthCard>
  );
}
