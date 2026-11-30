"use client";

import { Bell, CheckCheck, CircleAlert, CircleCheck, Info, ShieldAlert } from "lucide-react";
import { SidePanel, PanelIcon } from "@/components/ui/side-panel";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { useGetNotificationsQuery, usePatchNotificationsMutation } from "@/store/api/hisab-api";

const typeIcon: Record<string, { icon: typeof Info; className: string }> = {
  success: { icon: CircleCheck, className: "bg-income/10 text-income" },
  warning: { icon: CircleAlert, className: "bg-savings/12 text-savings" },
  error: { icon: ShieldAlert, className: "bg-expense/10 text-expense" },
  security: { icon: ShieldAlert, className: "bg-info/10 text-info" },
  info: { icon: Info, className: "bg-info/10 text-info" },
};

export function NotificationCenter({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, f, msg, ago } = useLanguage();
  const { data, isFetching } = useGetNotificationsQuery(undefined, {
    skip: !open,
    pollingInterval: open ? 20_000 : 0,
  });
  const [patch] = usePatchNotificationsMutation();
  const items = data?.data ?? [];
  const unread = data?.unread ?? 0;

  return (
    <SidePanel
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={
        <span className="flex items-center gap-2">
          {t.notifications.title}
          {unread > 0 && (
            <span className="num rounded-full bg-expense/10 px-2 py-0.5 text-xs font-bold text-expense">
              {f(t.notifications.unread, { count: unread })}
            </span>
          )}
        </span>
      }
      icon={
        <PanelIcon tone="navy">
          <Bell />
        </PanelIcon>
      }
      bodyClassName="px-3 sm:px-4"
      footer={
        <Button
          variant="outline"
          className="w-full"
          disabled={unread === 0}
          onClick={() => patch({ action: "mark_all_read" })}
        >
          <CheckCheck />
          {t.notifications.markAll}
        </Button>
      }
    >
      {isFetching && items.length === 0 && (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      )}

      {!isFetching && items.length === 0 && (
        <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
          <div className="mb-4 flex size-16 animate-float items-center justify-center rounded-2xl bg-accent text-primary">
            <Bell className="size-7" />
          </div>
          <p className="font-display text-base font-bold">{t.notifications.emptyTitle}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t.notifications.emptyBody}</p>
        </div>
      )}

      <ul className="stagger space-y-2">
        {items.map((item) => {
          const meta = typeIcon[item.type] ?? typeIcon.info;
          const Icon = meta.icon;
          const title = t.notifications.known[item.title] ?? msg(item.title, item.title);
          const body = t.notifications.knownBody[item.message] ?? msg(item.message, item.message);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  if (!item.read) void patch({ id: item.id });
                }}
                className={cn(
                  "flex w-full items-start gap-3 rounded-2xl border p-3.5 text-start transition-all duration-200 hover:shadow-card",
                  item.read ? "border-transparent bg-transparent hover:bg-muted/50" : "border-primary/20 bg-accent/60"
                )}
              >
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", meta.className)}>
                  <Icon className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold">{title}</span>
                    {!item.read && (
                      <span className="mt-1.5 size-2 shrink-0 animate-[pulse-ring_1.6s_ease-out_infinite] rounded-full bg-primary" />
                    )}
                  </span>
                  <span className="mt-0.5 block text-sm break-words text-muted-foreground">{body}</span>
                  <span className="mt-1.5 block text-[11px] font-medium text-muted-foreground/80">{ago(item.createdAt)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </SidePanel>
  );
}
