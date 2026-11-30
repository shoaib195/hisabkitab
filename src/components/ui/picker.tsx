"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { fieldBase } from "@/components/ui/input";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

export type PickerOption = {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
};

export function Picker({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
  searchable,
  leading,
  className,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  options: PickerOption[];
  placeholder?: string;
  ariaLabel: string;
  searchable?: boolean;
  leading?: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const { t } = useLanguage();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState(true);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 280 });

  const selected = options.find((o) => o.value === value);
  const q = query.trim().toLowerCase();
  const filtered = !searchable || !q
    ? options
    : options.filter((o) => {
        const text = [o.value, stringify(o.label), stringify(o.description)].join(" ").toLowerCase();
        return text.includes(q);
      });

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const mobile = window.matchMedia("(max-width: 639px)").matches;
      setSheet(mobile);
      const el = triggerRef.current;
      if (mobile || !el) return;
      const r = el.getBoundingClientRect();
      const width = Math.min(Math.max(r.width, 280), window.innerWidth - 24);
      const rtl = document.documentElement.dir === "rtl";
      const left = rtl ? Math.max(12, r.right - width) : Math.min(r.left, window.innerWidth - width - 12);
      const below = r.bottom + 8;
      const panelH = Math.min(filtered.length * 48 + 72, window.innerHeight * 0.6);
      const top = below + panelH > window.innerHeight - 12 ? Math.max(12, r.top - 8 - panelH) : below;
      setCoords({ top, left, width });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open, filtered.length]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => searchRef.current?.focus(), 20);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn(fieldBase, "flex h-12 items-center gap-2.5 text-start sm:h-11", className)}
      >
        {leading}
        <span className={cn("min-w-0 flex-1 truncate", !selected && "text-muted-foreground/80")}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-50">
            <button
              type="button"
              aria-label={t.common.close}
              className="absolute inset-0 bg-[#050b16]/40 backdrop-blur-[2px] sm:bg-[#050b16]/25"
              onClick={() => setOpen(false)}
            />
            <div
              ref={panelRef}
              role="listbox"
              id={listId}
              aria-label={ariaLabel}
              className={cn(
                "absolute z-50 flex flex-col overflow-hidden border border-border/70 bg-popover text-popover-foreground shadow-lift",
                sheet
                  ? "inset-x-0 bottom-0 max-h-[80vh] rounded-t-3xl pb-[max(0.75rem,env(safe-area-inset-bottom))]"
                  : "max-h-[min(24rem,70vh)] rounded-2xl"
              )}
              style={sheet ? undefined : { top: coords.top, left: coords.left, width: coords.width }}
            >
              {sheet && <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/25" aria-hidden />}
              {sheet && <p className="px-4 pt-3 pb-1 text-sm font-bold">{ariaLabel}</p>}
              {searchable && (
                <div className="relative px-3 pt-2 pb-1">
                  <Search className="pointer-events-none absolute start-6 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    ref={searchRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.common.search}
                    className="h-11 w-full rounded-xl border border-input bg-card ps-9 pe-3 text-base outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 sm:h-10 sm:text-sm"
                  />
                </div>
              )}
              <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
                {filtered.length === 0 && (
                  <li className="px-3 py-8 text-center text-sm text-muted-foreground">{t.common.noResults}</li>
                )}
                {filtered.map((opt) => {
                  const active = opt.value === value;
                  return (
                    <li key={opt.value}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        className={cn(
                          "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-start transition-colors",
                          active ? "bg-primary/10 text-foreground" : "hover:bg-muted"
                        )}
                      >
                        {opt.icon && <span className="flex size-9 shrink-0 items-center justify-center">{opt.icon}</span>}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{opt.label}</span>
                          {opt.description && (
                            <span className="mt-0.5 block truncate text-xs text-muted-foreground">{opt.description}</span>
                          )}
                        </span>
                        {active && (
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                            <Check className="size-3.5" />
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

function stringify(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(stringify).join(" ");
  if (typeof node === "object" && "props" in node) {
    return stringify((node as { props?: { children?: React.ReactNode } }).props?.children);
  }
  return "";
}
