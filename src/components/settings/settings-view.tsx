"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import {
  AlertTriangle,
  BadgeCheck,
  Bell,
  Camera,
  CircleAlert,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Save,
  Settings2,
  ShieldCheck,
  Sun,
  Trash2,
  User,
  UserCog,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/client-api";
import { hisabApi } from "@/store/api/hisab-api";
import { useAppDispatch } from "@/store/hooks";
import { PasswordInput, PasswordRequirements } from "@/components/auth/password-input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Segmented } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { SidePanel, PanelIcon } from "@/components/ui/side-panel";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { changePasswordSchema } from "@/lib/validations/auth";
import { preferencesSchema, profileSchema, type PreferencesInput } from "@/lib/validations/profile";
import { useLanguage } from "@/lib/i18n/language-context";
import { initialsOf } from "@/components/layout/nav-config";

type ThemeValue = PreferencesInput["theme"];
type TabKey = "profile" | "preferences" | "security" | "account";

interface ProfileUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  emailVerified: string | null;
  createdAt: string;
}

const MAX_AVATAR_BYTES = 1024 * 1024;
const DATE_FORMATS = ["DD MMM YYYY", "DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"];
const DEFAULT_PREFERENCES: PreferencesInput = {
  currency: "PKR",
  dateFormat: "DD MMM YYYY",
  theme: "system",
  emailNotifications: true,
  pushNotifications: true,
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read"));
    reader.readAsDataURL(file);
  });
}

function Section({
  title,
  description,
  icon: Icon,
  children,
  tone = "default",
}: {
  title: string;
  description: string;
  icon: typeof User;
  children: React.ReactNode;
  tone?: "default" | "danger";
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border bg-card shadow-card",
        tone === "danger" ? "border-destructive/30" : "border-border/70"
      )}
    >
      <header className="flex items-start gap-3 border-b border-border/60 px-5 py-4 sm:px-6">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            tone === "danger" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className={cn("font-display text-base font-bold", tone === "danger" && "text-destructive")}>{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </header>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </section>
  );
}

