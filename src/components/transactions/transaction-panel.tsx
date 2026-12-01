"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDownLeft, ArrowUpRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/client-api";
import { transactionSchema, type TransactionInput } from "@/lib/validations/transaction";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Segmented } from "@/components/ui/field";
import { SidePanel, PanelIcon } from "@/components/ui/side-panel";
import { DatePicker } from "@/components/shared/date-picker";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { useBookAccess } from "@/components/books/use-book-access";
import { useGetProfileQuery } from "@/store/api/hisab-api";

interface Category {
  id: string;
  name: string;
  type: "income" | "expense";
  color: string;
}

const PAYMENT_METHODS = ["cash", "card", "bank_transfer", "jazzcash", "easypaisa", "other"] as const;

const EMPTY = (type: "income" | "expense"): TransactionInput => ({
  title: "",
  amount: undefined as unknown as number,
  type,
  categoryId: "",
  date: new Date(),
  paymentMethod: "cash",
  description: "",
});

export function TransactionPanel({
  open,
  onOpenChange,
  onSuccess,
  initial,
  presetType = "expense",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  initial?: Partial<TransactionInput> & { id?: string };
  presetType?: "income" | "expense";
}) {
  const { t, msg, category, payment } = useLanguage();
  const { can, deny } = useBookAccess();
  const { data: profile } = useGetProfileQuery();
  const currency = profile?.preferences.currency ?? "PKR";
  // Categories are cached per type; `catsFor` records which type they belong to.
  const [categories, setCategories] = useState<Category[]>([]);
  const [catsFor, setCatsFor] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isEdit = !!initial?.id;

  const form = useForm<TransactionInput>({
    resolver: zodResolver(transactionSchema) as unknown as Resolver<TransactionInput>,
    defaultValues: EMPTY(presetType),
  });
  const { register, handleSubmit, setValue, reset, control, formState } = form;
  const errors = formState.errors;
  const type = useWatch({ control, name: "type" });
  const categoryId = useWatch({ control, name: "categoryId" });
  const paymentMethod = useWatch({ control, name: "paymentMethod" });
  const date = useWatch({ control, name: "date" });

  useEffect(() => {
    if (!open) return;
    if (initial) {
      reset({
        title: initial.title || "",
        amount: initial.amount as number,
        type: initial.type || "expense",
        categoryId: initial.categoryId || "",
        date: initial.date ? new Date(initial.date) : new Date(),
        paymentMethod: initial.paymentMethod || "cash",
        description: initial.description || "",
      });
    } else {
      reset(EMPTY(presetType));
    }
  }, [open, initial, presetType, reset]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    apiFetch(`/api/categories?type=${type}`)
      .then((res) => (res.ok ? res.json() : { data: [] }))
      .then((json) => {
        if (!cancelled) {
          setCategories(json.data || []);
          setCatsFor(type);
        }
      })
      .catch(() => {
        if (!cancelled) setCatsFor(type);
      });
    return () => {
      cancelled = true;
    };
  }, [type, open]);

  async function onSubmit(values: TransactionInput) {
    setSubmitting(true);
    try {
      const res = await apiFetch(isEdit ? `/api/transactions/${initial!.id}` : "/api/transactions", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, title: values.title.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(msg(json.error));
        return;
      }
      toast.success(isEdit ? t.tx.updated : t.tx.created);
      onOpenChange(false);
      onSuccess?.();
    } catch {
      toast.error(t.common.networkError);
    } finally {
      setSubmitting(false);
    }
  }

  const income = type === "income";
  const loadingCats = catsFor !== type;
  const visibleCats = loadingCats ? [] : categories;
  const em = (m?: string) => (m ? msg(m, m) : undefined);

  return (
    <SidePanel
      open={open}
      onOpenChange={onOpenChange}
      dismissible={!submitting}
      title={isEdit ? t.tx.editTitle : t.tx.addTitle}
      description={isEdit ? t.tx.editSubtitle : t.tx.addSubtitle}
      icon={
        <PanelIcon tone={income ? "income" : "expense"}>
          {income ? <ArrowDownLeft /> : <ArrowUpRight />}
        </PanelIcon>
      }
      footer={
        <div className="flex gap-2.5">
          <Button
            type="button"
            variant="outline"
            className="flex-1 sm:flex-none"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            {t.common.cancel}
          </Button>
          <Button type="submit" form="tx-form" className="flex-[2] sm:flex-1" disabled={submitting}>
            {submitting ? <Loader2 className="animate-spin" /> : <Check />}
            {submitting ? t.common.saving : isEdit ? t.tx.submitEdit : t.tx.submitAdd}
          </Button>
        </div>
      }
    >
      <form id="tx-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Segmented
          ariaLabel={t.tx.type}
          size="lg"
          value={type}
          onChange={(v) => {
            if (v === "income" && !can("income")) {
              deny("income");
              return;
            }
            if (v === "expense" && !can("expense")) {
              deny("expense");
              return;
            }
            setValue("type", v, { shouldDirty: true });
            setValue("categoryId", "");
          }}
          options={[
            {
              value: "expense",
              label: t.tx.expense,
              icon: <ArrowUpRight className="size-4" />,
              activeClassName: "!bg-expense !text-white shadow-[0_6px_16px_-6px_rgb(225_29_72/0.6)]",
            },
            {
              value: "income",
              label: t.tx.income,
              icon: <ArrowDownLeft className="size-4" />,
              activeClassName: "!bg-income !text-white dark:!text-[#04261a] shadow-[0_6px_16px_-6px_rgb(4_120_87/0.6)]",
            },
          ]}
        />

        {/* Hero amount field */}
        <Field label={t.tx.amount} htmlFor="tx-amount" error={em(errors.amount?.message)} errorId="tx-amount-error">
          <div
            className={cn(
              "flex items-center gap-3 rounded-2xl border-2 bg-card px-4 transition-[border-color,box-shadow] duration-200 focus-within:ring-4",
              errors.amount
                ? "border-destructive focus-within:ring-destructive/12"
                : income
                  ? "border-income/30 focus-within:border-income focus-within:ring-income/15"
                  : "border-expense/30 focus-within:border-expense focus-within:ring-expense/15"
            )}
          >
            <span className={cn("num shrink-0 text-sm font-bold", income ? "text-income" : "text-expense")}>
              {currency}
            </span>
            <input
              id="tx-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0"
              aria-invalid={!!errors.amount}
              aria-describedby={errors.amount ? "tx-amount-error" : undefined}
              className="num h-16 w-full min-w-0 bg-transparent font-display text-3xl font-extrabold tracking-tight tabular-nums outline-none placeholder:text-muted-foreground/40"
              {...register("amount", {
                setValueAs: (v) => (v === "" || v === null ? undefined : Number(v)),
              })}
            />
          </div>
        </Field>

        <Field label={t.tx.title} htmlFor="tx-title" error={em(errors.title?.message)} errorId="tx-title-error">
          <Input
            id="tx-title"
            placeholder={t.tx.titlePlaceholder}
            autoComplete="off"
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "tx-title-error" : undefined}
            {...register("title")}
          />
        </Field>

        {/* Category chips */}
        <Field label={t.tx.category} error={em(errors.categoryId?.message)}>
          <div role="radiogroup" aria-label={t.tx.category} className="flex flex-wrap gap-2">
            {loadingCats &&
              visibleCats.length === 0 &&
              Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className="h-10 w-24 animate-pulse rounded-full bg-muted" />
              ))}
            {!loadingCats && visibleCats.length === 0 && (
              <p className="text-sm text-muted-foreground">{t.tx.noCategories}</p>
            )}
            {visibleCats.map((c) => {
              const active = categoryId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setValue("categoryId", c.id, { shouldValidate: !!errors.categoryId })}
                  className={cn(
                    "flex h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-all duration-200",
                    active
                      ? "border-transparent text-white shadow-md"
                      : "border-border bg-card text-foreground/85 hover:border-foreground/25"
                  )}
                  style={active ? { background: c.color } : undefined}
                >
                  <span
                    className={cn("size-2.5 rounded-full", active && "bg-white/90")}
                    style={active ? undefined : { background: c.color }}
                  />
                  {category(c.name)}
                  {active && <Check className="size-3.5" />}
                </button>
              );
            })}
          </div>
        </Field>

        {/* Payment method chips */}
        <Field label={t.tx.payment}>
          <div role="radiogroup" aria-label={t.tx.payment} className="grid grid-cols-3 gap-2">
            {PAYMENT_METHODS.map((m) => {
              const active = paymentMethod === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setValue("paymentMethod", m)}
                  className={cn(
                    "h-11 truncate rounded-xl border px-2 text-[0.8125rem] font-semibold transition-all duration-200",
                    active
                      ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/20"
                      : "border-border bg-card text-foreground/80 hover:border-foreground/25"
                  )}
                >
                  {payment(m)}
                </button>
              );
            })}
          </div>
        </Field>

        <Field label={t.tx.date} htmlFor="tx-date" error={em(errors.date?.message)}>
          <DatePicker
            id="tx-date"
            value={date ? new Date(date) : undefined}
            onChange={(d) => d && setValue("date", d)}
            placeholder={t.tx.pickDate}
            disabled={(d) => d > new Date()}
            invalid={!!errors.date}
          />
        </Field>

        <Field label={t.tx.notes} htmlFor="tx-notes" hint={t.common.optional}>
          <Textarea id="tx-notes" placeholder={t.tx.notesPlaceholder} {...register("description")} />
        </Field>
      </form>
    </SidePanel>
  );
}
