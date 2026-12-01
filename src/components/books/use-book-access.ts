"use client";

import { useCallback } from "react";
import { toast } from "sonner";
import { FULL_BOOK_PERMISSIONS, hasBookAccess, type BookPermissionKey } from "@/lib/book-access";
import { useLanguage } from "@/lib/i18n/language-context";
import { useBooks } from "@/components/books/use-books";
import { useAppDispatch } from "@/store/hooks";
import { openAddTransaction } from "@/store/slices/ui-slice";

export function useBookAccess() {
  const { active, isLoading } = useBooks();
  const { t, f } = useLanguage();
  const role = active?.role;
  const permissions = active?.permissions ?? FULL_BOOK_PERMISSIONS;

  const can = useCallback(
    (key: BookPermissionKey | null | undefined) => hasBookAccess(role, permissions, key),
    [permissions, role]
  );

  const deny = useCallback(
    (key: BookPermissionKey) => {
      const page =
        key === "transactions"
          ? t.nav.history
          : key === "analytics"
            ? t.nav.analytics
            : key === "settings"
              ? t.nav.settings
              : key === "income"
                ? t.settings.invite.accessIncome
                : t.settings.invite.accessExpense;
      toast.warning(f(t.access.locked, { page }));
    },
    [f, t.access.locked, t.nav.analytics, t.nav.history, t.nav.settings, t.settings.invite.accessExpense, t.settings.invite.accessIncome]
  );

  return {
    can,
    deny,
    ready: !isLoading,
    isOwner: role !== "collaborator",
  };
}

export function useAddTransaction() {
  const dispatch = useAppDispatch();
  const { can, deny } = useBookAccess();
  return (type?: "income" | "expense") => {
    if (type === "income") {
      if (!can("income")) {
        deny("income");
        return;
      }
      dispatch(openAddTransaction("income"));
      return;
    }
    if (type === "expense") {
      if (!can("expense")) {
        deny("expense");
        return;
      }
      dispatch(openAddTransaction("expense"));
      return;
    }
    if (can("expense")) {
      dispatch(openAddTransaction("expense"));
      return;
    }
    if (can("income")) {
      dispatch(openAddTransaction("income"));
      return;
    }
    deny("expense");
  };
}