export function SettingsView() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { update: updateSession } = useSession();
  const { theme, setTheme } = useTheme();
  const { t, f, msg, lang, setLang, date } = useLanguage();

  const [tab, setTab] = useState<TabKey>("profile");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [user, setUser] = useState<ProfileUser | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [imageChanged, setImageChanged] = useState(false);
  const [profileErrors, setProfileErrors] = useState<{ name?: string; email?: string }>({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [prefs, setPrefs] = useState<PreferencesInput>(DEFAULT_PREFERENCES);
  const [savedPrefs, setSavedPrefs] = useState<PreferencesInput>(DEFAULT_PREFERENCES);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [savingPassword, setSavingPassword] = useState(false);

  const [signingOut, setSigningOut] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    async function load() {
      try {
        const res = await apiFetch("/api/profile", { signal });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Failed to load profile");
        const loaded: PreferencesInput = {
          currency: json.preferences.currency,
          dateFormat: json.preferences.dateFormat,
          theme: (["light", "dark", "system"] as const).includes(json.preferences.theme) ? json.preferences.theme : "system",
          emailNotifications: json.preferences.emailNotifications,
          pushNotifications: json.preferences.pushNotifications,
        };
        setUser(json.user);
        setName(json.user.name);
        setEmail(json.user.email);
        setImage(json.user.image);
        setImageChanged(false);
        setPrefs(loaded);
        setSavedPrefs(loaded);
        setTheme(loaded.theme);
      } catch (e) {
        if (signal.aborted) return;
        setLoadError(e instanceof Error ? e.message : "Failed to load profile");
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const emailChanged = !!user && email.trim().toLowerCase() !== user.email.toLowerCase();
  const profileDirty = !!user && (name.trim() !== user.name || emailChanged || imageChanged);
  const prefsDirty = useMemo(() => JSON.stringify(prefs) !== JSON.stringify(savedPrefs), [prefs, savedPrefs]);
  const em = (m?: string) => (m ? msg(m, m) : undefined);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return void toast.error(t.settings.profile.imageType);
    if (file.size > MAX_AVATAR_BYTES) return void toast.error(t.settings.profile.imageSize);
    try {
      setImage(await readFileAsDataUrl(file));
      setImageChanged(true);
    } catch {
      toast.error(t.settings.profile.imageRead);
    }
  }

  function resetProfile() {
    if (!user) return;
    setName(user.name);
    setEmail(user.email);
    setImage(user.image);
    setImageChanged(false);
    setProfileErrors({});
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const parsed = profileSchema.safeParse({ name: name.trim(), email: email.trim() });
    if (!parsed.success) {
      const fieldErrors: { name?: string; email?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as "name" | "email";
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setProfileErrors(fieldErrors);
      return;
    }
    setProfileErrors({});
    setSavingProfile(true);
    try {
      const res = await apiFetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: { ...parsed.data, ...(imageChanged ? { image } : {}) } }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return void toast.error(msg(json.error));
      const updated = json.user as Partial<ProfileUser> | undefined;
      const nextName = updated?.name ?? parsed.data.name;
      const nextEmail = updated?.email ?? parsed.data.email.toLowerCase();
      setUser((prev) =>
        prev
          ? { ...prev, name: nextName, email: nextEmail, image: imageChanged ? image : prev.image, emailVerified: emailChanged ? null : prev.emailVerified }
          : prev
      );
      setName(nextName);
      setEmail(nextEmail);
      setImageChanged(false);
      toast.success(t.settings.profile.saved);
      dispatch(hisabApi.util.invalidateTags(["Profile", "Notifications"]));
      await updateSession({ name: nextName, email: nextEmail });
      router.refresh();
    } catch {
      toast.error(t.common.networkError);
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePreferences() {
    const parsed = preferencesSchema.safeParse(prefs);
    if (!parsed.success) return void toast.error(msg(parsed.error.issues[0]?.message));
    setSavingPrefs(true);
    try {
      const res = await apiFetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "preferences", data: parsed.data }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return void toast.error(msg(json.error));
      setSavedPrefs(parsed.data);
      setTheme(parsed.data.theme);
      toast.success(t.settings.prefsSaved);
      dispatch(hisabApi.util.invalidateTags(["Profile"]));
      router.refresh();
    } catch {
      toast.error(t.common.networkError);
    } finally {
      setSavingPrefs(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword, confirmPassword });
    if (!parsed.success) {
      const fieldErrors: typeof passwordErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof typeof passwordErrors;
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setPasswordErrors(fieldErrors);
      return;
    }
    setPasswordErrors({});
    setSavingPassword(true);
    try {
      const res = await apiFetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "password", data: parsed.data }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (/current password/i.test(json.error || "")) setPasswordErrors({ currentPassword: json.error });
        toast.error(msg(json.error));
        return;
      }
      toast.success(t.settings.security.updated);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      toast.error(t.common.networkError);
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut({ callbackUrl: "/login" });
    } catch {
      setSigningOut(false);
      toast.error(t.common.genericError);
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    try {
      const res = await apiFetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(msg(json.error));
        setDeleting(false);
        return;
      }
      toast.success(t.settings.danger.deleted);
      await signOut({ callbackUrl: "/login" });
    } catch {
      toast.error(t.common.networkError);
      setDeleting(false);
    }
  }

  const tabs: { key: TabKey; label: string; icon: typeof User }[] = [
    { key: "profile", label: t.settings.tabs.profile, icon: User },
    { key: "preferences", label: t.settings.tabs.preferences, icon: Settings2 },
    { key: "security", label: t.settings.tabs.security, icon: ShieldCheck },
    { key: "account", label: t.settings.tabs.account, icon: UserCog },
  ];

  if (loading) {
    return (
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[220px_1fr]">
        <Skeleton className="h-12 rounded-xl lg:h-48" />
        <div className="space-y-4">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (loadError || !user) {
    return (
      <div role="alert" className="mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
        <p className="text-sm font-medium text-destructive">{msg(loadError, t.settings.loadFailed)}</p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setLoading(true);
            setLoadError(null);
            setAttempt((n) => n + 1);
          }}
        >
          {t.common.retry}
        </Button>
      </div>
    );
  }

  const deleteWord = t.settings.danger.word;
  const currencyLabel = (code: string) =>
    lang === "ur" ? (t.currencies[code] ?? code) : `${t.currencies[code] ?? code} (${code})`;

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      {/* Section navigation */}
      <nav aria-label={t.nav.settings} className="lg:sticky lg:top-24 lg:self-start">
        <div role="tablist" aria-orientation="vertical" className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
          {tabs.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                id={`tab-${item.key}`}
                role="tab"
                type="button"
                aria-selected={active}
                aria-controls={`panel-${item.key}`}
                onClick={() => setTab(item.key)}
                className={cn(
                  "flex h-11 shrink-0 items-center gap-2.5 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-colors duration-200 lg:w-full",
                  active
                    ? "bg-navy text-navy-foreground shadow-[0_8px_20px_-12px_rgb(11_27_51/0.7)] dark:bg-white/10"
                    : "border border-border/70 bg-card text-muted-foreground hover:text-foreground lg:border-transparent lg:bg-transparent lg:hover:bg-muted"
                )}
              >
                <item.icon className={cn("size-[18px]", active && "text-emerald-300 dark:text-primary")} aria-hidden />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="min-w-0">
        {/* PROFILE */}
        {tab === "profile" && (
          <div id="panel-profile" role="tabpanel" aria-labelledby="tab-profile" className="page-enter space-y-5">
            <Section title={t.settings.profile.title} description={t.settings.profile.description} icon={User}>
              <form onSubmit={saveProfile} noValidate className="space-y-6">
                <div className="flex flex-col items-center gap-5 rounded-2xl bg-muted/50 p-5 sm:flex-row">
                  <div className="relative">
                    <Avatar className="size-24 ring-4 ring-card">
                      <AvatarImage src={image || undefined} alt="" />
                      <AvatarFallback className="bg-navy-gradient text-2xl font-bold text-white">{initialsOf(name)}</AvatarFallback>
                    </Avatar>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label={t.settings.profile.change}
                      className="absolute -end-1 -bottom-1 flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-4 ring-card transition-transform hover:scale-105"
                    >
                      <Camera className="size-4" />
                    </button>
                    <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                  </div>
                  <div className="text-center sm:text-start">
                    <p className="font-semibold">{t.settings.profile.photo}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{t.settings.profile.photoHint}</p>
                    <div className="mt-3 flex justify-center gap-2 sm:justify-start">
                      <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                        {image ? t.settings.profile.change : t.settings.profile.upload}
                      </Button>
                      {image && (
                        <Button type="button" variant="destructive-soft" size="sm" onClick={() => { setImage(null); setImageChanged(true); }}>
                          {t.settings.profile.remove}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label={t.settings.profile.name} htmlFor="set-name" error={em(profileErrors.name)} errorId="set-name-error">
                    <Input id="set-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!profileErrors.name} aria-describedby={profileErrors.name ? "set-name-error" : undefined} />
                  </Field>
                  <Field label={t.settings.profile.email} htmlFor="set-email" error={em(profileErrors.email)} errorId="set-email-error">
                    <Input id="set-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!profileErrors.email} aria-describedby={profileErrors.email ? "set-email-error" : undefined} />
                  </Field>
                </div>
                {emailChanged && (
                  <p className="flex items-start gap-2 rounded-xl bg-savings/10 p-3 text-sm text-savings">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    {t.settings.profile.emailWarn}
                  </p>
                )}
                <div className="flex flex-col-reverse gap-2 border-t border-border/60 pt-5 sm:flex-row sm:justify-end">
                  <Button type="button" variant="ghost" disabled={!profileDirty || savingProfile} onClick={resetProfile}>
                    {t.common.discard}
                  </Button>
                  <Button type="submit" disabled={!profileDirty || savingProfile} className="sm:min-w-40">
                    {savingProfile ? <Loader2 className="animate-spin" /> : <Save />}
                    {savingProfile ? t.common.saving : t.common.save}
                  </Button>
                </div>
              </form>
            </Section>
          </div>
        )}

        {/* PREFERENCES */}
        {tab === "preferences" && (
          <div id="panel-preferences" role="tabpanel" aria-labelledby="tab-preferences" className="page-enter space-y-5">
            <Section title={t.settings.display.title} description={t.settings.display.description} icon={Settings2}>
              <div className="space-y-6">
                <Field label={t.settings.display.language} hint={t.settings.display.languageHint}>
                  <Segmented
                    ariaLabel={t.settings.display.language}
                    size="lg"
                    value={lang}
                    onChange={(v) => setLang(v)}
                    options={[
                      { value: "en", label: "English" },
                      { value: "ur", label: <span className="font-[family-name:var(--font-urdu)]">اردو</span> },
                    ]}
                  />
                </Field>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label={t.settings.display.currency} htmlFor="pref-currency">
                    <Select
                      value={prefs.currency}
                      items={SUPPORTED_CURRENCIES.map((c) => ({ value: c.code, label: currencyLabel(c.code) }))}
                      onValueChange={(v) => setPrefs((p) => ({ ...p, currency: (v as string) ?? p.currency }))}
                    >
                      <SelectTrigger id="pref-currency" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        {SUPPORTED_CURRENCIES.map((c) => (
                          <SelectItem key={c.code} value={c.code}>
                            {currencyLabel(c.code)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label={t.settings.display.dateFormat} htmlFor="pref-date-format">
                    <Select
                      value={prefs.dateFormat}
                      items={DATE_FORMATS.map((d) => ({ value: d, label: date(new Date(), d) }))}
                      onValueChange={(v) => setPrefs((p) => ({ ...p, dateFormat: (v as string) ?? p.dateFormat }))}
                    >
                      <SelectTrigger id="pref-date-format" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        {DATE_FORMATS.map((d) => (
                          <SelectItem key={d} value={d}>
                            <span className="num">{date(new Date(), d)}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <Field label={t.settings.display.theme} hint={theme && theme !== savedPrefs.theme ? t.settings.display.themePreview : undefined}>
                  <div role="radiogroup" aria-label={t.settings.display.theme} className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { value: "light", label: t.common.light, icon: Sun, preview: "bg-[#f5f7fa]", bar: "bg-white" },
                        { value: "dark", label: t.common.dark, icon: Moon, preview: "bg-[#070d18]", bar: "bg-[#0e1726]" },
                        { value: "system", label: t.common.system, icon: Monitor, preview: "bg-[linear-gradient(90deg,#f5f7fa_50%,#070d18_50%)]", bar: "bg-white/70" },
                      ] as const
                    ).map((opt) => {
                      const active = prefs.theme === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setPrefs((p) => ({ ...p, theme: opt.value as ThemeValue }));
                            setTheme(opt.value);
                          }}
                          className={cn(
                            "overflow-hidden rounded-2xl border-2 text-start transition-all duration-200",
                            active ? "border-primary ring-4 ring-primary/15" : "border-border hover:border-foreground/25"
                          )}
                        >
                          <span className={cn("flex h-16 items-end gap-1.5 p-2.5", opt.preview)}>
                            <span className={cn("h-full w-1/4 rounded-md", opt.bar)} />
                            <span className="flex h-full flex-1 flex-col gap-1.5">
                              <span className={cn("h-3 rounded", opt.bar)} />
                              <span className="h-2 w-2/3 rounded bg-emerald-500/70" />
                            </span>
                          </span>
                          <span className="flex items-center gap-2 px-3 py-2.5 text-sm font-semibold">
                            <opt.icon className="size-4" />
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </Field>
              </div>
            </Section>

            <Section title={t.settings.alerts.title} description={t.settings.alerts.description} icon={Bell}>
              <div className="divide-y divide-border/60">
                {(
                  [
                    { key: "emailNotifications", label: t.settings.alerts.email, hint: t.settings.alerts.emailHint, icon: Mail },
                    { key: "pushNotifications", label: t.settings.alerts.push, hint: t.settings.alerts.pushHint, icon: Bell },
                  ] as const
                ).map((item) => (
                  <label key={item.key} htmlFor={`pref-${item.key}`} className="flex cursor-pointer items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                    <span className="flex min-w-0 items-start gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground/70">
                        <item.icon className="size-4" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold">{item.label}</span>
                        <span className="mt-0.5 block text-[0.8125rem] text-muted-foreground">{item.hint}</span>
                      </span>
                    </span>
                    <Switch
                      id={`pref-${item.key}`}
                      checked={prefs[item.key]}
                      onCheckedChange={(checked) => setPrefs((p) => ({ ...p, [item.key]: !!checked }))}
                    />
                  </label>
                ))}
              </div>
            </Section>

            {/* Sticky save bar appears only when there are unsaved changes */}
            <div
              className={cn(
                "sticky bottom-24 z-10 flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/95 p-3 shadow-lift backdrop-blur transition-all duration-300 lg:bottom-6",
                prefsDirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
              )}
              aria-hidden={!prefsDirty}
            >
              <p className="flex items-center gap-2 ps-1 text-sm font-medium text-muted-foreground">
                <CircleAlert className="size-4 text-savings" />
                <span className="hidden sm:inline">{t.settings.unsaved}</span>
              </p>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  disabled={savingPrefs}
                  onClick={() => {
                    setPrefs(savedPrefs);
                    setTheme(savedPrefs.theme);
                  }}
                >
                  {t.common.discard}
                </Button>
                <Button onClick={savePreferences} disabled={savingPrefs || !prefsDirty}>
                  {savingPrefs ? <Loader2 className="animate-spin" /> : <Save />}
                  {savingPrefs ? t.common.saving : t.settings.savePrefs}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* SECURITY */}
        {tab === "security" && (
          <div id="panel-security" role="tabpanel" aria-labelledby="tab-security" className="page-enter">
            <Section title={t.settings.security.title} description={t.settings.security.description} icon={ShieldCheck}>
              <form onSubmit={changePassword} noValidate className="max-w-md space-y-5">
                <Field label={t.settings.security.current} htmlFor="pw-current" error={em(passwordErrors.currentPassword)} errorId="pw-current-error">
                  <PasswordInput id="pw-current" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} aria-invalid={!!passwordErrors.currentPassword} />
                </Field>
                <Field label={t.settings.security.new} htmlFor="pw-new" error={em(passwordErrors.newPassword)} errorId="pw-new-error">
                  <PasswordInput id="pw-new" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} aria-invalid={!!passwordErrors.newPassword} />
                  <PasswordRequirements value={newPassword} />
                </Field>
                <Field label={t.settings.security.confirm} htmlFor="pw-confirm" error={em(passwordErrors.confirmPassword)} errorId="pw-confirm-error">
                  <PasswordInput id="pw-confirm" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} aria-invalid={!!passwordErrors.confirmPassword} />
                </Field>
                <Button type="submit" disabled={savingPassword} className="w-full sm:w-auto">
                  {savingPassword ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
                  {savingPassword ? t.settings.security.updating : t.settings.security.update}
                </Button>
              </form>
            </Section>
          </div>
        )}

        {/* ACCOUNT */}
        {tab === "account" && (
          <div id="panel-account" role="tabpanel" aria-labelledby="tab-account" className="page-enter space-y-5">
            <Section title={t.settings.account.title} description={t.settings.account.description} icon={UserCog}>
              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-muted/50 p-4">
                  <dt className="text-xs font-semibold text-muted-foreground">{t.settings.account.email}</dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-2 font-semibold">
                    <span className="num break-all">{user.email}</span>
                    {user.emailVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-income/10 px-2 py-0.5 text-xs font-bold text-income">
                        <BadgeCheck className="size-3.5" />
                        {t.settings.account.verified}
                      </span>
                    ) : (
                      <span className="rounded-full bg-savings/12 px-2 py-0.5 text-xs font-bold text-savings">{t.settings.account.notVerified}</span>
                    )}
                  </dd>
                </div>
                <div className="rounded-xl bg-muted/50 p-4">
                  <dt className="text-xs font-semibold text-muted-foreground">{t.settings.account.memberSince}</dt>
                  <dd className="num mt-1 font-semibold">{date(user.createdAt)}</dd>
                </div>
              </dl>
              <div className="mt-5 flex flex-col gap-3 border-t border-border/60 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">{t.settings.account.signOutHint}</p>
                <Button variant="outline" onClick={handleSignOut} disabled={signingOut}>
                  {signingOut ? <Loader2 className="animate-spin" /> : <LogOut className="flip-rtl" />}
                  {signingOut ? t.common.signingOut : t.common.signOut}
                </Button>
              </div>
            </Section>

            <Section title={t.settings.danger.title} description={t.settings.danger.description} icon={AlertTriangle} tone="danger">
              <Button variant="destructive" onClick={() => { setDeleteConfirm(""); setDeleteOpen(true); }}>
                <Trash2 />
                {t.settings.danger.delete}
              </Button>
            </Section>
          </div>
        )}
      </div>

      <SidePanel
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        dismissible={!deleting}
        size="sm"
        title={t.settings.danger.panelTitle}
        description={t.settings.danger.panelBody}
        icon={
          <PanelIcon tone="danger">
            <Trash2 />
          </PanelIcon>
        }
        footer={
          <div className="flex gap-2.5">
            <Button variant="outline" className="flex-1" disabled={deleting} onClick={() => setDeleteOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="destructive" className="flex-1" disabled={deleting || deleteConfirm !== deleteWord} onClick={deleteAccount}>
              {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
              {deleting ? t.common.deleting : t.settings.danger.delete}
            </Button>
          </div>
        }
      >
        <Field label={f(t.settings.danger.typeToConfirm, { word: deleteWord })} htmlFor="delete-confirm">
          <Input
            id="delete-confirm"
            dir="ltr"
            autoComplete="off"
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            placeholder={deleteWord}
            className="num font-bold"
          />
        </Field>
      </SidePanel>
    </div>
  );
}
