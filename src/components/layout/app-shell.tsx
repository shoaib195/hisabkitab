"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { AppHeader } from "@/components/layout/app-header";
import { TransactionPanel } from "@/components/transactions/transaction-panel";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { closeAddTransaction } from "@/store/slices/ui-slice";
import { hisabApi } from "@/store/api/hisab-api";

export function AppShell({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const openAdd = useAppSelector((s) => s.ui.addTransactionOpen);
  const presetType = useAppSelector((s) => s.ui.addTransactionType);

  return (
    <div className="relative min-h-dvh bg-background">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-mesh" />
      <Sidebar />
      <div className="relative flex min-h-dvh flex-col lg:ps-64 xl:ps-72">
        <AppHeader />
        <main
          className="page-enter mx-auto w-full max-w-[1440px] flex-1 px-4 pt-5 pb-32 sm:px-6 sm:pt-7 lg:px-8 lg:pb-12"
        >
          {children}
        </main>
      </div>
      <MobileNav />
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
    </div>
  );
}
