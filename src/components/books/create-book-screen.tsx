"use client";

import { BookOpen } from "lucide-react";
import { toast } from "sonner";
import { BookForm } from "@/components/books/book-form";
import { useBooks } from "@/components/books/use-books";
import { useLanguage } from "@/lib/i18n/language-context";
import { useCreateBookMutation } from "@/store/api/hisab-api";

export function CreateBookScreen() {
  const { t } = useLanguage();
  const { selectBook } = useBooks();
  const [createBook, { isLoading }] = useCreateBookMutation();

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-start py-2 sm:justify-center sm:py-6">
      <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-card sm:rounded-3xl sm:p-8">
        <div className="mb-5 flex flex-col items-center text-center sm:mb-6">
          <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-lg shadow-primary/30 sm:mb-4 sm:size-14">
            <BookOpen className="size-6 sm:size-7" />
          </span>
          <h2 className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">{t.books.createFirstTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.books.createFirstBody}</p>
        </div>
        <BookForm
          submitting={isLoading}
          submitLabel={t.books.create}
          onSubmit={async (values) => {
            try {
              const created = await createBook(values).unwrap();
              selectBook(created.id);
              toast.success(t.books.created);
            } catch {
              toast.error(t.books.createFailed);
            }
          }}
        />
      </div>
    </div>
  );
}
