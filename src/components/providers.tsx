"use client";

import { Provider } from "react-redux";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { store } from "@/store";
import { AuthHydrator } from "@/store/auth-hydrator";
import { LanguageProvider, useLanguage } from "@/lib/i18n/language-context";
import type { Lang } from "@/lib/i18n/config";

function LocalizedToaster() {
  const { dir, t } = useLanguage();
  return (
    <Toaster
      containerAriaLabel={t.notifications.aria}
      richColors
      position={dir === "rtl" ? "top-left" : "top-right"}
      dir={dir}
      closeButton
      duration={4000}
    />
  );
}

export function Providers({
  children,
  initialLang,
}: {
  children: React.ReactNode;
  initialLang?: Lang;
}) {
  return (
    <Provider store={store}>
      <SessionProvider refetchInterval={12} refetchOnWindowFocus>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <LanguageProvider initialLang={initialLang}>
            <TooltipProvider delay={200}>
              <AuthHydrator />
              {children}
              <LocalizedToaster />
            </TooltipProvider>
          </LanguageProvider>
        </ThemeProvider>
      </SessionProvider>
    </Provider>
  );
}
