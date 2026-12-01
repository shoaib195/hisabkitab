"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  BookOpen,
  Copy,
  Eye,
  Loader2,
  Mail,
  Phone,
  Send,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Picker } from "@/components/ui/picker";
import { SidePanel, PanelIcon } from "@/components/ui/side-panel";
import { useBooks } from "@/components/books/use-books";
import { useLanguage } from "@/lib/i18n/language-context";
import { inviteSchema, type InviteInput } from "@/lib/validations/invite";
import {
  useGetBookShareQuery,
  useRemoveBookMemberMutation,
  useResendBookInviteMutation,
  useRevokeBookInviteMutation,
  useSendBookInviteMutation,
} from "@/store/api/hisab-api";
import { cn } from "@/lib/utils";

export type InviteSection = "invite" | "people" | "history";
type MemberRow = { id: string; userId: string; name: string; email: string; joinedAt: string };
type InviteRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  createdAt: string;
  expiresAt: string;
};

export function SettingsInvite({ section }: { section: InviteSection }) {
  const { t, f, msg, date } = useLanguage();
  const { books, active } = useBooks();
  const owned = books.filter((b) => b.role !== "collaborator");
  const defaultBookId = owned.find((b) => b.id === active?.id)?.id ?? owned[0]?.id ?? "";
  const [bookId, setBookId] = useState(defaultBookId);
  const [manualLink, setManualLink] = useState<{ email: string; url: string } | null>(null);
  const [viewing, setViewing] = useState<{ kind: "member"; row: MemberRow } | { kind: "invite"; row: InviteRow } | null>(
    null
  );
  const [confirm, setConfirm] = useState<
    { kind: "member"; id: string; name: string } | { kind: "invite"; id: string; name: string } | null
  >(null);

  const selectedId = owned.some((b) => b.id === bookId) ? bookId : defaultBookId;
  const { data, isFetching } = useGetBookShareQuery(selectedId, {
    skip: !selectedId,
    pollingInterval: 12_000,
  });
  const [sendInvite, { isLoading: sending }] = useSendBookInviteMutation();
  const [resendInvite, { isLoading: resending }] = useResendBookInviteMutation();
  const [revokeInvite, { isLoading: revoking }] = useRevokeBookInviteMutation();
  const [removeMember, { isLoading: removing }] = useRemoveBookMemberMutation();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<InviteInput>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { bookId: selectedId, name: "", email: "", phone: "" },
  });

  useEffect(() => {
    setValue("bookId", selectedId);
  }, [selectedId, setValue]);

  const bookOptions = useMemo(
    () =>
      owned.map((b) => ({
        value: b.id,
        label: b.name,
        description: t.books.types[b.type],
        icon: <span className="size-3 rounded-full" style={{ background: b.color }} />,
      })),
    [owned, t.books.types]
  );

  if (owned.length === 0) {
    return (
      <p className="rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">{t.settings.invite.noOwned}</p>
    );
  }

  const em = (m?: string) => (m ? msg(m, m) : undefined);
  const pending = (data?.invites ?? []).filter((i) => i.status === "pending");
  const members = data?.members ?? [];
  const busy = revoking || removing;

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t.settings.invite.copied);
    } catch {
      toast.error(t.common.genericError);
    }
  }

  function onInviteResult(result: { email: string; emailSent: boolean; acceptUrl?: string }) {
    if (result.emailSent) {
      setManualLink(null);
      toast.success(t.settings.invite.sent);
      return;
    }
    if (result.acceptUrl) setManualLink({ email: result.email, url: result.acceptUrl });
    toast.warning(t.settings.invite.sentNoEmail);
  }

  return (
    <div className="space-y-6">
      <Field label={t.settings.invite.book} hint={t.settings.invite.bookHint}>
        <Picker
          value={selectedId}
          onChange={setBookId}
          options={bookOptions}
          ariaLabel={t.settings.invite.book}
          leading={<BookOpen className="size-4 text-muted-foreground" />}
        />
      </Field>

      {section === "invite" && (
        <form
          noValidate
          className="space-y-5"
          onSubmit={handleSubmit(async (values) => {
            try {
              const result = await sendInvite({
                bookId: selectedId,
                name: values.name,
                email: values.email,
                phone: values.phone || undefined,
              }).unwrap();
              onInviteResult(result);
              reset({ bookId: selectedId, name: "", email: "", phone: "" });
            } catch (err) {
              const message = (err as { data?: { error?: string } })?.data?.error;
              toast.error(msg(message, t.common.genericError));
            }
          })}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.settings.invite.name} htmlFor="inv-name" error={em(errors.name?.message)}>
              <Input id="inv-name" autoComplete="name" {...register("name")} />
            </Field>
            <Field label={t.settings.invite.email} htmlFor="inv-email" error={em(errors.email?.message)}>
              <div className="relative" dir="ltr">
                <Mail className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-muted-foreground" />
                <Input id="inv-email" type="email" dir="ltr" className="ps-11" autoComplete="email" {...register("email")} />
              </div>
            </Field>
          </div>
          <Field
            label={t.settings.invite.phone}
            htmlFor="inv-phone"
            hint={t.settings.invite.phoneOptional}
            error={em(errors.phone?.message)}
          >
            <div className="relative" dir="ltr">
              <Phone className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-muted-foreground" />
              <Input id="inv-phone" type="tel" dir="ltr" className="ps-11" autoComplete="tel" {...register("phone")} />
            </div>
          </Field>
          <Button type="submit" disabled={sending} className="h-12 w-full sm:h-11 sm:w-auto">
            {sending ? <Loader2 className="animate-spin" /> : <Send />}
            {sending ? t.settings.invite.sending : t.settings.invite.send}
          </Button>
        </form>
      )}

      {manualLink && section === "invite" && (
        <div className="rounded-2xl border border-savings/30 bg-savings/10 p-4">
          <p className="text-sm font-medium text-foreground">{t.settings.invite.sentNoEmail}</p>
          <p className="num mt-1 truncate text-xs text-muted-foreground">{manualLink.email}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Input readOnly dir="ltr" value={manualLink.url} className="num font-medium" />
            <Button type="button" variant="outline" className="shrink-0" onClick={() => copyLink(manualLink.url)}>
              <Copy />
              {t.settings.invite.copyLink}
            </Button>
          </div>
        </div>
      )}

      {section === "people" && (
        <div className="space-y-6">
          {isFetching && !data ? (
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
          ) : members.length === 0 && pending.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.settings.invite.emptyPeople}</p>
          ) : (
            <>
              <PeopleGroup title={t.settings.invite.members} empty={t.settings.invite.emptyMembers} count={members.length}>
                {members.map((m) => (
                  <PersonRow
                    key={m.id}
                    name={m.name}
                    email={m.email}
                    badge={t.settings.invite.collaborator}
                    onView={() => setViewing({ kind: "member", row: m })}
                    onDelete={() => setConfirm({ kind: "member", id: m.id, name: m.name })}
                    viewLabel={t.settings.invite.view}
                    deleteLabel={t.settings.invite.delete}
                  />
                ))}
              </PeopleGroup>
              <PeopleGroup title={t.settings.invite.pending} empty={t.settings.invite.emptyInvites} count={pending.length}>
                {pending.map((inv) => (
                  <PersonRow
                    key={inv.id}
                    name={inv.name}
                    email={inv.email}
                    badge={t.settings.invite.pendingStatus}
                    onView={() => setViewing({ kind: "invite", row: inv })}
                    onDelete={() => setConfirm({ kind: "invite", id: inv.id, name: inv.name })}
                    viewLabel={t.settings.invite.view}
                    deleteLabel={t.settings.invite.delete}
                  />
                ))}
              </PeopleGroup>
            </>
          )}
        </div>
      )}

      {section === "history" && (
        <div>
          <p className="mb-3 text-xs text-muted-foreground">{t.settings.invite.activityHint}</p>
          {(data?.activity.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">{t.settings.invite.emptyActivity}</p>
          ) : (
            <ol className="space-y-2">
              {data?.activity.map((row) => (
                <li key={row.id} className="rounded-xl border border-border/60 bg-card px-3 py-2.5">
                  <p className="text-sm font-medium">{row.summary}</p>
                  <p className="num mt-0.5 text-xs text-muted-foreground">{date(row.createdAt)}</p>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      <SidePanel
        open={!!viewing}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
        size="sm"
        title={viewing?.row.name ?? t.settings.invite.view}
        description={viewing?.row.email}
        icon={
          <PanelIcon>
            <Users />
          </PanelIcon>
        }
      >
        {viewing?.kind === "member" && (
          <dl className="space-y-3">
            <Detail label={t.settings.invite.status} value={t.settings.invite.collaborator} />
            <Detail label={t.settings.invite.email} value={viewing.row.email} />
            <Detail label={t.settings.invite.joined} value={date(viewing.row.joinedAt)} />
          </dl>
        )}
        {viewing?.kind === "invite" && (
          <div className="space-y-4">
            <dl className="space-y-3">
              <Detail label={t.settings.invite.status} value={t.settings.invite.pendingStatus} />
              <Detail label={t.settings.invite.email} value={viewing.row.email} />
              {viewing.row.phone ? <Detail label={t.settings.invite.phone} value={viewing.row.phone} /> : null}
              <Detail label={t.settings.invite.expires} value={date(viewing.row.expiresAt)} />
            </dl>
            <Button
              className="w-full"
              disabled={resending}
              onClick={async () => {
                try {
                  const result = await resendInvite(viewing.row.id).unwrap();
                  onInviteResult(result);
                  if (result.acceptUrl) await copyLink(result.acceptUrl);
                } catch (err) {
                  const message = (err as { data?: { error?: string } })?.data?.error;
                  toast.error(msg(message, t.common.genericError));
                }
              }}
            >
              {resending ? <Loader2 className="animate-spin" /> : <Send />}
              {resending ? t.settings.invite.resending : t.settings.invite.resend}
            </Button>
          </div>
        )}
      </SidePanel>

      <SidePanel
        open={!!confirm}
        onOpenChange={(open) => {
          if (!open && !busy) setConfirm(null);
        }}
        dismissible={!busy}
        size="sm"
        title={
          confirm
            ? f(confirm.kind === "member" ? t.settings.invite.removeTitle : t.settings.invite.cancelTitle, {
                name: confirm.name,
              })
            : t.settings.invite.delete
        }
        description={confirm?.kind === "member" ? t.settings.invite.removeBody : t.settings.invite.cancelBody}
        icon={
          <PanelIcon tone="danger">
            <Trash2 />
          </PanelIcon>
        }
        footer={
          <div className="flex gap-2.5">
            <Button variant="outline" className="flex-1" disabled={busy} onClick={() => setConfirm(null)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              disabled={busy}
              onClick={async () => {
                if (!confirm) return;
                try {
                  if (confirm.kind === "member") {
                    await removeMember(confirm.id).unwrap();
                    toast.success(t.settings.invite.memberRemoved);
                  } else {
                    await revokeInvite(confirm.id).unwrap();
                    toast.success(t.settings.invite.cancelled);
                  }
                  if (viewing && viewing.row.id === confirm.id) setViewing(null);
                  setConfirm(null);
                } catch (err) {
                  const message = (err as { data?: { error?: string } })?.data?.error;
                  toast.error(msg(message, t.common.genericError));
                }
              }}
            >
              {busy ? <Loader2 className="animate-spin" /> : <Trash2 />}
              {t.settings.invite.delete}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-muted-foreground">
          {confirm?.kind === "member" ? t.settings.invite.removeBody : t.settings.invite.cancelBody}
        </p>
      </SidePanel>
    </div>
  );
}

function PeopleGroup({
  title,
  empty,
  count,
  children,
}: {
  title: string;
  empty: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-bold">{title}</h3>
      {count === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : <ul className="space-y-2">{children}</ul>}
    </div>
  );
}

function PersonRow({
  name,
  email,
  badge,
  onView,
  onDelete,
  viewLabel,
  deleteLabel,
}: {
  name: string;
  email: string;
  badge: string;
  onView: () => void;
  onDelete: () => void;
  viewLabel: string;
  deleteLabel: string;
}) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{name}</span>
        <span className="num block truncate text-xs text-muted-foreground">{email}</span>
      </span>
      <span className="hidden shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary sm:inline">
        {badge}
      </span>
      <div className="flex shrink-0 gap-1">
        <Button type="button" size="sm" variant="ghost" onClick={onView} aria-label={viewLabel}>
          <Eye className="size-4" />
          <span className="hidden sm:inline">{viewLabel}</span>
        </Button>
        <Button type="button" size="sm" variant="ghost" className="text-destructive" onClick={onDelete} aria-label={deleteLabel}>
          <Trash2 className="size-4" />
          <span className="hidden sm:inline">{deleteLabel}</span>
        </Button>
      </div>
    </li>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/50 px-3 py-2.5">
      <dt className="text-[11px] font-semibold text-muted-foreground">{label}</dt>
      <dd className={cn("mt-0.5 text-sm font-medium", "num")}>{value}</dd>
    </div>
  );
}
