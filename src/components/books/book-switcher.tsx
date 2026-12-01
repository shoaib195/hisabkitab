"use client";

import { useState } from "react";
import { BookOpen, Check, ChevronsUpDown, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { BookForm } from "@/components/books/book-form";
import { useBooks } from "@/components/books/use-books";
import { Button } from "@/components/ui/button";
import { SidePanel } from "@/components/ui/side-panel";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import type { BookInput } from "@/lib/validations/book";
import { useCreateBookMutation } from "@/store/api/hisab-api";

export function BookSwitcher({
  tone = "light",
  variant = "full",
  className,
}: {
  tone?: "dark" | "light";
  variant?: "full" | "compact" | "icon";
  className?: string;
}) {
  const { t } = useLanguage();
  const { books, active, switching, selectBook } = useBooks();
  const [open, setOpen] = useState(false);
  const [createBook, { isLoading }] = useCreateBookMutation();
  const isIcon = variant === "icon";
  const isCompact = variant === "compact" || isIcon;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={t.books.switch}
          className={cn(
            "flex items-center text-start outline-none transition-colors focus-visible:ring-4",
            isIcon
              ? "size-11 justify-center rounded-xl"
              : isCompact
                ? "h-10 w-full gap-2 rounded-xl border px-2"
                : "w-full gap-3 rounded-2xl border p-2.5",
            tone === "dark"
              ? "border-sidebar-border bg-sidebar-accent text-sidebar-foreground hover:bg-white/10 focus-visible:ring-sidebar-ring/30"
              : isIcon
                ? "bg-muted/70 hover:bg-muted focus-visible:ring-primary/25"
                : "border-border bg-card text-foreground hover:border-primary/40 focus-visible:ring-primary/25",
            className
          )}
        >
          <span
            className={cn(
              "relative flex shrink-0 items-center justify-center rounded-xl text-white shadow-sm",
              isIcon ? "size-9" : isCompact ? "size-7" : "size-10",
              switching && "ring-2 ring-white/50 ring-offset-1 ring-offset-transparent"
            )}
            style={{ background: active?.color || "var(--primary)" }}
          >
            {switching ? (
              <Loader2 className={cn("animate-spin", isIcon ? "size-4" : isCompact ? "size-3.5" : "size-4")} />
            ) : (
              <BookOpen className={isIcon ? "size-4" : isCompact ? "size-3.5" : "size-4"} />
            )}
          </span>
          {!isIcon && (
            <>
              <span className="min-w-0 flex-1">
                {!isCompact && (
                  <span
                    className={cn(
                      "block text-[11px] font-semibold uppercase tracking-wide",
                      tone === "dark" ? "text-sidebar-muted" : "text-muted-foreground"
                    )}
                  >
                    {t.books.current}
                  </span>
                )}
                <span className={cn("block truncate font-bold", isCompact ? "text-xs" : "text-sm")}>
                  {active?.name ?? t.books.add}
                </span>
              </span>
              <ChevronsUpDown
                className={cn("size-4 shrink-0", tone === "dark" ? "text-sidebar-muted" : "text-muted-foreground")}
              />
            </>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent side="bottom" align="start" className="w-72 min-w-72">
          {books.map((book) => (
            <DropdownMenuItem key={book.id} onClick={() => selectBook(book.id)}>
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-white"
                style={{ background: book.color }}
              >
                <BookOpen className="size-3.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{book.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {t.books.types[book.type]}
                  {book.role === "collaborator" ? ` · ${t.settings.invite.sharedBadge}` : ""}
                </span>
              </span>
              {active?.id === book.id && <Check className="size-4 text-primary" />}
            </DropdownMenuItem>
          ))}
          {books.some((b) => b.role !== "collaborator") && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpen(true)}>
                <Plus className="size-4" />
                {t.books.add}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AddBookPanel
        open={open}
        onOpenChange={setOpen}
        submitting={isLoading}
        onSubmit={async (values) => {
          const created = await createBook(values).unwrap();
          selectBook(created.id);
          toast.success(t.books.created);
          setOpen(false);
        }}
      />
    </>
  );
}

function AddBookPanel({
  open,
  onOpenChange,
  submitting,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  onSubmit: (values: BookInput) => Promise<void>;
}) {
  const { t } = useLanguage();
  return (
    <SidePanel
      open={open}
      onOpenChange={onOpenChange}
      title={t.books.addTitle}
      description={t.books.createFirstBody}
      size="sm"
    >
      <BookForm
        submitting={submitting}
        submitLabel={t.books.create}
        onSubmit={async (values) => {
          try {
            await onSubmit(values);
          } catch {
            toast.error(t.books.createFailed);
          }
        }}
      />
    </SidePanel>
  );
}

export function AddBookButton({ className }: { className?: string }) {
  const { t } = useLanguage();
  const { selectBook } = useBooks();
  const [open, setOpen] = useState(false);
  const [createBook, { isLoading }] = useCreateBookMutation();

  return (
    <>
      <Button variant="outline" className={className} onClick={() => setOpen(true)}>
        <Plus />
        {t.books.add}
      </Button>
      <AddBookPanel
        open={open}
        onOpenChange={setOpen}
        submitting={isLoading}
        onSubmit={async (values) => {
          const created = await createBook(values).unwrap();
          selectBook(created.id);
          toast.success(t.books.created);
          setOpen(false);
        }}
      />
    </>
  );
}
