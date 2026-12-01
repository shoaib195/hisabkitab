"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { AppHeader } from "@/components/layout/app-header";
import { BookContentSkeleton } from "@/components/layout/book-content-skeleton";
import { useBookSwitchGate } from "@/components/layout/book-switch-gate";
import { CreateBookScreen } from "@/components/books/create-book-screen";
import { useBookLiveSync } from "@/components/books/use-book-live-sync";
import { useBookAccess } from "@/components/books/use-book-access";
import { useBooks } from "@/components/books/use-books";
import { TransactionPanel } from "@/components/transactions/transaction-panel";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { closeAddTransaction } from "@/store/slices/ui-slice";
import { hisabApi } from "@/store/api/hisab-api";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const openAdd = useAppSelector((s) => s.ui.addTransactionOpen);
  const presetType = useAppSelector((s) => s.ui.addTransactionType);
  const { books, active, isLoading, switching } = useBooks();
  useBookLiveSync();
  const { can } = useBookAccess();
  const hasBook = books.length > 0;
  const bookScoped = !pathname.startsWith("/settings");
  useBookSwitchGate();

  useEffect(() => {
    if (openAdd && !can("income") && !can("expense")) dispatch(closeAddTransaction());
  }, [can, dispatch, openAdd]);

  const showPaneSkeleton = isLoading || (bookScoped && hasBook && switching);

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-background">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-mesh" />
      <Sidebar showQuickAdd={hasBook} />
      <div className="relative flex min-h-dvh flex-col lg:ps-64 xl:ps-72">
        <AppHeader />
        <main className="mx-auto flex w-full max-w-[1440px] min-h-0 flex-1 flex-col px-3 pt-3 pb-[calc(5.75rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-6 lg:px-8 lg:pb-8">
          {!isLoading && !hasBook ? (
            <CreateBookScreen />
          ) : (
            <div className="relative flex min-h-0 flex-1 flex-col">
              {hasBook && (
                <div
                  key={bookScoped ? (active?.id ?? "book") : "app-page"}
                  className={cn(
                    "flex min-h-0 w-full flex-1 flex-col transition-opacity duration-300 ease-out",
                    showPaneSkeleton ? "pointer-events-none invisible absolute inset-0" : "page-enter"
                  )}
                  aria-hidden={showPaneSkeleton}
                >
                  {children}
                </div>
              )}
              {showPaneSkeleton && <BookContentSkeleton />}
            </div>
          )}
        </main>
      </div>
      {hasBook && <MobileNav />}
      {hasBook && (
        <TransactionPanel
          open={openAdd}
          presetType={presetType}
          onOpenChange={(open) => {
            if (!open) dispatch(closeAddTransaction());
          }}
          onSuccess={() => {
            dispatch(hisabApi.util.invalidateTags(["Dashboard", "Analytics", "Transactions", "Notifications"]));
          }}
        />
      )}
    </div>
  );
}
