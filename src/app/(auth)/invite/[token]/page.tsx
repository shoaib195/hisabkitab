"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AuthCard } from "@/components/auth/auth-card";
import { PasswordInput, PasswordRequirements } from "@/components/auth/password-input";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useLanguage } from "@/lib/i18n/language-context";
import { setupInviteSchema, type SetupInviteInput } from "@/lib/validations/invite";
import { hisabApi } from "@/store/api/hisab-api";
import { useAppDispatch } from "@/store/hooks";
import { cn } from "@/lib/utils";

type Preview = {
  name: string;
  email: string;
  bookName: string;
  inviterName: string;
  existingAccount: boolean;
};

function InviteForm() {
  const params = useParams<{ token: string }>();
  const token = Array.isArray(params.token) ? params.token[0] : params.token ?? "";
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { status, data: session } = useSession();
  const { t, f, msg } = useLanguage();
  const [preview, setPreview] = React.useState<Preview | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState<"created" | "joined" | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<SetupInviteInput>({
    resolver: zodResolver(setupInviteSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  });
  const password = useWatch({ control, name: "password" }) ?? "";

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!token) {
        setLoadError(t.auth.inviteInvalid);
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`/api/invites/preview?token=${encodeURIComponent(token)}`);
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setLoadError(json.error || t.auth.inviteInvalid);
          setLoading(false);
          return;
        }
        setPreview(json);
      } catch {
        if (!cancelled) setLoadError(t.auth.inviteLoadFailed);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, t.auth.inviteInvalid, t.auth.inviteLoadFailed]);

  const accept = async (body: Record<string, string>) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/invites/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(msg(json.error, t.common.genericError));
        setSubmitting(false);
        return;
      }
      setDone(json.created ? "created" : "joined");
      toast.success(json.created ? t.auth.inviteAccepted : t.auth.inviteJoined);
      dispatch(
        hisabApi.util.invalidateTags([
          "Books",
          "Dashboard",
          "Analytics",
          "Transactions",
          "Invites",
          "Notifications",
        ])
      );
      if (!json.created) router.replace("/dashboard");
    } catch {
      toast.error(t.common.networkError);
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AuthCard icon={ShieldCheck} title={t.common.loading}>
        <div className="h-24 animate-pulse rounded-2xl bg-muted" />
      </AuthCard>
    );
  }

  if (loadError || !preview) {
    return (
      <AuthCard icon={ShieldCheck} title={t.auth.inviteInvalid} description={msg(loadError, t.auth.inviteLoadFailed)}>
        <Link href="/login" className={cn(buttonVariants({ variant: "brand" }), "w-full")}>
          {t.auth.signIn}
        </Link>
      </AuthCard>
    );
  }

  if (done === "created") {
    return (
      <AuthCard
        icon={CheckCircle2}
        iconTone="success"
        title={t.auth.inviteAccepted}
        description={preview.email}
      >
        <Link href={`/login?email=${encodeURIComponent(preview.email)}`} className={cn(buttonVariants({ variant: "brand" }), "w-full")}>
          {t.auth.signIn}
          <ArrowRight className="flip-rtl" />
        </Link>
      </AuthCard>
    );
  }

  if (preview.existingAccount) {
    const signedIn = status === "authenticated" && session?.user?.email?.toLowerCase() === preview.email;
    return (
      <AuthCard
        icon={ShieldCheck}
        title={f(t.auth.inviteJoin, { book: preview.bookName })}
        description={
          signedIn
            ? f(t.auth.inviteJoinBody, { book: preview.bookName })
            : t.auth.inviteExisting
        }
      >
        {signedIn ? (
          <Button
            className="w-full"
            disabled={submitting}
            onClick={() => accept({ token })}
          >
            {submitting ? <Loader2 className="animate-spin" /> : null}
            {submitting ? t.auth.inviteJoining : t.auth.inviteAccept}
          </Button>
        ) : (
          <Link
            href={`/login?email=${encodeURIComponent(preview.email)}&callbackUrl=${encodeURIComponent(`/invite/${token}`)}`}
            className={cn(buttonVariants({ variant: "brand" }), "w-full")}
          >
            {t.auth.signIn}
            <ArrowRight className="flip-rtl" />
          </Link>
        )}
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={ShieldCheck}
      title={t.auth.inviteTitle}
      description={f(t.auth.inviteBody, { inviter: preview.inviterName, book: preview.bookName })}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={handleSubmit((values) =>
          accept({ token, password: values.password || "", confirmPassword: values.confirmPassword || "" })
        )}
      >
        <Field label={t.auth.password} htmlFor="inv-pass" error={errors.password?.message ? msg(errors.password.message) : undefined}>
          <PasswordInput id="inv-pass" autoComplete="new-password" {...register("password")} />
          <PasswordRequirements value={password} />
        </Field>
        <Field
          label={t.auth.confirm}
          htmlFor="inv-confirm"
          error={errors.confirmPassword?.message ? msg(errors.confirmPassword.message) : undefined}
        >
          <PasswordInput id="inv-confirm" autoComplete="new-password" {...register("confirmPassword")} />
        </Field>
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? <Loader2 className="animate-spin" /> : null}
          {submitting ? t.auth.inviteJoining : t.auth.inviteAccept}
          {!submitting && <ArrowRight className="flip-rtl" />}
        </Button>
      </form>
    </AuthCard>
  );
}

export default function InvitePage() {
  return (
    <React.Suspense fallback={null}>
      <InviteForm />
    </React.Suspense>
  );
}
