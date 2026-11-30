"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Loader2, Mail, User } from "lucide-react";
import { toast } from "sonner";
import { AuthTabs } from "@/components/auth/auth-split-layout";
import { PasswordInput, PasswordRequirements } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { useLanguage } from "@/lib/i18n/language-context";
import { registerSchema, type RegisterInput } from "@/lib/validations/auth";

export default function RegisterPage() {
  const router = useRouter();
  const { t, msg } = useLanguage();
  const [submitting, setSubmitting] = React.useState(false);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const password = useWatch({ control, name: "password" }) ?? "";
  const em = (m?: string) => (m ? msg(m, m) : undefined);

  const onSubmit = async (values: RegisterInput) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = data?.error || "Unable to create account. Please try again.";
        if (res.status === 409) setError("email", { message });
        toast.error(msg(message));
        setSubmitting(false);
        return;
      }
      toast.success(t.auth.createdToast);
      const email = (data?.email as string | undefined) ?? values.email.trim().toLowerCase();
      router.push(`/verify-email?email=${encodeURIComponent(email)}&sent=1`);
    } catch {
      toast.error(t.common.networkError);
      setSubmitting(false);
    }
  };

  return (
    <div className="page-enter">
      <AuthTabs />
      <div className="mb-7">
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-[1.75rem]">{t.auth.createTitle}</h1>
        <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">{t.auth.createBody}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label={t.auth.name} htmlFor="name" error={em(errors.name?.message)} errorId="name-error">
          <div className="relative">
            <User className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-[18px] text-muted-foreground" aria-hidden />
            <Input
              id="name"
              autoComplete="name"
              placeholder={t.auth.namePlaceholder}
              className="ps-11"
              disabled={submitting}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "name-error" : undefined}
              {...register("name")}
            />
          </div>
        </Field>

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
              className="ps-11 rtl:text-right"
              disabled={submitting}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...register("email")}
            />
          </div>
        </Field>

        <Field label={t.auth.password} htmlFor="password" error={em(errors.password?.message)} errorId="password-error">
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder={t.auth.newPasswordPlaceholder}
            disabled={submitting}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
            {...register("password")}
          />
          <PasswordRequirements value={password} />
        </Field>

        <Field label={t.auth.confirm} htmlFor="confirmPassword" error={em(errors.confirmPassword?.message)} errorId="confirm-error">
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder={t.auth.confirmPlaceholder}
            disabled={submitting}
            aria-invalid={!!errors.confirmPassword}
            aria-describedby={errors.confirmPassword ? "confirm-error" : undefined}
            {...register("confirmPassword")}
          />
        </Field>

        <Button type="submit" size="lg" disabled={submitting} className="w-full">
          {submitting ? <Loader2 className="animate-spin" /> : null}
          {submitting ? t.auth.creating : t.auth.create}
          {!submitting && <ArrowRight className="flip-rtl" />}
        </Button>
      </form>
    </div>
  );
}
