"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { AuthTabs } from "@/components/auth/auth-split-layout";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { useLanguage } from "@/lib/i18n/language-context";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { useAppDispatch } from "@/store/hooks";
import { setCredentials } from "@/store/slices/auth-slice";

const REMEMBER_KEY = "hk:remembered-email";

function safeCallbackUrl(raw: string | null) {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/dashboard";
}

function LoginForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const { t, msg } = useLanguage();
  const callbackUrl = safeCallbackUrl(searchParams.get("callbackUrl"));
  const prefillEmail = searchParams.get("email") ?? "";
  const verified = searchParams.get("verified") === "1";
  const reset = searchParams.get("reset") === "1";
  const removed = searchParams.get("removed") === "1";
  const sessionTaken = searchParams.get("session") === "1";
  const [submitting, setSubmitting] = React.useState(false);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: prefillEmail, password: "", remember: false },
  });

  React.useEffect(() => {
    if (!prefillEmail) {
      try {
        const saved = localStorage.getItem(REMEMBER_KEY);
        if (saved) {
          setValue("email", saved);
          setValue("remember", true);
        }
      } catch {
        /* ignore */
      }
    }
    if (verified) toast.success(t.auth.verifiedToast);
    if (reset) toast.success(t.auth.resetToast);
    if (removed) toast.error(t.auth.accountRemoved);
    if (sessionTaken) toast.error(t.auth.sessionReplaced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillEmail, reset, setValue, verified, removed, sessionTaken]);

  const onSubmit = async (values: LoginInput) => {
    setSubmitting(true);
    const email = values.email.trim().toLowerCase();
    try {
      const res = await signIn("credentials", { email, password: values.password, redirect: false });
      const code = (res as { code?: string } | undefined)?.code;
      const error = res?.error;

      if (code === "EMAIL_NOT_VERIFIED" || error === "EMAIL_NOT_VERIFIED") {
        toast.info(t.auth.verifyFirst);
        router.push(`/verify-email?email=${encodeURIComponent(email)}`);
        return;
      }
      if (error || !res?.ok) {
        toast.error(t.auth.wrongCreds);
        setValue("password", "");
        setFocus("password");
        setSubmitting(false);
        return;
      }
      try {
        if (values.remember) localStorage.setItem(REMEMBER_KEY, email);
        else localStorage.removeItem(REMEMBER_KEY);
      } catch {
        /* ignore */
      }
      const tokenRes = await fetch("/api/auth/token", { credentials: "include" });
      if (tokenRes.ok) {
        const json = await tokenRes.json();
        dispatch(setCredentials({ accessToken: json.accessToken, expiresIn: json.expiresIn, user: json.user }));
      }
      toast.success(t.auth.welcomeToast);
      router.replace(callbackUrl);
    } catch {
      toast.error(t.common.networkError);
      setSubmitting(false);
    }
  };

  const em = (m?: string) => (m ? msg(m, m) : undefined);

  return (
    <div className="page-enter">
      <AuthTabs />
      <div className="mb-5">
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-[1.75rem]">{t.auth.welcome}</h1>
        <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">{t.auth.welcomeBody}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Field label={t.auth.email} htmlFor="email" error={em(errors.email?.message)} errorId="email-error">
          <div className="relative" dir="ltr">
            <Mail className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-[18px] text-muted-foreground" aria-hidden />
            <Input
              id="email"
              type="email"
              dir="ltr"
              inputMode="email"
              autoComplete="email"
              placeholder={t.auth.emailPlaceholder}
              className="ps-11"
              disabled={submitting}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...register("email")}
            />
          </div>
        </Field>

        <Field
          label={t.auth.password}
          htmlFor="password"
          error={em(errors.password?.message)}
          errorId="password-error"
          action={
            <Link href="/forgot-password" className="text-[0.8125rem] font-semibold text-primary underline-offset-4 hover:underline">
              {t.auth.forgot}
            </Link>
          }
        >
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder={t.auth.passwordPlaceholder}
            disabled={submitting}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
            {...register("password")}
          />
        </Field>

        <label htmlFor="remember" className="flex w-fit cursor-pointer items-center gap-3 py-1">
          <Controller
            control={control}
            name="remember"
            render={({ field }) => (
              <Checkbox id="remember" checked={!!field.value} onCheckedChange={(c) => field.onChange(!!c)} disabled={submitting} />
            )}
          />
          <span className="text-sm font-medium text-foreground/80">{t.auth.remember}</span>
        </label>

        <Button type="submit" size="lg" disabled={submitting} className="w-full">
          {submitting ? <Loader2 className="animate-spin" /> : null}
          {submitting ? t.auth.signing : t.auth.signIn}
          {!submitting && <ArrowRight className="flip-rtl" />}
        </Button>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={null}>
      <LoginForm />
    </React.Suspense>
  );
}
