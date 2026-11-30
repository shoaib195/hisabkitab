"use client";

import { useState } from "react";
import { Building2, Home, LayoutGrid, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Picker } from "@/components/ui/picker";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import type { BookInput, BookType } from "@/lib/validations/book";

const TYPE_META: { id: BookType; icon: typeof Home; hint: "personalHint" | "businessHint" | "familyHint" | "otherHint" }[] = [
  { id: "personal", icon: Home, hint: "personalHint" },
  { id: "business", icon: Building2, hint: "businessHint" },
  { id: "family", icon: Users, hint: "familyHint" },
  { id: "other", icon: LayoutGrid, hint: "otherHint" },
];

export function BookForm({
  submitting,
  submitLabel,
  onSubmit,
}: {
  submitting?: boolean;
  submitLabel: string;
  onSubmit: (values: BookInput) => void | Promise<void>;
}) {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [type, setType] = useState<BookType>("personal");
  const [currency, setCurrency] = useState("PKR");

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) return;
        void onSubmit({ name: trimmed, type, currency, color: "#047857" });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="book-name">{t.books.name}</Label>
        <Input
          id="book-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.books.namePlaceholder}
          autoFocus
          required
          maxLength={60}
          className="h-12 rounded-xl"
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t.books.type}</legend>
        <div className="grid grid-cols-2 gap-2">
          {TYPE_META.map((opt) => {
            const Icon = opt.icon;
            const selected = type === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setType(opt.id)}
                aria-pressed={selected}
                className={cn(
                  "flex items-start gap-2.5 rounded-2xl border p-3 text-start transition-colors",
                  selected
                    ? "border-primary bg-primary/8 ring-2 ring-primary/20"
                    : "border-border bg-card hover:border-primary/40"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl",
                    selected ? "bg-brand-gradient text-white" : "bg-muted text-muted-foreground"
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{t.books.types[opt.id]}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {t.books.types[opt.hint]}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="book-currency">{t.books.currency}</Label>
        <Picker
          ariaLabel={t.books.currency}
          value={currency}
          onChange={setCurrency}
          searchable
          options={SUPPORTED_CURRENCIES.map((c) => ({
            value: c.code,
            label: `${t.currencies[c.code] ?? c.code} (${c.code})`,
            description: c.symbol,
          }))}
        />
      </div>

      <Button type="submit" disabled={submitting || !name.trim()} className="h-12 w-full rounded-xl">
        {submitting ? t.books.creating : submitLabel}
      </Button>
    </form>
  );
}
